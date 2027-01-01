// Mobile outdoor kitchen with a kamado: the frame of blocks/kamadoUnit.js on two bolsters with big wheels, and one lid with gas
// springs over everything (kamadoLid.js).
import { freeHeight } from '../../blocks/basis.js';
import { kamadoDoors, kamadoFrame, kamadoOf, kamadoParameters, kamadoStrength, kamadoTexts, kamadoWalls, lowestTop, showKamado, unitSizes } from '../../blocks/kamadoUnit.js';
import { pushInfo } from '../../blocks/moving.js';
import { finishParameter, fixMatParameter, number } from '../../blocks/parameters.js';
import { roundShape } from '../../blocks/roundShape.js';
import { volume } from '../../core/geo.js';
import { buildLid, fixedBack, lidAxes, lidClearance, lidHardware, lidSizes } from './kamadoLid.js';

const S = 45, WHEEL = 232, Z0 = WHEEL + S, BEAM = 95;
/** Gust in m/s and its pressure in N/mm² on the open lid (cp 1.3 on a free screen). */
const GUST = 10, press = (v) => 1.3 * 0.625 * v * v * 1e-6;

export default {
  id: 'kamadoCart', name: 'Mobile kamado kitchen with a big lid', sv: 'Mobilt utekök för kamado med stort lock', category: 'Yard & outdoor living', outside: true,
  description: 'Kitchen on wheels with a kamado sunk in the worktop. One big lid on gas springs covers it all, kamado included; open, it is a shelf, a screen and a short canopy behind the cook.',
  parameters: [
    ...kamadoParameters(),
    { id: 'side', label: 'Worktop and cabinet', group: 'Layout', type: 'choice', defaultValue: 'right', options: [{ value: 'left', label: 'Left of the kamado' }, { value: 'right', label: 'Right of the kamado' }] },
    number('cabinetWidth', 'Clear width of the cabinet', 350, 700, 400),
    number('workHeight', 'Height of the worktop', 850, 1000, 900),
    { id: 'lid', label: 'Show the lid', group: 'Layout', type: 'choice', defaultValue: 'open', options: [{ value: 'open', label: 'Open' }, { value: 'closed', label: 'Closed' }], hint: 'only for the model and the drawings; the cart stays the same' },
    { id: 'shelves', label: 'Shelves above the bottom, per cabinet', group: 'Layout', type: 'number', unit: '', min: 0, max: 1, step: 1, defaultValue: 1 },
    { id: 'bayDoors', label: 'Doors in front of the kamado, for the rain', group: 'Layout', type: 'tick', defaultValue: true, hint: 'always open while it burns' },
    fixMatParameter('hotDipGalvanised'), finishParameter('woodOil'),
  ],
  groups: () => ['pressureTreated', 'deckingBoards', 'panel'],
  build(p, b) {
    const low = lowestTop(p, Z0 + 20);
    if (p.workHeight < low) { b.adjusted(`Height of the worktop ${p.workHeight} → ${low} mm: this kamado reaches ${kamadoOf(p).low} mm below the worktop, and its shelf has to stay above the wheels.`); p = { ...p, workHeight: low }; }
    const s = p.side === 'left' ? -1 : 1, open = p.lid === 'open';
    const k = Object.assign(unitSizes(p, { sides: [{ s, W: p.cabinetWidth }], z0: Z0, zb: Z0, back: 115 }), { zFace: Z0 + BEAM, zWall: Z0 + 2, zLine: Z0 + 2, onBolster: true });
    base(b, k, s);
    kamadoFrame(b, k, { shelves: p.shelves, walls: true, rearBeam: () => hingeBeam(b, k) });
    kamadoWalls(b, k, { closedBack: true });
    const q = lidSizes(k), A = lidAxes(b, q, open);
    fixedBack(b, k, q);
    kamadoDoors(b, k, s > 0 ? k.e + S : -k.e - S - p.cabinetWidth, s > 0 ? k.e + S + p.cabinetWidth : -k.e - S, 'Cabinet door');
    if (p.bayDoors) kamadoDoors(b, k, -k.e, k.e, 'Door in front of the kamado');
    const cart = b.parts.reduce((t, d) => t + volume(d) * 1e-9 * b.cat.density(d.group), 0) + 45;   // stone tile, boards, wheels and screws
    showKamado(b, k);
    const body = buildLid(b, k, q, A), g = lidHardware(b, k, q, A, body, open);
    pushHandles(b, k, s);
    for (const e of [-1, 1]) lidCatch(b, k, e, open);
    kamadoStrength(b, k);
    const w = stability(b, k, q, body, g, cart);
    texts(b, p, k, q, { body, g, w, cart, open });
  },
};

