/**
 * a0..a1 verdelen over n even brede planken van max. w breed met spleet g (alle planken gerept als het niet past).
 * @param {number} a0 @param {number} a1 @param {number} w @param {number} g
 * @returns {[number, number][]}
 */
export function equalBoards(a0, a1, w, g) {
  const n = Math.max(1, Math.ceil((a1 - a0 + g) / (w + g) - 1e-6)), b = (a1 - a0 - (n - 1) * g) / n;
  return Array.from({ length: n }, (_, i) => /** @type {[number, number]} */ ([a0 + i * (b + g), a0 + i * (b + g) + b]));
}

/** Gerepte breedte als b smaller is dan de handelsmaat w, anders undefined. @param {number} b @param {number} w */
export const ripSize = (b, w) => (b < w - 0.01 ? b : undefined);

// Gedeelde hulpfunctie: een vlak vullen met planken.
// Volle planken met een vaste spleet; de laatste plank wordt in de lengte gerept
// zodat het vlak helemaal vol is. Is die reststrook < min, dan worden de laatste twee planken gelijk gerept.
// Geeft [{ a0, a1, rip }] terug (rip = gerepte breedte of undefined).
export function distributeBoards(a0, a1, w, gap, min = 25) {
  const S = a1 - a0;
  if (S <= w) return [{ a0, a1, rip: S < w - 0.01 ? S : undefined }];
  let n = Math.ceil((S + gap) / (w + gap) - 1e-6);
  let final = S - (n - 1) * (w + gap);
  let g = gap;
  if (final < min) {
    if (n === 2) {                                   // twee planken: beide even breed rippen, zodat het vlak vol is
      const b2 = (S - gap) / 2;
      return [{ a0, a1: a0 + b2, rip: b2 < w - 0.01 ? b2 : undefined }, { a0: a1 - b2, a1, rip: b2 < w - 0.01 ? b2 : undefined }];
    }
    // laatste twee planken gelijk rippen (spleten blijven gelijk, geen smal reepje)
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
