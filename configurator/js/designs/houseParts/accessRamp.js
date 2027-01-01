// Ramp to a door for a wheelchair, pram or wheelbarrow: boards across on stringers 45 × 145, one flight with a landing at the door,
// posts of the handrail set in the ground beside it. Boverket's advice (BBR section 3, read 2026-12-27): slope at most 1:12 and
// safer at 1:20, landings of 2 m, at most 0.5 m of height between two landings, 1.3 m clear, a kerb of at least 40 mm, a handrail
// at 0.9 m that goes 300 mm past the end. A second rail at 0.7 m suits a person who sits.
import { axes } from '../../blocks/basis.js';
import { distributeBoards } from '../../blocks/distribute.js';
import { digIn, groundPost } from '../../blocks/groundPost.js';
import { finishParameter, fixMatParameter, number } from '../../blocks/parameters.js';

const T = 34, BW = 145, JH = 145, S = 45, KERB = 70, TIP = 95, PW = 95, RAIL = 70, FIELD = 1690, LONGEST = 5200, NEAR = 100;
/** Load: a crowd (kN/mm²) and one wheel of an electric wheelchair of 200 kg with its user and a helper on the same board (N). */
const CROWD = 5e-3, WHEEL = 2000;

const spread = (a, c, max) => { const n = Math.max(1, Math.ceil((c - a) / max - 1e-6)); return Array.from({ length: n + 1 }, (_, i) => a + (i * (c - a)) / n); };

export default {
  id: 'accessRamp', name: 'Ramp to a door (wheelchair, pram)', sv: 'Ramp till entré', category: 'Decks, fences & paths', outside: true,
  description: 'Gentle timber ramp with a landing at the door, for a wheelchair, walker, pram or wheelbarrow: boards across for grip, a kerb on both sides and two handrails on posts in the ground.',
  parameters: [
    number('height', 'Height of the landing', 80, 500, 300, { hint: 'from the ground to the top of the landing: at most 20 mm below the threshold' }),
    { id: 'slope', label: 'Slope', group: 'Dimensions', type: 'choice', defaultValue: '12', options: [{ value: '12', label: '1:12: the steepest Boverket advises' }, { value: '15', label: '1:15: easier for a person who rolls alone' }, { value: '20', label: '1:20: easy and safest' }] },
    number('width', 'Clear width between the kerbs', 900, 1600, 1300, { hint: 'Boverket advises 1300 or more; a wheelchair is about 700 wide' }),
    number('landing', 'Length of the landing', 1500, 2500, 2000, { hint: 'Boverket advises 2000; the door has to swing over it' }),
    { id: 'rail', label: 'Handrail', group: 'Layout', type: 'choice', defaultValue: 'both', options: [{ value: 'both', label: 'on both sides' }, { value: 'left', label: 'on the left only (seen going up)' }, { value: 'right', label: 'on the right only (seen going up)' }, { value: 'none', label: 'none (kerb only)' }] },
    { id: 'grip', label: 'Anti-slip strips', group: 'Layout', type: 'tick', defaultValue: true, hint: 'strips with grit across the ramp, for rain and frost' },
    fixMatParameter('hotDipGalvanised'), finishParameter('none'),
  ],
  groups: () => ['pressureTreated', 'deckingBoards'],
  build(p, b) {
    const c = layout(p, b);
    stringers(c); supports(c); kerbs({ ...c, ...boards(c) }); handrails(c); strength(c); info(c);
  },
};

