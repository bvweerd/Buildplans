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
    { id: 'hoe', label: 'Width of the hoe', group: 'Layout', type: 'choice', defaultValue: '175', options: [{ value: '125', label: '125 mm (rows from 25 cm)' }, { value: '175', label: '175 mm (rows from 30 cm)' }, { value: '250', label: '250 mm (rows from 40 cm)' }] },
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
    wheelAndHoe(b, p, F.zb);
    b.infoLine('Outside dimension (W × D × H)', `${Math.round(F.total + WHEEL_R)} × ${BAR} × ${p.grip + 30} mm`);
    b.message('info', 'Hoe while the weeds are still threads, on a dry, sunny day: they wither where they lie. The stirrup cuts 1–3 cm deep, on the push and on the pull, so walk in short strokes.');
    b.message('info', `Sow in straight rows at one fixed distance. The hoe stays 6 cm away from the plants on both sides, so for this one the rows are at least ${Number(p.hoe) + 125} mm apart.`);
    b.message('info', 'Set the depth with the row of holes in the shank. If the hoe digs in, set it higher or lower the crossbar a little.');
    b.size('front', [-F.total, 0, 0], [WHEEL_R, 0, 0], 'h', 'lower', 0);
    b.size('front', [-F.total, 0, 0], [-F.total, 0, p.grip], 'v', 'left', 0);
    b.size('side', [0, -BAR / 2, 0], [0, BAR / 2, 0], 'h', 'lower', 0);
    b.step('Drill the axle holes through both beams at once and screw the spacer and the tool block between them.');
    b.step('Screw the struts on the beams from below and bolt the handles on the outside.');
    b.step('Round the crossbar and screw it on the handles from below.');
    b.step('Put the axle through with the wheel in the middle, a washer on both sides and a split pin at the ends, and bolt the hoe on the tool block.');
  },
};

function wheelAndHoe(b, p, zb) {
  const ring = (name, y, r, t, colour) => b.cladding({ name, poly: Array.from({ length: 24 }, (_, i) => [r * Math.cos((i * Math.PI) / 12), y, WHEEL_R + r * Math.sin((i * Math.PI) / 12)]), n: [0, 1, 0], as: [1, 0, 0], t, colour, kg: 0 });
  ring('Wheel (bought)', -40, WHEEL_R, 80, '#26272a'); ring('Wheel rim', 40, 95, 4, '#b9bcc0'); ring('Wheel rim', -44, 95, 4, '#b9bcc0');
  b.hardware({ id: 'cartWheel400', pos: [0, YB + 45, WHEEL_R], n: [0, 1, 0], as: [1, 0, 0], size: [40, 40, 6], label: 'wheel on its axle', explanation: 'pneumatic wheel 400 mm between the beams, washer and split pin on the outside' });
  cartAxle(b, { xa: 0, z: WHEEL_R, d: D, half: YB + 65 });
  b.article('cartAxle20', 1, `cut to ${2 * YB + 140} mm`);
  const w = Number(p.hoe), x = TOOL - 22.5;
  b.hardware({ id: 'stirrupHoe', pos: [x, 0, zb + 22], n: [-1, 0, 0], as: [0, 0, 1], size: [70, 40, 8], label: 'shank of the stirrup hoe', explanation: 'two bolts M8 through the tool block; the row of holes sets the depth' });
  boxShape(b, 'Stirrup hoe', [x - 8, -20, 100], [x, 20, zb - 13], STEEL);
  boxShape(b, 'Stirrup hoe', [x - 20, -w / 2, 94], [x + 12, w / 2, 100], STEEL);
  for (const e of [-1, 1]) boxShape(b, 'Stirrup hoe', [x - 20, e > 0 ? w / 2 - 5 : -w / 2, 0], [x + 12, e > 0 ? w / 2 : -w / 2 + 5, 94], STEEL);
  boxShape(b, 'Stirrup hoe', [x - 26, -w / 2, -4], [x + 18, w / 2, 0], STEEL);
}
