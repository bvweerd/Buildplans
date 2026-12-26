// Climbing frame for beans and peas: A-frames of two sloping legs with laths across, cords of jute between the laths, and a peg
// beside every leg against the wind.
import { axes, bevelledSurface } from '../../blocks/basis.js';
import { WOOD_OUTSIDE, finishParameter, fixMatParameter, number, speciesParameter, windParameter, WIND_QP } from '../../blocks/parameters.js';
import { fits } from '../../blocks/beam.js';
import { clip } from '../../core/geo.js';
import { bendingStrength, GAMMA_D } from '../../core/strength.js';

const W = 45, T = 28;                                     // legs 45 × 45, laths 28 × 45
const LEAVES = 0.8;                                       // wind on a wall of leaves: force = LEAVES × qp × area (dense but not closed)

export default {
  id: 'beanTrellis', name: 'Climbing frame for beans and peas', sv: 'Klätterställning för bönor och ärter', category: 'Garden & patio', outside: true,
  description: 'A-frame of battens with jute cords for climbing beans, peas or cucumbers. You pick from both sides and from inside; pegs in the ground hold it in the wind.',
  parameters: [
    number('length', 'Length', 1000, 4800, 2400, { step: 100 }), number('height', 'Height', 1500, 2200, 2000),
    number('base', 'Width at the ground', 900, 1500, 1200),
    { id: 'plant', label: 'For', group: 'Dimensions', type: 'choice', defaultValue: 'beans', options: [{ value: 'beans', label: 'climbing beans, cucumbers (upright cords)' }, { value: 'peas', label: 'peas, sweet peas (cords both ways)' }] },
    number('cord', 'Distance between the cords', 100, 300, 200, { hint: 'beans: one or two plants per cord' }),
    windParameter({ sheltered: true }), speciesParameter(WOOD_OUTSIDE), fixMatParameter('hotDipGalvanised'), finishParameter('none'),
  ],
  groups: (p) => WOOD_OUTSIDE[p.material].groups,
  build(p, b) {
    const L = p.length, X = L / 2, H = p.height, B = p.base / 2, S = Math.hypot(H, B), sa = B / S, ca = H / S;   // a = angle from upright
    const nF = Math.max(2, Math.ceil((L - W) / frameSpacing(p, ca)) + 1), xs = Array.from({ length: nF }, (_, i) => -X + (i * (L - W)) / (nF - 1));
    const n = lathCount(p), zs = Array.from({ length: n }, (_, i) => 200 + (i * (H - 350)) / (n - 1));
    for (const [i, x] of xs.entries()) aFrame(b, { x, inner: i === nF - 1 ? -1 : 1, B, H, sa, ca, S });
    let cords = 0;
    for (const s of [-1, 1]) cords += slope(b, { p, s, xs, zs, X, B, S, sa, ca, L });
    for (const [i, x] of xs.entries()) pegs(b, { x, inner: i === nF - 1 ? -1 : 1, B, H, ca });
    b.article('juteTwine', Math.ceil(cords / 250), `± ${Math.ceil(cords)} m, new every spring`);
    // wind square to the frame: the windward pegs are pulled out of the ground
    const area = (L * H) / 1e6, F = LEAVES * WIND_QP[p.wind] * area, pull = (F * 0.55 * H) / p.base / nF, hold = (4 * W * 420 * 0.012) / 1000;
    // a frame that gives in a gust does no harm: deflection L/100
    b.bending({ name: 'Leg (wind on the plants)', L: (H - 350) / ca, t: W, w: W, n: 1, P: (0.625 * F * 1000) / 2 / nF, duration: 'instantaneous', limit: 100 });
    b.bending({ name: 'Lath (wind on the plants)', L: (L - W) / (nF - 1), t: T, w: W, n: 1, P: (0.625 * F * 1000) / 2 / zs.length / (nF - 1), duration: 'instantaneous' });
    b.infoLine('Pull on a peg in a storm', `± ${Math.round(pull * 100)} kg (a peg in firm soil holds ± ${Math.round(hold * 100)} kg)`);
    if (pull > hold) b.message('warning', 'In this wind the pegs can come loose when the frame is full of leaves. Choose a wider base or a more sheltered place, or drive a longer peg of 900 mm.');
    b.message('info', 'Place the frame lengthways from north to south, so both sides get sun. Move it to another bed every year: beans and peas do not like the same soil twice.');
    b.message('info', 'In autumn you cut the cords loose and put them on the compost with the plants. Unscrew the pegs and lay the frame flat, or leave it standing: snow does not stay on it.');
    b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
    b.size('front', [-X, 0, 0], [-X, 0, H], 'v', 'left', 0);
    b.size('side', [0, -B, 0], [0, B, 0], 'h', 'lower', 0);
    b.infoLine('Outside dimension', `${L} × ${p.base} × ${H} mm`);
    b.infoLine('Plants', `± ${2 * (Math.floor((L - 100) / p.cord) + 1)} cords`);
    b.step('Cut the legs: the top plumb, so two legs meet flat against each other, the foot level. Make one pair as a template.');
    b.step('Lay two legs flat with the tops together, screw them to each other and screw the collar across them.');
    b.step('Stand the A-frames up and screw the laths on the outside, from low to high, with the ends flush.');
    b.step('Screw a brace on the inside of each side, from the foot of the first leg up to the last leg.');
    b.step('Saw a point on the pegs. Drive them into the ground beside the legs and screw them to the legs.');
    b.step(p.plant === 'peas' ? 'Tie the upright cords from the lowest to the highest lath, then weave the level cords through them.' : 'Tie the cords from the lowest to the highest lath, with one turn round the laths between.');
  },
};

