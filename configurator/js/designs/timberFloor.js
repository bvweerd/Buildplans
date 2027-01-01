// Timber floor: joists between two supports that are already there, solid tongue-and-groove floorboards screwed out of sight
// through the tongue, rows of noggings, optional battens and mineral wool below, skirting over the expansion gap.
// Load: 2.0 kN/m² (dwelling, EN 1991-1-1 category A) + own weight. Stiffness: L/300 under full load, and at most 1.5 mm under
// one person of 100 kg (the usual Swedish limit); how far the boards spread that load follows the UK national annex to
// EN 1995-1-1 (NA.2.7.2, k_dist). Prices and sizes of the boards: Hornbach and Bygghemma, read 2026-12-26.
import { bendingStrength, elasticity } from '../core/strength.js';
import { axes } from '../blocks/basis.js';
import { orderHouseFixings } from './houseParts/fixings.js';
import { tongueBoards } from '../blocks/boarded.js';
import { finishParameter, number } from '../blocks/parameters.js';

/** Mineral wool for studs, kg/m³ (Isover 37: 13–15, Bauhaus 2026-12-26). */
const WOOL = 15;
const T = 45, BEAR = 95, Q = 2.0, G = 0.5, HEIGHTS = [145, 170, 195, 220], SPACINGS = [600, 400, 300];

/** Does a joist 45 × h at distance s carry a clear span L? boardT: thickness of the floorboards across it. */
function joistFits(h, s, L, boardT) {
  const Ls = L + 50, E = elasticity({ t: h, w: T }), I = (T * h ** 3) / 12, q = ((Q + G) * s) / 1000, qd = ((1.5 * Q + 1.2 * G) * s) / 1000;
  const sigma = (qd * Ls ** 2) / 8 / ((T * h * h) / 6), fmd = bendingStrength({ t: h, w: T, duration: 'medium' });
  const full = (5 * q * Ls ** 4) / (384 * E * I);
  const boards = (9000 * 1000 * boardT ** 3) / 12, spread = Math.max(0.3, 0.38 - 0.08 * Math.log((14 * boards) / s ** 4));
  const person = (1000 * spread * 1.05 * Ls ** 3) / (48 * E * I);
  return { ok: sigma <= fmd && full <= Ls / 300 && person <= 1.5, sigma, fmd, full, max: Ls / 300, person };
}
/** Largest clear span in steps of 50 mm. */
function largestSpan(h, s, boardT) { let L = 1000; while (joistFits(h, s, L + 50, boardT).ok) L += 50; return L; }

export default {
  id: 'timberFloor', name: 'Timber floor on joists', sv: 'Trägolv på bjälklag', category: 'Stairs, walls & floors', outside: false,
  description: 'Floor of joists with noggings and solid pine floorboards, screwed out of sight, with an expansion gap under the skirting. Joists calculated for strength and springiness.',
  parameters: [
    number('width', 'Length along the boards', 1500, 5300, 3600),
    number('span', 'Span of the joists', 1500, 4400, 3000, { hint: 'clear distance between the two supports' }),
    { id: 'joist', label: 'Joists', group: 'Construction', type: 'choice', defaultValue: 'auto', options: [{ value: 'auto', label: 'calculated: the smallest that is stiff enough' }, ...HEIGHTS.map((h) => ({ value: String(h), label: `45 × ${h} mm` }))] },
    { id: 'joistDistance', label: 'Joist spacing', group: 'Construction', type: 'choice', defaultValue: '600', options: SPACINGS.map((s) => ({ value: String(s), label: `${s} mm` })) },
    { id: 'board', label: 'Floorboards', group: 'Material', type: 'choice', defaultValue: '25x137', options: ['25x137', '25x159', '25x183'].map((m) => ({ value: m, label: `${m.replace('x', ' × ')} mm (visible width)` })) },
    { id: 'below', label: 'Below the floor', group: 'Construction', type: 'choice', defaultValue: 'heated', options: [{ value: 'heated', label: 'heated room' }, { value: 'cold', label: 'crawl space or cold room' }] },
    { id: 'insulation', label: 'Mineral wool between the joists', group: 'Construction', type: 'tick', defaultValue: false, hint: 'on battens under the joists; against sound, or against cold from below' },
    { id: 'skirting', label: 'Skirting boards', group: 'Construction', type: 'tick', defaultValue: true },
    finishParameter('lacquer'),
  ],
  groups: () => ['structural', 'planed', 'batten', 'tongueGroove'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const c = floorLayout(p, b);
    b.begin('Joists', 'joists on the supports, with end blocks and noggings between them');
    joists(c);
    if (p.insulation) insulation(c);
    b.end();
    b.begin('Floorboards', 'screwed at 45° through the tongue into every joist');
    floorboards(c);
    b.end();
    if (p.skirting) skirting(c);
    orderHouseFixings(b);
    info(c);
  },
};

