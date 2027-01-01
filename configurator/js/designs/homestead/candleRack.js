// Workshop set for candles and soap: a rack where dipped candles hang on loose sticks between two dips, a slatted rack to cure
// soap on, a soap mould and a cutting guide for straight bars. All cheap boards, all small enough for the kitchen table.
// Candles are dipped 20 to 30 times and hang in pairs (dummies.com and e-scoutcraft.com, read 2027-01-01).
import { axes } from '../../blocks/basis.js';
import { LATH_HIGH, lathBoards, postLath } from '../../blocks/lathShelf.js';
import { finishParameter, number } from '../../blocks/parameters.js';
import { boxShape, roundShape } from '../../blocks/roundShape.js';

const P = 45, R = 22, RH = 95, STEP = 60;                   // rack posts; rails 22 × 95; from candle to candle
const Q = 28, DEEP = 250, PITCH = 95, WIDE = 600;           // cure rack: posts 28 × 45; depth, pitch and width
const T = 21, SW = 70, SH = 74;                             // mould: boards, inside width and height
const CURE = Q + LATH_HIGH + 10;                            // top of the lowest curing shelf: its laths stay 10 mm off the floor
const candles = (/** @type {any} */ p) => p.what !== 'soap', soap = (/** @type {any} */ p) => p.what !== 'candles';

export default {
  id: 'candleRack', name: 'Candle and soap workshop set', sv: 'Set för ljusstöpning och tvålkokning', category: 'Workshop', outside: false,
  description: 'Everything in wood for dipping candles and making soap at home: a dipping rack with loose sticks, a slatted rack to cure the soap on, a soap mould and a cutting guide for bars of equal thickness. An afternoon of work from cheap boards.',
  parameters: [
    { id: 'what', label: 'What to make', group: 'Layout', type: 'choice', defaultValue: 'both', options: [{ value: 'both', label: 'candles and soap' }, { value: 'candles', label: 'dipping rack for candles' }, { value: 'soap', label: 'mould, cutter and rack for soap' }] },
    number('candle', 'Length of the candles', 150, 300, 250, { isVisible: candles, hint: 'your pot has to be about 50 mm deeper' }),
    { id: 'perStick', label: 'Candles per stick', group: 'Dimensions', type: 'number', min: 2, max: 6, step: 1, defaultValue: 4, isVisible: candles, hint: '60 mm apart; the whole row goes into the pot at once' },
    number('bar', 'Thickness of a bar of soap', 20, 35, 25, { step: 1, isVisible: soap }),
    { id: 'bars', label: 'Bars per batch', group: 'Dimensions', type: 'number', min: 6, max: 14, step: 1, defaultValue: 10, isVisible: soap },
    { id: 'shelves', label: 'Shelves in the curing rack', group: 'Dimensions', type: 'number', min: 2, max: 6, step: 1, defaultValue: 4, isVisible: soap },
    finishParameter('none'),
  ],
  groups: () => ['planed', 'structural', 'panel', 'batten'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const both = p.what === 'both';
    if (candles(p)) dippingRack(b, p, both ? -340 : 0);
    if (soap(p)) { cureRack(b, p, both ? 340 : 0); mould(b, p, both ? -230 : -240); cutter(b, p, both ? 340 : 200); }
    texts(b, p);
  },
};

