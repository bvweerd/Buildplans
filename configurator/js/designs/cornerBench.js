// Outdoor corner lounge bench (loungehörna).
// - Two seats in an L on seat frames: posts 70×70 (also the feet) next to continuous long rails with carriage bolts, end and
//   cross rails 45×70 between them; the frames bolted to each other and to the arm boxes through the posts.
// - Back wall: straight outer wall (boards on corner laths 45×45) with a sloping back panel in front of it (boards on sloping
//   stiles); capping board on top.
// - Arm boxes over the full depth (to the rear); seat and back wall stand between them.
// - Corner: continuous seat, low cushion storage or a storage cube up to the top of the back.
// - Optional cushion storage under the seats: fixed rear board + hinged lids.
// All visible faces are screwed from the inside, through corner cleats/posts/rails.
// Axes: the corner of the back walls is at the origin; side A runs to −x and faces the front (−y), side B runs to −y and faces
// left (−x). Each side is built in (u, v): u along the side, v = depth from the rear; u and v are swapped for B.
import { parseSize } from '../core/catalogue.js';
import { inside, norm } from '../core/geo.js';
import { axes, clearOfBolts, cornerCleat, cornerBlock, componentAt, panel, fasten, distribution } from '../blocks/basis.js';
import { screwType } from '../blocks/parameters.js';
import { lid, gripHole, hinge } from '../blocks/lid.js';
import { slattedBase, rail } from '../blocks/frame.js';
import { cushionParameter, cushionRow } from '../blocks/cushions.js';
import { distributeBoards } from '../blocks/distribute.js';
import { finishParameter, fixMatParameter, number, speciesParameter, WOOD_OUTSIDE } from '../blocks/parameters.js';

/** Longer long rails 45 × 70 get a middle post (mm). */
const MID_POST = 1170;

const MAT = { treated: WOOD_OUTSIDE.treated, spruce: { ...WOOD_OUTSIDE.spruce, label: 'Untreated spruce (stain/oil)' } };

export const cornerLoungeBench = {
  id: 'cornerLoungeBench',
  category: 'Garden furniture',
  name: 'Outdoor corner lounge sofa',
  sv: 'Loungehörna / hörnsoffa utomhus',
  outside: true,
  description: 'L-shaped corner bench in scaffold-board style: armrest boxes over the full depth, angled backrest in front of a straight back wall, closed front. In the corner a seat, a low cushion storage or a storage cube up to the top of the back; optional cushion storage under the seat. All boards screwed from inside.',
  parameters: [
    cushionParameter(),
    number('lengthA', 'Long side length', 1800, 3600, 2700, { hint: 'outside dimension, including corner and armrest' }),
    number('lengthB', 'Short side length', 1500, 3200, 2200, { hint: 'outside dimension, including corner and armrest' }),
    number('depth', 'Depth (incl. back wall)', 750, 1000, 880, { hint: 'seat depth = depth − back wall' }),
    number('seatHeight', 'Seat height (timber)', 300, 450, 350, { hint: '+ ± 10 cm cushion' }),
    number('backHeight', 'Back wall height', 600, 900, 740),
    { id: 'backAngle', label: 'Backrest angle', group: 'Dimensions', type: 'number', unit: '°', min: 5, max: 20, step: 1, defaultValue: 12, hint: 'from vertical' },
    { id: 'armrest', label: 'Armrest boxes at the ends', group: 'Dimensions', type: 'tick', defaultValue: true },
    number('armHeight', 'Armrest height', 450, 750, 560, { isVisible: (p) => p.armrest }),
    { id: 'corner', label: 'Angle', group: 'Storage', type: 'choice', defaultValue: 'seating', options: [{ value: 'seating', label: 'Continuous seat' }, { value: 'storage', label: 'Low cushion storage (lid = seat)' }, { value: 'cube', label: 'Storage cube up to the top of the back' }] },
    { id: 'storageSeat', label: 'Cushion storage under the seats', group: 'Storage', type: 'tick', defaultValue: false, hint: 'fixed rear board, hinge the lids' },
    speciesParameter(MAT),
    { id: 'board', label: 'Boards', group: 'Material', type: 'choice', defaultValue: '28x145', options: [{ value: '28x145', label: '28 × 145 (decking board, pressure-treated)' }, { value: '22x145', label: '22 × 145 (panelling, spruce)' }, { value: '45x145', label: '45 × 145 (sturdy, scaffold-board look)' }] },
    fixMatParameter('stainless_a2'),
    finishParameter('woodOil'),
  ],
  groups: (p) => MAT[p.material].groups,

  build(p, b) {
    const ok = (m) => !!b.cat.searchSection?.(m, b.groups);
    let board = p.board;
    if (!ok(board)) {
      const alt = ['28x145', '22x145', '45x145'].find(ok);
      if (alt) { b.adjusted(`Boards ${board.replace('x', '×')} do not exist in ${MAT[p.material].label.toLowerCase()}: ${alt.replace('x', '×')} used.`); board = alt; }
    }
    const { t: tc, w: wP } = parseSize(board);
    const P70 = '70x70', REG = '45x95', REG70 = '45x70', HL = '45x45';
    const La = p.lengthA, Lb = p.lengthB, D = p.depth, Hz = p.seatHeight, Hr = p.backHeight;
    const arm = p.armrest, corner = p.corner ?? 'seating', cube = corner === 'cube', cornerStorage = corner === 'storage', seatStorage = !!p.storageSeat;
    const al = (p.backAngle ?? 12) * Math.PI / 180, tA = Math.tan(al), cA = Math.cos(al), sA = Math.sin(al);
    const zr1 = Hz - tc;                                   // top of the seat frame
    // capping boards: the narrowest section that is wide enough
    const chooseKap = (w) => { const m = [board, '45x170', '45x195', '45x220'].find((x) => ok(x) && parseSize(x).w >= w - 2) ?? '45x195'; const d = parseSize(m); const rip = d.w - w > 2 ? w : undefined; return { size: m, t: d.t, b: rip ?? d.w, rip }; };
    // back wall: outer boards [0, tc], corner laths [tc, tc+45], sloping stiles 70 + back boards tc
    const vTop = tc + 45 + (70 + tc) / cA;                 // front of the back board at the top
    const kap = chooseKap(vTop + 20), ovC = (kap.b - vTop) / 2, hTop = Hr - kap.t;
    const vF = (z) => vTop + (hTop - z) * tA;              // front of the back boards at height z
    const vS = vF(zr1) - tc / cA;                          // start of the seat (under the lowest back board)
    const v0 = vF(zr1) - (tc + 70) / cA;                   // rear of the seat frame (under the back stiles)
    const v1 = D - tc;                                     // front of the seat frame (behind the front cladding)
    const wA = 2 * tc + 95;                                // arm box: 2 boards + 2 × 45 corner lath + 5
    const kapA = chooseKap(wA + 10);
    let Ha = arm ? Math.max(p.armHeight, Hz + 120) : 0;
    if (arm && p.armHeight < Hz + 120) b.adjusted(`Armrest raised to ${Ha} mm (at least 12 cm above the seat).`);
    if (arm && Ha > hTop - 60) { Ha = Math.floor(hTop - 60); b.adjusted(`Armrest lowered to ${Ha} mm: at least 6 cm below the top of the backrest.`); }
    const error = [];
    if (arm && Ha < Hz + 120) error.push('Back wall too low for armrests: make it higher or go without armrests.');
    if (v1 - vS < 450) error.push(`Seat depth too small (${Math.round(v1 - vS)} mm): larger depth or a less sloping back.`);
    if (zr1 - 95 < 150) error.push('Seat height too low for the seat frame.');
    if (hTop - Hz < 250) error.push('Back wall too low: at least 25 cm above the seat.');
    const endZ = (L) => (arm ? L - wA : L - tc);          // end of seat frame / seat
    const uStart = cube ? D : D - tc;
    if (endZ(La) - uStart < 350 || endZ(Lb) - uStart < 350) error.push(`Too short for this depth${arm ? ' and armrests' : ''}: at least ${Math.ceil(uStart + 350 + (arm ? wA : tc))} mm per side.`);
    if (error.length) { for (const f of error) b.message('error', f); b.abort(); return; }

    // ---- local axes per side: u along the side, v = depth from the rear (B: u and v swapped) ----
    const AX = [false, true].map((sw) => axes(b, { u: sw ? [0, -1, 0] : [-1, 0, 0], v: sw ? [-1, 0, 0] : [0, -1, 0] }));
    const AA = (sw) => AX[sw ? 1 : 0];
    const P = (sw, u, v, z) => AA(sw).p(u, v, z);           // point
    const R = (sw, u, v, z) => AA(sw).d(u, v, z);           // direction
    const counter = { lids: 0 };
    const block = (sw, name, size, a, c, extra = {}) => AA(sw).block(name, size, a, c, extra);
    const screw = (sw, pos, dir, o) => AA(sw).screw(pos, dir, o);
    const ext = (sw, d, as) => AA(sw).extent(d, as);
    const support = (pt, except) => componentAt(b, pt, except);
        // lying boards in the plane v = vFace (board on the dv side), screwed from the inside through what is behind
    const lying = (sw, name, u0, u1, vFace, dv, z0, z1, label) => panel(AA(sw), { name, size: board, s: [u0, u1], r: [z0, z1], surface: vFace, side: dv, label, extra: { ripCuts: 1 } });
    // upright boards in the plane u = uFace (board on the du side), equally wide (each on a cleat), from the inside
    const standing = (sw, name, v0s, v1s, uFace, du, z0, z1, label) => panel(AA(sw).sub({ u: [0, 1, 0], v: [1, 0, 0] }), { name, size: board, s: [z0, z1], r: [v0s, v1s], surface: uFace, side: du, direction: 'standing', distribution: 'equal', label, extra: { ripCuts: 1 } });

    const k = { AA, D, HL, Ha, Hr, Hz, La, Lb, P, P70, R, REG, REG70, arm, block, cA, endZ, ext, hTop, cornerStorage, kap, kapA, cube, lying, ok, ovC, board, sA, screw, standing, support, tA, tc, counter, v0, v1, vF, vS, vTop, wA, wP, seatStorage, zr1 };
    Object.assign(k, makeSeatFrame(p, b, k));
    Object.assign(k, makeBase(p, b, k));
    Object.assign(k, makeSeating(p, b, k));
    Object.assign(k, makeBackPanel(p, b, k));
    Object.assign(k, makeArmBox(p, b, k));
    Object.assign(k, cornerBuildUp(p, b, k));
    Object.assign(k, flanksBuildUp(p, b, k));
    strengthAndInfo(p, b, k);
  },
};

