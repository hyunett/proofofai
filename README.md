# Proof of AI — AI 채팅 평가 시스템

학생이 ChatGPT·Claude·Gemini 등과 나눈 대화 기록을 붙여넣으면, 루브릭 기준으로
정량(점수)·정성(피드백) 평가를 돌려주는 웹 도구입니다. AI 의존 여부까지 짚어줍니다.

- 프런트엔드: `index.html` (빌드 불필요, 순수 HTML/CSS/JS)
- 백엔드: `api/evaluate.js` (Vercel 서버리스 함수 → Gemini API 호출)
- **API 키는 서버 환경변수에만 저장**되며 브라우저에 노출되지 않습니다.

## 폴더 구조
```
proofofai/
├─ index.html        # 화면(붙여넣기·루브릭·결과·성장 그래프)
├─ api/
│  └─ evaluate.js    # Gemini 호출 서버리스 함수
├─ .env.example      # 환경변수 예시
└─ .gitignore
```

---

## 배포 방법 (전체 4단계)

### 1단계 · Gemini API 키 발급 (무료)
1. https://aistudio.google.com 접속 → 구글 로그인
2. 좌측 **Get API key → Create API key** 클릭
3. 생성된 키 문자열을 복사해 둡니다. (이 키는 절대 코드나 깃허브에 넣지 마세요)

### 2단계 · GitHub에 올리기
**방법 A — 웹에서 (가장 쉬움)**
1. https://github.com → 우측 상단 **+ → New repository**
2. 이름을 `proofofai`로, Public/Private 아무거나 선택 후 **Create**
3. **uploading an existing file** 클릭 → 이 폴더의 파일을 전부 드래그해서 업로드 → **Commit**
   - `api` 폴더 구조가 유지되도록 `api/evaluate.js` 경로 그대로 올리세요.

**방법 B — 터미널(git)에서**
```bash
cd proofofai
git init
git add .
git commit -m "init: Proof of AI"
git branch -M main
git remote add origin https://github.com/<내아이디>/proofofai.git
git push -u origin main
```

### 3단계 · Vercel 배포
1. https://vercel.com → **Continue with GitHub**로 가입/로그인
2. **Add New… → Project** → 방금 만든 `proofofai` 저장소 **Import**
3. 설정 화면에서 **Environment Variables** 펼치기 → 다음 추가:
   | Name | Value |
   |------|-------|
   | `GEMINI_API_KEY` | (1단계에서 복사한 키) |
   | `GEMINI_MODEL` | `gemini-2.5-flash` *(선택, 생략 가능)* |
4. **Deploy** 클릭 → 1~2분 뒤 배포 완료.

### 4단계 · 도메인 proofofai.vercel.app
- Vercel은 기본으로 `<프로젝트이름>.vercel.app` 주소를 줍니다.
- 따라서 **프로젝트 이름을 `proofofai`로** 두면 자동으로 `https://proofofai.vercel.app` 이 됩니다.
- 이미 다른 사람이 쓰고 있으면 그 주소는 받을 수 없고, 다른 이름을 골라야 합니다.
- 나중에 바꾸려면 Vercel 프로젝트 **Settings → Domains**에서 `proofofai.vercel.app` 추가/변경.

---

## 자주 막히는 곳
- **"GEMINI_API_KEY가 설정되어 있지 않습니다"** → 3단계 환경변수를 추가하지 않았거나, 추가 후 **재배포(Redeploy)**를 안 한 경우. 환경변수 변경 뒤에는 Deployments에서 **Redeploy** 하세요.
- **모델 오류(404 등)** → Gemini 모델명이 바뀐 경우. `GEMINI_MODEL` 환경변수만 새 모델명(예: `gemini-2.5-flash-lite`)으로 바꾸면 됩니다.
- **로컬에서 열면 평가가 안 됨** → `index.html`을 그냥 더블클릭하면 `/api/evaluate`가 없어 작동하지 않습니다. 평가 기능은 Vercel에 배포한 뒤 동작합니다. (로컬 테스트는 `npm i -g vercel` 후 `vercel dev`)

## 루브릭/디자인 바꾸기
- 평가 항목: `index.html` 상단 `RUBRICS` 배열을 수정하면 화면과 평가에 바로 반영됩니다.
- 색·폰트: `index.html`의 `:root` CSS 변수에서 조정.

## 보안 주의
- API 키를 `index.html`이나 깃허브에 직접 넣지 마세요. 반드시 Vercel 환경변수로만.
- 무료 한도가 있으니 학급 단위 사용 시 사용량을 확인하세요.
