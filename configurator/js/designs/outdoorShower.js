// Outdoor shower: screens of horizontal slats between posts in concrete, a loose duckboard on a bed of gravel and a board for a
// bought shower set. The water sinks into the ground under the duckboard.
import { axes, distribution } from '../blocks/basis.js';
import { digIn, groundPost, postConcrete, windLoad } from '../blocks/groundPost.js';
import { finishParameter, fixMatParameter, number, sizeChoice, windParameter } from '../blocks/parameters.js';
import { screenPanel } from '../blocks/screen.js';
import { parseSize } from '../core/catalogue.js';
import { bendingStrength, GAMMA_D } from '../core/strength.js';

const PW = 95, S = 45, CAP = 145, OVER = 14, Z0 = 60, FLOOR = 28, JOIST = 95;

export default {
  id: 'outdoorShower', name: 'Outdoor shower', sv: 'Utedusch', category: 'Yard & outdoor living', outside: true,
  description: 'Shower corner for the garden, pool or sauna: slatted privacy screens with a capping board, a duckboard that lifts out and a mounting board for a bought shower set. The water drains into a gravel bed.',
  parameters: [
    number('width', 'Clear width', 900, 1500, 1100), number('depth', 'Clear depth', 900, 1500, 1100),
    number('height', 'Height of the screens', 1800, 2150, 2000),
    { id: 'screens', label: 'Screens', group: 'Layout', type: 'choice', defaultValue: 'three', options: [{ value: 'three', label: 'on three sides' }, { value: 'corner', label: 'corner: back and left' }, { value: 'back', label: 'only at the back' }] },
    sizeChoice('slat', 'Slats', '22x95', ['22x95', '28x70', '28x120']),
    windParameter({ sheltered: true }), fixMatParameter('stainless_a2'), finishParameter('woodOil'),
  ],
  groups: () => ['pressureTreated', 'deckingBoards'],
  build(p, b) {
    // posts 95 × 95 carry the wind on half the screen beside them: lower screens at a windy place
    const lee = (h) => 1.5 * GAMMA_D.low * windLoad(p.wind, 1) * (Math.max(p.width + PW, p.screens === 'back' ? 0 : p.depth) / 2) * (h * h) / 2 <= (0.99 * PW ** 3 / 6) * bendingStrength({ t: PW, w: PW, duration: 'instantaneous', serviceClass: 3, outdoor: true });
    let high = p.height;
    while (!lee(high) && high > 1700) high -= 10;
    if (high < p.height) { b.adjusted(`Height of the screens ${p.height} → ${high} mm: at this windy place the posts carry no more.`); p = { ...p, height: high }; }
    const X = p.width / 2, Y = p.depth / 2, H = p.height, top = H - S, { t } = parseSize(p.slat), dg = digIn(H);
    const left = p.screens !== 'back', right = p.screens === 'three', xc = X + PW / 2, yc = Y + PW / 2, A = axes(b);
    const post = (x, y0) => groundPost(b, { x, y0, top, dg, name: 'Screen post', remark: `${dg} mm in the ground` });
    post(-xc, Y); post(xc, Y);
    if (left) post(-xc, -Y);
    if (right) post(xc, -Y);
    // back screen, over the ends of the side screens
    const ends = [-X - PW - (left ? t : 0), X + PW + (right ? t : 0)];
    const back = screenPanel(A.sub({ o: [0, Y + PW, 0], u: [1, 0, 0], v: [0, 1, 0] }), { size: p.slat, u: [-X, X], ends: /** @type {[number, number]} */ (ends), z: [Z0, top], max: X });
    for (const [on, s] of /** @type {[boolean, number][]} */ ([[left, -1], [right, 1]])) if (on) {
      screenPanel(axes(b, { o: [s * (X + PW), 0, 0], u: [0, 1, 0], v: [s, 0, 0] }), { size: p.slat, u: [-Y + PW, Y], ends: [-Y, Y + PW], z: [Z0, top], max: 900 });
    }
    caps(b, { X, Y, H, t, left, right, xc, yc, middle: back.middle });
    const xm = back.middle[Math.floor((back.middle.length - 1) / 2)];
    mountingBoard(b, { Y, top, xm });
    if (left) hookRail(b, { X, Y });
    fittings(b, { X, Y, left, xm });
    duckboard(b, { X, Y });

    const q = windLoad(p.wind, 1), bay = Math.max(p.width + PW, left ? p.depth : 0) / 2;
    b.bending({ name: 'Screen post (wind on the screen)', L: H / 2, t: PW, w: PW, P: q * bay * H, kind: 'cantilever', duration: 'instantaneous' });
    b.bending({ name: 'Duckboard (foot of 120 kg)', L: 400 - S, t: FLOOR, w: 120, P: 1200 });
    postConcrete(b, left ? (right ? 4 : 3) : 2, { dg });
    b.infoLine('Outside dimension (W × D × H)', `${Math.round(p.width + 2 * PW + ((left ? 1 : 0) + (right ? 1 : 0)) * t)} × ${Math.round(p.depth + PW + t)} × ${H} mm`);
    b.infoLine('Gap between the slats', `${back.gap.toFixed(0)} mm: nobody looks in, the wind dries the wood`);
    texts(b, { p, X, Y, H, dg, t, left });
  },
};

