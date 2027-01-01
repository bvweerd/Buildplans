// Fibre cement board 8 mm as a lining that does not burn: the board per m² with the screws it needs.
const PER_M2 = 12, PACK = 100;

/** Orders m2 of board (with the offcuts) and the packs of stainless screws that go with it: every 300 mm, in holes 3 mm larger. */
export function cementBoard(b, m2, explanation) {
  b.article('cementBoard', m2, explanation);
  b.article('cementScrew', Math.ceil((m2 * PER_M2) / PACK), 'one every 300 mm in the timber behind the fibre cement board, in holes 3 mm larger');
}
