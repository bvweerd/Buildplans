// Seed drill for four rows of grain, pushed by hand. One wheel is fixed to the axle and turns a wooden roller with cells in the
// bottom of the hopper; every cell carries a pinch of seed over to a tube behind which a coulter opens the soil. Sowing rate =
// number of cells. Formulas and sources: docs/homestead-machines.md.
import { liftLid } from '../../blocks/boardBox.js';
import { axes, distribution } from '../../blocks/basis.js';
import { cartAxle, cartWheels, WHEEL_R } from '../../blocks/cartWheels.js';
import { WOOD_OUTSIDE, finishParameter, fixMatParameter, number, speciesParameter } from '../../blocks/parameters.js';
import { roundShape } from '../../blocks/roundShape.js';
import { crossPiece, walkingFrame } from '../../blocks/walkingFrame.js';

const T = 21, YI = 250, YB = YI + T, D = 20, TOOL = -475, RR = 35, BED = RR + 1.5, HOP = 190, BAR = 760, XE = 150, STEEL = '#5b646b';
/** Seed: bulk density (kg/l), cell diameter and depth (mm), rates (kg/ha). */
const SEED = { grain: { rho: 0.78, d: 10, h: 4, hint: 180 }, peas: { rho: 0.8, d: 14, h: 6, hint: 220 } };

/** Cells round the roller for one row: seed per turn of the wheel ÷ what one cell holds. */
export function cells(seed, rate, spacing) {
  const s = SEED[seed], perTurn = (rate / 10) * (spacing / 1000) * (2 * Math.PI * WHEEL_R / 1000);      // g
  const cell = ((Math.PI / 4) * s.d * s.d * s.h * s.rho) / 1000;                                          // g
  return { n: Math.max(2, Math.round(perTurn / cell)), cell, perTurn };
}

export default {
  id: 'seedDrill', name: 'Seed drill for four rows', sv: 'Såmaskin för fyra rader', category: 'Kitchen garden', outside: true,
  description: 'Sows grain, peas or beans in straight rows at an even depth: the wheel turns a wooden roller with cells under the hopper, tubes lead the seed behind the coulters and a chain closes the soil.',
  parameters: [
    { id: 'rows', label: 'Rows', group: 'Layout', type: 'choice', defaultValue: '4', options: [{ value: '4', label: '4 rows, 125 mm apart (grain)' }, { value: '3', label: '3 rows, 167 mm apart' }, { value: '2', label: '2 rows, 250 mm apart (peas, beans)' }] },
    { id: 'seed', label: 'Seed', group: 'Layout', type: 'choice', defaultValue: 'grain', options: [{ value: 'grain', label: 'wheat, rye, barley, oats' }, { value: 'peas', label: 'peas and small beans' }] },
    { id: 'rate', label: 'Sowing rate', group: 'Layout', type: 'number', unit: 'kg/ha', min: 100, max: 260, step: 10, defaultValue: 180, hint: 'spring wheat 180–220, rye 150–180, peas 200–250' },
    number('grip', 'Height of the crossbar', 850, 1100, 950, { hint: 'just below your elbow' }),
    speciesParameter(WOOD_OUTSIDE, 'spruce'), fixMatParameter('hotDipGalvanised'), finishParameter('none'),
  ],
  groups: (p) => [...WOOD_OUTSIDE[p.material].groups, 'planed'],
  build(p, b) {
    const A = axes(b), n = Number(p.rows), pitch = 500 / n, ys = Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * pitch);
    b.begin('Frame', 'two beams with a cross piece, two handles and struts, bolted');
    const F = walkingFrame(b, { yb: YB, beam: '45x70', front: 190, tool: TOOL, from: -300, grip: p.grip, bar: BAR, d: D, hole: 28, holeLabel: 'bush Ø28 for the axle' });
    crossPiece(A, { name: 'Rear cross piece', size: '45x70', yb: YB, x: TOOL - 22.5, z: F.zb, depth: 70 });
    for (const e of [-1, 1]) b.hardware({ id: 'bush20', pos: [0, e * (YB + 45), WHEEL_R], n: [0, e, 0], as: [1, 0, 0], size: [40, 40, 4], label: 'plastic bush Ø20', explanation: 'with a collar, pressed into the beam' });
    b.end();
    const top = hopper(b, A, F, ys);
    const C = cells(p.seed, p.rate, pitch), S = SEED[p.seed];
    roller(b, ys, C.n);
    running(b, ys, F);
    const litres = ((2 * BED + 2 * (BED + HOP / 2)) / 2) * (HOP * 0.866) * 2 * YI / 1e6, kg = litres * S.rho * 0.8, real = (C.n * C.cell * 10) / ((pitch / 1000) * (2 * Math.PI * WHEEL_R / 1000));
    if (Math.abs(real / p.rate - 1) > 0.06) b.adjusted(`Sowing rate: with a whole number of cells it becomes ${Math.round(real)} kg/ha instead of ${p.rate} kg/ha.`);
    b.infoLine('Outside dimension (W × D × H)', `${Math.round(F.total + WHEEL_R)} × ${2 * (YB + 45 + 155)} × ${Math.max(p.grip + 30, Math.round(top))} mm`);
    b.infoLine('Cells in the roller', `${C.n} per row, Ø${S.d} × ${S.h} mm deep: ± ${Math.round(real)} kg/ha`);
    b.infoLine('Hopper', `± ${Math.round(litres)} litres, ${Math.round(kg)} kg: enough for ± ${Math.round((kg / real) * 10000 / 50) * 50} m²`);
    b.infoLine('Walking distance', '2 km per 1000 m²');
    b.message('info', 'Calibrate before you sow: lift the driven wheel, put a bag under every tube, turn the wheel 40 times (50 m) and weigh. All rows have to give the same. Too little: drill the cells deeper; too much: fill some with beeswax.');
    b.message('info', 'Sow in a fine, firm, level seedbed, grain 3–4 cm deep and peas 5 cm. The coulters do not cut through turf or stones: plough or rotavate and rake first.');
    b.message('info', 'Let one wheel run in the track of the pass before: then the rows stay the same distance apart. Lift the coulters out of the soil before you turn or pull back, or the tubes fill up.');
    b.message('info', 'Empty the hopper and brush the roller clean after use: seed that gets damp swells and locks it. Never use dressed seed in a hopper you fill by hand without gloves.');
    b.size('front', [-F.total, 0, 0], [WHEEL_R, 0, 0], 'h', 'lower', 0);
    b.size('front', [-F.total, 0, 0], [-F.total, 0, p.grip], 'v', 'left', 0);
    b.size('side', [0, ys[0], 0], [0, ys[1], 0], 'h', 'lower', 0);
    b.step('Drill the bush holes through both beams at once, press the bushes in, screw the rear cross piece between the beams and bolt on handles, struts and crossbar.');
    b.step('Turn or plane the roller round, drill the centre hole on a drill press and drill the cells with a depth stop, evenly round.');
    b.step('Screw the hopper ends against the beams and put the two roller beds between them; the roller lies between the beds with 1.5 mm of play. Glue the brush strips on the beds: they wipe the cells level.');
    b.step('Screw the seed board under the beds with a hole exactly under every ring of cells, and the sloping boards on top. Screw the coulters to the rear bed.');
    b.step('Push the axle through and pin the roller and the driven wheel to it; the other wheel turns freely. Then put on the tubes and the drag chain.');
    b.step('Calibrate it with the seed you are going to sow.');
  },
};

