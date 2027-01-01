// Handling pen for sheep and goats: a narrow race with closed sides (V-shaped or straight) on a timber floor, a crate with a side gate and a
// head gate that swings open as a whole, and on request a gathering pen of hurdles.
// Widths: race straight 460, V-shaped 610 at the top and 305 at the bottom, sides 910–920 high (SRUC TN606 and Teagasc, read 2026-12-31).
import { axes, distribution, layer, panel } from '../../blocks/basis.js';
import { framedPanelDoor } from '../../blocks/door.js';
import { GATE, headGate } from '../../blocks/headGate.js';
import { finishParameter, fixMatParameter, number } from '../../blocks/parameters.js';
import { roundShape } from '../../blocks/roundShape.js';
import { clip } from '../../core/geo.js';

const T = 28, F = 45, SW = 70, BW = 145, GAP = 3, SL = 95, ZF = SL + T;   // boards; frame timber and stile 45 × 70; sleeper; top of the floor
const LOW = 8, PLAY = 8, FRONT = GATE.r + GATE.up + GATE.r;               // room under the walls; round the side gate; depth of the head gate
/** Half widths inside: straight, and at the bottom and top of the V; rows of boards; throat, neck and length of the crate; weight. */
const KINDS = {
  small: { label: 'lambs, dwarf goats and small breeds up to 45 kg', half: 185, low: 120, up: 235, rows: 6, throat: 230, neck: 85, crate: 1050, kg: 45 },
  sheep: { label: 'sheep up to 90 kg', half: 230, low: 152, up: 305, rows: 6, throat: 300, neck: 125, crate: 1250, kg: 90 },
  large: { label: 'heavy ewes and rams, 90–130 kg', half: 260, low: 170, up: 335, rows: 7, throat: 330, neck: 145, crate: 1350, kg: 130 },
  goat: { label: 'dairy goats (they jump: higher sides)', half: 230, low: 152, up: 305, rows: 8, throat: 350, neck: 100, crate: 1250, kg: 80 },
};

/** Section of a wall: half width `low` at the floor and `up` at the top, height Ls along the slope. */
function section(low, up, rows) {
  const Ls = LOW + rows * (BW + GAP) - GAP, sin = (up - low) / Ls, cos = Math.sqrt(1 - sin * sin), tan = sin / cos;
  // point at r along the slope and v outwards from the inside of the boards; back of the boards at height z
  return { Ls, sin, cos, tan, low, H: Ls * cos, at: (r, v) => [low + r * sin + v * cos, ZF + r * cos - v * sin], back: (z) => low + T / cos + (z - ZF) * tan };
}

export default {
  id: 'sheepHandling', name: 'Handling pen for sheep and goats', sv: 'Behandlingsfålla för får och getter', category: 'Animals', outside: true,
  description: 'Narrow race with closed sides and a crate with a head gate: the animals walk in one behind the other and stand still while you trim hooves, vaccinate, drench or weigh. You open the head gate or the side gate and they walk on.',
  parameters: [
    { id: 'animal', label: 'Animal', group: 'Dimensions', type: 'choice', defaultValue: 'sheep', options: Object.entries(KINDS).map(([value, k]) => ({ value, label: k.label })) },
    number('race', 'Length of the race', 1800, 4800, 3000, { step: 100, hint: '3 m holds three sheep, 4.5–6 m with the crate keeps a flock moving' }),
    { id: 'shape', label: 'Sides of the race', group: 'Layout', type: 'choice', defaultValue: 'v', options: [{ value: 'v', label: 'V-shaped: no turning round, also with a full fleece' }, { value: 'straight', label: 'straight' }] },
    { id: 'gate', label: 'Side gate in the crate', group: 'Layout', type: 'choice', defaultValue: 'right', options: [{ value: 'right', label: 'right' }, { value: 'left', label: 'left' }, { value: 'both', label: 'on both sides' }] },
    { id: 'pen', label: 'Gathering pen of hurdles', group: 'Layout', type: 'tick', defaultValue: false },
    number('hurdle', 'Length of a hurdle', 1500, 2400, 1800, { step: 50, isVisible: (p) => p.pen }),
    fixMatParameter('hotDipGalvanised'), finishParameter('none'),
  ],
  groups: () => ['structural', 'deckingBoards_spruce', 'batten'],
  build(p, b) {
    const a = KINDS[p.animal] ?? KINDS.sheep, crate = section(a.half, a.half, a.rows), race = p.shape === 'v' ? section(a.low, a.up, a.rows) : crate;
    const k = { p, b, a, crate, race, R: p.race, C: a.crate, W: a.half, open: p.gate === 'both' ? [-1, 1] : [p.gate === 'left' ? 1 : -1] };
    buildRace(k);
    buildCrate(k);
    for (const s of k.open) sideGate(k, s);
    frontGate(k);
    if (p.pen) pen(k);
    report(k);
  },
};

