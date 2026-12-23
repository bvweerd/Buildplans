// Polytunnel – structural core: loads, structural system and the size of the ladder arch.
// Concept (docs/polytunnel-concept.md): a ladder arch (lath – blocks – lath) is sized for two things.
//  1. Bending of the arch: the moment gives a tension/compression force M/d in the laths → the distance between the laths (block height
//     hk), as small as possible.
//  2. Shear (Vierendeel): the laths themselves bend between two blocks, σ = V · free / (4 · W_lath). A higher block does not help there,
//     only a shorter free lath → its own block length per segment: short where V is small, nearly closed at the feet and the support posts.
// The structural system follows from the winter use: free arch (± tie) or an arch on two support rows.
// Loads: snow on a curved roof (EN 1991-1-3 §5.3.5: μ1 = 0.8 uniform; asymmetric μ3 = 0.2 + 10·h/b ≤ 2.0, triangular, only where the slope
// ≤ 60°), also for the gothic shape (the standard does not count sliding off); wind simplified (windward lowest quarter cpe +0.6, middle
// −1.1, leeward −0.4, square to the arch).
import { archAnalysis, archShape, cleatMax, cleatU, lathThickness } from '../../blocks/arch.js';
import { axialStrength, bendingStrength, elasticity } from '../../core/strength.js';
import { WIND_QP, greenhouseNorm } from '../../blocks/parameters.js';

export const MAT = {
  douglas: { label: 'Douglas fir (untreated)', groups: ['douglas'] },
  treated: { label: 'Pressure-treated spruce (tryckimpregnerat)', groups: ['pressureTreated', 'panel'] },
  spruce: { label: 'Untreated spruce (paint/oil)', groups: ['structural', 'panel', 'deckingBoards_spruce', 'batten'] },
};
export const CLADDING = {
  film: { name: 'Greenhouse film', wording: 'greenhouse film 200 µm', t: 1, colour: '#e9f2ef', seeThrough: 0.3, kgM2: 0.2, g: 0.05 },
  pc: { name: 'Polycarbonate sheet 10 mm', wording: 'polycarbonate sheet 10 mm', t: 10, colour: '#d9ecf2', seeThrough: 0.35, kgM2: 1.7, g: 0.1 },
};
export const ZC = 145;                                    // hinges of the arch: top of the sill
export const BX = 45;                                     // width of the arch (along x)
export const LAT = '45x95';
/**
 * Strength of a lath t thick (ripped from LAT, which is not sold as C24 outdoors, and ripping voids a grade: C14) and of the sill 45 × 145
 * (C24), both damp (service class 3).
 */
const strengths = (t, duration) => {
  const how = { duration, serviceClass: 3, outdoor: true };
  return { fmd: bendingStrength({ t, w: BX, grade: 'C14', ...how }), ...axialStrength({ w: Math.max(t, BX), grade: 'C14', ...how }), sill: bendingStrength({ t: 145, w: 45, ...how }) };
};
export const cleat_L = [60, 100, 150];                    // standard lengths of a block along the arch (above that: the whole segment)
export const PC_B = 2100;                                // multiwall sheet 10 mm, standard width 2100
/** Basis of calculation: Eurocode or EN 13031-1 (block parameters.js). */
export const normFrom = greenhouseNorm;
export const S_SWEEP = 0.5;                                // kN/m²: ± 10 cm of wet or 20 cm of fresh snow
/** Winter: 'sweep' (sweep the snow off, or take the film off) or 'stand' (full snow load). */
export const winterChoice = (p) => (p.winter === 'stand' ? 'stand' : 'sweep');

/**
 * Purlin rows every ± 1 m along the inner face, symmetrical. Round: with a row in the crown; gothic: per half (an upright ridge purlin in
 * the ridge, separately). Returns the segments.
 */
