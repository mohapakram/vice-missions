import Database from 'better-sqlite3';

// completions.period / objective_checks.period is a YYYY-MM-DD date for repeating
// missions and the literal 'once' for one-off missions (see periodKey in progress.js).
const SCHEMA = `
  CREATE TABLE IF NOT EXISTS users (
    id             INTEGER PRIMARY KEY,
    phone          TEXT    NOT NULL UNIQUE,
    name           TEXT    NOT NULL DEFAULT '',
    active_mission INTEGER REFERENCES missions(id) ON DELETE SET NULL,
    created_at     TEXT    NOT NULL
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT    PRIMARY KEY,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS login_codes (
    phone      TEXT    PRIMARY KEY,
    code_hash  TEXT    NOT NULL,
    expires_at INTEGER NOT NULL,
    tries      INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS code_sends (
    id      INTEGER PRIMARY KEY,
    phone   TEXT    NOT NULL,
    ip      TEXT    NOT NULL,
    sent_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS missions (
    id         INTEGER PRIMARY KEY,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title      TEXT    NOT NULL,
    brief      TEXT    NOT NULL DEFAULT '',
    category   TEXT    NOT NULL,
    optional   INTEGER NOT NULL DEFAULT 0,
    chapter    INTEGER NOT NULL DEFAULT 1,
    badge      TEXT    NOT NULL DEFAULT '',
    repeat     TEXT    NOT NULL DEFAULT 'daily',
    per_week   INTEGER NOT NULL DEFAULT 3,
    target     INTEGER,
    reward     INTEGER NOT NULL DEFAULT 0,
    seen       INTEGER NOT NULL DEFAULT 0,
    created_at TEXT    NOT NULL
  );
  CREATE TABLE IF NOT EXISTS objectives (
    id         INTEGER PRIMARY KEY,
    mission_id INTEGER NOT NULL REFERENCES missions(id) ON DELETE CASCADE,
    text       TEXT    NOT NULL,
    position   INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS objective_checks (
    objective_id INTEGER NOT NULL REFERENCES objectives(id) ON DELETE CASCADE,
    period       TEXT    NOT NULL,
    PRIMARY KEY (objective_id, period)
  );
  CREATE TABLE IF NOT EXISTS completions (
    id           INTEGER PRIMARY KEY,
    mission_id   INTEGER NOT NULL REFERENCES missions(id) ON DELETE CASCADE,
    date         TEXT    NOT NULL,
    reward       INTEGER NOT NULL,
    completed_at TEXT    NOT NULL,
    UNIQUE (mission_id, date)
  );
  CREATE INDEX IF NOT EXISTS missions_by_user ON missions(user_id);
  CREATE INDEX IF NOT EXISTS objectives_by_mission ON objectives(mission_id);
`;

export function openDb(path) {
  const db = new Database(path);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  const columns = db.pragma('table_info(missions)').map((column) => column.name);
  if (columns.length > 0 && !columns.includes('user_id')) {
    db.close();
    throw new Error(`${path} is from the version with one shared password. Move it away to start with a new one.`);
  }
  db.exec(SCHEMA);
  return db;
}