// ---------- frames, walls and floor ----------
/** Frame: sleeper, a stile per side that carries the boards and an outside strut; x0: outer face of the stiles, d: direction of the other layers. */
function frame(b, { x0, d, q, sides = [-1, 1], floor }) {
  const top = ZF + q.H, xs = (i) => [x0 + d * F * i, x0 + d * F * (i + 1)].sort((m, n) => m - n), X = (i) => xs(i)[0];
  const zs = ZF + 0.76 * q.H, pt = q.back(zs) + SW / 2 / q.cos, foot = q.back(0) + SW + 190;
  const ends = [-1, 1].map((s) => (sides.includes(s) ? foot + 60 : floor));
  b.block({ name: 'Sleeper', section: '45x95', groups: ['pressureTreated'], min: [X(1), -ends[0], 0], max: [X(1) + F, ends[1], SL], remark: 'on the ground or on slabs' });
  const wide = SW / q.cos, dir = [Math.hypot(foot - pt, 47 - zs)].map((l) => [(pt - foot) / l, (zs - 47) / l])[0];
  for (const s of sides) {
    const poly = (list, i) => list.map(([y, z]) => [X(i), s * y, z]);
    b.part({ name: 'Wall stile', section: '45x70', poly: poly([[q.back(0), 0], [q.back(0) + wide, 0], [q.back(top) + wide, top], [q.back(top), top]], 0), n: [1, 0, 0], as: [0, s * q.sin, q.cos] });
    for (const z of [36, 66]) b.bolt({ pos: [x0, s * (q.back(z) + wide / 2), z], dir: [d, 0, 0], clamp: 2 * F, d: 8, label: 'wall stile–sleeper' });
    // strut on the other side of the sleeper, with a block between it and the stile
    const h = 70, block = [[-h, -SW / 2], [h, -SW / 2], [h, SW / 2], [-h, SW / 2]].map(([l, v]) => [pt + l * q.sin + v * q.cos, zs + l * q.cos - v * q.sin]);
    b.part({ name: 'Strut block', section: '45x70', poly: poly(block, 1), n: [1, 0, 0], as: [0, s * q.sin, q.cos] });
    const L = Math.hypot(foot - pt, 47 - zs), raw = [[-45, -SW / 2], [L + 45, -SW / 2], [L + 45, SW / 2], [-45, SW / 2]].map(([l, v]) => [foot + l * dir[0] - v * dir[1], 47 + l * dir[1] + v * dir[0]]);
    const cut = clip(clip(raw, [0, -1], 0), [-1, q.tan], -q.back(0));
    b.part({ name: 'Wall strut', section: '45x70', poly: poly(cut, 2), n: [1, 0, 0], as: [0, s * dir[0], dir[1]], length: L + 90, remark: 'cut the top corner flush with the boards' });
    b.bolt({ pos: [x0, s * pt, zs], dir: [d, 0, 0], clamp: 3 * F, d: 10, label: 'wall stile–strut block–strut' });
    b.bolt({ pos: [x0 + d * F, s * foot, 47], dir: [d, 0, 0], clamp: 2 * F, d: 10, label: 'strut–sleeper' });
    for (const l of [-48, 48]) b.screw({ pos: [x0, s * (pt + l * q.sin), zs + l * q.cos], dir: [d, 0, 0], through: F, receive: F, insertion: 35, type: 'structuralScrew5', label: 'wall stile–strut block' });
  }
}

