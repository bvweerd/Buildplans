// House bed: a low bed in the shape of a small house. Two gables of posts with rafters, held together by the bed rails below, two eaves
// beams and a ridge; the slats lie low, so a toddler gets in and out alone.
import { axes } from '../../blocks/basis.js';
import { finishParameter, number } from '../../blocks/parameters.js';

const T = 45, W = 70, RAIL = 120, LATH = { t: 34, w: 70 }, PLAY = 10, Q = Math.SQRT1_2;

export default {
  id: 'houseBed', name: 'House bed for a child', sv: 'Hussäng för barn', category: 'Bedroom & kids\' room', outside: false,
  description: 'Low bed in the shape of a little house: a toddler climbs in alone, and a cloth or a string of lights over the ridge makes it a den.',
  parameters: [
    { id: 'mattress', label: 'Mattress', group: 'Dimensions', type: 'choice', defaultValue: '900x2000', options: [['700x1600', '70 × 160 cm'], ['800x1800', '80 × 180 cm'], ['800x2000', '80 × 200 cm'], ['900x2000', '90 × 200 cm']].map(([value, label]) => ({ value, label })) },
    number('height', 'Height of top of slats', 130, 250, 150, { hint: 'low: with a mattress of 12 cm a child falls 27 cm at most' }),
    number('eaves', 'Height of the posts', 900, 1400, 1150, { hint: 'the ridge comes half a bed width higher' }),
    finishParameter('lacquer'),
  ],
  groups: () => ['structural'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const [MB, ML] = p.mattress.split('x').map(Number), A = axes(b), Xi = ML / 2 + PLAY, Yi = MB / 2 + PLAY, Yo = Yi + T + W, zl = p.height, z1 = zl + 40, z0 = z1 - RAIL, E = p.eaves;
    const k = { p, b, A, MB, ML, Xi, Yi, Yo, zl, z0, z1, E, under: (y) => E + Yo - Math.abs(y), peak: E + Yo + W / Q };
    for (const s of [-1, 1]) gable(k, s);
    base(k); roof(k); finish(k);
  },
};

/** Two posts sawn off at 45° with two rafters on them, in one plane. */
function gable(k, s) {
  const { b, A, Xi, Yi, Yo, E, under, peak } = k, x = s > 0 ? Xi - T : -Xi, out = 70, xm = x + T / 2, h = W / Q;
  b.begin(s < 0 ? 'Left gable' : 'Right gable', 'two posts sawn off at 45°, the rafters screwed on them from above');
  for (const d of [-1, 1]) {
    A.part('Post', '45x70', [[x, d * Yo, 0], [x, d * (Yi + T), 0], [x, d * (Yi + T), under(Yi + T)], [x, d * Yo, E]], [1, 0, 0], [0, 0, 1], { angleB: 45, remark: 'round over all edges (r 5)' });
    const e = Yo + out, yr = T / 2;
    A.part('Rafter', '45x70', [[x, d * yr, under(yr)], [x, d * yr, under(yr) + h], [x, d * (e + W * Q), under(e) + W * Q], [x, d * e, under(e)]], [1, 0, 0], [0, d * Q, -Q], { angleA: 45, remark: 'plumb cut against the ridge, square at the eaves; round over all edges' });
    // plumb through the rafter into the sloping top of the post
    for (const [v, dx] of [[20, -10], [50, 10]]) {
      const y = Yo - v;
      A.screw([xm + dx, d * y, under(y) + h], [0, 0, -1], { through: h, receive: 300, insertion: 55, type: 'structuralScrew6', label: 'rafter–post (sunk, plugged)' });
    }
    // level from the sloping top of the rafter into the ridge
    const z = peak - T / 2 - 52, y0 = Yo + E + h - z;
    A.screw([xm + d * 10, d * y0, z], [0, -d, 0], { through: y0 - yr, receive: T, insertion: 32, type: 'structuralScrew6', label: 'rafter–ridge (sunk, plugged)' });
  }
  b.end();
}

