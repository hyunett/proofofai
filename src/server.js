require('./env');
const path = require('node:path');
const express = require('express');
const db = require('./db');
const { RUBRICS, SELF_QUESTIONS, getRubric } = require('./rubrics');
const { evaluate } = require('./evaluator');
const auth = require('./auth');
const roster = require('./roster');
const oral = require('./oral');

const app = express();
app.set('trust proxy', 1); // 배포 시 HTTPS 프록시 뒤에서 동작
const PORT = Number(process.env.PORT) || 3000;
const TEACHER_CODE = process.env.TEACHER_CODE || 'PROOF-TEACHER';
if (process.env.NODE_ENV === 'production' && !process.env.TEACHER_CODE) {
  console.error('배포 환경에서는 TEACHER_CODE 환경 변수를 꼭 정해 주세요. (기본값이면 누구나 교사로 가입할 수 있어요)');
  process.exit(1);
}
// 교사가 명단으로 등록하는 학교라면 ALLOW_STUDENT_SIGNUP=false 로 학생 자가 가입을 막을 수 있어요.
const ALLOW_STUDENT_SIGNUP = process.env.ALLOW_STUDENT_SIGNUP !== 'false';
const PUBLIC = path.join(__dirname, '..', 'public');

app.disable('x-powered-by');
app.use(express.json({ limit: '25mb' }));
app.use(auth.loadUser);

const parseRow = (r) => r && {
  ...r,
  self_assessment: JSON.parse(r.self_assessment),
  scores: JSON.parse(r.scores),
  result: JSON.parse(r.result),
};
const bad = (res, msg, code = 400) => res.status(code).json({ error: msg });

// ───────────── 인증 ─────────────
app.post('/api/auth/signup', (req, res) => {
  const { role, name, password } = req.body || {};
  if (!name?.trim() || !password) return bad(res, '이름과 비밀번호를 입력하세요.');
  if (password.length < 6) return bad(res, '비밀번호는 6자 이상이어야 합니다.');

  let loginId, grade = null, classNo = null, number = null, studentNo = null;
  if (role === 'student') {
    if (!ALLOW_STUDENT_SIGNUP) return bad(res, '학생 계정은 선생님이 만들어 드려요. 선생님께 학번과 비밀번호를 받아 주세요.', 403);
    studentNo = String(req.body.student_no || '').trim();
    if (!/^[1-6]\d{4}$/.test(studentNo)) return bad(res, '학번은 5자리 숫자입니다. (예: 30215 → 3학년 2반 15번)');
    grade = Number(studentNo[0]); classNo = Number(studentNo.slice(1, 3)); number = Number(studentNo.slice(3));
    if (!classNo || !number) return bad(res, '반과 번호는 01 이상이어야 합니다.');
    loginId = studentNo;
  } else if (role === 'teacher') {
    if (req.body.teacher_code !== TEACHER_CODE) return bad(res, '교사 인증 코드가 올바르지 않습니다.', 403);
    loginId = String(req.body.login_id || '').trim();
    if (!/^[a-zA-Z0-9_.-]{4,30}$/.test(loginId)) return bad(res, '아이디는 영문·숫자 4~30자입니다.');
  } else return bad(res, '역할을 선택하세요.');

  if (db.prepare('SELECT 1 FROM users WHERE login_id = ?').get(loginId)) return bad(res, '이미 가입된 학번/아이디입니다.', 409);
  const { lastInsertRowid } = db.prepare(
    `INSERT INTO users (role, login_id, name, password_hash, student_no, grade, class_no, number) VALUES (?,?,?,?,?,?,?,?)`
  ).run(role, loginId, name.trim(), auth.hashPassword(password), studentNo, grade, classNo, number);
  auth.createSession(res, Number(lastInsertRowid));
  res.json({ ok: true, role });
});

app.post('/api/auth/login', (req, res) => {
  const { login_id, password } = req.body || {};
  const u = db.prepare('SELECT * FROM users WHERE login_id = ?').get(String(login_id || '').trim());
  if (!u || !auth.verifyPassword(String(password || ''), u.password_hash)) return bad(res, '학번(아이디) 또는 비밀번호가 올바르지 않습니다.', 401);
  auth.createSession(res, u.id);
  res.json({ ok: true, role: u.role, must_change_pw: Boolean(u.must_change_pw) });
});

