// Dog house with a lift-off lean-to roof, raised insulated floor and a draught lobby.
// Inside sizes after the Swedish rules for dogs, SJVFS 2020:8 chapter 3 section 8 table 4 (lagen.nu, read 2026-12-26): length ≥ 1.1 × nose
// to tail base, width ≥ 1.1 × and height ≥ 1.2 × the height at the withers.
import { dogHut } from '../blocks/dogHut.js';
import { finishParameter, number } from '../blocks/parameters.js';
import { FLOOR_BOARD as TB } from '../blocks/raisedFloor.js';

/** Dogs: height at the withers and length from nose to tail base (mm); examples of breeds. */
export const DOGS = {
  small: { label: 'small, withers 35 cm (beagle, dachshund, terrier)', withers: 350, body: 620 },
  medium: { label: 'medium, withers 50 cm (border collie, spaniel)', withers: 500, body: 850 },
  large: { label: 'large, withers 60 cm (labrador, German shepherd)', withers: 600, body: 1050 },
  extraLarge: { label: 'very large, withers 70 cm (Bernese mountain dog)', withers: 700, body: 1200 },
  own: { label: 'measure my own dog' },
};
const own = (/** @type {any} */ p) => p.dog === 'own';

export default {
  id: 'dogHouse', name: 'Dog house', sv: 'Hundkoja', category: 'Animals', outside: true,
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
    const k = dogHut(b, p, dog, { width: 1.1, height: 1.2 });
    report(k);
  },
};

/** Strength, sizes, information and steps. */
function report(k) {
  const { b, p, dog, Ls, Di, Hi, dw, dh, X, Y, zF, zr, open } = k;
  if (!open) return;
  b.bending({ name: 'Floor boards (dog of 60 kg)', L: 480, t: TB, w: 120, n: 2, P: 600 });
  b.bending({ name: 'Roof boards (dog or child of 40 kg on the roof)', L: 2 * Y, t: TB, w: 120, n: 2, P: 400 });
  b.infoLine('Outside dimension (W × D × H)', `${Math.round(2 * k.x1)} × ${Math.round(k.ye - k.ya)} × ${Math.round(zr(k.ya) + 25)} mm`);
  b.infoLine('Bed (L × W × lowest height)', `${Ls} × ${Di} × ${Hi} mm`);
  b.infoLine('Minimum for this dog', `${Math.round(dog.body * 1.1)} × ${Math.round(dog.withers * 1.1)} × ${Math.round(dog.withers * 1.2)} mm (SJVFS 2020:8, table 4)`);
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
