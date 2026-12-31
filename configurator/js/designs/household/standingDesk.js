// Sit-stand desk: a glued solid top with battens, a cable tray and a small drawer on a bought electric frame. The frame lifts;
// the timber work is everything you touch. The battens are screwed through slots, so the top moves without cracking, and the frame
// itself holds the top only along the middle; at the ends of its brackets the holes are wide enough.
import { axes, cornerCleat } from '../../blocks/basis.js';
import { finishParameter, fixMatParameter, number } from '../../blocks/parameters.js';
import { boxShape } from '../../blocks/roundShape.js';
import { buildTop, topParameters, topThickness } from '../../blocks/top.js';
import { volume } from '../../core/geo.js';

/** The bought frame (common size of two-motor frames): width range, bracket and foot across the depth, beam, load. */
const FRAME = { min: 1100, max: 1600, bracket: 580, foot: 600, beam: 50, plate: 60, kg: 30, load: 120, low: 600, high: 1250 };
const BATTEN = 45, GEAR = 40;                              // stiffeners 45 × 45; screens, arm and computer in kg
const TRAY = { h: 69, w: 95, drop: 110 }, STEEL = '#3a3d41';

export default {
  id: 'standingDesk', name: 'Sit-stand desk on an electric frame', sv: 'Höj- och sänkbart skrivbord på elstativ', category: 'Living room',
  description: 'Solid glued desk top on a bought electric frame that lifts it from sitting to standing height, with a cable tray that travels along and a flat drawer.',
  parameters: [
    number('length', 'Length of the top', 1300, 2000, 1400, { step: 50 }),
    number('width', 'Depth of the top', 600, 800, 700, { step: 25, hint: '700 mm for one screen on an arm, 800 mm for two large ones' }),
    number('height', 'Height shown', 650, 1250, 740, { hint: 'only for the drawing: the frame moves between these heights; elbows level with the top' }),
    ...topParameters({ defaultValueSection: '34x70', sectionList: [['34x70', '(structural pine, solid and cheap)'], ['21x118', '(planed pine, light)']], direction: false }).filter((x) => !['topSheet', 'topGap', 'topRipping'].includes(x.id)).map((x) => (x.id === 'topType' ? { ...x, options: x.options.filter((o) => o.value === 'glued') } : x)).filter((x) => x.id !== 'topType'),
    { id: 'drawer', label: 'Flat drawer', group: 'Options', type: 'choice', defaultValue: 'right', options: [{ value: 'none', label: 'None' }, { value: 'left', label: 'Left' }, { value: 'right', label: 'Right' }] },
    { id: 'tray', label: 'Cable tray', group: 'Options', type: 'tick', defaultValue: true },
    { id: 'cableHole', label: 'Cable hole in the top', group: 'Options', type: 'tick', defaultValue: false, hint: 'not needed when the screen arm is clamped to the rear edge' },
    fixMatParameter('hotDipGalvanised'), finishParameter('furnitureOil'),
  ],
  groups: () => ['structural', 'planed'],
  build(p, b) {
    const L = p.length, D = p.width, top = { ...p, topType: 'glued', topRipping: true }, t = topThickness(top), z = p.height - t;
    // brackets of the frame: 100 mm from the ends, so a batten fits beside them
    const X = Math.min(L / 2 - 100, FRAME.max / 2), k = { L, D, t, z, X, A: axes(b) };
    b.begin('Table top', 'boards glued to one panel, with a batten across each end');
    buildTop(b, top, { x0: -L / 2, x1: L / 2, y0: -D / 2, y1: D / 2, z, direction: 'length' });
    battens(b, k);
    b.end();
    frame(b, k);
    if (p.tray) cableTray(b, k);
    if (p.drawer !== 'none') flatDrawer(b, k, p.drawer === 'left' ? -1 : 1);
    if (p.cableHole) b.hole({ pos: [p.drawer === 'left' ? 250 : -250, D / 2 - 90, p.height], dir: [0, 0, -1], d: 60, L: t, label: 'cable hole Ø60 (with a cable grommet)' });
    checks(b, k);
    texts(b, p, k);
  },
};