/** Closed wall of lying boards on the inside of the stiles at `xs` (their centres), screwed from the outside. */
function wall(b, { q, s, x0, x1, xs, rows }) {
  for (let i = 0; i < rows; i++) {
    const r0 = LOW + i * (BW + GAP), P = (x, r, v) => { const [y, z] = q.at(r, v); return [x, s * y, z]; };
    b.part({ name: 'Wall board', section: '28x145', poly: [P(x0, r0, 0), P(x1, r0, 0), P(x1, r0 + BW, 0), P(x0, r0 + BW, 0)], n: [0, s * q.cos, -q.sin], as: [1, 0, 0], visible: 'front', groups: ['deckingBoards_spruce'], remark: 'smooth side inwards, round over the edges' });
    for (const x of xs) for (const r of [r0 + 32, r0 + BW - 32]) b.screw({ pos: P(x, r, T + SW), dir: [0, -s * q.cos, q.sin], through: SW, receive: T, insertion: 20, type: 'structuralScrew5', label: 'wall stile–wall board (from outside)' });
  }
}

const floorBoards = (b, x0, x1, half) => layer(axes(b), { name: 'Floor board', size: '28x120', s: [x0, x1], r: [-half, half], surface: SL, gap: 6, distribution: 'equal', fastening: 'outside', filter: /Sleeper/, label: 'floor board–sleeper', extra: { groups: ['deckingBoards_spruce'], remark: 'ribbed side up: more grip' }, outside: true });

/** Race from x = −R to 0. */
function buildRace(k) {
  const { b, a, race: q, R } = k, n = Math.ceil((R - F) / Math.min(800, 72000 / a.kg)), pitch = (R - F) / n, half = q.back(SL) - 2;
  k.pitch = pitch;
  b.begin('Race', 'frames with a strut on the outside, closed walls and a floor');
  const xs = [];
  for (let i = 0; i <= n; i++) {
    const last = i === n, x0 = last ? 0 : -R + i * pitch;
    frame(b, { x0, d: last ? -1 : 1, q, floor: half });
    xs.push(x0 + (last ? -F / 2 : F / 2));
  }
  floorBoards(b, -R, 0, half);
  for (const s of [-1, 1]) wall(b, { q, s, x0: -R, x1: 0, xs, rows: a.rows });
  backPole(k);
  b.end();
}

/** Pole behind the animal: through a hole in both walls, with a block round the hole on the outside. */
function backPole({ b, race: q }) {
  const x = -240, r = LOW + 3 * (BW + GAP) - GAP - BW / 2, [y0, z] = q.at(r, 0);
  for (const s of [-1, 1]) {
    const P = (xx, rr, v) => { const [y, zz] = q.at(rr, v); return [xx, s * y, zz]; };
    b.part({ name: 'Pole block', section: '45x95', poly: [P(x - 80, r - 47.5, T), P(x + 80, r - 47.5, T), P(x + 80, r + 47.5, T), P(x - 80, r + 47.5, T)], n: [0, s * q.cos, -q.sin], as: [1, 0, 0] });
    for (const dx of [-60, 60]) for (const dr of [-28, 28]) b.screw({ pos: P(x + dx, r + dr, T + F), dir: [0, -s * q.cos, q.sin], through: F, receive: T, insertion: 20, type: 'structuralScrew5', label: 'pole block–wall board (from outside)' });
    b.hole({ pos: [x, s * y0, z], dir: [0, s, 0], d: 36, L: (T + F) / q.cos, label: 'hole for the pole behind the animal' });
  }
  const l = y0 + (T + F) / q.cos + 80;
  roundShape(b, 'Back pole', [x, -l, z], 1, 16.5, 2 * l, '#d8b684');
  b.article('backPole', 1, 'behind the animal in the crate: it cannot walk back');
}