/** Two bolsters with the wheels, and the long base beams on them. The heavy end stands on the fixed wheels. */
function base(b, k, s) {
  const { ends, yi } = k, [x0, x1] = [-ends[0].post, ends[1].post], Y = yi + S;
  b.begin('Undercarriage', 'bolsters across, long beams on top; the wheels last');
  k.bolster = [x0, x1 - 145];
  for (const [i, x] of k.bolster.entries()) {
    b.block({ name: 'Bolster', section: '45x145', min: [x, -Y, WHEEL], max: [x + 145, Y, Z0], remark: 'flat, under the posts' });
    for (const f of [-1, 1]) for (const dx of i ? [30, 85] : [60, 115]) b.screw({ pos: [x + dx, f * (yi + S / 2), WHEEL], dir: [0, 0, 1], through: S, receive: BEAM, insertion: 55, type: 'structuralScrew6', label: 'bolster–base beam (from below)' });
    const fixed = (i === 0) === (s > 0);
    for (const f of [-1, 1]) wheel(b, x + 72.5, f * (Y - 60), f, fixed);
  }
  for (const f of [-1, 1]) {
    b.block({ name: 'Base beam', section: '45x95', min: [x0, f > 0 ? yi : -Y, Z0], max: [x1, f > 0 ? Y : -yi, Z0 + BEAM] });
    const W = k.sides[0].W, e = k.e, xs = s > 0 ? [-e - S, e, e + S + W] : [-e - 2 * S - W, -e - S, e];
    for (const x of xs) for (const z of [22, 72]) b.screw({ pos: [x + S / 2, f * (yi - 70), Z0 + z], dir: [0, f, 0], through: 70, receive: S, insertion: 30, type: 'structuralScrew5', label: 'post–base beam (from inside)' });
  }
  b.end();
  k.track = Y - 60;
}

function wheel(b, x, y, f, fixed) {
  roundShape(b, 'Wheel (bought)', [x + (fixed ? 0 : 35), y - 20, 100], 1, 100, 40, '#26272a');
  b.hardware({ id: fixed ? 'castorFixed200' : 'castor200', pos: [x, y, WHEEL], n: [0, 0, -1], as: [1, 0, 0], size: [140, 110, 4], colour: '#8a8d91', label: fixed ? 'fixed wheel Ø200' : 'swivel wheel Ø200 with brake', explanation: 'plate with 4 bolts M8 × 70 through the bolster' });
  for (const d of [-28, 24]) b.cladding({ name: 'Wheel fork', poly: [[x - 25, y + d, 228], [x + 25, y + d, 228], [x + (fixed ? 15 : 50), y + d, 90], [x + (fixed ? -15 : 20), y + d, 90]], n: [0, 1, 0], as: [0, 0, 1], t: 4, colour: '#8a8d91' });
}

/** Two handles on the posts at the end with the swivel wheels. */
function pushHandles(b, k, s) {
  for (const f of [-1, 1]) b.hardware({ id: 'pullHandle', pos: [s * (k.ends[s > 0 ? 1 : 0].post + 22), f * (k.yi - 35), k.H - 300], n: [s, 0, 0], as: [0, 0, 1], size: [150, 30, 3], label: 'push handle', explanation: 'screws through the end boards into the post' });
}

/** Bracket flush with the side of the lid, with a storm hook: keeps the shut lid down in a storm and while the cart rolls. */
function lidCatch(b, k, s, open) {
  const x = s * (k.ends[s > 0 ? 1 : 0].post + 22), y = -(k.yi - 35), z = k.H - 45;
  b.block({ name: 'Catch bracket', section: '45x95', min: [Math.min(x, x + s * 95), y - 22.5, z - 155], max: [Math.max(x, x + s * 95), y + 22.5, z], chamfer: { direction: [s, 0, -1], size: 45 }, remark: 'flush with the outside of the lid' });
  // clear of the seams between the end boards
  const row = k.H - 36 - k.zWall + 4, step = row / Math.ceil(row / 124), clear = (d, by) => { let v = d; for (let r; (r = (z - v - k.zWall) % step) < 8 || r > step - 12;) v += by; return v; };
  for (const d of [clear(80, -2), clear(125, 2)]) b.screw({ pos: [x - s * 67, y, z - d], dir: [s, 0, 0], through: 67, receive: 95, insertion: 53, type: 'structuralScrew6', label: 'post–catch bracket (from inside)' });
  b.hardware({ id: 'cabinHook', pos: [x + s * 95, y, open ? z - 50 : z + 2], n: [s, 0, 0], as: [0, 0, 1], size: [80, 12, 5], label: 'storm hook (lid)', explanation: 'keeps the shut lid down in the wind and while the cart rolls' });
}

