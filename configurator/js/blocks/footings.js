// Concrete footings ø200 down to the frost line, with their foot, on the shopping list: as many bags as their size asks.
import { footing } from '../core/loads.js';

/** Frost-free depth we count with (m): the south of Sweden; further north it is more. */
export const FROST = 1.1;

/** The part of the building step that differs: a foot cast in one with the tube (c.footCast), or a tube on a slab. */
export const footingStep = (/** @type {{ footCast?: boolean }} */ c) => (c.footCast
  ? 'make them as wide as the foot in the info, set the form tubes level at height (equal diagonals) and cast foot and tube in one go: the foot holds the house down in a storm.'
  : 'lay a base plate under each footing (size in the info), set the form tubes level at height (equal diagonals) and fill them with concrete.');

/**
 * n footings that carry N and hold down U (kN, see `footing`); returns their size and the words for it. Further calls add to the same rows.
 * @param {any} b @param {number} n @param {{ N: number, U?: number, least?: number }} load
 */
export function footings(b, n, { N, U = 0, least = 300 }) {
  const f = footing({ N, U, least, depth: FROST });
  b.article('formTube200', Math.ceil(n * (FROST + 0.05) * 10) / 10, 'for footings 1.1 m deep; deeper where the frost goes deeper');
  b.article('concreteBag', n * f.bags, 'for the footings with their foot, 1.1 m deep; more where the frost goes deeper');
  if (!f.cast) b.article('pavingSlab', n, 'base plate under every footing');
  const size = `${f.side} × ${f.side} mm`;
  return { ...f, text: f.cast ? `a foot of at least ${size}, cast in one with the tube` : `base plate at least ${size}` };
}
