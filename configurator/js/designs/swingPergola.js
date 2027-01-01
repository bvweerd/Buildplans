// Pergola with a swing bench under it: two long frames with double top beams as in pergola.js, end frames with double cross rails
// bolted to both sides of the posts, and on those a separate double bench beam in the middle that carries the bench. Knee braces of
// post timber in both directions; the posts stand in concrete on cast-in irons.
import { axes } from '../blocks/basis.js';
import { twinBeamKnee } from '../blocks/brace.js';
import { cushionParameter } from '../blocks/cushions.js';
import { footing } from '../blocks/groundPost.js';
import { hangingBench, suspension } from '../blocks/hangingBench.js';
import { finishParameter, fixMatParameter, number, sizeChoice, speciesParameter, WOOD_OUTSIDE } from '../blocks/parameters.js';
import { parseSize } from '../core/catalogue.js';
import { template } from '../language.js';

const PW = 95, S = 45, HB = 195, HC = 145, HR = 95, OVER = 300;     // post, beam thickness, top beam, cross rail, rafter; end overhang
const PERSON = 80, BENCH = 50;                                       // kg per person on average, kg of the bench with its chains

export default {
  id: 'swingPergola', name: 'Pergola with swing bench', sv: 'Pergola med hammock', category: 'Garden furniture', outside: true,
  marketPrice: { wording: 'Pergola in pine plus a separate hammock without roof', price: 9824, source: 'Pricerunner and Byggmax 2026-12' },
  description: 'Pergola of posts 95 × 95 with double beams and rafters, and a swing bench for two or three people on chains under its own bench beam. Knee braces in both directions, posts anchored in concrete, trellis at the ends if you like.',
  parameters: [
    number('benchLength', 'Bench length', 1100, 1800, 1400, { group: 'Bench', step: 50, hint: 'about 500 mm per person' }),
    number('seatDepth', 'Seat depth', 420, 600, 500, { group: 'Bench' }),
    number('seatHeight', 'Seat height (hanging)', 400, 520, 450, { group: 'Bench' }),
    { id: 'backAngle', label: 'Back angle', group: 'Bench', type: 'number', unit: '°', min: 100, max: 115, step: 1, defaultValue: 106 },
    number('depth', 'Depth', 2000, 3000, 2200, { step: 50, hint: 'length of the rafters' }),
    number('height', 'Clear height', 2200, 2500, 2250, { step: 50, hint: 'under the long beams' }),
    number('sideRoom', 'Free space between seat and frame', 250, 600, 300, { hint: 'on each side, so nobody gets a hand or elbow against a post' }),
    number('joistDistance', 'Joist spacing', 250, 700, 420),
    { id: 'trellis', label: 'Trellis at the ends', group: 'Layout', type: 'choice', defaultValue: 'none', options: [{ value: 'none', label: 'none' }, { value: 'one', label: 'at one end' }, { value: 'both', label: 'at both ends' }], hint: 'for climbing plants and shelter' },
    cushionParameter(),
    speciesParameter(WOOD_OUTSIDE), sizeChoice('board', 'Seat and back boards', '28x120', ['28x120', '28x145']),
    fixMatParameter('hotDipGalvanised'), finishParameter('none'),
  ],
  groups: (p) => WOOD_OUTSIDE[p.material].groups,
  build(p, b) {
    const Lb = p.benchLength, X = Lb / 2, Xi = X + 50 + p.sideRoom, Xo = Xi + PW, XL = Xo + OVER;
    const yo = p.depth / 2 - OVER, yi = yo - PW, zP = p.height, zT = zP + HB, zd = zP - HC;
    const k = { p, b, Lb, X, Xi, Xo, XL, yo, yi, zP, zT, zd, persons: Math.max(2, Math.round(Lb / 500)) };
    for (const s of [-1, 1]) longFrame(k, s);
    for (const s of [-1, 1]) endFrame(k, s);
    swingBeam(k);
    rafters(k);
    for (const s of p.trellis === 'both' ? [-1, 1] : p.trellis === 'one' ? [-1] : []) endTrellis(k, s);
    const { t: tz, w: wz } = parseSize(p.board), q = { ...p, backHeight: 450, withFrame: true };
    const kb = { Hb: zP, Hs: p.seatHeight, Lb, X, arm: '45x95', fr: '45x95', tz, wz, xKett: X - 22.5, hook: { id: 'swingBracket', as: [0, 1, 0], size: [80, 40, 4], label: 'swing bracket', explanation: 'under the bench beam, rated for at least 200 kg; plate across the beam with one bolt M10 right through each half, washers on top; never a bolt in the seam' } };
    Object.assign(kb, hangingBench(q, b, kb));
    suspension(q, b, kb);
    checks(k, kb);
    texts(k, kb);
  },
};

