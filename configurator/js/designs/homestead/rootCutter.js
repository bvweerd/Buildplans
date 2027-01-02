// Root cutter for feed: a disc with three knives turns past the opening of a hopper and cuts beets, swedes and carrots into strips
// that cannot get stuck in a throat. A closed housing on legs, with a tub under it.
import { axes, distribution } from '../../blocks/basis.js';
import { boardBox, liftLid } from '../../blocks/boardBox.js';
import { finishParameter, number } from '../../blocks/parameters.js';
import { roundShape } from '../../blocks/roundShape.js';
import { sheetPart } from '../../blocks/sheetPart.js';
import { slope } from '../../blocks/slope.js';
import { leverCutter } from './leverCutter.js';

const T = 21, XI = 235, YI = 230, R = 215, H = 472, STEEL = '#c3c8cc', YD = 40, FRONT = 47, FOOT = 165;   // inside of the housing (y = along the shaft); disc; its front at y = YD; the frame before it starts FRONT earlier; foot beside the housing

export default {
  id: 'rootCutter', name: 'Root cutter for feed beets', sv: 'Rotfruktsskärare för foder', category: 'Animals', outside: false,
  description: 'Cuts beets, swedes, carrots and pumpkins into strips for sheep, goats, pigs and cows, so nothing gets stuck in a throat: a heavy disc with three knives in a closed housing, or a simple lever knife on a trough.',
  parameters: [
    { id: 'system', label: 'How it cuts', group: 'Layout', type: 'choice', defaultValue: 'disc', options: [{ value: 'disc', label: 'disc with three knives and a crank: for a whole herd' }, { value: 'lever', label: 'lever knife on a trough: a few animals, cheap, no bearings' }] },
    number('clear', 'Height of the outlet', 350, 550, 420, { hint: 'the tub has to fit under it' }),
    { id: 'strip', label: 'Thickness of the strips', group: 'Layout', type: 'choice', defaultValue: '10', options: [{ value: '6', label: '6 mm (lambs, kids, poultry)' }, { value: '10', label: '10 mm (sheep, goats, pigs)' }, { value: '15', label: '15 mm (cattle)' }] },
    finishParameter('none'),
  ],
  groups: () => ['planed', 'structural'],
  fixMat: () => 'hotDipGalvanised',     // works in a damp barn or in moist air
  build(p, b) {
    if (p.system === 'lever') { leverCutter(p, b); return; }
    const A = axes(b, { u: [0, 1, 0], v: [-1, 0, 0] }), X = XI + T, Y = YI + T, z0 = p.clear, za = z0 + 232;
    b.begin('Housing', 'boards on four legs, screwed from the inside; open below behind the disc');
    const B = boardBox(A, { X: Y, Y: X, z0, H, bottom: false, legs: z0, low: 50, name: 'Housing' });
    for (const e of [-1, 1]) {
      A.block('Leg cross rail', '45x70', [e * YI, -XI + 45, 110], [e * (YI - 45), XI - 45, 180]);
      for (const d of [-1, 1]) for (const [du, dz] of [[14, 20], [31, 50]]) A.screw([e * (YI - du), d * XI, 110 + dz], [0, -d, 0], { through: 45, receive: 300, insertion: 55, type: 'structuralScrew5', label: 'leg–cross rail' });
      // feet beside the legs, wider than the housing: the crank pulls it over otherwise
      A.block('Foot', '45x70', [e * (YI - 45), -X - FOOT, 0], [e * (YI - 90), X + FOOT, 70], { chamfer: [{ direction: [1, 0, 0], size: 20 }, { direction: [-1, 0, 0], size: 20 }] });
      for (const d of [-1, 1]) b.bolt({ pos: [d * (XI - 22.5), e * YI, 35], dir: [0, -e, 0], clamp: 90, d: 8, label: 'leg–foot' });
      A.block('Leg side rail', '45x70', [-YI + 45, e * XI, 110], [YI - 45, e * (XI - 45), 180]);
      for (const d of [-1, 1]) for (const [dv, dz] of [[14, 20], [31, 50]]) A.screw([d * YI, e * (XI - dv), 110 + dz + (dz < 30 ? 12 : -12)], [-d, 0, 0], { through: 45, receive: 300, insertion: 55, type: 'structuralScrew5', label: 'leg–side rail' });
    }
    b.end();
    chuteBoards(b, za);
    opening(b, za);
    disc(b, p, za);
    shaft(b, za);
    const top = liftLid(A, { X: Y, Y: X, xi: YI, yi: XI, z: B.top }).top;
    const out = 20 * Number(p.strip);
    b.bending({ name: 'Leg (turning the crank)', L: z0 - 180, t: 45, w: 45, n: 4, P: 200, kind: 'cantilever' });
    b.tilt({ name: 'turning the crank', P: 120, armLoad: za + 100, armWeight: X + FOOT - 20, extraKg: 8 });
    b.infoLine('Outside dimension (W × D × H)', `${2 * (X + FOOT)} × ${2 * Y + 170} × ${Math.round(top)} mm`);
    b.infoLine('Work', `± ${out} kg of beets per hour by hand (estimate)`);
    b.message('info', 'The knives cut fingers as easily as beets. Only turn with the lid on and never reach into the hopper or up into the outlet. Lock the crank with a rope when you stop, and keep children away.');
    b.message('info', 'Wash the roots first: sand blunts the knives and wears teeth. Halve anything larger than a fist and a half.');
    b.message('info', 'Whole or badly cut beets can choke sheep and cattle. Check what comes out: strips, no lumps. Stop when the last piece only spins along, and cut that one by hand.');
    b.message('info', 'Cut only what is eaten the same day and get the animals used to beets slowly, over two weeks.');
    b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
    b.size('front', [-X, 0, 0], [-X, 0, B.top], 'v', 'left', 0);
    b.size('front', [X, 0, 0], [X, 0, z0], 'v', 'right', 0);
    b.size('side', [0, -Y, 0], [0, Y, 0], 'h', 'lower', 0);
    b.step('Screw the housing together from the inside on four legs, with the rails between them.');
    b.step('Glue two sheets for the disc, saw it round, drill the shaft hole and saw the three slots. Balance it on the shaft.');
    b.step('Bolt the knives behind their slots; put washers under them until they stand proud by the thickness of the strips.');
    b.step('Screw the sloping floor in the housing and the frame of laths and corner boards at its lower end: the disc runs 5 mm behind it.');
    b.step('Push the shaft through housing and disc, fix the hubs, screw on the bearings and put the crank on.');
    b.step('Make the lid. Try it with one carrot before you fill it.');
  },
};

