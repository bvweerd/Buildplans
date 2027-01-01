// Ways over wet ground: a boardwalk on sleepers (spång) and a small bridge over a ditch.
// Sources: Västkuststiftelsen, standard for signs and boardwalks (bearers at most 1600 mm apart, 15 mm between the planks,
// mesh against slipping with the crosswise wires on top); EN 1991-2 (footbridge: 5 kN/m²); read 2026-12-26.
import { axes } from '../blocks/basis.js';
import { fits } from '../blocks/beam.js';
import { distributeBoards } from '../blocks/distribute.js';
import { finishParameter, fixMatParameter, number } from '../blocks/parameters.js';
import { railingMessages, straightRailing } from '../blocks/railing.js';
import { bendingStrength } from '../core/strength.js';

const T = 45, SL = 95, GROUPS = ['pressureTreated', 'deckingBoards'];
const c24 = (t, w) => ({ grade: 'C24', fmd: bendingStrength({ t, w, duration: 'short', serviceClass: 3, outdoor: true }) });

/** Mesh against slipping, stapled on the boards. */
function gripMesh(b, { x0, x1, y0, y1, z }) {
  // drawn as wide wires with the boards visible between them; the real mesh is finer
  const nx = Math.round((x1 - x0) / 300), ny = Math.max(1, Math.round((y1 - y0) / 400));
  const wire = (xa, xb, ya, yb, as) => b.cladding({ name: 'Anti-slip mesh', poly: [[xa, ya, z], [xb, ya, z], [xb, yb, z], [xa, yb, z]], n: [0, 0, 1], as, t: 2, colour: '#8c9196', kg: 1 / (nx + ny + 2) });
  for (let i = 0; i <= nx; i++) { const x = x0 + (i * (x1 - x0 - 4)) / nx; wire(x, x + 4, y0, y1, [0, 1, 0]); }
  for (let i = 0; i <= ny; i++) { const y = y0 + (i * (y1 - y0 - 4)) / ny; wire(x0, x1, y, y + 4, [1, 0, 0]); }
  const m2 = ((x1 - x0) * (y1 - y0)) / 1e6;
  b.article('chickenWire', Math.ceil(m2 * 1.05), `${m2.toFixed(1)} m² on the walking surface, crosswise wires on top`);
  b.article('meshStaples', Math.max(1, Math.ceil(m2 / 12)), 'every 100 mm along the edges and every 200 mm in between; hammer all points flat');
}

// ===================================================================== boardwalk
const WIDTHS = [
  { value: '2', label: '405 mm: one person, forest path' }, { value: '3', label: '615 mm: one person, comfortable' },
  { value: '4', label: '825 mm: wheelbarrow' }, { value: '5', label: '1035 mm: two people pass' },
];
const REACH = 1600, STRINGER = 120;

/** Pieces over the bays i … j, joints on a sleeper, staggered: `first` bays in the first piece. */
function pieces(n, most, first) {
  const out = [];
  for (let i = 0; i < n;) { const j = Math.min(n, i + (i === 0 ? Math.min(first, most) : most)); out.push([i, j]); i = j; }
  return out;
}

/** Screws of the ends of a lengthwise part beside the middle of the sleepers. */
const along = (k, i, j, n) => (k === i && i > 0 ? 26 : k === j && j < n ? -26 : 0);

