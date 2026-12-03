// 공통 유틸: API 호출, 헤더 렌더, 접근 제어
const API = async (url, opts = {}) => {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    ...opts,
    body: opts.body && typeof opts.body !== 'string' ? JSON.stringify(opts.body) : opts.body,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || '요청에 실패했습니다.'), { status: res.status });
  return data;
};

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const fmtDate = (s, withTime = false) => {
  if (!s) return '-';
  const d = new Date(s.replace(' ', 'T') + 'Z');
  const p = (n) => String(n).padStart(2, '0');
  const base = `${d.getFullYear()}.${p(d.getMonth() + 1)}.${p(d.getDate())}`;
  return withTime ? `${base} ${p(d.getHours())}:${p(d.getMinutes())}` : base;
};
const fmtDelta = (v) => v == null ? '<span class="delta-flat">–</span>'
  : v > 0 ? `<span class="delta-up">▲ ${v}</span>` : v < 0 ? `<span class="delta-down">▼ ${Math.abs(v)}</span>` : '<span class="delta-flat">0</span>';
const depBadge = (lv) => !lv ? '<span class="muted">-</span>'
  : `<span class="badge ${lv === '낮음' ? 'badge-good' : lv === '적정' ? 'badge-accent' : 'badge-bad'}">의존도 ${esc(lv)}</span>`;
const pctOf = (scores) => Math.round(scores.reduce((a, c) => a + c.score, 0) / scores.reduce((a, c) => a + c.max, 0) * 100);

function renderHeader(user, active) {
  const nav = !user ? '' : user.role === 'teacher'
    ? `<a href="/teacher" class="${active === 'teacher' ? 'active' : ''}">반별 대시보드</a>`
    : `<a href="/evaluate" class="${active === 'evaluate' ? 'active' : ''}">평가하기</a>
       <a href="/me" class="${active === 'me' ? 'active' : ''}">내 기록</a>`;
  const right = user
    ? `<span class="role-chip">${user.role === 'teacher' ? '교사' : esc(user.student_no)}</span>
       <span class="uname"><strong>${esc(user.name)}</strong> 님</span>
       <button class="btn btn-sm btn-ghost" id="logoutBtn">로그아웃</button>`
    : `<a class="btn btn-sm" href="/login">로그인</a>`;
  const el = document.createElement('header');
  el.className = 'topbar';
  el.innerHTML = `<div class="topbar-inner">
      <a class="brand" href="/"><span class="brand-mark">P<span>A</span></span>Proof of AI</a>
      <nav class="nav">${nav}</nav>
      <div class="userbox">${right}</div>
    </div>`;
  document.body.prepend(el);
  $('#logoutBtn')?.addEventListener('click', async () => { await API('/api/auth/logout', { method: 'POST' }); location.href = '/login'; });
}

// 페이지 진입 시 호출: 역할이 맞지 않으면 리다이렉트
async function guard(roles, active) {
  const { user } = await API('/api/me');
  if (roles && (!user || !roles.includes(user.role))) {
    location.replace(user ? (user.role === 'teacher' ? '/teacher' : '/evaluate') : '/login');
    return new Promise(() => {}); // 리다이렉트 중에는 이후 코드 실행 중단
  }
  renderHeader(user, active);
  return user;
}

// 미니 스파크라인 (SVG)
function sparkline(values, w = 88, h = 26) {
  if (!values?.length) return '<span class="muted">-</span>';
  if (values.length === 1) values = [values[0], values[0]];
  const min = Math.min(...values, 0), max = Math.max(...values, 100);
  const x = (i) => (i / (values.length - 1)) * (w - 4) + 2;
  const y = (v) => h - 2 - ((v - min) / (max - min || 1)) * (h - 4);
  const pts = values.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  const last = values.at(-1);
  return `<svg class="sparkline" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
    <polyline points="${pts}" fill="none" stroke="#2f54eb" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/>
    <circle cx="${x(values.length - 1)}" cy="${y(last)}" r="2.5" fill="#2f54eb"/></svg>`;
}

// Chart.js 공통 스타일
function chartDefaults() {
  if (!window.Chart) return;
  Chart.defaults.font.family = getComputedStyle(document.body).fontFamily;
  Chart.defaults.font.size = 12;
  Chart.defaults.color = '#6b7380';
  Chart.defaults.borderColor = '#eceff3';
  Chart.defaults.plugins.legend.display = false;
  Chart.defaults.plugins.tooltip.backgroundColor = '#111418';
  Chart.defaults.plugins.tooltip.padding = 10;
  Chart.defaults.plugins.tooltip.cornerRadius = 8;
  Chart.defaults.maintainAspectRatio = false;
}
const SERIES = ['#2f54eb', '#12805c', '#b25e09', '#9333ea'];
