// Dressing-up wardrobe for children: a low rail the child reaches, a bin shelf for shoes, and a tower with a mirror in front and
// shelves that open to the side. Edge-glued pine panels with dowels, so no screw shows.
import { axes } from '../../blocks/basis.js';
import { dowelJoint } from '../../blocks/dowel.js';
import { finishParameter, number } from '../../blocks/parameters.js';

const T = 18, PLINTH = 69, ROD = 33, MIRROR = 4, EDGE = 25; // panels 18 mm; wood that stays free round the mirror
const TOWER = 400;                                          // outside width of the tower with the mirror

export default {
  id: 'dressUpWardrobe', name: 'Dressing-up wardrobe with mirror', sv: 'Utklädningsgarderob med spegel', category: 'Bedroom & kids\' room', outside: false,
  description: 'Low open wardrobe for costumes or the clothes of the day: a rail at child height, a shelf for shoes, a tall mirror with safety film and shelves for hats round the corner.',
  parameters: [
    number('width', 'Width', 850, 1150, 1050),
    number('height', 'Height', 1000, 1300, 1200, { hint: 'the rail hangs ± 100 mm below the top: the child has to reach it' }),
    number('depth', 'Depth', 300, 400, 360),
    { id: 'shelves', label: 'Shelves in the tower', group: 'Layout', type: 'number', min: 2, max: 5, step: 1, defaultValue: 3 },
    { id: 'side', label: 'Side with the mirror', group: 'Layout', type: 'choice', defaultValue: 'right', options: [{ value: 'left', label: 'Left' }, { value: 'right', label: 'Right' }] },
    finishParameter('furnitureOil'),
  ],
  groups: () => ['structural', 'planed', 'dowelRod'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const s = p.side === 'left' ? -1 : 1, X = p.width / 2, Y = p.depth / 2, zt = p.height - T;
    // local axes: u from the open side towards the mirror
    const k = { p, b, A: axes(b, { u: [s, 0, 0] }), X, Y, zt, um: X - TOWER, low: PLINTH + T };
    // in the order of the glue-up: the picture manual follows it
    tower(k); rail(k); carcass(k); top(k); finish(k);
  },
};

/** Panel with its lower and upper corner in local axes. */
function panel(k, name, from, to, extra = {}) {
  const P = k.A.p(...from), Q = k.A.p(...to);
  return k.b.sheet({ name, kind: 'gluedPanel_pine', thickness: T, min: P.map((v, i) => Math.min(v, Q[i])), max: P.map((v, i) => Math.max(v, Q[i])), ...extra });
}

/** Places of the dowels over a length L. */
const spread = (/** @type {number} */ L) => { const n = Math.max(2, Math.ceil((L - 60) / 130) + 1); return Array.from({ length: n }, (_, i) => 30 + (i * (L - 60)) / (n - 1)); };

/** Row of dowels along the end of a panel. a → e: the line on the joint face, dir: out of the end grain. */
function dowels(k, a, e, dir, label) {
  const { b, A } = k, L = Math.hypot(...e.map((v, i) => v - a[i])), at = (/** @type {number} */ f) => A.p(...a.map((v, i) => v + f * (e[i] - v)));
  dowelJoint(b, { at: spread(L).map((q) => at(q / L)), dir: A.d(...dir), d: 8, L: 30, into: 12, seam: [at(0.02), at(0.98)], label });
}

/** Upright panel with the dowels for the top. */
function upright(k, name, u, v0) {
  const { Y, zt } = k;
  panel(k, name, [u, v0, 0], [u + T, Y, zt], { visible: 'front', remark: 'the grain upright' });
  dowels(k, [u + T / 2, v0, zt], [u + T / 2, Y, zt], [0, 0, 1], 'side–top');
}

