// Cabinet that carries an aquarium. The four walls of a tank stand on its bottom edge, so the frame follows that edge: two sills on
// the floor, posts on them, and long rails on edge on top of the posts. Doors, sides and top only cover it. The back is open, with a
// brace: it lets the damp out and the hoses through. The tank stands 75 mm from the wall; the top runs on to the wall.
// Axes: x along the tank (middle 0), y = 0 at the wall and negative to the front, z up.
import { axes, cornerCleat, distribution } from '../../blocks/basis.js';
import { rearBrace } from '../../blocks/brace.js';
import { boxBoards } from '../../blocks/boardBox.js';
import { dowelJoint } from '../../blocks/dowel.js';
import { finishParameter, number } from '../../blocks/parameters.js';
import { glued, pineDoor } from '../../blocks/pineCabinet.js';
import { boxShape } from '../../blocks/roundShape.js';
import { ownWeight } from '../../blocks/wallHanging.js';
import { parseSize } from '../../core/catalogue.js';
import { creep, elasticity } from '../../core/strength.js';
import { handleParameter } from '../../blocks/pull.js';

const P = 45, PD = 70, RAIL = 95, SILL = 45, T = 21;          // posts 45 × 70 (70 deep), rails 45 × 95 on edge, sills 45 × 70 flat
const GAP = 75, FRONT = 32, SIDE = 32, OVER = 16;     // room behind the tank; overhang of the top; how far a door covers the frame
const FILTER = { d: 185, h: 370 };                            // a common canister filter for 120–350 l
/** Usual tanks: length × depth × height in cm. */
const TANKS = { t54: [60, 30, 30], t84: [60, 35, 40], t112: [80, 35, 40], t200: [100, 40, 50], t240: [120, 40, 50], t300: [120, 50, 50], t450: [150, 50, 60] };
const litres = (/** @type {number[]} */ [l, b, h]) => Math.round((l * b * h) / 1000);
const own = (p) => p.tank === 'own';

export default {
  id: 'aquariumStand', name: 'Aquarium cabinet', sv: 'Akvariebänk med dörrar', category: 'Living room', outside: false,
  description: 'Sturdy cabinet for an aquarium from 54 to 450 litres: a hidden frame carries the edge of the tank straight down to the floor, with room for a canister filter behind the doors.',
  parameters: [
    { id: 'tank', label: 'Aquarium', group: 'Dimensions', type: 'choice', defaultValue: 't240', options: [...Object.entries(TANKS).map(([value, m]) => ({ value, label: `${m.join(' × ')} cm (${litres(m)} litres)` })), { value: 'own', label: 'My own size' }] },
    number('tankLength', 'Length of the aquarium', 450, 1600, 1000, { isVisible: own }),
    number('tankDepth', 'Depth of the aquarium', 250, 600, 400, { isVisible: own }),
    number('tankHeight', 'Height of the aquarium', 250, 650, 450, { isVisible: own }),
    number('height', 'Height of the cabinet', 600, 900, 700, { hint: '700 to look into it from a sofa, 900 standing' }),
    { id: 'topKind', label: 'Top', group: 'Material', type: 'choice', defaultValue: 'boards', options: [{ value: 'boards', label: 'Glued pine boards 21 mm' }, { value: 'plywood', label: 'Birch plywood 18 mm (stays flatter)' }] },
    boxBoards('for sides and doors; turn the planed side out, sand it and paint it'),
    finishParameter('lacquer'),
    handleParameter(),
  ],
  groups: () => ['structural', 'planed', 'panel'],
  fixMat: () => 'stainless_a2',
  build(p, b) {
    const k = layout(b, p);
    frame(k);
    for (const d of b.parts) if (d.group !== 'planed') d.applyFinishFactor = 1 / 3;     // the frame gets one coat, what you see three
    b.begin('Side panel', 'upright boards glued into one panel, screwed on from inside');
    side(k, -1);
    b.end();
    b.begin('Side panel', 'upright boards glued into one panel, screwed on from inside');
    side(k, 1);
    b.end();
    top(k);
    const kg = ownWeight(b), door = doors(k);
    tank(k);
    finish(k, kg, door);
  },
};

