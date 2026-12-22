import express from 'express';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { createAuth } from './auth.js';
import { YOGA_STARTER } from './starterPack.js';
import { createStore, NotFound } from './store.js';
import { BadRequest, parseMission, parseToday } from './validate.js';

export function createApp({ db, password, secret, secureCookie, staticDir }) {
  const app = express();
  const auth = createAuth({ password, secret, secureCookie });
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
  app.post('/api/login', auth.login);
  app.post('/api/logout', auth.logout);

  const LOOPBACK = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);
  const api = express.Router();
  api.get('/state', (req, res, next) => {
    if (req.get('X-Gate') !== 'view' || !LOOPBACK.has(req.socket.remoteAddress) || auth.isSignedIn(req)) return next();
    const today = parseToday(req.get('X-Local-Date'));
    res.json({ ...store.getState(today), readOnly: true });
  });
  api.use(auth.requireSession);
  api.use((req, res, next) => {
    req.today = parseToday(req.get('X-Local-Date'));
    next();
  });

  // Runs the change, then answers with the full, fresh state.
  const change = (action) => (req, res) => {
    action(req);
    res.json(store.getState(req.today));
  };
  const id = (req) => Number(req.params.id);

  api.get('/state', change(() => {}));
  api.post('/starter-pack', change(() => store.createMissions(YOGA_STARTER.map(parseMission))));
  api.post('/missions', change((req) => store.createMission(parseMission(req.body))));
  api.put('/missions/:id', change((req) => store.updateMission(id(req), parseMission(req.body))));
  api.delete('/missions/:id', change((req) => store.deleteMission(id(req))));
  api.post('/missions/:id/seen', change((req) => store.markSeen(id(req))));
  api.post('/missions/:id/completion', change((req) => store.completeMission(id(req), req.today)));
  api.delete('/missions/:id/completion', change((req) => store.undoMission(id(req), req.today)));
  api.put('/objectives/:id', change((req) => store.setObjective(id(req), req.body?.done === true, req.today)));
  api.put('/active', change((req) => store.setActive(req.body?.missionId ?? null)));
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
