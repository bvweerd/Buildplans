// Tiny house: the body of a small house on a bought trailer. The weight decides: 3500 kg is the most a trailer behind a car may
// weigh, so everything is light and the weight is worked out part by part.
import { joistFloor } from '../../../blocks/house/foundation.js';
import { facadeCladding } from '../../../blocks/house/facade.js';
import { insulate } from '../../../blocks/house/insulate.js';
import { brace } from '../../../blocks/house/racking.js';
import { bargeboards, eavesBlocks, roof, STUD_ANCHORS, trusses } from '../../../blocks/house/trusses.js';
import { walls } from '../../../blocks/house/walls.js';
import { finishParameter, number, snowParameter, windParameter } from '../../../blocks/parameters.js';
import { GLASS, glassParameter } from '../../../blocks/window.js';
import { everyShapes } from '../../../core/model.js';
import { GAMMA } from '../../../core/loads.js';
import { template } from '../../../language.js';
import { choice as pick, frames, GROUPS, paintOutside } from '../build.js';
import { layout } from '../layout.js';
import { guard, loft } from './loft.js';
import { chassisBrackets, crossMembers, DECK, drawTrailer, GROSS, TOW, TRAILERS } from './trailer.js';
import { weigh } from './weight.js';

const DEPTH = 2400, WALL = 2140, WS = 95, JOIST = 95, RAFTER = 195, WOOL = 145, ROAD = 2550, G = 9.81;
/** @type {(...a: any[]) => any} */
const choice = pick;
const ROOFS = { low: 25, loft: 45 }, mod = (/** @type {number} */ a, /** @type {number} */ e) => Array.from({ length: e - a + 1 }, (_, i) => a + i).map((m) => [String(m), `M${m} (${m * 100} mm)`]);
const count = (/** @type {string} */ id, /** @type {string} */ label, /** @type {string} */ value, most = 2) => choice(id, label, 'Door and windows', value, [['0', 'none'], ['1', '1'], ['2', '2']].slice(0, most + 1));

/** @type {import('../../../types').Design} */
export default {
  id: 'tinyHouse', name: 'Tiny house on a trailer (preliminary design)', sv: 'Tiny house på släpvagn (preliminär)', category: 'Outbuildings', outside: true, stepKinds: 4, preliminary: true,
  description: 'Insulated shell of a small house on a bought trailer of 3500 kg: floor, walls, roof, door and windows, with a sleeping loft if you like. The weight is worked out part by part and compared with what the trailer may carry. Preliminary: not a drawing to build or drive from unchecked. Not included: interior, kitchen, bathroom, electrics, water and heating.',
  parameters: [
    choice('trailer', 'Trailer (bought)', 'Dimensions', '54', [['54', '5.4 m: may carry 2930 kg'], ['60', '6.0 m: may carry 2870 kg'], ['66', '6.6 m: may carry 2810 kg']], { hint: 'platform 2.44 m wide, total weight 3500 kg; a longer one carries less' }),
    choice('roofShape', 'Roof', 'Dimensions', 'low', [['low', '25°, without a loft'], ['loft', '45°, with a sleeping loft']], { hint: 'the loft makes it 70 cm higher on the road' }),
    number('allowance', 'Weight of interior and belongings', 200, 1500, 500, { unit: 'kg', step: 50, group: 'Load', hint: 'kitchen, stove, water, batteries, beds, people’s things; 500 kg is sober' }),
    choice('doorPlace', 'Door in the long wall', 'Door and windows', 'middle', [['middle', 'middle'], ['left', 'left'], ['right', 'right']]),
    choice('doorB', 'Door width (module)', 'Door and windows', '8', mod(8, 9)),
    choice('swing', 'Door hinge side', 'Door and windows', 'left', [['left', 'left'], ['right', 'right']]),
    count('windowsFront', 'Windows beside the door', '2'), count('windowsRear', 'Windows in the rear wall', '1'), count('windowsGable', 'Window in the rear gable', '1', 1),
    choice('windowB', 'Window width (module)', 'Door and windows', '8', mod(6, 10)), choice('windowH', 'Window height (module)', 'Door and windows', '9', mod(6, 12)),
    glassParameter('double', ['double', 'triple']), snowParameter(), windParameter(), finishParameter('linseedPaint'),
  ],
  groups: () => GROUPS, fixMat: () => 'hotDipGalvanised',
  build(p0, b) {
    const t = TRAILERS[p0.trailer], withLoft = p0.roofShape === 'loft', members = crossMembers(t.length);
    const p = /** @type {any} */ ({ ...p0, length: t.length, depth: DEPTH, wallHeight: WALL, roofPitch: ROOFS[p0.roofShape], overhang: 15 });
    const o = { ws: WS, gap: 28, nTop: 1, zB0: DECK, hS: RAFTER, doorH: 2000, door: { wall: 'front', place: p.doorPlace }, windows: { front: +p.windowsFront, rear: +p.windowsRear, right: +p.windowsGable },
      floor: { midBeam: false, span: 1100, hV: JOIST, joistSpacing: 600, footStep: 900, qEdge: 0 } };
    const c = Object.assign(layout(p, b, o), { chassis: members, ...(withLoft ? { bolts: 1 } : {}), covering: 'seamSteel', sheets: true, battenFoot: 45 });
    drawTrailer(b, t);
    joistFloor(c);
    const brackets = chassisBrackets(c, members, c.joistX);
    walls(c);
    const { openings, L } = c, xi = c.X - c.tF - WS, yi = c.yw - WS;
    brace(c, [
      { name: 'front', A: c.YFront, u0: -xi, u1: xi, open: openings.front, wide: DEPTH }, { name: 'rear', A: c.YBack, u0: -xi, u1: xi, open: openings.rear, wide: DEPTH },
      { name: 'left', A: c.ALeft, u0: -yi + 12, u1: yi - 12, open: openings.left, wide: L }, { name: 'right', A: c.ARight, u0: -yi + 12, u1: yi - 12, open: openings.right, wide: L },
    ]);
    trusses(c); eavesBlocks(c); roof(c); facadeCladding(c); bargeboards(c);
    frames(c, { doorType: 'insulated', windowType: 'swinging' });
    const insulation = insulate(c, { floor: JOIST, rafters: WOOL });
    b.article('zincSheet', Math.ceil(insulation.plan * 1.15), 'under the floor frame, against mice and road water; lay it on the chassis before the frame, joints glued');
    const l = withLoft ? loft(c) : null;
    if (l) guard(c, l);
    paintOutside(b);
    strength(c, l);
    const w = weigh(c, { insulation, rafters: WOOL, allowance: p.allowance, trailer: t });
    road(c, w, brackets);
    describe(c, t, l);
    weightMessages(b, w, p);
    messages(b, l);
    steps(b, c, l);
  },
};

