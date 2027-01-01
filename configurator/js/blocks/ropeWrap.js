// Sisal rope wound round a square post, turn against turn, for cats to scratch: four faces in the picture, metres for the shopping list.
export const ROPE = 8;

/** Post with centre (x, y) and half width q, rope between za and zb. Returns the metres of rope. */
export function ropeWrap(/** @type {any} */ b, /** @type {{ x: number, y: number, q: number, za: number, zb: number }} */ { x, y, q, za, zb }) {
  const h = zb - za;
  for (const [n, as, w] of /** @type {[number[], number[], number][]} */ ([[[1, 0, 0], [0, 1, 0], q], [[-1, 0, 0], [0, 1, 0], q], [[0, 1, 0], [1, 0, 0], q + ROPE], [[0, -1, 0], [1, 0, 0], q + ROPE]])) {
    const pt = (/** @type {number} */ u, /** @type {number} */ z) => [x + n[0] * q + as[0] * u, y + n[1] * q + as[1] * u, z];
    b.cladding({ name: 'Sisal rope', poly: [pt(-w, za), pt(w, za), pt(w, zb), pt(-w, zb)], n, as: [0, 0, 1], t: ROPE, colour: '#a98d5b', kg: h * 0.0004 });
  }
  return ((h / ROPE) * (8 * q + Math.PI * ROPE)) / 1000;
}
