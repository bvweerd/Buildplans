// Shaving horse, English type: a bench beam laminated from three planks, a sloping work surface on it and a swinging frame –
// two arms, a jaw and a foot bar – that turns on a bolt through the beam. Push with your feet and the jaw holds the work. The
// middle plank stops at the post of the work surface (and at the single front leg): a mortise without a chisel.
import { axes, cornerCleat } from '../blocks/basis.js';
import { knee } from '../blocks/brace.js';
import { splayFrame } from '../blocks/frame.js';
import { carryInfo } from '../blocks/moving.js';
import { finishParameter, number } from '../blocks/parameters.js';
import { rad } from '../core/geo.js';

const T = 45, W = 95, IN = 22.5, OUT = 67.5, ARM = 112.5;    // planks 45 × 95; y of the planes: middle plank, beam, arms
const WORK = 35, STEP = 60, LIFT = 40;                       // work under the jaw (drawn); seat steps along and up
const R = 230;                                              // knee braces

export default {
  id: 'shavingHorse', name: 'Shaving horse', sv: 'Täljhäst', category: 'Workshop', outside: false,
  description: 'Foot-operated bench vice for drawknife and spokeshave: sit, push with your feet and the jaw holds the work. Seat adjustable along the bench and in height, jaw and pivot with extra holes.',
  parameters: [
    number('length', 'Length', 1500, 1900, 1650),
    number('bench', 'Height of the beam', 380, 480, 430, { hint: 'the seat comes 45–125 mm higher' }),
    { id: 'place', label: 'Seat: place from the front', group: 'Adjustment', type: 'number', min: 1, max: 6, step: 1, defaultValue: 3, hint: 'steps of 60 mm; legs almost straight when you push' },
    { id: 'lift', label: 'Seat: height', group: 'Adjustment', type: 'choice', defaultValue: '1', options: [{ value: '0', label: 'Low' }, { value: '1', label: 'Middle (+ 40 mm)' }, { value: '2', label: 'High (+ 80 mm)' }] },
    { id: 'slope', label: 'Slope of the work surface', group: 'Adjustment', type: 'number', unit: '°', min: 10, max: 20, step: 1, defaultValue: 15 },
    { id: 'legs', label: 'Legs', group: 'Construction', type: 'choice', defaultValue: '4', options: [{ value: '3', label: 'Three (never wobbles, also outdoors)' }, { value: '4', label: 'Four (steadier sideways)' }] },
    finishParameter('furnitureOil'),
  ],
  groups: () => ['structural', 'planed'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const X = p.length / 2, zB = p.bench, xp = -X + 500, tan = Math.tan(rad(p.slope));
    const c = { p, b, X, zB, zu: zB - W, xp, tan, x1: xp + 190, x2: xp + 285, xl: xp - 200, first: xp + 490 };
    c.under = (x) => zB + 30 + (x - c.xl) * tan;             // underside of the work surface
    c.places = Math.min(6, Math.floor((X - 160 - 145 - c.first) / STEP) + 1);
    c.place = Math.min(p.place, c.places);
    if (c.place < p.place) b.adjusted(`Seat place ${p.place} → ${c.place}: further back the seat would hang over the rear legs.`);
    c.seatX = c.first + (c.place - 1) * STEP;
    beam(c);
    legs(c);
    workSurface(c);
    swingFrame(c);
    seat(c);
    finishHorse(c);
  },
};