export const boardwalk = {
  id: 'boardwalk', name: 'Boardwalk over wet ground', sv: 'Spång över våt mark', category: 'Decks, fences & paths', outside: true,
  description: 'Boardwalk on sleepers for damp or boggy ground: planks lengthwise as on a forest path, or boards across on beams for a wheelbarrow. With mesh against slipping.',
  parameters: [
    number('length', 'Length', 1500, 15000, 4000, { step: 50 }),
    { id: 'planks', label: 'Width', group: 'Dimensions', type: 'choice', defaultValue: '3', options: WIDTHS },
    { id: 'style', label: 'Style', group: 'Layout', type: 'choice', defaultValue: 'lengthwise', options: [{ value: 'lengthwise', label: 'planks lengthwise' }, { value: 'across', label: 'boards across on beams' }] },
    { id: 'ground', label: 'Ground', group: 'Layout', type: 'choice', defaultValue: 'firm', options: [{ value: 'firm', label: 'damp but firm: sleepers on gravel' }, { value: 'soft', label: 'soft or boggy: a wide plank under every sleeper' }] },
    { id: 'mesh', label: 'Mesh against slipping', group: 'Layout', type: 'tick', defaultValue: true },
    fixMatParameter('stainless_a2'), finishParameter('none'),
  ],
  groups: () => GROUPS,
  build(p, b) {
    const X = p.length / 2, count = Number(p.planks), W = count * 195 + (count - 1) * 15, Y = W / 2, across = p.style === 'across', soft = p.ground === 'soft';
    const base = soft ? T : 0, zs = base + SL, top = across ? zs + STRINGER + 28 : zs + T;
    const n = Math.max(1, Math.ceil((p.length - 240) / (across ? 1500 : REACH))), step = (p.length - 240) / n, xs = Array.from({ length: n + 1 }, (_, i) => -X + 120 + i * step);
    const SW = W + 300;
    for (const x of xs) {
      if (soft) b.block({ name: 'Ground plank', section: '45x195', min: [x - 97.5, -SW / 2 - 100, 0], max: [x + 97.5, SW / 2 + 100, T], remark: 'flat on the ground, spreads the load' });
      b.block({ name: 'Sleeper', section: '95x95', min: [x - SL / 2, -SW / 2, base], max: [x + SL / 2, SW / 2, zs] });
      if (soft) for (const y of [-SW / 2 + 60, SW / 2 - 60]) for (const d of [-20, 20]) b.screw({ pos: [x + d, y + d, 0], dir: [0, 0, 1], through: T, receive: SL, insertion: 50, type: 'structuralScrew5', label: 'ground plank–sleeper (from below)' });
    }
    const most = Math.max(1, Math.floor((5390 - 240) / step)), half = Math.max(1, Math.floor(most / 2));
    const seg = (k, i, j) => [i === 0 ? -X : xs[i], j === n ? X : xs[j], k];
    if (!across) {
      for (let k = 0; k < count; k++) for (const [i, j] of pieces(n, most, k % 2 ? half : most)) {
        const y = -Y + k * 210, [x0, x1] = seg(k, i, j);
        b.block({ name: 'Walking plank', section: '45x195', min: [x0, y, zs], max: [x1, y + 195, zs + T], visible: false, remark: 'heart side up, edges rounded; joints on the middle of a sleeper' });
        for (let m = i; m <= j; m++) for (const d of [40, 155]) b.screw({ pos: [xs[m] + along(m, i, j, n), y + d, zs + T], dir: [0, 0, -1], through: T, receive: SL, insertion: 65, type: 'structuralScrew6', label: 'walking plank–sleeper' });
      }
      b.bending({ name: 'Walking plank (150 kg: person with a load, on one plank)', L: step, t: T, w: 195, P: 1500 });
    } else acrossDeck(b, { X, Y, xs, zs, n, step, pcs: (k) => pieces(n, most, k % 2 ? half : most), seg });
    if (p.mesh) gripMesh(b, { x0: -X, x1: X, y0: -Y, y1: Y, z: top });
    const press = (W * step * 2e-3 + 1500) / ((soft ? 195 * (SW + 200) : SL * SW)) * 1000;
    b.infoLine('Outside dimension (L × W × H)', `${p.length} × ${W} × ${top} mm`);
    b.infoLine('Sleepers', `${n + 1} pieces, ${Math.round(step)} mm apart, ${Math.round(press)} kN/m² on the ground with 150 kg and people behind it`);
    b.message('info', soft ? 'Very soft bog carries only about 5–10 kN/m²: when a foot sinks in more than a boot, use posts driven down to firm ground instead (at least 600–700 mm deep).' : 'Take away the turf under every sleeper and lay 50–100 mm of gravel, so the timber dries and frost lifts it less. Keep the sleepers clear of standing water where you can.');
    b.message(p.mesh ? 'info' : 'warning', p.mesh ? 'Wet timber in the shade is as slippery as ice: the mesh gives grip when its crosswise wires lie on top. Brush off algae and leaves in spring and autumn.' : 'Without mesh a boardwalk is slippery when it is wet or covered with algae: choose the mesh, or keep to a dry and sunny place.');
    b.message('info', 'Timber in contact with the ground: use class NTR A for the sleepers. In a wet area the ground may be a protected biotope, and near a lake, stream or the sea the shore protection (strandskydd) can ask for an exemption, also for a boardwalk. On another person\'s land you need the owner\'s permission.', 'permit.info');
    b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
    if (n > 1) b.size('front', [xs[0], 0, 0], [xs[1], 0, 0], 'h', 'lower', -1);
    b.size('side', [0, -Y, 0], [0, Y, 0], 'h', 'lower', 0);
    b.size('side', [0, Y, 0], [0, Y, top], 'v', 'right', 0);
    b.step('Stretch a line, remove the turf under every sleeper and lay gravel. Set the sleepers level across the walk; along it they may follow the ground.');
    if (soft) b.step('Screw the ground planks from below to the sleepers before you lay them out.');
    if (across) b.step('Set the beams on the sleepers, joints on the middle of a sleeper and not beside each other, and fix them with two screws at an angle.');
    b.step(across ? 'Screw the boards across the beams from one end, with 15 mm between them; the last ones are ripped to fit.' : 'Lay the planks with 15 mm between them, heart side up, and screw them down with two screws per sleeper; pre-drill at the ends. Joints on the middle of a sleeper, never two beside each other.');
    if (p.mesh) b.step('Roll out the mesh with the crosswise wires on top, staple it down and hammer every sharp end flat.');
  },
};

