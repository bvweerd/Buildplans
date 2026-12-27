// Garden seesaw for two or four children: a double beam on a bolted pivot with a steel bushing between two posts set in concrete,
// a hand grip at every seat and half a tyre in the ground under each end. Limits after EN 71-8, 4.7 (read in the 2011 edition):
// middle of the seat at most 1200 mm high, seat at most 30° out of level, a damper at the ends, a hand support per seat.
import { axes, cornerCleat } from '../../blocks/basis.js';
import { groundPost } from '../../blocks/groundPost.js';
import { WOOD_OUTSIDE, finishParameter, fixMatParameter, number, speciesParameter } from '../../blocks/parameters.js';

const BH = 145, BT = 45, FILL = 45, W2 = FILL / 2 + BT;      // beam: two halves of 45 × 145 with 45 between them
const CL = 4, P = 95, DIG = 700, TYRE = 150, SEAT = 28, LEN = 300, NEXT = 520;

export default {
  id: 'seesaw', name: 'Seesaw', sv: 'Gungbräda', category: 'Garden & patio', outside: true,
  description: 'Garden seesaw for two or four children: a double beam on a bolted pivot between two posts in concrete, seats with hand grips and half a tyre under each end as a damper. Gentle tilt and low seats.',
  parameters: [
    { id: 'seats', label: 'Seats', group: 'Layout', type: 'choice', defaultValue: '2', options: [{ value: '2', label: 'two children' }, { value: '4', label: 'four children' }] },
    number('length', 'Beam length', 2400, 3300, 3000, { step: 100 }),
    number('pivot', 'Height of the pivot', 420, 600, 500, { hint: 'higher = larger swing' }),
    speciesParameter(WOOD_OUTSIDE), fixMatParameter('hotDipGalvanised'), finishParameter('woodOil'),
  ],
  groups: (p) => [...WOOD_OUTSIDE[p.material].groups, 'pressureTreated', 'batten'],
  build(p, b) {
    let L = p.length;
    const four = p.seats === '4';
    if (four && L < 2800) { L = 2800; b.adjusted('Beam lengthened to 2800 mm: four seats need the room.'); }
    const a = L / 2, hp = p.pivot, z0 = hp - BH / 2, z1 = hp + BH / 2;
    const xs = a - LEN / 2;                                        // middle of the outer seat
    const seats = four ? [xs, xs - NEXT] : [xs];
    // tilt at which the underside of an end rests on the tyre
    const tilt = Math.asin((hp - TYRE) / Math.hypot(a, BH / 2)) - Math.atan(BH / 2 / a);
    const k = { b, p, L, a, hp, z0, z1, seats, tilt, four };
    posts(k); beam(k); for (const s of [-1, 1]) for (const x of seats) seat(k, s, x); pivotSet(k); tyres(k); report(k);
  },
};

function posts(k) {
  const { b, hp, z1 } = k, top = z1 + 60, y = W2 + CL;
  b.begin('Pivot posts', 'two posts in concrete, tied by a board on each side just above the ground');
  for (const s of [-1, 1]) {
    groundPost(b, { x: 0, y0: s > 0 ? y : -y - P, top, dg: DIG, name: 'Pivot post', r: 140, chamfer: [{ direction: [1, 0, 1], size: 25 }, { direction: [-1, 0, 1], size: 25 }], remark: `${DIG} mm in the ground; top and edges well rounded` });
    const out = s * (y + P);
    b.hole({ pos: [0, out, hp], dir: [0, -s, 0], d: 40, L: 30, label: 'recess Ø40 for the cap nut' });
    b.hole({ pos: [0, out - s * 30, hp], dir: [0, -s, 0], d: 17, L: P - 30, label: 'pivot hole Ø17' });
  }
  for (const s of [-1, 1]) {
    const x0 = s > 0 ? P / 2 : -P / 2 - 45;
    b.block({ name: 'Post tie', section: '45x95', groups: ['pressureTreated'], min: [x0, -y - P, 40], max: [x0 + 45, y + P, 135], remark: 'keeps the posts at their distance while the concrete sets' });
    for (const sy of [-1, 1]) for (const dz of [25, 70]) b.screw({ pos: [s * (P / 2 + 45), sy * (y + P / 2), 40 + dz], dir: [-s, 0, 0], through: 45, receive: P, insertion: 55, type: 'structuralScrew5', label: 'post tie–pivot post' });
  }
  b.article('concreteFooting', 4, 'concrete for the two post holes, ø280 × 700 mm each (they run into one oblong hole): two sets per post, no form tubes');
  b.end();
}