/** Long frame: two posts, a top beam on both sides of them, knee braces between the beams, and the irons in concrete. s: front −1, rear 1. */
function longFrame({ b, Xi, Xo, XL, yo, yi, zP, zT }, s) {
  const y0 = s < 0 ? -yo : yi;
  b.begin('Long frame', 'two posts with a top beam on both sides, carriage bolts M10; knee braces between the beams (assemble it on the ground, then raise it)');
  for (const t of [-1, 1]) b.block({ name: 'Post', section: '95x95', min: [t < 0 ? -Xo : Xi, y0, 0], max: [t < 0 ? -Xi : Xo, y0 + PW, zT], remark: 'top flush with the beams; chamfer the end grain slightly (water)' });
  for (const y of [y0 - S, y0 + PW]) b.block({ name: 'Top beam', section: '45x195', chamfer: { direction: [0, 0, -1], size: 60 }, min: [-XL, y, zP], max: [XL, y + S, zT], remark: 'finish the ends angled or rounded' });
  for (const t of [-1, 1]) {
    for (const z of [zP + 45, zT - 70]) b.bolt({ pos: [t * (Xi + PW / 2), y0 - S, z], dir: [0, 1, 0], clamp: 2 * S + PW, d: 10, label: 'beam–post–beam' });
    twinBeamKnee(axes(b, { o: [t * Xi, y0, 0], u: [-t, 0, 0] }), { zT, r: Math.min(600, Math.floor((Xi - 40) / 10) * 10) });
    const x = t * (Xi + PW / 2);
    b.hardware({ id: 'postIron', pos: [x, s * yo, 85], n: [0, s, 0], as: [0, 0, 1], size: [170, 40, 8], colour: '#555', label: 'ground anchor', explanation: 'on the outside of every post with two bolts, 330 mm of it in the concrete' });
    for (const z of [70, 140]) b.hole({ pos: [x, s * yo, z], dir: [0, -s, 0], d: 10, L: PW, label: 'bolt M10 × 120 through ground anchor and post' });
    b.article('ironBolt', 2, 'two per post through the ground anchor');
    b.article('concreteFooting', 1, 'one footing per post, with the ground anchor cast in');
    footing(b, { x, y: s * (yo - PW / 2), dg: 600, r: 100 });
  }
  b.end();
}

/** End frame: a cross rail on both sides of the two posts of an end, bolted, with knee braces between them. They carry the bench beam. */
function endFrame({ b, Xi, yo, yi, zP, zd }, s) {
  b.begin('End frame', 'a cross rail on both sides of the posts, directly under the top beams; carriage bolts M10 and knee braces between the rails');
  const A = axes(b, { o: [s * Xi, 0, 0], u: [0, 1, 0], v: [s, 0, 0] });
  for (const v of [-S, PW]) A.block('Cross rail', '45x145', [-yo - 130, v, zd], [yo + 130, v + S, zP], { chamfer: { direction: [0, 0, -1], size: 45 }, remark: 'bottom corners of the ends at 45°' });
  for (const t of [-1, 1]) {
    for (const [u, z] of [[-20, zd + 42], [20, zd + 103]]) b.bolt({ pos: A.p(t * (yo - PW / 2) + u, -S, z), dir: A.d(0, 1, 0), clamp: 2 * S + PW, d: 10, label: 'cross rail–post–cross rail' });
    twinBeamKnee(axes(b, { o: A.p(t * yi, 0, 0), u: [0, -t, 0], v: [s, 0, 0] }), { zT: zP, r: Math.min(550, Math.floor((yi - 60) / 10) * 10), name: 'Transverse knee brace', remark: 'post timber; one end vertical, one horizontal (flush with the top of the cross rails)' });
  }
  b.end();
}

