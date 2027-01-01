// Rose arch: four posts in concrete with ladder panels at the sides, two beams with knee braces and laths on top, flat or as a
// small gable. Calculated as if it were completely overgrown, because then the wind pushes against a wall of leaves.
import { rad } from '../core/geo.js';
import { knee } from '../blocks/brace.js';
import { digIn, groundPost, postConcrete } from '../blocks/groundPost.js';
import { finishParameter, fixMatParameter, number, WIND_QP, windParameter } from '../blocks/parameters.js';
import { bendingStrength, GAMMA_D } from '../core/strength.js';

const S = 45, LT = 28, BH = 95, OVER = 170, PITCH = 35;
/** Thickness of the growth outside the timber (mm) and the force coefficient of a leafy face. */
const GROWTH = 150, CF = 1.2, PERIOD = 0.86;

export default {
  id: 'roseArch', name: 'Rose arch', sv: 'Rosenbåge', category: 'Decks, fences & paths', outside: true,
  description: 'Walk-through arch for roses, clematis or honeysuckle: posts in concrete, ladder panels at both sides and laths over two beams, flat or with a small gable. Strong enough for a storm when it is completely overgrown.',
  parameters: [
    number('width', 'Clear width', 900, 1800, 1200),
    number('depth', 'Depth', 500, 1500, 700),
    number('height', 'Clear height under the beams', 2050, 2400, 2150),
    { id: 'top', label: 'Top', group: 'Layout', type: 'choice', defaultValue: 'gable', options: [{ value: 'gable', label: 'small gable' }, { value: 'flat', label: 'flat, like a pergola' }] },
    windParameter({ sheltered: true }), fixMatParameter('hotDipGalvanised'), finishParameter('none'),
  ],
  groups: () => ['pressureTreated'],
  build(p, b) {
    const gable = p.top === 'gable', H = p.height, dg = digIn(0.75 * H);
    let P = 70, w = wind(p, P, gable);
    if (!w.ok) w = wind(p, P = 95, gable);
    const xi = p.width / 2, xc = xi + P / 2, yc = p.depth / 2 - P / 2, Xb = xi + P + OVER, zB = H + BH, ridge = gable ? Math.round(20 + Xb * Math.tan(rad(PITCH))) : S;
    const k = { p, b, P, xi, xc, yc, H, Xb, zB, ridge, dg };
    for (const s of [-1, 1]) sidePanel(k, s);
    for (const s of [-1, 1]) beam(k, s);
    if (gable) gableTop(k); else flatTop(k);
    postConcrete(b, 4, { dg, r: P > 70 ? 125 : 100, size: `${P}x${P}` });
    b.bending({ name: 'Post (storm on the overgrown arch)', L: w.lever, t: P, w: P, n: 4, P: w.F, kind: 'cantilever', duration: 'instantaneous' });
    b.bending({ name: 'Beam (wet growth and snow, 60 kg)', L: p.width + P, t: BH, w: S, P: 600, duration: 'medium' });
    if (!w.ok) b.message('warning', 'At this windy place an overgrown arch of this size is too much for posts of 95 × 95: prune the growth back in autumn, or choose a smaller arch.');
    b.infoLine('Outside dimension (W × D × H)', `${Math.round(2 * Xb)} × ${p.depth} × ${Math.round(zB + ridge + (gable ? LT : 0))} mm`);
    b.infoLine('Posts', `${P} × ${P} mm, ${dg} mm in the ground (chosen for the wind)`);
    b.infoLine('Wind when overgrown', `${(w.F / 1000).toFixed(1)} kN on the whole arch`);
    texts(k, gable);
  },
};

/** Storm against the overgrown front (the walking direction, where the posts stand free): force, lever and whether posts P carry it. */
function wind(p, P, gable) {
  const z = p.height / 1000, q = WIND_QP[p.wind] * PERIOD * CF * 1000, leg = (P + 2 * GROWTH) / 1000, top = (p.width + 2 * P + 2 * OVER) / 1000;
  const parts = [[2 * leg * z, z / 2], [top * (gable ? 0.55 : 0.35), z + 0.2]], A = parts.reduce((s, [a]) => s + a, 0);
  const F = q * A, lever = (parts.reduce((s, [a, h]) => s + a * h, 0) / A) * 1000;
  const fmd = bendingStrength({ t: P, w: P, duration: 'instantaneous', serviceClass: 3, outdoor: true });
  return { F, lever, ok: (1.5 * GAMMA_D.low * F * lever) / (4 * P ** 3 / 6) <= fmd };
}