/** Two battens across the boards, outside the brackets: fixed in the middle, in slots towards the edges. */
function battens(b, { D, t, z, X }) {
  const y = D / 2 - 50, n = 2 * Math.round(y / 130);
  for (const s of [-1, 1]) {
    const x = s * (X + 12 + BATTEN / 2);
    b.block({ name: 'Stiffening batten', section: '45x45', min: [x - BATTEN / 2, -y, z - BATTEN], max: [x + BATTEN / 2, y, z], chamfer: { direction: [0, 0, -1], size: 20 }, remark: 'not glued; middle hole Ø5, the others slots of 5 × 12 along the batten' });
    for (let i = 0; i <= n; i++) {
      const v = -y + 40 + (i * (2 * y - 80)) / n;
      b.screw({ pos: [x, v, z - BATTEN], dir: [0, 0, 1], through: BATTEN, receive: t, insertion: t > 30 ? 25 : 15, type: t > 30 ? 'structuralScrew5' : 'woodScrew', label: 'stiffening batten–table top (from below, with a washer, no glue)' });
    }
  }
}

/** The frame as you buy it, for display; its two brackets are the hardware with a place. */
function frame(b, { A, D, z, X }) {
  const S = FRAME, box = (/** @type {string} */ n, lo, hi) => boxShape(b, n, lo, hi, STEEL), low = z - 40;
  for (const s of [-1, 1]) {
    const x = s * (X - S.plate / 2), cx = s * (X - 45), y0 = D / 2 - Math.max(D / 2, S.foot / 2);
    b.hardware({ id: 'deskFrame', count: s > 0 ? 1 : 0, pos: [x, y0, z], n: [0, 0, -1], as: [0, 1, 0], size: [S.bracket, S.plate, 4], colour: STEEL, label: 'bracket of the desk frame', explanation: 'electric sit-stand frame with two motors, width 1100–1600 mm, 120 kg' });
    box('Column', [cx - 30, -40, low - (low - 30) * 0.42], [cx + 30, 40, low]);
    box('Inner tube', [cx - 24, -32, 30], [cx + 24, 32, low - (low - 30) * 0.42]);
    box('Desk foot', [cx - 35, -S.foot / 2, 0], [cx + 35, S.foot / 2, 30]);
    box('Bracket', [cx - 15, -S.bracket / 2, z - 25], [cx + 15, S.bracket / 2, z - 4]);
  }
  box('Desk beam', [-X + 75, -S.beam, low], [X - 75, S.beam, z - 4]);
  return A;
}

/** Open trough behind the beam, hung from two blocks: the socket strip and the slack of the cables lie in it. */
function cableTray(b, { D, z, X }) {
  const T = 15, y1 = D / 2 - 45, y0 = y1 - TRAY.w, u = X - FRAME.plate - 45, zb = z - TRAY.drop;
  b.begin('Cable tray', 'a trough of three boards with a block in each end; it hangs under the top on two short cleats');
  b.block({ name: 'Tray bottom', section: '15x95', min: [-u, y0, zb - T], max: [u, y1, zb], remark: 'drill a few holes of Ø20 for cables and warm air' });
  for (const [y, name] of /** @type {[number, string][]} */ ([[y0 - T, 'Tray front'], [y1, 'Tray rear']])) {
    b.block({ name, section: '15x69', min: [-u, y, zb - T], max: [u, y + T, zb - T + TRAY.h] });
    const s = y < y0 ? 1 : -1, n = Math.ceil((2 * u - 160) / 250);
    for (let i = 0; i <= n; i++) b.screw({ pos: [-u + 80 + (i * (2 * u - 160)) / n, s > 0 ? y : y + T, zb - T / 2], dir: [0, s, 0], through: T, receive: TRAY.w, insertion: 25, type: 'woodScrew', label: 'tray side–tray bottom (+ glue)' });
    for (const e of [-1, 1]) for (const dz of [16, 40]) b.screw({ pos: [e * (u - 22.5), s > 0 ? y : y + T, zb + dz], dir: [0, s, 0], through: T, receive: TRAY.w, insertion: 25, type: 'woodScrew', label: 'tray side–hanging block' });
  }
  for (const e of [-1, 1]) {
    b.block({ name: 'Hanging block', section: '45x95', min: [e > 0 ? u - 45 : -u, y0, zb], max: [e > 0 ? u : -u + 45, y1, z] });
    const c = cornerCleat(axes(b, { u: [0, 1, 0], v: [1, 0, 0] }), { name: 'Tray cleat', u0: y0 + 5, u1: y1 - 5, v: e * (u - 45), side: -e, z, outside: false, receive: 45, label: 'tray cleat–hanging block (+ glue)' });
    for (const y of [y0 + 22, y1 - 22]) c.lower(y, { receive: b.parts.find((d) => d.name === 'Top board')?.t ?? 21, label: 'tray cleat–table top (from below)' });
  }
  b.glue(2);
  b.end();
}