/** Laths per side, at most about 700 mm apart. */
const lathCount = (p) => Math.round((p.height - 350) / 650) + 1;

/** Largest distance between the A-frames that legs and laths carry in this wind (N, mm). */
function frameSpacing(p, ca) {
  const q = (LEAVES * WIND_QP[p.wind]) / 1000, fmd = bendingStrength({ t: W, w: W, duration: 'instantaneous', serviceClass: 3, outdoor: true });
  const leg = (p.height - 350) / ca, sigma = (s) => (1.5 * GAMMA_D.low * 0.625 * q * p.height * s * leg) / 8 / (W ** 3 / 6);
  const holds = (s) => sigma(s) <= fmd && fits(T, W, s, (q * p.height) / 2 / lathCount(p), 1.5 * GAMMA_D.low, { grade: 'C14', fmd });
  return [1250, 1100, 950, 800, 700].find(holds) ?? 600;
}

/** Two legs, plumb cut against each other, with a collar across them. */
function aFrame(b, { x, inner, B, H, sa, ca, S }) {
  const slopeAt = (z) => ((H - z) * B) / H;                // half the outside width at height z
  b.begin('A-frame', 'two legs with a collar, make flat on the floor');
  for (const s of [-1, 1]) {
    // outline in (distance from the middle, z): outside edge from the foot to the top, W thick inwards
    let q = [[B + sa * 200, -ca * 200], [B - sa * (S + 200), ca * (S + 200)]];
    q = [...q, [q[1][0] - ca * W, q[1][1] - sa * W], [q[0][0] - ca * W, q[0][1] - sa * W]];
    q = clip(clip(q, [-1, 0], 0), [0, -1], 0);
    b.part({ name: 'Leg', section: '45x45', poly: q.map(([y, z]) => [x, s * y, z]), n: [1, 0, 0], as: [0, -s * sa, ca], angleA: +((Math.asin(sa) * 180) / Math.PI).toFixed(1), angleB: +((Math.asin(sa) * 180) / Math.PI).toFixed(1), remark: 'top cut plumb, foot cut level' });
  }
  // where each leg is 30 and 40 mm thick at the plumb cut
  for (const dz of [(30 * H) / B, (40 * H) / B]) b.screw({ pos: [x + W / 2, -slopeAt(H - dz), H - dz], dir: [0, 1, 0], through: slopeAt(H - dz), receive: slopeAt(H - dz), insertion: slopeAt(H - dz) - 8, type: 'structuralScrew5', label: 'leg–leg (in the top)' });
  const z0 = H - 330, z1 = z0 + 95, xc = inner > 0 ? x + W : x - T;
  b.part({ name: 'Collar', section: '28x120', rip: 95, groups: ['deckingBoards', 'deckingBoards_spruce'], poly: [[xc, -slopeAt(z0), z0], [xc, slopeAt(z0), z0], [xc, slopeAt(z1), z1], [xc, -slopeAt(z1), z1]], n: [1, 0, 0], as: [0, 1, 0], remark: 'ends cut flush with the legs' });
  for (const s of [-1, 1]) for (const z of [z0 + 22, z1 - 22]) b.screw({ pos: [inner > 0 ? xc + T : xc, s * (slopeAt(z) - W / 2 / ca), z], dir: [-inner, 0, 0], through: T, receive: W, insertion: 27, type: 'deckScrew', label: 'collar–leg' });
  b.end();
}

