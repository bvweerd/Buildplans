// Kas: belastingen, spantafstand en -doorsnede, dakgeometrie en de posities van de spanten.
// Alles komt in één object `c` dat de andere bouwdelen lezen en aanvullen.
import { rad } from '../../kern/geo.js';
import { CP, snowShape } from '../../kern/loads.js';
import { KLEM, SPANT, past, plaatMag, MAXL, PB, NAAD, spantHoh, eindVak, kasLengte } from './maten.js';
import { WIND_QP, kasNorm } from '../../bouwstenen/parameters.js';

/**
 * Spanten per kanaalplaat (1: om de 1070, 2: om de 535) en de spantdoorsnede: de plaat moet de sneeuw (of winddruk)
 * tussen de spanten dragen, de spant de sneeuw over zijn lengte. Automatisch: zo ruim als het past.
 */
function spantKeuze(p, b, sD, gD, qp, ca, B, g) {
  const lastPlaat = Math.max(sD, qp * 0.9);
  const Lsp = (B / 2) / ca;
  const plaatOk = (k) => plaatMag(spantHoh(k) - 45) >= lastPlaat;
  const spant = (k) => SPANT.find((m) => past(+m.split('x')[1], 45, Lsp, ((sD * ca + gD) * ca * spantHoh(k)) / 1000, g));
  const kies = (k) => (plaatOk(k) && spant(k) ? k : null);
  const wens = p.spanten === '2' ? 2 : 1;
  let k = kies(wens) ?? kies(2);
  const nl = (v) => v.toFixed(2).replace('.', ',');
  const reden = !plaatOk(1) ? `kanaalplaat 16 mm draagt over ${spantHoh(1) - 45} mm vrij maar ± ${nl(plaatMag(spantHoh(1) - 45))} kN/m², nodig ${nl(lastPlaat)} (sneeuw ${nl(sD)})` : `ook 45 × 195 haalt de sneeuwlast (${nl(sD)} kN/m² op het dak) niet over ${Math.round(Lsp)} mm`;
  if (k === 2 && wens === 1 && p.spanten === '1') b.aangepast(`Spanten om de ${spantHoh(2)} mm (twee per kanaalplaat, plaat in de lengte gehalveerd) i.p.v. ${spantHoh(1)}: ${reden}.`);
  if (!k) {
    k = 2;
    if (!plaatOk(2)) b.melding('fout', `Kanaalplaat 16 mm draagt ${nl(lastPlaat)} kN/m² ook niet bij spanten om de ${spantHoh(2)} mm: kies een steiler dak.`);
    else b.melding('fout', `Sterkte: de dakspant haalt de sneeuwlast niet, ook niet met 45 × 195 om de ${spantHoh(2)} mm. Maak de kas smaller of steiler.`);
  }
  return { k, hoh: spantHoh(k), lastPlaat, Lsp, S: spant(k) ?? SPANT[SPANT.length - 1] };
}

/** Maakt het gedeelde object `c`: belastingen, doorsneden, dakgeometrie, spantposities en de windschoren-eis. */
export function indeling(p, b) {
  const B = p.breedte, H = p.wandhoogte;
  // lengte in hele kanaalplaten van 1050 (spanten op de naden)
  const nPl = Math.min(9, Math.max(2, Math.round((+p.lengte + 52) / (PB + NAAD))));
  const L = kasLengte(nPl);
  if (Math.abs(L - p.lengte) > 1) b.aangepast(`Lengte ${L} mm (i.p.v. ${p.lengte}): ${nPl} hele kanaalplaten van ${PB} breed per langszijde.`);
  const a = rad(p.dakhelling), ta = Math.tan(a), ca = Math.cos(a), sa = Math.sin(a);
  // ---- belastingen (Eurocode 1, vereenvoudigd; EN 13031-1: kleinere sneeuw/wind en KFI op γ) ----
  const N = kasNorm(p), g = 1.5 * N.kfi;
  const sk = +p.sneeuw * N.s, mu = snowShape(p.dakhelling);
  const sD = mu * sk;                                    // sneeuw op het dak, kN/m² (Ce = Ct = 1, onverwarmd)
  const gD = 0.15;                                       // eigen gewicht dak (kanaalplaat + latten), kN/m²
  const qp = (WIND_QP[p.wind] ?? 0.55) * N.w;           // stuwdruk wind, kN/m² (zie WIND_QP)
  const { k, hoh, lastPlaat, Lsp, S } = spantKeuze(p, b, sD, gD, qp, ca, B, g);
  const SD = +S.split('x')[1];
  const KL = KLEM[p.materiaal], KLT = +KL.lat.split('x')[0];
  const bS = 50;                                         // vogelbek: zitvlak van de spant op de bovenregel
  const yr = B / 2 - 22.5;                               // zijvlak nokbalk
  const dV = SD / ca;                                    // verticale hoogte van de spant
  const Ztop = H + dV + (yr - bS) * ta;                  // bovenkant nok
  const ztL = (y) => Ztop - (yr - y) * ta;               // bovenkant spant (links, y ≤ yr)
  const zt = (y) => (y <= B / 2 ? ztL(Math.min(y, yr)) : ztL(Math.min(B - y, yr)));
  const zu = (y) => zt(y) - dV;
  const ovR = 100;                                       // dakplaat steekt 100 mm over de wand (goot)

  // ================= spanten (x-posities) =================
  // eindvakken 28,5 mm korter (plaat loopt over de gevelplaat), daartussen om de hoh
  const nV = nPl * k, e = eindVak(k);
  const xs = Array.from({ length: nV + 1 }, (_, i) => (i === 0 ? 0 : i === nV ? L - 45 : e + (i - 1) * hoh));   // linkerkant van elk spant
  const cs = xs.map((x) => x + 22.5);

  // stukken tot 5,4 m met de naad op het hart van een stijl, verspringend
  const delen = (x0, x1, verschuif = 0) => {
    const uit = []; let s = x0;
    while (x1 - s > MAXL - verschuif) { const c = cs.filter((c2) => c2 > s + 600 && c2 - s <= MAXL - verschuif).pop(); if (c === undefined) break; uit.push([s, c]); s = c; }
    uit.push([s, x1]);
    return uit;
  };

  // ---- stabiliteit in de lengte: windschoren in de langswanden ----
  const Agevel = (B * H + (B * (Ztop - H)) / 2) / 1e6;   // m²
  const Fgevel = g * qp * CP.wall * Agevel;               // kN, wind op de kopgevel (rekenwaarde)
  const schoorKap = 2 * 1.0 * Math.SQRT1_2;              // kN horizontaal per windschoor (2 schroeven 5 mm per eind)
  const vakkenNodig = Math.max(1, Math.ceil(Fgevel / 2 / (2 * schoorKap) - 1e-9));   // per langswand; 2 schoren (onder + boven) per vak
  return {
    p, b, N, g, k, L, B, H, ta, ca, sa, mu, sD, gD, qp, lastPlaat, Lsp, S, SD, KL, KLT, bS, yr, dV, Ztop, zt, zu, ovR,
    nV, hoh, xs, cs, delen, Fgevel, schoorKap, vakkenNodig,
  };
}
