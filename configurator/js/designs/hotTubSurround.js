// Surround for a bought square or rectangular hot tub: four framed walls round it with a wooden rim, a hatch for the pump and
// loose steps with a handrail. The tub stands on its own slab; the surround carries people on its rim, never the tub.
import { axes, panel } from '../blocks/basis.js';
import { finishParameter, fixMatParameter, number } from '../blocks/parameters.js';
import { evenLaths } from '../blocks/postBox.js';
import { norm } from '../core/geo.js';

const S = 45, R = 70, BT = 22, SHELF = 120, ST = 28, ROOM = 40, OVER = 23, CLEAR = 20, GOING = 295;

export default {
  id: 'hotTubSurround', name: 'Hot tub surround with steps', sv: 'Inbyggnad för spabad med trappa', category: 'Yard & outdoor living', outside: true,
  description: 'Wooden surround for your own square or rectangular hot tub: framed walls with upright boards and a mitred rim, a hatch at the side of the pump and loose steps with a handrail.',
  parameters: [
    number('tubLength', 'Length of the tub', 1400, 2500, 2000, { hint: 'measure the outside, at its widest' }), number('tubWidth', 'Width of the tub', 1400, 2500, 2000),
    number('tubHeight', 'Height of the tub', 700, 1000, 900),
    { id: 'hatch', label: 'Hatch for pump and heater', group: 'Layout', type: 'choice', defaultValue: 'right', options: [{ value: 'left', label: 'left' }, { value: 'right', label: 'right' }, { value: 'rear', label: 'at the back' }], hint: 'where the technical compartment of your tub is' },
    number('hatchWidth', 'Width of the hatch', 600, 1100, 900),
    { id: 'handrail', label: 'Handrail beside the steps', group: 'Steps', type: 'tick', defaultValue: true },
    number('stepWidth', 'Width of the steps', 600, 1000, 800, { group: 'Steps' }),
    fixMatParameter('stainless_a2'), finishParameter('woodOil'),
  ],
  groups: () => ['pressureTreated', 'deckingBoards'],
  build(p, b) {
    const Xi = p.tubLength / 2 + ROOM, Yi = p.tubWidth / 2 + ROOM, H = p.tubHeight - CLEAR, hf = H - ST, Xo = Xi + S, Yo = Yi + S;
    let hw = p.hatchWidth;
    const wall = p.hatch === 'rear' ? 2 * Xi : 2 * Yi, most = Math.floor((wall - 2 * R - 200) / 10) * 10;
    if (hw > most) { b.adjusted(`Width of the hatch ${hw} → ${most} mm: the wall is not longer.`); hw = most; }
    const k = { p, b, Xi, Yi, Xo, Yo, H, hf, hw };
    walls(k); shelf(k); tub(k);
    const n = steps(k);
    b.bending({ name: 'Rim (someone of 120 kg sitting on it)', L: 600 - R, t: R, w: S, P: 1200 });
    b.bending({ name: 'Header and rail above the hatch (120 kg)', L: hw, t: R, w: S, n: 2, P: 1200 });
    b.bending({ name: 'Step (150 kg, two boards)', L: (p.stepWidth - 2 * BT - S) / (p.stepWidth > 700 ? 2 : 1), t: ST, w: 145, n: 1, P: 1000 });
    b.infoLine('Outside dimension (L × W × H)', `${2 * (Xo + BT + OVER)} × ${2 * (Yo + BT + OVER)} × ${H} mm, steps ${n * GOING} mm in front of it`);
    b.infoLine('Clear inside', `${2 * Xi} × ${2 * Yi} mm: ${ROOM} mm of room round the tub`);
    b.infoLine('Hatch', `${hw} × ${hf - 3 * R} mm clear`);
    texts(k, n);
  },
};