export function purlinRows(V) {
  const rows = [];
  if (!V.gothic) {
    const nRow = Math.max(2, Math.ceil(V.length(V.h) / 1000));
    for (let k = 1; k < nRow; k++) { const s = k < nRow / 2 ? Math.floor((k * V.nS) / nRow) : k === nRow / 2 ? (V.nS - 1) / 2 : V.nS - 1 - Math.floor(((nRow - k) * V.nS) / nRow); if (!rows.includes(s)) rows.push(s); }
  } else {
    const m = Math.max(2, Math.ceil(V.length(V.h) / 2 / 1000));
    for (let k = 1; k < m; k++) { const s = Math.min(V.nH - 3, Math.round((k * V.nH) / m - 0.5)); for (const q of [s, V.nS - 1 - s]) if (!rows.includes(q)) rows.push(q); }
  }
  return rows.sort((a, c) => a - c);
}

/**
 * Support row: the segment under the arch as close as possible to 1/3 of the width, not at a purlin (the saddle block is 185 wide).
 * Returns { s (left), y (from the middle, negative), z (inner face), zUnder (lowest underside of the beam) }.
 */
export function supportSegment(p, V, rows) {
  if (!p.supportRow) return null;
  const half = V.gothic ? V.nH : (V.nS - 1) / 2, candidate = [];
  for (let s = 3; s < half; s++) {
    const f = V.insideFacet(s, 0), yc = f.p[1];
    // clear of the purlins: saddle block (185 wide) and the splice plate next to the beam (± 137.5 from the centre of the post)
    const gY = (r) => { const g = V.insideFacet(r, 0); return [-35, 35].flatMap((u) => [0, 45].map((w) => g.p[1] + g.tan[1] * u + g.nIn[1] * w)); };
    if (rows.some((r) => gY(r).some((y) => Math.abs(y - yc) < 92.5 + 45 + 10) || Math.min(...gY(r)) < yc - 147.5 !== Math.max(...gY(r)) < yc - 147.5)) continue;
    candidate.push({ s, y: f.p[1] - V.ym, z: f.p[2], zLower: f.p[2] - 80 - 40 - 220 });
  }
  return candidate.sort((a, c) => Math.abs(a.y + V.R / 3) - Math.abs(c.y + V.R / 3))[0] ?? null;
}

/**
 * Joint tie–arch by the tension T (design value, N): up to ± 2.2 kN a single tie with 3 screws per side into the block; above that a double
 * tie (on both sides of the arch) with 1 or 2 carriage bolts M10 per side through the block, two shear planes (indicative EN 1995 8.2:
 * ± 3.0 kN per shear plane, 2 in a row × 0.85).
 */
export const TENSION_SCREW = 3 * 750, TENSION_BOLT = [2 * 3000, 2 * 2 * 3000 * 0.85];
export const tensionConnection = (T) => (T <= TENSION_SCREW ? { double: false, nB: 0, cap: TENSION_SCREW } : T <= TENSION_BOLT[0] ? { double: true, nB: 1, cap: TENSION_BOLT[0] } : { double: true, nB: 2, cap: TENSION_BOLT[1] });

/**
 * Tie in every intermediate arch: the lowest segment with the underside at ≥ the set tie height (headroom), where the arch stands between
 * 25° and 65° (above that the sloping end gets too long), not at the height of a purlin. Not with support rows.
 */
export function tensionSegment(p, V, rows) {
  if (!p.collarTie || p.supportRow) return null;
  const gz = rows.map((g) => { const f = V.insideFacet(g, 0); const zs = [-35, 35].flatMap((u) => [0, 45].map((w) => f.p[2] + f.tan[2] * u + f.nIn[2] * w)); return [Math.min(...zs), Math.max(...zs)]; });
  const half = V.gothic ? V.nH : (V.nS - 1) / 2, candidate = [];
  for (let s = 0; s < half; s++) {
    const hk = (V.normalVecCorner(s) * 180) / Math.PI, z = V.atChord(0, s, V.h / 2)[2];
    if (hk < 25 || hk > 65 || gz.some(([a, c]) => z + 47.5 + 5 > a && z - 47.5 - 5 < c)) continue;   // room for a double one (95 high)
    candidate.push({ s, z });
  }
  // headroom: the underside (also of a double one, 95 high) at ≥ the set tie height; otherwise as high as possible
  const free = candidate.filter((k) => k.z - 47.5 >= p.collarTieHeight).sort((a, c) => a.z - c.z);
  return free[0] ?? candidate.sort((a, c) => c.z - a.z)[0] ?? null;
}