/**
 * Makes frame(): the seat frame of one side. Posts 70 × 70 stand next to the rails and are bolted to them (M10; no long screw
 * into end grain). The rear long rail runs over the full length on the outside (the sloping stiles stand on it), the rear
 * posts inside it; the front posts stand in the plane of the front cladding, the front long rail behind them. End rails
 * inside the end posts, or outside with the posts 45 further in: the start of the corner frame, where the short side meets
 * it. End and cross rails join with two screws 5 × 100 through the long rail (T-joint, no screw through a post).
 */
function makeSeatFrame(p, b, k) {
  const { AA, P, P70, R, REG, REG70, block, lying, v0, v1, zr1 } = k;
  const zL = zr1 - 42.5;                                  // height of the bolts long rail–post
  const zs70 = [zr1 - 52, zr1 - 18];
  const vA = [v0 + 45, v0 + 115], vV = [v1 - 70, v1];     // rear post inside the rear long rail, front post in the plane of the front
  const T = { through: 45, receive: 300, insertion: 55, type: 'structuralScrew5' };
  const frame = (sw, name, u0, u1, { cross = /** @type {'auto' | number[]} */ ('auto'), vSupport = null, headOutside = false, front = /** @type {number[] | null} */ (null) } = {}) => {
    const A = AA(sw);
    // under lids the front is 70 lower (the ledge height): the lid ledges run over the front long rail and front rail to the front,
    // so the front lid board is screwed to a ledge too; that long rail is 45 × 95, or 45 × 70 when it would otherwise land on
    // the bottom slats (low seat)
    const dk = vSupport !== null, dz = dk ? 70 : 0, hL = dk && zr1 - dz - 95 >= 85 + (k.tl ?? 45) ? 95 : 70;
    b.begin(name, `posts 70×70 next to the rails with carriage bolts M10; long rails 45×70${hL === 95 ? '/95' : ''}, end and cross rails 45×70; seat boards screwed from below`);
    const pS = headOutside ? [u0 + 45, u0 + 115] : [u0, u0 + 70], kS = headOutside ? [u0, u0 + 45] : [u0 + 70, u0 + 115];
    const pE = [u1 - 70, u1], kE = [u1 - 115, u1 - 70];
    // end rail outside: a cross rail right inside the posts, so the seat boards have support there
    const kc0 = headOutside ? pS[1] + 22.5 : (kS[0] + kS[1]) / 2, kc1 = (kE[0] + kE[1]) / 2;
    const betweenU = cross === 'auto' ? (() => { const n = Math.max(0, Math.ceil((kc1 - kc0) / 600) - 1); return Array.from({ length: n }, (_, i) => kc0 + ((i + 1) * (kc1 - kc0)) / (n + 1)); })() : cross;
    const ucs = cross === 'auto' && headOutside ? [kc0, ...betweenU] : betweenU;
    // middle posts (> 1170: beyond that a C14 rail 45 × 70 does not carry the 100 kg): under lids in the middle below the seam,
    // otherwise next to the cross rail
    const between = u1 - u0 > MID_POST ? betweenU.map((uc) => (vSupport !== null ? [uc - 35, uc + 35] : [uc + 22.5, uc + 92.5])) : [];
    const posts = [pS, ...between, pE].sort((x, y) => x[0] - y[0]);
    // long rails over the full length, with a carriage bolt through every post (rear: head behind; front: head
    // countersunk in the post behind the front cladding, nut inside)
    block(sw, 'Long rail', REG70, [u0, v0, zr1 - 70], [u1, v0 + 45, zr1]);
    block(sw, 'Long rail', hL === 95 ? REG : REG70, [u0, v1 - 115, zr1 - dz - hL], [u1, v1 - 70, zr1 - dz]);
    // end rails: at the rear with two screws through the rear long rail (T-joint), in front too (under lids it lies on the lowered
    // front and runs to the front cladding); two short screws into every post next to it
    for (const [[a, c], [pa]] of [[kS, pS], [kE, pE]]) {
      rail(A, { name: 'End rail', size: REG70, from: [a, v0 + 45, zr1 - 70], to: [c, dk ? v1 : v1 - 115, zr1], along: 'v', ends: dk ? [[v0, 1]] : [[v1 - 70, -1], [v0, 1]], zs: zs70, ...T, label: 'long rail–end rail' });
      const [u, du] = pa > a ? [a, 1] : [c, -1];
      for (const v of dk ? [v0 + 60, v0 + 100, v1 - 55, v1 - 15] : [v0 + 60, v0 + 100]) b.screw({ pos: P(sw, u, v, zr1 - 18), dir: R(sw, du, 0, 0), through: 45, receive: 70, insertion: 35, type: 'structuralScrew5', label: 'end rail–post' });
    }
    // support rail under the fixed rear seat board, between the end rails
    if (vSupport !== null) rail(A, { name: 'Support rail', size: REG, from: [kS[1], vSupport, zr1 - 95], to: [kE[0], vSupport + 45, zr1], ends: [[kS[0], 1], [kE[1], -1]], zs: zs70, ...T, label: 'end rail–support rail' });
    const dv0 = vSupport !== null ? vSupport + 45 : v0 + 45;
    // no cross rails under lids: every lid lies with its ledges on the support lath and the lowered front
    if (!dk) for (const uc of ucs) rail(A, { name: 'Cross rail', size: REG70, from: [uc - 22.5, dv0, zr1 - 70], to: [uc + 22.5, v1 - 115, zr1], along: 'v', ends: [[v1 - 70, -1], [vSupport !== null ? vSupport : v0, 1]], zs: zs70, ...T, label: 'rail–cross rail' });
    // a middle post stands against its cross rail: two screws, otherwise the short rear post can turn on its one bolt
    if (!dk) for (const [pa] of between) for (const v of [v0 + 60, v0 + 100]) b.screw({ pos: P(sw, pa - 45, v, zr1 - 18), dir: R(sw, 1, 0, 0), through: 45, receive: 70, insertion: 35, type: 'structuralScrew5', label: 'cross rail–post' });
    // the rails are one frame by now. Front posts with the front cladding before that frame comes against them: the front long rail
    // covers the screws of the cladding; its bolts go in from the front
    for (const [va, vc] of [vV, vA]) {
      for (const [a, c] of posts) block(sw, 'Leg', P70, [a, va, 0], [c, vc, zr1]);
      if (front && va === vV[0]) lying(sw, 'Front cladding', front[0], front[1], v1, 1, 50, zr1, 'front board–post');
    }
    for (const [a, c] of posts) {
      const u = a === u0 ? a + 45 : c === u1 ? c - 45 : (a + c) / 2;   // ≥ 4·d from the end of the rail
      b.bolt({ pos: P(sw, u, v0, zL), dir: R(sw, 0, 1, 0), clamp: 115, d: 10, label: 'long rail–post' });
      b.bolt({ pos: P(sw, u, v1, zL - dz), dir: R(sw, 0, -1, 0), clamp: 115, d: 10, label: 'long rail–post (head countersunk)' });
    }
    // front rail 45 × 70 flat between the front posts, against the front long rail: carries the front seat board and the top of the
    // front cladding; screwed from behind through the long rail (overlap, no end grain); it covers the screws of the end and cross rails, so it comes after them
    for (let i = 0; i + 1 < posts.length; i++) {
      const a = posts[i][1], c = posts[i + 1][0]; if (c - a < 30) continue;
      block(sw, 'Front rail', REG70, [a, v1 - 70, zr1 - dz - 45], [c, v1, zr1 - dz], { remark: 'flat, between the front posts' });
      // the heads stay clear of the rails that meet the long rail from behind
      const n = Math.max(2, Math.ceil((c - a) / 300) + 1), ends = [(kS[0] + kS[1]) / 2, (kE[0] + kE[1]) / 2, ...(dk ? [] : ucs)];
      const clear = (/** @type {number} */ u) => { const q = ends.find((e) => Math.abs(e - u) < 34); if (q === undefined) return u; const d = u >= q ? 34 : -34; return q + d > a + 12 && q + d < c - 12 ? q + d : q - d; };
      for (let j = 0; j < n; j++) b.screw({ pos: P(sw, clear(a + 30 + (j * (c - a - 60)) / (n - 1)), v1 - 115, zr1 - dz - 22.5), dir: R(sw, 0, 1, 0), through: 45, receive: 70, insertion: 45, type: 'structuralScrew5', label: 'long rail–front rail (from behind)' });
    }
    if (vSupport !== null) {
      // continuous corner cleat behind the (high) support rail, flush at the top: the fixed rear seat board is screwed through it from
      // below, so no long screw through the support rail (fit it after the cross rails)
      cornerCleat(A, { name: 'Support rail corner cleat', u0: kS[1], u1: kE[0], v: vSupport, side: -1, z: zr1, receive: 45, label: 'corner cleat–support rail (+ glue)' });
    }
    b.end();
    return { sw, u0, u1, ud: ucs, posts, kS, kE, vSupport };
  };
  return { frame };
}

