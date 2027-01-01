// Tree house on its own posts: a platform with a barrier and a small hut, beside a tree or round its trunk. The tree carries nothing
// and has room to grow. Barrier, openings and ladder follow EN 71-8 (as read for the climbing tower): openings < 89 or > 230 mm.
// Set-out: porch in front (−y) with the ladder in the middle, hut behind it; every post is bolted to a rim in both directions.
import { axes } from '../../blocks/basis.js';
import { fits, kskr } from '../../blocks/beam.js';
import { distributeBoards } from '../../blocks/distribute.js';
import { groundPost, postConcrete } from '../../blocks/groundPost.js';
import { finishParameter, fixMatParameter, number, snowParameter, WIND_QP, windParameter } from '../../blocks/parameters.js';
import { reportPermit } from '../../blocks/permit.js';
import { barrierBoards, ladder, LADDER, ladderHeight, uprights } from '../../blocks/playPlatform.js';
import { inBoards, shellDoor, shellGables, shellRoof, shellWalls } from '../../blocks/smallShell.js';
import { studs } from '../../blocks/smallWall.js';
import { rad } from '../../core/geo.js';
import { rafterLoad, uplift } from '../../core/loads.js';

const PW = 95, S = 45, RH = 145, DT = 28, JW = 70, RAIL = 70, TB = 20, DG = 900, SIDE_KNEE = 250, CROSS_KNEE = 400;
/** PLAY: 200 kg/m² of children (EN 1991-1-1 category A) and the deck, in N/mm². GROW, STRIP: air round the trunk at every side (growth and swaying), and the least free floor in front of and behind the opening. */
const PLAY = 2.35e-3, GROW = 150, STRIP = 235;

export default {
  id: 'treeHouse', name: 'Tree house on posts', sv: 'Trädkoja på stolpar', category: 'Play', outside: true,
  description: 'Play hut on a platform with a barrier and a ladder, beside a tree or with the trunk growing through the porch. It stands on posts in concrete, so the tree carries nothing.',
  parameters: [
    { id: 'tree', label: 'Tree', group: 'Layout', type: 'choice', defaultValue: 'through', options: [{ value: 'through', label: 'grows through the porch' }, { value: 'beside', label: 'stands beside the porch' }] },
    number('trunk', 'Diameter of the trunk', 150, 400, 300, { step: 10, hint: 'measured at the height of the platform' }),
    number('platform', 'Height of the platform', 900, 1500, 1200, { step: 50, hint: 'no higher than 1.5 m: a fall from more needs a deeper soft surface than a garden usually has' }),
    number('width', 'Width', 2000, 2600, 2200, { step: 50 }),
    number('porch', 'Depth of the porch', 1200, 1400, 1300, { step: 50 }),
    number('hutDepth', 'Depth of the hut', 1350, 1600, 1400, { step: 50 }),
    number('barrier', 'Height of the barrier', 900, 1100, 1000, { step: 10 }),
    number('frontHeight', 'Height of the hut at the front (inside)', 1350, 1700, 1500, { step: 10 }),
    { id: 'pitch', label: 'Roof pitch', group: 'Dimensions', type: 'number', unit: '°', min: 8, max: 16, step: 1, defaultValue: 12 },
    { id: 'door', label: 'Door', group: 'Layout', type: 'tick', defaultValue: true },
    snowParameter(), windParameter({ sheltered: true }),
    fixMatParameter('hotDipGalvanised'), finishParameter('woodOil'),
  ],
  groups: () => ['pressureTreated', 'deckingBoards', 'structural', 'panel', 'planed'],
  build(p, b) {
    const through = p.tree === 'through', hole = through ? Math.ceil((p.trunk + 2 * GROW) / 10) * 10 : 0;
    const needW = 2 * (hole + 2 * S + LADDER / 2 + JW + TB), needP = hole + 2 * (STRIP + S), W = through ? Math.max(p.width, needW) : p.width, porch = through ? Math.max(p.porch, needP) : p.porch;
    if (W > p.width) b.adjusted(`Width increased to ${W} mm: the ladder needs free floor beside the trunk.`);
    if (porch > p.porch) b.adjusted(`Porch made ${porch} mm deep: free floor in front of and behind the opening for the trunk.`);
    const X = W / 2 - TB, Y = p.hutDepth / 2 - TB, H = ladderHeight(p.platform), zr = H - DT - RH, yF = -Y - TB - porch;
    if (H !== p.platform) b.adjusted(`Platform ${p.platform} → ${H} mm high: then no head gets stuck between the rungs of the ladder and no step is higher than 310 mm.`);
    const ta = Math.tan(rad(p.pitch)), ca = Math.cos(rad(p.pitch)), ZF = H + p.frontHeight, zR = (y) => ZF - (y + Y) * ta;
    const xs = studs(-X, X, 600), sp = (xs[1] - xs[0]) / 1000, q = rafterLoad({ sk: +p.snow, pitch: p.pitch, g: 0.35, spacing: sp });
    const k = {
      p, b, W, porch, X, Y, Hp: H, zr, yF, zB: H + p.barrier, pitch: p.pitch, ta, ca, zF: H, ZF, ZR: zR(Y - S), zR, xs, sp, q, hS: [95, 120, 145].find((h) => fits(h, S, 2 * Y, (q * ca * ca) / 1.5)) ?? 145, zb: zr, zbF: H + 3, under: DT + 60, frameFloor: 0, extraAt: [2 - X + S, X - 2 * S - 2],
      hole: through ? { w: hole, x0: X - S - hole, x1: X - S, y0: yF + (porch - hole) / 2, y1: yF + (porch + hole) / 2 } : null,
      sides: {
        front: axes(b, { o: [0, yF, 0], u: [1, 0, 0], v: [0, -1, 0] }),
        left: axes(b, { o: [-X, 0, 0], u: [0, 1, 0], v: [-1, 0, 0] }), right: axes(b, { o: [X, 0, 0], u: [0, 1, 0], v: [1, 0, 0] }),
      },
    };
    // a seventh and eighth post in the middle when the rims under the walls of the hut would bend too much
    const roof = (0.8 * +p.snow + 0.35) * 1e-3, line = (depth, floor) => roof * depth + 0.25 + PLAY * floor, stress = (ql, w) => (0.156 * ql * (2 * (X - S)) ** 2) / ((w * RH * RH) / 6);
    k.loads = { front: line(Y + 280, 560), rear: line(Y + 180, 200) };
    k.mid = stress(k.loads.front, 2 * S) > 7.6 || stress(k.loads.rear, S) > 7.6;
    posts(k); platform(k); deck(k); knees(k);
    frontBarrier(k); sideBarriers(k); if (k.hole) treeGuard(k); ladder(k, k.sides.front);
    const dh = Math.min(1250, p.frontHeight - S - RAIL - 25), D = { u0: -X + 235, u1: -X + 835, z0: H, z1: H + dh, door: true }, rear = k.ZR - S - RAIL - 10;
    shellWalls(k, { front: D, rear: { u0: -315, u1: 315, z0: rear - 430, z1: rear, window: true } });
    anchorWalls(k, D); shellRoof(k, { front: 200 }); shellGables(k); if (p.door) door(k, D);
    trunk(k); report(k); texts(k); sizes(k);
  },
};

