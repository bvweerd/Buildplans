// Small bathing or rowing-boat jetty as a removable trestle jetty (bockbrygga): deck sections from a sill on two footings on the
// shore to trestles that stand on the bottom in shallow water, all lifted out before the ice forms.
// Deliberately no posts driven or set in the bottom: the bearing of a lake bed and the push of ice (hundreds of kN per metre)
// cannot be checked here. What the checks cover: people on the deck, the trestles against a sideways push, the soles on the
// bottom. What they do not cover: ice, open-water waves, current, a moored boat.
// Sources (read 2026-12-27): Svenskt Trä, "Bryggor" (NTR/A in fresh and Baltic water, NTR/M on the west coast); Länsstyrelsen,
// anmälan om vattenverksamhet (structures up to 3000 m² of bottom, 500 m² in a watercourse, not before the decision);
// strandskydd MB 7 kap (changes of 1 July 2025 for small lakes and streams).
// Axes: x = out from the shore (0 … L), y = across, z = up from the bottom under the outer end; water surface at z = depth.
import { fits } from '../../blocks/beam.js';
import { distributeBoards } from '../../blocks/distribute.js';
import { balance, carryInfo } from '../../blocks/moving.js';
import { fixMatParameter, number } from '../../blocks/parameters.js';
import { reportPreliminary } from '../../blocks/permit.js';
import { volume } from '../../core/geo.js';
import { bendingStrength } from '../../core/strength.js';
import { template } from '../../language.js';

const T = 45, P = 95, BT = 28, PLANK = 145, GROUPS = ['pressureTreated', 'deckingBoards'];
/** Load on the deck in N/mm²: 3.5 kN/m² (as a balcony, people close together) + 0.35 own weight. */
const Q = 3.85e-3, DENSITY = 600, STONE = 30;

/** Sizes that follow from the settings; the joists as high as the span of a section asks. */
function sizes(p) {
  const L = p.length, W = p.width, n = Math.ceil(L / 2400), Ls = L / n, half = W / 2;
  // two halves side by side, so that two people can lift each of them; ys: the joists of the half with y > 0
  const nS = Math.ceil((half - T) / 560) + 1, ys = Array.from({ length: nS }, (_, i) => T / 2 + (i * (half - T)) / (nS - 1)), s = ys[1] - ys[0], share = nS === 2 ? half / 2 : s;
  const jh = [145, 170, 195].find((h) => fits(h, T, Ls, Q * share, 1.5, { grade: 'C24', fmd: bendingStrength({ t: h, w: T, duration: 'medium', serviceClass: 3 }) })) ?? 195;
  const H = p.depth + p.freeboard, zs = H - BT - jh, bed = (x) => (p.depth * (1 - x / L));
  const xc = Array.from({ length: n }, (_, i) => (i + 1 < n ? (i + 1) * Ls : L - 95));
  const sole = Math.round(Math.max(W + 300, 1.2 * H) / 10) * 10;
  return { L, W, n, Ls, ys, s, share, jh, H, zs, bed, xc, sole, yL: W / 2 - 150, size: `45x${jh}` };
}

/** Bed of the lake and water surface: only to show how the jetty stands. */
function site(b, p, k) {
  const { L, W } = k, y0 = -W / 2 - 500, t = W + 1000, bank = p.depth * (1 + 600 / L);
  b.cladding({ name: 'Bottom and shore (existing)', poly: [[-600, y0, -120], [L + 400, y0, -120], [L + 400, y0, -5], [L, y0, -5], [-600, y0, bank - 5]], n: [0, 1, 0], as: [1, 0, 0], t, colour: '#9a8f74', kg: 0, seeThrough: 0.5 });
  b.cladding({ name: 'Water surface', poly: [[0, y0, p.depth], [L + 400, y0, p.depth], [L + 400, -y0, p.depth], [0, -y0, p.depth]], n: [0, 0, 1], as: [1, 0, 0], t: 2, colour: '#7fb2cc', kg: 0, seeThrough: 0.25 });
}