/** Flat beam under the rear edge of the worktop: the studs of the fixed back are screwed to it. */
function hingeBeam(b, k) {
  const { yi, H, ends } = k, [x0, x1] = [-ends[0].post, ends[1].post], z = H - 34 - S;
  b.block({ name: 'Hinge beam', section: '45x70', min: [x0, yi + S, z], max: [x1, yi + S + 70, H - 34], remark: 'flat against the rear rail, flush with the edge of the worktop; the back studs go on it' });
  const n = Math.ceil((x1 - x0 - 200) / 300);
  for (let i = 0; i <= n; i++) for (const d of [-14, 14]) b.screw({ pos: [freeHeight(b, (x) => [x, yi, z + 22], [0, 1, 0], x0 + 100 + (i * (x1 - x0 - 200)) / n + d), yi, z + 22], dir: [0, 1, 0], through: S, receive: 70, insertion: 45, type: 'structuralScrew5', label: 'rear rail–hinge beam (from inside)' });
}

/** Tipping backwards with the lid open, and the stays. Own weights: the kamado as light as it is sold, or not placed yet. */
function stability(b, k, q, body, g, cart) {
  const Y = k.track, back = q.yH + body.cw, area = (q.u1 - q.u0) * q.vF, high = q.zH + q.vF / 2, kam = k.m.kg[0] + 20;
  const rest = (m) => (m * Y - body.kg * (back - Y)) / (m + body.kg);                    // lever of the whole weight to the rear wheels
  const full = cart + kam, P = press(GUST) * area;
  b.tilt({ name: `a gust of ${GUST} m/s (fresh breeze) against the open lid, from the front`, P, armLoad: high, kg: full + body.kg, armWeight: rest(full), advice: 'Choose a lower worktop or a wider cabinet, and close the lid when it blows.' });
  b.tilt({ name: 'opening the lid before the kamado is in place, 50 N on its edge', P: 50, armLoad: q.zH + q.vF, kg: cart + body.kg, armWeight: rest(cart), advice: 'Place the kamado before you hang the lid.' });
  b.tilt({ name: 'pushing the closed cart against a kerb (200 N)', P: 200, armLoad: k.H, kg: full + body.kg, armWeight: Y });
  const lift = ((full + body.kg) * 9.81 * rest(full)) / 1.5 / high / area;                  // N/mm² with safety 1.5
  const F = g.stay((P * q.vF) / 2 / 1000);
  return { gust: Math.sqrt(lift / 1.3 / 0.625 * 1e6), F, P, total: cart + body.kg + k.m.kg[1] };
}

