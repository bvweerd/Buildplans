// Grain bin with a drying floor: a duct fan blows outside air under a slatted floor and up through the grain. Dries a batch in a
// few days and is the mouse-proof store after it. Numbers and sources: docs/homestead-machines.md.
import { parseSize } from '../../core/catalogue.js';
import { axes, distribution } from '../../blocks/basis.js';
import { boardBox, boxBoards } from '../../blocks/boardBox.js';
import { finishParameter } from '../../blocks/parameters.js';
import { roundShape } from '../../blocks/roundShape.js';

const Y = 400, SKID = 45, AIR = 145, SLAT = 21, DEPTH = 700, HEAD = 100, BULK = 750;   // half the depth; air space; grain depth; room above it; kg/m³
const FAN = { hole: 125, flow: 330, pressure: 320 };                                          // free flow (m³/h), pressure without flow (Pa)

/** Air (m³/h) where the fan curve meets the resistance of `area` m² of wheat, `h` m deep (ASAE D272: 27000·v²/ln(1 + 8.77·v), + 30 % for dust). */
export function airflow(area, h) {
  let lo = 1, hi = FAN.flow;
  for (let i = 0; i < 40; i++) {
    const q = (lo + hi) / 2, v = q / 3600 / area, grain = (1.3 * h * 27000 * v * v) / Math.log(1 + 8.77 * v);
    if (grain < FAN.pressure * (1 - (q / FAN.flow) ** 2)) lo = q; else hi = q;
  }
  return lo;
}

export default {
  id: 'grainDryer', name: 'Grain bin with a drying floor', sv: 'Spannmålslår med torkbotten', category: 'Kitchen garden', outside: false,
  description: 'Dries the threshed grain and then keeps it: a duct fan blows air under a slatted floor and up through the grain, a mesh lid lets the damp out and keeps the mice away.',
  parameters: [
    { id: 'batch', label: 'Grain in one filling', group: 'Dimensions', type: 'number', unit: 'kg', min: 250, max: 600, step: 50, defaultValue: 500, hint: 'wheat, 70 cm deep; oats weigh a third less' },
    boxBoards(), finishParameter('none'),
  ],
  groups: () => ['planed', 'panel', 'structural'],
  fixMat: () => 'hotDipGalvanised',     // works in a damp barn or in moist air
  build(p, b) {
    const { t: T, w } = parseSize(p.board), A = axes(b), yi = Y - T, long = p.batch / BULK / ((2 * yi / 1000) * (DEPTH / 1000)) * 1000, X = Math.ceil((long / 2 + T) / 5) * 5, xi = X - T;
    const mid = Math.max(1, Math.ceil((2 * xi) / 480) - 1), H = AIR + SLAT + DEPTH + HEAD;
    b.begin('Bin', 'boards on posts, screwed from the inside');
    const B = boardBox(A, { X, Y, z0: SKID, H, mid, low: 50, size: p.board, name: 'Bin' }), zf = B.zb + AIR + SLAT;
    ties(b, A, { xi, yi, mid, z: zf + DEPTH * 0.55 });
    openings(b, A, { X, T, zf, zb: B.zb });
    b.end();
    skids(A, X, T);
    floor(b, A, { xi, yi, z: B.zb });
    const top = meshCover(b, A, { X, Y, xi, yi, z: B.top });
    const area = (4 * xi * yi) / 1e6, q = airflow(area, DEPTH / 1000), water = p.batch * (18 - 13) / (100 - 13), days = water / ((q * 1.2 * 1.5 * 24) / 1000);
    const bay = (2 * xi - 45) / (mid + 1);
    b.bending({ name: 'Bin wall between two posts', L: bay, t: T, w, P: (0.5 * BULK * 9.81e-9 * DEPTH * w * bay) / 2, duration: 'long' });
    b.infoLine('Outside dimension (W × D × H)', `${2 * X} × ${2 * Y} × ${Math.round(top)} mm`);
    b.infoLine('Air through the grain', `± ${Math.round(q / 10) * 10} m³/h`);
    b.infoLine('Drying from 18 to 13 % moisture', `± ${Math.ceil(days)} to ${Math.ceil(days * 2)} days, ${Math.round(water)} kg of water`);
    b.message('info', 'Start the fan as soon as there is grain in the bin and let it run day and night while the grain is above 15 %: damp grain heats up within a day. Below that, only in dry weather.');
    b.message('info', 'Measure with a grain moisture meter, at the top: the grain dries from the floor up and the top layer comes last. Below 14 % it keeps for a year. Do not eat or feed grain that has been warm or smells of mould.');
    b.message('info', 'Spread the grain level and at most 70 cm deep: air takes the easiest way. Clean it first, because chaff and weed seeds block the air.');
    b.message('info', 'Never let children play in grain: it closes over them. Keep the lid on.');
    b.message('info', 'Stand the bin level in a dry, airy building, with a hand width free in front of the fan. When the fan is off, close its opening with its own lid so no mouse or damp air gets in.');
    b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
    b.size('front', [-X, 0, 0], [-X, 0, B.top], 'v', 'left', 0);
    b.size('front', [X, 0, B.zb], [X, 0, zf], 'v', 'right', 0);
    b.size('side', [0, -Y, 0], [0, Y, 0], 'h', 'lower', 0);
    b.step('Build the walls from the inside through the posts, screw the bottom boards under them and the cross ties between the posts.');
    b.step('Saw the round holes for the fan and the slide before the floor goes in. Screw the fan with its flange over its hole and seal it. Put the slide on the other end.');
    b.step('Set the bin on the skids and screw it to them from inside, through the bottom.');
    b.step('Drill the air holes in the outer runners, lay the three runners on the bottom and screw the slats on them. Staple the fine mesh over the slats and 30 mm up against the walls.');
    b.step('Make the mesh lid. Test with a sheet of paper over the grain: it has to lift a little everywhere.');
  },
};