/** Sloping floor from the front wall down to the disc, just under the shaft. */
const FLOOR = { z: -16, angle: 33 }, END = FLOOR.z - (YD - 26 + YI) * Math.tan((FLOOR.angle * Math.PI) / 180);   // upper side at the wall and at the disc, from the shaft

function chuteBoards(b, za) {
  const G = slope(b, { o: [-YI, za + FLOOR.z], angle: -FLOOR.angle, side: 1 }), S = (YD - 26 + YI) / Math.cos((FLOOR.angle * Math.PI) / 180), end = S - 95;
  b.begin('Sloping floor', 'boards on two cleats, steep enough for the roots to roll to the disc');
  const floor = distribution(-XI + 45, XI - 45, 118, 0, 'equal'), post = 45 / Math.cos((FLOOR.angle * Math.PI) / 180);
  for (const q of floor) G.down('Floor board', '21x118', [q.a0, q.a1], [0, S], -T, { plumb: true, glued: true });
  // the outer strips start behind the corner posts
  for (const e of [-1, 1]) G.down('Floor strip', '21x118', e < 0 ? [-XI, -XI + 45] : [XI - 45, XI], [post, S], -T, { plumb: true, glued: true });
  for (const e of [-1, 1]) {
    G.edge('Floor cleat', '21x43', e > 0 ? XI - T : -XI, [60, end], [-T - 43, -T]);
    for (const s of [115, 150, 185]) for (const k of [-9, 9]) G.screw(e * (XI - T), s + k, -T - 21.5 + k, [e, 0, 0], { through: T, receive: T, insertion: 14, type: 'woodScrew', label: 'floor cleat–housing (from inside, + glue)' });
    for (const s of [105, 185]) G.screw(e * (XI - T / 2), s, 0, G.n.map((v) => -v), { through: T, receive: 43, insertion: 30, type: 'woodScrew', label: 'floor board–cleat' });
  }
  b.glue(floor.length + 3);
  b.end();
}