/** Posts in concrete: front ones up to the barrier, the others up to the underside of the deck. */
function posts(k) {
  const { b, X, Y, yF, zB, Hp } = k;
  k.rows = [[yF - PW, 'front'], [-Y + 2 * S, 'hut'], [Y - S - PW, 'rear']];
  b.begin('Posts and rims', 'posts in concrete, rims bolted to them in both directions');
  for (const [y0, row] of k.rows) for (const s of [-1, 1]) groundPost(b, { x: s * (X - S - PW / 2), y0, top: row === 'front' ? zB + 50 : Hp - DT, dg: DG, r: 150, name: 'Post', chamfer: row === 'front' ? [{ direction: [s, 0, 1], size: 15 }, { direction: [0, -1, 1], size: 15 }] : undefined, remark: `${DG} mm in the ground${row === 'front' ? '; top bevelled' : ''}` });
  if (k.mid) for (const [y0, row] of k.rows.slice(1)) {
    groundPost(b, { x: 0, y0: Number(y0), top: Hp - DT, dg: DG, r: 150, name: 'Post', remark: `${DG} mm in the ground` });
    for (const z of [52, 91]) b.bolt({ pos: row === 'hut' ? [0, y0 + PW, k.zr + z] : [0, y0, k.zr + z], dir: [0, row === 'hut' ? -1 : 1, 0], clamp: row === 'hut' ? PW + 2 * S : PW + S, d: 10, label: 'post–rim' });
  }
}

