# Proof of AI

학생이 AI와 나눈 대화를 루브릭으로 평가해 **AI 활용 역량(의존도)** 을 기록하는 웹 서비스입니다.
베껴 쓰기가 아니라, 질문하고 검증하고 자기 것으로 만든 과정을 평가합니다.

## 기능
- **학생**: 학번(5자리)으로 가입하고 로그인 → 루브릭 선택 → 대화 붙여넣기(또는 .txt/.md 업로드) → 자기평가 5문항 → 결과
  - 결과 화면: 기준별 점수, 근거가 된 발화 인용, 자기평가 비교, 잘한 점/개선점, AI 의존도(낮음·적정·높음)
  - **내 기록**: 평가할 때마다 점수 변화가 쌓이고(총점/기준별 그래프), 학생은 자기 기록만 볼 수 있습니다
- **교사**: 인증 코드로 가입 → **반별 대시보드**
  - 학년·반 선택, 학번 검색
  - 참여율, 반 평균, 평균 성장, 날짜별 반 평균 추이, 기준별 평균(첫 평가와 최근 평가), 의존도 분포
  - 학생 표(정렬 가능, 스파크라인) → 학생을 누르면 그 학생의 점수 변화와 평가 상세를 볼 수 있습니다
  - CSV 내보내기
- 평가 엔진: Claude API(`claude-opus-5-5`, JSON 구조화 출력). API 키가 없거나 호출에 실패하면 **규칙 기반 평가**로 대신합니다. 결과에는 어떤 방식으로 평가했는지 표시됩니다.

## 실행
Node.js 22.9 이상이 필요합니다. DB는 Node에 내장된 SQLite를 쓰므로 따로 설치하지 않아도 됩니다.

```bash
npm install
cp .env.example .env   # ANTHROPIC_API_KEY, TEACHER_CODE 설정
npm run seed:demo      # (선택) 데모 데이터: 교사 teacher/teacher1234, 학생 30101/student1234
npm start              # http://localhost:3000
```
`npm start`를 실행하면 `.env` 파일을 자동으로 읽습니다.

## 구조
```
src/server.js     라우트(인증·평가·교사 API·CSV)
src/auth.js       scrypt 해시, HttpOnly 쿠키 세션, 역할별 접근 제어
src/evaluator.js  Claude 평가와 규칙 기반 대체 평가
src/rubrics.js    루브릭 2종과 자기평가 문항
src/db.js         SQLite 스키마
public/           화면 (Pretendard, Chart.js를 로컬로 제공해 외부 CDN이 필요 없음)
```

## 권한
| | 학생 | 교사 |
|---|---|---|
| 평가 제출 | ✓ | – |
| 내 평가 조회 | 본인 것만 | 모든 학생 |
| 반별 대시보드 / CSV | – | ✓ |

운영할 때는 `TEACHER_CODE`를 반드시 바꾸고, HTTPS 뒤에서 `NODE_ENV=production`으로 실행하세요.