/** Swing beam: two beams on edge screwed together, lying on the four cross rails. */
function swingBeam({ b, Xi, Xo, XL: Xe, zP, zT }) {
  const n = Math.round((2 * Xe) / 400);
  b.begin('Bench beam', 'two beams on edge against each other; it lies on the cross rails at both ends');
  for (const y of [-S, 0]) b.block({ name: 'Bench beam', section: '45x195', chamfer: { direction: [0, 0, -1], size: 60 }, min: [-Xe, y, zP], max: [Xe, y + S, zT], remark: 'straight timber without large knots at the lower edge' });
  for (let i = 0; i < n; i++) for (const z of [zP + 60, zP + 145]) b.screw({ pos: [-Xe + 150 + (i * (2 * Xe - 300)) / (n - 1), i % 2 ? -S : S, z], dir: [0, i % 2 ? 1 : -1, 0], through: S, receive: S, insertion: 35, type: 'structuralScrew6', label: 'beam parts together' });
  b.end();
  for (const s of [-1, 1]) for (const x of [Xi - S / 2, Xo + S / 2]) for (const y of [-22.5, 22.5]) b.screw({ pos: [s * x, y, zT], dir: [0, 0, -1], through: HB, receive: HC, insertion: 80, type: 'structuralScrew8', label: 'bench beam–cross rail (from above)' });
}

/** Rafters across the three beams. */
function rafters({ p, b, XL, yo, yi, zT }) {
  const n = Math.max(3, Math.round((2 * XL - S) / p.joistDistance) + 1), D = p.depth;
  for (let i = 0; i < n; i++) {
    const x = -XL + (i * (2 * XL - S)) / (n - 1);
    b.block({ name: 'Rafter', section: '45x95', chamfer: { direction: [0, 0, -1], size: 45 }, min: [x, -D / 2, zT], max: [x + S, D / 2, zT + HR], remark: 'bottom corners of the ends at 45°' });
    for (const y of [-yo - 22.5, -yi + 22.5, 0, yi - 22.5, yo + 22.5]) b.screw({ pos: [x + S / 2, y || 22.5, zT + HR], dir: [0, 0, -1], through: HR, receive: HB, insertion: 60, type: 'structuralScrew6', label: 'rafter–beam' });
  }
}

/** Trellis on the outside of the two posts of an end: laths across, and upright laths on those. */
function endTrellis({ b, Xo, yo, zd }, s) {
  const A = axes(b, { o: [s * Xo, 0, 0], u: [0, 1, 0], v: [s, 0, 0] }), T = 28, W = 45, z0 = 230, z1 = zd - 30;
  const nz = Math.round((z1 - z0 - W) / 210), nu = Math.round((2 * yo - W) / 210);
  const zs = Array.from({ length: nz + 1 }, (_, i) => z0 + (i * (z1 - z0 - W)) / nz), us = Array.from({ length: nu + 1 }, (_, i) => -yo + (i * (2 * yo - W)) / nu);
  b.begin('Trellis', 'laths across on the outside of the posts, upright laths screwed to them from behind');
  for (const z of zs) A.block('Trellis slat', '28x45', [-yo, 0, z], [yo, T, z + W]);
  for (const u of us) A.block('Upright trellis slat', '28x45', [u, T, z0 - 40], [u + W, 2 * T, z1 + 20], { remark: 'round over the top end' });
  for (const z of zs) for (const [i, u] of us.entries()) {
    if (i > 0 && i < nu) A.screw([u + W / 2, 0, z + W / 2], [0, 1, 0], { through: T, receive: T, insertion: 20, type: 'deckScrew', label: 'slat–slat (from behind)' });
    else A.screw([u + W / 2, 2 * T, z + W / 2], [0, -1, 0], { through: 2 * T, receive: PW, insertion: 45, type: 'structuralScrew5', label: 'slats–post' });
  }
  b.end();
}

/** Load of a swing: at the lowest point twice the weight (let go at 60°), towards front and rear 0.42 × the weight (at 30°). */
function checks({ b, X, Xi, yo, yi, zP, persons }, kb) {
  const W = (persons * PERSON + BENCH) * 10, a = Xi - X + 22.5, L = 2 * (Xi - S / 2), peak = 2 * W;
  // two loads of peak/2 at a distance a from the supports: moment peak/2 · a, as an equal load in the middle
  b.bending({ name: 'Bench beam (everybody on the bench, swinging ×2)', L, t: HB, w: S, n: 2, P: (2 * peak * a) / L, consequence: 'high' });
  b.bending({ name: 'Cross rails under the bench beam (swinging ×2)', L: 2 * yi, t: HC, w: S, n: 2, P: peak / 2, consequence: 'high' });
  b.bending({ name: 'Post below the knee brace (sideways push of the swing)', L: zP - 550, t: PW, w: PW, P: (0.42 * W) / 4, kind: 'cantilever', consequence: 'high' });
  b.bending({ name: 'Rafter (1 person doing maintenance)', L: yi, t: HR, w: S, P: 1000 });
  b.bending({ name: 'Seat boards (1 person in the middle)', L: kb.middle ? kb.xKett : 2 * kb.xKett, t: kb.tz, w: kb.wz, n: 2, P: 1000 });
  b.bending({ name: 'Back board (leaning back)', L: 2 * (X - 67.5), t: kb.tz, w: kb.wz, n: 2, P: 400 });
  // the weight of the people presses in the middle; the two footings on the lifting side (± 60 kg each) have twice the lever
  b.tilt({ name: 'everybody swinging to 30°', P: 0.42 * W, armLoad: zP, armWeight: yo, extraKg: 4 * 60 + (0.89 * W) / 9.81, advice: 'Choose a deeper pergola.' });
  b.infoLine('Load per chain', template('± {kg} kg at the lowest point ({n} people, ×2) – chain max 320 kg', { kg: Math.round(peak / 20), n: persons }));
}

