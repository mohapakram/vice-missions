import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

const COOKIE = 'session';
const SESSION_MS = 90 * 86_400_000;
const MAX_FAILURES = 5;
const LOCKOUT_MS = 60_000;

// Hashing first gives both sides equal length, which timingSafeEqual requires.
const safeEqual = (a, b) => {
  const digest = (value) => createHash('sha256').update(value).digest();
  return timingSafeEqual(digest(a), digest(b));
};

/**
 * One shared password and a signed, stateless cookie: "<expiry>.<hmac>".
 * Changing the password or the secret signs every device out.
 */
export function createAuth({ password, secret, secureCookie }) {
  const failures = new Map(); // ip -> { count, until }
  const sign = (expiry) => createHmac('sha256', `${secret}:${password}`).update(expiry).digest('hex');
  const cookieOptions = { httpOnly: true, sameSite: 'strict', secure: secureCookie, path: '/' };

  function isSignedIn(req) {
    const cookie = (req.headers.cookie ?? '').split('; ').find((c) => c.startsWith(`${COOKIE}=`));
    const [expiry, signature] = (cookie?.slice(COOKIE.length + 1) ?? '').split('.');
    return Boolean(expiry && signature) && safeEqual(signature, sign(expiry)) && Number(expiry) > Date.now();
  }

  return {
    isSignedIn,
    requireSession(req, res, next) {
      if (isSignedIn(req)) next();
      else res.status(401).json({ error: 'Sign in to continue' });
    },

    login(req, res) {
      const failed = failures.get(req.ip);
      if (failed && failed.until < Date.now()) failures.delete(req.ip);
      else if (failed?.count >= MAX_FAILURES) {
        return res.status(429).json({ error: 'Too many attempts. Wait a minute and try again.' });
      }

      if (typeof req.body?.password !== 'string' || !safeEqual(req.body.password, password)) {
        const count = (failures.get(req.ip)?.count ?? 0) + 1;
        failures.set(req.ip, { count, until: Date.now() + LOCKOUT_MS });
        return res.status(401).json({ error: 'Wrong password' });
      }

      failures.delete(req.ip);
      const expiry = String(Date.now() + SESSION_MS);
      res.cookie(COOKIE, `${expiry}.${sign(expiry)}`, { ...cookieOptions, maxAge: SESSION_MS });
      return res.json({ ok: true });
    },

    logout(req, res) {
      res.clearCookie(COOKIE, cookieOptions);
      res.json({ ok: true });
    },
  };
}
