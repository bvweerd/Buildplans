// Kippenhok hooiberg – piramidedak: muurplaten 95 × 95 op de palen, vier graten 45 × 145 van de hoeken naar een
// nokpaal 120 × 120 (op de punt gezet, steekt boven het dak uit met een zinken kap), in elk dakvlak een keper in het
// midden en kepers ertussen tegen de graten (h.o.h. ≤ 600), råspont, onderlaag + shingles, ventilatiegaas onder de
// dakrand.
// Dakvlak k: o = naar buiten (horizontaal), e = langs de dakrand (o 90° gedraaid); r = afstand naar buiten vanaf het
// midden, l = langs de dakrand. Een punt is l·e + r·o + z. De graat tussen vlak k en k+1 ligt op l = +r van vlak k.
import { norm } from '../../core/geo.js';
import { kskr } from '../../blocks/beam.js';
import { roofArticles } from '../../blocks/roof.js';
import { mesh } from './substructure.js';

/** @typedef {import('./index.js').Hok} Hok */

const SURFACES = [
  { o: [0, -1, 0], e: [1, 0, 0] },
  { o: [1, 0, 0], e: [0, 1, 0] },
  { o: [0, 1, 0], e: [-1, 0, 0] },
  { o: [-1, 0, 0], e: [0, -1, 0] },
];
const NP = 120, RASP = 20, LEDGER_SPACING = 600;
const add = (a, c) => a.map((v, i) => v + c[i]), mul = (a, s) => a.map((v) => v * s);