/** Sill on two footings on the shore: it holds the jetty against sliding and twisting. */
function shoreSill(b, p, k) {
  const { W, zs } = k, z0 = zs - P;
  b.begin('Shore sill', 'on two footings above the water; stays in place over winter');
  b.block({ name: 'Shore sill', section: '95x95', min: [0, -W / 2 - 50, z0], max: [P, W / 2 + 50, zs] });
  b.end();
  for (const y of [-W / 2 + 120, W / 2 - 120]) {
    const poly = Array.from({ length: 16 }, (_, i) => [P / 2 + 100 * Math.cos((i * Math.PI) / 8), y + 100 * Math.sin((i * Math.PI) / 8), p.depth - 250]);
    b.cladding({ name: 'Concrete footing', poly, n: [0, 0, 1], as: [1, 0, 0], t: z0 - p.depth + 250, colour: '#b9b6ae' });
    for (const [x, d] of /** @type {[number, number][]} */ ([[0, -1], [P, 1]])) {
      b.hardware({ id: 'footingAnchor65', pos: [x, y, z0 + 45], n: [d, 0, 0], as: [0, 0, 1], size: [90, 65, 2.5], label: 'anchor sill on footing', explanation: 'both sides of the sill: 4 anchor screws 5 × 35, 1 concrete screw 10 × 80 in the footing' });
      b.hole({ pos: [x, y, z0 + 45], dir: [-d, 0, 0], d: 5, L: 30, label: 'anchor screws 5 × 35' });
      b.article('concreteScrew', 1, 'angle anchors of the shore sill');
    }
  }
  b.article('concreteFooting', 2, 'footings for the shore sill, on firm ground above the water');
  b.article('anchorBolt', 1, 'anchor screws for the angle anchors and brackets');
}

/** Cross brace on the outer face of the legs, under the beam plank; only where the trestle is high enough. */
function brace(b, k, xc, zFoot) {
  const a = k.yL + P / 2, z0 = zFoot + 30, z1 = k.zs - PLANK - 10;
  let h = PLANK;
  for (let i = 0; i < 6; i++) h = PLANK * Math.hypot(1, (z1 - z0 - h) / (2 * a));
  if (z1 - z0 < h + 120) return false;
  const x = xc + P / 2, slope = (z1 - z0 - h) / (2 * a);
  b.part({ name: 'Trestle brace', section: '45x145', poly: [[x, -a, z0], [x, a, z1 - h], [x, a, z1], [x, -a, z0 + h]], n: [1, 0, 0], as: [0, 2 * a, z1 - z0 - h], length: Math.hypot(2 * a, z1 - z0 - h) + PLANK * slope, angleA: +((Math.atan(slope) * 180) / Math.PI).toFixed(1), angleB: +((Math.atan(slope) * 180) / Math.PI).toFixed(1), remark: 'ends cut plumb, flush with the outer faces of the legs' });
  for (const s of [-1, 1]) {
    const zm = z0 + h / 2 + (s > 0 ? z1 - z0 - h : 0) - s * (P / 2) * slope;
    for (const dz of [-30, 30]) b.screw({ pos: [x + T, s * k.yL + (dz > 0 ? 12 : -12), zm + dz], dir: [-1, 0, 0], through: T, receive: P, insertion: 70, type: 'structuralScrew5', label: 'brace–leg' });
  }
  return true;
}

/** Sole across the bottom with ballast stones, two legs and a double cross beam bolted through them. */
function trestle(b, p, k, i) {
  const xc = k.xc[i], { zs, yL, W, sole } = k, zb = k.bed(xc), zFoot = zb + T, hl = zs - zFoot, first = b.parts.length;
  b.begin(template('Trestle {n}', { n: i + 1 }), 'sole 45 × 195, two legs 95 × 95 and two beam planks 45 × 145 bolted through them');
  b.block({ name: 'Sole plank', section: '45x195', min: [xc - 97.5, -sole / 2, zb], max: [xc + 97.5, sole / 2, zFoot], visible: false, remark: 'flat on the bottom, weighted with stones' });
  for (const s of [-1, 1]) {
    b.block({ name: 'Trestle leg', section: '95x95', min: [xc - P / 2, s * yL - P / 2, zFoot], max: [xc + P / 2, s * yL + P / 2, zs], remark: 'measure the depth on site before you cut it' });
    for (const d of [-1, 1]) b.angleBracket({ c: [xc, s * yL + (d * P) / 2, zFoot], nA: [0, 0, 1], nB: [0, d, 0], explanation: 'leg on the sole, on both sides; anchor screws 5 × 35' });
    for (const d of [-1, 1]) b.hole({ pos: [xc, s * yL + d * (P / 2 + 25), zFoot], dir: [0, 0, -1], d: 5, L: 30, label: 'anchor screws 5 × 35' });
  }
  for (const x0 of [xc - P / 2 - T, xc + P / 2]) b.block({ name: 'Beam plank', section: '45x145', min: [x0, -W / 2, zs - PLANK], max: [x0 + T, W / 2, zs] });
  for (const s of [-1, 1]) for (const z of [zs - 45, zs - 105]) b.bolt({ pos: [xc - P / 2 - T, s * yL, z], dir: [1, 0, 0], clamp: P + 2 * T, d: 10, label: 'beam plank–leg–beam plank' });
  const braced = brace(b, k, xc, zFoot);
  b.end();
  for (const s of [-1, 1]) b.cladding({ name: 'Ballast stones', poly: [[xc - 95, s * sole / 2, zFoot], [xc + 95, s * sole / 2, zFoot], [xc + 95, s * (sole / 2 - 180), zFoot], [xc - 95, s * (sole / 2 - 180), zFoot]], n: [0, 0, 1], as: [1, 0, 0], t: 110, colour: '#83827c', kg: 0 });
  b.article('anchorBolt', 1, 'anchor screws for the angle anchors and brackets');
  return { hl, braced, parts: b.parts.slice(first), zb };
}

