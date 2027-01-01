// Walls of the timber-framed buildings: bottom rail, studs at 600 centres, one or two top rails, framing round the openings.
import { axes } from '../basis.js';
import { kskr } from '../beam.js';
import { besideJoint, lengths, spacing } from './common.js';

/** Bottom rail in pieces between the doors: on a timber floor screwed into the boards, on a plinth with anchors and preserved. */
function bottomRail(c, A, { u0, u1, open, regPos, ld }) {
  const { b, ts, ws, hV, zV, floorMid, KV, TREATED, slab } = c, mid = ws / 2;
  const doors = open.filter((o) => (slab ? o.z0 < 0 : o.kind !== 'window'));   // o.hO: the rail runs on under the king and jack studs
  const solePlate = [[u0, u1]];
  for (const d of doors) { const k = slab || d.hO ? 0 : ((d.jacks ?? 1) + 1) * ts, i = solePlate.findIndex(([s0, s1]) => s0 < d.u0 && s1 > d.u1); if (i >= 0) { const [s0, s1] = solePlate[i]; solePlate.splice(i, 1, [s0, d.u0 - k], [d.u1 + k, s1]); } }
  const atBoard = (u) => (A.d(1, 0, 0)[1] ? floorMid.reduce((m, c2) => (Math.abs(c2 - u) < Math.abs(m - u) ? c2 : m)) : u);
  for (const [s0, s1] of solePlate.flatMap(([a, e]) => lengths(a, e, regPos.map((u) => u + ts / 2)))) {
    A.block('Bottom rail', `45x${ws}`, [s0, 0, zV], [s1, ws, zV + ts], slab ? TREATED : KV);
    ld.push({ h: true, u0: s0, u1: s1, z0: zV, z1: zV + ts });
    const n = Math.max(2, Math.ceil((s1 - s0) / (slab ? 900 : 600)));
    for (let i = 0; i < n; i++) {
      const u = s0 + 150 + (i * (s1 - s0 - 300)) / Math.max(1, n - 1);
      if (!slab) A.screw([atBoard(u), 22.5, zV + ts], [0, 0, -1], { through: ts, receive: 28 + hV, insertion: 70, type: 'structuralScrew6', label: 'bottom rail–floor/joist', pair: true });
      else { A.hole([regPos.some((r) => Math.abs(r + ts / 2 - u) < 45) ? u + 70 : u, mid, zV + ts], [0, 0, -1], { d: 10, L: ts, label: 'concrete screw 10 × 120 in the plinth' }); b.article('concreteScrew120', 1, 'bottom rail on the plinth, at most 900 mm apart and on both sides of every door'); }
    }
  }
}

