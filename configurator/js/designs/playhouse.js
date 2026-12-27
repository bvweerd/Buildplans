// Playhouse at ground level: framed walls with upright tongue-and-groove boards, gable roof on a ridge beam, low door and windows.
// No raised platform, so no fall height. The door closes against the studs with a finger gap; window openings are larger than
// 230 mm or closed with an unbreakable pane (head entrapment, EN 71-8 4.3.1, read in the 2011 edition).
import { axes, distribution } from '../blocks/basis.js';
import { framedDoor } from '../blocks/door.js';
import { gableRoof } from '../blocks/gableRoof.js';
import { finishParameter, number, screwType, snowParameter, WIND_QP } from '../blocks/parameters.js';
import { reportPermit } from '../blocks/permit.js';
import { FLOOR_BOARD as TB, raisedFloor } from '../blocks/raisedFloor.js';
import { roofArticles } from '../blocks/roof.js';
import { casingBoards, smallFrame, studs, uprightBoards } from '../blocks/smallWall.js';
import { rafterLoad } from '../core/loads.js';
import { norm, rad } from '../core/geo.js';

const S = 45, KV = { groups: ['structural'] }, PANEL = { groups: ['panel'] }, RH = 70, OV = 180, REB = 15, WIN = 400;

export default {
  id: 'playhouse', name: 'Playhouse', sv: 'Lekstuga', category: 'Garden & patio', outside: true,
  description: 'Playhouse on the ground with a wooden floor, a small door, windows and a gable roof. Framed walls with tongue-and-groove boards screwed from the inside.',
  parameters: [
    number('width', 'Width (outside of the walls)', 1550, 2400, 1900, { step: 50 }),
    number('depth', 'Depth (outside of the walls)', 1200, 2000, 1500, { step: 50 }),
    number('wallHeight', 'Wall height inside', 1150, 1500, 1300, { step: 10 }),
    { id: 'pitch', label: 'Roof pitch', group: 'Dimensions', type: 'number', unit: '°', min: 25, max: 45, step: 1, defaultValue: 35 },
    { id: 'windows', label: 'Windows', group: 'Dimensions', type: 'choice', defaultValue: 'pane', options: [{ value: 'pane', label: 'clear unbreakable sheet' }, { value: 'open', label: 'open' }] },
    snowParameter(),
    finishParameter('linseedPaint'),
  ],
  groups: () => ['structural', 'panel', 'planed', 'pressureTreated'],
  fixMat: () => 'hotDipGalvanised',
  build(p, b) {
    const X = p.width / 2 - TB, Y = p.depth / 2 - TB;                // outside of the frame
    const ta = Math.tan(rad(p.pitch)), ca = Math.cos(rad(p.pitch)), sa = Math.sin(rad(p.pitch));
    const zF = raisedFloor(b, { X, Y, joist: p.depth > 1800 ? 120 : 95, skidAt: (i, n) => i % 2 === 0 || i === n - 1 });
    const Zt = zF + p.wallHeight;
    const zU = (y) => Zt + (Y - Math.abs(y)) * ta, zT = (y) => zU(y) + RH / ca;   // underside and top of the rafters
    // the door opens outwards: its top (14 mm above the frame opening) stays 20 mm below the rafter ends at the eaves
    const dw = 600, dh = Math.floor(Math.min(1150, p.wallHeight - S - 70 - 45, p.wallHeight - (TB + OV) * ta - 34));
    const k = { b, p, X, Y, ta, ca, sa, zF, Zt, zU, zT, dw, dh };
    walls(k); door(k); roof(k); report(k);
  },
};

