// Partition wall that carries nothing: sole and top plate, studs at 450 or 600, a door opening with a header, plasterboard on
// both sides and mineral wool between. Seams of the boards lie on a stud. Practice: Swedish stud walls (regelvägg cc 450/600,
// 13 mm plasterboard 900 or 1200 wide); wall thickness fits the frames of the interior door design (95, 120, 145).
import { axes } from '../blocks/basis.js';
import { orderHouseFixings } from './houseParts/fixings.js';
import { number, sizeChoice } from '../blocks/parameters.js';

/** Mineral wool for studs, kg/m³ (Isover 37: 13–15, Bauhaus 2026-12-26). */
const WOOL = 15;
const T = 45, FLOOR_GAP = 10;
const DOORS = ['none', '7', '8', '9', '10'];

export default {
  id: 'partitionWall', name: 'Partition wall with door opening', sv: 'Innervägg med dörröppning', category: 'Stairs, walls & floors', outside: false,
  description: 'Stud wall to divide a room, with a door opening in module size, plasterboard on both sides and mineral wool. It carries no load of the house.',
  parameters: [
    number('width', 'Length of the wall', 1200, 5300, 3600),
    number('height', 'Room height', 2200, 2500, 2400, { hint: 'floor to ceiling' }),
    { id: 'door', label: 'Door opening', group: 'Layout', type: 'choice', defaultValue: '9', options: DOORS.map((m) => ({ value: m, label: m === 'none' ? 'none' : `M${m} (${m}00 × 2100 mm)` })), hint: 'fits the design "Interior door with frame"' },
    number('doorPosition', 'Door from the left', 100, 4500, 2100, { group: 'Layout', isVisible: (p) => p.door !== 'none' }),
    sizeChoice('stud', 'Studs', '45x70', ['45x70', '45x95'], 'Construction'),
    { id: 'studDistance', label: 'Stud spacing', group: 'Construction', type: 'choice', defaultValue: '600', options: [{ value: '450', label: '450 mm (boards 900 wide)' }, { value: '600', label: '600 mm (boards 1200 wide)' }] },
    { id: 'cover', label: 'Boards on each side', group: 'Construction', type: 'choice', defaultValue: 'plasterboard', options: [{ value: 'plasterboard', label: 'plasterboard 13 mm' }, { value: 'plywood', label: 'plywood 12 mm + plasterboard 13 mm (hang things anywhere)' }] },
    { id: 'insulation', label: 'Mineral wool between the studs', group: 'Construction', type: 'tick', defaultValue: true, hint: 'mainly against sound' },
    { id: 'skirting', label: 'Skirting boards', group: 'Construction', type: 'tick', defaultValue: true },
  ],
  groups: () => ['structural', 'planed'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const c = wallLayout(p, b);
    b.begin('Frame', 'plates, studs and header');
    wallPlates(c); wallStuds(c);
    b.end();
    if (p.insulation) wallInsulation(c);
    for (const side of [-1, 1]) wallBoards(c, side);
    if (p.skirting) for (const side of [-1, 1]) wallSkirting(c, side);
    orderHouseFixings(b);
    wallInfo(c);
  },
};

/** Positions in u from the left end: door opening, studs (left sides) and the seams of the boards. */
function wallLayout(p, b) {
  const L = p.width, H = p.height, D = Number(p.stud.split('x')[1]), cc = +p.studDistance, W = cc * 2;
  let door = null;
  if (p.door !== 'none') {
    const B = +p.door * 100, lo = 100, hi = L - B - 100;
    if (hi < lo) { b.message('error', `A door opening of ${B} mm does not fit in a wall of ${L} mm: at least ${B + 200} mm needed.`); b.abort(); }
    const at = Math.max(lo, Math.min(hi, p.doorPosition));
    if (hi >= lo && at !== p.doorPosition) b.adjusted(`The door moved to ${at} mm from the left: at least 100 mm of wall on both sides.`);
    door = { a: at, c: at + B, h: 2100 };
  }
  // studs on the module, centred on the seams; the ends and the door have their own
  const module = Array.from({ length: Math.ceil(L / cc) - 1 }, (_, i) => (i + 1) * cc - T / 2).filter((u) => u > T + 60 && u < L - 2 * T - 60);
  const kings = door ? [door.a - T, door.c] : [];
  const full = module.filter((u) => !door || u + T <= door.a - T - 1 || u >= door.c + T + 1), cripples = door ? module.filter((u) => u > door.a + 60 && u + T < door.c - 60) : [];
  const studs = [0, ...full, ...kings, L - T].sort((a, c) => a - c).filter((u, i, l) => i === 0 || u - l[i - 1] >= T - 0.01);
  const A = axes(b, { o: [-L / 2, 0, 0] });
  /** @type {[string, number][]} from the studs outwards */
  const layers = p.cover === 'plywood' ? [['plywood', 12], ['plasterboard', 13]] : [['plasterboard', 13]];
  return { p, b, A, L, H, D, cc, W, door, studs, cripples, layers, face: layers.reduce((s, l) => s + l[1], 0) };
}