/** Four posts with two rings of rails; the sticks with candles lie loose across the long rails. */
function dippingRack(b, p, x0) {
  const A = axes(b, { o: [x0, 0, 0] }), X = 280, yi = (p.perStick * STEP + 20) / 2, H = p.candle + 90;
  b.newUnit();
  b.begin('Dipping rack', 'four posts inside two rings of rails, screwed from the inside');
  for (const s of [-1, 1]) for (const d of [-1, 1]) A.block('Rack post', '45x45', [s * X, d * yi, 0], [s * (X - P), d * (yi - P), H], { groups: ['structural'] });
  for (const z of [0, H - RH]) {
    for (const d of [-1, 1]) {
      A.block('Long rail', '22x95', [-X - R, d * yi, z], [X + R, d * (yi + R), z + RH], { groups: ['panel'], remark: 'planed side out' });
      for (const s of [-1, 1]) for (const dz of [25, 70]) A.screw([s * (X - P / 2) - 8, d * (yi - P), z + dz], [0, d, 0], { through: P, receive: R, insertion: 15, type: 'woodScrew', label: 'post–long rail (from inside)' });
    }
    for (const s of [-1, 1]) {
      A.block('Cross rail', '22x95', [s * X, -yi, z], [s * (X + R), yi, z + RH], { groups: ['panel'], remark: 'planed side out' });
      for (const d of [-1, 1]) for (const dz of [15, 60]) A.screw([s * (X - P), d * (yi - P / 2) - 8, z + dz], [s, 0, 0], { through: P, receive: R, insertion: 15, type: 'woodScrew', label: 'post–cross rail (from inside)' });
    }
  }
  b.end();
  const n = Math.floor((2 * X - 2 * P - 30) / STEP) + 1, L = 2 * (yi + R + 30);
  b.begin('Dipping sticks', 'loose laths with a saw cut for every wick', { perKind: true });
  for (let i = 0; i < n; i++) {
    const u = (i - (n - 1) / 2) * STEP;
    A.block('Dipping stick', '15x27', [u - 13.5, -L / 2, H], [u + 13.5, L / 2, H + 15], { loose: true, groups: ['planed'], remark: 'saw cuts 3 mm deep, 60 mm apart, hold the wicks; round the ends' });
    for (let j = 0; j < p.perStick; j++) roundShape(b, 'Candle', A.p(u, (j - (p.perStick - 1) / 2) * STEP, H - 30 - p.candle), 2, 11, p.candle, '#f3e7c4');
  }
  b.end();
  b.infoLine('Dipping rack', `${Math.round(2 * (X + R))} × ${Math.round(L)} × ${H + 15} mm, ${n} sticks with ${p.perStick} candles: ${n * p.perStick} candles`);
  b.infoLine('Pot for dipping', `at least ${(p.perStick - 1) * STEP + 50} mm wide and ${p.candle + 50} mm deep inside, with a larger pan of water round it`);
  b.size('front', A.p(-X - R, 0, 0), A.p(X + R, 0, 0), 'h', 'lower', 0);
  b.size('front', A.p(-X - R, 0, 0), A.p(-X - R, 0, H), 'v', 'left', 0);
  b.size('side', [0, -L / 2, 0], [0, L / 2, 0], 'h', 'lower', 0);
}

/** Slatted shelves between two frames: air all round the bars. */
function cureRack(b, p, x0) {
  const A = axes(b, { o: [x0, 0, 0] }), X = WIDE / 2, Y = DEEP / 2, z1 = CURE, H = z1 + (p.shelves - 1) * PITCH + 90, ui = X - Q;
  b.newUnit();
  const n = 4, g = (DEEP - n * 45) / (n - 1), rows = Array.from({ length: n }, (_, i) => ({ a0: -Y + i * (45 + g), a1: -Y + i * (45 + g) + 45 }));
  // every shelf on the bench, then between the posts: under a shelf that is already in there is no room for the screwdriver
  const fixes = [];
  for (let i = 0; i < p.shelves; i++) {
    const z = z1 + i * PITCH;
    b.begin('Curing shelf', 'two laths with slats, screwed together upside down on the bench');
    for (const s of [-1, 1]) fixes.push(postLath(A, { name: 'Shelf lath', size: '22x95', rip: LATH_HIGH, u: s * ui, s, z: z - Q, v: [-Y, Y], at: [-Y + 22, Y - 22], receive: Q, insertion: 18, label: 'shelf lath–post (+ glue)', later: true }));
    lathBoards(A, { name: 'Curing slat', size: '28x45', u: [-ui + 1, ui - 1], rows, z, clear: [-Y + 24, Y - 8], extra: { groups: ['batten'], remark: 'sand smooth' } });
    b.end();
  }
  b.begin('Curing rack', 'posts and rear rails round the shelves');
  for (const s of [-1, 1]) for (const d of [-1, 1]) A.block('Curing rack post', '28x45', [s * X, d * Y, 0], [s * ui, d * (Y - 45), H], { groups: ['batten'] });
  for (const z of [0, H - RH]) {
    A.block('Rear rail', '22x95', [-X, Y, z], [X, Y + R, z + RH], { groups: ['panel'], remark: 'keeps the rack square' });
    for (const s of [-1, 1]) for (const [du, dz] of [[-5, 25], [5, 70]]) A.screw([s * (X - Q / 2) + du, Y + R, z + dz], [0, -1, 0], { through: R, receive: 45, insertion: 28, type: 'woodScrew', label: 'rear rail–post (from behind)' });
  }
  for (const fix of fixes) fix();
  b.glue(2 * p.shelves);
  b.end();
  const along = Math.floor((2 * ui - 20) / (p.bar + 20)), deep = 2;
  for (let i = 0; i < Math.min(along, p.bars); i++) boxShape(b, 'Bar of soap', A.p(-ui + 20 + i * (p.bar + 20), -Y + 15, z1 + (p.shelves - 1) * PITCH), A.p(-ui + 20 + i * (p.bar + 20) + p.bar, -Y + 15 + SW, z1 + (p.shelves - 1) * PITCH + 65), '#d9c7a3');
  b.bending({ name: 'Curing slat full of soap', L: 2 * ui, t: Q, w: 45, P: 40, duration: 'long' });
  b.infoLine('Curing rack', `${WIDE} × ${DEEP + R} × ${H} mm, room for ± ${along * deep * p.shelves} bars with 20 mm of air between them`);
  b.size('front', A.p(-X, 0, 0), A.p(X, 0, 0), 'h', 'lower', 0);
  b.size('front', A.p(X, 0, 0), A.p(X, 0, H), 'v', 'right', 0);
}

