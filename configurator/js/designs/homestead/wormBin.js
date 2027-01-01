// Worm bin: a stack of trays with a mesh bottom on a stand. The worms climb to the fresh food in the upper tray; the lower one is
// ready compost. Laths round the lower edge of a tray grip over the tray below it and are the handles. The trays are shallow: one
// person has to lift a full one (≤ 20 kg).
import { axes } from '../../blocks/basis.js';
import { boardBox, liftLid } from '../../blocks/boardBox.js';
import { legFrame } from '../../blocks/legFrame.js';
import { finishParameter } from '../../blocks/parameters.js';
import { boxShape } from '../../blocks/roundShape.js';
import { volume } from '../../core/geo.js';

const T = 22, W = 95, GL = 28, GH = 45, HANG = 18;        // wall 22 × 95; grip lath 28 × 45, how far it reaches down

export default {
  id: 'wormBin', name: 'Worm bin with stacking trays', sv: 'Maskkompost med staplingsbara lådor', category: 'Kitchen garden', outside: true,
  description: 'Compost from kitchen scraps all year round: worms move up from tray to tray, the lowest one comes out full of finished worm compost, and the liquid runs into a tub.',
  parameters: [
    { id: 'trays', label: 'Trays', group: 'Dimensions', type: 'number', min: 2, max: 5, step: 1, defaultValue: 4 },
    { id: 'household', label: 'Household', group: 'Dimensions', type: 'choice', defaultValue: 'family', options: [{ value: 'small', label: '1 or 2 people (500 × 350 mm)' }, { value: 'family', label: '3 or 4 people (600 × 400 mm)' }] },
    finishParameter('none'),
  ],
  groups: () => ['structural', 'panel', 'batten'],
  fixMat: () => 'stainless_a2',
  build(p, b) {
    const [L, D] = p.household === 'small' ? [500, 350] : [600, 400], X = L / 2, Y = D / 2, A = axes(b), H0 = 330, out = p.household === 'small' ? 160 : 110;      // out: how far the foot beams stick out in front and behind
    b.begin('Stand', 'four legs with a ring of rails that carries the trays');
    legFrame(A, { X, Y, top: H0, rails: [{ name: 'Top', z: H0 - 95, h: 95 }], remark: 'treat the foot with end-grain preservative' });
    // foot beams: light trays on a narrow stand would tip over
    for (const s of [-1, 1]) {
      A.block('Foot beam', '45x70', [s * (X - 45), -Y - out, 0], [s * X, Y + out, 70], { remark: 'chamfer the upper corners' });
      for (const d of [-1, 1]) for (const [dy, z] of [[-10, 20], [10, 50]]) A.screw([s * (X - 115), d * (Y - 80) + dy, z], [s, 0, 0], { through: 70, receive: 45, insertion: 35, type: 'structuralScrew5', label: 'leg–foot beam (from inside)' });
    }
    b.end();
    const first = b.parts.length;
    for (let i = 0; i < p.trays; i++) tray(b, A, { X, Y, z0: H0 + i * W });
    const wood = b.parts.slice(first).reduce((/** @type {number} */ s, /** @type {any} */ d) => s + volume(d) * 1e-9 * b.cat.density(d.group), 0) / p.trays;      // kg per tray
    const top = H0 + p.trays * W;
    const C = liftLid(A, { X: X + GL, Y: Y + GL, xi: X - T, yi: Y - T, z: top, size: '22x120', over: 10 });
    boxShape(b, 'Tub for the liquid', [-X + 130, -Y + 60, 0], [X - 130, Y - 60, 160], '#3d5744');
    b.article('mortarTub', 1, 'under the stand: catches the liquid');
    const m2 = (L * D) / 1e6, litres = Math.round((L - 44) * (D - 44) * W * 1e-6), feed = Math.round(m2 * 5 * 10) / 10;
    b.bending({ name: 'Long top rail (full trays)', L: L - 230, t: 95, w: 45, n: 2, P: 0.625 * p.trays * litres * 0.8 * 9.81, duration: 'long' });
    b.tilt({ name: 'a push against the top', P: 100, armLoad: C.top, armWeight: Y + out, extraKg: litres * 0.6 });
    b.infoLine('Outside dimension (W × D × H)', `${L + 2 * GL + 20} × ${D + 2 * out} × ${Math.round(C.top)} mm`);
    b.infoLine('Content', `${p.trays} trays of ± ${litres} litres`);
    b.infoLine('Full tray', `± ${Math.round(litres * 0.8 + wood + 0.5)} kg: one person lifts it by the laths at both ends`);
    b.infoLine('Kitchen scraps', `up to ± ${feed} kg per week once the worms have settled`);
    b.message('info', 'Start with one tray: a bed of wet cardboard and leaves, 500 g of compost worms (Eisenia fetida, not worms from the garden) and a little food. Add the next tray when the first is full.');
    b.message('info', 'Fill a tray to the brim and heap it in the middle before you put the next one on: the laths under the mesh then press into the compost and the worms find their way up.');
    b.message('info', 'Keep it between 10 and 25 °C, out of the sun and free of frost: in winter in a shed, cellar or utility room. It should feel like a wrung-out sponge.');
    b.message('info', 'No meat, fish, dairy or much citrus. Cover fresh scraps with cardboard against fruit flies. Dilute the liquid 1 to 10 and use it only on ornamental plants and the soil, not on leaves you eat.');
    b.message('info', 'Do not use treated timber or paint inside. Bare spruce lasts some years in this damp; larch or Douglas fir longer.');
    b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
    b.size('front', [-X, 0, 0], [-X, 0, C.top], 'v', 'left', 0);
    b.size('front', [X, 0, H0], [X, 0, H0 + W], 'v', 'right', 0);
    b.size('side', [0, -Y - out, 0], [0, Y + out, 0], 'h', 'lower', 0);
    b.step('Bolt the long rails to the legs and screw the end rails on. Screw the foot beams to the legs from inside.');
    b.step('Screw every tray together from the inside through the corner posts.');
    b.step('Screw the mesh laths between the long sides, flush with the lower edge, and staple the mesh on top of them. Screw the grip laths round the lower edge. Try whether the trays stack with a little play.');
    b.step('Make the lid and set the tub under the stand.');
    b.step('Fill the first tray with bedding and worms and set it on the stand.');
  },
};

