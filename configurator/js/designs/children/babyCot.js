// Cot and playpen: two glued end panels (stiles and rails with round bars), two glued side panels between them, and a slatted
// base that is bolted to the stiles; with a spanner it all comes apart again. No drop side, nothing sticks out.
// Axes: x = length (middle 0), y = width, z up. Each panel has its own axes: u along it, v = 0 in the middle of its thickness.
// Measures built in, not settings (EN 716-1 for cots, EN 12227 for playpens, as quoted by shops and test houses; the text of the
// standards was not available, catas.com gives 500 mm above the base under load and a mattress gap under 30 mm): gaps between bars
// 45–65 mm, sides at least 600 mm above the low base and 300 mm above the high one, mattress gap at most 30 mm, slats at most
// 60 mm apart, no holes of 7–12 mm, no foothold between the two rails.
import { axes } from '../../blocks/basis.js';
import { distributeBoards } from '../../blocks/distribute.js';
import { dowelJoint } from '../../blocks/dowel.js';
import { finishParameter } from '../../blocks/parameters.js';
import { BAR, LET_IN, barSpacing, roundBars } from '../../blocks/roundBars.js';

const S = 45, STILE = 95, LOW = 70, GAP = 60, T = 22;         // rails; end stile; bottom rail; most between bars; base slat
const PLAY = 10, BED = 100;                                   // mattress play over the whole length and width; mattress thickness
const KIND = {
  cot: { under: 120, side: 650 },                             // space under the bottom rail; side above the low base
  playpen: { under: 40, side: 660 },
};
const HIGH = 350;                                             // side above the high base
const isCot = (/** @type {any} */ p) => p.kind !== 'playpen';

export default {
  id: 'babyCot', name: 'Cot or playpen', sv: 'Spjälsäng eller lekhage', category: 'Bedroom & kids\' room', outside: false,
  description: 'Solid pine cot with round bars on all sides and a base at two heights, or a playpen made the same way. Fixed sides, rounded edges, nothing that sticks out, and it comes apart with one key.',
  parameters: [
    { id: 'kind', label: 'Kind', group: 'Dimensions', type: 'choice', defaultValue: 'cot', options: [{ value: 'cot', label: 'cot to sleep in' }, { value: 'playpen', label: 'playpen to play in' }] },
    { id: 'mattress', label: 'Mattress', group: 'Dimensions', type: 'choice', defaultValue: '600x1200', isVisible: isCot, options: [{ value: '600x1200', label: '600 × 1200 mm' }, { value: '700x1400', label: '700 × 1400 mm' }] },
    { id: 'pen', label: 'Inside of the playpen', group: 'Dimensions', type: 'choice', defaultValue: '1000x1000', isVisible: (p) => !isCot(p), options: [{ value: '1000x1000', label: '1000 × 1000 mm' }, { value: '800x1200', label: '800 × 1200 mm' }] },
    { id: 'base', label: 'Height of the base', group: 'Layout', type: 'choice', defaultValue: 'high', isVisible: isCot, hint: 'the holes for both heights are drilled; lower the base before the child can sit up', options: [{ value: 'high', label: 'high: newborn, easy on your back' }, { value: 'low', label: 'low: as soon as the child can sit up' }] },
    finishParameter('lacquer'),
  ],
  groups: () => ['structural', 'panel', 'planed'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const cot = isCot(p), m = KIND[cot ? 'cot' : 'playpen'], [W, L] = (cot ? p.mattress : p.pen).split('x').map(Number);
    const X = L / 2 + PLAY / 2, Y = W / 2 + PLAY / 2, zr = m.under + LOW, H = zr + m.side;   // inside faces; top of the bottom rail
    const levels = cot ? { high: H - HIGH, low: zr } : { low: zr }, zs = levels[cot ? p.base : 'low'] ?? zr;
    const k = { b, p, cot, W, L, X, Y, zr, H, under: m.under, levels, zs };
    for (const s of [-1, 1]) endPanel(k, s);
    for (const s of [-1, 1]) sidePanel(k, s);
    base(k); texts(k); sizes(k);
  },
};

const EDGE = 'round over all edges (r 5) and sand smooth';

