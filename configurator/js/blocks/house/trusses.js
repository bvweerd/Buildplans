// Roof of the timber-framed buildings: trusses (two rafters + tie), gable rails, råspont with shingles, fascia and bargeboards.
import { bevelledSurface, clip, distribution } from '../basis.js';
import { bargeboard, dripEdge, roofArticles, roofBoarding, roofCovering, tailCut } from '../roof.js';
import { inside, norm } from '../../core/geo.js';
import { boltsM10, BRACKET, CP, GAMMA, STUD_END, TIE_SCREWS, tieForce, uplift } from '../../core/loads.js';
import { template } from '../../language.js';
import { WIND_QP } from '../parameters.js';
import { besideJoint, G_ROOF, lengths, RIDGE, spacing } from './common.js';

/** Building step when the wind asks for brackets on the studs (c.studAnchors). */
export const STUD_ANCHORS = 'Below every truss, screw the angle brackets in the corner of stud and rail as well, before the walls are closed.';

/** Fascia: thickness and height. */
const FASCIA = [22, 145];

/** Screw for the outside over a batten layer: deck screw up to 75 mm, structural screw above. */
const screwOut = (L) => (L <= 75 ? 'deckScrew' : 'structuralScrew5');

/** Hanger under the ridge that carries the tie halfway: between the rafters, beside the tie. */
function hanger(c, xs, xb) {
  const { b, ta, ts, zTop, zU, KV } = c, P = (y, z) => [xs, y, z], h = 47.5, out = xb > xs ? -1 : 1, x = xb > xs ? xs : xs + ts;
  b.part({ name: 'Hanger', section: '45x95', ...KV, poly: [P(-h, zTop), P(h, zTop), P(h, zU(h)), P(0, zU(0)), P(-h, zU(h))], n: [1, 0, 0], as: [0, 0, 1], length: zU(0) - zTop, remark: 'top cut to a point under both rafters; carries the middle of the tie' });
  for (const [y, z] of [[-25, 35], [25, 60], [-25, 85], [25, 110]]) b.screw({ pos: [x, y, zTop + z], dir: [-out, 0, 0], through: ts, receive: ts, insertion: 40, type: 'structuralScrew5', label: 'hanger–tie beam' });
  b.hardware({ id: 'nailPlate', pos: [x, 0, zU(0) - h * ta], n: [out, 0, 0], as: [0, 0, 1], size: [160, 95, 1.5], label: 'nail plate (hanger)', explanation: 'hanger to the rafters, under the plate of the ridge' });
}

/** Second filler rail in the overhang, as thick as the battens behind the cladding. */
function gapFiller(c, sx, s, zt) {
  const { b, X, yw, ca, sa, tP, gap, yE } = c, x = sx < 0 ? -X + tP : X - tP - gap, y0 = s * yw, y1 = s * yE, F = (y, z) => [x, y, z];
  b.part({ name: 'Bargeboard filler batten', section: '28x70', groups: ['batten'], poly: [F(y0, zt(y0) - 82 / ca), F(y1, zt(y1) - 82 / ca), F(y1, zt(y1) - 12 / ca), F(y0, zt(y0) - 12 / ca)], n: [1, 0, 0], as: norm([0, s * ca, -sa]), length: (yE - yw) / ca, remark: 'in the overhang, as thick as the battens behind the cladding' });
}

/**
 * Underside of a rafter from the end inwards (y > 0). `c.eaves`: the tail is cut to the height of the fascia (22 × 145, its top
 * under the boarding), level where the overhang is long enough, else tapered from the wall; so the fascia covers the whole end.
 */
function tail(c) {
  const { Y, zU, zR, yE } = c;
  c.zFascia = c.eaves ? zR(yE + FASCIA[0]) - FASCIA[1] : zU(yE);
  return tailCut({ yE, yW: Y, zU, zF: c.zFascia, least: 1 });
}

