// 공통: API 호출, 머리글, 접근 제어, 작은 화면 조각들
const API = async (url, opts = {}) => {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    ...opts,
    body: opts.body && typeof opts.body !== 'string' ? JSON.stringify(opts.body) : opts.body,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || '잠시 문제가 생겼어요. 다시 시도해 주세요.'), { status: res.status });
  return data;
};

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const toDate = (s) => new Date(s.replace(' ', 'T') + 'Z');
const fmtDate = (s, withTime = false) => {
  if (!s) return '-';
  const d = toDate(s), p = (n) => String(n).padStart(2, '0');
  const base = `${d.getFullYear()}.${p(d.getMonth() + 1)}.${p(d.getDate())}`;
  return withTime ? `${base} ${p(d.getHours())}:${p(d.getMinutes())}` : base;
};
const fmtDelta = (v) => v == null ? '<span class="flat">–</span>'
  : v > 0 ? `<span class="up">▲ ${v}</span>` : v < 0 ? `<span class="down">▼ ${Math.abs(v)}</span>` : '<span class="flat">변화 없음</span>';
// AI 의존도: 기본은 글자만, '높음'일 때만 색으로 주의를 줘요.
const depText = (lv, prefix = '') => !lv ? '<span class="flat">–</span>'
  : `<span class="dep ${lv === '높음' ? 'high' : ''}">${prefix}${esc(lv)}</span>`;
const depBadge = (lv) => depText(lv, '의존도 ');
const pctOf = (scores) => Math.round(scores.reduce((a, c) => a + c.score, 0) / scores.reduce((a, c) => a + c.max, 0) * 100);

function renderMasthead(user, active) {
  const link = (href, key, label) => `<a href="${href}" ${active === key ? 'aria-current="page"' : ''}>${label}</a>`;
  const nav = !user ? '' : user.role === 'teacher'
    ? link('/teacher', 'teacher', '반별 대시보드') + link('/students', 'students', '학생 관리')
    : link('/evaluate', 'evaluate', '평가 받기') + link('/me', 'me', '내 기록');
  const who = user
    ? `<span class="who-name"><b>${esc(user.name)}</b> ${user.role === 'teacher' ? '선생님' : `· ${esc(user.student_no)}`}</span>
       <button class="linkbtn" id="logoutBtn" type="button">로그아웃</button>`
    : `<a class="linkbtn" href="/login">로그인</a>`;
  const el = document.createElement('header');
  el.className = 'masthead';
  el.innerHTML = `<div class="masthead-inner">
      <a class="wordmark" href="/">Proof of AI</a>
      <nav class="nav" aria-label="주 메뉴">${nav}</nav>
      <div class="who">${who}</div></div>`;
  document.body.prepend(el);
  $('#logoutBtn')?.addEventListener('click', async () => { await API('/api/auth/logout', { method: 'POST' }); location.href = '/login'; });
}