/** Boards across on beams of 45 × 120 on edge. */
function acrossDeck(b, { X, Y, xs, zs, n, step, pcs, seg }) {
  const m = Math.max(2, Math.ceil((2 * Y - 2 * 60 - T) / 450) + 1), ys = Array.from({ length: m }, (_, i) => -Y + 60 + T / 2 + (i * (2 * Y - 120 - T)) / (m - 1)), z = zs + STRINGER;
  const joints = [];
  for (const [k, y] of ys.entries()) for (const [i, j] of pcs(k)) {
    const [x0, x1] = seg(k, i, j);
    if (j < n) joints.push([k, xs[j]]);
    b.block({ name: 'Lengthwise beam', section: '45x120', min: [x0, y - T / 2, zs], max: [x1, y + T / 2, z], remark: 'joints on the middle of a sleeper' });
    for (let q = i; q <= j; q++) for (const d of [-1, 1]) b.screw({ pos: [xs[q] + along(q, i, j, n) + (along(q, i, j, n) ? 0 : d * 18), y + (d * T) / 2, zs + 40], dir: [0, -d * 0.4, -1], through: 43, receive: SL, insertion: 57, type: 'structuralScrew5', label: 'lengthwise beam–sleeper (at an angle)' });
  }
  for (const r of distributeBoards(-X, X, 120, 15, 60)) {
    b.block({ name: 'Deck board', section: '28x120', min: [r.a0, -Y, z], max: [r.a1, Y, z + 28], rip: r.rip, ripCuts: r.rip ? 1 : 0, visible: false, remark: 'heart side up' });
    for (const [k, y] of ys.entries()) for (const d of [-1, 1]) {
      let x = (r.a0 + r.a1) / 2 + d * Math.min(35, (r.a1 - r.a0) / 4);
      const near = joints.find(([q, v]) => q === k && Math.abs(v - x) < 12);
      if (near) x = near[1] + d * 14;
      b.screw({ pos: [x, y + d * 6, z + 28], dir: [0, 0, -1], through: 28, receive: STRINGER, insertion: 42, type: 'structuralScrew5', label: 'deck board–lengthwise beam' });
    }
  }
  b.bending({ name: 'Lengthwise beam (150 kg: person with a load)', L: step, t: STRINGER, w: T, P: 1500 });
  b.bending({ name: 'Deck board (person of 100 kg on one board)', L: ys[1] - ys[0], t: 28, w: 120, P: 1000 });
}

