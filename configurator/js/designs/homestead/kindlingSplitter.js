// Kindling splitter: the blade stands still with its edge up, inside a timber ring. You set the log on it and hit the log with a hammer, so
// no axe swings past your hand. The blow goes straight down: blade, steel pad, base board, floor.
import { axes } from '../../blocks/basis.js';
import { liftLid } from '../../blocks/boardBox.js';
import { WOOD_OUTSIDE, finishParameter, fixMatParameter, speciesParameter } from '../../blocks/parameters.js';
import { boxShape } from '../../blocks/roundShape.js';

const S = 45, PAD = 5, CHEEK = 95, TIP = 240, TOP = 330, STEEL = '#8d9095', EDGE = '#dfe4e8';   // stud; steel under the blade; cheeks; edge of the blade; top of the ring

export default {
  id: 'kindlingSplitter', name: 'Safe kindling splitter', sv: 'Säker tändvedsklyv', category: 'Yard & outdoor living', outside: true,
  description: 'Makes kindling without a swinging axe: a fixed blade with its edge up in a sturdy timber frame. Stand the log in the ring, hit it with a hammer, and it splits on the blade.',
  parameters: [
    { id: 'opening', label: 'Opening of the ring', group: 'Dimensions', type: 'choice', defaultValue: '170', options: ['145', '170', '195'].map((v) => ({ value: v, label: `${v} mm: logs up to ± ${Number(v) - 15} mm` })) },
    { id: 'blade', label: 'Blade', group: 'Layout', type: 'choice', defaultValue: 'flat', options: [{ value: 'flat', label: 'flat steel 100 × 10, one end ground to an edge' }, { value: 'axe', label: 'head of an old axe, on a rod through its eye' }] },
    { id: 'mount', label: 'Where it stands', group: 'Layout', type: 'choice', defaultValue: 'block', options: [{ value: 'block', label: 'screwed on a chopping block: the best working height' }, { value: 'floor', label: 'loose on a hard floor' }] },
    { id: 'lid', label: 'Lid over the blade', group: 'Options', type: 'tick', defaultValue: true },
    speciesParameter(WOOD_OUTSIDE, 'spruce'), fixMatParameter('hotDipGalvanised'), finishParameter('none'),
  ],
  groups: (p) => [...WOOD_OUTSIDE[p.material].groups, 'planed'],
  build(p, b) {
    const G = Number(p.opening), h = G / 2, X = h + S, Y = Math.max(h + S, 130) + 70, A = axes(b);
    frame(b, A, { G, h, X, Y });
    if (p.blade === 'axe') axeHead(b, A, h, X); else flatBlade(b, A, h);
    if (p.mount === 'block') onBlock(b, { h, Y });
    let top = TOP;
    if (p.lid) {
      top = liftLid(A, { X, Y: X, xi: h, yi: h, z: TOP, over: 10, handle: false }).top;
      b.hardware({ id: 'woodKnob', pos: [0, 0, top], n: [0, 0, 1], as: [1, 0, 0], size: [40, 40, 25], colour: '#c9a26b', label: 'knob' });
    }
    b.bending({ name: 'Ring (a piece pushes outwards)', L: G + S, t: S, w: 95, P: 2000, limit: 100 });
    b.infoLine('Outside dimension (W × D × H)', `${2 * X} × ${2 * Y} × ${top} mm`);
    b.infoLine('For wood', `logs up to ± ${G - 15} mm thick and 200 to 350 mm long`);
    b.message('info', 'Hit with a club hammer of 1.5 to 2 kg, short and straight down. Let go of the log before you strike: one light tap makes it stand by itself on the blade.');
    b.message('info', 'Never hit the blade: steel splinters fly off. When the log is nearly through, put the next one on top and drive it down with that. Wear safety glasses.');
    b.message('info', 'Take dry wood with straight grain and without knots, and split a large log first along its edge, slab by slab. A log that sticks: lift it out and turn it over, never reach in under the ring.');
    b.message('info', p.mount === 'block' ? 'The chopping block takes the blow: one of 30 cm thick, 40 cm or more high, standing flat. Keep the ring at the height of your knee or thigh.' : 'Stand it on concrete, stone or packed ground. On soft ground or a wooden floor half of the blow is lost.');
    b.message('info', 'The edge stays sharp enough when it is not razor sharp. Put the lid on when you are done, and keep children away while you work.');
    b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
    b.size('front', [-X, 0, 0], [-X, 0, TOP], 'v', 'left', 0);
    b.size('front', [X, 0, 0], [X, 0, TIP], 'v', 'right', 0);
    b.size('side', [0, -Y, 0], [0, Y, 0], 'h', 'lower', 0);
    b.step(p.blade === 'axe' ? 'Clean the axe head and take the old handle out. Plane the two cheeks until the head just fits between them.' : 'Have the flat steel sawn to length. Clamp it in a vice and grind one end from both sides to an edge of ± 30°, 20 mm long; cool it with water. Drill two holes Ø11.');
    b.step('Screw the two cheeks on the base board from below, with the steel pad and the blade between them.');
    b.step(p.blade === 'axe' ? 'Screw the sides on the base board, drill the hole Ø21 for the rod through both and push the rod through the eye.' : 'Bolt the blade between the cheeks and screw the sides on the base board.');
    b.step('Screw the front and rear of the ring on the sides and round over the inside of the rim.');
    if (p.mount === 'block') b.step('Set it in the middle of the chopping block and screw the ends of the base board down.');
  },
};