/** Beam: two planks with the middle plank in pieces between them, glued and screwed from both sides. */
function beam(c) {
  const { p, b, X, zB, zu, xp, x1, x2, first, places } = c, xf = p.legs === '3' ? -X + W : -X;
  b.begin('Bench beam', 'three planks glued and screwed together; the middle one leaves a slot for the post' + (p.legs === '3' ? ' and the front leg' : ''));
  for (const y of [-OUT, IN]) b.block({ name: 'Beam plank', section: '45x95', min: [-X, y, zu], max: [X, y + T, zB] });
  const pivots = [xp - 60, xp, xp + 60], seats = Array.from({ length: places + 3 }, (_, i) => first - 90 + i * STEP);
  const holes = [...pivots, ...seats], bolts = [xp, c.seatX - 90, c.seatX + 90];
  for (const [a, e] of [[xf, x1], [x2, X]]) {
    b.block({ name: 'Middle plank', section: '45x95', min: [a, -IN, zu], max: [e, IN, zB] });
    const n = Math.ceil((e - a - 80) / 170) + 1;
    for (let i = 0; i < n; i++) {
      let x = a + 40 + (i * (e - a - 80)) / (n - 1);
      const near = holes.find((h) => Math.abs(h - x) < 22);
      if (near !== undefined) x = near + (near + 30 > e - 20 ? -30 : 30);
      for (const s of [-1, 1]) for (const dz of [-24, 24]) b.screw({ pos: [x + s * 4, s * OUT, zu + W / 2 + dz], dir: [0, -s, 0], through: T, receive: T, insertion: 35, type: 'structuralScrew5', label: 'beam plank–middle plank (+ glue)' });
    }
    b.glue(4);
  }
  for (const x of holes) if (!bolts.some((q) => Math.abs(q - x) < 1)) b.hole({ pos: [x, -OUT, zu + W / 2], dir: [0, 1, 0], d: pivots.includes(x) ? 13 : 11, L: 3 * T, label: pivots.includes(x) ? 'spare hole Ø13 for the pivot (reach)' : 'spare hole Ø11 for the seat' });
  b.end();
}

/** Splayed frame at the rear and at the front, or one front leg in the slot; a knee brace from each to the beam. */
function legs(c) {
  const { p, b, X, zu, zB } = c;
  const frame = (s) => {
    b.begin('Leg frame', '2 splayed legs with an end rail under the beam and a cross rail');
    const f = splayFrame(b, { s, xf: X - 60, H: zu, splay: 22, leg: '45x70', yT: 45, rails: [['End rail', zu - 70, '45x70'], ['Cross rail', zu - R - 10, '45x120']] });
    b.end();
    for (const y of [-45, 45]) for (const dx of [-11, 11]) b.screw({ pos: [f.xr + IN + dx, y, zu - 70], dir: [0, 0, 1], through: 70, receive: W, insertion: 65, type: 'structuralScrew6', label: 'end rail–beam (from below)' });
    return s > 0 ? f.xr : f.xr + T;
  };
  const brace = (x, s, label) => {
    const end = { receive: T, insertion: 38, type: 'structuralScrew5' };
    knee(b, { size: '45x70', corner: [x, -IN, zu], post: [0, 0, -1], beam: [-s, 0, 0], r: R, n: [0, 1, 0], fastening: { a: 62, k: 50, spread: [-10, 10], post: { ...end, label }, beam: { ...end, label: 'knee brace–beam' } } });
  };
  const rear = frame(1);
  if (p.legs === '4') {
    const front = frame(-1);
    brace(rear, 1, 'knee brace–cross rail');
    brace(front, -1, 'knee brace–cross rail');
    return;
  }
  b.block({ name: 'Front leg', section: '45x95', min: [-X, -IN, 0], max: [-X + W, IN, zB], remark: 'in the slot of the beam, top flush' });
  for (const [dx, dz] of [[45, 65], [70, 42]]) b.bolt({ pos: [-X + dx, -OUT, zB - dz], dir: [0, 1, 0], clamp: 3 * T, d: 10, label: 'beam–front leg' });
  brace(rear, 1, 'knee brace–cross rail');
  brace(-X + W, -1, 'knee brace–front leg');
}

