// 소크라테스트: 교사 과제·루브릭 관리, 학생 1:1 구술평가, 녹화 저장
const path = require('node:path');
const fs = require('node:fs');
const express = require('express');
const db = require('./db');
const auth = require('./auth');
const sage = require('./sage');

const DATA_DIR = path.dirname(path.resolve(process.env.DB_PATH || path.join(__dirname, '..', 'data', 'proofofai.db')));
const UPLOADS = path.join(DATA_DIR, 'uploads');
const RECORDINGS = path.join(DATA_DIR, 'recordings');
const DOMAINS = ['AI', 'SW', '프로그래밍', '기타'];
const REPORT_TYPES = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif', 'application/pdf': 'pdf' };

const bad = (res, msg, code = 400) => res.status(code).json({ error: msg });
const parseTask = (t) => t && { ...t, rubric: JSON.parse(t.rubric), require_screen: Boolean(t.require_screen), active: Boolean(t.active) };
const parseSession = (s) => s && { ...s, messages: JSON.parse(s.messages), result: s.result ? JSON.parse(s.result) : null };
const getTask = (id) => parseTask(db.prepare('SELECT * FROM oral_tasks WHERE id = ?').get(Number(id)));
const getSession = (id) => parseSession(db.prepare('SELECT * FROM oral_sessions WHERE id = ?').get(Number(id)));
const saveMessages = (id, messages) => db.prepare('UPDATE oral_sessions SET messages = ? WHERE id = ?').run(JSON.stringify(messages), id);

function canSee(user, session) {
  return user.role === 'teacher' || session.user_id === user.id;
}

function validateTask(body) {
  const title = String(body.title || '').trim();
  if (!title) return { error: '과제 이름을 적어 주세요.' };
  if (!DOMAINS.includes(body.domain)) return { error: '분야를 골라 주세요.' };
  const rubric = (Array.isArray(body.rubric) ? body.rubric : []).map((c, i) => ({
    key: `c${i + 1}`,
    title: String(c.title || '').trim().slice(0, 60),
    desc: String(c.desc || '').trim().slice(0, 500),
    max: Math.max(1, Math.min(100, Math.round(Number(c.max) || 0))),
    concepts: String(Array.isArray(c.concepts) ? c.concepts.join(',') : c.concepts || '').split(/[,\n]/).map((s) => s.trim()).filter(Boolean).slice(0, 12),
  })).filter((c) => c.title);
  if (!rubric.length) return { error: '루브릭 기준을 한 개 이상 적어 주세요.' };
  const qc = Math.max(3, Math.min(12, Math.round(Number(body.question_count) || 6)));
  return { task: { title: title.slice(0, 100), description: String(body.description || '').slice(0, 2000), domain: body.domain, rubric, question_count: qc,
    require_screen: body.require_screen ? 1 : 0, grade: Number(body.grade) || null, class_no: Number(body.class_no) || null } };
}

