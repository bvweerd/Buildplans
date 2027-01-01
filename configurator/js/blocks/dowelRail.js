// Piece between two others with glued dowels in both ends: rail between posts, slat or stile between rails.
import { dowelJoint } from './dowel.js';

/**
 * from/to: the block in axes A; along: the axis it runs in. Two dowels per end, side by side over the widest side of the section;
 * extra: more for the block (visible, remark). Returns the part.
 * @param {any} A
 * @param {{ name: string, size: string, from: number[], to: number[], along?: 'u' | 'v' | 'z', d?: number, L?: number, into?: number, label: string, extra?: Record<string, any> }} o
 */
export function dowelRail(A, { name, size, from, to, along = 'u', d = 8, L = 40, into = L / 2, label, extra = {} }) {
  const i = { u: 0, v: 1, z: 2 }[along], [j, k] = [0, 1, 2].filter((a) => a !== i).sort((a, c) => to[c] - from[c] - (to[a] - from[a]));
  const part = A.block(name, size, from, to, extra), w = to[j] - from[j], m = Math.min(22, w / 4);
  for (const s of [-1, 1]) {
    const at = (q) => { const p = [0, 0, 0]; p[i] = s < 0 ? from[i] : to[i]; p[j] = from[j] + q; p[k] = (from[k] + to[k]) / 2; return A.p(...p); };
    const dir = [0, 0, 0]; dir[i] = s;
    dowelJoint(A.b, { at: [at(m), at(w - m)], dir: A.d(...dir), d, L, into, seam: [at(3), at(w - 3)], label });
  }
  return part;
}