/** Drawer for pens and paper in front of the beam: laths on its sides hang on ledges under two bearers, so no metal runners. */
function flatDrawer(b, { D, t, z, X }, side) {
  const W = 380, DEEP = 200, y0 = -D / 2 + 62, y1 = y0 + DEEP, xc = side * (X - FRAME.plate - 20 - 45 - W / 2), P = 45, S = 17, LEDGE = P + 13;
  const xa = xc - W / 2, xe = xc + W / 2;                  // faces of the bearers towards the drawer
  b.begin('Bearers and ledges', 'a bearer with a ledge under it on both sides, screwed under the top');
  for (const [x, s] of [[xa, -1], [xe, 1]]) {
    b.block({ name: 'Drawer bearer', section: '45x45', min: [Math.min(x, x + s * P), y0, z - P], max: [Math.max(x, x + s * P), y1, z] });
    b.block({ name: 'Drawer ledge', section: '21x69', rip: LEDGE, min: [Math.min(x - s * 13, x + s * P), y0, z - P - 21], max: [Math.max(x - s * 13, x + s * P), y1, z - P], remark: 'rub the upper side with candle wax' });
    for (const y of [y0 + 30, y1 - 30]) {
      b.screw({ pos: [x + s * 30, y + 12, z - P - 21], dir: [0, 0, 1], through: 21, receive: P, insertion: 30, type: 'woodScrew', label: 'drawer ledge–bearer (+ glue)' });
      b.screw({ pos: [x + s * 14, y - 12, z - P], dir: [0, 0, 1], through: P, receive: t, insertion: 15, type: 'woodScrew', label: 'drawer bearer–table top (before the ledge goes on)' });
    }
  }
  b.end();
  const a = xa + S, c = xe - S, z1 = z - 6, zb = z1 - 69, G = 12;
  b.begin('Flat drawer', 'box of planed boards 15 mm, plywood bottom in a groove, front screwed on from inside');
  for (const [x, s] of [[a, 1], [c - 15, -1]]) {
    b.block({ name: 'Drawer side', section: '15x69', min: [x, y0, zb], max: [x + 15, y1, z1], remark: 'groove 9 × 7 for the bottom, 12 mm from the lower edge' });
    b.block({ name: 'Drawer runner', section: '15x27', min: [s > 0 ? x - 15 : x + 15, y0 + 2, z - P], max: [s > 0 ? x : x + 30, y1, z - P + 27], remark: 'plane it until the drawer slides; wax it' });
    for (const y of [y0 + 35, y1 - 35]) b.screw({ pos: [s > 0 ? x + 15 : x, y, z - P + 13], dir: [-s, 0, 0], through: 15, receive: 15, insertion: 10, type: 'woodScrew', label: 'drawer side–runner (from inside, + glue)' });
  }
  for (const [name, y] of /** @type {[string, number][]} */ ([['Inner drawer front', y0], ['Drawer back', y1 - 15]])) {
    b.block({ name, section: '15x69', min: [a + 15, y, zb], max: [c - 15, y + 15, z1] });
    for (const [x, s] of [[a, 1], [c, -1]]) for (const dz of [28, 56]) b.screw({ pos: [x, y + 7.5, zb + (dz === 28 ? 10 : 62)], dir: [s, 0, 0], through: 15, receive: 60, insertion: 30, type: 'woodScrew', label: 'drawer side–front/back (+ glue)' });
  }
  b.sheet({ name: 'Drawer bottom', kind: 'plywood', thickness: 9, min: [a + 15, y0 + 15, zb + G], max: [c - 15, y1 - 15, zb + G + 9], visible: 'upper', remark: 'in the groove all round (+ 7 mm on every side)' });
  for (const x of [a + 15, c - 15]) b.glueSeamLine([x, y0 + 30, zb + G + 4], [x, y1 - 30, zb + G + 4]);
  const f0 = xa - P - 5, f1 = xe + P + 5;
  b.block({ name: 'Drawer front', section: '21x95', min: [f0, y0 - 21, z - 4 - 95], max: [f1, y0, z - 4], visible: 'front', chamfer: { direction: [0, 0, -1], size: 20 }, remark: 'round over the lower edge at the rear: your fingers pull there' });
  for (const x of [a + 60, xc, c - 60]) for (const dz of [32, 58]) if (dz === 32 || x !== xc) b.screw({ pos: [x, y0 + 15, zb + dz], dir: [0, -1, 0], through: 15, receive: 21, insertion: 14, type: 'woodScrew', label: 'inner front–drawer front (from inside)' });
  b.hole({ pos: [xc - 35, y0 - 21, z - 80], dir: [0, 1, 0], d: 30, L: 21, to: [xc + 35, y0 - 21, z - 80], outsideSize: true, label: 'hand hole 30 × 100 (2× Ø30, saw out between, round the edges)' });
  b.glue(8);
  b.end();
}

