// Dog house with a lift-off lean-to roof, raised insulated floor and a draught lobby.
// Inside sizes after the Swedish rules for dogs, SJVFS 2020:8 chapter 3 section 8 table 4 (lagen.nu, read 2026-12-26): length ≥ 1.1 × nose
// to tail base, width ≥ 1.2 × and height ≥ 1.1 × the height at the withers.
import { axes } from '../blocks/basis.js';
import { finishParameter, number } from '../blocks/parameters.js';
import { hutWalls, liftOffRoof } from '../blocks/hut.js';
import { FLOOR_BOARD as TB, raisedFloor } from '../blocks/raisedFloor.js';
import { studs, uprightBoards } from '../blocks/smallWall.js';
import { rad } from '../core/geo.js';

/** Dogs: height at the withers and length from nose to tail base (mm); examples of breeds. */
export const DOGS = {
  small: { label: 'small, withers 35 cm (beagle, dachshund, terrier)', withers: 350, body: 620 },
  medium: { label: 'medium, withers 50 cm (border collie, spaniel)', withers: 500, body: 850 },
  large: { label: 'large, withers 60 cm (labrador, German shepherd)', withers: 600, body: 1050 },
  extraLarge: { label: 'very large, withers 70 cm (Bernese mountain dog)', withers: 700, body: 1200 },
  own: { label: 'measure my own dog' },
};
const S = 45, SLOPE = 8, KV = { groups: ['structural'] }, PANEL = { groups: ['panel'] };
const own = (/** @type {any} */ p) => p.dog === 'own';

export default {
  id: 'dogHouse', name: 'Dog house', sv: 'Hundkoja', category: 'Garden & patio', outside: true,
  description: 'Dog house in the right size for your dog: tongue-and-groove walls on a frame, raised floor with insulation, an inner wall against draught and a roof that lifts off for cleaning.',
  parameters: [
    { id: 'dog', label: 'Dog', group: 'Dimensions', type: 'choice', defaultValue: 'medium', options: Object.entries(DOGS).map(([value, d]) => ({ value, label: d.label })) },
    number('withers', 'Height at the withers', 250, 800, 500, { isVisible: own, hint: 'from the floor to the highest point of the shoulders' }),
    number('body', 'Length from nose to tail base', 400, 1300, 850, { isVisible: own, hint: 'standing, without the tail' }),
    { id: 'lobby', label: 'Draught lobby (inner wall)', group: 'Dimensions', type: 'tick', defaultValue: true, hint: 'the dog lies behind it, out of the wind' },
    { id: 'insulated', label: 'Insulated floor', group: 'Dimensions', type: 'tick', defaultValue: true },
    finishParameter('linseedPaint'),
  ],
  groups: () => ['structural', 'panel', 'pressureTreated'],
  fixMat: () => 'hotDipGalvanised',
  build(p, b) {
    const dog = own(p) ? { withers: p.withers, body: p.body } : DOGS[p.dog] ?? DOGS.medium;
    const up = (v) => Math.ceil(v / 10) * 10;
    // clear sizes inside the frame; the opening is lower than the dog: it ducks, the warmth stays inside
    const Ls = up(Math.max(dog.body * 1.1, dog.withers)), Di = up(Math.max(dog.withers * 1.2, 420));
    const dw = up(Math.max(220, dog.withers * 0.6)), dh = up(Math.max(220, dog.withers * 0.8)), sill = 2 * S;
    const Hi = up(Math.max(dog.withers * 1.1, sill + dh + 2 * S - (Di + S) * Math.tan(rad(SLOPE))));
    const Li = Ls + (p.lobby ? dw + 60 + S + TB : 0);
    const X = Li / 2 + S, Y = Di / 2 + S;                         // outside of the frame
    const zF = 70 + 70 + TB, ta = Math.tan(rad(SLOPE)), ca = Math.cos(rad(SLOPE)), sa = Math.sin(rad(SLOPE));
    const zr = (y) => zF + Hi + 5 + (Y - y) * ta;                 // underside of the roof boards: lowest at the rear (+y)
    const k = { b, p, dog, Ls, Di, Hi, dw, dh, sill, Li, X, Y, zF, ta, ca, sa, zr, slope: SLOPE };
    raisedFloor(b, { X, Y, insulated: p.insulated }); walls(k); if (p.lobby) lobby(k); roof(k); report(k);
  },
};