/** Half a deck section (e0: which side): joists, blocking at both ends and boards across. The two halves are bolted together. */
function section(b, p, k, i, e0) {
  const ys = e0 > 0 ? k.ys : k.ys.map((y) => -y).reverse(), { Ls, n, zs, jh, H, W, size } = k, x0 = i * Ls, x1 = x0 + Ls, a = x0 + (i ? 1 : 0), e = x1 - (i + 1 < n ? 1 : 0), first = b.parts.length;
  b.begin('Half deck section', template('joists {size} with blocking at both ends and boards across; lifted out as one piece', { size: size.replace('x', ' × ') }));
  for (const y of ys) b.block({ name: 'Joist', section: size, min: [a, y - T / 2, zs], max: [e, y + T / 2, zs + jh] });
  for (const [xa, side] of /** @type {[number, number][]} */ ([[a, 0], [e - T, 1]])) for (let j = 0; j + 1 < ys.length; j++) {
    b.block({ name: 'End blocking', section: size, min: [xa, ys[j] + T / 2, zs], max: [xa + T, ys[j + 1] - T / 2, zs + jh], remark: 'covers nothing: it keeps the joists upright' });
    // each end of a blocking: two screws through the joist, at a height of its own, so two blockings do not meet
    for (const [y, d, low] of /** @type {[number, number, boolean][]} */ ([[ys[j] - T / 2, 1, side === 0], [ys[j + 1] + T / 2, -1, side !== 0]])) for (const dx of [12, 33]) b.screw({ pos: [xa + dx, y, zs + (low ? 40 : jh - 40)], dir: [0, d, 0], through: T, receive: ys[1] - ys[0] - T, insertion: 60, type: 'structuralScrew5', label: 'joist–blocking' });
  }
  const bx0 = x0 + (i ? 4 : 0), bx1 = x1 - (i + 1 < n ? 4 : 0);
  for (const r of distributeBoards(bx0, bx1, 120, 8, 60)) {
    b.block({ name: 'Deck board', section: '28x120', min: [r.a0, e0 > 0 ? 2 : -W / 2, H - BT], max: [r.a1, e0 > 0 ? W / 2 : -2, H], rip: r.rip, ripCuts: r.rip ? 1 : 0, visible: false, remark: 'grooved side up, heart side up; round over the edges' });
    const d = Math.min(30, (r.a1 - r.a0) / 4), mid = (r.a0 + r.a1) / 2;
    for (const y of ys) for (const s of [-1, 1]) b.screw({ pos: [mid + s * d, y + s * 4, H], dir: [0, 0, -1], through: BT, receive: jh, insertion: 40, type: 'structuralScrew5', label: 'deck board–joist' });
  }
  b.end();
  return b.parts.slice(first);
}

/** Outer joists held on the sill and the trestles with angle brackets (screws out again in autumn). */
function seats(b, k) {
  const { n, ys, zs, xc } = k;
  for (let i = 0; i < n; i++) {
    const x0 = i ? xc[i - 1] + 70 : 70, x1 = xc[i] - 70;
    for (const x of [x0, x1]) for (const [y, d] of /** @type {[number, number][]} */ ([[T / 2 - ys.at(-1), 1], [ys.at(-1) - T / 2, -1]])) b.angleBracket({ c: [x, y, zs], nA: [0, 0, 1], nB: [0, d, 0], explanation: 'outer joist on the sill or beam plank, on the inside; loosen these screws to lift the section out' });
  }
}

