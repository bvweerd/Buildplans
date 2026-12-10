// Tab Verkoop (alleen in beheermodus): adviesprijs, prijsopbouw en tijdschatting. Zuiver: res → html.
import { esc, dec, kr, t } from '../opmaak.js';
import { restwaarde } from '../afgeleid.js';

/** Minuten als "u:mm". @param {number} min */
const uren = (min) => `${Math.floor(min / 60)}:${String(Math.round(min % 60)).padStart(2, '0')}`;

const WETEN = [
  'Een zelfgemaakt meubel van 45 mm massief hout is steviger dan de meeste bouwpakketten. Je kunt dus boven de winkelprijs zitten, zeker op lokale markten of via Blocket/Facebook Marketplace.',
  'Hobbymatig verkopen in Zweden: de winst (opbrengst min kosten) geef je op als <em>hobbyverksamhet</em> in je aangifte. Onder de omzetgrens (in 2025 120 000 kr per jaar) hoef je in de regel geen moms te rekenen. Controleer de actuele regels bij Skatteverket.',
  'De tijdschatting is een vuistregel. Houd bij je eerste projecten je echte uren bij en zet het werktempo bij <em>Verkoopinstellingen</em> goed.',
];

export function verkoopHtml(res) {
  const v = res.verkoop, ins = v.instellingen;
  const rest = restwaarde(res), u = dec(v.uren.toFixed(1));
  return `
    <div class="grid2">
      <div class="kaart"><h3>${t('Adviesprijs')}</h3><div class="groot">${kr(v.advies)}</div><p>${t('kostprijs + {u} uur × {tarief} kr', { u, tarief: ins.uurtarief })}</p></div>
      <div class="kaart"><h3>${t('Ondergrens')}</h3><div class="groot">${kr(v.minimum)}</div><p>${t('alleen materiaal, opslag en slijtage – je werkt dan gratis')}</p></div>
      ${v.markt ? `<div class="kaart"><h3>${t('Vergelijking winkel')}</h3><div class="groot">${kr(v.markt.prijs)}</div><p>${esc(t(v.markt.omschrijving))}<br><small>${esc(v.markt.bron)}</small></p></div>` : ''}
    </div>
    <h2>${t('Prijsopbouw')}</h2>
    <div class="tabelwrap"><table><tbody>
      <tr><td>${t('Materiaal (hout, bevestiging, afwerking)')}</td><td class="n">${kr(v.materiaal)}</td></tr>
      <tr><td>${t('Opslag materiaal {n}%', { n: ins.opslag })} <small>(${t('ophalen, transport, afkeur')})</small></td><td class="n">${kr(v.opslag)}</td></tr>
      <tr><td>${t('Slijtage gereedschap {n} kr/u', { n: ins.slijtage })}</td><td class="n">${kr(v.slijtage)}</td></tr>
      <tr class="som"><td>${t('Kostprijs')}</td><td class="n">${kr(v.kostprijs)}</td></tr>
      <tr><td>${t('Arbeid {u} u × {tarief} kr/u', { u, tarief: ins.uurtarief })}</td><td class="n">${kr(v.arbeid)}</td></tr>
      <tr class="som"><td>${t('Adviesprijs (afgerond op 50 kr)')}</td><td class="n">${kr(v.advies)}</td></tr>
      ${rest > 1 ? `<tr><td><small>${t('Waarvan in bruikbare reststukken (blijven van jou)')}</small></td><td class="n"><small>${kr(rest)}</small></td></tr>` : ''}
    </tbody></table></div>
    <h2>${t('Tijdschatting')}</h2>
    <div class="tabelwrap"><table><thead><tr><th>${t('Werk')}</th><th class="n">${t('Tijd')}</th></tr></thead><tbody>
      ${v.tijd.regels.map((r) => `<tr><td>${esc(t(r.label))}</td><td class="n">${uren(r.min)}</td></tr>`).join('')}
      <tr class="som"><td>${ins.efficientie !== 100 ? t('Totaal bij werktempo {n}%', { n: ins.efficientie }) : t('Totaal')}</td><td class="n">${uren(v.uren * 60)}</td></tr>
    </tbody></table></div>
    <h2>${t('Goed om te weten')}</h2>
    <ul class="stappen">
      ${WETEN.map((w) => `<li>${t(w)}</li>`).join('\n      ')}
    </ul>`;
}