/** One wall in axes A: u along it (its frame runs from u0 to u1), v outwards (0 = outside of the frame), z up. */
function wall(k, A, { u0, u1, b0, b1, hatch, name }) {
  const { b, hf, hw } = k, h = hatch ? hw / 2 : 0;
  b.begin(name, 'two rails with studs between them; boards screwed from inside');
  for (const [n, z] of /** @type {[string, number][]} */ ([['Bottom rail', 0], ['Top rail', hf - R]])) A.block(n, '45x70', [u0, -S, z], [u1, 0, z + R], { remark: z ? undefined : 'on a strip of roofing felt on the slab' });
  const run = (a, c) => { const n = Math.max(1, Math.ceil((c - a - R) / 600)); return Array.from({ length: n + 1 }, (_, i) => a + (i * (c - a - R)) / n); };
  const studs = hatch ? [...run(u0, -h), ...run(h, u1)] : run(u0, u1);
  for (const u of studs) {
    const low = hatch && (u === -h - R || u === h);                        // beside the hatch: under the header
    A.block('Stud', '45x70', [u, -S, R], [u + R, 0, hf - (low ? 2 : 1) * R]);
    for (const [z, d] of [[0, 1], [low ? hf - R : hf, -1]]) for (const e of [18, 52]) A.screw([u + e, -S / 2, z], [0, 0, d], { through: R, receive: 500, insertion: 50, type: 'structuralScrew5', label: 'rail–stud' });
  }
  if (hatch) {
    A.block('Header', '45x70', [-h - R, -S, hf - 2 * R], [h + R, 0, hf - R], { remark: 'on the studs beside the hatch; screw it to them before the top rail goes on' });
    const m = Math.ceil((hw - 100) / 250);
    for (let i = 0; i <= m; i++) A.screw([-h + 50 + (i * (hw - 100)) / m, -S / 2 + (i % 2 ? 8 : -8), hf - 2 * R], [0, 0, 1], { through: R, receive: R, insertion: 50, type: 'structuralScrew5', label: 'header–top rail (from below)' });
  }
  const boards = (a, c, z0, z1, part, support) => {
    for (const u of evenLaths(a, c, 95, 8).u) {
      A.block(part, '22x95', [u, 0, z0], [u + 95, BT, z1], { visible: part === 'Hatch board' ? undefined : 'front' });
      const [s0, s1] = part === 'Hatch board' ? [-h + 6, h - 6] : [u0, u1], lo = Math.max(u + 22, s0 + 14), hi = Math.min(u + 73, s1 - 14);
      for (const z of support) for (const e of [Math.min(lo, hi - 20), Math.max(hi, lo + 20)]) A.screw([e, z.v, z.z], [0, 1, 0], { through: -z.v, receive: BT, insertion: 15, type: z.v < -30 ? 'structuralScrew5' : 'deckScrew', label: `${part === 'Hatch board' ? 'hatch ledge' : 'rail'}–${part.toLowerCase()} (from inside)` });
    }
  };
  const rails = [{ v: -S, z: R / 2 }, { v: -S, z: hf - R / 2 }], z0 = 20, z1 = hf - 4;
  if (!hatch) { boards(b0, b1, z0, z1, 'Wall board', rails); b.end(); return; }
  boards(b0, -h - 26, z0, z1, 'Wall board', rails); boards(h + 26, b1, z0, z1, 'Wall board', rails);
  b.end();
  // hatch: boards on two ledges that fit between the studs; the lower ledge stands on the bottom rail
  b.begin('Hatch', 'boards on two ledges, held by four screws with washers');
  const La = -h + 6, zl = [R, hf - 3 * R - 8];
  for (const z of zl) A.block('Hatch ledge', '28x70', [La, -28, z], [-La, 0, z + R]);
  boards(-h - 18, h + 18, z0, z1, 'Hatch board', zl.map((z) => ({ v: -28, z: z + R / 2 })));
  b.end();
  for (const s of [-1, 1]) for (const z of [zl[0] + 95, zl[1] - 25]) A.screw([s * (h + 10), BT, z], [0, -1, 0], { through: BT, receive: S, insertion: 35, type: 'structuralScrew5', label: 'hatch–stud (with washer)' });
  const us = evenLaths(-h - 18, h + 18, 95, 8).u, mid = Math.floor(us.length / 2);                    // in the middle of two boards beside the centre
  for (const u of [us[mid - 1] + 47.5, us[us.length - mid] + 47.5]) A.b.hole({ pos: A.p(u, BT, hf - 3 * R - 60), dir: A.d(0, -1, 0), d: 30, L: BT, label: 'finger hole to lift the hatch' });
}

