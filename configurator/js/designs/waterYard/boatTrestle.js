// Two trestles for the winter storage of a small open boat or dinghy, upside down on its gunwales: a broad padded bearer on two
// legs, each leg on a long foot with knee braces, and padded chocks outside the gunwales that move in rows of bolt holes, so
// they follow the narrowing hull. Upside down the boat does not collect water or snow inside. The boat is held by two straps to
// screw anchors: an upturned hull is a sail.
// Axes: x = along the boat, y = across, z up.
import { knee } from '../../blocks/brace.js';
import { balance, carryInfo } from '../../blocks/moving.js';
import { finishParameter, fixMatParameter, number, snowParameter, speciesParameter, WIND_QP, WOOD_OUTSIDE } from '../../blocks/parameters.js';

const P = 95, T = 45, CAP = 45, PLANK = 145, PAD = 10, CH = 95, CL = 180;
/** kg of one empty trestle, rounded down. */
const ONE = 24;
/** Share of the boat (and its snow) on the busier trestle. */
const SHARE = 0.6;

function sizes(p) {
  const zCap = p.height - PAD, Lb = p.beam + 400, yl = p.beam / 2 - 50;
  // long enough that a push of 30 kg along the boat does not tip the two trestles with a light or high boat
  const need = (2 * 1.5 * 300 * (p.height + 420)) / ((p.boatKg + 2 * ONE) * 9.81), foot = Math.max(800, Math.ceil(need / 50) * 50);
  // about a quarter in from each end of the boat, but never so close that the feet meet
  const D = Math.max(Math.round(p.boatLength * 0.055) * 10, foot + 100);
  return { foot, zCap, Lb, yl, D, zl: zCap - CAP, r: Math.min(220, zCap - CAP - PLANK - 50) };
}

/** Two feet, two legs with knee braces. */
function legs(b, k, xc) {
  const { yl, zl, r, foot: FOOT } = k;
  for (const s of [-1, 1]) {
    const y = s * yl;
    b.block({ name: 'Foot', section: '45x195', min: [xc - FOOT / 2, y - 97.5, 0], max: [xc + FOOT / 2, y + 97.5, T], chamfer: [{ direction: [1, 0, 1], size: 20 }, { direction: [-1, 0, 1], size: 20 }], remark: 'along the boat; lay it on slabs or flat stones' });
    b.block({ name: 'Leg', section: '95x95', min: [xc - P / 2, y - P / 2, T], max: [xc + P / 2, y + P / 2, zl], remark: 'brush the end grain with preservative' });
    for (const dx of [-22, 22]) b.screw({ pos: [xc + dx, y, 0], dir: [0, 0, 1], through: T, receive: zl - T, insertion: 70, type: 'structuralScrew6', label: 'foot–leg (from below, countersunk)' });
    for (const d of [-1, 1]) knee(b, { name: 'Knee brace', size: '45x70', corner: [xc + (d * P) / 2, y - T / 2, T], post: [0, 0, 1], beam: [d, 0, 0], r, n: [0, 1, 0], remark: 'both ends 45°, against leg and foot', fastening: { a: 45, k: 35, post: { receive: P, insertion: 40, type: 'structuralScrew5', label: 'knee brace–leg' }, beam: { receive: T, insertion: 32, type: 'structuralScrew5', label: 'knee brace–foot' } } });
  }
}

/** Bearer: two planks bolted through the legs, a broad cap on top with rows of holes for the chocks. */
function bearer(b, k, xc) {
  const { Lb, yl, zl, zCap } = k;
  for (const x0 of [xc - P / 2 - T, xc + P / 2]) b.block({ name: 'Bearer plank', section: '45x145', min: [x0, -Lb / 2, zl - PLANK], max: [x0 + T, Lb / 2, zl], chamfer: { direction: [0, 0, -1], size: 45 }, remark: 'lower corners bevelled' });
  for (const s of [-1, 1]) for (const z of [zl - 45, zl - 105]) b.bolt({ pos: [xc - P / 2 - T, s * yl, z], dir: [1, 0, 0], clamp: P + 2 * T, d: 10, label: 'bearer plank–leg–bearer plank' });
  b.block({ name: 'Bearer cap', section: '45x195', min: [xc - 97.5, -Lb / 2, zl], max: [xc + 97.5, Lb / 2, zCap], remark: 'round over all edges: the boat lies on it' });
  const ys = [-Lb / 2 + 60, -yl, 0, yl, Lb / 2 - 60];
  for (const y of ys) for (const x of [xc - 70, xc + 70]) b.screw({ pos: [x, y + (Math.abs(y) === yl ? 25 : 0), zCap], dir: [0, 0, -1], through: CAP, receive: PLANK, insertion: 60, type: 'structuralScrew5', label: 'cap–bearer plank' });
}