// ===================================================================== footbridge
const H1 = 195, BANK = 450, REST = 100, SEAT = -50, LOAD = 5e-3 + 0.35e-3, BOARD = 120;

/** Number of beams for the width and the load: at most 480 mm apart. */
function beamCount(W, L) {
  for (let n = Math.max(2, Math.ceil((W - T) / 480) + 1); n <= 10; n++) if (fits(H1, T, L, LOAD * (n === 2 ? W / 2 : (W - T) / (n - 1)), 1.5, c24(H1, T))) return n;
  return 0;
}

export const footbridge = {
  id: 'footbridge', name: 'Small bridge over a ditch', sv: 'Gångbro över dike', category: 'Decks, fences & paths', outside: true,
  description: 'Footbridge for a ditch or small stream: beams 45 × 195 on sleepers well back from the edge, boards across and a railing with upright balusters on one or both sides.',
  parameters: [
    number('span', 'Width of the ditch (at the top)', 800, 3200, 2000, { step: 50 }),
    number('width', 'Width of the bridge', 800, 1600, 1100, { step: 10, hint: 'between two railings about 90 mm less; wheelbarrow or ride-on mower: measure it' }),
    number('drop', 'Height above the bottom of the ditch', 300, 2500, 1000, { step: 50 }),
    { id: 'railing', label: 'Railing', group: 'Layout', type: 'choice', defaultValue: 'both', options: [{ value: 'none', label: 'none (kerb only)' }, { value: 'one', label: 'on one side' }, { value: 'both', label: 'on both sides' }] },
    { id: 'mesh', label: 'Mesh against slipping', group: 'Layout', type: 'tick', defaultValue: true },
    fixMatParameter('hotDipGalvanised'), finishParameter('none'),
  ],
  groups: () => GROUPS,
  build(p, b) {
    const W = p.width, Y = W / 2, xs = p.span / 2 + BANK, X = xs + REST, L = 2 * xs, zj = SEAT + SL, z = zj + H1, top = z + 28;
    const n = beamCount(W, L);
    if (!n) { b.message('error', 'This span and width ask for more than ten beams: choose a narrower bridge or a smaller span.'); b.abort(); return; }
    const ys = Array.from({ length: n }, (_, i) => -Y + T / 2 + (i * (W - T)) / (n - 1)), s = ys[1] - ys[0];
    banks(b, { p, Y, top, X });
    for (const e of [-1, 1]) {
      b.block({ name: 'Sleeper', section: '95x95', min: [e * xs - SL / 2, -Y, SEAT], max: [e * xs + SL / 2, Y, zj], remark: 'half in the ground on 150 mm of gravel, with a strip of roofing felt on top' });
      for (const y of [(ys[0] + ys[1]) / 2, (ys.at(-1) + ys.at(-2)) / 2].slice(0, n === 2 ? 1 : 2)) b.hole({ pos: [e * xs, y, zj], dir: [0, 0, -1], d: 12, L: SL, label: 'pin of reinforcing bar Ø10 × 800 through the sleeper into the ground' });
      for (const [i, y] of ys.entries()) b.angleBracket({ c: [e * xs, y + (i < n / 2 ? T / 2 : -T / 2), zj], nA: [0, 0, 1], nB: [0, i < n / 2 ? 1 : -1, 0], explanation: 'lengthwise beam on the sleeper, on the inside; anchor screws 5 × 35' });
      b.block({ name: 'End board', section: '45x195', min: [e > 0 ? X : -X - T, -Y, zj], max: [e > 0 ? X + T : -X, Y, z], remark: 'closes the end grain of the beams and holds back the gravel of the path' });
      for (const y of ys) for (const [j, h] of [40, 97, 155].entries()) b.screw({ pos: [e * (X + T), y + (j % 2 ? 7 : -7), zj + h], dir: [-e, 0, 0], through: T, receive: 1000, insertion: 75, type: 'structuralScrew6', label: 'end board–lengthwise beam' });
    }
    for (const y of ys) b.block({ name: 'Lengthwise beam', section: '45x195', min: [-X, y - T / 2, zj], max: [X, y + T / 2, z], remark: 'crown upwards; strip of roofing felt or butyl tape on top' });
    noggings(b, { p, X, ys, zj });
    const rows = distributeBoards(-X - T, X + T, BOARD, 8, 60), end = X + T;
    for (const r of rows) {
      b.block({ name: 'Deck board', section: '28x120', min: [r.a0, -Y, z], max: [r.a1, Y, top], rip: r.rip, ripCuts: r.rip ? 1 : 0, visible: false, remark: 'heart side up' });
      for (const y of ys) for (const [x, d] of boardSpots(r, X)) b.screw({ pos: [x, y + d * 6, top], dir: [0, 0, -1], through: 28, receive: H1, insertion: 42, type: 'structuralScrew5', label: 'deck board–lengthwise beam' });
    }
    const posts = sides(b, { p, rows, Y, X, zj, z, top });
    if (p.mesh) gripMesh(b, { x0: -end, x1: end, y0: -Y + (p.railing === 'none' ? 70 : T), y1: Y - (p.railing === 'both' ? T : 70), z: top });
    b.article('reinforcement10', Math.ceil((n === 2 ? 2 : 4) / 7), 'pins of 800 mm through the sleepers, so high water does not carry the bridge away');
    b.article('crushedRock', 0.3, '150 mm under both sleepers, on geotextile');
    b.article('geotextile', Math.ceil((2 * 0.7 * (W + 400)) / 1000), 'under the gravel of both sleepers');
    const Q = LOAD * (n === 2 ? W / 2 : s) * L;
    b.bending({ name: 'Lengthwise beam (500 kg/m² on the bridge)', L, t: H1, w: T, P: 0.625 * Q, consequence: 'high' });
    b.bending({ name: 'Deck board (person of 100 kg on one board)', L: s, t: 28, w: BOARD, P: 1000 });
    const R = (LOAD * L * W) / 2 / 1000, press = (R * 1000) / (SL * W) * 1000;
    b.infoLine('Load', `500 kg/m² (footbridge, EN 1991-2), ${n} beams ${Math.round(s)} mm apart over ${Math.round(L)} mm; not for a car, tractor or horse`);
    b.infoLine('Bearing on the banks', `${R.toFixed(1)} kN per sleeper, ${Math.round(press)} kN/m² on the gravel, ${BANK} mm back from the edge of the ditch`);
    b.infoLine('Outside dimension (L × W × H)', `${Math.round(2 * end)} × ${W + (p.railing === 'both' ? 190 : p.railing === 'one' ? 95 : 0)} × ${top + (posts ? 1100 : 45)} mm`);
    bridgeSummary(b, { p, X: end, Y, top, z, xs, posts });
  },
};

