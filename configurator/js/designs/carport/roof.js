// Overkapping: dakvlakken (beschot, PIR, EPDM), dakranden (boeideel, sierlijst), daktrim en vogelschroten.
import { norm } from '../../core/geo.js';
import { distributeBoards } from '../../blocks/distribute.js';
import { BOARDING, ORNAMENTAL, MAXL, kskr } from './sizes.js';

/** Dakbeschot in stukken (naden op een balk, om en om verspringend), PIR en EPDM per dakvlak. */
export function roofFaces(c) {
  const { b, p, L, D, ov, wing, inWingX, beamX, bw, hR, yK, fMain, fWing, zTopF } = c;
  const tPir = p.insulation ? 30 : 0, tEpdm = 2;
  const surfaces = [];   // {x0, x1, y0, y1, f}
  surfaces.push({ x0: -ov, x1: L + ov, y0: wing ? yK : -ov, y1: D + ov, f: fMain, name: 'main roof' });
  if (wing) {
    if (wing.xa - ov > -ov + 1) surfaces.push({ x0: -ov, x1: wing.xa - ov, y0: -ov, y1: yK, f: fMain, name: 'corner' });
    if (wing.xb + ov < L + ov - 1) surfaces.push({ x0: wing.xb + ov, x1: L + ov, y0: -ov, y1: yK, f: fMain, name: 'corner' });
    surfaces.push({ x0: wing.xa - ov, x1: wing.xb + ov, y0: -wing.L2 - ov, y1: yK, f: fWing, name: 'wing' });
  }
  const normalVec = (f, y) => { const g = (f(y + 1) - f(y - 1)) / 2; return norm([0, -g, 1]); };
  let roofM2 = 0, row = 0;
  for (const v of surfaces) {
    const cs = beamX.filter((x) => x >= v.x0 - 1 && x + bw <= v.x1 + 1 && (v.name !== 'wing' || inWingX(x, x + bw))).map((x) => x + bw / 2);
    for (const q of distributeBoards(v.y0, v.y1, 150, 0, 60)) {
      const ya = q.a0, yb = q.a1, n = normalVec(v.f, (ya + yb) / 2);
      // lengte in stukken tot 5,4 m, naad op het hart van een balk, om en om verspringend
      const lim = row++ % 2 ? MAXL - 1100 : MAXL;
      const parts = [];
      let s = v.x0;
      while (v.x1 - s > lim) { const c2 = cs.filter((c3) => c3 > s + 600 && c3 - s <= lim).pop(); if (c2 === undefined) break; parts.push([s, c2]); s = c2; }
      parts.push([s, v.x1]);
      for (const [xa, xb] of parts) {
        const Z = (y) => zTopF(v.f(y));
        b.part({ name: 'Roof boarding', section: BOARDING, poly: [[xa, ya, Z(ya)], [xb, ya, Z(ya)], [xb, yb, Z(yb)], [xa, yb, Z(yb)]], n, as: [1, 0, 0], length: xb - xa, rip: q.rip, ripCuts: q.rip ? 1 : 0, remark: 'tongue and groove, tongue towards the high side' });
        const ym = (ya + yb) / 2;
        for (const c2 of cs) {
          if (c2 < xa - 1 || c2 > xb + 1) continue;
          const x = Math.abs(c2 - xa) < 1 ? c2 + 12 : Math.abs(c2 - xb) < 1 ? c2 - 12 : c2;
          const dy = Math.min(35, (yb - ya) / 2 - 15);
          for (const y of [ym - dy, ym + dy]) { const ins = v.f(y) + 30; b.screw({ pos: [x, y, Z(y) + 18 / n[2]], dir: n.map((u) => -u), through: 18, receive: hR + v.f(y), insertion: ins, type: 18 + ins <= 75 ? 'deckScrew' : kskr(18 + ins), label: 'roof boarding–beam' }); }
        }
      }
    }
    // PIR en EPDM als bekleding
    const Zt = (y, h) => zTopF(v.f(y)) + h;
    const n = normalVec(v.f, (v.y0 + v.y1) / 2);
    const surface = (h) => [[v.x0, v.y0, Zt(v.y0, h)], [v.x1, v.y0, Zt(v.y0, h)], [v.x1, v.y1, Zt(v.y1, h)], [v.x0, v.y1, Zt(v.y1, h)]];
    if (tPir) b.cladding({ name: 'PIR 30 mm', poly: surface(18), n, as: [1, 0, 0], t: tPir, colour: '#e9e3c9', kg: ((v.x1 - v.x0) * (v.y1 - v.y0)) / 1e6 * 1.1 });
    b.cladding({ name: 'EPDM roof covering', poly: surface(18 + tPir), n, as: [1, 0, 0], t: tEpdm, colour: '#26272a', kg: ((v.x1 - v.x0) * (v.y1 - v.y0)) / 1e6 * 1.3 });
    roofM2 += ((v.x1 - v.x0) * (v.y1 - v.y0)) / 1e6;
  }
  const zS = (f, y) => zTopF(f(y)) + 18 + tPir + tEpdm;   // bovenkant dak
  Object.assign(c, { tPir, tEpdm, roofM2, zS });
}

