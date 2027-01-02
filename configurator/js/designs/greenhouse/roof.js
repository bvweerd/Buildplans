// Greenhouse: choice of the roof vents, trusses with ridge, collar ties and ties, the vents themselves, the multiwall sheets,
// eaves rails and clamping laths.
import { norm } from '../../core/geo.js';
import { E_MEAN } from '../../core/strength.js';
import { SHEET, kskr } from './sizes.js';

/**
 * Helpers for the roof planes and the bays with a vent. The lower trimmer of a vent hangs 95 mm below the roof plane; with a low
 * slope and a long vent it reaches the tie next to the rafter. The tie then goes on the side without a vent; when both bays
 * have one, the vent to the right of the truss is dropped.
 */
export function chooseWindows(c) {
  const { p, b, g, B, H, SD, ca, sa, yr, Ztop, ovR, nV, sD, gD, spacing } = c;
  // point in a roof plane: s = distance along the slope down from the ridge, h = square outwards
  const P = (right, x, s, h) => { const y = yr - s * ca - h * sa, z = Ztop - s * sa + h * ca; return [x, right ? B - y : y, z]; };
  const dS = (right) => [0, right ? ca : -ca, -sa], nD = (right) => [0, right ? sa : -sa, ca];
  const sEave = (yr + ovR) / ca;                         // ridge → lower edge of the roof sheet
  // tie on every other truss, or on every truss when the top rail (flat) cannot carry the thrust of the truss between, or the bolts
  // get too much tension (same test as in finish.js)
  const Hsp = ((((sD + gD / ca) * spacing) / 1000) * B * B) / (8 * (Ztop - H));
  const railOk = (n) => { const Lr = n * spacing, P2 = g * Hsp, W = (SD * 45 * 45) / 6, I = (SD * 45 ** 3) / 12; return (g * P2 * Lr) / 4 / W <= 12 && (P2 * Lr ** 3) / (48 * E_MEAN.C24 * I) <= Math.max(2, Lr / 200) && (g * Hsp * n) / 1000 <= 6; };
  const tieEvery = railOk(2) ? 2 : 1;
  const Lv = p.windowLength, sT = 160, sB = sT + Lv;
  const windows = /** @type {Record<string, Set<number>>} */ ({ false: new Set(), true: new Set() });   // per roof plane: indices of bays with a vent
  if (p.windows > 0) {
    if (sB + 200 > yr / ca) b.adjusted(`Opening window ${Lv} mm is too long for this roof slope: make it shorter.`);
    const inside = Array.from({ length: nV - 2 }, (_, k) => k + 1);   // no vents in the end bays
    const choose = (n, offset) => { const out = []; if (!inside.length) return out; for (let k = 0; k < n; k++) out.push(inside[Math.min(inside.length - 1, Math.floor(((k + 0.5 + offset) * inside.length) / n))]); return [...new Set(out)]; };
    let n = p.windows;
    if (n > inside.length) { b.adjusted(`${n} awning windows per roof face do not fit (${inside.length} bays without end bay): ${inside.length} used.`); n = inside.length; }
    if (p.windowsRoof !== 'both') for (const k of choose(n, 0)) windows.false.add(k);
    else if (2 * n <= inside.length) {
      // alternating over both roof planes: 2n places spread evenly, in turn left and right
      choose(2 * n, 0).forEach((k, i) => windows[String(i % 2 === 1)].add(k));
    } else {
      // more vents than bays: first alternating (left the odd, right the even bays), the rest per roof plane evenly over the free bays
      inside.forEach((k, i) => windows[String(i % 2 === 1)].add(k));
      for (const side of [false, true]) {
        const free = inside.filter((k) => !windows[String(side)].has(k)), extra = n - windows[String(side)].size;
        // one extra vent at the end (left at the rear, right in front): then only two are side by side per roof plane
        const spot = (j) => (extra === 1 ? 0 : Math.floor(((j + 0.5) * free.length) / extra));
        for (let j = 0; j < extra; j++) windows[String(side)].add(free[side ? spot(j) : free.length - 1 - spot(j)]);
      }
    }
  }
  const trimmerInCross = Ztop - sB * sa - 95 * ca < H + SD + 1;
  const windowIn = (k) => windows.false.has(k) || windows.true.has(k);
  const crossLeft = new Set();
  if (trimmerInCross) for (let i = tieEvery; i < nV; i += tieEvery) {
    if (!windowIn(i)) continue;
    if (!windowIn(i - 1)) { crossLeft.add(i); continue; }
    windows.false.delete(i); windows.true.delete(i);
    b.adjusted(`Opening window in bay ${i + 1} omitted: the lower trimmer would drop into the cross tie (low roof pitch, long window).`);
  }
  Object.assign(c, { P, dS, nD, sEave, tieEvery, Lv, sT, sB, windows, crossLeft });
}