/** Makes the bottom of a storage bay, and a helper for screws from below into a board. */
function makeBase(p, b, k) {
  const { AA, HL, block, ext, ok, screw, v0, v1 } = k;
  const lath = ['28x70', '22x95', '45x70'].find(ok) ?? '45x70', { t: tl, w: wl } = parseSize(lath);
  // bottom: two continuous bottom rails next to the posts (at the rear against the rear posts, in front behind the front posts),
  // each with two screws per post; slats per bay between the posts
  const base = (sw, { u0, u1, posts }) => {
    for (const vv of [v0, v1 - 115]) {
      block(sw, 'Bottom rail', HL, [u0, vv, 40], [u1, vv + 45, 85]);
      for (const [a, c] of posts) for (const du of [-15, 15]) screw(sw, [(a + c) / 2 + du, vv, 62.5], [0, 1, 0], { through: 45, receive: 70, insertion: 35, type: 'structuralScrew5', label: 'bottom rail–post' });
    }
    const pl = [...posts].sort((x, y) => x[0] - y[0]);
    for (let i = 0; i + 1 < pl.length; i++) {
      const a0 = pl[i][1], a1 = pl[i + 1][0];
      if (a1 - a0 < 80) continue;
      slattedBase(AA(sw), { size: lath, u: [a0, a1], v: [v0, v1 - 70], z: 85, rails: [v0 + 22.5, v1 - 92.5], label: 'bottom slat–bottom rail' });
    }
  };

  // screw from below through the support (rail/ledge) up into a board with its top at zTop
  const fromLower = (sw, u, v, zTop, thickness, d, label) => {
    const [zl] = ext(sw, d, 'z'), through = zTop - thickness - zl, ins = Math.max(9, thickness - 6);
    if (through <= 0 || through > 75) return;                 // only through a rail/cleat of at most ± 70 (no long screws)
    screw(sw, [u, v, zl], [0, 0, 1], { through, receive: thickness, insertion: ins, type: screwType(through + ins), label: `${label} (from below)` });
  };
  return { base, lath, tl, fromLower };
}