/**
 * Closes the eaves above the front and rear wall (`c.eaves`): blocks between the trusses on the top rail; the gap that stays
 * above them ventilates the roof and is covered with insect mesh.
 */
export function eavesBlocks(c) {
  const { b, ts, yw, zTop, zR, KV, trussX } = c, room = zR(yw) - zTop, h = [195, 170, 145].find((v) => v <= room - 20) ?? 120;
  let run = 0;
  for (const s of [-1, 1]) for (let i = 0; i + 1 < trussX.length; i++) {
    const x0 = trussX[i][1], x1 = trussX[i + 1][0], y = s * yw, yi = s * (yw - ts);
    b.block({ name: 'Eaves blocking', section: `45x${h}`, ...KV, min: [x0, Math.min(y, yi), zTop], max: [x1, Math.max(y, yi), zTop + h], remark: 'on the top rail between the trusses; the gap above it ventilates the roof' });
    for (const x of [x0 + 60, x1 - 60]) b.screw({ pos: [x, yi, zTop + 40], dir: [0, s * 0.42, -0.9075], through: 47, receive: 90, insertion: 32, type: 'structuralScrew5', label: 'eaves blocking–top rail (at an angle, from inside)' });
    b.cladding({ name: 'Insect mesh', poly: [[x0, y, zTop + h - 15], [x1, y, zTop + h - 15], [x1, y, zR(yw + 2) - 1], [x0, y, zR(yw + 2) - 1]], n: [0, s, 0], as: [1, 0, 0], t: 1, colour: '#8b8f92', kg: 0 });
    run += x1 - x0;
  }
  b.article('insectMesh', Math.ceil((run * (room - h + 40)) / 1e5) / 10, `over the gap of ${Math.round(room - h)} mm above the eaves blocking, stapled on`);
}

/**
 * Storm anchors: a bracket at both ends of every tie, on its free side and on the top rail, inside the eaves blocking; into a double
 * top rail the screws from above hold more. The next link are the studs: where the wind lifts more than their screws in end grain
 * hold, brackets on the stud under every truss. `anchors`: [x of the face of the tie, its direction].
 */
function stormAnchors(c, anchors) {
  const { p, b, Y, ov, yw, zTop, twin, xSp, nTop = 1 } = c, field = (xSp[1] - xSp[0]) / 1000, qp = WIND_QP[p.wind] ?? 0.55;
  // kN per end of a truss: suction on the roof, and under the overhang pressure from below as well
  const lift = (cp, run) => uplift({ qp, cp, area: (field * run) / 1000, g: G_ROOF }), U = lift(CP.roof, Y) + lift(CP.canopy, ov);
  const onRail = Math.max(BRACKET, nTop > 1 ? TIE_SCREWS : 0) * (twin ? 2 : 1);
  b.begin('Storm anchors', 'angle brackets: every truss on the top rails, front and rear');
  for (const [x, d] of anchors) for (const s of [-1, 1]) b.angleBracket({ c: [x, s * (yw - 70), zTop], nA: [0, 0, 1], nB: [d, 0, 0], explanation: 'storm anchor: truss on the top rail; anchor screws 5 × 35 in every hole' });
  const n = U > STUD_END ? Math.ceil(U / BRACKET) : 0, onStud = n ? n * BRACKET : STUD_END, foot = GAMMA.gFav * 0.35 * (p.wallHeight / 1000) * field;   // weight of the wall on the foot of a stud
  const loose = n ? studBrackets(c, n, U - foot > STUD_END) : 0;
  c.studAnchors = n;
  b.end();
  const holds = Math.min(onRail, onStud);
  b.infoLine('Storm anchors', `wind lifts each end of a truss with up to ${U.toFixed(1)} kN; truss on top rail holds ${onRail.toFixed(1)} kN, top rail on stud ${onStud.toFixed(1)} kN${n ? ' with angle brackets' : ''}`);
  if (loose) b.message('warning', template('Uplift: {n} truss ends stand over a wide opening, without a stud to anchor to; the wind lifts each with {U} kN. Let a structural engineer design the anchors at the ends of the header.', { n: loose, U: U.toFixed(1) }), 'wind.uplift');
  if (U > holds) b.message('warning', template('Uplift: the wind lifts each end of a truss with {U} kN, its storm anchor holds {holds} kN. Let a structural engineer choose stronger anchors from the truss down to the floor.', { U: U.toFixed(1), holds: holds.toFixed(1) }), 'wind.uplift');
}

