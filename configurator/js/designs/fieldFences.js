// Fence against game and a wide farm gate: posts in the ground, the leaf hung so that its braces work in compression.
//  - gameFence: mesh 200/17/15 on posts, end, corner and gate posts held by a strut, optional corner and mesh gate;
//  - farmGate: one or two wide leaves of boards on a braced frame, on strap hinges bolted to posts 145 × 145.
import { axes } from '../blocks/basis.js';
import { orderHouseFixings } from './houseParts/fixings.js';
import { brace } from '../blocks/brace.js';
import { framedPanelDoor } from '../blocks/door.js';
import { digIn, groundPost, postConcrete, stopLath, windLoad } from '../blocks/groundPost.js';
import { finishParameter, fixMatParameter, number, windParameter } from '../blocks/parameters.js';
import { boltsM10, GROUND } from '../core/loads.js';
import { bendingStrength, E_MEAN, GAMMA_D } from '../core/strength.js';

const PW = 95, BLOCK = 200, STRUT = 70, BRACE_BAY = 2000, MESH = 2000;
const GROUPS = ['pressureTreated', 'deckingBoards'];
/** A roe deer or moose that runs or leans against the fence: own assumption, there is no rule for it. */
const ANIMAL = { P: 700, z: 1200 };
/** Mesh and wires covered with wet snow or ice: share of the surface that catches the wind (own assumption). */
const ICED = 0.15;

// ===================================================================== game fence
/**
 * Strut in the bay between posts a and c (centres along u): from the top of post a down to the foot of post c, between two
 * bolted blocks. The mesh pulls post a towards c, so the strut is pressed.
 */
function strutBay(A, { a, c, H, dz = 0 }) {
  const b = A.b, s = Math.sign(c - a), ua = a + (s * PW) / 2, uc = c - (s * PW) / 2, zt = Math.round(0.78 * H) + dz, z0 = 60 + dz;
  for (const [u, d, z, name] of /** @type {[number, number, number, string][]} */ ([[ua, s, zt, 'Upper strut block'], [uc, -s, z0, 'Lower strut block']])) {
    A.block(name, '95x95', [u, 0, z], [u + d * PW, PW, z + BLOCK]);
    for (const h of [60, 140]) b.bolt({ pos: A.p(u + d * PW, PW / 2, z + h), dir: A.d(-d, 0, 0), clamp: 2 * PW, d: 12, label: 'strut block–post' });
  }
  brace(A, { name: 'Strut', size: '70x70', u0: uc, v0: z0 + BLOCK, u1: ua, v1: zt, surface: (PW - STRUT) / 2, remark: 'each end two cuts: flat on the block and against the post' });
  // two screws through each end into its block keep the strut in its corner; the blocks carry the load
  const slope = (zt - z0 - BLOCK) / Math.abs(ua - uc), e = 40, thick = e * slope + (STRUT / 2) * Math.hypot(1, slope);
  for (const [u, z, d, i] of [[uc, z0 + BLOCK, 1, -s], [ua, zt, -1, s]]) for (const v of [32, 63]) b.screw({ pos: A.p(u + i * e, v, z + d * thick), dir: A.d(0, 0, -d), through: thick, receive: BLOCK, insertion: 60, type: 'structuralScrew6', label: 'strut–block' });
}

/** Centres of the posts of a stretch u0 … u1 (centres of its end posts): the end bays short for the strut, the rest at most `max`. */
function spacing(u0, u1, max) {
  const L = u1 - u0, end = Math.min(BRACE_BAY, max);
  if (L < 2 * end + 1000) { const n = Math.max(2, Math.ceil(L / max)); return Array.from({ length: n + 1 }, (_, i) => u0 + (i * L) / n); }
  const a = u0 + end, c = u1 - end, n = Math.ceil((c - a) / max);
  return [u0, ...Array.from({ length: n + 1 }, (_, i) => a + (i * (c - a)) / n), u1];
}

