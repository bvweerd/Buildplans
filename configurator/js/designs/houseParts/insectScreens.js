// Insect screens: a flat outer frame on the window or door frame, and a leaf with mesh that lies flush in it. The mesh sits in a
// groove at the rear under a rubber cord, so it can be renewed. The window screen is held by turn buttons, the door swings shut.
import { axes } from '../../blocks/basis.js';
import { dowelRail } from '../../blocks/dowelRail.js';
import { finishParameter, fixMatParameter, number } from '../../blocks/parameters.js';
import { orderHouseFixings } from './fixings.js';

const LAP = 10, PLAY = 2.5;                                 // leaf over the edge of the opening; gap round the leaf
const GROOVE = { b: 4, h: 6, edge: 8 };                     // groove for the mesh: width, depth, distance from the inner edge

const common = () => [fixMatParameter('stainless_a2'), finishParameter('paint')];

const windowScreen = {
  id: 'insectScreen', name: 'Insect screen for a window', sv: 'Insektsnät till fönster', category: 'Doors & windows', outside: true,
  description: 'Slim screen that lies flush in its own frame: four turn buttons and it is off for cleaning or for the winter. The mesh can be renewed without taking anything apart.',
  parameters: [
    number('width', 'Width of the opening', 300, 1400, 900, { step: 5, hint: 'the clear opening inside the window frame' }),
    number('height', 'Height of the opening', 300, 1600, 1100, { step: 5 }),
    ...common(),
  ],
  groups: () => ['planed', 'structural'],
  build(p, b) {
    const J = 43, size = '21x43', k = { b, A: axes(b), t: 21, J, size, X: p.width / 2 + LAP, z0: -LAP, z1: p.height + LAP, p };
    outerFrame(k, 50, true);
    const h = k.z1 - k.z0, mid = h > 1200 ? [k.z0 + Math.round((h - J) / 2)] : [];
    leaf(k, { name: 'Screen', mid, d: 8, L: 40, loose: true });
    // turn buttons on the outer frame, over the leaf
    const x = k.X + PLAY + 12, zs = [k.z0 + h * 0.2, k.z0 + h * 0.8];
    for (const s of [-1, 1]) for (const z of zs) b.hardware({ id: 'turnButton', pos: [s * (x - 6), -k.t, z], n: [0, -1, 0], as: [1, 0, 0], size: [34, 13, 3], label: 'turn button', explanation: 'screwed to the outer frame, turned over the screen' });
    orderHouseFixings(b);
    info(k, 'window');
    b.step('Lay the screen in the outer frame with 2–3 mm play all round, screw the four turn buttons on and turn them over the screen.');
    b.message('info', 'Put the screen on the side to which the window does not open: inside for a window that opens outwards, as most in Scandinavia do. You need a flat face of 55 mm round the opening: the window frame itself or the architrave.');
    b.message('info', 'An insect screen does not stop a child or a cat from falling out: the mesh gives way. Fit a window restrictor.');
  },
};

const screenDoor = {
  id: 'insectScreenDoor', name: 'Insect screen door', sv: 'Insektsdörr', category: 'Doors & windows', outside: true,
  description: 'Light door with mesh above a closed lower panel that shoes and dogs cannot push out. Spring hinges pull it shut behind you; the frame is screwed on the door frame that is there.',
  parameters: [
    number('width', 'Width of the opening', 600, 1000, 800, { step: 5, hint: 'the clear opening inside the door frame' }),
    number('height', 'Height of the opening', 1800, 2200, 2000, { step: 5, hint: 'from the threshold to the underside of the door frame' }),
    number('panel', 'Height of the lower panel', 300, 900, 500),
    { id: 'hinge', label: 'Hinge side', group: 'Layout', type: 'choice', defaultValue: 'right', options: [{ value: 'left', label: 'Left' }, { value: 'right', label: 'Right' }] },
    ...common(),
  ],
  groups: () => ['structural', 'planed'],
  build(p, b) {
    const J = 70, k = { b, A: axes(b), t: 34, J, size: '34x70', X: p.width / 2 + LAP, z0: 10, z1: p.height + LAP, p };
    outerFrame(k, 80, false);
    const grip = 1000, mid = [p.panel - J, ...(p.panel < 850 ? [grip - J / 2] : [])];
    leaf(k, { name: 'Door', mid, d: 10, L: 60, bottom: p.panel });
    fittings(k, grip);
    orderHouseFixings(b);
    info(k, 'door');
    b.step('Hang the door in the outer frame with 2–3 mm play on three spring hinges, tension the springs until the door just falls shut, and screw the handles on.');
    b.message('info', 'Put the screen door on the side to which the house door does not open: inside when the front door opens outwards, outside when it opens inwards. Measure whether the handle of the house door clears it (± 60 mm).');
    b.message('info', 'Way out in a fire: no lock or hook on a screen door, and it has to open with a push. Stick a strip or a few dots on the mesh at eye height of adults and children, so nobody walks through it.');
  },
};

