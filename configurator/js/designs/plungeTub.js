// Cold plunge tub: an insulated timber surround round a bought tank (a used IBC cut down, or a stock tank), with a rim to sit on, a
// lid that locks, steps with a handrail and a small bench. Walls, rim and steps are those of the hot tub surround (tubSurround.js).
import { axes, distribution } from '../blocks/basis.js';
import { legFrame } from '../blocks/legFrame.js';
import { finishParameter, fixMatParameter, number } from '../blocks/parameters.js';
import { evenLaths } from '../blocks/postBox.js';
import { TUB, tubCorners, tubSteps, tubWall } from '../blocks/tubSurround.js';
import { template } from '../language.js';

const { S, R, BT, ST, OVER, GOING } = TUB;
const ROOM = 20, UNDER = 30, RIM = 145, PALLET = 160, FREE = 100;     // room round the tank, between tank and rim; water below the edge
const BENCH = 440, BD = 300;                                          // height and depth of the bench
const IBC = { tubLength: 1200, tubWidth: 1000 };

export default {
  id: 'plungeTub', name: 'Cold plunge tub', sv: 'Kallbadkar / isbad', category: 'Yard & outdoor living', outside: true,
  marketPrice: { wording: 'Swedish Cold Pro Plunge, 500 l, with its own cooler', price: 69999, source: 'Bygghemma 2026-12' },
  description: 'Insulated timber surround round a bought tank: a used IBC tank cut down to bathing height, or a stock tank. With a mitred rim, a lid that locks, steps with a handrail and a small bench to change on.',
  parameters: [
    { id: 'tank', label: 'Tank', group: 'Dimensions', type: 'choice', defaultValue: 'ibc', options: [{ value: 'ibc', label: 'used IBC tank, cut down (1200 × 1000)' }, { value: 'own', label: 'stock tank or tub of your own size' }] },
    number('cutHeight', 'Height of the tank after cutting', 800, 1000, 900, { hint: 'with its pallet of 160 mm', isVisible: (p) => p.tank === 'ibc' }),
    number('tubLength', 'Length of the tub', 1200, 2000, 1500, { hint: 'measure the outside, at its widest', isVisible: (p) => p.tank === 'own' }),
    number('tubWidth', 'Width of the tub', 600, 1100, 800, { isVisible: (p) => p.tank === 'own' }),
    number('tubHeight', 'Height of the tub', 550, 900, 650, { isVisible: (p) => p.tank === 'own' }),
    { id: 'insulation', label: 'Insulation in walls and lid', group: 'Layout', type: 'tick', defaultValue: true, hint: '50 mm: keeps the water cold in summer and free of ice for longer in winter' },
    { id: 'hatch', label: 'Hatch for the drain', group: 'Layout', type: 'choice', defaultValue: 'right', options: [{ value: 'left', label: 'left' }, { value: 'right', label: 'right' }, { value: 'rear', label: 'at the back' }], hint: 'where the tap of your tank is' },
    { id: 'base', label: 'Base', group: 'Layout', type: 'choice', defaultValue: 'existing', options: [{ value: 'existing', label: 'on an existing slab or paving' }, { value: 'paving', label: 'new: paving slabs on crushed stone' }] },
    number('stepWidth', 'Width of the steps', 550, 700, 600, { group: 'Steps' }),
    { id: 'handrail', label: 'Handrail beside the steps', group: 'Steps', type: 'tick', defaultValue: true },
    { id: 'withBench', label: 'Bench beside the steps', group: 'Steps', type: 'tick', defaultValue: true },
    fixMatParameter('stainless_a2'), finishParameter('none'),
  ],
  groups: () => ['pressureTreated', 'deckingBoards'],
  build(p, b) {
    const t = p.tank === 'ibc' ? { ...IBC, tubHeight: p.cutHeight } : p;
    const Tx = t.tubLength / 2, Ty = t.tubWidth / 2, TH = t.tubHeight, Xi = Tx + ROOM, Yi = Ty + ROOM, Xo = Xi + S, Yo = Yi + S;
    const H = TH + UNDER + ST, hf = H - ST, xo = Xo + BT + OVER, yo = Yo + BT + OVER;
    const k = { p, b, Tx, Ty, TH, Xi, Yi, Xo, Yo, xo, yo, H, hf, hw: hatchWidth(p.hatch === 'rear' ? Xo + BT : Yo), rim: RIM, riser: 215, xc: -xo + p.stepWidth / 2, floor: p.tank === 'ibc' ? PALLET + 10 : 10 };
    walls(k); tank(k); lid(k);
    const n = tubSteps(k);
    if (p.withBench) bench(k);
    const litres = Math.round(((2 * Tx - 60) * (2 * Ty - 60) * (TH - k.floor - FREE)) / 1e6 / 10) * 10;
    base(k, n);
    b.bending({ name: 'Rim (someone of 120 kg sitting on it)', L: 600 - R, t: R, w: S, P: 1200 });
    b.bending({ name: 'Header and rail above the hatch (120 kg)', L: k.hw, t: R, w: S, n: 2, P: 1200 });
    b.bending({ name: 'Lid (100 kg in the middle)', L: 2 * (yo - RIM), t: ST, w: 120, n: 3, P: 1000 });
    b.bending({ name: 'Step (150 kg, two boards)', L: p.stepWidth - 2 * BT - S, t: ST, w: 145, P: 1000 });
    texts(k, n, litres);
  },
};

