// Wheel hoe: one pneumatic wheel, a frame to walk behind and a swinging stirrup hoe that cuts the weeds just under the surface.
import { axes } from '../../blocks/basis.js';
import { cartAxle, WHEEL_R } from '../../blocks/cartWheels.js';
import { WOOD_OUTSIDE, finishParameter, fixMatParameter, number, speciesParameter } from '../../blocks/parameters.js';
import { boxShape } from '../../blocks/roundShape.js';
import { crossPiece, walkingFrame } from '../../blocks/walkingFrame.js';

const YB = 70, D = 20, TOOL = -475, STEEL = '#5b646b', BAR = 560;

export default {
  id: 'wheelHoe', name: 'Wheel hoe for row crops', sv: 'Hjulhacka för radodling', category: 'Kitchen garden', outside: true,
  description: 'Weeds a long row in minutes, standing upright: a wheel in front, a swinging stirrup hoe behind it that cuts just under the surface, and a crossbar at your own height.',
  parameters: [
    number('grip', 'Height of the crossbar', 850, 1100, 950, { hint: 'just below your elbow' }),
    { id: 'tool', label: 'What it does', group: 'Layout', type: 'choice', defaultValue: 'hoe', options: [{ value: 'hoe', label: 'weeds: stirrup hoe' }, { value: 'ridger', label: 'earths up potatoes and leeks: ridging body' }] },
    { id: 'hoe', label: 'Width of the hoe', group: 'Layout', type: 'choice', defaultValue: '175', isVisible: (p) => p.tool === 'hoe', options: [{ value: '125', label: '125 mm (rows from 25 cm)' }, { value: '175', label: '175 mm (rows from 30 cm)' }, { value: '250', label: '250 mm (rows from 40 cm)' }] },
    speciesParameter(WOOD_OUTSIDE, 'spruce'), fixMatParameter('hotDipGalvanised'), finishParameter('none'),
  ],
  groups: (p) => WOOD_OUTSIDE[p.material].groups,
  build(p, b) {
    const A = axes(b);
    b.begin('Frame', 'two beams with cross pieces, two handles and struts, bolted');
    const F = walkingFrame(b, { yb: YB, tool: TOOL, grip: p.grip, bar: BAR, d: D });
    crossPiece(A, { name: 'Spacer', size: '45x45', yb: YB, x: -WHEEL_R - 85, z: F.zb });
    // 95 on edge: the shank of the hoe is bolted on its rear
    crossPiece(A, { name: 'Tool block', size: '45x95', yb: YB, x: TOOL - 22.5, z: F.zb - 25, depth: 95, remark: 'the shank of the hoe is bolted on its rear' });
    b.end();
    wheel(b);
    if (p.tool === 'ridger') ridger(b, F.zb); else hoe(b, p, F.zb);
    b.infoLine('Outside dimension (W × D × H)', `${Math.round(F.total + WHEEL_R)} × ${BAR} × ${p.grip + 30} mm`);
    (p.tool === 'ridger' ? ridgerNotes : hoeNotes)(b, p);
    b.size('front', [-F.total, 0, 0], [WHEEL_R, 0, 0], 'h', 'lower', 0);
    b.size('front', [-F.total, 0, 0], [-F.total, 0, p.grip], 'v', 'left', 0);
    b.size('side', [0, -BAR / 2, 0], [0, BAR / 2, 0], 'h', 'lower', 0);
    b.step('Drill the axle holes through both beams at once and screw the spacer and the tool block between them.');
    b.step('Screw the struts on the beams from below and bolt the handles on the outside.');
    b.step('Round the crossbar and screw it on the handles from below.');
    b.step('Put the axle through with the wheel in the middle, a washer on both sides and a split pin at the ends, and bolt the hoe on the tool block.');
  },
};