/** Rims, the double joist under the front of the hut, joists between them and the header at the trunk. */
function platform(k) {
  const { b, X, Y, yF, zr, hole, rows } = k, xi = X - S, z1 = zr + RH;
  for (const s of [-1, 1]) b.block({ name: 'Side rim', section: `45x${RH}`, min: [s > 0 ? xi : -X, yF - PW, zr], max: [s > 0 ? X : -xi, Y, z1] });
  const a1 = -Y + 645, a2 = Y - 313, mid = (a1 + S + a2 - S) / 2;
  /** @type {[string, number, number, number][]} */
  const list = [['Rim', yF, -xi, xi], ['Rim', -Y, -xi, xi], ['Joist', -Y + S, -xi, xi], ['Joist', a1, -xi, xi], ['Joist', a2, -xi, xi], ['Rim', Y - S, -xi, xi]];
  if (a2 - a1 - S > 560) list.push(['Joist', mid, -xi, xi]);
  if (hole) list.push(['Joist', hole.y0 - S, -xi, xi], ['Joist', hole.y1, -xi, xi], ['Joist', (hole.y0 + hole.y1 - S) / 2, -xi, hole.x0 - S]);
  else { const n = Math.ceil((-Y - yF - S) / 560); for (let i = 1; i < n; i++) list.push(['Joist', yF + (i * (-Y - yF)) / n, -xi, xi]); }
  k.joists = list.map(([, y, x0, x1]) => ({ y, x0, x1 }));
  for (const [name, y, x0, x1] of list) b.block({ name, section: `45x${RH}`, min: [x0, y, zr], max: [x1, y + S, z1] });
  for (const { y, x0, x1 } of k.joists) for (const [x, d, end] of [[-X, 1, x0], [X, -1, x1]]) {
    if (Math.abs(end) < xi - 1) continue;                                   // ends at the header
    for (const [i, z] of [32, 72, 112].entries()) b.screw({ pos: [x, y + S / 2 + (i % 2 ? 8 : -8), zr + z], dir: [d, 0, 0], through: S, receive: 500, insertion: 75, type: 'structuralScrew6', label: 'rim–joist' });
  }
  if (hole) {
    b.block({ name: 'Header at the trunk', section: `45x${RH}`, min: [hole.x0 - S, hole.y0, zr], max: [hole.x0, hole.y1, z1] });
    const xh = hole.x0 - S / 2, yc = (hole.y0 + hole.y1) / 2;
    for (const [i, z] of [32, 72, 112].entries()) {
      const d = i % 2 ? 8 : -8;
      for (const [y, s] of [[hole.y0 - S, 1], [hole.y1 + S, -1]]) b.screw({ pos: [xh + d, y, zr + z], dir: [0, s, 0], through: S, receive: 500, insertion: 75, type: 'structuralScrew6', label: 'joist–header' });
      b.screw({ pos: [hole.x0, yc + d, zr + z], dir: [-1, 0, 0], through: S, receive: 500, insertion: 75, type: 'structuralScrew6', label: 'header–joist' });
    }
  }
  for (const [y0, row] of rows) for (const s of [-1, 1]) {
    const x = s * (xi - PW / 2), clamp = row === 'hut' ? PW + 2 * S : PW + S;
    for (const z of [32, 72]) b.bolt({ pos: [s * (xi - PW), y0 + PW / 2, zr + z], dir: [s, 0, 0], clamp: PW + S, d: 10, label: 'post–side rim (head recessed under the boards)' });
    for (const z of [52, 91]) b.bolt({ pos: row === 'hut' ? [x, y0 + PW, zr + z] : [x, y0, zr + z], dir: [0, row === 'hut' ? -1 : 1, 0], clamp, d: 10, label: 'post–rim' });
  }
  b.end();
}

/** Deck boards from front to rear, also the floor of the hut; interrupted at the trunk. */
function deck(k) {
  const { b, X, Y, yF, Hp, hole, joists } = k;
  b.begin('Deck', 'boards with 5 mm gaps, also the floor of the hut');
  const lay = (x0, x1, runs) => {
    for (const q of distributeBoards(x0, x1, 120, 5, 90)) for (const [y0, y1] of runs) {
      b.block({ name: 'Deck board', section: '28x120', min: [q.a0, y0, Hp - DT], max: [q.a1, y1, Hp], rip: q.rip, ripCuts: q.rip ? 1 : 0, remark: 'round over the edges at the openings' });
      const c = (q.a0 + q.a1) / 2;
      for (const j of joists) {
        if (j.y < y0 - 1 || j.y + S > y1 + 1 || j.y === -Y + S) continue;         // the double joist: screws in the front one
        // an edge board also bears on the side rim: keep both screws in the joist
        const lo = Math.max(q.a0, j.x0) + 14, hi = Math.min(q.a1, j.x1) - 14;
        if (hi < lo && Math.abs(c) < X - S) continue;
        if (hi < lo) for (const d of [-10, 10]) b.screw({ pos: [Math.sign(c) * (X - S / 2), j.y + S / 2 + d, Hp], dir: [0, 0, -1], through: DT, receive: RH, insertion: 32, type: 'deckScrew', label: 'deck board–rim' });
        else for (const x of [lo, hi]) b.screw({ pos: [x, j.y + S / 2, Hp], dir: [0, 0, -1], through: DT, receive: RH, insertion: 32, type: 'deckScrew', label: 'deck board–joist' });
      }
    }
  };
  if (hole) { lay(-X, hole.x0, [[yF, Y]]); lay(hole.x0 + 5, X, [[yF, hole.y0], [hole.y1, Y]]); } else lay(-X, X, [[yF, Y]]);
  b.end();
}

