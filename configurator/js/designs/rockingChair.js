// Rocking chair: the arm boxes and sloping back of the sofa (block armBox.js) on two runners.
//  - runner: two layers of 21 mm boards, each layer from short pieces cut to the arc, joints staggered by half a piece, glued and screwed
//    like the rim of a wooden wheel. No piece turns more than about 7° from the grain, so nothing breaks along short grain;
//  - runner against the inside of the legs: a carriage bolt M10 and two screws per leg;
//  - the arc is a circle with its centre above the centre of gravity of the person: the chair always rolls back to its rest position. The
//    centre lies a little in front of the person, so the chair rests leaning back.
import { rad, volume } from '../core/geo.js';
import { axes, cornerBlock, cornerCleat, layer } from '../blocks/basis.js';
import { ARM, BACK, CAP, armBox, backPlane, slopingBack } from '../blocks/armBox.js';
import { finishParameter, number } from '../blocks/parameters.js';

const T = 21, RUNNER = 110, BOLT = 66, REST = 4;              // height of the runner, bolts above its lower edge; rest position in degrees
const deg = (a) => (a * 180) / Math.PI;

export default {
  id: 'rockingChair', name: 'Rocking chair', sv: 'Gungstol', category: 'Living room', outside: false,
  description: 'Rocking chair in solid pine with wide armrests and a high back. The runners are glued up from short boards in two layers, so you can make them at home without bending wood and without weak short grain.',
  parameters: [
    number('width', 'Seat width', 500, 620, 540, { hint: 'between the armrests' }),
    number('seatHeight', 'Seat height', 380, 440, 400, { hint: 'the front edge comes about 3 cm higher when you lean back' }),
    number('seatDepth', 'Seat depth', 440, 540, 480),
    { id: 'backAngle', label: 'Back angle', group: 'Dimensions', type: 'number', unit: '°', min: 96, max: 108, step: 1, defaultValue: 103, hint: `angle between seat and back; leaning back adds ${REST}°` },
    number('backHeight', 'Backrest height', 600, 800, 700, { hint: 'measured along the back; 700 supports the head of most people' }),
    number('radius', 'Radius of the runners', 950, 1250, 1050, { hint: 'smaller rocks slowly and far, larger rocks short and quickly' }),
    finishParameter('furnitureOil'),
  ],
  groups: () => ['planed', 'structural'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const A = axes(b), xi = p.width / 2, zs = p.seatHeight, zS = zs - 95, zArm = zs + 220 - T, R = p.radius;
    const yF = -p.seatDepth / 2 - 90, yB = yF + p.seatDepth;
    const V = backPlane({ yB, z0: zs, beta: rad(p.backAngle - 90), L: p.backHeight - T }), yR = Math.ceil(V.yAt(zArm - 10, BACK.board + BACK.rail + BACK.stile) + 6);
    // centre of gravity of a sitting person: 190 mm in front of the back, 200 mm above the seat
    const G = { y: yB - 190, z: zs + 200 }, yc = G.y - (R - G.z) * Math.tan(rad(REST));
    const c = { p, b, A, xi, zs, zS, zArm, yF, yB, yR, V, G, yc, R };
    Object.assign(c, runnerPlan(c));
    if (!c.bolts) { b.message('error', 'No place for the bolts between the joints of the runner: change the radius or the seat depth a little.'); b.abort(); return; }
    for (const s of [-1, 1]) armBox(A, { s, xi, yF, yR, railY: yF + 45, zS, zArm, feet: c.feet, slats: false, name: 'Side of the chair' });
    seat(c);
    slopingBack(A, V, { xi, zS, zSeat: zs, zArm });
    for (const s of [-1, 1]) runner(c, s);
    stretcher(c);
    finish(c);
  },
};