function frame(b, A, { G, h, X, Y }) {
  const SF = { through: S, insertion: 55, type: 'structuralScrew5' };
  b.begin('Frame', 'base board with two sides, tied at the top by the front and rear of the ring');
  A.block('Base board', `45x${G}`, [-h, -Y, 0], [h, Y, S], { chamfer: [{ direction: [0, 1, 0], size: 15 }, { direction: [0, -1, 0], size: 15 }] });
  for (const e of [-1, 1]) {
    A.block('Side', `45x${G}`, [e * h, -h, 0], [e * X, h, TOP]);
    for (const v of [-0.7, 0, 0.7]) A.screw([e * X, v * h, 22], [-e, 0, 0], { ...SF, receive: G, label: 'side–base board' });
    A.block('Ring front or rear', '45x95', [-X, e * h, TOP - 95], [X, e * X, TOP], { chamfer: [{ direction: [1, 0, 0], size: 15 }, { direction: [-1, 0, 0], size: 15 }] });
    for (const d of [-1, 1]) for (const [du, dz] of [[-8, 22], [8, 48], [-8, 73]]) A.screw([d * (h + S / 2) + du, e * X, TOP - 95 + dz], [0, -e, 0], { ...SF, receive: G, label: 'ring–side' });
  }
  b.end();
}

/** Last of all: the cheeks are screwed on from under the base board. */
function onBlock(b, { h, Y }) {
  for (const e of [-1, 1]) for (const d of [-1, 1]) {
    const pos = [d * (h - 32), e * (Y - 35), S];
    b.hole({ pos, dir: [0, 0, -1], d: 9, L: S, label: 'coach screw in the chopping block' });
    b.hardware({ id: 'coachScrew120', pos, n: [0, 0, 1], as: [1, 0, 0], size: [24, 24, 8], label: 'coach screw 8 × 120', explanation: 'base board on the chopping block; drill 6 mm in the block first' });
  }
}

/** Two cheeks on the base board hold the blade upright. */
function cheeks(b, A, h, gap) {
  for (const e of [-1, 1]) {
    A.block('Cheek', '45x95', [-h, (e * gap) / 2, S], [h, e * (gap / 2 + S), S + CHEEK]);
    for (const u of [-0.75, -0.4, 0.4, 0.75]) A.screw([u * h, e * (gap / 2 + S / 2 + (Math.abs(u) > 0.5 ? 7 : -7)), 0], [0, 0, 1], { through: S, receive: CHEEK, insertion: 55, type: 'structuralScrew5', label: 'base board–cheek (from below)' });
  }
}

const pad = (b, w) => { boxShape(b, 'Steel pad', [-50, -w / 2, S], [50, w / 2, S + PAD], STEEL, { kg: 0.2 }); b.article('bladePad', 1, 'under the blade, so it does not sink into the wood'); };

function flatBlade(b, A, h) {
  const t = 10, z = S + PAD;
  b.begin('Blade', 'flat steel between two cheeks, two bolts through it');
  cheeks(b, A, h, t); pad(b, t);
  for (const u of [-25, 25]) b.bolt({ pos: [u, -t / 2 - S, u < 0 ? 78 : 112], dir: [0, 1, 0], clamp: 2 * S + t, d: 10, label: 'cheek–blade–cheek' });
  boxShape(b, 'Blade', [-50, -t / 2, z], [50, t / 2, TIP - 20], STEEL, { kg: 1.5 });
  bevel(b, 50, t, TIP - 20);
  b.article('kindlingBlade', 1, `standing on the pad, ${TIP - z} mm long, edge up`);
  b.end();
}

const bevel = (b, w, t, z) => b.cladding({ name: 'Cutting edge', poly: [[-w, -t / 2, z], [-w, t / 2, z], [-w, 0, TIP]], n: [1, 0, 0], as: [0, 1, 0], t: 2 * w, colour: EDGE, kg: 0 });

function axeHead(b, A, h, X) {
  const t = 34, z = S + PAD, zr = z + 48;
  b.begin('Blade', 'old axe head between two cheeks, on a steel rod through the eye');
  cheeks(b, A, h, t); pad(b, t);
  boxShape(b, 'Axe head', [-28, -t / 2, z], [28, t / 2, z + 85], STEEL, { kg: 1.2 });
  bevel(b, 50, 22, z + 85);
  for (const e of [-1, 1]) b.hole({ pos: [e * X, 0, zr], dir: [-e, 0, 0], d: 21, L: S, label: 'rod Ø21' });
  b.article('axeHead', 1, 'edge up, back on the steel pad; plane the cheeks to fit');
  b.article('cartAxle20', 1, `cut to ${2 * X} mm: through both sides and the eye, wedge the eye tight with hardwood`);
  boxShape(b, 'Rod', [-X, -8, zr - 8], [X, 8, zr + 8], STEEL);
  b.end();
}
