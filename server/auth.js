import { createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { parseCode, parsePhone } from './validate.js';

const COOKIE = 'session';
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const SESSION_MS = 90 * DAY;
const CODE_MS = 5 * MINUTE;
const MAX_TRIES = 5; // guesses per code
const RESEND_MS = MINUTE;
const MAX_PER_PHONE = 5; // codes per hour
const MAX_PER_IP = 10; // codes per hour

const refuse = (res, status, error) => res.status(status).json({ error });

/**
 * Signup and login are the same two steps: ask for a code, then send it back. The first
 * correct code for a number creates its account.
 *
 * Codes and session tokens are stored only as keyed hashes, so a copy of the database cannot
 * be used to sign in. Every code costs money to send, hence the limits; `maxPerDay` caps the
 * bill across all users.
 */
export function createAuth({ db, secret, secureCookie, sendCode, maxPerDay = 200, now = Date.now }) {
  const sql = {
    sends: db.prepare(`
      SELECT COUNT(*) AS total,
        COUNT(*) FILTER (WHERE phone = @phone AND sent_at > @hourAgo) AS byPhone,
        COUNT(*) FILTER (WHERE ip = @ip AND sent_at > @hourAgo) AS byIp,
        MAX(sent_at) FILTER (WHERE phone = @phone) AS lastToPhone
      FROM code_sends WHERE sent_at > @dayAgo`),
    logSend: db.prepare('INSERT INTO code_sends (phone, ip, sent_at) VALUES (?, ?, ?)'),
    forgetSends: db.prepare('DELETE FROM code_sends WHERE sent_at <= ?'),
    saveCode: db.prepare('INSERT OR REPLACE INTO login_codes (phone, code_hash, expires_at, tries) VALUES (?, ?, ?, 0)'),
    // Counts the try and reads the code in one statement, so parallel guesses cannot get extra tries.
    tryCode: db.prepare(`
      UPDATE login_codes SET tries = tries + 1
      WHERE phone = ? AND expires_at > ? AND tries < ${MAX_TRIES} RETURNING code_hash`),
    deleteCode: db.prepare('DELETE FROM login_codes WHERE phone = ? OR expires_at <= ?'),
    cancelCode: db.prepare('DELETE FROM login_codes WHERE phone = ? AND code_hash = ?'),
    addUser: db.prepare('INSERT OR IGNORE INTO users (phone, created_at) VALUES (?, ?)'),
    user: db.prepare('SELECT id FROM users WHERE phone = ?'),
    addSession: db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)'),
    session: db.prepare('SELECT user_id FROM sessions WHERE token_hash = ? AND expires_at > ?'),
    deleteSession: db.prepare('DELETE FROM sessions WHERE token_hash = ? OR expires_at <= ?'),
  };
  const hash = (value) => createHmac('sha256', secret).update(value).digest('hex');
  const cookieOptions = { httpOnly: true, sameSite: 'strict', secure: secureCookie, path: '/' };

  const sessionHash = (req) => {
    const cookie = (req.headers.cookie ?? '').split('; ').find((c) => c.startsWith(`${COOKIE}=`));
    return hash(`session:${cookie?.slice(COOKIE.length + 1) ?? ''}`);
  };
  const codeHash = (phone, code) => hash(`code:${phone}:${code}`);

  /** Why a code may not be sent now, or null. */
  function limitReached(phone, ip) {
    const time = now();
    const sent = sql.sends.get({ phone, ip, hourAgo: time - HOUR, dayAgo: time - DAY });
    if (sent.lastToPhone > time - RESEND_MS) return 'A code was just sent. Wait a minute before asking for another.';
    if (sent.byPhone >= MAX_PER_PHONE || sent.byIp >= MAX_PER_IP) return 'Too many codes requested. Try again in an hour.';
    if (sent.total >= maxPerDay) return 'No more codes can be sent today. Try again tomorrow.';
    return null;
  }

  const startSession = db.transaction((phone, token) => {
    const time = now();
    sql.deleteCode.run(phone, time); // a code works once
    sql.addUser.run(phone, new Date(time).toISOString());
    sql.addSession.run(hash(`session:${token}`), sql.user.get(phone).id, time + SESSION_MS);
  });

  return {
    /** Sets req.userId, or answers 401. */
    requireSession(req, res, next) {
      const session = sql.session.get(sessionHash(req), now());
      if (!session) return refuse(res, 401, 'Sign in to continue');
      req.userId = session.user_id;
      return next();
    },

    async requestCode(req, res) {
      const phone = parsePhone(req.body?.phone);
      const reason = limitReached(phone, req.ip);
      if (reason) return refuse(res, 429, reason);

      const code = String(randomInt(1_000_000)).padStart(6, '0');
      sql.forgetSends.run(now() - DAY);
      // Logged before sending, so failed and simultaneous requests count towards the limits too.
      sql.logSend.run(phone, req.ip, now());
      sql.saveCode.run(phone, codeHash(phone, code), now() + CODE_MS);
      try {
        await sendCode(phone, code);
      } catch (err) {
        sql.cancelCode.run(phone, codeHash(phone, code));
        console.error(err.message);
        return refuse(res, 502, 'WhatsApp could not send the code. Check the number and try again in a minute.');
      }
      return res.json({ phone });
    },

    verifyCode(req, res) {
      const phone = parsePhone(req.body?.phone);
      const code = parseCode(req.body?.code);
      const saved = sql.tryCode.get(phone, now());
      if (!saved) return refuse(res, 400, 'That code has expired. Ask for a new one.');
      if (!timingSafeEqual(Buffer.from(saved.code_hash), Buffer.from(codeHash(phone, code)))) {
        return refuse(res, 400, 'Wrong code');
      }
      const token = randomBytes(32).toString('base64url');
      startSession(phone, token);
      res.cookie(COOKIE, token, { ...cookieOptions, maxAge: SESSION_MS });
      return res.json({ ok: true });
    },

    logout(req, res) {
      sql.deleteSession.run(sessionHash(req), now());
      res.clearCookie(COOKIE, cookieOptions);
      res.json({ ok: true });
    },
  };
}
