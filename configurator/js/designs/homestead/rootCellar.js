// Root cellar in a slope or under a mound: frames of heavy treated posts and beams every 400 mm, planks behind them that the soil
// presses on, a membrane over it all, a boarded front with a door and two vent pipes. Preliminary design.
import { axes, distribution } from '../../blocks/basis.js';
import { framedDoor } from '../../blocks/door.js';
import { doorTrim } from '../../blocks/doorTrim.js';
import { number, snowParameter } from '../../blocks/parameters.js';
import { reportPreliminary } from '../../blocks/permit.js';
import { roundShape } from '../../blocks/roundShape.js';
import { template } from '../../language.js';

const P = 145, B = 45, F = 95, G = { groups: ['pressureTreated'] };   // posts and beams; planks; floor struts
const STOP = 190, SOIL = 18, K0 = 0.45, PITCH = 400;   // kN/m³ and earth pressure at rest of drained gravel; spacing of the frames; STOP: length of a stop block

export default {
  id: 'rootCellar', name: 'Root cellar with a turf roof', sv: 'Jordkällare med torvtak', category: 'Outbuildings', outside: true,
  description: 'Cellar of heavy treated timber under a mound of soil: cool, dark and moist all year, so potatoes, carrots, cabbage and apples keep until spring without electricity.',
  parameters: [
    number('width', 'Width inside', 1500, 2100, 1800), { id: 'bays', label: 'Length (bays of 400 mm)', group: 'Dimensions', type: 'number', min: 4, max: 10, step: 1, defaultValue: 6 },
    number('cover', 'Soil on the roof', 300, 500, 400, { step: 50, hint: 'less soil: put 100 mm of insulation under it' }), snowParameter(),
  ],
  groups: () => ['pressureTreated', 'structural', 'panel'],
  fixMat: () => 'hotDipGalvanised',
  build(p, b) {
    const xi = p.width / 2, xo = xi + P, H = F + 2000, n = p.bays + 1, Y = ((n - 1) * PITCH) / 2, zT = H + P;      // Y: centre of the end frames
    const ys = Array.from({ length: n }, (_, i) => -Y + i * PITCH), yo = Y + P / 2;
    const k = { b, p, xi, xo, H, ys, Y, yo, zT, door: { u0: -410, u1: 410, z1: F + 1850 } };
    frames(k); endPosts(k); planks(k); roof(k); door(k); vents(k); report(k);
  },
};

/** Post and beam every 400 mm: the beam lies on the posts and props them apart with a stop block against each post. */
function frames({ b, xi, xo, H, ys, zT }) {
  for (const y of ys) {
    b.begin('Frame', 'two posts with a beam on them, stop blocks against the posts and a strut at the floor');
    for (const s of [-1, 1]) {
      b.block({ name: 'Cellar post', section: '145x145', ...G, min: [Math.min(s * xi, s * xo), y - P / 2, 0], max: [Math.max(s * xi, s * xo), y + P / 2, H] });
      for (const d of [-35, 35]) b.screw({ pos: [s * (xi + P / 2) + d, y + d, zT], dir: [0, 0, -1], through: P, receive: 400, insertion: 95, type: 'structuralScrew8', label: 'beam–post (from above)' });
      // the soil pushes the post inwards: the stop block passes that on to the beam
      b.block({ name: 'Stop block', section: '45x145', ...G, min: [Math.min(s * xi, s * (xi - STOP)), y - P / 2, H - B], max: [Math.max(s * xi, s * (xi - STOP)), y + P / 2, H], remark: 'tight against the post' });
      for (const dx of [35, 95, 155]) for (const dy of [-38, 38]) b.screw({ pos: [s * (xi - dx), y + dy, H - B], dir: [0, 0, 1], through: B, receive: P, insertion: 55, type: 'structuralScrew6', label: 'stop block–beam (from below)' });
      for (const dy of [-25, 25]) b.screw({ pos: [s * (xi - 60), y + dy, F], dir: [s * 0.8, 0, -0.6], through: 75, receive: P, insertion: 80, type: 'structuralScrew6', label: 'floor strut–post (at an angle)' });
    }
    b.block({ name: 'Roof beam', section: '145x145', ...G, min: [-xo, y - P / 2, H], max: [xo, y + P / 2, zT] });
    b.block({ name: 'Floor strut', section: '95x95', ...G, min: [-xi, y - F / 2, 0], max: [xi, y + F / 2, F], remark: 'keeps the feet of the posts apart' });
    b.end();
  }
}