function layout(b, p) {
  const [L, B, HT] = own(p) ? [p.tankLength, p.tankDepth, p.tankHeight] : (TANKS[p.tank] ?? TANKS.t240).map((v) => v * 10);
  const H = p.height, tt = p.topKind === 'plywood' ? 18 : T, zu = H - tt, zr = zu - RAIL, yR = -GAP, yF = yR - B;
  // weight: water to the brim, glass by the size of the tank, gravel and stones 15 % of the water
  const v = (L * B * HT) / 1e6, g = L <= 600 ? 5 : L <= 800 ? 6 : L <= 1000 ? 8 : L <= 1200 ? 10 : 12;
  const glass = ((2 * (L + B) * HT + L * B) / 1e6) * g * 2.5, full = v * 1.15 + glass;
  // as many bays as the rails need: at most 1 mm and at most 1/1000 of the span, creep included
  const q = (full * 9.81) / (2 * L), sag = (s) => ((5 * q * s ** 4) / (384 * elasticity({ t: RAIL, w: P }) * ((P * RAIL ** 3) / 12))) * creep('permanent', 1);
  let n = L >= 1200 ? 2 : 1;
  while (sag((L - P) / n) > Math.min(1, (L - P) / n / 1000)) n++;
  const step = (L - P) / n, posts = Array.from({ length: n + 1 }, (_, i) => -(L - P) / 2 + i * step);
  return { b, p, A: axes(b), L, B, HT, H, tt, zu, zr, yR, yF, litres: v, glass, full, q, sag: sag(step), n, step, posts };
}

/**
 * Joint with two dowels Ø10 between end grain and the part it stands on or against.
 * @param {any} b @param {any[]} at @param {number[]} dir @param {any} seam @param {string} label
 */
const pin = (b, at, dir, seam, label) => dowelJoint(b, { at, dir, d: 10, L: 60, into: 28, seam, label });

function frame(k) {
  const { b, A, L, zr, zu, yR, yF, posts } = k;
  b.begin('Frame', 'sills, posts and rails on top of each other, with dowels and glue; the rails lie on the posts');
  const lines = /** @type {[number, number, number][]} */ ([[yF, yF + PD, 1], [yR - PD, yR, -1]]);       // front, back, side of the rail
  for (const [y0, y1, s] of lines) {
    const ym = (y0 + y1) / 2, yr = s > 0 ? y0 : y1 - P, yc = yr + P / 2, front = s > 0;
    A.block(front ? 'Front sill' : 'Rear sill', '45x70', [-L / 2, y0, 0], [L / 2, y1, SILL], { remark: 'flat on the floor over its whole length' });
    A.block(front ? 'Front rail' : 'Rear rail', '45x95', [-L / 2, yr, zr], [L / 2, yr + P, zu], { visible: front ? 'front' : undefined, remark: 'on edge, straight under the wall of the tank; choose a straight one' });
    for (const x of posts) {
      A.block('Post', '45x70', [x - P / 2, y0, SILL], [x + P / 2, y1, zr]);
      pin(b, [-20, 20].map((d) => A.p(x, ym + d, SILL)), [0, 0, -1], [A.p(x, y0 + 3, SILL), A.p(x, y1 - 3, SILL)], 'post–sill');
      pin(b, [-11, 11].map((d) => A.p(x + d, yc, zr)), [0, 0, 1], [A.p(x - P / 2 + 3, yc, zr), A.p(x + P / 2 - 3, yc, zr)], 'post–rail');
    }
  }
  // across: the upper ones lie on the ledge of the posts behind the rails, the lower ones between the sills
  for (const x of posts) for (const [name, size, y0, y1, z0, h] of /** @type {[string, string, number, number, number, number][]} */ ([['Cross rail', '45x95', yF + P, yR - P, zr, RAIL], ['Sill tie', '45x45', yF + PD, yR - PD, 0, SILL]])) {
    A.block(name, size, [x - P / 2, y0, z0], [x + P / 2, y1, z0 + h]);
    const at = (y) => (h === RAIL ? [24, 71].map((z) => A.p(x, y, z0 + z)) : [-11, 11].map((d) => A.p(x + d, y, h / 2)));
    for (const [y, d] of [[y0, -1], [y1, 1]]) pin(b, at(y), [0, d, 0], h === RAIL ? [A.p(x, y, z0 + 3), A.p(x, y, z0 + h - 3)] : [A.p(x - 19, y, h / 2), A.p(x + 19, y, h / 2)], h === RAIL ? 'cross rail–rail' : 'sill tie–sill');
  }
  b.end();
  rearBrace(A, { u0: -L / 2, u1: L / 2, v0: SILL, v1: zr, surface: yR, posts, depth: PD });
  bottom(k);
}

