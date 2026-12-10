// Tab Zaaglijst: stuklijst, materiaalbalans, zaagplan, reststukken en plaatindeling. Zuiver: res → html.
import { esc, dec, m, kort, doorsnede, t } from '../opmaak.js';
import { reststukken } from '../afgeleid.js';

function hoek(r) {
  if (r.soort === 'plaat') return '—';
  const a = Math.abs(r.hoekA), b = Math.abs(r.hoekB);
  return !a && !b ? t('90° (haaks)') : `${dec(a)}° / ${dec(b)}°`;
}

const kop = (lijst) => lijst.map(([k, n]) => `<th${n ? ' class="n"' : ''}>${t(k)}</th>`).join('');

function stukHtml(st, p) {
  const rad = (st.hoek * Math.PI) / 180;
  const sch = st.hoek > 0 ? ((st.w * Math.tan(rad)) / st.lengte) * 100 : 0;
  const clip = sch ? `clip-path:polygon(${sch}% 0,100% 0,${100 - sch}% 100%,0 100%);` : '';
  return `<div class="stuk" style="left:${(st.offset / p.lengte) * 100}%;width:${(st.lengte / p.lengte) * 100}%;${clip}" title="pos ${st.pos} – ${Math.round(st.lengte)} mm${st.hoek ? `, ${t('verstek')} ${dec(st.hoek)}°` : ''}">${st.pos} · ${Math.round(st.lengte)}</div>`;
}

function stuklijst(res, cat) {
  const rijen = res.stuklijst.map((r) => `<tr><td class="n">${r.pos}</td><td class="n">${r.aantal}×</td><td>${esc(t(r.naam))}${r.opmerking ? `<br><small>${esc(t(r.opmerking))}</small>` : ''}</td>
    <td>${r.soort === 'plaat' ? t('plaat {t} mm', { t: r.t }) : esc(doorsnede(r.doorsnede)) + (r.rip ? ` → <strong>${Math.round(r.rip)}</strong>` : '')}</td><td class="n">${r.soort === 'plaat' ? `${Math.round(r.plaat.b)} × ${Math.round(r.plaat.l)}` : Math.round(r.lengte)}</td><td>${hoek(r)}</td><td>${esc(kort(t(cat.naamGroep(r.groep))))}</td></tr>`).join('');
  return `<h2>${t('Stuklijst')}</h2>
    <div class="tabelwrap"><table><thead><tr>${kop([['Pos', 1], ['Aantal', 1], ['Onderdeel'], ['Doorsnede'], ['Lengte mm', 1], ['Afkorthoek'], ['Hout']])}</tr></thead><tbody>${rijen}</tbody></table></div>`;
}

function balans(res, cat) {
  const tt = res.zaagplan.totaal;
  const pct = (x) => (tt.gekochtM > 0 ? `${dec(((x / tt.gekochtM) * 100).toFixed(1))}%` : '—');
  const mm = (x) => `${dec(x.toFixed(2))} m`;
  const rij = (tekst, x, p = pct(x)) => `<tr><td>${tekst}</td><td class="n">${mm(x)}</td><td class="n">${p}</td></tr>`;
  const klein = (tekst, x) => `<tr><td><small>${tekst}</small></td><td class="n"><small>${mm(x)}</small></td><td></td></tr>`;
  return `<h2>${t('Materiaalbalans (strekkende meters)')}</h2>
    <div class="tabelwrap"><table><tbody>
      ${rij(t('Gekocht'), tt.gekochtM, '100%')}
      ${rij(t('In onderdelen'), tt.nodigM - tt.uitVoorraadM)}
      ${rij(t('Zaagsnedes ({zaag} mm) + afkorten kopse kant ({afkort} mm/plank)', { zaag: cat.zaagsnede, afkort: cat.afkortverlies }), tt.zaagM)}
      ${rij(t('Bruikbare reststukken (≥ {n} mm) – bewaren', { n: cat.reststukBruikbaar }), tt.restBruikbaarM)}
      ${rij(t('Afval (korter dan {n} mm)', { n: cat.reststukBruikbaar }), tt.afvalM)}
      ${tt.genestM > 0.001 ? klein(t('Bespaard door verstekstukken in elkaar te zagen'), tt.genestM) : ''}
      ${tt.uitVoorraadM > 0.001 ? klein(t('Uit eigen reststukken gehaald'), tt.uitVoorraadM) : ''}
    </tbody></table></div>`;
}

