// Rearward stability of a chair as a test house measures it (EN 1022, seating with a back): 600 N on the seat 175 mm in front of the
// back and, 300 mm above the seat (or at the top of a lower back), a horizontal push of 0.2857 · (1000 − seat height) N, at least 80 N.

/**
 * H: seat height; top: top of the back; yBack: front of the back at the seat; yLeg: rear of the rear leg on the floor (y to the rear).
 * @param {any} b
 * @param {{ H: number, top: number, yBack: number, yLeg: number }} o
 */
export function leaningBack(b, { H, top, yBack, yLeg }) {
  b.tilt({ name: 'leaning back (test load of EN 1022)', P: Math.max(80, 0.2857 * (1000 - H)), armLoad: Math.min(H + 300, top), armWeight: Math.max(1, yLeg - (yBack - 175)), extraKg: 600 / 9.81, need: 1, advice: 'Smaller back angle or lower back.' });
}
