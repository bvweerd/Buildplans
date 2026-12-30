// Steel: sections, weight, strength and cutting plan against hand calculations.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cat, designs, runDesign } from '../tools/lib.mjs';
import { Builder } from '../configurator/js/core/model.js';
import { E_STEEL, column, sway, tubeSection } from '../configurator/js/core/steel.js';
import { weight } from '../configurator/js/analysis/stability.js';
import { makeCutPlan, makeFinish, makePartsList, parseStock } from '../configurator/js/analysis/lists.js';

const near = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol * Math.abs(b), `${a} ≠ ${b}`);
const fresh = () => new Builder(cat, { groups: ['steelTube', 'steelFlat', 'steelRod', 'structural'], fixMat: 'galvanised' });

test('tube 40 × 40 × 2: area, second moment of area, section modulus', () => {
  const k = tubeSection('40x40x2');
  near(k.A, 304); near(k.I, (40 ** 4 - 36 ** 4) / 12); near(k.W, 3668);
});

test('a tube weighs only its wall, a round bar only its circle', () => {
  const b = fresh();
  b.block({ name: 'Tube', section: '40x40x2', min: [0, 0, 0], max: [1000, 40, 40] });
  near(weight(b), 304e-6 * 7850);                                        // 2.39 kg/m
  const c = fresh();
  c.block({ name: 'Bar', section: '12x12', min: [0, 0, 0], max: [1000, 12, 12] });
  near(weight(c), Math.PI * 0.006 ** 2 * 7850);                          // 0.89 kg/m
});

test('sway of a table frame with free feet: M = V·h, legs and beam bend', () => {
  const tube = tubeSection('40x40x2'), r = sway({ name: 'x', H: 400, h: 680, L: 1400, frames: 2, tube, fy: 235 }), EI = E_STEEL * tube.I;
  near(r.deflection, (100 * 680 ** 3) / (3 * EI) + ((68000 * 1400) / (6 * EI)) * 680);
  near(r.sigma, (1.5 * 0.83 * 68000) / tube.W);
});

test('steel is cut with a disc of 1.5 mm and gets paint, no sandpaper', () => {
  const b = fresh();
  for (let i = 0; i < 3; i++) b.block({ name: 'Tube', section: '40x40x2', min: [0, i * 100, 0], max: [990, i * 100 + 40, 40] });
  const plan = makeCutPlan(makePartsList(b.parts), cat);
  assert.deepEqual(plan.sections[0].purchase.map((x) => [x.length, x.count]), [[3000, 1]]);   // 3 × 990 + 2 cuts
  const lines = makeFinish(b.parts, cat, 'furnitureOil', 'blackPaint').lines.filter((l) => l.price > 0).map((l) => l.name);
  assert.ok(lines.some((n) => /primer/.test(n)) && !lines.some((n) => /[Ss]anding/.test(n)), lines.join());
});

test('own offcuts of tube keep their wall thickness', () => {
  assert.deepEqual(parseStock('40x40x2 1200, 800\n45x95: 600'), [{ size: '40x40x2', length: 1200 }, { size: '40x40x2', length: 800 }, { size: '45x95', length: 600 }]);
});

test('buckling: a column of slenderness 1.0 keeps 54 % (Eurocode 3, curve c), a short one everything', () => {
  const tube = tubeSection('50x50x3'), h = Math.PI * Math.sqrt(E_STEEL / 235) * Math.sqrt(tube.I / tube.A);
  near(column({ name: 'x', N: 1000, h, tube, fy: 235 }).chi, 0.54);
  assert.equal(column({ name: 'x', N: 1000, h: h * 0.15, tube, fy: 235 }).chi, 1);
});

test('welded designs: every one says that welding is needed, has welds, and a sales price only when it may be sold', () => {
  const welded = designs.filter((o) => o.welded);
  assert.ok(welded.length >= 26);
  for (const o of welded) {
    const r = runDesign(o, {}).r;
    assert.ok(r.model.welds.length, `${o.id}: no welds`);
    assert.ok(r.model.messages.some((m) => /able to weld/.test(m.text)), `${o.id}: no message`);
    assert.equal(!!r.sales.notForSale, !!o.preliminary, `${o.id}: sales price`);
  }
  assert.deepEqual(designs.filter((o) => !o.welded && runDesign(o, {}).r?.model.welds?.length).map((o) => o.id), []);
});
