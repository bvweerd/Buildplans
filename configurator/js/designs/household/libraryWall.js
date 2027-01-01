// Library wall: the solid carcass of the bookcase (cabinet.js) over a whole wall, with cupboards below as an option and a rolling
// ladder. The bays are never wider than the distance between two brackets of the ladder rail may be, so every bracket is screwed into
// the front of an upright or a partition: 45 mm of solid timber. Rail, hooks with rollers and floor wheels are a bought set.
import { axes, cornerCleat } from '../../blocks/basis.js';
import { finishParameter, number } from '../../blocks/parameters.js';
import { roundShape } from '../../blocks/roundShape.js';
import { norm, rad, volume } from '../../core/geo.js';
import { buildSolid, solidDoors, solidStrengthAndInfo } from '../cabinet.js';

const BOOKS = 0.3;                                          // N/mm: 30 kg of books per metre of shelf, 300 deep
const RAIL_SPAN = 810;                                     // brackets of a ladder rail at most this far apart
const STEP = { t: 45, d: 95, gap: 260, clear: 390 }, STILE = { t: 45, w: 70 };
const OFF = 65, R = 15, REAR = 30;                         // rail axis in front of the shelves; its radius; rear of the stiles in front of the axis
const METAL = '#2f3133', KG = 150;

export default {
  id: 'libraryWall', name: 'Library wall with a rolling ladder', sv: 'Bokvägg med rullande biblioteksstege', category: 'Living room', outside: false,
  description: 'A wall of solid bookshelves up to the ceiling, with a ladder that rolls along a steel rail and cupboards below.',
  parameters: [
    number('width', 'Width', 1400, 4200, 2700, { step: 50 }),
    number('height', 'Height', 2000, 2700, 2400, { step: 10, hint: 'at least 60 mm below the ceiling: the ladder reaches a little above the top' }),
    number('depth', 'Depth', 220, 350, 280, { step: 10, hint: '220 mm for paperbacks, 280 mm for most books, 350 mm for art books' }),
    number('bay', 'Widest bay', 450, 750, 650, { group: 'Layout', step: 25, hint: 'the design makes all bays equally wide; wider sags sooner' }),
    { id: 'rows', label: 'Rows of books above each other', group: 'Layout', type: 'number', min: 3, max: 8, step: 1, defaultValue: 5, hint: 'above the cupboards' },
    { id: 'cupboards', label: 'Cupboards below', group: 'Layout', type: 'tick', defaultValue: true },
    number('cupboardHeight', 'Height of the cupboards', 550, 900, 750, { group: 'Layout', isVisible: (p) => p.cupboards }),
    { id: 'ladder', label: 'Rolling ladder', group: 'Layout', type: 'tick', defaultValue: true },
    number('slope', 'Slope of the ladder', 70, 76, 74, { group: 'Layout', unit: '°', step: 1, hint: 'from the floor; steeper takes less floor, flatter climbs more easily', isVisible: (p) => p.ladder }),
    { id: 'shelf', label: 'Shelves', group: 'Material', type: 'choice', defaultValue: '21x118', options: [{ value: '21x118', label: '21 × 118 mm' }, { value: '21x95', label: '21 × 95 mm' }] },
    { id: 'glued', label: 'Glue shelves', group: 'Material', type: 'tick', defaultValue: false, hint: 'from: loose boards with 3 mm gap' },
    finishParameter('furnitureOil'),
  ],
  groups: () => ['structural', 'planed'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const X = p.width / 2 - 30, k = Math.max(2, Math.ceil((2 * X - 45) / (p.bay + 45)));       // 30: side boards and the overhang of the top
    const floor = 139 + 21, rail = 69, zc = p.cupboards ? p.cupboardHeight - 21 : floor;       // underside of the first book shelf, or top of the bottom
    let n = p.rows;
    const from = p.cupboards ? p.cupboardHeight : floor, room = p.height - 21 - from - rail, clear = (m) => (room - (m - 1) * 21) / m;
    while (n > 3 && clear(n) < 200) n--;
    if (n < p.rows) b.adjusted(`${p.rows} → ${n} rows of books: at least 200 mm is needed between two shelves.`);
    const hr = clear(n);
    const above = Array.from({ length: n - 1 }, (_, i) => from + (i + 1) * hr + i * 21), low = p.cupboards ? [(floor + zc) / 2 - 10, zc] : [];
    buildSolid({ ...p, width: 2 * X, columns: k, rows: n + low.length, upright: '45x45', connection: 'cleats', doors: false, sidePanel: 'closed', backWall: true, underside: 'plinth' }, b, {
      loadPerM: BOOKS, loadName: 'books (30 kg/m)', recess: p.cupboards ? 21 : 0, levels: () => [...low, ...above], anchors: k + 1,
      // halfway, just under the underside of a book shelf and its battens
      backFirst: () => { const z = above[Math.floor((n - 2) / 2)]; return z - 43 - 40; },
      fronts: (c) => { if (p.cupboards) cupboards(c, zc, low); },
      finish: (c) => {
        solidStrengthAndInfo({ ...c, hr });
        if (p.ladder) ladder(c, p);
        texts(c, p, { hr, n });
      },
    });
  },
};

