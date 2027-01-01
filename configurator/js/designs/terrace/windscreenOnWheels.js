// Windscreen on wheels: a long planter on four braked castors with a clear or slatted screen at the back. The soil is the ballast; the
// design works out from what wind it starts to tip.
import { axes, distribution } from '../../blocks/basis.js';
import { boardBox } from '../../blocks/boardBox.js';
import { CASTOR, castor100 } from '../../blocks/castor.js';
import { finishParameter, fixMatParameter, number } from '../../blocks/parameters.js';
import { roundShape } from '../../blocks/roundShape.js';

const T = 45, PW = 70, FEET = 45, CP = 1.3, KV = { groups: ['pressureTreated'] };   // CP: force coefficient of a free-standing screen

export default {
  id: 'windscreenOnWheels', name: 'Windscreen on wheels with a planter', sv: 'Vindskydd på hjul med blomlåda', category: 'Yard & outdoor living', outside: true,
  description: 'Shelter that rolls to where the wind comes from: a planter full of soil on braked castors, with a clear screen or slats behind the plants.',
  parameters: [
    number('width', 'Width', 1000, 1800, 1500), number('depth', 'Depth of the planter', 450, 700, 550), number('height', 'Total height', 1200, 1700, 1500, { hint: 'shelter for a sitting person from 1300' }),
    number('soil', 'Depth of the planter box', 300, 450, 360, { step: 10 }),
    { id: 'screen', label: 'Screen', group: 'Layout', type: 'choice', defaultValue: 'clear', options: [{ value: 'clear', label: 'clear polycarbonate sheet' }, { value: 'slats', label: 'slats with gaps' }] },
    { id: 'plants', label: 'Show plants', group: 'Options', type: 'tick', defaultValue: true },
    fixMatParameter('stainless_a2'), finishParameter('linseedPaint'),
  ],
  groups: () => ['pressureTreated', 'deckingBoards', 'structural', 'panel'],
  fixMat: (p) => p.fixMat,
  build(p, b) {
    const A = axes(b), X = p.width / 2, Y = p.depth / 2, zb = CASTOR + FEET, zTop = p.height - T;
    b.begin('Planter', 'boards round posts in the corners, screwed from inside; floor boards with gaps');
    const box = boardBox(A, { X, Y, z0: zb, H: p.soil, size: '22x120', bottom: true, drain: 6, mid: 1, outside: true, name: 'Planter', extra: { visible: undefined } });
    b.end();
    for (const s of [-1, 1]) A.block('Bearer', '45x95', [-X + 15, s * (Y - 15), CASTOR], [X - 15, s * (Y - 110), zb], KV);
    const clear = box.xi - 57;                            // beside the corner posts, which stand on the floor
    for (const s of [-1, 1]) for (const q of distribution(-X, X, 120, 6, 'equal')) for (const d of [-25, 25]) {
      A.screw([Math.max(-clear, Math.min(clear, (q.a0 + q.a1) / 2 + d)), s * (Y - 72) + d, box.zb], [0, 0, -1], { through: box.t, receive: FEET, insertion: 33, type: 'deckScrew', label: 'floor board–bearer (from above, inside the planter)' });
    }
    for (const e of [-1, 1]) for (const d of [-1, 1]) castor100(b, e * (X - 85), d * (Y - 62.5), { under: 'under the bearer' });
    b.article('geotextile', Math.ceil((p.width + 2 * p.soil) * (p.depth + 2 * p.soil) / 1e5) / 10, 'lines the planter, one piece');
    const k = { p, b, A, X, Y, box, zTop, limit: 0, empty: 0 };
    screen(k);
    const litres = (4 * box.xi * box.yi * (p.soil - 40)) / 1e6, soil = Math.round(litres * 1.2);
    b.cladding({ name: 'Soil', poly: [[-box.xi + 1, -box.yi + 1, box.zb + 1], [box.xi - 1, -box.yi + 1, box.zb + 1], [box.xi - 1, box.yi - 1, box.zb + 1], [-box.xi + 1, box.yi - 1, box.zb + 1]], n: [0, 0, 1], as: [1, 0, 0], t: p.soil - 41, colour: '#5a4636', kg: 0 });
    if (p.plants) plants(k);
    wind(k, soil);
    notes(k, litres, soil);
  },
};