/** Framing round one opening: king and jack studs, header on edge, cripples; a sill rail under a window. */
function opening(c, A, o, { regPos, ld, stud, zb0 }) {
  const { ts, ws, zV, hOv, KV, slab } = c, zs1 = zV + ts, mid = ws / 2;
  const jacks = o.jacks ?? 1, plies = o.plies ?? 2, hO = o.hO ?? hOv(o.u1 - o.u0), zLow0 = zV + o.z0, zLow1 = zV + o.z1, zh1 = zLow1 + hO;
  const floor = o.kind !== 'window' && !slab && !o.hO, foot = floor ? { lowerName: 'floor' } : {}, k = jacks * ts;
  // full studs and cripple studs (up to the lintel)
  for (const sd of [-1, 1]) {
    const edge = sd < 0 ? o.u0 : o.u1, at = (i) => (sd < 0 ? edge - (i + 1) * ts : edge + i * ts), su = at(jacks);
    stud('King stud', su, floor ? zV : zs1, zb0, foot);
    for (let j = 0; j < jacks; j++) {
      stud('Jack stud', at(j), floor ? zV : zs1, zLow1, { upper: false, ...foot });
      const from = at(j + 1);
      for (const dz of [-400, 0, 400]) A.screw([sd < 0 ? from : from + ts, mid, (zs1 + zLow1) / 2 + dz + j * 40], [-sd, 0, 0], { through: ts, receive: ts, insertion: 35, type: 'structuralScrew5', label: 'king stud–jack stud', pair: true });
    }
  }
  // lintel on edge, over the cripple studs (2 × 45 = 90 wide in a wall of 95)
  for (let i = 0; i < plies; i++) {
    const v0 = 2.5 + i * ts, v1 = v0 + ts;
    A.block('Header', `45x${hO}`, [o.u0 - k, v0, zLow1], [o.u1 + k, v1, zh1], KV);
    for (const [ue, d] of [[o.u0 - k - ts, 1], [o.u1 + k + ts, -1]]) for (const dz of [-hO / 4, hO / 4]) A.screw([ue, (v0 + v1) / 2, zLow1 + hO / 2 + dz], [d, 0, 0], { through: ts, receive: o.u1 - o.u0, insertion: 70, type: 'structuralScrew6', label: 'king stud–header' });
    // a wide header works as one beam: the planks screwed together
    if (i && o.hO) for (let n = Math.max(2, Math.ceil((o.u1 - o.u0) / 400)), j = 0; j < n; j++) for (const dz of [30, hO - 30]) A.screw([o.u0 + 40 + (j * (o.u1 - o.u0 - 80)) / (n - 1), v1, zLow1 + dz], [0, -1, 0], { through: ts, receive: ts, insertion: 35, type: 'structuralScrew5', label: 'header plank–header plank' });
  }
  ld.push({ h: true, u0: o.u0 - k, u1: o.u1 + k, z0: zLow1, z1: zh1, shallow: plies * ts < ws - 5 });   // shallow: does not reach the inside
  // a narrow opening between two studs still gets one cripple above and below, for the cladding
  const reg = o.hO && !regPos.some((u) => u > o.u0 + 5 && u + ts < o.u1 - 5) ? [...regPos, (o.u0 + o.u1 - ts) / 2] : regPos;
  // noggings above the lintel up to the top rail
  for (const su of reg) if (su > o.u0 - k + 5 && su + ts < o.u1 + k - 5 && zb0 - zh1 > 60 && !(c.lining && (su < o.u0 || su > o.u1 - ts))) {
    stud('Upper cripple', su, zh1, zb0, o.hO ? { lower: false } : { lowerThrough: hO, lowerName: 'header' });
    // a high header: at an angle from both sides of the cripple, not from below through the whole header
    if (o.hO) for (const [s, dv] of [[1, 24], [-1, 66]]) A.screw([s > 0 ? su : su + ts, dv, zh1 + 40], [s * 0.6, 0, -0.8], { through: 50, receive: hO, insertion: 40, type: 'structuralScrew5', label: 'upper cripple–header (at an angle)' });
  }
  // bracing sheets end beside the opening: above the header their edge needs timber as well
  if (c.lining && zb0 - zh1 > 3) {
    const short = zb0 - zh1 <= 60, edge = Array.from({ length: jacks }, (_, j) => [o.u0 - (j + 1) * ts, o.u1 + j * ts]).flat();
    // little room above the header: short blocks, screwed through the top rail into the header
    for (const su of short ? [...edge, ...reg.filter((u) => u >= o.u0 && u <= o.u1 - ts)] : edge) stud('Upper cripple', su, zh1, zb0, { lower: false, ...(short ? { into: hO, vs: [28, 66] } : {}) });
  }
  if (o.kind !== 'window') return;
  // sill rail under the window and noggings below it
  A.block('Sill rail', `45x${ws}`, [o.u0, 0, zLow0 - ts], [o.u1, ws, zLow0], KV);
  ld.push({ h: true, u0: o.u0, u1: o.u1, z0: zLow0 - ts, z1: zLow0 });
  for (const [ue, d] of [[o.u0 - ts, 1], [o.u1 + ts, -1]]) for (const dv of [-25, 25]) A.screw([ue, mid + dv, zLow0 - 22.5], [d, 0, 0], { through: ts, receive: o.u1 - o.u0, insertion: 70, type: 'structuralScrew6', label: 'jack stud–sill rail' });
  for (const su of reg) if (su > o.u0 + 5 && su + ts < o.u1 - 5) stud('Lower cripple', su, zs1, zLow0 - ts, { upperName: 'sill rail' });
}

/**
 * One wall (assembly) in local axes: u along the wall, v inwards (v = 0: outside of the framing), z up. Bottom rail (interrupted
 * at the door), studs at 600 centres, top rail; framing around the openings.
 */