/** Flat frame round the opening, screwed to the frame of the house. */
function outerFrame(k, screw, sill) {
  const { b, A, t, J, size, X, z0, z1 } = k, xi = X + PLAY, xo = xi + J, zt = z1 + PLAY, zb = sill ? z0 - PLAY - J : 0;
  b.begin('Outer frame', 'flat frame with dowelled corners, screwed on the frame of the house round the opening');
  for (const [name, z] of /** @type {[string, number][]} */ ([['Head', zt], ...(sill ? [['Sill rail', zb]] : [])])) {
    dowelRail(A, { name, size, from: [-xi, -t, z], to: [xi, 0, z + J], label: 'corner of the outer frame', d: t > 30 ? 10 : 8, extra: { visible: 'front' } });
    for (let i = 0, n = Math.max(2, Math.ceil((2 * xi - 200) / 350) + 1); i < n; i++) hole(k, -xi + 100 + (i * (2 * xi - 200)) / (n - 1), z + J / 2, screw);
  }
  for (const s of [-1, 1]) A.block('Jamb', size, [Math.min(s * xi, s * xo), -t, zb], [Math.max(s * xi, s * xo), 0, zt + J], { visible: 'front' });
  const a = zb + 80, e = zt - 40;
  for (const s of [-1, 1]) for (let i = 0, n = Math.max(2, Math.ceil((e - a) / 350) + 1); i < n; i++) hole(k, s * (xi + J / 2), a + (i * (e - a)) / (n - 1), screw);
  b.end();
  Object.assign(k, { xo, zTop: zt + J, zb });
}

const hole = ({ b, t }, x, z, L) => b.hole({ pos: [x, -t, z], dir: [0, 1, 0], d: 5, L: t, label: `structural screw 5 × ${L} into the frame of the house` });

/** Leaf: stiles, rails, mesh in a groove and for the door a closed panel below. */
function leaf(k, { name, mid, d, L, bottom = 0, loose = false }) {
  const { b, A, t, J, size, X, z0, z1 } = k, xi = X - J, zs = [z0, ...mid, z1 - J], x = loose ? { loose: true } : {};
  // dowels halfway between the bottom of the groove and the front: as much wood on both sides
  const shift = -GROOVE.h / 2;
  b.newUnit();
  b.begin(`${name} leaf`, 'stiles and rails with dowels, mesh in a groove at the rear');
  for (const [i, z] of zs.entries()) dowelRail(A, { name: i === 0 ? 'Bottom rail' : i === zs.length - 1 ? 'Top rail' : 'Middle rail', size, from: [-xi, -t, z], to: [xi, 0, z + J], d, L, shift, label: 'rail–stile', extra: { visible: 'front', ...x } });
  for (const s of [-1, 1]) A.block('Stile', size, [Math.min(s * X, s * xi), -t, z0], [Math.max(s * X, s * xi), 0, z1], { visible: 'front', remark: 'groove 4 × 6 mm in the rear after gluing; round the outer edges', ...x });
  if (bottom) kickPanel(k, bottom, xi);
  // the mesh runs over the middle rails; on a door it starts at the panel
  const a = bottom ? bottom : z0 + J, w = 2 * xi, h = z1 - J - a;
  for (const [i, z] of zs.entries()) {
    const lo = z + J, hi = zs[i + 1];
    if (hi === undefined || lo < a - 1) continue;
    b.cladding({ name: 'Insect mesh', poly: [[-xi, -4, lo], [xi, -4, lo], [xi, -4, hi], [-xi, -4, hi]], n: [0, 1, 0], as: [1, 0, 0], t: 1, colour: '#5d6266', mesh: true, seeThrough: 0.35, kg: 0.1 });
  }
  b.end();
  k.mesh = [Math.round(w + 60), Math.round(h + 60)];
  b.article('insectMesh', Math.ceil((k.mesh[0] * k.mesh[1]) / 1e5) / 10, `one piece of ${k.mesh[0]} × ${k.mesh[1]} mm, glass fibre; trim it after it is in the groove`);
  b.article('screenSpline', Math.ceil((2 * (w + h)) / 1000 + 0.3), 'pressed over the mesh into the groove; buy the thickness that fits a groove of 4 mm with the mesh');
}