app.post('/api/me/password', auth.requireRole('student', 'teacher'), (req, res) => {
  const { current, next } = req.body || {};
  const u = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(req.user.id);
  if (!auth.verifyPassword(String(current || ''), u.password_hash)) return bad(res, '지금 비밀번호가 맞지 않아요.');
  if (String(next || '').length < 6) return bad(res, '새 비밀번호는 6자 이상으로 정해 주세요.');
  if (next === current) return bad(res, '지금 비밀번호와 다른 비밀번호로 정해 주세요.');
  db.prepare('UPDATE users SET password_hash = ?, must_change_pw = 0 WHERE id = ?').run(auth.hashPassword(next), req.user.id);
  res.json({ ok: true });
});

app.post('/api/auth/logout', (req, res) => { auth.destroySession(req, res); res.json({ ok: true }); });
app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.get('/api/me', (req, res) => res.json({ user: req.user, allowStudentSignup: ALLOW_STUDENT_SIGNUP }));

// ───────────── 루브릭 ─────────────
app.get('/api/rubrics', (_req, res) => res.json({ rubrics: RUBRICS, selfQuestions: SELF_QUESTIONS }));

// ───────────── 평가 (학생) ─────────────
const lastSubmit = new Map();
app.post('/api/evaluations', auth.requireRole('student'), async (req, res) => {
  const { rubric_id, transcript, self_assessment, note, title } = req.body || {};
  const rubric = getRubric(rubric_id);
  if (!rubric) return bad(res, '루브릭을 선택하세요.');
  const text = String(transcript || '').trim();
  if (text.length < 50) return bad(res, '대화 기록이 너무 짧습니다. 대화 전체를 붙여넣어 주세요.');
  if (text.length > 200_000) return bad(res, '대화 기록이 너무 깁니다. (최대 20만 자)');
  const self = Array.isArray(self_assessment) ? self_assessment.map(Number) : [];
  if (self.length !== SELF_QUESTIONS.length || self.some((v) => !(v >= 1 && v <= 5))) return bad(res, '자기평가 문항에 모두 응답해 주세요.');

  const now = Date.now();
  if (now - (lastSubmit.get(req.user.id) || 0) < 15_000) return bad(res, '잠시 후 다시 시도해 주세요.', 429);
  lastSubmit.set(req.user.id, now);

  try {
    const out = await evaluate({ transcript: text, rubric, self, note: String(note || '').slice(0, 2000) });
    const { lastInsertRowid } = db.prepare(
      `INSERT INTO evaluations (user_id, rubric_id, title, transcript, self_assessment, note, scores, total, result, evaluator)
       VALUES (?,?,?,?,?,?,?,?,?,?)`
    ).run(req.user.id, rubric.id, String(title || '').slice(0, 100) || null, text, JSON.stringify(self),
      String(note || '').slice(0, 2000), JSON.stringify(out.scores), out.total, JSON.stringify(out.result), out.evaluator);
    res.json({ id: Number(lastInsertRowid) });
  } catch (err) {
    console.error(err);
    lastSubmit.delete(req.user.id);
    bad(res, '평가 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.', 500);
  }
});

app.get('/api/evaluations/:id', auth.requireRole('student', 'teacher'), (req, res) => {
  const row = parseRow(db.prepare(
    `SELECT e.*, u.name, u.student_no, r.name AS rubric_name FROM evaluations e
     JOIN users u ON u.id = e.user_id JOIN rubrics r ON r.id = e.rubric_id WHERE e.id = ?`
  ).get(Number(req.params.id)));
  if (!row || (req.user.role === 'student' && row.user_id !== req.user.id)) return bad(res, '평가를 찾을 수 없습니다.', 404);
  const prev = db.prepare(`SELECT total FROM evaluations WHERE user_id = ? AND id < ? ORDER BY id DESC LIMIT 1`).get(row.user_id, row.id);
  res.json({ evaluation: row, previousTotal: prev?.total ?? null, selfQuestions: SELF_QUESTIONS });
});

const listForUser = (userId) => db.prepare(
  `SELECT e.id, e.rubric_id, r.name AS rubric_name, e.title, e.total, e.scores, e.self_assessment, e.result, e.evaluator, e.created_at
   FROM evaluations e JOIN rubrics r ON r.id = e.rubric_id WHERE e.user_id = ? ORDER BY e.created_at, e.id`
).all(userId).map((r) => ({ ...r, scores: JSON.parse(r.scores), self_assessment: JSON.parse(r.self_assessment), result: JSON.parse(r.result) }));

app.get('/api/my/evaluations', auth.requireRole('student'), (req, res) => res.json({ evaluations: listForUser(req.user.id) }));

