// Strength, loads and permit limits against hand calculations.
// Sources (read 2026-12-22): Svenskt Trä, Design of timber structures vol. 2 (2022), tables 3.2, 9.1, 10.4 and section 3.3
// (kmod, kdef, bolts, kh); BFS 2024:6 (rinfo.boverket.se) chapter 3 sections 2 and 6, chapter 4 sections 28-39 (partial
// factors, snow, wind); Boverket, Handbok om snö- och vindlast ed. 2, figures 1:3d, A2:1a, A2:3a, A3b (drift, wind shape
// factors); Boverket PBL kunskapsbanken (permit-free outbuildings, Lag 2025:974).
import test from 'node:test';
import assert from 'node:assert/strict';
import { axialStrength, bendingStrength, creep, elasticity, shopGrade } from '../configurator/js/core/strength.js';
import { ballast, boltsM10, driftShape, footingSide, rafterLoad, snowShape, tieForce, uplift } from '../configurator/js/core/loads.js';
import { checkHinges } from '../configurator/js/analysis/stability.js';
import { GREENHOUSE_NORM, SNOW_ZONES, WIND_QP } from '../configurator/js/blocks/parameters.js';
import { designs, runDesign } from '../tools/lib.mjs';

const near = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol * Math.abs(b), `${a} ≠ ${b}`);
const design = (id, p = {}) => { const o = designs.find((x) => x.id === id); assert.ok(o, id); return runDesign(o, p).model; };
const errors = (m) => m.messages.filter((x) => x.type === 'error');

test('fm,d: grade, load duration, service class and size factor', () => {
  near(bendingStrength({ t: 150, w: 45, grade: 'C24', duration: 'medium' }), 24 * 0.8 / 1.3);                     // 14.8
  near(bendingStrength({ t: 200, w: 70, grade: 'C24', duration: 'medium', serviceClass: 3 }), 12);               // 24 × 0.65 / 1.3
  near(bendingStrength({ t: 28, w: 120, serviceClass: 3, outdoor: true }), 14 * 1.3 * 0.7 / 1.3);                 // kh capped at 1.3: 9.8
  near(bendingStrength({ t: 70, w: 45, serviceClass: 3, outdoor: true }), 14 * (150 / 70) ** 0.2 * 0.7 / 1.3);    // 8.8
  near(bendingStrength({ t: 22, w: 145, duration: 'long' }), 14 * 0.7);                                          // 9.8
  assert.ok(bendingStrength({ t: 45, w: 45, serviceClass: 3, duration: 'medium', outdoor: true }) < 12, 'C14 outdoors is below the old flat 12 N/mm²');
});

test('ft,d and fc,d of an arch lath (EN 338, C14): wind as the main action is instantaneous (Svenskt Trä part 2, table 2.1)', () => {
  const lath = { w: 45, grade: 'C14', serviceClass: 3 };
  near(axialStrength({ ...lath, duration: 'medium' }).tension, 7.2 * (150 / 45) ** 0.2 * 0.65 / 1.3);              // 4.6
  near(axialStrength({ ...lath, duration: 'instantaneous' }).tension, 7.2 * (150 / 45) ** 0.2 * 0.9 / 1.3);       // 6.3
  near(axialStrength({ ...lath, duration: 'medium' }).compression, 16 * 0.65 / 1.3);                               // 8.0
  near(bendingStrength({ t: 18, w: 45, serviceClass: 3, duration: 'instantaneous', outdoor: true }), 14 * 1.3 * 0.9 / 1.3);   // 12.6
});

test('polytunnel: the arch laths count as C14, both tunnels hold at the defaults', () => {
  for (const id of ['polytunnel', 'polytunnel-gothic']) {
    const m = design(id), arch = m.strength.find((s) => s.kind === 'arch');
    assert.ok(arch.fmd <= 14 * 1.3 * 0.9 / 1.3 && arch.sigma <= arch.fmd, `${id}: ${arch.sigma} / ${arch.fmd}`);
    assert.deepEqual(errors(m), []);
  }
});

