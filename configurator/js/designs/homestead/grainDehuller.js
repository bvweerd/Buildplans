// Dehuller for oats and spelt: a plywood rotor straight on the shaft of a small motor throws the grain against rubber. The housing is an
// eight-sided ring of studs between two posts; its lower left side runs on as a chute, so nothing leaves without hitting the rubber.
import { axes, distribution } from '../../blocks/basis.js';
import { liftLid } from '../../blocks/boardBox.js';
import { finishParameter, number } from '../../blocks/parameters.js';
import { roundShape } from '../../blocks/roundShape.js';
import { sheetPart } from '../../blocks/sheetPart.js';

// from the shaft: inside of the ring, its thickness; x of the posts; underside and top of the housing; depth of the chamber
const AI = 160, S = 45, XI = AI + S, X = XI + S, LOW = -345, TOP = XI, D = 95, PLY = 15, RUB = 5, END = 110;
// GAP: from the rear plate to the rotor. Lock nuts and bolt ends stand 15 mm proud in it, so 10 mm stays free; at the front 25 mm.
const GAP = 25, YF = -D - S, HOLE = YF - 67, FRONT = YF - 135, PIPE = 10, FOOT = 440, RPM = 2800, STEEL = '#8d9095', RUBBER = '#4a4d50';   // front of the front plate; feed hole; front of the top plate; feed pipe to rotor; half a foot
const ROTOR = { oats: { R: 100, r: 38, n: 12, bolt: 71, rate: 1.5 }, spelt: { R: 80, r: 27, n: 8, bolt: 51.5, rate: 1 } };
const TAN = Math.tan(Math.PI / 8);

export default {
  id: 'grainDehuller', name: 'Dehuller for oats and spelt', sv: 'Skalmaskin för havre och dinkel', category: 'Kitchen garden', outside: false,
  description: 'Takes the husks off your own oats and spelt: a small rotor throws the grain against rubber, inside a closed timber housing. Winnow and run the rest through again, three to six times.',
  parameters: [
    { id: 'grain', label: 'For which grain', group: 'Layout', type: 'choice', defaultValue: 'both', options: [{ value: 'oats', label: 'oats: rotor Ø200' }, { value: 'spelt', label: 'spelt: rotor Ø160, slower at the rim' }, { value: 'both', label: 'both: two rotors that fit the same hub' }] },
    { id: 'motor', label: 'Motor', group: 'Layout', type: 'choice', defaultValue: 'single', options: [{ value: 'single', label: '230 V, an ordinary outlet' }, { value: 'three', label: '400 V three-phase: half the price' }] },
    number('clear', 'Height of the outlet', 380, 550, 420, { hint: 'the tub has to fit under it' }),
    finishParameter('none'),
  ],
  groups: () => ['planed', 'structural'],
  fixMat: () => 'hotDipGalvanised',     // works in a damp barn or in moist air
  build(p, b) {
    const zc = p.clear - LOW, A = axes(b, { o: [0, 0, zc] }), g = p.grain === 'spelt' ? ROTOR.spelt : ROTOR.oats;
    stand(b, A, zc);
    ring(b, A);
    drive(b, A, p, g);
    frontPlate(b, A);
    feed(b, A);
    const top = zc + hopper(b, A);
    if (p.grain === 'both') rotor(b, ROTOR.spelt, (u, v, w) => [X + 180 + u, -60 + v, w], [0, 0, 1], 'Spelt rotor');
    b.tilt({ name: 'a push against the hopper', P: 80, armLoad: top - 100, armWeight: FOOT - 35, extraKg: 8 });
    notes(b, p, g, top);
    b.size('front', [-X - S, 0, 0], [X + S, 0, 0], 'h', 'lower', 0);
    b.size('front', [-X, 0, 0], [-X, 0, top], 'v', 'left', 0);
    b.size('front', [X, 0, 0], [X, 0, p.clear], 'v', 'right', 0);
    b.size('side', [0, -FOOT, 0], [0, FOOT, 0], 'h', 'lower', 0);
  },
};