// ───────────── 교사 대시보드 ─────────────
app.get('/api/teacher/classes', auth.requireRole('teacher'), (_req, res) => {
  res.json({
    classes: db.prepare(
      `SELECT u.grade, u.class_no, COUNT(DISTINCT u.id) AS students, COUNT(e.id) AS evaluations
       FROM users u LEFT JOIN evaluations e ON e.user_id = u.id
       WHERE u.role = 'student' GROUP BY u.grade, u.class_no ORDER BY u.grade, u.class_no`
    ).all(),
  });
});

function classData(grade, classNo) {
  const students = db.prepare(
    `SELECT id, name, student_no, number FROM users WHERE role='student' AND grade=? AND class_no=? ORDER BY number`
  ).all(grade, classNo);
  const evals = db.prepare(
    `SELECT e.id, e.user_id, e.rubric_id, e.total, e.scores, e.result, e.created_at FROM evaluations e
     JOIN users u ON u.id = e.user_id WHERE u.grade=? AND u.class_no=? ORDER BY e.created_at, e.id`
  ).all(grade, classNo).map((e) => ({ ...e, scores: JSON.parse(e.scores), result: JSON.parse(e.result) }));

  const byStudent = new Map(students.map((s) => [s.id, []]));
  for (const e of evals) byStudent.get(e.user_id)?.push(e);

  const rows = students.map((s) => {
    const list = byStudent.get(s.id);
    const first = list[0], last = list.at(-1);
    const pct = (e) => e && e.scores.reduce((a, c) => a + c.score, 0) / e.scores.reduce((a, c) => a + c.max, 0) * 100;
    const weakest = last && [...last.scores].sort((a, b) => a.score / a.max - b.score / b.max)[0];
    return {
      ...s,
      count: list.length,
      first: first ? Math.round(pct(first)) : null,
      latest: last ? Math.round(pct(last)) : null,
      change: list.length > 1 ? Math.round(pct(last) - pct(first)) : null,
      dependency: last?.result.dependency?.level ?? null,
      weakest: weakest?.title ?? null,
      last_at: last?.created_at ?? null,
      trend: list.map((e) => Math.round(pct(e))),
    };
  });

  // 날짜별 반 평균 (100점 환산)
  const byDay = new Map();
  for (const e of evals) {
    const day = e.created_at.slice(0, 10);
    const p = e.scores.reduce((a, c) => a + c.score, 0) / e.scores.reduce((a, c) => a + c.max, 0) * 100;
    byDay.set(day, [...(byDay.get(day) || []), p]);
  }
  const trend = [...byDay].map(([day, ps]) => ({ day, avg: Math.round(ps.reduce((a, b) => a + b, 0) / ps.length), n: ps.length }));

  // 기준별 평균 (각 학생 최근 평가, % 환산) — 첫 평가 대비 비교
  const crit = {};
  const add = (bucket, e) => e?.scores.forEach((c) => {
    crit[c.key] ||= { key: c.key, title: c.title, first: [], latest: [] };
    crit[c.key][bucket].push((c.score / c.max) * 100);
  });
  for (const list of byStudent.values()) { add('first', list[0]); add('latest', list.at(-1)); }
  const avg = (a) => (a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : null);
  const criteria = Object.values(crit).map((c) => ({ key: c.key, title: c.title, first: avg(c.first), latest: avg(c.latest) }));

  const dep = { 낮음: 0, 적정: 0, 높음: 0 };
  rows.forEach((r) => r.dependency && dep[r.dependency]++);

  const evaluated = rows.filter((r) => r.count);
  const changed = rows.filter((r) => r.change !== null);
  return {
    grade, class_no: classNo,
    summary: {
      students: students.length,
      evaluated: evaluated.length,
      evaluations: evals.length,
      avgLatest: avg(evaluated.map((r) => r.latest)),
      avgChange: changed.length ? Math.round(changed.reduce((a, r) => a + r.change, 0) / changed.length) : null,
    },
    trend, criteria, dependency: dep, students: rows,
  };
}

app.get('/api/teacher/class', auth.requireRole('teacher'), (req, res) => {
  const grade = Number(req.query.grade), classNo = Number(req.query.class);
  if (!grade || !classNo) return bad(res, '학년과 반을 선택하세요.');
  res.json(classData(grade, classNo));
});

