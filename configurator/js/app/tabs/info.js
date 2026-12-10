// Zijbalk onder het formulier: kerngegevens, samenvatting van de controle en de meldingen; plus de
// melding over de 3D-weergave. Zuivere functies res → html.
import { esc, kr, t } from '../opmaak.js';

export function infoHtml(res) {
  return `<dl>${res.model.info.map((i) => `<dt>${esc(t(i.label))}</dt><dd>${esc(t(i.waarde))}</dd>`).join('')}
    <dt>${t('Hout')}</dt><dd>${kr(res.kosten.hout)}</dd><dt>${t('Bevestiging')}</dt><dd>${kr(res.kosten.bevestiging)}</dd><dt>${t('Afwerking')}</dt><dd>${kr(res.kosten.afwerking)}</dd></dl>`;
}

export function controleHtml(res) {
  const c = res.controle, nFout = c.meldingen.filter((m) => m.type === 'fout').length;
  const uitkomst = nFout ? t('{n} probleem/problemen (zie hieronder)', { n: nFout }) : t('geen problemen gevonden');
  return `<div class="melding ${nFout ? 'fout' : 'ok'}"><strong>${t('Controle:')}</strong> ${t('{delen} onderdelen, {bouten} bouten en {schroeven} schroeven nagelopen op overlap, uitstekende of missende schroeven, randafstand en samenhang', c.telling)} – ${uitkomst}.</div>`;
}

const KLASSE = { fout: 'fout', 'let op': 'letop', info: 'info' };
const KOP = { fout: 'Fout', 'let op': 'Let op' };

export function meldingenHtml(res) {
  return res.model.meldingen.map((x) => `<div class="melding ${KLASSE[x.type] ?? 'info'}"><strong>${esc(t(KOP[x.type] ?? 'Info'))}:</strong> ${esc(t(x.tekst))}</div>`).join('');
}

/**
 * Melding over de 3D-weergave: geel als een instelling is aangepast, rood als het ontwerp niet te bouwen is
 * (er staat dan nog het laatste geldige ontwerp). null als er niets te melden is.
 * @returns {{ klasse: string, html: string } | null}
 */
export function afgekeurd(res) {
  if (res.model.delen.length) {
    const aan = res.model.aanpassingen ?? [];
    return aan.length ? { klasse: 'afgekeurd aangepast', html: `<strong>${t('Instelling aangepast')}</strong><br>${aan.map((a) => esc(t(a))).join('<br>')}` } : null;
  }
  const fouten = res.model.meldingen.filter((m) => m.type === 'fout').map((m) => esc(t(m.tekst)));
  return { klasse: 'afgekeurd', html: `<strong>${t('Deze instellingen zijn niet te bouwen')}</strong>${fouten.length ? `<br>${fouten.join('<br>')}` : ''}<br><small>${t('Je ziet nog het laatste geldige ontwerp.')}</small>` };
}