function notes(b, p, g, top) {
  const rim = (r) => (Math.PI * 2 * r * RPM) / 6e4;
  b.infoLine('Outside dimension (W × D × H)', `${2 * (X + S)} × ${2 * FOOT} × ${Math.round(top)} mm`);
  b.infoLine('Speed at the rim', `${rim(g.R).toFixed(0)} m/s; the grain hits the rubber at ± ${(1.25 * rim(g.R)).toFixed(0)} m/s`);
  b.infoLine('Output', `± ${Math.round(g.rate * 60)} kg per hour per pass, so ± ${Math.round((g.rate * 60) / 5)} kg of grain per hour in five passes (estimate)`);
  b.message('info', 'Not built and tested yet. Oats: the same rotor, speed and hard rubber ring as a published open design, which gets ± 90 % clean in 3 to 6 passes. Spelt: impact works in the laboratory, but the smaller rotor for it is our own calculation. Try it with 1 kg first.');
  b.message('info', 'Clean and sieve the grain to one size first. Oats at ± 14–16 % moisture break less, below 11 % they lose the husk more easily but break. Too many broken grains: moister grain or the smaller rotor. Dry it again to 14 % before you store it.');
  b.message('info', 'Send everything through the winnower after each pass: husks fly off, grain stays. Sieve out the bare grains where you can and run only the rest again. A few husks always remain: sieve the flour, or pick them out.');
  b.message('info', 'The rotor turns at 2800 turns per minute. Pull the plug and wait until it stands still before you undo the pipe or the front plate, and never run it without them. Keep pipe and mesh as they are: they keep fingers 25 cm away from the rotor.');
  b.message('info', 'Check the rotor before every season: no crack, no loose bolt. Always replace opposite wedges and bolts in pairs, or it shakes. Sieve out stones and take metal out with a magnet.');
  b.message('info', 'Husk dust is bad for your lungs and burns: work outside or in an open doorway, wear an FFP2 mask and keep flames away.');
  b.message('info', p.motor === 'three' ? 'Have an electrician connect the motor and check its direction: clockwise seen from the front. Use a switch that stays off after a power cut.' : 'Have an electrician connect the motor and check its direction: clockwise seen from the front. Use a switch that stays off after a power cut, and an outlet with a residual-current device.');
  b.step('Buy the motor first: the holes in the rear plate follow from its flange, the hub from its shaft.');
  b.step('Saw the parts of the ring with the saw at 22.5° and try them flat on the rear plate. Glue them and screw the rear plate on from behind.');
  b.step('Screw the posts against the ring and bolt the feet and struts beside them.');
  b.step('Glue the rubber strip into the ring and on the chute with contact glue, in one piece without an edge that catches grain.');
  b.step('Saw all rotor parts, weigh the wedges and pair equal ones opposite each other. Glue and bolt them, with the lock nuts on the motor side. Hang the rotor on the shaft: when it always stops at the same place, sand the side that hangs down.');
  b.step('Bolt the motor on the rear plate with the heads countersunk flush inside. Slide the hub on its key until the rotor stands 25 mm from the rear plate, and fix it with the set screw, the centre bolt and threadlocker.');
  b.step('Turn the rotor round by hand: everything that turns stays at least 8 mm clear of everything that stands still, and no nut or bolt head touches. Check it again after the trial run and before every season.');
  b.step('Bolt the front plate on, make the top plate with slide and hopper and screw the pipe in the front plate.');
  b.step('Run it empty for ten minutes, standing beside it, not in front of it. Then open the slide a little at a time.');
}

