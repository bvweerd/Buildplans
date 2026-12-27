// Pair of window shutters outside: boards on a frame with a brace, or louvres in a frame. They turn on T-hinges on a batten beside
// the architrave. Drawn open, flat along the wall on a rest block with a storm hook; closed they lie over the architrave. The hinge
// pin sits at the front of the open leaf, so the leaf turns through 180°.
import { orderHouseFixings } from './fixings.js';
import { axes, distribution } from '../../blocks/basis.js';
import { framedDoor } from '../../blocks/door.js';
import { finishParameter, fixMatParameter, number } from '../../blocks/parameters.js';

const AIR = 22, HB = 95, PLAY = 3, S = 45, R = 70, HOUSED = 8, SLOPE = Math.SQRT1_2, WIND = 0.55e-3, KIND = { boards: 44, louvres: S };

export default {
  id: 'windowShutters', name: 'Window shutters (pair)', sv: 'Fönsterluckor', category: 'Doors & windows', outside: true,
  description: 'Pair of shutters that really close: boards on a braced frame or fixed louvres, on strong T-hinges, with rest blocks and storm hooks that hold them open in the wind.',
  parameters: [
    number('width', 'Width over the architraves', 500, 1800, 1100, { hint: 'the outside of the trim round the window' }),
    number('height', 'Height of the shutters', 500, 1800, 1200, { hint: 'from the top of the upper architrave to just above the sill' }),
    { id: 'kind', label: 'Kind', group: 'Version', type: 'choice', defaultValue: 'boards', options: [{ value: 'boards', label: 'boards on a frame with a brace' }, { value: 'louvres', label: 'fixed louvres in a frame' }] },
    fixMatParameter('stainless_a2'), finishParameter('paint'),
  ],
  groups: () => ['structural', 'panel', 'joinery', 'planed'],
  build(p, b) {
    const X = p.width / 2, H = p.height, T = KIND[p.kind], yF = -(AIR + T), pin = X + HB + PLAY, w = pin - 2;             // w: leaf up to the middle of the window
    const c = { p, b, X, H, T, yF, pin, w, m: rails(H) };
    fixed(c); leaf(c); house(c); orderHouseFixings(b);
    const hinges = b.hardwareItems.filter((e) => e.id === 'teeHinge').length;
    b.article('hingeBolt6', 3 * hinges, 'three through the long blade of every hinge');
    b.article('houseScrew5', 4 * hinges, 'four in the short blade of every hinge, 60 mm long');
    info(c);
  },
};

/** Bottoms of the rails: at the ends, and one in the middle of a tall shutter. */
const rails = (H) => (H > 1200 ? [0, Math.round((H - R) / 2), H - R] : [0, H - R]);

/** On the wall: packing and hinge batten beside the architrave. */
function fixed({ b, X, H }) {
  for (const s of [-1, 1]) {
    const A = axes(b, { u: [s, 0, 0] });
    if (s > 0) b.newUnit();
    b.begin('Hinge batten', 'beside the architrave, screwed into the studs of the wall', { perKind: true });
    A.block('Packing', '22x95', [X, -AIR, 0], [X + HB, 0, H], { remark: 'on the cladding; bevel the top outwards' });
    A.block('Hinge batten', '45x95', [X, -AIR - 45, 0], [X + HB, -AIR, H], { remark: 'bevel the top outwards so water runs off' });
    for (let i = 0, n = Math.max(2, Math.ceil((H - 160) / 350) + 1); i < n; i++) for (const u of [25, 70]) A.hole([X + u, -AIR - 45, 80 + (i * (H - 160)) / (n - 1) + (u === 25 ? 12 : -12)], [0, 1, 0], { d: 6, L: AIR + 45, label: 'structural screw 6 × 140 through batten and cladding into a stud (masonry: plug)' });
    b.end();
  }
}

/** Height of the storm hooks of the open leaf. */
const holds = (H) => (H > 1000 ? [H * 0.25, H * 0.75] : [H * 0.35]);