/** Knee brace at 45° beside a rim: plumb cut against the post, upper end flat against the inside of the rim with one bolt M12. */
function kneeBeside(b, A, { zr, drop, clamp }) {
  const h = 95 / Math.SQRT2, zc = zr - drop, T = zr + 135, u = T - zc;
  A.part('Knee brace', '45x95', [[0, zc - h], [u + h, T], [u - h, T], [0, zc + h]].map(([a, z]) => [a, 0, z]), [0, 1, 0], [Math.SQRT1_2, 0, Math.SQRT1_2], { angleA: 45, angleB: 45, remark: 'plumb cut on the post, level cut at the top' });
  b.bolt({ pos: A.p(zr + 64 - zc, S, zr + 64), dir: A.d(0, -1, 0), clamp, d: 12, label: 'knee brace–rim' });
  for (const [i, a] of [42, 82].entries()) A.screw([a, i ? 28 : 17, zc - h + a], [-1, 0, 0], { through: a, receive: PW, insertion: 55, type: 'structuralScrew6', label: 'knee brace–post' });
}

/** Knee braces: along both sides under the hut, and across at the front and the rear of the hut. */
function knees(k) {
  const { b, X, Y, zr } = k, xi = X - S, cross = Math.min(CROSS_KNEE, zr - 250);
  b.begin('Knee braces', '45 × 95 at 45°, between post and rim in both directions');
  for (const s of [-1, 1]) {
    // axes: u away from the post, v away from the rim
    kneeBeside(b, axes(b, { o: [s * xi, -Y + 2 * S + PW, 0], u: [0, 1, 0], v: [-s, 0, 0] }), { zr, drop: SIDE_KNEE, clamp: 2 * S });
    kneeBeside(b, axes(b, { o: [s * xi, Y - S - PW, 0], u: [0, -1, 0], v: [-s, 0, 0] }), { zr, drop: SIDE_KNEE, clamp: 2 * S });
    kneeBeside(b, axes(b, { o: [s * (xi - PW), -Y + 2 * S, 0], u: [-s, 0, 0], v: [0, 1, 0] }), { zr, drop: cross, clamp: 3 * S });
    kneeBeside(b, axes(b, { o: [s * (xi - PW), Y - S, 0], u: [-s, 0, 0], v: [0, -1, 0] }), { zr, drop: cross, clamp: 2 * S });
  }
  b.end();
}

/** Rail of a barrier (inside), screwed from the inside into the posts at u = c (width w, depth receive). */
function rail(A, u0, u1, zB, at) {
  A.block('Barrier rail', '45x70', [u0, -S, zB - RAIL], [u1, 0, zB], { remark: 'round over the edges' });
  for (const [c, w, receive] of at) for (const [e, z] of [[-1, 20], [1, 50]]) A.screw([c + e * w, -S, zB - RAIL + z], [0, 1, 0], { through: S, receive, insertion: receive > S ? 45 : 35, type: 'structuralScrew5', label: 'barrier rail–post (from inside)' });
}

/** Notes the largest gap between the boards for the report. */
const gaps = (k, us, a, e) => { for (let i = 0; i <= us.length; i++) k.gap = Math.max(k.gap ?? 0, (i < us.length ? us[i][0] : e) - (i ? us[i - 1][0] + us[i - 1][1] : a)); return us; };