/** World: u from the foot of the ramp up to the house, y across, z = 0 the ground at the foot. */
function layout(p, b) {
  const H = p.height, k = 1 / +p.slope, R = H / k, LD = p.landing, W = p.width + 2 * S, Y = W / 2, ca = 1 / Math.hypot(1, k), sa = k * ca;
  const A = axes(b, { o: [-(R + LD) / 2, 0, 0] }), end = R + LD, n = Math.max(1, Math.ceil((W - S) / 449)), ys = Array.from({ length: n + 1 }, (_, i) => -Y + S / 2 + (i * (W - S)) / n);
  const zt = (u) => (u <= R ? u * k - T / ca : H - T), tip = zt(0) - TIP;                                    // top of the stringers; their lowest point
  const lower = (u) => Math.max(tip, zt(u) - (u <= R ? JH / ca : JH));
  const first = Math.min(250, R / 3), us = spread(first, R, FIELD), joints = [];
  // the stringers are longer than a shop length on a long ramp: joint on a cross board over a row of supports
  for (let from = 0; R - from > LONGEST;) { const j = us.filter((u) => u - from <= LONGEST && u < R - 1).at(-1); joints.push(j); from = j; }
  joints.push(R);
  const landing = spread(R, end - S / 2, FIELD).slice(1);
  return { p, b, A, H, k, R, LD, W, Y, ca, sa, end, ys, zt, tip, lower, us: [...us, ...landing], joints, dg: digIn(H + 900), sides: [-1, 1].filter((s) => p.rail === 'both' || (p.rail === 'left' ? s > 0 : p.rail === 'right' ? s < 0 : false)) };
}

function stringers({ b, A, R, H, k, ca, sa, end, ys, Y, zt, tip, joints }) {
  b.begin('Frame', 'sloping stringers and level joists between cross boards');
  const starts = [0, ...joints.slice(0, -1).map((u) => u + S / 2)], ends = joints.map((u) => (u === R ? R : u - S / 2)), xa = Math.max(0, (JH / ca - TIP) / k);
  for (const y of ys) {
    for (const [i, u0] of starts.entries()) {
      const u1 = ends[i], low = (u) => zt(u) - JH / ca;
      // the foot lies level in the ground: sawn flat below, so the ramp starts without a step
      const foot = i === 0 && xa > 0 ? (xa < u1 ? [[u0, tip], [xa, tip], [u1, low(u1)]] : [[u0, tip], [u1, tip]]) : [[u0, low(u0)], [u1, low(u1)]];
      A.part('Stringer', '45x145', [...foot, [u1, zt(u1)], [u0, zt(u0)]].map(([u, z]) => [u, y - S / 2, z]), [0, 1, 0], [ca, 0, sa], { length: (u1 - u0) / ca + JH * k, remark: i ? 'both ends plumb; crown upwards' : 'both ends plumb; the foot sawn level where it lies in the ground' });
    }
    A.block('Landing joist', '45x145', [R + S, y - S / 2, H - T - JH], [end - S, y + S / 2, H - T], { remark: 'crown upwards' });
  }
  for (const u of joints) A.block('Cross board', '45x145', [u === R ? R : u - S / 2, -Y, zt(u === R ? R : u - S / 2) - JH], [u === R ? R + S : u + S / 2, Y, zt(u === R ? R : u - S / 2)], { remark: 'carries the ends of the stringers' });
  A.block('End board', '45x145', [end - S, -Y, H - T - JH], [end, Y, H - T], { remark: '20 mm clear of the house, so the wall stays dry' });
  // brackets on the side towards the middle: high up, the anchors of the footings sit below them
  const bracket = (u, y, d, z) => { const s = y > 0 ? -1 : 1; b.angleBracket({ c: A.p(u, y + (s * S) / 2, z), nA: A.d(d, 0, 0), nB: A.d(0, s, 0), explanation: 'stringer or joist on the cross board; anchor screws 5 × 35 in every hole' }); };
  for (const y of ys) {
    for (const u of joints) { const [a, e] = u === R ? [R, R + S] : [u - S / 2, u + S / 2], z = zt(a) - 30; bracket(a, y, -1, z); bracket(e, y, 1, z); }
    for (const dz of [30, 75, 115]) b.screw({ pos: A.p(end, y, H - T - dz), dir: A.d(-1, 0, 0), through: S, receive: 500, insertion: 75, type: 'structuralScrew6', label: 'end board–landing joist' });
  }
  b.article('anchorBolt', Math.ceil((ys.length * joints.length * 2 * 8) / 100) || 1, 'the angle brackets');
  b.end();
}

