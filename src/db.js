// SQLite 저장소 — sql.js(WebAssembly) 사용.
// 네이티브 빌드나 최신 Node 기능 없이 Windows·macOS·Linux 어디서나 동작합니다.
// 메모리에서 쿼리하고, 쓰기가 생기면 파일(data/proofofai.db)로 저장합니다.
const path = require('node:path');
const fs = require('node:fs');
const initSqlJs = require('sql.js');
const { RUBRICS } = require('./rubrics');

const DB_PATH = path.resolve(process.env.DB_PATH || path.join(__dirname, '..', 'data', 'proofofai.db'));

let raw = null;
let saveTimer = null;

function saveNow() {
  clearTimeout(saveTimer); saveTimer = null;
  if (!raw) return;
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const tmp = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmp, Buffer.from(raw.export()));
  fs.renameSync(tmp, DB_PATH);
}
const scheduleSave = () => { if (!saveTimer && !inTx) saveTimer = setTimeout(saveNow, 150); };
let inTx = false;

const norm = (params) => params.map((v) => (v === undefined ? null : typeof v === 'boolean' ? Number(v) : v));

const db = {
  prepare(sql) {
    return {
      get(...params) {
        const s = raw.prepare(sql);
        try { s.bind(norm(params)); return s.step() ? s.getAsObject() : undefined; } finally { s.free(); }
      },
      all(...params) {
        const s = raw.prepare(sql);
        const rows = [];
        try { s.bind(norm(params)); while (s.step()) rows.push(s.getAsObject()); } finally { s.free(); }
        return rows;
      },
      run(...params) {
        raw.run(sql, norm(params));
        const changes = raw.getRowsModified();
        const lastInsertRowid = raw.exec('SELECT last_insert_rowid()')[0].values[0][0];
        scheduleSave();
        return { changes, lastInsertRowid };
      },
    };
  },
  exec(sql) { raw.exec(sql); scheduleSave(); },
  // 여러 쓰기를 하나로 묶기: 중간에 오류가 나면 전부 되돌립니다.
  transaction(fn) {
    raw.exec('BEGIN'); inTx = true;
    try { const out = fn(); raw.exec('COMMIT'); inTx = false; scheduleSave(); return out; }
    catch (e) { raw.exec('ROLLBACK'); inTx = false; throw e; }
  },
  flush: saveNow,
};

async function init() {
  if (raw) return db;
  const SQL = await initSqlJs({ locateFile: (f) => path.join(path.dirname(require.resolve('sql.js')), f) });
  raw = fs.existsSync(DB_PATH) ? new SQL.Database(fs.readFileSync(DB_PATH)) : new SQL.Database();
  raw.exec(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS users (
      id             INTEGER PRIMARY KEY AUTOINCREMENT,
      role           TEXT NOT NULL CHECK (role IN ('student','teacher')),
      login_id       TEXT NOT NULL UNIQUE,     -- 학생: 학번, 교사: 아이디
      name           TEXT NOT NULL,
      password_hash  TEXT NOT NULL,
      student_no     TEXT,                     -- 5자리 학번 (예: 30215)
      grade          INTEGER,
      class_no       INTEGER,
      number         INTEGER,
      must_change_pw INTEGER NOT NULL DEFAULT 0, -- 교사가 부여/초기화한 비밀번호면 1
      created_at     TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token      TEXT PRIMARY KEY,
      user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS rubrics (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, criteria TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS evaluations (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id         INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      rubric_id       TEXT NOT NULL REFERENCES rubrics(id),
      title           TEXT,
      transcript      TEXT NOT NULL,
      self_assessment TEXT NOT NULL,
      note            TEXT,
      scores          TEXT NOT NULL,
      total           INTEGER NOT NULL,
      result          TEXT NOT NULL,
      evaluator       TEXT NOT NULL,
      created_at      TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_eval_user ON evaluations(user_id, created_at);

    -- 소크라테스트: 교사가 만드는 구술평가 과제와 전문 루브릭
    CREATE TABLE IF NOT EXISTS oral_tasks (
      id             INTEGER PRIMARY KEY AUTOINCREMENT,
      teacher_id     INTEGER NOT NULL REFERENCES users(id),
      title          TEXT NOT NULL,
      description    TEXT,
      domain         TEXT NOT NULL,            -- AI · SW · 프로그래밍 · 기타
      rubric         TEXT NOT NULL,            -- JSON [{key,title,desc,max,concepts}]
      question_count INTEGER NOT NULL DEFAULT 6,
      require_screen INTEGER NOT NULL DEFAULT 0,
      grade          INTEGER,                  -- NULL이면 전체 학년
      class_no       INTEGER,                  -- NULL이면 전체 반
      active         INTEGER NOT NULL DEFAULT 1,
      created_at     TEXT NOT NULL DEFAULT (datetime('now'))
    );
    -- 학생 한 명의 1:1 구술평가 기록
    CREATE TABLE IF NOT EXISTS oral_sessions (
      id               INTEGER PRIMARY KEY AUTOINCREMENT,
      task_id          INTEGER NOT NULL REFERENCES oral_tasks(id),
      user_id          INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      report_type      TEXT NOT NULL,          -- text | file
      report_text      TEXT,
      report_file      TEXT,
      report_mime      TEXT,
      report_name      TEXT,
      status           TEXT NOT NULL DEFAULT 'in_progress',
      messages         TEXT NOT NULL DEFAULT '[]',
      result           TEXT,
      total            INTEGER,
      evaluator        TEXT,
      recording_cam    TEXT,
      recording_screen TEXT,
      created_at       TEXT NOT NULL DEFAULT (datetime('now')),
      finished_at      TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_oral_user ON oral_sessions(user_id, created_at);
    CREATE INDEX IF NOT EXISTS idx_oral_task ON oral_sessions(task_id);
    CREATE INDEX IF NOT EXISTS idx_users_class ON users(grade, class_no);
  `);
  // 이전 버전 DB 호환: 컬럼이 없으면 추가
  const cols = db.prepare('PRAGMA table_info(users)').all().map((c) => c.name);
  if (!cols.includes('must_change_pw')) raw.exec('ALTER TABLE users ADD COLUMN must_change_pw INTEGER NOT NULL DEFAULT 0');

  const up = db.prepare(`INSERT INTO rubrics (id, name, criteria) VALUES (?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET name = excluded.name, criteria = excluded.criteria`);
  for (const r of RUBRICS) up.run(r.id, r.name, JSON.stringify(r.criteria));
  raw.exec(`DELETE FROM sessions WHERE expires_at < datetime('now')`);
  saveNow();

  for (const sig of ['SIGINT', 'SIGTERM']) process.once(sig, () => { saveNow(); process.exit(0); });
  process.once('exit', saveNow);
  return db;
}

module.exports = db;
module.exports.init = init;