/** Capping boards on posts and slats, mitred over the corner posts. */
function caps(b, { X, Y, H, t, left, right, xc, yc, middle }) {
  const xo = X + PW + t + OVER, yo = Y + PW + t + OVER, z = H - S, xi = xo - CAP, yi = yo - CAP, free = X + PW + OVER;
  const cap = (pts, as, L, a, c) => b.part({ name: 'Capping board', section: '45x145', poly: pts.map(([x, y]) => [x, y, z]), n: [0, 0, 1], as, length: L, angleA: a, angleB: c, remark: 'plane the top with a slight fall, groove the underside (drip); mitre 45° at a corner' });
  const xl = left ? -xo : -free, xr = right ? xo : free;
  cap([[left ? -xi : xl, yi], [right ? xi : xr, yi], [xr, yo], [xl, yo]], [1, 0, 0], xr - xl, left ? 45 : 0, right ? 45 : 0);
  const down = (x, y, label = 'capping rail–post') => b.screw({ pos: [x, y, H], dir: [0, 0, -1], through: S, receive: 600, insertion: 75, type: 'structuralScrew6', label });
  for (const [s, on] of /** @type {[number, boolean][]} */ ([[-1, left], [1, right]])) {
    for (const [dx, dy] of on ? [[-30, 15], [5, 32]] : [[-25, 0], [25, 0]]) down(s * (xc + dx), yc + dy);
    if (!on) continue;
    cap([[s * xi, -Y - OVER], [s * xo, -Y - OVER], [s * xo, yo], [s * xi, yi]], [0, 1, 0], yo + Y + OVER, 0, 45);
    for (const [dx, dy] of [[15, -30], [32, 5]]) down(s * (xc + dx), yc + dy);
    for (const dy of [-25, 25]) down(s * xc, -Y + PW / 2 + dy);
  }
  for (const x of middle) for (const d of [-9, 9]) b.screw({ pos: [x + d, Y + PW - S / 2 + d, H], dir: [0, 0, -1], through: S, receive: 600, insertion: 45, type: 'structuralScrew5', label: 'capping rail–post (batten)' });
}

/** Board for the shower set on the middle batten, from the front: the slats close the back, and they are screwed through that same batten. */
function mountingBoard(b, { Y, top, xm }) {
  const yb = Y + PW - S - FLOOR, z1 = top - 40;
  b.block({ name: 'Mounting board', section: '28x145', min: [xm - 72.5, yb, 200], max: [xm + 72.5, yb + FLOOR, z1], chamfer: [{ direction: [0, 0, 1], size: 20 }], remark: 'the pipe runs behind it, beside the batten' });
  for (let i = 0; i < 5; i++) for (const d of [-9, 9]) b.screw({ pos: [xm + d, yb, 260 + (i * (z1 - 340)) / 4 + d], dir: [0, 1, 0], through: FLOOR, receive: S, insertion: 32, type: 'deckScrew', label: 'mounting board–batten (from the front)' });
}