/** Makes the seat, the lids and the support laths under the lid ledges. */
function makeSeating(p, b, k) {
  const { AA, D, HL, Hz, P, R, block, board, screw, tc, counter, v1, vS, fromLower, wP, zr1 } = k;
  const vPl = distributeBoards(vS, D, wP, 5, 60);           // the same distribution over the depth everywhere
  const vStrip = vPl[0].a1;                               // fixed rear board (hinge line)
  const vSupport = vStrip - 45;
  const fixedOnesSeat = (sw, u0, u1, boards = vPl) => {
    const every = boards.map((q) => block(sw, 'Seat board', board, [u0, q.a0, zr1], [u1, q.a1, Hz], { visible: 'upper', rip: q.rip, ripCuts: 1, remark: 'round the edges' }));
    for (const q of boards) fasten(b, { r0: q.a0, r1: q.a1, s0: u0, s1: u1, rear: (x, v) => P(sw, x, v, zr1 - 6), rOf: AA(sw).vOf, place: (x, v, d) => fromLower(sw, x, v, Hz, tc, d, 'seat board–frame'), except: every });
    return every;
  };
  // lids between u0 and u1, rear edge vB (after the fixed board); n = number (same distribution as the cross rails of the frame)
  const lids = (sw, u0, u1, vB, kMin = -Infinity, kMax = Infinity, n = Math.max(1, Math.ceil((u1 - u0) / 1000))) => {
    const w = (u1 - u0 - (n - 1) * 5) / n, lidSpans = [];
    for (let i = 0; i < n; i++) {
      const a = u0 + i * (w + 5), c = a + w;
      b.begin('Cushion storage lid', 'seat boards on ledges; hinges on the fixed rear board');
      const kl = [Math.max(a + 60, kMin), Math.min(c - 60, kMax) - 45]; if (c - a > 800) kl.splice(1, 0, (a + c) / 2 - 22.5);
      lid(AA(sw), { size: board, s: [a, c], boards: vPl.slice(1), surface: zr1, ledges: kl, kv: [vB + 5, v1 - 5] });
      gripHole(AA(sw), { pos: [(a + c) / 2, D - 40, Hz], L: tc, double: false });
      // two hinges on top over the seam with the fixed rear board
      const vdir = R(sw, 0, 1, 0);
      for (const u of [a + 100, c - 100]) hinge(b, { pos: P(sw, u, vB + 2.5, Hz), n: [0, 0, 1], as: vdir, hingeAxis: R(sw, 1, 0, 0), explanation: 'cushion storage lids on the fixed rear seat board' });
      b.end();
      lidSpans.push([a, c]); counter.lids++;
    }
    return lidSpans;
  };
  // support laths for the lid ledges: on the front long rail and the support rail
  const supportLaths = (sw, a0, a1, vB) => {
    if (a1 - a0 < 60) return;
    for (const [vv, dv] of [[vB, -1]]) {                 // in front the ledges lie on the lowered long rail and front rail
      block(sw, 'Support batten', HL, [a0, vv, zr1 - 115], [a1, vv + 45, zr1 - 70]);
      const n = Math.max(2, Math.ceil((a1 - a0) / 400) + 1);
      for (let i = 0; i < n; i++) screw(sw, [a0 + 20 + (i * (a1 - a0 - 40)) / (n - 1), dv > 0 ? vv : vv + 45, zr1 - 92.5], [0, dv, 0], { through: 45, receive: 45, insertion: 30, type: 'structuralScrew5', label: 'support batten–rail' });
    }
  };
  return { lids, supportLaths, vPl, vSupport, vStrip, fixedOnesSeat };
}