/** Extra posts in the two ends: beside the door, and in the rear wall against the soil. */
function endPosts(k) {
  const { b, xi, Y, H, door } = k;
  k.posts = [];
  const post = (x, y) => {
    k.posts.push({ x, y });
    b.block({ name: 'End post', section: '145x145', ...G, min: [x - P / 2, y - P / 2, F], max: [x + P / 2, y + P / 2, H] });
    for (const s of [-1, 1]) for (const [z, nA] of [[F, 1], [H, -1]]) if (Math.abs(x + s * (P / 2 + 70)) < xi) b.angleBracket({ c: [x + s * P / 2, y, z], nA: [0, 0, nA], nB: [s, 0, 0], explanation: 'end post on the floor strut and under the beam' });
  };
  b.begin('End posts', 'posts between floor strut and beam', { perKind: true });
  for (const s of [-1, 1]) post(s * (door.u1 + P / 2), -Y);
  const m = Math.max(2, Math.ceil((2 * xi) / 700) - 1);
  for (let i = 1; i <= m; i++) post(-xi + (i * 2 * xi) / (m + 1), Y);
  b.block({ name: 'Door header', section: '145x145', ...G, min: [door.u0, -Y - P / 2, door.z1], max: [door.u1, -Y + P / 2, door.z1 + P] });
  for (const s of [-1, 1]) for (const dz of [40, 105]) b.screw({ pos: [s * (door.u1 - 70), -Y + P / 2, door.z1 + dz], dir: [s * 0.8, -0.6, 0], through: 88, receive: P, insertion: 55, type: 'structuralScrew6', label: 'door header–end post (at an angle)' });
  b.end();
}

/** Lying planks outside the posts: the soil presses them on; two screws per crossing hold them meanwhile. */
function planks(k) {
  const { b, xo, ys, yo, zT, xi, door } = k;
  const rows = distribution(0, zT, 145, 0, 'equal');
  for (const s of [-1, 1]) {
    b.begin('Side wall', 'lying planks outside the posts');
    for (const q of rows) {
      b.block({ name: 'Wall plank', section: '45x145', ...G, rip: q.rip, ripCuts: q.rip ? 1 : 0, min: [Math.min(s * xo, s * (xo + B)), -yo, q.a0], max: [Math.max(s * xo, s * (xo + B)), yo, q.a1], remark: 'joints on a post, staggered' });
      for (const y of ys) for (const f of [0.25, 0.75]) b.screw({ pos: [s * (xo + B), y + (f < 0.5 ? -40 : 40), q.a0 + f * (q.a1 - q.a0)], dir: [-s, 0, 0], through: B, receive: P, insertion: 55, type: 'structuralScrew6', label: 'wall plank–post' });
    }
    b.end();
  }
  const end = (name, s, spans) => {
    b.begin(name, s < 0 ? 'lying planks with the door opening' : 'lying planks outside the end posts');
    for (const q of rows) for (const [u0, u1] of spans(q)) {
      b.block({ name: 'End plank', section: '45x145', ...G, rip: q.rip, ripCuts: q.rip ? 1 : 0, min: [u0, s < 0 ? -yo - B : yo, q.a0], max: [u1, s < 0 ? -yo : yo + B, q.a1] });
      const at = [-xi - P / 2, xi + P / 2, ...k.posts.filter((e) => Math.sign(e.y) === s && q.a0 + 20 > F && q.a1 - 20 < k.H).map((e) => e.x)].filter((x) => x > u0 && x < u1);
      for (const x of at) for (const f of [0.25, 0.75]) b.screw({ pos: [x + (f < 0.5 ? -40 : 40), s * (yo + B), q.a0 + f * (q.a1 - q.a0)], dir: [0, -s, 0], through: B, receive: P, insertion: 55, type: 'structuralScrew6', label: 'end plank–post' });
    }
    b.end();
  };
  const X = xo + B;
  end('Rear wall', 1, () => [[-X, X]]);
  end('Front wall', -1, (q) => (q.a1 > F + 20 && q.a0 < door.z1 ? [[-X, door.u0], [door.u1, X]] : [[-X, X]]));
}