/** Two posts on feet; the housing hangs between them. */
function stand(b, A, zc) {
  b.begin('Stand', 'two posts with a foot and a strut each');
  for (const e of [-1, 1]) {
    A.block('Post', '45x95', [e * XI, -D, -zc], [e * X, 0, TOP + S]);
    A.block('Foot', '45x70', [e * X, -FOOT, -zc], [e * (X + S), FOOT, 70 - zc], { chamfer: [{ direction: [0, 1, 0], size: 20 }, { direction: [0, -1, 0], size: 20 }] });
    for (const [y, z] of [[-70, 36], [-25, 54]]) b.bolt({ pos: A.p(...[e * (X + S), y, z - zc]), dir: [-e, 0, 0], clamp: 2 * S, d: 8, label: 'foot–post' });
    const h = S * Math.SQRT1_2, line = (y, k) => 350 + k * h * 2 - (y + D / 2), x = e > 0 ? X : -X - S;   // at 45° down to the back
    A.part('Strut', '45x45', [[-D, line(-D, -0.5)], [-D, line(-D, 0.5)], [line(0, 0.5) - 70, 70], [line(0, -0.5) - 70, 70]].map(([y, z]) => [x, y, z - zc]), [1, 0, 0], [0, 1, -1], { remark: 'both ends sawn at 45°' });
    b.bolt({ pos: A.p(...[e * (X + S), -D / 2, 350 - zc]), dir: [-e, 0, 0], clamp: 2 * S, d: 8, label: 'strut–post' });
    for (const k of [-10, 10]) A.screw([e * (X + S / 2) + k, 232 + k / 2, line(232 + k / 2, 0.5) - zc], [0, 0, -1], { through: 46, receive: 70, insertion: 44, type: 'structuralScrew5', label: 'strut–foot' });
  }
  A.block('Back board', '21x118', [-X, 0, 160 - zc], [X, 21, 278 - zc]);
  for (const e of [-1, 1]) for (const [du, dz] of [[-10, 30], [10, 88]]) A.screw([e * (XI + S / 2) + du, 21, 160 + dz - zc], [0, -1, 0], { through: 21, receive: D, insertion: 34, type: 'woodScrew', label: 'back board–post' });
  b.end();
  b.hardware({ id: 'noVoltSwitch', pos: [X, -D / 2, zc + 40], n: [1, 0, 0], as: [0, 0, 1], size: [90, 60, 40], label: 'switch', explanation: 'stays off after a power cut' });
}

/** Seven sides of an octagon; the lower left one runs on down to the outlet. Rubber on the inside. */
function ring(b, A) {
  b.begin('Housing', 'seven studs glued to an eight-sided ring on a plywood rear plate, lined with rubber');
  for (let i = 0; i < 8; i++) {
    if (i === 6) continue;                                 // open below
    const a = (i * Math.PI) / 4, r = [Math.cos(a), Math.sin(a)], t = [-r[1], r[0]], chute = i === 5;
    const at = (s, k, y) => [k * r[0] + s * t[0], y, k * r[1] + s * t[1]], h0 = AI * TAN, h1 = XI * TAN;
    // chute: on to x = END, level cut at the bottom
    const s1 = (END - AI * r[0]) / t[0], lo = chute ? [s1, s1 - S] : [h0, h1];
    A.part(chute ? 'Ring side with chute' : 'Ring side', '45x95', [at(-h0, AI, -D), at(lo[0], AI, -D), at(lo[0], AI, 0), at(-h0, AI, 0)], [r[0], 0, r[1]], [t[0], 0, t[1]],
      { glued: true, translate: [-h1 + h0, lo[1] - lo[0], lo[1] - lo[0], -h1 + h0].map((k) => A.d(k * t[0], 0, k * t[1])), angleA: 22.5, angleB: chute ? 45 : 22.5, length: h1 + Math.max(lo[0], lo[1]), remark: chute ? 'upper end sawn at 22.5°, lower end level' : 'both ends sawn at 22.5°' });
    const c = 1 - RUB / AI, q = (s, y) => at(s, AI - RUB, y);
    b.cladding({ name: 'Rubber', poly: [q(-h0 * c, -D), q(chute ? lo[0] : h0 * c, -D), q(chute ? lo[0] : h0 * c, 0), q(-h0 * c, 0)].map((v) => A.p(...v)), n: A.d(r[0], 0, r[1]), as: A.d(t[0], 0, t[1]), t: RUB, colour: RUBBER, kg: 0.1 });
    for (const s of chute ? [-35, 60, 160, 235] : [-35, 35]) A.screw(at(s, AI + 22, PLY), [0, -1, 0], { through: PLY, receive: D, insertion: 35, type: 'woodScrew', label: 'rear plate–ring (from behind, + glue)' });
    if (i === 0 || i === 4) for (const z of [-38, 38]) A.screw([Math.sign(r[0]) * X, -D / 2 + (z > 0 ? 12 : -12), z], [-r[0], 0, 0], { through: S, receive: S, insertion: 33, type: 'structuralScrew5', label: 'post–ring' });
  }
  b.article('impactRubber', 1, 'inside the ring and on the chute, with contact glue');
  b.glue(9);
  sheetPart(b, { name: 'Rear plate', kind: 'birchPlywood', thickness: PLY, poly: [[-X, LOW], [X, LOW], [X, TOP], [-X, TOP]].map(([x, z]) => A.p(x, 0, z)), n: [0, 1, 0], as: [0, 0, 1], remark: 'carries the motor; hole Ø60 for the hub, recess Ø110 × 4 mm at the back for the rim of the motor flange' });
  for (const e of [-1, 1]) for (const z of [-320, -240, -160, -90, 90, 170]) A.screw([e * (XI + S / 2 + (z % 80 ? 8 : -8)), PLY, z], [0, -1, 0], { through: PLY, receive: D, insertion: 35, type: 'woodScrew', label: 'rear plate–post (from behind)' });
  // mesh across the outlet, stapled on the chute and on a lath
  A.block('Mesh lath', '21x33', [XI, -D, LOW + 9], [XI - 21, 0, LOW + 42]);
  for (const y of [-72, -22]) A.screw([XI - 21, y, LOW + 25], [1, 0, 0], { through: 21, receive: S, insertion: 24, type: 'woodScrew', label: 'mesh lath–post (from inside)' });
  b.cladding({ name: 'Mesh', poly: [[END - 40, -D], [XI, -D], [XI, 0], [END - 40, 0]].map(([x, y]) => A.p(x, y, LOW + 7)), n: [0, 0, 1], as: [1, 0, 0], t: 1.5, colour: '#9a9ea3', mesh: true, seeThrough: 0.3, kg: 0.05 });
  b.article('weldedMesh', 0.1, 'across the outlet, 95 × 140 mm: no hand can reach the rotor from below');
  b.article('meshStaples', 1, 'mesh of the outlet, rounded edge outwards');
  b.end();
}

