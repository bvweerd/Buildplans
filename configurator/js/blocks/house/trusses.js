// Roof of the timber-framed buildings: trusses (two rafters + tie), gable rails, råspont with shingles, fascia and bargeboards.
import { bevelledSurface, clip, distribution } from '../basis.js';
import { bargeboard, dripEdge, roofArticles, roofBoarding, roofCovering } from '../roof.js';
import { norm } from '../../core/geo.js';
import { boltsM10, tieForce } from '../../core/loads.js';
import { besideJoint, lengths, RIDGE, spacing } from './common.js';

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
  const { Y, ta, zU, zR, yE } = c, full = [[yE, zU(yE)]];
  c.zFascia = c.eaves ? zR(yE + FASCIA[0]) - FASCIA[1] : zU(yE);
  if (c.zFascia < zU(yE) + 1) return full;
  const y = Math.max(Math.min(Y + 30, yE - 60), yE - (c.zFascia - zU(yE)) / ta);
  return [[yE, c.zFascia], [y, zU(y)]];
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

/** Trusses (two rafters + tie, nail plate on the ridge) and gable rails under the end trusses. */
export function trusses(c) {
  const { p, b, X, Y, ta, ca, sa, ov, tF, ts, ws, yw, zTop, nTop = 1, hS, zU, zR, zRidge, KV } = c;
  const xSp = spacing(-X + tF, X - tF, ts);
  // thrust (design value): 2 or 3 carriage bolts M10 per end; the first 8·d from the end of the tie
  const tension = tieForce({ q: c.qRafter, span: (2 * yw) / 1000, rise: (yw * ta) / 1000 });
  const dy2 = Math.min(185, Math.max(130, 85 / ta)), holds = (n) => boltsM10(n, dy2 - 80);   // steep roof: closer together, ≥ 2·d from the edge
  const nBolt = tension > holds(2) && 290 * ta < 85 ? 3 : 2;
  // still too much: a tie on both sides of the rafters (the end trusses carry half the load and keep one)
  const twin = !!c.twinTies && tension > holds(nBolt);
  Object.assign(c, { tension, nBolt, twin, holds: holds(nBolt) * (twin ? 2 : 1) });
  const yE = Y + ov;                                           // end of the rafter (plumb cut)
  c.yE = yE; c.trussX = [];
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
    for (const x of ties) b.block({ name: 'Tie beam', section: '45x145', ...KV, min: [x, -yw, zTop], max: [x + ts, yw, zTop + 145] });
    if (c.hanger && !end) hanger(c, xs, xb);
    for (const s of [-1, 1]) {
      for (const dy of [80, dy2, 2 * dy2 - 80].slice(0, nBolt)) { const y = s * (yw - dy), zc = Math.min(zTop + 110, (zU(y) + zTop + 145) / 2 + 15); b.bolt({ pos: [end === 1 || ties.length > 1 ? xs - ts : xs, y, Math.max(zc, zU(y) + 30)], dir: [1, 0, 0], clamp: 45 + 45 * ties.length, d: 10, label: 'rafter–tie beam (carriage bolt)' }); }
      for (const x of ties) for (const dx of [12, 33]) b.screw({ pos: [x + dx, s * (yw - ws / 2), zTop + 145], dir: [0, 0, -1], through: 145, receive: 45, insertion: 40, type: 'structuralScrew8', label: 'tie beam–top rail' });
    }
    for (const sxp of [-1, 1]) b.hardware({ id: 'nailPlate', pos: [sxp < 0 ? xs : xs + ts, 0, (zU(0) + zR(0)) / 2], n: [sxp, 0, 0], as: [0, 1, 0], size: [160, 100, 1.5], label: 'nail plate (ridge)', explanation: 'rafters at the ridge, on both sides' });
    b.end();
  }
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
      // beside the joint between side wall and front or rear wall: both screws in one of the two rails
      const joint = nTop > 1 && Math.abs(Math.abs(yc) - (yw - ws)) < 26, off = Math.sign(yc) * (Math.abs(yc) < yw - ws ? -8 : 8);
      for (const dy of [-12, 12]) b.screw({ pos: [xs + 22.5 + (joint ? dy : 0), yc + (joint ? off : dy), zTop - ts], dir: [0, 0, 1], through: ts, receive: 300, insertion: 60, type: 'structuralScrew6', label: 'top rail–gable rail (from below)' });
      b.screw({ pos: [xs + 22.5, yc, zR(yc)], dir: [0, 0, -1], through: hS / ca, receive: 200, insertion: 60, type: 'structuralScrew8', label: 'rafter–gable rail (from above)' });
    }
  }
  Object.assign(c, { xSp, facadeMembers });
}