function wallPlates({ b, A, L, H, D, door, p }) {
  const v0 = -D / 2, pieces = door ? [[0, door.a], [door.c, L]] : [[0, L]];
  for (const [a, c] of pieces) {
    A.block('Sole plate', p.stud, [a, v0, 0], [c, D / 2, T], { remark: 'on a strip of sealing foam; not in the doorway' });
    const n = Math.max(2, Math.ceil((c - a - 160) / 600) + 1), e = Math.min(80, (c - a) / 4);
    for (let i = 0; i < n; i++) b.hole({ pos: A.p(a + e + (i * (c - a - 2 * e)) / (n - 1), 0, T), dir: [0, 0, -1], d: 6, L: T, label: 'structural screw 6 × 100 into the floor (concrete: plug; no heating pipes here?)' });
  }
  A.block('Top plate', p.stud, [0, v0, H - T], [L, D / 2, H], { remark: 'against the ceiling, screwed into joists or noggings' });
  const n = Math.max(2, Math.ceil((L - 200) / 600) + 1);
  for (let i = 0; i < n; i++) b.hole({ pos: A.p(100 + (i * (L - 200)) / (n - 1), 0, H - T), dir: [0, 0, 1], d: 6, L: T, label: 'structural screw 6 × 120 into the ceiling joists or a nogging between them' });
  b.article('sillStrip', 1, 'under the sole plate, behind the top plate and the end studs');
}

/** Studs cut to fit between the plates, two screws at a slant per end; end studs to the walls; header with cripples. */
function wallStuds({ p, b, A, L, H, D, door, studs, cripples }) {
  const v0 = -D / 2, z1 = H - T;
  const slant = (u, z, up, label) => {
    // one screw from each side of the stud, not in the same line
    for (const [face, s, v] of [[u, 1, -D / 5], [u + T, -1, D / 5]]) b.screw({ pos: A.p(face, v, z - up * 38), dir: A.d(s * 0.45, 0, up * 0.893), through: 43, receive: 60, insertion: 37, type: 'structuralScrew5', label });
  };
  for (const u of studs) {
    const king = door && (Math.abs(u + T - door.a) < 1 || Math.abs(u - door.c) < 1);
    A.block(king ? 'Door stud' : 'Stud', p.stud, [u, v0, T], [u + T, D / 2, z1], { remark: king ? 'plumb: the door frame is fixed to it' : 'measure each one: floors and ceilings are never parallel' });
    slant(u, T, -1, 'stud–sole plate (at a slant)'); slant(u, z1, 1, 'stud–top plate (at a slant)');
  }
  for (const [u, s] of [[T, -1], [L - T, 1]]) for (const f of [0.1, 0.37, 0.63, 0.9]) b.hole({ pos: A.p(u, 0, T + f * (z1 - T)), dir: A.d(s, 0, 0), d: 6, L: T, label: 'structural screw 6 × 100 into the existing wall (stud, or plug in masonry)' });
  if (!door) return;
  A.block('Header', p.stud, [door.a, v0, door.h], [door.c, D / 2, door.h + T], { remark: 'level, over the door opening' });
  for (const [u, s] of [[door.a - T, 1], [door.c + T, -1]]) for (const v of [-D / 5, D / 5]) b.screw({ pos: A.p(u, v, door.h + T / 2), dir: A.d(s, 0, 0), through: T, receive: 300, insertion: 55, type: 'structuralScrew5', label: 'door stud–header' });
  if (z1 - door.h - T < 60) return;
  for (const u of cripples) {
    A.block('Cripple stud', p.stud, [u, v0, door.h + T], [u + T, D / 2, z1], { remark: 'keeps the stud spacing for the board seam' });
    for (const v of [-D / 5, D / 5]) b.screw({ pos: A.p(u + T / 2, v, door.h), dir: [0, 0, 1], through: T, receive: 200, insertion: 55, type: 'structuralScrew5', label: 'header–cripple stud (from below)' });
    slant(u, z1, 1, 'stud–top plate (at a slant)');
  }
}