/** Round footing under a stringer or cross board, below the ground. */
function footing({ b, A, dg }, u, y, top) {
  b.cladding({ name: 'Concrete footing', poly: Array.from({ length: 16 }, (_, i) => A.p(u + 100 * Math.cos((i * Math.PI) / 8), y + 100 * Math.sin((i * Math.PI) / 8), -dg)), n: [0, 0, 1], as: [1, 0, 0], t: top + dg, colour: '#b9b6ae' });
  b.article('concreteFooting', 1, 'under the stringers and beside them for the posts; below the frost line');
}

/** Paving slabs under the level foot of the stringers that have no post there. */
function slabs({ b, A, W, Y, tip, sides }) {
  const n = sides.length === 2 ? Math.floor(W / 400) : Math.ceil(W / 400), y0 = sides.length === 1 ? (sides[0] > 0 ? Y - 5 - n * 400 : -Y + 5) : -n * 200;
  for (let i = 0; i < n; i++) b.cladding({ name: 'Paving slab', poly: [[0, 1], [398, 1], [398, 399], [0, 399]].map(([u, y]) => A.p(u, y0 + i * 400 + y, tip - 50)), n: [0, 0, 1], as: [1, 0, 0], t: 50, colour: '#a9a59b' });
  b.article('pavingSlab', n, 'under the foot of the ramp, on 100 mm of packed gravel');
}

/** Post beside an outer stringer: post line of the handrail, it carries the stringer too. */
const postAt = (c, u) => (c.joints.includes(u) ? u - NEAR : u > c.end - S ? c.end - S - NEAR : u);

function supports(c) {
  const { b, A, Y, ys, us, joints, end, lower, zt, sides, dg } = c;
  let screws = 0;
  for (const u of us) for (const y of ys) {
    const outer = Math.abs(y) > Y - S, s = y > 0 ? -1 : 1;
    if (outer && sides.includes(-s)) continue;
    const joint = joints.includes(u), last = u > end - S, z = joint ? zt(u) - JH - (u === c.R ? 0 : 2) : lower(u);
    if (u === us[0]) continue;                                       // the foot lies on slabs
    footing(c, joint && u === c.R ? u + S / 2 : u, y, z);
    // an angle anchor on the stringer, or beside it on the cross board
    const at = last ? { pos: A.p(end - S, y + s * 70, z + 45), n: A.d(-1, 0, 0) } : joint ? { pos: A.p(u === c.R ? u + S : u + S / 2, y + s * 70, z + 47), n: A.d(1, 0, 0) } : { pos: A.p(u, y + (s * S) / 2, z + 52), n: A.d(0, s, 0) };
    b.hardware({ id: 'footingAnchor65', ...at, as: [0, 0, 1], size: [90, 65, 2.5], label: 'anchor frame on footing', explanation: '4 anchor screws 5 × 35 in the timber, 1 concrete screw 10 × 80 in the footing' });
    screws++;
  }
  if (screws) b.article('concreteScrew', screws, 'the anchors on the footings');
  slabs(c);
  for (const s of sides) for (const u of us) {
    const x = postAt(c, u), z1 = railTop(c, x - PW / 2) - 8, zs = [lower(x) + 35, zt(x) - 54], w = A.p(x, 0, 0)[0];
    groundPost(b, { x: w, y0: s > 0 ? Y : -Y - PW, top: z1, dg, name: 'Handrail post', r: 125, remark: 'heart side up; bevel the top outwards so water runs off' });
    for (const [i, z] of zs.entries()) b.bolt({ pos: A.p(x + (i ? 12 : -12), s * (Y + PW), z), dir: A.d(0, -s, 0), clamp: PW + S, d: 10, label: 'handrail post–stringer' });
    b.article('concreteFooting', 1);
  }
}

/** Ripped boards one place in from the ends: the outer boards also lie on the cross board and need their full width. */
function wholeAtEnds(rows, u0) {
  const n = rows.length;
  if (n < 5) return;
  for (const [i, j] of [[0, 1], [n - 1, n - 2]]) if (rows[i].rip) [rows[i], rows[j]] = [rows[j], rows[i]];
  let u = u0;
  for (const r of rows) { const w = r.a1 - r.a0; r.a0 = u; r.a1 = u + w; u += w + 5; }
}

