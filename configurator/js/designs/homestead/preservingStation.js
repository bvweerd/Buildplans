// Preserving station for outdoors: a low bay of concrete slabs for a gas burner with a large kettle, so a pan of 45 kg stands low and
// its rim is at elbow height, bolted to a worktop where the jars are filled and cool, with shelves and hooks.
import { axes } from '../../blocks/basis.js';
import { LEG, legFrame, RAIL } from '../../blocks/legFrame.js';
import { WOOD_OUTSIDE, finishParameter, fixMatParameter, number, speciesParameter } from '../../blocks/parameters.js';
import { boxShape, roundShape } from '../../blocks/roundShape.js';
import { workTable } from '../../blocks/workTable.js';

const Y = 300, BAY = 400, SLAB = 50, VB = Y - BAY;          // half the depth of the worktop; half the heat bay; slabs; centre of the bay
const FIRST = 420, STEP = 330, HOOK = 250;                 // shelves and hook rail above the worktop
const ENAMEL = '#3f5f8a', STEEL = '#b9bec3', BURNER = '#34373a';
const PANS = {
  kettle: { label: 'preserving kettle of 29 litres', r: 180, h: 330, kg: 45, colour: ENAMEL },
  juicer: { label: 'steam juicer of 8 to 15 litres', r: 150, h: 450, kg: 20, colour: STEEL },
};

export default {
  id: 'preservingStation', name: 'Preserving station with a gas burner', sv: 'Konserveringsbänk med gasbrännare', category: 'Kitchen garden', outside: true,
  description: 'Keeps the steam and heat of harvest time out of the kitchen: a large kettle or steam juicer stands low on concrete slabs, so you do not lift boiling jars high, next to a slatted worktop to fill and cool them, with shelves and hooks.',
  parameters: [
    number('length', 'Length of the worktop', 900, 1600, 1200), number('height', 'Height of the worktop', 850, 950, 900),
    number('bay', 'Height of the burner slabs', 300, 450, 350, { hint: 'burner 150 mm + kettle 330 mm: the rim comes at elbow height or just below' }),
    { id: 'pan', label: 'Pan on the burner', group: 'Layout', type: 'choice', defaultValue: 'kettle', options: Object.entries(PANS).map(([value, k]) => ({ value, label: k.label })), hint: 'not in the shopping list: many people have one' },
    { id: 'shelves', label: 'Jar shelves above the worktop', group: 'Layout', type: 'number', min: 0, max: 2, step: 1, defaultValue: 1 },
    speciesParameter(WOOD_OUTSIDE, 'spruce'), fixMatParameter('hotDipGalvanised'), finishParameter('none'),
  ],
  groups: (p) => WOOD_OUTSIDE[p.material].groups,
  build(p, b) {
    const X = p.length / 2, H = p.height, zb = p.bay - SLAB, shelf = zb - 20, A = axes(b), pan = PANS[p.pan] ?? PANS.kettle, ub = -X - BAY;
    const groups = WOOD_OUTSIDE[p.material].groups;
    workTable(b, { X, Y, H, topGroups: groups, gap: 6, glued: false, over: 0, shelf, name: 'Worktop', outside: true, remark: 'stand the foot on a slab' });
    heatBay(b, axes(b, { o: [ub, VB, 0] }), { zb });
    for (const v of [-110, 110]) b.bolt({ pos: [-X - RAIL, v, shelf - 35], dir: [1, 0, 0], clamp: 2 * RAIL, d: 10, label: 'heat bay–worktop frame' });
    shield(b, A, { X, zt: H - 45, H, zb });
    const top = p.shelves ? rack(b, A, { X, H, shelf, n: p.shelves, zt: H - 45 }) : H;
    burner(b, { ub, z: p.bay, pan });
    b.bending({ name: 'Slab bearer (kettle, burner and someone who leans on it)', L: 2 * BAY - 2 * RAIL, t: 95, w: 45, P: 900 });
    if (p.shelves) b.bending({ name: 'Jar shelf (full jars)', L: 2 * (X - 190), t: 45, w: 145, P: 300 });
    b.tilt({ name: 'pulling at the kettle', P: 200, armLoad: p.bay + 480, armWeight: Y });
    const rim = p.bay + 150 + pan.h;
    b.infoLine('Outside dimension (W × D × H)', `${2 * X + 2 * BAY + 28} × ${Y - VB + BAY + 28 + (p.shelves ? 95 : 0)} × ${Math.round(top)} mm`);
    b.infoLine('Rim of the pan', `± ${rim} mm above the ground`);
    b.infoLine('Weight of the full pan', `± ${pan.kg} kg`);
    texts(b, rim, pan);
    b.size('front', [-X - 2 * BAY, 0, 0], [-X, 0, 0], 'h', 'lower', 0);
    b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
    b.size('front', [X, 0, 0], [X, 0, H], 'v', 'right', 0);
    b.size('front', [-X - 2 * BAY, 0, 0], [-X - 2 * BAY, 0, p.bay], 'v', 'left', 0);
    b.size('side', [0, -Y, 0], [0, Y, 0], 'h', 'lower', 0);
  },
};

