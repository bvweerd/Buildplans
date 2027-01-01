// Guest house of at most 30 m²: insulated walls, floor and ceiling, escape window, room for a wet room (not designed here).
import { buildHouse, choice, common, describe, GROUPS, steps } from './build.js';
import { doorstepMessage } from '../../blocks/stairs.js';
import { layout } from './layout.js';

const q = common({ length: [4000, 8000, 7000], depth: [3600, 5400, 4200], wallHeight: [2400, 2450], pitch: 20, glass: 'triple', windowB: '10', windowH: '12' });
const count = (id, label, value) => choice(id, label, 'Door and windows', value, [['0', 'none'], ['1', '1'], ['2', '2']]);

/** Clear opening of a side-hung window of m × 100 mm: frame 2 × 45, play 20 and the thickness of the open sash. */
const clear = (m) => +m * 100 - 20 - 90 - 50;

export default {
  id: 'guestHouse', name: 'Guest house (preliminary design)', sv: 'Attefallshus (preliminär)', category: 'Outbuildings', outside: true, stepKinds: 4,
  description: 'Preliminary design of an insulated timber-framed guest house on footings, 29 m² and under 4 m high as standard. Not a drawing to submit or build from unchecked: a structural engineer checks foundation and structure, the municipality the permit; wet room, water and electrics are work for certified firms.',
  parameters: [
    ...q.size,
    choice('wallType', 'Insulation in the walls', 'Layout', 'w195', [['w145', '145 mm (summer and weekends)'], ['w195', '195 mm (all year)']]),
    choice('doorPlace', 'Door in the front wall', 'Door and windows', 'middle', [['middle', 'middle'], ['left', 'left'], ['right', 'right']]),
    ...q.door,
    count('windowsFront', 'Windows in the front wall', '2'), count('windowsRear', 'Windows in the rear wall', '1'), count('windowsLeft', 'Windows in the left gable', '1'), count('windowsRight', 'Windows in the right gable', '0'),
    ...q.window.map((r) => ({ ...r, isVisible: (p) => ['windowsFront', 'windowsRear', 'windowsLeft', 'windowsRight'].some((k) => p[k] !== '0') })),
    ...q.load,
  ],
  groups: () => GROUPS, fixMat: () => 'hotDipGalvanised',
  build(p, b) {
    const o = {
      ws: p.wallType === 'w145' ? 145 : 195, gap: 28, qFloor: 2, minJoist: 195, insulated: true, doorType: 'insulated', windowType: 'swinging',
      door: { wall: 'front', place: p.doorPlace }, windows: { front: +p.windowsFront, rear: +p.windowsRear, left: +p.windowsLeft, right: +p.windowsRight },
    };
    const c = buildHouse(layout(p, b, o), o), m2 = (c.L * c.D) / 1e6;
    describe(c, { use: 'guest', insulated: true });
    escape(b, c);
    doorstepMessage(b, c.zV);
    if (m2 > 30) b.message('warning', `Footprint ${m2.toFixed(1)} m²: larger than the 30 m² that are free of a building permit inside a detailed plan. Make the house shorter or less deep, or apply for a permit.`, 'permit.plan');
    b.message('info', 'Permit in Sweden: a guest house without a kitchen and bathroom of its own counts as an outbuilding, one that is a complete dwelling as a komplementbostadshus; the limits for size and height are the same (PBL chapter 9 sections 4 and 5, since 1 December 2025). It has to be smaller than the main house. Water, drains, ventilation or a stove have to be notified (anmälan) and wait for the starting clearance (startbesked).', 'permit.info');
    b.message('info', 'Energy: the Swedish energy rules (BFS 2026:9) do not apply to a building with less than 50 m² of heated floor. For comparison, parts of larger buildings may reach at most 0.18 (wall), 0.13 (roof) and 0.15 (floor) W/m²K when they are altered.', 'insulation');
    b.message('info', 'Wet room: let a certified firm build it (waterproofing by the industry rules, floor drain, falls, extract fan) and strengthen the floor under it. Electrics are work for a registered electrical installer, water and drains for a certified plumber. Fit smoke alarms.');
    b.message('info', 'Not in the lists: inner lining, ceiling, floor covering, inner walls, kitchen, heating. The bracing sheets on the walls stay under the lining; the vapour barrier goes on the warm side in front of them, unbroken.');
    b.infoLine('Room inside', `${Math.round(c.L - 2 * (c.tF + c.ws))} × ${Math.round(c.D - 2 * (c.tF + c.ws))} mm (${(((c.L - 2 * (c.tF + c.ws)) * (c.D - 2 * (c.tF + c.ws))) / 1e6).toFixed(1)} m²), ${p.wallHeight} mm to the ties, before lining`);
    steps(b, c, { insulated: true });
  },
};

/** Escape through a window: BFS 2024:7 chapter 2 section 26 (0.50 wide, 0.60 high, together 1.50 m, sill at most 1.20 m), read 2026-12-26. */
function escape(b, c) {
  const { p } = c, n = Object.values(c.openings).flat().filter((o) => o.kind === 'window').length, w = clear(p.windowB), h = clear(c.rH / 100);
  b.infoLine('Escape window', n ? `clear opening ± ${w} × ${h} mm, sill ${c.apronRail} mm above the floor` : 'none');
  if (!n || w < 500 || h < 600 || w + h < 1500 || c.apronRail > 1200) b.message('warning', 'Escape: a room to sleep in needs a second way out. A window for that opens without a key, stays open, is at least 0.50 m wide and 0.60 m high (together at least 1.50 m) and has its sill at most 1.20 m above the floor (BFS 2024:7). Choose a larger window.', 'escape');
  else b.message('info', 'Escape: every room to sleep in needs its own escape window; these windows are large enough (BFS 2024:7: 0.50 m wide, 0.60 m high, together 1.50 m, sill at most 1.20 m).', 'escape');
}
