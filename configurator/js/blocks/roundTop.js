// Round table top: boards along x, each drawn with its own piece of the circle, so the length in the parts list is the length to
// buy. Glued to a panel (indoors) or loose with gaps (outdoors); the circle is sawn when the boards are together.
import { parseSize } from '../core/catalogue.js';

/** Boards across the diameter: whole boards inside, the two outer ones at least `hMin` high so they reach the bearers. */
function strips(R, w, gap, hMin) {
  let best = null;
  for (let n = 1; n < 40; n++) {
    const h = (2 * R - n * w - (n + 1) * gap) / 2;
    if (h > w || h < 20) continue;
    if (!best || h > best.h) best = { n, h };
  }
  if (!best) best = { n: 1, h: R - w / 2 - gap };
  const inner = Array(best.n).fill(w), short = Math.max(0, hMin - best.h);
  // outer boards too narrow to reach the bearers: rip the middle boards instead, as few as possible but none below 75 mm
  if (short > 0) {
    let m = best.n % 2 ? 1 : 2;
    while (m + 2 <= best.n && w - (2 * short) / m < 75) m += 2;
    for (let i = 0; i < m; i++) inner[(best.n - m) / 2 + i] -= (2 * short) / m;
  }
  return [best.h + short, ...inner, best.h + short];
}

/**
 * Round top with radius R on height z (underside). reach = how far from the middle the
 * bearers can take a screw: the outer loose board is wide enough to get two there.
 * Returns { t, w, boards: [{ y0, y1, part }], half(y): half the chord at distance y }.
 */
export function roundTop(b, { R, z, section, glued, gap = 0, reach = R, name = 'Table top board' }) {
  const { t, w } = parseSize(section), wE = glued ? w - 6 : w, g = glued ? 0 : gap;
  const half = (/** @type {number} */ y) => Math.sqrt(Math.max(0, R * R - y * y));
  const widths = strips(R, wE, g, glued ? 45 : Math.min(wE, R - reach + 44));
  const boards = [];
  b.begin(glued ? 'Round glued top' : 'Round top', glued ? 'glue the boards, flatten the panel, then saw the circle' : 'saw the circle when the boards are fixed');
  let y = -R;
  for (const bw of widths) {
    const y0 = y, y1 = y + bw, a = (/** @type {number} */ q) => Math.asin(Math.max(-1, Math.min(1, q / R))), a0 = a(y0), a1 = a(y1);
    const m = Math.max(2, Math.ceil((a1 - a0) / 0.09)), arc = Array.from({ length: m + 1 }, (_, i) => a0 + ((a1 - a0) * i) / m);
    const right = arc.map((q) => [R * Math.cos(q), R * Math.sin(q), z]), left = arc.map((q) => [-R * Math.cos(q), R * Math.sin(q), z]).reverse();
    const poly = [...right, ...left].filter((q, i, l) => { const p = l[(i + 1) % l.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]) > 0.5; });
    const part = b.part({ name, section, poly, n: [0, 0, 1], as: [1, 0, 0], visible: 'upper', rip: Math.abs(bw - w) > 0.5 ? bw : undefined, ripCuts: glued ? 2 : 1, glued: glued || undefined, remark: 'one piece of the circle; buy it to the length in the list and saw the curve afterwards' });
    boards.push({ y0, y1, part });
    y = y1 + g;
  }
  if (glued) b.glue(widths.length - 1);
  b.end();
  return { t, w: wE, boards, half };
}
