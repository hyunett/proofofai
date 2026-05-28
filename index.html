<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Proof of AI · AI 채팅 평가</title>
<link rel="icon" href="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAzMiAzMiI+PHJlY3Qgd2lkdGg9IjMyIiBoZWlnaHQ9IjMyIiByeD0iOCIgZmlsbD0iIzFGNEEzQSIvPjxjaXJjbGUgY3g9IjE2IiBjeT0iMTYiIHI9IjkiIGZpbGw9Im5vbmUiIHN0cm9rZT0iI0ZCRkFGNiIgc3Ryb2tlLXdpZHRoPSIxLjgiLz48cGF0aCBkPSJNMTIgMTYuNGwyLjcgMi43TDIwIDEzLjYiIGZpbGw9Im5vbmUiIHN0cm9rZT0iI0ZCRkFGNiIgc3Ryb2tlLXdpZHRoPSIyIiBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiLz48L3N2Zz4=" />
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard/dist/web/variable/pretendardvariable.min.css" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Gowun+Batang:wght@400;700&display=swap" rel="stylesheet" />
<style>
  :root{
    --bg:#FBFAF6; --surface:#FFFFFF; --ink:#20262B; --muted:#717880;
    --line:#E8E4DA; --line-soft:#F0EDE5;
    --accent:#1F4A3A; --accent-2:#2F6B53; --gold:#B79B5E;
    --good:#2F6B53; --amber:#B07F25; --warn:#A2473A;
    --shadow:0 1px 2px rgba(32,38,43,.03), 0 18px 40px -28px rgba(32,38,43,.28);
    --radius:16px;
  }
  *{box-sizing:border-box}
  html,body{margin:0;padding:0}
  body{
    font-family:"Pretendard Variable",Pretendard,system-ui,sans-serif;
    color:var(--ink); background:var(--bg); line-height:1.65;
    -webkit-font-smoothing:antialiased; letter-spacing:-.01em;
  }
  .wrap{max-width:780px;margin:0 auto;padding:0 24px 96px}

  /* header */
  header.top{padding:72px 0 40px;text-align:center}
  .mark{width:46px;height:46px;margin:0 auto 22px;display:block}
  h1{font-family:"Gowun Batang",serif;font-weight:700;font-size:38px;margin:0 0 12px;letter-spacing:-.5px}
  h1 .of{color:var(--muted);font-weight:400}
  .tagline{color:var(--muted);font-size:15.5px;max-width:520px;margin:0 auto}
  .rule{width:42px;height:1px;background:var(--gold);margin:26px auto 0;opacity:.7}

  /* cards */
  section.card{
    background:var(--surface);border:1px solid var(--line);border-radius:var(--radius);
    padding:30px 32px 34px;margin-top:22px;box-shadow:var(--shadow);
  }
  .kicker{display:flex;align-items:center;gap:10px;font-size:11.5px;font-weight:700;
    letter-spacing:.18em;text-transform:uppercase;color:var(--accent-2);margin:0 0 14px}
  .kicker .step{color:var(--gold)}
  .kicker::after{content:"";flex:1;height:1px;background:var(--line-soft)}
  h2{font-family:"Gowun Batang",serif;font-size:22px;margin:0 0 6px;font-weight:700}
  .sub{color:var(--muted);font-size:14px;margin:0 0 18px}

  select,textarea{
    width:100%;font-family:inherit;font-size:15px;color:var(--ink);background:var(--bg);
    border:1px solid var(--line);border-radius:10px;padding:13px 14px;transition:border-color .15s,box-shadow .15s;
  }
  select:focus,textarea:focus{outline:none;border-color:var(--accent);box-shadow:0 0 0 3px rgba(31,74,58,.10)}
  textarea{resize:vertical}
  #chat{min-height:190px}
  #context{min-height:64px}

  /* rubric list */
  .crit{display:flex;gap:13px;padding:13px 0;border-top:1px solid var(--line-soft);font-size:14.5px}
  .crit:first-of-type{border-top:none;padding-top:4px}
  .crit .n{font-family:"Gowun Batang",serif;color:var(--accent);font-weight:700;min-width:20px;font-size:16px}
  .crit b{font-weight:600}
  .crit .max{color:var(--muted);font-weight:400}
  .crit .d{color:var(--muted);display:block;margin-top:2px}

  /* file */
  .filebar{margin-top:14px;display:flex;gap:12px;align-items:center;flex-wrap:wrap}
  .filelbl{font-size:13px;color:var(--muted)}

  /* self assessment */
  .self{margin-top:4px}
  .self-item{padding:15px 0;border-top:1px solid var(--line-soft)}
  .self-item:first-child{border-top:none}
  .self-q{font-size:14.5px;font-weight:500;margin-bottom:11px}
  .self-q .qn{color:var(--accent);font-family:"Gowun Batang",serif;font-weight:700;margin-right:7px}
  .scale{display:grid;grid-template-columns:repeat(5,1fr);gap:7px}
  .scale label{position:relative;display:flex;align-items:center;justify-content:center;
    border:1px solid var(--line);border-radius:9px;padding:9px 0;font-size:13px;font-weight:600;color:var(--muted);
    cursor:pointer;background:var(--bg);transition:all .14s}
  .scale label:hover{border-color:var(--accent-2);color:var(--accent-2)}
  .scale input{position:absolute;opacity:0;pointer-events:none}
  .scale input:checked + span{color:#fff}
  .scale label:has(input:checked){background:var(--accent);border-color:var(--accent);color:#fff}
  .scale-ends{display:flex;justify-content:space-between;font-size:11.5px;color:var(--muted);margin-top:6px}

  /* buttons */
  .btn{font-family:inherit;font-weight:600;font-size:15px;cursor:pointer;border-radius:10px;
    padding:12px 22px;border:1px solid var(--accent);background:var(--accent);color:#fff;
    transition:background .15s,transform .08s}
  .btn:hover{background:var(--accent-2)}
  .btn:active{transform:translateY(1px)}
  .btn[disabled]{opacity:.5;cursor:not-allowed}
  .btn.ghost{background:transparent;color:var(--accent)}
  .btn.ghost:hover{background:rgba(31,74,58,.06)}
  .go-wrap{margin-top:24px;display:flex;gap:16px;align-items:center;flex-wrap:wrap}
  .hint{font-size:12.5px;color:var(--muted)}
  .fld{display:block;font-weight:600;font-size:13.5px;margin:22px 0 8px}
  .fld .opt{font-weight:400;color:var(--muted)}

  /* result */
  #result{display:none}
  .scoreband{display:flex;gap:28px;align-items:center;flex-wrap:wrap}
  .ringbox{position:relative;width:128px;height:128px;flex:none}
  .ringbox svg{width:128px;height:128px;display:block}
  .ringnum{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center}
  .ringnum b{font-family:"Gowun Batang",serif;font-size:40px;font-weight:700;line-height:1;color:var(--accent)}
  .ringnum small{font-size:11px;color:var(--muted);letter-spacing:1px;margin-top:2px}
  .dep{display:inline-flex;align-items:center;gap:8px;font-weight:600;font-size:13px;padding:6px 13px;border-radius:30px;border:1px solid}
  .dep.low{background:rgba(47,107,83,.07);color:var(--good);border-color:rgba(47,107,83,.3)}
  .dep.medium{background:rgba(176,127,37,.08);color:var(--amber);border-color:rgba(176,127,37,.3)}
  .dep.high{background:rgba(162,71,58,.07);color:var(--warn);border-color:rgba(162,71,58,.3)}
  .dep .dot{width:7px;height:7px;border-radius:50%;background:currentColor}
  .summary{font-family:"Gowun Batang",serif;font-size:16.5px;margin:12px 0 0;line-height:1.7}

  .critbar{margin:18px 0}
  .critbar .head{display:flex;justify-content:space-between;font-weight:600;font-size:14px;margin-bottom:6px}
  .critbar .head .sc{color:var(--accent);font-family:"Gowun Batang",serif}
  .critbar .track{height:7px;background:var(--line-soft);border-radius:6px;overflow:hidden}
  .critbar .fill{height:100%;background:var(--accent);border-radius:6px;width:0;transition:width .8s cubic-bezier(.2,.7,.2,1)}
  .critbar .cmt{font-size:13.5px;color:var(--muted);margin-top:7px}
  .twocol{display:grid;grid-template-columns:1fr 1fr;gap:18px;margin-top:22px}
  @media(max-width:600px){.twocol{grid-template-columns:1fr}}
  .panel{border:1px solid var(--line);border-radius:12px;padding:17px 19px;background:var(--bg)}
  .panel h3{margin:0 0 11px;font-size:14px;font-weight:700;letter-spacing:.02em}
  .panel.good h3{color:var(--good)} .panel.imp h3{color:var(--amber)}
  .panel ul{margin:0;padding-left:17px} .panel li{margin-bottom:8px;font-size:13.8px;color:var(--ink)}

  .divider{height:1px;background:var(--line-soft);margin:30px 0}
  /* growth */
  #growth .empty{color:var(--muted);font-size:14px}
  .hist-meta{display:flex;justify-content:space-between;font-size:12.5px;color:var(--muted);margin-top:10px}

  .err{background:rgba(162,71,58,.06);border:1px solid rgba(162,71,58,.35);color:var(--warn);
    padding:12px 14px;border-radius:10px;font-size:13.5px;margin-top:16px;display:none}

  footer{text-align:center;margin-top:40px}
  .credit{font-family:"Gowun Batang",serif;font-size:14px;color:var(--ink);letter-spacing:.02em;margin:0 0 10px}
  .credit span{color:var(--gold)}
  .privacy{font-size:12px;color:var(--muted);line-height:1.8;margin:0}

  .spin{display:inline-block;width:15px;height:15px;border:2px solid rgba(255,255,255,.4);
    border-top-color:#fff;border-radius:50%;animation:sp .7s linear infinite;vertical-align:-2px;margin-right:8px}
  @keyframes sp{to{transform:rotate(360deg)}}
  .reveal{opacity:0;transform:translateY(7px);animation:rv .5s ease forwards}
  @keyframes rv{to{opacity:1;transform:none}}
</style>
</head>
<body>
<div class="wrap">

  <header class="top">
    <svg class="mark" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#1F4A3A"/>
      <circle cx="16" cy="16" r="9" fill="none" stroke="#FBFAF6" stroke-width="1.8"/>
      <path d="M12 16.4l2.7 2.7L20 13.6" fill="none" stroke="#FBFAF6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>
    <h1>Proof of AI <span class="of">·</span></h1>
    <p class="tagline">AI를 얼마나 잘 활용했는지 루브릭으로 평가합니다. 베껴 쓰기가 아니라, 질문하고 검증하고 자신의 것으로 만든 과정을 봅니다.</p>
    <div class="rule"></div>
  </header>

  <section class="card">
    <p class="kicker"><span class="step">Step 01</span> 평가 기준</p>
    <h2>루브릭 선택</h2>
    <p class="sub">평가에 사용할 기준을 고르세요.</p>
    <select id="rubricSel"></select>
    <div id="critList" style="margin-top:18px"></div>
  </section>

  <section class="card">
    <p class="kicker"><span class="step">Step 02</span> 대화 기록</p>
    <h2>AI 채팅 내용 붙여넣기</h2>
    <p class="sub">ChatGPT · Claude · Gemini 등에서 나눈 전체 대화를 붙여넣으세요. 전체를 넣을수록 평가가 정확합니다.</p>
    <textarea id="chat" placeholder="여기에 대화 전체를 붙여넣으세요."></textarea>
    <div class="filebar">
      <button class="btn ghost" id="fileBtn">파일 업로드 (.txt, .md)</button>
      <input type="file" id="fileInput" accept=".txt,.md,text/plain" hidden />
      <span class="filelbl" id="fileName"></span>
    </div>
  </section>

  <section class="card">
    <p class="kicker"><span class="step">Step 03</span> 자기평가</p>
    <h2>스스로 돌아보기</h2>
    <p class="sub">각 문항에 1(전혀 아니다)~5(매우 그렇다)로 답하세요. 응답은 평가에 참고 자료로 반영됩니다.</p>
    <div class="self" id="selfList"></div>
    <label class="fld" for="context">추가로 남기고 싶은 말 <span class="opt">(선택)</span></label>
    <textarea id="context" placeholder="예) 환경 프로젝트 주제를 정하려고 대화했고, AI 답을 그대로 쓰지 않고 직접 검색해 비교했습니다."></textarea>
    <div class="go-wrap">
      <button class="btn" id="goBtn">평가 시작</button>
      <span class="hint">결과는 서버에 저장되지 않습니다.</span>
    </div>
    <div class="err" id="err"></div>
  </section>

  <section class="card" id="result">
    <p class="kicker">평가 결과</p>
    <h2 id="resTitle">평가 결과</h2>
    <div class="divider" style="margin:16px 0 24px"></div>
    <div class="scoreband">
      <div class="ringbox">
        <svg viewBox="0 0 120 120">
          <circle cx="60" cy="60" r="52" fill="none" stroke="var(--line)" stroke-width="6"/>
          <circle id="ringFill" cx="60" cy="60" r="52" fill="none" stroke="var(--accent)" stroke-width="6"
            stroke-linecap="round" transform="rotate(-90 60 60)" stroke-dasharray="326.7" stroke-dashoffset="326.7"/>
        </svg>
        <div class="ringnum"><b id="overall">0</b><small>／ 100</small></div>
      </div>
      <div style="flex:1;min-width:240px">
        <span class="dep low" id="depBadge"><span class="dot"></span><span id="depText"></span></span>
        <p class="summary" id="summary"></p>
      </div>
    </div>
    <div id="critScores" style="margin-top:24px"></div>
    <div class="twocol">
      <div class="panel good"><h3>잘한 점</h3><ul id="strengths"></ul></div>
      <div class="panel imp"><h3>개선할 점</h3><ul id="improvements"></ul></div>
    </div>
  </section>

  <section class="card" id="growth">
    <p class="kicker">성장 추적</p>
    <h2>나의 점수 변화</h2>
    <p class="sub">평가할 때마다 점수가 이 브라우저에 누적되어 변화를 보여줍니다.</p>
    <div id="growthBody"><p class="empty">아직 평가 기록이 없습니다. 평가를 완료하면 여기에 점수 변화가 표시됩니다.</p></div>
  </section>

  <footer>
    <p class="credit">제작자 <span>·</span> 김지현</p>
    <p class="privacy">입력한 채팅 내용은 서버에 저장되지 않습니다. 평가는 실시간으로 처리되며, 점수 기록만 이 브라우저에 남습니다.<br/>© 2026 Proof of AI · 자기주도 학습을 돕는 평가 도구</p>
  </footer>
</div>

<script>
/* ---- 루브릭 (수정 가능) ---- */
const RUBRICS = [
  { id:'basic', name:'AI 활용 역량 평가 (기본)', criteria:[
    {name:'질문의 명확성·구체성', max:25, desc:'맥락·조건·대상을 갖춘 구체적인 질문을 했는가. 모호한 질문을 반복하지 않았는가.'},
    {name:'반복적 개선', max:25, desc:'첫 답에 만족하지 않고 후속 질문으로 조건을 더해 답을 개선·구체화했는가.'},
    {name:'비판적 검증', max:25, desc:'출처·사실관계·오류 가능성을 점검하고 의심하며 교차 확인하려 했는가.'},
    {name:'주체적 활용·내재화', max:25, desc:'답을 그대로 복사하지 않고 자신의 맥락에 맞게 재구성하고 부족한 부분을 직접 채웠는가.'},
  ]},
  { id:'depth', name:'자기주도 탐구 · AI 비의존 (심화)', criteria:[
    {name:'사고의 주도성', max:25, desc:'핵심 아이디어와 방향을 학생이 주도했는가, 아니면 AI에 결정을 맡겼는가.'},
    {name:'개념 이해', max:25, desc:'AI의 답을 스스로 설명·재현할 수 있을 만큼 이해했는가.'},
    {name:'검증과 의심', max:25, desc:'AI의 답을 의심하고 반례·교차검증·근거 요구를 시도했는가.'},
    {name:'창의적 종합', max:25, desc:'여러 출처와 관점을 자신의 관점으로 종합하고 새로운 질문으로 확장했는가.'},
  ]},
];
/* ---- 자기평가 문항 ---- */
const SELF_Q = [
  '막연한 질문 대신 구체적인 조건·맥락을 넣어 질문했다.',
  '첫 답변을 그대로 받지 않고 후속 질문으로 더 발전시켰다.',
  'AI 답의 사실·출처·오류 가능성을 의심하고 확인했다.',
  'AI 답을 그대로 복사하지 않고 내 맥락에 맞게 바꿔 썼다.',
  '이번 대화의 핵심 아이디어와 방향은 내가 주도했다.',
];

const $ = s => document.querySelector(s);

/* 루브릭 */
const rubricSel = $('#rubricSel');
RUBRICS.forEach((r,i)=>{ const o=document.createElement('option'); o.value=i; o.textContent=r.name; rubricSel.appendChild(o); });
function renderCrit(){
  const r=RUBRICS[+rubricSel.value];
  $('#critList').innerHTML = r.criteria.map((c,i)=>
    `<div class="crit"><span class="n">${i+1}</span><span><b>${c.name}</b> <span class="max">· 만점 ${c.max}점</span><span class="d">${c.desc}</span></span></div>`).join('');
}
rubricSel.addEventListener('change', renderCrit); renderCrit();

/* 자기평가 렌더 */
$('#selfList').innerHTML = SELF_Q.map((q,i)=>{
  const opts=[1,2,3,4,5].map(v=>`<label><input type="radio" name="self${i}" value="${v}"/><span>${v}</span></label>`).join('');
  return `<div class="self-item"><div class="self-q"><span class="qn">${i+1}</span>${q}</div><div class="scale">${opts}</div>
    <div class="scale-ends"><span>전혀 아니다</span><span>매우 그렇다</span></div></div>`;
}).join('');

/* 파일 */
$('#fileBtn').addEventListener('click', ()=> $('#fileInput').click());
$('#fileInput').addEventListener('change', e=>{
  const f=e.target.files[0]; if(!f) return;
  const rd=new FileReader(); rd.onload=()=>{ $('#chat').value=rd.result; $('#fileName').textContent='첨부됨 — '+f.name; }; rd.readAsText(f);
});

/* 평가 */
const goBtn=$('#goBtn'), errBox=$('#err');
goBtn.addEventListener('click', async ()=>{
  const chatText=$('#chat').value.trim(); errBox.style.display='none';
  if(!chatText){ showErr('채팅 내용을 붙여넣어 주세요.'); return; }
  const r=RUBRICS[+rubricSel.value];

  const selfAns=SELF_Q.map((q,i)=>{ const v=document.querySelector('input[name="self'+i+'"]:checked'); return v?`${i+1}. ${q} → ${v.value}/5`:null; }).filter(Boolean);
  const memo=$('#context').value.trim();
  const context=(selfAns.length?'[학생 자기평가 · 5점 척도]\n'+selfAns.join('\n'):'')+(memo?'\n[추가 메모] '+memo:'');

  goBtn.disabled=true; goBtn.innerHTML='<span class="spin"></span>평가 중…';
  try{
    const resp=await fetch('/api/evaluate',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({chatText,context,rubricName:r.name,criteria:r.criteria})});
    const data=await resp.json();
    if(!resp.ok){ showErr((data&&data.error||'평가에 실패했습니다.')+(data&&data.detail?' — '+data.detail:'')); return; }
    renderResult(data,r); saveHistory(data.overall);
  }catch(e){ showErr('네트워크 오류입니다. Vercel에 배포된 환경에서 실행 중인지, API 키가 설정됐는지 확인하세요.'); }
  finally{ goBtn.disabled=false; goBtn.textContent='평가 시작'; }
});
function showErr(m){ errBox.textContent='⚠ '+m; errBox.style.display='block'; }

/* 결과 */
const RING_C=2*Math.PI*52;
function renderResult(d,rubric){
  const res=$('#result'); res.style.display='block';
  $('#resTitle').textContent=rubric.name;
  animateNumber($('#overall'), d.overall||0);
  const fill=$('#ringFill'); fill.style.transition='stroke-dashoffset 1s cubic-bezier(.2,.7,.2,1)';
  requestAnimationFrame(()=>{ fill.style.strokeDashoffset = RING_C*(1-(d.overall||0)/100); });

  const risk=(d.dependencyRisk||'medium').toLowerCase();
  const badge=$('#depBadge'); badge.className='dep '+(['low','medium','high'].includes(risk)?risk:'medium');
  const label={low:'AI 의존도 낮음 — 자기주도적',medium:'AI 의존도 보통',high:'AI 의존도 높음 — 주의'}[risk]||'AI 의존도 보통';
  $('#depText').textContent=label+(d.dependencyComment?' · '+d.dependencyComment:'');
  $('#summary').textContent=d.summary||'';

  const wrap=$('#critScores'); wrap.innerHTML='';
  (d.criteria||[]).forEach((c,i)=>{
    const pct=Math.round(100*(c.score||0)/(c.max||25));
    const el=document.createElement('div'); el.className='critbar reveal'; el.style.animationDelay=(i*70)+'ms';
    el.innerHTML=`<div class="head"><span>${esc(c.name)}</span><span class="sc">${c.score} / ${c.max}</span></div>
      <div class="track"><div class="fill"></div></div><div class="cmt">${esc(c.comment||'')}</div>`;
    wrap.appendChild(el);
    setTimeout(()=>{ el.querySelector('.fill').style.width=pct+'%'; }, 80+i*70);
  });
  $('#strengths').innerHTML=(d.strengths||[]).map(s=>`<li>${esc(s)}</li>`).join('')||'<li>—</li>';
  $('#improvements').innerHTML=(d.improvements||[]).map(s=>`<li>${esc(s)}</li>`).join('')||'<li>—</li>';
  res.scrollIntoView({behavior:'smooth',block:'start'});
}
function esc(s){ return String(s).replace(/[&<>]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[m])); }
function animateNumber(el,to){ let n=0; const step=Math.max(1,Math.round(to/28)); const t=setInterval(()=>{ n+=step; if(n>=to){n=to;clearInterval(t);} el.textContent=n; },22); }

/* 성장 추적 */
const HKEY='proofofai_history';
function loadHistory(){ try{ return JSON.parse(localStorage.getItem(HKEY)||'[]'); }catch(e){ return []; } }
function saveHistory(score){ try{ const h=loadHistory(); h.push({date:new Date().toISOString(),score:Math.round(score||0)}); localStorage.setItem(HKEY,JSON.stringify(h.slice(-30))); }catch(e){} renderGrowth(); }
function renderGrowth(){
  const h=loadHistory(), body=$('#growthBody');
  if(h.length<1){ body.innerHTML='<p class="empty">아직 평가 기록이 없습니다. 평가를 완료하면 여기에 점수 변화가 표시됩니다.</p>'; return; }
  const W=720,H=210,pad=36,max=100;
  const xs=i=> h.length===1? W/2 : pad+i*(W-2*pad)/(h.length-1);
  const ys=v=> H-pad-(v/max)*(H-2*pad);
  const pts=h.map((d,i)=>[xs(i),ys(d.score)]);
  const line=pts.map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)).join(' ');
  const area=line+` L ${pts[pts.length-1][0].toFixed(1)} ${H-pad} L ${pts[0][0].toFixed(1)} ${H-pad} Z`;
  const grid=[0,25,50,75,100].map(v=>`<line x1="${pad}" y1="${ys(v)}" x2="${W-pad}" y2="${ys(v)}" stroke="#F0EDE5" stroke-width="1"/><text x="${pad-9}" y="${ys(v)+4}" text-anchor="end" font-size="11" fill="#717880">${v}</text>`).join('');
  const dots=pts.map((p,i)=>`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="4" fill="#1F4A3A" stroke="#fff" stroke-width="2"/><text x="${p[0].toFixed(1)}" y="${(p[1]-11).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="700" fill="#1F4A3A">${h[i].score}</text>`).join('');
  const diff=h[h.length-1].score-h[0].score;
  const diffTxt=h.length<2?'':(diff>0?`▲ +${diff}점 상승`:diff<0?`▼ ${diff}점`:'± 변화 없음');
  body.innerHTML=`<svg viewBox="0 0 ${W} ${H}" width="100%" preserveAspectRatio="xMidYMid meet" role="img">
    ${grid}<path d="${area}" fill="rgba(47,107,83,.08)"/>
    <path d="${line}" fill="none" stroke="#1F4A3A" stroke-width="2.2" stroke-linejoin="round"/>${dots}</svg>
    <div class="hist-meta"><span>총 ${h.length}회 평가</span><span>${diffTxt}</span></div>`;
}
renderGrowth();
</script>
</body>
</html>