/** Trusses (two rafters each), ridge beam, collar ties and ties on every other truss. */
export function trusses(c) {
  const { p, b, L, B, H, S, SD, ta, ca, sa, bS, yr, dV, Ztop, zt, zu, xs, parts, windows, sB, tieEvery, crossLeft } = c;
  const truss = (x, right) => {
    const Y = (y) => (right ? B - y : y);
    const pts = [[0, H], [bS, H], [yr, zu(yr)], [yr, Ztop], [0, zt(0)]].map(([y, z]) => [x, Y(y), z]);
    b.part({ name: 'Rafter', section: S, poly: right ? pts.reverse() : pts, n: [1, 0, 0], as: norm([0, right ? -ca : ca, sa]), length: yr / ca + 10, angleA: p.roofPitch, angleB: p.roofPitch, remark: `birdsmouth ${bS} mm on the top plate, ridge side perpendicular (${p.roofPitch}°)` });
    // birdsmouth: from above through the rafter into top rail and stud
    const yv = Y(bS / 2), dv = zt(bS / 2) - H;
    b.screw({ pos: [x + 22.5, yv, zt(bS / 2)], dir: [0, 0, -1], through: dv, receive: 45 + 200, insertion: 60, type: kskr(dv + 60), label: 'rafter–top rail' });
    // timber frame: two angled screws (from both side faces) through the birdsmouth into the top rail, no brackets
    for (const sx of [-1, 1]) b.screw({ pos: [sx < 0 ? x : x + 45, Y(bS - 15), H + 45], dir: norm([-sx * 0.45, 0, -0.9]), through: 50, receive: 45, insertion: 40, type: 'structuralScrew5', label: 'rafter–top rail (angled)' });
    // at an angle into the ridge beam
    const yn = Y(yr - 40), dn = norm([0, right ? -1 : 1, -1]);
    b.screw({ pair: true, pos: [x + 22.5 + (right ? 5 : -5), yn, zt(yr - 40)], dir: dn, through: 57, receive: 45, insertion: 40, type: 'structuralScrew5', label: 'rafter–ridge beam (angled)' });
  };
  const ridge = parts(0, L, 500);
  for (const [a2, c2] of ridge) b.block({ name: 'Ridge beam', section: S, min: [a2, yr, Ztop - SD], max: [c2, yr + 45, Ztop], remark: ridge.length > 1 ? 'butt joint on the centre of a rafter' : undefined });
  // collar tie: beside the rafter, ends follow the roof slope
  const zc1 = Ztop - dV - 60;
  const yt = (z) => yr - (Ztop - z) / ta;                 // top of the rafter at height z (left)
  const yuL = (z) => (z <= H ? bS : yr - (Ztop - dV - z) / ta);   // underside of the rafter at height z
  for (const [i, x] of xs.entries()) {
    const end = i === 0 || i === xs.length - 1;
    b.begin(end ? 'End rafter' : 'Rafter', 'two rafters against the ridge beam' + (end ? '' : ', collar tie between them'));
    truss(x, false); truss(x, true);
    // collar tie on the side without a vent; with vents on both sides it goes below the trimmers
    const windowIn = (k) => windows.false.has(k) || windows.true.has(k);
    const sideH = !windowIn(i - 1) ? -1 : !windowIn(i) ? 1 : -1;
    const zLayer = Ztop - sB * sa - 95 * ca - 20;
    const hz1 = windowIn(i - 1) && windowIn(i) ? Math.min(zc1, zLayer) : zc1, hz0 = hz1 - SD;
    if (!end && hz0 > H + 300) {
      const xh = sideH < 0 ? x - 45 : x + 45;
      const zc0 = hz0, zc1 = hz1;
      const poly = [[xh, yt(zc0), zc0], [xh, B - yt(zc0), zc0], [xh, B - yt(zc1), zc1], [xh, yt(zc1), zc1]];
      b.part({ name: 'Collar tie', section: S, poly, n: [1, 0, 0], as: [0, 1, 0], length: B - 2 * yt(zc0), angleA: 90 - p.roofPitch, angleB: 90 - p.roofPitch, remark: 'ends parallel to the roof pitch' });
      for (const right of [false, true]) for (const dz of [-35, 35]) {
        const z = (zc0 + zc1) / 2 + dz, ym = (yt(z) + yuL(z)) / 2;
        b.bolt({ pos: [sideH < 0 ? xh : xh + 45, right ? B - ym : ym, z], dir: [-sideH, 0, 0], clamp: 90, d: 10, label: 'collar tie–rafter' });
      }
    }
    b.end();
  }
  // tie on the top rails, on every other truss; after the rafters, because it lies over their screws
  for (const [i, x] of xs.entries()) {
    if (i > 0 && i < xs.length - 1 && i % tieEvery === 0) {
      const left = crossLeft.has(i), xd = left ? x - 45 : x + 45, top = H + SD;
      let pts;
      if (zt(0) >= top) pts = [[0, H], [B, H], [B, top], [0, top]];
      else { const y1 = yt(top); pts = [[0, H], [B, H], [B, zt(0)], [B - y1, top], [y1, top], [0, zt(0)]]; }
      b.part({ name: 'Cross tie', section: S, poly: pts.map(([y, z]) => [xd, y, z]), n: [1, 0, 0], as: [0, 1, 0], length: B, remark: 'on the top plates, next to the rafter; ends flush with the outside' });
      for (const right of [false, true]) {
        // M10: ≥ 80 mm (a3,t) from the end of the tie, ≥ 30 mm from the edges of tie and rafter up to a pitch of 45°
        for (const [y, z] of [[80, H + 75], [120, H + 115]]) b.bolt({ pos: [left ? xd : xd + 45, right ? B - y : y, z], dir: [left ? 1 : -1, 0, 0], clamp: 90, d: 10, label: 'cross tie–rafter' });
        const yy = right ? B - 72.5 : 72.5, ztop = Math.min(top, zt(72.5));
        b.screw({ pos: [xd + 22.5, yy, ztop], dir: [0, 0, -1], through: ztop - H, receive: 45, insertion: 40, type: kskr(ztop - H + 40), label: 'cross tie–top rail' });
      }
    }
  }
}

