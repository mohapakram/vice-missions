import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createApp } from './app.js';
import { openDb } from './db.js';
import { bridgeSender, terminalSender, whatsappSender } from './whatsapp.js';

const { env } = process;
const production = env.NODE_ENV === 'production';
const port = Number(env.PORT ?? 3000);
const dbPath = env.DB_PATH ?? 'data/missions.db';

// Without WhatsApp settings, codes are printed to the terminal. Never do that in production.
const required = ['SESSION_SECRET'];
if (!env.WA_BRIDGE_TOKEN_FILE && (production || env.WHATSAPP_TOKEN)) {
  required.push('WHATSAPP_TOKEN', 'WHATSAPP_PHONE_NUMBER_ID', 'WHATSAPP_TEMPLATE');
}
const missing = required.filter((name) => !env[name]);
if (missing.length > 0) {
  console.error(`Set ${missing.join(', ')} (see .env.example).`);
  process.exit(1);
}

const maxPerDay = Number(env.MAX_CODES_PER_DAY || 200);
if (!Number.isInteger(maxPerDay)) {
  console.error('MAX_CODES_PER_DAY must be a whole number.');
  process.exit(1);
}

let sendCode = terminalSender;
if (env.WA_BRIDGE_TOKEN_FILE) {
  sendCode = bridgeSender(env.WA_BRIDGE_TOKEN_FILE);
} else if (env.WHATSAPP_TOKEN) {
  sendCode = whatsappSender({
    token: env.WHATSAPP_TOKEN,
    phoneNumberId: env.WHATSAPP_PHONE_NUMBER_ID,
    template: env.WHATSAPP_TEMPLATE,
    language: env.WHATSAPP_LANGUAGE || 'en_US',
  });
}

mkdirSync(dirname(dbPath), { recursive: true });
const db = openDb(dbPath);
const app = createApp({
  db,
  login: {
    secret: env.SESSION_SECRET,
    secureCookie: production, // browsers drop secure cookies over plain HTTP
    maxPerDay,
    sendCode,
  },
  staticDir: join(import.meta.dirname, '../dist'),
});

const server = app.listen(port, () => console.log(`Listening on port ${port}`));

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => server.close(() => {
    db.close();
    process.exit(0);
  }));
}