function checks(b, { L, D, t, X, z }) {
  const kg = b.parts.reduce((s, d) => s + volume(d) * 1e-9 * b.cat.density(d.group), 0);
  b.bending({ name: 'Table top between the brackets (somebody leans on it, 75 kg)', L: 2 * X, t, w: Math.min(D, 500), P: 750 });
  b.bending({ name: 'Table top past the brackets (somebody sits on the end, 75 kg)', L: L / 2 - X, t, w: Math.min(D, 500), P: 750, kind: 'cantilever' });
  b.tilt({ name: 'somebody leans on the front edge with 40 kg', P: 400, armLoad: Math.max(1, D / 2 - FRAME.foot / 2), armWeight: FRAME.foot / 2, kg: kg + FRAME.kg, advice: 'Choose a shallower top or a frame with longer feet.' });
  b.infoLine('Weight on the frame', `${Math.round(kg)} kg of timber + ${GEAR} kg of screens and computer; the frame has to lift at least ${Math.ceil((kg + GEAR) / 10) * 10} kg`);
  if (kg + GEAR > FRAME.load) b.message('error', 'Too heavy for a common frame of 120 kg.');
  b.infoLine('Frame', `${Math.round(2 * X)} mm wide outside its brackets, feet ${FRAME.foot} mm; buy one that can be set to this width (common: ${FRAME.min}–${FRAME.max} mm)`);
  b.infoLine('Heights', `the frame moves the top between ± ${FRAME.low + t} and ${FRAME.high + t} mm`);
  return z;
}

function texts(b, p, { L, D, t, z, X }) {
  b.article('washer5', b.fastening.filter((f) => f.label?.startsWith('stiffening batten–')).length, 'under the screws in the slots of the battens');
  b.infoLine('Outside dimension (L × W × H)', `${L} × ${D} × ${p.height} mm`);
  b.infoLine('Heights for you', 'sitting: about 0.41 × your body length; standing: about 0.62 × your body length');
  b.message('info', 'Measure the frame before you drill: brackets, holes and the thickness of the beam differ per make. The sizes here fit most frames with two motors; a frame with one motor lifts less (60–80 kg).');
  b.message('info', `Screws for the brackets no longer than ${t - 8} mm in the top, or they come through. Many frames bring screws for a top of 25 mm.`);
  b.message('info', 'Leave 25 mm between the top and a wall, window sill or radiator over the whole travel, and let the collision stop of the frame work: push the up and down buttons with nothing under the top first.');
  b.size('front', [-L / 2, 0, 0], [L / 2, 0, 0], 'h', 'lower', 1); b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
  b.size('front', [L / 2, 0, 0], [L / 2, 0, p.height], 'v', 'right', 0);
  b.size('side', [0, -D / 2, z], [0, D / 2, z], 'h', 'upper', 0); b.size('side', [0, -FRAME.foot / 2, 0], [0, FRAME.foot / 2, 0], 'h', 'lower', 0);
  b.step('Plane or sand the panel flat, round over all edges and bevel the front edge from below: that is where your forearms lie.');
  b.step('Oil the panel on all sides, the underside too, twice: a top with one bare side cups.');
  b.step('Lay the top upside down on a blanket. Drill the battens: a round hole in the middle, slots for the rest. Screw them on hand tight with washers, without glue.');
  b.step('Set the frame to its width and lay it on the top, in the middle of the depth. Screw the brackets on near the middle of the depth first; widen the outer holes to slots or leave the outer screws half a turn loose, so the wood can move.');
  if (p.tray) b.step('Screw the cable tray behind the beam. Lay the socket strip in it: then one cable goes to the wall, long enough for the highest position, with a loop.');
  if (p.drawer !== 'none') b.step('Screw the bearers under the top, hang the drawer between them and screw the ledges under it. If it runs heavily, plane the runners and wax them.');
  b.step('Turn the desk over with two people, never by the columns. Run the frame all the way down once: that is how it finds its zero.');
}