/** Omtrek van het dak (rechthoek of L), de randen met hun hoeken, en het afschot per plek. */
export function roofOutline(c) {
  const { L, D, ov, wing: W, yK, fMain, fWing } = c;
  const outline = !W ? [[-ov, -ov], [L + ov, -ov], [L + ov, D + ov], [-ov, D + ov]]
    : W.side === 'right' ? [[-ov, -ov], [W.xa - ov, -ov], [W.xa - ov, -W.L2 - ov], [L + ov, -W.L2 - ov], [L + ov, D + ov], [-ov, D + ov]]
      : [[-ov, -W.L2 - ov], [W.xb + ov, -W.L2 - ov], [W.xb + ov, -ov], [L + ov, -ov], [L + ov, D + ov], [-ov, D + ov]];
  for (let k = outline.length - 1; k >= 0 && outline.length > 4; k--) {
    const a = outline[(k - 1 + outline.length) % outline.length], c2 = outline[k], d = outline[(k + 1) % outline.length];
    const cr = (c2[0] - a[0]) * (d[1] - c2[1]) - (c2[1] - a[1]) * (d[0] - c2[0]);
    if (Math.hypot(c2[0] - a[0], c2[1] - a[1]) < 1 || Math.abs(cr) < 1e-6) outline.splice(k, 1);
  }
  const nV = outline.length;
  const edges = [];
  for (let k = 0; k < nV; k++) {
    const A0 = outline[(k - 1 + nV) % nV], a = outline[k], c2 = outline[(k + 1) % nV], C2 = outline[(k + 2) % nV];
    const dir = norm([c2[0] - a[0], c2[1] - a[1], 0]), out = [dir[1], -dir[0], 0];
    const cr = (p1, p2, p3) => (p2[0] - p1[0]) * (p3[1] - p2[1]) - (p2[1] - p1[1]) * (p3[0] - p2[0]);
    const vexA = cr(A0, a, c2) > 0, vexB = cr(a, c2, C2) > 0;
    // y-randen die door de vleugel én het hoofddak lopen: splitsen bij de voorlijn (knik in het afschot)
    if (W && Math.abs(dir[0]) < 0.5 && Math.min(a[1], c2[1]) < yK - 1 && Math.max(a[1], c2[1]) > yK + 1) {
      const m = [a[0], yK];
      edges.push({ a, c: m, dir, out, vexA, vexB: null }, { a: m, c: c2, dir, out, vexA: null, vexB });
    } else edges.push({ a, c: c2, dir, out, vexA, vexB });
  }
  const fAt = (x, y) => (W && y < yK - 0.5 && x > W.xa - ov - 0.5 && x < W.xb + ov + 0.5 ? fWing : fMain);
  Object.assign(c, { outline, nV, edges, fAt });
}