/** Two rails with bars between u0 and u1; returns number and gap of the bars. */
function railsAndBars(k, A, u0, u1) {
  const { zr, H, under } = k, h = S / 2, q = barSpacing(u1 - u0, GAP);
  A.block('Bottom rail', '45x70', [u0, -h, under], [u1, h, zr], { remark: `${q.n} holes Ø${BAR}, ${LET_IN} mm deep in the top; ${EDGE}` });
  A.block('Top rail', '45x45', [u0, -h, H - S], [u1, h, H], { remark: `${q.n} holes Ø${BAR}, ${LET_IN} mm deep; drill it clamped to the bottom rail; ${EDGE}` });
  roundBars(A, { u0, n: q.n, g: q.g, zb: zr, zt: H - S });
  return q;
}

/** End panel: wide stiles down to the floor, rails dowelled between them. */
function endPanel(k, s) {
  const { b, X, Y, zr, H, under, levels } = k, h = S / 2;
  const A = axes(b, { o: [s * (X + h), 0, 0], u: [0, 1, 0], v: [s, 0, 0] }), u1 = Y + S, u0 = u1 - STILE;
  b.newUnit();
  b.begin('End panel', 'two stiles on the floor, two rails with glued-in bars between them', { together: true });
  for (const d of [-1, 1]) A.block('End stile', '45x95', [d * u0, -h, 0], [d * u1, h, H], { remark: EDGE });
  k.end = railsAndBars(k, A, -u0, u0);
  for (const d of [-1, 1]) for (const [z0, z1] of [[under, zr], [H - S, H]]) dowelJoint(b, { at: [z0 + 12, z1 - 12].map((z) => A.p(d * u0, 0, z)), dir: A.d(d, 0, 0), d: 10, L: 60, into: 30, seam: [A.p(d * u0, 0, z0 + 3), A.p(d * u0, 0, z1 - 3)], label: 'rail–stile' });
  b.end();
  // the other height of the base: the same two holes, Ø6.5, too small for a finger
  for (const z of Object.values(levels)) if (z !== k.zs) for (const d of [-1, 1]) A.hole([d * (Y - 28), h, z - T - h], [0, -1, 0], { d: 6, L: S, label: 'bolt hole Ø6.5 for the other height of the base' });
}

/** Side panel between the end panels: one bolt with a barrel nut and one loose dowel per corner. */
function sidePanel(k, s) {
  const { b, X, Y, zr, H, under } = k, h = S / 2, A = axes(b, { o: [0, s * (Y + h), 0], u: [1, 0, 0], v: [0, s, 0] });
  b.newUnit();
  b.begin('Side panel', 'two rails with glued-in bars; bolted between the end panels', { together: true });
  k.side = railsAndBars(k, A, -X, X);
  b.end();
  for (const d of [-1, 1]) for (const [z0, z1] of [[under, zr], [H - S, H]]) {
    const z = (z0 + z1) / 2, dz = z1 - z0 > 50 ? 20 : 13;
    A.hole([d * (X + S), 0, z], [-d, 0, 0], { d: 6, L: 95, label: 'furniture bolt M6 × 90 with barrel nut, flat head sunk flush' });
    A.hole([d * (X + 25), 0, z - dz], [-d, 0, 0], { d: 8, L: 50, label: 'dowel Ø8 × 50, glued in the side rail only: it keeps the rail from turning' });
  }
  b.article('joinBolt6', 4, 'side panels to the end panels; barrel nut in from the inside, flush');
  b.article('woodDowel', 4, 'fluted wood dowels, with wood glue');
}