/** Two plywood discs with wedges between them. P(u, v, w): w along the shaft, from the motor side. */
function rotor(b, { R, r: ri, n, bolt }, P, axis, name) {
  const d = (u, v, w) => { const o = P(0, 0, 0); return P(u, v, w).map((x, i) => x - o[i]); };
  const disc = (w, what) => sheetPart(b, { name: what, kind: 'birchPlywood', thickness: PLY, poly: Array.from({ length: 24 }, (_, i) => P(R * Math.cos((i * Math.PI) / 12), R * Math.sin((i * Math.PI) / 12), w)), n: axis, as: d(1, 0, 0), remark: `saw round to Ø${2 * R}` });
  b.newUnit();
  b.begin(name, `two discs with ${n} wedges between them, glued and bolted: the grain flies out between the wedges`);
  disc(0, 'Rotor rear disc');
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) * 2 * Math.PI) / n, side = (r) => Math.PI / n - Math.asin(6 / r);
    const at = (r, k) => P(r * Math.cos(a + k), r * Math.sin(a + k), PLY), out = R - 0.5;
    sheetPart(b, { name: 'Rotor wedge', kind: 'birchPlywood', thickness: PLY, poly: [at(ri, -side(ri)), at(out, -side(out)), at(out, side(out)), at(ri, side(ri))], n: axis, as: d(Math.cos(a), Math.sin(a), 0), remark: 'channels of 12 mm between them; round the outside with the discs' });
    b.bolt({ pos: P(bolt * Math.cos(a), bolt * Math.sin(a), 3 * PLY), dir: axis.map((v) => -v), clamp: 3 * PLY, d: 6, nut: 'nutLock', label: 'rotor (lock nut at the motor side, threadlocker)' });
  }
  disc(2 * PLY, 'Rotor front disc');
  b.hole({ pos: P(0, 0, 3 * PLY), dir: axis.map((v) => -v), d: 76, L: PLY, label: 'inlet Ø76' });
  b.hole({ pos: P(0, 0, 0), dir: axis, d: 6, L: PLY, label: 'centre bolt' });
  b.glue(n);
  b.end();
}