/** One tray: four boards on corner posts, mesh on cross laths, grip laths round the lower edge. */
function tray(b, A, { X, Y, z0 }) {
  b.begin('Tray', 'boards screwed from the inside, mesh bottom, grip laths outside', { perKind: true });
  const B = boardBox(A, { X, Y, z0, H: W, size: '22x95', bottom: false, low: 48, outside: true, name: 'Tray', extra: { visible: undefined } });
  // laths let in between the walls carry the mesh; they stay above the rim of the tray below
  const n = 3, xs = Array.from({ length: n }, (_, i) => -B.xi + 46 + (i * (2 * B.xi - 92 - 45)) / (n - 1));
  for (const x of xs) {
    A.block('Mesh lath', '28x45', [x, -B.yi, z0], [x + 45, B.yi, z0 + 28], { groups: ['batten'] });
    for (const d of [-1, 1]) for (const du of [12, 33]) A.screw([x + du, d * Y, z0 + 14], [0, -d, 0], { through: T, receive: 200, insertion: 38, type: 'deckScrew', label: 'tray side–mesh lath' });
  }
  b.cladding({ name: 'Mesh bottom', poly: [[-B.xi + 1, -B.yi + 1, z0 + 28], [B.xi - 1, -B.yi + 1, z0 + 28], [B.xi - 1, B.yi - 1, z0 + 28], [-B.xi + 1, B.yi - 1, z0 + 28]], n: [0, 0, 1], as: [1, 0, 0], t: 1, colour: '#9a9ea3', mesh: true, seeThrough: 0.3, kg: 0.5 });
  b.article('weldMesh6', Math.ceil((4 * B.xi * B.yi) / 1e5) / 10, 'bottom of the trays: the worms climb through it');
  for (const d of [-1, 1]) {
    const zg = z0 - HANG;
    A.block('Grip lath (long)', '28x45', [-X - GL, d * Y, zg], [X + GL, d * (Y + GL), zg + GH], { groups: ['batten'], remark: 'grips over the tray below' });
    A.block('Grip lath (end)', '28x45', [d * X, -Y, zg], [d * (X + GL), Y, zg + GH], { groups: ['batten'], remark: 'grips over the tray below; handle' });
    for (const f of [-0.75, -0.25, 0.25, 0.75]) A.screw([f * X, d * (Y + GL), zg + 33], [0, -d, 0], { through: GL, receive: T, insertion: 14, type: 'deckScrew', label: 'grip lath–tray' });
    for (const f of [-0.6, 0, 0.6]) A.screw([d * (X + GL), f * Y, zg + 33], [-d, 0, 0], { through: GL, receive: T, insertion: 14, type: 'deckScrew', label: 'grip lath–tray' });
  }
  b.end();
}
