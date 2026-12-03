// 학생 한 명의 점수 변화 — 학생 '내 기록'과 교사 상세 패널에서 함께 써요.
function renderHistory(root, evaluations, { compact = false } = {}) {
  if (!evaluations.length) {
    root.innerHTML = `<div class="empty"><strong>아직 평가 기록이 없어요</strong>AI와 나눈 대화를 평가 받으면 여기에 차곡차곡 쌓여요.</div>`;
    return null;
  }
  const pcts = evaluations.map((e) => pctOf(e.scores));
  const first = pcts[0], last = pcts.at(-1);
  const lastEv = evaluations.at(-1);
  const keys = lastEv.scores.map((c) => ({ key: c.key, title: c.title }));
  const weakest = [...lastEv.scores].sort((a, b) => a.score / a.max - b.score / b.max)[0];
  const best = Math.max(...pcts);

  const summary = compact
    ? `<ul class="rows">
        <li class="score-row"><span class="k">최근 점수</span><span class="v">${last}<small> / 100</small></span></li>
        <li class="score-row"><span class="k">첫 평가와 비교</span><span class="v">${evaluations.length > 1 ? fmtDelta(last - first) : '–'}</span></li>
        <li class="score-row"><span class="k">평가 횟수</span><span class="v">${evaluations.length}번</span></li>
        <li class="score-row"><span class="k">AI 의존도</span><span class="v">${depText(lastEv.result.dependency?.level)}</span></li>
        <li class="score-row"><span class="k">더 키울 부분</span><span class="v" style="font-weight:600">${esc(weakest.title)}</span></li>
      </ul>`
    : `<div class="figures">
        <div class="figure lead"><span class="label">최근 점수</span><span class="value">${last}<small>/ 100</small></span><span class="desc">${fmtDate(lastEv.created_at)} · ${esc(lastEv.title || lastEv.rubric_name)}</span></div>
        <div class="figure"><span class="label">첫 평가와 비교</span><span class="value">${evaluations.length > 1 ? fmtDelta(last - first) : '–'}</span><span class="desc">처음엔 ${first}점</span></div>
        <div class="figure"><span class="label">평가 횟수</span><span class="value">${evaluations.length}<small>번</small></span><span class="desc">가장 높았던 점수 ${best}점</span></div>
        <div class="figure"><span class="label">더 키울 부분</span><span class="value text">${esc(weakest.title)}</span><span class="desc">최근 ${weakest.score} / ${weakest.max}점</span></div>
      </div>`;

  const sz = compact ? 'style="font-size:17px"' : '';
  root.innerHTML = `
    ${summary}
    <section class="section">
      <div class="section-head" style="margin-bottom:0"><h2 class="title" ${sz}>점수가 이렇게 바뀌었어요</h2></div>
      <div class="tabs" role="tablist" data-mode style="margin-top:4px">
        <button role="tab" type="button" aria-selected="true" data-v="total">총점</button>
        <button role="tab" type="button" aria-selected="false" data-v="crit">기준별</button>
      </div>
      <div class="legend hidden" data-legend>${keys.map((k, i) => `<span><i style="background:${SERIES[i]}"></i>${esc(k.title)}</span>`).join('')}</div>
      <div class="chart ${compact ? 'sm' : ''}"><canvas role="img" aria-label="평가 점수 변화 그래프"></canvas></div>
    </section>
    <section class="section">
      <div class="section-head" style="margin-bottom:0"><h2 class="title" ${sz}>평가 기록</h2><span class="section-aside">${evaluations.length}건</span></div>
      <ul class="list">${evaluations.map((e, i) => `
        <li><a href="/result?id=${e.id}">
          <div class="item-main"><div class="item-title">${esc(e.title || e.rubric_name)}</div>
            <div class="item-sub">${fmtDate(e.created_at, true)} · ${depBadge(e.result.dependency?.level)}</div></div>
          <div class="item-end"><div class="item-score">${pcts[i]}</div><div class="item-delta">${i ? fmtDelta(pcts[i] - pcts[i - 1]) : '<span class="flat">처음</span>'}</div></div>
        </a></li>`).reverse().join('')}</ul>
    </section>`;
  const labels = evaluations.map((e) => fmtDate(e.created_at).slice(5));
  const sets = {
    total: [{ label: '총점', data: pcts, borderColor: SERIES[0], pointRadius: evaluations.length < 12 ? 3 : 0, pointBackgroundColor: '#111' }],
    crit: keys.map((k, i) => ({
      label: k.title, borderColor: SERIES[i], pointRadius: 0,
      data: evaluations.map((e) => { const c = e.scores.find((s) => s.key === k.key); return c ? Math.round((c.score / c.max) * 100) : null; }),
    })),
  };
  chartDefaults();
  const chart = new Chart($('canvas', root), {
    type: 'line', data: { labels, datasets: sets.total },
    options: lineOpts({ plugins: { tooltip: { callbacks: { title: (it) => fmtDate(evaluations[it[0].dataIndex].created_at, true), label: (it) => ` ${it.dataset.label} ${it.raw}점` } } } }),
  });
  $$('[data-mode] button', root).forEach((b) => b.onclick = () => {
    $$('[data-mode] button', root).forEach((x) => x.setAttribute('aria-selected', x === b));
    chart.data.datasets = sets[b.dataset.v];
    $('[data-legend]', root).classList.toggle('hidden', b.dataset.v !== 'crit');
    chart.update();
  });
  return chart;
}