/** n brackets under the top rail on the stud below every truss, and at its foot too (`low`, and always over a header).
 * Returns the number of truss ends that have no such stud: over a wide opening. The end trusses carry half and count on their screws. */
function studBrackets(c, n, low) {
  const { b, ts, ws, zV, zTop, nTop = 1, xSp, members } = c, zb = zTop - nTop * ts;
  let loose = 0;
  for (const [name, A] of [['front', c.YFront], ['rear', c.YBack]]) for (const x of xSp) {
    const studs = members.get(name).filter((m) => !m.h && Math.abs(m.z1 - zb) < 1 && m.z1 - m.z0 > 80), m = studs.sort((q, o) => Math.abs(q.u0 - x) - Math.abs(o.u0 - x))[0];
    const inner = x !== xSp[0] && x !== xSp.at(-1);
    if (!m || Math.abs(m.u0 - x) > 320) { if (inner) loose++; continue; }
    const at = (z, dz) => {
      const open = [[m.u1, 1], [m.u0, -1]].filter(([u, d]) => Math.abs(u + d * 70) < c.X && [8, 40, 68].every((k) => !b.parts.some((q) => inside(q, A.p(u + d * k, ws / 2, z + dz * 30), 0.5))));
      // room for a bracket on one side only: two, one behind the other
      const spots = open.length >= n ? open.slice(0, n).map((q) => [...q, ws / 2]) : open.length ? [26, ws - 26].slice(0, n).map((v) => [...open[0], v]) : [];
      if (inner && dz < 0 && spots.length < n) loose++;
      for (const [u, d, v] of spots) { b.angleBracket({ c: A.p(u, v, z), nA: [0, 0, dz], nB: A.d(d, 0, 0), explanation: 'storm anchor: stud on the rail or header; anchor screws 5 × 35 in every hole' }); }
    };
    at(zb, -1);
    const cripple = m.z0 > zV + 2 * ts;
    if (m.z1 - m.z0 > 160 && (low || cripple)) at(m.z0, 1);
  }
  return loose;
}