/** Bathing ladder, bought, on the outer end. */
function ladder(b, p, k) {
  const { L, H } = k, zLow = Math.max(60, p.depth - 600);
  b.hardware({ id: 'bathingLadder', pos: [L - 60, 0, H], n: [0, 0, 1], as: [0, 1, 0], size: [460, 100, 6], colour: '#c9cdd1', label: 'bathing ladder', explanation: 'screwed or bolted on the deck boards over the end blocking', shape: false });
  const rod = (name, min, max) => b.cladding({ name, poly: [[min[0], min[1], min[2]], [max[0], min[1], min[2]], [max[0], max[1], min[2]], [min[0], max[1], min[2]]], n: [0, 0, 1], as: [1, 0, 0], t: max[2] - min[2], colour: '#c9cdd1', kg: 0.5 });
  for (const s of [-1, 1]) {
    rod('Ladder rail', [L + 25, s * 200 - 18, zLow], [L + 55, s * 200 + 18, H + 650]);
    rod('Ladder handrail', [L - 110, s * 200 - 18, H + 620], [L + 25, s * 200 + 18, H + 650]);
    rod('Ladder handrail foot', [L - 110, s * 200 - 18, H], [L - 80, s * 200 + 18, H + 620]);
  }
  for (let z = H - 250; z >= zLow; z -= 250) rod('Ladder step', [L + 5, -182, z], [L + 85, 182, z + 30]);
  return zLow;
}

/** Strength of joists, beam planks and boards. */
function strength(b, k) {
  const { Ls, s, share, jh, yL } = k;
  b.bending({ name: 'Joist (350 kg/m² on the deck)', L: Ls - 95, t: jh, w: T, P: 0.625 * Q * share * (Ls - 95), duration: 'medium', consequence: 'high' });
  b.bending({ name: 'Beam planks of a trestle (350 kg/m² on the deck)', L: 2 * yL, t: PLANK, w: T, n: 2, P: Q * s * Ls, duration: 'medium', consequence: 'high' });
  b.bending({ name: 'Deck board (foot of 100 kg, over several joists)', L: s - T, t: BT, w: 120, P: 800 });
}

/** Sideways push on the deck against the weight of the whole jetty and the stones, less the buoyancy of what is under water. */
function stability(b, p, k, trestles) {
  let dry = 0, wet = 0;
  for (const d of b.parts) dry += volume(d) * 1e-9 * DENSITY;
  for (const t of trestles) for (const d of t.parts) {
    const z = d.lower.concat(d.upper).map((q) => q[2]), z0 = Math.min(...z), z1 = Math.max(...z);
    wet += volume(d) * 1e-9 * 1000 * Math.min(1, Math.max(0, (p.depth - z0) / (z1 - z0)));
  }
  const stones = trestles.length * 2 * STONE * 0.6, kg = Math.max(1, dry - wet + stones);
  b.tilt({ name: 'sideways push of 50 kg at the outer end', P: 500, armLoad: k.H, armWeight: k.sole / 2, kg, advice: 'More stones on the soles, a wider jetty or shallower water.' });
  return { dry, wet };
}