/** Slatted base: a flat frame with slats on it, screwed from below and bolted to the four stiles. */
function base(k) {
  const { b, cot, X, Y, zs } = k, z = zs - T, y1 = Y - 3, yl = Y - 53, span = 2 * (yl - S);
  const mid = span > 750, rows = [-yl + S / 2, ...(mid ? [0] : []), yl - S / 2];
  b.newUnit();
  b.begin('Base', 'a frame with slats across it, screwed on from below');
  for (const s of [-1, 1]) b.block({ name: 'End bearer', section: '45x45', min: [s > 0 ? X - S : -X, -y1, z - S], max: [s > 0 ? X : S - X, y1, z], remark: 'holes Ø6.5 drilled together with the stiles' });
  for (const y of rows) {
    b.block({ name: 'Long bearer', section: '45x45', min: [S - X, y - S / 2, z - S], max: [X - S, y + S / 2, z] });
    for (const s of [-1, 1]) for (const d of [-10, 10]) b.screw({ pos: [s * X, y + d, z - S / 2 + d], dir: [-s, 0, 0], through: S, receive: 300, insertion: 55, type: 'structuralScrew5', label: 'end bearer–long bearer' });
  }
  const G = 58, n = Math.floor((2 * X + G) / (STILE + G)), rest = (2 * X - n * STILE - (n - 1) * G) / 2;
  const slats = cot ? Array.from({ length: n }, (_, i) => ({ a0: -X + rest + i * (STILE + G), a1: -X + rest + i * (STILE + G) + STILE, rip: undefined })) : distributeBoards(-X, X, STILE, 5, 50);
  for (const q of slats) {
    b.block({ name: cot ? 'Base slat' : 'Floor board', section: '22x95', groups: ['panel'], rip: q.rip, ripCuts: q.rip ? 1 : 0, visible: 'upper', min: [q.a0, -y1, z], max: [q.a1, y1, zs], remark: 'planed side up, edges rounded' });
    // clear of the end bearer: the screw goes up through a long bearer
    const lo = Math.max(q.a0 + 14, S - X + 10), hi = Math.min(q.a1 - 14, X - S - 10);
    for (const y of rows) for (const [x, d] of hi - lo > 20 ? [[lo, -8], [hi, 8]] : [[(lo + hi) / 2, 0]]) b.screw({ pos: [x, y + d, z - S], dir: [0, 0, 1], through: S, receive: T, insertion: 15, type: 'woodScrew', label: 'bearer–slat (from below)' });
  }
  b.end();
  for (const s of [-1, 1]) for (const t of [-1, 1]) b.hole({ pos: [s * (X + S), t * (Y - 28), z - S / 2], dir: [-s, 0, 0], d: 6, L: 2 * S, label: 'carriage bolt M6 × 100, nut with lock ring inside, under the base' });
  b.article('bolt6x100', 4, 'base to the stiles, smooth head outside, nut under the base');
  const w = cot ? [k.L, k.W, BED] : [2 * X - 20, 2 * Y - 20, 20];
  b.cladding({ name: cot ? 'Mattress (bought)' : 'Play mat (bought)', poly: [[-w[0] / 2, -w[1] / 2, zs], [w[0] / 2, -w[1] / 2, zs], [w[0] / 2, w[1] / 2, zs], [-w[0] / 2, w[1] / 2, zs]], n: [0, 0, 1], as: [1, 0, 0], t: w[2], colour: '#eef0ee', kg: cot ? 5 : 1 });
  Object.assign(k, { span: mid ? span / 2 - S / 2 : span, mid, gapSlat: cot ? G : 5 });
}