/** Boeideel tegen de balkkoppen en randbalken, met een sierlijst erover (hoeken in verstek). */
export function fasciaBoardAndTrimMoulding(c) {
  const { b, ov, wing: W, zR, zt, beamX, bw, fMain, zS, edges, fAt } = c;
  let outlineL = 0;
  const fasciaStock = (h) => (h <= 250 ? '25x250' : '25x300');
  const layerEdge = (r, o0, o1, make) => {
    const alongX = Math.abs(r.dir[0]) > 0.5;
    const ext = (vex) => (vex === null ? 0 : alongX ? (vex ? o1 : -o0) : (vex ? o0 : -o1));
    const eA = ext(r.vexA), eB = ext(r.vexB);
    const mid = [(r.a[0] + r.c[0]) / 2, (r.a[1] + r.c[1]) / 2], f = fAt(mid[0], mid[1]);
    const pt = (q, e, o) => [q[0] + r.dir[0] * e + r.out[0] * o, q[1] + r.dir[1] * e + r.out[1] * o];
    const pA = pt(r.a, -eA, o0), pB = pt(r.c, eB, o0);
    const zA = zS(f, pA[1]), zB = zS(f, pB[1]);
    make({ pA, pB, zA, zB, alongX, f });
  };
  const zLower = zR + 20;
  let fasciaMax = 0;
  for (const r of edges) layerEdge(r, 0, 0, ({ zA, zB }) => { fasciaMax = Math.max(fasciaMax, zA - zLower, zB - zLower); });
  const fascia = fasciaStock(fasciaMax), fasciaH = +fascia.split('x')[1];
  const zFasciaLower = Math.max(zLower, Math.max(...edges.map(() => 0)) + zLower, (zS(fMain, -ov) + (W ? 0 : 0)) - fasciaH);
  const splitAlong = (pA, pB, dir, centra, translate) => {
    const Ltot = Math.hypot(pB[0] - pA[0], pB[1] - pA[1]);
    const s0 = 0, out = []; let s = s0;
    // naad op het hart van een balk (rand langs x) of vrij te kiezen (rand langs y, op de randbalk); nooit een stompje < 600
    const sc = Math.abs(dir[0]) > 0.5
      ? centra.map((c2) => (c2 - pA[0]) * dir[0]).filter((x) => x > 0 && x < Ltot).sort((a2, c2) => a2 - c2)
      : Array.from({ length: Math.floor(Ltot / 50) }, (_, q) => q * 50).filter((x) => x > 0);
    const lim = MAXL - translate - 60;                 // 60: ruimte voor verstek en afkorten
    while (Ltot - s > lim) {
      const c2 = sc.filter((x) => x > s + 600 && x - s <= lim && Ltot - x >= 600).pop() ?? sc.filter((x) => x > s + 600 && x - s <= lim).pop();
      if (c2 === undefined) break; out.push([s, c2]); s = c2;
    }
    out.push([s, Ltot]);
    return out.map(([a2, c2]) => [[pA[0] + dir[0] * a2, pA[1] + dir[1] * a2], [pA[0] + dir[0] * c2, pA[1] + dir[1] * c2]]);
  };
  const beamC = beamX.map((x) => x + bw / 2);
  if (zFasciaLower > zR + 30) b.message('warning', `The fascia (max. ${fascia.replace('x', ' × ')}) does not cover the joist ends completely: the lowest ${Math.round(zFasciaLower - zR)} mm of the joist stays visible. Less fall or a lower joist helps; or put a second board under it.`);
  for (const r of edges) {
    // boeideel (25 dik) tegen de balkkoppen / de randbalk
    layerEdge(r, 0, 25, ({ pA, pB, alongX, f }) => {
      for (const [qa, qb] of splitAlong(pA, pB, r.dir, beamC, 0)) {
        const za = zS(f, qa[1]), zb = zS(f, qb[1]);
        const Ls = Math.hypot(qb[0] - qa[0], qb[1] - qa[1]);
        const h = Math.max(za, zb) - zFasciaLower;
        b.part({ name: 'Fascia', section: fascia, poly: [[qa[0], qa[1], zFasciaLower], [qb[0], qb[1], zFasciaLower], [qb[0], qb[1], zb], [qa[0], qa[1], za]], n: r.out, as: r.dir, length: Ls, rip: h < fasciaH - 0.5 ? Math.ceil(h) : undefined, ripCuts: h < fasciaH - 0.5 ? 1 : 0, remark: Math.abs(za - zb) > 1 ? `top following the fall: ${Math.round(za - zFasciaLower)} → ${Math.round(zb - zFasciaLower)} mm` : undefined });
        outlineL += Ls;
        // schroeven: in de balkkoppen (rand langs x) of in de randbalk (rand langs y)
        // schroeven boven elkaar op het hart van de balk(kop), verdeeld over de hoogte die boeideel en balk delen
        const zLo = Math.max(zR, zFasciaLower), zHo = zt, zMid = (zLo + zHo) / 2, zOff = Math.min(45, (zHo - zLo) / 4);
        const posAt = (s2, dz = 0) => [qa[0] + r.dir[0] * s2 + r.out[0] * 25, qa[1] + r.dir[1] * s2 + r.out[1] * 25, zMid + dz];
        if (alongX) {
          for (const c2 of beamC) {
            const s2 = (c2 - qa[0]) * r.dir[0];
            if (s2 > 20 && s2 < Ls - 20) for (const dz of [-zOff, zOff]) b.screw({ pos: posAt(s2, dz), dir: r.out.map((u) => -u), through: 25, receive: 200, insertion: 50, type: 'structuralScrew5', label: 'fascia–joist end' });
            else if (s2 > 5 && s2 <= 20) b.screw({ pos: posAt(s2 + 6), dir: r.out.map((u) => -u), through: 25, receive: 200, insertion: 50, type: 'structuralScrew5', label: 'fascia–joist end' });
            else if (s2 >= Ls - 20 && s2 < Ls - 5) b.screw({ pos: posAt(s2 - 6), dir: r.out.map((u) => -u), through: 25, receive: 200, insertion: 50, type: 'structuralScrew5', label: 'fascia–joist end' });
          }
        } else {
          const n = Math.max(2, Math.ceil(Ls / 600));
          for (let j = 0; j < n; j++) b.screw({ pos: posAt(100 + (j * (Ls - 200)) / (n - 1), j % 2 ? zOff : -zOff), dir: r.out.map((u) => -u), through: 25, receive: bw, insertion: 40, type: 'structuralScrew5', label: 'fascia–edge beam (alternately high/low)' });
        }
      }
    });
    trimMoulding(c, r, splitAlong, beamC);
  }
  Object.assign(c, { outlineL, fascia });
}