function boards(c) {
  const { p, b, A, R, H, ca, sa, Y, W, ys, end, joints } = c, B = axes(b, { o: A.p(0, 0, 0), u: A.d(ca, 0, sa), w: [-sa, 0, ca] }), SL = R / ca;
  b.begin('Deck', 'boards across the ramp, 5 mm apart');
  let m = 0;
  /** cross: middle of the cross boards under these boards; one screw between the stringers goes into each. bearing: where the
   *  stringers or joists run, so both screws of a crossing end in the same one */
  const lay = (F, u0, u1, name, cross, bearing = [-Infinity, Infinity]) => {
    const rows = distributeBoards(u0, u1, BW, 5, 60);
    if (bearing[0] > u0) wholeAtEnds(rows, u0);
    for (const x of cross) {
      const r = rows.find((q) => x < q.a1 + 2.5) ?? rows.at(-1), u = Math.min(Math.max(x, r.a0 + 15), r.a1 - 15);
      for (const y of [(ys[0] + ys[1]) / 2, (ys.at(-1) + ys.at(-2)) / 2]) b.screw({ pos: F.p(u, y, 0), dir: F.d(0, 0, -1), through: T, receive: TIP, insertion: 46, type: 'structuralScrew5', label: 'deck board–cross board' });
    }
    for (const [i, r] of rows.entries()) {
      F.part(name, '34x145', [[r.a0, -Y, -T], [r.a1, -Y, -T], [r.a1, Y, -T], [r.a0, Y, -T]], [0, 0, 1], [0, 1, 0], { length: W, rip: r.rip, ripCuts: r.rip ? 1 : 0, visible: false, remark: 'grooves across the ramp give grip; heart side up' });
      const e = Math.min(35, (r.a1 - r.a0) / 4), mid = (r.a0 + r.a1) / 2, at = { '-1': Math.max(r.a0 + e, bearing[0] + 15), 1: Math.min(r.a1 - e, bearing[1] - 15) };
      for (const y of ys) for (const d of [-1, 1]) b.screw({ pos: F.p(at[d], y - Math.sign(y || 1) * 8 + d * 3, 0), dir: F.d(0, 0, -1), through: T, receive: TIP, insertion: 46, type: 'structuralScrew5', label: 'deck board–stringer' });
      if (p.grip && i % 3 === 1 && r.a1 - r.a0 > 100) {
        b.cladding({ name: 'Anti-slip strip', poly: [[mid - 25, -Y + S + 20], [mid + 25, -Y + S + 20], [mid + 25, Y - S - 20], [mid - 25, Y - S - 20]].map(([u, y]) => F.p(u, y, 0)), n: F.d(0, 0, 1), as: [0, 1, 0], t: 2, colour: '#3c3f41', kg: 0.3 });
        m += (W - 2 * S - 40) / 1000;
      }
    }
    return rows;
  };
  const ramp = lay(B, 0, SL - 3, 'Ramp board', joints.filter((u) => u < R).map((u) => u / ca));
  const top = lay(axes(b, { o: A.p(0, 0, H) }), R + 5, end, 'Landing board', [R + S / 2, end - S / 2], [R + S, end - S]);
  if (p.grip) b.article('gripStrip', Math.ceil(m), 'on every third board, screwed down');
  b.end();
  return { B, SL, ramp, top };
}

/** Kerbs along both sides: screwed from above through the board into the outer stringer. */
function kerbs({ b, A, B, SL, R, H, Y, end, ramp, top }) {
  const row = (F, u0, u1, boards) => {
    const near = (u) => { const q = boards.map((r) => (r.a0 + r.a1) / 2); return q.reduce((m, x) => (Math.abs(x - u) < Math.abs(m - u) ? x : m)); };      // not in a gap
    const n = Math.ceil((u1 - u0) / LONGEST), L = (u1 - u0) / n;
    for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
      const a = u0 + i * L, e = a + L, m = Math.max(2, Math.ceil((L - 120) / 500) + 1);
      F.part('Kerb', '45x70', [[a, s > 0 ? Y - S : -Y, 0], [e, s > 0 ? Y - S : -Y, 0], [e, s > 0 ? Y - S : -Y, KERB], [a, s > 0 ? Y - S : -Y, KERB]], [0, 1, 0], [1, 0, 0], { length: L, remark: 'round over the top; keeps a wheel on the ramp' });
      for (let j = 0; j < m; j++) b.screw({ pos: F.p(Math.min(Math.max(near(a + 60 + (j * (L - 120)) / (m - 1)), a + 30), e - 30), s * (Y - S / 2 + 6), KERB), dir: F.d(0, 0, -1), through: KERB, receive: T + TIP, insertion: 70, type: 'structuralScrew6', label: 'kerb–board and stringer (countersunk)' });
    }
  };
  row(B, 0, SL - 3, ramp); row(axes(b, { o: A.p(0, 0, H) }), R + 2, end, top);
}