/** Makes the back wall: straight outer wall, sloping back panel, end panel and capping board. */
function makeBackPanel(p, b, k) {
  const { AA, HL, Hr, Hz, P, block, cA, cube, ext, hTop, kap, lying, ovC, board, sA, screw, support, tA, tc, v0, vF, vTop, wP, zr1 } = k;
  const backPanel = (sw, { uOutside0, uLath0, uStile0, uBack0, uEnd, uKap0, uKap1 }) => {
    b.begin(`Back panel ${sw ? 'B' : 'A'}`, `outer wall on corner battens, back panel on angled stiles (${p.backAngle ?? 12}°), capping board`);
    const uLast = uEnd - tc - 45;
    const n = Math.max(2, Math.ceil((uLast - uStile0) / 600) + 1);
    const us = Array.from({ length: n }, (_, i) => uStile0 + (i * (uLast - uStile0)) / (n - 1));
    const lath = uLath0 < uStile0 - 45 ? [uLath0, ...us] : us;
    for (const u of lath) block(sw, 'Back wall corner batten', HL, [u, tc, 0], [u + 45, tc + 45, hTop], { role: 'backCarrier' });
    lying(sw, 'Rear back cladding', uOutside0, uEnd, tc, -1, 50, hTop, 'back board–corner batten');
    // sloping stiles
    const zb = zr1, vFb = vF(zb) - tc / cA;
    for (const u of us) {
      const poly = [[u, vFb - 70 / cA, zb], [u, vFb, zb], [u, vF(hTop) - tc / cA, hTop], [u, tc + 45, hTop]];
      b.part({ name: 'Back stile (angled)', role: 'backCarrier', section: '45x70', poly: poly.map((q) => P(sw, ...q)), n: P(sw, 1, 0, 0), as: norm(P(sw, 0, -sA, cA)), length: (hTop - zb) / cA + 70 * tA, angleA: p.backAngle ?? 12, angleB: p.backAngle ?? 12, remark: 'both ends cut horizontally' });
      const rs = support(P(sw, u + 22.5, v0 + 22.5, zb - 10), []), zl = rs ? ext(sw, rs, 'z')[0] : 0;
      const ins = Math.min(45, 100 - (zb - zl));            // screw at most 100 mm
      if (rs && ins >= 25) { const du = clearOfBolts(b, (k) => [-10, 10].map((dv) => P(sw, u + 22.5 + k, v0 + 22.5 + dv, zl)), [0, 0, 1], 100, { steps: [0, 10, -10, 12, -12] }); for (const dv of [-10, 10]) screw(sw, [u + 22.5 + du, v0 + 22.5 + dv, zl], [0, 0, 1], { through: zb - zl, receive: 100, insertion: ins, type: screwType(zb - zl + ins), label: 'seat frame–back stile (from below)' }); }
      if (lath.includes(u)) {
        // wedge between corner lath and sloping stile; at an angle through stile and wedge into the corner lath
        const h = 150;
        b.part({ name: 'Packing block', role: 'backCarrier', section: '45x45', poly: [[u, tc + 45, hTop], [u, tc + 45, hTop - h], [u, tc + 45 + h * tA, hTop - h]].map((q) => P(sw, ...q)), n: P(sw, 1, 0, 0), as: [0, 0, 1], length: h, remark: `wedge ${p.backAngle ?? 12}°, glue` });
        screw(sw, [u + 22.5, tc + 45 + 30, hTop], norm([0, -0.45, -0.89]), { through: 67, receive: 45, insertion: 33, type: 'structuralScrew5', label: 'back stile–packing block–corner batten (angled, + glue, under the capping board)' });
        b.glue(1);
      }
    }
    // back boards in the sloping plane; underside just above the seat
    const s0 = tc * tA, s1 = (hTop - Hz) / cA;
    const F = (s) => [vF(Hz) - s * sA, Hz + s * cA];
    const nB = [0, -cA, -sA];                             // from the front into the board (to the rear and down)
    for (const q of distributeBoards(s0, s1, wP, 3, 60)) {
      const [va, za] = F(q.a0), [vc, zc] = F(q.a1);
      const ua = typeof uBack0 === 'function' ? uBack0(za) : uBack0, uc = typeof uBack0 === 'function' ? uBack0(zc) : uBack0;
      const poly = [[ua, va, za], [uEnd - tc, va, za], [uEnd - tc, vc, zc], [uc, vc, zc]];
      b.part({ name: 'Back board', visible: 'front', section: board, poly: poly.map((x) => P(sw, ...x)), n: P(sw, ...nB), as: P(sw, 1, 0, 0), length: uEnd - tc - Math.min(ua, uc), rip: q.rip, ripCuts: q.rip ? 1 : 0, remark: 'round the edges' });
      const sm = (q.a0 + q.a1) / 2, ds = q.a1 - q.a0 >= 70 ? [-(q.a1 - q.a0) / 4, (q.a1 - q.a0) / 4] : [0];
      for (const u of us) for (const d of ds) {
        const [vm, zm] = F(sm + d);
        screw(sw, [u + 22.5, vm + nB[1] * (tc + 70), zm + nB[2] * (tc + 70)], [0, cA, sA], { through: 70, receive: tc, insertion: tc - 6, type: 'structuralScrew5', label: 'back board–stile (from behind, before assembly)' });
      }
    }
    // end panel: closes the back wall above the seat (upright boards, front follows the slope)
    const zK0 = Hz, topV = (v) => Math.max(zK0, Math.min(hTop, hTop + (vTop - v) / tA));
    const uK = uEnd - tc;
    for (const q of distribution(tc, vF(zK0), wP, 3, 'equal')) {
      const pts = [[q.a0, zK0], [q.a1, zK0]];
      if (q.a1 > vTop && q.a0 < vTop) pts.push([q.a1, topV(q.a1)], [vTop, hTop]); else pts.push([q.a1, topV(q.a1)]);
      pts.push([q.a0, topV(q.a0)]);
      for (let i = pts.length - 1; i > 0; i--) if (Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]) < 0.5) pts.splice(i, 1);   // drop degenerate corners
      const kp = b.part({ name: 'Back wall end panel', section: board, poly: pts.map(([v, z]) => P(sw, uK, v, z)), n: P(sw, 1, 0, 0), as: [0, 0, 1], length: hTop - zK0, rip: q.a1 - q.a0 < wP - 0.01 ? q.a1 - q.a0 : undefined, ripCuts: 1, remark: 'top angled to follow the backrest' });
      const found = new Map();
      for (let vv = q.a0 + 10; vv <= q.a1 - 10; vv += 5) for (const zz of [zK0 + 40, zK0 + 120, Math.min(topV(vv), hTop) - 100, Math.min(topV(vv), hTop) - 35]) {
        if (zz < zK0 + 20) continue;
        const d = support(P(sw, uK - 6, vv, zz), [kp]); if (d?.role !== 'backCarrier') continue;   // corner lath, sloping stile or wedge
        if (!inside(d, P(sw, uK - 20, vv, zz), -8)) continue;
        const l = found.get(d) ?? []; l.push([vv, zz]); found.set(d, l);
      }
      for (const [d, every] of found) {
        // the two points furthest apart
        let best = [every[0]], dist = 0;
        for (const a of every) for (const c of every) { const h = Math.hypot(a[0] - c[0], a[1] - c[1]); if (h > dist) { dist = h; best = [a, c]; } }
        for (const [vv, zz] of (dist >= 20 ? best : [every[0]])) { const [a] = ext(sw, d, 'u'); screw(sw, [a, vv, zz], [1, 0, 0], { through: uK - a, receive: tc, insertion: tc - 6, type: 'structuralScrew5', label: 'end panel–corner batten/stile (from inside)' }); } }
    }
    // capping board
    block(sw, 'Capping board', kap.size, [uKap0, -ovC, hTop], [uKap1, vTop + ovC, Hr], { visible: 'upper', rip: kap.rip, ripCuts: kap.rip ? 1 : 0, remark: 'round the edges, end angled' });
    // capping board from below (in the corner only when the other wall stands: it covers the screws of that one): a corner block next to every corner lath, into the lath and up into the capping board
    const last = /** @type {(() => void)[]} */ ([]);
    for (const u of lath) {
      const toward = u + 90 <= uEnd - tc - 2 && !lath.some((x) => x > u && x < u + 95) ? 1 : -1;
      const ku = toward > 0 ? u + 45 : u - 45;
      if (ku < uKap0 + 5 || ku + 45 > uKap1 - 5) continue;
      const put = () => cornerBlock(AA(sw), { from: [ku, tc, hTop - 70], to: [ku + 45, tc + 45, hTop], size: '45x45', targets: [{ dir: [-toward, 0, 0], thickness: 45, label: 'block–corner batten' }, { dir: [0, 0, 1], thickness: kap.t, label: 'block–capping board' }] });
      if (!sw && !cube && u === lath[0]) last.push(put); else put();
    }
    b.end();
    return { us, lath, last };
  };
  return { backPanel };
}