/** Sierlijst over de bovenkant van het boeideel langs één rand. */
function trimMoulding(c, r, splitAlong, beamC) {
  const { b, zS, fAt } = c;
  // binnenkant (tegen het boeideel, 25 uit de rand) en buitenkant (50) met een verstek van 45° op de hoeken
  const f = fAt((r.a[0] + r.c[0]) / 2, (r.a[1] + r.c[1]) / 2);
  const eI = (vex) => (vex === null ? 0 : vex ? 25 : -25);        // binnenkant: uitwendige hoek +25, inwendige −25
  const eV = (vex) => (vex === null ? 0 : vex ? 25 : -25);        // buitenkant steekt daar nog 25 verder (of minder)
  const pt = (q, e) => [q[0] + r.dir[0] * e + r.out[0] * 25, q[1] + r.dir[1] * e + r.out[1] * 25];
  const pA = pt(r.a, -eI(r.vexA)), pB = pt(r.c, eI(r.vexB));
  const pieces = splitAlong(pA, pB, r.dir, beamC, 900);
  for (const [qa, qb] of pieces) {
    const za = zS(f, qa[1]), zb = zS(f, qb[1]);
    const Ls = Math.hypot(qb[0] - qa[0], qb[1] - qa[1]);
    const o = [r.out[0] * 25, r.out[1] * 25];
    const begin = Math.hypot(qa[0] - pA[0], qa[1] - pA[1]) < 1, end = Math.hypot(qb[0] - pB[0], qb[1] - pB[1]) < 1;
    const vA = begin ? eV(r.vexA) : 0, vB = end ? eV(r.vexB) : 0;
    const sch = (e, sgn) => [r.dir[0] * e * sgn, r.dir[1] * e * sgn, 0];
    b.part({ name: 'Trim', section: ORNAMENTAL, poly: [[qa[0], qa[1], za - 82], [qb[0], qb[1], zb - 82], [qb[0], qb[1], zb], [qa[0], qa[1], za]], n: r.out, as: norm([qb[0] - qa[0], qb[1] - qa[1], zb - za]), length: Ls + Math.max(0, vA) + Math.max(0, vB), angleA: vA ? 45 : 0, angleB: vB ? 45 : 0, translate: [sch(vA, -1), sch(vB, 1), sch(vB, 1), sch(vA, -1)], remark: vA || vB ? 'mitred corners (45°)' : 'butt joint on the centre of a joist' });
    const n = Math.max(2, Math.ceil(Ls / 600));
    for (let j = 0; j < n; j++) {
      const s2 = 60 + (j * (Ls - 120)) / (n - 1), z = za + ((zb - za) * s2) / Ls - 41 + (j % 2 ? 18 : -18);
      b.screw({ pos: [qa[0] + r.dir[0] * s2 + o[0], qa[1] + r.dir[1] * s2 + o[1], z], dir: r.out.map((u) => -u), through: 25, receive: 25, insertion: 18, type: 'deckScrew', label: 'trim–fascia (alternately high/low)' });
    }
  }
}