/** Two halves with a filler at the middle and hand grip posts between them; all bolted through. */
function beam(k) {
  const { b, a, hp, z0, z1, seats } = k;
  b.newUnit();                                           // the beam only touches the posts at the pivot
  b.begin('Beam', 'two planks on edge with a filler at the pivot and a grip post at every seat, bolted through');
  for (const s of [-1, 1]) {
    b.block({ name: 'Beam plank', section: '45x145', min: [-a, s > 0 ? FILL / 2 : -W2, z0], max: [a, s > 0 ? W2 : -FILL / 2, z1], chamfer: [{ direction: [1, 0, -1], size: 40 }, { direction: [-1, 0, -1], size: 40 }], remark: 'C24, few knots; round all edges (radius 5 mm)' });
    b.hole({ pos: [0, s * W2, hp], dir: [0, -s, 0], d: 22, L: BT, label: 'hole Ø22 for the bushing' });
  }
  b.block({ name: 'Pivot filler', section: '45x145', min: [-250, -FILL / 2, z0], max: [250, FILL / 2, z1] });
  b.hole({ pos: [0, FILL / 2, hp], dir: [0, -1, 0], d: 22, L: FILL, label: 'hole Ø22 for the bushing' });
  for (const x of [-180, -110, 110, 180]) bolt(k, x, hp + (Math.abs(x) > 150 ? 30 : -30));
  for (const s of [-1, 1]) for (const xc of seats) {
    const x = s * (xc - LEN / 2 - 100);
    b.block({ name: 'Grip post', section: '45x95', min: [x - 47.5, -FILL / 2, z0], max: [x + 47.5, FILL / 2, z1 + 250], chamfer: [{ direction: [1, 0, 1], size: 30 }, { direction: [-1, 0, 1], size: 30 }], remark: 'round the top and all edges well' });
    for (const [dx, dz] of [[-20, -25], [20, 35]]) bolt(k, x + dx, hp + dz);
    for (const e of [-1, 1]) b.hardware({ id: 'playHandle', pos: [x, e * FILL / 2, z1 + 180], n: [0, e, 0], as: [0, 0, 1], size: [110, 30, 3], label: 'hand grip', explanation: 'one on each side of every grip post: a child holds both' });
  }
  b.end();
}

/** M10 carriage bolt through the three layers; the nut is sunk 14 mm so nothing stands proud. */
function bolt({ b }, x, z) {
  b.bolt({ pos: [x, -W2, z], dir: [0, 1, 0], clamp: 2 * BT + FILL - 14, d: 10, label: 'beam plank–filler–beam plank' });
  b.hole({ pos: [x, W2, z], dir: [0, -1, 0], d: 30, L: 14, label: 'recess Ø30 for washer and nut' });
}

/** Seat of two boards on a corner cleat along each side of the beam. */
function seat(k, s, xc) {
  const { b, z1 } = k, u0 = s * xc - LEN / 2, u1 = u0 + LEN;
  b.begin('Seat', 'two boards on cleats against the sides of the beam, screwed from below');
  for (const e of [-1, 1]) {
    b.block({ name: 'Seat board', section: `${SEAT}x120`, visible: 'upper', min: [u0, e > 0 ? 2.5 : -122.5, z1], max: [u1, e > 0 ? 122.5 : -2.5, z1 + SEAT], remark: 'round all edges and corners generously (radius 10 mm)' });
    const cl = cornerCleat(axes(b), { name: 'Seat cleat', u0, u1, v: e * W2, side: e, z: z1, receive: BT, label: 'seat cleat–beam (+ glue)' });
    for (const u of [u0 + 50, u1 - 50]) cl.lower(u, { receive: SEAT, label: 'seat board–cleat (from below)' });
  }
  b.end();
}

/** Last: the beam goes between the posts and onto the axle. */
function pivotSet({ b, hp }) {
  const y = W2 + CL;
  b.begin('Pivot', 'the beam goes between the posts with a washer on each side, then the threaded rod');
  for (const s of [-1, 1]) {
    b.cladding({ name: 'Washers (thrust)', poly: Array.from({ length: 12 }, (_, i) => [22 * Math.cos((i * Math.PI) / 6), s * W2, hp + 22 * Math.sin((i * Math.PI) / 6)]), n: [0, s, 0], as: [1, 0, 0], t: CL, colour: '#8a8f94', kg: 0 });
    b.hardware({ id: 'seesawAxle', count: s < 0 ? 1 : 0, pos: [0, s * (y + P - 30), hp], n: [0, s, 0], as: [1, 0, 0], size: [32, 32, 14], label: 'pivot bolt', explanation: 'M16 through posts and beam with a bushing tube in the beam; cap nuts sunk in the posts' });
  }
  b.end();
}