/** Clear sizes in the frame of the door and a window. */
const doorHole = (k) => ({ u0: -k.X + 160, u1: -k.X + 160 + k.dw, z0: k.zF, z1: k.zF + k.dh, door: true });
const windowHole = (k, uc) => { const z1 = k.zF + k.dh, z0 = z1 - WIN - 2 * REB; return { u0: uc - WIN / 2 - REB, u1: uc + WIN / 2 + REB, z0, z1 }; };
/** Hole in the boards: a rebate smaller than the frame for a window, larger for the door (it closes against the studs). */
const inBoards = (o) => (o.door ? { ...o, u0: o.u0 - 20, u1: o.u1 + 20, z1: o.z1 + 20 } : { ...o, u0: o.u0 + REB, u1: o.u1 - REB, z0: o.z0 + REB, z1: o.z1 - REB });

/** Front and rear wall with door and windows, gables between them with king post and sloping rails. */
function walls(k) {
  const { b, p, X, Y, zF, Zt, zU, zT } = k, size = '20x120', zb = 82, cls = p.windows === 'pane';
  // window in the middle of what is left beside the door casing, clear of the corner stud
  const d = doorHole(k), wF = windowHole(k, Math.min((d.u1 + 115 + X + TB) / 2, X - 335));
  k.openF = [d, wF];
  k.openB = [windowHole(k, 0)];
  const make = (name, A, open) => {
    b.begin(name, 'frame 45 × 45, boards screwed from the inside');
    smallFrame(A, { u0: -X, u1: X, z0: zF, z1: Zt, at: studs(-X, X, 600), openings: open, headerH: 70, floor: 115 });
    uprightBoards(A, { size, u0: -X - TB, u1: X + TB, z0: zb, top: () => zU(Y + TB) - 2, openings: open.map(inBoards) });
    for (const o of open) { casingBoards(A, inBoards(o), !!o.door); if (!o.door && cls) pane(k, A, o); }
    b.end();
  };
  make('Front wall', axes(b, { o: [0, -Y, 0], u: [1, 0, 0], v: [0, 1, 0] }), k.openF);
  make('Rear wall', axes(b, { o: [0, Y, 0], u: [-1, 0, 0], v: [0, -1, 0] }), k.openB);
  const yi = Y - S;
  for (const s of [1, -1]) {
    b.begin('Gable wall', 'frame between front and rear wall, king post under the ridge beam');
    const A = axes(b, { o: [s * X, 0, 0], u: [0, 1, 0], v: [-s, 0, 0] });
    smallFrame(A, { u0: -yi, u1: yi, z0: zF, z1: Zt, at: [-yi, -S / 2, yi - S], floor: 115 });
    // corner: end studs to the studs of front and rear wall
    for (const e of [1, -1]) for (let i = 0; i < 4; i++) b.screw({ pos: [s * (X - S / 2), e * (yi - S), zF + 130 + (i * (Zt - zF - 260)) / 3], dir: [0, e, 0], through: S, receive: S, insertion: 40, type: 'structuralScrew5', label: 'corner: gable wall–front/rear wall' });
    // king post on the top rail, under the ridge beam
    k.zr0 = zT(S / 2) - 145;
    A.block('King post', '45x45', [-S / 2, 0, Zt], [S / 2, S, k.zr0], KV);
    for (const dv of [-10, 10]) A.screw([dv, S / 2, Zt - S], [0, 0, 1], { through: S, receive: 200, insertion: 50, type: 'structuralScrew5', label: 'top rail–king post (from below)' });
    b.end();
  }
}

/** Boards of the gables: after the rafters, because they are also screwed to those. */
function gableBoards(k) {
  const { b, X, Y, zT } = k;
  for (const s of [1, -1]) {
    b.begin('Gable cladding', 'boards cut along the roof slope, screwed from the inside');
    uprightBoards(axes(b, { o: [s * X, 0, 0], u: [0, 1, 0], v: [-s, 0, 0] }), { size: '20x120', u0: -Y, u1: Y, z0: 82, top: (y) => zT(y) - 2, breaks: [0], under: RH / k.ca });
    b.end();
  }
}