/** Padded chocks outside the gunwales, bolted through the cap; spare holes further in for the narrow parts of the hull. */
function chocks(b, p, k, xc) {
  const { zCap } = k;
  for (const s of [-1, 1]) {
    const y = (d) => s * (p.beam / 2 + d);
    b.begin('Chock', '95 × 95 with a sloping face, on two carriage bolts');
    b.part({ name: 'Chock', section: '95x95', poly: [[xc - P / 2, y(5), zCap], [xc - P / 2, y(5 + CL), zCap], [xc - P / 2, y(5 + CL), zCap + CH], [xc - P / 2, y(5 + CH), zCap + CH]], n: [1, 0, 0], as: [0, 1, 0], length: CL, angleA: 45, remark: 'saw the face against the boat at 45°, round its edge' });
    for (const dx of [-22, 22]) b.bolt({ pos: [xc + dx, y(140), zCap + CH], dir: [0, 0, -1], clamp: CH + CAP, d: 10, label: 'chock–cap (from above, head sunk)' });
    b.end();
    for (const d of [90, 40]) for (const dx of [-22, 22]) b.hole({ pos: [xc + dx, y(d), zCap], dir: [0, 0, -1], d: 11, L: CAP, label: 'spare hole Ø11 to move the chock inwards' });
    b.cladding({ name: 'Padding on the chock', poly: [[xc - P / 2, y(5), zCap], [xc + P / 2, y(5), zCap], [xc + P / 2, y(5 + CH), zCap + CH], [xc - P / 2, y(5 + CH), zCap + CH]], n: [0, -s * Math.SQRT1_2, Math.SQRT1_2], as: [1, 0, 0], t: 4, colour: '#3f5f52', kg: 0.1 });
  }
  b.cladding({ name: 'Padding', poly: [[xc - 97.5, -p.beam / 2, zCap], [xc + 97.5, -p.beam / 2, zCap], [xc + 97.5, p.beam / 2, zCap], [xc - 97.5, p.beam / 2, zCap]], n: [0, 0, 1], as: [0, 1, 0], t: PAD, colour: '#3f5f52', kg: 0.3 });
}

/** The boat (only to show how it lies), the straps and their screw anchors. */
function boat(b, p, k) {
  const { D, Lb } = k, z = p.height + 2, w = p.beam / 2, x0 = -p.boatLength / 2;
  b.cladding({ name: 'Boat (yours), upside down', poly: [[x0, -w, z], [x0, w, z], [x0, w * 0.86, z + 230], [x0, w * 0.45, z + 370], [x0, 0, z + 420], [x0, -w * 0.45, z + 370], [x0, -w * 0.86, z + 230]], n: [1, 0, 0], as: [0, 1, 0], t: p.boatLength, colour: '#d8dde0', kg: 0, seeThrough: 0.3 });
  for (const x of [-D / 2 + 150, D / 2 - 150]) {
    const pts = [[-Lb / 2 - 150, 0], [-w - 30, z + 20], [-w * 0.45, z + 385], [0, z + 435], [w * 0.45, z + 385], [w + 30, z + 20], [Lb / 2 + 150, 0]];
    for (let i = 0; i + 1 < pts.length; i++) {
      const [ya, za] = pts[i], [yb, zb] = pts[i + 1];
      b.cladding({ name: 'Strap over the hull', poly: [[x, ya, za], [x + 25, ya, za], [x + 25, yb, zb], [x, yb, zb]], n: [0, -(zb - za), yb - ya], as: [0, yb - ya, zb - za], t: 3, colour: '#c46a1f', kg: 0 });
    }
  }
  b.article('hiveStrap', 2, 'over the hull, hooked into the screw anchors');
  b.article('screwAnchor', 4, 'turned into the ground on both sides, under the gunwales');
  b.article('boatPadding', Math.ceil((2 * (p.beam + 2 * 135)) / 1000), 'on the caps and the faces of the chocks; glue or staple underneath');
}