/** Four walls: front with the opening, rear, and two ends under the slope of the roof. */
function walls(k) {
  const { b, p, X, zF, zr, Y, dw, dh, sill } = k;
  const u0 = -X + S, open = [{ u0, u1: u0 + dw, z0: zF + sill, z1: zF + sill + dh }];
  if (open[0].z1 + S > zr(-Y + S) - S) { b.message('error', 'The opening does not fit under the front wall.'); b.abort(); return; }
  k.open = open[0]; k.xp = u0 + dw + 60;                          // inner wall: its boards start here
  const atF = studs(-X, X, 700).filter((x) => !p.lobby || Math.abs(x - (k.xp + TB)) > 100 || x === -X);
  hutWalls(k, { frontAt: [...atF, ...(p.lobby ? [k.xp + TB] : [])], frontOpenings: open });
}

/** Inner wall beside the opening: the dog walks round it to its bed. */
function lobby(k) {
  const { b, Y, zF, zr, dw, xp } = k;
  if (!k.open) return;
  const y0 = -Y + S, y1 = Math.max(y0 + 150, Y - S - dw), x0 = xp + TB, zt = zr(y1) - 70;
  b.begin('Inner wall', 'keeps the wind away from the bed');
  b.block({ name: 'Inner bottom rail', section: '45x45', ...KV, min: [x0, y0, zF], max: [x0 + S, y1, zF + S] });
  for (const y of [y0 + 30, (y0 + y1) / 2, y1 - 75]) b.screw({ pos: [x0 + 22.5, y, zF + S], dir: [0, 0, -1], through: S, receive: TB, insertion: 15, type: 'structuralScrew5', label: 'inner wall–floor' });
  for (const dx of [-10, 10]) b.screw({ pos: [x0 + 22.5 + dx, y1 - 22.5, zF], dir: [0, 0, 1], through: S, receive: 200, insertion: 50, type: 'structuralScrew5', label: 'inner rail–post' });
  b.block({ name: 'Inner post', section: '45x45', ...KV, min: [x0, y1 - S, zF + S], max: [x0 + S, y1, zt - S] });
  b.block({ name: 'Inner top rail', section: '45x45', ...KV, min: [x0, y0, zt - S], max: [x0 + S, y1, zt] });
  for (const dx of [-10, 10]) b.screw({ pos: [x0 + 22.5 + dx, y1 - 22.5, zt], dir: [0, 0, -1], through: S, receive: 200, insertion: 50, type: 'structuralScrew5', label: 'inner rail–post' });
  for (const z of [zF + 22.5, zt - 22.5]) for (const d of [-9, 9]) b.screw({ pos: [x0 + 22.5 + d, -Y, z + d], dir: [0, 1, 0], through: S, receive: 150, insertion: 50, type: 'structuralScrew5', label: 'front wall–inner wall' });
  const A = axes(b, { o: [x0, 0, 0], u: [0, 1, 0], v: [1, 0, 0] });
  uprightBoards(A, { name: 'Inner wall board', size: '20x120', u0: y0, u1: y1, z0: zF, top: () => zt });
  b.end();
}

/** Roof that lifts off, held by two casement stays beside the opening. */
function roof(k) {
  const { b, X, Y, zr } = k;
  if (!k.open) return;
  const { m2, L, x1, ya, ye } = liftOffRoof(k);
  // beside the opening, not over it
  for (const x of [k.open.u1 + 60, X - 120]) b.hardware({ id: 'cabinHook', pos: [x, -Y - TB, zr(-Y) - 75], n: [0, -1, 0], as: [0, 0, 1], size: [90, 20, 3], label: 'casement stay (holds the roof)', explanation: 'eye in the front roof lath, hook on the wall: the roof does not blow off' });
  Object.assign(k, { m2, L, x1, ya, ye, roofKg: m2 * (TB * 0.48 + 4) + 8 * x1 * 0.001 + 4 });
}