/** Eight-sided opening before the disc: laths round the housing and a board over every corner, so no lump slips past the disc. */
function opening(b, za) {
  const y0 = YD - 5 - T, top = 240, W = 43, A = axes(b), low = END;
  b.begin('Opening before the disc', 'four laths against the housing and four corner boards: no lump can pass beside the disc');
  for (const e of [-1, 1]) {
    A.block('Opening side lath', '21x43', [e * XI, y0, za + low - W], [e * (XI - W), y0 + T, za + top]);
    for (const z of [low + 40, -60, 60, top - 60]) A.screw([e * (XI - W), y0 + T / 2, za + z], [e, 0, 0], { through: W, receive: T, insertion: 17, type: 'structuralScrew5', label: 'side lath–housing (from inside, + glue)' });
  }
  for (const [name, z] of /** @type {[string, number][]} */ ([['Opening top lath', top - W], ['Opening lower lath', low - W]])) A.block(name, '21x43', [-XI + W, y0, za + z], [XI - W, y0 + T, za + z + W], { glued: true });
  const cut = 205 * Math.SQRT2;
  for (const e of [-1, 1]) for (const [v, name] of /** @type {[number, string][]} */ ([[top, 'Upper corner board'], [low + 15, 'Lower corner board']])) {
    const s = Math.sign(v), h = Math.abs(v), far = cut + 95 * Math.SQRT2, xz = [[XI, cut - XI], [XI, Math.min(h, far - XI)], ...(far - h < XI ? [[far - h, h]] : []), [cut - h, h]].map(([x, z]) => [e * x, y0 - T, za + s * z]);
    b.part({ name, section: '21x95', poly: xz, n: [0, 1, 0], as: [Math.SQRT1_2, 0, -e * s * Math.SQRT1_2], glued: true, remark: 'ends sawn at 45°' });
    for (const [x, z] of s > 0 ? [[XI - 21, 105], [XI - 21, 180], [95, h - 21], [175, h - 21]] : [[XI - 21, 100], [XI - 21, 138]]) A.screw([e * x, y0 - T, za + s * z], [0, 1, 0], { through: T, receive: T, insertion: 14, type: 'woodScrew', label: 'corner board–lath (+ glue)' });
  }
  b.glue(8);
  b.end();
}

function disc(b, p, za) {
  const oct = Array.from({ length: 24 }, (_, i) => [R * Math.cos((i * Math.PI) / 12), YD, za + R * Math.sin((i * Math.PI) / 12)]);
  b.newUnit();
  b.begin('Knife disc', 'two layers of birch plywood glued together, with three slots and knives');
  for (const k of [0, 1]) discLayer(b, oct.map((q) => [q[0], YD + 18 * k, q[2]]));
  b.glue(3);
  for (let i = 0; i < 3; i++) {
    const a = (i * 2 * Math.PI) / 3 + Math.PI / 2, r = [Math.cos(a), 0, Math.sin(a)], t = [-r[2], 0, r[0]], at = (q, s, y) => [q * r[0] + s * t[0], y, za + q * r[2] + s * t[2]];
    b.cladding({ name: 'Knife slot', poly: [at(60, 0, YD - 0.5), at(195, 0, YD - 0.5), at(195, 28, YD - 0.5), at(60, 28, YD - 0.5)], n: [0, 1, 0], as: r, t: 0.4, colour: '#3a2c1c', kg: 0 });
    b.cladding({ name: 'Knife', poly: [at(55, 26, YD - 5), at(200, 26, YD - 5), at(200, 66, YD - 5), at(55, 66, YD - 5)], n: [0, 1, 0], as: r, t: 5, colour: STEEL, kg: 0.25 });
    for (const q of [85, 170]) b.bolt({ pos: at(q, 52, YD), dir: [0, 1, 0], clamp: 36, d: 6, nut: 'nutLock', label: 'knife–disc (countersunk head, lock nut)' });
  }
  b.article('rootKnife', 3, `on the disc, proud by ${p.strip} mm`);
  b.hole({ pos: [0, YD, za], dir: [0, 1, 0], d: 25, L: 36, label: 'shaft Ø25' });
  b.hardware({ id: 'shaftHub25steel', pos: [0, YD + 36, za], n: [0, 1, 0], as: [1, 0, 0], size: [70, 70, 30], label: 'flange hub', explanation: 'four bolts through the disc' });
  b.end();
}

function discLayer(b, poly) { sheetPart(b, { name: 'Disc layer', kind: 'birchPlywood', thickness: 18, poly, n: [0, 1, 0], as: [1, 0, 0], remark: `saw round to Ø${2 * R} after gluing; cross the grain of the two layers` }); }

function shaft(b, za) {
  for (const s of [-1, 1]) {
    b.hole({ pos: [0, s * (YI + T), za], dir: [0, -s, 0], d: 28, L: T, label: 'shaft hole Ø28' });
    b.hardware({ id: 'flangeBearing25iron', pos: [0, s * (YI + T), za], n: [0, s, 0], as: [1, 0, 0], size: [130, 60, 25], label: 'flange bearing', explanation: 'on the outside of the housing, bolted through the boards with a large washer' });
  }
  const y1 = YI + T + 55;
  roundShape(b, 'Shaft Ø25', [0, -YI - T - 30, za], 1, 12.5, 2 * (YI + T) + 100, STEEL);
  b.cladding({ name: 'Crank', poly: [[-15, y1, za], [15, y1, za], [12, y1, za + 250], [-12, y1, za + 250]], n: [0, 1, 0], as: [0, 0, 1], t: 8, colour: STEEL, kg: 0.8 });
  roundShape(b, 'Crank', [0, y1 + 8, za + 235], 1, 15, 110, '#8a5a35');
  b.article('shaft25Drum', 1, `cut to ${2 * (YI + T) + 100} mm, through the disc and both bearings`);
  b.article('crankHandle', 1, 'on the end of the shaft, on the side of the disc');
}