/** Heights of the wires: 17 of the mesh (closer together near the ground) and the extra ones above it. */
function wires(H) {
  const mesh = [0, 75, 150, 225, 300, 375, 450, 525, 625, 750, 900, 1050, 1200, 1400, 1600, 1800, 1970].map((z) => z + 20);
  const extra = H - MESH, n = Math.round(extra / 130);
  return { mesh, extra: Array.from({ length: n }, (_, i) => MESH + ((i + 1) * (extra - 30)) / n) };
}

/** Mesh on the outside of the posts from u0 to u1. */
function meshFace(A, { u0, u1, z0 = 20, z1 = MESH, name = 'Game fence mesh', extra = [], list, v = 0 }) {
  // wires only (every second upright one), no sheet: posts and struts behind the mesh stay visible in the drawings
  const b = A.b, count = Math.round((u1 - u0) / 300) + 1, kg = ((u1 - u0) * (z1 - z0) * 0.55) / 1e6 / count;
  const wire = (poly, as, n, own, weight = 0) => b.cladding({ name: own, poly, n, as, t: 3, colour: '#7d8388', kg: weight });
  for (const z of [...list.filter((q) => q >= z0 - 1 && q <= z1), ...extra]) wire([A.p(u0, v, z), A.p(u1, v, z), A.p(u1, v, z + 3), A.p(u0, v, z + 3)], A.d(1, 0, 0), A.d(0, -1, 0), extra.includes(z) ? 'Wire' : name);
  for (let i = 0; i < count; i++) { const u = u0 + (i * (u1 - u0 - 3)) / (count - 1); wire([A.p(u, v, z0), A.p(u + 3, v, z0), A.p(u + 3, v, z1), A.p(u, v, z1)], A.d(0, 0, 1), A.d(0, -1, 0), name, kg); }
}

const ANIMALS = [
  { value: '2000', label: '2.0 m: roe deer' },
  { value: '2200', label: '2.2 m: roe deer and moose (height of the fences along main roads)' },
  { value: '2500', label: '2.5 m: moose and red deer in winter (own advice)' },
];

/** Gate of a frame with mesh between two posts; the hinges on the post of the fence, which a strut already holds. */
function meshGate(b, { x0, x1, H, list }) {
  const A = axes(b), ua = x0 + 10, ub = x1 - 8, z0 = 60, z1 = H - 60;
  b.newUnit();
  b.begin('Mesh gate (door)', 'frame 45 × 70 with braces and mesh on the outside');
  const { rails } = framedPanelDoor(A, { u0: ua, u1: ub, z0, z1, v: 0, size: '45x70', hingeLeft: false });
  meshFace(A, { u0: ua + 20, u1: ub - 20, z0: z0 + 20, z1: z1 - 20, name: 'Mesh on the gate', list });
  for (const [a, c] of rails) {
    const z = (a + c) / 2;
    b.hardware({ id: 'teeHinge', pos: [ub - 150, 0, z], n: [0, -1, 0], as: [-1, 0, 0], hingeAxis: [0, 0, 1], pin: [ub, 0, z], size: [300, 40, 3], label: 'T-hinge', explanation: 'on the rails, over the mesh; bolted through the post' });
    for (const dz of [-25, 25]) b.hole({ pos: [x1 + 36, 0, z + dz], dir: [0, 1, 0], d: 9, L: PW, label: 'carriage bolt M8 × 110 through the hinge and the post' });
  }
  b.hardware({ id: 'gateLatch', pos: [ua + 20, 0, 1050], n: [0, -1, 0], as: [1, 0, 0], size: [120, 40, 5], label: 'gate latch (handle)', explanation: 'keeper on the post' });
  b.end();
  stopLath(b, { x: x0, s: 1, y0: 47, z0, z1 });
  orderHouseFixings(b);
  b.article('hingeBolt6', rails.length, 'one through the long blade of every hinge and the rail');
  return ub - ua;
}