/** Unbreakable pane against the inside of the boards, held by beads on the studs. */
function pane(k, A, o) {
  const { b } = k, t = 4, g = 3, P = (u, z) => A.p(u, 0, z), w = 27, tb = 15;
  b.cladding({ name: 'Clear sheet 4 mm', poly: [P(o.u0 + g, o.z0 + g), P(o.u1 - g, o.z0 + g), P(o.u1 - g, o.z1 - g), P(o.u0 + g, o.z1 - g)], n: A.d(0, 1, 0), as: A.d(1, 0, 0), t, colour: '#cfe4ee', kg: ((o.u1 - o.u0) * (o.z1 - o.z0) * t * 1.2) / 1e6, seeThrough: true });
  b.article('clearSheet4', Math.ceil(((o.u1 - o.u0) * (o.z1 - o.z0)) / 1e4) / 100, 'window pane; leave 3 mm room all round');
  const bead = (min, max) => A.block('Glazing bead', '15x27', min, max, { groups: ['planed'] });
  for (const [a, d] of [[o.u0, 1], [o.u1, -1]]) {
    bead([Math.min(a, a + d * tb), t, o.z0], [Math.max(a, a + d * tb), t + w, o.z1]);
    for (const f of [0.15, 0.85]) A.screw([a + d * tb, t + w / 2, o.z0 + f * (o.z1 - o.z0)], [-d, 0, 0], { through: tb, receive: S, insertion: 25, type: 'woodScrew', label: 'glazing bead–stud' });
  }
  for (const [a, d] of [[o.z0, 1], [o.z1, -1]]) {
    bead([o.u0 + tb, t, Math.min(a, a + d * tb)], [o.u1 - tb, t + w, Math.max(a, a + d * tb)]);
    for (const f of [0.15, 0.85]) A.screw([o.u0 + f * (o.u1 - o.u0), t + w / 2, a + d * tb], [0, 0, -d], { through: tb, receive: S, insertion: 25, type: 'woodScrew', label: 'glazing bead–stud' });
  }
}

/** Low door in the plane of the boards: closes against the studs, gaps that do not catch fingers. */
function door(k) {
  const { b, Y } = k, o = inBoards(k.openF[0]), A = axes(b, { o: [0, -Y, 0], u: [1, 0, 0], v: [0, 1, 0] });
  const u0 = o.u0 + 4, u1 = o.u1 - 12, z0 = o.z0 + 12, z1 = o.z1 - 6;
  b.begin('Door', 'boards with a frame and brace outside; no lock');
  const { yF } = framedDoor(A, { u0, u1, z0, z1, v: 0, size: '20x95', boards: distribution(u0, u1, 95, 3, 'equal').map((q) => [q.a0, q.a1]), hingeExplanation: 'door on the casing' });
  b.hardware({ id: 'pullHandle', pos: A.p(u1 - 47, yF, z0 + 520), n: A.d(0, -1, 0), as: A.d(0, 0, 1), size: [140, 30, 30], label: 'door handle', explanation: 'one outside and one inside', count: 2 });
  b.end();
}

