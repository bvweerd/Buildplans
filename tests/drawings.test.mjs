// Part drawings: the texts beside a part (hardware, holes, screws, bolts) stay clear of each other. The output lists the
// designs where the screw or bolt text moves down for several kinds of holes. ONLY=id,id tests a few designs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cat, designs, runDesign } from '../tools/lib.mjs';
import { makeDrawings } from '../configurator/js/output/drawing2d.js';

const only = process.env.ONLY?.split(',');
const OUTPUT = { currency: { currency: 'SEK', rate: 11 }, date: '2026-01-01', idPrefix: 'v' };

test('texts about hardware, holes, screws and bolts of a part do not overlap', (t) => {
  const several = new Set();
  for (const d of designs) {
    if (only && !only.includes(d.id)) continue;
    makeDrawings({ ...runDesign(d, {}).r, cat }, OUTPUT).forEach((svg, page) => {
      const rows = [...svg.matchAll(/<text[^>]* x='([\d.-]+)' y='([\d.-]+)'[^>]*>([^<]*)/g)].map(([, x, y, s]) => ({ x: +x, y: +y, s })).filter((q) => /^\d+× |^holes Ø/.test(q.s));
      rows.forEach((a, i) => rows.slice(i + 1).forEach((c) => {
        if (Math.abs(a.x - c.x) > 0.01) return;
        assert.ok(Math.abs(a.y - c.y) >= 2.2, `${d.id}, sheet ${page + 1}: "${a.s}" over "${c.s}"`);
        if (/× hole/.test(a.s) && /× screw|^holes/.test(c.s) && c.y - a.y > 6.1) several.add(d.id);
      }));
    });
  }
  t.diagnostic(`screw or bolt text moved down: ${[...several].join(' ') || 'none'}`);
});