/** Bottom boards from front to back over both sills, screwed on from below; strips between the posts close it. */
function bottom({ b, A, yR, yF, posts, n }) {
  b.begin('Bottom', 'boards from front to back, screwed on from below through the sills', { turned: true });
  const fix = (x, y) => A.screw([x, y, 0], [0, 0, 1], { through: SILL, receive: T, insertion: 15, type: 'woodScrew', label: 'sill–bottom board (from below)' });
  for (let i = 0; i < n; i++) for (const q of distribution(posts[i] + P / 2 + 1, posts[i + 1] - P / 2 - 1, 118, 2, 'equal')) {
    A.block('Bottom board', '21x118', [q.a0, yF, SILL], [q.a1, yR, SILL + T], { rip: q.rip, ripCuts: q.rip ? 1 : 0, visible: 'upper' });
    for (const y of [yF + 48, yR - 48]) for (const f of [0.2, 0.8]) fix(q.a0 + f * (q.a1 - q.a0), y);
  }
  for (const x of posts) {
    const y0 = yF + PD + 1, y1 = yR - PD - 1, m = Math.max(2, Math.ceil((y1 - y0) / 250) + 1);
    A.block('Bottom strip', '21x69', [x - P / 2, y0, SILL], [x + P / 2, y1, SILL + T], { rip: P, ripCuts: 1, visible: 'upper' });
    for (let i = 0; i < m; i++) A.screw([x + (i % 2 ? 9 : -9), y0 + 42 + (i * (y1 - y0 - 84)) / (m - 1), 0], [0, 0, 1], { through: SILL, receive: T, insertion: 15, type: 'woodScrew', label: 'sill tie–bottom strip (from below)' });
  }
  b.end();
}

/** Glued side panel, clear of the floor, from the front to the wall: it also hides the hoses. */
function side({ b, p, A, L, zu, zr, yR, yF }, s) {
  const x = (s * L) / 2, { t, w } = parseSize(p.board);
  glued(b, { name: 'Side panel', min: [Math.min(x, x + s * t), yF, 8], max: [Math.max(x, x + s * t), 0, zu], along: 'z', board: w, thick: t, extra: { visible: 'front', remark: '8 mm clear of the floor, so the end grain stays dry' } });
  const fix = (/** @type {number} */ y, /** @type {number} */ z) => A.screw([x - s * P, y, z], [s, 0, 0], { through: P, receive: t, insertion: 15, type: 'woodScrew', label: 'frame–side panel (from inside; slotted holes at the back)' });
  for (const y0 of [yF, yR - PD]) for (const f of [0.12, 0.5, 0.88]) for (const d of [18, 52]) fix(y0 + d, SILL + f * (zr - SILL) + (d === 18 ? 8 : -8));
  for (const f of [0.2, 0.8]) for (const z of [28, 67]) fix(yF + P + f * (yR - yF - 2 * P), zr + z);
}

function top(k) {
  const { b, A, p, L, H, zu, yR, yF, posts, n, tt } = k, x = L / 2 + SIDE;
  b.begin('Top', p.topKind === 'plywood' ? 'one piece of plywood, the edges sanded round and varnished' : 'boards glued into one panel, planed or sanded dead flat');
  if (p.topKind === 'plywood') b.sheet({ name: 'Top', kind: 'birchPlywood', thickness: 18, min: [-x, yF - FRONT, zu], max: [x, 0, H], visible: 'upper' });
  else glued(b, { name: 'Top board', min: [-x, yF - FRONT, zu], max: [x, 0, H], along: 'x', extra: { visible: 'upper' } });
  for (const s of [-1, 1]) b.hole({ pos: [s * (L / 2 - 75), -40, H], dir: [0, 0, -1], d: 45, L: tt, to: [s * (L / 2 - 175), -40, H], label: 'slot 45 × 145 for hoses and cables (2× Ø45, saw out between)' });
  b.end();
  // corner cleats against the rails: short screws from below, the load does not pass through them
  for (let i = 0; i < n; i++) for (const [v, sd] of [[yF + P, 1], [yR - P, -1]]) {
    const u0 = posts[i] + P / 2, u1 = posts[i + 1] - P / 2, c = cornerCleat(A, { u0, u1, v, side: sd, z: zu, outside: false, receive: P }), m = Math.max(2, Math.ceil((u1 - u0 - 80) / 300) + 1);
    for (let j = 0; j < m; j++) c.lower(u0 + 40 + (j * (u1 - u0 - 80)) / (m - 1), { receive: tt, label: 'corner cleat–top (from below)' });
  }
}