/** Both leaves, drawn open: local u from the middle of the window outwards, so the hinge side is always on the left. */
function leaf({ p, b, H, yF, pin, w, m }) {
  for (const s of [-1, 1]) {
    const A = axes(b, { u: [s, 0, 0] }), u0 = pin, u1 = pin + w, first = s < 0;
    b.newUnit();
    b.begin(`Shutter leaf ${first ? 'left' : 'right'}`, p.kind === 'boards' ? 'boards with a frame and brace, screwed from the outside of the closed shutter' : 'mortised or screwed frame with louvres let into the stiles');
    if (p.kind === 'boards') framedDoor(A, { u0, u1, z0: 0, z1: H, v: -AIR, size: '22x95', boards: distribution(u0, u1, 95, 2, 'equal').map((q) => [q.a0, q.a1]), boardName: 'Shutter board', hingeExplanation: 'on every rail; the short leaf on the hinge batten; carriage bolts M6 through the long one' });
    else louvred(A, { u0, u1, H, yF, m });
    // the leaf that closes first carries the lath behind the seam
    if (first) {
      A.block('Closing lath', '12x44', [u1 - 20, yF - 12, 30], [u1 + 24, yF, H - 30], { groups: ['joinery'], remark: 'on this leaf only: it closes first, the other one shuts against it' });
      for (let i = 0, n = Math.max(3, Math.ceil((H - 160) / 300) + 1); i < n; i++) A.screw([u1 - 10, yF - 12, 80 + (i * (H - 160)) / (n - 1)], [0, 1, 0], { through: 12, receive: 22, insertion: 18, type: 'woodScrew', label: 'closing lath–shutter leaf' });
    } else b.hardware({ id: 'cabinHook', pos: A.p(u1 - 55, yF, H / 2 + (m.length > 2 ? 90 : 0)), n: A.d(0, -1, 0), as: [0, 0, 1], size: [120, 20, 6], label: 'storm hook (closed shutter)', explanation: 'keeps the pair shut: hooks into an eye on the window sill or frame, and opens from inside' });
    b.end();
    // half of the block shows beside the leaf: there the storm hook sits
    for (const z of holds(H)) {
      A.block('Rest block', '22x95', [pin + w - 90, -AIR, z - 47.5], [pin + w + 60, 0, z + 47.5], { remark: 'on the cladding; the open leaf rests against it' });
      for (const u of [pin + w - 60, pin + w + 30]) A.hole([u, -AIR, z - 25], [0, 1, 0], { d: 6, L: AIR, label: 'structural screw 6 × 100 through block and cladding into the wall' });
    }
    for (const z of holds(H)) b.hardware({ id: 'cabinHook', pos: A.p(u1 + 30, -AIR, z + 15), n: A.d(0, -1, 0), as: A.d(1, 0, 0), size: [55, 20, 6], label: 'storm hook (open shutter)', explanation: 'on the rest block, with an eye in the edge of the leaf' });
  }
}

/** Frame 45 × 70 with fixed louvres 12 × 44 at 45°, let 8 mm into the stiles. */
function louvred(A, { u0, u1, H, yF, m }) {
  const b = A.b, v1 = yF + S, vm = yF + S / 2;
  for (const u of [u0, u1 - R]) A.block('Shutter stile', '45x70', [u, yF, 0], [u + R, v1, H], { groups: ['structural', 'joinery'], remark: 'rout the slots for the louvres 8 mm deep at 45°, as a mirrored pair' });
  for (const z of m) {
    A.block('Shutter rail', '45x70', [u0 + R, yF, z], [u1 - R, v1, z + R], { groups: ['structural', 'joinery'], remark: 'bevel the top outwards' });
    for (const [u, d] of [[u0, 1], [u1, -1]]) for (const dz of [-16, 16]) A.screw([u, vm, z + R / 2 + dz], [d, 0, 0], { through: R, receive: 300, insertion: 50, type: 'structuralScrew6', label: 'shutter stile–shutter rail (+ glue)' });
    b.glue(2);
  }
  // upper edge at the front of the open leaf: closed, that is the inside, so rain runs off outwards
  const h = 22 * SLOPE, e = 6 * SLOPE;
  for (let i = 0; i + 1 < m.length; i++) {
    const a = m[i] + R + 21, c = m[i + 1] - 21, n = Math.max(1, Math.ceil((c - a) / 36));
    for (let j = 0; j <= n; j++) {
      const z = a + (j * (c - a)) / n;
      A.part('Louvre', '12x44', [[u0 + R, vm + h - e, z - h - e], [u1 - R, vm + h - e, z - h - e], [u1 - R, vm - h - e, z + h - e], [u0 + R, vm - h - e, z + h - e]], [0, SLOPE, SLOPE], [1, 0, 0], { groups: ['joinery'], glued: true, length: u1 - u0 - 2 * R + 2 * HOUSED, remark: 'both ends 8 mm into the slots of the stiles, with exterior glue' });
    }
    b.glue(Math.ceil(n / 2));
  }
  for (const z of m) b.hardware({ id: 'teeHinge', pos: A.p(u0 + 150, yF, z + R / 2), n: A.d(0, -1, 0), as: A.d(1, 0, 0), hingeAxis: [0, 0, 1], pin: A.p(u0, yF, z + R / 2), size: [300, 40, 3], label: 'T-hinge', explanation: 'on every rail; the short leaf on the hinge batten; carriage bolts M6 through the long one' });
}