function skids(A, X, T) {
  const n = Math.max(3, Math.ceil((2 * X - 95) / 520) + 1), b = A.b;
  b.begin('Skids', 'battens under the bottom: the bin stands free of the floor');
  for (let i = 0; i < n; i++) {
    const u = -X + 10 + (i * (2 * X - 20 - 95)) / (n - 1);
    A.block('Skid', '45x95', [u, -Y, 0], [u + 95, Y, SKID]);
    for (const v of [-300, -100, 100, 300]) for (const du of [25, 70]) A.screw([u + du, v + (du > 50 ? 20 : 0), SKID + T], [0, 0, -1], { through: T, receive: SKID, insertion: 34, type: 'woodScrew', label: 'bottom board–skid' });
  }
  b.end();
}

/** The grain pushes the long walls apart: a tie between every pair of posts, in the grain. */
function ties(b, A, { xi, yi, mid, z }) {
  for (let i = 0; i < mid; i++) {
    const u = -22.5 + (i + 1 - (mid + 1) / 2) * ((2 * xi - 45) / (mid + 1)) + 45;
    A.block('Cross tie', '45x45', [u, -yi, z], [u + 45, yi, z + 45], { remark: 'holds the long walls together against the grain' });
    for (const d of [-1, 1]) for (const [dv, dz] of [[14, 13], [31, 32]]) A.screw([u + 45, d * (yi - dv), z + dz], [-1, 0, 0], { through: 45, receive: 45, insertion: 35, type: 'structuralScrew5', label: 'cross tie–post' });
  }
}

/** Runners along the bin with slats across them. The middle one stops short of the fan, the outer ones have holes: the air spreads. */
function floor(b, A, { xi, yi, z }) {
  const x0 = -xi + 170, outer = yi - 45 - 5 - 45;
  b.begin('Drying floor', 'slats with narrow gaps on three runners, fine mesh over them');
  for (const [v, a] of [[-outer - 45, -xi + 50], [-22.5, x0], [outer, -xi + 50]]) {
    A.block('Runner', '45x145', [a, v, z], [xi - 50, v + 45, z + AIR], { remark: v === -22.5 ? 'stops short of the fan: the air has to spread there' : 'air holes Ø60 every 200 mm' });
    if (v !== -22.5) for (let u = a + 110; u < xi - 120; u += 200) A.hole([u, v, z + AIR / 2], [0, 1, 0], { d: 60, L: 45, label: 'air hole Ø60' });
  }
  const n = Math.floor((2 * xi - 2 * 50 + 10) / 53), gap = (2 * xi - 2 * 50 - n * 43) / (n - 1);
  for (let i = 0; i < n; i++) {
    const u = -xi + 50 + i * (43 + gap);
    A.block('Floor slat', '21x43', [u, -yi + 47, z + AIR], [u + 43, yi - 47, z + AIR + SLAT]);
    for (const v of [-outer - 22.5, ...(u > x0 ? [0] : []), outer + 22.5]) for (const k of [-10, 10]) A.screw([u + 21.5 + k, v + k / 2, z + AIR + SLAT], [0, 0, -1], { through: SLAT, receive: 145, insertion: 32, type: 'woodScrew', label: 'floor slat–runner' });
  }
  b.article('floorMesh', Math.ceil((4 * (xi + 30) * (yi + 30)) / 1e5) / 10, 'over the slats, stapled 30 mm up against the walls');
  b.article('meshStaples', 1, 'mesh to the slats and walls: every 50 mm');
  b.cladding({ name: 'Fine mesh', poly: [[-xi + 46, -yi + 46, z + AIR + SLAT], [xi - 46, -yi + 46, z + AIR + SLAT], [xi - 46, yi - 46, z + AIR + SLAT], [-xi + 46, yi - 46, z + AIR + SLAT]], n: [0, 0, 1], as: [1, 0, 0], t: 1, colour: '#9a9ea3', mesh: true, seeThrough: 0.3, kg: 0.6 });
  b.end();
}