/** Bed rails, slat rails and slats. */
function base(k) {
  const { b, A, Xi, Yi, zl, z0, z1 } = k, zr = zl - LATH.t, Xe = Xi + T;
  b.begin('Bed base', 'side and end rails, slat rails glued and screwed inside, slats across');
  for (const d of [-1, 1]) {
    A.block('Side rail', '45x120', [-Xe, d * Yi, z0], [Xe, d * (Yi + T), z1], { remark: 'round over the top edges well' });
    for (const s of [-1, 1]) for (const [dx, z] of [[-11, z0 + 28], [11, z1 - 50], [-11, z1 - 22]]) A.screw([s * (Xi - T / 2) + dx, d * Yi, z], [0, d, 0], { through: T, receive: W, insertion: 50, type: 'structuralScrew6', label: 'side rail–post (from inside)' });
    A.block('End rail', '45x120', [d * Xi, -Yi, z0], [d * Xe, Yi, z1]);
    for (const e of [-1, 1]) for (const z of [z0 + 25, z0 + 60, z1 - 25]) A.screw([d * (Xi + T / 2), e * (Yi + T), z], [0, -e, 0], { through: T, receive: 400, insertion: 75, type: 'structuralScrew6', label: 'side rail–end rail (sunk, plugged)' });
    A.block('Slat rail', '45x45', [-Xi, d * Yi, zr - T], [Xi, d * (Yi - T), zr]);
    const xs = (i) => -Xi + 80 + (i * (2 * Xi - 160)) / 6;
    for (let i = 0; i < 7; i++) A.screw([xs(i), d * (Yi - T), zr - T / 2], [0, d, 0], { through: T, receive: T, insertion: 32, type: 'structuralScrew5', label: 'slat rail–side rail (+ glue)' });
    b.glue(2);
  }
  // openings between the slats stay under 60 mm: no child's foot gets stuck
  const n = Math.ceil((2 * Xi + 55) / (LATH.w + 55)), gap = (2 * Xi - n * LATH.w) / (n - 1);
  for (let i = 0; i < n; i++) {
    const x = -Xi + i * (LATH.w + gap);
    A.block('Slat', '34x70', [x, -Yi, zr], [x + LATH.w, Yi, zl]);
    for (const d of [-1, 1]) for (const dx of [-16, 16]) A.screw([x + LATH.w / 2 + dx, d * (Yi - T / 2), zl], [0, 0, -1], { through: LATH.t, receive: T, insertion: 26, type: 'woodScrew', label: 'slat–slat rail (under the mattress)' });
  }
  b.end();
  k.n = n; k.gap = gap;
}

/** Ridge between the rafters and the two eaves beams against the posts. */
function roof(k) {
  const { A, Xi, Yi, peak, under } = k, zt = under(Yi + T) - 60;
  A.block('Ridge', '45x95', [-Xi, -T / 2, peak - T / 2 - 95], [Xi, T / 2, peak - T / 2], { remark: 'round over the edges' });
  for (const d of [-1, 1]) {
    A.block('Eaves beam', '45x70', [-Xi, d * Yi, zt - W], [Xi, d * (Yi + T), zt], { remark: 'round over the edges' });
    for (const s of [-1, 1]) for (const [dx, z] of [[-10, zt - 20], [10, zt - 50]]) A.screw([s * (Xi - T / 2) + dx, d * Yi, z], [0, d, 0], { through: T, receive: W, insertion: 50, type: 'structuralScrew6', label: 'eaves beam–post (from inside)' });
  }
  k.zt = zt;
}

/** The eaves keep the posts off the wall: an arm beside each rear post reaches it, with a bracket on its end. */
function wallArms(k) {
  const { b, A, Xi, Yi, Yo, E } = k, z = E - 200, yW = Yo + 70 + W * Q;   // the eaves of the rafters touch the wall
  for (const s of [-1, 1]) {
    const x = s * (Xi - T), xe = s * (Xi - 2 * T);
    A.block('Wall arm', '45x70', [x, Yi + T, z], [xe, yW, z + W], { remark: 'from the rear post to the wall; round over the edges' });
    for (const [dy, dz] of [[18, 20], [52, 50]]) A.screw([xe, Yi + T + dy, z + dz], [s, 0, 0], { through: T, receive: T, insertion: 32, type: 'structuralScrew6', label: 'wall arm–post (from inside)' });
    b.angleBracket({ c: [xe, yW, z + W / 2], nA: [-s, 0, 0], nB: [0, -1, 0], explanation: 'from the wall arm to the wall: climbing children make it rock', id: 'bracket70', leg: 70, wide: 40 });
  }
}

