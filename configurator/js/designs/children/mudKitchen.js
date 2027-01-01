// Outdoor play kitchen (mud kitchen): worktop of boards with a bought stainless pan as the sink, a shelf under it, a back panel with a
// ledge and wooden pegs on the ends. The pan lifts out, so no water stays behind; the worktop and the shelf have gaps that drain.
import { axes, cornerCleat, layer } from '../../blocks/basis.js';
import { carryInfo } from '../../blocks/moving.js';
import { WOOD_OUTSIDE, finishParameter, fixMatParameter, number, speciesParameter } from '../../blocks/parameters.js';

const T = 28, LW = 70, LD = 45, OV = 65, GAP = 5;            // boards 28 mm; legs 45 × 70; overhang of the worktop at the ends: the pegs (45 mm) stay inside it
const PEG = 27, SUNK = 30, OUT = 45;                          // round rod ø27: depth in the leg, length outside
const PAN = { w: 305, d: 255 };                               // opening for a GN 1/2 pan (325 × 265 over the rim)
const Y = { front: 20, a: 120, b: 250, c: 375, end: 470 };    // worktop: front board, two middle boards (opening), rear board

export default {
  id: 'mudKitchen', name: 'Mud kitchen', sv: 'Utekök för barn', category: 'Play', outside: true,
  description: 'Outdoor play kitchen with a worktop at the height of the child, a removable stainless pan as the sink, a shelf under it, a back panel with a ledge and wooden pegs at the ends.',
  parameters: [
    number('width', 'Width', 800, 1200, 1000, { step: 50 }),
    number('height', 'Worktop height', 450, 700, 560, { hint: '2–3 years: 450–500; 3–5 years: 550–600; 5–8 years: 650–700' }),
    { id: 'sink', label: 'Sink', group: 'Layout', type: 'choice', defaultValue: 'left', options: [{ value: 'left', label: 'left' }, { value: 'right', label: 'right' }] },
    speciesParameter(WOOD_OUTSIDE), fixMatParameter('hotDipGalvanised'), finishParameter('woodOil'),
  ],
  groups: (p) => [...WOOD_OUTSIDE[p.material].groups, 'dowelRod'],
  build(p, b) {
    const H = p.height, xo = p.width / 2 - OV, zw = H - T;                    // xo: outer face of the legs; zw: under the worktop
    const zS = Math.round((H * 0.36) / 10) * 10, zt = H + 300;                // top of the shelf rails; top of the rear legs
    const bx = (p.sink === 'left' ? -1 : 1) * (p.width / 2 - OV - LW - 45 - 45 - PAN.w / 2);
    const k = { b, p, H, xo, zw, zS, zt, bx, xs: xo - LW };                   // xs: inner face of the legs
    frame(k); shelf(k); worktop(k); extras(k); back(k); report(k);
  },
};

/** Legs, side rails beside the legs, long rails between the side rails and the two rails beside the pan. */
function frame(k) {
  const { b, xo, zw, zS, zt, bx, xs } = k;
  b.begin('Frame', 'legs, side rails on the inside of the legs, long rails and the two rails beside the pan');
  for (const s of [1, -1]) {
    const x0 = s > 0 ? xs : -xo;
    b.block({ name: 'Front leg', section: '45x70', min: [x0, Y.front, 0], max: [x0 + LW, Y.front + LD, zw], remark: 'round all edges (radius 5 mm)' });
    b.block({ name: 'Rear leg', section: '45x70', min: [x0, Y.end, 0], max: [x0 + LW, Y.end + LD, zt], remark: 'round all edges (radius 5 mm)' });
  }
  for (const z1 of [zS, zw]) {
    for (const s of [1, -1]) {
      const x0 = s > 0 ? xs - 45 : -xs;
      b.block({ name: z1 === zw ? 'Worktop side rail' : 'Shelf side rail', section: '45x70', min: [x0, Y.front, z1 - 70], max: [x0 + 45, Y.end + LD, z1] });
      for (const y of [Y.front + LD / 2, Y.end + LD / 2]) for (const dz of [18, 52]) b.screw({ pos: [s * (xs - 45), y, z1 - 70 + dz], dir: [s, 0, 0], through: 45, receive: LW, insertion: 55, type: 'structuralScrew5', label: 'side rail–leg (from inside)' });
    }
    const xi = xs - 45;
    for (const [name, y0] of /** @type {[string, number][]} */ ([['Front rail', Y.front + LD], ['Rear rail', Y.end - 45]])) {
      b.block({ name, section: '45x70', min: [-xi, y0, z1 - 70], max: [xi, y0 + 45, z1] });
      for (const s of [1, -1]) for (const dz of [18, 52]) b.screw({ pos: [s * xs, y0 + 22.5, z1 - 70 + dz], dir: [-s, 0, 0], through: 45, receive: 200, insertion: 55, type: 'structuralScrew5', label: 'side rail–long rail' });
    }
  }
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? bx - PAN.w / 2 - 45 : bx + PAN.w / 2;
    b.block({ name: 'Pan rail', section: '45x70', min: [x0, Y.front + LD + 45, zw - 70], max: [x0 + 45, Y.end - 45, zw], remark: 'beside the opening for the pan' });
    for (const [y, dir] of [[Y.front + LD, 1], [Y.end, -1]]) for (const dz of [18, 52]) b.screw({ pos: [x0 + 22.5, y, zw - 70 + dz], dir: [0, dir, 0], through: 45, receive: 200, insertion: 55, type: 'structuralScrew5', label: 'long rail–pan rail' });
  }
  b.end();
}