/** Mould for one loaf: bottom and ends between the two sides; lined with baking paper. */
function mould(b, p, x0) {
  const L = p.bar * p.bars, y0 = -420, A = axes(b, { o: [x0, y0, 0] }), X = L / 2, h = SW / 2;
  b.newUnit();
  b.begin('Soap mould', 'bottom and ends between two long sides, screwed from the outside');
  A.block('Mould bottom', '21x95', [-X - T, -h, 0], [X + T, h, T], { rip: SW, ripCuts: 1, remark: 'inside straight and smooth' });
  for (const s of [-1, 1]) {
    A.block('Mould side', '21x95', [-X - T, s * h, 0], [X + T, s * (h + T), 95], { remark: 'both sides exactly parallel' });
    A.block('Mould end', '21x95', [s * X, -h, T], [s * (X + T), h, 95], { rip: 74, ripCuts: 1, remark: 'exactly square' });
    const n = Math.max(2, Math.ceil(L / 130));
    for (let i = 0; i < n; i++) A.screw([-X + 20 + (i * (L - 40)) / (n - 1), s * (h + T), T / 2], [0, -s, 0], { through: T, receive: SW, insertion: 24, type: 'woodScrew', label: 'mould side–bottom' });
    for (const e of [-1, 1]) for (const z of [45, 80]) A.screw([e * (X + T / 2), s * (h + T), z], [0, -s, 0], { through: T, receive: SW, insertion: 24, type: 'woodScrew', label: 'mould side–end' });
  }
  b.end();
  const kg = ((L * SW * 65) / 1e6) * 1.05;
  b.infoLine('Soap mould', `inside ${L} × ${SW} × ${SH} mm: ± ${kg.toFixed(1)} kg of soap when it is filled to 65 mm, ${p.bars} bars of ± ${Math.round((1000 * kg) / p.bars)} g`);
}

