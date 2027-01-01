// Dog bed for indoors: a low frame of planed boards round four corner posts, a slatted base raised off the floor on corner
// cleats (air under the cushion), a higher back to lean on and a low front to step over. Made for a cushion you buy.
// Cushion sizes: common dog cushion and bed sizes in the shops, e.g. IKEA UTSÅDD 79 × 60 and 99 × 79 cm (ikea.com, read
// 2026-12-27).
import { axes, cornerCleat } from '../blocks/basis.js';
import { finishParameter, number } from '../blocks/parameters.js';
import { template } from '../language.js';

const T = 21, P = 45, ZB = 55, ZS = 110, PLAY = 10;
const CUSHIONS = {
  small: { l: 700, w: 500, kg: 12 }, medium: { l: 800, w: 600, kg: 25 }, large: { l: 1000, w: 800, kg: 40 }, extraLarge: { l: 1200, w: 900, kg: 60 }, own: { kg: 45 },
};
const own = (/** @type {any} */ p) => p.cushion === 'own';

export default {
  id: 'dogBed', name: 'Dog bed with slatted base', sv: 'Hundsäng', category: 'Animals',
  description: 'Low wooden dog bed for a bought cushion: a slatted base that keeps it off the floor and lets air through, a higher back and sides to lean on, and a low front to step in.',
  parameters: [
    { id: 'cushion', label: 'Cushion', group: 'Dimensions', type: 'choice', defaultValue: 'medium', options: [
      { value: 'small', label: '70 × 50 cm (small dog)' }, { value: 'medium', label: '80 × 60 cm (medium dog)' }, { value: 'large', label: '100 × 80 cm (large dog)' }, { value: 'extraLarge', label: '120 × 90 cm (very large dog)' }, { value: 'own', label: 'measure my own cushion' }] },
    number('cushionL', 'Cushion length', 500, 1300, 800, { isVisible: own }),
    number('cushionW', 'Cushion width', 400, 900, 600, { isVisible: own }),
    finishParameter('furnitureOil'),
  ],
  groups: () => ['planed', 'structural'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const c = own(p) ? { l: p.cushionL, w: p.cushionW, kg: CUSHIONS.own.kg } : CUSHIONS[p.cushion] ?? CUSHIONS.medium;
    const Li = c.l + PLAY, Wi = c.w + PLAY, L = Li + 2 * T, W = Wi + 2 * T;
    const k = { b, p, c, Li, Wi, L, W, zSide: ZB + 118, zBack: ZB + 118 + 69, zFront: ZB + 69, middle: Wi > 560 };
    frame(k); base(k); cushion(k); report(k);
  },
};

/** Posts in the corners; the side boards over the full depth, front and back between them; screwed from inside through the posts. */
function frame(k) {
  const { b, Li, Wi, W, zSide, zBack, zFront } = k;
  const xi = Li / 2, yi = Wi / 2;
  b.begin('Frame', 'four corner posts, side boards over the full depth, front and back between them, screwed from inside');
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    const x0 = sx > 0 ? xi - P : -xi, y0 = sy > 0 ? yi - P : -yi;
    b.block({ name: 'Corner post', section: '45x45', groups: ['structural'], min: [x0, y0, 0], max: [x0 + P, y0 + P, sy > 0 ? zBack : zSide], remark: 'round the top' });
  }
  const chamfer = { direction: [0, -1, 1], size: 35 };
  for (const sx of [-1, 1]) b.block({ name: 'Side board', section: '21x118', visible: 'front', chamfer, min: [sx > 0 ? xi : -xi - T, -W / 2, ZB], max: [sx > 0 ? xi + T : -xi, W / 2, zSide], remark: 'front top corner bevelled' });
  // a short piece on top of each side board at the back: the side rises to the back, the post stays covered
  const wing = { direction: [0, -1, 1], size: 45 };
  for (const sx of [-1, 1]) b.block({ name: 'Side top', section: '21x69', visible: 'front', chamfer: wing, min: [sx > 0 ? xi : -xi - T, yi - 190, zSide], max: [sx > 0 ? xi + T : -xi, W / 2, zBack], remark: 'front top corner bevelled' });
  b.block({ name: 'Back board', section: '21x118', visible: 'front', min: [-xi, yi, ZB], max: [xi, yi + T, zSide] });
  b.block({ name: 'Upper back board', section: '21x69', visible: 'front', min: [-xi, yi, zSide], max: [xi, yi + T, zBack], remark: 'round the top' });
  b.block({ name: 'Front rail', section: '21x69', visible: 'front', min: [-xi, -yi - T, ZB], max: [xi, -yi, zFront], remark: 'round the top: the dog steps over it' });
  const fix = (pos, dir, label) => b.screw({ pos, dir, through: P, receive: T, insertion: 15, type: 'woodScrew', label });
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      const zs = sy > 0 ? [ZB + 18, ZB + 58, zSide - 18] : [ZB + 18, ZB + 58, zSide - 40];
      for (const z of zs) fix([sx * (xi - P), sy * (yi - P / 2 - 8), z], [sx, 0, 0], 'corner post–side board (from inside)');
      if (sy > 0) for (const z of [zSide + 16, zBack - 18]) fix([sx * (xi - P), yi - P / 2 + 8, z], [sx, 0, 0], 'corner post–side top (from inside)');
    }
    for (const z of [ZB + 30, ZB + 95]) fix([sx * (xi - P / 2 + 8), yi - P, z], [0, 1, 0], 'corner post–back board (from inside)');
    for (const z of [zSide + 18, zBack - 18]) fix([sx * (xi - P / 2 - 8), yi - P, z], [0, 1, 0], 'corner post–back board (from inside)');
    for (const z of [ZB + 30, zFront - 20]) fix([sx * (xi - P / 2 + 8), -yi + P, z], [0, -1, 0], 'corner post–front rail (from inside)');
  }
  b.end();
}