/** Lower shelf of boards with drain gaps on the side rails. */
function shelf({ b, zS, xs }) {
  b.begin('Shelf', 'boards with a gap, screwed from below through the side rails');
  layer(axes(b), { name: 'Shelf board', size: `${T}x120`, s: [-xs, xs], r: [Y.front + LD, Y.end], surface: zS, gap: GAP, outside: true, visible: 'upper', label: undefined, extra: { remark: 'round the edges' } });
  b.end();
}

function worktop({ b, p, zw, bx }) {
  const A = axes(b), W = p.width / 2;
  b.begin('Worktop', 'boards with a gap; the two middle boards stop at the opening for the pan; screwed from below');
  const board = (s, r) => layer(A, { name: 'Worktop board', size: `${T}x120`, s, r, surface: zw, outside: true, visible: 'upper', label: undefined, extra: { remark: 'round the edges, sand smooth' } });
  board([-W, W], [0, Y.a]);
  for (const s of [[-W, bx - PAN.w / 2], [bx + PAN.w / 2, W]]) for (const r of [[Y.a + GAP, Y.a + GAP + 120], [Y.b, Y.b + 120]]) board(s, r);
  board([-W, W], [Y.c, Y.end]);
  b.end();
}

/** Back boards in front of the rear legs and the ledge on a cleat. */
function back({ b, H, zt, xo, xs }) {
  b.begin('Back panel', 'three boards on the front of the rear legs, screwed from behind, and a ledge on a corner cleat');
  for (let i = 0; i < 3; i++) {
    const z0 = H + 3 + i * 98;
    b.block({ name: 'Back board', section: '22x95', visible: 'front', min: [-xo, Y.end - 22, z0], max: [xo, Y.end, z0 + 95], remark: 'round the edges' });
    for (const s of [1, -1]) for (const [dx, dz] of [[-15, 25], [15, 70]]) b.screw({ pos: [s * (xs + LW / 2) + dx, Y.end + LD, z0 + dz], dir: [0, -1, 0], through: LD, receive: 22, insertion: 16, type: 'deckScrew', label: 'rear leg–back board (from behind)' });
  }
  const cl = cornerCleat(axes(b), { name: 'Ledge cleat', u0: -xs, u1: xs, v: Y.end - 22, side: -1, z: zt, receive: 22, label: 'ledge cleat–back board (+ glue)' });
  b.block({ name: 'Ledge', section: `${T}x145`, visible: 'upper', min: [-xo, Y.end + LD - 145, zt], max: [xo, Y.end + LD, zt + T], remark: 'round the edges well' });
  for (const u of [-xs + 40, -xs / 3, xs / 3, xs - 40]) cl.lower(u, { receive: T, label: 'ledge–ledge cleat (from below)' });
  b.end();
}