/** Articles, strength, messages, sizes and steps. */
function fenceSummary(p, b, { H, dg, run, posts, leaf, q, most, extra, count, us, vs }) {
  const X = p.length / 2, bay = Math.max(...us.slice(1).map((u, i) => u - us[i]), ...vs.slice(1).map((u, i) => u - vs[i]));
  b.article('gameMesh', Math.ceil((run + leaf + 1000) / 50000), `${((run + leaf) / 1000).toFixed(1)} m with the gate; the narrow meshes at the bottom`);
  b.article('gameWire', Math.ceil(((extra.length + 1) * run * 1.05) / 125000), extra.length ? `straining wire through the line posts and ${extra.length} wires above the mesh` : 'straining wire through the line posts');
  b.article('fenceStaples', Math.ceil((posts * 10 + 40) / 300), 'every second wire on every post, all wires on end and corner posts');
  postConcrete(b, count.concrete, { dg: dg + 100, r: 150 });
  b.article('crushedRock', Math.max(0.1, Math.ceil(count.gravel * 0.7) / 10), 'packed in layers round the line posts, about 65 kg per post');
  b.bending({ name: 'Line post (wind on a fence covered with ice)', L: H / 2, t: PW, w: PW, P: q * bay * H, kind: 'cantilever', duration: 'instantaneous' });
  b.bending({ name: 'Line post (animal against the fence, 70 kg at 1.2 m)', L: ANIMAL.z, t: PW, w: PW, P: ANIMAL.P, kind: 'cantilever' });
  if (p.gate) b.bending({ name: 'Gate post (leaf with a load of 40 kg at its end)', L: H, t: PW, w: PW, P: (leaf * 400 + 25 * 9.81 * leaf * 0.5) / H, kind: 'cantilever' });
  b.infoLine('Outside dimension', p.corner ? `${p.length} × ${p.side} × ${H} mm` : `${p.length} × ${H} mm`);
  b.infoLine('Posts', `${posts + (p.gate ? 1 : 0)} pieces, at most ${Math.round(bay)} mm apart (${most} mm allowed), ${dg} mm in the ground`);
  b.infoLine('Mesh', `${(run / 1000).toFixed(1)} m of mesh 200/17/15${extra.length ? ` and ${extra.length} wires above it` : ''}`);
  b.message('info', 'Height: roe deer jump 1.5 m easily, so 2.0 m is the usual advice for gardens; the Swedish Transport Administration builds game fences along roads about 2.2 m high. A moose that really wants to can jump that too: no fence of this kind is a guarantee.');
  b.message('info', 'Hares and rabbits: the lowest meshes are 75 mm. Fix 600 mm of fine mesh along the bottom and lay 200 mm of it flat on the ground outside. Snow raises the ground: keep the outside clear in a snowy winter.');
  b.message('info', 'Every end, corner and gate post has a strut that presses against the foot of the next post, because the tight mesh pulls the post inwards. Start and end every further stretch the same way, also on a hilltop and in a dip.');
  b.message('info', 'Permit in Sweden: an open mesh fence usually needs no building permit (bygglov), but ask the municipality inside a detailed plan. On open land the right of public access (allemansrätten) applies: a fence may protect a garden or crops, not keep people out; leave a gate or stile where people walk. Within the shore protection (strandskydd) a fence can need an exemption.', 'permit.info');
  b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
  b.size('front', [us[1], 0, 0], [us[2], 0, 0], 'h', 'lower', -1);
  b.size('front', [-X, 0, 0], [-X, 0, H], 'v', 'left', 0);
  b.size('front', [X, 0, -dg], [X, 0, 0], 'v', 'right', 0);
  if (p.corner) b.size('side', [X, 0, 0], [X, p.side, 0], 'h', 'lower', 0);
  b.step(`Stretch a line and set out the posts. Dig the holes of the end, corner and gate posts ${dg + 100} mm deep and set these posts plumb in concrete; let it harden for a week.`);
  b.step(`Set the line posts ${dg} mm deep in line with them and pack crushed stone round them in layers of 150 mm.`);
  b.step('Bolt the strut blocks to the posts, saw the struts to fit exactly between the blocks and tap them tight.');
  b.step('Drill the line posts 25 mm below the top of the fence, pull the straining wire through them and tighten it between the end and corner posts.');
  b.step('Fix the mesh to the first end post with a staple on every wire. Unroll it along the outside, pull it tight with a tensioner against a lath through the mesh, and staple it to the next end or corner post.');
  b.step('Staple the mesh to the line posts, one staple on every second wire, not driven fully home: the wire has to be able to move.');
  if (extra.length) b.step('Stretch the extra wires above the mesh and fix them with staples.');
  if (p.gate) b.step('Make the gate frame flat and square, with both braces from the bottom at the hinge side to the top at the lock side. Staple the mesh on, hang the gate on blocks of 60 mm and fix the stop lath and the latch.');
}

