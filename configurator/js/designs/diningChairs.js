// Dining chairs. The rear leg and the back stile are one piece, sawn with a bend from a wide board: no separate stile against a leg.
//  - chair: horizontal back boards in front of the legs, screwed from behind;
//  - slimChair: two rails dowelled between the legs with upright slats between them.
// Seat frame: aprons with corner blocks between the legs; glued seat on corner cleats, with a strip between the rear legs.
import { parseSize } from '../core/catalogue.js';
import { rad, norm } from '../core/geo.js';
import { axes, cornerBlock, distribution } from '../blocks/basis.js';
import { leaningBack } from '../blocks/chairStability.js';
import { dowelJoint } from '../blocks/dowel.js';
import { finishParameter, number } from '../blocks/parameters.js';

const LEG = 45, TOP = 32;                                  // legs 45 × 45; the back tapers to 32
const AP = { t: 21, w: 69 }, RECESS = 5, SEAT = 21;
const BOARD = { size: '21x95', t: 21, w: 95 }, LOW = { size: '21x69', t: 21, w: 69 }, SLAT = { size: '21x43', t: 21, w: 43 };
const IN = 8;                                              // rails of the slatted back: this far behind the front of the legs

const shared = (angleMax, heightMin) => [
  number('backAngle', 'Back angle', 95, angleMax, 103, { unit: '°', step: 1, hint: 'angle between seat and back' }),
  number('backHeight', 'Backrest height', heightMin, 500, 380, { hint: 'along the back, from the seat' }),
  finishParameter('furnitureOil'),
];

export const chair = { // #63
  id: 'chair', name: 'Chair', sv: 'Stol', category: 'Kitchen & dining', outside: false,
  description: 'Simple dining chair: rear leg and back in one piece, aprons with corner blocks, glued seat and three boards as a back. No visible screws from the front.',
  parameters: [
    number('length', 'Width', 380, 560, 440), number('width', 'Seat depth', 380, 500, 420), number('height', 'Seat height', 400, 480, 450),
    number('overhang', 'Seat overhang at the front', 0, 40, 15, { step: 5 }), ...shared(115, 250),
  ],
  groups: () => ['planed', 'structural'],
  fixMat: () => 'galvanised',
  build(p, b) { buildChair(b, { ...p, width: p.length, depth: p.width }, 'boards'); },
};

export const slimChair = {
  id: 'slimChair', name: 'Chair with slender back', sv: 'Köksstol', category: 'Kitchen & dining', outside: false,
  description: 'Dining chair with upright slats between the rear legs, which run on into the back in one piece. Rails and slats with dowels, aprons with corner blocks: no screw in sight.',
  parameters: [
    number('width', 'Width', 400, 520, 440), number('depth', 'Seat depth', 380, 480, 420), number('height', 'Seat height', 420, 480, 450), ...shared(110, 300),
  ],
  groups: () => ['planed', 'structural'],
  fixMat: () => 'galvanised',
  build(p, b) { buildChair(b, { ...p, overhang: 15 }, 'slats'); },
};

function buildChair(b, p, kind) {
  const beta = rad(p.backAngle - 90), cb = Math.cos(beta), sb = Math.sin(beta), H = p.height, hp = H - SEAT;
  const X = p.width / 2, yo = p.depth / 2, Yv = -yo + p.overhang, yf = yo - LEG;   // yf: front of the rear legs
  const nr = Math.max(2, Math.floor((p.backHeight - 50) / (BOARD.w + 10)));
  const LB = kind === 'boards' ? 60 + nr * (BOARD.w + 10) - 10 : p.backHeight;      // length of the back along the legs
  /** Point of the back: s along the legs from the seat, n behind their front. */
  const at = (x, s, n) => [x, yf + s * sb + n * cb, H + s * cb - n * sb];
  const k = { b, p, kind, A: axes(b), beta, cb, sb, H, hp, zS: hp - AP.w, X, xi: X - LEG, yo, yf, Yv, nr, LB, at, d: [0, sb, cb], top: H + LB * cb };
  if (kind === 'slats') slats(k);                            // dowelled between the rear legs: before the aprons join them
  legs(k); seatFrame(k); seat(k);
  if (kind === 'boards') boards(k);
  finish(k);
}