/**
 * Screws [x, side] of a deck board on one beam. A board over an end board (beyond ±X) gets one screw in that and two in the
 * beam, when enough of it (40 mm) lies on the beam.
 */
function boardSpots({ a0, a1 }, X) {
  const e = Math.min(35, (a1 - a0) / 4), mid = (a0 + a1) / 2, end = X + T;
  const two = [-1, 1].map((d) => [Math.sign(mid + d * e) * Math.min(Math.abs(mid + d * e), end - 12), d]);
  const s = Math.sign(mid), inner = s > 0 ? a0 : a1, on = s * (s * X - inner);
  if (s * (s > 0 ? a1 : a0) <= X || on < 40) return two;
  return [[inner + s * 15, -1], [s * (X - 15), 1], [s * (X + T / 2 + 11), 1]];
}

/** The banks, the ditch and the gravel ramps: only to show how the bridge lies. */
function banks(b, { p, Y, top, X }) {
  const a = p.span / 2, D = Math.min(p.drop - top, 900), out = X + 900, y0 = -Y - 350, t = 2 * Y + 700;
  if (D < 60) return;
  for (const s of [-1, 1]) {
    b.cladding({ name: 'Bank (existing)', poly: [[s * (a - D * 0.3), y0, -D], [s * a, y0, -60], [s * out, y0, -60], [s * out, y0, -D]], n: [0, 1, 0], as: [1, 0, 0], t, colour: '#8d9a6b', kg: 0, seeThrough: 0.45 });
    b.cladding({ name: 'Gravel ramp', poly: [[s * (X + T + 2), -Y, -58], [s * (X + T + 2), -Y, top - 45], [s * out, -Y, -58]], n: [0, 1, 0], as: [1, 0, 0], t: 2 * Y, colour: '#b9b4a6', kg: 0, seeThrough: 0.6 });
  }
}

