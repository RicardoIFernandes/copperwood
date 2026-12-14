// "Por que a ação subiu": the rise of FTI broken into its drivers, plus the year-by-year story.
// Figures the SEC XBRL feed does not carry (adjusted EBITDA, inbound orders, backlog) come from the
// company's annual results releases, linked on the page.
const $ = (s, el = document) => el.querySelector(s);
const nf = (v, d = 1) => v.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
const bi = v => v == null ? '—' : nf(v / 1000, 1);  // millions -> "x,y" billions

// US$ millions. adj EBITDA 2026 = company outlook (~2.19 bi excluding FX, 2Q26 release).
const CURATED = {
  2020: { inbound: 5064, backlog: 7290 },
  2021: { ebitda: 580.4, margin: 9.1, inbound: 6754, backlog: 7658 },
  2022: { ebitda: 646.5, margin: 9.6, inbound: 8079, backlog: 9353 },
  2023: { ebitda: 819.6, margin: 10.5, inbound: 10983, backlog: 13231 },
  2024: { ebitda: 1351.1, margin: 14.9, inbound: 11575, backlog: 14376 },
  2025: { ebitda: 1824.1, margin: 18.4, inbound: 11156, backlog: 16572 },
  2026: { ebitda: 2190, margin: null, inbound: null, backlog: 16066, est: true },
};

const STORY = {
  2017: ['A fusão', 'Em janeiro nasce a TechnipFMC, da junção da FMC Technologies com a Technip. O mercado offshore ainda está no fundo do poço depois da queda do petróleo de 2014–16, e quase não há projetos novos.'],
  2018: ['Prejuízo e plano de divisão', 'O petróleo despenca no fim do ano. A empresa reconhece baixas contábeis bilionárias (prejuízo de US$1,9 bi) e em agosto anuncia o plano de se dividir em duas.'],
  2019: ['Passado a limpo', 'Em junho fecha os acordos com as autoridades dos EUA, da França e do Brasil para encerrar o antigo caso de corrupção da Technip. Novas baixas contábeis levam a um prejuízo de US$2,4 bi. A dívida bruta chega ao pico de US$4,5 bi.'],
  2020: ['O pior ano', 'A pandemia derruba o petróleo. A ação chega a US$3,73 em março (preço ajustado). A divisão é adiada e depois retomada, e uma baixa de goodwill gera um prejuízo de US$3,3 bi. Mesmo assim, o caixa livre continua positivo (US$401 mi).'],
  2021: ['A nova empresa nasce desacreditada', 'Em 16 de fevereiro a Technip Energies vira outra empresa. A TechnipFMC fica com subsea e superfície, uma margem de só 9% e dívida ainda alta. Começa a vender suas ações da Technip Energies e corta a dívida bruta para US$2,0 bi. Os pedidos sobem 33%, mas a ação termina o ano em US$5,92 (−15%).'],
  2022: ['Os pedidos voltam', 'Sai da bolsa de Paris. Os pedidos de Subsea crescem 36% (US$6,7 bi) e a carteira passa de US$9 bi. Em julho, com a ação a US$5,62, começa a primeira recompra. O lucro contábil ainda é negativo por efeitos de câmbio e participações, mas o mercado enxerga a virada: a ação dobra (+106%).'],
  2023: ['O ano dos pedidos recordes', 'US$11,0 bi em pedidos, sendo US$9,7 bi em Subsea (1,5 dólar de pedido novo para cada dólar faturado). A carteira salta para US$13,2 bi e o dividendo volta. O EBITDA ajustado sobe 27%. A ação sobe 65%.'],
  2024: ['Os pedidos viram lucro', 'Os contratos de 2022–23 entram na receita: +16%, e o EBITDA ajustado salta 65% (margem de 14,9%). O lucro líquido chega a US$843 mi. A S&P e a Fitch dão grau de investimento. As recompras dobram (US$400 mi) e o conselho autoriza mais US$1 bi. A ação sobe 44%.'],
  2025: ['A máquina de caixa', 'A margem chega a 18,4%, o caixa livre a US$1,45 bi e as recompras a US$918 mi. A Moody’s também dá grau de investimento (e sobe a nota de novo em setembro). A carteira termina em US$16,6 bi e o conselho autoriza mais US$2 bi em recompras. Mesmo com a queda de abril (US$23,18), a ação fecha o ano com alta de 54%.'],
  2026: ['Pico e correção', 'A margem passa de 21% no 2º trimestre e a empresa eleva a projeção de EBITDA para ~US$2,19 bi. A ação chega a US$80,08 em 3 de setembro. No 3T26 o lucro veio acima do esperado, mas os pedidos caíram 15% e a carteira encolheu um pouco. A ação recua para a faixa de US$58–64, ainda +30% no ano.'],
};