/** Front legs, and rear legs with the back in one piece. */
function legs(k) {
  const { b, A, X, xi, yo, yf, Yv, H, hp, LB, at, beta } = k;
  // rear line: from the top down parallel to the taper until it meets the rear of the leg
  const q0 = at(0, 0, LEG), q1 = at(0, LB, TOP), f = (yo - q0[1]) / (q1[1] - q0[1]), zr = q0[2] + f * (q1[2] - q0[2]), t0 = at(0, LB, 0);
  const pts = [[yf, 0], [yo, 0], [yo, zr], [q1[1], q1[2]], [t0[1], t0[2]], [yf, H]];
  // the width of the board it is sawn from: laid out from the middle of the foot to the middle of the top
  const as = norm([0, (q1[1] + t0[1]) / 2 - (yf + yo) / 2, (q1[2] + t0[2]) / 2]), across = pts.map(([y, z]) => y * as[2] - z * as[1]);
  const need = Math.max(...across) - Math.min(...across), along = pts.map(([y, z]) => y * as[1] + z * as[2]), w = [95, 120, 145, 170, 195].find((v) => v >= need) ?? 220;
  for (const s of [1, -1]) {
    A.block('Front leg', '45x45', [s * xi, Yv, 0], [s * X, Yv + LEG, hp], { remark: 'round the edges lightly' });
    const x = s > 0 ? xi : -X;
    // one piece, drawn as leg and back: the two shapes meet at the bend
    /** @type {any} */ let leg;
    for (const q of [[0, 1, 2, 5], [5, 2, 3, 4]]) {
      const d = b.part({ name: 'Rear leg with back', section: `45x${w}`, poly: q.map((i) => [x, ...pts[i]]), n: [1, 0, 0], as, length: Math.max(...along) - Math.min(...along), ...(leg ? {} : { remark: `sawn from one board with a bend of ${Math.round((beta * 180) / Math.PI)}° at the seat; the back tapers from 45 to ${TOP} mm; take a board without knots at the bend` }) });
      if (leg) d.continuationFrom = leg; else leg = d;
    }
    leg.cut = { outline: pts.map((q) => [x, ...q]), openings: [] };
  }
  k.board = w;
}

/** Aprons between the legs with corner blocks and corner cleats. */
function seatFrame(k) {
  const { b, A, X, xi, yo, yf, Yv, hp, zS } = k, zk = hp - 33, kd = LEG - AP.t - RECESS, rip = { rip: kd, ripCuts: 1 }, xa = X - RECESS, xIn = xa - AP.t;
  const sets = [[Yv + RECESS, 1], [yo - RECESS, -1]];        // outer face of front and rear apron, inward direction
  for (const s of [1, -1]) {
    A.block('Side apron', '21x69', [s * xIn, Yv + LEG, zS], [s * xa, yf, hp], { remark: `${RECESS} mm back from the outside of the legs` });
    for (const [y, e] of [[Yv + LEG, -1], [yf, 1]]) cornerBlock(A, { from: [s * (xIn - kd), y, zS], to: [s * xIn, y - e * 45, zk], extra: rip, targets: [{ dir: [s, 0, 0], thickness: AP.t, label: 'block–apron', at: [0.2, 0.6] }, { dir: [0, e, 0], thickness: LEG, label: 'block–leg', at: [0.4, 0.8] }] });
    cleat(k, 'Side corner cleat', [s * (xIn - 21), Yv + RECESS + AP.t + 22], [s * xIn, yf - 3], [s, 0, 0], 2);
  }
  for (const [y, e] of sets) {
    const yi = y + e * AP.t;
    A.block(e > 0 ? 'Front apron' : 'Rear apron', '21x69', [-xi, y, zS], [xi, yi, hp]);
    for (const s of [1, -1]) cornerBlock(A, { from: [s * (xi - 45), yi, zS], to: [s * xi, yi + e * kd, zk], extra: rip, targets: [{ dir: [0, -e, 0], thickness: AP.t, label: 'block–apron', at: [0.4, 0.8] }, { dir: [s, 0, 0], thickness: LEG, label: 'block–leg', at: [0.2, 0.6] }] });
    cleat(k, e > 0 ? 'Front corner cleat' : 'Rear corner cleat', [-xi, yi], [xi, yi + e * 21], [0, -e, 0], 3);
  }
  b.glue(8);
  Object.assign(k, { xIn });
}