/** Ridge beam on the king posts, pairs of rafters, blocking at the eaves, boarding with shingles. */
function roof(k) {
  const { b, p, X, Y, ca, sa, ta, Zt, zU, zT, zr0 } = k, yE = Y + TB + OV;
  b.begin('Roof frame', 'ridge beam on the king posts, rafters against it');
  b.block({ name: 'Ridge beam', section: '45x145', ...KV, min: [-X, -S / 2, zr0], max: [X, S / 2, zr0 + 145] });
  for (const s of [1, -1]) for (const dy of [-9, 9]) b.screw({ pos: [s * (X - 22.5), dy, zr0 + 145], dir: [0, 0, -1], through: 145, receive: 100, insertion: 70, type: 'structuralScrew8', label: 'ridge beam–king post' });
  const xs = studs(-X, X, 600);
  xs.forEach((x, i) => {
    for (const s of [1, -1]) {
      const y0 = s * S / 2, P = (y, z) => [x, y, z];
      b.part({ name: 'Roof rafter', section: `45x${RH}`, ...KV, poly: [P(s * yE, zU(yE)), P(y0, zU(y0)), P(y0, zT(y0)), P(s * yE, zT(yE))], n: [1, 0, 0], as: norm([0, -s * ca, sa]), length: (yE - S / 2) / ca + RH * ta, angleA: p.pitch, angleB: p.pitch, remark: 'both ends plumb' });
      // through the ridge beam into the rafter (staggered: the two sides cross) and down into the top rail
      const zc = (zU(y0) + zT(y0)) / 2 - 30 * ta;
      for (const e of [-1, 1]) b.screw({ pos: [x + 22.5 + e * 11, -s * S / 2, zc + (s > 0 ? 7 : -7)], dir: [0, s, 0], through: S, receive: 300, insertion: 60, type: 'structuralScrew6', label: 'ridge beam–rafter' });
      // wedge under the rafter, so it bears on the whole rail
      b.part({ name: 'Rafter wedge', section: '45x45', ...KV, rip: +(S * ta).toFixed(1), ripCuts: 1, poly: [P(s * (Y - S), Zt), P(s * Y, Zt), P(s * (Y - S), Zt + S * ta)], n: [1, 0, 0], as: [0, 1, 0], length: S, remark: 'saw diagonally from an offcut' });
      const yw = s * (Y - S / 2);
      b.screw({ pos: [x + 22.5, yw, zT(yw)], dir: [0, 0, -1], through: zT(yw) - Zt, receive: S, insertion: 40, type: 'structuralScrew6', label: 'rafter–top rail (from above)' });
    }
    if (i + 1 === xs.length) return;
    for (const s of [1, -1]) {
      const a = x + S, c = xs[i + 1];
      b.block({ name: 'Eaves blocking', section: '45x70', ...KV, min: [a, s > 0 ? Y - S : -Y, Zt], max: [c, s > 0 ? Y : -Y + S, Zt + 70], remark: 'between the rafters on the top rail; the slit above it is the ventilation' });
      for (const f of [0.2, 0.8]) b.screw({ pos: [a + f * (c - a), s * (Y - 22.5), Zt + 70], dir: [0, 0, -1], through: 70, receive: S, insertion: 38, type: 'structuralScrew5', label: 'blocking–top rail' });
    }
  });
  b.end();
  gableBoards(k);
  b.begin('Roof', 'tongue-and-groove boarding with underlay and shingles');
  const over = 150, xv = X + TB + over;
  // barge rafters under the overhang: they hang from the boarding and keep its ends straight
  for (const e of [1, -1]) for (const s of [1, -1]) {
    const x = e > 0 ? xv - S : -xv, P = (y, z) => [x, y, z];
    b.part({ name: 'Barge rafter', section: `45x${RH}`, ...KV, poly: [P(s * yE, zU(yE)), P(0, zU(0)), P(0, zT(0)), P(s * yE, zT(yE))], n: [1, 0, 0], as: norm([0, -s * ca, sa]), length: yE / ca + RH * ta, angleA: p.pitch, angleB: p.pitch, remark: 'under the ends of the roof boards; paint before mounting' });
  }
  const xr = [-xv, ...xs, xv - S], r = gableRoof(b, { pitch: p.pitch, H: yE, zr: zT(0), x0: -xv, x1: xv, section: '20x120', part: { name: 'Roof boarding (råspont)', ...PANEL, works: true, remark: 'tongue and groove, tongue upwards' }, cover: 'shingles',
    attach: (Q, down, sm, q) => {
      const w = q.a1 - q.a0;
      for (const x of xr) for (const e of w >= 70 ? [-w / 4, w / 4] : [0]) if (sm + e > 30 + S / 2 / ca && sm + e < yE / ca - 12) b.screw({ pos: Q(sm + e, x + 22.5, TB), dir: down, through: TB, receive: RH, insertion: 35, type: screwType(55, true), label: 'roof board–rafter' });
    } });
  roofArticles(b, 'shingles', r.m2);
  b.end();
  Object.assign(k, { xs, yE, over, m2: r.m2 });
  eavesMesh(k);
}

