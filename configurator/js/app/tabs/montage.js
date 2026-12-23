// Tab Montage: montagestappen, sterkte en de uitleg en uitkomst van de automatische controle. Zuiver: res → html.
import { esc, dec, t } from '../opmaak.js';

/** Wat de automatische controle (controle.js) naloopt, in gewone taal. */
const CONTROLEREGELS = [
  'Onderdelen mogen elkaar niet doordringen (3D-botsingstest).',
  'Elke bout moet over zijn hele lengte door hout gaan; boutgaten ≥ 2·d van de zijkant en ≥ 4·d van de kopse kant.',
  'Elke schroef moet in hout beginnen en met de punt in het tweede onderdeel eindigen, zonder uit te steken.',
  'Alle onderdelen vormen één geheel.',
  'Kantelen bij 100 kg op het uiteinde, en gewicht.',
];

const nl1 = (x) => dec(x.toFixed(1));
const kop = (lijst) => lijst.map(([k, n]) => `<th${n ? ' class="n"' : ''}>${k ? t(k) : ''}</th>`).join('');

function sterkteHtml(st) {
  if (!st.length) return '';
  return `<h2>${t('Sterkte')}</h2>
    <p class="hint" style="color:var(--zacht)">${t('Vereenvoudigde berekening op basis van Eurocode 5: E = 9 000 N/mm²; toelaatbare buigspanning per onderdeel (C24 voor gesorteerd constructiehout, anders C14; duur van de last; binnen, onder dak of in de regen); belasting × 1,5, bij meubels × 0,83 (lage gevolgklasse). Doorbuiging comfortgrens L/200 (overspanning), L/150 met kruip bij een blijvende last, L/100 (uitkraging).')}</p>
    <p class="hint" style="color:var(--zacht)">${t('Niet nagerekend: elke verbinding, dwarskracht, knik en trillingen, de draagkracht van jouw grond, brand en afschuivende sneeuw. Laat een constructeur meekijken bij een gebouw waar mensen onder staan of slapen, op een plek met veel sneeuw of wind, of als je van het ontwerp afwijkt. De berekening vervangt geen goedkeuring door een vakman.')}</p>
    <div class="tabelwrap"><table><thead><tr>${kop([['Situatie'], ['Overspanning', 1], ['Last', 1], ['Doorbuiging', 1], ['Spanning', 1], ['']])}</tr></thead><tbody>
    ${st.map((r) => `<tr><td>${esc(t(r.naam))}</td><td class="n">${Math.round(r.L)} mm${r.soort === 'uitkraging' ? ` (${t('uitkraging')})` : ''}</td><td class="n">${Math.round(r.P / 10)} kg</td><td class="n">${nl1(r.doorbuiging)} / ${nl1(r.max)} mm</td><td class="n">${nl1(r.sigma)} / ${nl1(r.fmd)} N/mm²</td><td>${r.sigma > r.fmd ? `❌ ${t('te zwak')}` : r.doorbuiging > r.max ? `⚠️ ${t('verend')}` : '✅'}</td></tr>`).join('')}
    </tbody></table></div>`;
}

function scharnierHtml(st) {
  if (!st?.length) return '';
  return `<h2>${t('Scharnieren (uitzakken)')}</h2>
    <p class="hint" style="color:var(--zacht)">${t('Het blad hangt aan het bovenste scharnier: trekkracht = (1,35 × eigen gewicht × afstand zwaartepunt + 1,5 × last aan de vrije hoek × breedte) / afstand tussen de scharnieren, getoetst aan het uittrekken van de scharnierschroeven (± 3 N/mm² × Ø × lengte per schroef). Last aan de vrije hoek: gebouwdeur 40 kg (iemand hangt aan de open deur), meubeldeur 10 kg, raam geen.')}</p>
    <div class="tabelwrap"><table><thead><tr>${kop([['Blad'], ['Gewicht', 1], ['Breedte', 1], ['Scharnieren h.o.h.', 1], ['Last vrije hoek', 1], ['Trekkracht / houdt', 1], ['']])}</tr></thead><tbody>
    ${st.map((r) => `<tr><td>${esc(t(r.naam))}</td><td class="n">${Math.round(r.kg)} kg</td><td class="n">${Math.round(r.breed)} mm</td><td class="n">${Math.round(r.a)} mm</td><td class="n">${Math.round(r.extra / 10)} kg</td><td class="n">${Math.round(r.H)} / ${Math.round(r.Rd)} N (${esc(t(r.schroeven))})</td><td>${r.ok ? '✅' : `❌ ${t('zakt uit')}`}</td></tr>`).join('')}
    </tbody></table></div>`;
}

export function montageHtml(res, { ontwerp }) {
  const c = res.controle;
  return `<h2>${t('Montagestappen')} – ${esc(t(ontwerp.naam))}</h2><ol class="stappen">${res.model.stappen.map((s) => `<li>${esc(t(s))}</li>`).join('')}</ol>
    ${sterkteHtml(res.model.sterkte ?? [])}
    ${scharnierHtml(res.model.scharnierToets)}
    <h2>${t('Automatische controle')}</h2>
    <p>${t('Bij elke wijziging worden {delen} onderdelen, {bouten} bouten en {schroeven} schroeven nagelopen:', c.telling)}</p>
    <ul class="stappen">
      ${CONTROLEREGELS.map((r) => `<li>${t(r)}</li>`).join('\n      ')}
    </ul>
    <p>${c.meldingen.length ? c.meldingen.map((m) => `<div class="melding ${m.type === 'fout' ? 'fout' : 'letop'}">${esc(t(m.tekst))}</div>`).join('') : `<div class="melding ok">${t('Geen problemen gevonden.')}</div>`}</p>`;
}