/** Width of the hatch: whole boards with gaps of 8 mm fit beside it (26 mm of it on the stud); half: half the boarded wall. */
function hatchWidth(half) {
  for (let m = 2; ; m++) { const w = 2 * (half - 26 - (m * 103 - 8)); if (w <= 530) return w; }
}

/** Four framed walls with a hatch at the tap; insulation between the studs. */
function walls(k) {
  const { b, p, Yi, Xo, Yo, hf } = k;
  const wall = (/** @type {any} */ A, /** @type {any} */ o) => {
    const studs = [...tubWall(k, A, o)].sort((x, y) => x - y);
    if (p.insulation) for (let i = 1; i < studs.length; i++) {
      const u0 = studs[i - 1] + R, u1 = studs[i];
      if (u1 - u0 < 30 || (o.hatch && u1 - u0 > k.hw - 5 && Math.abs(u0 + u1) < 2)) continue;
      b.cladding({ name: 'Insulation', poly: [A.p(u0, -S - 5, R), A.p(u1, -S - 5, R), A.p(u1, -S - 5, hf - R), A.p(u0, -S - 5, hf - R)], n: A.d(0, 1, 0), as: A.d(1, 0, 0), t: S + 4, colour: '#eef1f2' });
    }
  };
  for (const s of [-1, 1]) {
    const rear = s > 0 && p.hatch === 'rear';
    wall(axes(b, { o: [0, s * Yo, 0], u: [1, 0, 0], v: [0, s, 0] }), { u0: -Xo, u1: Xo, b0: -Xo - BT, b1: Xo + BT, hatch: rear, ends: true, name: rear ? 'Long wall with hatch' : 'Long wall' });
  }
  for (const s of [-1, 1]) {
    const on = p.hatch === (s < 0 ? 'left' : 'right');
    wall(axes(b, { o: [s * Xo, 0, 0], u: [0, 1, 0], v: [s, 0, 0] }), { u0: -Yi, u1: Yi, b0: -Yo, b1: Yo, hatch: on, name: on ? 'Side wall with hatch' : 'Side wall' });
  }
  tubCorners(k);
  if (p.insulation) b.article('eps50', Math.ceil(((4 * (Xo + Yo) * (hf - 2 * R) + 4 * k.xo * k.yo) * 1.08) / 1e6), 'between the studs of the walls and under the lid, cut to a tight fit');
}

/** The bought tank with its water, only shown, and its loose parts. */
function tank({ b, p, Tx, Ty, TH, floor }) {
  const plate = (/** @type {string} */ name, x0, x1, y0, y1, z0, t, colour, extra = {}) => b.cladding({ name, poly: [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], n: [0, 0, 1], as: [1, 0, 0], t, colour, ...extra });
  if (p.tank === 'ibc') plate('Pallet of the tank', -Tx, Tx, -Ty, Ty, 0, PALLET, '#a5855c');
  const z0 = floor - 10;
  plate('Tank (bought)', -Tx, Tx, -Ty, Ty, z0, 10, '#e3e6e6');
  for (const s of [-1, 1]) {
    plate('Tank (bought)', -Tx, Tx, s < 0 ? -Ty : Ty - 25, s < 0 ? -Ty + 25 : Ty, z0 + 10, TH - z0 - 10, '#e3e6e6');
    plate('Tank (bought)', s < 0 ? -Tx : Tx - 25, s < 0 ? -Tx + 25 : Tx, -Ty + 25, Ty - 25, z0 + 10, TH - z0 - 10, '#e3e6e6');
  }
  plate('Water', -Tx + 26, Tx - 26, -Ty + 26, Ty - 26, TH - FREE - 4, 4, '#5fb0c9');
  if (p.tank === 'ibc') {
    b.article('ibcTank', 1, 'only one that held food, with the label still on it; saw it off at the drawn height, just above a tube of the cage');
    b.article('ibcTap', 1, 'on the tap at the bottom, to drain into the garden');
    b.article('edgeHose', 1, 'slit open along its length, over the sawn edge of plastic and cage');
  } else b.article('stockTank', 1, 'without sharp edges and with a drain plug; measure it before you saw');
}