/** Sizes, info lines and steps. */
function texts({ p, b, X, Xi, Xo, XL, yo, zP, zT, persons }, kb) {
  const H = zT + HR, D = p.depth, room = Math.round(((zP - p.seatHeight) * 0.5 + p.seatDepth / 2 + 600) / 100) * 100;
  b.infoLine('Outside dimension (L × D × H)', `${2 * XL} × ${D} × ${H} mm`);
  b.infoLine('Bench', `${p.benchLength} × ${Math.round(kb.yA - kb.yV)} mm, ${kb.nz} seat boards, ${kb.nr} back boards, armrests`);
  b.infoLine('Made for', `${persons} people`);
  b.infoLine('Clear between the posts', `${2 * Xi} mm wide, ${2 * (yo - PW)} mm deep`);
  b.message('info', template('Space: keep {m} m free in front of and behind the middle of the bench (no wall, table or planter), and nobody walks there while it swings.', { m: (room / 1000).toFixed(1) }));
  b.message('warning', 'Safety: cast the ground anchors in concrete and let it harden for a week before the first swing. Check chains, brackets and bolts every spring.');
  b.message('info', 'Frost: in clay or other frost-prone soil the footings go deeper than the frost line, or on ground screws.');
  b.size('front', [-XL, 0, H], [XL, 0, H], 'h', 'upper', 0);
  b.size('front', [-Xo, 0, 0], [Xo, 0, 0], 'h', 'lower', 1);
  b.size('front', [-X, 0, p.seatHeight], [X, 0, p.seatHeight], 'h', 'lower', 0);
  b.size('front', [-XL, 0, 0], [-XL, 0, H], 'v', 'left', 0);
  b.size('front', [-XL, 0, 0], [-XL, 0, zP], 'v', 'left', 1);
  b.size('front', [XL, 0, 0], [XL, 0, p.seatHeight], 'v', 'right', 0);
  b.size('side', [0, -D / 2, H], [0, D / 2, H], 'h', 'upper', 0);
  b.size('side', [0, -yo, 0], [0, yo, 0], 'h', 'lower', 0);
  b.step('Lay the two posts of a long frame on the ground and clamp the top beams on both sides, tops flush. Check the diagonals, drill through beam, post and beam and fit two carriage bolts M10 per post. Put the knee braces between the beams: screws through the post below, a carriage bolt above. Make the second frame the same.');
  b.step('Dig four holes for the form tubes and bolt the ground anchors to the outside of the posts. Raise the long frames with two or three people, prop them plumb and bolt the cross rails to both sides of the posts, tight under the top beams. Add the transverse knee braces.');
  b.step('Check that everything is level and square, then pour the concrete round the ground anchors. Keep the post ends about 20 mm clear of the concrete and let it harden for a week.');
  b.step('Screw the two halves of the bench beam together, lift it on the cross rails in the middle and fix it with four long screws per end. Lay the rafters at equal distances and screw them to all three beams.');
  if (p.trellis !== 'none') b.step('Screw the upright trellis slats to the cross slats from behind, flat on the ground, then screw the panel to the outside of the posts.');
  b.step('Build the bench: seat rails with back supports and arm posts (carriage bolts), long rails, then seat and back boards. Screw the armrests onto the arm posts and against the back supports.');
  b.step('Bolt the swing brackets under the bench beam, exactly above the seat rails. Drill Ø13 vertically through the seat rails in front of the seat and horizontally through the back supports, and Ø16 through the armrests where the chains pass.');
  b.step('Hang the chains in a V to a carabiner, one chain from there to the swing bracket, and set the seat a little lower at the back. Load the bench with its full weight for an hour, then tighten all bolts again before anybody swings.');
  b.step('Round over all edges (especially armrests and front of the seat), sand and finish.');
}