// 로그인 후 화면: 왼쪽 사이드바 (대화내역 제출하기 · 소크라테스트)
const MENUS = {
  student: [
    { group: '대화내역 제출하기', items: [['/evaluate', 'evaluate', '평가 받기'], ['/me', 'me', '내 기록']] },
    { group: '소크라테스트', items: [['/socratest', 'socratest', '현자AI 구술평가'], ['/socratest/history', 'oral-me', '내 구술 기록']] },
  ],
  teacher: [
    { group: '대화내역 제출하기', items: [['/teacher', 'teacher', '반별 대시보드'], ['/students', 'students', '학생 관리']] },
    { group: '소크라테스트', items: [['/socratest/tasks', 'oral-tasks', '과제·루브릭'], ['/socratest/results', 'oral-results', '구술 결과']] },
  ],
};
function renderSidebar(user, active) {
  document.body.classList.add('has-sidebar');
  const groups = MENUS[user.role].map((g) => `<div class="side-group"><p class="side-label">${g.group}</p>
    ${g.items.map(([href, key, label]) => `<a href="${href}" ${active === key ? 'aria-current="page"' : ''}>${label}</a>`).join('')}</div>`).join('');
  const el = document.createElement('aside');
  el.className = 'sidebar'; el.id = 'sidebar';
  el.innerHTML = `<a class="wordmark" href="/">Proof of AI</a>
    <nav aria-label="주 메뉴">${groups}</nav>
    <div class="side-foot"><span><b>${esc(user.name)}</b> ${user.role === 'teacher' ? '선생님' : `· ${esc(user.student_no)}`}</span>
      <span class="row"><a class="linkbtn" href="/password">비밀번호</a><button class="linkbtn" id="logoutBtn" type="button">로그아웃</button></span></div>`;
  const bar = document.createElement('header');
  bar.className = 'topbar';
  bar.innerHTML = `<a class="wordmark" href="/">Proof of AI</a>
    <button class="menu-btn" type="button" aria-controls="sidebar" aria-expanded="false" aria-label="메뉴 열기"><span></span><span></span></button>`;
  const scrim = document.createElement('div'); scrim.className = 'side-scrim';
  document.body.prepend(bar, el, scrim);
  const btn = bar.querySelector('.menu-btn');
  const toggle = (open) => { document.body.classList.toggle('side-open', open); btn.setAttribute('aria-expanded', String(open)); };
  btn.addEventListener('click', () => toggle(!document.body.classList.contains('side-open')));
  scrim.addEventListener('click', () => toggle(false));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') toggle(false); });
  $('#logoutBtn').addEventListener('click', async () => { await API('/api/auth/logout', { method: 'POST' }); location.href = '/login'; });
}

// 페이지 진입 시: 역할이 맞지 않거나 비밀번호를 바꿔야 하면 알맞은 곳으로 보냅니다.
async function guard(roles, active, { allowPwChange = false } = {}) {
  const { user } = await API('/api/me');
  let to = null;
  if (roles && (!user || !roles.includes(user.role))) to = user ? (user.role === 'teacher' ? '/teacher' : '/evaluate') : '/login';
  else if (user?.must_change_pw && !allowPwChange) to = '/password';
  if (to) { location.replace(to); return new Promise(() => {}); }
  if (user?.must_change_pw) renderMasthead(user, active); else renderSidebar(user, active);
  return user;
}

// 화면 아래 고정 버튼 (한 화면에 하나)
function ctaBar({ label, href, onClick, note = '', wide = false, id = 'cta' }) {
  $('.cta-bar')?.remove();
  const bar = document.createElement('div');
  bar.className = `cta-bar${wide ? ' wide' : ''}`;
  bar.innerHTML = `<div class="cta-bar-inner">${note ? `<span class="cta-note" id="${id}Note">${note}</span>` : ''}
    ${href ? `<a class="btn" id="${id}" href="${href}">${esc(label)}</a>` : `<button class="btn" id="${id}" type="button">${esc(label)}</button>`}</div>`;
  document.body.append(bar);
  if (onClick) $(`#${id}`).addEventListener('click', onClick);
  return bar;
}

function showAlert(el, msg) { el.textContent = msg; el.classList.add('show'); el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }

