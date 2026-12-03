// 데모 데이터 생성: node scripts/seed-demo.js
// 교사 teacher / teacher1234, 학생 학번 / student1234
const db = require('../src/db');
const { hashPassword } = require('../src/auth');
const { getRubric } = require('../src/rubrics');
const { normalize } = require('../src/evaluator');

const NAMES = ['김민준', '이서연', '박도윤', '최하윤', '정시우', '강지아', '조예준', '윤서아', '장하준', '임지유', '한은우', '오수아'];
const CLASSES = [[3, 1], [3, 2], [2, 1]];
let seed = 42;
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

const COMMENTS = {
  clarity: '대상과 목적을 밝히고 질문했습니다.',
  iteration: '후속 질문으로 조건을 더해 답을 다듬었습니다.',
  verification: '수치의 출처를 묻고 다른 자료와 비교하려 했습니다.',
  ownership: '자신의 경험을 더해 내용을 다시 정리했습니다.',
};
const TOPICS = ['환경 프로젝트 주제 탐색', '독서 감상문 구상', '과학 탐구 보고서 가설 설정', '역사 토론 자료 조사', '진로 탐색 보고서'];

const pw = hashPassword('teacher1234');
db.prepare(`INSERT OR IGNORE INTO users (role, login_id, name, password_hash) VALUES ('teacher','teacher','김교사',?)`).run(pw);

const stuPw = hashPassword('student1234');
const insUser = db.prepare(`INSERT OR IGNORE INTO users (role, login_id, name, password_hash, student_no, grade, class_no, number) VALUES ('student',?,?,?,?,?,?,?)`);
const insEval = db.prepare(`INSERT INTO evaluations (user_id, rubric_id, title, transcript, self_assessment, note, scores, total, result, evaluator, created_at)
  VALUES (?,?,?,?,?,?,?,?,?,?, datetime('now', ?))`);

for (const [grade, cls] of CLASSES) {
  NAMES.forEach((name, i) => {
    const no = `${grade}${String(cls).padStart(2, '0')}${String(i + 1).padStart(2, '0')}`;
    insUser.run(no, name, stuPw, no, grade, cls, i + 1);
    const u = db.prepare('SELECT id FROM users WHERE login_id=?').get(no);
    if (db.prepare('SELECT 1 FROM evaluations WHERE user_id=?').get(u.id)) return;

    const n = i % 6 === 5 ? 0 : 1 + Math.floor(rand() * 5);
    let skill = 0.3 + rand() * 0.3;
    for (let k = 0; k < n; k++) {
      const rubric = getRubric(k % 3 === 2 ? 'inquiry' : 'default');
      const raw = {
        criteria: rubric.criteria.map((c) => ({ key: c.key, score: Math.round(c.max * Math.min(1, Math.max(0.1, skill + (rand() - 0.5) * 0.25))), evidence: '', comment: COMMENTS[c.key] })),
        summary: '데모 데이터입니다. 질문과 검증 과정이 점차 구체화되고 있습니다.',
        strengths: ['질문에 목적과 대상을 밝혔습니다.', '답을 받은 뒤 추가 조건을 요청했습니다.'],
        improvements: ['AI가 제시한 수치는 원 출처를 확인해 보세요.', '최종 결과물에 자신의 관찰을 더 넣어 보세요.'],
        self_gap_comment: '자기평가와 실제 대화가 대체로 일치합니다.', student_turns: 4 + Math.floor(rand() * 8),
      };
      const out = normalize(raw, rubric);
      const pct = out.total / rubric.criteria.reduce((a, c) => a + c.max, 0);
      out.result.dependency = { level: pct >= 0.7 ? '낮음' : pct >= 0.45 ? '적정' : '높음', reason: '데모 데이터' };
      const self = Array.from({ length: 5 }, () => 2 + Math.floor(rand() * 4));
      const daysAgo = Math.round(40 - (k * 40) / Math.max(n, 1) - rand() * 4);
      insEval.run(u.id, rubric.id, TOPICS[(i + k) % TOPICS.length], '나: (데모 대화 기록)\nAI: (데모 답변)', JSON.stringify(self), '',
        JSON.stringify(out.scores), out.total, JSON.stringify(out.result), 'rule', `-${daysAgo} days`);
      skill += 0.04 + rand() * 0.1;
    }
  });
}
console.log('데모 데이터 생성 완료 — 교사: teacher / teacher1234, 학생: 30101 / student1234');
