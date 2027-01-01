// Gate-leg table (slagbord): a narrow frame with a fixed top, a leaf on each side on rule-joint hinges, and a gate leg per
// leaf that swings out from the frame on two wooden pivots. With the leaves down the gates lie flat behind them.
import { axes, cornerCleat, distribution } from '../blocks/basis.js';
import { dowelJoint } from '../blocks/dowel.js';
import { finishParameter, number } from '../blocks/parameters.js';

const T = 21, LEG = 45, H_LOW = 140, APRON = 95, BLOCK = 45;

export default {
  id: 'dropLeafTable', name: 'Drop-leaf table with gate legs', sv: 'Slagbord', category: 'Kitchen & dining', outside: false,
  description: 'Narrow table that opens to a dining table: two leaves on rule-joint hinges, each carried by a leg that swings out of the frame.',
  parameters: [
    number('length', 'Length', 800, 1500, 1100),
    number('centre', 'Width with the leaves down', 360, 500, 400),
    number('leaf', 'Width of a leaf', 250, 450, 300),
    number('height', 'Height', 700, 780, 750),
    { id: 'show', label: 'Show', group: 'Options', type: 'choice', defaultValue: 'up', options: [{ value: 'up', label: 'Leaves up' }, { value: 'one', label: 'One leaf up' }, { value: 'down', label: 'Leaves down' }] },
    finishParameter('lacquer'),
  ],
  groups: () => ['planed', 'structural'],
  fixMat: () => 'galvanised',
  build,
};

function build(p, b) {
  const L = p.length, C = p.centre / 2, W = p.leaf, H = p.height, zu = H - T;
  const F = C - T - 5 - LEG;                                // outer face of the frame: the gate and the hanging leaf fit beside it
  const xf = L / 2 - 30, reach = C + W - 50, G = reach - F - LEG / 2;   // gate leg under the leaf, 50 mm in from its edge
  if (p.leaf > H - 250) b.adjusted(`Leaf narrowed to ${H - 250} mm: a hanging leaf stays clear of chair seats and feet.`);
  if (G > xf - LEG) { b.message('error', 'The gate leg does not fit along the frame: make the table longer or the leaves narrower.'); b.abort(); return; }
  const k = { p, b, L, C, W, H, zu, F, xf, G, reach, up: [p.show !== 'down', p.show === 'up'] };
  frame(k);
  for (const [i, s] of [1, -1].entries()) gate(k, s, k.up[i]);   // on their pivots before the top goes on
  centreTop(k);
  for (const [i, s] of [1, -1].entries()) leaf(k, s, k.up[i]);
  finish(k);
}

/** Rail between two posts with two dowels and glue at each end. */
function rail(b, A, name, size, a, c, along) {
  A.block(name, size, a, c);
  const i = along === 'u' ? 0 : 1, mid = (a[1 - i] + c[1 - i]) / 2, h = c[2] - a[2];
  for (const [end, dir] of /** @type {[number, number][]} */ ([[a[i], -1], [c[i], 1]])) {
    const P = (z) => (i === 0 ? A.p(end, mid, z) : A.p(mid, end, z));
    dowelJoint(b, { at: [P(a[2] + Math.min(18, h * 0.28)), P(c[2] - Math.min(18, h * 0.28))], dir: A.d(i === 0 ? dir : 0, i === 0 ? 0 : dir, 0), d: 8, L: 40, into: 20, seam: [P(a[2] + 3), P(c[2] - 3)], label: 'rail–leg' });
  }
}