function roof(k) {
  const { b, xo, ys, yo, zT } = k, X = xo + B, y0 = -yo - B - 150, y1 = yo + B;
  b.begin('Roof', 'planks over the beams, two screws per crossing');
  for (const q of distribution(-X, X, 145, 0, 'equal')) {
    b.block({ name: 'Roof plank', section: '45x145', ...G, rip: q.rip, ripCuts: q.rip ? 1 : 0, min: [q.a0, y0, zT], max: [q.a1, y1, zT + B], remark: 'joints on a beam, staggered' });
    const e = (q.a1 - q.a0) / 4, xa = Math.max(q.a0 + e, -xo + 25), xc = Math.min(q.a1 - e, xo - 25);
    for (const y of ys) for (const x of [xa, xc]) b.screw({ pos: [x, y + (x === xa ? -35 : 35), zT + B], dir: [0, 0, -1], through: B, receive: P, insertion: 60, type: 'structuralScrew6', label: 'roof plank–beam' });
    for (const x of [q.a0 + e, q.a1 - e]) b.screw({ pos: [x, y0 - B, zT + 22], dir: [0, 1, 0], through: B, receive: 300, insertion: 75, type: 'structuralScrew6', label: 'turf board–roof plank' });
  }
  // edge board at the front holds the soil
  b.block({ name: 'Turf board', section: '45x195', groups: ['structural'], min: [-X, y0 - B, zT - 5], max: [X, y0, zT + 190], remark: 'holds the edge of the turf; linseed paint, replace it when it rots' });
  b.end();
  const z = zT + B, c = '#26272a';
  b.cladding({ name: 'Rubber membrane (EPDM)', poly: [[-X, y0, z], [X, y0, z], [X, y1, z], [-X, y1, z]], n: [0, 0, 1], as: [0, 1, 0], t: 2, colour: c, kg: 4 });
  for (const s of [-1, 1]) b.cladding({ name: 'Rubber membrane (EPDM)', poly: [[s * X, -yo, 0], [s * X, y1, 0], [s * X, y1, z], [s * X, -yo, z]], n: [s, 0, 0], as: [0, 1, 0], t: 2, colour: c, kg: 4 });
  b.cladding({ name: 'Rubber membrane (EPDM)', poly: [[-X, y1, 0], [X, y1, 0], [X, y1, z], [-X, y1, z]], n: [0, 1, 0], as: [1, 0, 0], t: 2, colour: c, kg: 4 });
  const L = (y1 - y0) / 1000, m2 = (2 * X / 1000 + 2 * z / 1000 + 0.6) * (L + z / 1000 + 0.3);
  b.article('epdm', Math.ceil(m2), 'one piece over the roof and down the two sides and the rear, 300 mm out over the drain');
  b.article('drainSheet', Math.ceil(m2), 'outside against the membrane; protects it and leads water to the drain');
  b.article('drainPipe', Math.ceil(2 * L + (2 * X) / 1000 + 3), 'round the foot, in washed gravel, falling to daylight');
}

function door(k) {
  const { b, yo, door: D } = k, A = axes(b, { o: [0, -yo - B, 0] }), u0 = D.u0 - 25, u1 = D.u1 + 25, z0 = F + 55, z1 = D.z1 + 30;
  b.begin('Trim beside the opening', 'as thick as the door, screwed on from the front');
  for (const [a, c] of [[u0 - 98, u0 - 3], [u1 + 3, u1 + 98]]) doorTrim(A, { u0: a, u1: c, z0, z1, wall: B });
  b.end();
  b.begin('Door', 'overlay door with the frame on the inside, opens outwards');
  framedDoor(A, { u0, u1, z0, z1, v: 0, size: '22x95', boards: distribution(u0, u1, 95, 2, 'equal').map((q) => [q.a0, q.a1]), casing: 'inside', casingU: [D.u0 + 6, D.u1 - 6], casingZ: [z0 + 10, D.z1 - 8], hingeExplanation: 'on the rails; short leaf on the trim beside the door' });
  b.hardware({ id: 'pullHandle', pos: A.p(u1 - 60, -22, 1050), n: A.d(0, -1, 0), as: A.d(0, 0, 1), size: [150, 30, 30], label: 'door handle' });
  b.hardware({ id: 'pullHandle', pos: A.p(D.u1 - 60, 22, 1050), n: A.d(0, 1, 0), as: A.d(0, 0, 1), size: [150, 30, 30], label: 'door handle (inside)' });
  b.hardware({ id: 'hasp', pos: A.p(u1 - 14, -22, 1200), n: A.d(0, -1, 0), as: A.d(1, 0, 0), size: [110, 35, 4], label: 'hasp', explanation: 'closes from outside; never lock it with someone in it' });
  b.end();
  b.article('sealStrip', 1, 'round the door');
}

function vents({ b, yo, zT, p, xi }) {
  const top = zT + B + p.cover + 500;
  for (const [x, y, z0] of [[-xi + 120, -yo + 272, 300], [xi - 120, yo - 272, zT - 60]]) {
    b.hole({ pos: [x, y, zT + B], dir: [0, 0, -1], d: 115, L: B, label: 'vent pipe Ø110' });
    roundShape(b, 'Vent pipe Ø110', [x, y, z0], 2, 55, top - z0, '#8d9296');
  }
  b.article('ventPipe110', 2, 'one from just above the floor, one from under the roof, both with a cap, mesh and a slide');
}