function zaagplan(res, cat) {
  const max = Math.max(...cat.standaardlengtes);
  const inkoop = (s) => (s.inkoop.length ? s.inkoop.map((i) => `${i.aantal}× ${m(i.lengte)}${i.kort ? ` (${t('kortregel')})` : ''}`).join(' + ') : t('alles uit eigen voorraad'));
  const label = (p) => `${p.voorraad ? t('eigen reststuk') + ' ' : ''}${m(p.lengte)} · ${t('rest {n} mm', { n: Math.round(p.rest) })} ${p.rest < 1 ? '' : p.restBruikbaar ? '→ ' + t('bewaren') : '→ ' + t('afval')}`;
  return res.zaagplan.secties.map((s) => `
    <h3>${esc(doorsnede(s.doorsnede))} · ${esc(kort(t(cat.naamGroep(s.groep))))} — ${inkoop(s)} <small>(${t('benutting {n}%', { n: Math.round(s.benutting * 100) })})</small></h3>
    ${s.planken.map((p) => `<div class="plank"><div class="stok${p.voorraad ? ' voorraad' : ''}" style="width:${(p.lengte / max) * 78}%">${p.stukken.map((st) => stukHtml(st, p)).join('')}</div>
      <span class="label${p.restBruikbaar ? ' bruikbaar' : ''}">${label(p)}</span></div>`).join('')}`).join('');
}

function platenHtml(res, cat) {
  const platen = res.zaagplan.platen.map((p) => p.fout ? `<tr><td colspan="4"><strong>${t('Past op geen standaardplaat:')}</strong> pos ${p.stukken[0].pos} (${Math.round(p.stukken[0].b)} × ${Math.round(p.stukken[0].l)})</td></tr>` :
    `<tr><td>${esc(t(cat.plaat(p.soort)?.naam_nl ?? p.soort))} ${p.dikte} × ${p.formaat.b} × ${p.formaat.l}</td><td class="n">${p.aantal}×</td><td>${p.stroken.map((st) => st.stukken.map((x) => `${x.pos}: ${Math.round(x.b)}×${Math.round(x.l)}`).join(' + ')).join('<br>')}${p.perPlaat > 1 ? `<br><small>${t('{n} stroken van {b} mm per plaat', { n: p.perPlaat, b: Math.round(p.strookBreedte) })}</small>` : p.strookBreedte < p.formaat.b ? `<br><small>${t('op breedte zagen: {b} mm', { b: Math.round(p.strookBreedte) })}</small>` : ''}</td><td class="n">${dec(p.restM2.toFixed(2))} m²</td></tr>`).join('');
  return platen ? `<h2>${t('Plaatmateriaal – indeling')}</h2><div class="tabelwrap"><table><thead><tr>${kop([['Plaat (kopen)'], ['Aantal', 1], ['Onderdelen per plaat/strook (pos: b × l)'], ['Rest', 1]])}</tr></thead><tbody>${platen}</tbody></table></div>` : '';
}

export function zaagHtml(res, { cat }) {
  const resten = reststukken(res);
  return `
    ${stuklijst(res, cat)}
    ${balans(res, cat)}
    <h2>${t('Zaagplan')}</h2>
    <p class="hint" style="color:var(--zacht)">${t('Elke balk is een plank zoals je hem koopt (gestreept = rest). Schuine stukken zijn in elkaar gepast zodat ze één zaagsnede delen. Begin elke plank met {n} mm haaks afkorten.', { n: cat.afkortverlies })}</p>
    <div class="zaagplan">${zaagplan(res, cat)}</div>
    ${resten.length ? `<h2>${t('Reststukken na dit project')}</h2><p>${t('Bewaar deze en vul ze in bij <em>Eigen reststukken gebruiken</em> voor je volgende project:')}</p><pre><code>${esc(resten.join('\n'))}</code></pre>` : ''}
    ${platenHtml(res, cat)}`;
}
