// Swivel castor Ø100 with brake (article castor100): one size of plate for every design. The plate is larger than a leg of
// 70 × 70 and its holes lie outside it, so a castor always goes under a flat board: a bolster under each pair of legs.

/** Height from the floor to the top of the plate; plate; distance between the holes (Ø9). */
export const CASTOR = 128, PLATE = [105, 85], HOLES = [80, 60];

/**
 * Castor under a flat part, with its four coach screws (or bolts in tapped holes in steel) on the shopping list.
 * @param {any} b @param {number} x @param {number} y
 * @param {{ under?: string, bolts?: boolean, across?: boolean }} [o] under: what it sits under, for the explanation; across: long side of the plate along y
 */
export function castor100(b, x, y, { under = 'under the bolster', bolts = false, across = false } = {}) {
  b.hardware({ id: 'castor100', pos: [x, y, CASTOR], n: [0, 0, -1], as: across ? [0, 1, 0] : [1, 0, 0], size: [...PLATE, 4], colour: '#8a8d91', label: 'swivel castor Ø100 with brake', explanation: `${under}, plate ${PLATE.join(' × ')} mm` });
  b.article(bolts ? 'castorBolt' : 'castorScrew', 4, 'four per castor');
}

/** Thickness of a bolster; a frame on bolsters starts at z0 = ON_BOLSTERS. */
const T = 45, B = 145;
export const ON_BOLSTERS = CASTOR + T;

/**
 * Bolsters across the ends, flat under each pair of legs (square, `leg` thick, centres at ±u, ±v), with a castor under every leg.
 * @param {any} b @param {{ X: number, Y: number, u: number, v: number, groups?: string[] }} o X, Y: half the size over the bolsters
 */
export function castorBolsters(b, { X, Y, u, v, groups = ['structural'] }) {
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? -X : X - B, xc = x0 + B / 2;
    b.begin('Bolster', 'flat under the legs, with two castors');
    b.block({ name: 'Bolster', section: '45x145', groups, min: [x0, -Y, CASTOR], max: [x0 + B, Y, CASTOR + T], remark: 'round over the edges' });
    // the heads lie countersunk under the plate, between its own screws; the points stay below and between the bolts of the low rails
    for (const d of [-1, 1]) for (const k of [-20, 20]) b.screw({ pos: [s * u, d * v + k, CASTOR], dir: [0, 0, 1], through: T, receive: 60, insertion: 55, type: 'structuralScrew6', label: 'bolster–leg (from below, countersunk)' });
    for (const d of [-1, 1]) castor100(b, xc, d * v);
    b.end();
  }
}