export function setupAlta({ fin, px, showTip, hideTip }) {
  const Y = fin?.years || {}, P = fin?.points || {}, SH = fin?.shares || {}, Q = fin?.quarters || {};
  const rows = px?.rows || [];
  const at = day => { let r = null; for (const p of rows) { if (p[0] <= day) r = p; else break; } return r; };
  const shKeys = Object.keys(SH).filter(k => SH[k] > 1e6).sort();
  const sharesAt = day => { let v = null; for (const k of shKeys) if (k <= day) v = SH[k]; return v; };
  const last = rows[rows.length - 1];
  const p0 = at('2021-12-31');
  if (!last || !p0) return () => {};

  // ---- decomposition: end-2021 -> today
  const sh0 = sharesAt('2022-01-31'), sh1 = SH[shKeys[shKeys.length - 1]];
  const nd0 = (P['2021-12-31'].debt - P['2021-12-31'].cash) / 1e6;
  const lastP = Object.keys(P).sort().pop(), nd1 = (P[lastP].debt - P[lastP].cash) / 1e6;
  const mc0 = p0[1] * sh0 / 1e6, mc1 = last[1] * sh1 / 1e6;           // US$ mi
  const ev0 = mc0 + nd0, ev1 = mc1 + nd1;
  const e0 = CURATED[2021].ebitda, e1 = CURATED[2026].ebitda;
  const F = [
    { k: 'Lucro operacional (EBITDA ajustado)', f: e1 / e0, a: `US$${nf(e0, 0)} mi`, b: `~US$${nf(e1 / 1000, 2)} bi`, c: 'var(--c1)' },
    { k: 'Múltiplo (valor da empresa ÷ EBITDA)', f: (ev1 / e1) / (ev0 / e0), a: `${nf(ev0 / e0, 1)}×`, b: `${nf(ev1 / e1, 1)}×`, c: 'var(--c2)' },
    { k: 'Dívida líquida virou caixa', f: (mc1 / ev1) / (mc0 / ev0), a: `dívida líq. US$${nf(nd0, 0)} mi`, b: `caixa líq. US$${nf(-nd1, 0)} mi`, c: '#6b5fb5' },
    { k: 'Menos ações (recompras)', f: sh0 / sh1, a: `${nf(sh0 / 1e6, 0)} mi ações`, b: `${nf(sh1 / 1e6, 0)} mi ações`, c: '#3f8f6b' },
  ];
  const total = last[1] / p0[1], ln = Math.log(total);
  F.forEach(x => { x.share = Math.log(x.f) / ln; });

  const ttmEps = Object.keys(Q).sort().slice(-4).reduce((s, k) => s + (Q[k].eps || 0), 0);
  const peak = rows.reduce((m, r) => r[1] > m[1] ? r : m, rows[0]);
  const low = rows.filter(r => r[0] >= '2020-01-01').reduce((m, r) => r[1] < m[1] ? r : m, rows[0]);
  const fd = d => `${+d.slice(8)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;
  $('#altaKpis').innerHTML = [
    ['Fim de 2021', `US$${nf(p0[1], 2)}`, `valor de mercado US$${nf(mc0 / 1000, 1)} bi`],
    ['Fundo (pandemia)', `US$${nf(low[1], 2)}`, fd(low[0]) + ' · preço ajustado'],
    ['Pico', `US$${nf(peak[1], 2)}`, fd(peak[0])],
    ['Hoje', `US$${nf(last[1], 2)}`, `${fd(last[0])} · US$${nf(mc1 / 1000, 1)} bi`],
    ['Alta desde 2021', `${nf(total, 1)}×`, `preço/lucro hoje ${nf(last[1] / ttmEps, 0)}×`],
  ].map(([l, v, d]) => `<div class="kpi"><div class="l">${l}</div><div class="v">${v}</div><div class="d">${d}</div></div>`).join('');

  $('#decompTable').innerHTML = `<tr><th>Motor</th><th>Fim de 2021</th><th>Hoje</th><th>Multiplicou por</th><th>Parte da alta</th></tr>` +
    F.map(x => `<tr><td><i class="sw" style="background:${x.c}"></i>${x.k}</td><td>${x.a}</td><td>${x.b}</td><td><b>${nf(x.f, 2)}×</b></td><td>${nf(x.share * 100, 0)}%</td></tr>`).join('') +
    `<tr><td><b>Preço da ação</b></td><td>US$${nf(p0[1], 2)}</td><td>US$${nf(last[1], 2)}</td><td><b>${nf(total, 1)}×</b></td><td>100%</td></tr>`;

  function drawDecomp() {
    const el = $('#cDecomp'), W = el.clientWidth, H = el.clientHeight; if (!W) return;
    const L = 8, R = 8, top = 34, bh = 46, iw = W - L - R;
    let x = L, s = '';
    const sum = F.reduce((a, f) => a + Math.max(0, f.share), 0);
    F.forEach((f, i) => {
      const w = Math.max(0, f.share) / sum * iw;
      s += `<rect class="hit" data-i="${i}" x="${x + (i ? 1 : 0)}" y="${top}" width="${Math.max(1, w - (i ? 2 : 0))}" height="${bh}" rx="4" fill="${f.c}"/>`;
      if (w > 30) s += `<text x="${x + w / 2}" y="${top + bh / 2 + 5}" text-anchor="middle" style="fill:#fff;font-size:13px;font-weight:700">${nf(f.share * 100, 0)}%${w > 80 ? ' · ' + nf(f.f, 1) + '×' : ''}</text>`;
      x += w;
    });
    s += `<text x="${L}" y="18" style="font-size:12px;fill:var(--ink2)">US$${nf(p0[1], 2)} (fim de 2021)</text><text x="${W - R}" y="18" text-anchor="end" style="font-size:12px;fill:var(--ink2)">US$${nf(last[1], 2)} (hoje) = ${nf(total, 1)}×</text>`;
    s += `<text x="${L}" y="${top + bh + 26}" style="font-size:12px">${W < 520 ? 'Largura = quanto cada motor explica' : 'Largura de cada bloco = quanto aquele motor explica da alta (em escala multiplicativa)'}</text>`;
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Decomposição da alta da ação">${s}</svg>`;
    el.onmousemove = e => { const h = e.target.closest('.hit'); if (!h) return hideTip(); const f = F[+h.dataset.i]; showTip(e, `<b>${f.k}</b><br>${f.a} → ${f.b}<br>multiplicou por ${nf(f.f, 2)} · ${nf(f.share * 100, 0)}% da alta`); };
    el.onmouseleave = hideTip;
  }
  $('#decompLegend').innerHTML = F.map(f => `<span><i style="background:${f.c}"></i>${f.k}</span>`).join('');

  // ---- indexed lines, 2021 = 100
  const yrs = [2021, 2022, 2023, 2024, 2025, 2026];
  const priceY = y => (y === 2026 ? last : at(`${y}-12-31`))[1];
  const SER = [
    { k: 'Pedidos (inbound)', c: '#6b5fb5', v: yrs.map(y => CURATED[y].inbound), raw: y => `US$${bi(CURATED[y].inbound)} bi` },
    { k: 'EBITDA ajustado', c: 'var(--c2)', v: yrs.map(y => CURATED[y].ebitda), raw: y => `US$${bi(CURATED[y].ebitda)} bi${CURATED[y].est ? ' (projeção)' : ''}` },
    { k: 'Preço da ação', c: 'var(--c1)', v: yrs.map(priceY), raw: y => `US$${nf(priceY(y), 2)}` },
  ].map(s => ({ ...s, idx: s.v.map(v => v == null ? null : v / s.v[0] * 100) }));
  $('#idxLegend').innerHTML = SER.map(s => `<span><i style="background:${s.c}"></i>${s.k}</span>`).join('');

  function drawIdx() {
    const el = $('#cIdx'), W = el.clientWidth, H = el.clientHeight; if (!W) return;
    const L = 40, R = 92, T = 10, B = 24, iw = W - L - R, ih = H - T - B;
    const max = Math.max(...SER.flatMap(s => s.idx.filter(v => v != null)));
    const step = max > 600 ? 200 : 100, top = Math.ceil(max / step) * step;
    const x = i => L + i / (yrs.length - 1) * iw, y = v => T + ih - v / top * ih;
    let s = '';
    for (let v = 0; v <= top; v += step) s += `<line x1="${L}" x2="${L + iw}" y1="${y(v)}" y2="${y(v)}" stroke="${v === 100 ? '#c3ccd5' : 'var(--grid)'}"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${v}</text>`;
    yrs.forEach((yr, i) => { s += `<text x="${x(i)}" y="${H - 6}" text-anchor="middle">${yr === 2026 ? '2026*' : yr}</text>`; });
    const ends = [];
    SER.forEach(se => {
      const pts = se.idx.map((v, i) => v == null ? null : [x(i), y(v)]).filter(Boolean);
      s += `<path d="${pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('')}" fill="none" stroke="${se.c}" stroke-width="2.5" stroke-linejoin="round"/>`;
      pts.forEach(p => { s += `<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="${se.c}" stroke="#fff" stroke-width="2"/>`; });
      const lp = pts[pts.length - 1]; ends.push({ y: lp[1], x: lp[0], t: `${se.k.split(' (')[0]} ${nf(se.idx[pts.length - 1], 0)}` });
    });
    ends.sort((a, b) => a.y - b.y).forEach((e, i, arr) => { if (i && e.y - arr[i - 1].y < 15) e.y = arr[i - 1].y + 15; });
    ends.forEach(e => { s += `<text x="${e.x + 8}" y="${e.y + 4}" style="font-size:11.5px;fill:var(--ink2)">${e.t}</text>`; });
    yrs.forEach((_, i) => { s += `<rect class="hit" data-i="${i}" x="${x(i) - iw / (yrs.length - 1) / 2}" y="${T}" width="${iw / (yrs.length - 1)}" height="${ih}" fill="transparent"/>`; });
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Pedidos, EBITDA e preço indexados">${s}</svg>`;
    el.onmousemove = e => {
      const h = e.target.closest('.hit'); if (!h) return hideTip();
      const i = +h.dataset.i, yr = yrs[i];
      showTip(e, `<b>${yr}${yr === 2026 ? ' (até agora)' : ''}</b><br>` + SER.map(se => se.idx[i] == null ? `${se.k}: —` : `${se.k}: ${se.raw(yr)} (índice ${nf(se.idx[i], 0)})`).join('<br>'));
    };
    el.onmouseleave = hideTip;
  }

  // ---- year-by-year table and story
  const yy = [2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026];
  const m = v => v == null ? '—' : nf(v / 1e6, 0);
  const ttm = k => Object.keys(Q).filter(q => q.startsWith('2026')).reduce((s, q) => s + (Q[q][k] || 0), 0);
  const val = (y, k) => y === 2026 ? ttm(k) : Y[y]?.[k];
  const chg = y => { const a = at(`${y - 1}-12-31`), b = y === 2026 ? last : at(`${y}-12-31`); return b[1] / a[1] - 1; };
  $('#yby').innerHTML = `<tr><th>Ano <small>(US$ mi)</small></th><th>Receita</th><th>EBITDA aj.</th><th>Margem</th><th>Lucro líq.</th><th>Caixa livre</th><th>Pedidos</th><th>Carteira</th><th>Devolvido</th><th>Ações (mi)</th><th>Preço fim</th><th>No ano</th></tr>` +
    yy.map(y => {
      const c = CURATED[y] || {}, r = chg(y), ni = val(y, 'net_income'), sh = sharesAt(`${y + 1}-02-28`) || sh1;
      const ret = (val(y, 'buyback') || 0) + (val(y, 'dividends') || 0);
      return `<tr class="${y < 2019 ? 'dim' : ''}"><td>${y}${y === 2026 ? '*' : ''}</td><td>${m(val(y, 'revenue'))}</td><td>${c.ebitda && !c.est ? nf(c.ebitda, 0) : (c.est ? '~' + nf(c.ebitda, 0) : '—')}</td><td>${c.margin ? nf(c.margin, 1) + '%' : '—'}</td>` +
        `<td class="${ni < 0 ? 'neg' : ''}">${m(ni)}</td><td>${m(val(y, 'fcf'))}</td><td>${c.inbound ? nf(c.inbound, 0) : '—'}</td><td>${c.backlog ? nf(c.backlog, 0) : '—'}</td><td>${m(ret)}</td><td>${nf(sh / 1e6, 0)}</td>` +
        `<td>US$${nf((y === 2026 ? last : at(`${y}-12-31`))[1], 2)}</td><td class="${r < 0 ? 'neg' : ''}"><b>${r >= 0 ? '+' : ''}${nf(r * 100, 0)}%</b></td></tr>`;
    }).join('');
  $('#story').innerHTML = yy.map(y => {
    const r = chg(y), [t, txt] = STORY[y];
    return `<div class="yr ${r < 0 ? 'down' : ''}"><h4>${y} · ${t} <span class="chg">ação ${r >= 0 ? '+' : ''}${nf(r * 100, 0)}%</span></h4><p>${txt}</p></div>`;
  }).join('');

  return () => { drawDecomp(); drawIdx(); };
}
