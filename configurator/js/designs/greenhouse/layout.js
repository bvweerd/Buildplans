// Greenhouse: loads, truss spacing and section, roof geometry and the positions of the trusses. Everything goes into one object
// `c` that the other files read and extend.
import { rad } from '../../core/geo.js';
import { CP, snowShape } from '../../core/loads.js';
import { CLAMP, TRUSS, fits, sheetAllowed, MAXL, PB, SEAM, trussSpacing, endBay, greenhouseLength } from './sizes.js';
import { WIND_QP, greenhouseNorm } from '../../blocks/parameters.js';

/**
 * Trusses per multiwall sheet (1: every 1070, 2: every 535) and the rafter section: the sheet has to carry the snow (or wind
 * pressure) between the trusses, the rafter the snow over its length. Automatic: as widely spaced as possible.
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

/** Makes the shared object `c`: loads, sections, roof geometry, truss positions and the demand on the wind braces. */
export function layout(p, b) {
  const B = p.width, H = p.wallHeight;
  // length in whole multiwall sheets of 1050 (trusses on the seams)
  const nPl = Math.min(9, Math.max(2, Math.round((+p.length + 52) / (PB + SEAM))));
  const L = greenhouseLength(nPl);
  if (Math.abs(L - p.length) > 1) b.adjusted(`Length ${L} mm (instead of ${p.length}): ${nPl} whole multiwall sheets of ${PB} wide per long side.`);
  const a = rad(p.roofPitch), ta = Math.tan(a), ca = Math.cos(a), sa = Math.sin(a);
  // ---- loads (Eurocode 1, simplified; EN 13031-1: smaller snow/wind and KFI on γ) ----
  const N = greenhouseNorm(p), g = 1.5 * N.kfi;
  const sk = +p.snow * N.s, mu = snowShape(p.roofPitch);
  const sD = mu * sk;                                    // snow on the roof, kN/m² (Ce = Ct = 1, unheated)
  const gD = 0.15;                                       // own weight of the roof (sheet + laths), kN/m²
  const qp = (WIND_QP[p.wind] ?? 0.55) * N.w;           // peak velocity pressure, kN/m² (see WIND_QP)
  const { k, spacing, loadSheet, Lsp, S } = trussChoice(p, b, sD, gD, qp, ca, B, g);
  const SD = +S.split('x')[1];
  const KL = CLAMP[p.material], KLT = +KL.lath.split('x')[0];
  const bS = 50;                                         // birdsmouth: seat of the rafter on the top rail
  const yr = B / 2 - 22.5;                               // side face of the ridge beam
  const dV = SD / ca;                                    // vertical height of the rafter
  const Ztop = H + dV + (yr - bS) * ta;                  // top of the ridge
  const ztL = (y) => Ztop - (yr - y) * ta;               // top of the rafter (left, y ≤ yr)
  const zt = (y) => (y <= B / 2 ? ztL(Math.min(y, yr)) : ztL(Math.min(B - y, yr)));
  const zu = (y) => zt(y) - dV;
  const ovR = 100;                                       // the roof sheet sticks out 100 mm over the wall (gutter)

  // ================= trusses (x positions) =================
  // end bays 28.5 mm shorter (the sheet runs over the gable sheet), the others at the full spacing
  const nV = nPl * k, e = endBay(k);
  const xs = Array.from({ length: nV + 1 }, (_, i) => (i === 0 ? 0 : i === nV ? L - 45 : e + (i - 1) * spacing));   // left side of every truss
  const cs = xs.map((x) => x + 22.5);

  // pieces up to 5.4 m with the joint on the centre of a stud, staggered
  const parts = (x0, x1, translate = 0) => {
    const out = []; let s = x0;
    while (x1 - s > MAXL - translate) { const c = cs.filter((c2) => c2 > s + 600 && c2 - s <= MAXL - translate).pop(); if (c === undefined) break; out.push([s, c]); s = c; }
    out.push([s, x1]);
    return out;
  };

  // ---- stability lengthwise: wind braces in the long walls ----
  const AGable = (B * H + (B * (Ztop - H)) / 2) / 1e6;   // m²
  const FGable = g * qp * CP.wall * AGable;               // kN, wind on the end gable (design value)
  const braceKap = 2 * 1.0 * Math.SQRT1_2;              // kN horizontal per wind brace (2 screws 5 mm per end)
  const baysNeeded = Math.max(1, Math.ceil(FGable / 2 / (2 * braceKap) - 1e-9));   // per long wall; 2 braces (bottom + top) per bay
  return {
    p, b, N, g, k, L, B, H, ta, ca, sa, mu, sD, gD, qp, loadSheet, Lsp, S, SD, KL, KLT, bS, yr, dV, Ztop, zt, zu, ovR,
    nV, spacing, xs, cs, parts, FGable, braceKap, baysNeeded,
  };
}