/** Front: the ladder in the middle between two grab posts, closed on both sides. */
function frontBarrier(k) {
  const { b, X, zr, zB, Hp } = k, A = k.sides.front, w = LADDER, xi = X - S, xp = xi - PW;
  b.begin('Barrier at the ladder', 'rail inside, upright boards outside, screwed from inside');
  for (const s of [-1, 1]) {
    const jamb = s * (w + JW) / 2;
    rail(A, Math.min(s * w / 2, s * xi), Math.max(s * w / 2, s * xi), zB, [[s * (xi - PW / 2), 26, PW], [jamb, 20, S]]);
    A.block('Grab post', '45x70', [jamb - JW / 2, 0, Hp - 330], [jamb + JW / 2, S, zB + 50], { chamfer: { direction: A.d(0, 1, 1), size: 15 }, remark: 'round over all edges' });
    for (const z of [25, 85]) b.bolt({ pos: A.p(jamb, S, zr + z), dir: A.d(0, -1, 0), clamp: 2 * S, d: 10, label: 'grab post–rim' });
    const [a, e] = s < 0 ? [-xp, -w / 2 - JW] : [w / 2 + JW, xp];
    barrierBoards(A, { us: gaps(k, uprights(a, e), a, e), zr, zB, lim: [-xi + 10, xi - 10] });
    for (const [e2, z] of [[-18, 40], [18, 105]]) A.screw([jamb + e2, -DT, zr - 145 + z], [0, 1, 0], { through: DT, receive: S, insertion: 40, type: 'deckScrew', label: 'closing board–grab post (from inside)' });
  }
  A.block('Closing board', '28x145', [-w / 2 - JW, -DT, zr - 145], [w / 2 + JW, 0, zr], { remark: 'closes the gap between the top rung and the rim: no opening where a head sticks' });
  b.end();
}

/** Left and right side of the porch: rail from the front post to a stile against the hut. */
function sideBarriers(k) {
  const { b, X, Y, yF, zr, zB, Hp, joists, hole } = k, yh = -Y - TB, xi = X - S;
  for (const [s, A] of /** @type {[number, any][]} */ ([[-1, k.sides.left], [1, k.sides.right]])) {
    b.begin('Barrier at the side', 'rail inside, upright boards outside, screwed from inside');
    rail(A, yF - PW, yh, zB, []);
    // no board in front of the post: these two go in from outside
    for (const [y, z] of [[yF - 70, 20], [yF - 25, 50]]) b.screw({ pos: [s * X, y, zB - RAIL + z], dir: [-s, 0, 0], through: S, receive: PW, insertion: 55, type: 'structuralScrew5', label: 'barrier rail–front post' });
    b.block({ name: 'Stile at the hut', section: '45x70', min: [Math.min(s * xi, s * (xi - JW)), yh - S, Hp], max: [Math.max(s * xi, s * (xi - JW)), yh, zB], remark: 'round over the edges' });
    for (let i = 0; i < 4; i++) b.screw({ pos: [s * (X - 2 * S - 2 + S / 2), -Y + S, Hp + 130 + (i * (zB - Hp - 260)) / 3], dir: [0, -1, 0], through: S + TB, receive: S, insertion: 35, type: kskr(100), label: 'hut–stile (from inside)' });
    for (const z of [20, 50]) b.screw({ pos: [s * (xi - JW), yh - S / 2 + (z > 30 ? 8 : -8), zB - RAIL + z], dir: [s, 0, 0], through: JW, receive: S, insertion: 35, type: kskr(105), label: 'stile–barrier rail (from inside)' });
    const taken = joists.filter((j) => j.y < -Y && (s < 0 || !hole || j.x1 > hole.x0)).map((j) => j.y + S / 2);
    barrierBoards(A, { us: gaps(k, uprights(yF, yh), yF, yh), zr, zB, lim: [yF + S + 10, yh - S - 10], taken });
    b.end();
  }
}