function texts(k) {
  const { b, cot, X, Y, zr, H, zs, side, end, levels } = k, r = Math.round, kg = 15;
  // 15 kg is the child of both standards; landing after a jump gives about three times the weight
  b.bending({ name: 'Slat of the base (child of 15 kg jumping)', L: k.span, t: T, w: STILE, P: kg * 30 });
  b.bending({ name: 'Long bearer of the base (child of 15 kg jumping)', L: 2 * (X - S), t: S, w: S, n: k.mid ? 1 : 2, P: kg * 30 });
  b.bending({ name: 'Top rail (30 kg leaning against the middle)', L: 2 * X, t: S, w: S, P: 300 });
  // glued in at both ends: half the moment of a loose bar, so half the span
  b.bending({ name: 'Bar (child shaking it with 140 N)', L: (H - S - zr) / 2, t: BAR, w: BAR, P: 140, round: true });
  b.tilt({ name: 'a child pulls itself up on the top rail and leans out', P: kg * 10, armLoad: 100, armWeight: Y + S, advice: 'Stand it against a wall.' });
  b.message('warning', cot
    ? 'Made to the measures of the standard for cots (EN 716), but not tested: nobody has tried this cot in a test house, and you are the maker. Do not sell it or give it away. Check every glued bar with a hard pull before the child sleeps in it, and tighten the bolts every month.'
    : 'Made to the measures of the standard for playpens (EN 12227), but not tested: nobody has tried this playpen in a test house, and you are the maker. Do not sell it or give it away. Check every glued bar with a hard pull before the child plays in it, and tighten the bolts every month.', 'babyCot.norm');
  if (cot) {
    b.message('warning', 'Lower the base as soon as the child can sit up, kneel or pull itself up, at ± 5 months. Stop using the cot when the child tries to climb out, at the latest at 15 kg or ± 3 years.');
    b.message('warning', 'Only a firm mattress of exactly this size and at most 100 mm thick, the gap beside it never more than 30 mm. No second mattress, no bumper, pillow, loose toys or cords in the cot, and keep it clear of blinds, curtains and radiators.');
  } else {
    b.message('warning', 'Only while you are near, and not to sleep in. No big toys or cushions inside: a child uses them as a step. Stop when the child tries to climb out, at the latest at 15 kg, and keep it clear of cords, blinds, stoves and stairs.');
    b.message('info', 'Lay a foam play mat on the boards, one that covers the whole floor and lies flat. Do not step in yourself: the floor is made for a child.');
  }
  b.message('info', 'Use a lacquer or oil that is safe for toys (EN 71-3) and let it harden for two weeks: children chew the top rail.');
  b.infoLine('Outside dimension (L × W × H)', `${r(2 * (X + S))} × ${r(2 * (Y + S))} × ${H} mm`);
  b.infoLine('Gaps between the bars', `${side.g.toFixed(0)} mm in the sides, ${end.g.toFixed(0)} mm in the ends (the standard: 45 to 65 mm)`);
  b.infoLine('Side above the base', cot ? `${H - levels.high} mm with the high base (at least 300), ${H - levels.low} mm with the low base (at least 600)` : `${H - zs} mm (at least 600)`);
  if (cot) b.infoLine('Play round the mattress', `${PLAY} mm in all between the rails, at most ${r(PLAY + S - BAR)} mm between the bars (at most 30)`);
  b.step(`Clamp each pair of rails together and mark the holes: ${side.n} in the sides, ${r(side.g + BAR)} mm centre to centre, ${end.n} in the ends, ${r(end.g + BAR)} mm. Drill them ${LET_IN} mm deep with a Forstner bit Ø${BAR} and a depth stop; try the bit on a scrap piece first.`);
  b.step('Choose boards without loose knots. Round over every edge (r 5) and sand everything to grain 180 before you glue; also round the tops of the stiles, so no clothing or cord can catch.');
  b.step('Glue the bars into the bottom rail and set the top rail on them. For the ends, dowel and glue the stiles on at once. Check the diagonals, clamp, and wipe off the glue. Test every bar with a hard pull the next day.');
  b.step('Drill the bolt holes square through the stiles, with a stand or a guide, and on into the side rails. Drill the barrel nut holes from the inside. Glue the loose dowels into the side rails only.');
  b.step(cot ? 'Make the base frame, clamp it between the end panels at both heights and drill the four holes Ø6.5 through stile and bearer together each time. Then screw the slats on from below.' : 'Make the floor frame, clamp it between the end panels and drill the four holes Ø6.5 through stile and bearer together. Then screw the boards on from below.');
  b.step('Lacquer all parts and let them harden. Bolt the side panels between the end panels, then the base to the stiles: smooth heads outside, lock nuts inside under the base.');
  b.step('Check it on your knees with the measures in the list: run a stocking over every edge, it must not catch; no bolt end, splinter or open hole may be left.');
}

function sizes(k) {
  const { b, X, Y, H, zr, zs, under } = k;
  b.size('front', [-X - S, 0, 0], [X + S, 0, 0], 'h', 'lower', 0);
  b.size('front', [-X - S, 0, 0], [-X - S, 0, H], 'v', 'left', 0);
  b.size('front', [X + S, 0, zs], [X + S, 0, H], 'v', 'right', 0);
  b.size('front', [X + S, 0, 0], [X + S, 0, under], 'v', 'right', 0);
  if (zs > zr) b.size('front', [X + S, 0, under], [X + S, 0, zr], 'v', 'right', 0);
  b.size('side', [0, -Y - S, 0], [0, Y + S, 0], 'h', 'lower', 0);
  b.size('upper', [-X, Y, 0], [X, Y, 0], 'h', 'upper', 0);
}