function strength(c, l) {
  const { b, ts, ca, qRafter, qRoof, Y, ov, yw } = c, own = { grade: 'C24', duration: 'medium', serviceClass: 2, consequence: 'high' };
  b.bending({ name: 'Roof rafter (roof + snow)', L: Y / ca, t: RAFTER, w: ts, n: 1, P: (0.625 * qRafter * ca * Y) / GAMMA.q, ...own });
  if (l) b.bending({ name: 'Tie beam under the loft (1.5 kN/m²)', L: 2 * (yw - WS), t: 145, w: ts, n: 1, P: 0.625 * 1.8e-3 * 600 * 2 * l.half, ...own });
  b.bending({ name: 'Floor joist between the beams of the chassis', L: 1100, t: JOIST, w: ts, n: 1, P: 0.625 * 2.5e-3 * 600 * 1100, ...own });
  b.bending({ name: 'Edge beam between two cross members', L: 900, t: JOIST, w: ts, n: 1, P: 0.625 * (qRoof * 1e-3 * (Y + ov) + 2.5e-3 * 300) * 900, ...own });
  for (const o of Object.values(c.openings).flat()) { const w = o.u1 - o.u0 + 2 * ts; b.bending({ name: 'Header over an opening (roof + snow)', L: w, t: o.hO, w: ts, n: o.plies, P: 0.625 * o.q * w, ...own }); }
  if (c.tension > c.holds) b.message('error', template('Thrust: the snow pushes the rafters apart with {tension} kN, the carriage bolts of the tie hold {holds} kN. Choose the steeper roof.', { tension: c.tension.toFixed(1), holds: c.holds.toFixed(1) }), 'strength.failure');
}

