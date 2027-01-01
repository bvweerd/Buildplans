// Building of the large timber-framed buildings from the house blocks, and what they share in checks, messages and texts.
import { buildDoor } from '../../blocks/door.js';
import { buildWindow, GLASS, glassParameter } from '../../blocks/window.js';
import { footings, footingStep } from '../../blocks/footings.js';
import { facadeCladding } from '../../blocks/house/facade.js';
import { joistFloor, slab } from '../../blocks/house/foundation.js';
import { doubleGate, sectionalDoor } from '../../blocks/house/gate.js';
import { insulate } from '../../blocks/house/insulate.js';
import { brace } from '../../blocks/house/racking.js';
import { bargeboards, eavesBlocks, roof, STUD_ANCHORS, trusses } from '../../blocks/house/trusses.js';
import { walls } from '../../blocks/house/walls.js';
import { translated } from '../../blocks/moveTo.js';
import { finishParameter, number, snowParameter, windParameter } from '../../blocks/parameters.js';
import { reportPermit, reportPreliminary } from '../../blocks/permit.js';
import { GAMMA, GROUND } from '../../core/loads.js';
import { template } from '../../language.js';

const mod = (a, e) => Array.from({ length: e - a + 1 }, (_, i) => a + i).map((m) => ({ value: String(m), label: `M${m} (${m * 100} mm)` }));
const choice = (id, label, group, defaultValue, options, extra = {}) => ({ id, label, group, type: 'choice', defaultValue, options: options.map(([value, l]) => ({ value, label: l })), ...extra });
export { choice };

/** Parameters every large building has; the design adds its own. */
export function common({ length, depth, wallHeight, pitch, glass = 'double', windowB = '10', windowH = '10', overhang = 400 }) {
  return {
    size: [
      number('length', 'Length (along the ridge)', length[0], length[1], length[2], { step: 100 }),
      number('depth', 'Depth (gable width)', depth[0], depth[1], depth[2], { step: 100 }),
      number('wallHeight', 'Wall height', wallHeight[0], 2500, wallHeight[1]),
      { id: 'roofPitch', label: 'Roof pitch', group: 'Dimensions', type: 'number', unit: '°', min: 14, max: 35, step: 1, defaultValue: pitch, hint: 'shingles: at least 14°' },
      number('overhang', 'Roof overhang (front and back)', 200, 600, overhang),
    ],
    door: [
      choice('doorB', 'Door width (module)', 'Door and windows', '9', mod(8, 10).map((q) => [q.value, q.label])),
      choice('swing', 'Door hinge side', 'Door and windows', 'left', [['left', 'left'], ['right', 'right']]),
    ],
    window: [
      choice('windowB', 'Window width (module)', 'Door and windows', windowB, mod(6, 12).map((q) => [q.value, q.label])),
      choice('windowH', 'Window height (module)', 'Door and windows', windowH, mod(5, 12).map((q) => [q.value, q.label])),
      glassParameter(glass, ['double', 'triple']),
    ],
    load: [snowParameter(), windParameter(), finishParameter('linseedPaint')],
  };
}

export const GROUPS = ['structural', 'pressureTreated', 'deckingBoards', 'panel', 'joinery', 'planed', 'batten'];

/** Turns and places a door or window in a wall: [origin of its middle, turn]. */
function inWall(c, o, z) {
  const { X, Y, jamb } = c, m = (o.u0 + o.u1) / 2, e = jamb / 2;
  return { front: { o: [m, -Y + e, z], rot: 0 }, rear: { o: [m, Y - e, z], rot: 180 }, left: { o: [-X + e, m, z], rot: 270 }, right: { o: [X - e, m, z], rot: 90 } }[o.wall];
}

/** Doors, windows and the wide door in their openings. */
export function frames(c, { doorType, windowType }) {
  const { p, b, zV, jamb, thick, dH, rH, apronRail } = c, A = { front: c.YFront, rear: c.YBack, left: c.ALeft, right: c.ARight }, architraves = thick ? 'outside' : true;
  for (const o of Object.values(c.openings).flat()) {
    if (o.kind === 'gate') { if (o.gate === 'sectional') sectionalDoor(c, A[o.wall], o); else doubleGate(c, A[o.wall], o); continue; }
    if (o.kind === 'door') buildDoor({ modulB: p.doorB, modulH: String(dH / 100), masonry: String(jamb), doorType, glassDoor: 'none', swing: p.swing, finish: p.finish, architraves }, translated(b, inWall(c, o, zV + o.z0)), { outside: true, loose: false });
    else buildWindow({ modulB: p.windowB, modulH: String(rH / 100), parapet: apronRail, masonry: String(jamb), type: windowType, bays: 'auto', glass: p.glass, finish: p.finish, architraves }, translated(b, inWall(c, o, zV)), { loose: false });
  }
}

