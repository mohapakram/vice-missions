import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createApp } from './app.js';
import { openDb } from './db.js';

const { APP_PASSWORD, SESSION_SECRET, NODE_ENV } = process.env;
const port = Number(process.env.PORT ?? 3000);
const dbPath = process.env.DB_PATH ?? 'data/missions.db';

if (!APP_PASSWORD || !SESSION_SECRET) {
  console.error('Set APP_PASSWORD and SESSION_SECRET (see .env.example).');
  process.exit(1);
}

mkdirSync(dirname(dbPath), { recursive: true });
const db = openDb(dbPath);
const app = createApp({
  db,
  password: APP_PASSWORD,
  secret: SESSION_SECRET,
  secureCookie: NODE_ENV === 'production', // browsers drop secure cookies over plain HTTP
  staticDir: join(import.meta.dirname, '../dist'),
});

const server = app.listen(port, () => console.log(`Listening on port ${port}`));

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => server.close(() => {
    db.close();
    process.exit(0);
  }));
}
