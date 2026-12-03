// 데모 데이터 생성: node scripts/seed-demo.js
// 교사 teacher / teacher1234, 학생 학번 / student1234
require('../src/env');
const db = require('../src/db');
const { hashPassword } = require('../src/auth');
const { getRubric } = require('../src/rubrics');
const { normalize } = require('../src/evaluator');

const NAMES = ['김민준', '이서연', '박도윤', '최하윤', '정시우', '강지아', '조예준', '윤서아', '장하준', '임지유', '한은우', '오수아'];
const CLASSES = [[3, 1], [3, 2], [2, 1]];
let seed = 42;
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

const COMMENTS = {
  clarity: '대상과 목적을 밝히고 질문했어요.',
  iteration: '이어서 조건을 더해 답을 다듬었어요.',
  verification: '수치의 출처를 묻고 다른 자료와 비교해 봤어요.',
  ownership: '내 경험을 더해 내용을 다시 정리했어요.',
};
const TOPICS = ['환경 프로젝트 주제 탐색', '독서 감상문 구상', '과학 탐구 보고서 가설 설정', '역사 토론 자료 조사', '진로 탐색 보고서'];

async function main() {
await db.init();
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
        summary: '데모 데이터예요. 질문하고 확인하는 과정이 점점 구체적으로 바뀌고 있어요.',
        strengths: ['질문에 목적과 대상을 밝혔어요.', '답을 받은 뒤 조건을 더해 다시 물었어요.'],
        improvements: ['AI가 알려 준 수치는 원래 출처를 한 번 확인해 봐요.', '최종 결과물에 내가 관찰한 것을 더 넣어 봐요.'],
        self_gap_comment: '스스로 매긴 점수와 대화가 거의 같아요.', student_turns: 4 + Math.floor(rand() * 8),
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
// 소크라테스트 데모 과제
const tId = db.prepare(`SELECT id FROM users WHERE login_id = 'teacher'`).get().id;
if (!db.prepare('SELECT 1 FROM oral_tasks LIMIT 1').get()) {
  db.prepare(`INSERT INTO oral_tasks (teacher_id, title, description, domain, rubric, question_count) VALUES (?,?,?,?,?,?)`).run(tId,
    '머신러닝 분류 모델 탐구 보고서', '탐구 보고서(포스터 또는 줄글)를 올리고 현자AI와 10분쯤 이야기해요. AI 없이 내 말로 설명하면 돼요.', 'AI', JSON.stringify([
      { key: 'c1', title: '핵심 개념 이해', max: 30, desc: '사용한 모델이 어떻게 학습하고 예측하는지 자기 말로 설명한다.', concepts: ['지도학습', '학습 데이터와 테스트 데이터', '과적합'] },
      { key: 'c2', title: '데이터와 방법의 타당성', max: 25, desc: '데이터를 어떻게 모으고 전처리했는지, 왜 그 방법을 골랐는지 근거를 댄다.', concepts: ['데이터 편향', '전처리'] },
      { key: 'c3', title: '결과 해석과 검증', max: 25, desc: '지표의 의미와 한계를 알고, 결과가 맞는지 확인한 과정을 설명한다.', concepts: ['정확도', '혼동 행렬', '교차 검증'] },
      { key: 'c4', title: '한계와 윤리', max: 20, desc: '모델의 한계와 사회적 영향을 스스로 짚는다.', concepts: ['알고리즘 편향', '개인정보'] },
    ]), 5);
}
db.flush();
console.log('데모 데이터 생성 완료 — 교사: teacher / teacher1234, 학생: 30101 / student1234');
}
main();
