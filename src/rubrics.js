// 루브릭 정의. 각 기준의 key는 자기평가 문항(1~4번)과 연결됩니다.
const SELF_QUESTIONS = [
  { key: 'clarity', text: '막연한 질문 대신 구체적인 조건·맥락을 넣어 질문했다.' },
  { key: 'iteration', text: '첫 답변을 그대로 받지 않고 후속 질문으로 더 발전시켰다.' },
  { key: 'verification', text: 'AI 답의 사실·출처·오류 가능성을 의심하고 확인했다.' },
  { key: 'ownership', text: 'AI 답을 그대로 복사하지 않고 내 맥락에 맞게 바꿔 썼다.' },
  { key: 'agency', text: '이번 대화의 핵심 아이디어와 방향은 내가 주도했다.' },
];

const RUBRICS = [
  {
    id: 'default',
    name: 'AI 활용 역량 평가 (기본)',
    description: '모든 과제에 쓸 수 있는 균형형 기준',
    criteria: [
      { key: 'clarity', title: '질문의 명확성·구체성', max: 25,
        desc: '맥락·조건·대상을 갖춘 구체적인 질문을 했는가. 모호한 질문을 반복하지 않았는가.' },
      { key: 'iteration', title: '반복적 개선', max: 25,
        desc: '첫 답에 만족하지 않고 후속 질문으로 조건을 더해 답을 개선·구체화했는가.' },
      { key: 'verification', title: '비판적 검증', max: 25,
        desc: '출처·사실관계·오류 가능성을 점검하고 의심하며 교차 확인하려 했는가.' },
      { key: 'ownership', title: '주체적 활용·내재화', max: 25,
        desc: '답을 그대로 복사하지 않고 자신의 맥락에 맞게 재구성하고 부족한 부분을 직접 채웠는가.' },
    ],
  },
  {
    id: 'inquiry',
    name: '탐구·보고서 과제용',
    description: '사실 검증과 자기 언어화에 가중치를 둔 기준',
    criteria: [
      { key: 'clarity', title: '탐구 질문 설계', max: 20,
        desc: '탐구 목적·범위·조건을 분명히 하여 질문했는가.' },
      { key: 'iteration', title: '심화·확장 질문', max: 20,
        desc: '답을 바탕으로 반례·다른 관점·세부 근거를 추가로 요구하며 탐구를 깊게 했는가.' },
      { key: 'verification', title: '근거·출처 검증', max: 30,
        desc: '수치·인용·출처의 정확성을 의심하고, 원자료나 다른 자료로 교차 확인했는가.' },
      { key: 'ownership', title: '자기 언어화·결론 도출', max: 30,
        desc: '자신의 관찰·자료·생각을 더해 스스로 결론을 내리고, AI 문장을 자기 언어로 다시 썼는가.' },
    ],
  },
];

const getRubric = (id) => RUBRICS.find((r) => r.id === id);

module.exports = { RUBRICS, SELF_QUESTIONS, getRubric };