/** Doors on the outer posts; a bay wider than 620 mm gets two. They cover 16 mm of the frame all round. */
function doors(k) {
  const { b, p, A, yF, zr, posts, n } = k, za = SILL - OVER, zb = zr + OVER, h = zb - za, list = [];
  for (let i = 0; i < n; i++) {
    const x0 = posts[i] + P / 2, x1 = posts[i + 1] - P / 2, mid = (x0 + x1) / 2;
    if (x1 - x0 > 620) list.push([x0 - OVER, mid - 1.5, 'left', [x0 + 4, mid - 20], x0], [mid + 1.5, x1 + OVER, 'right', [mid + 20, x1 - 4], x1]);
    // single doors open away from each other and meet over the middle post
    else if (i < n / 2) list.push([x0 - OVER, n > 1 ? posts[i + 1] - 1.5 : x1 + OVER, 'left', [x0 + 4, x1 - 4], x0]);
    else list.push([posts[i] + 1.5, x1 + OVER, 'right', [x0 + 4, x1 - 4], x1]);
  }
  for (const [xa, xb, side, xIn, xh] of /** @type {[number, number, string, number[], number][]} */ (list)) pineDoor({ b, A, yF, xi: side === 'left' ? -xh : xh }, { xa, xb, za, zb, side, zLedges: [za + 0.16 * h, zb - 0.16 * h - 43], xIn, zHandle: zb - 150, size: p.board, plateOn: 'post', group: `door at ${Math.round(xa)}` });
  return Math.max(...list.map(([xa, xb]) => xb - xa));
}

/** Foam mat and tank (display). */
function tank({ b, L, B, HT, H, yR, yF }) {
  boxShape(b, 'Foam mat', [-L / 2, yF, H], [L / 2, yR, H + 6], '#3b3f42');
  boxShape(b, 'Water', [-L / 2 + 10, yF + 10, H + 16], [L / 2 - 10, yR - 10, H + HT - 30], '#8fc4d6', { seeThrough: 0.45 });
  boxShape(b, 'Aquarium (not included)', [-L / 2, yF, H + 6], [L / 2, yR, H + 6 + HT], '#cfe3ea', { seeThrough: 0.25 });
  b.article('aquariumMat', Math.ceil((L * B) / 1e4) / 100, 'under the whole tank: it takes up 1–2 mm of unevenness');
}

