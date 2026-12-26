// Screen of horizontal slats between two posts (outdoor shower, outdoor kitchen): slats on upright battens, screwed from the
// back, and the battens screwed to the posts, so no screw shows on the side of the slats.
import { parseSize } from '../core/catalogue.js';

const S = 45;

/** Heights of slats w wide over [z0, z1]: first and last flush, gap as close to `gap` as possible. */
export function slatRows(z0, z1, w, gap) {
  const n = Math.max(2, Math.round((z1 - z0 + gap) / (w + gap))), g = Math.max(3, (z1 - z0 - n * w) / (n - 1)), k = g > 3 ? n : n - 1, gg = (z1 - z0 - k * w) / (k - 1);
  return { gap: gg, z: Array.from({ length: k }, (_, i) => z0 + i * (w + gg)) };
}

/**
 * Panel in axes A: u along the screen, v towards the side of the slats (0 = the face of the posts there), z up.
 * u: the clear distance between the posts; ends: extent of the slats; at most `max` between two battens.
 * Returns { gap, middle } (real gap, centres of the battens between the two at the posts).
 */
export function screenPanel(A, { name = 'Screen slat', size, u: [u0, u1], ends: [e0, e1], z: [z0, z1], gap = 10, max = 900, visible = 'front' }) {
  const b = A.b, { t, w } = parseSize(size), rows = slatRows(z0, z1, w, gap), n = Math.max(1, Math.ceil((u1 - u0 - S) / max));
  const us = Array.from({ length: n + 1 }, (_, i) => u0 + S / 2 + (i * (u1 - u0 - S)) / n), zTop = z1;
  b.begin('Screen panel', 'slats on upright battens, screwed from the back; assemble it flat on the ground');
  for (const u of us) A.block('Screen batten', '45x45', [u - S / 2, -S, z0], [u + S / 2, 0, zTop]);
  for (const z of rows.z) {
    A.block(name, size, [e0, 0, z], [e1, t, z + w], { visible });
    for (const u of us) for (const d of [-1, 1]) A.screw([u + d * 9, -S, z + w / 2 + (d * w) / 4], [0, 1, 0], { through: S, receive: t, insertion: 15, type: 'structuralScrew5', label: 'batten–slat (from the back)' });
  }
  b.end();
  const m = Math.max(3, Math.ceil((z1 - z0) / 450) + 1);
  for (const [u, d] of [[u0 + S, -1], [u1 - S, 1]]) for (let i = 0; i < m; i++) A.screw([u, -S / 2 + (i % 2 ? 8 : -8), z0 + 60 + (i * (z1 - z0 - 120)) / (m - 1)], [d, 0, 0], { through: S, receive: 95, insertion: 45, type: 'structuralScrew5', label: 'screen batten–post' });
  return { gap: rows.gap, middle: us.slice(1, -1) };
}