/** Bottom, plinth and two rails against the tower, closed by the other side. */
function carcass(k) {
  const { b, A, X, Y, zt, um, low } = k, ui = -X + T;
  b.begin('Carcass', 'bottom, plinth and two rear rails onto the tower, the side closes them; the rails keep it square');
  panel(k, 'Bottom', [ui, -Y + 5, PLINTH], [um, Y, low], { visible: 'upper' });
  for (const [u, d] of [[ui, -1], [um, 1]]) dowels(k, [u, -Y + T + 5, PLINTH + T / 2], [u, Y, PLINTH + T / 2], [d, 0, 0], 'bottom–side');
  A.block('Plinth', '21x69', [ui, -Y + 30, 0], [um, -Y + 51, PLINTH], { visible: 'front' });
  for (const u of [ui + 60, (ui + um) / 2, um - 60]) dowelJoint(b, { at: [A.p(u, -Y + 40.5, PLINTH)], dir: [0, 0, 1], d: 8, L: 40, into: 12, seam: [A.p(u - 30, -Y + 40.5, PLINTH), A.p(u + 30, -Y + 40.5, PLINTH)], label: 'plinth–bottom' });
  for (const [name, z] of /** @type {[string, number][]} */ ([['Upper rear rail', zt - 95], ['Lower rear rail', low]])) {
    A.block(name, '21x95', [ui, Y - 21, z], [um, Y, z + 95], { visible: 'front' });
    // on the other side of the partition are the dowels of the rear panel: keep clear of them
    const room = (/** @type {number} */ s) => Math.min(...spread(zt - 40).flatMap((q) => [22, 73].map((e) => Math.abs(20 + q - z - e - s)))), shift = [0, -8, 8].reduce((m, s) => (room(s) > room(m) ? s : m));
    for (const [u, d] of [[ui, -1], [um, 1]]) dowelJoint(b, { at: [22 + shift, 73 + shift].map((q) => A.p(u, Y - 10.5, z + q)), dir: A.d(d, 0, 0), d: 8, L: 40, into: 12, seam: [A.p(u, Y - 10.5, z + 3), A.p(u, Y - 10.5, z + 92)], label: 'rear rail–side' });
  }
  upright(k, 'Side', -X, -Y);
  b.end();
}

/** Top over everything, and the mirror, which goes on last. */
function top(k) {
  const { b, A, X, Y, zt, um } = k, z0 = EDGE * 4, w = TOWER - 2 * EDGE, h = zt - EDGE * 2 - z0;
  b.begin('Top and mirror', 'the top on dowels; the mirror after the finish');
  panel(k, 'Top', [-X, -Y, zt], [X, Y, zt + T], { visible: 'upper', remark: 'round the corners (r 15) and the edges' });
  b.hardware({ id: 'mirrorSheet', count: +((w * h) / 1e6).toFixed(2), pos: A.p(um + TOWER / 2, -Y, z0 + h / 2), n: [0, -1, 0], as: [0, 0, 1], size: [h, w, MIRROR], colour: '#c6d7dc', label: `mirror ${Math.round(w)} × ${Math.round(h)}`, explanation: 'with polished edges and safety film; glue it over the whole face with mirror adhesive' });
  b.end();
  Object.assign(k, { mirror: h, mw: w });
}

/** Tower: panel with the mirror in front, a rear panel, and shelves between them that are open to the side. */
function tower(k) {
  const { p, b, A, X, Y, zt, um } = k, ui = um + T, v0 = -Y + T, v1 = Y - T, n = p.shelves + 1;
  b.begin('Tower', 'rear panel and shelves against the partition, the panel for the mirror closes them in front; open at the side');
  upright(k, 'Partition', um, v0);
  panel(k, 'Rear panel', [ui, v1, 0], [X, Y, zt], { visible: 'front', remark: 'the grain upright' });
  dowels(k, [um + T / 2, v0, zt - 20], [um + T / 2, v0, 20], [0, -1, 0], 'partition–mirror panel');
  dowels(k, [ui, v1 + T / 2, 20], [ui, v1 + T / 2, zt - 20], [-1, 0, 0], 'rear panel–partition');
  for (const v of [-Y + T / 2, v1 + T / 2]) dowels(k, [ui + 5, v, zt], [X - 5, v, zt], [0, 0, 1], 'panel–top');
  const free = (zt - PLINTH - n * T) / n;
  for (let i = 0; i < n; i++) {
    const z = PLINTH + i * (free + T);
    panel(k, 'Shelf', [ui, v0, z], [X - 4, v1, z + T], { visible: 'upper', remark: 'round the edge on the open side' });
    for (const [v, d] of [[v0, -1], [v1, 1]]) dowels(k, [ui, v, z + T / 2], [X - 4, v, z + T / 2], [0, d, 0], 'shelf–panel');
  }
  panel(k, 'Mirror panel', [um, -Y, 0], [X, v0, zt], { visible: 'front', remark: 'the grain upright' });
  b.end();
  k.free = free;
}