/** Roof vents: trimmers, fixed head rail, sash with multiwall sheet, hinges and opener or stay. */
export function awningWindows(c) {
  const { p, b, SD, ca, yr, xs, windows, P, dS, nD, sT, sB, Lv } = c;
  let nWindows = 0;
  for (const right of [false, true]) for (const k of windows[String(right)]) {
    if (sB + 200 > yr / ca) continue;
    nWindows++;
    const x0 = xs[k], x1 = xs[k + 1], xa = x0 + 22.5 + 2, xb = x1 + 22.5 - 2;
    // trimmers between the trusses (top flush with the rafters)
    for (const [name, s0] of /** @type {[string, number][]} */ ([['Upper trimmer', sT - 24], ['Lower trimmer', sB - 45]])) {
      b.part({ name, section: '45x95', poly: [P(right, x0 + 45, s0, 0), P(right, x1, s0, 0), P(right, x1, s0, -95), P(right, x0 + 45, s0, -95)], n: dS(right), as: [1, 0, 0], length: x1 - x0 - 45 });
      for (const [xf, d] of /** @type {[number, number][]} */ ([[x0, 1], [x1 + 45, -1]])) b.screw({ pair: true, pos: P(right, xf, s0 + 22.5, -47.5), dir: [d, 0, 0], through: 45, receive: 95, insertion: 60, type: 'structuralScrew5', label: 'rafter–trimmer' });
    }
    // fixed head rail above the vent (hinge side)
    b.part({ name: 'Opening window head rail', section: '45x45', poly: [P(right, xa, sT - 48, 0), P(right, xb, sT - 48, 0), P(right, xb, sT - 3, 0), P(right, xa, sT - 3, 0)], n: nD(right), as: [1, 0, 0], length: xb - xa });
    for (const xc of [x0 + 22.5, x1 + 22.5]) b.screw({ pos: P(right, xc + (xc < (xa + xb) / 2 ? 8 : -8), sT - 25.5, 45), dir: nD(right).map((v) => -v), through: 45, receive: SD, insertion: 60, type: 'structuralScrew5', label: 'end rail–rafter' });
    b.screw({ pos: P(right, (xa + xb) / 2, sT - 14, 45), dir: nD(right).map((v) => -v), through: 45, receive: 95, insertion: 40, type: 'structuralScrew5', label: 'end rail–trimmer' });
  }
  for (const right of [false, true]) for (const k of windows[String(right)]) {
    if (sB + 200 > yr / ca) continue;
    const xa = xs[k] + 24.5, xb = xs[k + 1] + 20.5;
    // vent: sash 45 × 45 with multiwall sheet on it
    b.begin(`Opening window ${Math.round(xb - xa)} × ${Lv}`, 'frame 45 × 45 with polycarbonate sheet 16 mm, hinges on the head rail, opener on the bottom rail');
    b.part({ name: 'Sash stile', section: '45x45', poly: [P(right, xa, sT, 0), P(right, xa + 45, sT, 0), P(right, xa + 45, sB, 0), P(right, xa, sB, 0)], n: nD(right), as: dS(right), length: Lv });
    b.part({ name: 'Sash stile', section: '45x45', poly: [P(right, xb - 45, sT, 0), P(right, xb, sT, 0), P(right, xb, sB, 0), P(right, xb - 45, sB, 0)], n: nD(right), as: dS(right), length: Lv });
    for (const [name, s0] of [['Top sash rail', sT], ['Bottom sash rail', sB - 45]]) {
      b.part({ name, section: '45x45', poly: [P(right, xa + 45, s0, 0), P(right, xb - 45, s0, 0), P(right, xb - 45, s0 + 45, 0), P(right, xa + 45, s0 + 45, 0)], n: nD(right), as: [1, 0, 0], length: xb - xa - 90 });
      for (const [xf, d] of [[xa, 1], [xb, -1]]) b.screw({ pos: P(right, xf, s0 + 22.5, 22.5), dir: [d, 0, 0], through: 45, receive: 45, insertion: 35, type: 'structuralScrew5', label: 'sash stile–window rail (+ glue)' });
      b.glue(2);
    }
    b.cladding({ name: 'Multiwall sheet awning window', poly: [P(right, xa, sT, 45), P(right, xb, sT, 45), P(right, xb, sB + 10, 45), P(right, xa, sB + 10, 45)], n: nD(right), as: [1, 0, 0], t: SHEET, colour: '#d9ecf2', seeThrough: 0.35, kg: 0 });
    for (const xh of [xa + 120, xb - 120]) b.hardware({ id: 'windowHinge', count: 0.5, pos: P(right, xh, sT + 25, 45), n: nD(right), as: dS(right), hingeAxis: [1, 0, 0], pin: P(right, xh, sT - 1.5, 45), size: [90, 30, 2], label: 'window hinge', explanation: '1 pair; short leaf on the fixed head rail' });
    {
      const xm = (xa + xb) / 2, gr = '#8d9196';
      if (p.opener === 'automatic') b.cladding({ name: 'Opener: cylinder', poly: [P(right, xm - 160, sB - 45, -70), P(right, xm + 160, sB - 45, -70), P(right, xm + 160, sB - 45, -40), P(right, xm - 160, sB - 45, -40)], n: dS(right).map((v) => -v), as: [1, 0, 0], t: 30, colour: gr, kg: 0 });
      b.cladding({ name: 'Stay bar', poly: [P(right, xm + 140, sB - 62, -58), P(right, xm + 140, sB - 68, -52), P(right, xm + 140, sB - 52, 24), P(right, xm + 140, sB - 46, 18)], n: [1, 0, 0], as: dS(right), t: 8, colour: gr, kg: 0 });
    }
    if (p.opener === 'automatic') b.hardware({ id: 'windowOpener', pos: P(right, (xa + xb) / 2, sB - 45, 22.5), n: dS(right).map((v) => -v), as: [1, 0, 0], size: [120, 40, 30], label: 'automatic window opener', explanation: 'cylinder on the lower trimmer, arm on the window rail' });
    else b.hardware({ id: 'cabinHook', pos: P(right, (xa + xb) / 2, sB - 45, 22.5), n: dS(right).map((v) => -v), as: [1, 0, 0], size: [250, 20, 4], label: 'window stay (casement stay)', explanation: 'on the window rail, eye on the lower trimmer' });
    b.end();
  }
  c.nWindows = nWindows;
}