/** Ends, two beds beside the roller, sloping front and rear, the seed board below and a lid. */
function hopper(b, A, F, ys) {
  const ze = F.zt + HOP * 0.866 + 6;
  b.begin('Hopper', 'ends on the beams, two beds beside the roller and sloping boards');
  for (const e of [-1, 1]) {
    for (const q of distribution(F.zb, ze, 118, 0, 'equal')) {
      A.block('Hopper end', '21x118', [-XE, e * YB, q.a0], [XE, e * YI, q.a1], { rip: q.rip, ripCuts: q.rip ? 1 : 0, glued: true });
      if (q.a0 < F.zt - 40) for (const x of [-125, -100, 100, 125]) A.screw([x, e * YI, F.zb + (Math.abs(x) > 110 ? 20 : 50)], [0, e, 0], { through: T, receive: 45, insertion: 28, type: 'woodScrew', label: 'hopper end–beam (from inside)' });
    }
    b.glue(1);
    A.hole([0, e * YI, WHEEL_R], [0, e, 0], { d: 28, L: T, label: 'bush Ø28 for the axle' });
    // clamping laths hold the glued ends flat and close them at the top
    for (const x of [-XE, XE - 33]) {
      A.block('End lath', '21x33', [x, e * YB, F.zt + 2], [x + 33, e * (YB + T), ze]);
      for (const z of [F.zt + 40, F.zt + 75, ze - 60, ze - 25]) A.screw([x + 16.5, e * YI, z], [0, e, 0], { through: T, receive: T, insertion: 14, type: 'woodScrew', label: 'hopper end–lath (from inside)' });
    }
  }
  for (const s of [-1, 1]) {
    A.block('Roller bed', '45x70', [s * BED, -YI, F.zb], [s * (BED + 45), YI, F.zt], { remark: 'brush strip along the upper edge against the roller' });
    for (const e of [-1, 1]) for (const [dx, dz] of [[14, 20], [31, 50]]) A.screw([s * (BED + dx), e * (YB + 45), F.zb + dz], [0, -e, 0], { through: 45 + T, receive: 400, insertion: 50, type: 'structuralScrew5', label: 'beam–roller bed' });
    // sloping board at 60°, lower edge bevelled level on the bed
    const d = [s * 0.5, 0, 0.866], n = [s * 0.866, 0, -0.5], at = (k, y) => [s * BED + k * d[0], y, F.zt + k * d[2]], lead = d.map((v) => v * T * 0.577);
    for (const [i, [k0, k1]] of [[0, HOP / 2], [HOP / 2, HOP]].entries()) {
      b.part({ name: 'Sloping board', section: '21x95', poly: [at(k0, -YI), at(k1, -YI), at(k1, YI), at(k0, YI)], translate: i ? undefined : [lead, [0, 0, 0], [0, 0, 0], lead], n, as: [0, 1, 0], glued: true, remark: i ? undefined : 'bevel the lower edge 30°' });
      for (const e of [-1, 1]) for (const k of [k0 + 26, k1 - 22]) { const q = at(k, 0); b.screw({ pos: [q[0] + n[0] * T / 2, e * YB, q[2] + n[2] * T / 2], dir: [0, -e, 0], through: T, receive: 2 * YI, insertion: 34, type: 'woodScrew', label: 'hopper end–sloping board' }); }
    }
    b.glue(2);
  }
  A.block('Seed board', '21x118', [-59, -YI, F.zb - T], [59, YI, F.zb], { remark: 'holes Ø32 under the cells, widened above to a funnel; hollow out 5 mm under the roller' });
  for (const y of ys) A.hole([0, y, F.zb], [0, 0, -1], { d: 32, L: T, label: 'seed tube Ø32' });
  for (const s of [-1, 1]) for (const y of [-YI + 25, -85, 85, YI - 25].map((v) => (ys.some((q) => Math.abs(q - v) < 20) ? v + 40 : v))) A.screw([s * 46, y, F.zb - T], [0, 0, 1], { through: T, receive: 70, insertion: 30, type: 'woodScrew', label: 'seed board–roller bed (from below)' });
  for (const y of ys) b.hardware({ id: 'seedCoulter', pos: [-BED - 45, y, WHEEL_R], n: [-1, 0, 0], as: [0, 0, 1], size: [60, 30, 6], label: 'coulter', explanation: 'two coach screws M8 × 40 in the rear bed; the slot sets the depth' });
  b.end();
  const L = axes(b, { u: [0, 1, 0], v: [-1, 0, 0] });
  return liftLid(L, { X: YB + T, Y: XE, xi: YI, yi: BED + HOP / 2 - 12, z: ze, over: 10, clear: 6 }).top + 30;
}