/** Top of the upper handrail: 900 above the landing; on the ramp it meets that height at the post before the landing. */
const railTop = ({ H, R, k }, u) => (u < R - NEAR ? H - (R - NEAR - u) * k : H) + 900;

function handrails(c) {
  const { b, A, k, ca, sa, R, end, us, joints, sides, Y } = c, uk = R - NEAR;
  if (!sides.length) return;
  b.begin('Handrails', 'two rails per side, on the inside of the posts');
  const at = us.map((u) => postAt(c, u)), breaks = [];
  for (const u of joints) breaks.push(u - NEAR);
  for (const s of sides) for (const [name, drop] of /** @type {[string, number][]} */ ([['Handrail', 0], ['Lower handrail', 200]])) {
    const ends = [-300, ...breaks, end - 10];
    for (let i = 0; i + 1 < ends.length; i++) {
      const u0 = ends[i], u1 = ends[i + 1], flat = u0 >= uk - 1, h = flat ? RAIL : RAIL / ca, z = (u) => (flat ? c.H + 900 : c.H + 900 - (uk - u) * k) - drop;
      A.part(name, '45x70', [[u0, z(u0) - h], [u1, z(u1) - h], [u1, z(u1)], [u0, z(u0)]].map(([u, zz]) => [u, s > 0 ? Y - S : -Y, zz]), [0, 1, 0], flat ? [1, 0, 0] : [ca, 0, sa], { length: (u1 - u0) / (flat ? 1 : ca), remark: 'round over all edges (r 15) and sand smooth: a hand slides along it' });
      for (const x of at) {
        const list = [-1, 1].map((d) => x + d * 24).filter((u) => u > u0 + 12 && u < u1 - 12);
        const spots = list.length === 1 ? [[list[0], -14], [list[0], 14]] : list.map((u, j) => [u, j ? 12 : -12]);
        for (const [u, dz] of spots) b.screw({ pos: A.p(u, s * (Y + PW), z(u) - h / 2 + dz), dir: A.d(0, -s, 0), through: PW, receive: S, insertion: 35, type: 'structuralScrew6', label: 'handrail post–handrail (from outside)' });
      }
    }
  }
  b.end();
}

function strength({ b, ys, sides }) {
  const s = ys[1] - ys[0];                              // the boards span from edge to edge of the stringers, plus their own thickness
  b.bending({ name: 'Deck board (one wheel of 200 kg)', L: s - S + T, t: T, w: BW, P: WHEEL, serviceClass: 3 });
  b.bending({ name: 'Stringer (500 kg/m², or a heavy electric wheelchair with a helper)', L: FIELD, t: JH, w: S, P: Math.max(0.625 * CROWD * s * FIELD, WHEEL), serviceClass: 3, consequence: 'high' });
  if (sides.length) b.bending({ name: 'Handrail post (50 kg per metre on the rail)', L: 900 - RAIL / 2 + T + 35, t: PW, w: PW, P: 0.5 * FIELD, kind: 'cantilever', consequence: 'high' });
}