/** Braking, bends and wind on the road: 0.8 and 0.5 of the weight (the usual values for securing a load, EN 12195-1). */
function road(c, w, brackets) {
  const { b, L, D, zRidge, bracing } = c, kN = (w.load * G) / 1000, brake = 0.8 * kN, bend = 0.5 * kN, each = 4;       // kN per bolt M12: steel on timber, one shear plane, design value
  const hold = brackets * each;
  b.infoLine('Fixing to the chassis', `${brackets} steel angles with a bolt M12, together ${hold} kN; braking asks ${brake.toFixed(0)} kN, a bend ${bend.toFixed(0)} kN`);
  if (hold < brake) b.message('error', 'The bolts to the chassis do not hold the house when you brake: a lighter house is needed.', 'strength.failure');
  // the upper half of the house pushes the walls out of square: lengthwise on both long walls, across on both gables
  const along = bracing.front + bracing.rear, across = bracing.left + bracing.right, f = [(0.8 * kN) / 2, (0.5 * kN) / 2];
  b.infoLine('Racking on the road', `lengthwise ${f[0].toFixed(1)} kN, the plywood holds ${along.toFixed(1)} kN; across ${f[1].toFixed(1)} kN, it holds ${across.toFixed(1)} kN`);
  if (along < f[0] || across < f[1]) b.message('error', 'The plywood on the walls is too short for braking and bends: choose fewer or narrower windows.', 'strength.failure');
  // overturning in a bend about the middle of the tyres, without wind and with a gust of 20 m/s from the side at 80 km/h
  const half = 1.09, chassis = w.total - w.load, zg = (w.load * (DECK + (zRidge - DECK) * 0.42) * 1e-3 + chassis * 0.45) / w.total, all = (w.total * G) / 1000;
  const gust = (/** @type {number} */ v) => (0.5 * 1.25 * ((80 / 3.6) ** 2 + v * v) * 1.2 * (v / Math.hypot(v, 80 / 3.6)) * L * (zRidge - DECK) * 1e-6) / 1000;
  const limit = (/** @type {number} */ v) => Math.max(0, (all * half - (gust(v) * (DECK + zRidge)) / 2000) / (all * zg));
  b.infoLine('Tipping in a bend', `from ± ${limit(0).toFixed(2)} times its own weight sideways (an ordinary car reaches 0.8); at 80 km/h with a side wind of 10 m/s from ${limit(10).toFixed(2)}, of 20 m/s from ${limit(20).toFixed(2)}`);
  if (limit(20) < 0.3) b.message('warning', 'A gust of 20 m/s from the side can blow this house over in a bend: do not drive with more than 10 m/s of wind, and slow down on bridges and open fields.', 'stability.road');
  const wide = Math.max(...everyShapes(b).filter((/** @type {any} */ d) => !/^(Trailer|Jockey|Corner steady)/.test(d.name)).flatMap((/** @type {any} */ d) => [...d.lower, ...d.upper].map((q) => Math.abs(q[1]))));
  b.infoLine('Size on the road', `${Math.round(2 * wide)} mm wide (at most ${ROAD}), ${Math.round(zRidge + 6)} mm high, ${Math.round(L + 88 + TOW + 180)} mm long with the drawbar`);
  if (2 * wide > ROAD + 0.5) b.message('error', template('Wider than {max} mm: parts stick out to {w} mm.', { max: ROAD, w: Math.round(2 * wide) }), 'design');
  if (D > 2440) b.message('error', 'The walls do not stand on the trailer.', 'design');
}

function weightMessages(b, w, p) {
  if (w.left < 0) b.message('error', template('Too heavy: house and interior weigh {load} kg, the trailer may carry {room} kg. Choose a shorter trailer, the lower roof, fewer windows, double glass or less interior.', { load: Math.round(w.load), room: w.room }), 'design');
  else if (w.left < 0.05 * w.load) b.message('warning', template('Only {left} kg to spare: timber can weigh 10 % more than calculated, so count on being too heavy. Save weight before you build.', { left: Math.round(w.left) }), 'design');
  b.message('warning', `Weigh before you drive: on a weighbridge as a bare shell, and again complete with your things. The calculated weight can be 10 % off, and ${GROSS} kg is the limit for the whole trailer. Too heavy is illegal and breaks tyres, axles and brakes.`);
  if (p.allowance < 400) b.message('info', 'Less than 400 kg for the interior is very little: a small kitchen with a fridge weighs 120 kg, 100 litres of water 100 kg, a wood stove with flue 90 kg, a bed with mattress 60 kg.');
}

function describe(c, t, l) {
  const { p, b, L, D, X, Y, zRidge, zTop, zV, hV } = c, tp = 12, inside = [L - 2 * (c.tF + WS + tp), D - 2 * (c.tF + WS + tp)];
  b.infoLine('Outside dimension', `${L} × ${D} mm, ridge ${Math.round(zRidge)} mm above the road`);
  b.infoLine('Room inside', `${inside.map(Math.round).join(' × ')} mm (${((inside[0] * inside[1]) / 1e6).toFixed(1)} m²), ${WALL} mm to the ties`);
  if (l) b.infoLine('Loft', `${Math.round(l.x1 - l.x0)} mm deep, ${Math.round(l.head)} mm under the rafters at the ridge: for lying and sitting bent`);
  b.infoLine('Walls', `studwork 45 × ${WS} c/c 600 with wool, plywood 12 mm inside, horizontal cladding 22 × 95 on battens 28 × 45`);
  b.infoLine('Roof', `${p.roofPitch}°, rafters 45 × ${RAFTER} with ${WOOL} mm wool and 50 mm of air, standing seam steel`);
  b.infoLine('Floor', `joists 45 × ${hV} c/c 600 on the chassis, wool, boards 28 mm`);
  b.infoLine('Glass', GLASS[p.glass].name);
  b.size('front', [-X, 0, DECK], [X, 0, DECK], 'h', 'lower', 0);
  b.size('front', [-X, 0, 0], [-X, 0, zRidge], 'v', 'left', 0);
  b.size('front', [X, 0, 0], [X, 0, DECK], 'v', 'right', 0);
  b.size('side', [0, -Y, 0], [0, Y, 0], 'h', 'lower', 0);
  b.size('side', [0, -Y, zV], [0, -Y, zTop], 'v', 'left', 0);
  return t;
}