/** @param {Hok} c */
export function roof(c) {
  const { b, p, h, He, a, ov } = c;
  const T = Math.tan(a), C = Math.cos(a), S = Math.sin(a);
  const Zs = He + 95, re = h + ov;                                       // bovenkant muurplaten, dakrand (horizontaal)
  const g = 22.5 / Math.SQRT2;                                           // zijkant graat t.o.v. de graatlijn, gemeten in r
  const cb = 1 / Math.sqrt(1 + (T * T) / 2);                             // cos van de helling van de graat
  const wG = 145, wK = Math.round(C * (g * T + wG / cb) * 10) / 10;      // keper gerept zodat graat en keper in één vlak liggen
  // onderkant keper op de buitenrand van de muurplaat; bovenkant = onderkant beschot
  const zu = (r) => Zs + (h - r) * T, zt = (r) => zu(r) + wK / C;
  const zgb = (s) => zt(s) - g * T, zgo = (s) => zgb(s) - wG / cb;       // graat boven / onder (s = x = y op de graatlijn)
  const sN = NP / 2 / Math.SQRT2, rN = NP / Math.SQRT2;                  // graat tegen het vlak van de nokpaal, keper tegen de punt
  const P = (f, l, r, z) => [l * f.e[0] + r * f.o[0], l * f.e[1] + r * f.o[1], z];

  wallPlates(c, Zs, re);

  b.begin('Roof structure', 'hips from the corners to the king post, rafters on the wall plates');
  // nokpaal: 120 × 120 op de punt (vlakken haaks op de graten), hangt aan graten en kepers
  const zNb = Math.min(zgo(sN), zu(rN)) - 40, zNt = zt(sN) + (RASP + 11) / C + 150;   // opstand kraag ≥ 125 mm boven de graat
  const m0 = [Math.SQRT1_2, Math.SQRT1_2, 0], w0 = [Math.SQRT1_2, -Math.SQRT1_2, 0], hp = NP / 2;
  const basis = (q, z) => add(add(mul(m0, -hp), mul(w0, q)), [0, 0, z]);
  b.part({ name: 'King post', section: '120x120', groups: ['douglas'], poly: [basis(-hp, zNb), basis(hp, zNb), basis(hp, zNt), basis(-hp, zNt)], n: m0, as: [0, 0, 1], remark: 'set on its corner; the top sticks out through the roof, with a zinc cap' });
  const ridgeLineFromSurface = [];
  for (const [k, f] of SURFACES.entries()) {
    const f2 = SURFACES[(k + 1) % 4], D = add(f.o, f2.o), m = norm([f2.o[0] - f.o[0], f2.o[1] - f.o[1], 0]);
    const G = (s, z) => add(add(mul(D, s), mul(m, -22.5)), [0, 0, z]);
    ridgeLineFromSurface.push(b.part({ name: 'Hip', section: '45x145', poly: [G(sN, zgo(sN)), G(re, zgo(re)), G(re, zgb(re)), G(sN, zgb(sN))], n: m, as: norm([D[0], D[1], -T]), remark: 'top against the king post, bottom cut plumb; the underside rests on the corner of the wall plates' }));
    // schuin in de nokpaal (van boven), twee naast elkaar
    const s1 = sN + 40, dN = norm([-D[0], -D[1], -Math.SQRT2]);
    b.screw({ pair: true, pos: [D[0] * s1, D[1] * s1, zgb(s1)], dir: dN, through: 40 * 2, receive: NP, insertion: 50, type: kskr(130), label: 'hip–king post (angled)' });
  }
  // kepers: één in het midden van elk dakvlak (tegen de punt van de nokpaal), en tegen de graten
  const nK = Math.max(0, Math.ceil(re / LEDGER_SPACING) - 1), spacing = re / (nK + 1), ledgers = [0];
  for (let i = 1; i <= nK; i++) for (const sg of [-1, 1]) { const lc = sg * i * spacing; if (Math.abs(lc) + 22.5 + 2 * g + 50 < h - 95) ledgers.push(lc); }
  for (const f of SURFACES) for (const lc of ledgers) ledger(c, f, lc, { P, zu, zt, re, rN, g, wK, T, C, Zs });
  b.end();

  // dakbeschot: råspont in rijen evenwijdig aan de dakrand, aan beide uiteinden in verstek op de graat
  b.begin('Roof boarding', 'tongue-and-groove sarking (råspont) 20 × 95, mitred on the hips');
  const rTop = rN, Ls = (re - rTop) / C, nR = Math.ceil(Ls / 95 - 1e-6), bR = Ls / nR;
  const sv = RASP * S;
  for (const f of SURFACES) {
    const n = add(mul(f.o, S), [0, 0, C]);
    for (let i = 0; i < nR; i++) {
      const r1 = re - i * bR * C, r0 = re - (i + 1) * bR * C, rm = (r0 + r1) / 2;
      const poly = [P(f, -r1, r1, zt(r1)), P(f, r1, r1, zt(r1)), P(f, r0, r0, zt(r0)), P(f, -r0, r0, zt(r0))];
      const translate = [mul(f.e, -sv), mul(f.e, sv), mul(f.e, sv), mul(f.e, -sv)];
      b.part({ name: 'Roof boarding (tongue-and-groove boarding)', section: '20x95', rip: bR < 94.99 ? bR : undefined, ripCuts: 1, poly, n, as: f.e, translate, remark: 'both ends 45° (in the roof plane) and mitred on the hip' });
      // in de kepers (twee naast elkaar) en in beide graten (twee onder elkaar, vlak bij de rand van de graat)
      for (const lc of ledgers) {
        const rMin = lc === 0 ? rN : Math.abs(lc) + 22.5 + 2 * g;
        if (rm - 15 > rMin && Math.abs(lc) + 30 < r0) b.screw({ pair: true, pos: add(P(f, lc, rm, zt(rm)), mul(n, RASP)), dir: mul(n, -1), through: RASP, receive: wK, insertion: 30, type: 'woodScrew', label: 'tongue-and-groove boarding–rafter' });
      }
      const dr = Math.min(22, bR / 4);
      for (const sg of [-1, 1]) for (const ru of [rm - dr, rm + dr]) {
        if (ru - 30 < sN + 10) continue;
        const lu = sg * (ru - 21 * Math.SQRT2);                          // 21 mm van de graatlijn: vlak bij de bovenrand van de graat
        b.screw({ pos: add(add(P(f, lu, ru, zt(ru)), mul(n, RASP)), [0, 0, 0]), dir: mul(n, -1), through: RASP, receive: wG, insertion: 30, type: 'woodScrew', label: 'tongue-and-groove boarding–hip' });
      }
    }
    // onderlaag + shingles op het beschot
    const hS = (l, r, sg) => add(add(P(f, l, r, zt(r)), mul(n, RASP)), mul(f.e, sg * sv));
    b.cladding({ name: 'Shingles on underlay', poly: [hS(-re, re, -1), hS(re, re, 1), hS(rTop, rTop, 1), hS(-rTop, rTop, -1)], n, as: f.e, t: 5, colour: '#2f3033', kg: ((re * re - rTop * rTop) / C / 1e6) * 11 });
    // nokstroken: shingles over de graten, van onder naar boven gelegd (de kraag ligt over de bovenste)
    const hN = (l, r, sg) => add(add(P(f, l, r, zt(r)), mul(n, RASP + 6)), mul(f.e, sg * (RASP + 6) * S));
    for (const sg of [-1, 1]) b.cladding({ name: 'Hip strips on the hips', poly: [hN(sg * (rN + 40), rN + 40, sg), hN(sg * re, re, sg), hN(sg * (re - 120), re, sg), hN(sg * (rN - 80), rN + 40, sg)], n, as: f.e, t: 4, colour: '#26272a', kg: 0 });
    // ventilatie: de spleet tussen muurplaat en beschot onder de dakrand, met gaas
    mesh(b, 'Ventilation mesh roof edge', [P(f, -h, h, Zs), P(f, h, h, Zs), P(f, h, h, zt(h)), P(f, -h, h, zt(h))]);
  }
  ridgeCollar(c, { zt, zNt, rN, sN, n0: (f) => add(mul(f.o, S), [0, 0, C]), P, C });
  b.end();

  const m2 = (4 * (re * re - rTop * rTop)) / C / 1e6;
  roofArticles(b, 'shingles', m2);
  b.article('droppkant', Math.ceil((8 * re) / 1900), 'drip edge along the eaves, mitred at the corners');
  b.article('sillFlashing', 2, 'collar with upstand around the king post and the cap with skirt on top: cut and fold to size');
  b.article('chickenWire', Math.ceil((8 * h * (wK / C)) / 1e5) / 10, 'ventilation strip under the roof edge');
  // sterkte: råspont tussen de kepers, kepers en muurplaten (sneeuw: vorm 0,8 en ± 0,3 kN/m² dak < sk)
  const q = +p.snow * 1e-3;
  b.bending({ name: 'Tongue-and-groove roof boarding (råspont) (snow)', L: spacing, t: RASP, w: 95, P: 0.625 * q * 95 * spacing, duration: 'medium', serviceClass: 2, consequence: 'high' });
  b.bending({ name: 'Roof rafter (snow)', L: (h - rN) / C, t: 45, w: wK, P: 0.625 * q * spacing * (h - rN), duration: 'medium', serviceClass: 2, consequence: 'high' });
  b.bending({ name: 'Wall plate (snow)', L: 2 * h - 2 * 95, t: 95, w: 95, P: 0.625 * 0.5 * q * re * re, duration: 'medium', serviceClass: 2, consequence: 'high' });
  c.zTop = zNt + 36;
  c.zEave = zt(re);
  c.roofM2 = m2;
}