/** Multiwall sheet on roof and long walls, ridge profile and the sheet articles. */
export function sheathing(c) {
  const { b, L, B, H, ca, yr, Ztop, zt, nV, cs, windows, P, nD, sEave, sT, sB } = c;
  let m2 = 0;
  const sheet = (name, poly, n, as) => {
    b.cladding({ name, poly, n, as, t: SHEET, colour: '#d9ecf2', seeThrough: 0.35, kg: 0 });
    // area of a flat polygon
    let A2 = [0, 0, 0];
    for (let q = 0; q < poly.length; q++) { const u = poly[q], v = poly[(q + 1) % poly.length]; A2 = [A2[0] + u[1] * v[2] - u[2] * v[1], A2[1] + u[2] * v[0] - u[0] * v[2], A2[2] + u[0] * v[1] - u[1] * v[0]]; }
    m2 += Math.hypot(...A2) / 2 / 1e6;
  };
  for (const right of [false, true]) {
    for (let k = 0; k < nV; k++) {
      const xa = k === 0 ? -SHEET : cs[k] + 10, xb = k === nV - 1 ? L + SHEET : cs[k + 1] - 10;
      const pieces = windows[String(right)].has(k) && sB + 200 <= yr / ca ? [[0, sT - 48], [sB + 2, sEave]] : [[0, sEave]];
      for (const [s0, s1] of pieces) sheet('Multiwall sheet roof', [P(right, xa, s0, 0), P(right, xb, s0, 0), P(right, xb, s1, 0), P(right, xa, s1, 0)], nD(right), [1, 0, 0]);
    }
    // long wall
    const yW = right ? B : 0;
    for (let k = 0; k < nV; k++) {
      const xa = k === 0 ? -SHEET : cs[k] + 10, xb = k === nV - 1 ? L + SHEET : cs[k + 1] - 10;
      sheet('Multiwall sheet wall', [[xa, yW, 0], [xb, yW, 0], [xb, yW, zt(0)], [xa, yW, zt(0)]], [0, right ? 1 : -1, 0], [1, 0, 0]);
    }
  }
  // end gables (area; the faces themselves are above)
  const facadeM2 = 2 * (B * H + (B / 2) * (Ztop - H)) / 1e6;
  m2 += facadeM2;
  const profile = (2 * 2 * L + 4 * sEave + 2 * 2 * H) / 1000 + (2 * Math.max(0, Math.ceil(B / 1050) - 1) * H) / 1000;   // U-profiles for edges + H-profiles for gables
  b.cladding({ name: 'Ridge profile', poly: [[-SHEET, yr - 60, Ztop + SHEET], [L + SHEET, yr - 60, Ztop + SHEET], [L + SHEET, B - yr + 60, Ztop + SHEET], [-SHEET, B - yr + 60, Ztop + SHEET]], n: [0, 0, 1], as: [1, 0, 0], t: 6, colour: '#b9bdc1', kg: 0 });
  b.article('multiwall16', Math.ceil(m2 * 1.1), `${m2.toFixed(1)} m² roof, walls and gables + 10 % cutting waste (sheets 1000/1050 wide)`);
  b.article('channelProfile', Math.ceil(profile), 'U-profiles + anti-dust tape on the edges, H-profiles on the joints in the gables (roof and long walls: clamping battens)');
  b.article('ridgeProfile', Math.ceil(L / 1000 + 0.2), 'over the whole ridge');
  b.article('sheetScrew', Math.ceil((m2 * 6) / 100), '± 6 screws per m², pre-drill hole 2 mm larger (set out)');
  c.m2 = m2;
}

