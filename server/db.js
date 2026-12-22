import Database from 'better-sqlite3';

// completions.period / objective_checks.period is a YYYY-MM-DD date for repeating
// missions and the literal 'once' for one-off missions (see periodKey in progress.js).
const SCHEMA = `
  CREATE TABLE IF NOT EXISTS missions (
    id         INTEGER PRIMARY KEY,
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
  CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT);
`;

export function openDb(path) {
  const db = new Database(path);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.exec(SCHEMA);
  return db;
}