function info({ p, b, A, H, R, LD, W, Y, end, ys, us, dg, sides, joints }) {
  b.size('front', A.p(0, 0, 0), A.p(R, 0, 0), 'h', 'lower', 0);
  b.size('front', A.p(R, 0, 0), A.p(end, 0, 0), 'h', 'lower', 0);
  b.size('front', A.p(end, 0, 0), A.p(end, 0, H), 'v', 'right', 0);
  if (sides.length) b.size('front', A.p(end, 0, H), A.p(end, 0, H + 900), 'v', 'right', 0);
  b.size('side', [0, -Y + S, H], [0, Y - S, H], 'h', 'upper', 0);
  b.infoLine('Slope', `1:${p.slope} (${(100 / +p.slope).toFixed(1)} %), ramp ${Math.round(R)} mm + landing ${LD} mm`);
  b.infoLine('Outside dimension (L × W)', `${Math.round(end)} × ${W + sides.length * PW} mm`);
  b.infoLine('Clear width', `${p.width} mm between kerbs of ${KERB} mm${sides.length ? ', and between the handrails' : ''}`);
  b.infoLine('Supports', `${us.length} rows at most ${FIELD} mm apart, ${ys.length} stringers ${Math.round(ys[1] - ys[0])} mm apart`);
  b.infoLine('Load', '500 kg/m², and an electric wheelchair of 200 kg with its user and a helper; not for a car or a ride-on mower with a trailer');
  if (p.width < 1300) b.message('warning', `Boverket advises 1300 mm of clear width; ${p.width} mm is enough for one wheelchair, but not to pass each other or to turn. Measure the wheelchair, with the hands on its wheels.`);
  if (LD < 2000) b.message('warning', `Boverket advises a landing of 2000 mm; on ${LD} mm a person in a wheelchair has to back up while the door opens outwards. Choose it only when the door opens inwards.`);
  if (sides.length < 2) b.message(sides.length ? 'info' : 'warning', sides.length ? 'One handrail: put it on the side of the stronger hand going down, or choose two. Many people can hold on with one hand only.' : 'Without a handrail this ramp is for a wheelbarrow or pram. For a person who walks badly or uses a wheelchair, choose handrails on both sides.');
  b.message('info', 'Boverket\'s advice for ramps: at most 1:12, a landing for every 0.5 m of height, 1.3 m clear, a kerb of at least 40 mm and a handrail at 0.9 m that goes 300 mm past the end. It is binding for new flats and public buildings and a good measure for your own house. Higher than 0.5 m: two flights with a landing between them, or a platform lift.');
  b.message('info', 'At the door: a threshold of at most 20 mm, or a small wedge over it. Leave 20 mm between the landing and the house wall, and keep the landing below the damp-proof course. In Sweden the municipality can pay for a ramp that a person needs (bostadsanpassningsbidrag): apply before you build.');
  b.message('info', `Dig the footings below the frost line (southern Sweden ± 1.1 m, the north 2 m or more) when the soil holds water: frost that lifts one of them makes a step. The drawing shows ${dg} mm. Lay the foot of the stringers in a shallow trench with gravel, so the first board lies level with the path.`);
  b.message('info', `Snow and leaves make every ramp slippery: ${p.grip ? 'the strips help, but' : 'choose the anti-slip strips, and'} keep it swept and use sand, not salt, in winter. Tighten the bolts after the first season.`);
  b.step('Mark the ramp with strings from the threshold down. Check the height at the foot: the ground there counts, not the ground at the house.');
  b.step(`Dig the holes for the footings${sides.length ? ' and the posts' : ''} and a trench of 130 mm with gravel for the foot. ${sides.length ? 'Cast the footings; the posts follow when the frame lies there.' : 'Cast the footings.'} Bed the slabs for the foot level on the gravel. Let the concrete harden for a week.`);
  b.step(`Saw the stringers: plumb ends, the foot level. Fix them ${joints.length > 1 ? 'between the cross boards' : 'to the cross board'} with angle brackets, and the landing joists behind it in the same way. Check that the diagonals are equal.`);
  b.step(`Set the frame on the footings and anchor it.${sides.length ? ' Stand the posts in their holes against the outer stringers, bolt them on, brace them plumb and fill the holes with concrete.' : ''}`);
  b.step('Screw the boards across, from the foot upwards, 5 mm apart. Then screw the kerbs on, through the boards into the outer stringers.');
  if (sides.length) b.step('Saw the posts to height and bevel them. Screw the handrails on from outside, with the joints on a post, and round every edge you can touch.');
  if (p.grip) b.step('Screw the anti-slip strips on, on every third board.');
}