app.get('/api/teacher/students/:id', auth.requireRole('teacher'), (req, res) => {
  const s = db.prepare(`SELECT id, name, student_no, grade, class_no, number FROM users WHERE id=? AND role='student'`).get(Number(req.params.id));
  if (!s) return bad(res, '학생을 찾을 수 없습니다.', 404);
  res.json({ student: s, evaluations: listForUser(s.id) });
});

app.get('/api/teacher/export.csv', auth.requireRole('teacher'), (req, res) => {
  const d = classData(Number(req.query.grade), Number(req.query.class));
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [['학번', '이름', '평가 횟수', '첫 점수', '최근 점수', '변화', 'AI 의존도', '보완 영역', '최근 평가일'].map(esc).join(',')]
    .concat(d.students.map((s) => [s.student_no, s.name, s.count, s.first, s.latest, s.change, s.dependency, s.weakest, s.last_at].map(esc).join(',')));
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="proofofai_${d.grade}-${d.class_no}.csv"`);
  res.send('﻿' + lines.join('\n'));
});


// ───────────── 학생 명단 관리 (교사) ─────────────
app.get('/api/teacher/roster/template.xlsx', auth.requireRole('teacher'), async (_req, res) => {
  const buf = await roster.templateWorkbook();
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent('학생명단_양식.xlsx')}`);
  res.send(Buffer.from(buf));
});

app.get('/api/teacher/roster', auth.requireRole('teacher'), (req, res) => {
  const grade = Number(req.query.grade), classNo = Number(req.query.class);
  res.json({ students: db.prepare(
    `SELECT u.id, u.student_no, u.name, u.number, u.must_change_pw, u.created_at,
            (SELECT COUNT(*) FROM evaluations e WHERE e.user_id = u.id) AS evaluations
     FROM users u WHERE u.role='student' AND u.grade=? AND u.class_no=? ORDER BY u.number`
  ).all(grade, classNo) });
});

async function readUpload(body) {
  const { file, filename } = body || {};
  if (!file || !filename) throw Object.assign(new Error('파일을 골라 주세요.'), { status: 400 });
  const buf = Buffer.from(String(file), 'base64');
  if (buf.length > 5_000_000) throw Object.assign(new Error('파일이 너무 커요. (최대 5MB)'), { status: 400 });
  return roster.parseRoster(buf, filename);
}
const existingByNo = () => new Map(db.prepare(`SELECT id, student_no, name FROM users WHERE role='student'`).all().map((u) => [u.student_no, u]));
const teacherIds = () => new Set(db.prepare(`SELECT login_id FROM users WHERE role='teacher'`).all().map((u) => u.login_id));

// 1단계: 올린 파일을 미리 보여주기 (아직 저장하지 않음)
app.post('/api/teacher/roster/preview', auth.requireRole('teacher'), async (req, res) => {
  try {
    const { rows, hasPasswordColumn } = await readUpload(req.body);
    const existing = existingByNo(), teachers = teacherIds();
    res.json({ hasPasswordColumn, rows: rows.map((r) => {
      if (!r.error && teachers.has(r.student_no)) r.error = '교사 아이디와 겹쳐요';
      const ex = existing.get(r.student_no);
      return { ...r, password: r.password ? '•'.repeat(r.password.length) : '', status: r.error ? 'error' : ex ? 'exists' : 'new', existing_name: ex?.name ?? null };
    }) });
  } catch (e) { bad(res, e.message, e.status || 400); }
});

function assignPassword(mode, common, given) {
  if (given) return given;
  if (mode === 'common') return common;
  return roster.randomPassword();
}
function checkMode(mode, common) {
  if (!['random', 'common'].includes(mode)) return '비밀번호 정하는 방식을 골라 주세요.';
  if (mode === 'common' && String(common || '').length < 4) return '공통 비밀번호는 4자 이상이어야 해요.';
  return null;
}

