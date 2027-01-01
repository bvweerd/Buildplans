// Head gate for goats and sheep: two uprights with a pair of rails above and below the neck, between the rails one fixed and one
// turning neck bar; a pin through the upper rails holds the turning bar. Milking stand, sheep handling pen.
import { roundShape } from './roundShape.js';

export const GATE = { up: 45, uw: 70, r: 28, rw: 70, gap: 430 };   // upright and bars 45 × 70; rails 28 × 70; between the rails

/**
 * The gate stands in the plane x0 … x0 + 45 (uprights and bars); the rails lie 28 mm on both sides of it.
 * yu: outside of the uprights (±); zu: their foot; z1: underside of the lower rail; neck: opening between the bars; top: top of the uprights;
 * gap: from the lower to the upper rail (underside to underside); aside: the fixed bar stands against its upright, so the turning bar gets
 * all the room to open. Belongs inside an assembly of the design.
 * Returns { z2, x1, y0 (fixed side of the opening), open (width under the upper rail with the bar open: the head has to pass there) }.
 * @param {any} b
 * @param {{ x0: number, yu: number, zu: number, z1: number, neck: number, top: number, gap?: number, aside?: boolean }} o
 */
export function headGate(b, { x0, yu, zu, z1, neck, top, gap = GATE.gap, aside = false }) {
  const { up: UP, uw: UW, r: R, rw: RW } = GATE, z2 = z1 + gap, x1 = x0 + UP;
  for (const s of [-1, 1]) b.block({ name: 'Gate upright', section: '45x70', min: [x0, Math.min(s * yu, s * (yu - UW)), zu], max: [x1, Math.max(s * yu, s * (yu - UW)), top], chamfer: { direction: [0, 0, 1], size: 15 } });
  for (const [z, name] of /** @type {[number, string][]} */ ([[z1, 'Lower gate rail'], [z2, 'Upper gate rail']])) for (const e of [-1, 1]) {
    const xa = e < 0 ? x0 - R : x1;
    b.block({ name, section: '28x70', min: [xa, -yu, z], max: [xa + R, yu, z + RW], remark: 'round over the edges' });
    for (const s of [-1, 1]) for (const [dy, dz] of e < 0 ? [[-18, 18], [18, 52]] : [[-18, 52], [18, 18]]) b.screw({ pos: [e < 0 ? xa : xa + R, s * (yu - UW / 2) + dy, z + dz], dir: [-e, 0, 0], through: R, receive: UP, insertion: 32, type: 'deckScrew', label: 'gate rail–upright' });
  }
  // neck opening in the middle, or beside the upright: the fixed bar on one side, the turning one on the other
  const y0 = aside ? 2 * UW - yu : -neck / 2, n = y0 + neck, zp = z1 + RW / 2, bar = (name, y, extra = {}) => b.block({ name, section: '45x70', min: [x0, y, z1 - 60], max: [x1, y + UW, z2 + RW + 60], remark: 'round over the edges well', ...extra });
  bar('Fixed neck bar', y0 - UW);
  for (const z of [z1, z2]) for (const e of [-1, 1]) for (const [dy, dz] of e < 0 ? [[-18, 18], [18, 52]] : [[-18, 52], [18, 18]]) b.screw({ pos: [e < 0 ? x0 - R : x1 + R, y0 - UW / 2 + dy, z + dz], dir: [-e, 0, 0], through: R, receive: UP, insertion: 32, type: 'deckScrew', label: 'gate rail–fixed bar' });
  bar('Turning neck bar', n);
  b.bolt({ pos: [x0 - R, n + UW / 2, zp], dir: [1, 0, 0], clamp: UP + 2 * R, d: 10, nut: 'nutLock', label: 'pivot of the neck bar (lock nut, not tight)' });
  b.hole({ pos: [x0 - R, n + UW / 2, z2 + RW / 2], dir: [1, 0, 0], d: 13, L: UP + 2 * R, label: 'pin that closes the gate' });
  roundShape(b, 'Gate pin', [x0 - R - 25, n + UW / 2, z2 + RW / 2], 0, 6, UP + 2 * R + 50, '#8d9296');
  b.article('stemPin', 1, 'through the upper gate rails and the turning bar; tie it to the gate with a cord');
  // it swings round the pivot until it touches the upright at the top
  return { z2, x1, y0, open: neck + ((yu - UW - n - UW) * (z2 - zp)) / (Math.min(top, z2 + RW + 60) - zp) };
}
