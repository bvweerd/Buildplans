import { kskr } from '../../blocks/beam.js';
import { knee } from '../../blocks/brace.js';
import { parseSize } from '../../core/catalogue.js';
import { norm } from '../../core/geo.js';
import { E_MEAN } from '../../core/strength.js';
import { BX, MAT, tensionConnection } from './structure.js';
import { parts, kN, nl } from './helpers.js';

// Tie in every intermediate arch: against the side face, ends parallel to the arch. Not in the end arches: there the end wall and the door
// posts keep the arch in shape.
export function collarTie(b, p, k) {
  const { B, V, h, cleatL, t, check, tension, xs } = k;
  let tensionInfo = null;
  if (tension) {
    // double (with bolts): 95 high, so the bolts stay ≥ 2·d from the edges, and up to 3 mm below the outside of the arch, for enough timber
    // past the bolt along the grain; single: 45 high, end on the inside of the outer lath
    const double = tensionConnection(check.T).double, HT = double ? 95 : 45;
    const TENSION = [22, 28, 45].map((d) => `${d}x${HT}`).find((m) => b.cat.searchSection(m, MAT[p.material].groups)) ?? `45x${HT}`;
    const tT = parseSize(TENSION).t, pm = V.normalVecCorner(tension.s);
    const zt = V.atChord(0, tension.s, h / 2)[2], z1 = zt - HT / 2, z2 = zt + HT / 2;
    const [TA, TC] = V.edge(0, tension.s, double ? 3 : t);
    const yAt = (z) => TA[1] + ((z - TA[2]) * (TC[1] - TA[1])) / (TC[2] - TA[2]);
    const y1 = yAt(z1), y2 = yAt(z2), length = Math.round(B - 2 * y1), cornerK = Math.round((90 - (pm * 180) / Math.PI) * 10) / 10;
    // tension joint: up to ± 2.2 kN a single tie screwed into the block, above that a double one (on both sides of the arch) with carriage bolts
    // M10 through the block
    const T = check.T, { nB: nBolt, cap } = tensionConnection(T), nS = double ? nBolt : T > 1400 ? 3 : 2;
    // two bolts along the arch: centres ≥ 4·d, ≥ 2·d from the top and bottom of the tie
    const dz = (u) => Math.abs(V.atChord(0, tension.s, h / 2, u)[2] - zt);
    const a = double ? Math.max(20, Math.min(35, cleatL[tension.s] / 2 - 40, ...[35, 30, 25, 20].filter((u) => dz(u) <= HT / 2 - 20))) : Math.max(8, Math.min(cleatL[tension.s] / 2 - 12, 14.5 / Math.cos(pm), 25));
    const us = double ? (nBolt === 2 ? [-a, a] : [0]) : nS === 3 ? [-a, 0, a] : [-a, a];
    const conn = double ? `${nBolt} carriage bolt${nBolt > 1 ? 's' : ''} M10 per side through the block` : `${nS} screws per side into the block`;
    for (const x of xs.slice(1, -1)) {
      if (double) b.begin('Cross tie', `double cross tie ${TENSION.replace('x', ' × ')} on both sides of the arch, ${conn}`);
      for (const xa of double ? [x - tT, x + BX] : [x + BX]) {
        b.part({ name: 'Arch cross tie', section: TENSION, poly: [[xa, y1, z1], [xa, B - y1, z1], [xa, B - y2, z2], [xa, y2, z2]], n: [1, 0, 0], as: [0, 1, 0], length, angleA: cornerK, angleB: cornerK, remark: `tie on edge against the side of the arch${double ? ' (one on both sides)' : ''}, ends at ${nl(cornerK, 1)}° (parallel to the arch); ${conn}` });
      }
      for (const side of [-1, 1]) for (const u of us) {
        const q = V.atChord(x + BX, tension.s, h / 2, u), yq = side < 0 ? q[1] : B - q[1];
        if (double) b.bolt({ pos: [x - tT, yq, q[2]], dir: [1, 0, 0], clamp: 2 * tT + BX, d: 10, label: 'cross tie–small block–cross tie' });
        else b.screw({ pos: [x + BX + tT, yq, q[2]], dir: [-1, 0, 0], through: tT, receive: BX, insertion: 30, type: kskr(tT + 30), label: 'cross tie–small block' });
      }
      if (double) b.end();
    }
    tensionInfo = { zt, TENSION, T, nS, length, double, conn, cap };
    if (z1 < 1900) b.message('info', `Cross tie: the underside is at ${Math.round(z1)} mm – higher does not fit in this arch (too steep or a purlin). To walk upright underneath it, choose "free space up to the ridge".`, 'collarTie.height');
    if (T > cap) b.message('error', `Collar tie: tension ${kN(T / 1000)} kN (design value) is more than the joint holds (± ${kN(cap / 1000)} kN). Put the arches closer together.`, 'collarTie');
  }
  return { tensionInfo };
}