/** Wall, architrave and glass behind it: grey, only to show the place. */
function house({ b, X, H, pin, w }) {
  const plate = (x0, x1, z0, z1, y, t, colour, name) => b.cladding({ name, poly: [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], n: [0, 1, 0], as: [1, 0, 0], t, colour, kg: 0 });
  const far = pin + w + 160, WALL = 'Wall (for orientation)';
  plate(-far, -X + 95, -250, H + 200, 0, 60, '#cfcfcf', WALL); plate(X - 95, far, -250, H + 200, 0, 60, '#cfcfcf', WALL);
  plate(-X + 95, X - 95, -250, 60, 0, 60, '#cfcfcf', WALL); plate(-X + 95, X - 95, H - 95, H + 200, 0, 60, '#cfcfcf', WALL);
  plate(-X + 95, X - 95, 60, H - 95, 40, 6, '#9fc3d6', 'Window (for orientation)');
  for (const s of [-1, 1]) plate(Math.min(s * X, s * (X - 95)), Math.max(s * X, s * (X - 95)), 0, H, -21, 20.5, '#e9e6df', 'Architrave (for orientation)');
  plate(-X + 95, X - 95, H - 95, H, -21, 20.5, '#e9e6df', 'Architrave (for orientation)');
}

function info({ p, b, X, H, T, yF, pin, w }) {
  const area = (w * H) / 1e6, kg = p.kind === 'boards' ? area * 22e-3 * 480 * 1.65 : area * 9.5, pull = (WIND * 1e3 * 1.4 * area * 1000) / 9.81;
  b.size('front', [-X, 0, H], [X, 0, H], 'h', 'upper', 0);
  b.size('front', [pin, 0, 0], [pin + w, 0, 0], 'h', 'lower', 0);
  b.size('front', [pin + w, 0, 0], [pin + w, 0, H], 'v', 'right', 0);
  b.size('side', [0, 0, H], [0, yF, H], 'h', 'upper', 0);
  b.infoLine('Each leaf', `${Math.round(w)} × ${H} × ${T} mm, ± ${Math.round(kg)} kg`);
  b.infoLine('Room beside the window', `${Math.round(pin - X + w + 60)} mm on both sides of the architrave`);
  b.infoLine('Wind on an open leaf', `up to ${Math.round(pull)} kg, half on the hinges and half on the storm hooks`);
  b.message('info', 'Shutters bang and break off when they are loose in the wind: always hook them, open or closed. Screw the hinge battens into studs or masonry, not into the cladding alone.');
  b.message('info', 'A bedroom window can be the way out in a fire: the shutters have to open from inside without a key. Leave the ventilation of the window and the drip flashing free.');
  b.message('info', 'Changing the look of a house can need a permit (bygglov) in some areas, and more often with an old or protected house. Ask the municipality before you begin.');
  b.message('info', 'Prime every piece on all sides before assembly, end grain twice, and paint the finished leaf. Untreated edges make shutters warp and rot first at the bottom.');
  b.step('Measure the architrave: width over all, and the height at both sides. Look for a lamp, a downpipe or a window next to it where the open leaf has to lie.');
  b.step(p.kind === 'boards' ? 'Lay the boards face down with 2 mm between them, and screw the frame and the brace on. The brace runs up from the hinge side.' : 'Rout the slots in both stiles with a jig at 45°. Glue all louvres in one stile, press the other one on, then glue and screw the rails between them.');
  b.step('Paint the leaves. Screw the closing lath on the leaf that closes first.');
  b.step('Screw the packings and hinge battens plumb beside the architrave, both at the same height.');
  b.step('Hang the leaves closed, on spacers of 4 mm, and mark the hinges. Bolt them on, turn the leaves open and place the rest blocks and storm hooks where the leaves come to lie.');
}