/** The whole building; `o` as for the layout, plus { doorType, windowType, insulated }. Returns c for the texts of the design. */
export function buildHouse(c, o) {
  const { b, X, tF, ws, yw, openings, L, D } = c;
  if (c.slab) slab(c); else joistFloor(c);
  walls(c);
  const xi = X - tF - ws, yi = yw - ws;
  brace(c, [
    { name: 'front', A: c.YFront, u0: -xi, u1: xi, open: openings.front, wide: D }, { name: 'rear', A: c.YBack, u0: -xi, u1: xi, open: openings.rear, wide: D },
    { name: 'left', A: c.ALeft, u0: -yi + 12, u1: yi - 12, open: openings.left, wide: L }, { name: 'right', A: c.ARight, u0: -yi + 12, u1: yi - 12, open: openings.right, wide: L },
  ]);
  trusses(c);
  eavesBlocks(c);
  roof(c);
  facadeCladding(c);
  bargeboards(c);
  frames(c, o);
  if (o.insulated) insulate(c, { floor: c.slab ? 0 : c.hV >= 170 ? 145 : 95, carried: true });
  strength(c);
  paintOutside(b);
  return c;
}

/** Only what you see outside gets paint: the structure none, boards on one side. */
export function paintOutside(b) {
  const seen = /^(Cladding board|.*corner board|Fascia|Bargeboard|Gate (casing|casing \(top\)|board)|Door (stile|rail|brace))$/;
  for (const d of b.parts) if (!d.group || !['joinery', 'planed'].includes(d.group)) { if (seen.test(d.name)) d.applyFinishFactor = 0.6; else d.finishing = false; }
}

/** Bending checks, thrust, footings. */
function strength(c) {
  const { p, b, Y, ts, ca, hS, ov, hV, slab: onSlab, qRafter, qRoof, tension, nBolt, twin } = c, nl = (v, n = 1) => v.toFixed(n);
  const own = { grade: 'C24', duration: 'medium', serviceClass: 2, consequence: 'high' };
  b.bending({ name: 'Roof rafter (roof + snow)', L: Y / ca, t: hS, w: ts, n: 1, P: (0.625 * qRafter * ca * Y) / GAMMA.q, ...own });
  const o = Object.values(c.openings).flat().sort((q, r) => (r.q * (r.u1 - r.u0) ** 2) / (r.hO ** 2 * r.plies) - (q.q * (q.u1 - q.u0) ** 2) / (q.hO ** 2 * q.plies))[0];
  if (o) { const w = o.u1 - o.u0 + 2 * ts; b.bending({ name: 'Header over the most loaded opening (roof + snow)', L: w, t: o.hO, w: ts, n: o.plies, P: 0.625 * o.q * w, ...own }); }
  if (tension > c.holds) b.message('error', template('Thrust: the snow pushes the rafters apart with {tension} kN, {n} M10 carriage bolts per end of the tie hold {holds} kN. Choose a steeper roof or a less deep house.', { tension: nl(tension), n: nBolt, holds: nl(c.holds) }), 'strength.failure');
  b.infoLine('Trusses', `rafters 45 × ${hS}, ${twin ? 'a tie 45 × 145 on both sides' : 'tie 45 × 145'}, ${nBolt} carriage bolts M10 per end: thrust ${nl(tension)} kN, joint holds ${nl(c.holds)} kN`);
  if (onSlab) {
    b.infoLine('Load on the plinth', `± ${nl(qRoof * (Y + ov) / 1000 + 0.9 * (p.wallHeight / 1000))} kN per metre under the long walls`);
    return;
  }
  b.bending({ name: 'Floor joist', L: c.span, t: hV, w: ts, n: 1, P: 0.625 * (c.qFloor + 0.4) * 1e-3 * c.joistSpacing * c.span, ...own });
  b.bending({ name: 'Edge beam between two footings', L: c.footStep, t: hV, w: ts, n: 1, P: 0.625 * c.qEdge * c.footStep, ...own });
  const N = c.qEdge * c.footStep / 1000 * 1.1, n = (c.midBeam ? 3 : 2) * c.nP, { text: foot, cast } = footings(b, 2 * c.nP, { N, U: c.footLift }), mid = c.midBeam ? footings(b, c.nP, { N }).text : '';
  c.footCast = cast;
  b.infoLine('Footings', `${n} pieces, ± ${nl(N)} kN per footing${c.footLift ? `, wind lifts up to ${nl(c.footLift)} kN` : ''}: ${foot}${mid && mid !== foot ? `, under the middle beam ${mid}` : ''} (bearing capacity of the ground ${GROUND} kN/m²)`);
}

