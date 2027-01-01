// Raised pond: a box of boards on edge with a liner, and a broad rim to sit on. The rim ties the long walls at the top, cross ties on the
// ground hold them at the bottom.
import { axes, distribution } from '../../blocks/basis.js';
import { finishParameter, fixMatParameter, number } from '../../blocks/parameters.js';

const T = 45, P = 70;                                         // wall boards; posts inside

export default {
  id: 'raisedPond', name: 'Raised pond with a seat rim', sv: 'Upphöjd damm med sittkant', category: 'Yard & outdoor living', outside: true,
  description: 'Small pond above the ground on a terrace or lawn: heavy boards, a rubber liner and a rim to sit on beside the water.',
  parameters: [
    number('length', 'Length', 1200, 3000, 2000, { step: 50 }), number('width', 'Width', 800, 1500, 1200, { step: 50 }),
    { id: 'rows', label: 'Boards on top of each other', group: 'Dimensions', type: 'number', min: 2, max: 4, step: 1, defaultValue: 3, hint: '145 mm each; fish need at least 4 and a deep hole for the winter' },
    fixMatParameter('hotDipGalvanised'), finishParameter('woodOil'),
  ],
  groups: () => ['pressureTreated'],
  fixMat: (p) => p.fixMat,
  build(p, b) {
    const A = axes(b), X = p.length / 2, Y = p.width / 2, xi = X - T, yi = Y - T, H = p.rows * 145, top = H + T, mid = Math.ceil((2 * xi) / 800) - 1;
    const us = [-xi, ...Array.from({ length: mid }, (_, i) => -P / 2 + (i + 1 - (mid + 1) / 2) * ((2 * xi) / (mid + 1))), xi - P], RIM = 145, in0 = 15;
    b.begin('Box', 'boards on edge round posts in the corners and along the long sides, screwed from inside');
    for (const [i, u] of us.entries()) for (const d of [-1, 1]) A.block(i && i < us.length - 1 ? 'Middle post' : 'Corner post', '70x70', [u, d * yi, 0], [u + P, d * (yi - P), H]);
    for (let r = 0; r < p.rows; r++) {
      const z0 = r * 145;
      for (const d of [-1, 1]) {
        A.block('Long wall board', '45x145', [-X, d * Y, z0], [X, d * yi, z0 + 145], { visible: 'front' });
        for (const u of us) for (const [dx, dz] of [[-15, 35], [15, 110]]) A.screw([u + P / 2 + dx, d * (yi - P), z0 + dz], [0, d, 0], { through: P, receive: T, insertion: 30, type: 'structuralScrew6', label: 'post–wall board (from inside)' });
        A.block('End wall board', '45x145', [d * X, -yi, z0], [d * xi, yi, z0 + 145], { visible: 'front' });
        for (const e of [-1, 1]) for (const [dy, dz] of [[-15, 50], [15, 125]]) A.screw([d * (xi - P), e * (yi - P / 2) + dy, z0 + dz], [d, 0, 0], { through: P, receive: T, insertion: 30, type: 'structuralScrew6', label: 'post–end wall board (from inside)' });
      }
    }
    b.end();
    if (mid) {
      b.begin('Cross ties', 'flat on the ground between the middle posts: they hold the long walls together under the liner', { perKind: true });
      for (const u of us.slice(1, -1)) {
        A.block('Cross tie', '45x95', [u + P, -yi, 0], [u + P + T, yi, 95]);
        for (const d of [-1, 1]) for (const [dy, z] of [[-16, 25], [16, 70]]) A.screw([u + P + T, d * (yi - P / 2) + dy, z], [-1, 0, 0], { through: T, receive: P, insertion: 55, type: 'structuralScrew6', label: 'cross tie–post' });
      }
      b.end();
    }
    rim(b, { X, Y, H, us, yi, in0, RIM, xi });
    const wl = 2 * xi - 2, ww = 2 * yi - 2, water = H - 60, litres = (wl * ww * (water - 95)) / 1e6;
    b.cladding({ name: 'Water', poly: [[-xi + P, -yi + P, 97], [xi - P, -yi + P, 97], [xi - P, yi - P, 97], [-xi + P, yi - P, 97]], n: [0, 0, 1], as: [1, 0, 0], t: water - 97, colour: '#4f7f8c', seeThrough: 0.55, kg: 0 });
    b.article('epdm', Math.ceil(((wl + 2 * H + 300) * (ww + 2 * H + 300)) / 1e5) / 10, `one piece of ${Math.ceil((wl + 2 * H + 300) / 100) / 10} × ${Math.ceil((ww + 2 * H + 300) / 100) / 10} m, without glue seams; ask for pond liner that is safe for fish`);
    b.article('drainSheet', Math.ceil((2 * (wl + ww) * H) / 1e5) / 10, 'between the posts and the liner, smooth side to the water: no post or screw head presses through');
    // water pressure: triangular, a third at the top (rim) and two thirds at the bottom (cross ties)
    const h = H / 1000, load = 9.81 * h * h / 2, span = 2 * xi, field = us[1] + P / 2 - (us[0] + P / 2);
    b.bending({ name: 'Lowest wall board (water pressure between the posts)', L: field, t: T, w: 145, P: Math.round(0.5 * 9.81 * (h - 0.07) * 145 * field / 1000), duration: 'permanent', consequence: 'high' });
    b.bending({ name: 'Rim, flat (water pressure on the long wall)', L: span, t: RIM, w: T, P: Math.round(0.625 * (load / 3) * span), duration: 'permanent', consequence: 'high' });
    b.bending({ name: 'Rim (adult of 100 kg sitting between two posts)', L: field, t: T, w: RIM, P: 1000 });
    b.infoLine('Outside dimension (L × W × H)', `${p.length + 2 * (RIM - T - in0)} × ${p.width + 2 * (RIM - T - in0)} × ${top} mm`);
    b.infoLine('Water', `± ${Math.round(litres / 10) * 10} litres, ${Math.round((litres + 150) / 100) / 10} tonnes`);
    b.message('warning', 'A small child drowns in a few centimetres of water. With children up to 6 years about: lay a strong grid just under the surface, or fence the pond off. A rim of 480 mm is no barrier.');
    b.message('info', `Ground: level and firm, a terrace on gravel or packed gravel of 150 mm. The full pond presses with about ${Math.round(water / 10) * 10 + 30} kg per m², so never on a balcony, and not on a wooden deck.`);
    b.message('info', 'Frost: ice pushes the walls outwards. Lower the water by a third before the winter and let a ball or a piece of foam float in it. Fish do not survive the winter in it.');
    b.size('upper', [-X, -Y, 0], [X, -Y, 0], 'h', 'lower', 0);
    b.size('upper', [-X, -Y, 0], [-X, Y, 0], 'v', 'left', 0);
    b.size('front', [-X, 0, 0], [-X, 0, top], 'v', 'left', 0);
    b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
    b.step('Dig the turf away, lay 150 mm of packed gravel and 50 mm of sand, and make it dead level: the water shows every millimetre.');
    b.step('Screw the boards round the posts, row by row, from inside. Measure the diagonals after the first row.');
    b.step(mid ? 'Screw the cross ties to the middle posts and fill up between them with sand to their top. Round off or fill every sharp corner.' : 'Lay 95 mm of sand in the box and smooth it. Round off or fill every sharp corner.');
    b.step('Fix the dimpled sheet and a soft underlay inside. Lay the liner in loose folds without stretching it and let it hang over the walls. Fill the pond halfway, so the liner settles.');
    b.step('Fold the liner over the top, staple it on the outer half of the walls and cut it off. Screw the rim over it, mitred in the corners.');
    b.step('Fill up to 60 mm under the rim. Plant in baskets, and wait two weeks before you put in any animals.');
  },
};

