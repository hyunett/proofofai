// Vercel Serverless Function — POST /api/evaluate
// 브라우저가 보낸 채팅 기록을 Gemini로 평가하고 JSON으로 돌려준다.
// API 키는 서버 환경변수(GEMINI_API_KEY)에서만 읽으므로 브라우저에 노출되지 않는다.

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'POST 요청만 허용됩니다.' });
    return;
  }
  try {
    let body = req.body;
    if (typeof body === 'string') body = JSON.parse(body || '{}');
    if (!body || typeof body !== 'object') body = {};

    const { chatText, context, rubricName, criteria } = body;
    if (!chatText || !String(chatText).trim()) {
      res.status(400).json({ error: '평가할 채팅 내용이 비어 있습니다.' });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(500).json({ error: '서버에 GEMINI_API_KEY가 설정되어 있지 않습니다. Vercel 환경변수를 확인하세요.' });
      return;
    }
    const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

    const critList = (criteria || [])
      .map((c, i) => `${i + 1}. ${c.name} (만점 ${c.max}점): ${c.desc}`)
      .join('\n');

    const prompt = `당신은 고등학교 교사를 돕는 엄정하고 공정한 평가자입니다. 학생이 생성형 AI(ChatGPT/Claude/Gemini 등)와 나눈 대화 기록을, 아래 루브릭을 기준으로 평가하세요.

[루브릭: ${rubricName || '평가 루브릭'}]
${critList}

[평가 지침]
- 각 항목을 만점 범위 내에서 점수화하고, 그 근거가 되는 학생의 실제 발화/행동을 짚어 설명하세요.
- 학생이 AI에 '의존'했는지(스스로 사고·검증·재구성했는지, 아니면 그대로 받아 적었는지)를 특히 주의 깊게 보세요.
- 칭찬과 개선점은 추상적 표현 대신 구체적이고 바로 실행 가능한 조언으로 쓰세요.
- 모든 출력은 한국어로 작성하세요.${context ? `\n\n[학생 자기평가/추가 맥락]\n${context}` : ''}

[평가할 대화 기록]
"""
${String(chatText).slice(0, 20000)}
"""

아래 JSON 스키마로만 응답하세요(다른 설명이나 마크다운 금지):
{
  "overall": 0부터 100 사이 정수,
  "dependencyRisk": "low" 또는 "medium" 또는 "high",
  "dependencyComment": "AI 의존도에 대한 한 문장 평가",
  "criteria": [{"name": "항목명", "score": 정수, "max": 정수, "comment": "근거를 든 평가"}],
  "strengths": ["잘한 점", "..."],
  "improvements": ["개선할 점", "..."],
  "summary": "총평 2~3문장"
}`;

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
    const apiRes = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.4, responseMimeType: 'application/json' },
      }),
    });

    if (!apiRes.ok) {
      const t = await apiRes.text();
      res.status(502).json({ error: 'Gemini API 호출에 실패했습니다.', detail: t.slice(0, 600) });
      return;
    }

    const data = await apiRes.json();
    let text = '';
    try { text = data.candidates[0].content.parts[0].text || ''; } catch (e) { text = ''; }
    text = text.replace(/```json/g, '').replace(/```/g, '').trim();

    let parsed;
    try { parsed = JSON.parse(text); }
    catch (e) {
      res.status(502).json({ error: '평가 결과를 해석하지 못했습니다. 다시 시도해 주세요.', raw: text.slice(0, 600) });
      return;
    }

    res.status(200).json(parsed);
  } catch (e) {
    res.status(500).json({ error: '서버 오류가 발생했습니다.', detail: String(e).slice(0, 400) });
  }
};