function texts(b, p, k, q, { body, g, w, cart, open }) {
  const { H, m, xe, yF, yR } = k, c = lidClearance(k, q), n = (x) => Math.round(x / 5) * 5, L = q.u1 - q.u0 + 74;
  kamadoTexts(b, p, k);
  b.infoLine('Outside dimension (L × D × H)', `${Math.round(L)} × ${Math.round(q.vF + 60)} × ${Math.round(q.zH + q.zT(0) + 25)} mm`);
  b.infoLine('With the lid open', `${Math.round(q.vF + q.zT(0) + 60)} mm deep and ${Math.round(q.zH + q.vF + 45)} mm high`);
  b.infoLine('Weight', `cart ± ${Math.round(cart)} kg, lid ± ${Math.round(body.kg)} kg, with a kamado of ${Math.round(m.kg[1])} kg ± ${Math.round(w.total)} kg in all, on four wheels of 200 kg each`);
  pushInfo(b, w.total);
  b.infoLine('Gas springs', `2 × ${g.F} N at 20 °C, 540 mm long, stroke 230 mm; the lid presses them in to ${Math.round(g.short)} mm and pulls them out to ${Math.round(g.long)} mm`);
  b.infoLine('Force on the edge of the lid', `lift ${n(g.lift)} N (${n(g.liftCold)} N at −10 °C, ${n(g.without)} N without springs); past ${Math.round(g.stands)}° it stays open by itself; ${n(g.back)} N to pull it back`);
  b.infoLine('Room round the kamado', `closed ${c.cap} mm above the cap; open ± ${c.screen} mm from the dome to the screen, ± ${c.vent} mm from the cap to the canopy, ${Math.round(g.heat)} mm from the bowl to the gas spring`);
  b.infoLine('Wind on the open lid', `the cart stands up to gusts of ± ${Math.floor(w.gust)} m/s with the brakes on (safety 1.5); each stay then carries ± ${n(w.F)} N`);
  b.message('warning', 'Shut the lid only when the kamado is completely cold: 8 to 12 hours after the last fire, vents closed. Never cook, smoulder or store hot ash under it: fire and carbon monoxide.', 'kamado.lidCold');
  b.message('warning', `Before you light the fire: lid fully open, both stays locked, brakes on${p.bayDoors ? ', the doors in front of the kamado open and hooked back' : ''}. The stays hold the lid, not the gas springs: springs lose pressure over the years and in the cold.`, 'kamado.lidLock');
  b.message('warning', `Shut the lid when gusts pass ${Math.min(GUST, Math.floor(w.gust))} m/s, with the fire out; until then turn the back of the lid to the wind. It weighs ${Math.round(body.kg)} kg: keep children away, and work it by the handles on both sides.`, 'kamado.lidWind');
  if (!g.fits || !g.reaches) b.message('error', 'The lid is too heavy or too low for shop gas springs. Choose a narrower cabinet or a smaller kamado.', 'kamado.springs');
  if (g.most > 200) b.message('warning', `Work the lid with two people: the largest force on its edge is ${n(g.most)} N.`, 'kamado.lidHeavy');
  b.message('info', `Other springs: weigh the finished lid at its front edge with a luggage scale. The scale should read about ${Math.round(g.without / 9.81)} kg with the springs off. For every kilo more or less choose ${Math.round((g.ideal / g.without) * 9.81)} N more or less per spring, with the same length and stroke. Does it spring open by itself on a warm day, take a lighter pair; is it heavy in the frost, a stronger one.`, 'kamado.otherSprings');
  b.message('info', `The gas springs may not get hotter than 80 °C: they sit at the ends, at least ${Math.round(g.heat)} mm from the bowl. Mount them with the thin rod down when the lid is shut, and never drill or open one.`, 'kamado.springHeat');
  b.message('info', 'The lid turns backwards: leave room behind the cart, away from walls, hedges and the neighbours. The open shelf in the lid carries spice jars and tongs, at most 5 kg; empty it before you shut the lid.', 'kamado.lidRoom');
  b.message('info', 'Roll the cart over firm paving only, lid shut and hooked, kamado cold and its dome fastened, with two people; over a kerb or a door sill on boards. Brush off snow deeper than 200 mm.', 'kamado.roll');
  sizes(b, k, q, open);
  b.step('Measure your own kamado, with its hinge and handle, and change the settings when it differs. Buy the gas springs last, when you have weighed the lid.');
  b.step('Screw the bolsters under the base beams and bolt the wheels on: the fixed ones under the kamado, the swivel wheels with brakes at the other end.');
  b.step('Make the two end walls flat: two posts with the boards on, screwed from inside. Then the other pair of posts and the cross rails; fix the shelf rails with bolts (coach screws in an end wall). Stand all pairs on the bolsters between the beams and screw on the long rails and, from inside, the hinge beam. The ledges for the plate come after it.');
  b.step('Lay the shelves (the bottom shelf from above, it lies on the bolster) and the worktop, screwed from below, before the face stiles go under the front rail. Then the face stiles, the back boards, and the low fixed back: first the packing blocks on the base beam, then the back studs. The doors last.');
  b.step('Cut the round hole in the two halves of the fibre cement plate with a jigsaw and a hard-metal blade, outdoors, with a P3 dust mask.');
  b.step('Assemble the lid on the worktop: frames, walls from inside, roof boards, EPDM and drip edges, and the heat shield on washers.');
  b.step(`Hang the lid on its hinges while it is shut. Open it with two people, prop it, fit the locking stays, and only then the gas springs. Bring it down slowly the first time and check that the springs keep some stroke (${Math.round(g.short)} mm shut, at least 318).`);
  b.step('Lift in the kamado with two or three people, brakes on. Shut the lid by hand, fasten the two storm hooks, and check the room above the cap and behind the hinge.');
}

function sizes(b, k, q, open) {
  const { xe, yF, yR, H, m } = k;
  b.size('front', [q.u0 - 17, 0, 0], [q.u1 + 17, 0, 0], 'h', 'lower', 1); b.size('front', [-k.e, 0, 0], [k.e, 0, 0], 'h', 'lower', 0);
  b.size('front', [xe[0], 0, 0], [xe[0], 0, H], 'v', 'left', 0);
  b.size('front', [xe[0], 0, 0], [xe[0], 0, open ? q.zH + q.vF + 17 : q.zH + q.zT(0)], 'v', 'left', 1);
  b.size('side', [0, yF, 0], [0, yR, 0], 'h', 'lower', 0);
  if (open) b.size('side', [0, yF, 0], [0, q.yH + q.zT(0), 0], 'h', 'lower', 1);
  b.size('side', [0, yR, H - m.low], [0, yR, H], 'v', 'right', 0);
}