/** Mineral wool in every bay, cut 10 mm oversize. */
function wallInsulation({ b, A, L, H, D, door, studs, cripples }) {
  let m2 = 0;
  const batt = (a, c, z0, z1) => {
    if (c - a < 15 || z1 - z0 < 15) return;
    b.cladding({ name: 'Mineral wool', poly: [[a, z0], [c, z0], [c, z1], [a, z1]].map(([u, z]) => A.p(u, -D / 2, z)), n: [0, 1, 0], as: [0, 0, 1], t: D, colour: '#d9cfa8', kg: ((c - a) * (z1 - z0) * D * WOOL) / 1e9 });
    m2 += ((c - a) * (z1 - z0)) / 1e6;
  };
  for (let i = 0; i + 1 < studs.length; i++) if (!door || Math.abs(studs[i] + T - door.a) > 1) batt(studs[i] + T, studs[i + 1], T, H - T);
  if (door) { const us = [door.a - T, ...cripples, door.c]; for (let i = 0; i + 1 < us.length; i++) batt(us[i] + T, us[i + 1], door.h + T, H - T); }
  void L;
  b.article(`mineralWool${D}`, Math.ceil(m2 * 1.05 * 10) / 10, 'between the studs, cut 10 mm wider than the bay');
}

/** Boards on one side, upright; seams on a stud, cut around the door. */
function wallBoards({ b, A, L, H, D, W, door, studs, cripples, layers }, side) {
  b.begin(side < 0 ? 'Boards front' : 'Boards rear', 'sheets upright, seams on the studs, 10 mm above the floor');
  // boards as wide as they come, each seam on the furthest stud within reach
  const seams = (a, c, on) => {
    const out = [a];
    while (c - out.at(-1) > W + 0.01) out.push(Math.max(...on.map((u) => u + T / 2).filter((m) => m > out.at(-1) + 60 && m <= out.at(-1) + W + 0.01 && m < c - 40)));
    return [...out, c];
  };
  let v = side * D / 2;
  for (const [i, [kind, t]] of layers.entries()) {
    const board = (a, c, z0, z1) => {
      if (c - a < 5 || z1 - z0 < 5) return;
      b.sheet({ name: kind === 'plasterboard' ? 'Plasterboard' : 'Plywood board', kind, thickness: t, min: A.p(a, Math.min(v, v + side * t), z0), max: A.p(c, Math.max(v, v + side * t), z1), remark: z0 > 1500 ? 'above the door: better in one piece with the board beside it, cut in an L' : 'full height; tapered edges on the studs' });
      const zs = z1 - z0 > 900 ? [z0 + 60, (z0 + z1) / 2, z1 - 25] : [z0 + 22, z1 - 22];
      const hole = (u, z) => b.hole({ pos: A.p(u, v + side * t, z), dir: A.d(0, -side, 0), d: 3.5, L: i ? 45 : 35, label: `plasterboard screw 3.5 × ${i ? 45 : 35}, every 200 mm on every stud` });
      // above the door also into the header and the top plate
      if (z0 > 1500) for (const u of [a + 25, c - 25]) for (const z of [z0 + 22, z1 - 22]) hole(u, z);
      for (const m of [...studs, ...(z0 > 1500 ? cripples : [])]) {
        const lo = Math.max(a, m) + 10, hi = Math.min(c, m + T) - 10;
        if (hi >= lo - 0.5) for (const z of zs) hole((lo + hi) / 2, z);
      }
    };
    const strip = (a, c, on, z0) => { const l = seams(a, c, on); for (let j = 0; j + 1 < l.length; j++) board(l[j], l[j + 1], z0, H); };
    if (door) { strip(0, door.a, studs, FLOOR_GAP); strip(door.c, L, studs, FLOOR_GAP); strip(door.a, door.c, cripples, door.h); } else strip(0, L, studs, FLOOR_GAP);
    v += side * t;
  }
  b.end();
}