/** Strength, sizes, information and steps. */
function report(k) {
  const { b, p, dog, Ls, Di, Hi, dw, dh, X, Y, zF, zr, open } = k;
  if (!open) return;
  b.bending({ name: 'Floor boards (dog of 60 kg)', L: 480, t: TB, w: 120, n: 2, P: 600 });
  b.bending({ name: 'Roof boards (dog or child of 40 kg on the roof)', L: 2 * Y, t: TB, w: 120, n: 2, P: 400 });
  b.infoLine('Outside dimension (W × D × H)', `${Math.round(2 * k.x1)} × ${Math.round(k.ye - k.ya)} × ${Math.round(zr(k.ya) + 25)} mm`);
  b.infoLine('Bed (L × W × lowest height)', `${Ls} × ${Di} × ${Hi} mm`);
  b.infoLine('Minimum for this dog', `${Math.round(dog.body * 1.1)} × ${Math.round(dog.withers * 1.2)} × ${Math.round(dog.withers * 1.1)} mm (SJVFS 2020:8, table 4)`);
  b.infoLine('Opening (W × H)', `${dw} × ${dh} mm, threshold ${open.z0 - zF} mm above the floor`);
  b.infoLine('Roof', `approx. ${Math.round(k.roofKg)} kg, lifts off in one piece${k.roofKg > 20 ? ' (with two people)' : ''}`);
  b.message('info', 'Not much larger than needed: the dog warms the house itself. Fill the bed with straw or a dry blanket; replace it when damp. The threshold keeps the straw inside.');
  b.message('info', 'Turn the opening away from the wind, in summer in the shade. In hard frost a dog house is a shelter for the day; short-haired, old and young dogs belong inside at night.');
  b.message('info', 'Paint or oil only the outside and let it dry well. Leave the inside bare; no treated timber or insulation where the dog can chew on it.');
  if (!p.lobby) b.message('info', 'Without the inner wall, hang a flap of thick rubber or canvas in the opening in winter.');
  b.size('front', [-k.x1, 0, zr(k.ya) + 40], [k.x1, 0, zr(k.ya) + 40], 'h', 'upper', 0);
  b.size('front', [-X - TB, 0, 0], [X + TB, 0, 0], 'h', 'lower', 0);
  b.size('front', [open.u0, -Y, open.z0], [open.u1, -Y, open.z0], 'h', 'lower', 1);
  b.size('front', [open.u1, -Y, open.z0], [open.u1, -Y, open.z1], 'v', 'right', 1);
  b.size('front', [k.x1, 0, 0], [k.x1, 0, zr(k.ya)], 'v', 'right', 0);
  b.size('side', [0, -Y - TB, 0], [0, Y + TB, 0], 'h', 'lower', 0);
  b.size('side', [0, k.ye, 0], [0, k.ye, zr(k.ye)], 'v', 'right', 0);
  b.step('Screw rim joists and floor joists together, turn the frame over and staple the mesh under it. Screw the skids on, turn it back, lay the insulation between the joists and screw the floor on.');
  b.step('Build the frames of the front and rear wall flat on the ground, stand them on the floor and connect them with the bottom rails and sloping top rails of the end walls.');
  if (p.lobby) b.step('Screw the inner wall to the floor and through the stud of the front wall.');
  b.step('Screw the boards on from the inside, groove down over the tongue; saw the opening pieces to size first. Round the edges of the opening and sand them: no splinters where the dog walks through.');
  b.step('Build the roof upside down on the finished walls or on the floor: laths 4 mm clear of the walls, boards screwed through the laths. Nail on the roofing felt and the drip edges.');
  b.step('Paint the outside. Lay the roof on, fix it with the two hooks and place the house level, on slabs or gravel.');
}
