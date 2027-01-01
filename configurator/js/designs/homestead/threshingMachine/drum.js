// Drum: a barrel of eight bevelled staves on three wooden discs, with steel pegs in a helix (four hole patterns, A to D, each twice: opposite staves balance) and throwing paddles at the straw
// end. Every peg is a bolt with its head inside the barrel, so it cannot fly out; band clamps hold the staves like hoops.
import { DRUM, GRAVITY, OUT, PADDLE, TOP_SPEED } from './sizes.js';

const PITCH = 95, SHIFT = 20, DISC = 45, RECESS = 15, STEEL = '#a7aeb4', T22 = Math.tan(Math.PI / 8);
const { a: RA, w: W, t: T, tip: TIP } = DRUM, INNER = RA - T;

/** Places along the drum: discs, pegs per stave, bands. */
function layout(s) {
  const end = s.XI - DRUM.play, left = -end + RECESS + DISC / 2, right = end - RECESS - DISC / 2;
  const x0 = -s.XI + 100, last = s.XI - OUT - 6, rows = Math.floor((last - x0) / PITCH) + 1, mid = Math.floor(rows / 2), middle = x0 + mid * PITCH + 1.5 * SHIFT;
  const pegs = (/** @type {number} */ i) => {
    const out = [left];
    for (let j = 0; j < rows; j++) { const x = x0 + j * PITCH + (i % 4) * SHIFT; if (x <= last) out.push(Math.abs(x - middle) < DISC / 2 + 12 ? middle : x); }
    return [...out, right];
  };
  return { end, discs: [left, middle, right], pegs, bands: [x0 - 17.5, x0 + (mid + 1) * PITCH - 17.5, s.XI - 22] };
}

/** Stave i: outward direction, direction across it, and the point at x, radius R and v across. */
function face(s, /** @type {number} */ i) {
  const f = (i * Math.PI) / 4, r = [0, Math.cos(f), Math.sin(f)], t = [0, -Math.sin(f), Math.cos(f)];
  return { r, t, at: (/** @type {number} */ x, /** @type {number} */ R, v = 0) => [x, R * r[1] + v * t[1], s.za + R * r[2] + v * t[2]] };
}

/** Paddles on every other stave throw the straw out; bolted on before the drum is closed, clear of the screws in the disc. */
function paddle(b, s, i) {
  const { r, at } = face(s, i), xa = s.XI - OUT + 10, xb = s.XI - 72;
  b.part({ name: 'Throwing paddle', section: '45x45', poly: [at(xa, RA, -22.5), at(xb, RA, -22.5), at(xb, RA, 22.5), at(xa, RA, 22.5)], n: r, as: [1, 0, 0], remark: 'round over the outer edges' });
  for (const x of [xa + 34, xb - 34]) b.bolt({ pos: at(x, INNER), dir: r, clamp: T + PADDLE, d: 8, nut: 'nutLock', label: 'paddle (head inside the drum, lock nut)' });
}

/** Bevelled stave i with its pegs; returns how many of them are bolts and how many screws into a disc. */
function stave({ b, s, cylinder }, L, /** @type {number} */ i) {
  const { r, t, at } = face(s, i), back = r.map((v) => -v), inward = (/** @type {number} */ q) => t.map((v) => v * q * T * T22);
  b.part({ name: `Drum stave ${'ABCD'[i % 4]}`, role: 'Drum stave', section: '45x95', poly: [at(-L.end, RA, -W / 2), at(L.end, RA, -W / 2), at(L.end, RA, W / 2), at(-L.end, RA, W / 2)], translate: [inward(1), inward(1), inward(-1), inward(-1)], n: back, as: [1, 0, 0], glued: true, remark: 'bevel both long edges 22.5°; drill the peg holes before assembly; order round the drum: A B C D A B C D' });
  const n = { bolts: 0, coach: 0 };
  for (const x of L.pegs(i)) {
    const over = L.discs.some((c) => Math.abs(c - x) < DISC / 2);
    n[over ? 'coach' : 'bolts']++;
    b.hole({ pos: at(x, RA), dir: back, d: 10, L: over ? T + 35 : T, label: over ? 'peg M10 × 140 into the disc (pre-drill Ø7 in the disc)' : 'peg M10 × 100, head inside' });
    cylinder('Threshing peg', at(x, RA), r, 5, TIP - RA, STEEL);
    cylinder('Threshing peg', at(x, RA), r, 9, 10, '#6f777d');
  }
  return n;
}