/** Trusses (two rafters + tie, nail plate on the ridge) and gable rails under the end trusses. */
export function trusses(c) {
  const { p, b, X, Y, ta, ca, sa, ov, tF, ts, ws, yw, zTop, nTop = 1, hS, zU, zR, zRidge, KV } = c;
  const xSp = spacing(-X + tF, X - tF, ts);
  // thrust (design value): 2 or 3 carriage bolts M10 per end; the first 8·d from the end of the tie
  const tension = tieForce({ q: c.qRafter, span: (2 * yw) / 1000, rise: (yw * ta) / 1000 });
  const dy2 = Math.min(185, Math.max(130, 85 / ta)), holds = (n) => boltsM10(n, dy2 - 80);   // steep roof: closer together, ≥ 2·d from the edge
  const nBolt = c.bolts ?? (tension > holds(2) && 290 * ta < 85 ? 3 : 2);
  // still too much: a tie on both sides of the rafters (the end trusses carry half the load and keep one)
  const twin = !!c.twinTies && tension > holds(nBolt);
  Object.assign(c, { xSp, tension, nBolt, twin, holds: holds(nBolt) * (twin ? 2 : 1) });
  const yE = Y + ov;                                           // end of the rafter (plumb cut)
  c.yE = yE; c.trussX = [];
  // the longest 8 mm screw that stays inside a single top rail bites 15 mm: there the head goes 25 mm into the tie
  const sink = nTop > 1 ? 0 : 25, anchors = [];
  const low = tail(c);
  for (const [i, xs] of xSp.entries()) {
    const end = i === 0 ? -1 : i === xSp.length - 1 ? 1 : 0;
    const xb = end === 1 ? xs - ts : xs + ts;                 // tie beside the rafter, inwards
    b.begin('Rafter', 'two rafters with a tie beam next to them (carriage bolts), nail plate at the ridge');
    for (const s of [-1, 1]) {
      const P = (y, z) => [xs, y, z];
      b.part({ name: 'Roof rafter', section: `45x${hS}`, ...KV, poly: [...low.map(([y, z]) => P(s * y, z)), P(0, zU(0)), P(0, zR(0)), P(s * yE, zR(yE))], n: [1, 0, 0], as: norm([0, -s * ca, sa]), length: yE / ca + hS * ta, angleA: p.roofPitch, angleB: 90 - p.roofPitch, remark: low.length > 1 ? 'both ends vertical in place; underside of the tail cut to the height of the fascia' : 'both ends perpendicular (vertical in place); rafter foot on the top plate' });
    }
    const ties = twin && !end ? [xb, xs - ts] : [xb];
    c.trussX.push([Math.min(xs, ...ties), Math.max(xs, ...ties) + ts]);
    for (const x of ties) anchors.push([x > xs ? x + ts : x, x > xs ? 1 : -1]);
    for (const x of ties) b.block({ name: 'Tie beam', section: '45x145', ...KV, min: [x, -yw, zTop], max: [x + ts, yw, zTop + 145] });
    if (c.hanger && !end) hanger(c, xs, xb);
    for (const s of [-1, 1]) {
      for (const dy of [80, dy2, 2 * dy2 - 80].slice(0, nBolt)) { const y = s * (yw - dy), zc = Math.min(zTop + 110, (zU(y) + zTop + 145) / 2 + 15); b.bolt({ pos: [end === 1 || ties.length > 1 ? xs - ts : xs, y, Math.max(zc, zU(y) + 30)], dir: [1, 0, 0], clamp: 45 + 45 * ties.length, d: 10, label: 'rafter–tie beam (carriage bolt)' }); }
      for (const x of ties) for (const dx of [12, 33]) b.screw({ pos: [x + dx, s * (yw - Math.min(ws / 2, 60)), zTop + 145 - sink], dir: [0, 0, -1], through: 145 - sink, receive: nTop * ts, insertion: sink ? 40 : 50, type: 'structuralScrew8', label: sink ? `tie beam–top rail (head ${sink} mm countersunk)` : 'tie beam–top rail' });
    }
    for (const sxp of [-1, 1]) b.hardware({ id: 'nailPlate', pos: [sxp < 0 ? xs : xs + ts, 0, (zU(0) + zR(0)) / 2], n: [sxp, 0, 0], as: [0, 1, 0], size: [160, 100, 1.5], label: 'nail plate (ridge)', explanation: 'rafters at the ridge, on both sides' });
    b.end();
  }
  stormAnchors(c, anchors);
  // gable rails under the end trusses (between the wall studs), for the cladding
  const facadeMembers = { left: [], right: [] };
  for (const [sx, xs, nm] of [[-1, xSp[0], 'left'], [1, xSp[xSp.length - 1], 'right']]) {
    // gable rails every ≤ 600, only where they get at least 120 high (at the eaves the rafter is right above)
    const yMax = yw - 120 / ta - 22.5, nG = Math.max(1, Math.ceil((2 * yMax) / 600));
    const yList = nG % 2 ? Array.from({ length: nG + 1 }, (_, i) => -yMax + (i * 2 * yMax) / nG).filter((y) => Math.abs(y) <= yMax + 1) : Array.from({ length: nG + 1 }, (_, i) => -yMax + (i * 2 * yMax) / nG);
    for (const yc of yList) {
      const y0 = yc - 22.5, y1 = yc + 22.5;
      let poly = [[y0, zTop], [y1, zTop], [y1, zRidge], [y0, zRidge]];
      poly = clip(poly, [ta, 1], zTop + yw * ta); poly = clip(poly, [-ta, 1], zTop + yw * ta);   // z ≤ zU(y)
      b.part({ name: 'Gable rail', section: `45x${ws}`, ...KV, poly: poly.map(([y, z]) => [xs + (sx < 0 ? 0 : ts), y, z]).map((q) => [sx < 0 ? xs : xs, q[1], q[2]]), n: [1, 0, 0], as: [0, 0, 1], length: Math.max(...poly.map((q) => q[1])) - zTop, remark: 'top angled under the rafter' });
      facadeMembers[nm].push({ u0: y0, u1: y1, z0: zTop, z1: Math.max(...poly.map((q) => q[1])) });
      // at an angle from outside, before the cladding: from below a second top rail or a header covers the heads.
      // beside the joint between side wall and front or rear wall: both screws in one of the two rails
      const joint = nTop > 1 && Math.abs(Math.abs(yc) - (yw - ws)) < 26, off = Math.sign(yc) * (Math.abs(yc) < yw - ws ? -8 : 8);
      for (const i of [0, 1]) b.screw({ pos: [xs + (sx < 0 ? 0 : ts), yc + (joint ? off : i ? 12 : -12), zTop + (joint ? 30 + 25 * i : 35)], dir: [-sx * 0.5, 0, -0.866], through: joint && i ? 63.5 : 40, receive: nTop * ts, insertion: 45, type: 'structuralScrew5', label: 'gable rail–top rail (at an angle, from outside)' });
      b.screw({ pos: [xs + 22.5, yc, zR(yc)], dir: [0, 0, -1], through: hS / ca, receive: 200, insertion: 60, type: 'structuralScrew8', label: 'rafter–gable rail (from above)' });
    }
  }
  Object.assign(c, { facadeMembers });
}