/**
 * Lid in two halves: boards from front to rear on three ledges. At the rear a tongue grips under the rim; at the front the
 * right half is locked, and its cover lath over the seam holds the left half down.
 */
function lid({ b, p, Xo, xo, yo, H, hf }) {
  const xi = xo - RIM - 8, yi = yo - RIM - 8, xl = xo - RIM + 45, t = ST;             // xl: on 45 mm of the rim at the sides
  b.newUnit();
  for (const s of [-1, 1]) {
    const A = axes(b, { u: [s, 0, 0] }), name = s < 0 ? 'Left half of the lid' : 'Right half of the lid';
    b.begin(name, 'boards on three ledges, screwed from below; the rear ledge has a tongue that grips under the rim');
    const ledges = [
      { name: 'Lid ledge', size: '45x45', v0: -yi, w: 45, h: 45 }, { name: 'Lid ledge', size: '45x45', v0: -22, w: 45, h: 45 }, { name: 'Rear lid ledge', size: '28x70', v0: yi - 70, w: 70, h: 28 }];
    for (const l of ledges) A.block(l.name, l.size, [14, l.v0, H - l.h], [xi, l.v0 + l.w, H]);
    for (const q of distribution(2, xl, 120, 3, 'equal')) {
      A.block('Lid board', '28x120', [q.a0, -yo, H], [q.a1, yo, H + t], { rip: q.rip, ripCuts: 1, visible: 'upper', remark: 'round over the edges; planed side up' });
      const lo = Math.max(q.a0, 14) + 16, hi = Math.min(q.a1, xi) - 14;
      if (hi > lo + 15) for (const l of ledges) for (const u of [lo, hi]) A.screw([u, l.v0 + l.w / 2 + (u === lo ? -9 : 9), H - l.h], [0, 0, 1], { through: l.h, receive: t, insertion: 20, type: l.h > 30 ? 'structuralScrew5' : 'deckScrew', label: 'ledge–lid board (from below)' });
    }
    // after the boards: it covers the screws of the rear ledge
    A.block('Lid tongue', '22x95', [60, yi + 28 - 95, H - 50], [xi - 40, yi + 28, H - 28], { remark: 'sticks out 20 mm under the rim; round over the top of that edge' });
    for (const u of [90, (xi + 20) / 2, xi - 70]) A.screw([u, yi - 35 - 20, H - 50], [0, 0, 1], { through: 22, receive: 28, insertion: 24, type: 'deckScrew', label: 'tongue–rear lid ledge (from below)' });
    if (p.insulation) for (const [v0, v1] of [[-yi + 47, -24], [25, yi - 72]]) b.cladding({ name: 'Insulation', poly: [A.p(14, v0, H - 50), A.p(xi, v0, H - 50), A.p(xi, v1, H - 50), A.p(14, v1, H - 50)], n: [0, 0, 1], as: [1, 0, 0], t: 49, colour: '#eef1f2' });
    if (s > 0) {
      b.block({ name: 'Cover lath', section: '28x70', visible: 'upper', min: [-32, -yo, H + t], max: [38, yo, H + t + 28], remark: 'over the seam between the halves, screwed to the right half; round over the top edges' });
      for (let i = 0, n = Math.ceil((2 * yo - 120) / 260); i <= n; i++) b.screw({ pos: [24, -yo + 60 + (i * (2 * yo - 120)) / n, H], dir: [0, 0, 1], through: t, receive: 28, insertion: 20, type: 'deckScrew', label: 'lid board–cover lath (from below)' });
    }
    b.hardware({ id: 'pullHandle', pos: [s * xi * 0.55, -yo + 75, H + t], n: [0, 0, 1], as: [1, 0, 0], size: [150, 25, 4], label: 'lid handle', explanation: 'to lift the lid at the front; two screws from above, no longer than the board' });
    b.end();
  }
  // lock: block under the rim so the hasp lies on timber all the way
  // in front of a seam between two wall boards, so each bolt goes through the middle of a board
  const laths = evenLaths(-Xo - BT, Xo + BT, 95, 8), seam = laths.u.map((x) => x - laths.gap / 2).slice(1), u = seam.reduce((m, x) => (Math.abs(x - 190) < Math.abs(m - 190) ? x : m));
  b.block({ name: 'Lock block', section: '22x95', min: [u - 90, -yo + 1, hf - 95], max: [u + 90, -yo + 1 + BT, hf], remark: 'bolted right through the wall, before it stands beside the tank' });
  for (const d of [-1, 1].map((x) => (x * (95 + laths.gap)) / 2)) b.bolt({ pos: [u + d, -yo + 1, hf - 50], dir: [0, 1, 0], clamp: S + 2 * BT, d: 8, label: 'lock block–top rail (nut inside)' });
  b.hardware({ id: 'hasp', pos: [u, -yo, H - 22], n: [0, -1, 0], as: [0, 0, 1], size: [96, 35, 4], label: 'hasp of the lid', explanation: 'strap on the edge of the lid, staple on the lock block under the rim' });
  b.article('padlock', 1, 'always locked when nobody bathes; the key hangs where a child cannot reach it');
}