/** Load cases on one arch (per element of the centre line: [vertical down, horizontal] in N/mm of arc length). */
function loading(p, strokeLine, { spacing, t, hk, gOpp, rho }) {
  const N = normFrom(p), sk = +p.snow * N.s, qp = (WIND_QP[p.wind] ?? 0.55) * N.w, gG = 1.2 * N.kfi, gQ = 1.5 * N.kfi;
  const opp = (kNm2) => kNm2 * 1e-3 * spacing;
  const own = rho * 9.81e-9 * BX * (2 * t + hk * 0.4) + opp(gOpp);    // laths + blocks (± 40 %) + cladding
  const snowAt = (e) => e.psi > Math.PI / 6 && e.psi < (5 * Math.PI) / 6;   // slope ≤ 60°
  const xs = strokeLine.filter(snowAt).map((e) => e.x), x0 = Math.min(...xs), ls = Math.max(...xs) - x0;
  const tall = Math.max(...strokeLine.map((e) => e.y)), mu1 = 0.8, mu3 = Math.min(2.0, 0.2 + (10 * tall) / (strokeLine.xB - strokeLine.xA));
  const winter = winterChoice(p), s1 = winter === 'stand' ? mu1 * sk : winter === 'sweep' ? S_SWEEP : 0, s3 = winter === 'stand' ? mu3 * sk : winter === 'sweep' ? S_SWEEP : 0;
  let S1 = (e) => (snowAt(e) ? opp(s1) * Math.sin(e.psi) : 0);
  let S2 = (e) => {
    if (!snowAt(e)) return 0;
    const u = e.x - x0, q = ls / 4;
    const mu = u < ls / 2 ? 0.5 * mu3 * (u < q ? u / q : (ls / 2 - u) / q) : mu3 * (u - ls / 2 < q ? (u - ls / 2) / q : (ls - u) / q);
    return opp((mu / mu3) * s3) * Math.sin(e.psi);
  };
  // gothic (pointed arch) under full snow: as a gable roof with the local slope (EN 1991-1-3 §5.3.3, assumption: the standard does not mention
  // the pointed arch): μ1 = 0.8 up to 30°, linear to 0 at 60°; asymmetric: one half gets half of that. So it counts that snow slides off the
  // steep flanks and that there is no flat crown where it drifts.
  const gable = !!strokeLine.ridge && winter === 'stand';
  const muZ = (e) => { const a = (Math.abs(Math.PI / 2 - e.psi) * 180) / Math.PI; return a <= 30 ? 0.8 : a < 60 ? (0.8 * (60 - a)) / 30 : 0; };
  if (gable) {
    S1 = (e) => opp(muZ(e) * sk) * Math.sin(e.psi);
    S2 = (e) => opp(muZ(e) * sk * (e.x < 0 ? 0.5 : 1)) * Math.sin(e.psi);
  }
  // wind square to the arch; pressure (cpe > 0) inwards, suction outwards
  const cpe = (psi) => (psi < Math.PI / 4 ? 0.6 : psi < (3 * Math.PI) / 4 ? -1.1 : -0.4);
  const W = (e) => { const q = opp(cpe(e.psi) * qp); return [q * Math.sin(e.psi), q * Math.cos(e.psi)]; };
  const fSnow = strengths(t, 'medium'), fWind = strengths(t, 'instantaneous');   // wind as the main action: Svenskt Trä part 2, table 2.1
  return {
    sk, qp, mu3: gable ? 0.8 : mu3, gable, winter, s1, s3: gable ? 0.8 * sk : s3, own, S1, S2,
    scenarios: [
      { name: 'uniform snow', ...fSnow, suction: false, f: (e) => [gG * own + gQ * S1(e), 0] },
      { name: 'asymmetric snow', ...fSnow, suction: false, f: (e) => [gG * own + gQ * S2(e), 0] },
      { name: 'crosswind', ...fWind, suction: true, f: (e) => { const [v, hz] = W(e); return [0.9 * own + gQ * v, gQ * hz]; } },
    ],
  };
}