test('round rod: I = π d⁴ / 64, W = π d³ / 32', () => {
  const r = design('towelLadder').strength.find((s) => String(s.name).startsWith('Rung')), P = 50;
  near(r.deflection, (P * r.L ** 3) / (48 * 7000 * (Math.PI * 27 ** 4) / 64));
  const rod = design('clothesRack').strength.find((s) => String(s.name).startsWith('Rod'));                       // ø33, 910 long, lasting load
  near(rod.deflection, (0.625 * 150 * 910 ** 3) / (48 * 7000 * (Math.PI * 33 ** 4) / 64) * creep('long', 1));
});

test('clothes rack: a wide one carries the rod in the middle, no width is too weak', () => {
  for (let width = 600; width <= 1600; width += 50) {
    const m = design('clothesRack', { width });
    assert.deepEqual(m.messages.filter((x) => x.type !== 'info').map((x) => String(x.text)), [], `${width}`);
    assert.equal(m.parts.some((d) => d.name === 'Rod hanger'), width > 1000, `${width}`);
  }
});

test('grade to expect in the shop', () => {
  assert.equal(shopGrade(95, 45, false), 'C24');
  assert.equal(shopGrade(95, 45, true), 'C14');
  assert.equal(shopGrade(145, 45, true), 'C24');
  assert.equal(shopGrade(22, 145, false), 'C14');
  assert.equal(creep('long', 1), 1.6);
  assert.equal(creep('short', 3), 1);
});

test('E by strength class (EN 338, E0,mean)', () => {
  assert.equal(elasticity({ t: 145, w: 45 }), 11000);
  assert.equal(elasticity({ t: 28, w: 145, outdoor: true }), 7000);
  assert.equal(elasticity({ t: 95, w: 45, outdoor: true }), 7000);              // preserved 45 × 95 is not sold as C24
  assert.equal(elasticity({ t: 95, w: 45, outdoor: true, grade: 'C24' }), 11000);
});

test('bending check: decking board by hand (C14)', () => {
  // seat of the folding table: 34 × 145, two boards, 1000 N halfway 655 mm: P L³ / 48 E I
  const r = design('foldingPicnicTable').strength.find((s) => String(s.name).startsWith('Seat board'));
  near(r.deflection, (1000 * 655 ** 3) / (48 * 7000 * (2 * 145 * 34 ** 3) / 12));
});

test('bending check: floor joist by hand', () => {
  // 45 × 145 C24, span 2.366 m, 2.4 kN/m² at 600: q = 1.44 kN/m; M = q L²/8 = 1.008 kNm, the app puts 0.625 q L in the
  // middle (deflection exact, moment × 1.25); σ = 1.5 · 1.25 · 1.008e6 / 157687 = 11.98 N/mm²
  const r = design('gardenHouse').strength.find((s) => String(s.name).startsWith('Floor joist'));
  near(r.sigma, 11.98);
  near(r.deflection, (5 * 1.44 * 2366 ** 4) / (384 * 11000 * (45 * 145 ** 3) / 12));
});

test('snow shape and drift', () => {
  assert.equal(snowShape(16), 0.8);
  assert.equal(snowShape(30), 0.8);
  near(snowShape(45), 0.4);
  assert.equal(snowShape(60), 0);
  near(driftShape({ b1: 10, b2: 1, h: 3, sk: 2.5 }), 11 / 6);     // 0.5 (b1 + b2) / h
  near(driftShape({ b1: 10, b2: 1, h: 3, sk: 5.5 }), 6 / 5.5);    // limit 2 h / sk
  assert.equal(driftShape({ b1: 30, b2: 5, h: 3, sk: 1 }), 4);
  assert.equal(driftShape({ b1: 2, b2: 1, h: 5, sk: 2 }), 0.8);
});