export const gameFence = {
  id: 'gameFence', name: 'Game fence against roe deer and moose', sv: 'Viltstängsel mot rådjur och älg', category: 'Decks, fences & paths', outside: true,
  description: 'Tall mesh fence round a kitchen garden or orchard, with posts in the ground, struts at every end, corner and gate post, and a mesh gate. Straight or round a corner.',
  parameters: [
    number('length', 'Length of the front (with the gate)', 6000, 30000, 9000, { step: 100 }),
    { id: 'corner', label: 'Round a corner', group: 'Layout', type: 'tick', defaultValue: true },
    { ...number('side', 'Length of the side', 5000, 30000, 6000, { step: 100 }), isVisible: (p) => p.corner },
    { id: 'height', label: 'Height (animals)', group: 'Dimensions', type: 'choice', defaultValue: '2000', options: ANIMALS },
    { id: 'gate', label: 'Gate', group: 'Layout', type: 'tick', defaultValue: true },
    { ...number('gateWidth', 'Clear width of the gate', 800, 1300, 1000), isVisible: (p) => p.gate },
    windParameter(), fixMatParameter('hotDipGalvanised'), finishParameter('none'),
  ],
  groups: () => GROUPS,
  build(p, b) {
    const X = p.length / 2, H = Number(p.height), top = H + 50, dg = digIn(H), q = windLoad(p.wind, ICED), { mesh, extra } = wires(H);
    // distance between the posts from the wind on a fence covered with ice
    const fmd = bendingStrength({ t: PW, w: PW, duration: 'instantaneous', serviceClass: 3, outdoor: true });
    const bent = (0.98 * fmd * PW ** 3) / 6 / (1.5 * GAMMA_D.low * q * (H * H) / 2), swayed = (0.98 * 3 * E_MEAN.C14 * (PW ** 4 / 12)) / (100 * (H / 2) ** 2 * q * H);
    const most = Math.min(4000, Math.floor(Math.min(bent, swayed) / 50) * 50);
    const start = p.gate ? -X + PW + p.gateWidth + PW / 2 : -X + PW / 2, us = spacing(start, X - PW / 2, most);
    const slope = { direction: [0, 1, 1], size: 40 }, count = { concrete: 0, gravel: 0 };
    const post = (x, y0, name) => {
      const line = name === 'Line post', d = line ? dg : dg + 100;
      count[line ? 'gravel' : 'concrete']++;
      groundPost(b, { x, y0, top, dg: d, name, chamfer: slope, gravel: line, r: line ? 125 : 150, remark: `${d} mm in the ground; top bevelled, so water runs off` });
    };
    const A = axes(b), S = axes(b, { o: [X, 0, 0], u: [0, 1, 0], v: [-1, 0, 0] }), side = p.corner ? p.side : 0;
    const strain = (A0, u) => b.hole({ pos: A0.p(u - PW / 2, PW / 2, H - 25), dir: A0.d(1, 0, 0), d: 5, L: PW, label: 'straining wire' });
    // the second stretch runs from the corner to the back; its blocks sit 30 mm higher, so the bolts pass each other
    const vs = side ? spacing(PW / 2, side - PW / 2, most) : [], back = (y, name) => post(X - PW / 2, y - PW / 2, name);
    if (p.gate) { post(-X + PW / 2, 0, 'Gate post'); b.newUnit(); }
    // all posts first (the order of the manual); every strut ties an end post to its neighbour, the posts in between stand on their own
    post(us[0], 0, p.gate ? 'Gate post' : 'End post');
    if (us.length > 3) b.newUnit();
    post(us.at(-1), 0, side ? 'Corner post' : 'End post');
    if (vs.length > 3) b.newUnit();
    if (side) back(vs.at(-1), 'End post');
    for (const x of new Set([us[1], us.at(-2)])) post(x, 0, 'Line post');
    for (const y of new Set(side ? [vs[1], vs.at(-2)] : [])) back(y, 'Line post');
    for (const x of us.slice(2, -2)) { b.newUnit(); post(x, 0, 'Line post'); }
    for (const y of vs.slice(2, -2)) { b.newUnit(); back(y, 'Line post'); }
    strutBay(A, { a: us[0], c: us[1], H });
    strutBay(A, { a: us.at(-1), c: us.at(-2), H, dz: us.length === 3 ? -30 : 0 });          // two bays: both struts end at the middle post, their bolts cross there
    if (side) { strutBay(S, { a: vs[0], c: vs[1], H, dz: 30 }); strutBay(S, { a: vs.at(-1), c: vs.at(-2), H, dz: vs.length === 3 ? 60 : 30 }); }
    for (const x of us.slice(1, -1)) strain(A, x);
    for (const y of vs.slice(1, -1)) strain(S, y);
    meshFace(A, { u0: us[0] - PW / 2, u1: X, list: mesh, extra });
    if (side) meshFace(S, { u0: 0, u1: side, list: mesh, extra });
    const run = us.at(-1) - us[0] + PW + side, posts = us.length + Math.max(0, vs.length - 1);
    const leaf = p.gate ? meshGate(b, { x0: -X + PW, x1: us[0] - PW / 2, H, list: mesh }) : 0;
    fenceSummary(p, b, { H, dg, run, posts, leaf, q, most, extra, count, us, vs });
  },
};