/**
 * Insect mesh over the slit above the blocking, after the roof boards. A child reaches it from both sides: the strip is folded
 * lengthwise, with the fold up, so that the cut edges and the staples all lie behind a lath. The lath is set lower than the slit
 * to leave the air a way under the roof boards.
 */
function eavesMesh(k) {
  const { b, xs, Y, ta, Zt, zT } = k, LH = 33, zs = Zt + 70, slit = zT(Y) - zs, drop = Math.ceil(21 * ta), zl = zs - drop;
  let run = 0;
  b.begin('Insect mesh', 'folded double, from the outside, after the roof boards');
  for (let i = 0; i + 1 < xs.length; i++) for (const s of [1, -1]) {
    const a = xs[i] + S, c = xs[i + 1];
    b.cladding({ name: 'Insect mesh', poly: [[a, s * Y, zl - 15], [c, s * Y, zl - 15], [c, s * Y, zs + slit - 1], [a, s * Y, zs + slit - 1]], n: [0, s, 0], as: [1, 0, 0], t: 1, colour: '#8b8f92', kg: 0 });
    b.block({ name: 'Mesh lath', section: '21x33', groups: ['planed'], min: [a + 1, s > 0 ? Y : -Y - 21, zl - LH], max: [c - 1, s > 0 ? Y + 21 : -Y, zl], remark: 'over the staples and the cut edges of the mesh; round the edges' });
    for (const x of [a + 40, (a + c) / 2, c - 40]) b.screw({ pos: [x, s * (Y + 21), zl - LH / 2], dir: [0, -s, 0], through: 21, receive: S, insertion: 25, type: 'woodScrew', label: 'mesh lath–blocking' });
    run += c - a;
  }
  b.article('insectMesh', Math.ceil((run * 2 * (slit + drop + LH)) / 1e5) / 10, `aluminium, folded double over the slit of ${Math.round(slit)} mm above the blocking`);
  b.end();
}