function finish(k) {
  const { b, MB, ML, Xi, Yi, Yo, zl, z0, z1, E, peak, zt, n, gap } = k, L = 2 * (Xi - T), r = Math.round;
  b.bending({ name: 'Slat (adult of 80 kg reading a story, on 2 slats)', L: 2 * Yi - T, t: LATH.t, w: LATH.w, n: 2, P: 800, duration: 'medium' });
  b.bending({ name: 'Side rail (two adults sitting on the edge)', L, t: RAIL, w: T, P: 1000, duration: 'medium' });
  b.bending({ name: 'Ridge (child of 40 kg hanging on it)', L, t: 95, w: T, P: 600 });
  b.bending({ name: 'Eaves beam (child of 40 kg hanging on it)', L, t: W, w: T, P: 400 });
  b.cladding({ name: 'Mattress', poly: [[-ML / 2, -MB / 2, zl], [ML / 2, -MB / 2, zl], [ML / 2, MB / 2, zl], [-ML / 2, MB / 2, zl]], n: [0, 0, 1], as: [1, 0, 0], t: 120, colour: '#d9d4c6', kg: 9 });
  b.tilt({ name: 'child of 40 kg hanging on the outside of the roof', P: 400, armLoad: 60, armWeight: Yo, advice: 'Choose a wider mattress.' });
  wallArms(k);
  b.message('warning', 'The roof is for a cloth and lights, not for climbing: say so, and screw the bed to the wall. No cords, chains or curtain loops longer than 200 mm where a small child sleeps, and lights on batteries only.');
  b.message('info', 'Openings a child can get into are under 60 mm or over 230 mm here. Keep it that way when you add a fence or a gate: between those sizes a head or a foot gets stuck.');
  b.message('info', 'Use a lacquer, paint or oil that is safe for toys (EN 71-3). Lift the mattress every week: so near the floor it can get damp underneath.');
  b.size('front', [-Xi - T, 0, 0], [Xi + T, 0, 0], 'h', 'lower', 0);
  b.size('front', [-Xi, 0, 0], [-Xi, 0, r(peak)], 'v', 'left', 1);
  b.size('front', [-Xi, 0, 0], [-Xi, 0, zl], 'v', 'left', 0);
  b.size('front', [Xi, 0, z1], [Xi, 0, zt - W], 'v', 'right', 0);
  b.size('side', [0, -Yo, 0], [0, Yo, 0], 'h', 'lower', 0);
  b.size('side', [0, -Yo, 0], [0, -Yo, E], 'v', 'left', 0);
  b.infoLine('Outside dimension (L × W × H)', `${r(2 * (Xi + T))} × ${r(2 * (Yo + 70 + W * Q))} × ${r(peak)} mm`);
  b.infoLine('Mattress', `${MB / 10} × ${ML / 10} cm (not included), its edge 40 mm below the top of the rails`);
  b.infoLine('Slats', `${n} pieces 34 × 70 with ${r(gap)} mm between them, ${r(z0)} mm of air under the rails`);
  b.step('Cut all parts to length. Saw the tops of the posts at 45°, and the plumb cuts of the rafters. Round over every edge (r 5) and sand.');
  b.step('Lay each gable flat on the floor with a scrap of the ridge between the rafters, check that it is symmetrical, and screw the rafters to the posts from above.');
  b.step('Glue and screw the slat rails inside the side rails. Stand the gables up with a helper and screw the side rails and the eaves beams to the posts from inside.');
  b.step('Screw the end rails between the side rails. Set the ridge between the rafters and screw it from both sides.');
  b.step('Check the diagonals, screw the slats down with equal gaps and glue plugs over the sunk screws. Lacquer, and let it air for a week.');
  b.step('Screw a wall arm to the inside of each rear post, its end against the wall, and fix both arms to the wall with the two brackets.');
}