// ===================================================================== farm gate
const GP = 145, BT = 28, BW = 120, FT = 45, RAIL = 70, HANG = 145, LOCK = 95, MID = 95, CLEAR = 80, PLAY = 15, STRAP = 600;

/** Layout of a leaf: bays of at most 1.9 × the height with a brace each, boards, and its weight in kg. */
function leafLayout({ lw, H }) {
  const h = H - CLEAR, inner = lw - HANG - LOCK, hi = h - 2 * RAIL;
  const n = Math.max(1, Math.ceil((inner + MID) / (1.9 * hi + MID))), bay = (inner - (n - 1) * MID) / n, count = Math.max(4, Math.round((h + 120) / 245));
  const mass = (2 * inner * RAIL * FT + (HANG + LOCK + (n - 1) * MID) * h * FT + Math.hypot(bay, hi) * n * 95 * FT + count * lw * BW * BT) * 0.6e-6;
  return { hi, n, bay, count, mass };
}

/** Leaf from the hinge edge (u = 0) to lw: frame behind (v 0 … 45), boards on the front (v −28 … 0). */
function farmLeaf(A, { lw, H }) {
  const b = A.b, z0 = CLEAR, z1 = H, { hi, n, bay, count } = leafLayout({ lw, H });
  A.block('Hinge stile', '45x145', [0, 0, z0], [HANG, FT, z1]);
  A.block('Lock stile', '45x95', [lw - LOCK, 0, z0], [lw, FT, z1]);
  for (const [z, name] of /** @type {[number, string][]} */ ([[z0, 'Bottom frame rail'], [z1 - RAIL, 'Top frame rail']])) {
    A.block(name, '45x70', [HANG, 0, z], [lw - LOCK, FT, z + RAIL]);
    for (const dz of [-22, 22]) {
      b.screw({ pos: A.p(0, FT / 2, z + RAIL / 2 + dz), dir: A.d(1, 0, 0), through: HANG, receive: 1000, insertion: 90, type: 'structuralScrew8', label: 'hinge stile–gate rail' });
      b.screw({ pos: A.p(lw, FT / 2, z + RAIL / 2 + dz), dir: A.d(-1, 0, 0), through: LOCK, receive: 1000, insertion: 80, type: 'structuralScrew6', label: 'lock stile–gate rail' });
    }
  }
  // every bay has a brace from the bottom at the hinge side to the top at the lock side
  const up = [[0, HANG], [lw - LOCK, lw]], braces = [];
  for (let i = 0; i < n; i++) {
    const u0 = HANG + i * (bay + MID);
    if (i) {
      A.block('Middle stile', '45x95', [u0 - MID, 0, z0 + RAIL], [u0, FT, z1 - RAIL]);
      up.push([u0 - MID, u0]);
      for (const [z, d] of [[z0, 1], [z1, -1]]) for (const du of [-25, 25]) b.screw({ pos: A.p(u0 - MID / 2 + du, FT / 2, z), dir: A.d(0, 0, d), through: RAIL, receive: 800, insertion: 70, type: 'structuralScrew6', label: 'gate rail–middle stile' });
    }
    brace(A, { name: 'Gate brace', size: '45x95', u0, v0: z0 + RAIL, u1: u0 + bay, v1: z1 - RAIL, surface: 0, remark: 'two saw cuts per end: flat on the rail and against the stile' });
    braces.push({ u0, u1: u0 + bay, slope: hi / bay });
  }
  const pitch = (z1 - z0 - BW) / (count - 1);
  const fix = (u, z) => b.screw({ pos: A.p(u, -BT, z), dir: A.d(0, 1, 0), through: BT, receive: FT, insertion: 40, type: 'structuralScrew5', label: 'gate board–frame' });
  for (let i = 0; i < count; i++) {
    const z = z0 + i * pitch, zm = z + BW / 2, edge = i === 0 || i === count - 1, zr = i === 0 ? z0 + RAIL / 2 : z1 - RAIL / 2;
    A.block('Gate board', '28x120', [0, -BT, z], [lw, 0, z + BW], { remark: 'one length over the whole leaf, round the edges' });
    for (const [a, c] of up) for (const s of [-1, 1]) fix((a + c) / 2 + s * ((c - a) / 2 - 22), edge ? z0 + (i ? z1 - z0 - 95 : 95) + s * 8 : zm + s * 30);
    for (const g of braces) {
      if (!edge) { const u = g.u0 + (zm - z0 - RAIL) / g.slope; for (const s of [-1, 1]) fix(u + s * 30, zm + s * 14); }
      else for (let u = g.u0 + 60 + (g.u0 === HANG ? STRAP - HANG : 0); u < g.u1 - 40; u += 400) fix(u, zr + 12);
    }
  }
}

