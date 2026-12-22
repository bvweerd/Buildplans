// Kas: belastingen, spantafstand en -doorsnede, dakgeometrie en de posities van de spanten.
// Alles komt in één object `c` dat de andere bouwdelen lezen en aanvullen.
import { rad } from '../../core/geo.js';
import { CP, snowShape } from '../../core/loads.js';
import { CLAMP, TRUSS, fits, sheetAllowed, MAXL, PB, SEAM, trussSpacing, endBay, greenhouseLength } from './sizes.js';
import { WIND_QP, greenhouseNorm } from '../../blocks/parameters.js';

/**
 * Spanten per kanaalplaat (1: om de 1070, 2: om de 535) en de spantdoorsnede: de plaat moet de sneeuw (of winddruk)
 * tussen de spanten dragen, de spant de sneeuw over zijn lengte. Automatisch: zo ruim als het past.
 */
function trussChoice(p, b, sD, gD, qp, ca, B, g) {
  const loadSheet = Math.max(sD, qp * 0.9);
  const Lsp = (B / 2) / ca;
  const sheetOk = (k) => sheetAllowed(trussSpacing(k) - 45) >= loadSheet;
  const truss = (k) => TRUSS.find((m) => fits(+m.split('x')[1], 45, Lsp, ((sD * ca + gD) * ca * trussSpacing(k)) / 1000, g));
  const choose = (k) => (sheetOk(k) && truss(k) ? k : null);
  const wish = p.trusses === '2' ? 2 : 1;
  let k = choose(wish) ?? choose(2);
  const nl = (v) => v.toFixed(2);
  const reason = !sheetOk(1) ? `multiwall sheet 16 mm carries only ± ${nl(sheetAllowed(trussSpacing(1) - 45))} kN/m² over a clear span of ${trussSpacing(1) - 45} mm, needed ${nl(loadSheet)} (snow ${nl(sD)})` : `45 × 195 does not carry the snow load (${nl(sD)} kN/m² on the roof) over ${Math.round(Lsp)} mm either`;
  if (k === 2 && wish === 1 && p.trusses === '1') b.adjusted(`Rafters every ${trussSpacing(2)} mm (two per multiwall sheet, sheet halved lengthwise) instead of ${trussSpacing(1)}: ${reason}.`);
  if (!k) {
    k = 2;
    if (!sheetOk(2)) b.message('error', `Multiwall sheet 16 mm does not carry ${nl(loadSheet)} kN/m² with trusses every ${trussSpacing(2)} mm either: choose a steeper roof.`);
    else b.message('error', `Strength: the rafter does not carry the snow load, not even with 45 × 195 every ${trussSpacing(2)} mm. Make the greenhouse narrower or steeper.`);
  }
  return { k, spacing: trussSpacing(k), loadSheet, Lsp, S: truss(k) ?? TRUSS[TRUSS.length - 1] };
}

/** Maakt het gedeelde object `c`: belastingen, doorsneden, dakgeometrie, spantposities en de windschoren-eis. */
export function layout(p, b) {
  const B = p.width, H = p.wallHeight;
  // lengte in hele kanaalplaten van 1050 (spanten op de naden)
  const nPl = Math.min(9, Math.max(2, Math.round((+p.length + 52) / (PB + SEAM))));
  const L = greenhouseLength(nPl);
  if (Math.abs(L - p.length) > 1) b.adjusted(`Length ${L} mm (instead of ${p.length}): ${nPl} whole multiwall sheets of ${PB} wide per long side.`);
  const a = rad(p.roofPitch), ta = Math.tan(a), ca = Math.cos(a), sa = Math.sin(a);
  // ---- belastingen (Eurocode 1, vereenvoudigd; EN 13031-1: kleinere sneeuw/wind en KFI op γ) ----
  const N = greenhouseNorm(p), g = 1.5 * N.kfi;
  const sk = +p.snow * N.s, mu = snowShape(p.roofPitch);
  const sD = mu * sk;                                    // sneeuw op het dak, kN/m² (Ce = Ct = 1, onverwarmd)
  const gD = 0.15;                                       // eigen gewicht dak (kanaalplaat + latten), kN/m²
  const qp = (WIND_QP[p.wind] ?? 0.55) * N.w;           // stuwdruk wind, kN/m² (zie WIND_QP)
  const { k, spacing, loadSheet, Lsp, S } = trussChoice(p, b, sD, gD, qp, ca, B, g);
  const SD = +S.split('x')[1];
  const KL = CLAMP[p.material], KLT = +KL.lat.split('x')[0];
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
  const nV = nPl * k, e = endBay(k);
  const xs = Array.from({ length: nV + 1 }, (_, i) => (i === 0 ? 0 : i === nV ? L - 45 : e + (i - 1) * spacing));   // linkerkant van elk spant
  const cs = xs.map((x) => x + 22.5);

  // stukken tot 5,4 m met de naad op het hart van een stijl, verspringend
  const parts = (x0, x1, translate = 0) => {
    const out = []; let s = x0;
    while (x1 - s > MAXL - translate) { const c = cs.filter((c2) => c2 > s + 600 && c2 - s <= MAXL - translate).pop(); if (c === undefined) break; out.push([s, c]); s = c; }
    out.push([s, x1]);
    return out;
  };

  // ---- stabiliteit in de lengte: windschoren in de langswanden ----
  const AGable = (B * H + (B * (Ztop - H)) / 2) / 1e6;   // m²
  const FGable = g * qp * CP.wall * AGable;               // kN, wind op de kopgevel (rekenwaarde)
  const braceKap = 2 * 1.0 * Math.SQRT1_2;              // kN horizontaal per windschoor (2 schroeven 5 mm per eind)
  const baysNeeded = Math.max(1, Math.ceil(FGable / 2 / (2 * braceKap) - 1e-9));   // per langswand; 2 schoren (onder + boven) per vak
  return {
    p, b, N, g, k, L, B, H, ta, ca, sa, mu, sD, gD, qp, loadSheet, Lsp, S, SD, KL, KLT, bS, yr, dV, Ztop, zt, zu, ovR,
    nV, spacing, xs, cs, parts, FGable, braceKap, baysNeeded,
  };
}