/** Chooses joist and spacing; positions. World: x along the boards, y along the joists, z = 0 on the supports. */
function floorLayout(p, b) {
  const L = p.width, span = p.span, t = 25;
  let s = +p.joistDistance, h = p.joist === 'auto' ? HEIGHTS.find((x) => joistFits(x, s, span, t).ok) : +p.joist;
  if (!h) {
    h = HEIGHTS.at(-1);
    const closer = SPACINGS.find((x) => x < s && joistFits(h, x, span, t).ok);
    if (closer) { b.adjusted(`A span of ${span} mm needs joists closer together: 45 × ${h} mm every ${closer} mm used.`); s = closer; }
  }
  const calc = joistFits(h, s, span, t), Y = span + 2 * BEAR;
  if (!calc.ok) b.message('error', `Joists of 45 × ${h} mm every ${s} mm are too light for a span of ${span} mm: at most ${largestSpan(h, s, t)} mm. Choose higher joists or put them closer together.`);
  const n = Math.max(1, Math.ceil((L - T) / s - 1e-9)), xs = Array.from({ length: n + 1 }, (_, i) => (i === n ? L - T : i * s));
  if (xs.length > 2 && xs.at(-1) - xs.at(-2) < 2 * T) xs.splice(-2, 1, (xs.at(-3) + xs.at(-1)) / 2);
  const gap = 10 + (Y > 3000 ? 5 : 0);
  return { p, b, L, span, Y, h, s, t, xs, calc, gap, A: axes(b, { o: [-L / 2, -Y / 2, 0] }) };
}

function joists({ b, A, Y, L, h, xs, span }) {
  const size = `45x${h}`, near = (i) => (i % 2 ? BEAR / 2 + 2 : 1);       // place of the end block in bay i, from the end of the joists
  for (const [i, x] of xs.entries()) {
    A.block('Joist', size, [x, 0, 0], [x + T, Y, h], { remark: 'crown up; 95 mm on each support' });
    // slanting screw in the free half of the bearing: in the bay on the left, for the first joist on the right
    const bay = i ? i - 1 : 0, s = i ? 1 : -1, y = near(bay) > T ? 23 : 72;
    for (const v of [y, Y - y]) b.hole({ pos: A.p(i ? x : x + T, v, 45), dir: A.d(s * 0.5, 0, -0.866), d: 6, L: 52, label: 'structural screw 6 × 120 at a slant into the support' });
  }
  const nogging = (name, i, y, remark) => {
    A.block(name, size, [xs[i] + T, y, 0], [xs[i + 1], y + T, h], { remark });
    for (const [x, s] of [[xs[i], 1], [xs[i + 1] + T, -1]]) for (const z of [30, h - 30]) b.screw({ pos: A.p(x, y + T / 2, z), dir: A.d(s, 0, 0), through: T, receive: 200, insertion: 55, type: 'structuralScrew5', label: `joist–${name.toLowerCase()}` });
  };
  // rows halfway (two over a longer span) and on the supports, staggered so every piece is screwed straight through the joists
  const rows = span > 3300 ? [1 / 3, 2 / 3] : span > 2000 ? [0.5] : [];
  for (let i = 0; i + 1 < xs.length; i++) {
    for (const f of rows) nogging('Nogging', i, f * Y - T / 2 + (i % 2 ? 1 : -1) * 32, 'staggered by 64 mm, so both ends take straight screws');
    for (const y of [near(i), Y - near(i) - T]) nogging('End block', i, y, 'on the support, staggered: keeps the joist upright');
  }
}

