// A concealed hinge needs free wood: no ledge, rail or batten on the inside of the door where its cup, arm or plate comes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { designs, runDesign } from '../tools/lib.mjs';
import { add, inside, mul } from '../configurator/js/core/geo.js';

const HALF = 20, FREE = 4;                                  // half the height of the hinge (mm), and how far off the door we look

/** Cup hinges with a part of the door in the way, as "hinge at z: part". */
export function blockedHinges(m) {
  const wrong = [];
  for (const e of m.hardwareItems ?? []) {
    if (e.id !== 'cupHinge') continue;
    const cup = (m.holes ?? []).filter((h) => h.d === 35 && Math.hypot(h.pos[0] - e.pos[0], h.pos[1] - e.pos[1]) < 90 && Math.abs(h.pos[2] - e.pos[2]) < 30)[0];
    if (!cup) continue;
    const off = add(cup.pos, mul(cup.dir, -FREE)), points = [-HALF, -10, 0, 10, HALF].flatMap((z) => [-17, 0, 17].flatMap((u) => [[u, 0, z], [0, u, z]])).map((v) => add(off, v));
    const onto = add(e.pos, mul(e.n, -4));                    // the panel or post its plate is screwed on
    for (const d of m.parts) if (!inside(d, onto, 0) && points.some((q) => inside(d, q, -0.5)) && !inside(d, add(cup.pos, mul(cup.dir, 5)), 0)) wrong.push(`hinge at ${Math.round(cup.pos[2])}: ${d.name}`);
  }
  return wrong;
}

/** Still to be repaired, with the reason. */
const KNOWN = {};

test('every cup hinge has free wood on the door', () => {
  const found = {};
  for (const d of designs) {
    const r = runDesign(d, {}), w = r.model ? blockedHinges(r.model) : [];
    if (w.length) found[d.id] = w;
  }
  assert.deepEqual(Object.keys(found).filter((id) => !(id in KNOWN)), [], JSON.stringify(found));
});
