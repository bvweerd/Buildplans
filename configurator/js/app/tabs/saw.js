// Cut list tab: parts list, material balance, cutting plan, offcuts and sheet layout. Pure: res → html.
import { esc, dec, m, short, section, t } from '../markup.js';
import { offcuts } from '../derived.js';

function corner(r) {
  if (r.kind === 'sheet') return '—';
  const a = Math.abs(r.angleA), b = Math.abs(r.angleB);
  return !a && !b ? t('90° (square)') : `${dec(a)}° / ${dec(b)}°`;
}

const head = (list) => list.map(([k, n]) => `<th${n ? ' class="n"' : ''}>${t(k)}</th>`).join('');

function pieceHtml(st, p) {
  const rad = (st.corner * Math.PI) / 180;
  const sch = st.corner > 0 ? ((st.w * Math.tan(rad)) / st.length) * 100 : 0;
  const clip = sch ? `clip-path:polygon(${sch}% 0,100% 0,${100 - sch}% 100%,0 100%);` : '';
  return `<div class="piece" style="left:${(st.offset / p.length) * 100}%;width:${(st.length / p.length) * 100}%;${clip}" title="pos ${st.pos} – ${Math.round(st.length)} mm${st.corner ? `, ${t('mitre')} ${dec(st.corner)}°` : ''}">${st.pos} · ${Math.round(st.length)}</div>`;
}

export function partsList(res, cat) {
  const rows = res.partsList.map((r) => `<tr><td class="n">${r.pos}</td><td class="n">${r.count}×</td><td>${esc(t(r.name))}${r.remark ? `<br><small>${esc(t(r.remark))}</small>` : ''}</td>
    <td>${r.kind === 'sheet' ? t('sheet {t} mm', { t: r.t }) : esc(section(r.section)) + (r.rip ? ` → <strong>${Math.round(r.rip)}</strong>` : '')}</td><td class="n">${r.kind === 'sheet' ? `${Math.round(r.sheet.b)} × ${Math.round(r.sheet.l)}` : Math.round(r.length)}</td><td>${corner(r)}</td><td>${esc(short(t(cat.nameGroup(r.group))))}</td></tr>`).join('');
  return `<h2>${t('Parts list')}</h2>
    <div class="tableWrap" tabindex="0"><table><thead><tr>${head([['Pos', 1], ['Qty', 1], ['Part'], ['Section'], ['Length mm', 1], ['Cut angle'], [res.material === 'Timber' ? 'Timber' : 'Material']])}</tr></thead><tbody>${rows}</tbody></table></div>`;
}

function balance(res, cat) {
  const tt = res.cutPlan.total;
  const pct = (x) => (tt.boughtM > 0 ? `${dec(((x / tt.boughtM) * 100).toFixed(1))}%` : '—');
  const mm = (x) => `${dec(x.toFixed(2))} m`;
  const row = (text, x, p = pct(x)) => `<tr><td>${text}</td><td class="n">${mm(x)}</td><td class="n">${p}</td></tr>`;
  const small = (text, x) => `<tr><td><small>${text}</small></td><td class="n"><small>${mm(x)}</small></td><td></td></tr>`;
  return `<h2>${t('Material balance (running metres)')}</h2>
    <div class="tableWrap" tabindex="0"><table><tbody>
      ${row(t('Bought'), tt.boughtM, '100%')}
      ${row(t('In parts'), tt.neededM - tt.outStockM)}
      ${row(t('Saw kerfs ({saw} mm) + squaring ends ({crossCut} mm/board)', { saw: res.material === 'Timber' ? cat.sawCut : [...new Set(res.cutPlan.sections.map((s) => cat.sawCutOf(s.group)))].join(' / '), crossCut: cat.trimLoss }), tt.sawM)}
      ${row(t('Usable offcuts (≥ {n} mm) – keep', { n: cat.offcutUsable }), tt.restUsableM)}
      ${row(t('Waste (shorter than {n} mm)', { n: cat.offcutUsable }), tt.wasteM)}
      ${tt.nestedM > 0.001 ? small(t('Saved by nesting mitred pieces'), tt.nestedM) : ''}
      ${tt.outStockM > 0.001 ? small(t('Taken from own offcuts'), tt.outStockM) : ''}
    </tbody></table></div>`;
}

