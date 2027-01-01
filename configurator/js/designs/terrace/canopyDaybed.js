// Garden daybed with a sun canopy: a low deck of slats in a frame of 45 × 145, four posts that carry on up to a light frame with braces,
// and a shade cloth that lets rain and most of the wind through.
import { axes, cornerBlock, cornerCleat, distribution } from '../../blocks/basis.js';
import { knee } from '../../blocks/brace.js';
import { finishParameter, fixMatParameter, number, speciesParameter, WOOD_OUTSIDE } from '../../blocks/parameters.js';

const T = 45, RAIL = 145, PW = 70, ST = 28, R = 320, WIND = 10;   // rails; posts; slats; leg of the braces; m/s at which the cloth comes off

export default {
  id: 'canopyDaybed', name: 'Garden daybed with a sun canopy', sv: 'Daybed för trädgården med soltak', category: 'Garden furniture', outside: true,
  description: 'Wide daybed for two in the garden: a deck of slats for a thick cushion, a low back, and a frame overhead with a shade cloth that you take off for the winter.',
  parameters: [
    number('length', 'Length of the cushion', 1800, 2100, 2000), number('width', 'Width of the deck', 1200, 1600, 1400), number('seat', 'Height of the deck', 300, 420, 340, { hint: 'the cushion of 120 mm comes on top' }),
    number('height', 'Height of the canopy', 1950, 2250, 2100),
    { id: 'cloth', label: 'Shade cloth', group: 'Layout', type: 'tick', defaultValue: true }, { id: 'cushions', label: 'Show cushions', group: 'Options', type: 'tick', defaultValue: true },
    speciesParameter(WOOD_OUTSIDE), fixMatParameter('stainless_a2'), finishParameter('woodOil'),
  ],
  groups: (p) => WOOD_OUTSIDE[p.material].groups,
  fixMat: (p) => p.fixMat,
  build(p, b) {
    const k = { p, b, A: axes(b), X: p.length / 2 + PW + 10, Y: p.width / 2, zs: p.seat, zp: p.height - T, n: 0 };
    frame(k);
    deck(k);
    back(k);
    canopy(k);
    if (p.cushions) cushions(k);
    finish(k);
  },
};

/** Four posts with the rails bolted on the outside. */
function frame({ b, A, X, Y, zs, zp }) {
  const z0 = zs - RAIL;
  for (const s of [-1, 1]) for (const d of [-1, 1]) {
    A.block('Post', '70x70', [s * X, d * Y, 0], [s * (X - PW), d * (Y - PW), zp], {});
    for (const z of [z0 + 34, zs - 34]) b.bolt({ pos: A.p(s * (X - PW / 2), d * (Y + T), z), dir: [0, -d, 0], clamp: T + PW, d: 8, label: 'long rail–post' });
    for (const z of [z0 + 58, zs - 58]) b.bolt({ pos: A.p(s * (X + T), d * (Y - PW / 2), z), dir: [-s, 0, 0], clamp: T + PW, d: 8, label: 'end rail–post' });
  }
  for (const d of [-1, 1]) A.block('Long rail', '45x145', [-X - T, d * Y, z0], [X + T, d * (Y + T), zs], { visible: 'front', remark: 'round over the top edge' });
  for (const s of [-1, 1]) A.block('End rail', '45x145', [s * X, -Y, z0], [s * (X + T), Y, zs], { visible: 'front', remark: 'round over the top edge' });
}