/** Bench beside the steps, loose: four legs in a ring of rails and two boards. */
function bench({ b, p, xo, yo }) {
  const x0 = -xo + p.stepWidth + (p.handrail ? S : 0) + 30, x1 = xo, X = (x1 - x0) / 2, top = BENCH - ST;
  b.newUnit();
  b.begin('Bench', 'legs inside a ring of rails, seat boards screwed from below');
  const A = axes(b, { o: [(x0 + x1) / 2, -yo - 12 - BD / 2, 0] }), Y = BD / 2 - 12;
  legFrame(A, { X: X - 20, Y, top, rails: [{ name: 'Seat', z: top - R, h: R }] });
  const n = Math.max(1, Math.ceil((2 * X - 200) / 700)), us = [-X + 20 + S / 2, ...Array.from({ length: n - 1 }, (_, i) => -X + 42 + ((i + 1) * (2 * X - 84)) / n), X - 20 - S / 2];
  for (const u of us.slice(1, -1)) {
    A.block('Seat bearer', '45x70', [u - S / 2, -Y + S, top - R], [u + S / 2, Y - S, top]);
    for (const d of [-1, 1]) for (const z of [top - 50, top - 20]) A.screw([u, d * Y, z], [0, -d, 0], { through: S, receive: 200, insertion: 50, type: 'structuralScrew5', label: 'rail–seat bearer' });
  }
  for (const v0 of [-BD / 2, BD / 2 - 145]) {
    A.block('Bench board', '28x145', [-X, v0, top], [X, v0 + 145, BENCH], { visible: 'upper', remark: 'round over the edges' });
    const clear = Y - S - LEG_IN;
    for (const [i, u] of us.entries()) for (const v of i === 0 || i === us.length - 1 ? [Math.sign(v0 + 72) * (clear - 12), Math.sign(v0 + 72) * 16] : [v0 + 35, v0 + 110]) A.screw([u, v, top - R], [0, 0, 1], { through: R, receive: ST, insertion: 20, type: 'structuralScrew5', label: 'rail–bench board (from below)' });
  }
  b.end();
}
const LEG_IN = 70;                                                    // leg of legFrame inside the rails

/** Ground under it: shown, and bought when it is new. */
function base({ b, p, xo, yo }, n) {
  const y0 = -yo - 6 - n * GOING - 60, y1 = yo + 60, X = xo + 60, paving = p.base === 'paving';
  b.cladding({ name: paving ? 'Paving slabs' : 'Slab or paving', poly: [[-X, y0, -50], [X, y0, -50], [X, y1, -50], [-X, y1, -50]], n: [0, 0, 1], as: [1, 0, 0], t: 49, colour: '#c4c1b9' });
  if (!paving) return;
  const m2 = (2 * X * (y1 - y0)) / 1e6;
  b.article('pavingSlab', Math.ceil((2 * X) / 400) * Math.ceil((y1 - y0) / 400), 'close together on 30 mm of stone dust, level in both directions');
  b.article('crushedRock', Math.ceil(m2 * 0.1 * 1.8 * 10) / 10, '100 mm, compacted, under the slabs');
}