/**
 * Eaves rails: close the gap between wall and roof. Between the trusses on the top rail, outside flush with the wall, top under the
 * roof slope: the roof sheet rests on them and the wall sheet is fixed to them (no open gap).
 */
export function eavesRails(c) {
  const { p, b, B, H, S, SD, ta, zt, xs, nV, tieEvery, crossLeft } = c;
  const tieAt = (i) => i > 0 && i < xs.length - 1 && i % tieEvery === 0;
  for (const right of [false, true]) for (let k = 0; k < nV; k++) {
    const xa = xs[k] + 45 + (tieAt(k) && !crossLeft.has(k) ? 45 : 0), xb = xs[k + 1] - (crossLeft.has(k + 1) ? 45 : 0);
    if (xb - xa < 50) continue;
    const yv = right ? B : 0, nn = [0, right ? -1 : 1, 0];
    const zb = Math.max(H, zt(0) + 45 * ta - SD), h0 = zt(0) - zb, h1 = h0 + 45 * ta;
    b.part({ name: 'Eaves rail', section: S, poly: [[xa, yv, zb], [xb, yv, zb], [xb, yv, zb + h0], [xa, yv, zb + h0]], n: nn, as: [1, 0, 0], length: xb - xa, rip: h1 < SD - 0.5 ? Math.ceil(h1) : undefined, ripCuts: h1 < SD - 0.5 ? 1 : 0, translate: [[0, 0, 0], [0, 0, 0], [0, 0, 45 * ta], [0, 0, 45 * ta]], remark: `top ${p.roofPitch}° angled (under the roof sheet)` });
    // at an angle from the inside face: the end grain lies against a rafter or a tie, and the next bay is closed by its own rail
    const ym = right ? B - 45 : 45, zm = zb + h0 / 2, sg = right ? 1 : -1;
    for (const dz of [-h0 / 4, h0 / 4]) for (const [x, d] of [[xa + 30, -1], [xb - 30, 1]]) {
      b.screw({ pos: [x, ym, zm + dz], dir: norm([d, 0.6 * sg, 0]), through: 35, receive: 45, insertion: 40, type: 'structuralScrew5', label: 'eaves rail–rafter (angled)' });
    }
  }
}