/** Roof: råspont, underlay + shingles, drip edge, fascia. The bargeboards come after the cladding of the gables. */
export function roof(c) {
  const { b, X, ca, sa, hS, zR, xSp, yE, PANEL } = c;
  const xD0 = -X - 30, xD1 = X + 30, Lsl = (yE + (c.eaves ? FASCIA[0] + 10 : 0)) / ca, xM = xSp.map((x) => x + 22.5);           // råspont along x; slope length ridge → end
  // `eaves`: the boarding and drip edge lap over the fascia, whole boards from the eaves up
  const rows = distribution(0, Lsl, 95, 0, 'full').map((q) => (c.eaves ? { ...q, a0: Lsl - q.a1, a1: Lsl - q.a0 } : q));
  for (const s of [-1, 1]) {
    const d = [0, s * ca, -sa], nD = [0, s * sa, ca];
    const Q = bevelledSurface([0, 0, zR(0)], d, nD);
    for (const [i, q] of rows.entries()) for (const run of lengths(xD0, xD1, xM, i)) roofBoarding(b, Q, { rows: [q], x0: run[0], x1: run[1], n: nD, part: { name: 'Roof boarding (råspont)', section: '20x95', ...PANEL, works: true, remark: 'tongue and groove' },
      attach: (um) => { for (const x of xM) if (x > run[0] - 1 && x < run[1] + 1) b.screw({ pos: Q(c.eaves ? Math.min(um, yE / ca - 25) : um, besideJoint(x, run), 20), dir: nD.map((v) => -v), through: 20, receive: hS, insertion: 40, type: 'deckScrew', label: 'tongue-and-groove boarding–rafter' }); } });
    roofCovering(b, Q, { kind: c.covering ?? 'shingles', s0: -30, s1: Lsl + 10, x0: xD0 - 10, x1: xD1 + 10, h: 20, n: nD });
    dripEdge(b, Q, { s0: 0, s1: Lsl, x0: xD0 - 10, x1: xD1 + 10, hTop: 25, flap: 50, edges: ['end', 'left', 'right'], dir: d });
    // fascia on the rafter ends
    const zb = c.zFascia, yb = s * yE;
    for (const run of lengths(-X, X, xM)) {
      b.block({ name: 'Fascia', section: '22x145', ...PANEL, min: [run[0], s < 0 ? yb - 22 : yb, zb], max: [run[1], s < 0 ? yb : yb + 22, zb + 145], remark: 'on the plumb rafter ends, between the bargeboards' });
      for (const x of xM) if (x > run[0] - 1 && x < run[1] + 1) for (const dz of [-30, 30]) b.screw({ pos: [besideJoint(x, run), s * (yE + 22), zb + 72.5 + dz], dir: [0, -s, 0], through: 22, receive: hS, insertion: 50, type: 'deckScrew', label: 'fascia–rafter' });
    }
  }
  const m2roof = (2 * Lsl * (xD1 - xD0)) / 1e6;
  roofArticles(b, c.covering ?? 'shingles', m2roof, xD1 - xD0);
}