export function wall(c, name, A, u0, u1, open) {
  const { b, ts, ws, zV, zTop, nTop = 1, KV, members } = c, mid = ws / 2, size = `45x${ws}`;
  const ld = []; members.set(name, ld);
  b.begin(`Wall ${name}`, 'bottom plate, studs c/c 600, top rail; framing round the openings');
  const zs1 = zV + ts, zb0 = zTop - nTop * ts, regPos = spacing(u0, u1, ts), onStud = regPos.map((u) => u + ts / 2);
  bottomRail(c, A, { u0, u1, open, regPos, ld });
  const lower = lengths(u0, u1, onStud);
  for (const [a, e] of lower) A.block('Top rail', size, [a, 0, zb0], [e, ws, zb0 + ts], KV);
  ld.push({ h: true, u0, u1, z0: zb0, z1: zTop });
  // studs
  const stud = (name2, su, za, zc, opts = {}) => {
    A.block(name2, size, [su, 0, za], [su + ts, ws, zc], KV);
    ld.push({ u0: su, u1: su + ts, z0: za, z1: zc });
    const at = (dv, run) => [run ? besideJoint(su + 22.5, run) : su + 22.5, opts.vs ? opts.vs[dv < 0 ? 0 : 1] : mid + dv];
    // beside a door the stud stands on the floor boards: at an angle from inside and outside, nobody gets under them any more
    if (opts.lowerName === 'floor') for (const [v, d] of [[0, 1], [ws, -1]]) A.screw([su + 22.5, v, za + 28], [0, d * 0.342, -0.94], { through: 30, receive: 29, insertion: 20, type: 'structuralScrew5', label: `${name2.toLowerCase()}–floor (at an angle)` });
    else if (opts.lower !== false) for (const dv of [-25, 25]) A.screw([...at(dv), za - (opts.lowerThrough ?? ts)], [0, 0, 1], { through: opts.lowerThrough ?? ts, receive: zc - za, insertion: 60, type: kskr((opts.lowerThrough ?? ts) + 60), label: `${name2.toLowerCase()}–${opts.lowerName ?? 'bottom rail'} (from below)` });
    if (opts.upper !== false) {
      const joint = !opts.upperName && lower.length > 1 && Math.abs(su + 22.5 - lower[0][1]) < 1;
      for (const run of joint ? lower : [null]) for (const dv of [-25, 25]) A.screw([...at(dv, run), zc + (opts.upperThrough ?? ts)], [0, 0, -1], { through: opts.upperThrough ?? ts, receive: zc - za + (opts.into ?? 0), insertion: 60, type: kskr((opts.upperThrough ?? ts) + 60), label: `${opts.upperName ?? 'top rail'}–${name2.toLowerCase()}` });
    }
  };
  const free = (su) => open.every((o) => { const k = ((o.jacks ?? 1) + 1) * ts + 5; return su + ts <= o.u0 - k || su >= o.u1 + k; });
  for (const su of [...regPos, ...(c.extraStuds?.[name] ?? [])]) if (free(su)) stud('Stud', su, zs1, zb0);
  // the bracing sheet of this wall ends in the corner against the side wall: a stud behind its edge
  if (c.lining && (name === 'front' || name === 'rear')) for (const su of [u0 + ws - 5, u1 - ws + 5 - ts]) if (free(su)) stud('Corner stud', su, zs1, zb0);
  for (const o of open) opening(c, A, o, { regPos, ld, stud, zb0 });
  // second top rail, its joint away from the one below
  if (nTop > 1) for (const [a, e] of lengths(u0, u1, onStud.filter((u) => lower.length < 2 || Math.abs(u - lower[0][1]) > 1000))) {
    A.block('Upper top rail', size, [a, 0, zTop - ts], [e, ws, zTop], { ...KV, remark: 'screwed to the top rail below' });
    for (let n = Math.max(2, Math.ceil((e - a - 160) / 400) + 1), i = 0; i < n; i++) for (const dv of [-25, 25]) A.screw([a + 80 + (i * (e - a - 160)) / (n - 1) + dv * 0.4, mid + dv, zTop], [0, 0, -1], { through: ts, receive: ts, insertion: 35, type: 'structuralScrew5', label: 'upper top rail–top rail' });
  }
  b.end();
}

/** The four walls and the corner joints. */
export function walls(c) {
  const { b, X, tF, ts, ws, yw, zV, zTop, openings } = c;
  c.members = new Map();                                        // per wall the framing (for the cladding)
  const YFront = axes(b, { o: [0, -yw, 0], u: [1, 0, 0], v: [0, 1, 0] });
  const YBack = axes(b, { o: [0, yw, 0], u: [1, 0, 0], v: [0, -1, 0] });
  const yz = yw - ws;                                          // side walls between front and rear wall
  const ALeft = axes(b, { o: [-X + tF, 0, 0], u: [0, 1, 0], v: [1, 0, 0] });
  const ARight = axes(b, { o: [X - tF, 0, 0], u: [0, 1, 0], v: [-1, 0, 0] });
  wall(c, 'front', YFront, -X + tF, X - tF, openings.front);
  wall(c, 'rear', YBack, -X + tF, X - tF, openings.rear);
  wall(c, 'left', ALeft, -yz, yz, openings.left);
  wall(c, 'right', ARight, -yz, yz, openings.right);
  // corners: side wall to front/rear wall (2 structural screws at 3 heights)
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const z of [zV + 300, (zV + zTop) / 2, zTop - 300]) b.screw({ pair: true, pos: [sx * (X - tF - 22.5), sy * (yz - ts), z], dir: [0, sy, 0], through: ts, receive: ws, insertion: 80, type: 'structuralScrew6', label: 'corner: side panel–front/back wall' });
  Object.assign(c, { YFront, YBack, ALeft, ARight });
}