/** Sizes, info lines and messages every large building shares. */
export function describe(c, { use, insulated }) {
  const { p, b, L, D, X, Y, zRidge, zTop, zV, ws, gap, slab: onSlab, hV } = c, m2 = (L * D) / 1e6;
  reportPreliminary(b);
  reportPermit(b, { m2, ridge: zRidge });
  b.message('info', FIRE[use], 'permit.fire');
  if (onSlab) b.message('info', 'The concrete slab and plinth are only drawn for the shape and are not in the lists: a structural engineer sizes them for your ground (frost, drainage, insulation, reinforcement). Keep the timber at least 200 mm above the ground.');
  b.infoLine('Outside dimension', `${L} × ${D} mm (${m2.toFixed(1)} m²), ridge at ${Math.round(zRidge)} mm`);
  b.infoLine('Walls', `studwork 45 × ${ws} c/c 600, wall height ${p.wallHeight} mm, horizontal cladding 22 × 95${gap ? ' on battens 28 × 45' : ''}`);
  if (!onSlab) b.infoLine('Floor', `joists 45 × ${hV} c/c ${c.joistSpacing} mm${c.midBeam ? ' with a middle beam' : ''}, for ${c.qFloor} kN/m²`);
  for (const o of Object.values(c.openings).flat().filter((q) => q.kind === 'gate')) b.infoLine('Wide door', `clear opening ${o.u1 - o.u0} × ${o.z1 - o.z0} mm, header ${o.plies} × 45 × ${o.hO}`);
  if (insulated) b.infoLine('Glass', GLASS[p.glass].name);
  b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
  b.size('front', [-X, 0, 0], [-X, 0, zRidge], 'v', 'left', 0);
  b.size('side', [0, -Y, 0], [0, Y, 0], 'h', 'lower', 0);
  b.size('side', [0, -Y, zV], [0, -Y, zTop], 'v', 'left', 0);
}

/** Fire between buildings: BFS 2024:7 chapter 5 with Boverket's guidance, read 2026-12-26. */
const SPREAD = 'Within 8 m of another building one of the two needs a fire-separating wall (usually EI 60 in one, or EI 30 in both), without openings or with small ones only.';
const FIRE = {
  garage: `Fire (Boverket, BFS 2024:7): ${SPREAD} This also counts towards your own house: a closed garage is a fire compartment of its own. Ask the municipality before you choose the place.`,
  workshop: `Fire (Boverket, BFS 2024:7): ${SPREAD} An outbuilding of your own house is exempt towards that house, not towards the neighbours. Hot work, solvents and a stove make the demands higher: ask the municipality.`,
  guest: `Fire (Boverket, BFS 2024:7): ${SPREAD} This also counts towards your own house when the guest house is a dwelling of its own (komplementbostadshus).`,
};

/** Steps shared by the three buildings. */
export function steps(b, c, { insulated }) {
  if (c.slab) b.step('Foundation: let the engineer design slab, plinth, drainage and frost protection and have it cast. Check the diagonals and the height of the plinth before you order timber.');
  else b.step('Footings: dig the holes to frost-free depth, ' + footingStep(c) + ' Fix the beams on them, joints straight above a footing.');
  if (c.slab) b.step('Lay the sill gasket on the plinth and fix the preserved bottom rails with concrete screws, also right beside every door.');
  else b.step('Screw the joists between the beams and check the diagonals. ' + (insulated ? 'Nail battens along the underside of the joists, lay the boards for under the floor on them and press the wool between the joists. ' : '') + 'Then the floorboards, their joints on a joist and never beside each other.');
  b.step('Make the walls flat on the floor: bottom rail, studs, top rail, header with king and jack studs at every opening. Raise them, plumb them and brace them temporarily. Then screw on the second top rail; its joint lies at least 1 m from the joint below.');
  b.step('Screw the bracing sheets to the inside of the walls with openings, with the screw spacing from the info; nail the straps crosswise and tight on the closed walls. Do this before the roof goes on.');
  b.step(`Make the trusses on the ground: two rafters, tie${c.hanger ? ' and hanger' : ''}, carriage bolts and nail plates. Set them straight above the studs and screw them to the top rail, with a storm anchor at both ends of every truss; gable rails under the end trusses.${c.studAnchors ? ' ' + STUD_ANCHORS : ''}`);
  b.step('Close the eaves: a block between every two trusses on the top rail, insect mesh over the gap above it. The roof needs that gap for ventilation, so keep the insulation clear of it.');
  b.step('Roof boarding with its joints on a rafter, underlay, drip edges, shingles and ridge strips. Then the fascias. Gutters and downpipes are not in the lists.');
  if (insulated) b.step('When the roof is tight, press the wool between the studs from the outside. Tape the wind barrier over the studs, screw the battens through it and close the gap at the bottom with mesh. Leave the gap open at the top, so the wall and the roof space can dry.');
  b.step('Horizontal cladding from bottom to top (tongue up), joints on a stud, one countersunk screw per stud; corner boards on the corners. Last the bargeboards on the gables, over the top boards and pushed up behind the drip edge.');
  b.step('Set doors and windows with folding wedges, frame screws and sealing strip; paint everything.');
  if (insulated) b.step('Staple the vapour barrier under the ties and on the walls, over the bracing sheets, overlaps and holes taped. Wool between the ties and a second layer crosswise over them, laid from the gable or a hatch. Then the lining you choose.');
}
