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

// The sheets with the part details: nothing left of the parts list reaches into it. Text widths are estimated a little
// narrower than Helvetica draws them (0.45 × size per character).
test('notes beside a part stay clear of the parts list, remarks have real numbers', () => {
  for (const d of designs) {
    if (only && !only.includes(d.id)) continue;
    const { r } = runDesign(d, {});
    for (const part of r.model.parts) assert.doesNotMatch(part.remark ?? '', /Infinity|NaN/, `${d.id}: remark of ${part.name}`);
    makeDrawings({ ...r, cat }, OUTPUT).forEach((svg, page) => {
      if (!svg.includes('>PARTS LIST<')) return;
      for (const [, x, y, size, anchor, s] of svg.matchAll(/<text x='([\d.-]+)' y='([\d.-]+)' font-size='([\d.]+)' text-anchor='(\w+)'[^>]*>([^<]*)/g)) {
        if (anchor !== 'start' || +x >= 268 || +y >= 236) continue;
        assert.ok(+x + s.length * +size * 0.45 <= 270, `${d.id}, sheet ${page + 1}: "${s}" runs into the parts list`);
      }
    });
  }
});

// A count at the start of a note is a whole number: identical pieces that carry different numbers of a thing get the total.
test('no drawing at the defaults prints a fractional count', () => {
  const wrong = [];
  for (const d of designs) {
    if (only && !only.includes(d.id)) continue;
    makeDrawings({ ...runDesign(d, {}).r, cat }, OUTPUT).forEach((svg, page) => {
      for (const [, s] of svg.matchAll(/<text[^>]*>(\d+[.,]\d+× [^<]*)/g)) wrong.push(`${d.id}, sheet ${page + 1}: ${s}`);
    });
  }
  assert.deepEqual(wrong, []);
});