/** Roof: råspont, underlay + shingles, drip edge, fascia; bargeboards with packing rail on the side gables. */
export function roof(c) {
  const { p, b, X, Y, ca, sa, tP, gap = 0, tF, hS, zU, zR, xSp, yE, PANEL } = c;
  const xD0 = -X - 30, xD1 = X + 30, Lsl = (yE + (c.eaves ? FASCIA[0] + 10 : 0)) / ca, xM = xSp.map((x) => x + 22.5);           // råspont along x; slope length ridge → end
  // `eaves`: the boarding and drip edge lap over the fascia, whole boards from the eaves up
  const rows = distribution(0, Lsl, 95, 0, 'full').map((q) => (c.eaves ? { ...q, a0: Lsl - q.a1, a1: Lsl - q.a0 } : q));
  for (const s of [-1, 1]) {
    const d = [0, s * ca, -sa], nD = [0, s * sa, ca];
    const Q = bevelledSurface([0, 0, zR(0)], d, nD);
    for (const [i, q] of rows.entries()) for (const run of lengths(xD0, xD1, xM, i)) roofBoarding(b, Q, { rows: [q], x0: run[0], x1: run[1], n: nD, part: { name: 'Roof boarding (råspont)', section: '20x95', ...PANEL, works: true, remark: 'tongue and groove' },
      attach: (um) => { for (const x of xM) if (x > run[0] - 1 && x < run[1] + 1) b.screw({ pos: Q(c.eaves ? Math.min(um, yE / ca - 25) : um, besideJoint(x, run), 20), dir: nD.map((v) => -v), through: 20, receive: hS, insertion: 40, type: 'deckScrew', label: 'tongue-and-groove boarding–rafter' }); } });
    roofCovering(b, Q, { kind: 'shingles', s0: -30, s1: Lsl + 10, x0: xD0 - 10, x1: xD1 + 10, h: 20, n: nD });
    dripEdge(b, Q, { s0: 0, s1: Lsl, x0: xD0 - 10, x1: xD1 + 10, hTop: 25, flap: 50, edges: ['end', 'left', 'right'], dir: d });
    // fascia on the rafter ends
    const zb = c.zFascia, yb = s * yE;
    for (const run of lengths(-X, X, xM)) {
      b.block({ name: 'Fascia', section: '22x145', ...PANEL, min: [run[0], s < 0 ? yb - 22 : yb, zb], max: [run[1], s < 0 ? yb : yb + 22, zb + 145], remark: 'on the plumb rafter ends, between the bargeboards' });
      for (const x of xM) if (x > run[0] - 1 && x < run[1] + 1) for (const dz of [-30, 30]) b.screw({ pos: [besideJoint(x, run), s * (yE + 22), zb + 72.5 + dz], dir: [0, -s, 0], through: 22, receive: hS, insertion: 50, type: 'deckScrew', label: 'fascia–rafter' });
    }
  }
  const m2roof = (2 * Lsl * (xD1 - xD0)) / 1e6;
  roofArticles(b, 'shingles', m2roof);
  // bargeboards on the side gables, under the råspont overhang: over the gable cladding, and in the overhang a packing rail between
  // bargeboard and end rafter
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

