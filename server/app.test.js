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

let db, server, base, cookie;

async function call(method, path, body, headers = {}) {
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', 'X-Local-Date': TODAY, Cookie: cookie ?? '', ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, body: await res.json(), headers: res.headers };
}

before(async () => {
  db = openDb(':memory:');
  const app = createApp({ db, password: 'hunter2', secret: 's', secureCookie: false });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://localhost:${server.address().port}/api`;
  const login = await call('POST', '/login', { password: 'hunter2' });
  cookie = login.headers.get('set-cookie').split(';')[0];
});
beforeEach(() => db.exec('DELETE FROM missions; DELETE FROM settings;'));
after(() => { server.close(); db.close(); });

test('data needs a valid session', async () => {
  assert.equal((await call('GET', '/state', undefined, { Cookie: '' })).status, 401);
  const [name, value] = cookie.split('=');
  const extended = `${name}=${Number(value.split('.')[0]) + 1}.${value.split('.')[1]}`;
  assert.equal((await call('GET', '/state', undefined, { Cookie: extended })).status, 401);
  assert.equal((await call('GET', '/state')).status, 200);
});

test('public visitors can view missions but only a signed-in editor can change them', async () => {
  const { body } = await call('POST', '/missions', YOGA);
  const guest = { Cookie: '', 'X-Gate': 'view' };
  const state = await call('GET', '/state', undefined, guest);
  assert.deepEqual(state.body, { ...body, readOnly: true });
  assert.equal((await call('POST', '/missions', YOGA, guest)).status, 401);
  assert.equal((await call('DELETE', `/missions/${body.missions[0].id}`, undefined, guest)).status, 401);
  assert.deepEqual((await call('GET', '/state', undefined, { 'X-Gate': 'view' })).body, body);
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

test('the yoga starter pack is valid', async () => {
  const { status, body } = await call('POST', '/starter-pack');
  assert.equal(status, 200);
  assert.equal(body.missions.filter((m) => m.optional).length, 2);
});

test('repeated wrong passwords are locked out', async () => {
  for (let i = 0; i < 5; i += 1) {
    assert.equal((await call('POST', '/login', { password: 'nope' })).status, 401);
  }
  assert.equal((await call('POST', '/login', { password: 'hunter2' })).status, 429);
});