/** Closed barrier on the three porch sides of the opening for the trunk, with two posts in its corners. */
function treeGuard(k) {
  const { b, X, zr, zB, hole: o } = k, P = '95x95';
  b.begin('Barrier round the trunk', 'three sides, boards on the side of the trunk');
  for (const s of [-1, 1]) {
    const y = s < 0 ? o.y0 : o.y1 - PW, A = axes(b, { o: [0, s < 0 ? o.y0 : o.y1, 0], u: [1, 0, 0], v: [0, -s, 0] });
    b.block({ name: 'Guard post', section: P, min: [o.x0, y, zr], max: [o.x0 + PW, y + PW, zB], remark: 'round over the top' });
    b.bolt({ pos: A.p(o.x0 + PW / 2, PW, zr + 40), dir: A.d(0, -1, 0), clamp: PW + S, d: 10, label: 'guard post–joist' });
    b.bolt({ pos: A.p(o.x0 + PW / 2, PW, zr + 115), dir: A.d(0, -1, 0), clamp: PW + S, d: 10, label: 'guard post–joist' });
    b.bolt({ pos: [o.x0 + PW, y + PW / 2, zr + 92], dir: [-1, 0, 0], clamp: PW + S, d: 10, label: 'guard post–header' });
    rail(A, o.x0 - S, X - S, zB, [[o.x0 + PW / 2, 26, PW]]);
    for (const [e, z] of [[-8, 20], [8, 50]]) b.screw({ pos: [X, A.p(0, -S / 2, 0)[1] + e, zB - RAIL + z], dir: [-1, 0, 0], through: S, receive: 500, insertion: 75, type: 'structuralScrew6', label: 'barrier rail–side rail' });
    barrierBoards(A, { us: gaps(k, uprights(o.x0 + PW, X - S), o.x0 + PW, X - S), zr, zB, lim: [o.x0, X - S - 12] });
  }
  const A = axes(b, { o: [o.x0, 0, 0], u: [0, 1, 0], v: [1, 0, 0] }), a = o.y0 + PW, e = o.y1 - PW;
  rail(A, o.y0, o.y1, zB, [[o.y0 + PW / 2, 26, PW], [o.y1 - PW / 2, 26, PW]]);
  barrierBoards(A, { us: gaps(k, uprights(a, e), a, e), zr, zB, lim: [a, e], taken: [(o.y0 + o.y1) / 2] });
  b.end();
}

/** Bottom rails of front and rear: through the middle of a deck board into the joist or rim below, clear of the studs. */
function anchorWalls(k, D) {
  const { b, X, Y, Hp } = k, W = axes(b, {});
  const near = (name, y) => b.parts.filter((d) => d.name === name).map((d) => [W.extent(d, 'u'), W.extent(d, 'v')]).filter(([, v]) => v[0] <= y && v[1] >= y).map(([u]) => u);
  for (const [y, face] of [[-Y + S / 2, -Y], [Y - S / 2, Y]]) {
    const posts = [-1, 0, 1].map((s) => s * (X - S - PW / 2)).map((x) => [x - 2, x + 2]);          // the bolts of the posts in the rim below
    const taken = [...near('Stud', y), ...posts], boards = near('Deck board', y);
    let last = -Infinity;
    for (const [a, c] of boards.sort((p, q) => p[0] - q[0])) {
      const x = [0, 12, -12, 24, -24].map((d) => (a + c) / 2 + d).find((u) => u > a + 26 && u < c - 26 && Math.abs(u) < X - 60 && taken.every(([p, q]) => u < p - 12 || u > q + 12) && !(face < 0 && u > D.u0 - 30 && u < D.u1 + 30));
      if (x === undefined || x - last < 200) continue;
      b.screw({ pos: [x, y, Hp + S], dir: [0, 0, -1], through: S + DT, receive: RH, insertion: 60, type: kskr(133), label: 'bottom rail–deck and joist' });
      last = x;
    }
  }
}

/** Boarded leaf that opens onto the porch. */
function door(k, D0) {
  const { b, zF } = k, A = k.AF, D = shellDoor(b, A, inBoards(D0), 'opens onto the porch; handle on both sides, magnet instead of a lock', 'Door', 'door on the casing', { side: 12, below: 12 });
  b.hardware({ id: 'pullHandle', pos: A.p(D.u1 - 47, D.yF, zF + 650), n: A.d(0, -1, 0), as: A.d(0, 0, 1), size: [150, 30, 30], label: 'door handle' });
  b.hardware({ id: 'pullHandle', pos: A.p(D.u1 - 110, 0, zF + 560), n: A.d(0, 1, 0), as: A.d(0, 0, 1), size: [150, 30, 30], label: 'door handle (inside)' });
  b.hardware({ id: 'magnetCatch', pos: A.p(D0.u1, 12, zF + 760), n: A.d(-1, 0, 0), as: A.d(0, 0, 1), size: [45, 14, 13], label: 'magnetic catch', explanation: 'on the stud, strike plate on the back of the door' });
  b.end();
}

/** The tree itself (shown only). */
function trunk(k) {
  const { b, p, X, yF, Y, ZF, hole } = k, r = p.trunk / 2, x = hole ? (hole.x0 + hole.x1) / 2 : X + 22 + GROW + r, y = (yF - Y - TB) / 2;
  const poly = Array.from({ length: 16 }, (_, i) => [x + r * Math.cos((i * Math.PI) / 8), y + r * Math.sin((i * Math.PI) / 8), 0]);
  b.cladding({ name: 'Tree (existing)', poly, n: [0, 0, 1], as: [1, 0, 0], t: ZF + 700, colour: '#7a5f45' });
}