/** Makes the arm box over the full depth. */
function makeArmBox(p, b, k) {
  const { AA, D, HL, Ha, P, R, block, ext, kapA, board, screw, standing, support, tc, v0, wA, wP, zr1 } = k;
  const armBox = (sw, L) => {
    const u0 = L - wA, hA = Ha - kapA.t, ui = u0 + tc, uo = L - tc - 45;
    b.begin(`Armrest ${sw ? 'B' : 'A'}`, 'box with corner cleats 45×45 and rails; boards screwed from inside');
    for (const uu of [ui, uo]) for (const vv of [tc, D - tc - 45]) block(sw, 'Corner cleat', HL, [uu, vv, 0], [uu + 45, vv + 45, hA]);
    for (const uu of [ui, uo]) for (const z0 of [120, hA - 45]) {
      rail(AA(sw), { name: 'Arm rail', size: HL, from: [uu, tc + 45, z0], to: [uu + 45, D - tc - 45, z0 + 45], along: 'v', ends: [[tc, 1], [D - tc, -1]], through: 45, zs: [z0 + 22.5], insertion: 45, type: 'structuralScrew5', label: 'corner cleat–arm rail' });
    }
    standing(sw, 'Outer arm cladding', 0, D, L - tc, 1, 50, hA, 'outer arm board–corner cleat/rail');
    const insidePl = standing(sw, 'Inner arm cladding', tc, D - tc, u0 + tc, -1, 50, hA, 'inner arm board–corner cleat/rail');
    for (const [vv, dv, name] of /** @type {[number, number, string][]} */ ([[D - tc, 1, 'Front arm cladding'], [tc, -1, 'Rear arm cladding']])) {
      const pl = block(sw, name, board, [u0, dv > 0 ? vv : vv - tc, 50], [L - tc, dv > 0 ? vv + tc : vv, hA], { rip: wA - tc < wP - 0.01 ? wA - tc : undefined, ripCuts: 1 });
      for (const uu of [ui, uo]) for (const z of [240, hA - 100]) { const farOff = dv > 0 ? vv - 45 : vv + 45; void pl; screw(sw, [uu + 22.5, farOff, z], [0, dv, 0], { through: 45, receive: tc, insertion: tc - 6, type: 'structuralScrew5', label: `${name.toLowerCase()}–corner cleat (from inside)` }); }
    }
    block(sw, 'Armrest', kapA.size, [u0, -10, hA], [L + 10, D + 15, Ha], { visible: 'upper', rip: kapA.rip, ripCuts: kapA.rip ? 1 : 0, chamfer: { direction: R(sw, 0, 1, 0), size: 15 }, remark: 'round over the top; front chamfered 15 mm' });
    for (const uu of [ui, uo]) for (const f of [0.15, 0.5, 0.85]) screw(sw, [uu + 22.5, tc + 45 + f * (D - 2 * tc - 90), hA - 45], [0, 0, 1], { through: 45, receive: kapA.t, insertion: Math.max(9, kapA.t - 6), type: 'structuralScrew5', label: 'arm rail–armrest (from below)' });
    b.end();
    // seat frame to the arm box: through the end post and the inner board into the corner cleat/arm rail, v in the middle of an inner
    // board (not in a gap)
    const atBoard = (v) => { const pl = insidePl.map((d) => ext(sw, d, 'v')).find(([a, c]) => v >= a + 8 && v <= c - 8); return pl ? v : (() => { const q = insidePl.map((d) => ext(sw, d, 'v')).sort((x, y) => Math.abs((x[0] + x[1]) / 2 - v) - Math.abs((y[0] + y[1]) / 2 - v))[0]; return Math.min(Math.max(v, q[0] + 10), q[1] - 10); })(); };
    // carriage bolt M10 through the end post of the seat frame, the inner board and the corner cleat (front) or arm rail (rear); nut
    // on the inside of the box (before the capping board goes on)
    for (const [v, z0] of [[atBoard(D - tc - 22.5), Math.min(200, zr1 - 85)], [atBoard(v0 + 80), 142.5]]) {
      const z = z0 + clearOfBolts(b, (k) => P(sw, u0 - 70, v, z0 + k), R(sw, 1, 0, 0), 70 + tc + 45, { d: 10, steps: [0, -15, 15, -20, 20, -30] });
      if (support(P(sw, ui + 22.5, v, z), []) && support(P(sw, u0 - 35, v, z), [])) b.bolt({ pos: P(sw, u0 - 70, v, z), dir: R(sw, 1, 0, 0), clamp: 70 + tc + 45, d: 10, label: 'seat frame–armrest box' });
    }
  };
  return { armBox };
}

/** Build-up of the corner: corner frame or storage cube. */
function cornerBuildUp(p, b, k) {
  const { AA, D, HL, Hr, La, Lb, P, R, REG70, block, base, frame, screw, cornerStorage, cube, lath, lying, ovC, board, supportLaths, tc, tl, v0, v1, vSupport, vStrip, wP, seatStorage, zr1 } = k;
  const flanks = [{ sw: false, L: La }, { sw: true, L: Lb }];
  let C = null;
  // ---- corner ----
  if (cube) {
    const hK = Hr - tc;
    b.begin('Storage cube', 'cube up to the top of the back with corner cleats 45×45; boards from inside, lid on top');
    for (const x of [tc, D - tc - 45]) for (const y of [tc, D - tc - 45]) block(false, 'Cube corner cleat', HL, [x, y, 0], [x + 45, y + 45, hK]);
    for (const y of [tc, D - tc - 45]) for (const z0 of [40, hK - 45]) {
      rail(AA(false), { name: 'Cube rail', size: HL, from: [tc + 45, y, z0], to: [D - tc - 45, y + 45, z0 + 45], ends: [[tc, 1], [D - tc, -1]], through: 45, zs: [z0 + 22.5], insertion: 40, type: 'structuralScrew5', label: 'corner cleat–cube rail' });
    }
    lying(false, 'Cube wall', 0, D, tc, -1, 50, hK, 'cube board–corner cleat');
    lying(true, 'Cube wall', tc, D, tc, -1, 50, hK, 'cube board–corner cleat');
    lying(true, 'Cube wall', tc, D, D - tc, 1, 50, hK, 'cube board–corner cleat');
    lying(false, 'Cube wall', tc, D - tc, D - tc, 1, 50, hK, 'cube board–corner cleat');
    slattedBase(AA(false), { size: lath, u: [tc + 45, D - tc - 45], v: [tc, D - tc], z: 85, rails: [tc + 22.5, D - tc - 22.5], label: 'bottom slat–cube rail' });
    b.end();
    b.begin('Cube lid', 'boards on two ledges; hinges at the back on the outer wall');
    const kl = [tc + 60, D - tc - 60 - 45];
    const nL = Math.ceil((D + 2 * ovC + 5) / (wP + 5) - 1e-6), wL = (D + 2 * ovC - (nL - 1) * 5) / nL;   // equal boards: the outer ones lie on the ledges too
    const lidPl = Array.from({ length: nL }, (_, i) => ({ a0: -ovC + i * (wL + 5), a1: -ovC + i * (wL + 5) + wL, rip: wL < wP - 0.01 ? wL : undefined }));
    lid(AA(false), { size: board, s: [-ovC, D + ovC], boards: lidPl, surface: hK, ledges: kl, kv: [tc + 50, D - tc - 50] });
    b.end();
    gripHole(AA(false), { pos: [D / 2, D + ovC - 45, Hr], L: Hr - hK });
    for (const u of [D / 4, (3 * D) / 4]) hinge(b, { pos: P(false, u, -ovC + 40, Hr), n: [0, 0, 1], as: R(false, 0, 1, 0), hingeAxis: R(false, 1, 0, 0), explanation: 'cube lid, at the back' });
    b.infoLine('Storage cube', `${Math.round(D - 2 * tc)} × ${Math.round(D - 2 * tc)} × ${Math.round(hK - 85 - tl)} mm inside`);
  } else {
    // end rail at the start outside the posts: the sloping stiles of the short side stand on it, and the rear posts of the short side
    // come exactly against the posts of the corner frame
    C = frame(false, cornerStorage ? 'Corner frame (storage)' : 'Corner frame', v0, v1, { cross: cornerStorage ? [] : 'auto', vSupport: cornerStorage ? vSupport : null, headOutside: true });
    if (cornerStorage) {
      // support rail on the B side (under the fixed board of B in the corner); lies in front on the lowered long rail and front rail,
      // screwed from below through the front rail
      rail(AA(false), { name: 'Support rail', size: REG70, from: [vSupport, vStrip, zr1 - 70], to: [vStrip, v1, zr1], along: 'v', ends: [[vSupport, 1]], through: 45, insertion: 55, type: 'structuralScrew5', zs: [zr1 - 52, zr1 - 18], label: 'rail–support rail' });
      for (const du of [-12, 12]) screw(false, [(vSupport + vStrip) / 2 + du, v1 - 35, zr1 - 115], [0, 0, 1], { through: 45, receive: 70, insertion: 45, type: 'structuralScrew5', label: 'front rail–support rail (from below)' });
      supportLaths(false, vStrip, C.kE[0], vStrip);
      base(false, C);
      if (!seatStorage) {                                  // divider walls to the seat frames
        lying(false, 'Storage partition', v0, v1, v1, 1, 50, zr1, 'partition–corner frame');
        lying(true, 'Storage partition', v0, v1, v1, 1, 50, zr1, 'partition–corner frame');
      }
    }
  }
  return { flanks, cornerFrame: C };
}

