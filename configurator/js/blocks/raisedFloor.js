// Raised floor of a small building (dog house, playhouse): joists on treated skids with tongue-and-groove boards.
import { distribution } from './basis.js';
import { kskr } from './beam.js';
import { studs } from './smallWall.js';

/** Thickness of the floor boards. */
export const FLOOR_BOARD = 20;
const TB = FLOOR_BOARD, S = 45, KV = { groups: ['structural'] }, PANEL = { groups: ['panel'] }, TREATED = { groups: ['pressureTreated'] };

/**
 * Floor of 2X × 2Y around the origin. joist: height of the joists; skidAt(i, n): is there a skid under joist i of n;
 * insulated: EPS 50 mm on mesh between the joists. Returns the top of the floor.
 */
export function raisedFloor(b, { X, Y, joist = 70, insulated = false, skidEnd = 0, meshNote = 'under the joists, so mice and the dog cannot reach the insulation', skidAt = (i, n) => i === 0 || i === n - 1 || (n > 4 && i === Math.floor(n / 2)) }) {
  const z0 = 70, z1 = z0 + joist, zF = z1 + TB, J = { section: `45x${joist}`, ...KV };
  b.begin('Floor', 'joists on treated skids, tongue-and-groove floor');
  const xs = studs(-X, X, 480);
  for (const s of [1, -1]) b.block({ name: 'Rim joist', ...J, min: [-X, s > 0 ? Y - S : -Y, z0], max: [X, s > 0 ? Y : -Y + S, z1] });
  xs.forEach((x, i) => {
    b.block({ name: 'Floor joist', ...J, min: [x, -Y + S, z0], max: [x + S, Y - S, z1] });
    for (const s of [1, -1]) for (const dz of [-15, 15]) b.screw({ pos: [x + 22.5, s * Y, z0 + joist / 2 + dz], dir: [0, -s, 0], through: S, receive: 200, insertion: 55, type: 'structuralScrew5', label: 'rim joist–floor joist' });
    if (!skidAt(i, xs.length)) return;
    b.block({ name: 'Skid', section: '45x70', ...TREATED, min: [x, -Y, 0], max: [x + S, Y, z0], ...(skidEnd ? { chamfer: { direction: [0, 1, -1], size: skidEnd } } : {}), remark: 'treated for ground contact (NTR A); lay it on paving slabs or gravel' });
    for (const y of [-Y + S + 30, Y - S - 30]) b.screw({ pos: [x + 22.5, y, z1], dir: [0, 0, -1], through: joist, receive: 70, insertion: 50, type: kskr(joist + 50), label: 'floor joist–skid' });
  });
  for (const q of distribution(-Y, Y, 120, 0, 'full')) {
    b.block({ name: 'Floor board', section: '20x120', ...PANEL, works: true, rip: q.rip, ripCuts: q.rip ? 1 : 0, min: [-X, q.a0, z1], max: [X, q.a1, zF], remark: 'tongue and groove, planed side up; untreated' });
    for (const x of xs) for (const f of q.a1 - q.a0 >= 70 ? [0.27, 0.73] : [0.5]) b.screw({ pos: [x + 22.5, q.a0 + f * (q.a1 - q.a0), zF], dir: [0, 0, -1], through: TB, receive: 70, insertion: 35, type: 'deckScrew', label: 'floor board–joist' });
  }
  if (insulated) {
    let m2 = 0;
    for (let i = 0; i + 1 < xs.length; i++) {
      const x0 = xs[i] + S, x1 = xs[i + 1];
      m2 += ((x1 - x0) * (2 * Y - 2 * S)) / 1e6;
      b.cladding({ name: 'Insulation EPS 50 mm', poly: [[x0, -Y + S, z1 - 50], [x1, -Y + S, z1 - 50], [x1, Y - S, z1 - 50], [x0, Y - S, z1 - 50]], n: [0, 0, 1], as: [1, 0, 0], t: 50, colour: '#f4f4f0', kg: ((x1 - x0) * (2 * Y - 2 * S) * 50 * 20) / 1e9 });
    }
    b.article('eps50', Math.ceil(m2 * 11) / 10, 'between the floor joists, against the floor');
    b.article('mouseMesh', Math.ceil(4 * X * Y * 1.1 / 1e5) / 10, meshNote);
    b.article('meshStaples', 1, 'mesh to the underside of the joists');
  }
  b.end();
  return zF;
}