function texts(b, rim, pan) {
  if (rim > 1000) b.message('warning', `The rim of the pan is ${rim} mm high: you lift jars with boiling water above your elbows. Choose lower slabs.`);
  b.message('info', 'Only for outdoors: a gas burner in a shed or a closed tent fills it with carbon monoxide. Stay at least 1 m away from walls, eaves and cloth, and out of the wind.');
  b.message('info', 'Use a burner with a wide foot, a flame failure device and a regulator of 30 mbar. Stand the gas bottle upright at least 0.5 m from the burner, beside the bay and never under it, and brush the hose with soapy water to look for leaks.');
  b.message('info', `The pan is not in the shopping list (${pan === PANS.kettle ? 'kettle with a tap ± 900–1500 kr' : 'steam juicer from ± 600 kr'}). Never carry a full pan: let it cool, or empty it through its tap into a bucket.`);
  b.message('info', 'Keep children and dogs 2 m away while it boils. Keep a fire blanket within reach, and never pour water on burning fat.');
  b.message('info', 'Boil only acid foods such as fruit, juice and pickles in a water bath. Beans, meat and other vegetables need a pressure canner at 116 °C because of botulism.');
  b.message('info', 'Set hot jars on the wood or on a dry cloth, never on cold stone or steel: they crack. Rinse water runs between the boards, so put the station on gravel or grass beside a level row of slabs.');
  b.step('Build the worktop frame and the heat bay as two frames and bolt them together on a level spot.');
  b.step('Lay the four slabs dry on the bay, tight against each other and against the laths round the edge.');
  b.step('Screw the heat shield on with a 10 mm stack of washers behind every screw, so air runs behind it.');
  b.step('Bolt the rear uprights and the arms on, then the shelf, the lath behind it and the hook rail.');
  b.step('Test with water: boil a full kettle once and feel the wood beside it. It may get warm, not hot.');
}

/** Low square frame with one bearer in the middle and four concrete slabs on it. */
function heatBay(b, A, { zb }) {
  const i = BAY - RAIL;
  b.begin('Heat bay', 'low frame bolted at the corners; the slabs lie loose on it, laths round them');
  legFrame(A, { X: BAY, Y: BAY, top: zb, rails: [{ name: 'Bay', z: zb - 95, h: 95 }], remark: 'stand the foot on a slab' });
  A.block('Slab bearer', '45x95', [-22.5, -i, zb - 95], [22.5, i, zb]);
  for (const d of [-1, 1]) for (const dz of [25, 70]) A.screw([0, d * BAY, zb - dz], [0, -d, 0], { through: RAIL, receive: 2 * i, insertion: 55, type: 'structuralScrew5', label: 'bay rail–slab bearer' });
  const lath = (/** @type {number[]} */ a, /** @type {number[]} */ c, /** @type {number[][]} */ at, /** @type {number[]} */ dir) => {
    A.block('Slab lath', '28x45', a, c, { remark: 'stands 20 mm above the frame and keeps the slabs in place' });
    for (const q of at) A.screw(q, dir, { through: 28, receive: RAIL, insertion: 30, type: 'deckScrew', label: 'slab lath–bay rail' });
  };
  const us = [-370, -130, 130, 370], z = zb - 12;
  for (const d of [-1, 1]) lath([-BAY - 28, d * BAY, zb - 25], [BAY, d * (BAY + 28), zb + 20], us.map((u) => [u, d * (BAY + 28), z]), [0, -d, 0]);
  lath([-BAY - 28, -BAY, zb - 25], [-BAY, BAY, zb + 20], us.map((v) => [-BAY - 28, v * 0.9, z]), [1, 0, 0]);
  b.end();
  for (const e of [-1, 1]) for (const d of [-1, 1]) {
    const a = A.p(e < 0 ? -BAY + 1 : 1, d < 0 ? -BAY + 1 : 1, zb);
    boxShape(b, 'Concrete slab', a, [a[0] + 398, a[1] + 398, zb + SLAB], '#a9a7a2', { kg: 17.5 });
  }
  b.article('pavingSlab', 4, 'loose on the heat bay');
  b.article('pavingSlab300', 8, 'under the legs of the worktop and of the heat bay, level on 50 mm of sand');
}

/** Aluminium sheet on the end of the worktop, clear of the wood, against the heat of the burner. */
function shield(b, A, { X, zt, H, zb }) {
  const z0 = zb + SLAB + 10, yo = Y - RAIL;
  b.begin('Heat shield', 'two fillers on the legs carry an aluminium sheet');
  for (const d of [-1, 1]) {
    A.block('Shield filler', '45x45', [-X, d * yo, z0], [-X + RAIL, d * (yo - 45), zt - 95]);
    for (const f of [0.12, 0.5, 0.88]) A.screw([-X, d * (yo - 22.5), z0 + f * (zt - 95 - z0)], [1, 0, 0], { through: RAIL, receive: LEG, insertion: 45, type: 'structuralScrew5', label: 'filler–leg (behind the sheet)' });
  }
  b.end();
  b.cladding({ name: 'Heat shield', poly: [[-X - 10, -yo, z0 + 5], [-X - 10, yo, z0 + 5], [-X - 10, yo, H], [-X - 10, -yo, H]], n: [-1, 0, 0], as: [0, 1, 0], t: 1, colour: '#cfd3d6', kg: 0.7 });
  b.article('aluSheet1', 0.3, `heat shield ${2 * yo} × ${Math.round(H - z0 - 5)} mm`);
  b.article('standoffScrew', 6, 'heat shield on the two fillers, with 10 mm of air behind the sheet');
}