/** Two posts with a ladder panel between them: laths on two battens, screwed from the inside of the arch. */
function sidePanel({ b, P, xi, xc, yc, H, dg }, s) {
  const x = (d) => s * (xi + d), y0 = -yc + P / 2, y1 = yc - P / 2, zs = 120, ze = H - 60;
  const span = (a, c) => [Math.min(x(a), x(c)), Math.max(x(a), x(c))];
  for (const y of [-yc, yc]) {
    groundPost(b, { x: s * xc, y0: y - P / 2, size: `${P}x${P}`, top: H, dg, name: 'Arch post', r: P > 70 ? 125 : 100, remark: `${dg} mm in the ground` });
  }
  b.begin('Side panel', 'laths on two battens, screwed from inside');
  const [b0, b1] = span(P - LT - S, P - LT), [l0, l1] = span(P - LT, P);
  const battens = [[y0, 1], [y1 - S, -1]];
  for (const [y] of battens) b.block({ name: 'Batten', section: '45x45', min: [b0, y, zs], max: [b1, y + S, ze] });
  if (y1 - y0 > 700) { battens.push([-S / 2, 0]); b.block({ name: 'Batten', section: '45x45', min: [b0, -S / 2, zs], max: [b1, S / 2, ze] }); }
  const n = Math.round((ze - zs - S) / 230);
  for (let i = 0; i <= n; i++) {
    const z = zs + (i * (ze - zs - S)) / n;
    b.block({ name: 'Climbing lath', section: '28x45', min: [l0, y0, z], max: [l1, y1, z + S], visible: 'front' });
    for (const [y] of battens) for (const d of [-9, 9]) b.screw({ pos: [x(P - LT - S), y + S / 2 + d, z + S / 2 + d], dir: [s, 0, 0], through: S, receive: LT, insertion: 15, type: 'structuralScrew5', label: 'batten–climbing lath (from inside)' });
  }
  b.end();
  for (const [y, d] of battens.slice(0, 2)) for (let i = 0; i < 4; i++) {
    const z = zs + 110 + (i * (ze - zs - 220)) / 3, near = zs + Math.round((z - zs) / ((ze - zs - S) / n)) * ((ze - zs - S) / n) + S / 2;
    for (const e of [-14, 14]) b.screw({ pos: [(b0 + b1) / 2, d > 0 ? y + S : y, near + 90 + e > ze - 30 ? near - 90 + e : near + 90 + e], dir: [0, -d, 0], through: S, receive: P, insertion: 45, type: 'structuralScrew5', label: 'batten–post' });
  }
}

/** Beam on two posts with knee braces in the same plane. */
function beam({ b, P, xi, xc, yc, H, Xb, zB, p }, s) {
  const y = s * yc, r = Math.min(330, p.width / 2 - 120);
  b.block({ name: 'Arch beam', section: '45x95', min: [-Xb, y - S / 2, H], max: [Xb, y + S / 2, zB], chamfer: { direction: [0, 0, -1], size: 60 }, remark: 'lower corners bevelled 45°' });
  for (const e of [-1, 1]) {
    for (const d of [-18, 18]) b.screw({ pos: [e * xc + d, y, zB], dir: [0, 0, -1], through: BH, receive: 600, insertion: 85, type: 'structuralScrew6', label: 'arch beam–post (from above)' });
    knee(b, { size: '45x70', corner: [e * xi, y - S / 2, H], post: [0, 0, -1], beam: [-e, 0, 0], r, n: [0, 1, 0], remark: 'both ends 45°, against post and beam',
      fastening: { a: 58, k: 40, spread: [-10, 10], post: { receive: P, insertion: 45, type: 'structuralScrew5', label: 'knee brace–post' }, beam: { receive: BH, insertion: 50, type: 'structuralScrew5', label: 'knee brace–arch beam' } } });
  }
}

/** Laths of 45 × 45 over both beams, with bevelled ends. */
function flatTop({ b, p, yc, Xb, zB }) {
  const n = Math.ceil((2 * Xb - 160) / 260), Y = p.depth / 2 + 70;
  for (let i = 0; i <= n; i++) {
    const x = -Xb + 80 + (i * (2 * Xb - 160)) / n;
    b.block({ name: 'Top lath', section: '45x45', min: [x - S / 2, -Y, zB], max: [x + S / 2, Y, zB + S], chamfer: { direction: [0, 0, -1], size: 20 } });
    for (const s of [-1, 1]) for (const d of [-9, 9]) b.screw({ pos: [x + d, s * yc + d, zB + S], dir: [0, 0, -1], through: S, receive: BH, insertion: 45, type: 'structuralScrew5', label: 'joist–beam (top lath)' });
  }
}

