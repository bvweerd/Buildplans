// Heavy low stand for barrels full of water or sand: decking on two beams that are bolted to pairs of legs on concrete slabs.
import { evenLaths } from './postBox.js';

/** Leg (square), beam 45 × 145 (thickness, height) and thickness of the deck. */
export const PW = 95, BT = 45, BH = 145, DT = 45;

/**
 * L × D: outside of the deck; H: its top; inset: setback of the beams behind the ends of the deck boards.
 * Returns { field (distance between the legs), gap (between the deck boards), zb (underside of the beams), nP (pairs of legs) }.
 * @param {any} b @param {{ L: number, D: number, H: number, inset?: number }} o
 */
export function barrelStand(b, { L, D, H, inset = 20 }) {
  const X = L / 2, zb = H - DT - BH, xe = X - 75 - PW / 2, nP = Math.max(2, Math.ceil((2 * xe) / 900) + 1);
  const field = (2 * xe) / (nP - 1), xc = Array.from({ length: nP }, (_, i) => -xe + i * field);
  for (const [i, xm] of xc.entries()) legs(b, { xm, D, H, inset, side: i === nP - 1 ? 1 : -1 });
  for (const s of [-1, 1]) {
    const y0 = s < 0 ? -D / 2 + inset : D / 2 - inset - BT;
    b.block({ name: 'Beam', section: '45x145', min: [-X, y0, zb], max: [X, y0 + BT, zb + BH], chamfer: { direction: [0, 0, -1], size: 30 }, remark: 'bolted to the legs' });
    for (const xm of xc) for (const [dx, dz] of [[-20, 42], [20, BH - 42]]) b.bolt({ pos: [xm + dx, s < 0 ? y0 : y0 + BT, zb + dz], dir: [0, -s, 0], clamp: BT + PW, d: 10, label: 'beam–leg' });
  }
  // deck: whole boards from front to rear with gaps, so the wood dries
  const { gap, u } = evenLaths(-X, X, 95, 10);
  b.begin('Deck', 'boards across the beams, two screws per crossing');
  for (const a of u) {
    b.block({ name: 'Deck board', section: '45x95', min: [a, -D / 2, H - DT], max: [a + 95, D / 2, H], remark: 'round over the edges' });
    for (const s of [-1, 1]) for (const dx of [24, 71]) b.screw({ pos: [a + dx, s * (D / 2 - inset - BT / 2), H], dir: [0, 0, -1], through: DT, receive: BH, insertion: 45, type: 'structuralScrew5', label: 'deck board–beam' });
  }
  b.end();
  return { field, gap, zb, nP };
}

/** Load per leg in kg and the side of the concrete slab under it, at 0.03 N/mm² on the ground; nP: pairs of legs. */
export function legLoad(kg, nP) {
  const perLeg = (kg * 1.1) / (2 * nP);
  return { perLeg, slab: Math.max(300, Math.ceil(Math.sqrt((perLeg * 9.81) / 0.03) / 100) * 100) };
}

/** The slabs under the legs: 300 mm, or as many of 400 mm as the load per leg asks for. */
export function legSlabs(b, { slab, nP }) {
  const why = 'under every leg, level on 100 mm of compacted gravel';
  if (slab <= 300) b.article('pavingSlab300', 2 * nP, why); else b.article('pavingSlab', 2 * nP * Math.ceil(slab / 400) ** 2, why);
}

/** Two legs with a cross rail bolted against their side, on concrete slabs. */
function legs(b, { xm, D, H, side, inset }) {
  const yL = D / 2 - inset - BT - PW, x0 = side > 0 ? xm + PW / 2 : xm - PW / 2 - BT, zr = 40;
  b.begin('Pair of legs', 'two legs with a cross rail, carriage bolts M10');
  for (const y0 of [-yL - PW, yL]) b.block({ name: 'Leg', section: '95x95', min: [xm - PW / 2, y0, 0], max: [xm + PW / 2, y0 + PW, H - DT], remark: 'under the deck boards, on a concrete slab' });
  b.block({ name: 'Cross rail', section: '45x95', min: [x0, -D / 2 + inset, zr], max: [x0 + BT, D / 2 - inset, zr + 95], chamfer: { direction: [0, 0, 1], size: 20 } });
  for (const s of [-1, 1]) for (const [dy, dz] of [[-20, 28], [20, 67]]) b.bolt({ pos: [side > 0 ? x0 + BT : x0, s * (yL + PW / 2) + dy, zr + dz], dir: [-side, 0, 0], clamp: BT + PW, d: 10, label: 'cross rail–leg' });
  b.end();
  for (const y of [-yL - PW / 2, yL + PW / 2]) b.cladding({ name: 'Concrete slab', poly: [[xm - 150, y - 150, -50], [xm + 150, y - 150, -50], [xm + 150, y + 150, -50], [xm - 150, y + 150, -50]], n: [0, 0, 1], as: [1, 0, 0], t: 50, colour: '#a9aaa6', kg: 0 });
}