/** Sloping board on a low bearer in front and on a post in the slot. */
function workSurface(c) {
  const { p, b, zB, zu, tan, x1, x2, xl, under } = c, sn = Math.sin(rad(p.slope)), cs = Math.cos(rad(p.slope)), up = [-sn, 0, cs];
  b.begin('Work surface', 'sloping board on a low front bearer, a rear bearer and the post');
  b.part({ name: 'Post of the work surface', section: '45x95', poly: [[x1, -IN, zu - 25], [x2, -IN, zu - 25], [x2, -IN, under(x2)], [x1, -IN, under(x1)]], n: [0, 1, 0], as: [0, 0, 1], length: under(x2) - zu + 25, angleB: p.slope, remark: 'top sawn to the slope; comes 25 mm out under the beam, enough wood past the bolts' });
  for (const [dx, dz] of [[28, 65], [67, 42]]) b.bolt({ pos: [x1 + dx, -OUT, zB - dz], dir: [0, 1, 0], clamp: 3 * T, d: 10, label: 'beam–post of the work surface' });
  const bearer = (name, x, z0, size) => b.part({ name, section: size, poly: [[x, -60, z0], [x, 60, z0], [x, 60, under(x)], [x, -60, under(x)]], n: [1, 0, 0], as: [0, 1, 0], length: 120, translate: [[0, 0, 0], [0, 0, 0], [0, 0, T * tan], [0, 0, T * tan]], rip: Math.round(under(x) + T * tan - z0), remark: 'top planed to the slope' });
  bearer('Front bearer', xl, zB, '45x70');
  for (const y of [-45, 45]) b.screw({ pos: [xl + IN, y, zB + 30 + IN * tan], dir: [0, 0, -1], through: 30 + IN * tan, receive: W, insertion: 45, type: 'structuralScrew5', label: 'front bearer–beam' });
  const xb = x1 - T, zb = under(xb) - 60;
  bearer('Rear bearer', xb, zb, '45x95');
  for (const [y, dz] of [[-10, 18], [10, 42]]) b.screw({ pos: [xb, y, zb + dz], dir: [1, 0, 0], through: T, receive: W, insertion: 55, type: 'structuralScrew5', label: 'rear bearer–post' });
  // board: s along the slope from the front face of the front bearer
  const Q = (s, y, h = 0) => [xl + s * cs - h * sn, y, zB + 30 + s * sn + h * cs], s1 = (x2 + 45 - xl) / cs;
  b.part({ name: 'Work surface', section: '45x120', poly: [Q(-30, -60), Q(s1, -60), Q(s1, 60), Q(-30, 60)], n: up, as: [cs, 0, sn], length: s1 + 30, remark: 'round over the end near the seat; glue leather or a bicycle tube on it for grip' });
  for (const y of [-40, 40]) {
    b.screw({ pos: Q(IN / cs, y, T), dir: [sn, 0, -cs], through: T, receive: 34, insertion: 25, type: 'structuralScrew5', label: 'work surface–front bearer (sink the head 10 mm and plug it)' });
    const s = (xb + IN - xl) / cs, deep = (60 + IN * tan) * cs - 4;
    b.screw({ pos: Q(s, y, -deep), dir: up, through: deep, receive: T, insertion: 34, type: 'structuralScrew5', label: 'rear bearer–work surface (from below)' });
  }
  b.article('woodDowel', 2, 'plugs over the two screw heads in the work surface: no metal near the drawknife');
  b.end();
  c.top = (x) => under(x) + T / cs;
}