/** Two pairs of small rafters on the beams with laths over them. */
function gableTop({ b, p, yc, Xb, zB, ridge }) {
  const a = rad(PITCH), ta = Math.tan(a), w = 70, hv = w / Math.cos(a), top = (x) => zB + ridge - x * ta, n = [Math.sin(a), 0, Math.cos(a)];
  for (const sy of [-1, 1]) for (const s of [-1, 1]) {
    const y = sy * yc - S / 2, x1 = Xb - (hv - 20) / ta;                        // where the underside meets the beam
    b.part({ name: 'Gable rafter', section: '45x70', poly: [[s * Xb, y, zB], [s * Xb, y, zB + 20], [0, y, zB + ridge], [0, y, zB + ridge - hv], [s * x1, y, zB]], n: [0, 1, 0], as: [s * Math.cos(a), 0, -Math.sin(a)], angleA: 90 - PITCH, angleB: PITCH, remark: 'foot sawn level on the beam with a square nose of 20 mm, upper end plumb' });
    // foot: square to the slope, where the rafter still lies on the beam
    for (const [x, dy] of [[Xb - 32, -8], [Xb - 52, 8]]) { const t = (top(x) - zB) * Math.cos(a); b.screw({ pos: [s * x, y + S / 2 + dy, top(x)], dir: [-s * n[0], 0, -n[2]], through: t, receive: BH, insertion: 50, type: 'structuralScrew5', label: 'gable rafter–arch beam' }); }
    // ridge: level through one rafter into the other
    const dz = s > 0 ? 42 : 58; b.screw({ pos: [(s * dz) / ta, y + S / 2 + s * 9, zB + ridge - dz], dir: [-s, 0, 0], through: dz / ta, receive: 80, insertion: 38, type: 'structuralScrew5', label: 'gable rafter–gable rafter at the ridge' });
  }
  const L = Xb / Math.cos(a), m = Math.max(3, Math.round((L - 130) / 210)), Y = p.depth / 2 + 60;
  for (const s of [-1, 1]) for (let i = 0; i <= m; i++) {
    const c = 40 + (i * (L - 130)) / m, P = (k, y) => [s * k * Math.cos(a), y, zB + ridge - k * Math.sin(a)];
    b.part({ name: 'Roof lath', section: '28x45', poly: [P(c - S / 2, -Y), P(c + S / 2, -Y), P(c + S / 2, Y), P(c - S / 2, Y)], n: [s * n[0], 0, n[2]], as: [0, 1, 0], length: 2 * Y });
    for (const sy of [-1, 1]) for (const d of [-9, 9]) { const q = P(c + d, sy * yc + d); b.screw({ pos: [q[0] + s * n[0] * LT, q[1], q[2] + n[2] * LT], dir: [-s * n[0], 0, -n[2]], through: LT, receive: 70, insertion: 27, type: 'deckScrew', label: 'roof lath–gable rafter' }); }
  }
}

function texts({ b, P, xi, yc, H, Xb, zB, ridge, dg }, gable) {
  b.message('info', 'Tie the shoots to the laths with soft twine, spread like a fan, and keep the passage free: thorns at head height scratch. Leave 300 mm between the roots and the footings, on the outside of the arch.');
  b.message('info', 'Frost can lift short footings in clay or silt: there, go below the frost line (Värmland ± 1 m). Cut ends in the ground: brush them with preservative and stand the posts on gravel, so water drains away.');
  b.size('front', [-xi, 0, 0], [xi, 0, 0], 'h', 'lower', 0);
  b.size('front', [-Xb, 0, 0], [Xb, 0, 0], 'h', 'lower', 1);
  b.size('front', [-Xb, 0, 0], [-Xb, 0, H], 'v', 'left', 0);
  b.size('front', [-Xb, 0, 0], [-Xb, 0, zB + ridge], 'v', 'left', 1);
  b.size('front', [Xb, 0, -dg], [Xb, 0, 0], 'v', 'right', 0);
  b.size('side', [0, -yc - P / 2, 0], [0, yc + P / 2, 0], 'h', 'lower', 0);
  b.step('Screw the laths of the side panels to the battens from the inside, evenly spaced, with a spacer.');
  b.step(`Dig four holes ${dg + 100} mm deep with 100 mm of gravel at the bottom. Set the posts plumb in line, with the side panels between them as spacers, and check the diagonals before the concrete goes in.`);
  b.step('Saw the posts to one height, screw the beams on top and fit the knee braces tight in the corners.');
  b.step(gable ? 'Saw the gable rafters from one template, screw them together at the ridge and to the beams, and screw the laths over them from the ridge downwards.' : 'Bevel the ends of the top laths and screw them over the beams, evenly spaced.');
}
