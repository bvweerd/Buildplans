// Incubator for hens' eggs: an insulated box with a window in the lid. Heat, moisture and turning are simple to follow; the
// thermostat is a bought one with its own certified heating element.
import { parseSize } from '../../core/catalogue.js';
import { axes } from '../../blocks/basis.js';
import { boardBox, boxBoards, liftLid } from '../../blocks/boardBox.js';
import { finishParameter } from '../../blocks/parameters.js';
import { boxShape, roundShape } from '../../blocks/roundShape.js';

const PIR = 30, EGG = 58, ROW = 64;                       // insulation; room for a lying egg (57 × 44) along the row, and per row with its lath

export default {
  id: 'incubator', name: 'Incubator for hatching eggs', sv: 'Äggkläckare', category: 'Animals', outside: false,
  description: 'Insulated box that keeps eggs at 37.5 °C with a small heating element, a fan and a thermostat; slats let you roll all eggs at once with one movement.',
  parameters: [
    { id: 'rows', label: 'Rows of eggs', group: 'Dimensions', type: 'number', min: 2, max: 6, step: 1, defaultValue: 4 },
    { id: 'perRow', label: 'Eggs per row', group: 'Dimensions', type: 'number', min: 4, max: 8, step: 1, defaultValue: 6 },
    boxBoards(), finishParameter('none'),
  ],
  groups: () => ['planed', 'structural', 'panel'],
  fixMat: () => 'hotDipGalvanised',     // works in a damp barn or in moist air
  build(p, b) {
    const n = p.rows * p.perRow, T = parseSize(p.board).t, gridL = p.perRow * EGG + 40, gridW = p.rows * ROW + 15;
    // inside: the grid, beside it room for heater and fan; the posts stand in the insulation
    const X = (gridL + 130) / 2 + PIR + T, Y = Math.max(gridW / 2 + 15, 150) + PIR + T, H = 300, A = axes(b);
    b.begin('Box', 'boards screwed from the inside through the corner posts, bottom from below');
    const B = boardBox(A, { X, Y, z0: 0, H, low: 45, size: p.board });
    b.end();
    const L = liftLid(A, { X, Y, xi: B.xi, yi: B.yi, z: B.top, size: p.board });
    insulation(b, B);
    grid(b, A, { p, B, gridL, gridW });
    const area = (2 * (2 * X * 2 * Y) + 2 * H * (2 * X + 2 * Y)) / 1e6, watt = Math.ceil((area * 0.75 * 17.5 + 6) / 5) * 5;
    b.article('controlBoxIncubator', 1, 'thermostat with sensor at the height of the eggs, heating element and fan');
    b.article('pir30', Math.ceil(area * 10) / 10, 'inside against the walls, the bottom and under the lid');
    b.article('pirTape', 1, 'all joints and cut edges: chicks peck at foam');
    b.bending({ name: 'Bottom boards when you lift the box', L: 2 * Y, t: 21, w: 110, n: 2, P: 150 });
    b.infoLine('Room for', `${n} hens' eggs (fewer duck or goose eggs)`);
    b.infoLine('Outside dimension (W × D × H)', `${Math.round(2 * X + 30)} × ${Math.round(2 * Y + 30)} × ${Math.round(L.top)} mm`);
    b.infoLine('Heat needed', `± ${watt} W in a room of 20 °C`);
    b.infoLine('Hatching', '21 days for hens, 28 for ducks, 17 for quail');
    b.message('info', 'Temperature 37.5 °C with the fan on, at the height of the eggs. Humidity 45–50 % up to day 18, then 65–70 %: add a second dish of water. Let it run empty for two days and adjust it before you put eggs in.');
    b.message('info', 'Turn the eggs an odd number of times a day, at least three times, up to day 18: slide the grid one egg width to and fro. Then take the grid out, lay the eggs on a cloth and leave the lid closed until the chicks are dry.');
    b.message('info', 'Electricity: use a complete heating element with thermostat for 230 V that is sold for incubators, with its own plug. Do not build a loose lamp or bare heating wire into a wooden box, and never leave out the over-temperature cut-out.');
    b.message('info', 'Drill four ventilation holes Ø12 in every end, low on one side and high on the other: eggs breathe. Close half of them during the first days.');
    b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
    b.size('front', [-X, 0, 0], [-X, 0, L.top], 'v', 'left', 0);
    b.size('side', [0, -Y, 0], [0, Y, 0], 'h', 'lower', 0);
    b.step('Screw the long boards on two corner posts each, flat on the table, from the inside.');
    b.step('Screw the ends between them and the bottom boards on from below. Drill the ventilation holes.');
    b.step('Cut the foam to fit between the posts, glue it and tape every joint and edge.');
    b.step('Screw the lid boards on the ledges; glue foam between the ledges.');
    b.step('Glue the grid. It has to slide to and fro on the bottom by one egg width.');
    b.step('Hang the heating element and the fan at the end beside the grid, with the sensor halfway along the eggs. Test for two days.');
  },
};

function insulation(b, B) {
  const { xi, yi, zb, top } = B, c = '#e8d9a0', zt = top - 46;
  boxShape(b, 'PIR insulation', [-xi + 46, -yi + 1, zb], [xi - 46, yi - 1, zb + PIR], c);
  for (const s of [-1, 1]) {
    boxShape(b, 'PIR insulation', [-xi + 46, Math.min(s * yi, s * (yi - PIR)), zb + PIR], [xi - 46, Math.max(s * yi, s * (yi - PIR)), zt], c);
    boxShape(b, 'PIR insulation', [Math.min(s * xi, s * (xi - PIR)), -yi + 46, zb], [Math.max(s * xi, s * (xi - PIR)), yi - 46, zt], c);
  }
}

/** Loose grid of laths without a bottom: it lies round the rows of eggs and rolls them when you slide it. */
function grid(b, A, { p, B, gridL, gridW }) {
  const z = B.zb + PIR + 2, u0 = -B.xi + PIR + 20, h = 27, t = 15;
  b.newUnit();
  b.begin('Egg grid', 'glued laths without a bottom; slides to and fro and rolls the eggs');
  const w0 = -gridW / 2;
  for (let i = 0; i <= p.rows; i++) A.block('Grid lath', '15x27', [u0 + t, w0 + i * (gridW - t) / p.rows, z], [u0 + gridL - t, w0 + i * (gridW - t) / p.rows + t, z + h], { groups: ['planed'], loose: true });
  for (const u of [u0, u0 + gridL - t]) {
    A.block('Grid end', '15x27', [u, w0, z], [u + t, w0 + gridW, z + h], { groups: ['planed'], loose: true });
    for (let i = 0; i <= p.rows; i++) { const v = w0 + (i * (gridW - t)) / p.rows + t / 2, s = u === u0 ? 1 : -1; A.screw([s > 0 ? u : u + t, v, z + h / 2], [s, 0, 0], { through: t, receive: 200, insertion: 30, type: 'woodScrew', label: 'grid end–grid lath (+ glue)' }); }
  }
  b.glue(2 * (p.rows + 1));
  b.end();
  for (let i = 0; i < p.rows; i++) for (let j = 0; j < p.perRow; j++) roundShape(b, 'Egg', [u0 + t + 8 + j * EGG, w0 + t + (i + 0.5) * ((gridW - t) / p.rows) - t / 2, z + 22], 0, 22, 56, '#ead2b0');
}