function walls(k) {
  const { b, p, Xi, Yi, Xo, Yo, hf } = k;
  wall(k, axes(b, { o: [0, -Yo, 0], u: [1, 0, 0], v: [0, -1, 0] }), { u0: -Xo, u1: Xo, b0: -Xo - BT, b1: Xo + BT, hatch: false, name: 'Long wall' });
  wall(k, axes(b, { o: [0, Yo, 0], u: [1, 0, 0], v: [0, 1, 0] }), { u0: -Xo, u1: Xo, b0: -Xo - BT, b1: Xo + BT, hatch: p.hatch === 'rear', name: p.hatch === 'rear' ? 'Long wall with hatch' : 'Long wall' });
  for (const s of [-1, 1]) {
    const on = p.hatch === (s < 0 ? 'left' : 'right');
    wall(k, axes(b, { o: [s * Xo, 0, 0], u: [0, 1, 0], v: [s, 0, 0] }), { u0: -Yi, u1: Yi, b0: -Yo, b1: Yo, hatch: on, name: on ? 'Side wall with hatch' : 'Side wall' });
    // corners: from outside through the end stud of the long wall into the one of the side wall, before the last boards go on
    for (const e of [-1, 1]) for (const z of [R + 60, hf / 2, hf - R - 60]) for (const dx of [-9, 9]) b.screw({ pos: [s * (Xi + S / 2) + dx, e * Yo, z + dx], dir: [0, -e, 0], through: S, receive: 600, insertion: 55, type: 'structuralScrew5', label: 'corner: stud–stud (under the boards)' });
  }
}

/** Mitred rim, screwed from below through the top rails; it stops 10 mm from the tub. */
function shelf({ b, Xo, Yo, hf }) {
  const xo = Xo + BT + OVER, yo = Yo + BT + OVER, xi = xo - SHELF, yi = yo - SHELF;
  b.begin('Rim', 'mitred boards, screwed from below');
  const cap = (pts, as, L) => b.part({ name: 'Rim board', section: '28x120', visible: 'upper', poly: pts.map(([x, y]) => [x, y, hf]), n: [0, 0, 1], as, length: L, angleA: 45, angleB: 45, remark: 'mitre 45°, round over the edges; planed side up' });
  cap([[-xo, -yo], [xo, -yo], [xi, -yi], [-xi, -yi]], [1, 0, 0], 2 * xo); cap([[-xi, yi], [xi, yi], [xo, yo], [-xo, yo]], [1, 0, 0], 2 * xo);
  cap([[-xo, -yo], [-xi, -yi], [-xi, yi], [-xo, yo]], [0, 1, 0], 2 * yo); cap([[xo, -yo], [xo, yo], [xi, yi], [xi, -yi]], [0, 1, 0], 2 * yo);
  b.end();
  const row = (L, at) => { const n = Math.ceil((2 * L - 220) / 400); for (let i = 0; i <= n; i++) for (const e of [-1, 1]) { const [pos] = [at(-L + 110 + (i * (2 * L - 220)) / n + e * 14, e * 9)]; b.screw({ pos, dir: [0, 0, 1], through: R, receive: ST, insertion: 20, type: 'structuralScrew5', label: 'top rail–rim (from below)' }); } };
  for (const s of [-1, 1]) { row(Xo, (u, e) => [u, s * (Yo - S / 2) + e, hf - R]); row(Yo - S, (u, e) => [s * (Xo - S / 2) + e, u, hf - R]); }
}

/** The bought tub, for the sizes: shell, water and cover folded open. */
function tub({ b, p }) {
  const X = p.tubLength / 2, Y = p.tubWidth / 2, H = p.tubHeight, box = (name, x, y, z0, t, colour, extra = {}) => b.cladding({ name, poly: [[-x, -y, z0], [x, -y, z0], [x, y, z0], [-x, y, z0]], n: [0, 0, 1], as: [1, 0, 0], t, colour, ...extra });
  box('Hot tub (bought)', X, Y, 0, H - 40, '#8b9196'); box('Hot tub (bought)', X, Y, H - 40, 40, '#e9ebec'); box('Water', X - 170, Y - 170, H, 2, '#5fb0c9');
  b.cladding({ name: 'Concrete base', poly: [[-X - 200, -Y - 200, -100], [X + 200, -Y - 200, -100], [X + 200, Y + 200, -100], [-X - 200, Y + 200, -100]], n: [0, 0, 1], as: [1, 0, 0], t: 99, colour: '#c4c1b9' });
}