/** Plywood behind the lower part of the door: it also keeps the leaf square. */
function kickPanel({ b, p }, top, xi) {
  const x = Math.min(xi + 40, p.width / 2 - 8), z0 = 30, z1 = top - 25;
  b.sheet({ name: 'Lower panel', kind: 'plywood', thickness: 12, min: [-x, 0, z0], max: [x, 12, z1], visible: 'front', remark: 'glued and screwed on from behind; seal the edges well' });
  const n = Math.max(3, Math.ceil((2 * x) / 200)), m = Math.max(2, Math.ceil((z1 - z0) / 180)), put = (u, z) => b.screw({ pos: [u, 12, z], dir: [0, -1, 0], through: 12, receive: 34, insertion: 18, type: 'woodScrew', label: 'lower panel–door frame (from behind, + glue)' });
  for (let i = 0; i < n; i++) for (const z of [z0 + 18, z1 - 18]) put(-x + 20 + (i * (2 * x - 40)) / (n - 1), z);
  for (const s of [-1, 1]) for (let i = 1; i < m; i++) put(s * (x - 20), z0 + 18 + (i * (z1 - z0 - 36)) / m);
  b.glue(4);
}

/** Spring hinges, handles on both sides and a brush at the bottom. */
function fittings({ b, p, t, J, X, z1 }, grip) {
  const s = p.hinge === 'left' ? -1 : 1, x = s * (X + PLAY / 2);
  for (const z of [180, Math.round(z1 * 0.52), z1 - 180]) b.hardware({ id: 'springHinge100', pos: [x, -t, z], n: [0, -1, 0], as: [0, 0, 1], hingeAxis: [0, 0, 1], size: [100, 70, 3], label: 'spring hinge 100', explanation: 'on the front, one leaf on the outer frame, the other on the door' });
  for (const [y, n] of [[-t, -1], [0, 1]]) b.hardware({ id: 'pullHandle', pos: [-s * (X - J / 2 - 8), y, grip], n: [0, n, 0], as: [0, 0, 1], size: [160, 22, 4], label: 'handle', explanation: 'one on each side of the door' });
  b.article('brushStrip', Math.ceil(p.width / 1000), 'under the bottom rail, against the threshold');
  b.bending({ name: 'Middle rail (child of 30 kg leaning on it)', L: 2 * (X - J), t, w: J, P: 300 });
}

/** Sizes, info and the steps both have in common. */
function info(k, kind) {
  const { p, b, X, z0, z1, zb, xo, zTop, t, mesh } = k;
  b.size('front', [-xo, 0, zTop], [xo, 0, zTop], 'h', 'upper', 1);
  b.size('front', [-X, 0, z1], [X, 0, z1], 'h', 'upper', 0);
  b.size('front', [-xo, 0, zb], [-xo, 0, zTop], 'v', 'left', 1);
  b.size('front', [-X, 0, z0], [-X, 0, z1], 'v', 'left', 0);
  b.infoLine('Outside dimension (W × H × thickness)', `${Math.round(2 * xo)} × ${Math.round(zTop - zb)} × ${t} mm`);
  b.infoLine(kind === 'door' ? 'Door leaf' : 'Screen leaf', `${Math.round(2 * X)} × ${Math.round(z1 - z0)} mm, ${LAP} mm over the edge of the opening of ${p.width} × ${p.height} mm`);
  b.message('info', 'Mesh of 1.2 to 1.4 mm stops mosquitoes and wasps; biting midges (knott) need a finer one of 0.6 mm, which lets less air through. With cats, buy strong pet mesh.');
  b.step(`Check the opening: ${p.width} × ${p.height} mm, and both diagonals. Cut stiles and rails to length (cut-list).`);
  b.step(`Drill two dowel holes in every rail end and in the stiles: in the leaf with their middle ${(t - GROOVE.h) / 2} mm from the front, clear of the groove that comes in the rear. Glue outer frame and leaf on a flat table and check the diagonals: a skewed leaf jams.`);
  b.step(`Mill the groove of ${GROOVE.b} × ${GROOVE.h} mm in the rear of the glued leaf with a router, ${GROOVE.edge} mm from the inner edge, all round without a break, so the cord runs on through the corners. Guide the router along the outer edge: ${k.J - GROOVE.edge - GROOVE.b} mm to the groove${kind === 'door' ? '; on the rail above the panel along a clamped batten' : ''}.`);
  if (kind === 'door') b.step('Glue and screw the lower panel on from behind: it holds the door square.');
  b.step(`Paint everything before the mesh goes in. Lay the mesh (${mesh[0]} × ${mesh[1]} mm) over the rear and press the rubber cord into the groove with a spline roller, first a long side, then the opposite one. Do not pull hard, or the stiles bend inwards. Cut off what sticks out.`);
  b.step('Screw the outer frame on the frame of the house, level and with equal overlap. Pre-drill; fill the screw heads and touch up the paint.');
}

export const designs = [windowScreen, screenDoor];