/** Corner cleat 21 × 33 against an apron, flush at the top, with n screws into the apron. */
function cleat(k, name, from, to, dir, n) {
  const { A, hp } = k, along = dir[0] ? 1 : 0;
  A.block(name, '21x33', [...from, hp - 33], [...to, hp], { remark: 'against the apron, top flush; glue and screw' });
  for (let i = 0; i < n; i++) {
    const u = from[along] + ((i + 0.5) / n) * (to[along] - from[along]), face = dir[0] ? [from[0], u] : [u, to[1]];
    A.screw([...face, hp - 16.5], dir, { through: 21, receive: AP.t, insertion: 14, type: 'woodScrew', label: 'corner cleat–apron (+ glue)' });
  }
}

/** Seat: boards glued to one panel up to the rear legs, and a strip between them; screwed on from below. */
function seat(k) {
  const { b, A, p, X, xi, xIn, yo, yf, Yv, H, hp } = k, yc = Yv + RECESS + AP.t;
  b.begin('Seat', 'boards glued to one panel, with a strip between the rear legs; screwed on from below');
  const up = (x, y) => A.screw([x, y, hp - 33], [0, 0, 1], { through: 33, receive: SEAT, insertion: 12, type: 'woodScrew', label: 'corner cleat–seat (from below)' });
  for (const q of distribution(-p.depth / 2, yf, BOARD.w, 0, 'full')) {
    A.block('Seat board', BOARD.size, [-X, q.a0, hp], [X, q.a1, H], { visible: 'upper', glued: true, rip: q.rip, ripCuts: q.rip ? 1 : 0, remark: 'glued; front and sides rounded' });
    const lo = Math.max(q.a0 + 12, Yv + LEG + 54), hi = Math.min(q.a1 - 12, yf - 54);   // clear of the corner blocks under the cleat
    if (hi >= lo) for (const s of [1, -1]) for (const y of hi - lo > 30 ? [lo, hi] : [(lo + hi) / 2]) up(s * (xIn - 10.5), y);
  }
  for (const f of [-0.5, 0.5]) up(f * xi, yc + 10.5);
  A.block('Rear seat strip', BOARD.size, [-xi, yf, hp], [xi, yo, H], { visible: 'upper', glued: true, rip: LEG, ripCuts: 1, remark: 'fits between the rear legs; glued to the rear seat board' });
  for (const f of [-0.6, 0, 0.6]) up(f * xi, yo - RECESS - AP.t - 10.5);
  b.glue(3);
  b.end();
}

/** Horizontal boards in front of the legs, screwed from behind through the legs. */
function boards(k) {
  const { b, X, nr, at, cb, sb, LB } = k, n = [0, -cb, sb];
  for (let i = 0; i < nr; i++) {
    const s0 = 60 + i * (BOARD.w + 10), s1 = s0 + BOARD.w;
    b.part({ name: 'Back board', visible: 'front', section: BOARD.size, poly: [at(-X, s0, 0), at(X, s0, 0), at(X, s1, 0), at(-X, s1, 0)], n, as: [1, 0, 0], length: 2 * X, remark: i === nr - 1 ? 'top rounded' : 'edges lightly rounded' });
    for (const s of [1, -1]) for (const e of [-22, 22]) {
      const u = (s0 + s1) / 2 + e, deep = LEG + (u / LB) * (TOP - LEG);
      b.screw({ pos: at(s * (X - LEG / 2), u, deep), dir: n, through: deep, receive: BOARD.t, insertion: 15, type: 'woodScrew', label: 'rear leg–back board (from behind)' });
    }
  }
  b.bending({ name: 'Back board (leaning back)', L: 2 * X - LEG, t: BOARD.t, w: BOARD.w, n: 2, P: 400 });
}

