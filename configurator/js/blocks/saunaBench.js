// Sauna benches (bastulavar) on two levels against a wall at y = 0, sticking out to −y, on the floor z = 0: frames of studs, seat slats
// screwed from below, optional backrest. Used by the loose sauna bench and, through translated(), by the sauna building.
import { distributeBoards, screwsAcross } from './distribute.js';

/** p: length, heightUpper, depthUpper, lowerBench, heightLower, depthLower, back. frame: name of the frames. Returns the number of frames. */
export function saunaBenches(b, p, frame = 'Rafter') {
  const L = p.length, X = L / 2, lath = '28x90', tl = 28, reg = '45x70';
  const Hb = p.heightUpper, Db = p.depthUpper, Ho = p.heightLower, Do = p.depthLower, lower = p.lowerBench;
  // frames at most 600 mm apart
  const n = Math.max(2, Math.ceil((L - 45) / 600) + 1);
  const xs = Array.from({ length: n }, (_, i) => -X + 20 + (i * (L - 40 - 45)) / (n - 1));   // left side of the frame
  const zLb = Hb - tl;                                    // top of the upper bearer
  const zLo = Ho - tl;
  for (const [ix, x0] of xs.entries()) {
    const xn = ix === xs.length - 1 ? x0 - 45 : x0 + 45;   // adjoining layer (last frame: inside)
    const xnb = ix === xs.length - 1 ? x0 - 45 : x0 + 90;  // outer face of that layer (screw head)
    const dn = ix === xs.length - 1 ? 1 : -1;
    b.begin(ix === xs.length - 1 ? `${frame} (end, mirrored)` : frame, ix === xs.length - 1 ? 'like the other frames, but frame rail and lower-bench joist on the other side of the legs' : 'rear leg, front leg and joist(s); lower-bench joist screwed next to it');
    // upper bench
    b.block({ name: 'Rear leg', section: reg, min: [x0, -70, 0], max: [x0 + 45, 0, zLb] });
    b.block({ name: 'Upper front leg', section: reg, min: [x0, -Db + 40, 0], max: [x0 + 45, -Db + 110, zLb] });
    b.block({ name: 'Upper joist', section: reg, chamfer: { direction: [0, 0, -1], size: 20 },  min: [xn, -Db + 20, zLb - 70], max: [xn + 45, 0, zLb], remark: 'round the front' });
    const bolted = (/** @type {number} */ y, /** @type {number} */ z, /** @type {string} */ label) => {
      b.bolt({ pos: [xnb, y, z - 35], dir: [dn, 0, 0], clamp: 90, d: 8, label });
      for (const e of [-1, 1]) b.screw({ pos: [xnb, y + e * 21, z - 35 + e * 17], dir: [dn, 0, 0], through: 45, receive: 45, insertion: 35, type: 'structuralScrew5', label });
    };
    for (const y of [-35, -Db + 75]) bolted(y, zLb, 'upper joist–leg');
    // connecting lath between rear and front leg, low (stiffness)
    b.block({ name: 'Frame rail', section: reg, min: [xn, -Db + 40, 150], max: [xn + 45, 0, 220] });
    for (const y of [-35, -Db + 75]) b.screw({ pair: true, pos: [xnb, y, 185], dir: [dn, 0, 0], through: 45, receive: 45, insertion: 35, type: 'structuralScrew5', label: 'frame rail–leg' });
    if (lower) {
      const yo0 = -Db - Do + 20;
      b.block({ name: 'Lower joist', section: reg, min: [xn, yo0, zLo - 70], max: [xn + 45, -Db + 110, zLo] });
      b.screw({ pair: true, pos: [xnb, -Db + 75, zLo - 35], dir: [dn, 0, 0], through: 45, receive: 45, insertion: 35, type: 'structuralScrew5', label: 'lower joist–upper front leg' });
      b.block({ name: 'Lower front leg', section: reg, min: [x0, yo0 + 20, 0], max: [x0 + 45, yo0 + 90, zLo] });
      bolted(yo0 + 55, zLo, 'lower joist–leg');
    }
    b.end();
    b.angleBracket({ c: [x0 + 45, 0, zLb - 130], nA: [1, 0, 0], nB: [0, -1, 0], explanation: 'rear leg against the wall (top)' });
  }
  // seat slats: from front to rear, 10 mm gap, 10 mm from the wall; screwed from below
  const laths = (y0, y1, z, name, joistX) => {
    for (const q of distributeBoards(y0, y1, 90, 10)) {
      b.block({ name, visible: 'upper', section: lath, groups: ['saunaRoom'], rip: q.rip, ripCuts: 1, min: [-X, q.a0, z], max: [X, q.a1, z + tl], remark: 'round over edges and end grain' });
      for (const x of joistX) for (const y of screwsAcross(q.a0, q.a1)) b.screw({ pos: [x, Math.max(y, y0 + 47), z - 70], dir: [0, 0, 1], through: 70, receive: tl, insertion: 20, type: 'structuralScrew5', label: 'seat slat from below (no hot screw head)' });
    }
  };
  const joistX = xs.map((x, i) => (i === xs.length - 1 ? x - 22.5 : x + 67.5));
  laths(-Db, p.back ? -55 : -10, zLb, 'Upper seat slat', joistX);
  if (lower) laths(-Db - Do, -Db + 35, zLo, 'Lower seat slat', joistX);
  // back: two or more upright laths on the wall with horizontal back slats
  if (p.back) {
    const z0 = Hb + 80, z1 = Hb + 600;
    b.begin('Back of the benches', 'slats screwed on from behind, before the back goes against the wall');
    for (const x0 of xs) {
      // the back rail stands on the rear leg (behind the seat slats) and goes against the wall
      b.block({ name: 'Back rail (on the wall)', section: '45x45', min: [x0, -45, zLb], max: [x0 + 45, 0, z1] });
      // angle bracket on the inside of the back rail (at the last rail on the left: not outside the bench)
      const final = x0 === Math.max(...xs);
      b.angleBracket({ c: [final ? x0 : x0 + 45, -22.5, zLb], nA: [0, 0, 1], nB: [final ? -1 : 1, 0, 0], leg: [70, 70], wide: 30, explanation: 'back rail on the joist' });
    }
    for (const q of distributeBoards(z0 + 40, z1, 90, 30)) {
      b.block({ name: 'Back slat', visible: 'front', section: lath, groups: ['saunaRoom'], rip: q.rip, ripCuts: 1, min: [-X, -45 - tl, q.a0], max: [X, -45, q.a1], remark: 'round the edges' });
      for (const x0 of xs) for (const zq of screwsAcross(q.a0, q.a1)) b.screw({ pos: [x0 + 22.5, 0, zq], dir: [0, -1, 0], through: 45, receive: tl, insertion: 18, type: 'structuralScrew5', label: 'back slat from behind (before mounting on the wall)' });
    }
    b.end();
  }
  return n;
}