/** Crate from x = 0 to C: a frame with a top rail at both ends, half a frame in the middle of a closed side. */
function buildCrate(k) {
  const { b, a, crate: q, C, W, open } = k, yi = W + T, tie = ZF + q.H + 120, closed = [-1, 1].filter((s) => !open.includes(s));
  b.begin('Crate', 'two frames with a top rail, floor and closed side; the gates come later');
  for (const [x0, d] of [[0, 1], [C, -1]]) {
    const at = (i) => Math.min(x0 + d * F * i, x0 + d * F * (i + 1)), half = yi + SW + 60;
    for (const s of [-1, 1]) b.block({ name: 'Crate post', section: '45x70', min: [at(0), Math.min(s * yi, s * (yi + SW)), 0], max: [at(0) + F, Math.max(s * yi, s * (yi + SW)), tie + SL] });
    b.block({ name: 'Sleeper', section: '45x95', groups: ['pressureTreated'], min: [at(1), -half, 0], max: [at(1) + F, half, SL], remark: 'on the ground or on slabs' });
    b.block({ name: 'Top rail', section: '45x95', min: [at(1), -yi - SW - 25, tie], max: [at(1) + F, yi + SW + 25, tie + SL], chamfer: { direction: [0, 0, -1], size: 30 } });
    for (const s of [-1, 1]) for (const [dy, z, label] of /** @type {[number, number, string][]} */ ([[-14, 42, 'crate post–sleeper'], [14, 72, 'crate post–sleeper'], [-14, tie + 25, 'crate post–top rail'], [14, tie + 54, 'crate post–top rail']])) b.bolt({ pos: [x0, s * (yi + SW / 2) + dy, z], dir: [d, 0, 0], clamp: 2 * F, d: 10, label });
  }
  const mid = C / 2 - F / 2;
  if (closed.length) frame(b, { x0: mid, d: 1, q, sides: closed, floor: yi - 2 });
  else b.block({ name: 'Sleeper', section: '45x95', groups: ['pressureTreated'], min: [mid + F, -yi + 2, 0], max: [mid + 2 * F, yi - 2, SL], remark: 'on the ground or on slabs' });
  floorBoards(b, 0, C, yi - 2);
  for (const s of closed) wall(b, { q, s, x0: 0, x1: C, xs: [F / 2, mid + F / 2, C - F / 2], rows: a.rows });
  b.end();
  // race and crate are bolted together where their stiles cross
  const r = k.race, z = r.tan ? ZF + (yi + SW / 2 - SW / 2 / r.cos - T / r.cos - r.low) / r.tan : ZF + q.H / 2;
  // clear of the screws of the wall boards in the same stiles
  const free = (y, zb) => !b.fastening.some((f) => f.kind !== 'bolt' && Math.abs(f.pos[0]) <= F && Math.abs(f.dir[1]) > 0.5 && (y - f.pos[1]) / f.dir[1] >= -5 && (y - f.pos[1]) / f.dir[1] <= f.L + 5 && Math.abs(f.pos[2] + ((y - f.pos[1]) / f.dir[1]) * f.dir[2] - zb) < 11);
  for (const s of [-1, 1]) for (const e of [-1, 1]) {
    const at = (dz) => [-F, s * (yi + SW / 2 + dz * r.tan / 2), z + dz], dz = [45, 39, 51, 33, 57, 27].map((q) => e * q).find((q) => free(at(q)[1], at(q)[2])) ?? e * 45;
    b.bolt({ pos: at(dz), dir: [1, 0, 0], clamp: 2 * F, d: 10, label: 'race–crate' });
  }
}