/** Lid of flat laths on the rim all round, so there is no slot for a mouse; two laths under it drop inside the walls. */
function meshCover(b, A, { X, Y, xi, yi, z }) {
  const W = 69, T = 21;
  b.newUnit();
  b.begin('Mesh lid', 'flat frame on the rim with fine mesh under it; the laths below keep it in place');
  for (const d of [-1, 1]) A.block('Lid stile', '21x69', [-X, d * Y, z], [X, d * (Y - W), z + T], { visible: 'upper' });
  for (const e of [-1, 1]) {
    A.block('Lid end piece', '21x69', [e * X, -Y + W, z], [e * (X - W), Y - W, z + T], { visible: 'upper' });
    const u1 = e * (xi - 5);
    A.block('Lid guide lath', '21x43', [u1, -yi + 5, z - T], [u1 - e * 43, yi - 5, z]);
    for (const v of [-yi + 17, -yi + 37, -200, -70, 70, 200, yi - 37, yi - 17]) A.screw([u1 - e * (Math.round(Math.abs(v)) % 20 > 10 ? 14 : 29), v, z - T], [0, 0, 1], { through: T, receive: T, insertion: 14, type: 'woodScrew', label: 'guide lath–lid frame (from below, + glue)' });
    b.glue(1);
    b.hardware({ id: 'pullHandle', pos: [e * (X - W / 2), 0, z + T], n: [0, 0, 1], as: [0, 1, 0], size: [150, 30, 30], label: 'lid handle' });
  }
  b.cladding({ name: 'Mesh', poly: [[-X + W, -Y + W, z + 1], [X - W, -Y + W, z + 1], [X - W, Y - W, z + 1], [-X + W, Y - W, z + 1]], n: [0, 0, 1], as: [1, 0, 0], t: 1, colour: '#9a9ea3', mesh: true, seeThrough: 0.3, kg: 0.6 });
  b.article('mouseMesh', Math.ceil((4 * xi * yi) / 1e5) / 10, 'under the lid frame, stapled every 50 mm');
  b.end();
  return z + T;
}

function openings(b, A, { X, T, zf, zb }) {
  const zv = zb + AIR / 2 + 2, zs = zf + 48;
  A.hole([-X, 0, zv], [1, 0, 0], { d: FAN.hole + 3, L: T, label: 'opening for the fan Ø128' });
  b.hardware({ id: 'ductFan125', pos: [-X, 0, zv], n: [-1, 0, 0], as: [0, 1, 0], size: [170, 140, 4], label: 'duct fan with flange', explanation: 'blows into the space under the floor' });
  roundShape(b, 'Duct fan', [-X - 210, 0, zv + 15], 0, 90, 150, '#3b4046'); roundShape(b, 'Duct fan', [-X - 60, 0, zv], 0, 62, 60, '#8d9095');
  A.hole([X, 0, zs], [-1, 0, 0], { d: 80, L: T, label: 'grain outlet Ø80' });
  b.hardware({ id: 'slideGate80', pos: [X, 0, zs], n: [1, 0, 0], as: [0, 0, 1], size: [150, 110, 12], label: 'slide', explanation: 'hang a bag or pail under it; scoop out the last bit' });
  b.article('moistureMeter', 1, 'measures when the grain is dry enough');
}