/**
 * Block pattern: a length per segment (0 = none), so that the free lath between two blocks is never longer than the shear allows
 * (the free maximum per segment). Starts with short blocks on every second segment plus the required ones (purlins, support row, tie, ridge);
 * adds blocks or makes them longer where needed, always symmetrical. Returns null when it is not possible.
 */
function cleatScheme(V, t, hk, freeMax, mandatory) {
  const n = V.nS, dm = V.h / 2, mirror = (s) => n - 1 - s;
  const lmax = Array.from({ length: n }, (_, s) => cleatMax(V, s, t, hk));
  const options = (s) => [...cleat_L.filter((l) => l < lmax[s]), lmax[s]];
  const L = Array(n).fill(0);
  const set = (s, l) => { for (const q of [s, mirror(s)]) L[q] = Math.max(L[q], Math.min(l, lmax[q])); };
  const basis = V.gothic ? (s) => (s < V.nH ? s % 2 === 0 : mirror(s) % 2 === 0) : (s) => s % 2 === 0;
  for (let s = 0; s < n; s++) if (basis(s)) set(s, cleat_L[0]);
  for (const [s, l] of mandatory) set(s, l);
  // position of the centre of every block along the arch (on the centre line)
  const start = []; let acc = 0;
  for (let s = 0; s < n; s++) { start[s] = acc; acc += V.chord(s, dm); }
  const Ltot = acc, pos = (s) => start[s] + V.chord(s, dm) / 2 + cleatU(V, s, t, hk, L[s]);
  const minFree = (a, c) => { let m = Infinity; for (let s = Math.max(0, a); s <= Math.min(n - 1, c); s++) m = Math.min(m, freeMax[s]); return m; };
  for (let rounded = 0; rounded < 400; rounded++) {
    const ks = L.map((l, s) => (l > 0 ? s : null)).filter((s) => s !== null);
    // free pieces: foot – first block, between blocks (not over the ridge: the ridge plate is there), last – foot
    const holes = [];
    holes.push({ a: null, c: ks[0], free: pos(ks[0]) - L[ks[0]] / 2, max: minFree(0, ks[0]) });
    for (let i = 1; i < ks.length; i++) {
      const a = ks[i - 1], c = ks[i];
      if (V.gothic && a < V.ridgeS && c >= V.ridgeS) continue;
      holes.push({ a, c, free: pos(c) - pos(a) - (L[a] + L[c]) / 2, max: minFree(a, c) });
    }
    const z = ks[ks.length - 1];
    holes.push({ a: z, c: null, free: Ltot - pos(z) - L[z] / 2, max: minFree(z, n - 1) });
    const bad = holes.filter((g) => g.free > g.max + 0.5).sort((g1, g2) => g2.free / g2.max - g1.free / g1.max)[0];
    if (!bad) return L;
    const { a, c } = bad;
    if (a !== null && c !== null && c - a >= 2) { set(Math.floor((a + c) / 2), cleat_L[0]); continue; }
    if (a === null && c > 0) { set(0, cleat_L[0]); continue; }
    if (c === null && a < n - 1) { set(n - 1, cleat_L[0]); continue; }
    // no empty segment between them: the shorter of the two blocks one size longer
    const growth = [a, c].filter((s) => s !== null && L[s] < lmax[s]).sort((s1, s2) => L[s1] - L[s2])[0];
    if (growth === undefined) return null;
    set(growth, options(growth).find((l) => l > L[growth]));
  }
  return null;
}

/**
 * Check of one arch (shape, lath thickness t, block height hk, arch spacing) with the chosen system. Calculates the forces per case, checks
 * the bending (moment + axial force) and finds the block pattern for the shear. Returns null when the bending fails; otherwise the results
 * (ok = everything passes, the deflection too).
 */