// ---------- gates ----------
/** Side gate between the crate posts, flush with their outside; hinged at the race. */
function sideGate({ b, a, crate: q, C, W }, s) {
  const A = axes(b, { o: [0, s * (W + T + SW), 0], v: [0, -s, 0] }), u0 = F + PLAY, u1 = C - F - PLAY, z0 = ZF + LOW, z1 = ZF + q.H;
  b.newUnit();                                               // it hangs on its hinges, 8 mm from the posts
  b.begin('Side gate (door)', 'frame with braces, closed with lying boards on the inside');
  const { rails } = framedPanelDoor(A, { u0, u1, z0, z1, v: 0, size: '45x70', hingeLeft: true });
  panel(A, { name: 'Side gate board', size: '28x145', s: [u0, u1], r: [z0, z1], surface: F, side: 1, gap: GAP, distribution: 'equal', filter: /Door/, extra: { groups: ['deckingBoards_spruce'], remark: 'smooth side inwards, round over the edges' }, visible: 'front', outside: true, label: 'frame–side gate board' });
  for (const [c, e] of rails) b.hardware({ id: 'teeHinge', pos: A.p(F + PLAY / 2 + 150, 0, (c + e) / 2), n: A.d(0, -1, 0), as: [1, 0, 0], hingeAxis: [0, 0, 1], pin: A.p(F + PLAY / 2, 0, (c + e) / 2), size: [300, 40, 3], label: 'T-hinge', explanation: 'side gate: on the rails, the short leaf on the crate post' });
  b.hardware({ id: 'gateLatch', pos: A.p(u1 - 40, 0, z1 - 110), n: A.d(0, -1, 0), as: [1, 0, 0], size: [80, 40, 5], label: 'gate latch (handle)', explanation: 'side gate: keeper on the crate post at the front' });
  b.end();
}

/** Front of the crate: a gate with the head gate in it; the animal walks out through it. */
function frontGate(k) {
  const { b, a, C, W } = k, yl = W + T + 30, x0 = C + GATE.r, z0 = ZF + LOW, z1 = ZF + a.throat, xf = C + FRONT, n = a.neck / 2, py = yl + 17;
  b.begin('Head gate (door)', 'gate with the neck bars in it, closed below and beside the neck');
  const top = z1 + GATE.gap + GATE.rw + 60, { z2, open } = headGate(b, { x0, yu: yl, zu: z0, z1, neck: a.neck, top });
  const drive = (y, z) => b.screw({ pos: [x0 + F, y, z], dir: [-1, 0, 0], through: F, receive: T, insertion: 20, type: 'structuralScrew5', label: 'gate upright–board (from the front)' });
  for (const q of distribution(z0, z1 - 2, BW, GAP, 'equal')) {
    b.block({ name: 'Throat board', section: '28x145', groups: ['deckingBoards_spruce'], rip: q.rip, ripCuts: q.rip ? 1 : 0, min: [C, -yl, q.a0], max: [C + T, yl, q.a1], visible: 'front', remark: 'smooth side inwards, round over the edges' });
    for (const s of [-1, 1]) for (const f of [0.25, 0.75]) drive(s * (yl - 35), q.a0 + f * (q.a1 - q.a0));
  }
  const w = Math.min(BW, yl - n - GATE.uw - 8);
  for (const s of [-1, 1]) {
    b.block({ name: 'Blind board', section: '28x145', groups: ['deckingBoards_spruce'], rip: w < BW ? w : undefined, ripCuts: w < BW ? 1 : 0, min: [C, Math.min(s * yl, s * (yl - w)), z1 + GATE.rw + 2], max: [C + T, Math.max(s * yl, s * (yl - w)), z2 - 2], visible: 'front', remark: 'closes the gap beside the neck bar; round over the edges' });
    for (const z of [z1 + 110, (z1 + z2 + GATE.rw) / 2, z2 - 40]) for (const dy of [-14, 14]) drive(s * (yl - 35) + dy, z + dy);
  }
  for (const z of [z1, z2]) {
    b.hardware({ id: 'strapHinge300', pos: [xf, py - 155, z + 35], n: [1, 0, 0], as: [0, -1, 0], hingeAxis: [0, 0, 1], pin: [xf, py, z + 35], size: [280, 35, 4], label: 'strap hinge', explanation: 'head gate: bolted through the rail; its hook goes through the crate post' });
    b.hole({ pos: [C, py, z + 35], dir: [-1, 0, 0], d: 13, L: F, label: 'hook bolt M12 × 200 through the crate post' });
  }
  b.hardware({ id: 'gateLatch', pos: [xf, -yl + 50, z2 + 35], n: [1, 0, 0], as: [0, 1, 0], size: [90, 40, 5], label: 'gate latch (handle)', explanation: 'head gate: keeper on the crate post; opens with one hand, also when the animal pushes' });
  b.end();
  k.neckOpen = open; k.end = xf; k.top = ZF + k.crate.H + 120 + SL;
}