/** Rail for towel hooks between the posts of the left screen, on its battens; from the front, like the mounting board. */
function hookRail(b, { X, Y }) {
  const x = -X - PW + S, y0 = -Y + PW, y1 = Y;
  b.block({ name: 'Hook rail', section: '22x95', min: [x, y0, 1560], max: [x + 22, y1, 1655] });
  for (const y of [y0 + S / 2, y1 - S / 2]) for (const d of [-1, 1]) b.screw({ pos: [x + 22, y + d * 9, 1607 + d * 24], dir: [-1, 0, 0], through: 22, receive: S, insertion: 33, type: 'deckScrew', label: 'hook rail–batten (from the front)' });
}

/** The shower set on its board and the towel hooks on their rail. */
function fittings(b, { X, Y, left, xm }) {
  const yb = Y + PW - S - FLOOR;
  b.hardware({ id: 'showerSet', pos: [xm, yb, 1450], n: [0, -1, 0], as: [0, 0, 1], size: [900, 50, 35], colour: '#c3c7ca', label: 'shower set', explanation: 'bought outdoor shower with mixer: fix it with the screws that come with it; head at about 2.1 m' });
  const ring = Array.from({ length: 16 }, (_, i) => [xm + 100 * Math.cos((i * Math.PI) / 8), yb - 330 + 100 * Math.sin((i * Math.PI) / 8), 2095]);
  b.cladding({ name: 'Shower head', poly: ring, n: [0, 0, 1], as: [1, 0, 0], t: 12, colour: '#c3c7ca' });
  b.cladding({ name: 'Shower arm', poly: [[xm - 10, yb - 340, 2107], [xm + 10, yb - 340, 2107], [xm + 10, yb - 50, 2107], [xm - 10, yb - 50, 2107]], n: [0, 0, 1], as: [0, 1, 0], t: 18, colour: '#c3c7ca' });
  b.cladding({ name: 'Shower arm', poly: [[xm - 10, yb - 70, 1890], [xm + 10, yb - 70, 1890], [xm + 10, yb - 50, 1890], [xm - 10, yb - 50, 1890]], n: [0, 0, 1], as: [1, 0, 0], t: 217, colour: '#c3c7ca' });
  if (!left) return;
  const x = -X - PW + S, y0 = -Y + PW, y1 = Y;
  for (let i = 0; i < 3; i++) b.hardware({ id: 'hookSmall', pos: [x + 22, y0 + 130 + (i * (y1 - y0 - 260)) / 2, 1610], n: [1, 0, 0], as: [0, 0, 1], size: [60, 20, 3], label: 'towel hook' });
}

/** Loose duckboard in two halves that one person lifts out, on paving slabs in the gravel. */
function duckboard(b, { X, Y }) {
  const xs = [half(b, { xa: -X + 10, xb: -4, Y }), half(b, { xa: 4, xb: X - 10, Y })], ya = -Y, yb = Y - 10;
  for (const x of [xs[0][0], 0, xs[1].at(-1)]) for (const y of [ya + 205, yb - 205]) b.cladding({ name: 'Paving slab', poly: [[x - 100, y - 100, -50], [x + 100, y - 100, -50], [x + 100, y + 100, -50], [x - 100, y + 100, -50]], n: [0, 0, 1], as: [1, 0, 0], t: 50, colour: '#b9b6ae' });
  b.article('pavingSlab', 6, 'under the corners of the two halves of the duckboard, level in the gravel');
}

