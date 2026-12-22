// Zijbalk onder het formulier: kerngegevens, samenvatting van de controle en de meldingen; plus de
// melding over de 3D-weergave. Zuivere functies res → html.
import { esc, kr, t } from '../markup.js';

export function infoHtml(res) {
  return `<dl>${res.model.info.map((i) => `<dt>${esc(t(i.label))}</dt><dd>${esc(t(i.value))}</dd>`).join('')}
    <dt>${t('Timber')}</dt><dd>${kr(res.costs.wood)}</dd><dt>${t('Fasteners')}</dt><dd>${kr(res.costs.fastening)}</dd><dt>${t('Finish')}</dt><dd>${kr(res.costs.finish)}</dd></dl>`;
}

export function verifyHtml(res) {
  const c = res.verify, nError = c.messages.filter((m) => m.type === 'error').length;
  const outcome = nError ? t('{n} problem(s) (see below)', { n: nError }) : t('no problems found');
  return `<div class="message ${nError ? 'error' : 'ok'}"><strong>${t('Check:')}</strong> ${t('{parts} parts, {bolts} bolts and {screws} screws checked for overlap, protruding or missing screws, edge distances and connectivity', c.tallyList)} – ${outcome}.</div>`;
}

const GRADE = { error: 'error', 'warning': 'warning', info: 'info' };
const HEAD = { error: 'Error', 'warning': 'Note' };

export function messagesHtml(res) {
  return res.model.messages.map((x) => `<div class="message ${GRADE[x.type] ?? 'info'}"><strong>${esc(t(HEAD[x.type] ?? 'Info'))}:</strong> ${esc(t(x.text))}</div>`).join('');
}

/**
 * Melding over de 3D-weergave: geel als een instelling is aangepast, rood als het ontwerp niet te bouwen is
 * (er staat dan nog het laatste geldige ontwerp). null als er niets te melden is.
 * @returns {{ grade: string, html: string } | null}
 */
export function rejected(res) {
  if (res.model.parts.length) {
    const on = res.model.adjustments ?? [];
    return on.length ? { grade: 'rejected adjusted', html: `<strong>${t('Setting adjusted')}</strong><br>${on.map((a) => esc(t(a))).join('<br>')}` } : null;
  }
  const errors = res.model.messages.filter((m) => m.type === 'error').map((m) => esc(t(m.text)));
  return { grade: 'rejected', html: `<strong>${t('These settings cannot be built')}</strong>${errors.length ? `<br>${errors.join('<br>')}` : ''}<br><small>${t('You are still seeing the last valid design.')}</small>` };
}