function finish(k, kg, door) {
  const { b, p, L, B, H, HT, zu, zr, yF, full, litres: v, step, sag, n, q, posts } = k, D = -yF + FRONT, all = full + kg;
  b.bending({ name: 'Rail under the full aquarium', L: step, t: RAIL, w: P, P: 0.625 * q * step, duration: 'permanent', limit: 1000 });
  b.bending({ name: 'Bottom board (canister filter 10 kg)', L: B - PD, t: T, w: 100, P: 100, duration: 'long' });
  b.tilt({ name: 'empty cabinet, door open, 10 kg on the handle', P: 130, armLoad: door, armWeight: D / 2, extraKg: k.glass, advice: 'Fix it to the wall.' });
  b.wallAnchor({ side: 1, xs: [-(L / 2 - 25), L / 2 - 25], explanation: 'anchor the cabinet to the wall' });
  const m2 = Math.round(all / ((L * (B + GAP)) / 1e6) / 10) * 10, inside = [posts[1] - posts[0] - P, B, zr - SILL - T].map(Math.round);
  b.infoLine('Outside dimension (W × D × H)', `${Math.round(L + 2 * SIDE)} × ${Math.round(D)} × ${H} mm; with the aquarium ± ${H + HT + 6} mm high`);
  b.infoLine('Weight of the full aquarium', `± ${Math.round(full)} kg: ${Math.round(v)} litres of water, glass ± ${Math.round(k.glass)} kg, gravel and stones ± ${Math.round(v * 0.15)} kg`);
  b.infoLine('Rails under the aquarium', `bend ${sag.toFixed(2)} mm, creep included (limit ${Math.min(1, step / 1000).toFixed(2)} mm)`);
  b.infoLine('Load on the floor', `± ${m2} kg per m² under the cabinet; ± ${Math.round(all / (2 * L / 1000))} kg per metre of sill`);
  b.infoLine('Room behind a door', `${inside.join(' × ')} mm; a filter for 120–350 litres is ± Ø${FILTER.d} × ${FILTER.h} mm`);
  if (inside[2] < FILTER.h + 40) b.message('warning', `Only ${inside[2]} mm high inside: a filter of ${FILTER.h} mm plus its hoses does not fit. Choose a higher cabinet.`);
  // dwellings are designed for 2 kN/m² over the whole room
  if (all > 250) b.message('warning', `Floor: ± ${Math.round(all)} kg on ± ${((L * B) / 1e6).toFixed(1)} m² is more than the 200 kg per m² a wooden floor in a house is designed for. A concrete slab carries it. On joists: put it along a load-bearing wall, across the joists${all > 400 ? ', and let a structural engineer check the floor first' : ', and ask a builder when you are not sure what lies underneath'}.`, 'floor.load');
  else b.message('info', 'Floor: put it along a wall and across the joists; a sound wooden floor then carries this.', 'floor.load');
  b.message('warning', 'Electricity and water: let every cable hang lower than its socket before it goes up (drip loop), so drops never run into the plug. Screw the power strip high against a side panel, never on the bottom under the hoses. Use a circuit with a 30 mA residual-current device, and pull the plugs before you put your hands in the water.', 'aquarium.electric');
  b.message('info', 'Level the empty cabinet with thin plastic packers under the sills, every 300 mm, until the top is within 1 mm over its length and depth. Never pack under the glass itself. Fill the tank a third, wait a day and check again.');
  b.message('info', 'Ask the maker of the tank whether a foam mat may be used: under a tank with a plastic base frame it is often not allowed, because the frame has to stand on its edge.');
  b.message('info', 'Varnish everything three times, also the end grain, the slots and the inside. Put the filter in a tray: it catches what drips when you open it. The back stays open, so damp air gets out.');
  b.size('front', [-L / 2 - SIDE, 0, H], [L / 2 + SIDE, 0, H], 'h', 'upper', 0);
  b.size('front', [-L / 2 - SIDE, 0, 0], [-L / 2 - SIDE, 0, H], 'v', 'left', 0);
  b.size('front', [posts[0], 0, 0], [posts[1], 0, 0], 'h', 'lower', 0);
  b.size('side', [0, yF - FRONT, H], [0, 0, H], 'h', 'upper', 0);
  b.size('side', [0, -GAP, 0], [0, 0, 0], 'h', 'lower', 0);
  b.size('side', [0, 0, zr], [0, 0, zu], 'v', 'right', 0);
  b.step('Pick straight timber for the rails and look along every edge. Saw all posts to exactly the same length, with a stop on the mitre saw.');
  b.step('Drill the dowel holes with a jig. Glue the front (sill, posts, rail) and the back flat on the floor, clamp them and check the diagonals.');
  b.step('Glue both frames together with the cross rails and the sill ties. Lay a straight edge over the rails: plane down what sticks up.');
  b.step('Screw the brace on the back. Lay the frame on its side and screw the bottom boards on from below.');
  b.step('Glue the side panels, the doors and the top from boards; let them dry overnight and sand them flat.');
  b.step('Screw the sides on from inside, with slotted holes at the back so the wood can move. Screw the corner cleats to the rails, flush with the top.');
  b.step('Saw the slots for the hoses in the top, varnish all parts and screw the top on from below through the cleats.');
  b.step('Hang the doors. Put the cabinet in place, level it and screw it to the wall with the two brackets on the top, behind the place of the tank.');
  b.step('Lay the foam mat, put the tank on it with its walls above the rails, and lead hoses and cables down through the slots.');
}
