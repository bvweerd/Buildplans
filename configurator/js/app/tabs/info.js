// Sidebar under the form: key facts, summary of the checks and the messages; plus the message over the 3D view. Pure functions
// res → html.
import { esc, kr, t } from '../markup.js';

export function infoHtml(res) {
  return `<dl>${res.model.info.map((i) => `<dt>${esc(t(i.label))}</dt><dd>${esc(t(i.value))}</dd>`).join('')}
    <dt>${t(res.material)}</dt><dd>${kr(res.costs.wood)}</dd><dt>${t('Fasteners')}</dt><dd>${kr(res.costs.fastening)}</dd><dt>${t('Finish')}</dt><dd>${kr(res.costs.finish)}</dd></dl>`;
}

export function verifyHtml(res) {
  const c = res.verify, nError = c.messages.filter((m) => m.type === 'error').length;
  const outcome = nError ? t('{n} problem(s) (see below)', { n: nError }) : t('no problems found');
  return `<div class="message ${nError ? 'error' : 'ok'}"><strong>${t('Check:')}</strong> ${t('{parts} parts, {bolts} bolts and {screws} screws checked for overlap, protruding or missing screws, edge distances and connectivity', c.tallyList)} – ${outcome}.</div>`;
}

const GRADE = { error: 'error', 'warning': 'warning', info: 'info' };
const HEAD = { error: 'Error', 'warning': 'Note' };

export function messagesHtml(res) {
  const order = ['error', 'warning'], at = (m) => (order.indexOf(m.type) + 3) % 3;   // error, warning, the rest
  return [...res.model.messages].sort((a, b) => at(a) - at(b)).map((x) => `<div class="message ${GRADE[x.type] ?? 'info'}"><strong>${esc(t(HEAD[x.type] ?? 'Info'))}:</strong> ${esc(t(x.text))}</div>`).join('');
}

/**
 * The state of the design in one line, for above every tab.
 * @returns {{ grade: 'error' | 'warning' | 'ok', text: string }}
 */
export function statusOf(res) {
  const of = (type) => res.model.messages.filter((m) => m.type === type).map((m) => t(m.text));
  const checks = res.model.parts.length ? res.verify.messages.filter((m) => m.type === 'error').map((m) => t(m.text)) : [];
  const errors = [...new Set([...of('error'), ...checks])], warnings = [...(res.model.adjustments ?? []).map((a) => t(a)), ...of('warning')];
  const line = (sign, list) => `${sign} ${list[0]}${list.length > 1 ? ` (+${list.length - 1})` : ''}`;
  if (!res.model.parts.length) return { grade: 'error', text: line(`✕ ${t('These settings cannot be built')}:`, errors.length ? errors : ['']) };
  if (errors.length) return { grade: 'error', text: line('✕', errors) };
  if (warnings.length) return { grade: 'warning', text: line('⚠', warnings) };
  return { grade: 'ok', text: `✓ ${t('Check:')} ${t('no problems found')}` };
}

/**
 * Message over the 3D view: yellow when a setting was adjusted, red when the design cannot be built (the last valid design is
 * still shown then). null when there is nothing to say.
 * @param {any} res @param {boolean} [shown] is there an earlier model on screen?
 * @returns {{ grade: string, html: string } | null}
 */
export function rejected(res, shown = true) {
  if (res.model.parts.length) {
    const on = res.model.adjustments ?? [];
    return on.length ? { grade: 'rejected adjusted', html: `<strong>${t('Setting adjusted')}</strong><br>${on.map((a) => esc(t(a))).join('<br>')}` } : null;
  }
  const errors = res.model.messages.filter((m) => m.type === 'error').map((m) => esc(t(m.text)));
  return { grade: 'rejected', html: `<strong>${t('These settings cannot be built')}</strong>${errors.length ? `<br>${errors.join('<br>')}` : ''}${shown ? `<br><small>${t('You are still seeing the last valid design.')}</small>` : ''}` };
}