/**
 * Daktrim (aluminium): hoekstuk op elke hoek (benen 400), rechte stukken van 2,5 m, het restant als tussenstuk op
 * maat; koppelplaatje op elke naad. Tussenstukken worden uit hele lengtes gezaagd. Daarna de dakartikelen.
 */
export function roofTrim(c) {
  const { b, wing: W, yK, zS, outline, nV, fAt, roofM2, outlineL, tPir } = c;
  const TRIM = 2500, BEEN = 400, ADD_TO = 2;
  const between = [];
  let nFull = 0, nCouple = 0, nCornerOut = 0, nCornerIn = 0;
  const vexAt = outline.map((v, k) => {
    const a0 = outline[(k - 1 + nV) % nV], c0 = outline[(k + 1) % nV];
    return (v[0] - a0[0]) * (c0[1] - v[1]) - (v[1] - a0[1]) * (c0[0] - v[0]) > 0;
  });
  // één stuk daktrim tussen s0 en s1 langs de rand; aan een hoek (mA/mB = 'uit' | 'in') in verstek op de hoeklijn
  const TI = -60, TU = 55;                               // binnen- en buitenrand van de daktrim t.o.v. de dakrand
  const trimPiece = (a, dir, out, f, s0, s1, corner, mA = null, mB = null) => {
    const kink = Math.abs(dir[1]) > 0.5 ? (yK - a[1]) / dir[1] : null;
    const limits = [s0, ...(kink !== null && kink > s0 + 1 && kink < s1 - 1 ? [kink] : []), s1];
    const Z = (s2) => zS(f, a[1] + dir[1] * s2);
    const Q = (s2, o, z) => [a[0] + dir[0] * s2 + out[0] * o, a[1] + dir[1] * s2 + out[1] * o, z];
    for (let q = 0; q + 1 < limits.length; q++) {
      const sa = limits[q], sb = limits[q + 1], za = Z(sa), zb = Z(sb);
      // verstek: uitwendige hoek → buitenrand langer, binnenrand korter; inwendige hoek andersom
      const iA = q === 0 && mA ? (mA === 'out' ? -TI : TI) : 0, uA = q === 0 && mA ? (mA === 'out' ? -TU : TU) : 0;
      const load = q + 2 === limits.length;
      const iB = load && mB ? (mB === 'out' ? TI : -TI) : 0, uB = load && mB ? (mB === 'out' ? TU : -TU) : 0;
      b.cladding({ name: corner ? 'Roof trim corner piece' : 'Roof trim', poly: [Q(sa + iA, TI, za), Q(sb + iB, TI, zb), Q(sb + uB, TU, zb), Q(sa + uA, TU, za)], n: [0, 0, 1], as: dir, t: 20, colour: corner ? '#a7abb0' : '#b9bdc1', kg: 0.4 });
    }
  };
  for (let k = 0; k < nV; k++) {
    const a = outline[k], c2 = outline[(k + 1) % nV];
    const len = Math.hypot(c2[0] - a[0], c2[1] - a[1]), dir = [(c2[0] - a[0]) / len, (c2[1] - a[1]) / len], out = [dir[1], -dir[0]];
    if (vexAt[k]) nCornerOut++; else nCornerIn++;
    const f = fAt((a[0] + c2[0]) / 2 - out[0] * 5, (a[1] + c2[1]) / 2 - out[1] * 5);
    const bA = Math.min(BEEN, len / 2), bC = Math.min(BEEN, len / 2);
    // hoekbenen: langs x tot de buitenhoek doortrekken (over de rand van het boeideel)
    trimPiece(a, dir, out, f, 0, bA - ADD_TO / 2, true, vexAt[k] ? 'out' : 'in', null);
    trimPiece(a, dir, out, f, len - bC + ADD_TO / 2, len, true, null, vexAt[(k + 1) % nV] ? 'out' : 'in');
    const mid = len - bA - bC;
    let lengths = [];
    if (mid > 1) {
      const n = Math.floor(mid / TRIM), rest = mid - n * TRIM;
      lengths = Array(n).fill(TRIM);
      if (rest > 1) {
        if (rest < 400 && n >= 1) { lengths.pop(); const h = (TRIM + rest) / 2; lengths.unshift(h, h); }
        else lengths.unshift(rest);
      }
    }
    let s2 = bA;
    for (const l of lengths) {
      trimPiece(a, dir, out, f, s2 + ADD_TO / 2, s2 + l - ADD_TO / 2, false);
      s2 += l;
      if (Math.abs(l - TRIM) < 0.5) nFull++; else between.push(l);
    }
    nCouple += lengths.length + 1;
  }
  const bars = [];
  for (const t of [...between].sort((x, y) => y - x)) { const st = bars.find((r2) => r2 >= t + 5); if (st !== undefined) bars[bars.indexOf(st)] -= t + 5; else bars.push(TRIM - t - 5); }
  b.article('roofTrim', nFull + bars.length, `${nFull} whole lengths${between.length ? ` + ${between.length} spacer${between.length > 1 ? 's' : ''} cut to size (${between.map((t) => Math.round(t)).join(', ')} mm) from ${bars.length} length${bars.length > 1 ? 's' : ''}` : ''}`);
  b.article('roofTrimCorner', nCornerOut + nCornerIn, `ready-made L-piece, do not saw: ${nCornerOut} external${nCornerIn ? `, ${nCornerIn} internal` : ''} (legs ± ${BEEN} mm)`);
  b.article('roofTrimJoint', nCouple, 'one per joint between corner pieces, whole lengths and in-between pieces');
  const layer = W ? 2 : 1;
  b.article('downpipeOutlet', layer, `${layer === 1 ? 'on the low (rear) side' : 'on the low side of the main roof and the wing'}, to a downpipe`);
  b.article('epdm', Math.ceil(roofM2 + (outlineL / 1000) * 0.3), `${roofM2.toFixed(1)} m² roof + 15 cm all round over the roof trim`);
  b.article('epdmGlue', Math.ceil(roofM2 / 5), 'glue over the full surface, edges with contact adhesive');
  if (tPir) { b.article('pir30', Math.ceil(roofM2 * 1.05), `${roofM2.toFixed(1)} m² + 5 % cutting waste`); b.article('pirTape', 1, 'tape the joints of the PIR boards'); }
  c.layer = layer;
}