// ---------- gathering pen ----------
/** Closed sides beside the entrance of the race and three loose hurdles that make a square pen. */
function pen(k) {
  const { b, p, race: q, R } = k, Y = p.hurdle / 2, top = ZF + q.H, x = -R - T;
  const rows = distribution(30, top, 145, 20, 'equal');
  for (const s of [-1, 1]) {
    b.begin('Entrance side', 'boards cut to the slope of the race, on the first stile and a loose post');
    b.block({ name: 'Entrance post', section: '45x70', min: [-R, Math.min(s * Y, s * (Y - SW)), 0], max: [-R + F, Math.max(s * Y, s * (Y - SW)), top] });
    for (const r of rows) {
      b.part({ name: 'Entrance board', section: '28x145', groups: ['deckingBoards_spruce'], rip: r.rip, ripCuts: r.rip ? 1 : 0, poly: [[q.back(r.a0), r.a0], [Y, r.a0], [Y, r.a1], [q.back(r.a1), r.a1]].map(([y, z]) => [x, s * y, z]), n: [1, 0, 0], as: [0, s, 0], visible: 'front' });
      for (const f of [0.25, 0.75]) for (const y of [q.back(r.a0 + f * (r.a1 - r.a0)) + 38, Y - 35]) b.screw({ pos: [-R + F, s * y, r.a0 + f * (r.a1 - r.a0)], dir: [-1, 0, 0], through: F, receive: T, insertion: 20, type: 'structuralScrew5', label: 'stile–entrance board (from outside)' });
    }
    b.end();
  }
  const L = p.hurdle, places = [{ o: [-R, Y, 0], u: [-1, 0, 0], v: [0, 1, 0] }, { o: [-R, -Y, 0], u: [-1, 0, 0], v: [0, -1, 0] }, { o: [-R - L, -Y, 0], u: [0, 1, 0], v: [-1, 0, 0] }];
  for (const o of places) {
    b.newUnit();
    b.begin('Hurdle', 'loose panel, boards on the inside of the pen');
    const A = axes(b, o);
    for (const u of [0, (L - SW) / 2, L - SW]) A.block('Hurdle stile', '45x70', [u, T, 0], [u + SW, T + F, top]);
    for (const r of rows) {
      A.block('Hurdle board', '28x145', [0, 0, r.a0], [L, T, r.a1], { groups: ['deckingBoards_spruce'], rip: r.rip, ripCuts: r.rip ? 1 : 0, visible: 'front' });
      for (const u of [0, (L - SW) / 2, L - SW]) for (const [du, f] of [[22, 0.25], [48, 0.75]]) A.screw([u + du, T + F, r.a0 + f * (r.a1 - r.a0)], [0, -1, 0], { through: F, receive: T, insertion: 20, type: 'structuralScrew5', label: 'hurdle stile–hurdle board (from outside)' });
    }
    b.end();
  }
  b.article('hurdleCoupling', 4, 'at every corner of the pen, on the outside');
}