/** Cutting guide: four guide boards on a base with a slit for the blade between them, and a stop at one bar from the slit. */
function cutter(b, p, x0) {
  const y0 = -420, A = axes(b, { o: [x0, y0, 0] }), SLIT = 2, h = SW / 2 + 1.5, W = h + T, ua = 170, uc = p.bar + T + 40;
  b.newUnit();
  b.begin('Cutting guide', 'guide boards on a base, a slit for the blade and a stop');
  for (const s of [-1, 1]) A.block('Guide base', '21x95', [-ua, s < 0 ? -W : 0, 0], [uc, s < 0 ? 0 : W, T], { rip: W, ripCuts: 1, glued: true, visible: 'upper' });
  b.glue(3);
  for (const s of [-1, 1]) for (const [u0, u1] of [[-ua, -SLIT / 2], [SLIT / 2, uc]]) {
    A.block('Guide board', '21x95', [u0, s * h, T], [u1, s * W, T + 95], { remark: 'ends exactly square: they guide the blade' });
    for (const u of [u0 + 18, u1 - 18]) A.screw([u, s * (h + T / 2), 0], [0, 0, 1], { through: T, receive: 95, insertion: 34, type: 'woodScrew', label: 'guide base–guide board (from below, + glue)' });
  }
  const us = SLIT / 2 + p.bar;
  A.block('Stop', '21x95', [us, -h, T], [us + T, h, T + 70], { rip: 70, ripCuts: 1, remark: 'exactly square; decides the thickness of the bars' });
  for (const v of [-24, 24]) A.screw([us + T / 2, v, 0], [0, 0, 1], { through: T, receive: 70, insertion: 34, type: 'woodScrew', label: 'guide base–stop (from below, + glue)' });
  b.end();
  b.size('upper', A.p(SLIT / 2, -W, T), A.p(us, -W, T), 'h', 'lower', 0);
}

function texts(b, p) {
  const hc = p.candle + 105, hs = CURE + (p.shelves - 1) * PITCH + 90, dc = (p.perStick * STEP + 20) + 2 * (R + 30);
  b.infoLine('Outside dimension', candles(p) ? (soap(p) ? `${WIDE + 4} × ${Math.max(dc, DEEP + R)} × ${Math.max(hc, hs)} mm for the largest of the parts` : `604 × ${dc} × ${hc} mm`) : `${WIDE} × ${DEEP + R} × ${hs} mm for the largest of the parts`);
  if (candles(p)) {
    b.article('thermometerProbe', 1, 'for the wax and the lye; keep the wax between 70 and 75 °C');
    b.message('warning', 'Wax burns like oil. Melt it only in a water bath (a pot in a larger pan of water, on an electric plate), never straight on the plate or over an open fire, and never above 90 °C. Do not leave it for a moment.');
    b.message('warning', 'Never put water on burning wax: it throws flaming wax round the room. Switch off the heat, put the lid on the pot and keep a fire blanket within reach. Water drops in the wax splash as well: dry the candles after the cold bath.');
    b.message('info', 'Keep children and hair away from hot wax, and cover floor and table. Cool a burn under lukewarm running water for 20 minutes.');
    b.step('Dipping rack: saw four posts and the rails. Screw the rails to the posts from the inside, first the two long sides flat on the table, then the cross rails.');
    b.step(`Dipping sticks: clamp them together and saw the cuts for the wicks across all of them, ${STEP} mm apart and 3 mm deep. Round and sand the ends.`);
    b.step('Use: hang a wick in every saw cut with a nut at the end as a weight. Dip for a second, let it cool for three minutes on the rack, and dip again: 20 to 30 times. Roll the candles straight while they are warm and cut off the foot with the nut.');
  }
  if (soap(p)) {
    b.message('warning', 'Lye (sodium hydroxide) blinds and burns: always wear tight safety glasses, long rubber gloves and long sleeves, and work by an open window or under the hood. Pour the lye into the cold water, never the water on the lye. Keep children and animals out.');
    b.message('warning', 'Splashes: rinse at once with plenty of water, the eyes for 15 minutes, and call an emergency number. No aluminium pots. Weigh every oil and calculate the lye with a soap calculator; never guess.');
    b.message('info', 'Line the mould with baking paper every time: the soap bites into bare wood, and the paper lifts the loaf out. Cut it after one or two days and let the bars cure for four to six weeks, turned every week, in a dry room without sun.');
    b.step('Curing rack: make the shelves on the bench first. Screw the slats, sanded, on their two laths from below. Screw the rear rails to the rear posts, then screw and glue every shelf level between the posts, through its laths from the inside.');
    b.step('Soap mould: rip the bottom and the ends, screw the sides against them and check that the inside is square and smooth. Fold a strip of baking paper to fit.');
    b.step(`Cutting guide: glue the two base boards. Set the guide boards with the blade itself between them, so the slit is just wide enough, and screw them on from below. Screw the stop on ${p.bar} mm from the slit.`);
    b.step('Use: lay the loaf between the guide boards, push it against the stop and press a wide straight knife or plaster blade down through the slit.');
  }
}
