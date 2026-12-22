import { localDate } from './dates.js';

export class SignedOut extends Error {}

async function request(method, path, body) {
  let res;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', 'X-Local-Date': localDate() },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error('No connection. Nothing was saved.');
  }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) throw new SignedOut();
  if (!res.ok) throw new Error(data.error ?? 'Something failed on the server');
  return data;
}

// Every call except the first three resolves to the full app state.
export const api = {
  requestCode: (phone) => request('POST', '/login/code', { phone }),
  verifyCode: (phone, code) => request('POST', '/login/verify', { phone, code }),
  logout: () => request('POST', '/logout'),
  saveName: (name) => request('PUT', '/me', { name }),
  getState: () => request('GET', '/state'),
  loadStarterPack: (name) => request('POST', `/starter-packs/${name}`),
  saveMission: (mission) => (mission.id
    ? request('PUT', `/missions/${mission.id}`, mission)
    : request('POST', '/missions', mission)),
  deleteMission: (id) => request('DELETE', `/missions/${id}`),
  markSeen: (id) => request('POST', `/missions/${id}/seen`),
  completeMission: (id) => request('POST', `/missions/${id}/completion`),
  undoMission: (id) => request('DELETE', `/missions/${id}/completion`),
  setObjective: (id, done) => request('PUT', `/objectives/${id}`, { done }),
  setActive: (missionId) => request('PUT', '/active', { missionId }),
};
