import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { createApp } from './app.js';
import { openDb } from './db.js';
import { addDays } from './progress.js';

const TODAY = new Date().toISOString().slice(0, 10);
const YOGA = {
  title: 'Sun Salutation', category: 'story', chapter: 1, repeat: 'daily', reward: 100,
  objectives: [{ text: 'Three rounds' }, { text: 'Rest' }],
};

let db, server, base, cookie, lastCode;

async function call(method, path, body, headers = {}) {
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', 'X-Local-Date': TODAY, Cookie: cookie ?? '', ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, body: await res.json(), headers: res.headers };
}

async function signUp(phone) {
  await call('POST', '/login/code', { phone });
  const { headers } = await call('POST', '/login/verify', { phone, code: lastCode });
  return headers.get('set-cookie').split(';')[0];
}

before(async () => {
  db = openDb(':memory:');
  const login = { secret: 's', secureCookie: false, sendCode: async (phone, code) => { lastCode = code; } };
  const app = createApp({ db, login });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://localhost:${server.address().port}/api`;
  cookie = await signUp('+49 170 0000001');
});
beforeEach(() => db.exec('DELETE FROM missions'));
after(() => { server.close(); db.close(); });

test('data needs a valid session, and signing out ends it for good', async () => {
  assert.equal((await call('GET', '/state', undefined, { Cookie: '' })).status, 401);
  assert.equal((await call('GET', '/state', undefined, { Cookie: 'session=guess' })).status, 401);
  const other = { Cookie: await signUp('+49 170 0000002') };
  assert.equal((await call('GET', '/state', undefined, other)).status, 200);
  await call('POST', '/logout', undefined, other);
  assert.equal((await call('GET', '/state', undefined, other)).status, 401);
  assert.equal((await call('GET', '/state')).status, 200);
});

test('users cannot see or change each other\'s data', async () => {
  const mine = (await call('POST', '/missions', YOGA)).body.missions[0];
  await call('PUT', '/active', { missionId: mine.id });
  await call('PUT', `/objectives/${mine.objectives[0].id}`, { done: true });
  await call('POST', `/missions/${mine.id}/completion`);
  const before = (await call('GET', '/state')).body;

  const other = { Cookie: await signUp('+49 170 0000003') };
  const theirs = (await call('GET', '/state', undefined, other)).body;
  assert.deepEqual([theirs.missions, theirs.completions, theirs.cash, theirs.activeId], [[], [], 0, null]);
  for (const [method, path, body] of [
    ['PUT', `/missions/${mine.id}`, YOGA],
    ['DELETE', `/missions/${mine.id}`],
    ['POST', `/missions/${mine.id}/seen`],
    ['POST', `/missions/${mine.id}/completion`],
    ['DELETE', `/missions/${mine.id}/completion`],
    ['PUT', `/objectives/${mine.objectives[0].id}`, { done: false }],
    ['PUT', '/active', { missionId: mine.id }],
  ]) {
    assert.equal((await call(method, path, body, other)).status, 404, `${method} ${path}`);
  }
  await call('PUT', '/me', { name: 'Someone else' }, other);
  await call('POST', '/missions', YOGA, other);
  assert.deepEqual((await call('GET', '/state')).body, before);
});

test('a new user picks a name', async () => {
  assert.equal((await call('GET', '/state')).body.user.name, '');
  assert.equal((await call('PUT', '/me', { name: ' ' })).status, 400);
  assert.equal((await call('PUT', '/me', { name: ' Tommy ' })).body.user.name, 'Tommy');
});

test('passing a mission pays once, ticks objectives, and can be undone', async () => {
  const [mission] = (await call('POST', '/missions', YOGA)).body.missions;
  await call('POST', `/missions/${mission.id}/completion`);
  const { body } = await call('POST', `/missions/${mission.id}/completion`);
  assert.equal(body.cash, 100);
  assert.equal(body.missions[0].streak, 1);
  assert.ok(body.missions[0].objectives.every((o) => o.done));

  const undone = (await call('DELETE', `/missions/${mission.id}/completion`)).body;
  assert.equal(undone.cash, 0);
  assert.equal(undone.missions[0].doneNow, false);
});

test('objective ticks are gone the next day', async () => {
  const [mission] = (await call('POST', '/missions', YOGA)).body.missions;
  const ticked = await call('PUT', `/objectives/${mission.objectives[0].id}`, { done: true });
  assert.equal(ticked.body.missions[0].objectives[0].done, true);
  const tomorrow = await call('GET', '/state', undefined, { 'X-Local-Date': addDays(TODAY, 1) });
  assert.equal(tomorrow.body.missions[0].objectives[0].done, false);
});

test('editing keeps ticks on surviving objectives and drops removed ones', async () => {
  const [mission] = (await call('POST', '/missions', YOGA)).body.missions;
  const [first, second] = mission.objectives;
  await call('PUT', `/objectives/${second.id}`, { done: true });
  const { body } = await call('PUT', `/missions/${mission.id}`, {
    ...YOGA, objectives: [{ id: second.id, text: 'Rest longer' }, { text: 'Drink water' }],
  });
  const { objectives } = body.missions[0];
  assert.deepEqual(objectives.map((o) => [o.text, o.done]), [['Rest longer', true], ['Drink water', false]]);
  assert.ok(!objectives.some((o) => o.id === first.id));
});

test('a finished mission cannot be passed again and stops being active', async () => {
  const [mission] = (await call('POST', '/missions', { ...YOGA, repeat: 'once' })).body.missions;
  assert.equal((await call('PUT', '/active', { missionId: mission.id })).body.activeId, mission.id);
  assert.equal((await call('POST', `/missions/${mission.id}/completion`)).body.activeId, null);
  assert.equal((await call('POST', `/missions/${mission.id}/completion`)).status, 400);
});

test('bad input gets a readable error', async () => {
  const noTitle = await call('POST', '/missions', { ...YOGA, title: '  ' });
  assert.deepEqual([noTitle.status, noTitle.body.error], [400, 'Mission name is required']);
  assert.equal((await call('POST', '/missions', { ...YOGA, category: 'heists' })).status, 400);
  assert.equal((await call('GET', '/state', undefined, { 'X-Local-Date': '2020-01-01' })).status, 400);
  assert.equal((await call('DELETE', '/missions/999')).status, 404);
});

test('every starter pack loads into its own category', async () => {
  const before = (await call('GET', '/state')).body.missions.length;
  let added = 0;
  for (const [name, category, size] of [['yoga', 'story', 7], ['gym', 'activities', 3], ['german', 'exploration', 4]]) {
    const { status, body } = await call('POST', `/starter-packs/${name}`);
    assert.equal(status, 200);
    added += size;
    assert.equal(body.missions.length, before + added);
    assert.equal(body.missions.filter((m) => m.category === category && m.isNew).length >= size, true);
  }
  assert.equal((await call('POST', '/starter-packs/constructor')).status, 404);
});