function drive(b, A, p, g) {
  rotor(b, g, (u, v, w) => A.p(u, -GAP - w, v), [0, -1, 0], p.grain === 'spelt' ? 'Spelt rotor' : 'Oat rotor');
  b.newUnit();
  A.hole([0, PLY, 0], [0, -1, 0], { d: 60, L: PLY, label: 'hub Ø60' });
  for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + (i * Math.PI) / 2; A.hole([65 * Math.cos(a), PLY, 65 * Math.sin(a)], [0, -1, 0], { d: 9, L: PLY, label: 'motor flange M8, countersunk inside' }); }
  b.hardware({ id: p.motor === 'three' ? 'rotorMotor3' : 'rotorMotor1', pos: A.p(0, PLY, 0), n: [0, 1, 0], as: [1, 0, 0], size: [160, 160, 10], label: 'motor', explanation: 'on the back of the rear plate, with four countersunk bolts from inside' });
  b.article('countersunkBolt8', 4, 'motor flange: heads flush in the inside of the rear plate, lock nuts behind the flange');
  roundShape(b, 'Motor', A.p(0, PLY + 10, 0), 1, 70, 200, '#3f6a86', { kg: 6 });
  roundShape(b, 'Hub', A.p(0, -GAP, 0), 1, 30, 8, STEEL); roundShape(b, 'Hub', A.p(0, 8 - GAP, 0), 1, 15, 30, STEEL);
  b.article('rotorHub14', 1, 'on the motor shaft, barrel towards the motor; four screws in the rear disc and the centre bolt in the end of the shaft');
}

/** Glued plate in front, on six bolts through the posts: comes off with a spanner only. */
function frontPlate(b, A) {
  b.begin('Front plate', 'glued boards; six bolts through the posts, so it only comes off with a spanner');
  for (const q of distribution(-X, X, 145, 0, 'equal')) A.block('Front plate board', '45x145', [q.a0, YF, LOW], [q.a1, -D, TOP], { rip: q.rip, ripCuts: q.rip ? 1 : 0, glued: true });
  b.glue(4);
  for (const e of [-1, 1]) for (const z of [155, -64, -290]) b.bolt({ pos: A.p(...[e * (XI + S / 2), PLY, z]), dir: [0, -1, 0], clamp: PLY + D + S, d: 8, label: 'rear plate–post–front plate (nut in front)' });
  A.hole([0, YF, 75], [0, 1, -1], { d: 41, L: S * Math.SQRT2, label: 'feed pipe Ø41 at 45°' });
  b.end();
}

/** Top plate on two bearers, the slide under it and the pipe to the middle of the rotor. */
function feed(b, A) {
  const zt = TOP + S, T = 21, zg = zt - T;
  b.begin('Top plate with slide', 'boards on two bearers; under them a slide between two guides and the board that holds the pipe');
  for (const e of [-1, 1]) {
    A.block('Bearer', '45x45', [e * AI, FRONT, TOP], [e * XI, PLY, zt], { chamfer: [{ direction: [0, -1, 0], size: 15 }] });
    for (const y of [-55, -18]) A.screw([e * X, y, TOP + 22 + (y < -30 ? 8 : -8)], [-e, 0, 0], { through: S, receive: S, insertion: 33, type: 'structuralScrew5', label: 'post–bearer' });
  }
  for (const q of distribution(FRONT, PLY, 118, 0, 'equal')) {
    A.block('Top plate', '21x118', [-X, q.a0, zt], [X, q.a1, zt + T], { rip: q.rip, ripCuts: q.rip ? 1 : 0, glued: true });
    for (const e of [-1, 1]) for (const f of [0.2, 0.8]) A.screw([e * (AI + 22), q.a0 + f * (q.a1 - q.a0), zt + T], [0, 0, -1], { through: T, receive: S, insertion: 29, type: 'woodScrew', label: 'top plate–bearer' });
  }
  b.glue(1);
  A.hole([0, HOLE, zt + T], [0, 0, -1], { d: 36, L: T, label: 'feed hole Ø36' });
  for (const e of [-1, 1]) {
    A.block('Slide guide', '21x33', [e * 35.5, FRONT, zg], [e * 68.5, YF - 3, zt]);
    for (const y of [YF - 113, YF - 71, YF - 21]) A.screw([e * 54, y, zg - T], [0, 0, 1], { through: 2 * T, receive: T, insertion: 14, type: 'woodScrew', label: 'pipe board–guide–top plate (from below)' });
  }
  A.block('Pipe board', '21x118', [-68.5, YF - 126, zg - T], [68.5, YF - 8, zg]);
  A.hole([0, HOLE, zg], [0, 0, -1], { d: 41, L: T, label: 'pipe Ø41' });
  b.end();
  b.newUnit();
  A.block('Slide', '21x69', [-34.5, FRONT - 70, zg], [34.5, YF - 30, zt], { loose: true, remark: 'plane it until it slides; mark the best opening with a pencil' });
  A.hole([0, FRONT - 45, zt], [0, 0, -1], { d: 25, L: T, label: 'grip hole Ø25' });
  b.hardware({ id: 'feedPipe40', pos: A.p(0, YF, 75), n: [0, -1, 0], as: [1, 0, 0], size: [42, 60, 2], label: 'feed pipe', explanation: 'pushed up into the pipe board and with a screw through it in the front plate; sawn off plumb 10 mm before the rotor' });
  const ye = -GAP - 3 * PLY - PIPE, tube = (name, y0, z0, y1, z1, plumb = false) => { const L = Math.hypot(y1 - y0, z1 - z0), d = [0, (y1 - y0) / L, (z1 - z0) / L], m = [0, -d[2], d[1]]; b.cladding({ name, poly: Array.from({ length: 16 }, (_, i) => { const c = 20 * Math.cos((i * Math.PI) / 8), s = 20 * Math.sin((i * Math.PI) / 8); return A.p(c, y0 + s * m[1], z0 + s * m[2]); }), n: d, as: [1, 0, 0], t: L, ...(plumb ? { translate: Array.from({ length: 16 }, (_, i) => d.map((v) => (-v * 20 * Math.sin((i * Math.PI) / 8) * m[1]) / d[1])) } : {}), colour: '#8f959a', kg: 0.1 }); };
  tube('Feed pipe', HOLE, zg - 2, HOLE, 142); tube('Feed pipe', HOLE, 142, ye, 142 - (ye - HOLE), true);
}