/**
 * Clamping laths on the seams: on every middle truss and stud a spacer (as thick as the sheet) between the sheet edges, clamping
 * lath over it with EPDM tape below; screwed through both into the rafter/stud. Edges: U-profile.
 */
export function clampLaths(c) {
  const { b, B, SD, ca, yr, zt, nV, cs, KL, KLT, windows, P, dS, nD, sEave, sT, sB } = c;
  let clampM = 0;
  const windowS = [sT - 48, sB + 2];
  for (const right of [false, true]) for (let i = 1; i < nV; i++) {
    const c2 = cs[i];
    const left = windows[String(right)].has(i - 1), rightR = windows[String(right)].has(i);
    const limits = (left || rightR) && sB + 200 <= yr / ca ? [[60, windowS[1], true], [windowS[1], sEave, false]] : [[60, sEave, false]];
    for (const [s0, s1, inWindow] of limits) {
      const lo = inWindow && left ? c2 - 2.5 : null, hi = inWindow && rightR ? c2 + 2.5 : null;
      const tl0 = Math.max(c2 - 10, lo ?? -Infinity), tl1 = Math.min(c2 + 10, hi ?? Infinity);
      const kl0 = Math.max(c2 - 22.5, lo ?? -Infinity), kl1 = Math.min(c2 + 22.5, hi ?? Infinity);
      if (kl1 - kl0 < 12) continue;
      if (tl1 - tl0 >= 8) b.part({ name: 'Spacer batten', section: KL.between, poly: [P(right, tl0, s0, 0), P(right, tl1, s0, 0), P(right, tl1, s1, 0), P(right, tl0, s1, 0)], n: nD(right), as: dS(right), length: s1 - s0, rip: Math.round(tl1 - tl0), ripCuts: 1 });
      b.part({ name: 'Clamping batten', section: KL.lath, poly: [P(right, kl0, s0, KL.tt), P(right, kl1, s0, KL.tt), P(right, kl1, s1, KL.tt), P(right, kl0, s1, KL.tt)], n: nD(right), as: dS(right), length: s1 - s0, rip: kl1 - kl0 < 44.5 ? Math.round(kl1 - kl0) : undefined, ripCuts: kl1 - kl0 < 44.5 ? 1 : 0, remark: 'EPDM strip underneath; top rounded' });
      clampM += (s1 - s0) / 1000;
      const sMax = Math.min(s1 - 25, yr / ca - 40), sMin = s0 + 25;
      if (sMax <= sMin) continue;
      const n = Math.max(1, Math.ceil((sMax - sMin) / 450));
      const xm = (Math.max(tl0, kl0) + Math.min(tl1, kl1)) / 2;
      for (let j = 0; j <= n; j++) b.screw({ pos: P(right, xm, sMin + (j * (sMax - sMin)) / n, KL.tt + KLT), dir: nD(right).map((v) => -v), through: KLT + KL.tt, receive: SD, insertion: 45, type: kskr(KLT + KL.tt + 45), label: 'clamping batten + spacer batten–rafter' });
    }
  }
  for (const right of [false, true]) for (let i = 1; i < nV; i++) {
    const c2 = cs[i], sg = right ? 1 : -1, y0 = right ? B : 0, top = zt(-(KL.tt + KLT)) - 2;   // up to the roof sheet
    b.block({ name: 'Spacer batten', section: KL.between, rip: 20, ripCuts: 1, min: [c2 - 10, y0, 0], max: [c2 + 10, y0 + sg * KL.tt, top] });
    b.block({ name: 'Clamping batten', section: KL.lath, min: [c2 - 22.5, y0 + sg * KL.tt, 0], max: [c2 + 22.5, y0 + sg * (KL.tt + KLT), top], remark: 'EPDM strip underneath' });
    clampM += top / 1000;   // the top screw stays below the long screw of the rafter
    for (let z = 150; z < top - 100; z += 450) b.screw({ pos: [c2, y0 + sg * (KL.tt + KLT), z > c.H - 95 ? c.H - 95 : z], dir: [0, -sg, 0], through: KLT + KL.tt, receive: SD, insertion: 45, type: kskr(KLT + KL.tt + 45), label: 'clamping batten + spacer batten–stud' });
  }
  b.article('sealStrip', Math.ceil((clampM * 2) / 6), `EPDM strip under the clamping battens (2 strips, ${clampM.toFixed(1)} m slat)`);
}