export function checkArch(p, V, { t, hk, spacing, gOpp, rho, tension, support, mandatory, forceIt = false, layers = 1, utilised = 1 }) {
  // used share: the arch may use at most this part of its strength (the block pattern uses it too)
  // A lath takes tension or compression (moment of the arch / d, and its axial force) and bends between the blocks. EN 1995-1-1 6.2.3 and
  // 6.2.4: σt / ft,d + σm / fm,d ≤ 1 and (σc / fc,d)² + σm / fm,d ≤ 1. The axial force counts in the tension lath only under wind (suction);
  // under snow it is compression there, which helps and is left out.
  const strokeLine = V.centreLine(180), bell = loading(p, strokeLine, { spacing, t, hk, gOpp, rho });
  const tensionY = tension && tension.z - ZC, supportX = support ? [support.y, -support.y] : [];
  const Off = BX * t, Wf = (BX * t * t) / 6, d = t + hk;
  const kr = Math.min(1, 0.76 + (0.001 * V.rIn) / (t / layers));   // cold-bent laths, per layer (EN 1995 6.4.2)
  const res = bell.scenarios.map((g) => {
    const r = archAnalysis(strokeLine, g.f, { tensionY, supportX });
    const N = Math.max(Math.abs(r.H), r.Rmax), fmd = g.fmd * kr;
    const axial = r.M.map((m) => {                       // share of the strength used by tension or compression
      const s = Math.abs(m) / (d * Off), n = N / (2 * Off);
      return Math.max((s + (g.suction ? n : 0)) / g.tension, ((s + n) / g.compression) ** 2);
    });
    return { ...g, ...r, fmd, axial };
  });
  // the tie as well: at most a double tie with 2 carriage bolts per side
  const bendingOk = res.every((r) => Math.max(...r.axial) <= utilised) && (!tension || Math.max(...res.map((r) => r.T)) <= TENSION_BOLT[1]);
  if (!bendingOk && !forceIt) return null;
  // allowed free lath per segment
  const freeMax = Array(V.nS).fill(Infinity);
  for (const r of res) strokeLine.forEach((e, i) => { if (r.V[i] > 1) freeMax[e.s] = Math.min(freeMax[e.s], ((utilised - r.axial[i]) * r.fmd * 4 * Wf) / r.V[i]); });
  let cleatL = bendingOk ? cleatScheme(V, t, hk, freeMax, mandatory) : null;
  if (!cleatL && !forceIt) return null;
  cleatL ??= Array.from({ length: V.nS }, (_, s) => cleatMax(V, s, t, hk));   // fails: full blocks everywhere
  // share used with the real free lengths (per segment the larger of the two gaps around it); sigma = that share as a bending stress
  const n = V.nS, dm = V.h / 2, start = []; let acc = 0;
  for (let s = 0; s < n; s++) { start[s] = acc; acc += V.chord(s, dm); }
  const ks = cleatL.map((l, s) => (l > 0 ? s : null)).filter((s) => s !== null), pos = (s) => start[s] + V.chord(s, dm) / 2 + cleatU(V, s, t, hk, cleatL[s]);
  const freeIn = Array(n).fill(0);
  const hole = (a, c, v) => { for (let s = a; s <= c; s++) if (s >= 0 && s < n) freeIn[s] = Math.max(freeIn[s], v); };
  hole(0, ks[0], pos(ks[0]) - cleatL[ks[0]] / 2);
  for (let i = 1; i < ks.length; i++) { const a = ks[i - 1], c = ks[i]; if (!(V.gothic && a < V.ridgeS && c >= V.ridgeS)) hole(a, c, pos(c) - pos(a) - (cleatL[a] + cleatL[c]) / 2); }
  hole(ks[ks.length - 1], n - 1, acc - pos(ks[ks.length - 1]) - cleatL[ks[ks.length - 1]] / 2);
  let worst = null;
  for (const r of res) {
    const sigma = Math.max(...strokeLine.map((e, i) => r.axial[i] * r.fmd + (r.V[i] * freeIn[e.s]) / (4 * Wf)));
    if (!worst || sigma / r.fmd > worst.sigma / worst.fmd) worst = { ...r, sigma };
  }
  // deflection (characteristic, asymmetric snow), laths half composite; limit span/150
  const EI = elasticity({ t: 45, w: 95, outdoor: true }) * ((2 * (BX * t ** 3)) / 12 + 0.5 * 2 * Off * (d / 2) ** 2);
  const dk = archAnalysis(strokeLine, (e) => [bell.own + bell.S2(e), 0], { EI, tensionY, supportX });
  const ref = archAnalysis(strokeLine, (e) => [bell.own + bell.S1(e), 0], { tensionY, supportX });
  const max = (2 * V.R) / 150;
  // ridge (gothic): shear and axial force to the ridge plates
  const iRidge = V.gothic ? strokeLine.findIndex((e) => e.x >= 0) : -1;
  const ridgeF = iRidge > 0 ? Math.max(...res.map((r) => Math.hypot(r.H, r.V[iRidge]))) : 0;
  const feet = res.map((r) => ({ V: r.Rmax, H: Math.abs(r.H), fmd: r.sill }));
  return {
    ...worst, cleatL, freeIn, kr, T: Math.max(...res.map((r) => r.T)), Pmax: Math.max(0, ...res.flatMap((r) => r.P)),
    VFoot: Math.max(...feet.map((v) => v.V)), HFoot: Math.max(...feet.map((v) => v.H)), feet, ridgeF,
    deflection: dk.deflection, max, Hk: ref.H, sk: bell.sk, qp: bell.qp, mu3: bell.mu3, gable: bell.gable, winter: bell.winter, s1: bell.s1, s3: bell.s3,
    ok: bendingOk && dk.deflection <= max && worst.sigma <= utilised * worst.fmd + 1e-9,
  };
}