/** Bearer under the boat and its snow, and the trestles against pushing and leaning. */
function checks(b, p, k) {
  const { yl, Lb, zCap, foot } = k, roof = p.storage === 'roof';
  const snow = roof ? 0 : 0.8 * +p.snow * (p.boatLength / 1000) * (p.beam / 1000) * 0.75;   // kN, on the upturned hull
  const load = SHARE * (p.boatKg * 9.81 + snow * 1000);                                     // N on the busier trestle
  b.bending({ name: 'Bearer under a gunwale (boat and snow)', L: p.beam / 2 - yl + 40, t: PLANK, w: T, n: 2, P: load / 2, kind: 'cantilever', duration: 'medium', serviceClass: 3 });
  b.bending({ name: 'Bearer between the legs (a person of 100 kg sitting on it)', L: 2 * yl, t: PLANK, w: T, n: 2, P: 1000 });
  b.tilt({ name: 'a child of 50 kg on the end of an empty trestle', P: 500, armLoad: Lb / 2 - (yl + 97.5), armWeight: yl + 97.5, kg: ONE, advice: 'A wider boat or wider feet.' });
  b.tilt({ name: 'a push of 30 kg along the boat', P: 300, armLoad: p.height + 420, armWeight: foot / 2, kg: p.boatKg + 2 * ONE, advice: 'Longer feet or a lower bearer.' });
  const wind = WIND_QP.garden * 1.2 * (p.boatLength / 1000) * 0.45;                           // kN on the side of the hull
  b.infoLine('Load on the busier trestle', `${(load / 1000).toFixed(1)} kN: ${Math.round(SHARE * p.boatKg)} kg of boat${roof ? '' : ` and ${Math.round(SHARE * snow * 102)} kg of snow`}`);
  b.infoLine('Wind from the side', `about ${wind.toFixed(1)} kN on the hull, as much as ${Math.round(wind * 102)} kg: the straps and anchors hold it`);
  b.infoLine('Pressure on the ground', `${Math.round((load / (2 * foot * 195)) * 1000)} kN/m² under the feet`);
  b.message('info', 'Set the trestles on firm, level ground (slabs or flat stones), about a quarter of the boat length in from each end, where the gunwales can carry: under a thwart or frame. Two people lift the boat; never crawl under it while it is not strapped.');
  b.message('info', 'Always strap the boat down to the screw anchors, also for one windy night. Check straps and anchors after storms.');
  if (!roof) b.message('info', `Snow on an upturned hull is calculated for the trestles, not for your boat: a thin hull can give way. Brush off heavy snow, or stretch a tarp over a ridge so it slides off and air can pass under it.`);
  return zCap;
}

export default {
  id: 'boatTrestle', name: 'Boat trestles for winter storage', sv: 'Båtbockar för vinterförvaring', category: 'Yard & outdoor living', outside: true,
  description: 'Two trestles for a small open boat or dinghy stored upside down: broad padded bearers, chocks that move to fit the hull, long feet with knee braces, and straps to screw anchors against the wind.',
  parameters: [
    number('beam', 'Width of the boat (at the gunwales)', 900, 1700, 1350, { hint: 'the widest part; at the trestles the hull is often a little narrower: move the chocks in' }),
    number('boatLength', 'Length of the boat', 2200, 4500, 3500, { step: 100 }),
    { id: 'boatKg', label: 'Weight of the boat', group: 'Load', type: 'number', unit: 'kg', min: 30, max: 150, step: 5, defaultValue: 70 },
    number('height', 'Height of the padded bearer', 440, 650, 500, { step: 10 }),
    { id: 'storage', label: 'Where it stands', group: 'Load', type: 'choice', defaultValue: 'open', options: [{ value: 'open', label: 'in the open (snow on the hull)' }, { value: 'roof', label: 'under a roof' }] },
    snowParameter('2.5', { isVisible: (p) => p.storage !== 'roof' }),
    speciesParameter(WOOD_OUTSIDE), fixMatParameter('hotDipGalvanised'), finishParameter('none'),
  ],
  groups: (p) => WOOD_OUTSIDE[p.material].groups,
  build(p, b) {
    const k = sizes(p);
    for (const [i, xc] of [-k.D / 2, k.D / 2].entries()) {
      if (i) b.newUnit();
      b.begin('Trestle', 'two feet with legs and knee braces, two bearer planks and a cap');
      legs(b, k, xc);
      bearer(b, k, xc);
      b.end();
      chocks(b, p, k, xc);
    }
    boat(b, p, k);
    checks(b, p, k);
    const { D, Lb, zCap, foot } = k;
    b.infoLine('Outside dimension (one trestle)', `${foot} × ${Lb} × ${zCap + CH} mm`);
    carryInfo(b, balance(b, { parts: b.parts.filter((d) => d.middle[0] < 0) }), 'Moving one trestle');
    b.size('front', [-D / 2 - foot / 2, 0, 0], [-D / 2 + foot / 2, 0, 0], 'h', 'lower', 0);
    b.size('front', [-D / 2, 0, 0], [D / 2, 0, 0], 'h', 'lower', 1);
    b.size('side', [0, -Lb / 2, zCap], [0, Lb / 2, zCap], 'h', 'upper', 0);
    b.size('side', [0, -p.beam / 2, 0], [0, p.beam / 2, 0], 'h', 'lower', 0);
    b.size('side', [0, Lb / 2, 0], [0, Lb / 2, p.height], 'v', 'right', 0);
    b.step('Cut the feet, legs, knee braces, bearer planks, caps and chocks; bevel the lower corners of the planks and round everything the boat touches.');
    b.step('Screw each leg to its foot from below and fit the two knee braces.');
    b.step('Lay the legs down, clamp the bearer planks on both sides level with the top of the legs, drill Ø11 and fit two carriage bolts per leg. Screw the cap on.');
    b.step('Drill the holes for the chocks, bolt the chocks on and staple the padding over the cap and the sloping faces.');
    b.step('Turn the screw anchors in beside the trestles, lay the boat on the gunwales, move the chocks against them and strap the hull down.');
  },
};