/** Centre frame: four legs, aprons under the top, low rails that carry the pivot blocks. */
function frame(k) {
  const { b, F, xf, zu } = k, A = axes(b);
  b.begin('Centre frame', 'four legs, aprons and low rails with dowels and glue, two pivot blocks for the gates');
  for (const x of [-xf, xf - LEG]) for (const y of [-F, F - LEG]) A.block('Leg', '45x45', [x, y, 0], [x + LEG, y + LEG, zu]);
  for (const s of [-1, 1]) {
    const y0 = s > 0 ? F - 5 - T : -F + 5;
    rail(b, A, 'Long apron', '21x95', [-xf + LEG, y0, zu - APRON], [xf - LEG, y0 + T, zu], 'u');
    rail(b, A, 'Low rail', '21x69', [-xf + LEG, y0, H_LOW - 69], [xf - LEG, y0 + T, H_LOW], 'u');
    const x0 = s > 0 ? xf - 5 - T : -xf + 5;
    rail(b, A, 'Short apron', '21x95', [x0, -F + LEG, zu - APRON], [x0 + T, F - LEG, zu], 'v');
    rail(b, A, 'Low end rail', '21x69', [x0, -F + LEG, H_LOW - 69], [x0 + T, F - LEG, H_LOW], 'v');
    // pivot block under the foot of the gate, screwed on from inside the frame
    const ya = s * (F - 5), yb = s * (F + BLOCK);
    A.block('Pivot block', '45x45', [-BLOCK / 2, ya, H_LOW - BLOCK], [BLOCK / 2, yb, H_LOW]);
    for (const dx of [-11, 11]) A.screw([dx, s * (F - 5 - T), H_LOW - BLOCK / 2 + dx / 2], [0, s, 0], { through: T, receive: 45, insertion: 29, type: 'woodScrew', label: 'low rail–pivot block (from inside, + glue)' });
    b.glue(1);
  }
  b.end();
}

/** Fixed top: a glued panel on corner cleats inside the long aprons. */
function centreTop(k) {
  const { b, L, C, F, xf, zu, H } = k, A = axes(b);
  b.begin('Fixed top', 'boards glued to one panel; rule-joint profile on both long edges');
  for (const q of distribution(-C, C, 118, 0, 'equal')) A.block('Top board', '21x118', [-L / 2, q.a0, zu], [L / 2, q.a1, H], { rip: q.rip, ripCuts: q.rip ? 2 : 0, visible: 'upper', remark: 'round-over on the outer long edges (rule joint)' }).glued = true;
  b.glue(6);
  b.end();
  for (const s of [-1, 1]) {
    const c = cornerCleat(A, { u0: -xf + LEG, u1: xf - LEG, v: s * (F - 5 - T), side: -s, z: zu, outside: false, receive: T });
    for (let i = 0, n = Math.ceil((2 * xf - 130) / 250) + 1; i < n; i++) c.lower(-xf + LEG + 25 + (i * (2 * (xf - LEG) - 50)) / (n - 1), { receive: T, label: 'corner cleat–top (from below)' });
  }
}

/** Gate: pivot stile, leg and two rails. Open it stands square to the frame under the leaf, closed it lies along it. */
function gate(k, s, open) {
  const { b, F, G, zu } = k, yp = s * (F + LEG / 2), top = zu - 2;
  const A = axes(b, { o: [0, yp, 0], u: open ? [0, s, 0] : [s, 0, 0], v: open ? [1, 0, 0] : [0, 1, 0] });
  b.begin('Gate leg', 'pivot stile, leg and two rails with dowels and glue; hung on two wooden pivots');
  rail(b, A, 'Gate top rail', '21x69', [LEG / 2, -T / 2, top - 69], [G - LEG / 2, T / 2, top], 'u');
  rail(b, A, 'Gate low rail', '21x69', [LEG / 2, -T / 2, H_LOW + 5], [G - LEG / 2, T / 2, H_LOW + 74], 'u');
  // stile and leg after the rails: they go onto the dowels at both ends
  A.block('Pivot stile', '45x45', [-LEG / 2, -LEG / 2, H_LOW], [LEG / 2, LEG / 2, top]);
  A.block('Gate leg post', '45x45', [G - LEG / 2, -LEG / 2, 0], [G + LEG / 2, LEG / 2, top]);
  b.hole({ pos: [0, yp, H_LOW - 25], dir: [0, 0, 1], d: 12, L: 50, label: 'pivot dowel Ø12 × 50, glued in the block, loose in the stile (wax)' });
  b.hole({ pos: [0, yp, top - 25], dir: [0, 0, 1], d: 12, L: 25 + 2 + 14, label: 'pivot dowel Ø12 × 40, glued in the stile, loose in the top (wax)' });
  b.end();
}