/** Arch spacing for k bays per multiwall sheet of PC_B (+ 10 mm for the H-profile, seam on the centre of an arch): 2 → 1055, 3 → 703, 4 → 527. */
export const baySpacing = (k) => (PC_B + 10) / k;
export const SPACING = [baySpacing(2), baySpacing(3), baySpacing(4)];
/** Length of a tunnel of n sheets (the length goes in whole sheets, so every arch spacing fits without sawing). */
export const sheetLength = (n) => BX + n * (PC_B + 10);

/**
 * Arch spacings for a tunnel of length L, from wide to narrow, with the multiwall sheet: a standard sheet of 2100 over 2, 3 or 4 bays (1055,
 * 703, 527). Returns a list of { spacing, sheet: { b, k } }.
 */
export function archDistances(L) {
  const l = L - BX;
  return [2, 3, 4].map((k) => ({ spacing: l / Math.max(k, Math.ceil(l / baySpacing(k) - 1e-9)), sheet: { b: PC_B, k } }));
}

/**
 * Structural system and arch, automatic from size, cladding, winter use and the choice tie/free space:
 * - arch spacing 1055, 703 or 527: a multiwall sheet of 2100 over 2, 3 or 4 bays (H-profile on the arch) – with film too, one set of sizes;
 * - blocks 45 × 45; laths of one layer, or of two glued layers when one layer fails or only just passes;
 * - tie at ± 2 m or free space by choice, per arch spacing from wide to narrow; under full snow two support rows after that.
 * Returns the choice and the messages ([kind, text]); the p in the choice is p with tie/support row as chosen.
 */
