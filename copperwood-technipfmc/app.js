// TechnipFMC study notebook: timeline, numbers and charts from the JSON the daily pipeline writes.
import { setupAlta } from './alta.js';
const $ = (s, el = document) => el.querySelector(s);
let drawAlta = () => {};
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const nf = (v, d = 1) => v.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
const money = v => v == null ? '—' : (Math.abs(v) >= 1e9 ? 'US$' + nf(v / 1e9, 2) + ' bi' : 'US$' + nf(v / 1e6, 0) + ' mi');
const moneyShort = v => Math.abs(v) >= 1e9 ? nf(v / 1e9, Math.abs(v) >= 1e10 ? 0 : 1) + ' bi' : nf(v / 1e6, 0) + ' mi';
const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const KINDS = { official: 'Oficial', press: 'Imprensa', sec: 'SEC' };
const CATS = {
  contracts: 'Contratos', results: 'Resultados', operations: 'Operações', technology: 'Tecnologia', leadership: 'Liderança',
  capital: 'Capital e dívida', legal: 'Jurídico', events: 'Eventos e conferências', market: 'Mercado e ação',
  people: 'Pessoas e comunidade', filings: 'Documentos SEC', other: 'Outros',
};
const SIZES = { significant: 'US$75–250 mi', sizable: 'US$250–500 mi', substantial: 'US$250–500 mi', large: 'US$500 mi–1 bi', major: '> US$1 bi' };