// support rows: posts 95 × 95 with a double long beam and a saddle block under every intermediate arch. The posts stand in the middle of a
// bay (not in the plane of an arch or tie), the beam clamps the post (carriage bolts), braces lengthwise; under every intermediate arch a
// saddle block, top parallel to the arch
export function supportRows(b, p, k) {
  const { L, V, h, hk, spacing, cleatL, middle, nB, support, t, check, xs, yL, ym } = k;
  let supportInfo = null, supportFacade = [];                 // y centre of the posts in the end wall
  if (support) {
    const Pd = check.Pmax, q = Pd / spacing, PW = 95, fmdL = 12;
    // end posts in the end wall (they replace a stud there; the beam runs into the end wall), between them as few posts as possible in the
    // middle of a bay, symmetrical; beam 2 × 45 × hL by strength and deflection (L/300). When the post does not fit next to the door posts or
    // the arch foot, just inside the end wall (beam end 100 mm clear of the studs, end post 30 mm from the sloping end).
    const dlE = Math.round(ym - (p.doorWidth + 4) / 2) - 140, yc0 = ym - Math.abs(support.y);
    const inFacade = yc0 + 92.5 + 70 < dlE && yc0 - 92.5 - 70 > yL + h;
    const xA = inFacade ? 0 : BX + 100, xB = L - xA;
    const x0 = inFacade ? PW / 2 : xA + 30 + PW / 2, x1 = L - x0, MAXV = 4000, E0 = E_MEAN.C24;   // 45 × 145 and up is sold as C24, treated too
    const joistOk = (Lv, hh) => {
      const I = (2 * 45 * hh ** 3) / 12, W = (2 * 45 * hh * hh) / 6;
      return (q * Lv * Lv) / 8 / W <= fmdL && (5 * (q / 1.4) * Lv ** 4) / (384 * E0 * I) <= Lv / 300;
    };
    const buyIt = (m) => b.cat.searchSection(m, MAT[p.material].groups) || b.cat.searchSection(m, ['pressureTreated']);
    let pick = null;
    for (let n = 0; n <= nB && !pick; n++) {
      const js = [];
      for (let i = 1; i <= n; i++) {
        const ideal = x0 + (i * (x1 - x0)) / (n + 1);
        js.push(i <= n / 2 ? Math.round((ideal - BX) / spacing - 0.5) : null);
      }
      if (n % 2 === 1 && nB % 2 === 0) continue;                   // no bay exactly in the middle
      for (let i = 0; i < n; i++) if (js[i] === null) js[i] = i === (n - 1) / 2 ? (nB - 1) / 2 : nB - 1 - js[n - 1 - i];
      if (new Set(js).size < n || js.some((jj) => jj < 1 || jj > nB - 2)) continue;
      const xs2 = [x0, ...js.map((jj) => middle[jj]), x1], Lv = Math.max(...xs2.slice(1).map((x2, i) => x2 - xs2[i]));
      if (Lv > MAXV) continue;
      const hL = [145, 195, 220].filter((hh) => buyIt(`45x${hh}`)).find((hh) => joistOk(Lv, hh));
      if (hL) pick = { xP: xs2, hL, Lmax: Lv };
    }
    if (!pick) { const xs2 = [x0, ...middle.slice(1, -1), x1]; pick = { xP: xs2, hL: 220, Lmax: Math.max(...xs2.slice(1).map((x2, i) => x2 - xs2[i])) }; b.message('error', `Support row: the joist 2 × 45 × 220 does not hold ${kN(Pd / 1000)} kN per arch, not even with a post in every bay.`, 'strength.failure'); }
    const { xP, hL, Lmax } = pick, LIE = `45x${hL}`, k = Lmax / spacing;
    // posts and braces 95 × 95: in the chosen timber, otherwise pressure-treated (they stand on the footing)
    const grp = (m) => (b.cat.searchSection(m, MAT[p.material].groups) ? {} : { groups: ['pressureTreated'] });
    const rPost = q * Lmax;                                 // design value per intermediate post (N, ± two half bays)
    const nBolt = Math.max(2, Math.min(3, Math.ceil(rPost / 7000)));
    const reach = Math.min(450, (spacing - BX) / 2 - PW / 2 - 5), h45 = PW * Math.SQRT2;
    for (const side of [-1, 1]) {
      const yc = ym + side * Math.abs(support.y), y0 = yc - PW / 2;
      const zTop = Math.min(V.zInside(yc - 92.5), V.zInside(yc + 92.5)) - 40, zLower = zTop - hL;
      b.begin(side < 0 ? 'Left support row' : 'Right support row', `posts 95 × 95 between a double joist 2 × ${LIE.replace('x', ' × ')} (carriage bolts M12), knee braces lengthwise; saddle block under every intermediate arch`);
      // beam: two planks; joints halfway between two posts with a splice plate on the outside (staggered)
      for (const [i, yb] of [[0, yc - 92.5], [1, yc + PW / 2]]) {
        const off = (a, c) => Math.max(reach + 350, (c - a) / 4);   // splice plate clear of the braces
        const seams = xP.slice(1).map((x2, i2) => [xP[i2], x2]).filter(([a, c]) => c - a - off(a, c) >= 400).map(([a, c]) => (i === 0 ? a + off(a, c) : c - off(a, c)));
        const pieces = parts(xA, xB, seams);
        for (const [a, c] of pieces) b.block({ name: 'Support row beam', section: LIE, ...grp(LIE), ...(inFacade ? {} : { chamfer: { direction: [0, 0, -1], size: 60 } }), min: [a, yb, zLower], max: [c, yb + 45, zTop], remark: `on edge, ${inFacade ? 'up into the end gables (clamps the post in the gable)' : 'from end gable to end gable'}${pieces.length > 1 ? '; joint at ± 1/4 of a span (staggered), splice plate on the outside' : ''}` });
        for (const [, c] of pieces.slice(0, -1)) {
          const yl = i === 0 ? yb - 45 : yb + 45;
          // top under the arch (outside the beam the inner face of the arch drops); otherwise a little lower than the beam: the bolts stay in it
          const zL = Math.min(zTop, Math.floor(Math.min(V.zInside(yl), V.zInside(yl + 45)) - 5));
          b.block({ name: 'Beam splice plate', section: LIE, ...grp(LIE), min: [c - 300, yl, zL - hL], max: [c + 300, yl + 45, zL], remark: 'over the joint, outside against the beam' });
          const zb0 = Math.max(zLower, zL - hL), zb1 = Math.min(zTop, zL);
          for (const dx of [-220, -120, 120, 220]) for (const zz of [zb0 + (zb1 - zb0) / 3, zb0 + (2 * (zb1 - zb0)) / 3]) b.bolt({ pos: [c + dx, i === 0 ? yl : yl + 45, zz], dir: [0, i === 0 ? 1 : -1, 0], clamp: 90, d: 12, label: 'splice plate–bearer' });
        }
      }
      if (inFacade) supportFacade.push(yc);
      for (const xc of xP) {
        const endP = xc === xP[0] || xc === xP[xP.length - 1];
        b.block({ name: 'Support row post', section: '95x95', ...grp('95x95'), min: [xc - PW / 2, y0, 0], max: [xc + PW / 2, y0 + PW, zTop], remark: !endP ? 'on a post base on a concrete footing, top flush with the joist' : inFacade ? 'in the end gable (instead of a gable stud), outside flush with the gable; on a post base on a concrete footing, the sole plate connects to it on both sides' : 'against the inside of the end gable, on a post base on a concrete footing' });
        b.hardware({ id: 'postShoe96', pos: [xc, yc, 0], n: [0, 0, -1], as: [1, 0, 0], size: [100, 100, 5], label: 'post base', explanation: 'on the concrete footing (anchor rod cast in)' });
        const xBolt = inFacade && endP ? xc + (xc < L / 2 ? 5 : -5) : xc;   // ≥ 4·d from the beam end in the end wall
        for (let n2 = 0; n2 < nBolt; n2++) b.bolt({ pos: [xBolt, y0 - 45, zLower + ((n2 + 1) * hL) / (nBolt + 1)], dir: [0, 1, 0], clamp: 45 + PW + 45, d: 12, label: 'bearer–post–bearer' });
        // braces to both sides (in the plane of the post, between the beams)
        if (reach >= 200) for (const kk of [-1, 1]) {
          const xFace = kk > 0 ? xc + PW / 2 : xc - PW / 2;
          if ((kk < 0 && xFace - reach < xA + 20) || (kk > 0 && xFace + reach > xB - 20)) continue;
          knee(b, { name: 'Support row knee brace', size: '95x95', extra: grp('95x95'), corner: [xFace, y0, zTop], post: [0, 0, -1], beam: [kk, 0, 0], r: reach, n: [0, 1, 0], remark: 'post timber; one end vertical, one horizontal (flush with the top of the beam)' });
          b.screw({ pair: true, pos: [kk > 0 ? xc - PW / 2 : xc + PW / 2, yc, zTop - reach + h45 / 2], dir: [kk, 0, 0], through: PW, receive: 80, insertion: 60, type: 'structuralScrew6', label: 'post–knee brace' });
          b.bolt({ pos: [xFace + kk * (reach - h45 / 2 - 40), y0 - 45, zTop - Math.min(70, hL / 2)], dir: [0, 1, 0], clamp: 45 + PW + 45, d: 10, label: 'bearer–knee brace–bearer' });
        }
      }
      // saddle block under every intermediate arch: underside on the beam, top along the inner face of the arch
      const sS = side < 0 ? support.s : V.nS - 1 - support.s, f = V.insideFacet(sS, 0), du = Math.max(10, Math.min(25, cleatL[sS] / 2 - 10));
      const ya = yc - 92.5, yb2 = yc + 92.5;
      const kink = V.insidePoints.filter((q2) => q2[0] > ya + 1 && q2[0] < yb2 - 1);
      const upper = [[ya, V.zInside(ya)], ...kink, [yb2, V.zInside(yb2)]].sort((a, c) => c[0] - a[0]);
      for (const x of xs.slice(1, -1)) {
        b.part({ name: 'Saddle block', section: '45x195', poly: [[x, ya, zTop], [x, yb2, zTop], ...upper.map(([yy, zz]) => [x, yy, zz])], n: [1, 0, 0], as: [0, 1, 0], length: 185, remark: 'from 45 × 195, top parallel to the arch; screwed onto the beam, skewed into the arch' });
        for (const yy of [yc - 70, yc + 70]) { const zz = V.zInside(yy) - 1; b.screw({ pos: [x + BX / 2, yy, zz], dir: [0, 0, -1], through: zz - zTop, receive: 45, insertion: 60, type: kskr(zz - zTop + 60), label: 'saddle block–bearer (from above, before the arch goes on)' }); }
        // two angled screws from the side faces through the inner lath into the block
        const dIn = f.nIn.map((v) => -v), c3 = Math.sqrt(1 - 0.3 ** 2);
        for (const [sx, u] of [[1, -du], [-1, du]]) {
          const F = [x, f.p[1] + f.tan[1] * u, f.p[2] + f.tan[2] * u];
          const start = [sx > 0 ? x + 3 : x + BX - 3, F[1] + f.nIn[1] * 30, F[2] + f.nIn[2] * 30];
          const dir = norm([sx * 0.3, dIn[1] * c3, dIn[2] * c3]);
          const through = 30 / c3 + t / c3, insertion = 20 / c3;
          b.screw({ pos: start, dir, through, receive: hk, insertion, type: kskr(through + insertion), label: 'saddle block–inner lath–small block (angled)' });
        }
      }
      b.end();
      supportInfo = { inFacade, k, hL, LIE, n: xP.length, Lmax, zTop, Pd, rPost, nBolt, reach };
    }
    b.article('concreteFooting', 2 * xP.length, `${2 * xP.length} footings ø200 under the posts of the support rows, to below frost depth; cast in post base with anchor rod`);
    b.bending({ name: `Support row joist 2 × ${LIE.replace('x', ' × ')}`, L: Lmax, t: hL, w: 45, n: 2, P: (q * Lmax) / 2 / 1.5, fmd: fmdL, consequence: 'high' });
  }
  return { supportFacade, supportInfo };
}