/** Two strap hinges on the rails, bolted through board and frame. */
function strapHinges(A, { H, y }) {
  const b = A.b;
  for (const z of [CLEAR + 45, H - 45]) {
    b.hardware({ id: 'strapHinge', pos: A.p(STRAP / 2 - 5, y, z), n: A.d(0, -1, 0), as: A.d(1, 0, 0), hingeAxis: [0, 0, 1], pin: A.p(-PLAY / 2, y, z), size: [STRAP, 40, 5], label: 'strap hinge', explanation: 'on the top and bottom board, bolted through board and frame; hook bolt M16 through the post' });
    for (const u of [72, 290, 470]) b.bolt({ pos: A.p(u, y, z), dir: A.d(0, 1, 0), clamp: BT + FT, d: 10, label: 'strap hinge–leaf' });
    b.hole({ pos: A.p(-PLAY - 60, y, z), dir: A.d(0, 1, 0), d: 17, L: GP, label: 'hook bolt M16 × 180 through the post' });
  }
}

/** Lock post of a single leaf: stop lath behind it and a block that carries the closed leaf. */
function lockPost(b, { s, X, H }) {
  stopLath(b, { x: s * X, s: -s, y0: FT + 2, z0: CLEAR, z1: H });
  b.block({ name: 'Rest block', section: '45x95', min: [Math.min(s * X, s * (X - FT)), -25, CLEAR - 99], max: [Math.max(s * X, s * (X - FT)), 70, CLEAR - 4], as: undefined, remark: 'the closed leaf rests on it; bevel the top to the front' });
  for (const [yy, z] of [[0, CLEAR - 30], [45, CLEAR - 60]]) b.screw({ pos: [s * (X - FT), yy, z], dir: [s, 0, 0], through: FT, receive: GP, insertion: 70, type: 'structuralScrew6', label: 'rest block–lock post' });
}