/** Three posts bolted through the back of the planter, a capping rail, and the sheet or the slats. */
function screen({ p, b, A, box, zTop }) {
  const yb = box.yi - T, y0 = yb - T, xs = [-box.xi, -PW / 2, box.xi - PW], z0 = box.top + 4, G = ['deckingBoards', 'pressureTreated', 'panel'];
  const h = distribution(box.zb, box.top, 120, 0, 'equal')[0].a1 - box.zb;
  for (const [i, x] of xs.entries()) {
    A.block('Screen post', '45x70', [x, y0, box.zb], [x + PW, yb, zTop], KV);
    const xc = i === 0 ? -box.xi + 20 : i === 2 ? box.xi - 25 : -4;
    for (const z of [box.zb + h / 2, box.top - h / 2]) b.bolt({ pos: A.p(xc, box.yi + box.t, z), dir: [0, -1, 0], clamp: box.t + 2 * T, d: 8, label: 'planter back–screen post' });
    for (const [du, dv] of [[18, 12], [52, 32]]) A.screw([x + du, y0 + dv, zTop + T], [0, 0, -1], { through: T, receive: 400, insertion: 75, type: 'structuralScrew6', label: 'capping rail–post (from above)' });
  }
  const back = p.screen === 'slats' ? 22 : 0;                           // flush with the slats, or the sheet screwed on its rear edge
  A.block('Capping rail', '45x95', [-box.xi, yb - 95 + back, zTop], [box.xi, yb + back, zTop + T], { ...KV, remark: 'round over the top edges' });
  if (p.screen === 'slats') {
    const w = 95, gap = 18, n = Math.floor((zTop - z0 - 10 + gap) / (w + gap)), g = (zTop - 6 - z0 - n * w) / Math.max(1, n - 1);
    for (let i = 0; i < n; i++) {
      const z = z0 + i * (w + g);
      A.block('Slat', '22x95', [-box.xi, yb, z], [box.xi, yb + 22, z + w], { groups: G, remark: 'round over the edges' });
      for (const x of xs) for (const [du, dz] of [[20, 25], [50, 70]]) A.screw([x + du, y0, z + dz], [0, 1, 0], { through: T, receive: 22, insertion: 15, type: 'deckScrew', label: 'post–slat (from the planter side)' });
    }
    return;
  }
  b.cladding({ name: 'Clear sheet', poly: [[-box.xi, yb + 0.5, z0], [box.xi, yb + 0.5, z0], [box.xi, yb + 0.5, zTop + 32], [-box.xi, yb + 0.5, zTop + 32]], n: [0, 1, 0], as: [1, 0, 0], t: 5, colour: '#cfe6ee', seeThrough: 0.3, kg: (2 * box.xi * (zTop - z0) * 6) / 1e6 });
  b.article('clearSheet5', Math.ceil((2 * box.xi * (zTop + 32 - z0)) / 1e5) / 10, `one sheet ${Math.round(2 * box.xi)} × ${Math.round(zTop + 32 - z0)} mm, drilled 2 mm larger than the screws`);
  b.article('sheetScrew', 1, 'clear sheet to the posts and the capping rail, every 250 mm, with a rubber washer');
}

function plants({ b, X, Y, box }) {
  const n = Math.max(3, Math.round(X / 150)), z = box.top - 42;
  for (let i = 0; i < n; i++) {
    const x = -X + 130 + (i * (2 * X - 260)) / (n - 1), h = [170, 260, 140, 220][i % 4], r = [75, 60, 85, 65][i % 4];
    roundShape(b, 'Plant', [x, -Y + 150, z], 2, r * 0.7, h, '#5f8a4c');
    roundShape(b, 'Plant', [x, -Y + 150, z + h * 0.3], 2, r, h * 0.45, ['#6f9c57', '#7fae63', '#5b8a55', '#8aa84f'][i % 4]);
  }
}