const get = f => fetch('data/' + f, { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).catch(() => null);
const [news, fin, px, meta] = await Promise.all([get('news.json'), get('financials.json'), get('price.json'), get('meta.json')]);
const items = news?.items || [];

// ------------------------------------------------------------------ tabs
const tabs = [...document.querySelectorAll('.tab')];
// old tab links (#numeros, #alta…) land on the matching chapter
const OLD = { numeros: 'c7', alta: 'c4', estudo: 'c1', ajudar: 'c10' };
function show() {
  const id = location.hash.slice(1);
  const welcome = !id || id === 'inicio';
  $('#wel').hidden = !welcome; $('#site').hidden = welcome;
  if (welcome) { scrollTo(0, 0); drawSpark(); return; }
  const chapter = /^c\d+$/.test(id) ? id : OLD[id];
  const tab = chapter ? 'leitura' : (tabs.find(t => t.id === id) ? id : 'leitura');
  tabs.forEach(t => t.hidden = t.id !== tab);
  document.querySelectorAll('#tabs a').forEach(a => a.classList.toggle('on', a.dataset.tab === tab));
  $('.progress').hidden = tab !== 'leitura';
  if (tab === 'leitura') { drawCharts(); drawAlta(); }
  if (chapter) requestAnimationFrame(() => $('#' + chapter)?.scrollIntoView());
  else scrollTo(0, 0);
}
addEventListener('hashchange', show);

// ------------------------------------------------------------------ header
if (meta?.updated) {
  const d = new Date(meta.updated.replace('Z', ':00Z'));
  $('#upd').innerHTML = `Atualizado em ${d.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}<br>${items.length.toLocaleString('pt-BR')} itens na linha do tempo`;
} else $('#upd').textContent = '';

// ------------------------------------------------------------------ timeline
const state = { q: '', kinds: new Set(Object.keys(KINDS)), cat: '', year: '', big: false, shown: 120 };
const years = [...new Set(items.map(x => x.date.slice(0, 4)))].sort();

$('#kinds').innerHTML = Object.entries(KINDS).map(([k, l]) =>
  `<button class="on" data-k="${k}">${l} <small>${items.filter(x => x.kind === k).length}</small></button>`).join('');
const catCount = c => items.filter(x => x.cat === c).length;
$('#cat').innerHTML = '<option value="">Todos os assuntos</option>' +
  Object.entries(CATS).filter(([c]) => catCount(c)).map(([c, l]) => `<option value="${c}">${l} (${catCount(c)})</option>`).join('');
$('#year').innerHTML = '<option value="">Todos os anos</option>' + years.slice().reverse().map(y => `<option>${y}</option>`).join('');

function drawYears() {
  const counts = years.map(y => items.filter(x => x.date.startsWith(y) && state.kinds.has(x.kind)).length);
  const max = Math.max(1, ...counts);
  $('#years').innerHTML = years.map((y, i) =>
    `<button data-y="${y}" class="${state.year === y ? 'on' : ''}" title="${y}: ${counts[i]} itens"><i style="height:${Math.max(2, counts[i] / max * 48)}px"></i><span>${y}</span></button>`).join('');
}

function filtered() {
  const words = state.q.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(/\s+/).filter(Boolean);
  return items.filter(x => state.kinds.has(x.kind)
    && (!state.cat || x.cat === state.cat)
    && (!state.year || x.date.startsWith(state.year))
    && (!state.big || x.size === 'large' || x.size === 'major')
    && (!words.length || words.every(w => (x.title + ' ' + x.source + ' ' + x.type).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').includes(w))));
}

function hi(text) {
  let s = esc(text);
  for (const w of state.q.split(/\s+/).filter(w => w.length > 1)) {
    s = s.replace(new RegExp('(' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi'), '<mark>$1</mark>');
  }
  return s;
}

function drawFeed() {
  const list = filtered();
  $('#count').textContent = `${list.length.toLocaleString('pt-BR')} ${list.length === 1 ? 'item' : 'itens'}` +
    (list.length ? ` · de ${fmtDate(list[list.length - 1].date)} a ${fmtDate(list[0].date)}` : '');
  let html = '', month = '';
  for (const x of list.slice(0, state.shown)) {
    const m = x.date.slice(0, 7);
    if (m !== month) {
      if (month) html += '</div>';
      month = m;
      html += `<h4 class="month"><b>${MONTHS[+m.slice(5) - 1]}</b> ${m.slice(0, 4)}</h4><div class="items">`;
    }
    const size = x.size ? `<span class="sz ${x.size}" title="Faixa de valor que a TechnipFMC usa para “${x.size}”">${x.size} · ${SIZES[x.size] || ''}</span>` : '';
    html += `<div class="it ${x.kind}"><div class="meta"><span>${+x.date.slice(8)} ${MONTHS[+x.date.slice(5, 7) - 1].slice(0, 3)}</span><span class="k">${KINDS[x.kind]}</span><span class="cat">${CATS[x.cat] || x.cat}</span>${size}<span>${esc(x.kind === 'official' ? x.type : x.source)}</span></div>` +
      `<a class="t" href="${esc(x.url)}" target="_blank" rel="noopener">${hi(x.title)}</a></div>`;
  }
  if (month) html += '</div>';
  $('#feed').innerHTML = html || '<p class="note">Nada encontrado com esses filtros.</p>';
  $('#more').hidden = list.length <= state.shown;
  $('#more').textContent = `Mostrar mais (${(list.length - state.shown).toLocaleString('pt-BR')} restantes)`;
}
const fmtDate = d => `${+d.slice(8)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;
const refresh = () => { state.shown = 120; drawYears(); drawFeed(); };

let qt;
$('#q').addEventListener('input', e => { clearTimeout(qt); qt = setTimeout(() => { state.q = e.target.value.trim(); refresh(); }, 150); });
$('#kinds').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const k = b.dataset.k;
  if (state.kinds.has(k) && state.kinds.size > 1) state.kinds.delete(k); else state.kinds.add(k);
  b.classList.toggle('on', state.kinds.has(k));
  refresh();
});
$('#cat').addEventListener('change', e => { state.cat = e.target.value; refresh(); });
$('#year').addEventListener('change', e => { state.year = e.target.value; refresh(); });
$('#years').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  state.year = state.year === b.dataset.y ? '' : b.dataset.y;
  $('#year').value = state.year; refresh();
});
$('#big').addEventListener('change', e => {
  state.big = e.target.checked;
  if (state.big) { state.cat = ''; $('#cat').value = ''; }
  refresh();
});
$('#more').addEventListener('click', () => { state.shown += 200; drawFeed(); });

// ------------------------------------------------------------------ numbers
const Q = fin?.quarters || {}, Y = fin?.years || {}, P = fin?.points || {}, SH = fin?.shares || {};
const qKeys = Object.keys(Q).sort(), pKeys = Object.keys(P).sort(), shKeys = Object.keys(SH).filter(k => SH[k] > 1e6).sort();
const last4 = (k) => { const ks = qKeys.filter(q => Q[q][k] != null).slice(-4); return ks.length === 4 ? ks.reduce((s, q) => s + Q[q][k], 0) : null; };
const lastQ = qKeys[qKeys.length - 1], lastP = pKeys[pKeys.length - 1];
const qLabel = d => `${Math.ceil(+d.slice(5, 7) / 3)}T${d.slice(2, 4)}`;
const price = px?.rows?.length ? px.rows[px.rows.length - 1] : null;
const shares = shKeys.length ? SH[shKeys[shKeys.length - 1]] : null;
const yoy = (k) => { const prev = (+lastQ.slice(0, 4) - 1) + lastQ.slice(4); return Q[prev]?.[k] ? (Q[lastQ][k] / Q[prev][k] - 1) : null; };
const pct = v => v == null ? '' : (v >= 0 ? '+' : '') + nf(v * 100, 1) + '% vs. ano anterior';

const live = {
  ttmRev: money(last4('revenue')), ttmFcf: money(last4('fcf')),
  netCash: lastP ? money(P[lastP].cash - P[lastP].debt) : '—',
  mcap: price && shares ? money(price[1] * shares) : '—',
  shares: shares ? nf(shares / 1e6, 0) + ' milhões' : '—',
};
document.querySelectorAll('[data-k]').forEach(el => { if (live[el.dataset.k]) el.textContent = live[el.dataset.k]; });

function kpis() {
  if (!lastQ) return '<p class="note">Números indisponíveis.</p>';
  const q = Q[lastQ], p = P[lastP] || {};
  const tiles = [
    [`Receita ${qLabel(lastQ)}`, money(q.revenue), pct(yoy('revenue'))],
    [`Lucro líquido ${qLabel(lastQ)}`, money(q.net_income), `LPA US$${nf(q.eps ?? 0, 2)}`],
    ['Receita 12 meses', live.ttmRev, `lucro ${money(last4('net_income'))}`],
    ['Caixa livre 12 meses', live.ttmFcf, `recompras ${money(last4('buyback'))}`],
    ['Caixa líquido', live.netCash, `caixa ${money(p.cash)} − dívida ${money(p.debt)}`],
    ['Carteira (RPO)', money(p.backlog), `em ${fmtDate(lastP)}`],
  ];
  if (price) tiles.push(['Ação FTI', 'US$' + nf(price[1], 2), `${fmtDate(price[0])} · valor de mercado ${live.mcap}`]);
  return tiles.map(([l, v, d]) => `<div class="kpi"><div class="l">${l}</div><div class="v">${v}</div><div class="d">${d}</div></div>`).join('');
}
$('#kpis').innerHTML = kpis();

function annual() {
  const ys = Object.keys(Y).filter(y => +y >= 2016).sort().reverse();
  const cols = [['revenue', 'Receita'], ['op_income', 'Lucro operacional'], ['net_income', 'Lucro líquido'], ['eps', 'LPA'], ['ocf', 'Caixa operacional'], ['capex', 'Capex'], ['fcf', 'Caixa livre'], ['buyback', 'Recompras'], ['dividends', 'Dividendos']];
  const cell = (k, v) => v == null ? '<td>—</td>' : `<td class="${v < 0 ? 'neg' : ''}">${k === 'eps' ? nf(v, 2) : nf(v / 1e6, 0)}</td>`;
  return `<tr><th>Ano <small>(US$ mi)</small></th>${cols.map(c => `<th>${c[1]}</th>`).join('')}</tr>` +
    ys.map(y => `<tr class="${+y < 2019 ? 'dim' : ''}"><td>${y}${+y < 2019 ? ' *' : ''}</td>${cols.map(([k]) => cell(k, Y[y][k])).join('')}</tr>`).join('');
}
$('#ann').innerHTML = annual();

// ------------------------------------------------------------------ charts (plain SVG)
const tip = $('#tip');
function showTip(e, html) {
  tip.innerHTML = html; tip.hidden = false;
  const r = tip.getBoundingClientRect();
  let x = e.clientX + 14, y = e.clientY - r.height - 10;
  if (x + r.width > innerWidth - 8) x = e.clientX - r.width - 14;
  if (y < 8) y = e.clientY + 16;
  tip.style.left = x + 'px'; tip.style.top = y + 'px';
}
const hideTip = () => { tip.hidden = true; };

function ticks(min, max, n = 4) {
  const span = max - min || 1, raw = span / n, mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map(m => m * mag).find(s => span / s <= n) || raw;
  const out = [];
  const end = Math.ceil(max / step - 1e-9) * step;
  for (let v = Math.floor(min / step + 1e-9) * step; v <= end + step * 1e-9; v += step) out.push(+v.toFixed(10));
  return out;
}

// rows: [{label, vals:[...], tip}] ; colors per stacked key
function bars(el, rows, { colors = ['var(--c1)'], fmt = moneyShort, yearTicks = false } = {}) {
  const W = el.clientWidth, H = el.clientHeight; if (!W || !rows.length) { el.innerHTML = ''; return; }
  const L = 46, R = 6, T = 8, B = 22, iw = W - L - R, ih = H - T - B;
  const tops = rows.map(r => r.vals.reduce((s, v) => s + Math.max(0, v || 0), 0)), bots = rows.map(r => r.vals.reduce((s, v) => s + Math.min(0, v || 0), 0));
  const tk = ticks(Math.min(0, ...bots), Math.max(0, ...tops));
  const lo = tk[0], hi = tk[tk.length - 1], y = v => T + ih - (v - lo) / (hi - lo) * ih;
  const band = iw / rows.length, bw = Math.max(2, Math.min(26, band * 0.72));
  let s = tk.map(v => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="${v === 0 ? '#c3ccd5' : 'var(--grid)'}"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${v === 0 ? '0' : fmt(v)}</text>`).join('');
  rows.forEach((r, i) => {
    const cx = L + band * i + band / 2;
    let up = 0, down = 0;
    r.vals.forEach((v, j) => {
      if (!v) return;
      const a = v >= 0 ? up : down, b = a + v;
      if (v >= 0) up = b; else down = b;
      const y1 = y(Math.max(a, b)), h = Math.max(1, Math.abs(y(a) - y(b)) - (r.vals.length > 1 ? 1 : 0));
      s += `<rect x="${cx - bw / 2}" y="${y1}" width="${bw}" height="${h}" rx="2" fill="${v < 0 && colors.length === 1 ? 'var(--neg)' : colors[j]}"/>`;
    });
    const show = yearTicks ? r.label.startsWith('1T') && (rows.length < 30 || +r.label.slice(2) % 2 === 0) : (rows.length <= 12 || i % Math.ceil(rows.length / 10) === 0);
    if (show) s += `<text x="${cx}" y="${H - 6}" text-anchor="middle">${yearTicks ? '20' + r.label.slice(2) : r.label}</text>`;
    s += `<rect class="hit" data-i="${i}" x="${L + band * i}" y="${T}" width="${band}" height="${ih}" fill="transparent"/>`;
  });
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img">${s}</svg>`;
  el.onmousemove = e => { const h = e.target.closest('.hit'); if (h) showTip(e, rows[+h.dataset.i].tip); else hideTip(); };
  el.onmouseleave = hideTip;
}

// pts: [[isoDate, value]] ; marks: [{d, title, url, size}]
function line(el, pts, { fmt = moneyShort, marks = [], unit = '', zero = true } = {}) {
  const W = el.clientWidth, H = el.clientHeight; if (!W || pts.length < 2) { el.innerHTML = ''; return; }
  const L = 46, R = 8, T = 10, B = 22, iw = W - L - R, ih = H - T - B;
  const t = d => Date.parse(d), t0 = t(pts[0][0]), t1 = t(pts[pts.length - 1][0]);
  const vals = pts.map(p => p[1]), tk = ticks(zero ? Math.min(0, ...vals) : Math.min(...vals), Math.max(...vals));
  const lo = tk[0], hi = tk[tk.length - 1];
  const x = d => L + (t(d) - t0) / (t1 - t0 || 1) * iw, y = v => T + ih - (v - lo) / (hi - lo) * ih;
  let s = tk.map(v => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="var(--grid)"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${fmt(v)}</text>`).join('');
  const y0 = +pts[0][0].slice(0, 4), y1 = +pts[pts.length - 1][0].slice(0, 4), every = (y1 - y0) > 6 ? 2 : 1;
  for (let yr = y0 + 1; yr <= y1; yr++) if ((yr - y0) % every === 0 || every === 1) {
    const xx = x(yr + '-01-01');
    s += `<line x1="${xx}" x2="${xx}" y1="${T}" y2="${T + ih}" stroke="var(--grid)"/><text x="${xx}" y="${H - 6}" text-anchor="middle">${yr}</text>`;
  }
  const step = Math.max(1, Math.floor(pts.length / (iw * 1.5)));
  const path = pts.filter((_, i) => i % step === 0 || i === pts.length - 1).map((p, i) => `${i ? 'L' : 'M'}${x(p[0]).toFixed(1)},${y(p[1]).toFixed(1)}`).join('');
  s += `<path d="${path}" fill="none" stroke="var(--c1)" stroke-width="2" stroke-linejoin="round"/>`;
  const near = d => { let a = 0, b = pts.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (pts[m][0] < d) a = m; else b = m; } return pts[b][0] <= d ? pts[b] : pts[a]; };
  const mk = marks.filter(m => m.d >= pts[0][0]).map(m => ({ ...m, v: near(m.d)[1] }));
  mk.forEach((m, i) => { s += `<circle class="mk" data-i="${i}" cx="${x(m.d)}" cy="${y(m.v)}" r="${m.size === 'major' ? 5.5 : 4.5}" fill="${m.size === 'major' ? '#a33a22' : 'var(--c2)'}" stroke="#fff" stroke-width="2" style="cursor:pointer"/>`; });
  s += `<line id="xh" x1="0" x2="0" y1="${T}" y2="${T + ih}" stroke="#9aa5b1" stroke-dasharray="3 3" visibility="hidden"/><circle id="xd" r="4" fill="var(--c1)" stroke="#fff" stroke-width="2" visibility="hidden"/>`;
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img">${s}</svg>`;
  const svg = el.firstChild, xh = $('#xh', el), xd = $('#xd', el);
  el.onmousemove = e => {
    const r = svg.getBoundingClientRect(), mx = (e.clientX - r.left) * W / r.width;
    const m = e.target.closest('.mk');
    if (m) {
      const k = mk[+m.dataset.i];
      xh.setAttribute('visibility', 'hidden'); xd.setAttribute('visibility', 'hidden');
      return showTip(e, `<b>${fmtDate(k.d)} · ${k.size}</b><br>${esc(k.title)}<br><small>ação: US$${nf(k.v, 2)} · clique para abrir</small>`);
    }
    if (mx < L || mx > W - R) { hideTip(); return; }
    const d = new Date(t0 + (mx - L) / iw * (t1 - t0)).toISOString().slice(0, 10), p = near(d);
    xh.setAttribute('x1', x(p[0])); xh.setAttribute('x2', x(p[0])); xh.setAttribute('visibility', 'visible');
    xd.setAttribute('cx', x(p[0])); xd.setAttribute('cy', y(p[1])); xd.setAttribute('visibility', 'visible');
    showTip(e, `<b>${fmtDate(p[0])}</b><br>${unit}${fmt(p[1])}`);
  };
  el.onclick = e => { const m = e.target.closest('.mk'); if (m) open(mk[+m.dataset.i].url, '_blank', 'noopener'); };
  el.onmouseleave = () => { hideTip(); xh.setAttribute('visibility', 'hidden'); xd.setAttribute('visibility', 'hidden'); };
}

let range = 5;
function drawCharts() {
  if ($('#leitura').hidden || !lastQ) return;
  const from = range === 5 ? String(+lastQ.slice(0, 4) - 5) + lastQ.slice(4) : '0000';
  $('#rangeNote').textContent = range === 5 ? '' : 'Antes de 2019 os números incluem a Technip Energies (2017–18) ou só a FMC Technologies (2016): não compare direto com os anos recentes.';
  const qs = qKeys.filter(q => q > from);
  const qrows = k => qs.filter(q => Q[q][k] != null).map(q => ({ label: qLabel(q), vals: [Q[q][k]], tip: `<b>${qLabel(q)}</b> · ${fmtDate(q)}<br>${money(Q[q][k])}` }));
  bars($('#cRev'), qrows('revenue'), { yearTicks: true });
  bars($('#cNI'), qrows('net_income'), { yearTicks: true });
  bars($('#cFCF'), qrows('fcf'), { yearTicks: true });
  bars($('#cRPO'), pKeys.filter(k => k > from && P[k].backlog).map(k => ({ label: qLabel(k), vals: [P[k].backlog], tip: `<b>${fmtDate(k)}</b><br>RPO ${money(P[k].backlog)}` })), { yearTicks: true });
  const ys = Object.keys(Y).sort().filter(y => +y >= (range === 5 ? +lastQ.slice(0, 4) - 6 : 0));
  bars($('#cRet'), ys.map(y => ({ label: y, vals: [Y[y].buyback || 0, Y[y].dividends || 0], tip: `<b>${y}</b><br>Recompras: ${money(Y[y].buyback || 0)}<br>Dividendos: ${money(Y[y].dividends || 0)}` })), { colors: ['var(--c1)', 'var(--c2)'] });
  line($('#cSh'), shKeys.filter(k => k > from).map(k => [k, SH[k]]), { fmt: v => nf(v / 1e6, 0) + ' mi', zero: false });
  if (px?.rows) {
    const start = range === 5 ? from.slice(0, 7) : '0000';
    const marks = items.filter(x => x.size === 'large' || x.size === 'major').map(x => ({ d: x.date, title: x.title, url: x.url, size: x.size }));
    line($('#cPx'), px.rows.filter(r => r[0] > start), { fmt: v => 'US$' + nf(v, 0), marks });
  } else $('#cPx').innerHTML = '<p class="note">Preço indisponível hoje.</p>';
}
document.querySelector('.range').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  range = +b.dataset.r;
  document.querySelectorAll('.range button').forEach(x => x.classList.toggle('on', x === b));
  drawCharts();
});
let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { drawCharts(); if (!$('#leitura').hidden) drawAlta(); if (!$('#wel').hidden) drawSpark(); }, 150); });