/** Centres of the railing posts along the bridge, at most 1 m apart. */
function postPlaces(X) {
  const a = X - 150, n = Math.max(1, Math.ceil((2 * a) / 1000));
  return Array.from({ length: n + 1 }, (_, i) => -a + (i * 2 * a) / n);
}

/** A nogging beside every railing post keeps the outer beam upright. */
function noggings(b, { p, X, ys, zj }) {
  for (const s of p.railing === 'both' ? [-1, 1] : p.railing === 'one' ? [1] : []) {
    const yo = s > 0 ? ys.at(-1) : ys[0], yi = s > 0 ? ys.at(-2) : ys[1];
    if (ys.length === 2 && s < 0) continue;                  // the noggings of the other side reach over the whole width
    for (const u of postPlaces(X)) {
      const x = u + (u > 0 ? -1 : 1) * 72, x0 = x - T / 2;
      b.block({ name: 'Nogging', section: '45x145', min: [x0, Math.min(yo, yi) + T / 2, zj + 25], max: [x0 + T, Math.max(yo, yi) - T / 2, zj + 170], remark: 'keeps the outer beam upright beside a railing post' });
      for (const [y, d] of [[yo + (s * T) / 2, -s], [yi - (s * T) / 2, s]]) for (const h of [60, 135]) b.screw({ pos: [x, y, zj + h], dir: [0, d, 0], through: T, receive: 200, insertion: 75, type: 'structuralScrew6', label: 'lengthwise beam–nogging' });
    }
  }
}