function roller(b, ys, n) {
  const A = axes(b);
  b.newUnit();
  b.begin('Metering roller', 'round roller with a ring of cells for every row');
  A.block('Roller', '70x70', [-RR, -YI + 2, WHEEL_R - RR], [RR, YI - 2, WHEEL_R + RR], { loose: true, remark: `turn or plane to Ø${2 * RR}; hole Ø${D} through the centre; ${n} cells per ring` });
  A.hole([0, -YI + 2, WHEEL_R], [0, 1, 0], { d: D, L: 2 * YI - 4, label: `axle Ø${D}` });
  for (const y of ys) A.hole([0, y, WHEEL_R + RR], [0, 0, -1], { d: 10, L: 6, label: 'ring of cells, evenly round the roller' });
  b.end();
  b.article('axlePin', 2, 'through the roller and the hub of the driven wheel');
}

function running(b, ys, F) {
  const yw = YB + 45 + 60;
  cartWheels(b, { xa: 0, yw, id: 'cartWheel400' });
  cartAxle(b, { xa: 0, z: WHEEL_R, d: D, half: yw + 60 });
  b.article('cartAxle20', 1, `cut to ${2 * yw + 140} mm`);
  for (const y of ys) {
    const x = -BED - 45;
    b.cladding({ name: 'Coulter', poly: [[x - 6, y - 3, F.zb + 5], [x - 6, y - 3, -35], [x + 40, y - 3, 10], [x + 6, y - 3, F.zb - 30]], n: [0, 1, 0], as: [0, 0, 1], t: 6, colour: STEEL, kg: 0.4 });
    b.cladding({ name: 'Seed tube', poly: [[14, y - 14, F.zb - T], [-14, y - 14, F.zb - T], [x - 34, y - 14, 25], [x - 8, y - 14, 15]], n: [0, 1, 0], as: [0, 0, 1], t: 28, colour: '#7f8f77', kg: 0, seeThrough: 0.3 });
  }
  b.article('seedTube', ys.length * 0.3, 'from the seed board to behind the coulters');
  b.article('brushStrip', 1, 'two pieces of 500 mm on the roller beds');
  b.article('dragChain', 1, 'behind the coulters, between the two beams: closes the rows');
  // hangs from an eye screw under each beam and drags over the soil between them
  roundShape(b, 'Drag chain', [-280, -YB - 22, 8], 1, 6, 2 * YB + 44, '#8d9095');
  for (const e of [-1, 1]) roundShape(b, 'Drag chain', [-280, e * (YB + 22), 8], 2, 6, F.zb - 8, '#8d9095');
}