function report({ b, p, xi, H, yo, xo, zT }) {
  const sp = PITCH / 1000, h = (H - F / 2) / 1000, qr = (SOIL * (p.cover / 1000) + 0.8 * p.snow + 0.6) * sp, W = p.width / 1000 + 0.1;
  // post between floor strut and beam: soil pressure from w0 at the beam to w1 at the floor (kN/m); M = w0 h²/8 + (w1 − w0) h²/(9 √3)
  const w0 = SOIL * K0 * (p.cover / 1000 + 0.19) * sp, w1 = w0 + SOIL * K0 * h * sp, M = (w0 * h * h) / 8 + ((w1 - w0) * h * h) / 15.6;
  b.bending({ name: 'Post (soil pressure)', L: h * 1000, t: P, w: P, P: (4000 * M) / h, duration: 'permanent' });
  b.bending({ name: 'Wall plank at the floor (soil pressure)', L: PITCH - P, t: B, w: 145, P: 0.625 * SOIL * K0 * (h + 0.6) * 0.145 * 1000 * (sp - 0.145), duration: 'permanent' });
  b.bending({ name: 'Roof beam (soil and snow)', L: W * 1000, t: P, w: P, P: 0.625 * qr * 1000 * W, duration: 'permanent' });
  b.bending({ name: 'Roof planks (soil and snow)', L: PITCH, t: B, w: 145, P: 0.625 * (qr / sp) * 0.145 * 1000 * sp, duration: 'permanent' });
  b.infoLine('Room inside (W × D × H)', `${p.width} × ${Math.round(2 * yo)} × 2000 mm`);
  b.infoLine('Outside dimension, without soil (W × D × H)', `${Math.round(2 * (xo + B))} × ${Math.round(2 * yo + 2 * B + 195)} × ${Math.round(zT + 190)} mm`);
  b.infoLine('Soil', template('about {m3} m³ over and against it, {t} tonnes', { m3: Math.round((2 * xo / 1000 + 3) * (2 * yo / 1000 + 1.5) * 1.6), t: Math.round((2 * xo / 1000 + 3) * (2 * yo / 1000 + 1.5) * 1.6 * 1.8) }));
  reportPreliminary(b);
  b.message('info', 'Danger: collapse and a trench that caves in kill people. Dig with sloping sides, never stand between a vertical trench wall and the frame, and fill the soil in layers on both sides at the same time, by hand near the walls.');
  b.message('info', 'Only in ground that drains, above the highest groundwater; fill at least 500 mm of washed gravel against the walls, because clay presses twice as hard. Never drive or park on it, and no trees on it. Check the posts with a screwdriver every year: treated timber in soil lasts 20 to 30 years, not for ever.');
  b.message('info', 'Mind your head and your feet: the door is low and has a high threshold that keeps water and cold out. Paint the edge of the header and the threshold in a light colour.');
  b.message('info', 'Climate: 2–6 °C and 90 % humidity. Leave the floor as gravel on soil and wet it when the air is dry. Open the slides on cold nights in autumn, close them in hard frost. Hang a second door or a thick curtain 600 mm behind the first.');
  b.message('info', 'Apples and pears give off ethylene, which makes potatoes sprout: store them apart. Carbon dioxide can collect at the floor: air the cellar before you go in for longer and keep the vents open.');
  b.size('front', [-xi, 0, 0], [xi, 0, 0], 'h', 'lower', 0);
  b.size('front', [-xo - B, 0, 0], [xo + B, 0, 0], 'h', 'lower', 1);
  b.size('front', [-xo - B, 0, 0], [-xo - B, 0, zT + B], 'v', 'left', 0);
  b.size('side', [0, -yo, 0], [0, yo, 0], 'h', 'lower', 0);
  b.step('Let a structural engineer check the design for your soil. Have the hole dug with sloping sides, and lay 200 mm of compacted crushed stone with a drain round it.');
  b.step('Put each frame together lying down: two posts, the beam on top, the floor strut between the feet and the stop blocks tight against the posts.');
  b.step('Stand the frames every 400 mm on paving slabs, plumb them and shore them with planks until the walls are on.');
  b.step('Set the end posts and the door header, then screw the planks on outside: sides, rear, front and roof.');
  b.step('Lay the membrane in one piece, sleeves round the two pipes, then the drain sheet. Check that no screw point sticks out.');
  b.step('Fill with drained gravel (16–32) against the walls and soil behind it, in layers of 200 mm on both sides in turn. Put the turf on last. Screw the trim beside the door opening, hang the door, fill the floor with gravel up to the struts and set shelves free from the walls.');
}