/** Loose steps against the front: frames of legs and bearers, closed risers and sides, treads of two boards screwed from below. */
function steps(k) {
  const { b, p, Yo, H } = k, W = p.stepWidth / 2, n = Math.max(2, Math.ceil(H / 250) - 1), r = H / (n + 1), y1 = -Yo - BT - OVER - 6, y0 = y1 - n * GOING;
  const xs = p.stepWidth > 700 ? [-W + BT, -S / 2, W - BT - S] : [-W + BT, W - BT - S], front = (/** @type {number} */ j) => y0 + j * GOING + 25;      // face of the riser of step j (the tread sticks out 25)
  b.newUnit();
  b.begin('Steps', 'loose: you can move them away from the hatch or for cleaning');
  for (const x of xs) for (let j = 0; j < n; j++) {
    const z = (j + 1) * r - ST, y = front(j) + BT, next = j + 1 < n ? front(j + 1) + BT : y1 - R;
    b.block({ name: 'Step leg', section: '45x70', min: [x, y, 0], max: [x + S, y + R, z - R], remark: 'on the slab or on paving' });
    b.block({ name: 'Step bearer', section: '45x70', min: [x, y, z - R], max: [x + S, next, z] });
    for (const e of [20, 50]) b.screw({ pos: [x + S / 2 + (e > 30 ? 8 : -8), y + e, z], dir: [0, 0, -1], through: R, receive: 400, insertion: 50, type: 'structuralScrew5', label: 'step bearer–leg' });
    // the rear end of the bearer hangs on the next leg, or on the rear leg
    for (const e of [22, 48]) b.screw({ pos: [x + S / 2 + (e > 30 ? 9 : -9), next + R, z - R + e], dir: [0, -1, 0], through: R, receive: 200, insertion: 50, type: 'structuralScrew5', label: 'leg–step bearer (from behind)' });
  }
  for (const x of xs) b.block({ name: 'Step leg', section: '45x70', min: [x, y1 - R, 0], max: [x + S, y1, n * r - ST] });
  for (let j = 0; j < n; j++) {
    const z = (j + 1) * r - ST;
    // riser of two boards: no opening a child can get its head into
    const zl = j ? j * r + 3 : 15, zh = z - 3, w = Math.min(95, (zh - zl - 6) / 2);
    for (const za of [zl, zh - w]) {
      b.block({ name: 'Riser board', section: '22x95', visible: 'front', min: [-W + BT, front(j), za], max: [W - BT, front(j) + BT, za + w], rip: w < 94.9 ? w : undefined, ripCuts: 1 });
      for (const x of xs) for (const e of [-1, 1]) b.screw({ pos: [x + S / 2 + e * 9, front(j) + BT + R, za + w / 2 + e * w / 4], dir: [0, -1, 0], through: R, receive: BT, insertion: 13, type: 'structuralScrew5', label: 'step leg–riser board (from behind)' });
    }
  }
  // sides closed with upright boards up to the treads
  const side = (s, j, r0, r1) => panel(axes(b, { o: [s * (W - BT), 0, 0], u: [0, 1, 0], v: [s, 0, 0] }), { name: 'Side board', size: '22x95', s: [5, (j + 1) * r - ST - 3], r: [r0, r1], surface: 0, side: 1, direction: 'upright', distribution: 'equal', gap: 4, filter: /^Step (leg|bearer)$/, label: 'step frame–side board', outside: true, visible: 'front' });
  for (const s of [-1, 1]) for (let j = 0; j < n; j++) {
    const a = front(j), c = j + 1 < n ? front(j + 1) - 3 : y1, post = p.handrail && s > 0;
    // a whole board behind each handrail post, so the bolts go through its middle
    if (post && j === 0) { side(s, j, a, a + 95); side(s, j, a + 99, c); } else if (post && j === n - 1) { side(s, j, a, y1 - 99); side(s, j, y1 - 95, y1); } else side(s, j, a, c);
  }
  // treads last: until then you reach the screws of risers and sides from above
  for (let j = 0; j < n; j++) {
    const z = (j + 1) * r - ST, yt = y0 + j * GOING;
    for (const e of [0, 150]) {
      b.block({ name: 'Step tread', section: '28x145', visible: 'upper', min: [-W, yt + e, z], max: [W, yt + e + 145, z + ST], remark: 'round over the front edge (r 5); a strip of grit tape along it' });
      for (const x of xs) for (const [dx, v] of [[-9, Math.max(yt + e + 28, front(j) + BT + 12)], [9, Math.min(yt + e + 117, (j + 1 < n ? front(j + 1) + BT : y1 - R) - 14)]]) b.screw({ pos: [x + S / 2 + dx, v, z - R], dir: [0, 0, 1], through: R, receive: ST, insertion: 20, type: 'structuralScrew5', label: 'step bearer–tread (from below)' });
    }
  }
  b.end();
  if (p.handrail) handrail(k, { W, n, r, y1, front });
  return n;
}