/** Battens under the joists, between the supports, with mineral wool on them. */
function insulation({ b, A, L, Y, h, xs }) {
  const free = Y - 2 * BEAR, n = Math.max(1, Math.ceil((free - 110) / 400)), t = [95, 70, 45].find((x) => x <= h - 25);
  for (let i = 0; i <= n; i++) {
    const y = BEAR + 20 + (i * (free - 110)) / n;
    A.block('Ceiling batten', '28x70', [0, y, -28], [L, y + 70, 0], { groups: ['batten'], remark: 'under the joists: carries the mineral wool, and a ceiling if you want one' });
    for (const x of xs) for (const d of [-20, 20]) b.screw({ pos: A.p(x + T / 2, y + 35 + d, -28), dir: [0, 0, 1], through: 28, receive: h, insertion: 42, type: 'structuralScrew5', label: 'ceiling batten–joist (from below)' });
  }
  let m2 = 0;
  for (let i = 0; i + 1 < xs.length; i++) {
    const a = xs[i] + T, c = xs[i + 1];
    b.cladding({ name: 'Mineral wool', poly: [[a, BEAR], [c, BEAR], [c, Y - BEAR], [a, Y - BEAR]].map(([x, y]) => A.p(x, y, 0.5)), n: [0, 0, 1], as: [0, 1, 0], t, colour: '#d9cfa8', kg: ((c - a) * (Y - 2 * BEAR) * t * WOOL) / 1e9 });
    m2 += ((c - a) * (Y - 2 * BEAR)) / 1e6;
  }
  b.article(`mineralWool${t}`, Math.ceil(m2 * 1.05 * 10) / 10, 'between the joists on the battens, cut 10 mm wider than the bay');
}

function floorboards({ p, b, A, L, Y, h, xs, gap }) {
  // across the boards = along the joists; the boards run the length of the room
  const F = axes(b, { o: A.p(0, 0, h), u: [0, 1, 0], v: [0, 0, 1], w: [1, 0, 0] });
  tongueBoards(F, { name: 'Floorboard', size: p.board, u: [gap, Y - gap], s: [gap, L - gap], v: 0, supports: xs.map((x) => Math.min(Math.max(x + T / 2, gap + 14), L - gap - 14)), depth: 60, L: 60, visible: 'upper', edge: 8, edgeLabel: 'under the skirting', remark: 'heart side down; store the packs in the room for two weeks first' });
}

/** Skirting all round, on the wall: it covers the expansion gap and does not hold the floor. */
function skirting({ b, A, L, Y, h, t }) {
  const z = h + t, S = 21;
  b.begin('Skirting', 'nailed to the wall, not to the floor');
  const row = (a, c) => { const n = Math.ceil((c - a - 200) / 600) + 1; return Array.from({ length: n }, (_, i) => a + 100 + (i * (c - a - 200)) / Math.max(1, n - 1)); };
  for (const [y, s] of [[0, 1], [Y, -1]]) {
    A.block('Skirting board', '21x69', [0, y, z], [L, y + s * S, z + 69], { visible: 'front', remark: 'nail to the wall only; round over the top edge' });
    for (const x of row(0, L)) b.hole({ pos: A.p(x, y + s * S, z + 40), dir: A.d(0, -s, 0), d: 1.6, L: S, label: 'finishing nail 1.6 × 60 into a stud of the wall (never into the floor)' });
  }
  for (const [x, s] of [[0, 1], [L, -1]]) {
    A.block('Skirting board', '21x69', [x, S, z], [x + s * S, Y - S, z + 69], { visible: 'front', remark: 'nail to the wall only; round over the top edge' });
    for (const y of row(S, Y - S)) b.hole({ pos: A.p(x + s * S, y, z + 40), dir: A.d(-s, 0, 0), d: 1.6, L: S, label: 'finishing nail 1.6 × 60 into a stud of the wall (never into the floor)' });
  }
  b.article('panelPin', 1, 'skirting boards');
  b.end();
}