function report(k) {
  const { b, p, X, Y, Hp, yF, hS, q, ca, joists, porch, ZF, ZR, R } = k, L = 2 * (X - S), A = (2 * X * (Y - yF)) / 1e6;
  b.bending({ name: 'Rafter (roof + snow)', L: (2 * Y - 2 * S) / ca, t: hS, w: S, P: ((0.625 * q * ca * ca) / 1.5) * ((2 * Y - 2 * S) / ca), grade: 'C24', duration: 'medium', serviceClass: 2, consequence: 'high' });
  // 0.625 × q × L is the point load that gives the deflection of a uniform load (as everywhere in the configurator)
  const Lm = k.mid ? L / 2 : L;
  b.bending({ name: 'Double joist under the front of the hut (roof, snow and 200 kg/m² on the platform)', L: Lm, t: RH, w: 2 * S, P: 0.625 * k.loads.front * Lm, duration: 'medium', consequence: 'high' });
  b.bending({ name: 'Rim under the rear of the hut (roof, snow and 200 kg/m² on the platform)', L: Lm, t: RH, w: S, P: 0.625 * k.loads.rear * Lm, duration: 'medium', consequence: 'high' });
  b.bending({ name: 'Joist (200 kg/m² on the platform)', L, t: RH, w: S, P: 0.625 * PLAY * 560 * L, duration: 'medium', consequence: 'high' });
  const y = joists.map((j) => j.y).sort((a, c) => a - c), span = Math.max(...y.slice(1).map((v, i) => v - y[i] - S));
  b.bending({ name: 'Deck board (jump of 80 kg)', L: span, t: DT, w: 120, P: 1000, duration: 'instantaneous' });
  b.bending({ name: 'Barrier rail (adult of 100 kg leaning on it)', L: porch - S, t: S, w: RAIL, P: 500, duration: 'short' });
  b.bending({ name: 'Rung (adult of 100 kg)', L: LADDER - 2 * S, t: S, w: S, P: 1000 });
  b.bending({ name: 'Posts (four children swaying, 500 N each)', L: k.zr - SIDE_KNEE, t: PW, w: PW, n: 6, P: 2000, kind: 'cantilever', duration: 'instantaneous', consequence: 'high' });
  // wind on the side of the hut (the deepest face) and on the barrier, against own weight (0.55 kN/m² of floor, hut included) and concrete
  const qp = WIND_QP[p.wind], own = 0.75 * A, conc = 6 * 0.9 * 24 * (Math.PI * 0.15 ** 2), hm = (ZF + ZR) / 2 - Hp + 300;
  const F = 1.3 * qp * (((2 * Y + 40) * hm + porch * p.barrier) / 1e6), M = F * ((Hp + hm / 2) / 1000), lever = (L - PW) / 1000;
  // grip of firm ground on the concrete: 5 kPa on the skin, divided by 1.5
  const grip = (5 * Math.PI * 0.3 * 0.8) / 1.5, lift = uplift({ qp, cp: 1.3, area: (4 * X * (Y + 200)) / 1e6, g: 0 }), up = (1.5 * M) / lever + lift / 2 - 0.9 * ((own + conc) / 2) - 3 * grip;
  if (up > 0) b.message('warning', 'Wind: the posts on the windward side can lift. Dig the footings deeper or choose a more sheltered place.');
  const N = ((0.8 * +p.snow * 4 * X * (Y + 200)) / 1e6 * 1.5 + 1.5 * 2 * A + 1.2 * own) / 6 * 1.4, kPa = N / (Math.PI * 0.15 ** 2);
  b.infoLine('Pressure under the footings', `± ${Math.round(kPa / 10) * 10} kPa with snow and children (firm ground carries 150–200)`);
  postConcrete(b, k.mid ? 8 : 6, { dg: DG, r: 150 });
  b.article('pavingSlab', 2, 'under the feet of the ladder, 300 mm below the bark or sand');
  k.top = R.zMax;
  reportPermit(b, { m2: (2 * (X + TB) * (2 * Y + 2 * TB)) / 1e6, ridge: k.top });
}

