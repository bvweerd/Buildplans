// Eaves: over a wall no opening between two rafters stays larger than 20 mm without blocking or mesh (guard in CLAUDE.md). Measured
// with horizontal rays through the wall in the middle of a bay, not read from names of parts. Open sides (carport, porch) do not count:
// there is no wall under the beam.
import test from 'node:test';
import assert from 'node:assert/strict';
import { designs, runDesign } from '../tools/lib.mjs';
import { everyShapes, isWood } from '../configurator/js/core/model.js';
import { boundsOf, inside } from '../configurator/js/core/geo.js';

const only = process.env.ONLY?.split(','), LIMIT = 20;
/** Designs with a wall under the rafters: the measurement must find that wall, otherwise it proves nothing. */
const WALLED = ['playhouse', 'fieldShelter', 'machineShed', 'outhouse', 'saunaHouse', 'leanToShelter', 'garage', 'workshopBuilding', 'guestHouse', 'glazedVeranda', 'henHouse', 'shed', 'wideShed', 'gardenHouse', 'carport'];

/** Openings above the rails and beams that carry the rafters over a wall: [{ rail, gap }] per bay (first, middle and last). */
function openings(model) {
  const all = everyShapes(model).filter((d) => !d.hardware && d.lower).map((d) => ({ d, B: boundsOf(d) })), out = [];
  const rafters = all.filter(({ d }) => isWood(d) && /rafter|truss|joist/i.test(d.name) && !/barge|wedge|floor/i.test(d.name));
  for (const [ax, ay] of [[0, 1], [1, 0]]) {                                  // across and along the rafters
    const R = rafters.filter(({ B }) => B[ax][1] - B[ax][0] < 100 && B[ay][1] - B[ay][0] > 300);
    const at = [...new Map(R.map(({ B }) => [Math.round(B[ax][0]), B[ax]])).values()].sort((a, b) => a[0] - b[0]);
    const bays = at.slice(1).map((c, i) => [at[i][1], c[0]]).filter(([a, c]) => c - a > 60 && c - a < 1300), n = bays.length;
    for (const [a, c] of new Set([bays[0], bays[n >> 1], bays[n - 1]].filter(Boolean))) {
      const slice = (q) => { const x = a + (c - a) * q; return { x, list: all.filter(({ B }) => B[ax][0] <= x && B[ax][1] >= x) }; };
      const hit = ({ x, list }, y, z) => list.some(({ d, B }) => y >= B[ay][0] - 1 && y <= B[ay][1] + 1 && z >= B[2][0] - 1 && z <= B[2][1] + 1 && inside(d, ax ? [y, x, z] : [x, y, z]));
      const mid = slice(0.47), sides = [slice(0.2), mid, slice(0.8)];
      for (const { d, B } of mid.list) {
        if (!isWood(d) || B[ax][1] - B[ax][0] < c - a || B[ay][1] - B[ay][0] > 130 || B[2][1] - B[2][0] < 30) continue;
        const [y0, y1] = B[ay], ym = (y0 + y1) / 2, top = B[2][1], blocked = (s, z) => { for (let y = y0 - 60; y <= y1 + 60; y += 0.9) if (hit(s, y, z)) return true; return false; };
        if (!R.some(({ d: r, B: q }) => Math.abs(q[ax][1] - a) < 2 && [2, 20, 40, 60].some((h) => inside(r, ax ? [ym, a - 5, top + h] : [a - 5, ym, top + h], 0)))) continue;   // no rafter on it
        if (!sides.every((s) => [150, 400, 700].every((h) => blocked(s, B[2][0] - h)))) continue;      // no wall under it
        let free = 0, gap = 0;
        for (let z = top + 1; z < top + 300; z += 2) { free = blocked(mid, z) ? 0 : free + 2; if (free) gap = Math.max(gap, blocked(mid, z + 2) ? free : gap); }
        out.push({ rail: d.name, gap });
      }
    }
  }
  return out;
}

/** The defaults, then low and high roof, shallow and deep. */
function settings(d) {
  const end = (id, e) => { const q = d.parameters.find((x) => x.id === id); return q ? { [id]: q.type === 'number' ? [q.min, q.max][e] : q.options[e ? q.options.length - 1 : 0].value } : {}; };
  return [{}, ...[0, 1].flatMap((a) => [0, 1].map((s) => ({ ...end('roofPitch', a), ...end('pitch', a), ...end('depth', s) })))];
}

test('no open gap between the rafters above a wall', () => {
  const wrong = [];
  for (const d of designs) {
    if (only && !only.includes(d.id)) continue;
    for (const [i, p] of settings(d).entries()) {
      const { model } = runDesign(d, p).r, found = openings(model);
      if (!i && WALLED.includes(d.id)) assert.ok(found.length, `${d.id}: the measurement finds no wall under the rafters`);
      if (!i && !found.length) break;
      for (const e of found) if (e.gap > LIMIT) wrong.push(`${d.id} ${JSON.stringify(p)}: ${e.gap} mm open above ${e.rail}`);
    }
  }
  assert.deepEqual([...new Set(wrong)], []);
});