function report(k) {
  const { b, p, a, race: q, R, C, end, top, pitch } = k, wide = 2 * (q.back(0) + SW + 250), N = a.kg * 9.81;
  b.bending({ name: 'Floor board (one hoof with half the weight)', L: Math.max(pitch, C / 2 - F), t: T, w: 110, P: N / 2 });
  b.bending({ name: 'Wall boards (an animal leans against two of them)', L: Math.max(pitch, C / 2), t: T, w: BW, n: 2, P: 0.7 * N });
  b.bending({ name: 'Wall stile above the strut', L: 0.24 * q.Ls, t: SW, w: F, P: 0.7 * N, kind: 'cantilever' });
  b.tilt({ name: 'an animal jumps against the side', P: 0.7 * N, armLoad: ZF + 0.6 * q.H, armWeight: wide / 2, extraKg: a.kg });
  b.infoLine('Outside dimension (W × D × H)', `${Math.round(R + end + (p.pen ? p.hurdle + 73 : 0))} × ${Math.round(Math.max(wide, p.pen ? p.hurdle + 146 : 0))} × ${Math.round(top)} mm`);
  b.infoLine('Race', p.shape === 'v' ? `${2 * a.low} mm wide at the floor, ${2 * a.up} mm at the top, sides ${Math.round(q.H)} mm high` : `${2 * a.half} mm wide, sides ${Math.round(q.H)} mm high`);
  b.infoLine('Neck opening', `${a.neck} mm closed, ${Math.round(k.neckOpen)} mm with the turning bar open`);
  if (p.pen) b.infoLine('Gathering pen', `${(p.hurdle ** 2 / 1e6).toFixed(1)} m², for about ${Math.floor(p.hurdle ** 2 / 1e6 / (a.kg > 60 ? 0.45 : 0.3))} animals during the work`);
  b.message('info', 'Measure your own animals first, with their fleece: the race fits when the widest one walks through without turning round, and the neck opening when the head cannot slip back but nothing presses on the throat.');
  b.message('info', 'Never leave an animal alone in the head gate. If it falls or panics, pull the pin first: the neck bar drops open. The whole front swings open to let it walk on.');
  b.message('info', 'Horned animals: turn the head a little to bring the horns through the opening, one after the other, and never lift or pull an animal by its horns or its wool.');
  b.message('info', 'Work calmly and without a dog in the race. Sheep follow each other towards light and uphill: let the race point away from the barn, without shadows, water or loose things in it, and let them walk through a few times with feed at the end.');
  b.message('info', 'Hooves: lift one leg at a time from the open side gate, trim to the line of the sole and stop at pink horn. Disinfect the knife between animals: foot rot spreads with it. Write down every medicine, the date and the withdrawal period (karenstid).');
  b.message('info', 'Set the pen on level ground, on slabs or gravel, and fill the step in front of the race with earth or a ramp. Screw no hooks or bolts on the inside, sand the edges and look for splinters every spring. Scrub the floor after use; wet boards are slippery.');
  b.size('front', [-R, 0, 0], [0, 0, 0], 'h', 'lower', 0);
  b.size('front', [0, 0, 0], [C, 0, 0], 'h', 'lower', 0);
  b.size('front', [-R, 0, 0], [end, 0, 0], 'h', 'lower', 1);
  b.size('front', [end, 0, 0], [end, 0, top], 'v', 'right', 0);
  b.size('front', [-R, 0, ZF], [-R, 0, ZF + q.H], 'v', 'left', 0);
  b.size('side', [0, -q.low, ZF], [0, q.low, ZF], 'h', 'lower', 0);
  b.size('side', [0, -q.at(q.Ls, 0)[0], ZF + q.H], [0, q.at(q.Ls, 0)[0], ZF + q.H], 'h', 'upper', 0);
  b.step('Make one frame of the race flat on the floor and use it as the template for the others: bolt the stiles and the struts to the sleeper, with the blocks between them.');
  b.step('Set the frames up on a level base, screw the floor boards on and then the wall boards, from the outside, starting at the floor with 8 mm of room.');
  b.step('Bolt the two frames of the crate, check the diagonals, screw the floor on and close the side without a gate.');
  b.step('Push race and crate together and bolt them where the stiles cross.');
  b.step('Make the side gate flat on the floor, hang it on its hinges and fit the latch.');
  b.step('Make the head gate: rails on the uprights, the fixed bar between them, the turning bar on its bolt. Close it, drill the hole for the pin through both rails and the bar at once, and hang the gate on its hooks.');
  if (p.pen) b.step('Screw the entrance boards to the first stiles, make the hurdles and couple them at the corners. The hurdle at the back is the entrance.');
  b.step('Round over all edges the animals touch, and check that no screw point or bolt sticks out on the inside.');
}