/** Front rail under the first book shelf and the doors below it; the shelves lie 21 mm back to leave room for the door ledges. */
function cupboards(c, zc, low) {
  const { b, A, k, xL, cw, yv, tp } = c, top = zc + tp;
  for (let j = 0; j < k; j++) {
    const a = xL(j), e = a + cw;
    b.begin('Cupboard rail', 'in front of the shelf, held by a corner cleat behind it');
    A.block('Cupboard rail', '21x69', [a, yv, top - 69], [e, yv + 21, top], { visible: 'front', remark: 'flush with the top of the shelf' });
    const cleat = cornerCleat(A, { name: 'Rail cleat', u0: a + 24, u1: e - 24, v: yv + 21, side: 1, z: zc, outside: false, receive: 21, label: 'rail cleat–cupboard rail (from behind, + glue)' });
    const m = Math.max(2, Math.ceil(cw / 300));
    for (let i = 0; i < m; i++) cleat.lower(a + 60 + (i * (cw - 120)) / (m - 1), { receive: tp, label: 'rail cleat–shelf (from below)' });
    b.end();
  }
  solidDoors({ ...c, pairs: cw > 480, zTop: top - 19, levels: () => low.slice(0, 1) });
}

/** Rail on the fronts of uprights and partitions, and the ladder that hangs on it with two rollers and stands on two wheels. */
function ladder(c, p) {
  const { b, X, k, xL, cw, yv, zTop, D } = c, yR = yv - OFF, zR = zTop - 35, a = rad(90 - p.slope), ta = Math.tan(a);
  const xs = [-X + 22.5, ...Array.from({ length: k - 1 }, (_, j) => xL(j + 1) - 22.5), X - 22.5];
  const set = (id, label, pos, n, as, size) => b.hardware({ id, pos, n, as, size, colour: METAL, label });
  for (const x of xs) {
    set('ladderBracket', 'bracket of the ladder rail', [x, yv, zR], [0, -1, 0], [0, 0, 1], [60, 36, 5]);
    roundShape(b, 'Rail bracket', [x, yR + 5, zR], 1, 8, OFF - 10, METAL);
  }
  roundShape(b, 'Rail of the ladder', [-X, yR, zR], 0, R, 2 * X, '#55595d');
  for (const s of [-1, 1]) roundShape(b, 'End stop', [s > 0 ? X - 8 : -X, yR, zR], 0, R + 9, 8, METAL);
  b.article('ladderRail', Math.ceil((2 * X) / 1000), 'as long as the wall; steel, no curtain rod');
  // ---- the ladder: rear of the stiles yS(z), foot in front ----
  b.newUnit();
  b.begin('Ladder', 'two stiles with housed treads, glued and screwed from outside, heads under wooden plugs');
  const wh = STILE.w / Math.cos(a), yS = (z) => yR - REAR - (zR - z) * ta, z0 = 25, z1 = zR + 45, xi = STEP.clear / 2, xm = xs[0] / 2;
  for (const s of [-1, 1]) {
    const x0 = xm + (s > 0 ? xi : -xi - STILE.t);
    b.part({ name: 'Ladder stile', section: '45x70', poly: [[x0, yS(z0) - wh, z0], [x0, yS(z0), z0], [x0, yS(z1), z1], [x0, yS(z1) - wh, z1]], n: [1, 0, 0], as: norm([0, ta, 1]), length: (z1 - z0) / Math.cos(a) + STILE.w * ta, angleA: 90 - p.slope, angleB: 90 - p.slope, remark: 'straight-grained, no knot in the front or rear edge larger than 15 mm; round over the edges 4 mm' });
  }
  const n = Math.floor((zR - 330) / STEP.gap), first = 290;
  for (let i = 0; i < n; i++) {
    const z = first + i * STEP.gap, ym = yS(z - STEP.t / 2) - wh / 2;
    const t = b.block({ name: 'Ladder tread', section: '45x95', visible: 'upper', min: [xm - xi, ym - STEP.d / 2, z - STEP.t], max: [xm + xi, ym + STEP.d / 2, z], remark: '20 mm longer: 10 mm in a groove in each stile; rout two grip grooves in the top' });
    t.length += 20;
    for (const s of [-1, 1]) {
      for (const dy of [-16, 16]) b.screw({ pos: [xm + s * (xi + STILE.t), ym + dy, z - STEP.t / 2], dir: [-s, 0, 0], through: STILE.t, receive: STEP.clear, insertion: 55, type: 'structuralScrew5', label: 'stile–tread (+ glue, head under a plug Ø10)' });
      b.glueSeamLine([xm + s * xi, ym - 25, z - STEP.t / 2], [xm + s * xi, ym + 25, z - STEP.t / 2]);
    }
  }
  b.glue(2 * n);
  for (const s of [-1, 1]) {
    const xo = xm + s * (xi + STILE.t);
    set('ladderHook', 'hook with roller', [xm + s * (xi + STILE.t / 2), yS(zR), zR], norm([0, 1, -ta]), norm([0, ta, 1]), [70, 36, 5]);
    roundShape(b, 'Hook roller', [xm + s * (xi + STILE.t / 2) - 9, yR, zR + R + 13], 0, 13, 18, '#8b8f93');
    set('ladderWheel', 'floor wheel with brake', [xo, yS(80) - wh / 2, 80], [s, 0, 0], norm([0, ta, 1]), [90, 36, 5]);
    roundShape(b, 'Floor wheel', [s > 0 ? xo + 5 : xo - 27, yS(38) - wh / 2, 38], 0, 38, 22, '#26282a');
  }
  b.end();
  const foot = yv - (yS(0) - wh), L = (z1 - z0) / Math.cos(a), bays = cw + 45;
  b.bending({ name: 'Ladder tread (150 kg)', L: STEP.clear, t: STEP.t, w: STEP.d, P: 10 * KG });
  b.bending({ name: 'Ladder stiles (150 kg halfway)', L, t: STILE.w, w: STILE.t, n: 2, P: 10 * KG * Math.sin(a) });
  if (bays > RAIL_SPAN) b.message('error', `The brackets of the ladder rail would be ${Math.round(bays)} mm apart; at most ${RAIL_SPAN} mm.`);
  const pull = 10 * KG * ta;                                // horizontal force at the rail with somebody on the top treads
  b.infoLine('Ladder', `${n} treads every ${STEP.gap} mm, ${STEP.clear + 2 * STILE.t} mm wide, for ${KG} kg; its foot stands ${Math.round(foot)} mm in front of the shelves`);
  b.infoLine('Ladder rail', `${Math.round(2 * X)} mm long, axis ${Math.round(zR)} mm above the floor and ${OFF} mm in front of the shelves; ${xs.length} brackets, ${Math.round(bays)} mm apart`);
  b.infoLine('Pull on the wall', `at most ${Math.round((pull * zR) / (p.height - 40) / 10) * 10} N from the ladder, spread over ${k + 1} anchors`);
  b.message('warning', 'The ladder rolls: use floor wheels with a spring brake that grips when somebody climbs, and end stops on the rail. With wheels without a brake somebody falls. Read the load on the set: at least 150 kg.');
  b.message('info', `Stand no higher than the third tread from the top, face the ladder, and get down before you roll it. Keep ${Math.round(foot / 100) * 100 + 600} mm of floor free in front of the shelves; on a rug the wheels do not roll.`);
  b.size('side', [0, yS(0) - wh, 0], [0, yv, 0], 'h', 'lower', 0);
  b.size('side', [0, D / 2, 0], [0, D / 2, zR], 'v', 'right', 0);
}