/** Upright slats dowelled between two rails, which go between the rear legs with dowels. */
function slats(k) {
  const { b, xi, at, d, cb, sb, LB } = k, n = [0, cb, -sb], mid = IN + BOARD.t / 2;
  const s0 = Math.min(85, LB - 240), s1 = s0 + LOW.w, s2 = LB - 6 - BOARD.w, s3 = LB - 6;
  b.begin('Back', 'upright slats between two rails, all with dowels and glue');
  const m = Math.max(3, Math.round((2 * xi - 40) / (SLAT.w + 40))), g = (2 * xi - m * SLAT.w) / (m + 1);
  for (let i = 0; i < m; i++) {
    const x0 = -xi + g + i * (SLAT.w + g), x1 = x0 + SLAT.w, x = (x0 + x1) / 2;
    b.part({ name: 'Back slat', visible: 'front', section: SLAT.size, poly: [at(x0, s1, IN), at(x1, s1, IN), at(x1, s2, IN), at(x0, s2, IN)], n, as: d, length: s2 - s1, remark: 'round the long edges' });
    for (const [u, e] of [[s1, -1], [s2, 1]]) dowelJoint(b, { at: [at(x, u, mid)], dir: d.map((v) => e * v), d: 8, L: 40, seam: [at(x0 + 4, u, mid), at(x1 - 4, u, mid)], label: 'slat–back rail' });
  }
  for (const [name, a, c, size] of /** @type {[string, number, number, string][]} */ ([['Lower back rail', s0, s1, LOW.size], ['Top back rail', s2, s3, BOARD.size]])) {
    b.part({ name, visible: 'front', section: size, poly: [at(-xi, a, IN), at(xi, a, IN), at(xi, c, IN), at(-xi, c, IN)], n, as: [1, 0, 0], length: 2 * xi, remark: 'round the edges' });
    for (const s of [1, -1]) dowelJoint(b, { at: [a + 18, c - 18].map((u) => at(s * xi, u, mid)), dir: [s, 0, 0], d: 8, L: 50, seam: [at(s * xi, a + 4, mid), at(s * xi, c - 4, mid)], label: 'back rail–rear leg' });
  }
  b.end();
  b.bending({ name: 'Top back rail (leaning back)', L: 2 * xi, t: BOARD.t, w: BOARD.w, n: 1, P: 400 });
}

function finish(k) {
  const { b, p, kind, H, X, xIn, yo, yf, top, at, nr, board } = k;
  b.bending({ name: 'Seat (person 100 kg)', L: 2 * (xIn - 10.5), t: SEAT, w: yf + p.depth / 2, n: 1, P: 1000 });
  leaningBack(b, { H, top, yBack: yf, yLeg: yo });
  b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
  b.size('front', [-X, 0, 0], [-X, 0, H], 'v', 'left', 0);
  b.size('side', [0, -p.depth / 2, 0], [0, yo, 0], 'h', 'lower', 0);
  b.size('side', [0, yo + 150, 0], [0, yo + 150, top], 'v', 'right', 0);
  b.text('side', [0, at(0, 90, 0)[1] - 60, H + 90], `${p.backAngle}°`);
  b.infoLine('Back', kind === 'boards' ? `${nr} boards 21 × 95, ${p.backAngle}° to the seat, top at ${Math.round(top)} mm` : `upright slats between two rails, ${p.backAngle}° to the seat, top at ${Math.round(top)} mm`);
  b.step(`Draw one rear leg with the back full size on hardboard or cardboard and saw it out. Trace it twice on the board of 45 × ${board}, without knots at the bend, and saw both with a jigsaw or band saw. Clamp them together and plane and sand them alike.`);
  b.step('Cut the front legs, aprons, corner blocks (45 × 45 ripped to 19), corner cleats 21 × 33, seat boards and back parts. Round every edge you can touch.');
  b.step('Glue the seat boards to one panel and the strip for between the rear legs against it. Let it dry 24 hours, sand it flat and round over the front and the sides.');
  if (kind === 'slats') b.step('Drill the dowel holes Ø8 with a dowel jig. Glue the slats between the two back rails, lying flat, and check the diagonals.');
  b.step('Glue and screw the front legs to the front apron with corner blocks.' + (kind === 'slats' ? ' Glue the back with its dowels between the rear legs, together with the rear apron and its corner blocks, and clamp it.' : ' Do the same with the rear legs and the rear apron.'));
  b.step('Join both frames with the side aprons and their corner blocks (glue and screws). Stand the chair on a flat floor while the glue dries, so that it does not wobble.');
  b.step('Glue and screw the corner cleats against the aprons, flush at the top. Lay the seat on them and screw it on from below.');
  if (kind === 'boards') b.step('Screw the back boards on from behind through the rear legs, from bottom to top with spacers of 10 mm.');
}

export const designs = [chair, slimChair];