// ------------------------------------------------------------------ pipeline tab
if (meta) {
  const c = meta.counts || {};
  $('#meta').innerHTML = [
    ['Última rodada', meta.updated ? new Date(meta.updated.replace('Z', ':00Z')).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '—', ''],
    ['Itens no total', (meta.total || items.length).toLocaleString('pt-BR'), ''],
    ['Novos nesta rodada', String((c.official || 0) + (c.sec || 0) + (c.press || 0)), `oficiais ${c.official || 0} · SEC ${c.sec || 0} · imprensa ${c.press || 0}`],
    ['Balanços / preço', `${c.financials === 'ok' ? 'ok' : '—'} / ${c.price === 'ok' ? 'ok' : 'mantido'}`, ''],
  ].map(([l, v, d]) => `<div class="kpi"><div class="l">${l}</div><div class="v">${v}</div><div class="d">${d}</div></div>`).join('');
  $('#errs').innerHTML = (meta.errors || []).length ? meta.errors.map(e => `<li><code>${esc(e)}</code></li>`).join('') : '<li>Nenhum.</li>';
}

// ------------------------------------------------------------------ welcome screen
function drawSpark() {
  const el = $('#spark'), rows = (px?.rows || []).filter(r => r[0] >= '2021-12-31');
  const W = el.clientWidth, H = el.clientHeight; if (!W || rows.length < 2) return;
  const lo = Math.min(...rows.map(r => r[1])), hi = Math.max(...rows.map(r => r[1]));
  const step = Math.max(1, Math.floor(rows.length / W));
  const pts = rows.filter((_, i) => i % step === 0 || i === rows.length - 1).map((r, i, a) => [i / (a.length - 1) * (W - 8) + 4, 6 + (1 - (r[1] - lo) / (hi - lo)) * (H - 26)]);
  const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('');
  const lp = pts[pts.length - 1];
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}"><defs><linearGradient id="sg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c8834b" stop-opacity=".35"/><stop offset="1" stop-color="#c8834b" stop-opacity="0"/></linearGradient></defs>` +
    `<path d="${d}L${lp[0]},${H - 20}L4,${H - 20}Z" fill="url(#sg)"/><path d="${d}" fill="none" stroke="#c8834b" stroke-width="2.2" stroke-linejoin="round"/><circle cx="${lp[0]}" cy="${lp[1]}" r="4" fill="#c8834b" stroke="#fff" stroke-width="2"/>` +
    `<text x="4" y="${H - 4}">${fmtDate(rows[0][0])} · US$${nf(rows[0][1], 2)}</text><text x="${W - 4}" y="${H - 4}" text-anchor="end">US$${nf(rows[rows.length - 1][1], 2)} hoje</text></svg>`;
}
{
  const r = px?.rows || [], pl = r[r.length - 1];
  const p21 = r.filter(x => x[0] <= '2021-12-31').pop();
  if (p21 && pl) $('#welMult').innerHTML = `<b>${nf(pl[1] / p21[1], 1)}×</b><span>de US$${nf(p21[1], 2)} no fim de 2021 para US$${nf(pl[1], 2)}</span>`;
  const lp = P[lastP] || {};
  $('#welTrio').innerHTML = [
    ['Carteira', money(lp.backlog), 'contratada'],
    ['Lucro', money(last4('net_income')), 'últimos 12 meses'],
    ['Caixa livre', live.ttmFcf, 'últimos 12 meses'],
  ].map(([l, v, d]) => `<div><small>${l}</small><b>${v}</b><span>${d}</span></div>`).join('');
  const fresh = items.filter(x => x.kind !== 'sec' && x.cat !== 'market' && x.cat !== 'other').slice(0, 3);
  $('#welNews').innerHTML = fresh.map(x => `<a href="${esc(x.url)}" target="_blank" rel="noopener"><small>${fmtDate(x.date)} · ${KINDS[x.kind]}${x.size ? ' · ' + x.size : ''}</small>${esc(x.title)}</a>`).join('');
  if (meta?.updated) $('#welUpd').textContent = `Atualizado em ${new Date(meta.updated.replace('Z', ':00Z')).toLocaleString('pt-BR', { dateStyle: 'long', timeStyle: 'short' })} · ${items.length.toLocaleString('pt-BR')} itens na linha do tempo`;
}