function info({ p, b, A, L, Y, h, s, t, xs, calc, gap, span }) {
  for (const y of [0, Y - BEAR]) b.cladding({ name: 'Support that is already there (for orientation)', poly: [[-60, y], [L + 60, y], [L + 60, y + BEAR], [-60, y + BEAR]].map(([x, yy]) => A.p(x, yy, -150)), n: [0, 0, 1], as: [1, 0, 0], t: 150, colour: '#cfcfcf', kg: 0 });
  b.size('front', A.p(0, 0, 0), A.p(L, 0, 0), 'h', 'lower', 1);
  if (xs.length > 2) b.size('front', A.p(xs[0], 0, 0), A.p(xs[1], 0, 0), 'h', 'lower', 0);
  b.size('front', A.p(L, 0, 0), A.p(L, 0, h + t), 'v', 'right', 0);
  b.size('side', A.p(0, BEAR, 0), A.p(0, Y - BEAR, 0), 'h', 'lower', 0);
  b.size('side', A.p(0, 0, 0), A.p(0, Y, 0), 'h', 'lower', 1);
  b.size('upper', A.p(0, 0, h), A.p(0, Y, h), 'v', 'left', 0);
  b.infoLine('Joists', `${xs.length} × 45 × ${h} mm (C24), ${s} mm apart`);
  b.infoLine('Sag under full load', `${calc.full.toFixed(1)} mm (at most ${calc.max.toFixed(1)} mm)`);
  b.infoLine('Sag under one person of 100 kg', `${calc.person.toFixed(1)} mm (at most 1.5 mm)`);
  for (const x of HEIGHTS) b.infoLine(`Largest span 45 × ${x} mm`, `${SPACINGS.map((d) => `${largestSpan(x, d, t)} mm`).join(' / ')} (joists ${SPACINGS.join(' / ')} mm apart)`);
  b.infoLine('Expansion gap', `${gap} mm all round, under the skirting`);
  b.message('warning', 'This floor is a bearing part of the house and rests on supports that have to be there already (a wall plate, a beam, a foundation wall). Have a structural engineer check the joists and the supports before you build; the figures here are a first calculation for 200 kg/m².');
  if (p.below === 'cold') b.message(p.insulation ? 'info' : 'warning', p.insulation ? 'Cold below: 95 mm of mineral wool is little for a heated room. Fill the whole joist height, with an airtight layer under the floorboards on the warm side and a windproof board below; keep a crawl space ventilated and lay plastic on the ground. Ask for a moisture check.' : 'Cold below the floor: choose the mineral wool, otherwise the floor is cold and damp can condense on it.');
  else b.message('info', 'Between two heated rooms no vapour barrier is needed. Lay a strip of felt on the joists against creaking.');
  b.message('info', 'Not for a bathroom or laundry: solid boards move too much for tiles and waterproofing. Floor heating only with boards the maker approves for it.');
  b.step('Check that the supports are level and dry, lay a strip of roofing felt on them and mark the joists.');
  b.step(`Set the joists with the crown up. Screw the bay at each wall together before you lift it in, because the wall is in the way afterwards; then fit the other end blocks${span > 2000 ? ' and noggings' : ''}, and fix every joist at a slant to the support.`);
  if (p.insulation) b.step('Screw the battens under the joists and lay the mineral wool on them without gaps.');
  b.step(`Lay the first board with the groove to the wall and ${gap} mm of space, nail its edge where the skirting will cover it, and screw it at 45° through the tongue into every joist.`);
  b.step('Knock every next board tight with an offcut, screw it through its tongue, and measure to the opposite wall now and then. Rip the last board to width and draw it tight with a crowbar.');
  b.step(`Sand the floor and lacquer it three times.${p.skirting ? ' Nail the skirting to the wall, never to the floor: the floor has to slide under it.' : ''}`);
}
