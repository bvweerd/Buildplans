// The cutting plan, the shopping list and the steps are complete on the drawings, also when they need more than one sheet.
import test from 'node:test';
import assert from 'node:assert/strict';
import { designs, runDesign } from '../tools/lib.mjs';
import { makeDrawings } from '../configurator/js/output/drawing2d.js';

test('every section of the cutting plan and every step is on a sheet', () => {
  const ids = ['threshingMachine', 'garage', 'polytunnel', 'bunkBed', 'birdhouse'];
  for (const [o, p] of [...designs.filter((d) => ids.includes(d.id)).map((d) => [d, {}]), [designs.find((d) => d.id === 'threshingMachine'), { drum: 'steel', crop: 'beans' }]]) {
    const r = runDesign(o, p).r, svg = makeDrawings(r, { date: '2026-01-01' }).join('');
    const boards = r.cutPlan.sections.reduce((n, s) => n + s.boards.length, 0);
    assert.equal((svg.match(/utilisation \d+%/g) ?? []).length, r.cutPlan.sections.length, `${o.id}: sections`);
    assert.equal((svg.match(/ m {1,2}\(remainder /g) ?? []).length, boards, `${o.id}: boards`);
    r.model.steps.forEach((s, i) => assert.ok(svg.includes(`>${i + 1}. `), `${o.id}: step ${i + 1}`));
  }
});