/** Leaf: up it continues the top, down it hangs from the joint in front of the gate. */
function leaf(k, s, up) {
  const { b, L, C, W, zu, H } = k, A = axes(b);
  b.begin(up ? 'Leaf' : 'Hanging leaf', 'boards glued to one panel; rule-joint profile on the edge at the hinges');
  const rows = distribution(0, W, 118, 0, 'equal');
  for (const q of rows) {
    const extra = { rip: q.rip, ripCuts: q.rip ? 2 : 0, visible: /** @type {'upper' | 'front'} */ (up ? 'upper' : 'front'), remark: 'cove in the edge at the hinges (rule joint); round the free corners' };
    const d = up ? A.block('Leaf board', '21x118', [-L / 2, s * (C + q.a0), zu], [L / 2, s * (C + q.a1), H], extra)
      : A.block('Leaf board', '21x118', [-L / 2, s * (C - T), zu - q.a1], [L / 2, s * C, zu - q.a0], extra);
    d.glued = true;
  }
  b.glue(3 * (rows.length - 1));
  b.end();
  const xs = L > 1100 ? [-L / 2 + 100, -L / 5, L / 5, L / 2 - 100] : [-L / 2 + 100, L / 4, L / 2 - 100];
  for (const x of xs) b.hardware({ id: 'ruleJointHinge', pos: [x, s * (C - (up ? 0 : 36)), zu], n: [0, 0, -1], as: [0, 1, 0], size: [70, 30, 2], label: 'rule joint hinge', explanation: 'under the joint, long flap on the leaf, knuckle let in' });
}

function finish(k) {
  const { p, b, L, C, W, H, F, xf, G, reach, up } = k;
  // tipping: 20 kg leaning 50 mm in from the corner of an open leaf, about the line from the gate leg to the leg of the frame
  const line = [xf, F - reach], len = Math.hypot(...line), dist = (x, y) => Math.abs(line[0] * (y - reach) - line[1] * x) / len;
  if (up.some(Boolean)) b.tilt({ name: 'leaning with 20 kg on a corner of an open leaf', P: 200, armLoad: dist(L / 2 - 50, C + W - 50), armWeight: dist(0, 0), advice: 'Shorter table or narrower leaves.' });
  b.tilt({ name: 'leaning with 20 kg on the edge with the leaves down', P: 200, armLoad: Math.max(1, C - 30 - F), armWeight: F, advice: 'Wider fixed top.' });
  b.bending({ name: 'Leaf (20 kg leaning halfway between hinge and gate)', L: L / 2, t: T, w: W, P: 200, duration: 'medium' });
  b.message('info', 'Open a gate fully, square to the table, before you lay anything on the leaf; lift the leaf with one hand on its outer edge while you swing the gate under it.');
  b.message('info', 'The rule joint closes the gap at the hinge in every position, so no finger can get in. Cut it with a matching pair of router bits (rule joint set), and try it on a scrap piece first.');
  b.size('front', [-L / 2, 0, H], [L / 2, 0, H], 'h', 'upper', 0);
  b.size('front', [-L / 2, 0, 0], [-L / 2, 0, H], 'v', 'left', 0);
  const y0 = up[1] ? -C - W : -C, y1 = up[0] ? C + W : C;
  b.size('side', [0, y0, H], [0, y1, H], 'h', 'upper', 0);
  b.size('side', [0, -F, 0], [0, F, 0], 'h', 'lower', 0);
  b.infoLine('Top', `${L} × ${2 * C} mm with the leaves down, ${L} × ${2 * C + W} with one and ${L} × ${2 * (C + W)} mm with both up`);
  b.infoLine('Seats', `${2 * Math.max(1, Math.floor(L / 550))} with both leaves up, ${Math.max(1, Math.floor(L / 550))} with one`);
  b.infoLine('Gate', `swings ${Math.round(G)} mm out of the frame; ${Math.round(W - 50)} mm under the leaf`);
  b.step('Glue up the top and both leaves, leave them flat for 24 hours and sand. Rout the rule joint: round-over on the fixed top, matching cove on the leaves.');
  b.step('Build the frame: long sides first (legs, apron, low rail), then join them with the end rails. Dowel and glue, check the diagonals.');
  b.step('Glue and screw the pivot blocks to the low rails from inside. Build the two gates flat on the bench: both rails first, then press the stile and the leg onto their dowels and clamp.');
  b.step('Drill the pivot holes exactly plumb above each other, in the block and under the top. Glue the dowels on one side only and wax the other.');
  b.step('Set the gates on their lower pivots, lower the top onto the frame and the upper pivots, and screw the top on from below through the corner cleats (oval holes).');
  b.step('Lay the table upside down, set the leaves against the top with a sheet of paper in the joint and screw the rule joint hinges on. Try the movement before you finish the wood.');
  void p;
}
