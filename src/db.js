// SQLite 저장소 (Node 22 내장 node:sqlite 사용 — 별도 네이티브 빌드 불필요)
const path = require('node:path');
const fs = require('node:fs');
const { DatabaseSync } = require('node:sqlite');
const { RUBRICS } = require('./rubrics');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '..', 'data', 'proofofai.db');
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

const db = new DatabaseSync(DB_PATH);
db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    role          TEXT NOT NULL CHECK (role IN ('student','teacher')),
    login_id      TEXT NOT NULL UNIQUE,      -- 학생: 학번, 교사: 아이디
    name          TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    student_no    TEXT,                      -- 5자리 학번 (예: 30215)
    grade         INTEGER,                   -- 학년
    class_no      INTEGER,                   -- 반
    number        INTEGER,                   -- 번호
    created_at    TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token      TEXT PRIMARY KEY,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS rubrics (
    id       TEXT PRIMARY KEY,
    name     TEXT NOT NULL,
    criteria TEXT NOT NULL                  -- JSON
  );

  CREATE TABLE IF NOT EXISTS evaluations (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id         INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    rubric_id       TEXT NOT NULL REFERENCES rubrics(id),
    title           TEXT,
    transcript      TEXT NOT NULL,
    self_assessment TEXT NOT NULL,          -- JSON [1..5] x5
    note            TEXT,
    scores          TEXT NOT NULL,          -- JSON [{id, score, max, level, evidence, comment}]
    total           INTEGER NOT NULL,
    result          TEXT NOT NULL,          -- JSON (summary, strengths, improvements, dependency...)
    evaluator       TEXT NOT NULL,          -- 'claude' | 'rule'
    created_at      TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_eval_user ON evaluations(user_id, created_at);
  CREATE INDEX IF NOT EXISTS idx_users_class ON users(grade, class_no);
`);

const upsertRubric = db.prepare(
  `INSERT INTO rubrics (id, name, criteria) VALUES (?, ?, ?)
   ON CONFLICT(id) DO UPDATE SET name = excluded.name, criteria = excluded.criteria`
);
for (const r of RUBRICS) upsertRubric.run(r.id, r.name, JSON.stringify(r.criteria));

db.exec(`DELETE FROM sessions WHERE expires_at < datetime('now')`);

module.exports = db;