test('wind uplift, ballast and footing', () => {
  // canopy 5 m² per post, qp 0.55: (1.5 · 0.55 · 1.3 − 0.9 · 0.35) · 5 = 3.79 kN → 3.79 / 0.9 / 9.81 = 429 kg
  const U = uplift({ qp: 0.55, cp: 1.3, area: 5, g: 0.35 });
  near(U, 3.7875);
  assert.equal(ballast(U), 430);
  assert.equal(uplift({ qp: 0.4, cp: 0.6, area: 5, g: 1 }), 0);
  assert.equal(footingSide(9), 300);
  assert.equal(footingSide(9.1), 350);
});

test('peak velocity pressure by BFS 2024:6 4 kap. 38-39 stays under the choices', () => {
  const qp = (vb, z0, zmin, z = 4) => { const h = Math.max(z, zmin), l = Math.log(h / z0), kr = 0.19 * (z0 / 0.05) ** 0.07; return ((1 + 6 / l) * (kr * l) ** 2 * 0.5 * 1.25 * vb ** 2) / 1000; };
  assert.ok(qp(26, 0.3, 5) <= WIND_QP.garden);
  assert.ok(qp(26, 0.05, 2) <= WIND_QP.open);
  assert.ok(qp(25, 0.003, 1, 3) <= WIND_QP.coast);
  assert.ok(qp(27, 0.01, 1) <= WIND_QP.coast);
  assert.ok(qp(24, 0.3, 5) <= WIND_QP.sheltered * 1.04);
});

test('greenhouse factors for a shorter design life', () => {
  const gumbel = (n, v = 0.5) => (1 - v * (Math.sqrt(6) / Math.PI) * (Math.log(-Math.log(1 - 1 / n)) + 0.57722)) / (1 + 2.5923 * v);
  const cprob2 = (n) => (1 - 0.2 * Math.log(-Math.log(1 - 1 / n))) / (1 - 0.2 * Math.log(-Math.log(0.98)));
  near(GREENHOUSE_NORM.a15.s, gumbel(15)); near(GREENHOUSE_NORM.b5.s, gumbel(5));
  near(GREENHOUSE_NORM.a15.w, cprob2(15)); near(GREENHOUSE_NORM.b5.w, cprob2(5));
});

test('gable roof: thrust on the tie and its bolts', () => {
  // sk 2.5, 16°, 0.6 m: (1.5 · 0.8 · 2.5 + 1.2 · 0.35 / cos 16°) · 0.6 = 2.06 kN/m; span 2.456, rise 0.352 → 4.42 kN
  const q = rafterLoad({ sk: 2.5, pitch: 16, g: 0.35, spacing: 0.6 });
  near(q, 2.062);
  near(tieForce({ q, span: 2.456, rise: 0.352 }), 4.417);
  // M10 4.6 in C24, 45 + 45 mm: fh 25.8 N/mm², My 47 770 Nmm; mode c: 0.414 · 25.8 · 45 · 10 = 4.81 kN → · 0.8 / 1.3
  near(boltsM10(1), (0.414 * 0.082 * 0.9 * 350 * 45 * 10 * 0.8) / 1.3 / 1000);
  near(boltsM10(2), 2.96 * 2 ** 0.9 * (100 / 130) ** 0.25);
  assert.equal(errors(design('gardenHouse')).length, 0);
  assert.ok(errors(design('gardenHouse', { depth: 3600, roofPitch: 20, snow: '5.5' })).some((m) => String(m.text).startsWith('Thrust')));
});

test('every snow zone can be chosen, more snow never gives a lighter check', () => {
  assert.deepEqual(SNOW_ZONES.map((z) => +z.value), [0.7, 1.5, 2, 2.5, 3, 3.5, 4.5, 5.5]);
  for (const id of ['gardenHouse', 'shed', 'binStore', 'henHouse', 'carport', 'greenhouse']) {
    const use = (snow) => { const m = design(id, { snow }); return errors(m).length ? Infinity : Math.max(...m.strength.filter((s) => /snow/.test(String(s.name))).map((s) => s.P)); };
    assert.ok(use('5.5') > use('1.5'), id);
  }
});