/** Railing (with noggings beside its posts) or kerb along both sides. Returns the number of railing posts. */
function sides(b, { p, rows, Y, X, zj, z, top }) {
  let count = 0;
  const us = postPlaces(X), a = us.at(-1);
  for (const s of [-1, 1]) {
    if (p.railing === 'both' || (p.railing === 'one' && s > 0)) {
      const A = axes(b, { o: [0, s * Y, 0], u: [1, 0, 0], v: [0, s, 0] });
      straightRailing(A, { z: top, h: 1100, u: [-a - 47.5, a + 47.5], posts: us, bolts: [zj + 50, z - 40], foot: zj, capping: { u: [-a - 90, a + 90], mitre: [false, false] } });
      count += us.length;
    } else {
      const y = s > 0 ? Y - T : -Y;
      b.block({ name: 'Kerb', section: '45x45', min: [-X, y, top], max: [X, y + T, top + T], remark: 'keeps wheels and feet on the bridge; round the edges' });
      // through the middle of every fourth deck board, never in a gap
      for (const [i, r] of rows.entries()) if (i === 1 || i === rows.length - 2 || (i % 4 === 1 && i < rows.length - 3)) for (const d of [-20, 20]) b.screw({ pos: [(r.a0 + r.a1) / 2 + d, y + T / 2 + d / 5, top + T], dir: [0, 0, -1], through: T, receive: 28 + H1, insertion: 70, type: 'structuralScrew6', label: 'kerb–lengthwise beam' });
    }
  }
  if (count) {
    b.bending({ name: 'Railing post (50 kg per metre on the top rail)', L: 1100 + top - z + 40, t: SL, w: SL, P: 0.5 * Math.min(1000, us[1] - us[0]), kind: 'cantilever', consequence: 'high' });
    b.bending({ name: 'Top railing rail (100 kg leaning on it)', L: us[1] - us[0], t: 70, w: T, P: 1000 });
  }
  return count;
}

function bridgeSummary(b, { p, X, Y, top, z, xs, posts }) {
  if (posts) railingMessages(b, { h: 1100, drop: p.drop });
  if (p.railing !== 'both' && p.drop > 500) b.message('warning', p.railing === 'one' ? 'Fall of more than 0.5 m on the side without a railing: choose a railing on both sides when children or many people use the bridge.' : 'Fall of more than 0.5 m without a railing: choose a railing on at least one side.');
  b.message('info', 'Water: the bridge lies on top of the banks, so the whole ditch stays open. When the water ever comes higher than 300 mm below the beams, set both sleepers on higher ground or on a gravel bank; floating branches must be able to pass. The pins hold the bridge at high water: also tie one end to a tree or post with a steel cable.');
  b.message('info', 'Banks: set the sleepers on undisturbed, firm ground. When the bank crumbles or the ditch is deeper than 1 m, move them further back or have the bank checked.');
  b.message('info', 'Permit in Sweden: work in water needs a report (anmälan om vattenverksamhet) to the county administrative board (Länsstyrelsen) before you start, also for a bridge over a small stream (mean flow up to 1 m³/s). Near water the shore protection (strandskydd) can ask for an exemption, and a ditch can belong to a drainage association (markavvattningssamfällighet): ask first.', 'permit.info');
  b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 1);
  b.size('front', [-p.span / 2, 0, 0], [p.span / 2, 0, 0], 'h', 'lower', 0);
  b.size('front', [-X, 0, 0], [-X, 0, top], 'v', 'left', 0);
  b.size('side', [0, -Y, 0], [0, Y, 0], 'h', 'lower', 0);
  if (posts) b.size('side', [0, Y, top], [0, Y, top + 1100], 'v', 'right', 0);
  b.step(`Mark both sleepers ${Math.round(2 * xs)} mm apart (centre to centre), dig out 200 mm, lay geotextile and 150 mm of packed gravel. Set the sleepers level with each other, also across.`);
  b.step('Drill the sleepers and drive the pins of reinforcing bar 700 mm into the ground, bent over at the top.');
  b.step('Carry the beams over the ditch one by one with two people (about 15 kg each), lay them on the sleepers with a strip of roofing felt between, crown upwards, and screw the end boards and the noggings to them there. Put planks across to stand on.');
  b.step('Check the diagonals and fix every beam to the sleepers with an angle bracket.');
  b.step(`Screw the deck boards on from one end with 8 mm between them; their ends lie flush with the outer beam.`);
  if (posts) b.step('Bolt the railing posts to the outer beams with two carriage bolts each.');
  b.step(posts ? 'Screw the rails to the posts and the balusters to the rails, then fix the cap from below. Lay the mesh and fill the path with gravel up to the end boards.' : 'Screw the kerbs on, lay the mesh and fill the path with gravel up to the end boards.');
  void z;
}

export const designs = [boardwalk, footbridge];