// ------------------------------------------------------------------ chapters: index, progress, next
const chaps = [...document.querySelectorAll('.chap')];
$('#toc').innerHTML = chaps.map((c, i) => `<li><a href="#${c.id}" data-c="${c.id}"><span>${i + 1}</span>${c.dataset.t}</a></li>`).join('');
chaps.forEach((c, i) => {
  c.querySelector('h2').insertAdjacentHTML('beforebegin', `<p class="chapno">Capítulo ${i + 1} de ${chaps.length}</p>`);
  const nx = chaps[i + 1];
  c.insertAdjacentHTML('beforeend', nx
    ? `<a class="next" href="#${nx.id}"><small>Próximo capítulo</small><b>${i + 2}. ${nx.dataset.t} →</b></a>`
    : `<a class="next" href="#linha"><small>Fim da leitura</small><b>Explorar a linha do tempo →</b></a>`);
});
const tocLinks = [...document.querySelectorAll('#toc a')];
function onScroll() {
  if ($('#leitura').hidden) return;
  const r = $('.chapters').getBoundingClientRect();
  $('#prog').style.width = Math.min(100, Math.max(0, -r.top / Math.max(1, r.height - innerHeight) * 100)) + '%';
  let cur = chaps[0];
  for (const c of chaps) if (c.getBoundingClientRect().top < 170) cur = c;
  tocLinks.forEach(a => {
    const on = a.dataset.c === cur.id;
    if (on && !a.classList.contains('on') && innerWidth < 900) a.parentNode.parentNode.scrollTo({ left: a.offsetLeft - 20, behavior: 'smooth' });
    a.classList.toggle('on', on);
  });
}
addEventListener('scroll', onScroll, { passive: true });

drawAlta = setupAlta({ fin, px, showTip, hideTip });
drawYears(); drawFeed(); show(); onScroll();