/**
 * Bargeboards on the side gables, under the råspont overhang: over the gable cladding (so after facadeCladding), and in the overhang a
 * packing rail between bargeboard and end rafter.
 */
export function bargeboards(c) {
  const { p, b, X, Y, ca, sa, tP, gap = 0, zR, yE, PANEL } = c;
  for (const sx of [-1, 1]) for (const s of [-1, 1]) {
    const yA = s * (yE + 22), zt = (y) => zR(y);
    bargeboard(b, { x: sx < 0 ? -X - 22 : X, y0: 0, y1: yA, zTop: zt, h: 145 / ca, section: '22x145', extra: PANEL, length: (yE + 22) / ca, angleA: 90 - p.roofPitch, angleB: 90 - p.roofPitch, remark: 'mitred at the ridge with the other bargeboard; bottom plumb, flush with the fascia' });
    const xf = sx < 0 ? -X : X - 22, F = (y, z) => [xf, y, z], yf0 = s * (Y - tP), yf1 = s * yE;
    b.part({ name: 'Bargeboard filler rail', section: '22x95', ...PANEL, poly: [F(yf0, zt(yf0) - 95 / ca), F(yf1, zt(yf1) - 95 / ca), F(yf1, zt(yf1)), F(yf0, zt(yf0))], n: [1, 0, 0], as: norm([0, s * ca, -sa]), length: (yE - Y + tP) / ca, remark: 'in the roof overhang against the end rafter, as thick as the wall cladding' });
    if (gap) gapFiller(c, sx, s, zt);
    for (const f of [0.25, 0.75]) { const y = yf0 + f * (yf1 - yf0); b.screw({ pos: [sx * X, y, zt(y) - 47 / ca], dir: [-sx, 0, 0], through: 22 + gap, receive: 45, insertion: 30, type: screwOut(52 + gap), label: 'filler rail–end rafter' }); }
    let yS = []; for (let y = 300; y < yE - 60; y += 500) yS.push(y);
    // over a ventilated gap only where a batten lies: beside the ridge, on the gable rails and in the overhang
    if (gap) yS = [RIDGE, ...c.facadeMembers.left.map((r) => (r.u0 + r.u1) / 2).filter((y) => y > RIDGE + 60), (Y + yE) / 2];
    for (const y of yS) b.screw({ pos: [sx * (X + 22), s * y, zt(s * y) - 50 / ca], dir: [-sx, 0, 0], through: 22 + 22 + gap, receive: 45, insertion: 30, type: screwOut(74 + gap), label: 'bargeboard–end rafter (through gable/filler rail)' });
  }
}