/** Angles of the runner, its joints and the places of the bolts. Angle 0 is straight below the centre, positive to the rear. */
function runnerPlan({ yF, yR, yc, R }) {
  const at = (y) => Math.asin((y - yc) / R), zAt = (y) => R - Math.sqrt(R * R - (y - yc) ** 2);
  const legs = [[yF, yF + 95], [yR - 70, yR]], feet = legs.map(([y0, y1]) => Math.ceil(Math.max(zAt(y0), zAt(y1)) + 6));
  const atBolt = (y) => Math.asin((y - yc) / (R - BOLT)), zBolt = (y) => R - (R - BOLT) * Math.cos(atBolt(y));   // on the line of the bolts
  // front and rear end a little further out until every bolt stays ≥ 42 mm from the joints and from the end of the leg
  let best = null;
  for (let e0 = 0; e0 <= 60; e0 += 10) for (let e1 = 0; e1 <= 80; e1 += 10) {
    const a0 = at(yF - 60 - e0), a1 = Math.max(at(yR + 200), rad(30)) + e1 / R;   // the rear end decides how far the chair can rock back
    const n = Math.max(4, Math.ceil(((a1 - a0) * R) / 250)), step = (a1 - a0) / n;
    const joints = [Array.from({ length: n + 1 }, (_, i) => a0 + i * step), [a0, ...Array.from({ length: n }, (_, i) => a0 + (i + 0.5) * step), a1]];
    const inner = joints.flatMap((l) => l.slice(1, -1)), free = (y) => Math.min(...inner.map((q) => Math.abs(q - atBolt(y)) * (R - BOLT)));
    const bolts = legs.map(([y0, y1], i) => Array.from({ length: y1 - y0 - 43 }, (_, k) => y0 + 22 + k).filter((y) => zBolt(y) - feet[i] >= 41).sort((p, q) => free(q) - free(p))[0]);
    const room = Math.min(...bolts.map((y) => (y === undefined ? 0 : free(y))));
    if (!best || room > best.room + 3) best = { room, a0, a1, n, step, joints, bolts };
  }
  return { ...best, bolts: best.room >= 42 ? best.bolts : null, feet, at, atBolt, zBolt, legs };
}

/** One runner: two layers of short boards on edge, against the inside of the legs. */
function runner(c, s) {
  const { b, xi, yc, R, joints, bolts, step } = c, x0 = xi + 45 - 2 * T, r1 = R - RUNNER, pt = (a, r) => [yc + r * Math.sin(a), R - r * Math.cos(a)];
  b.begin('Rocking runner', 'two layers of short boards 21 × 118, joints staggered, glued and screwed; sawn to the arc afterwards');
  joints.forEach((js, k) => {
    const x = s > 0 ? x0 + k * T : -(x0 + k * T) - T;
    for (let i = 0; i + 1 < js.length; i++) {
      const [u0, u1] = [js[i], js[i + 1]], m = Math.max(3, Math.round(((u1 - u0) / step) * 6)), mid = (u0 + u1) / 2;
      const arc = Array.from({ length: m + 1 }, (_, j) => pt(u0 + ((u1 - u0) * j) / m, R)), end = (i === 0 && k === 0) || (i === js.length - 2 && k === 0);
      const cut = +(deg(u1 - u0) / 2).toFixed(1);
      b.part({ name: 'Runner board', section: '21x118', poly: [...arc, pt(u1, r1), pt(u0, r1)].map(([y, z]) => [x, y, z]), n: [1, 0, 0], as: [0, Math.cos(mid), Math.sin(mid)], angleA: cut, angleB: cut, glued: true,
        remark: `${end ? 'end piece; round off the end · ' : ''}lower edge sawn to radius ${R} mm after gluing; grain along the piece` });
    }
  });
  // screws between the layers from inside, in every half piece above and below, away from the bolts
  const all = [...new Set(joints.flat().map((q) => q.toFixed(6)))].map(Number).sort((p, q) => p - q);
  for (let i = 0; i + 1 < all.length; i++) for (const [f, r] of [[0.3, R - 28], [0.7, R - 72]]) {
    const a = all[i] + f * (all[i + 1] - all[i]), [y, z] = pt(a, r);
    if (bolts.some((yb) => Math.hypot(y - yb, z - c.zBolt(yb)) < 22)) continue;
    b.screw({ pos: [s * x0, y, z], dir: [s, 0, 0], through: T, receive: T, insertion: 14, type: 'woodScrew', label: 'runner layers (from inside, + glue)' });
  }
  b.glue(6);
  b.end();
  // to the legs: a carriage bolt with its head outside, and two screws from inside
  bolts.forEach((yb, i) => {
    const [y0, y1] = c.legs[i], zb = c.zBolt(yb);
    b.bolt({ pos: [s * (xi + ARM), yb, zb], dir: [-s, 0, 0], clamp: 45 + 2 * T, label: 'leg–runner' });
    for (const [y, r] of [[y0 + 14, R - 86], [y1 - 14, R - 86]]) {
      const z = R - Math.sqrt(r * r - (y - yc) ** 2);
      if (Math.hypot(y - yb, z - zb) < 18) continue;
      b.screw({ pos: [s * x0, y, z], dir: [s, 0, 0], through: 2 * T, receive: 45, insertion: 35, type: 'structuralScrew5', label: 'runner–leg (from inside, + glue)' });
    }
    b.glue(1);
  });
}