function texts(k) {
  const { b, p, X, Y, yF, Hp, zr, porch, W, hole } = k;
  b.infoLine('Outside dimension (L × D × H)', `${W} × ${Math.round(Y + TB - yF + PW)} × ${Math.round(k.top)} mm`);
  b.infoLine('Platform', `${2 * X} × ${Math.round(Y - yF)} mm at ${Hp} mm; porch ${porch} mm deep; barrier ${p.barrier} mm`);
  b.infoLine('Openings in the barrier', `${Math.round(k.gap)} mm between the boards (less than 89)`);
  b.infoLine('Ladder', `${k.nR} rungs, ${Math.round(k.rung)} mm apart (at most 310), ${Math.round(k.rung - S)} mm clear (more than 230)`);
  if (hole) b.infoLine('Opening for the trunk', `${hole.w} × ${hole.w} mm: ${GROW} mm of air on every side, enough for ${Math.round((GROW - 60) / 4)} to ${Math.round((GROW - 60) / 2)} years of growth`);
  b.message('info', 'The tree carries nothing: no screws, bolts or chains in it, so it stays healthy and its swaying does not reach the hut. Dig the footings by hand at least 500 mm from the trunk and move a post when you meet a root thicker than 50 mm.');
  b.message('info', 'Let an arborist look at the tree first: no dead branches above the hut, no rot at the foot.');
  if (hole) b.message('info', 'Measure the trunk every spring. When less than 60 mm of air is left, move the header and the barrier round the trunk outwards.');
  b.message('info', `Ground: children can fall from ${Hp} mm and more. Lay 300 mm of loose bark or sand at least 2 m round the platform and rake it level often. Grass is only enough for falls up to ± 1 m; never tiles, gravel or concrete.`);
  b.message('info', 'For children from 3 years, with an adult nearby; no scarf, cords or skipping ropes on the platform. At most six children at the same time. Nothing to climb on (box, bench, plant pot) beside the barrier.');
  b.message('info', 'Sizes follow EN 71-8 (climbing frames and slides at home) and the ideas of EN 1176; this drawing is not a certified product and not meant for a public playground.');
  b.message('info', 'Safety: no lock or bolt on the door, so nobody gets shut in. Gaps at the door are 4 mm at the hinges and 12 mm at the closing side; keep them so: gaps between 5 and 12 mm at a moving hinge pinch fingers.');
  b.message('warning', 'Safety: let the concrete harden for a week before the first child climbs. Cap or recess all bolt ends, sand every edge, and check bolts, rungs, knee braces and the posts at the ground every spring.');
  b.step(`Mark out the ${k.mid ? 'eight' : 'six'} posts with equal diagonals, clear of the roots, and dig holes ${DG + 100} mm deep with 100 mm of gravel.`);
  b.step(`Bolt the rims to the posts (underside at ${Math.round(zr)} mm), check level and plumb, and pour the concrete.`);
  b.step(`Screw the joists between the rims${hole ? ' and the header at the trunk' : ''}, then bolt the knee braces in both directions.`);
  b.step('Lay the deck boards with 5 mm gaps; they are also the floor of the hut.');
  b.step(`Build the front barrier${hole ? ', the barrier round the trunk' : ''} and the ladder. Check with a block of 89 mm: it must not pass between the boards.`);
  b.step('Assemble the four wall frames flat, stand them on the deck, screw them together and screw the boards on from the inside.');
  b.step('Screw the stiles to the hut and close the two sides of the porch.');
  b.step(`Put on the rafters, the boarding and the felt${p.door ? ', then hang the door' : ''}, and lay the bark or sand.`);
}

function sizes(k) {
  const { b, X, Y, yF, Hp, zB, zr, foot, zR } = k;
  b.size('front', [-X - TB, 0, 0], [X + TB, 0, 0], 'h', 'lower', 0);
  b.size('front', [-X, 0, 0], [-X, 0, Hp], 'v', 'left', 0); b.size('front', [-X, 0, Hp], [-X, 0, zB], 'v', 'left', 0);
  b.size('front', [X, 0, -DG], [X, 0, 0], 'v', 'right', 0); b.size('front', [X, 0, 0], [X, 0, zr], 'v', 'right', 0);
  b.size('side', [0, yF - PW, 0], [0, -Y - TB, 0], 'h', 'lower', 0); b.size('side', [0, -Y - TB, 0], [0, Y + TB, 0], 'h', 'lower', 0);
  b.size('side', [0, yF - foot, 0], [0, yF - PW, 0], 'h', 'lower', 0);
  b.size('side', [0, Y + TB, Hp], [0, Y + TB, zR(Y)], 'v', 'right', 0);
  if (k.hole) b.size('upper', [k.hole.x0, k.hole.y0, 0], [k.hole.x1, k.hole.y0, 0], 'h', 'lower', 0);
}