test('uplift and permit are told', () => {
  assert.ok(design('carport').messages.some((m) => m.code === 'wind.uplift'));
  assert.ok(!design('gardenHouse').messages.some((m) => m.code === 'permit.plan'));
  assert.ok(design('carport', { length: 8000, depth: 4950 }).messages.some((m) => m.code === 'permit.plan'));
  assert.ok(design('carport', { length: 8000, depth: 4950, lShape: 'left', lWidth: 5000, lLength: 5000 }).messages.some((m) => m.code === 'permit.required'));
});

test('sagging: every hinged door is checked, also when its hinges are set outside the leaf', () => {
  for (const [id, p] of /** @type {[string, any][]} */ ([['interiorDoor', {}], ['exteriorDoor', {}], ['gardenHouse', {}], ['bookcase', { doors: true }]])) {
    const checks = design(id, p).hingeCheck;
    assert.ok(checks?.length, `${id}: no hinge check`);
    for (const c of checks) assert.ok(c.kg > 0 && c.a > 0 && c.wide > 0 && c.Rd > 0, `${id}: ${JSON.stringify(c)}`);
  }
  // interior door by hand: H = (1.35 · G · e + 1.5 · 400 N · width) / a
  const [d] = design('interiorDoor').hingeCheck;
  near(d.H, (1.35 * d.kg * 9.81 * d.e + 1.5 * 400 * d.wide) / d.a);
  // the same door with its hinges only 100 mm apart
  const low = design('litterBoxCabinet'), pins = low.hardwareItems.filter((h) => h.id === 'cupHinge'), top = Math.max(...pins.map((h) => h.pos[2]));
  assert.ok(!low.messages.some((m) => m.code === 'strength.hinge'));
  for (const h of pins) if (h.pos[2] < top) h.pos = [h.pos[0], h.pos[1], top - 100];
  checkHinges(low);
  assert.ok(low.messages.some((m) => m.code === 'strength.hinge'), 'hinges 100 mm apart: message');
});

test('loads per support: the support between two others carries a whole field', () => {
  const line = (m, name) => { const i = m.info.find((x) => x.label === name); assert.ok(i, name); return String(i.value); };
  const number = (text, re) => Number(re.exec(text)?.[1]);
  // garden house, 2 × 4 footings: 8 · 7.1 kN in total, 6 whole fields → 9.5 kN and a base plate of 350 mm
  const house = line(design('gardenHouse'), 'Footings');
  near(number(house, /± ([\d.]+) kN/), 9.5, 0.02); assert.match(house, /350 × 350/);
  // log store 1.8 m and up has a post between two fields: half as much again as the average
  const store = design('logStore', { length: 2400 });
  near(number(line(store, 'Uplift'), /pulls ([\d.]+) kN/), 0.9, 0.06);
  // greenhouse on the coast: the long walls carry the roof, not the gable studs
  const coast = design('greenhouse', { wind: 'coast' });
  assert.ok(coast.messages.some((x) => /^Uplift/.test(x.text)), 'more than 2 kN per anchor');
  assert.ok(number(line(coast, 'Footings'), /at least (\d+) kg/) > 200);
});

test('greenhouse tie: bolts M10 at least 80 mm from the end (EN 1995-1-1 table 8.4)', () => {
  const m = design('greenhouse'), bolts = m.fastening.filter((x) => String(x.label).startsWith('cross tie')), ys = bolts.filter((x) => x.d === 10).map((x) => x.pos[1]);
  assert.ok(ys.length); assert.ok(Math.min(...ys) >= 80, `${Math.min(...ys)} mm`);
});
