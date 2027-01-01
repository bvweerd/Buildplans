// Moving parts keep clear of what stands still, loose parts go through the opening they belong to, and what turns has lock nuts.
import test from 'node:test';
import assert from 'node:assert/strict';
import { designs, runDesign } from '../tools/lib.mjs';
import { RC, ROD, sizes } from '../configurator/js/designs/homestead/threshingMachine/sizes.js';

const only = process.env.ONLY?.split(','), mine = (id) => !only || only.includes(id);
const run = (id, params = {}) => runDesign(designs.find((d) => d.id === id), params).model;
const box = (d, i) => { const v = [...d.lower, ...d.upper].map((q) => q[i]); return [Math.min(...v), Math.max(...v)]; };
const named = (m, re) => m.parts.filter((d) => re.test(d.name));
const FREE = 8;                                            // mm between what turns and what stands still
const HEAD = 4, NUT = 8;                                   // round head and lock nut with washer of an M6 bolt

for (const grain of ['oats', 'spelt', 'both']) for (const clear of [380, 550]) if (mine('grainDehuller')) test(`grainDehuller ${grain} ${clear}: the rotor turns clear of plates and rubber`, () => {
  const m = run('grainDehuller', { grain, clear }), plate = box(named(m, /^Rear plate$/)[0], 1)[0], front = Math.max(...named(m, /^Front plate board$/).map((d) => box(d, 1)[1]));
  const rotor = named(m, /^Rotor /).filter((d) => box(d, 1)[1] <= plate && box(d, 0)[1] < 150);
  const bolts = m.fastening.filter((f) => f.kind === 'bolt' && /^rotor/.test(f.label) && Math.abs(f.pos[0]) < 150);
  assert.ok(rotor.length && bolts.length);
  const back = Math.max(...rotor.map((d) => box(d, 1)[1]), ...bolts.map((f) => f.pos[1] + Math.max(f.L, f.clamp + NUT)));
  const ahead = Math.min(...rotor.map((d) => box(d, 1)[0]), ...bolts.map((f) => f.pos[1] - HEAD));
  assert.ok(plate - back >= FREE, `${plate - back} mm to the rear plate`);
  assert.ok(ahead - front >= FREE, `${ahead - front} mm to the front plate`);
  const R = Math.max(...rotor.map((d) => box(d, 0)[1])), rubber = Math.min(...named(m, /^Ring side$/).map((d) => Math.min(...[...d.lower, ...d.upper].map((q) => Math.abs(q[0])).filter((x) => x > 150))));
  assert.ok(rubber - 5 - R >= FREE, `${rubber - 5 - R} mm to the rubber`);
  assert.ok(m.other.some((o) => o.id === 'countersunkBolt8'), 'motor bolts flush in the chamber');
});

/** The narrowest place between the door stops (or the posts) in front of the trays. */
function opening(m) {
  const at = named(m, /^(Door stop stile|Front door stop stile|Front post)$/).map((d) => box(d, 0));
  return [Math.max(...at.filter((q) => q[1] < 0).map((q) => q[1])), Math.min(...at.filter((q) => q[0] > 0).map((q) => q[0]))];
}
for (const [id, tray, widths] of [['solarDryer', /^Tray (rail|end)$/, [600, 700, 800, 900]]]) if (mine(id)) for (const width of widths) test(`${id} ${width}: the trays go through the door and lie on both runners`, () => {
  const m = run(id, { width }), [a, c] = opening(m), t = named(m, tray).map((d) => box(d, 0)), lo = Math.min(...t.map((q) => q[0])), hi = Math.max(...t.map((q) => q[1]));
  assert.ok(lo - a >= 5 && c - hi >= 5, `tray ${lo}..${hi}, opening ${a}..${c}`);
  const r = named(m, /^Tray runner$/).map((d) => box(d, 0)), left = Math.max(...r.filter((q) => q[1] < 0).map((q) => q[1])), right = Math.min(...r.filter((q) => q[0] > 0).map((q) => q[0]));
  // pushed against one side the other edge still lies on its runner
  assert.ok(left - lo >= 10 + (lo - a) && hi - right >= 10 + (c - hi), `tray ${lo}..${hi}, runners ${left}..${right}`);
});

for (const crop of ['grain', 'beans']) for (const wheels of [false, true]) if (mine('threshingMachine')) test(`threshingMachine ${crop}${wheels ? ' on wheels' : ''}: the bars of the concave slide in over the right end rail`, () => {
  const params = { crop, wheels }, design = designs.find((d) => d.id === 'threshingMachine'), m = run('threshingMachine', params);
  const s = sizes({ ...Object.fromEntries(design.parameters.map((q) => [q.id, q.defaultValue])), ...params }), rail = Math.max(...named(m, /^End rail$/).filter((d) => box(d, 0)[0] > 0).map((d) => box(d, 2)[1]));
  // every bar passes ≥ 5 mm above the rail, or below it
  for (const a of s.angles) { const z = s.za + RC * Math.sin(a); assert.ok(z - ROD >= rail + 5 || z + ROD <= rail - 95, `bar at ${z.toFixed(1)}, rail up to ${rail}`); }
});

test('a label that says lock nut is a bolt with a lock nut', () => {
  const wrong = [];
  for (const d of designs) {
    if (!mine(d.id)) continue;
    const m = runDesign(d, {}).model;
    if (m?.fastening.some((f) => f.kind === 'bolt' && /lock nut/.test(f.label) && f.nut !== 'nutLock')) wrong.push(d.id);
  }
  assert.deepEqual(wrong, []);
});