/** Corner cleats along front and back, slats on them screwed from below, a middle bearer on two feet under a deep bed. */
function base(k) {
  const { b, Li, Wi, middle } = k;
  const xi = Li / 2, yi = Wi / 2, A = axes(b);
  b.begin('Slatted base', 'slats on a cleat along front and back, screwed from below');
  const x0 = -xi + P + 4, x1 = xi - P - 4, w = 69, n = Math.max(3, Math.round((x1 - x0 + 30) / (w + 30))), gap = (x1 - x0 - n * w) / (n - 1);
  // feet of the middle bearer under a gap between two slats: beside it there is room to screw the slats on
  const feet = [-1, 1].map((s) => x0 + Math.round((s * Li / 4 - x0 + gap / 2) / (w + gap)) * (w + gap) - gap / 2);
  const cleats = [[-yi, 1], [yi, -1]].map(([v, side]) => cornerCleat(A, { name: 'Slat cleat', u0: -xi + P, u1: xi - P, v, side, z: ZS - T, outside: false, receive: T, label: 'cleat–front or back (+ glue)', remark: 'against the board, top 89 mm from the floor; glue and screw' }));
  if (middle) {
    b.block({ name: 'Middle bearer', section: '45x45', groups: ['structural'], min: [-xi, -P / 2, ZS - T - P], max: [xi, P / 2, ZS - T], remark: 'on two feet, halves the span of the slats' });
    for (const x of feet) {
      b.block({ name: 'Foot', section: '45x45', groups: ['structural'], min: [x - P / 2, -P / 2, 0], max: [x + P / 2, P / 2, ZS - T - P] });
      b.screw({ pos: [x, 0, ZS - T], dir: [0, 0, -1], through: P, receive: ZS - T - P, insertion: 15, type: 'woodScrew', label: 'middle bearer–foot' });
    }
  }
  for (let i = 0; i < n; i++) {
    const a = x0 + i * (w + gap);
    b.block({ name: 'Slat', section: '21x69', visible: 'upper', min: [a, -yi + 1, ZS - T], max: [a + w, yi - 1, ZS], remark: 'edges rounded' });
    for (const c of cleats) c.lower(a + w / 2, { receive: T, label: 'slat–cleat (from below)' });
    if (middle) b.screw({ pos: [a + w / 2, 0, ZS - T - P], dir: [0, 0, 1], through: P, receive: T, insertion: 15, type: 'woodScrew', label: 'slat–middle bearer (from below)' });
  }
  b.end();
  k.slats = n; k.gap = gap;
}

function cushion(k) {
  const { b, c } = k, h = 80;
  b.cladding({ name: 'Dog cushion (bought)', poly: [[-c.l / 2, -c.w / 2, ZS], [c.l / 2, -c.w / 2, ZS], [c.l / 2, c.w / 2, ZS], [-c.l / 2, c.w / 2, ZS]], n: [0, 0, 1], as: [1, 0, 0], t: h, colour: '#8d9a8a', kg: (c.l * c.w * h * 30) / 1e9 });
  b.article('dogCushion', 1, template('{l} × {w} cm, with a washable cover', { l: Math.round(c.l / 10), w: Math.round(c.w / 10) }));
}

function report(k) {
  const { b, c, L, W, Wi, zBack, zFront, middle, gap } = k;
  const span = middle ? Wi / 2 - 30 : Wi - 40;
  b.bending({ name: 'Slats (dog stands on one)', L: span, t: T, w: 69, P: Math.max(300, c.kg * 6), serviceClass: 1 });
  if (middle) b.bending({ name: 'Middle bearer (half the dog)', L: k.Li / 2, t: P, w: P, P: c.kg * 5, serviceClass: 1 });
  b.infoLine('Outside dimension (W × D × H)', `${L} × ${W} × ${zBack} mm`);
  b.infoLine('Room for the cushion', `${k.Li} × ${Wi} mm`);
  b.infoLine('Entry', template('{h} mm high at the front, slats {s} mm from the floor', { h: zFront, s: ZS }));
  b.infoLine('Slats', template('{n} slats, {gap} mm apart', { n: k.slats, gap: Math.round(gap) }));
  b.message('info', 'Measure your dog lying stretched out: the cushion should be at least as long, and some 20 cm longer for a dog that likes to stretch. Buy the cushion first and measure it.');
  b.message('info', 'The corner posts take 45 × 45 mm in the corners of the base: a filled cushion gives way there, a block of foam needs its corners cut off.');
  b.message('info', 'Round every edge well and sand it: the dog will rest its chin on it. Use hard wax oil or a water-based finish and let it cure fully; glue felt pads under the legs on a wooden floor.');
  b.size('front', [-L / 2, 0, 0], [L / 2, 0, 0], 'h', 'lower', 0);
  b.size('front', [-L / 2, -W / 2, 0], [-L / 2, -W / 2, zFront], 'v', 'left', 0);
  b.size('front', [L / 2, 0, 0], [L / 2, 0, zBack], 'v', 'right', 0);
  b.size('side', [0, -W / 2, 0], [0, W / 2, 0], 'h', 'lower', 0);
  b.size('side', [0, W / 2, 0], [0, W / 2, ZS], 'v', 'right', 0);
  b.step('Cut all parts. Bevel the front top corner of the two side boards and round the edges.');
  b.step('Screw the corner posts to the side boards from inside, then the front rail and the two back boards between the sides, and the two side tops at the back.');
  b.step('Glue and screw the cleats inside the front and the back, set the slats on them at equal gaps and screw them from below.');
  b.step('Sand, oil and let dry; put the cushion in.');
}