export function chooseArch(p, cat) {
  const messages = [];
  const B = p.width, R = B / 2 - 45, ym = B / 2, shape = p.shape ?? 'round';
  const jaw = CLADDING[p.cladding], rho = cat.density(MAT[p.material].groups[0]);
  const V0 = archShape({ ym, zc: ZC, R, h: 100, shape });
  const { t: t1, strips } = lathThickness(V0.rIn - 100);
  // blocks always 45 × 45 (a piece of lath makes the arch lower and weaker, with more blocks and a risk of splitting)
  const hks = [45];
  const role = p.sideWall === 'rollUp' && p.cladding === 'film';
  // arch spacing: automatic (from wide to narrow) or fixed (2, 3 or 4 bays per multiwall sheet)
  const fixed = ['2', '3', '4'].includes(String(p.archSpacing)) ? +p.archSpacing : 0;
  const dist = archDistances(p.length).filter((a) => !fixed || a.sheet.k === fixed), load = dist[dist.length - 1];
  const trial = (p2, hk, { spacing: spacing2, sheet }, forceIt = false, layers = 1, utilised = 1) => {
    const t = t1 * layers, h = 2 * t + hk, V = archShape({ ym, zc: ZC, R, h, shape }), rows = purlinRows(V);
    const support = supportSegment(p2, V, rows), tension = tensionSegment(p2, V, rows);
    if ((p2.supportRow && !support) || (p2.collarTie && !tension)) return null;
    // clamping rail of the roll-up side: outside ± 1 m above the sill, screws into a block
    const half = V.gothic ? V.nH : (V.nS - 1) / 2;
    const sR = role ? Array.from({ length: half }, (_, s) => s).reduce((a, s) => (Math.abs(V.atChord(0, s, 0)[2] - 1000) < Math.abs(V.atChord(0, a, 0)[2] - 1000) ? s : a), 0) : null;
    const mandatory = [...rows.map((s) => [s, cleat_L[0]]), ...(sR !== null ? [[sR, cleat_L[0]]] : []), ...(support ? [[support.s, cleat_L[0]]] : []), ...(tension ? [[tension.s, cleat_L[2]]] : []),
      ...(V.gothic ? [[V.ridgeS - 1, 999], [V.ridgeS - 2, cleat_L[0]]] : [])];
    const r = checkArch(p2, V, { t, hk, spacing: spacing2, gOpp: jaw.g, rho, tension, support, mandatory, forceIt, layers, utilised });
    return r && { R, shape, t, layers, strips, hk, h, spacing: spacing2, sheet, check: r, tension, support, rows, sR, V, p: p2 };
  };
  const systems = [{ collarTie: false, supportRow: false }, { collarTie: true, supportRow: false }, { collarTie: false, supportRow: true }];
  const winter = winterChoice(p);
  // order of least effort: per arch spacing (1055, 703, 527) free and then with a tie; support rows after that. Per step first laths of one
  // layer; when that fails or only just passes (blocks in nearly every segment), laths of two glued layers: fewer arches or an arch with
  // reserve. Per step the block with the least timber.
  const cleatFull = (k) => k.check.cleatL.reduce((a, l) => a + l, 0) * k.hk;
  const [free, cross, supportRow] = systems;
  // user's choice: tie at ± 2 m (lighter arch, less thrust so fewer footings) or free space up to the ridge; when the choice does not fit,
  // the other system with a yellow message
  const wantTension = p.tieRod !== 'no', first = wantTension ? cross : free, then = wantTension ? free : cross;
  const order = /** @type {[any, any][]} */ ([...dist.map((a) => [first, a]), ...(wantTension ? dist.map((a) => [then, a]) : []), ...dist.map((a) => [supportRow, a]), ...(wantTension ? [] : dist.map((a) => [then, a]))]);
  const chosen = (k) => {
    if (k.p.collarTie !== wantTension && !k.p.supportRow) messages.push(['adjusted', wantTension
      ? 'Cross tie: the tension becomes too large, even for a double cross tie with carriage bolts; the arch stands without a cross tie (free space up to the ridge).'
      : 'Clear space: without cross tie the arch does not reach the strength; there is a cross tie at ± 2 m in every intermediate arch.']);
    return { choice: k, messages };
  };
  // laths: 'glued' (default) – per arch spacing first one layer (even if it only passes with blocks in every segment), otherwise two glued
  // layers: as few arches as possible; 'single' – one layer only (less timber, more arches), glued only when one layer fails at every spacing
  // (yellow message)
  const single = p.laths === 'single';
  // minimum strength (choice, % of what the standard asks, default 100): the arch may use at most 1/strength of the allowed stress; when no
  // arch reaches that, the lightest that meets the standard, with a message. Below 100 % (down to 70 %, ± the safety factor 1.5 on the
  // load) the arch may exceed the allowed stress: the user's own choice, with a message.
  const limit = Math.max(0.3, 100 / (+p.strength || 100));
  if (limit > 1) messages.push(['warning', `Strength ${Math.round(100 / limit)} %: the arch is lighter than the standard asks. The safety margin on the load (× 1.5) is partly used${limit >= 1.4 ? ' – almost completely at 70 %' : ''}: a severe winter or storm can make the arch collapse. At your own risk; rather consider design basis EN 13031-1 B15.`]);
  const inside = (k, g) => k.check.ok && k.check.sigma <= g * k.check.fmd + 1e-9;
  let spare = null;
  for (const g of limit < 1 ? [limit, 1] : [limit]) {
    const upper = (k) => {
      if (g > limit) messages.push(['warning', `Strength: no arch reaches your ${Math.round(100 / limit)} %${fixed ? ' at this arch spacing' : ''}; this arch reaches ${Math.round((k.check.fmd / k.check.sigma) * 100)} % of what the standard asks. ${fixed ? 'Choose a smaller arch spacing or "automatic".' : 'Make the tunnel narrower or choose glued laths.'}`]);
      return chosen(k);
    };
    for (const withLam of single ? [false, true] : [true]) {
      for (const [sys, a] of order) {
        // support rows only under full snow: whoever sweeps does not need them
        if (sys.supportRow && winter !== 'stand') continue;
        const p2 = { ...p, ...sys, collarTieHeight: 1950 };
        const ks = hks.map((hk) => trial(p2, hk, a, false, 1, g)).filter(Boolean).sort((k1, k2) => cleatFull(k1) - cleatFull(k2));
        const ok = ks.find((k) => inside(k, g));
        if (ok) return upper(ok);
        const lam = withLam ? trial(p2, 45, a, false, 2, g) : null;
        if (lam && inside(lam, g)) {
          if (single) messages.push(['adjusted', 'Laths: with one layer the arch does not make it; the laths are of two glued layers.']);
          return upper(lam);
        }
        spare ??= ks[0] ?? lam ?? null;                  // strong enough, but deforms too much
      }
    }
  }
  if (spare) return chosen(spare);
  // fails: draw the heaviest arch (last system, 495, 45 × 45 everywhere), with a suggestion
  const p2 = { ...p, ...(winter === 'stand' ? systems[2] : systems[1]), collarTieHeight: 1950 };
  const heavy = trial(p2, 45, load, true, 2) ?? trial({ ...p, collarTie: false, supportRow: false }, 45, load, true, 2);
  const zt = heavy.check, why = zt.sigma > zt.fmd ? `the ladder arch does not reach the ${zt.name} (${zt.sigma.toFixed(1)} / ${zt.fmd.toFixed(1)} N/mm²)` : `the cross tie gets too much tension (${(zt.T / 1000).toFixed(1)} kN)`;
  const lighter = (p.norm ?? 'ec') === 'ec' ? 'Make the tunnel narrower or choose the design basis for greenhouses (EN 13031-1 B15).' : 'Make the tunnel narrower.';
  const advice = winter === 'stand' && zt.name !== 'crosswind' ? 'Choose "sweep snow" or make the tunnel narrower.' : lighter;
  messages.push(['error', `Strength: ${why}, not even with glued laths (two layers), blocks 45 × 45 without gaps everywhere, arches every ${Math.round(load.spacing)} mm${winter === 'stand' ? ' and support rows' : ' and a cross tie'}. ${fixed ? 'Choose a smaller arch spacing or "automatic". ' : ''}${advice}`]);
  return { choice: heavy, messages };
}