/** Two uprights behind the worktop, arms bolted beside them, a board per shelf and a rail with hooks under the lowest one. */
function rack(b, A, { X, H, shelf, n, zt }) {
  const uo = X - 190, top = H + FIRST + (n - 1) * STEP + 155, v1 = Y + 95;
  b.begin('Jar rack', 'uprights bolted to the rear rails, arms bolted beside them');
  for (const s of [-1, 1]) {
    A.block('Rack upright', '45x95', [s * uo - 22.5, Y, shelf - 100], [s * uo + 22.5, v1, top], { chamfer: { direction: [0, 0, 1], size: 20 } });
    for (const z of [shelf - 35, zt - 70]) b.bolt({ pos: A.p(s * uo, v1, z), dir: [0, -1, 0], clamp: 140, d: 8, label: 'rack upright–rear rail' });
  }
  for (let i = 0; i < n; i++) {
    const z = H + FIRST + i * STEP;
    for (const s of [-1, 1]) {
      const u = s * uo - s * 22.5;
      A.block('Shelf arm', '45x70', [u, Y - 165, z - 70], [u - s * 45, v1, z], { chamfer: { direction: [0, -1, 0], size: 30 } });
      for (const e of [-15, 15]) b.bolt({ pos: A.p(s * (uo + 22.5), Y + 47.5 + e, z - 35), dir: [-s, 0, 0], clamp: 90, d: 8, label: 'rack upright–shelf arm' });
      for (const v of [Y - 128, Y - 55]) A.screw([u - s * 22.5, v, z - 70], [0, 0, 1], { through: 70, receive: 45, insertion: 30, type: 'structuralScrew5', label: 'shelf arm–jar shelf (from below)' });
    }
    A.block('Jar shelf', '45x145', [-X, Y - 28 - 145, z], [X, Y - 28, z + 45], { visible: 'upper' });
    crossLath(A, 'Jar rail', uo, z + 70, 'jar rail–upright');
  }
  crossLath(A, 'Hook rail', uo, H + HOOK, 'hook rail–upright');
  b.end();
  const c = Math.floor((2 * uo) / 180);
  for (let i = 0; i < c; i++) b.hardware({ id: 'toolHook', pos: A.p(-uo + (i + 0.5) * ((2 * uo) / c), Y - 28, H + HOOK + 35), n: [0, -1, 0], as: [0, 0, 1], size: [50, 20, 30], label: 'hook', explanation: 'for jar tongs, funnel, ladle and cloths' });
  for (const [i, u] of [-X + 90, -X + 200, -X + 310, X - 310, X - 200, X - 90].entries()) jar(b, [u, Y - 100, H + FIRST + 45], i % 2 ? '#b8452f' : '#d08a2e');
  return top;
}

function crossLath(A, name, uo, z, label) {
  A.block(name, '28x70', [-uo - 60, Y - 28, z], [uo + 60, Y, z + 70]);
  for (const s of [-1, 1]) for (const [du, dz] of [[-8, 18], [8, 52]]) A.screw([s * uo + du, Y - 28, z + dz], [0, 1, 0], { through: 28, receive: 95, insertion: 42, type: 'deckScrew', label });
}

function burner(b, { ub, z, pan }) {
  b.article('potBurner', 1, 'in the middle of the slabs');
  for (const x of [-1, 1]) for (const y of [-1, 1]) boxShape(b, 'Gas burner', [ub + x * 150 - 15, VB + y * 150 - 15, z], [ub + x * 150 + 15, VB + y * 150 + 15, z + 130], BURNER);
  boxShape(b, 'Gas burner', [ub - 175, VB - 175, z + 130], [ub + 175, VB + 175, z + 150], BURNER, { kg: 6 });
  roundShape(b, 'Gas burner', [ub, VB, z + 70], 2, 70, 40, BURNER);
  roundShape(b, 'Pan', [ub, VB, z + 150], 2, pan.r, pan.h, pan.colour);
  roundShape(b, 'Pan lid', [ub, VB, z + 150 + pan.h], 2, pan.r + 5, 15, STEEL);
  roundShape(b, 'Pan tap', [ub, VB - pan.r - 50, z + 190], 1, 10, 50, STEEL);
}

function jar(b, [x, y, z], colour) {
  roundShape(b, 'Preserving jar', [x, y, z], 2, 45, 150, colour, { seeThrough: 0.7 });
  roundShape(b, 'Jar lid', [x, y, z + 150], 2, 42, 14, STEEL);
}