/** Slats across, on cleats inside the rails and on a beam in the middle. All screws from below. */
function deck(k) {
  const { b, A, X, Y, zs } = k, z = zs - ST, xi = X - PW, E = axes(b, { u: [0, 1, 0], v: [1, 0, 0] }), G = { groups: ['structural', 'pressureTreated'] };
  A.block('Middle beam', '45x120', [-X, -T / 2, z - 120], [X, T / 2, z], {});
  for (const s of [-1, 1]) for (const d of [-1, 1]) cornerBlock(A, { name: 'Beam block', from: [s * X, d * T / 2, z - 115], to: [s * (X - T), d * (T / 2 + T), z - 5], targets: [{ dir: [s, 0, 0], thickness: T, label: 'block–end rail', dry: true }, { dir: [0, -d, 0], thickness: T, label: 'block–middle beam', dry: true, at: d > 0 ? [0.42, 0.86] : [0.28, 0.72] }], extra: G });
  const rows = distribution(-xi + 6, xi - 6, 120, 8, 'equal');
  for (const d of [-1, 1]) {
    const c = cornerCleat(A, { name: 'Long cleat', u0: -xi + 2, u1: xi - 2, v: d * Y, side: -d, z, label: 'long cleat–rail (from inside)' });
    for (const q of rows) for (const f of [0.25, 0.75]) c.lower(q.a0 + f * (q.a1 - q.a0), { receive: ST, label: 'slat–long cleat (from below)' });
  }
  for (const s of [-1, 1]) {
    for (const d of [-1, 1]) {
      const u = [T / 2 + T + 4, Y - PW - 4].map((x) => d * x).sort((a, c) => a - c), c = cornerCleat(E, { name: 'End cleat', u0: u[0], u1: u[1], v: s * X, side: -s, z, label: 'end cleat–rail (from inside)' });
      for (const e of [u[0] + 45, (u[0] + u[1]) / 2, u[1] - 45]) c.lower(e, { receive: ST, label: 'end slat–end cleat (from below)' });
    }
  }
  for (const q of rows) A.block('Slat', '28x120', [q.a0, -Y, z], [q.a1, Y, zs], { rip: q.rip, ripCuts: q.rip ? 1 : 0, visible: 'upper' });
  for (const s of [-1, 1]) A.block('End slat', '28x70', [s * X, -Y + PW + 3, z], [s * (X - PW), Y - PW - 3, zs], { visible: 'upper', groups: ['pressureTreated', 'batten'] });
  k.n = rows.length + 2;
}

/** Low back of two rails against the front of the rear posts. */
function back({ b, A, X, Y, zs }) {
  const y = Y - PW;
  for (const z of [zs + 170, zs + 330]) {
    A.block('Back rail', '45x95', [-X, y - T, z], [X, y, z + 95], { visible: 'front', remark: 'round over the front edges' });
    for (const s of [-1, 1]) for (const [du, dz] of [[18, 25], [52, 70]]) A.screw([s * (X - du), Y, z + dz], [0, -1, 0], { through: PW, receive: T, insertion: 30, type: 'structuralScrew6', label: 'rear post–back rail (from behind)' });
  }
}

/** Plates flat on the posts, two cross pieces, braces in both directions, and the cloth. */
function canopy({ p, b, A, X, Y, zp }) {
  const yi = Y - PW, z1 = zp + T;
  b.begin('Canopy frame', 'plates flat on the posts, cross pieces between them, a brace each way at every post');
  for (const d of [-1, 1]) {
    A.block('Long plate', '45x70', [-X, d * Y, zp], [X, d * yi, z1], {});
    for (const s of [-1, 1]) for (const [du, dv] of [[20, 20], [50, 50]]) A.screw([s * (X - du), d * (Y - dv), z1], [0, 0, -1], { through: T, receive: 400, insertion: 75, type: 'structuralScrew6', label: 'long plate–post (from above)' });
  }
  for (const x of [-X + PW / 2, -X / 3, X / 3, X - PW / 2]) {
    A.block('Cross piece', '45x70', [x - PW / 2, -yi, zp], [x + PW / 2, yi, z1], {});
    for (const d of [-1, 1]) for (const du of [-15, 15]) A.screw([x + (Math.abs(x) > X / 2 ? 0 : du) + (Math.abs(x) > X / 2 ? (x > 0 ? -1 : 1) * (du > 0 ? 24 : 0) : 0), d * Y, zp + T / 2], [0, -d, 0], { through: PW, receive: 400, insertion: 70, type: 'structuralScrew6', label: 'long plate–cross piece (top of the frame)' });
  }
  const end = { type: 'structuralScrew5', insertion: 30 }, fastening = { a: 45, k: 45, spread: [-10, 10], post: { ...end, receive: PW, label: 'brace–post' }, beam: { ...end, receive: T, label: 'brace–plate (from below)' } };
  for (const s of [-1, 1]) for (const d of [-1, 1]) {
    knee(b, { name: 'Brace', size: '45x70', corner: A.p(s * (X - PW), d * (Y - PW / 2) - T / 2, zp), post: [0, 0, -1], beam: [-s, 0, 0], r: R, n: [0, 1, 0], fastening });
    knee(b, { name: 'Brace', size: '45x70', corner: A.p(s * (X - PW / 2) - T / 2, d * yi, zp), post: [0, 0, -1], beam: [0, -d, 0], r: R, n: [1, 0, 0], fastening: { ...fastening, a: 57 } });
  }
  b.end();
  if (!p.cloth) return;
  b.cladding({ name: 'Shade cloth', poly: [[-X + 5, -Y + 5, z1 + 1], [X - 5, -Y + 5, z1 + 1], [X - 5, Y - 5, z1 + 1], [-X + 5, Y - 5, z1 + 1]], n: [0, 0, 1], as: [1, 0, 0], t: 2, colour: '#e9e2d0', kg: 1 });
  b.article('shadeCloth', Math.ceil((4 * X * Y) / 1e5) / 10, 'hemmed, with an eyelet every 300 mm');
  b.article('cord6', 2, 'laces the cloth round the plates');
}