function mount(app) {
  fs.mkdirSync(UPLOADS, { recursive: true });
  fs.mkdirSync(RECORDINGS, { recursive: true });

  // ───── 교사: 과제와 루브릭 ─────
  app.get('/api/oral/tasks', auth.requireRole('student', 'teacher'), (req, res) => {
    const u = req.user;
    const rows = u.role === 'teacher'
      ? db.prepare(`SELECT t.*, (SELECT COUNT(*) FROM oral_sessions s WHERE s.task_id = t.id AND s.status = 'done') AS done_count
                    FROM oral_tasks t ORDER BY t.active DESC, t.created_at DESC`).all()
      : db.prepare(`SELECT * FROM oral_tasks WHERE active = 1 AND (grade IS NULL OR grade = ?) AND (class_no IS NULL OR class_no = ?)
                    ORDER BY created_at DESC`).all(u.grade, u.class_no);
    res.json({ tasks: rows.map(parseTask), domains: DOMAINS });
  });

  app.post('/api/oral/tasks', auth.requireRole('teacher'), (req, res) => {
    const { error, task } = validateTask(req.body || {});
    if (error) return bad(res, error);
    const { lastInsertRowid } = db.prepare(`INSERT INTO oral_tasks (teacher_id, title, description, domain, rubric, question_count, require_screen, grade, class_no)
      VALUES (?,?,?,?,?,?,?,?,?)`).run(req.user.id, task.title, task.description, task.domain, JSON.stringify(task.rubric), task.question_count, task.require_screen, task.grade, task.class_no);
    res.json({ id: Number(lastInsertRowid) });
  });

  app.put('/api/oral/tasks/:id', auth.requireRole('teacher'), (req, res) => {
    const existing = getTask(req.params.id);
    if (!existing) return bad(res, '과제를 찾을 수 없어요.', 404);
    if (req.body && Object.keys(req.body).length === 1 && 'active' in req.body) {
      db.prepare('UPDATE oral_tasks SET active = ? WHERE id = ?').run(req.body.active ? 1 : 0, existing.id);
      return res.json({ ok: true });
    }
    const { error, task } = validateTask(req.body || {});
    if (error) return bad(res, error);
    db.prepare(`UPDATE oral_tasks SET title=?, description=?, domain=?, rubric=?, question_count=?, require_screen=?, grade=?, class_no=? WHERE id=?`)
      .run(task.title, task.description, task.domain, JSON.stringify(task.rubric), task.question_count, task.require_screen, task.grade, task.class_no, existing.id);
    res.json({ ok: true });
  });

  app.get('/api/oral/tasks/:id', auth.requireRole('student', 'teacher'), (req, res) => {
    const t = getTask(req.params.id);
    if (!t || (req.user.role === 'student' && !t.active)) return bad(res, '과제를 찾을 수 없어요.', 404);
    res.json({ task: t });
  });

  // 교사: 과제별 응시 결과
  app.get('/api/teacher/oral/sessions', auth.requireRole('teacher'), (req, res) => {
    const where = ['1=1'], args = [];
    if (req.query.task_id) { where.push('s.task_id = ?'); args.push(Number(req.query.task_id)); }
    if (req.query.grade) { where.push('u.grade = ?'); args.push(Number(req.query.grade)); }
    if (req.query.class) { where.push('u.class_no = ?'); args.push(Number(req.query.class)); }
    const rows = db.prepare(`SELECT s.id, s.task_id, s.status, s.total, s.result, s.messages, s.created_at, s.finished_at, s.recording_cam,
        u.name, u.student_no, t.title AS task_title, t.rubric
      FROM oral_sessions s JOIN users u ON u.id = s.user_id JOIN oral_tasks t ON t.id = s.task_id
      WHERE ${where.join(' AND ')} ORDER BY s.created_at DESC`).all(...args);
    res.json({ sessions: rows.map((r) => {
      const result = r.result ? JSON.parse(r.result) : null;
      const max = JSON.parse(r.rubric).reduce((a, c) => a + c.max, 0);
      const msgs = JSON.parse(r.messages).filter((m) => m.role === 'student');
      return { id: r.id, task_id: r.task_id, task_title: r.task_title, name: r.name, student_no: r.student_no, status: r.status,
        pct: r.total != null ? Math.round((r.total / max) * 100) : null, understanding: result?.understanding ?? null,
        stuck: result?.stuck_points?.length ?? 0, answers: msgs.length,
        paste: msgs.reduce((a, m) => a + (m.meta?.paste_blocked || 0), 0), has_video: Boolean(r.recording_cam),
        created_at: r.created_at, finished_at: r.finished_at };
    }) });
  });

  // ───── 학생: 구술평가 ─────
  app.get('/api/oral/my', auth.requireRole('student'), (req, res) => {
    res.json({ sessions: db.prepare(`SELECT s.id, s.task_id, s.status, s.total, s.created_at, s.finished_at, t.title AS task_title, t.rubric, s.result
      FROM oral_sessions s JOIN oral_tasks t ON t.id = s.task_id WHERE s.user_id = ? ORDER BY s.created_at DESC`).all(req.user.id)
      .map((r) => ({ ...r, max: JSON.parse(r.rubric).reduce((a, c) => a + c.max, 0), rubric: undefined,
        understanding: r.result ? JSON.parse(r.result).understanding : null, result: undefined })) });
  });

  // 보고서 제출 → 첫 질문
  app.post('/api/oral/sessions', auth.requireRole('student'), async (req, res) => {
    const { task_id, report_text, file, filename, mime } = req.body || {};
    const task = getTask(task_id);
    if (!task || !task.active) return bad(res, '과제를 찾을 수 없어요.', 404);
    let reportType = 'text', reportFile = null, reportMime = null, text = null;
    if (file) {
      if (!REPORT_TYPES[mime]) return bad(res, '포스터는 PNG·JPG·WEBP 이미지나 PDF로 올려 주세요.');
      const buf = Buffer.from(String(file), 'base64');
      if (buf.length > 15_000_000) return bad(res, '파일이 너무 커요. 15MB 이하로 올려 주세요.');
      reportType = 'file'; reportMime = mime;
      reportFile = path.join(UPLOADS, `report-${req.user.id}-${Date.now()}.${REPORT_TYPES[mime]}`);
      fs.writeFileSync(reportFile, buf);
    } else {
      text = String(report_text || '').trim();
      if (text.length < 100) return bad(res, '보고서 내용을 100자 이상 붙여 넣거나, 포스터 파일을 올려 주세요.');
      text = text.slice(0, 60_000);
    }
    const { lastInsertRowid } = db.prepare(`INSERT INTO oral_sessions (task_id, user_id, report_type, report_text, report_file, report_mime, report_name)
      VALUES (?,?,?,?,?,?,?)`).run(task.id, req.user.id, reportType, text, reportFile, reportMime, filename ? String(filename).slice(0, 120) : null);
    res.json({ id: Number(lastInsertRowid) });
  });

  app.get('/api/oral/sessions/:id', auth.requireRole('student', 'teacher'), (req, res) => {
    const s = getSession(req.params.id);
    if (!s || !canSee(req.user, s)) return bad(res, '구술평가를 찾을 수 없어요.', 404);
    const u = db.prepare('SELECT name, student_no FROM users WHERE id = ?').get(s.user_id);
    const { report_file, recording_cam, recording_screen, ...rest } = s;
    res.json({ session: { ...rest, name: u.name, student_no: u.student_no, has_file: Boolean(report_file),
      has_cam: Boolean(recording_cam), has_screen: Boolean(recording_screen) }, task: getTask(s.task_id) });
  });

  // 첫 질문 받기 (카메라 동의 후 시작)
  app.post('/api/oral/sessions/:id/start', auth.requireRole('student'), async (req, res) => {
    const s = getSession(req.params.id);
    if (!s || s.user_id !== req.user.id) return bad(res, '구술평가를 찾을 수 없어요.', 404);
    if (s.messages.length) return res.json({ messages: s.messages, done: s.status === 'done' });
    const task = getTask(s.task_id);
    try {
      const turn = await sage.nextTurn(task, s);
      s.messages.push({ role: 'sage', text: turn.message, focus_key: turn.focus_key, intent: turn.intent, at: new Date().toISOString() });
      saveMessages(s.id, s.messages);
      res.json({ messages: s.messages, done: false });
    } catch (e) { console.error(e); bad(res, '현자AI가 질문을 준비하지 못했어요. 잠시 후 다시 시도해 주세요.', 500); }
  });

  // 답하기 → 다음 꼬리질문 또는 마무리
  const inFlight = new Set();
  app.post('/api/oral/sessions/:id/answer', auth.requireRole('student'), async (req, res) => {
    const s = getSession(req.params.id);
    if (!s || s.user_id !== req.user.id) return bad(res, '구술평가를 찾을 수 없어요.', 404);
    if (s.status === 'done') return bad(res, '이미 끝난 구술평가예요.');
    if (inFlight.has(s.id)) return bad(res, '앞선 답을 처리하고 있어요.', 429);
    const text = String(req.body?.text || '').trim().slice(0, 4000);
    if (!text) return bad(res, '답을 말하거나 적어 주세요.');
    const m = req.body?.meta || {};
    const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : undefined);
    const meta = {
      latency_ms: num(m.latency_ms), duration_ms: num(m.duration_ms), mode: m.mode === 'voice' ? 'voice' : 'text',
      paste_blocked: num(m.paste_blocked) || 0, copy_blocked: num(m.copy_blocked) || 0, blur_count: num(m.blur_count) || 0,
      gaze: m.gaze && typeof m.gaze === 'object' ? {
        samples: num(m.gaze.samples), away_ratio: num(m.gaze.away_ratio), down_ratio: num(m.gaze.down_ratio),
        noface_ratio: num(m.gaze.noface_ratio), longest_away_ms: num(m.gaze.longest_away_ms),
        timeline: Array.isArray(m.gaze.timeline) ? m.gaze.timeline.slice(0, 600).map((x) => String(x)[0]).join('') : undefined,
      } : undefined,
    };
    inFlight.add(s.id);
    try {
      s.messages.push({ role: 'student', text, meta, at: new Date().toISOString() });
      saveMessages(s.id, s.messages);
      const task = getTask(s.task_id);
      const turn = await sage.nextTurn(task, s);
      s.messages.push({ role: 'sage', text: turn.message, focus_key: turn.focus_key, intent: turn.intent, at: new Date().toISOString() });
      saveMessages(s.id, s.messages);
      if (turn.done) await finish(task, s);
      res.json({ message: s.messages.at(-1), done: Boolean(turn.done) });
    } catch (e) { console.error(e); bad(res, '현자AI가 답을 읽지 못했어요. 잠시 후 다시 보내 주세요.', 500); }
    finally { inFlight.delete(s.id); }
  });

  async function finish(task, s) {
    const out = await sage.finalReport(task, s);
    db.prepare(`UPDATE oral_sessions SET status='done', result=?, total=?, evaluator=?, finished_at=datetime('now') WHERE id=?`)
      .run(JSON.stringify(out.result), out.total, out.evaluator, s.id);
  }

  // 중간에 끝내기
  app.post('/api/oral/sessions/:id/finish', auth.requireRole('student'), async (req, res) => {
    const s = getSession(req.params.id);
    if (!s || s.user_id !== req.user.id) return bad(res, '구술평가를 찾을 수 없어요.', 404);
    if (s.status !== 'done') {
      if (!s.messages.some((m) => m.role === 'student')) return bad(res, '질문에 한 번 이상 답해야 끝낼 수 있어요.');
      try { await finish(getTask(s.task_id), s); } catch (e) { console.error(e); return bad(res, '결과를 정리하지 못했어요.', 500); }
    }
    res.json({ ok: true });
  });

  // 녹화 영상 올리기 (카메라·화면)
  app.post('/api/oral/sessions/:id/recording', auth.requireRole('student'),
    express.raw({ type: ['video/webm', 'video/mp4', 'application/octet-stream'], limit: '400mb' }), (req, res) => {
      const s = getSession(req.params.id);
      if (!s || s.user_id !== req.user.id) return bad(res, '구술평가를 찾을 수 없어요.', 404);
      const kind = req.query.kind === 'screen' ? 'screen' : 'cam';
      if (!req.body?.length) return bad(res, '영상이 비어 있어요.');
      const ext = String(req.headers['content-type']).includes('mp4') ? 'mp4' : 'webm';
      const file = path.join(RECORDINGS, `session-${s.id}-${kind}.${ext}`);
      fs.writeFileSync(file, req.body);
      db.prepare(`UPDATE oral_sessions SET recording_${kind} = ? WHERE id = ?`).run(file, s.id);
      res.json({ ok: true });
    });

  // 녹화 영상·보고서 보기 (교사, 본인)
  app.get('/api/oral/sessions/:id/recording/:kind', auth.requireRole('student', 'teacher'), (req, res) => {
    const s = db.prepare('SELECT user_id, recording_cam, recording_screen FROM oral_sessions WHERE id = ?').get(Number(req.params.id));
    if (!s || !canSee(req.user, s)) return bad(res, '찾을 수 없어요.', 404);
    const file = req.params.kind === 'screen' ? s.recording_screen : s.recording_cam;
    if (!file || !fs.existsSync(file)) return bad(res, '녹화 영상이 없어요.', 404);
    res.sendFile(file);
  });
  app.get('/api/oral/sessions/:id/report', auth.requireRole('student', 'teacher'), (req, res) => {
    const s = db.prepare('SELECT user_id, report_file, report_mime FROM oral_sessions WHERE id = ?').get(Number(req.params.id));
    if (!s || !canSee(req.user, s) || !s.report_file || !fs.existsSync(s.report_file)) return bad(res, '찾을 수 없어요.', 404);
    res.type(s.report_mime).sendFile(s.report_file);
  });

  // 얼굴 인식 모델·런타임 (시선 추적용, 외부 CDN 없이 제공)
  app.use('/vendor/mediapipe', express.static(path.join(__dirname, '..', 'node_modules', '@mediapipe', 'tasks-vision'), { maxAge: '30d' }));
  app.use('/vendor/models', express.static(path.join(__dirname, '..', 'assets', 'models'), { maxAge: '30d' }));
}

module.exports = { mount };