function messages(b, l) {
  b.message('warning', 'Preliminary design: have the structure, the fixing to the chassis and the weight checked by a structural engineer and by the maker of the trailer. Never weld on the chassis or drill in it without his consent.', 'preliminary');
  b.message('warning', 'Before it goes on the road the trailer with its body has to be approved (registreringsbesiktning). Ask the inspection company before you start what it wants to see: weights, lights, marking, and proof of how the house is fixed.');
  b.message('info', `Size in Sweden: kept within ${ROAD} mm of width. There is no legal height, but lower bridges than 4.5 m are signposted and ferries, petrol stations and trees are lower still: plan the route${l ? '; above 4 m many garages and gateways are closed to you' : ''}.`);
  b.message('info', `Driving licence and car: a trailer of ${GROSS} kg asks for licence BE and a car that is registered for pulling ${GROSS} kg; few can. Usually a haulier moves it. At most 80 km/h, brakes and breakaway cable working. Slowly through every bend, and not with more than 10 m/s of wind.`);
  b.message('info', 'Placing it on land: in Sweden a tiny house that stays in one place counts as a building, wheels or not, and often needs a building permit. Ask the municipality first, and the owner of the land.');
  b.message('info', 'Divide the weight: kitchen, water and batteries over the axles and on both sides of the middle, nothing heavy at the back end. Measure the weight on the tow ball and keep it between 75 and 150 kg, or what car and coupling allow: too little makes the trailer sway.');
  b.message('info', 'Ventilation: this small and tight house needs an air inlet in two walls and an extract fan, or it will be damp and dangerous with gas or a stove. Fit linked smoke alarms and a carbon monoxide alarm.');
  b.message('info', 'Wood stove: only a small one that is tested for this, with its own air from outside and a flue as its maker asks. It needs approval of its own by a chimney sweep and the municipality, and it weighs 60 to 120 kg.');
  if (l) b.message('warning', 'Sleeping in the loft: the only way out is the ladder. Put a roof window to climb out of in this part of the roof (not in this drawing), or sleep downstairs. Fasten the ladder, and no children under 6 in the loft. Nobody and nothing loose up there on the road.');
  b.message('info', 'Left out: inner ceiling, interior, kitchen, bathroom, electrics, water, heating, ladder and steps to the door. Nobody rides in the house; close and lock door and windows, and take the corner steadies up before driving.');
}

function steps(b, c, l) {
  b.step('Order the trailer first. Measure its platform, the height and the place of the cross members, and put it level on its steadies, not on the tyres.');
  b.step('Lay the steel sheet on the chassis, build the floor frame on it and bolt it to the cross members with the steel angles. Let the sheet stand out to the edge of the platform and glue a flashing over that edge, turned up behind the cladding, so rain runs off. Wool between the joists, then the floorboards.');
  b.step('Make the walls flat on the floor: bottom rail, studs, top rail, king and jack studs with a double header at every opening. Raise them, plumb them and screw the corners.');
  b.step('Staple the vapour barrier on the inside of all four walls and screw the plywood over it, with the spacing from the info: on the road this keeps the house square. Glue is not needed, but leave out no screw.');
  b.step('Make the trusses on the ground: two rafters and a tie with carriage bolts and nail plates. Set them straight above the studs, with a storm anchor at both ends of every truss, and close the eaves with blocks and mesh.' + (c.studAnchors ? ' ' + STUD_ANCHORS : ''));
  if (l) b.step('Screw the loft boards on the ties from below, and make the guard at the edge.');
  b.step('Roof boarding, underlay, drip edges and the steel roof in full lengths from eaves to ridge. Then the fascias. No gutters: they make the house too wide for the road.');
  b.step('When the roof is tight: wool between the studs from the outside, wind barrier, battens and cladding with one screw per stud; corner boards. Last the bargeboards on the gables, over the top boards and pushed up behind the drip edge. Set door and windows, paint everything.');
  b.step('Drive to a weighbridge with the bare shell. Work out from the result what the interior may weigh, and only then buy it.');
  b.step('After the first 50 km: tighten the bolts to the chassis and the wheel nuts, and look for cracks and doors that stick.');
}
