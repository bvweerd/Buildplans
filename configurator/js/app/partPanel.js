// Side panel for a picked part, and the compact list of all parts. Pure functions: result → html or sections of the form.
import { isWood, everyShapes } from '../core/model.js';
import { partNamesOf } from './selection.js';
import { partName } from './partNames.js';
import { esc, section, short, t } from './markup.js';

/** Rows of the parts list that carry this name. */
const rowsOf = (res, name) => res.partsList.filter((r) => r.name === name);

/** "45 × 95 mm · 1200 mm" */
const size = (r) => (r.kind === 'sheet' ? `${Math.round(r.sheet.b)} × ${Math.round(r.sheet.l)} × ${r.t} mm` : `${section(r.section)} mm · ${Math.round(r.length)} mm`);

/** Facts under the title of the picked part. */
export function partFactsHtml(res, name, cat) {
  const rows = rowsOf(res, name), count = partNamesOf(res.model).find((n) => n.name === name)?.count ?? 0;
  if (!rows.length) return `<li>${t('{n} in this design', { n: count })}</li>`;
  return rows.slice(0, 4).map((r) => `<li><b>${r.count} ×</b> ${esc(size(r))} <small>${esc(short(t(cat.nameGroup(r.group))))} · ${t('pos {n}', { n: r.pos })}</small></li>`).join('')
    + (rows.length > 4 ? `<li><small>${t('and {n} more sizes, see the cut list', { n: rows.length - 4 })}</small></li>` : '');
}

/** One sentence for the screen reader and the status line: what is picked. */
export function partSentence(res, name) {
  const r = rowsOf(res, name)[0], count = partNamesOf(res.model).find((n) => n.name === name)?.count ?? 0;
  return `${partName(name)}, ${t('{n} in this design', { n: count })}${r ? `, ${size(r)}` : ''}`;
}

/**
 * Sections of the form for a picked part.
 * @param {{ own: any[], other: any[] }} s settings from the influence @param {any} design @param {any} model @param {string} name
 * @returns {import('./settingsForm.js').Section[]}
 */
export function partSections(s, design, model, name) {
  const wood = everyShapes(model).some((d) => d.name === name && isWood(d));
  const finish = wood ? design.parameters.filter((p) => p.type === 'finish') : [];
  const own = [...s.own, ...finish], cut = own.length <= 6 ? own.length : 5;
  return [
    { title: t('Changes this part'), main: own.slice(0, cut), more: own.slice(cut), moreTitle: t('More options') },
    { title: t('Only moves this part'), main: s.other, closed: own.length > 0 },
  ];
}

/** Read-only list of the parts; a row picks the part. */
export function partsHtml(res, picked) {
  const row = (n) => {
    const r = rowsOf(res, n.name);
    return `<li><button type="button" data-name="${esc(n.name)}"${picked?.name === n.name ? ' aria-current="true"' : ''}><span>${esc(partName(n.name))}</span><small>${n.count} ×${r.length === 1 ? ` ${esc(size(r[0]))}` : ''}</small></button></li>`;
  };
  const names = partNamesOf(res.model), wood = names.filter((n) => n.wood), rest = names.filter((n) => !n.wood);
  return `<ul>${wood.map(row).join('')}</ul>${rest.length ? `<p class="sub">${t('Hardware and covering')}</p><ul>${rest.map(row).join('')}</ul>` : ''}`;
}