/** The wind (m/s) at which it tips with a safety of 1.5, over the brakes of the castors at the back or front. */
function wind(k, soil) {
  const { p, b, Y, box } = k, area = (p.width * (p.height - CASTOR)) / 1e6, arm = (p.height + CASTOR) / 2, hold = Y - 62.5 - 20, solid = p.screen === 'slats' ? 0.9 : 1;
  const q = (v) => 0.625 * v * v * CP * area * solid, v = 14;
  k.limit = Math.min(20, Math.floor(Math.sqrt(((soil + 25) * 9.81 * hold) / 1.5 / (q(1) * arm))));
  k.empty = Math.floor(Math.sqrt((50 * 9.81 * hold) / (q(1) * arm)));    // no safety: ± 50 kg of wood and sheet
  b.tilt({ name: `gust of ${v} m/s square to the screen, planter full`, P: q(v), armLoad: arm, armWeight: hold, extraKg: soil, advice: 'A deeper planter, more soil or a lower screen.' });
  b.bending({ name: `Screen post (gust of ${v} m/s)`, L: (p.height - box.top) / 2 + 50, t: T, w: PW, n: 3, P: q(v) * 1.25, kind: 'cantilever' });
}

function notes({ p, b, X, Y, limit, empty, box }, litres, soil) {
  b.message('info', `It stands firm up to gusts of ± ${limit} m/s with the planter full and all four brakes on. When more is forecast, roll it against the house and turn it edge on to the wind.`);
  b.message('info', `Empty, with the screen on, it blows over at ± ${empty} m/s: fill it with moist soil before the screen goes on, and take the screen off before you empty it. Dry compost weighs half as much.`);
  b.message('info', `Full it weighs ± ${Math.round((soil + 60) / 10) * 10} kg. Roll it with two people on a flat, hard terrace, pushing low against the planter, never against the screen; not over a threshold, a step or a slope.`);
  b.message('info', 'Line the planter with geotextile and leave the gaps in the floor open: wet soil that cannot drain rots the boards.');
  b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
  b.size('front', [-X, 0, 0], [-X, 0, p.height], 'v', 'left', 1);
  b.size('front', [-X, 0, 0], [-X, 0, box.top], 'v', 'left', 0);
  b.size('side', [0, -Y, 0], [0, Y, 0], 'h', 'lower', 0);
  b.infoLine('Outside dimension (W × D × H)', `${p.width} × ${p.depth} × ${p.height} mm`);
  b.infoLine('Soil', `± ${Math.round(litres / 5) * 5} litres, ± ${Math.round(soil / 5) * 5} kg when moist`);
  b.infoLine('Wind', `stands up to gusts of ± ${limit} m/s, planter full and brakes on`);
  b.step('Cut the boards. Screw the walls of the planter round the posts from inside, then the floor boards, 6 mm apart.');
  b.step('Screw two castors under each bearer. Stand both bearers on their wheels, put the brakes on, lay the planter on them and screw it down from above, through the floor boards.');
  b.step('Stand the three screen posts in the planter against the rear posts, plumb, and drill and bolt them through the back.');
  b.step('Roll it to its place and put the brakes on. Line the planter with geotextile, lay 50 mm of gravel, fill up with soil and plant.');
  b.step('Only now that the planter is full: screw the capping rail on the posts.');
  b.step(p.screen === 'slats' ? 'Screw the slats to the posts from the planter side, the same gap between all of them.' : 'Drill the sheet 2 mm larger than the screws. Screw it from behind to the posts and the capping rail, with rubber washers and not too tight: the sheet has to move with the heat.');
}
