// Sawbuck (sågbock): crossed legs in pairs carry the log in a V, so it cannot roll while you saw. Every pair is bolted at the
// crossing; four rails on the outside of the legs keep the pairs upright. All metal stays below the lowest point of the log.
import { fits } from '../blocks/beam.js';
import { carryInfo } from '../blocks/moving.js';
import { finishParameter, fixMatParameter, number, speciesParameter, WOOD_OUTSIDE } from '../blocks/parameters.js';
import { clip, rad } from '../core/geo.js';

const T = 45, W = 95, LEAN = 35, SIN = Math.sin(rad(LEAN)), COS = Math.cos(rad(LEAN)), END = 40;
/** Largest distance between two pairs: a piece of 50 cm still lies on two of them. */
const FIELD = 480;
/** Heaviest log: 200 kg, green birch of 300 mm and nearly 3 m, carried by two pairs. */
const LOG = 2000, DIAMETER = 300;

/** Pair of crossed legs round x, crossing at height zc. Returns the point (s along the leg, r square to it) per leg. */
function cross(b, { x, zc, H }) {
  for (const [side, name, x0] of /** @type {[number, string, number][]} */ ([[1, 'Leg (foot at the front)', x - T], [-1, 'Leg (foot at the back)', x]])) {
    const P = (s, r) => [side * (s * SIN - r * COS), zc + s * COS + r * SIN], top = (H - zc - (W / 2) * SIN) / COS;
    const poly = clip([P(-3000, -W / 2), P(top, -W / 2), P(top, W / 2), P(-3000, W / 2)], [0, -1], 0);
    b.part({ name, section: '45x95', poly: poly.map(([y, z]) => [x0, y, z]), n: [1, 0, 0], as: [0, side * SIN, COS], angleA: LEAN, remark: 'foot sawn level with the ground, top square' });
  }
  b.bolt({ pos: [x - T, 0, zc], dir: [1, 0, 0], clamp: 2 * T, d: 10, label: 'crossing of the legs' });
  // both from the same side, through one leg into the other: two screws in the crossing
  for (const s of [-1, 1]) b.screw({ pos: [x + T, 0, zc + s * 45], dir: [-1, 0, 0], through: T, receive: T, insertion: 33, type: 'structuralScrew5', label: 'crossing of the legs (keeps the angle)' });
}

export default {
  id: 'sawbuck', name: 'Sawbuck for firewood', sv: 'Sågbock för ved', category: 'Workshop', outside: true,
  description: 'Firewood sawbuck of crossed legs that hold a log in a V. Bolted crossings, four rails and no metal where the chain can reach.',
  parameters: [
    number('length', 'Length', 700, 1600, 1000, { step: 20 }),
    number('height', 'Height', 800, 1100, 950, { hint: 'a log of 150 mm lies about 170 mm below the top: elbow height or a little lower' }),
    speciesParameter(WOOD_OUTSIDE, 'spruce'), fixMatParameter('hotDipGalvanised'), finishParameter('none'),
  ],
  groups: (p) => WOOD_OUTSIDE[p.material].groups,
  build(p, b) {
    const L = p.length, H = p.height, zc = Math.round(H * 0.62), foot = zc * SIN / COS + W / 2 / COS;
    const x0 = -L / 2 + END + T, n = Math.ceil((L - 2 * END - 2 * T) / FIELD), step = (L - 2 * END - 2 * T) / n;
    const xs = Array.from({ length: n + 1 }, (_, i) => x0 + i * step), seat = zc + W / 2 / SIN;
    b.begin('Pair of legs', 'two legs crossed, bolted and screwed');
    cross(b, { x: xs[0], zc, H });
    b.end();
    for (const x of xs.slice(1)) { b.begin('Pair of legs', 'two legs crossed, bolted and screwed'); cross(b, { x, zc, H }); b.end(); }
    // rails on the outer edge of the legs: low, and just under the crossing
    for (const side of [1, -1]) for (const [zr, name] of /** @type {[number, string][]} */ ([[190, 'Bottom rail'], [zc - 150, 'Top rail']])) {
      const s = (zr - zc) / COS, P = (a, r) => [side * (a * SIN - r * COS), zc + a * COS + r * SIN];
      const poly = [[-L / 2, ...P(s - W / 2, W / 2)], [L / 2, ...P(s - W / 2, W / 2)], [L / 2, ...P(s + W / 2, W / 2)], [-L / 2, ...P(s + W / 2, W / 2)]];
      b.part({ name, section: '45x95', poly, n: [0, -side * COS, SIN], as: [1, 0, 0], length: L });
      for (const x of xs) for (const d of [-24, 24]) {
        const [y, z] = P(s + d, W / 2 + T);
        b.screw({ pos: [x - side * T / 2, y, z], dir: [0, side * COS, -SIN], through: T, receive: W, insertion: 55, type: 'structuralScrew5', label: 'rail–leg' });
      }
    }
    // a log presses square on both legs of two pairs, N = G / (2 sin); it touches the leg where its circle meets the V
    const arm = (DIAMETER / 2 + W / 2) * COS / SIN, reach = (H - seat) * 2 * SIN;
    const most = Math.min(DIAMETER, Math.floor(reach / 25) * 25);
    b.bending({ name: 'Leg (log of 200 kg on two pairs)', L: arm, t: W, w: T, P: LOG / 2 / (2 * SIN), kind: 'cantilever' });
    if (!fits(W, T, step, 1, 1.5)) b.message('warning', 'The rails are long for their section: add a pair of legs.');
    b.tilt({ name: 'pulling the saw at the log (15 kg)', P: 150, armLoad: seat + 75, armWeight: foot, extraKg: 15, advice: 'Choose a lower sawbuck.' });
    b.infoLine('Outside dimension (L × D × H)', `${L} × ${Math.round(2 * foot)} × ${H} mm`);
    carryInfo(b);
    b.infoLine('Log', `diameter up to ${most} mm, 200 kg; its underside lies ${Math.round(seat)} mm above the ground`);
    b.infoLine('Pairs of legs', `${n + 1}, ${Math.round(step)} mm apart: every piece longer than that rests on two of them`);
    b.message('info', 'Saw between the pairs of legs or beyond the end, never above a rail or a leg. The highest metal is the bolt, 80 mm below the log. With a chainsaw, use one with a chain brake and wear leg, eye and ear protection; the pieces fall down between the legs.');
    b.message('info', 'Set it level on firm ground. Lift it off wet grass after use, or stand the feet on slabs: the end grain of the feet draws water.');
    b.size('front', [-L / 2, 0, 0], [L / 2, 0, 0], 'h', 'lower', 0);
    b.size('side', [0, -foot, 0], [0, foot, 0], 'h', 'lower', 0);
    b.size('side', [0, foot, 0], [0, foot, H], 'v', 'right', 0);
    b.size('side', [0, -foot, 0], [0, -foot, zc], 'v', 'left', 0);
    b.step(`Saw all legs to the same length, with the foot at ${LEAN}°. Mark the crossing on every leg, lay a pair crosswise, drill through both and fix the bolt.`);
    b.step('Set the angle with the first pair on a flat floor: both feet flat, then drive the two screws beside the bolt. Use this pair as the template for the others.');
    b.step('Stand the pairs upright with the front feet in line and screw the rails on: first the two low ones, then the two under the crossing.');
    b.step('Check that no screw point sticks out inside the V, and oil or paint the end grain of the feet twice.');
  },
};