/** Seat: front and rear rail with corner blocks, boards across between the side rails on corner cleats. */
function seat(c) {
  const { b, A, xi, yF, zs, zS, V } = c, y0 = yF + 45, y1 = V.yAt(zS, BACK.board + BACK.rail) - 2, zb = zs - T, yE = Math.min(V.yAt(zb, BACK.board + BACK.rail) - 4, y1);
  A.block('Front seat rail', '45x95', [-(xi + 45), yF, zS], [xi + 45, y0, zs], { visible: 'front', remark: 'round over the top edge well: the hollow of the knees rests on it' });
  A.block('Rear seat rail', '45x95', [-xi, y1 - 45, zS], [xi, y1, zb], { rip: 95 - T, ripCuts: 1, remark: 'under the seat boards' });
  for (const s of [-1, 1]) for (const [y, e] of [[y0, -1], [y1 - 90, 1]])
    cornerBlock(A, { from: [s * (xi - 45), y, zS], to: [s * xi, y + 45, zb - 33], targets: [{ dir: [s, 0, 0], thickness: 45, label: 'block–seat side rail' }, { dir: [0, e, 0], thickness: 45, label: 'block–seat rail' }] });
  b.begin('Seat', 'boards screwed onto three cleats from below; dropped in between the rails and screwed to them from inside');
  const remark = 'against the rail, 21 mm below the top of the seat; glue and screw', AY = A.sub({ u: [0, 1, 0], v: [1, 0, 0] });
  for (const s of [-1, 1]) cornerCleat(AY, { name: 'Seat cleat', u0: y0, u1: y1 - 45, v: s * xi, side: -s, z: zb, outside: false, receive: 45, label: 'seat cleat–side rail (+ glue)', remark });
  cornerCleat(A, { name: 'Seat cleat', u0: -xi + T, u1: xi - T, v: y1 - 45, side: -1, z: zb, outside: false, receive: 45, label: 'seat cleat–rear seat rail (+ glue)', remark });
  layer(A, { name: 'Seat board', visible: 'upper', size: '21x95', s: [-xi, xi], r: [y0, yE], surface: zb, distribution: 'equal', gap: 4, label: 'seat board–seat cleat', filter: /Seat cleat/, extra: { remark: 'round over the edges' } });
  b.end();
  b.bending({ name: 'Seat boards (person of 100 kg on 3 boards)', L: 2 * xi, t: T, w: 90, n: 3, P: 1000 });
}

/** Two stretchers between the runners: they keep the runners parallel. */
function stretcher(c) {
  const { b, A, xi, yc, R, legs, joints, at } = c, x = xi + 45 - 2 * T, inner = joints.flatMap((l) => l.slice(1, -1));
  const [a, e] = [legs[0][1] + 40, legs[1][0] - 40];
  for (const f of [0.12, 0.88]) {
    // away from the joints of the runner
    const near = Array.from({ length: 61 }, (_, i) => a + f * (e - a) + (i - 30)).sort((p, q) => Math.min(...inner.map((j) => Math.abs(at(q) - j))) - Math.min(...inner.map((j) => Math.abs(at(p) - j))));
    const y = near[0], z = R - Math.sqrt((R - 58) ** 2 - (y - yc) ** 2);
    A.block('Stretcher', '45x45', [-x, y - 22.5, z - 22.5], [x, y + 22.5, z + 22.5], { remark: 'round over the edges' });
    for (const s of [-1, 1]) {
      for (const d of [-10, 10]) b.screw({ pos: [s * (xi + 45), y + d, z + d], dir: [-s, 0, 0], through: 2 * T, receive: 200, insertion: 55, type: 'structuralScrew5', label: 'runner–stretcher (countersunk + wood plug, + glue)' });
      b.glue(1);
    }
  }
  b.article('woodDowel', 8, 'wood plugs Ø10 over the countersunk screws in the runners (glue in, plane flush)');
}

