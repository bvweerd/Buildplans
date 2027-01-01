// Two faults a carpenter meets and the 3D check does not: a screw that hardly bites in the part it holds, and a screw into the
// wall or the floor of the house that is drawn but not on the shopping list.
import test from 'node:test';
import assert from 'node:assert/strict';
import { designs, runDesign } from '../tools/lib.mjs';
import { inside } from '../configurator/js/core/geo.js';

const MIN_BITE = 6.5;                                       // mm in the last part, or what a thin sheet allows with the point inside it
/** Known and not solved yet. Take a design out when it is; never add one. */
const LOOSE = new Set(['workshopBuilding', 'guestHouse', 'tinyHouse', 'dogRun', 'chickenRun']);
const NOT_LISTED = new Set();

/**
 * Bought but not drawn as a hole, because no design draws these: the screws in the holes of a bracket (sheds and feed silo: on the wall,
 * two each), of a hinge (4 T-hinges, 4 each), and those that hold a loose sheet (one per 20 × 20 cm of the white top).
 */
const NOT_DRAWN = { shed: 8, wideShed: 8, windowShutters: 16, poultryTable: 15, feedSilo: 4 };
/** Every hole for such an article, also with a label that does not give the size first. */
const ANY_HOLE = /^(wall: |wall )?(structural |frame |lag )?screw\b|^frame bolt|^hole .*(wall |locking )?screw/;

const INTO_HOUSE = /^(wall: |wall )?(structural |frame |lag )?screw \d+ × \d+/;
const FIXINGS = /^(houseScrew\w*|houseBolt10|wallScrew\d+|frameScrew\d+|ledgerScrew\d*|newelScrew)$/;

/** Bite of a screw in the last part it reaches when that is too little; 0 when it holds, null when that is the part with its head. */
function bite(s, parts) {
  const at = (k) => s.pos.map((v, i) => v + s.dir[i] * k), end = s.L - 1.5;
  const last = parts.find((d) => inside(d, at(end), 0.3));
  if (!last) return null;
  let a = end;
  while (a > 0 && inside(last, at(a - 0.5), 0.3)) a -= 0.5;
  let c = end;
  while (c < a + 20 && inside(last, at(c + 0.5), 0.3)) c += 0.5;
  const g = s.L - a;
  return a < 1 ? null : g < Math.min(MIN_BITE, c - a - 7) ? g : 0;
}

test('every screw bites in the part it holds, and every wall screw is on the shopping list', () => {
  const loose = new Map(), concrete = new Map(), unlisted = new Map(), twice = new Map();
  for (const d of designs) {
    const { model: m } = runDesign(d, {});
    for (const s of m.fastening) if (s.kind === 'screw') { const g = bite(s, m.parts); if (g) loose.set(d.id, `${s.type} × ${s.L}: ${g.toFixed(1)} mm, ${s.label}`); }
    const drawn = m.holes.filter((h) => INTO_HOUSE.test(h.label ?? '')).length, inBrackets = 2 * (m.hardwareItems ?? []).filter((h) => h.base === 'wall').length,   // analysis/bracketScrews.js
      bought = m.other.filter((o) => FIXINGS.test(o.id)).reduce((n, o) => n + o.count, 0) - inBrackets;
    // one screw in the concrete in every anchor on a footing, and in every hole drawn for one
    const inConcrete = m.holes.filter((h) => /^concrete screw/.test(h.label ?? '')).length + (m.hardwareItems ?? []).filter((/** @type {any} */ h) => (/^(footingAnchor\d+|concreteScrew)$/.test(h.id) && !/ground screw/.test(h.explanation ?? '')) || h.base === 'concrete').length;
    const concreteBought = m.other.filter((o) => /^concreteScrew/.test(o.id)).reduce((n, o) => n + o.count, 0);
    if (inConcrete !== concreteBought) concrete.set(d.id, `${inConcrete} drawn, ${concreteBought} on the list`);
    const places = m.holes.filter((h) => ANY_HOLE.test(h.label ?? '')).length + (NOT_DRAWN[d.id] ?? 0);
    if (bought > places) twice.set(d.id, `${places} places, ${bought} on the list`);
    if (drawn > bought) unlisted.set(d.id, `${drawn} drawn, ${bought} on the list`);
  }
  const news = (found, known) => [...found].filter(([id]) => !known.has(id)).map((e) => e.join(': ')), solved = (found, known) => [...known].filter((id) => !found.has(id));
  assert.deepEqual(news(loose, LOOSE), [], 'screws that hardly hold');
  assert.deepEqual(news(unlisted, NOT_LISTED), [], 'wall screws missing from the shopping list');
  assert.deepEqual([...concrete], [], 'concrete screws: drawn and bought differ');
  assert.deepEqual([...twice], [], 'screws into the house that are on the shopping list twice');
  assert.deepEqual([...solved(loose, LOOSE), ...solved(unlisted, NOT_LISTED)], [], 'solved: take them out of the list');
});