function wallSkirting({ b, A, L, D, door, face }, side) {
  const v = side * (D / 2 + face);
  for (const [a, c] of door ? [[0, door.a - 60], [door.c + 60, L]] : [[0, L]]) {
    if (c - a < 30) continue;
    A.block('Skirting board', '15x69', [a, v, 0], [c, v + side * 15, 69], { visible: 'front', remark: 'after painting; stops at the architrave of the door' });
    const n = Math.max(2, Math.ceil((c - a) / 600) + 1), e = Math.min(40, (c - a) / 4);
    for (let i = 0; i < n; i++) b.hole({ pos: A.p(a + e + (i * (c - a - 2 * e)) / (n - 1), v + side * 15, 25), dir: A.d(0, -side, 0), d: 1.6, L: 15 + face + 20, label: 'finishing nail (dyckert) into the sole plate, filled' });
  }
}

function wallInfo({ p, b, A, L, H, D, door, face, layers, cc }) {
  const m2 = 2 * (L * H - (door ? (door.c - door.a) * door.h : 0)) / 1e6;
  b.article('drywallScrew', Math.ceil((m2 * layers.length * 14) / 500), 'boards on the studs, every 200 mm');
  b.article('jointSet', Math.ceil(m2 / 40), 'seams, screw heads and corners');
  b.bending({ name: 'Stud (someone leans on the wall, 50 kg over two studs)', L: H - 2 * T, t: D, w: T, n: 2, P: 500 });
  b.size('front', A.p(0, 0, 0), A.p(L, 0, 0), 'h', 'lower', 1);
  b.size('front', A.p(L, 0, 0), A.p(L, 0, H), 'v', 'right', 0);
  if (door) { b.size('front', A.p(0, 0, 0), A.p(door.a, 0, 0), 'h', 'lower', 0); b.size('front', A.p(door.a, 0, 0), A.p(door.c, 0, 0), 'h', 'lower', 0); b.size('front', A.p(0, 0, 0), A.p(0, 0, door.h), 'v', 'left', 0); }
  b.size('side', A.p(0, -D / 2 - face, H), A.p(0, D / 2 + face, H), 'h', 'upper', 0);
  const wall = D + 2 * face;
  b.infoLine('Wall thickness', `${wall} mm${door ? `: door frame ${[95, 120, 145].find((d) => Math.abs(d - wall) < 3)} mm deep` : ''}`);
  if (door) b.infoLine('Door opening', `${door.c - door.a} × ${door.h} mm`);
  b.infoLine('Studs', `${p.stud.replace('x', ' × ')} mm, ${cc} mm apart`);
  b.message('warning', 'This wall carries no load. Never put it in the place of a bearing wall: whether an existing wall bears is for a structural engineer to say.');
  b.message('info', 'Before you close the second side: an electrician lays the cables and boxes, and heavy things (kitchen, basin, television) get a nogging or plywood between the studs. In a bathroom other rules apply: wet-room boards and a certified waterproofing.');
  b.step('Mark the wall on the floor, plumb it up to the ceiling and look for pipes and cables. Screw the sole plate (not in the doorway) and the top plate down, on sealing strip.');
  b.step(`Fix the end studs to the walls. Cut every stud to its own length and screw it at a slant to both plates, ${cc} mm centre to centre from the left, so the board seams fall on a stud.`);
  if (door) b.step('Set the door studs plumb on both sides of the opening, fit the header at 2100 mm above the finished floor and the cripple studs above it.');
  b.step(`Board one side: upright, 10 mm above the floor, a screw every 200 mm.${door ? ' Beside the door let the boards run on over the opening and cut them out in an L: a seam above the corner of the opening cracks.' : ''}${p.insulation ? ' Have the cables laid, press the mineral wool in without gaps and board the other side.' : ' Have the cables laid and board the other side.'}`);
  b.step(`Fill the seams with paper tape and filler, sand and paint.${door ? ' Fit the door with its frame and architraves (design "Interior door with frame").' : ''}${p.skirting ? ' Nail the skirting boards on last.' : ''}`);
}