/** Rocking: rest position with and without a person, tipping at both ends of the runners; sizes, info and steps. */
function finish(c) {
  const { p, b, xi, zs, zArm, yF, yB, V, G, yc, R, a0, a1, n } = c, z = (v) => Math.round(v), X = xi + CAP, top = V.Q(V.L, 0, 0);
  // the chair turned so that it stands on the point of the runner at angle a: y (from that point) and height of a point of the chair
  const turned = (y, h, a) => [(y - yc) * Math.cos(a) + (h - R) * Math.sin(a), R - (y - yc) * Math.sin(a) + (h - R) * Math.cos(a)];
  const m = b.parts.map((d) => [volume(d) * b.cat.density(d.group), d.middle]), M = m.reduce((t, [w]) => t + w, 0), cog = [1, 2].map((i) => m.reduce((t, [w, q]) => t + w * q[i], 0) / M);
  const empty = deg(Math.atan((cog[0] - yc) / (R - cog[1])));
  b.tilt({ name: 'rocked back to the end of the runners, with a pull of 10 kg on the top of the back', P: 98, armLoad: turned(top[1], top[2], a1)[1], armWeight: Math.max(1, -turned(G.y, G.z, a1)[0]), extraKg: 75, advice: 'Larger seat depth, lower back or a smaller radius.' });
  b.tilt({ name: 'rocked forward to the end of the runners, pressing 30 kg on the front of the armrests to stand up', P: 300, armLoad: Math.max(1, -turned(yF - 15, zArm, a0)[0]), armWeight: Math.max(1, turned(G.y, G.z, a0)[0]), extraKg: 45, advice: 'Smaller seat depth.' });
  b.bending({ name: 'Back rails (leaning with 40 kg)', L: 2 * xi, t: 45, w: 70, n: 2, P: 400 });
  // the runner between its rear end and the rear leg, with the whole weight on the end; one of the two layers has a joint there
  b.bending({ name: 'Rocking runner (rocked back, 120 kg on the ends of both runners; only one layer counted)', L: (a1 - c.at(c.bolts[1])) * R, t: RUNNER, w: T, P: 600, kind: 'cantilever' });
  if (empty > 14 || empty < -4) b.message('warning', `Without a person the chair leans ${z(Math.abs(empty))}° ${empty > 0 ? 'back' : 'forward'}. Change the radius or the seat depth.`);
  b.message('info', 'Keep feet, small children and pets away from the runners while you rock, and keep 40 cm free behind the chair. The runners leave marks on soft floors: glue a strip of felt or leather under them.');
  b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
  b.size('front', [-xi, 0, zArm + T], [xi, 0, zArm + T], 'h', 'upper', 0);
  b.size('front', [-X, 0, 0], [-X, 0, top[2]], 'v', 'left', 0);
  b.size('side', [0, yc + R * Math.sin(a0), 0], [0, yc + R * Math.sin(a1), 0], 'h', 'lower', 0);
  b.size('side', [0, yF, 0], [0, yF, zs], 'v', 'left', 0);
  b.infoLine('Outside dimension (W × D × H)', `${2 * X} × ${z(yc + R * Math.sin(a1) - Math.min(yF - 15, yc + R * Math.sin(a0)))} × ${z(top[2])} mm (standing level, as drawn)`);
  b.infoLine('Runners', `radius ${R} mm, ${z((a1 - a0) * R)} mm long; layers of ${n} and ${n + 1} boards, the grain turns at most ${((deg(a1 - a0) / n) / 2).toFixed(1)}°`);
  b.infoLine('Rest position', `with a person ${REST}° back, without ${Math.abs(empty).toFixed(0)}° ${empty >= 0 ? 'back' : 'forward'}; back angle then ${p.backAngle + REST}°`);
  b.infoLine('Rocking', `${z(deg(a1)) - REST}° further back and ${z(-deg(a0)) + REST}° forward before the end of the runners`);
  b.step(`Draw the runner full size on hardboard: a circle of radius ${R} mm with a lath and a nail, the joints square to it, and the places of the legs. The arc is right when both runners roll evenly over a flat floor.`);
  b.step('Runners: cut the short boards at the angle of the list. Glue and screw the second layer onto the first with the joints staggered by half a piece. Saw the lower edge to the arc with a jigsaw, then clamp both runners together and plane and sand them to the same shape. Round off both ends.');
  b.step('Sides (left and right mirrored): lay the legs flat, glue and screw the seat side rail and the upper arm rail onto them from inside, then the arm board from below.');
  b.step('Glue the runners against the inside of the legs, drill the holes Ø11 through leg and runner, put the carriage bolts in from outside and drive the screws from inside. Set the two stretchers between the runners, with a wood plug over each screw.');
  b.step('Join the sides with the front and rear seat rail and corner blocks. Screw the seat boards from below onto the three seat cleats on the bench, with 4 mm between them, drop the seat in between the rails and glue and screw the cleats to the rails from inside.');
  b.step('Back: screw the boards onto the two rails from behind and fit the capping board. Glue and screw the two stiles onto it from behind, set the back between the sides and screw the stiles from inside to the side rails.');
  b.step('Try the chair on a flat floor before you finish it. When it leans too far back, plane nothing: move your weight first, then put a thin felt strip under the rear half of the runners. Oil the wood.');
}