/** Messages, sizes and steps. */
function gateSummary(b, { p, X, H, dg, two }) {
  b.message('info', 'Sag: a wide leaf always settles a little. Hang it with the lock side 10 mm high, adjust it with the hook bolts, and let the closed leaf rest on its block. In every bay the brace runs from the bottom at the hinge side to the top at the lock side, so it is pressed; the other way round it would only hang on its screws.');
  b.message('info', 'Turn the hook of the top hinge downwards, or fix a split pin: then nobody can lift the gate off, and animals cannot either.');
  b.message('info', 'Keep 80 mm clear of the ground for snow and gravel, and the swing level or falling away from the hinge post. Go below the frost line in clay or silt (Värmland ± 1 m). On a drive the gate may not open over the road: keep at least 6 m to the road, so a car can stand in front of it.');
  b.message('info', 'Permit in Sweden: a gate in an open, low fence (staket) usually needs no building permit (bygglov). On a private road with state funding you may not shut others out, and where the right of public access (allemansrätten) applies people must be able to pass on foot.', 'permit.info');
  b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
  b.size('front', [-X - GP, 0, 0], [-X - GP, 0, H], 'v', 'left', 0);
  b.size('front', [X + GP, 0, -dg], [X + GP, 0, 0], 'v', 'right', 0);
  b.step(`Dig both holes 400 mm wide and ${dg + 100} mm deep with 100 mm of gravel at the bottom. Set the posts plumb in concrete, exactly ${p.width} mm apart, and let the concrete harden for two weeks before the leaf hangs on them.`);
  b.step('Screw the frame together on a flat floor and check that both diagonals are equal. Fit the braces tight between rail and stile, then screw the boards on.');
  b.step('Bolt the strap hinges through board and frame, on the top and bottom rail. Drill the posts for the hook bolts with the leaf on blocks of 80 mm (lock side 10 mm higher).');
  b.step(two ? 'Hang both leaves, adjust them in line, fix the stop lath and the drop bolt with its tube in the ground, and then the latch.' : 'Hang the leaf, screw the stop lath and the rest block to the lock post and fix the latch.');
}

