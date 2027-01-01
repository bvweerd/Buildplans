// Sleeping loft on the tie beams: boards, and a guard at its edge with an opening for the ladder.
import { distribution } from '../../../blocks/basis.js';

const DEEP = 2000, T = 28;

export function loft(c) {
  const { b, X, tF, ws, ts, zTop, yw, zU, trussX, xSp, ta, KV } = c, z0 = zTop + 145, z1 = z0 + T;
  const last = xSp.length - 1, ties = trussX.map(([a, e], i) => (i === 0 ? a + ts : i === last ? a : a + ts));       // left side of each tie
  // from the right gable to the truss nearest to 2 m
  let k = last; while (k > 1 && ties[last] - ties[k] < DEEP - 250) k--;
  const x0 = ties[k], x1 = X - tF - ts - 2, half = Math.min(yw - ws, yw - (145 + T) / ta) - 12;
  b.begin('Loft', 'boards on the tie beams; guard at the edge');
  for (const q of distribution(-half, half, 120, 4, 'full')) {
    b.block({ name: 'Loft board', section: '28x120', groups: ['deckingBoards'], rip: q.rip, ripCuts: q.rip ? 1 : 0, min: [x0, q.a0, z0], max: [x1, q.a1, z1], visible: 'upper' });
    const w = q.a1 - q.a0;
    for (let i = k; i <= last; i++) for (const f of w >= 70 ? [0.25, 0.75] : [0.5]) b.screw({ pos: [ties[i] + (i === k ? 30 : i === last ? 16 : 22), q.a0 + f * w, z0 - 45], dir: [0, 0, 1], through: 45, receive: T, insertion: 21, type: 'structuralScrew5', label: 'tie beam–loft board (from below, counterbored)' });
  }
  return { k, ties, x0, x1, half, z1, head: zU(0) - z1, KV };
}

/** Guard beside the ladder opening: a post between tie and rafter and two rails from the left rafter to it. */
export function guard(c, l) {
  const { b, ts, zTop, yw, zU, ta, xSp, KV } = c, xs = xSp[l.k], yp = 180, w = 70, P = (/** @type {number} */ y, /** @type {number} */ z) => [xs, y, z];
  b.part({ name: 'Loft post', section: '45x70', ...KV, poly: [P(yp, zTop + 20), P(yp + w, zTop + 20), P(yp + w, zU(yp + w)), P(yp, zU(yp))], n: [1, 0, 0], as: [0, 0, 1], length: zU(yp) - zTop - 20, remark: 'top cut along the underside of the rafter' });
  for (const [y, z] of [[yp + 20, zTop + 50], [yp + 50, zTop + 110]]) b.screw({ pos: [xs, y, z], dir: [1, 0, 0], through: ts, receive: ts, insertion: 38, type: 'structuralScrew5', label: 'loft post–tie beam' });
  for (const dx of [14, 31]) b.screw({ pos: [xs + dx, yp + w, zU(yp + w) - 35], dir: [0, -0.4, 0.9165], through: 40, receive: 90, insertion: 45, type: 'structuralScrew5', label: 'loft post–rafter (at an angle)' });
  for (const h of [90, 310]) {
    const z = l.z1 + h, at = (/** @type {number} */ q) => -(yw - (q - zTop) / ta) - 110, F = xs - T, in_ = (/** @type {number} */ q, /** @type {number} */ d) => [-(yw - (q - zTop) / ta) - d, q];
    b.part({ name: 'Loft rail', section: '28x120', groups: ['deckingBoards'], poly: [[F, at(z), z], [F, yp + w, z], [F, yp + w, z + 120], [F, at(z + 120), z + 120]], n: [1, 0, 0], as: [0, 1, 0], length: yp + w - at(z), remark: 'round the edges; left end along the roof' });
    for (const [y, zz] of [[yp + 20, z + 35], [yp + 50, z + 85], in_(z + 35, 35), in_(z + 85, 65)]) b.screw({ pos: [F, y, zz], dir: [1, 0, 0], through: T, receive: ts, insertion: 32, type: 'structuralScrew5', label: 'loft rail–post and rafter' });
  }
  b.end();
}