function cushions({ b, p, Y, zs }) {
  const a = p.length / 2, y0 = -Y + 15, y1 = Y - PW - T - 5, row = (name, x0, x1, v0, v1, z, t, colour, kg) => b.cladding({ name, poly: [[x0, v0, z], [x1, v0, z], [x1, v1, z], [x0, v1, z]], n: [0, 0, 1], as: [1, 0, 0], t, colour, kg });
  row('Cushion', -a, a, y0, y1, zs + 1, 120, '#c9c1ad', 9);
  for (let i = 0; i < 4; i++) row('Back cushion', -a + 10 + (i * 2 * a) / 4, -a + (2 * a * (i + 1)) / 4 - 10, y1 - 150, y1 - 2, zs + 123, 360, ['#9aa79a', '#bfb7a2'][i % 2], 1);
}

function finish({ p, b, X, Y, zs, n }) {
  const area = (4 * X * Y) / 1e6, F = 0.625 * WIND ** 2 * area;
  b.bending({ name: 'Long rail (two adults sitting on the edge)', L: 2 * (X - PW), t: RAIL, w: T, P: 1250, duration: 'medium' });
  b.bending({ name: 'Middle beam (two adults lying down)', L: 2 * X, t: 120, w: T, P: 1000, duration: 'medium' });
  b.bending({ name: 'Slat (adult on one knee, on 2 slats)', L: Y, t: ST, w: 120, n: 2, P: 1000 });
  b.bending({ name: 'Back rail (adult leaning back)', L: 2 * (X - PW), t: T, w: 95, n: 2, P: 500 });
  if (p.cloth) b.tilt({ name: `wind of ${WIND} m/s under the cloth`, P: F, armLoad: Y, armWeight: Y, advice: 'Make the daybed wider.' });
  b.message('info', `Take the cloth off when strong wind is forecast (above ${WIND} m/s, large branches move) and from autumn to spring: snow on the cloth breaks the frame, and a gust under it lifts the daybed.`);
  b.message('info', 'The canopy frame is no climbing frame and no place for a swing. Put the posts on paving stones or rubber pads, not in the grass: the ends then dry.');
  b.size('front', [-X - T, 0, 0], [X + T, 0, 0], 'h', 'lower', 0);
  b.size('front', [-X - T, 0, 0], [-X - T, 0, p.height], 'v', 'left', 1);
  b.size('front', [-X - T, 0, 0], [-X - T, 0, zs], 'v', 'left', 0);
  b.size('side', [0, -Y - T, 0], [0, Y + T, 0], 'h', 'lower', 0);
  b.infoLine('Outside dimension (L × D × H)', `${Math.round(2 * (X + T))} × ${Math.round(2 * (Y + T))} × ${p.height} mm`);
  b.infoLine('Cushion', `${p.length} × ${Math.round(2 * Y - PW - T - 20)} × 120 mm (not included); seat height ± ${zs + 120} mm`);
  b.infoLine('Deck', `${n} slats with gaps, so rain runs through`);
  b.step('Cut the posts, rails, plates and slats. Round over every edge at the height of the deck. Treat the cut ends.');
  b.step('Lay two posts and a long rail flat, square them and bolt them together. Do the same for the other long side.');
  b.step('Stand both sides up and bolt the end rails on. Measure the diagonals: they must be equal.');
  b.step('Screw the cleats inside the rails and hang the middle beam between its blocks, level with the cleats.');
  b.step('With two people, tip the frame over on its rear posts. One holds every slat against the cleats with an 8 mm spacer, the other screws it on from below through the cleats. Fit the short end slats between the posts and set the frame upright again.');
  b.step('Screw the two back rails to the rear posts from behind.');
  b.step('With two people: screw the long plates on the posts, then the cross pieces between them, then the eight braces. Check with a level that the posts stand plumb before the last screws go in.');
  if (p.cloth) b.step('Lace the shade cloth over the plates with cord through the eyelets, tight enough that it does not flap.');
}