function report(b, p, k, trestles, { dry, wet }, zLow) {
  const { L, W, H, n, Ls, sole, jh } = k;
  const press = (Q * Ls * W) / (195 * sole) * 1000;
  b.infoLine('Outside dimension (L × W × H)', `${L} × ${W} × ${H} mm; deck ${p.freeboard} mm above the water`);
  b.infoLine('Load', '350 kg/m² on the deck (people close together); not for vehicles');
  b.infoLine('Deck sections', `${n} × ${Math.round(Ls)} mm in two halves, joists 45 × ${jh}`);
  carryInfo(b, balance(b, { parts: k.half }), 'Half a deck section');
  b.infoLine('Trestles', `legs ${trestles.map((t) => Math.round(t.hl)).join(' / ')} mm, soles ${sole} mm; ${Math.round(press)} kN/m² on the bottom when the deck is full`);
  b.infoLine('Weight and buoyancy', `timber ${Math.round(dry)} kg, ${Math.round(wet)} kg of it lifted by the water; ${2 * STONE} kg of stones on every sole`);
  if (press > 40) b.message('info', 'Soft bottom (mud): lay a second plank crosswise under each sole, or do not build here. Sand, gravel and stone are fine.');
  b.message('info', 'Not designed for ice, waves on open water, current or a moored boat: ice lifts and pushes with forces no small jetty takes. Take the deck sections and trestles out every autumn before the ice forms and store them on land; use it on a sheltered lake or bay with a firm bottom. A rowing boat may lie alongside while you watch it, with its lines to a fixing on land.');
  b.message('info', 'Posts driven or set into the bottom are deliberately not offered: their bearing and the ice load have to be calculated for the place, by somebody who knows the bottom.');
  b.message('info', 'Timber: class NTR A for everything in fresh water and in the Baltic; on the west coast order NTR M (shipworm). Brush preservative on every cut, hole and notch. Fasteners stainless A4 by salt water.');
  b.message('info', 'Safety: swimming jetties need a way out of the water and a lifebuoy at the shore end. Look at the depth before anyone jumps in: never dive from this jetty. Young children wear a life jacket and stay within arm\'s reach. Brush off algae, wet boards with algae are very slippery.');
  if (p.ladder && p.depth < 600) b.message('info', 'Shallow water: the ladder mainly helps to climb up; wading ashore is possible here.');
  if (!p.ladder) b.message('warning', 'Without a ladder somebody who falls in may not get up again: fit a ladder at the jetty or a step from the water at the shore.');
  b.message('info', 'Sweden: a jetty usually needs a shore protection exemption (strandskyddsdispens) from the municipality or the county board within 100 m (sometimes 300 m) of the water, although not at most small lakes and narrow streams since 1 July 2025; ask. Work in water needs a notification (anmälan om vattenverksamhet) to Länsstyrelsen before you start (up to 3000 m² of bottom in a lake or the sea, 500 m² in a watercourse): wait for its decision. You also need the right to the water area. A removable jetty is not exempt by itself.', 'permit.info');
  reportPreliminary(b);
  b.size('front', [0, 0, 0], [L, 0, 0], 'h', 'lower', 0);
  b.size('front', [0, 0, 0], [0, 0, H], 'v', 'left', 0);
  b.size('front', [L, 0, p.depth], [L, 0, H], 'v', 'right', 0);
  b.size('side', [0, -W / 2, H], [0, W / 2, H], 'h', 'upper', 0);
  b.size('side', [0, -sole / 2, 0], [0, sole / 2, 0], 'h', 'lower', 0);
  b.text('front', [L * 0.5, 0, p.depth + 60], `water ${p.depth} mm deep at the end`);
  b.step('Measure the depth where every trestle will stand, on a calm day at normal water level, and ask what the highest and lowest level of the lake is.');
  b.step('Cast two footings on firm ground at the water\'s edge and fix the shore sill level on them, square to the direction of the jetty.');
  b.step('Cut the legs to the measured depths, fix them on the soles with angle brackets and bolt the two beam planks through them; screw the brace on where there is room for it. Brush the cuts with preservative.');
  b.step('Build the halves of the deck sections upside down: joists, blocking at both ends, check the diagonals; turn over and screw the boards on with 8 mm between them.');
  b.step('Stand the first trestle in the water, lay the two halves of a section from the sill onto it, bolt them together, check level and fix the outer joists with angle brackets. Go on section by section.');
  b.step('Lay stones on both ends of every sole until the trestle no longer rocks, at least 30 kg at each end.');
  if (zLow !== null) b.step('Bolt the bathing ladder on the outer end; at least two steps have to be under water at low water.');
  b.step('Before the ice: lift out the ladder, loosen the brackets and the bolts between the halves, carry halves and trestles ashore and stack them off the ground.');
}

export default {
  id: 'jetty', name: 'Removable trestle jetty', sv: 'Löstagbar bockbrygga', category: 'Decks, fences & paths', outside: true,
  description: 'Small bathing or rowing-boat jetty for a sheltered lake: deck sections from a sill on the shore to trestles standing on the bottom in shallow water, with a bathing ladder. Lifted out before the ice; a preliminary design.',
  parameters: [
    number('length', 'Length from the shore', 2000, 7200, 4800, { step: 100 }),
    number('width', 'Width', 1000, 1800, 1200, { step: 50 }),
    number('depth', 'Water depth at the outer end', 200, 1000, 700, { step: 50, hint: 'at normal water level; deeper water needs another kind of jetty' }),
    number('freeboard', 'Deck above the water', 450, 650, 500, { step: 10, hint: 'measure from the highest normal water level' }),
    { id: 'ladder', label: 'Bathing ladder', group: 'Layout', type: 'tick', defaultValue: true },
    fixMatParameter('stainless_a4', { a4: true }),
  ],
  groups: () => GROUPS,
  build(p, b) {
    const k = sizes(p);
    site(b, p, k);
    shoreSill(b, p, k);
    const trestles = k.xc.map((_, i) => trestle(b, p, k, i));
    for (let i = 0; i < k.n; i++) {
      for (const e of [-1, 1]) k.half = section(b, p, k, i, e);
      for (const f of [0.25, 0.75]) b.bolt({ pos: [(i + f) * k.Ls, -T, k.zs + k.jh / 2], dir: [0, 1, 0], clamp: 2 * T, d: 10, label: 'half–half of the deck section' });
    }
    seats(b, k);
    const zLow = p.ladder ? ladder(b, p, k) : null;
    strength(b, k);
    report(b, p, k, trestles, stability(b, p, k, trestles), zLow);
  },
};