/** Per side: seat frame, back wall, front, seat and armrest. */
function flanksBuildUp(p, b, k) {
  const { AA, D, Hz, P, R, arm, armBox, base, lids, endZ, ext, frame, cornerStorage, cornerFrame, cube, lying, ovC, board, backPanel, sA, screw, support, supportLaths, tA, tc, v0, v1, vF, vPl, vS, vSupport, vStrip, vTop, fixedOnesSeat, wA, flanks, seatStorage, zr1 } = k;
  const fStart = cube || (cornerStorage && !seatStorage) ? D : D - tc;
  // first post [a, c] (u) × [va, vc] (v) to whatever is in front of it (u < a): find the parts on the line; if it ends in a rail or
  // post, a carriage bolt M10 through everything (head in the post, nut countersunk); if there is only a wall, two screws from
  // the other side (inside the storage) through the wall into the post
  const couple = (sw, [a, c], va, vc) => {
    for (let v = (va + vc) / 2, n = 0; n < 9; n++, v = (va + vc) / 2 + (n % 2 ? 1 : -1) * Math.ceil(n / 2) * 5) {
      const z0 = 150, stack = [];
      let t = 0;
      while (t < 160) {
        const d = support(P(sw, a - t - 5, v, z0), []); if (!d) break;
        const [lo] = ext(sw, d, 'u'); if (a - lo <= t) break;
        stack.push({ d, thickness: a - lo - t }); t = a - lo;
      }
      if (!stack.length) continue;
      // bolt hole in every part ≥ 20 mm from a side and ≥ 40 mm from an end (a long part along v)
      let o0 = va + 20, o1 = vc - 20;
      for (const { d } of stack) { const [la, lc] = ext(sw, d, 'v'), m = lc - la > 100 ? 40 : 20; o0 = Math.max(o0, la + m); o1 = Math.min(o1, lc - m); }
      if (stack[stack.length - 1].thickness >= 40 && o1 >= o0 && t <= 140) {
        const vb = (o0 + o1) / 2, zs = zr1 - 140 >= 210 ? [z0, zr1 - 140] : [z0];
        for (const z1 of zs) { const z = z1 + clearOfBolts(b, (k) => P(sw, c, vb, z1 + k), R(sw, -1, 0, 0), c - a + t, { d: 10, steps: [0, 20, -20, 30, -30] }); if (support(P(sw, a - t + 10, vb, z), [])) b.bolt({ pos: P(sw, c, vb, z), dir: R(sw, -1, 0, 0), clamp: c - a + t, d: 10, label: 'seat frame–corner (nut countersunk)' }); }
        return;
      }
      if (stack.length === 1 && t <= 45) {
        // two screws side by side per height, each pair well inside one wall board (not in a seam), with the back of the wall free
        for (const z of [z0, zr1 - 100]) {
          const wall = support(P(sw, a - 5, v, z), []) ?? stack[0].d, [l, h] = ext(sw, wall, 'z'), zs = Math.max(l + 20, Math.min(z, h - 20));
          const dv = [15, 10, 5].find((q) => [-q, q].every((e) => v + e >= va + 15 && v + e <= vc - 15 && support(P(sw, a - 5, v + e, zs), []) === wall && !support(P(sw, a - t - 5, v + e, zs), []))) ?? 0;
          for (const e of dv ? [-dv, dv] : [0]) screw(sw, [a - t, v + e, zs], [1, 0, 0], { through: t, receive: c - a, insertion: 45, type: screwType(t + 45, true), label: 'wall–seat frame (from inside)' });
        }
        return;
      }
    }
  };
  for (const { sw, L } of flanks) {
    const u1 = endZ(L);
    let ucs = /** @type {'auto' | number[]} */ ('auto'), lidSpans = null;
    if (seatStorage) {
      const a = D, n = Math.max(1, Math.ceil((u1 - a) / 1000)), w = (u1 - a - (n - 1) * 5) / n;
      ucs = Array.from({ length: n - 1 }, (_, i) => a + (i + 1) * (w + 5) - 2.5);
      lidSpans = [a, u1];
    }
    const fr = frame(sw, `Seat frame ${sw ? 'B' : 'A'}`, fStart, u1, { cross: ucs, vSupport: seatStorage ? vSupport : null, front: [cube ? D : sw ? D : D - tc, u1 + (arm ? 0 : tc)] });
    // seat frame to the corner (corner frame, divider or cube): through the first posts
    for (const [va, vc] of [[v0 + 45, v0 + 115], [v1 - 70, v1]]) couple(sw, fr.posts[0], va, vc);
    // seat: before the back wall and the arms, so the frame can lie on its back
    const uZ0 = cube ? D : sw ? (cornerStorage ? vStrip + 3 : D) : vS;
    if (!seatStorage && !cornerStorage) fixedOnesSeat(sw, uZ0, u1);
    else {
      if (seatStorage) { supportLaths(sw, fr.kS[1], fr.kE[0], vStrip); base(sw, fr); }
      // fixed rear board over the full length, the rest fixed or lids
      fixedOnesSeat(sw, uZ0, u1, [vPl[0]]);
      const parts = [];
      if (!sw && cornerStorage) parts.push({ a: vStrip + 3, c: D - 2.5, lid: true, cornerBay: true });
      else if (!sw && !cube) parts.push({ a: vS, c: D, lid: false });
      if (seatStorage) parts.push({ a: lidSpans[0] + (parts.length ? 2.5 : 0), c: lidSpans[1], lid: true });
      else parts.push({ a: D, c: u1, lid: false });
      for (const dl of parts) {
        if (!dl.lid) { fixedOnesSeat(sw, dl.a, dl.c, vPl.slice(1)); continue; }
        if (dl.cornerBay) { lids(false, dl.a, dl.c, vStrip, vStrip + 5, cornerFrame.kE[0] - 5); continue; }
        lids(sw, dl.a, dl.c, vStrip, fr.kS[1] + 5, fr.kE[0] - 5, fr.ud.length + 1);
      }
    }
  }
  const later = /** @type {(() => void)[]} */ ([]);
  for (const { sw, L } of flanks) {
    // back wall
    const uEnd = arm ? L - wA : L;
    const { last } = backPanel(sw, {
      uOutside0: cube ? D : sw ? tc : 0,
      uLath0: cube ? D : sw ? tc + 45 : tc,
      uStile0: cube ? D : vF(zr1) + 10,
      uBack0: cube ? D : sw ? (z) => vF(z) + 3 + tc * sA * tA : tc + 45,   // play so the sloping boards do not overlap in the corner
      uEnd,
      uKap0: cube ? D + ovC : sw ? vTop + ovC : -ovC,
      uKap1: arm ? uEnd + 10 : L + ovC,
    });
    later.push(...last);
    if (arm) armBox(sw, L);
  }
  for (const put of later) put();
  if (!arm) for (const { sw, L } of flanks) {
    panel(AA(sw).sub({ u: [0, 1, 0], v: [1, 0, 0] }), { name: 'End cladding', size: board, s: [tc, v1], r: [50, Hz], surface: L - tc, side: 1, label: 'end board–post/corner batten', extra: { ripCuts: 1 } });
  }
  return { fStart };
}