function cutPlan(res, cat) {
  const max = Math.max(...cat.standardLengths);
  const purchase = (s) => (s.purchase.length ? s.purchase.map((i) => `${i.count}× ${m(i.length)}${i.short ? ` (${t('short length')})` : ''}`).join(' + ') : t('all from own stock'));
  const label = (p) => `${p.stock ? t('own offcut') + ' ' : ''}${m(p.length)} · ${t('offcut {n} mm', { n: Math.round(p.rest) })} ${p.rest < 1 ? '' : p.restUsable ? '→ ' + t('keep') : '→ ' + t('waste')}`;
  return res.cutPlan.sections.map((s) => `
    <h3>${esc(section(s.section))} · ${esc(short(t(cat.nameGroup(s.group))))} — ${purchase(s)} <small>(${t('utilisation {n}%', { n: Math.round(s.utilisation * 100) })})</small></h3>
    ${s.boards.map((p) => `<div class="board"><div class="stick${p.stock ? ' stock' : ''}" style="width:${(p.length / max) * 78}%">${p.pieces.map((st) => pieceHtml(st, p)).join('')}</div>
      <span class="label${p.restUsable ? ' usable' : ''}">${label(p)}</span></div>`).join('')}`).join('');
}

function sheetsHtml(res, cat) {
  const sheets = res.cutPlan.sheets.map((p) => p.error ? `<tr><td colspan="4"><strong>${t('Does not fit any standard sheet:')}</strong> pos ${p.pieces[0].pos} (${Math.round(p.pieces[0].b)} × ${Math.round(p.pieces[0].l)})</td></tr>` :
    `<tr><td>${esc(t(cat.sheet(p.kind)?.name ?? p.kind))} ${p.thickness} × ${p.format.b} × ${p.format.l}</td><td class="n">${p.count + (p.own?.length ?? 0)}×${p.own ? `<br><small>${t('{n} from stock', { n: p.own.length })}</small>` : ''}</td><td>${p.strips.map((st) => st.pieces.map((x) => `${x.pos}: ${Math.round(x.b)}×${Math.round(x.l)}`).join(' + ')).join('<br>')}${p.perSheet > 1 ? `<br><small>${t('{n} strips of {b} mm per sheet', { n: p.perSheet, b: Math.round(p.stripWidth) })}</small>` : p.stripWidth < p.format.b ? `<br><small>${t('rip to width: {b} mm', { b: Math.round(p.stripWidth) })}</small>` : ''}</td><td class="n">${dec(p.restM2.toFixed(2))} m²</td></tr>`).join('');
  return sheets ? `<h2>${t('Sheet material – layout')}</h2><div class="tableWrap" tabindex="0"><table><thead><tr>${head([['Sheet'], ['Qty', 1], ['Parts per sheet/strip (pos: w × l)'], ['Offcut', 1]])}</tr></thead><tbody>${sheets}</tbody></table></div>` : '';
}

export function sawHtml(res, { cat }) {
  const remnants = offcuts(res);
  return `
    ${partsList(res, cat)}
    ${balance(res, cat)}
    <h2>${t('Cutting plan')}</h2>
    <p class="hint" style="color:var(--muted)">${t('Each bar is a board as you buy it (hatched = offcut). Angled pieces are nested so they share one cut. Start each board by squaring off {n} mm.', { n: cat.trimLoss })}</p>
    <div class="cutPlan">${cutPlan(res, cat)}</div>
    ${remnants.length ? `<h2>${t('Offcuts after this project')}</h2><p>${t('Keep these for a next project. “I made this design” puts them in your stock:')}</p><pre><code>${esc(remnants.join('\n'))}</code></pre>` : ''}
    ${sheetsHtml(res, cat)}`;
}