// 2단계: 실제로 등록하기
app.post('/api/teacher/roster/import', auth.requireRole('teacher'), async (req, res) => {
  const { mode, common_password, update_existing } = req.body || {};
  const modeErr = checkMode(mode, common_password);
  if (modeErr) return bad(res, modeErr);
  try {
    const { rows } = await readUpload(req.body);
    const existing = existingByNo(), teachers = teacherIds();
    const insert = db.prepare(`INSERT INTO users (role, login_id, name, password_hash, student_no, grade, class_no, number, must_change_pw)
      VALUES ('student',?,?,?,?,?,?,?,1)`);
    const rename = db.prepare('UPDATE users SET name = ? WHERE id = ?');
    const results = db.transaction(() => rows.map((r) => {
      if (r.error || teachers.has(r.student_no)) return { student_no: r.student_no, name: r.name, status: 'error', reason: r.error || '교사 아이디와 겹쳐요' };
      const ex = existing.get(r.student_no);
      if (ex) {
        if (update_existing && ex.name !== r.name) { rename.run(r.name, ex.id); return { student_no: r.student_no, name: r.name, status: 'updated' }; }
        return { student_no: r.student_no, name: ex.name, status: 'skipped' };
      }
      const pw = assignPassword(mode, common_password, r.password);
      insert.run(r.student_no, r.name, auth.hashPassword(pw), r.student_no,
        Number(r.student_no[0]), Number(r.student_no.slice(1, 3)), Number(r.student_no.slice(3)));
      return { student_no: r.student_no, name: r.name, status: 'created', password: pw };
    }));
    res.json({ results });
  } catch (e) { console.error(e); bad(res, e.message, e.status || 500); }
});

// 비밀번호 일괄 초기화
app.post('/api/teacher/roster/reset', auth.requireRole('teacher'), (req, res) => {
  const { ids, mode, common_password } = req.body || {};
  const modeErr = checkMode(mode, common_password);
  if (modeErr) return bad(res, modeErr);
  if (!Array.isArray(ids) || !ids.length) return bad(res, '학생을 한 명 이상 골라 주세요.');
  const find = db.prepare(`SELECT id, student_no, name FROM users WHERE id = ? AND role = 'student'`);
  const update = db.prepare('UPDATE users SET password_hash = ?, must_change_pw = 1 WHERE id = ?');
  const logout = db.prepare('DELETE FROM sessions WHERE user_id = ?');
  const results = db.transaction(() => ids.map(Number).map((id) => find.get(id)).filter(Boolean).map((s) => {
    const pw = assignPassword(mode, common_password);
    update.run(auth.hashPassword(pw), s.id);
    logout.run(s.id);
    return { student_no: s.student_no, name: s.name, password: pw };
  }));
  res.json({ results });
});

// ───────────── 페이지 ─────────────
oral.mount(app);

const pages = { '/': 'index.html', '/login': 'login.html', '/signup': 'signup.html', '/evaluate': 'evaluate.html',
  '/me': 'me.html', '/result': 'result.html', '/teacher': 'teacher.html', '/students': 'students.html', '/password': 'password.html',
  '/socratest': 'socratest.html', '/socratest/history': 'oral-history.html', '/socratest/room': 'oral-room.html', '/socratest/result': 'oral-result.html',
  '/socratest/tasks': 'oral-tasks.html', '/socratest/results': 'oral-results.html' };
for (const [route, file] of Object.entries(pages)) app.get(route, (_req, res) => res.sendFile(path.join(PUBLIC, file)));
app.use(express.static(PUBLIC, { extensions: ['html'] }));
// 외부 CDN 없이 동작하도록 폰트·차트 라이브러리를 직접 제공 (학교망 차단 대비)
app.use('/vendor/pretendard', express.static(path.join(__dirname, '..', 'node_modules', 'pretendard', 'dist', 'web', 'variable'), { maxAge: '30d' }));
app.get('/vendor/chart.umd.js', (_req, res) => res.sendFile(path.join(__dirname, '..', 'node_modules', 'chart.js', 'dist', 'chart.umd.js')));
app.use('/api', (_req, res) => bad(res, 'Not found', 404));

if (require.main === module) {
  db.init().then(() => {
    const server = app.listen(PORT, () => {
      console.log(`\n  Proof of AI 가 켜졌어요 → http://localhost:${PORT}\n`);
      if (!process.env.ANTHROPIC_API_KEY && !process.env.ANTHROPIC_AUTH_TOKEN) console.log('  · ANTHROPIC_API_KEY 없음: 규칙 기반 평가로 동작해요.');
      if (!process.env.TEACHER_CODE) console.log('  · TEACHER_CODE 미설정: 기본 교사 인증 코드(PROOF-TEACHER)를 쓰고 있어요.');
    });
    server.on('error', (e) => {
      if (e.code === 'EADDRINUSE') console.error(`\n  ${PORT}번 포트를 이미 다른 프로그램이 쓰고 있어요. .env 에서 PORT=3001 처럼 바꿔 보세요.\n`);
      else console.error(e);
      process.exit(1);
    });
  }).catch((e) => { console.error('DB를 여는 중 오류:', e); process.exit(1); });
}
module.exports = app;
