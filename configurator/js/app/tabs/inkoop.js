// Tab Inkoop: hout, plaat, bevestigingsmiddelen, afwerking en totaal. Zuiver: res → html.
// De Zweedse winkelnaam (naam_sv) staat er in elke taal bij: daarmee vind je het artikel in de bouwmarkt.
import { esc, dec, m, kort, kr, doorsnede, t } from '../opmaak.js';

const tabel = (koppen, rijen) => `<div class="tabelwrap"><table><thead><tr>${koppen.map(([k, n]) => `<th${n ? ' class="n"' : ''}>${t(k)}</th>`).join('')}</tr></thead><tbody>${rijen}</tbody></table></div>`;
const som = (n, tekst, bedrag) => `<tr class="som"><td colspan="${n}">${t(tekst)}</td><td class="n">${kr(bedrag)}</td></tr>`;

function houtRijen(res, cat) {
  const hout = [];
  for (const s of res.zaagplan.secties) for (const i of s.inkoop)
    hout.push(`<tr><td>${esc(doorsnede(s.doorsnede))} ${esc(kort(t(cat.naamGroep(s.groep))))}<br><small>${esc(cat.groep(s.groep)?.naam_sv ?? '')} · ${esc(cat.bron(s.groep))}</small></td><td class="n">${i.aantal}×</td><td class="n">${m(i.lengte)}${i.kort ? `<br><small>${t('kortregel')}</small>` : ''}</td><td class="n">${dec(i.prijsPerM)} kr/m</td><td class="n">${kr(i.aantal * i.lengte / 1000 * i.prijsPerM)}</td></tr>`);
  for (const p of res.zaagplan.platen.filter((x) => !x.fout))
    hout.push(`<tr><td>${esc(t(cat.plaat(p.soort)?.naam_nl ?? p.soort))}<br><small>${esc(cat.plaat(p.soort)?.naam_sv ?? '')} · ${esc(cat.bron(p.soort))}</small></td><td class="n">${p.aantal}×</td><td class="n">${p.dikte} × ${p.formaat?.b} × ${p.formaat?.l}</td><td class="n"></td><td class="n">${kr(p.prijs)}</td></tr>`);
  return hout.join('');
}

export function inkoopHtml(res, { cat }) {
  const bev = res.bevestiging.map((b) => `<tr><td>${esc(t(b.naam))}${b.sv ? ` <small>(${esc(b.sv)})</small>` : ''}<br><small>${esc(t(b.toelichting))}</small></td><td>${esc(kort(t(b.mat)))}</td><td class="n">${b.aantal}</td><td class="n">${esc(t(b.kopen))}</td><td class="n">${kr(b.prijs)}</td></tr>`).join('');
  const afw = res.afwerking.regels.map((a) => `<tr><td>${esc(t(a.naam))}<br><small>${esc(t(a.toelichting))}</small></td><td class="n">${esc(t(a.aantal))}</td><td class="n">${esc(t(a.kopen))}</td><td class="n">${kr(a.prijs)}</td></tr>`).join('');
  const k = res.kosten;
  return `
    <h2>${t('Hout')}</h2>${tabel([['Artikel'], ['Aantal', 1], ['Lengte / maat', 1], ['Prijs', 1], ['Totaal', 1]], houtRijen(res, cat) + som(4, 'Subtotaal hout', k.hout))}
    <h2>${t('Bevestigingsmiddelen')}</h2>${tabel([['Artikel'], ['Materiaal'], ['Nodig', 1], ['Kopen', 1], ['Totaal', 1]], bev + som(4, 'Subtotaal bevestiging', k.bevestiging))}
    <h2>${t('Afwerking')}</h2>${tabel([['Artikel'], ['Nodig', 1], ['Kopen', 1], ['Totaal', 1]], afw + som(3, 'Subtotaal afwerking', k.afwerking))}
    <h2>${t('Totaal')}</h2><div class="tabelwrap"><table><tbody>
      <tr><td>${t('Hout en plaatmateriaal')}</td><td class="n">${kr(k.hout)}</td></tr><tr><td>${t('Bevestigingsmiddelen')}</td><td class="n">${kr(k.bevestiging)}</td></tr>
      <tr><td>${t('Afwerking + schuurpapier')}</td><td class="n">${kr(k.afwerking)}</td></tr><tr class="som"><td>${t('Totaal (indicatief)')}</td><td class="n">${kr(k.totaal)}</td></tr><tr><td>${t('Geschat totaalgewicht (hout, zonder kussens)')}</td><td class="n">${t('ca. {n} kg', { n: Math.round(res.gewicht) })}</td></tr></tbody></table></div>`;
}