/** Hopper with a sloping floor that ends at the feed hole. Returns its top. */
function hopper(b, A) {
  const T = 21, z = TOP + S + T, x = 110, y0 = HOLE - 24, y1 = -T + PLY, H = 236, kd = 0.75, L0 = HOLE + 22;
  b.begin('Hopper', 'glued box with a sloping floor, screwed on the top plate from below');
  for (const q of distribution(z, z + H, 118, 0, 'equal')) {
    for (const e of [-1, 1]) A.block('Hopper side', '21x118', [e * x, y0 - T, q.a0], [e * (x + T), y1 + T, q.a1], { glued: true });
    for (const [n, y, s] of /** @type {[string, number, number][]} */ ([['Hopper front', y0, -1], ['Hopper rear', y1, 1]])) {
      A.block(n, '21x118', [-x, y, q.a0], [x, y + s * T, q.a1], { glued: true });
      for (const e of [-1, 1]) for (const dz of [28, 90]) A.screw([e * (x + T), y + (s * T) / 2, q.a0 + dz], [-e, 0, 0], { through: T, receive: x, insertion: 34, type: 'woodScrew', label: 'hopper side–front or rear (+ glue)' });
    }
  }
  b.glue(10);
  const top = (/** @type {number} */ y) => z + (y - L0) * kd;
  // floor slopes to the front; two boards wide, sawn level at the bottom and plumb at the rear
  const m = Math.hypot(kd, 1), up = T * m, slide = (/** @type {number} */ k) => [0, k / m, (k * kd) / m], x0 = [-x, 0];
  for (const a of x0) {
    A.part('Hopper floor', '21x118', [[a, L0], [a + x, L0], [a + x, y1], [a, y1]].map(([u, y]) => [u, y, top(y)]), [0, kd, -1], [0, 1, kd],
      { rip: x, glued: true, translate: [T / kd, T / kd, -T * kd, -T * kd].map(slide), length: (y1 - L0) * m, remark: 'lower end sawn level, upper end plumb' });
  }
  for (const e of [-1, 1]) for (const y of [-130, -50]) A.screw([e * (x + T), y, top(y) - up / 2], [-e, 0, 0], { through: T, receive: x, insertion: 34, type: 'woodScrew', label: 'hopper side–floor (+ glue)' });
  for (const e of [-1, 1]) for (const y of [y0 + 10, -90, -25]) A.screw([e * (x + T / 2), y, z - T], [0, 0, 1], { through: T, receive: 118, insertion: 34, type: 'woodScrew', label: 'top plate–hopper (from below)' });
  b.end();
  b.newUnit();
  const C = axes(b, { o: A.p(0, (y0 + y1) / 2, 0) });
  return liftLid(C, { X: x + T, Y: (y1 - y0) / 2 + T, xi: x, yi: (y1 - y0) / 2, z: z + H, name: 'Hopper lid' }).top;
}