function hoeNotes(b, p) {
  b.message('info', 'Hoe while the weeds are still threads, on a dry, sunny day: they wither where they lie. The stirrup cuts 1–3 cm deep, on the push and on the pull, so walk in short strokes.');
  b.message('info', `Sow in straight rows at one fixed distance. The hoe stays 6 cm away from the plants on both sides, so for this one the rows are at least ${Number(p.hoe) + 125} mm apart.`);
  b.message('info', 'Set the depth with the row of holes in the shank. If the hoe digs in, set it higher or lower the crossbar a little.');
}

function ridgerNotes(b) {
  b.message('info', 'By hand this works in light, loose soil only: 3 to 5 cm at a time, two runs in opposite directions. Too heavy? Loosen the path with a cultivator first, or let somebody pull on a rope in front.');
  b.message('info', 'Plant potatoes in rows 70 to 75 cm apart. Earth them up when they are 15 cm high and again two weeks later, until the ridge is 20 to 25 cm high; never let light reach the tubers: green ones are poisonous.');
  b.message('info', 'Set the depth with the row of holes in the shank, and the wings so wide that the soil just reaches the stems. The same body opens the furrow for planting.');
}

function wheel(b) {
  const ring = (name, y, r, t, colour) => b.cladding({ name, poly: Array.from({ length: 24 }, (_, i) => [r * Math.cos((i * Math.PI) / 12), y, WHEEL_R + r * Math.sin((i * Math.PI) / 12)]), n: [0, 1, 0], as: [1, 0, 0], t, colour, kg: 0 });
  ring('Wheel (bought)', -40, WHEEL_R, 80, '#26272a'); ring('Wheel rim', 40, 95, 4, '#b9bcc0'); ring('Wheel rim', -44, 95, 4, '#b9bcc0');
  b.hardware({ id: 'cartWheel400', pos: [0, YB + 45, WHEEL_R], n: [0, 1, 0], as: [1, 0, 0], size: [40, 40, 6], label: 'wheel on its axle', explanation: 'pneumatic wheel 400 mm between the beams, washer and split pin on the outside' });
  cartAxle(b, { xa: 0, z: WHEEL_R, d: D, half: YB + 65 });
  b.article('cartAxle20', 1, `cut to ${2 * YB + 140} mm`);
}

/** Bought ridging body on the rear of the tool block: a point with two wings. */
function ridger(b, zb) {
  const x = TOOL - 22.5, w = 150;
  b.hardware({ id: 'ridgerBody', pos: [x, 0, zb + 22], n: [-1, 0, 0], as: [0, 0, 1], size: [70, 40, 8], label: 'shank of the ridging body', explanation: 'two bolts M8 through the tool block; the row of holes sets the depth' });
  boxShape(b, 'Ridging body', [x - 8, -20, 60], [x, 20, zb - 13], STEEL);
  // wings from the point in front of the shank, outwards to the back
  for (const e of [-1, 1]) b.cladding({ name: 'Ridging body', poly: [[x + 90, 0, -40], [x + 60, 0, 90], [x - 110, e * w, 130], [x - 90, e * w * 0.75, -10]], n: [0.75, e, 0.1], as: [-1, e, 0], t: 4, colour: STEEL, kg: 0 });
}

function hoe(b, p, zb) {
  const w = Number(p.hoe), x = TOOL - 22.5;
  b.hardware({ id: 'stirrupHoe', pos: [x, 0, zb + 22], n: [-1, 0, 0], as: [0, 0, 1], size: [70, 40, 8], label: 'shank of the stirrup hoe', explanation: 'two bolts M8 through the tool block; the row of holes sets the depth' });
  boxShape(b, 'Stirrup hoe', [x - 8, -20, 100], [x, 20, zb - 13], STEEL);
  boxShape(b, 'Stirrup hoe', [x - 20, -w / 2, 94], [x + 12, w / 2, 100], STEEL);
  for (const e of [-1, 1]) boxShape(b, 'Stirrup hoe', [x - 20, e > 0 ? w / 2 - 5 : -w / 2, 0], [x + 12, e > 0 ? w / 2 : -w / 2 + 5, 94], STEEL);
  boxShape(b, 'Stirrup hoe', [x - 26, -w / 2, -4], [x + 18, w / 2, 0], STEEL);
}