// 미니 추이선 (SVG)
function sparkline(values, w = 80, h = 24) {
  if (!values?.length) return '<span class="flat">–</span>';
  if (values.length === 1) values = [values[0], values[0]];
  const x = (i) => (i / (values.length - 1)) * (w - 4) + 2;
  const y = (v) => h - 2 - (v / 100) * (h - 4);
  const pts = values.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">
    <polyline points="${pts}" fill="none" stroke="#111" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/>
    <circle cx="${x(values.length - 1)}" cy="${y(values.at(-1))}" r="2.5" fill="#111"/></svg>`;
}

// 차트: 검정 선 하나, 얇은 격자
const SERIES = ['#111111', '#4f6b4a', '#a0461f', '#8a8475'];
function chartDefaults() {
  if (!window.Chart) return;
  Chart.defaults.font.family = getComputedStyle(document.body).fontFamily;
  Chart.defaults.font.size = 12;
  Chart.defaults.color = '#6f6b63';
  Chart.defaults.borderColor = '#efebe3';
  Chart.defaults.plugins.legend.display = false;
  Object.assign(Chart.defaults.plugins.tooltip, { backgroundColor: '#111', padding: 10, cornerRadius: 8, displayColors: false });
  Chart.defaults.maintainAspectRatio = false;
}
const lineOpts = (extra = {}) => ({
  interaction: { mode: 'index', intersect: false },
  scales: { y: { min: 0, max: 100, ticks: { stepSize: 25 }, border: { display: false } }, x: { grid: { display: false }, border: { color: '#d8d3c7' } } },
  elements: { line: { tension: 0.25, borderWidth: 2 }, point: { radius: 0, hoverRadius: 5, hitRadius: 12 } },
  ...extra,
});

// 현자AI 캐릭터: 20대 정보 선생님. 중단발·앞머리 없음·안경 없음, 검은 트위드 재킷과 가는 금목걸이.
// 사진 대신 그린 일러스트라 언제든 /img/sage.png 같은 이미지로 바꿀 수 있어요.
function sageAvatar(size = 48, { label = '현자AI' } = {}) {
  return `<svg class="sage-avatar" width="${size}" height="${size}" viewBox="0 0 120 120" role="img" aria-label="${label}">
  <defs><clipPath id="sgc${size}"><circle cx="60" cy="60" r="60"/></clipPath>
    <pattern id="tweed${size}" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="4" fill="#18171a"/><circle cx="1" cy="1" r=".55" fill="#4a4650"/><circle cx="3" cy="3" r=".45" fill="#2e2c33"/></pattern></defs>
  <g clip-path="url(#sgc${size})">
    <rect width="120" height="120" fill="#e3dcef"/>
    <path d="M60 17C39 17 29 32 30 51C31 66 27 80 29 96L91 96C93 80 89 66 90 51C91 32 81 17 60 17Z" fill="#211b18"/>
    <path d="M52 70h16v20c-4 4-12 4-16 0z" fill="#ecc8b1"/>
    <path d="M18 122C20 102 34 93 49 90.5C53 97 67 97 71 90.5C86 93 100 102 102 122Z" fill="url(#tweed${size})"/>
    <path d="M49 90.5C53 97 67 97 71 90.5" fill="none" stroke="#4d4852" stroke-width="1.6" stroke-dasharray="1.4 1.2"/>
    <path d="M51.5 87C55 94.5 65 94.5 68.5 87" fill="none" stroke="#c9a24a" stroke-width=".8"/><circle cx="60" cy="93.2" r="1.1" fill="#d9b45c"/>
    <circle cx="60" cy="105" r="1.9" fill="#c9a24a"/><circle cx="60" cy="115" r="1.9" fill="#c9a24a"/>
    <ellipse cx="60" cy="52" rx="17" ry="21" fill="#f4dccb"/>
    <path d="M55 21C42 23 35 35 37 53C38 63 40 71 43 78L46.5 78C44.5 67 44 56 46 46C48 36 53 28 58 23Z" fill="#211b18"/>
    <path d="M55 21C70 19 83 30 83 49C83 61 80 71 77 78L73.5 78C75.5 67 76 56 74 46C72 36 65 27 56 23Z" fill="#211b18"/>
    <path d="M49.5 45.5Q53 43.6 56.5 45" fill="none" stroke="#3a2a22" stroke-width="1.3" stroke-linecap="round"/>
    <path d="M63.5 45Q67 43.6 70.5 45.5" fill="none" stroke="#3a2a22" stroke-width="1.3" stroke-linecap="round"/>
    <ellipse cx="53" cy="51.5" rx="1.7" ry="2.1" fill="#2a1f1a"/><ellipse cx="67" cy="51.5" rx="1.7" ry="2.1" fill="#2a1f1a"/>
    <circle cx="53.6" cy="50.8" r=".5" fill="#fff"/><circle cx="67.6" cy="50.8" r=".5" fill="#fff"/>
    <path d="M60 53.5C59.2 57 59 59 61.2 59.4" fill="none" stroke="#d2a68d" stroke-width="1" stroke-linecap="round"/>
    <ellipse cx="48.5" cy="59" rx="3.2" ry="1.7" fill="#f0b4a3" opacity=".45"/><ellipse cx="71.5" cy="59" rx="3.2" ry="1.7" fill="#f0b4a3" opacity=".45"/>
    <path d="M55 64.2C58 67.4 62 67.4 65 64.2" fill="#c76f68" stroke="#b5605a" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/>
  </g></svg>`;
}