/** Two arms with rounded tops, a turning jaw, the foot bar and the pivot bolt. */
function swingFrame(c) {
  const { b, zu, xp, top } = c, zp = zu + W / 2, r = W / 2, zj = top(xp + 35) + WORK + 35, zf = 110, z0 = 50;   // foot bar low: more leverage on the jaw
  Object.assign(c, { zj, zp, zf });
  // arms on the pivot first: as a closed frame it cannot pass over the beam, the work surface and the legs
  const arc = Array.from({ length: 9 }, (_, i) => [xp + r * Math.cos((i * Math.PI) / 8), zj + 50 + r * Math.sin((i * Math.PI) / 8)]);
  for (const y of [-ARM, OUT]) {
    b.part({ name: 'Swing arm', section: '45x95', poly: [[xp - r, z0], [xp + r, z0], ...arc].map(([x, z]) => [x, y, z]), n: [0, 1, 0], as: [0, 0, 1], length: zj + 50 + r - z0, remark: `round top R ${Math.round(r)}; holes Ø13 for pivot and jaw` });
    b.hole({ pos: [xp, y, zj + 50], dir: [0, 1, 0], d: 13, L: T, label: 'spare hole Ø13: jaw higher for thick work' });
  }
  b.bolt({ pos: [xp, -ARM, zp], dir: [0, 1, 0], clamp: 2 * ARM, d: 12, label: 'pivot (washer between arm and beam, lock nut, not tight)', nut: 'nutLock' });
  b.block({ name: 'Jaw', section: '70x70', min: [xp - 35, -OUT, zj - 35], max: [xp + 35, OUT, zj + 35], remark: 'turns on its bolt: one edge sharp, one with a V-groove for round work, one with leather' });
  b.bolt({ pos: [xp, -ARM, zj], dir: [0, 1, 0], clamp: 2 * ARM, d: 12, label: 'arms–jaw' });
  b.block({ name: 'Foot bar', section: '45x95', min: [xp + r, -240, zf - r], max: [xp + r + T, 240, zf + r], chamfer: [{ direction: [0, 1, 0], size: 20 }, { direction: [0, -1, 0], size: 20 }], remark: 'screw a strip of grip tape on it' });
  for (const s of [-1, 1]) b.bolt({ pos: [xp - r, s * (OUT + IN), zf], dir: [1, 0, 0], clamp: W + T, d: 10, label: 'arm–foot bar' });
}

/** Seat of two boards on cheeks beside the beam, bolted through it. */
function seat(c) {
  const { p, b, zB, zu, seatX: x } = c, lift = Number(p.lift) * LIFT, z = zB + lift, half = 145;
  b.begin('Seat', 'two glued boards on two cheeks beside the beam; two bolts set height and reach');
  for (const y of [-ARM, OUT]) {
    b.block({ name: 'Seat cheek', section: '45x170', min: [x - half, y, z - 170], max: [x + half, y + T, z], chamfer: { direction: [0, 0, -1], size: 35 } });
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) if (i !== Number(p.lift)) b.hole({ pos: [x + s * 90, y, z - W / 2 - i * LIFT], dir: [0, 1, 0], d: 11, L: T, label: 'spare hole Ø11: seat height' });
  }
  for (const i of [0, 1]) b.block({ name: 'Seat board', section: '45x145', min: [x - half + i * 145, -160, z], max: [x - half + (i + 1) * 145, 160, z + T], visible: 'upper', glued: true, remark: 'round over all edges; hollow it with the drawknife for comfort' });
  b.glue(1);
  for (const s of [-1, 1]) {
    const k = cornerCleat(axes(b), { name: 'Seat corner cleat', u0: x - half + 10, u1: x + half - 10, v: s * ARM, side: s, z, outside: false, receive: T, label: 'corner cleat–cheek (+ glue)' });
    for (const dx of [-110, -35, 35, 110]) k.lower(x + dx, { receive: T, label: 'seat–corner cleat (from below)' });
  }
  b.end();
  for (const s of [-1, 1]) b.bolt({ pos: [x + s * 90, -ARM, zu + W / 2], dir: [0, 1, 0], clamp: 2 * ARM, d: 10, label: 'seat cheeks–beam (wing nut)', nut: 'nutWing' });
  c.zs = z + T;
}