/** Messages, sizes, steps. */
function texts(k, n, litres) {
  const { b, p, Tx, Ty, TH, xo, yo, H, hw } = k, kg = Math.round((litres + 160) / 50) * 50, m2 = (4 * Tx * Ty) / 1e6;
  b.infoLine('Outside dimension (L × W × H)', template('{l} × {w} × {h} mm, steps {s} mm in front of it', { l: 2 * xo, w: 2 * yo, h: H, s: n * GOING }));
  b.infoLine('Water', template('± {n} litres, {d} mm deep', { n: litres, d: TH - k.floor - FREE }));
  b.infoLine('Weight on the ground', template('± {kg} kg full, with one person ({m2} kg/m²)', { kg, m2: Math.round(kg / m2 / 10) * 10 }));
  b.message('warning', 'Children: a child drowns silently in a few decimetres of water. Put the lid on and lock it every time you get out, and move the steps away when small children visit.');
  b.message('warning', 'Cold water: the first minute makes you gasp and raises your blood pressure. Never bathe alone, keep your head above water, stay in for a minute or two at most, and ask your doctor first if you have a heart condition, high blood pressure or are pregnant.');
  b.message('info', template('Base: full it weighs ± {kg} kg. It stands on a level slab or on paving slabs on compacted crushed stone, never on a timber deck: that carries 200–400 kg/m².', { kg }));
  if (p.tank === 'ibc') b.message('info', 'Tank: take an IBC that held food (juice, syrup, vegetable oil), never chemicals, and wash it with hot water and soda. A tank without its label or history is not for bathing.');
  b.message('info', 'Water: without a filter you change it every week or two. Drain it through the tap into the lawn, not into a neighbour\'s ditch, and wash before you get in.');
  b.message('info', 'Frost: a full tank can burst when it freezes right through. Break the ice every day, or drain it with the tap open when you do not use it in winter.');
  b.message('info', template('The hatch ({w} mm wide) has to lie in front of the tap or plug: look where it is on your tank before you screw the walls together.', { w: hw }));
  const y = -yo - 6;
  b.size('front', [-xo, 0, 0], [xo, 0, 0], 'h', 'lower', 1); b.size('front', [-xo, 0, 0], [-xo + p.stepWidth, 0, 0], 'h', 'lower', 0);
  b.size('front', [-xo, 0, 0], [-xo, 0, H], 'v', 'left', 0);
  b.size('side', [0, -yo, 0], [0, yo, 0], 'h', 'lower', 0); b.size('side', [0, y - n * GOING, 0], [0, y, 0], 'h', 'lower', 0);
  b.size('upper', [-xo, 0, 0], [xo, 0, 0], 'h', 'lower', 0);
  if (p.withBench) b.size('front', [xo, 0, 0], [xo, 0, BENCH], 'v', 'right', 0);
  if (p.tank === 'ibc') b.step('Mark the height round the cage and saw the tubes with an angle grinder and the plastic with a jigsaw (goggles, gloves). File every edge and push the slit hose over it. Wash the tank twice and test the tap with water.');
  b.step('Set the empty tank on the base with two people, level, with its tap where the hatch comes.');
  b.step('Assemble the four walls flat on the floor: studs on the bottom rail, 600 mm apart, the header on the two studs beside the hatch, then the top rail. Screw on the wall boards from inside, except the corner boards of the long walls.');
  b.step('Screw the mitred rim board on each wall from below through the top rail; over the hatch through holes Ø12 in the header. Bolt the lock block on the front wall and press the insulation between the studs. Behind the walls there is no room for a drill once they stand round the tank.');
  b.step('Stand the walls round the tank with two people: first the long ones, then slide the side walls between them until the mitres close. Screw the corners together from outside, and then the corner boards over these screws.');
  b.step('Assemble the hatch, set its lower ledge on the bottom rail and fix it with four screws with washers.');
  b.step('Assemble the two halves of the lid upside down: boards, ledges, and the tongue last, over the screws of the rear ledge. Lay them on: first the tongue under the rim at the back, then the front down; the left half first, because the cover lath of the right half holds it. Fit the hasp and try whether you can lift either half when it is locked.');
  b.step('Assemble the steps: legs and bearers, risers and side boards from inside, then the treads from below. Bolt the handrail posts and screw the rail to them.');
  if (p.withBench) b.step('Bolt the rails of the bench to its legs, add the end rails and screw the seat boards on from below.');
}
