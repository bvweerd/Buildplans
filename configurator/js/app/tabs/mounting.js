// Assembly tab: steps, strength, and the explanation and result of the automatic check. Pure: res → html.
import { esc, dec, t } from '../markup.js';

/** What the automatic check (verify.js) looks at, in plain words. */
const CHECK_RULES = [
  'Parts must not intersect (3D collision test).',
  'Every bolt must pass through wood along its full length; bolt holes ≥ 2·d from the edge and ≥ 4·d from the end grain.',
  'Every screw must start in wood and end with its tip in the second part, without sticking out.',
  'All parts form one connected whole.',
  'Tipping with 100 kg at the end, and weight.',
];

const nl1 = (x) => dec(x.toFixed(1));
const head = (list) => list.map(([k, n]) => `<th${n ? ' class="n"' : ''}>${k ? t(k) : ''}</th>`).join('');

function strengthHtml(st, steel) {
  if (!st.length) return '';
  return `<h2>${t('Strength')}</h2>
    <p class="hint" style="color:var(--muted)">${t('Simplified calculation based on Eurocode 5: strength class per part (C24 for graded structural timber, otherwise C14), with E = 11 000 N/mm² for C24 and 7 000 N/mm² for C14; allowable bending stress by class, duration of the load and place (indoors, under a roof or in the rain); load × 1.5, for furniture × 0.83 (low consequence class). Deflection comfort limit L/200 (span), L/150 with creep under a lasting load, L/100 (cantilever).')}</p>
    ${steel ? `<p class="hint" style="color:var(--muted)">${t('Steel after Eurocode 3: yield strength per tube (S195 from the DIY store, S235 from a steel merchant), E = 210 000 N/mm². A weld with a throat as thick as the wall of the tube counts as strong as the tube; a weld that is ground flush does not count. Whether your weld is sound is not something a calculation can see.')}</p>` : ''}
    <p class="hint" style="color:var(--muted)">${t('Not calculated: every connection, shear, buckling and vibration, the bearing capacity of your ground, fire and sliding snow. Ask a structural engineer for a building where people stand or sleep under it, on a site with much snow or wind, or when you change the design. The calculation does not replace approval by a qualified professional.')}</p>
    <div class="tableWrap" tabindex="0"><table><thead><tr>${head([['Case'], ['Span', 1], ['Load', 1], ['Deflection', 1], ['Stress', 1], ['']])}</tr></thead><tbody>
    ${st.map((r) => `<tr><td>${esc(t(r.name))}</td><td class="n">${Math.round(r.L)} mm${r.kind === 'cantilever' ? ` (${t('cantilever')})` : r.kind === 'sway' ? ` (${t('pushed sideways')})` : r.kind === 'column' ? ` (${t('pressed down')})` : ''}</td><td class="n">${Math.round(r.P / 10)} kg</td><td class="n">${nl1(r.deflection)} / ${nl1(r.max)} mm</td><td class="n">${nl1(r.sigma)} / ${nl1(r.fmd)} N/mm²</td><td>${r.sigma > r.fmd ? `❌ ${t('too weak')}` : r.deflection > r.max ? `⚠️ ${t('springy')}` : '✅'}</td></tr>`).join('')}
    </tbody></table></div>`;
}

function hingeHtml(st) {
  if (!st?.length) return '';
  return `<h2>${t('Hinges (sagging)')}</h2>
    <p class="hint" style="color:var(--muted)">${t('The leaf hangs from the top hinge: pull-out force = (1.35 × self-weight × distance to centre of gravity + 1.5 × load at the free corner × width) / distance between the hinges, checked against pull-out of the hinge screws (± 3 N/mm² × Ø × length per screw). Load at the free corner: building door 40 kg (someone hanging on the open door), furniture door 10 kg, window none.')}</p>
    <div class="tableWrap" tabindex="0"><table><thead><tr>${head([['Leaf'], ['Weight', 1], ['Width', 1], ['Hinge spacing', 1], ['Load at free corner', 1], ['Pull-out / holds', 1], ['']])}</tr></thead><tbody>
    ${st.map((r) => `<tr><td>${esc(t(r.name))}</td><td class="n">${Math.round(r.kg)} kg</td><td class="n">${Math.round(r.wide)} mm</td><td class="n">${Math.round(r.a)} mm</td><td class="n">${Math.round(r.extra / 10)} kg</td><td class="n">${Math.round(r.H)} / ${Math.round(r.Rd)} N (${esc(t(r.screws))})</td><td>${r.ok ? '✅' : `❌ ${t('sags')}`}</td></tr>`).join('')}
    </tbody></table></div>`;
}

export function mountingHtml(res, { design }) {
  const c = res.verify;
  return `<h2>${t('Assembly steps')} – ${esc(t(design.name))}</h2><ol class="steps">${res.model.steps.map((s) => `<li>${esc(t(s))}</li>`).join('')}</ol>
    ${strengthHtml(res.model.strength ?? [], res.material !== 'Timber')}
    ${hingeHtml(res.model.hingeCheck)}
    <h2>${t('Automatic check')}</h2>
    <p>${t('On every change {parts} parts, {bolts} bolts and {screws} screws are checked:', c.tallyList)}</p>
    <ul class="steps">
      ${[...CHECK_RULES, ...(res.model.welds ? ['Every weld lies on two steel parts, and every steel part has a weld.'] : [])].map((r) => `<li>${t(r)}</li>`).join('\n      ')}
    </ul>
    <p>${c.messages.length ? c.messages.map((m) => `<div class="message ${m.type === 'error' ? 'error' : 'warning'}">${esc(t(m.text))}</div>`).join('') : `<div class="message ok">${t('No problems found.')}</div>`}</p>`;
}