/** Strength, sizes, info and steps. */
function strengthAndInfo(p, b, k) {
  const { D, Ha, Hr, Hz, La, Lb, P, arm, cA, endZ, fStart, hTop, cornerStorage, cube, sA, tc, counter, v0, v1, vF, vS, vStrip, wP, flanks, seatStorage } = k;
  const span = Math.min(600, Math.max(...flanks.map(({ L }) => (endZ(L) - fStart - 185) / Math.max(1, Math.ceil((endZ(L) - fStart - 185) / 600)))));
  b.bending({ name: 'Seat board (person 100 kg on 2 boards)', L: span, t: tc, w: wP, n: 2, P: 1000 });
  b.bending({ name: 'Cross rail 45×70 (person 100 kg)', L: v1 - v0 - 160, t: 70, w: 45, n: 1, P: 1000 });   // between the long rails
  if (!seatStorage) {                                      // long rails 45×70 between the legs (middle posts above the limit)
    const Ll = Math.max(...flanks.map(({ L }) => { const l = endZ(L) - fStart; return l > MID_POST ? 600 : l - 140; }));
    b.bending({ name: 'Long rail 45×70 (person 100 kg)', L: Ll, t: 70, w: 45, n: 1, P: 1000 });
  }
  if (seatStorage || cornerStorage) {
    b.bending({ name: 'Lid board between the ledges (person 100 kg)', L: 1000 / 2 - 60, t: tc, w: wP, n: 2, P: 1000 });
    b.bending({ name: 'Lid ledge (person 100 kg)', L: v1 - 115 - vStrip, t: 70, w: 45, n: 1, P: 1000 });
  }

  // ---- sizes, info, steps ----
  b.size('front', P(false, 0, 0, 0), P(false, La, 0, 0), 'h', 'lower', 0);
  b.size('front', P(false, 0, 0, 0), P(false, 0, 0, Hr), 'v', 'left', 0);
  b.size('front', P(false, La, 0, 0), P(false, La, 0, Hz), 'v', 'right', 0);
  if (arm) b.size('front', P(false, La, 0, 0), P(false, La, 0, Ha), 'v', 'right', 1);
  b.size('side', P(false, 0, 0, 0), P(false, 0, Lb, 0), 'h', 'lower', 0);
  b.size('upper', P(false, 0, 0, 0), P(false, La, 0, 0), 'h', 'upper', 0);
  b.size('upper', P(false, 0, 0, 0), P(false, 0, Lb, 0), 'v', 'left', 0);
  b.size('upper', P(false, La, 0, 0), P(false, La, D, 0), 'v', 'right', 0);
  const zd = Math.round(D - vS);
  b.infoLine('Outside dimension', `${La} × ${Lb} mm, depth ${D}, back ${Hr} mm`);
  b.infoLine('Seat', `${Hz} mm timber (+ cushion ± 100 mm), seat depth ${zd} mm, backrest ${p.backAngle ?? 12}° angled`);
  if (p.cushions && p.cushions !== 'none') for (const [sw, ua, ub] of [[false, cube ? D : vS, endZ(La)], [true, D, endZ(Lb)]]) {
    cushionRow(b, { mark: p.cushions, length: ub - ua, depth: D - vF(Hz + 100) - 5, as: P(sw, 1, 0, 0), label: sw ? 'short side' : 'long side',
      seat: (u, v) => P(sw, ua + u, D - v, Hz), nBack: P(sw, 0, cA, sA),
      back: (u, s2) => { const z = Hz + s2 * cA; return P(sw, ua + u, vF(z), z); } });
  }
  b.infoLine('Cushions', `seat long side ${Math.round(endZ(La) - (cube ? D : vS))} × ${zd}, short side ${Math.round(endZ(Lb) - D)} × ${zd} mm; back cushions ± ${Math.round((hTop - Hz) / cA)} mm high`);
  if (counter.lids) b.infoLine('Cushion storage', `${counter.lids} lid(s) with hand hole; bottom of slats with gaps (water drains away)`);
  b.message('info', 'Set the bench on tiles or rubber feet. All boards are screwed from inside through corner cleats, posts and rails: no screw heads on the outside. Bring the cushions inside or into the storage when it rains.');
  b.step('Cut posts, rails, corner cleats, angled back stiles (both ends horizontal) and boards; round over visible edges and sand.');
  b.step('Make a rail frame per seat: long rails over the full length, end rails and cross rails (every max. 60 cm) between them with two screws 5 × 100 through the long rail' + (seatStorage || cornerStorage ? '; for the storage a support rail under the fixed rear board, support battens for the lids and a slatted bottom' : '') + '.');
  b.step('Front of each seat frame: push the carriage bolts M10 through the front posts from the front, heads countersunk (pre-drill Ø 30), and screw the front boards on from inside through the posts (bottom board 5 cm clear of the ground). Set the rail frame against them, nuts inside, bolt on the rear posts and lay the flat front rail in from above.');
  if (cube) b.step('Build the storage cube: four corner cleats with rails, screw the walls from inside through the cleats, slats as the bottom, lid with two ledges and hinges at the back.');
  b.step('Seat: bolt the corner frame to the long side, lay the frames on their back and screw the seat boards on from below through the rails' + (counter.lids ? '; lids: boards on ledges, with two hinges on the fixed rear board.' : '.'));
  b.step('Set both parts in an L, level, and bolt them together through the posts; you reach the bolts from the rear, which is still open.');
  b.step('Back wall: screw the rear boards from inside onto the corner battens. Make the back panel flat on the workbench: back boards from behind onto the angled stiles. Set the panel on the seat frame (screw from below) and skew-screw it into the corner battens; end panel on, capping board from below via blocks.');
  if (arm) b.step('Armrest boxes (full depth): corner cleats with rails, boards from inside; box with carriage bolts through the end post to the seat frame (nut inside the box), capping board on top.');
  if (!arm) b.step('Screw the end boards on from inside through the posts, with the bench tipped on its front.');
}