/** Handrail at the right of the steps: two posts bolted through the side to the legs, a rail along the slope. */
function handrail({ b }, { W, n, r, y1, front }) {
  const PB = 95, ya = front(0), yb = y1 - PB, k = ((n - 1) * r) / (yb - ya), c = Math.hypot(1, k), top = (/** @type {number} */ y) => r + 880 + (y - ya) * k;
  b.begin('Handrail', 'two posts and a rail that fits the hand');
  for (const y of [ya, yb]) b.part({ name: 'Handrail post', section: '45x95', poly: [[W, y, 5], [W, y + PB, 5], [W, y + PB, top(y + PB) - 20], [W, y, top(y) - 20]], n: [1, 0, 0], as: [0, 0, 1], remark: 'top sawn along the slope' });
  const e0 = ya - 60, e1 = y1 - 5, h = R * c;
  b.part({ name: 'Handrail', section: '45x70', poly: [[W - S, e0, top(e0) - h], [W - S, e1, top(e1) - h], [W - S, e1, top(e1)], [W - S, e0, top(e0)]], n: [1, 0, 0], as: norm([0, 1, k]), remark: 'round over the top (r 15) and both ends' });
  for (const y of [ya, yb]) for (const [dy, dz] of [[24, -h * 0.65], [68, -h * 0.4]]) b.screw({ pos: [W - S, y + dy, top(y + dy) + dz], dir: [1, 0, 0], through: S, receive: S, insertion: 35, type: 'structuralScrew5', label: 'handrail–post (from inside)' });
  b.end();
  for (const [y, zs] of /** @type {[number, number[]][]} */ ([[ya + BT + 47, [46, r - ST - 44]], [y1 - R / 2, [150, n * r - ST - 100]]])) for (const z of zs) b.bolt({ pos: [W + S, y, z], dir: [-1, 0, 0], clamp: 2 * S + BT, d: 10, label: 'handrail post–side board–leg' });
}

function texts(k, n) {
  const { b, p, Xo, Yo, H, hw } = k, X = Xo + BT + OVER, Y = Yo + BT + OVER;
  b.message('warning', 'Children: a child drowns silently in a few decimetres of water. Keep the insulated cover on and locked with its straps whenever nobody bathes, move the steps away when small children visit, and never let a child bathe alone.');
  b.message('info', 'Sweden: the owner of a pool has to protect children against accidents (ordningslagen, plan- och bygglagen). A lockable cover that carries a child, or a fence of 0.9 m with a gate, is the usual way. Ask your municipality.');
  b.message('info', `The tub stands on its own level slab or reinforced concrete of at least 100 mm: full of water and people it weighs about ${Math.round((p.tubLength * p.tubWidth * p.tubHeight * 0.45) / 1e8) * 100} kg. The surround stands loose from it and carries only people who sit on the rim.`);
  b.message('info', `The hatch has to lie in front of the technical compartment: check its place and width (${hw} mm) in the manual. Every other wall comes off as a whole after you undo the corner screws. Keep the gaps between the boards open: pump and heater need air.`);
  b.message('info', 'Electricity: a fixed connection with an earth-leakage breaker (jordfelsbrytare), made by an electrician; sockets and switches at least 2 m from the water.');
  b.message('info', `The rim lies ${CLEAR} mm below the edge of the tub, so the cover closes and rain runs off. Measure your tub first: many lean outwards towards the top.`);
  b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 1); b.size('front', [-p.stepWidth / 2, 0, 0], [p.stepWidth / 2, 0, 0], 'h', 'lower', 0);
  b.size('front', [-X, 0, 0], [-X, 0, H], 'v', 'left', 0);
  b.size('side', [0, -Y, 0], [0, Y, 0], 'h', 'lower', 0); b.size('side', [0, -Y - 6 - n * GOING, 0], [0, -Y - 6, 0], 'h', 'lower', 0);
  b.size('upper', [-p.tubLength / 2, 0, 0], [p.tubLength / 2, 0, 0], 'h', 'lower', 0);
  b.step('Pour or lay the slab, let the tub be placed and connected, and fill it once to test it before you build round it.');
  b.step('Assemble the four wall frames flat: studs between the rails, 600 mm apart, and two studs beside the hatch. Stand them round the tub and screw the corners.');
  b.step('Screw the wall boards from inside before the walls go up, except the outer board at each corner. Then the last boards, and the rim from below.');
  b.step('Assemble the hatch, set its lower ledge on the bottom rail and fix it with four screws with washers.');
  b.step('Assemble the steps: legs and bearers, risers and side boards from inside, then the treads from below. Bolt the handrail posts and screw the rail to them.');
}
