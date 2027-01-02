// Shopping tab: timber, sheets, fastenings, finish and total. Pure: res → html. The Swedish shop name (name_sv) is shown in
// every language: that is how you find the article in the shop.
import { esc, dec, m, short, kr, section, t } from '../markup.js';
import { inStock } from '../stock/names.js';

/** On a phone a row is a card without the heads: every cell knows its own, and says that it is a cell. */
const cells = (/** @type {string} */ row, /** @type {any[][]} */ heads) => { let i = 0; return row.replace(/<tr/g, '<tr role="row"').replace(/<td/g, () => `<td role="cell" data-label="${esc(t(heads[i++]?.[0] ?? ''))}"`); };
const byRow = (/** @type {string} */ rows, /** @type {any[][]} */ heads) => rows.split(/(?=<tr)/).map((r) => cells(r, heads)).join('');
const tableData = (heads, rows) => `<div class="tableWrap" tabindex="0"><table role="table"><thead><tr>${heads.map(([k, n]) => `<th${n ? ' class="n"' : ''}>${t(k)}</th>`).join('')}</tr></thead><tbody role="rowgroup">${byRow(rows, heads)}</tbody></table></div>`;
const sum = (n, text, amount) => `<tr class="sum"><td colspan="${n}">${t(text)}</td><td class="n">${kr(amount)}</td></tr>`;

function woodRows(res, cat) {
  const wood = [];
  for (const s of res.cutPlan.sections) for (const i of s.purchase)
    wood.push(`<tr><td>${esc(section(s.section))} ${esc(short(t(cat.nameGroup(s.group))))}<br><small>${esc(cat.group(s.group)?.name_sv ?? '')} · ${esc(cat.source(s.group))}</small></td><td class="n">${i.count}×</td><td class="n">${m(i.length)}${i.short ? `<br><small>${t('short length')}</small>` : ''}</td><td class="n">${dec(i.pricePerM)} kr/m</td><td class="n">${kr(i.count * i.length / 1000 * i.pricePerM)}</td></tr>`);
  for (const p of res.cutPlan.sheets.filter((x) => !x.error && x.count))
    wood.push(`<tr><td>${esc(t(cat.sheet(p.kind)?.name ?? p.kind))}<br><small>${esc(cat.sheet(p.kind)?.name_sv ?? '')} · ${esc(cat.source(p.kind))}</small></td><td class="n">${p.count}×</td><td class="n">${p.thickness} × ${p.format?.b} × ${p.format?.l}</td><td class="n"></td><td class="n">${kr(p.price)}</td></tr>`);
  return wood.join('');
}

export function purchaseHtml(res, { cat, stock = [] }) {
  const have = (name, mat) => { const n = inStock(stock, cat, name, mat); return n ? `<br><small>${esc(t('in stock: {n}', { n: dec(Math.round(n * 100) / 100) }))}</small>` : ''; };
  const fix = res.fastening.map((b) => `<tr><td>${esc(t(b.name))}${b.sv ? ` <small>(${esc(b.sv)})</small>` : ''}<br><small>${esc(t(b.explanation))}</small></td><td>${esc(short(t(b.mat)))}</td><td class="n">${b.count}</td><td class="n">${esc(t(b.buying))}${have(b.name, b.mat)}</td><td class="n">${kr(b.price)}</td></tr>`).join('');
  const fin = res.finish.lines.map((a) => `<tr><td>${esc(t(a.name))}<br><small>${esc(t(a.explanation))}</small></td><td class="n">${esc(t(a.count))}</td><td class="n">${esc(t(a.buying))}${have(a.name, '')}</td><td class="n">${kr(a.price)}</td></tr>`).join('');
  const k = { ...res.costs, material: res.material }, timber = res.material === 'Timber';
  return `
    <h2>${t(k.material)}</h2>${tableData([['Item'], ['Qty', 1], ['Length / size', 1], ['Price', 1], ['Total', 1]], woodRows(res, cat) + (timber ? sum(4, 'Subtotal timber', k.wood) : sum(4, 'Subtotal', k.wood)))}
    <h2>${t('Fasteners')}</h2>${tableData([['Item'], ['Material'], ['Needed', 1], ['Buy', 1], ['Total', 1]], fix + sum(4, 'Subtotal fasteners', k.fastening))}
    <h2>${t('Finish')}</h2>${tableData([['Item'], ['Needed', 1], ['Buy', 1], ['Total', 1]], fin + sum(3, 'Subtotal finish', k.finish))}
    <h2>${t('Total')}</h2><div class="tableWrap" tabindex="0"><table><tbody>
      <tr><td>${timber ? t('Timber and sheet material') : t(res.material)}</td><td class="n">${kr(k.wood)}</td></tr><tr><td>${t('Fasteners')}</td><td class="n">${kr(k.fastening)}</td></tr>
      <tr><td>${t('Finish + sandpaper')}</td><td class="n">${kr(k.finish)}</td></tr><tr class="sum"><td>${t('Total (indicative)')}</td><td class="n">${kr(k.total)}</td></tr><tr><td>${timber ? t('Estimated total weight (wood, without cushions)') : t('Estimated total weight')}</td><td class="n">${t('approx. {n} kg', { n: Math.round(res.weight) })}</td></tr></tbody></table></div>`;
}