function disc(b, s, /** @type {number} */ x) {
  const R = INNER / Math.cos(Math.PI / 8), pt = (/** @type {number} */ i) => [x - DISC / 2, R * Math.cos((i + 0.5) * Math.PI / 4), s.za + R * Math.sin((i + 0.5) * Math.PI / 4)];
  b.part({ name: 'Drum disc', section: '45x145', rip: 2 * INNER, ripCuts: 1, poly: Array.from({ length: 8 }, (_, i) => pt(i)), n: [1, 0, 0], as: [0, 1, 0], length: 2 * INNER, glued: true, remark: 'saw to a regular octagon round the hole; hole Ø25 exactly in the centre' });
  b.hole({ pos: [x - DISC / 2, 0, s.za], dir: [1, 0, 0], d: 25, L: DISC, label: 'shaft Ø25' });
}

export function drum(k) {
  const { b, s } = k, L = layout(s), pegs = { bolts: 0, coach: 0 };
  const make = (/** @type {number[]} */ list) => { for (const i of list) { const n = stave(k, L, i); pegs.bolts += n.bolts; pegs.coach += n.coach; } };
  b.newUnit();
  b.begin('Drum', 'eight bevelled staves on three discs, glued, screwed and held by band clamps', { perKind: true });
  // in the order of making: the paddles go on their staves first, their bolt heads end up inside
  make([0, 4, 2, 6]);
  for (const i of [0, 2, 4, 6]) paddle(b, s, i);
  for (const x of L.discs) disc(b, s, x);
  make([1, 5, 3, 7]);
  for (let i = 0; i < 8; i++) {
    const { r, at } = face(s, i), back = r.map((v) => -v);
    for (const x of L.discs) for (const q of [-1, 1]) b.screw({ pos: at(x + q * 12, RA, q * 22), dir: back, through: T, receive: 2 * INNER, insertion: 35, type: 'structuralScrew5', label: 'drum stave–disc (+ glue)' });
    // the hoops, drawn as flat pieces
    for (const x of L.bands) b.cladding({ name: 'Band clamp', poly: [at(x - 7, RA + 0.5, -W / 2), at(x + 7, RA + 0.5, -W / 2), at(x + 7, RA + 0.5, W / 2), at(x - 7, RA + 0.5, W / 2)], n: r, as: [1, 0, 0], t: 1.5, colour: '#c3c8cc', kg: 0.01 });
  }
  b.glue(8 + 6);
  for (const e of [-1, 1]) b.hardware({ id: 'shaftHub25', pos: [e * (L.end - RECESS), 0, s.za], n: [e, 0, 0], as: [0, 1, 0], size: [60, 60, 3], label: 'hub', explanation: 'on the outer discs, sunk in the end of the drum: fixes it to the shaft' });
  b.end();
  b.article('drumPeg', pegs.bolts, 'the teeth of the drum: head inside the barrel, thread locker on the nut');
  b.article('drumPegCoach', pegs.coach, 'the teeth over the discs, screwed through the stave into the disc, with epoxy');
  b.article('bandClamp', L.bands.length, 'round the staves, like the hoops of a barrel');
  return { pegs: pegs.bolts + pegs.coach, hoop: hoopForce(s, pegs.bolts + pegs.coach, L.bands.length), weight: drumWeight(s, pegs.bolts + pegs.coach) };
}

/** Force in one band clamp when it alone holds the staves, pegs and paddles at full speed (N). */
function hoopForce(s, pegs, bands) {
  const w = (TOP_SPEED * 1000) / TIP, stave = (2 * (s.XI - DRUM.play) * T * (W - T * T22) * 480) / 1e9, r = (RA - T / 2) / 1000;
  const paddles = 4 * ((118 * PADDLE * PADDLE * 480) / 1e9 + 0.12);
  const F = w * w * (8 * stave * r + pegs * 0.1 * ((RA + 10) / 1000) + paddles * ((RA + PADDLE / 2) / 1000));
  return F / (2 * Math.PI) / bands;
}

/** Weight of the drum with its shaft in N, for the bearing rails. */
const drumWeight = (s, pegs) => (8 * ((2 * s.XI * T * (W - T * T22) * 480) / 1e9) + pegs * 0.1 + 9) * GRAVITY;
