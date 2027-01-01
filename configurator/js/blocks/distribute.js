/**
 * Divides a0..a1 over n equally wide boards of at most w with gap g (all ripped if it does not fit).
 * @param {number} a0 @param {number} a1 @param {number} w @param {number} g
 * @returns {[number, number][]}
 */
export function equalBoards(a0, a1, w, g) {
  const n = Math.max(1, Math.ceil((a1 - a0 + g) / (w + g) - 1e-6)), b = (a1 - a0 - (n - 1) * g) / n;
  return Array.from({ length: n }, (_, i) => /** @type {[number, number]} */ ([a0 + i * (b + g), i < n - 1 ? a0 + i * (b + g) + b : a1]));   // the last one ends at a1 exactly
}

/** Ripped width when b is smaller than the shop size w, otherwise undefined. @param {number} b @param {number} w */
export const ripSize = (b, w) => (b < w - 0.01 ? b : undefined);

// Fills a face with whole boards with a fixed gap; the last board is ripped so the face is completely full. If that strip
// is < min, the last two boards are ripped equally. Returns [{ a0, a1, rip }] (rip = ripped width or undefined).
export function distributeBoards(a0, a1, w, gap, min = 25) {
  const S = a1 - a0;
  if (S <= w) return [{ a0, a1, rip: S < w - 0.01 ? S : undefined }];
  let n = Math.ceil((S + gap) / (w + gap) - 1e-6);
  let final = S - (n - 1) * (w + gap);
  let g = gap;
  if (final < min) {
    if (n === 2) {                                   // two boards: rip both equally, so the face is full
      const b2 = (S - gap) / 2;
      return [{ a0, a1: a0 + b2, rip: b2 < w - 0.01 ? b2 : undefined }, { a0: a1 - b2, a1, rip: b2 < w - 0.01 ? b2 : undefined }];
    }
    // rip the last two boards equally (gaps stay equal, no narrow strip)
    const b2 = (w + final) / 2, out = [];
    for (let i = 0; i < n; i++) { const a = a0 + i * (w + gap) - (i === n - 1 ? w - b2 : 0), b = i >= n - 2 ? b2 : w; out.push({ a0: a, a1: a + b, rip: b < w - 0.01 ? b : undefined }); }
    return out;
  }
  const out = [];
  let a = a0;
  for (let i = 0; i < n; i++) {
    const b = i === n - 1 ? Math.min(w, final) : w;
    out.push({ a0: a, a1: a + b, rip: b < w - 0.01 ? b : undefined });
    a += b + g;
  }
  return out;
}

/** Places of the screws across a board from a0 to a1 (mm): two from 70 mm wide, about a quarter from the edges, so it cannot cup; else one. */
export const screwsAcross = (/** @type {number} */ a0, /** @type {number} */ a1) => (a1 - a0 >= 70 ? [a0 + 0.24 * (a1 - a0), a1 - 0.24 * (a1 - a0)] : [(a0 + a1) / 2]);