/** Rail for the clothes between two cleats against the sides. */
function rail(k) {
  const { b, A, X, Y, zt, um } = k, ui = -X + T, z = zt - 60, a = 69, v0 = -a / 2, v1 = a / 2;
  b.begin('Clothes rail', 'round rod let into two cleats, glued and screwed to the sides from inside');
  for (const [u, s] of [[ui, 1], [um - 21, -1]]) {
    A.block('Rod cleat', '21x69', [u, v0 - 40, z - 34.5], [u + 21, v1 + 40, z + 34.5], { remark: 'hole Ø33, 12 mm deep for the rod; round the corners' });
    for (const v of [v0 - 22, v1 + 22]) for (const dz of [-15, 15]) A.screw([s > 0 ? u + 21 : u, v, z + dz], [-s, 0, 0], { through: 21, receive: T, insertion: 12, type: 'woodScrew', label: 'rod cleat–side (from inside, + glue)' });
    b.glue(1);
  }
  A.block('Rod (round rod ø33)', '33x33', [ui + 21, -ROD / 2, z - ROD / 2], [um - 21, ROD / 2, z + ROD / 2], { groups: ['dowelRod'], remark: '24 mm longer: 12 mm in both cleats' });
  for (const [u, s] of [[ui + 21, -1], [um - 21, 1]]) { A.hole([u, 0, z], [s, 0, 0], { d: ROD, L: 12, label: 'hole Ø33 for the rod' }); b.glueSeamLine(A.p(u, -14, z), A.p(u, 14, z)); }
  b.glue(2);
  b.end();
  k.rod = z;
  b.bending({ name: 'Rod (child pulling on it with 20 kg)', L: um - ui - 42, t: ROD, w: ROD, P: 200, round: true });
  b.bending({ name: 'Bottom (child of 40 kg standing on it)', L: um - ui, t: T, w: Math.min(300, 2 * Y - 5), P: 400 });
}

/** Wall anchor, sizes, safety and steps. */
function finish(k) {
  const { p, b, X, Y, um, low, rod, free, mirror, mw } = k, H = p.height;
  b.message('warning', 'Screw the wardrobe to the wall with the two angle brackets before it is used: children climb on shelves and hang on the rail, and a low wardrobe tips too.');
  b.wallAnchor({ side: 1, explanation: 'anchor the wardrobe to the wall' });
  b.size('front', [-X, 0, H], [X, 0, H], 'h', 'upper', 0);
  b.size('front', [-X, 0, 0], [-X, 0, H], 'v', 'left', 0);
  b.size('front', k.A.p(um, 0, 0), k.A.p(X, 0, 0), 'h', 'lower', 0);
  b.size('front', [X, 0, 0], [X, 0, rod], 'v', 'right', 0);
  b.size('side', [0, -Y, H], [0, Y, H], 'h', 'upper', 0);
  b.infoLine('Outside dimension (W × D × H)', `${p.width} × ${p.depth} × ${H} mm`);
  b.infoLine('Rail', `${Math.round(um + X - T)} mm wide, ${Math.round(rod)} mm above the floor, ${Math.round(rod - ROD / 2 - low)} mm free below it`);
  b.infoLine('Mirror', `${Math.round(mw)} × ${Math.round(mirror)} mm`);
  b.infoLine('Shelves round the corner', `${p.shelves + 1}, ${Math.round(free)} mm between them`);
  b.message('info', 'Only a mirror with safety film on the back: when it breaks, the pieces stay together. Glue it with mirror adhesive over the whole face; clips alone do not hold when a child leans on it.');
  b.message('info', 'Cords, scarves and capes with a tie at the neck do not belong on the rail of a small child: use press studs or hook-and-loop tape that comes loose.');
  b.message('info', `For children of ± 2 to 7 years. A child reaches a rail at ${Math.round(rod)} mm from a body length of ± ${Math.round(rod / 12)} cm.`);
  b.step('Saw the panels to size (cut-list) with the grain in the long direction. Round all edges with a router (3 mm) and sand them.');
  b.step('Drill the dowel holes Ø8 with a dowel jig: 12 mm deep in the faces, 18 mm in the ends of the panels (dowels of 30 mm) and 28 mm in the rails and the plinth (dowels of 40 mm). Set a depth stop, because the panels are only 18 mm thick. Dry-fit everything once.');
  b.step('Glue the tower first: partition, rear panel and shelves, then the mirror panel on the front. Clamp it and check that it is square.');
  b.step('Screw one rod cleat on the partition and the other on the side, and glue the rod in the cleat of the partition. Glue bottom, plinth and the two rear rails to the tower, and then the side onto all of them at once; the rod goes in with it.');
  b.step('Glue the top on with dowels and put weights on it until the glue is dry.');
  b.step(`Oil the wood, but keep the place of the mirror bare. Glue the mirror on, ${EDGE * 4} mm above the floor, and hold it with tape for a day.`);
  b.step('Set the wardrobe against the wall and fix the two angle brackets under the top rail to studs or with plugs that suit the wall.');
}