/** One half: joists between two rims, boards with 8 mm gaps. Returns the centres of the joists. */
function half(b, { xa, xb, Y }) {
  const ya = -Y, yb = Y - 10, n = Math.max(1, Math.ceil((xb - xa - S) / 400)), xj = Array.from({ length: n + 1 }, (_, i) => xa + S / 2 + (i * (xb - xa - S)) / n);
  b.newUnit();
  b.begin('Half of the duckboard', 'loose, so you can lift it out to clean under it');
  for (const [y, d] of [[ya, 1], [yb - S, -1]]) {
    b.block({ name: 'Duckboard rim', section: '45x95', min: [xa, y, 0], max: [xb, y + S, JOIST] });
    for (const x of xj) for (const [dx, z] of [[-8, 22], [8, 55]]) b.screw({ pos: [x + dx, d > 0 ? y : y + S, z], dir: [0, d, 0], through: S, receive: 600, insertion: 65, type: 'structuralScrew5', label: 'duckboard rim–joist' });
  }
  for (const x of xj) b.block({ name: 'Duckboard joist', section: '45x95', min: [x - S / 2, ya + S, 0], max: [x + S / 2, yb - S, JOIST] });
  for (const q of distribution(ya, yb, 120, 8, 'full')) {
    b.block({ name: 'Floor slat', section: '28x120', min: [xa, q.a0, JOIST], max: [xb, q.a1, JOIST + FLOOR], rip: q.rip, ripCuts: q.rip ? 1 : 0, remark: 'smooth side up, edges rounded; 8 mm gaps' });
    // the outer slats lie on the rim and on the joists: two screws in each
    const e = Math.min(30, (q.a1 - q.a0) / 4), edge = q.a0 < ya + S ? ya + S : q.a1 > yb - S ? yb - S : null, out = edge === ya + S;
    const at = edge === null || q.a1 - q.a0 < S + 30 ? [[0, q.a0 + e], [0, q.a1 - e]] : [[-12, out ? edge - 20 : q.a0 + e], [12, out ? edge - 20 : q.a0 + e], [-12, out ? q.a1 - e : edge + 20], [12, out ? q.a1 - e : edge + 20]];
    for (const x of xj) for (const [dx, y] of at) b.screw({ pos: [x + dx, y, JOIST + FLOOR], dir: [0, 0, -1], through: FLOOR, receive: JOIST, insertion: 27, type: 'deckScrew', label: 'floor slat–joist' });
  }
  b.end();
  return xj;
}

function texts(b, { p, X, Y, H, dg, t, left }) {
  b.message('info', 'Drainage: dig out 600 mm under the duckboard, lay a geotextile and fill it with washed crushed stone 16–32: enough for a rinse in sandy ground. In clay, or when you use the shower every day, lead the water to a soakaway (stenkista) of 1 m³ at least 5 m from the house and from any well.');
  b.message('info', 'Sweden: rinsing off without soap needs no permit. With soap or shampoo it is grey water (BDT-vatten): ask your municipality before you let it into the ground, and never drain it towards a well or a lake.');
  b.message('info', 'Frost: feed the shower from a branch with a stop valve and a drain valve inside the house, or from a frost-proof tap. Close it, drain pipe, mixer and hose before the first frost, and take the shower set indoors if its maker asks for that.');
  b.message('info', 'Slippery: algae make wood slippery, not water. Scrub the duckboard twice a season, lay it in the sun, and screw two strips of grit tape across it when children or older people shower here.');
  b.message('info', 'Warm water from the house has to be mixed to at most 38 °C with a thermostatic mixer. Electricity stays at least 3 m away (or have an electrician look at it).');
  b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
  b.size('front', [-X - PW, 0, 0], [-X - PW, 0, H], 'v', 'left', 0);
  b.size('front', [X + PW, 0, -dg], [X + PW, 0, 0], 'v', 'right', 0);
  b.size('side', [0, -Y, 0], [0, Y, 0], 'h', 'lower', 0);
  b.size('side', [0, -Y, 0], [0, Y + PW + t, 0], 'h', 'lower', 1);
  b.step(`Dig out the drainage bed and the post holes (${dg + 100} mm deep, 100 mm of gravel at the bottom). Lay the water pipe with a fall towards the drain valve before you fill the bed.`);
  b.step('Assemble the screen panels flat on the ground: slats on the battens with a spacer, screwed from the back.');
  b.step('Set the posts plumb with the panels between them as spacers, screw the battens to the posts and pour the concrete.');
  b.step('Screw the capping boards on the posts, mitred at the corners.');
  b.step(left ? 'Screw the mounting board on the middle batten and the hook rail on the left screen, from the front with stainless screws in a straight line: the slats close the back. Fit the shower set and the hooks.' : 'Screw the mounting board on the middle batten, from the front with stainless screws in a straight line: the slats close the back. Fit the shower set.');
  b.step('Make the two halves of the duckboard. Fill the bed with crushed stone, lay the six slabs level and set the halves on them, side by side.');
  void p;
}
