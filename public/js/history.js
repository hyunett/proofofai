// 학생 1명의 점수 변화 기록 (학생 '내 기록'과 교사 학생 상세에서 공용)
function renderHistory(root, evaluations, { linkBase = '/result?id=' } = {}) {
  if (!evaluations.length) {
    root.innerHTML = `<div class="card empty"><h3>아직 평가 기록이 없습니다</h3>
      <p>AI와 나눈 대화를 제출하면 점수 변화가 여기에 기록됩니다.</p></div>`;
    return;
  }
  const pcts = evaluations.map((e) => pctOf(e.scores));
  const first = pcts[0], last = pcts.at(-1);
  const keys = evaluations.at(-1).scores.map((c) => ({ key: c.key, title: c.title }));
  const lastEv = evaluations.at(-1);
  const weakest = [...lastEv.scores].sort((a, b) => a.score / a.max - b.score / b.max)[0];

  root.innerHTML = `
    <div class="grid-4">
      <div class="card stat"><div class="stat-label">평가 횟수</div><div class="stat-value num">${evaluations.length}<small>회</small></div>
        <div class="stat-foot">최근 ${fmtDate(lastEv.created_at)}</div></div>
      <div class="card stat"><div class="stat-label">최근 점수 (100점 환산)</div><div class="stat-value num">${last}<small>점</small></div>
        <div class="stat-foot">${depBadge(lastEv.result.dependency?.level)}</div></div>
      <div class="card stat"><div class="stat-label">첫 평가 대비</div><div class="stat-value num">${evaluations.length > 1 ? fmtDelta(last - first) : '–'}</div>
        <div class="stat-foot">첫 평가 ${first}점</div></div>
      <div class="card stat"><div class="stat-label">보완이 필요한 영역</div><div class="stat-value" style="font-size:18px;margin-top:10px">${esc(weakest.title)}</div>
        <div class="stat-foot">최근 ${weakest.score} / ${weakest.max}점</div></div>
    </div>

    <section class="card mt-16">
      <div class="card-head"><div class="card-title">점수 변화</div><span class="spacer"></span>
        <div class="segmented" data-mode><button class="on" data-v="total">총점</button><button data-v="crit">기준별</button></div></div>
      <div class="card-pad">
        <div class="legend mb-16 hidden" data-legend>${keys.map((k, i) => `<span><i style="background:${SERIES[i]}"></i>${esc(k.title)}</span>`).join('')}</div>
        <div class="chart-box"><canvas></canvas></div>
      </div>
    </section>

    <section class="card mt-16">
      <div class="card-head"><div class="card-title">평가 기록</div><span class="card-sub">${evaluations.length}건</span></div>
      <div class="table-wrap"><table class="table">
        <thead><tr><th>일시</th><th>과제</th><th>루브릭</th>${keys.map((k) => `<th>${esc(k.title)}</th>`).join('')}<th>총점</th><th>변화</th><th>의존도</th></tr></thead>
        <tbody>${evaluations.map((e, i) => `
          <tr class="clickable" data-href="${linkBase}${e.id}">
            <td class="num">${fmtDate(e.created_at, true)}</td>
            <td>${esc(e.title || '-')}</td>
            <td class="muted">${esc(e.rubric_name)}</td>
            ${keys.map((k) => { const c = e.scores.find((s) => s.key === k.key); return `<td class="num">${c ? `${c.score}<span class="muted">/${c.max}</span>` : '-'}</td>`; }).join('')}
            <td class="num"><b>${pcts[i]}</b></td>
            <td class="num">${i ? fmtDelta(pcts[i] - pcts[i - 1]) : '<span class="muted">–</span>'}</td>
            <td>${depBadge(e.result.dependency?.level)}</td>
          </tr>`).reverse().join('')}</tbody>
      </table></div>
    </section>`;

  $$('tr[data-href]', root).forEach((tr) => tr.onclick = () => location.href = tr.dataset.href);

  const labels = evaluations.map((e) => fmtDate(e.created_at).slice(5));
  const datasets = {
    total: [{ label: '총점 (100점 환산)', data: pcts, borderColor: SERIES[0], backgroundColor: 'rgba(47,84,235,.08)', fill: true, tension: .3, pointRadius: 4, pointBackgroundColor: '#fff', pointBorderWidth: 2 }],
    crit: keys.map((k, i) => ({
      label: k.title, borderColor: SERIES[i], backgroundColor: SERIES[i], tension: .3, pointRadius: 3,
      data: evaluations.map((e) => { const c = e.scores.find((s) => s.key === k.key); return c ? Math.round((c.score / c.max) * 100) : null; }),
    })),
  };
  chartDefaults();
  const chart = new Chart($('canvas', root), {
    type: 'line',
    data: { labels, datasets: datasets.total },
    options: { scales: { y: { min: 0, max: 100, ticks: { stepSize: 20 } }, x: { grid: { display: false } } },
      plugins: { tooltip: { callbacks: { title: (it) => fmtDate(evaluations[it[0].dataIndex].created_at, true) } } } },
  });
  $$('[data-mode] button', root).forEach((b) => b.onclick = () => {
    $$('[data-mode] button', root).forEach((x) => x.classList.toggle('on', x === b));
    chart.data.datasets = datasets[b.dataset.v];
    $('[data-legend]', root).classList.toggle('hidden', b.dataset.v !== 'crit');
    chart.update();
  });
}
