// Potato fork: a row of round steel tines under a tube that you step on, with two long timber handles. You stand on it, lean back and the
// whole ridge comes up; the soil falls between the tines and the potatoes stay on top.
import { WOOD_OUTSIDE, finishParameter, fixMatParameter, number, speciesParameter } from '../../blocks/parameters.js';
import { bar, choice, paintParameter, weldingDone } from '../../blocks/steelFrame.js';
import { E_STEEL, FY } from '../../core/steel.js';

const T = 50, ROD = 16, PL = { t: 8, w: 50, L: 222 }, LEAN = (10 * Math.PI) / 180;   // tube; tine; plate beside the handle; handles lean back

export default {
  id: 'potatoFork', name: 'Broad fork for lifting potatoes', sv: 'Bredgrep för potatisskörd', category: 'Kitchen garden', outside: true, welded: true,
  description: 'Lifts a whole potato ridge at once, with your weight instead of your back: step on the bar, lean back on two long handles, and the soil falls through the tines. Also loosens beds without turning them.',
  parameters: [
    choice('tines', 'Width', 'Dimensions', '9', [['7', '7 tines, 370 mm: heavier soil, lighter fork'], ['9', '9 tines, 480 mm: a whole ridge in loose soil']]),
    number('depth', 'Length of the tines', 220, 300, 260, { hint: 'potatoes lie 10–25 cm deep in the ridge' }),
    number('handle', 'Length of the handles', 950, 1250, 1100, { hint: 'above the bar: about up to your lowest rib' }),
    speciesParameter(WOOD_OUTSIDE, 'spruce'), fixMatParameter('hotDipGalvanised'), { ...paintParameter(true), defaultValue: 'bare', hint: 'a tool that you wipe clean and oil every autumn does without paint' }, finishParameter('none'),
  ],
  groups: (p) => [...WOOD_OUTSIDE[p.material].groups, 'steelTube', 'steelFlat', 'steelRod'],
  build(p, b) {
    const n = Number(p.tines), step = 58, half = ((n - 1) * step) / 2, X = half + ROD / 2, z0 = p.depth, zt = z0 + T, xh = half - 1.5 * step + PL.t / 2;
    b.begin('Steel fork', 'tines and two plates welded to a tube');
    bar(b, { name: 'Bar', section: '50x50x3', p: [-X, 0, z0 + T / 2], q: [X, 0, z0 + T / 2], n: [0, 0, 1], remark: 'you step on it' });
    for (let i = 0; i < n; i++) {
      const x = -half + i * step;
      bar(b, { name: 'Tine', section: '16x16', p: [x, 0, z0], q: [x, 0, 0], n: [1, 0, 0], weld: 'p', a: 4, label: 'tine–bar (all round)', remark: 'grind a point of 50 mm, blunt at the end' });
    }
    const d = [0, Math.sin(LEAN), Math.cos(LEAN)], m = [0, -d[2], d[1]], at = (x, s, k) => [x, s * d[1] + k * m[1], zt + s * d[2] + k * m[2]];
    for (const e of [-1, 1]) bar(b, { name: 'Handle plate', section: '8x50', p: at(e * xh, 0, 0), q: at(e * xh, PL.L, 0), n: [1, 0, 0], cutP: [0, 0, 1], weld: 'p', a: 4, label: 'handle plate–bar (all round)', remark: 'two holes Ø9; round the upper corners' });
    b.end();
    for (const e of [-1, 1]) {
      const x = e > 0 ? xh + PL.t / 2 : -xh - PL.t / 2 - 45, s0 = 18, s1 = p.handle / d[2];
      // straight in front, tapering at the back towards the grip
      b.part({ name: 'Handle', section: '45x70', poly: [at(x, s0, 35), at(x, s1 - 14, 35), at(x, s1, 21), at(x, s1, 6), at(x, s1 - 14, -8), at(x, PL.L + 60, -35), at(x, s0, -35)], n: [1, 0, 0], as: d, remark: 'taper the back towards the grip, round over all edges and round the last 250 mm' });
      for (const s of [62, 187]) b.bolt({ pos: at(e * (xh + PL.t / 2 + 45), s, 0), dir: [-e, 0, 0], clamp: 45 + PL.t, d: 8, label: 'handle–plate' });
    }
    strength(b, p, n, xh);
    const H = Math.round(zt + p.handle), back = Math.round((p.handle * Math.tan(LEAN)) + 35);
    b.infoLine('Outside dimension (W × D × H)', `${2 * X} × ${back + 40} × ${H} mm`);
    b.infoLine('Between the tines', `${step - ROD} mm: smaller potatoes fall through`);
    b.infoLine('Work', '± 40 to 80 m of row per hour, with picking up (estimate)');
    b.message('info', 'Cut the haulm two weeks before and lift on a dry day. Stand the fork beside or behind the plant, step on the bar with both feet until it touches the ground, step back and lean on the handles. Shake, pick up, one step back.');
    b.message('info', 'Pull with your body weight, not with a jerk. When one tine is caught behind a stone, pull it out and try again beside it: seven or nine tines together carry the force, one alone bends.');
    b.message('info', 'For loose soil and ridges. In stony ground or stiff clay a spading fork with four strong tines is better.');
    b.message('info', 'Wear sturdy shoes, keep feet and children away from the points, and hang the fork up with the points down or against the wall.');
    weldingDone(b, p, { outside: true });
    b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
    b.size('front', [-X, 0, 0], [-X, 0, zt], 'v', 'left', 0);
    b.size('front', [X, 0, 0], [X, 0, H], 'v', 'right', 0);
    b.step('Saw the tines, grind the points and mark their places on the bar. Clamp a straight lath along the points.');
    b.step('Tack every tine first, from the middle outwards and by turns left and right, check that they stand in line and only then weld them all round.');
    b.step('Weld the handle plates on at the same angle and grind the ends of the bar flat for the plugs.');
    b.step(p.steelFinish === 'bare' ? 'Grind the welds and rub all steel with linseed oil; do that again every autumn. The tines polish themselves in the soil.' : 'Grind, degrease, prime and paint with two coats of metal paint. The tines polish themselves in the soil.');
    b.step('Saw and round the handles from timber without knots. Drill through the plates, bolt them on the outside and rub them with linseed oil.');
  },
};

/** 300 N on both handles together, square to them. */
function strength(b, p, n, xh) {
  const P = 300, arm = p.handle - 60, M = P * p.handle;
  b.bending({ name: 'Handle', L: arm, t: 70, w: 45, n: 2, P, kind: 'cantilever', limit: 50 });
  const I = (Math.PI * ROD ** 4) / 64;
  // the soil presses halfway up the tines
  b.bending({ name: 'Tine (all tines together)', L: p.depth / 2, t: ROD, w: ROD, tube: { I, W: (2 * I) / ROD }, n, P: M / (p.depth / 2), kind: 'cantilever', E: E_STEEL, fmd: FY.S235 });
  b.bending({ name: 'Bar (standing on it)', L: 2 * xh, t: T, w: T, tube: { I: 208500, W: 8340 }, n: 1, P: 1000, E: E_STEEL, fmd: FY.S235 });
}