/** The pan and the pegs under the overhang of the worktop. */
function extras({ b, H, xo, bx }) {
  const y = (Y.a + Y.c) / 2, w = 325 / 2, d = 265 / 2, depth = 100, t = 2;
  const plate = (poly, n, as) => b.cladding({ name: 'Stainless pan GN 1/2', poly, n, as, t, colour: '#b9c0c4', kg: 0.15 });
  const x0 = bx - 148, x1 = bx + 148, y0 = y - 120, y1 = y + 120, z = H - depth;
  plate([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], [0, 0, 1], [1, 0, 0]);
  for (const s of [-1, 1]) {
    const xs = s < 0 ? x0 : x1 - t, ys = s < 0 ? y0 : y1 - t;
    plate([[xs, y0, z], [xs, y1, z], [xs, y1, H], [xs, y0, H]], [1, 0, 0], [0, 1, 0]);
    plate([[x0, ys, z], [x1, ys, z], [x1, ys, H], [x0, ys, H]], [0, 1, 0], [1, 0, 0]);
    // rim
    plate([[bx - w, y + s * d, H], [bx + w, y + s * d, H], [bx + w, y + s * (d - 16), H], [bx - w, y + s * (d - 16), H]], [0, 0, 1], [1, 0, 0]);
    plate([[bx + s * w, y - d, H], [bx + s * w, y + d, H], [bx + s * (w - 16), y + d, H], [bx + s * (w - 16), y - d, H]], [0, 0, 1], [0, 1, 0]);
  }
  b.article('gnPan', 1, 'the sink: it lies loose in the opening on its rim and lifts out to empty and wash');
  // thick pegs for spoons and pans, glued into a hole in the leg below the side rail and its screws
  for (const s of [1, -1]) for (const yh of [Y.front + LD / 2, Y.end + LD / 2]) {
    const z = H - 135, r = PEG / 2, x = [s * xo, s * (xo + OUT)];
    b.hole({ pos: [s * xo, yh, z], dir: [-s, 0, 0], d: PEG, L: SUNK, label: `peg hole Ø${PEG}` });
    const d = b.block({ name: `Peg (round rod ø${PEG})`, section: `${PEG}x${PEG}`, groups: ['dowelRod'], min: [Math.min(...x), yh - r, z - r], max: [Math.max(...x), yh + r, z + r], remark: `round the free end well; ${SUNK} mm longer than drawn: glued into the hole Ø${PEG} in the leg` });
    d.length += SUNK;
    d.glued = true;
    b.glueSeamLine([s * xo, yh - r, z], [s * xo, yh + r, z]);
    b.glue(1);
  }
}

function report({ b, p, H, zt, xo, xs, bx }) {
  b.wallAnchor({ side: 1, explanation: 'fix the kitchen to a wall or a sturdy fence, so a child cannot pull it over' });
  b.bending({ name: 'Front worktop board (child of 25 kg sitting on it)', L: 2 * xs - 135, t: T, w: 120, n: 1, P: 250 });
  b.bending({ name: 'Ledge (child of 25 kg hanging on it)', L: 2 * xs, t: T, w: 145, n: 1, P: 250 });
  b.infoLine('Outside dimension (W × D × H)', `${p.width} × ${Y.end + LD} × ${zt + T} mm`);
  carryInfo(b);
  b.infoLine('Worktop height', `${H} mm`);
  b.infoLine('Sink', 'stainless pan GN 1/2, 100 mm deep, ± 6 litres, loose');
  b.message('info', 'For children from 2 years, with an adult nearby. A child can drown in a few centimetres of water: empty the pan after playing and never leave a child under 4 alone with it.');
  b.message('info', 'Screwed to a wall or a fence that stands by itself. Keep it off the edge of terraces and stairs.');
  b.message('info', 'Round every edge, sink all screw heads and use a finish that is safe for toys (EN 71-3). Openings and protruding parts were chosen with EN 71-8 (2011 edition) in mind and a newer edition exists; this drawing is not a certified product and is meant for private use.');
  b.size('front', [-p.width / 2, 0, zt + T], [p.width / 2, 0, zt + T], 'h', 'upper', 0);
  b.size('front', [-xo, Y.front, 0], [xo, Y.front, 0], 'h', 'lower', 0);
  b.size('front', [bx - PAN.w / 2, 0, H], [bx + PAN.w / 2, 0, H], 'h', 'upper', 1);
  b.size('front', [-p.width / 2, 0, 0], [-p.width / 2, 0, H], 'v', 'left', 0);
  b.size('front', [-p.width / 2, 0, 0], [-p.width / 2, 0, zt + T], 'v', 'left', 1);
  b.size('side', [0, 0, H], [0, Y.end, H], 'h', 'upper', 0);
  b.size('side', [0, Y.front, 0], [0, Y.end + LD, 0], 'h', 'lower', 0);
  b.step('Cut the legs, rails and boards; round every edge that a child can touch with a router (5 mm) and sand.');
  b.step('Make the two sides: legs with the two side rails against their inner faces, screwed from inside. Check that they are square.');
  b.step('Join the sides with the front and rear rails, screwed through the side rails, then fit the two pan rails at the width of the opening.');
  b.step('Screw the shelf and worktop boards on from below, 5 mm apart so the water runs off. Test that the pan drops into its opening and lifts out.');
  b.step('Screw the back boards on from behind, then the cleat and the ledge. Glue the pegs into their holes and fix the kitchen to the wall or fence.');
}
