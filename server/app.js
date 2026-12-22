import express from 'express';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { createAuth } from './auth.js';
import { STARTER_PACKS } from './starterPacks.js';
import { createStore, NotFound } from './store.js';
import { BadRequest, parseMission, parseName, parseToday } from './validate.js';

/** `login` holds the options of createAuth(), apart from the database. */
export function createApp({ db, login, staticDir }) {
  const app = express();
  const auth = createAuth({ db, ...login });
  const store = createStore(db);

  app.disable('x-powered-by');
  app.set('trust proxy', 'loopback, uniquelocal'); // the reverse proxy on the same host
  app.use((req, res, next) => {
    res.set({
      'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'",
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'same-origin',
    });
    next();
  });
  app.use(express.json({ limit: '50kb' }));

  app.get('/api/health', (req, res) => res.json({ ok: true }));
  app.post('/api/login/code', auth.requestCode);
  app.post('/api/login/verify', auth.verifyCode);
  app.post('/api/logout', auth.logout);

  const api = express.Router();
  api.use(auth.requireSession);
  api.use((req, res, next) => {
    req.today = parseToday(req.get('X-Local-Date'));
    next();
  });

  // Runs the change for the signed-in user, then answers with their full, fresh state.
  const change = (action) => (req, res) => {
    action(req.userId, req);
    res.json(store.getState(req.userId, req.today));
  };
  const id = (req) => Number(req.params.id);

  api.get('/state', change(() => {}));
  api.put('/me', change((user, req) => store.setName(user, parseName(req.body?.name))));
  api.post('/starter-packs/:name', change((user, req) => {
    const { name } = req.params;
    if (!Object.hasOwn(STARTER_PACKS, name)) throw new NotFound('That starter pack does not exist');
    store.createMissions(user, STARTER_PACKS[name].map(parseMission));
  }));
  api.post('/missions', change((user, req) => store.createMission(user, parseMission(req.body))));
  api.put('/missions/:id', change((user, req) => store.updateMission(user, id(req), parseMission(req.body))));
  api.delete('/missions/:id', change((user, req) => store.deleteMission(user, id(req))));
  api.post('/missions/:id/seen', change((user, req) => store.markSeen(user, id(req))));
  api.post('/missions/:id/completion', change((user, req) => store.completeMission(user, id(req), req.today)));
  api.delete('/missions/:id/completion', change((user, req) => store.undoMission(user, id(req), req.today)));
  api.put('/objectives/:id', change((user, req) => store.setObjective(user, id(req), req.body?.done === true, req.today)));
  api.put('/active', change((user, req) => store.setActive(user, req.body?.missionId ?? null)));
  api.use((req, res) => res.status(404).json({ error: 'Not found' }));
  app.use('/api', api);

  if (staticDir && existsSync(staticDir)) {
    app.use('/assets', express.static(join(staticDir, 'assets'), { immutable: true, maxAge: '1y' }));
    app.use(express.static(staticDir));
  }

  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    if (err instanceof NotFound) return res.status(404).json({ error: err.message });
    if (err instanceof BadRequest || err.type?.startsWith('entity.')) {
      return res.status(400).json({ error: err.message });
    }
    console.error(err);
    return res.status(500).json({ error: 'Something failed on the server' });
  });

  return app;
}