/**
 * Waterdichting bij de nokpaal, zoals een schoorsteen: een zinken kraag per dakvlak over de shingles en de bovenste
 * nokstroken, met een opstand van ≥ 125 mm tegen de vlakken van de nokpaal (de onderlaag zit daaronder ook 100 mm
 * omhoog); daaroverheen een piramidevormige kap die het kopshout afdekt en met een schort van 60 mm over de
 * opstand valt. Water van de kap loopt over de opstand op de kraag en zo op de shingles.
 * @param {Hok} c
 * @param {{ zt: (r: number) => number, zNt: number, rN: number, sN: number, n0: (f: any) => number[], P: Function, C: number }} o
 */
function ridgeCollar(c, { zt, zNt, rN, sN, n0, P, C }) {
  const { b } = c, d = RASP + 11, zR = (x, y) => zt(Math.max(Math.abs(x), Math.abs(y))) + d / C, zU = zNt - 25;
  const recess = (name, poly, nrm, as) => b.cladding({ name, poly, n: nrm, as, t: 1, colour: '#8a8f93', kg: 0.2 });
  // vlak deel per dakvlak (twee delen: de hoek van de nokpaal wijst naar het midden van het dakvlak)
  for (const f of SURFACES) {
    const n = n0(f), a = rN + 100;
    const hK = (l, r) => P(f, l, r, zt(r) + d / C);                     // verticaal verschoven: sluit op de opstand aan
    recess('Collar ridge post (zinc)', [hK(-a, a), hK(0, a), hK(0, rN), hK(-sN, sN)], n, f.e);
    recess('Collar ridge post (zinc)', [hK(0, a), hK(a, a), hK(sN, sN), hK(0, rN)], n, f.e);
  }
  // opstand tegen de vier vlakken van de nokpaal (normaal = richting van de graat), en de kap met schort
  const corners = [];
  for (const [dx, dy] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) {
    const D = [dx * Math.SQRT1_2, dy * Math.SQRT1_2, 0], W = [-D[1], D[0], 0], hp = NP / 2;
    const m = add(mul(D, hp + 1), [0, 0, 0]), q1 = add(m, mul(W, -hp)), q2 = add(m, mul(W, hp));
    const at = (q, z) => [q[0], q[1], z];
    for (const q of [q1, q2]) recess('Collar upstand (zinc)', [at(q, zR(q[0], q[1])), at(m, zR(m[0], m[1])), at(m, zU), at(q, zU)], D, [0, 0, 1]);
    const s = add(mul(D, hp + 4), [0, 0, 0]), s1 = add(s, mul(W, -hp - 4)), s2 = add(s, mul(W, hp + 4));
    recess('Cap ridge post (zinc)', [at(s1, zNt - 60), at(s2, zNt - 60), at(s2, zNt), at(s1, zNt)], D, W);
    corners.push(at(s1, zNt));
  }
  const top = [0, 0, zNt + 35];
  for (let i = 0; i < 4; i++) {
    const A = corners[i], B = corners[(i + 1) % 4], nrm = norm([(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, 60]);
    recess('Cap ridge post (zinc)', [A, B, top], nrm, norm([B[0] - A[0], B[1] - A[1], 0]));
  }
}

/** Muurplaten 95 × 95: voor en achter over de volle breedte op de palen, de zijplaten ertussen. @param {Hok} c */
function wallPlates(c, Zs, re) {
  const { b, h, He } = c;
  b.begin('Wall plates', 'front and back on the posts, the side plates in between');
  for (const sy of [-1, 1]) {
    const y0 = sy < 0 ? -h : h - 95;
    b.block({ name: 'Front/back wall plate', section: '95x95', min: [-h, y0, He], max: [h, y0 + 95, Zs], remark: 'over the full width on the posts' });
    for (const sx of [-1, 1]) b.screw({ pair: true, pos: [sx * (h - 47.5), y0 + 47.5, Zs], dir: [0, 0, -1], through: 95, receive: 300, insertion: 90, type: kskr(185), label: 'wall plate–post (from above)' });
  }
  for (const sx of [-1, 1]) {
    const x0 = sx < 0 ? -h : h - 95;
    b.block({ name: 'Side wall plate', section: '95x95', min: [x0, -h + 95, He], max: [x0 + 95, h - 95, Zs], remark: 'between the front and back wall plates' });
    for (const sy of [-1, 1]) {
      b.screw({ pair: true, pos: [x0 + 47.5, sy * h, He + 47.5], dir: [0, -sy, 0], through: 95, receive: 300, insertion: 90, type: kskr(185), label: 'wall plate–wall plate (T, from outside)' });
      b.angleBracket({ c: [sx < 0 ? x0 + 95 : x0, sy * (h - 95), He + 47.5], nA: [-sx, 0, 0], nB: [0, -sy, 0], id: 'bracket70', been: 70, explanation: 'inside corner of the wall plates' });
    }
  }
  b.end();
  void re;
}

/**
 * Keper 45 × 145 (gerept) in dakvlak f, hart op l = lc. De middelste (lc = 0) loopt tot de punt van de nokpaal, de
 * andere tot de zijkant van de graat (in bovenaanzicht 45° afgezaagd). Onderkant op de buitenrand van de muurplaat,
 * met een stormanker (hoekijzer) op de muurplaat.
 */
function ledger(c, f, lc, { P, zu, zt, re, rN, g, wK, T, C, Zs }) {
  const { b, h } = c;
  const l0 = lc - 22.5, sg = lc > 0 ? 1 : -1;
  // binnenkant: middelste keper tegen de punt van de nokpaal, anders tegen de zijkant van de graat (l = ±(r − 2g))
  const rIn = lc === 0 ? rN : sg > 0 ? l0 + 2 * g : -l0 + 2 * g;
  const shift = lc === 0 ? [0, 0, 0] : add(mul(f.o, 45 * sg), [0, 0, -45 * sg * T]);
  const poly = [P(f, l0, rIn, zu(rIn)), P(f, l0, re, zu(re)), P(f, l0, re, zt(re)), P(f, l0, rIn, zt(rIn))];
  b.part({ name: lc === 0 ? 'Middle rafter' : 'Roof rafter', section: '45x145', rip: wK, ripCuts: 1, poly, n: f.e, as: norm([f.o[0], f.o[1], -T]), translate: [shift, [0, 0, 0], [0, 0, 0], shift], remark: lc === 0 ? 'top cut plumb against the point of the king post, bottom cut plumb' : 'top against the hip: plumb and 45° in plan; bottom cut plumb' });
  // stormanker op de muurplaat, aan de kant weg van de graat
  const lA = lc > 0 ? l0 : l0 + 45, eA = lc > 0 ? mul(f.e, -1) : f.e;
  b.angleBracket({ c: P(f, lA, h - 10, Zs), nA: [0, 0, 1], nB: eA, id: 'bracket70', been: 70, explanation: 'storm anchor (takstolsankare): ledger on the wall plate' });
  // boven: schuin in de nokpaal of de graat
  const rS = lc === 0 ? rN + 40 : (sg > 0 ? lc : -lc) + 2 * g + 40;
  const dir = norm([-f.o[0], -f.o[1], -1]);
  b.screw({ pos: P(f, lc, rS, zt(rS)), dir, through: 40 * Math.SQRT2, receive: 120, insertion: 50, type: kskr(110), label: lc === 0 ? 'rafter–king post (angled)' : 'rafter–hip (angled)' });
  void C;
}
