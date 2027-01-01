// Fixes a storage bench (benchBox.js) to its base: two screws from below through plinth rail and bottom into every post.
// Without them the bench lifts off its plinth when it is pushed or carried.
import { BOTTOM, PLINTH } from './benchBox.js';

/** A: axes of the bench (u along it, v from front to wall); parts: what benchBox made. */
export function benchFeet(A, parts) {
  const z0 = PLINTH + BOTTOM;
  for (const d of parts.filter((q) => /^(Front|Rear|Back) post$/.test(q.name))) {
    const pts = [...d.lower, ...d.upper], m = [0, 1].map((i) => (Math.min(...pts.map((p) => p[i])) + Math.max(...pts.map((p) => p[i]))) / 2);
    // the plinth is set back under the front: there the screws sit 5 mm behind the middle of the post
    const u = A.d(1, 0, 0), v = A.d(0, 1, 0), back = d.name === 'Front post' ? 5 : 0;
    for (const e of [-12, 12]) A.b.screw({ pos: [m[0] + e * u[0] + back * v[0], m[1] + e * u[1] + back * v[1], 0], dir: [0, 0, 1], through: z0, receive: 200, insertion: 43, type: 'structuralScrew5', label: 'plinth–post (from below)' });
  }
}
