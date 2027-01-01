// Hanging heavy things on a wall: where the screws go (studs every 600 or plugs), and what each screw has to hold. A load in
// front of the wall pulls the top screws out (G · e / h) and pushes the bottom against the wall; its weight shears them all.
import { volume } from '../core/geo.js';

/**
 * What one fixing holds (N): `pull` out of the wall and `shear` along it.
 * Studs: wood screw 6 mm with ≥ 50 mm of thread in a C14 stud, EN 1995-1-1 8.7.2 with k_mod 0.6 and γ_M 1.3 (± 1850 N), shear
 * with 13 mm of plasterboard between (± 500 N). Masonry: frame plug 10 × 50 in brick or light concrete, cautious values.
 */
export const WALLS = {
  studs: { label: 'Stud wall (studs every 600 mm)', pull: 1800, shear: 500, every: 600, text: 'screw 6 mm, ≥ 50 mm in the stud' },
  masonry: { label: 'Masonry or concrete (plugs)', pull: 500, shear: 600, every: 400, text: 'screw 7 mm + plug 10 × 50' },
};
export const wallParameter = { id: 'wall', label: 'Wall', group: 'Construction', type: 'choice', defaultValue: 'studs', options: Object.entries(WALLS).map(([value, w]) => ({ value, label: w.label })) };

/**
 * Positions along a rail of length L (middle at 0), clear of the x values in `taken` (screws in the same timber).
 * Studs: exactly 600 apart, as many as fit; masonry: every ≤ 400. Returns { xs, short }: short = fewer than two studs.
 */
export function wallPositions(L, wall, { margin = 45, taken = [], clear = 14 } = {}) {
  const w = WALLS[wall], room = L - 2 * margin, free = (x) => taken.every((q) => Math.abs(q - x) >= clear);
  const n = Math.floor(room / w.every + 1e-6) + 1, short = wall === 'studs' && n < 2;
  if (wall === 'studs' && !short) {
    const row = (dx) => Array.from({ length: n }, (_, i) => dx + (i - (n - 1) / 2) * w.every), spare = (room - (n - 1) * w.every) / 2;
    for (let k = 0; k <= spare; k += 2) for (const dx of [k, -k]) if (row(dx).every(free)) return { xs: row(dx), short };
    return { xs: row(0), short };
  }
  const m = short ? 2 : Math.max(2, Math.ceil(room / w.every) + 1);
  const near = (x) => { for (let k = 0; k < 40; k += 2) for (const y of [x + k, x - k]) if (Math.abs(y) <= L / 2 - 20 && free(y)) return y; return x; };
  return { xs: Array.from({ length: m }, (_, i) => near(-room / 2 + (i * room) / (m - 1))), short };
}

/** Weight in kg of the timber and sheets made so far. */
export const ownWeight = (b) => b.parts.reduce((t, d) => t + volume(d) * 1e-9 * b.cat.density(d.group), 0);

/**
 * Checks the fixing: kg = everything that hangs, e = its centre in front of the wall, h = height between the top screws and
 * the bottom edge that presses on the wall, top/all = number of screws in the top row and in all rows. The screws go on the
 * shopping list, unless the design puts them there itself (bought: false).
 */
export function wallCheck(b, { kg, e, h, top, all, wall, short, bought = true }) {
  const w = WALLS[wall], G = 1.35 * kg * 9.81, pull = (G * e) / (h * top), shear = G / all;
  const share = Math.round(100 * (pull / w.pull + shear / w.shear));
  b.infoLine('Wall fixing', `${all} × ${w.text}; ± ${Math.round(kg)} kg: ${Math.round(pull)} N pull and ${Math.round(shear)} N shear per top screw = ${share} % of what it holds`);
  if (bought) b.article('houseScrew6', all, 'on the wall: as long as the timber + 50 mm in the stud or plug');
  if (share > 100) b.message('error', `Wall fixing: with ± ${Math.round(kg)} kg the top screws are loaded to ${share} % of what they hold. Hang less in it, make it wider (more studs) or choose a shallower one.`, 'strength.wall');
  if (short) b.message('info', 'Narrower than the stud spacing: only one stud is behind it. First screw a 45 × 95 across two studs (or plywood 15 mm over the wall) and hang it on that.');
  b.message('info', wall === 'studs' ? 'Find the studs with a stud finder or a thin nail and move the screw holes to them; plasterboard alone holds nothing.' : 'Test one plug first: crumbling plaster or hollow blocks need a longer plug or an injection anchor.');
}