/** Rim of 45 × 145 flat on the walls and posts, mitred at the corners. */
function rim(b, { X, Y, H, us, yi, in0, RIM, xi }) {
  const a = [xi - in0, yi - in0], o = [a[0] + RIM, a[1] + RIM], W = 45;
  b.begin('Rim', 'boards flat on the walls and the posts, mitred; it covers the edge of the liner');
  const make = (pts, as, L) => b.part({ name: 'Rim board', section: '45x145', poly: pts.map(([x, y]) => [x, y, H]), n: [0, 0, 1], as, length: L, angleA: 45, angleB: 45, remark: 'mitred 45°; round over the edges well: you sit on it' });
  for (const d of [-1, 1]) {
    make([[-o[0], d * o[1]], [o[0], d * o[1]], [a[0], d * a[1]], [-a[0], d * a[1]]], [1, 0, 0], 2 * o[0]);
    make([[d * o[0], -o[1]], [d * o[0], o[1]], [d * a[0], a[1]], [d * a[0], -a[1]]], [0, 1, 0], 2 * o[1]);
    for (const u of us.slice(1, -1)) for (const dx of [-15, 15]) b.screw({ pos: [u + P / 2 + dx, d * (yi + T / 2), H + W], dir: [0, 0, -1], through: W, receive: 145, insertion: 65, type: 'structuralScrew6', label: 'rim–wall (sunk)' });
    for (const e of [-1, 1]) {
      for (const q of [130, 190]) b.screw({ pos: [e * (X - q), d * (yi + T / 2), H + W], dir: [0, 0, -1], through: W, receive: 145, insertion: 65, type: 'structuralScrew6', label: 'rim–wall (sunk)' });
      for (const q of [130, 190]) b.screw({ pos: [d * (xi + T / 2), e * (Y - q), H + W], dir: [0, 0, -1], through: W, receive: 145, insertion: 65, type: 'structuralScrew6', label: 'rim–wall (sunk)' });
    }
    b.screw({ pos: [d * (xi + T / 2), 0, H + W], dir: [0, 0, -1], through: W, receive: 145, insertion: 65, type: 'structuralScrew6', label: 'rim–wall (sunk)' });
  }
  b.end();
}