export const farmGate = {
  id: 'farmGate', name: 'Wide farm gate', sv: 'Grind till infart eller hage', category: 'Decks, fences & paths', outside: true,
  description: 'Wide gate for a drive or paddock: boards on a frame with braces in compression, on long strap hinges and posts 145 × 145 in concrete. One leaf up to 4.2 m or two leaves.',
  parameters: [
    number('width', 'Clear width between the posts', 2400, 6000, 3600, { step: 50, hint: 'car 3.0 m, tractor or fire engine 3.5–4 m' }),
    number('height', 'Height', 1000, 1400, 1200),
    { id: 'leaves', label: 'Leaves', group: 'Layout', type: 'choice', defaultValue: 'single', options: [{ value: 'single', label: 'single' }, { value: 'double', label: 'double' }] },
    { id: 'hingeSide', label: 'Hinges', group: 'Layout', type: 'choice', defaultValue: 'left', options: [{ value: 'left', label: 'left' }, { value: 'right', label: 'right' }], isVisible: (p) => p.leaves === 'single' && p.width <= 4200 },
    fixMatParameter('hotDipGalvanised'), finishParameter('none'),
  ],
  groups: () => GROUPS,
  build(p, b) {
    const X = p.width / 2, H = p.height, top = H + 60;
    let two = p.leaves === 'double';
    if (!two && p.width > 4200) { two = true; b.adjusted(`One leaf of ${p.width} mm hangs too heavily on its post (at most 4200 mm): made as a double gate.`); }
    const lw = two ? (p.width - 2 * PLAY - 20) / 2 : p.width - 2 * PLAY, y = -BT;
    const leaves = two ? [1, -1] : [p.hingeSide === 'left' ? 1 : -1];
    // a load of 40 kg at the end of the leaf and its own weight turn on the post; the top hinge pulls, the bottom one pushes
    const { mass } = leafLayout({ lw, H }), M = 400 * lw + mass * 9.81 * lw * 0.5, a = H - CLEAR - 90, T = (1.35 * mass * 9.81 * lw * 0.5 + 1.5 * 400 * lw) / a, Rd = boltsM10(3, 180) * 1000;
    let dg = digIn(H) + 200;
    const holds = (d) => (GROUND * 0.4 * (d / 1000) ** 2) / 6;                        // kNm of a round footing of 400 mm, earth at 100 kN/m²
    while (holds(dg) < (1.5 * M) / 1e6) dg += 50;
    for (const s of [-1, 1]) {
      b.newUnit();
      groundPost(b, { x: s * (X + GP / 2), y0: y, dg, top, size: '145x145', r: 200, name: two || s === -leaves[0] ? 'Hinge post' : 'Lock post', chamfer: { direction: [0, 1, 1], size: 50 }, remark: `${dg} mm in the ground; top bevelled, so water runs off` });
    }
    for (const s of leaves) {
      const A = axes(b, { o: [-s * (X - PLAY), 0, 0], u: [s, 0, 0], v: [0, 1, 0] }), active = s === leaves[0];
      b.newUnit();
      b.begin(two ? `Gate leaf (door, ${active ? 'with the latch' : 'with the drop bolt'})` : 'Gate leaf (door)', 'frame with braces, boards on the front');
      farmLeaf(A, { lw, H });
      strapHinges(A, { H, y });
      if (active) b.hardware({ id: 'gateLatch', pos: A.p(lw - 25, y, H - 60), n: [0, -1, 0], as: [1, 0, 0], size: [120, 40, 5], label: 'gate latch (handle)', explanation: two ? 'keeper on the other leaf' : 'keeper on the post' });
      else {
        b.hardware({ id: 'towerBolt', pos: A.p(lw - 48, FT, CLEAR + 130), n: [0, 1, 0], as: [0, 0, 1], size: [200, 35, 4], label: 'drop bolt (gate leaf)', explanation: 'into a tube in a small footing in the middle of the opening' });
        A.block('Stop lath', '28x70', [lw - 25, FT, CLEAR + 260], [lw + 45, FT + BT, H]);
        for (let z = CLEAR + 310; z <= H - 40; z += (H - CLEAR - 350) / 2) for (const u of [lw - 15, lw - 5]) if ((u === lw - 15) === (z < H - 200)) b.screw({ pos: A.p(u, FT + BT, z), dir: A.d(0, -1, 0), through: BT, receive: FT, insertion: 32, type: 'structuralScrew5', label: 'stop lath–gate leaf' });
      }
      b.end();
    }
    if (!two) lockPost(b, { s: leaves[0], X, H });
    postConcrete(b, 2, { dg, r: 200, size: '145x145' });
    b.bending({ name: 'Gate post (leaf with a load of 40 kg at its end)', L: H, t: GP, w: GP, P: M / H, kind: 'cantilever' });
    if (T > Rd) b.message('error', `The top hinge pulls with ${(T / 1000).toFixed(1)} kN, its three bolts hold ${(Rd / 1000).toFixed(1)} kN: choose two leaves or a higher gate.`, 'strength.hinge');
    b.infoLine('Leaf', `${two ? '2 × ' : ''}${Math.round(lw)} × ${H - CLEAR} mm, approx. ${Math.round(mass)} kg`);
    b.infoLine('Top hinge', `pulls with ${(T / 1000).toFixed(1)} kN (own weight and 40 kg at the end); the three bolts hold ${(Rd / 1000).toFixed(1)} kN`);
    b.infoLine('Footing', `Ø 400 × ${dg} mm: the earth holds ${holds(dg).toFixed(1)} kNm, the gate asks ${((1.5 * M) / 1e6).toFixed(1)} kNm`);
    b.infoLine('Outside dimension', `${p.width + 2 * GP} × ${top} mm`);
    gateSummary(b, { p, X, H, dg, two });
  },
};

export const designs = [gameFence, farmGate];