/** A peg in the ground beside each foot of an A-frame, driven when the frame stands in its place. */
function pegs(b, { x, inner, B, H, ca }) {
  const ym = ((H - 80) * B) / H - W / 2 / ca, x0 = inner > 0 ? x + W : x - W;
  for (const s of [-1, 1]) {
    b.block({ name: 'Ground peg', section: '45x45', min: [x0, s * ym - W / 2, -450], max: [x0 + W, s * ym + W / 2, 150], remark: 'lower end sawn to a point; drive it 450 mm into the ground' });
    for (const z of [50, 115]) b.screw({ pos: [inner > 0 ? x0 + W : x0, s * ym, z], dir: [-inner, 0, 0], through: W, receive: W, insertion: 34, type: 'structuralScrew5', label: 'peg–leg' });
  }
}

/** Laths, brace and cords of one side; returns the metres of cord. */
function slope(b, { p, s, xs, zs, X, B, S, sa, ca, L }) {
  const up = [0, -s * sa, ca], out = [0, s * ca, sa], Q = bevelledSurface([0, s * B, 0], up, out), at = zs.map((z) => z / ca);
  for (const c of at) {
    b.part({ name: 'Lath', section: '28x45', poly: [Q(c - W / 2, -X), Q(c - W / 2, X), Q(c + W / 2, X), Q(c + W / 2, -X)], n: out, as: [1, 0, 0], length: L, remark: 'round over the edges, so the cords do not wear' });
    for (const x of xs) b.screw({ pos: Q(c, x + W / 2, T), dir: out.map((k) => -k), through: T, receive: W, insertion: 27, type: 'deckScrew', label: 'lath–leg' });
  }
  // brace on the inside of the legs, from the foot of the first to the last leg; it stays below the narrow top
  const x0 = -X, x1 = X, c0 = 220, c1 = Math.min(S * 0.62, c0 + L), A = axes(b, { o: Q(0, 0, -W), u: [1, 0, 0], v: out.map((k) => -k), w: up });
  const cos = L / Math.hypot(L, c1 - c0), h = W / cos, line = (x) => c0 + ((x - x0) / L) * (c1 - c0);
  A.part('Brace', '28x45', [[x0, 0, c0], [x1, 0, c1], [x1, 0, c1 + h], [x0, 0, c0 + h]], [0, 1, 0], [L, 0, c1 - c0], { length: L / cos, remark: 'ends cut flush with the outer legs' });
  for (const x of xs) A.screw([x + W / 2, T, line(x + W / 2) + h / 2], [0, -1, 0], { through: T, receive: W, insertion: 27, type: 'deckScrew', label: 'brace–leg' });
  // cords (display only; the length goes into the shopping list)
  const cord = (q0, q1, along) => b.cladding({ name: 'Jute cord', poly: [q0[0], q0[1], q1[1], q1[0]], n: out, as: along, t: 3, colour: '#a58a5b', kg: 0 });
  const n = Math.floor((L - 100) / p.cord) + 1, xa = -((n - 1) * p.cord) / 2, a = at[0] - 22, c = at[at.length - 1] + 22;
  for (let i = 0; i < n; i++) { const x = xa + i * p.cord; cord([Q(a, x - 2, T), Q(a, x + 2, T)], [Q(c, x - 2, T), Q(c, x + 2, T)], up); }
  let metres = (n * (c - a + 400)) / 1000;
  if (p.plant === 'peas') for (let v = at[0] + 150; v < c - 100; v += 150) { cord([Q(v - 2, -X + 30, T + 3), Q(v - 2, X - 30, T + 3)], [Q(v + 2, -X + 30, T + 3), Q(v + 2, X - 30, T + 3)], [1, 0, 0]); metres += (L * 1.2) / 1000; }
  return metres;
}
