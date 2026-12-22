import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { mock, test } from 'node:test';
import Database from 'better-sqlite3';
import { createApp } from './app.js';
import { openDb } from './db.js';
import { parsePhone } from './validate.js';
import { bridgeSender, whatsappSender } from './whatsapp.js';

const PHONE = '+491700000001';
const MINUTE = 60_000;

/** A fresh app with a clock the test can move. */
async function setup(t, options = {}) {
  const world = { time: Date.now(), sent: [], fail: false };
  const db = openDb(':memory:');
  const sendCode = async (phone, code) => {
    if (world.fail) throw new Error('gateway down');
    world.sent.push({ phone, code });
  };
  const app = createApp({ db, login: { secret: 's', secureCookie: true, sendCode, now: () => world.time, ...options } });
  const server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  t.after(() => { server.close(); db.close(); });
  const post = async (path, body, ip = '203.0.113.1') => {
    const res = await fetch(`http://localhost:${server.address().port}/api/login/${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': ip },
      body: JSON.stringify(body),
    });
    return { status: res.status, cookie: res.headers.get('set-cookie'), body: await res.json() };
  };
  return Object.assign(world, {
    db,
    ask: (phone = PHONE, ip) => post('code', { phone }, ip),
    answer: (code, phone = PHONE) => post('verify', { phone, code }),
    code: () => world.sent.at(-1).code,
    wrong: () => String((Number(world.sent.at(-1).code) + 1) % 1_000_000).padStart(6, '0'),
  });
}

test('a correct code signs in once, with a protected cookie', async (t) => {
  const app = await setup(t);
  assert.equal((await app.ask()).status, 200);
  const { status, cookie } = await app.answer(app.code());
  assert.equal(status, 200);
  assert.match(cookie, /HttpOnly; Secure; SameSite=Strict/);
  assert.equal((await app.answer(app.code())).status, 400);
});

test('one number is one account, however it is written', async (t) => {
  const app = await setup(t);
  for (const phone of ['+49 170 0000001', '0049 (0)170-0000001']) {
    await app.ask(phone);
    assert.equal((await app.answer(app.code(), phone)).status, 200);
    app.time += MINUTE;
  }
  assert.equal(app.db.prepare('SELECT COUNT(*) FROM users').pluck().get(), 1);
  assert.throws(() => parsePhone('0170 0000001'), /country code/);
  assert.throws(() => parsePhone({}), /country code/);
});

test('five wrong guesses use up a code, and a code expires', async (t) => {
  const app = await setup(t);
  await app.ask();
  for (let i = 0; i < 5; i += 1) assert.equal((await app.answer(app.wrong())).body.error, 'Wrong code');
  assert.match((await app.answer(app.code())).body.error, /expired/);

  app.time += MINUTE;
  await app.ask();
  app.time += 5 * MINUTE;
  assert.match((await app.answer(app.code())).body.error, /expired/);
  assert.equal(app.db.prepare('SELECT COUNT(*) FROM users').pluck().get(), 0);
});

test('a code only works for the number it was sent to', async (t) => {
  const app = await setup(t);
  await app.ask();
  assert.equal((await app.answer(app.code(), '+491700000002')).status, 400);
});

test('codes are limited per number: one a minute, five an hour', async (t) => {
  const app = await setup(t);
  for (let i = 0; i < 5; i += 1) {
    assert.equal((await app.ask()).status, 200);
    assert.equal((await app.ask(PHONE, '203.0.113.2')).status, 429);
    app.time += MINUTE;
  }
  assert.match((await app.ask()).body.error, /in an hour/);
  app.time += 60 * MINUTE;
  assert.equal((await app.ask()).status, 200);
  assert.equal(app.sent.length, 6);
});

test('simultaneous requests for one number send one code', async (t) => {
  const app = await setup(t);
  await Promise.all(Array.from({ length: 5 }, () => app.ask()));
  assert.equal(app.sent.length, 1);
});

test('codes are limited per address and per day', async (t) => {
  const app = await setup(t, { maxPerDay: 12 });
  const number = (n) => `+4917000001${String(n).padStart(2, '0')}`;
  for (let i = 0; i < 10; i += 1) assert.equal((await app.ask(number(i))).status, 200);
  assert.equal((await app.ask(number(10))).status, 429);
  for (let i = 11; i < 13; i += 1) assert.equal((await app.ask(number(i), '203.0.113.9')).status, 200);
  assert.match((await app.ask(number(13), '203.0.113.9')).body.error, /today/);
});

test('a gateway failure is reported and still counts towards the limits', async (t) => {
  const app = await setup(t);
  mock.method(console, 'error', () => {});
  t.after(() => mock.restoreAll());
  app.fail = true;
  assert.equal((await app.ask()).status, 502);
  assert.equal(app.db.prepare('SELECT COUNT(*) FROM login_codes').pluck().get(), 0);
  assert.equal((await app.ask()).status, 429);
});

test('the local bridge checks the number, sends to its WhatsApp address and requires confirmation', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'vice-'));
  t.after(() => rmSync(dir, { recursive: true }));
  const file = join(dir, '.bridge-token');
  writeFileSync(file, 'first\n');
  const send = bridgeSender(file);
  const jid = '491700000001@s.whatsapp.net';
  const request = t.mock.method(globalThis, 'fetch', async (url, { headers, body }) => {
    if (url === 'http://127.0.0.1:8900/exists') {
      assert.equal(headers.Authorization, 'Bearer first');
      assert.deepEqual(JSON.parse(body), { phone: PHONE.slice(1) });
      writeFileSync(file, 'second');
      return Response.json({ exists: true, jid });
    }
    assert.equal(url, 'http://127.0.0.1:8900/send');
    assert.equal(headers.Authorization, 'Bearer second');
    assert.equal(JSON.parse(body).chatId, jid);
    assert.match(JSON.parse(body).message, /012345/);
    return Response.json({ success: true, messageId: 'sent' });
  });
  await send(PHONE, '012345');
  assert.equal(request.mock.callCount(), 2);

  request.mock.mockImplementation(async () => Response.json({ exists: false }));
  await assert.rejects(send(PHONE, '012345'), /unavailable/);
  assert.equal(request.mock.callCount(), 3);
  request.mock.mockImplementation(async () => Response.json({ exists: true, jid }));
  await assert.rejects(send(PHONE, '012345'), /did not confirm/);
});

test('the database holds no readable codes or session tokens', async (t) => {
  const app = await setup(t);
  await app.ask();
  assert.ok(!Object.values(app.db.prepare('SELECT * FROM login_codes').get()).includes(app.code()));
  const { cookie } = await app.answer(app.code());
  assert.notEqual(app.db.prepare('SELECT token_hash FROM sessions').pluck().get(), cookie.match(/session=([^;]+)/)[1]);
});

test('WhatsApp gets the template message Meta documents', async (t) => {
  const send = whatsappSender({ token: 'T', phoneNumberId: '42', template: 'login_code', language: 'en_US' });
  const request = mock.method(globalThis, 'fetch', async () => Response.json({}));
  t.after(() => mock.restoreAll());
  await send(PHONE, '012345');
  const [url, { headers, body }] = request.mock.calls[0].arguments;
  assert.match(url, /^https:\/\/graph\.facebook\.com\/v\d+\.0\/42\/messages$/);
  assert.equal(headers.Authorization, 'Bearer T');
  const { to, type, template } = JSON.parse(body);
  assert.deepEqual([to, type, template.name, template.language.code], ['491700000001', 'template', 'login_code', 'en_US']);
  assert.deepEqual(template.components.map((c) => c.parameters[0].text), ['012345', '012345']);

  request.mock.mockImplementation(async () => Response.json({ error: { message: 'Bad template' } }, { status: 400 }));
  await assert.rejects(send(PHONE, '012345'), /400.*Bad template/);
});

test('a database from the shared-password version is refused, not damaged', () => {
  const path = join(mkdtempSync(join(tmpdir(), 'vice-')), 'old.db');
  const old = new Database(path);
  old.exec("CREATE TABLE missions (id INTEGER PRIMARY KEY, title TEXT); INSERT INTO missions VALUES (1, 'Keep me')");
  old.close();
  assert.throws(() => openDb(path), /shared password/);
  const again = new Database(path);
  assert.equal(again.prepare('SELECT title FROM missions').pluck().get(), 'Keep me');
  again.close();
});