function texts(c, p, { hr, n }) {
  const { b, k, cw } = c;
  b.infoLine('Books', `${n} rows of ${Math.round(hr)} mm high, ${((n * k * cw) / 1000).toFixed(1)} m of shelf: ± ${Math.round((n * k * cw) / 28 / 10) * 10} books, ± ${Math.round((n * k * cw * BOOKS) / 100) * 10} kg`);
  b.message('info', `Full it weighs about ${Math.round((n * k * cw * BOOKS) / 1000 + 1) * 100} kg on ${((p.width * p.depth) / 1e6).toFixed(1)} m²: on a timber floor put it across the joists or along a bearing wall.`);
  if (p.cupboards && p.ladder) b.message('info', 'Roll the ladder to another bay before you open a cupboard door.');
  // the carcass alone, as it is stood up: everything but shelves, doors and ladder
  const own = b.parts.filter((q) => !/^(Shelf|Door|Ladder|Cupboard|Rail cleat)/.test(q.name) && !(q.name === 'Support batten' && q._bb?.[2]?.[1] < c.zTop - 50)).reduce((t, q) => t + volume(q) * 1e-9 * b.cat.density(q.group), 0);
  const up = Math.hypot(p.height, c.yTa - (c.yv - c.ov)), people = Math.max(2, Math.ceil(own / 2 / 25));
  b.infoLine('Standing it up', `the empty carcass weighs ± ${Math.round(own)} kg: ${people} people tilt it up; needs ${Math.ceil(up / 10) * 10} mm of room height`);
  b.step(`Build the carcass lying down in the room, close to its wall, and stand it up with ${people} people before the shelves, doors and ladder go in: it turns on its lower edge and needs ${Math.ceil(up / 10) * 10} mm of height. Push it against the wall, level the plinth with thin slips and screw it to the wall at once.`);
  if (p.cupboards) b.step('Screw a corner cleat behind every cupboard rail, glue the rail against the front of the shelf and screw it on from below. Hang the doors under it.');
  if (!p.ladder) return;
  b.step('Ladder: clamp the two stiles together and mark the treads on both at once. Rout or saw the grooves 10 mm deep at the angle of the ladder, glue the treads in, drill, screw and plug the holes.');
  b.step('Screw the brackets of the rail into the middle of the uprights and partitions with the longest screws the set allows, at least 50 mm in the timber; pre-drill. Hang the rail level.');
  b.step('Hang the ladder on the rail and set the floor wheels so both touch and the brake grips under a weight of 20 kg. Roll it from end to end, then climb it with somebody beside you.');
}