/** Vogelschroten op de ringbalken, tussen de balken (bovenkant mee onder het afschot). */
export function birdMeshes(c) {
  const { b, L, D, ov, i, wing: W, zR, beamX, bw, fMain, fWing, zTopF } = c;
  const bird = (yOutside, sgn, x0, x1, f, nameV) => {
    // ringbalk langs x; buitenkant op y = yBuiten, plank 25 dik naar binnen (sgn = +1: naar +y)
    const cs = beamX.filter((x) => x + bw > x0 - 1 && x < x1 + 1).sort((a2, c2) => a2 - c2);
    for (let k = 0; k + 1 < cs.length; k++) {
      const a = cs[k] + bw, c2 = cs[k + 1];
      const xm = (a + c2) / 2;
      if (c2 - a < 30) continue;
      if (W && nameV === 'Bird mesh front' && xm > W.xa - ov && xm < W.xb + ov) continue;
      const yi = yOutside + sgn * 25, ym = (yOutside + yi) / 2;
      const h = zTopF(f(ym)) - zR, st = h <= 250 ? '25x250' : '25x300';
      const ya = Math.min(yOutside, yi);
      b.part({ name: 'Bird block', section: st, poly: [[a, ya, zR], [c2, ya, zR], [c2, ya, zR + h], [a, ya, zR + h]], n: [0, 1, 0], as: [1, 0, 0], length: c2 - a, rip: Math.ceil(h), ripCuts: 1, remark: i > 0 ? 'cut the top to follow the fall' : undefined });
      for (const dx of [-(c2 - a) / 4, (c2 - a) / 4]) b.screw({ pos: [xm + dx, yOutside, zR + 22], dir: norm([0, sgn, -1]), through: 36, receive: 70, insertion: 40, type: 'structuralScrew5', label: 'bird block–ring beam (angled)' });
    }
  };
  bird(0, 1, -ov, L + ov, fMain, 'Bird mesh front');
  bird(D, -1, -ov, L + ov, fMain, 'Bird mesh rear');
  if (W) bird(-W.L2, 1, W.xa - ov, W.xb + ov, fWing, 'Bird mesh wing');
}