/** Strength, wind, sizes, information and steps. */
function report(k) {
  const { b, p, X, Y, zF, Zt, zT, yE, over, m2, xs, ca, openF } = k, sp = xs[1] - xs[0], L = 2 * X - S;
  const G = 0.3, q = rafterLoad({ sk: +p.snow, pitch: p.pitch, g: G, spacing: sp / 1000 });
  // design line load ÷ 1.5 = the characteristic load the strength check expects, as a point load in the middle (× 0.5·L)
  b.bending({ name: 'Rafter (snow)', L: (Y - S / 2) / ca, t: RH, w: S, P: (q / 1.5) * Y * 0.5, duration: 'snow' });
  b.bending({ name: 'Ridge beam (snow)', L, t: 145, w: S, P: ((q / 1.5) / sp) * 1000 * (Y / 1000) * L * 0.5, duration: 'snow' });
  b.bending({ name: 'Floor joist (adult of 100 kg)', L: 2 * Y - 2 * S, t: p.depth > 1800 ? 120 : 95, w: S, P: 1000 });
  const hR = zT(0) + 25, area = (2 * (X + over) * (hR - 70)) / 1e6, F = Math.round(WIND_QP.garden * 1000 * 1.1 * area * 0.8);
  // the two footings on the lifting side (± 60 kg each) work at twice the lever arm
  b.tilt({ name: 'wind on the long side (garden)', P: F, armLoad: hR * 0.52, armWeight: Y, extraKg: Math.round(m2 * 11) + 2 * 2 * 60, advice: 'Heavier footings or a deeper house.' });
  for (const s of [1, -1]) for (const e of [1, -1]) b.hardware({ id: 'postIron', pos: [s * (X - 45), e * (Y - 90), 80], n: [-s, 0, 0], as: [0, 0, 1], size: [160, 40, 8], colour: '#555', label: 'ground anchor', explanation: 'on the inside of the outer skids and the joist above, 4 anchor screws each; 340 mm in the concrete' });
  b.article('anchorBolt', 1, 'the ground anchors on skid and joist');
  b.article('concreteFooting', 4, 'one under each corner, with the ground anchor cast in');
  reportPermit(b, { m2: (4 * (X + TB) * (Y + TB)) / 1e6, ridge: hR });
  b.infoLine('Outside dimension (W × D × H)', `${Math.round(2 * (X + TB + over))} × ${Math.round(2 * yE)} × ${Math.round(hR)} mm`);
  b.infoLine('Inside (W × D)', `${2 * (X - S)} × ${2 * (Y - S)} mm`);
  b.infoLine('Height inside', `${Math.round(Zt - zF)} mm at the wall, ${Math.round(k.zr0 - zF)} mm under the ridge beam`);
  b.infoLine('Doorway (W × H)', `${k.dw} × ${k.dh} mm: an adult can get in on hands and knees`);
  b.message('info', 'Safety: no lock or bolt on the door, so nobody gets shut in. Gaps at the door are 4 mm at the hinges and 12 mm at the closing side; keep them so: gaps between 5 and 12 mm at a moving hinge pinch fingers.');
  b.message('info', 'Openings follow EN 71-8 (play at home): nothing between 89 and 230 mm wide where a head can get stuck. This drawing is not a certified product. Round all edges that children touch and check for splinters every spring.');
  b.message('info', 'The roof is not for climbing: keep benches, fences and boxes away from the walls. Floor height ± 185 mm; lay a step or flat stone in front of the door.');
  if (p.windows === 'open') b.message('info', 'Open windows: let the floor dry after rain, or add a hatch.');
  b.size('front', [-X - TB - over, 0, hR + 40], [X + TB + over, 0, hR + 40], 'h', 'upper', 0);
  b.size('front', [-X - TB, 0, 0], [X + TB, 0, 0], 'h', 'lower', 0);
  b.size('front', [openF[0].u0, -Y, zF], [openF[0].u1, -Y, zF], 'h', 'lower', 1);
  b.size('front', [-X - TB, -Y, zF], [-X - TB, -Y, zF + k.dh], 'v', 'left', 0);
  b.size('side', [0, -Y - TB, 0], [0, Y + TB, 0], 'h', 'lower', 0);
  b.size('side', [0, Y + TB, 0], [0, Y + TB, zT(Y)], 'v', 'right', 0);
  b.size('side', [0, Y + TB, 0], [0, Y + TB, hR], 'v', 'right', 1);
  b.text('side', [0, Y * 0.5, zT(Y * 0.5) + 120], `${p.pitch}°`);
  b.step('Level the ground, cast four footings with ground anchors and lay slabs or gravel under the skids. Screw joists and rim joists together, fix them on the skids and lay the floor.');
  b.step('Build the front and rear frame flat on the floor. Stand them up, screw the gable frames between them and check the diagonals.');
  b.step('Set the king posts and lay the ridge beam on them. Saw one pair of rafters, try it, and use it as a template for the others. Screw the blocking between the rafters.');
  b.step('Screw the boards on from the inside, starting in a corner, tongue and groove tight but 1 mm free when the wood is dry. Cut the boards of the gables along the rafters. Then fix the casings.');
  b.step('Lay the roof boarding from the eaves up; at the ridge one side runs over the other. Nail on underlay, drip edges and shingles, with ridge strips on top.');
  b.step('Close the slits under the roof from the outside with insect mesh. Fold in the ends of each strip, fold it lengthwise and push the fold up against the roof boards. Staple it to the blocking and screw the lath over the staples and the cut edges, so that a child cannot touch them.');
  if (p.windows === 'pane') b.step('Set the panes from the inside against the boards with 3 mm room all round and fix them with the beads.');
  b.step('Build the door flat, hang it with 4 mm at the hinges and 12 mm at the closing side, fit the handles and paint the outside.');
}