/** Strength, tipping, sizes, info and steps. */
function finishHorse(c) {
  const { p, b, X, zB, zu, xp, x1, x2, seatX, zs, zj, zp, zf, places } = c, foot = 45 + zu * Math.tan(rad(22)) + 38;
  const front = p.legs === '3' ? -X + W / 2 : -X + 82, rear = X - 82, span = rear - front;
  b.bending({ name: 'Bench beam (120 kg in the middle)', L: span, t: W, w: 3 * T, n: 1, P: 1200 });
  b.bending({ name: 'Bench beam at the slot (two planks, 120 kg)', L: span, t: W, w: 2 * T, n: 1, P: 1200 * (4 * (x1 - front) * (rear - x1)) / span ** 2 });
  b.bending({ name: 'Swing arm (100 kg on the foot bar)', L: zp - zf, t: W - 13, w: T, n: 2, P: 1000, kind: 'cantilever' });
  const arm = p.legs === '3' ? (foot * (seatX - front)) / span : foot;
  b.tilt({ name: 'someone leans sideways on the seated person (150 N at chest height)', P: 150, armLoad: zs + 350, armWeight: arm, extraKg: 75, advice: 'Choose four legs or a lower beam.' });
  const lever = (zp - zf) / (zj - 35 - zp);
  b.infoLine('Outside dimension', `${p.length} × ${Math.round(2 * Math.max(foot, 240))} × ${Math.round(zj + 50 + W / 2)} mm`);
  carryInfo(b);
  b.infoLine('Seat height', `${Math.round(zB + T)} / ${Math.round(zB + T + LIFT)} / ${Math.round(zB + T + 2 * LIFT)} mm, drawn at ${Math.round(zs)} mm`);
  b.infoLine('Reach', `${places} seat places of ${STEP} mm and 3 pivot holes; seat to foot bar ${Math.round(seatX - xp - W / 2 - T)} mm as drawn`);
  b.infoLine('Clamping', `lever ${lever.toFixed(1)} : 1; the slope pulls the jaw tighter as you pull the knife; work up to ± ${WORK + 50} mm thick and 130 mm wide`);
  b.message('info', 'Set the seat so that your legs are almost straight when the jaw grips; feet flat on the bar, back straight. Pull the knife towards your belly only with the work surface between you and the edge, and keep your legs beside the beam.');
  b.message('info', 'Kept outdoors: under a roof, or make it of pressure-treated timber with stainless bolts. Tighten the bolts again after the first dry winter.');
  b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
  b.size('front', [-X, 0, 0], [-X, 0, zB], 'v', 'left', 0);
  b.size('front', [X, 0, 0], [X, 0, zs], 'v', 'right', 0);
  b.size('front', [-X, 0, 0], [-X, 0, zj + 50 + W / 2], 'v', 'left', 1);
  b.size('front', [xp, 0, zj + 98], [seatX, 0, zj + 98], 'h', 'upper', 0);
  b.size('side', [0, -foot, 0], [0, foot, 0], 'h', 'lower', 0);
  b.text('front', [x2 + 80, 0, zB + 40], `${p.slope}°`);
  b.step('Beam: cut the three planks. Glue and screw the pieces of the middle plank to one outer plank, with an offcut as spacer in the slot for the post' + (p.legs === '3' ? ' and for the front leg' : '') + ', then the other outer plank on top. Plane the upper face flush.');
  b.step('Drill the holes for pivot and seat square through the beam, in a drill stand or with a guide: Ø13 for the pivot, Ø11 for the seat.');
  b.step(p.legs === '3' ? 'Make the rear leg frame and screw it under the beam. Bolt the front leg in its slot. Fit the two knee braces.' : 'Make two leg frames with the template of the first leg and screw them under the beam. Fit the two knee braces.');
  b.step('Work surface: plane the tops of post and bearers to the slope, bolt the post in the slot, screw on the bearers and then the board. Plug the two screw heads.');
  b.step('Swing frame: round the tops of the arms, and drill both arms clamped together. Hang the two arms on the pivot bolt first, with a washer on each side of the beam, then bolt the jaw and the foot bar between and in front of them: a closed frame does not go over the beam. It has to swing freely.');
  b.step('Seat: glue the two boards, glue and screw the cleats to the cheeks and the seat from below. Bolt it on, sit on it and find your own hole.');
}