/** Half a tyre upright in the ground under each end, across the beam. */
function tyres({ b, a }) {
  const R = 300, W = 150, th = 50;
  for (const s of [-1, 1]) {
    const x = s * (a - 120);
    const at = (r, t) => [x - W / 2, r * Math.cos(t), TYRE - R + r * Math.sin(t)];
    for (let i = 0; i < 8; i++) {                               // the part of the ring above the ground
      const t0 = Math.PI / 6 + (i * Math.PI) / 12, t1 = t0 + Math.PI / 12;
      b.cladding({ name: 'Half tyre (damper)', poly: [at(R - th, t0), at(R, t0), at(R, t1), at(R - th, t1)], n: [1, 0, 0], as: [0, 1, 0], t: W, colour: '#242424', kg: 0.5 });
    }
  }
  b.article('oldTyre', 2, 'one under each end, dug in so that 150 mm stands above the ground');
}

function report(k) {
  const { b, L, a, hp, z1, seats, tilt, four } = k, deg = (tilt * 180) / Math.PI, xs = seats[0];
  const top = z1 + SEAT, high = Math.round(hp + xs * Math.sin(tilt) + (top - hp) * Math.cos(tilt)), low = Math.round(hp - xs * Math.sin(tilt) + (top - hp) * Math.cos(tilt));
  // 50 kg per seat, twice for bumping; the moment at the pivot as one load at the outer seat
  const moment = seats.reduce((m, x) => m + 1000 * x, 0);
  b.bending({ name: 'Beam (a child of 50 kg on every seat, bumping)', L: xs, t: BH, w: BT, n: 2, P: moment / xs, kind: 'cantilever', consequence: 'high' });
  b.infoLine('Outside dimension (L × W × H)', `${L} × ${2 * (W2 + CL + P)} × ${Math.round(z1 + 250)} mm`);
  b.infoLine('Seats', four ? 'four, at most 50 kg each' : 'two, at most 50 kg each');
  b.infoLine('Seat height', `${top} mm level, ${low}–${high} mm when rocking (EN 71-8: at most 1200)`);
  b.infoLine('Tilt', `${deg.toFixed(1).replace('.0', '')}° each way (EN 71-8: at most 30°)`);
  b.infoLine('In the ground', `posts ${DIG} mm in concrete`);
  b.message('info', 'For children from 3 years, up to 50 kg on a seat, with an adult nearby. Children sit facing each other and hold the grips; nobody stands on the beam or under it.');
  b.message('info', 'Keep 2 m free all round (EN 71-8). Stand it on lawn, bark or sand, never on paving or concrete; keep the ground under the ends clear of stones.');
  b.message('info', 'Cap nuts sunk and every edge rounded; check bolts, grips, the pivot and the posts at the ground every spring and grease the pivot. Sizes follow EN 71-8 (seesaws for use at home); this drawing is not a certified product and is meant for private use.');
  b.size('front', [-a, 0, z1 + 250], [a, 0, z1 + 250], 'h', 'upper', 0);
  b.size('front', [0, 0, 0], [xs, 0, 0], 'h', 'lower', 0);
  b.size('front', [-a, 0, 0], [-a, 0, top], 'v', 'left', 0);
  b.size('front', [a, 0, 0], [a, 0, hp], 'v', 'right', 0);
  b.size('side', [0, -(W2 + CL + P), 0], [0, W2 + CL + P, 0], 'h', 'lower', 0);
  b.step('Cut the planks, filler, grip posts and seats and round every edge. Clamp the beam together and drill the bolt holes and the Ø22 hole for the bushing straight through, preferably with a drill stand.');
  b.step('Bolt the beam together with the grip posts and filler, sink the nuts, then screw the cleats and seats on from below and fit the hand grips.');
  b.step('Drill the posts (recess first), bolt the two ties on so the posts stand exactly 143 mm apart, and set them upright in the holes. Slide in the beam with the bushing and washers, put the threaded rod through and tighten the cap nuts until the beam still swings freely.');
  b.step('Pour the concrete and let it harden for a week before anyone sits on the seesaw. Dig in the half tyres under the ends.');
}
