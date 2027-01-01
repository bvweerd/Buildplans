// Table football: a box of construction timber on four legs, a playing field of sheet, and a bought set of rods, men and bearings.
// The ball rolls through the goal into an open catch box in front of the end rail, at the same level as the field.
// x along the field, y across (the rods), z up; k.f = top of the field.
import { finishParameter, fixMatParameter, number } from '../blocks/parameters.js';
import { template } from '../language.js';

const S = 45, SIDE = 195, GW = 145, FT = 19, SUP = 28, LEG = 95, GAP = 150;     // timber, side, wall above the field, field sheet, support lath, leg, rod spacing
const GOAL = { w: 200, h: 75 }, ROD = 16;
/** Rods from the left goal: men, distance between them and team. Lengths as sold in sets of 16 mm rods. */
const RODS = [[3, 0], [2, 0], [3, 1], [5, 0], [5, 1], [3, 0], [2, 1], [3, 1]];
const KIND = { 2: { L: 1275, c: 245 }, 3: { L: 1170, c: 185 }, 5: { L: 1045, c: 120 } };
const TEAM = ['#b3392f', '#2f5fa8'];

export default {
  id: 'tableFootball', name: 'Table football', sv: 'Fotbollsspel', category: 'Play',
  marketPrice: { wording: 'inSPORTline Messer football table', price: 2990, source: 'Pricerunner 2026-12' },
  description: 'Full-size table football with a field of 1200 × 680 mm: a heavy box of 45 × 195 on legs 95 × 95, a bought set of steel rods with men and bearings, goals with a catch box and levelling feet.',
  parameters: [
    number('fieldLength', 'Length of the field', 1120, 1300, 1200, { hint: 'tournament tables: 1200' }),
    number('fieldWidth', 'Width of the field', 620, 700, 680, { hint: 'follows from the length of your rods' }),
    number('height', 'Height of the table', 750, 950, 900, { hint: 'top of the sides; 750–800 for children' }),
    { id: 'rodHeight', label: 'Rod above the field', group: 'Rods', type: 'number', unit: 'mm', min: 70, max: 95, step: 1, defaultValue: 80, hint: 'measure your men: from the middle of the hole to the foot, plus 4 mm' },
    { id: 'bearing', label: 'Hole for the bearings', group: 'Rods', type: 'number', unit: 'mm', min: 20, max: 34, step: 1, defaultValue: 28, hint: 'diameter of the bush behind its flange' },
    { id: 'sheet', label: 'Playing field', group: 'Material', type: 'choice', defaultValue: 'mdf', options: [{ value: 'mdf', label: 'MDF 19 mm, painted' }, { value: 'birchPlywood', label: 'birch plywood 18 mm, varnished' }] },
    fixMatParameter('hotDipGalvanised'), finishParameter('furnitureOil'),
  ],
  groups: () => ['structural', 'batten'],
  build(p, b) {
    const FX = p.fieldLength / 2, FY = p.fieldWidth / 2, T = p.sheet === 'mdf' ? FT : 18;
    const xl = FX + S, xe = xl + LEG, X = xe + S, f = p.height - GW, z0 = p.height - SIDE;       // goal wall, legs, outer end rail
    const k = { p, b, FX, FY, T, xl, xe, X, f, z0, zr: f + p.rodHeight, xs: RODS.map((_, i) => (i - 3.5) * GAP) };
    sides(k); legs(k); field(k);
    for (const s of [-1, 1]) goalWall(k, s);
    catchBoxes(k);                                           // after the goal walls: the cross laths cover their screws
    rods(k);
    checks(k); texts(k);
  },
};

/** Long sides with a hole per rod, and the lath the field lies on. */
function sides({ p, b, FX, FY, X, T, f, z0, zr, xs }) {
  for (const s of [-1, 1]) {
    b.begin('Long side', 'plank with eight holes for the bearings, and the lath that carries the field');
    b.block({ name: 'Long side', section: '45x195', min: [-X, s > 0 ? FY : -FY - S, z0], max: [X, s > 0 ? FY + S : -FY, p.height], remark: 'the straightest planks; clamp both together and drill the small holes through the two at once' });
    for (const x of xs) b.hole({ pos: [x, s * (FY + S), zr], dir: [0, -s, 0], d: p.bearing, L: S, label: 'hole for a rod bearing' });
    const zl = f - T - SUP, y = FY - S;
    b.block({ name: 'Field support lath', section: '28x45', min: [-FX, s > 0 ? y : -FY, zl], max: [FX, s > 0 ? FY : -y, zl + SUP] });
    const n = Math.ceil((2 * FX - 120) / 250);
    for (let i = 0; i <= n; i++) b.screw({ pos: [-FX + 60 + (i * (2 * FX - 120)) / n, s * y, zl + SUP / 2], dir: [0, s, 0], through: S, receive: S, insertion: 33, type: 'structuralScrew5', label: 'support lath–long side (from inside)' });
    b.end();
  }
}

/** Legs in the corners, bolted to sides and end rails; a low rail between the two legs of an end; levelling feet. */
function legs({ p, b, FY, xl, xe, X, f, z0 }) {
  for (const s of [-1, 1]) {
    b.begin('End frame', 'two legs with the end rail and a low rail, carriage bolts M10');
    for (const t of [-1, 1]) {
      const x = s * (xl + LEG / 2), y = t * (FY - LEG / 2);
      b.block({ name: 'Leg', section: '95x95', min: [x - LEG / 2, y - LEG / 2, 15], max: [x + LEG / 2, y + LEG / 2, p.height - 30], remark: 'chamfer the lower edges; drill 10 mm for the levelling foot' });
      b.hardware({ id: 'adjustFoot', pos: [x, y, 15], n: [0, 0, -1], as: [1, 0, 0], size: [40, 40, 4], label: 'levelling foot M8', explanation: 'in a drive-in nut in the end of every leg: the field has to be dead level' });
    }
    for (const [name, z, zs] of /** @type {[string, number, number[]][]} */ ([['End rail', z0, [24, 66]], ['Low end rail', 130, [24, 71]]])) {
      b.block({ name, section: '45x95', min: [s > 0 ? xe : -X, -FY, z], max: [s > 0 ? X : -xe, FY, z + 95], remark: 'round over the edges' });
      for (const t of [-1, 1]) for (const [i, dz] of zs.entries()) b.bolt({ pos: [s * X, t * (FY - (i ? 68 : 42)), z + dz], dir: [-s, 0, 0], clamp: S + LEG, d: 10, label: 'end rail–leg' });
    }
    b.end();
  }
  for (const s of [-1, 1]) for (const t of [-1, 1]) for (const [dx, z] of [[-18, z0 + 45], [18, f + 62]]) b.bolt({ pos: [s * (xl + LEG / 2) + dx, t * (FY + S), z], dir: [0, -t, 0], clamp: S + LEG, d: 10, label: 'long side–leg' });
}

/** Playing field in one piece. */
function field({ p, b, FX, FY, T, xl, f }) {
  const zl = f - T, kind = p.sheet;
  b.begin('Playing field', 'one flat sheet without a seam, screwed from below; the lines go on before you fit it');
  b.sheet({ name: 'Playing field', kind, thickness: T, visible: 'upper', min: [-xl, -FY, zl], max: [xl, FY, f], remark: 'goal walls stand on its ends; paint it green or varnish it, then the white lines' });
  if (kind === 'mdf') b.cladding({ name: 'Field paint', poly: [[-FX, -FY, f], [FX, -FY, f], [FX, FY, f], [-FX, FY, f]], n: [0, 0, 1], as: [1, 0, 0], t: 0.6, colour: '#3f7d4a' });
  for (const [x, yl, w] of [[0, FY, 6], [-FX + 75, 170, 6], [FX - 75, 170, 6]]) b.cladding({ name: 'Field line', poly: [[x - w, -yl, f + 0.6], [x + w, -yl, f + 0.6], [x + w, yl, f + 0.6], [x - w, yl, f + 0.6]], n: [0, 0, 1], as: [1, 0, 0], t: 0.4, colour: '#ffffff' });
  const n = Math.ceil((2 * FX - 160) / 280);
  for (const s of [-1, 1]) for (let i = 0; i <= n; i++) b.screw({ pos: [-FX + 80 + (i * (2 * FX - 160)) / n, s * (FY - 22), zl - SUP], dir: [0, 0, 1], through: SUP, receive: T, insertion: 12, type: 'woodScrew', label: 'support lath–field (from below)' });
  b.end();
}

/** Floor of the two catch boxes, between the legs. */
function catchBoxes({ p, b, FY, T, xl, xe, f }) {
  const zl = f - T, kind = p.sheet, y = FY - LEG;
  for (const s of [-1, 1]) {
    b.begin('Floor of the catch box', 'sheet on a lath under it, between the legs');
    const [x0, x1] = s > 0 ? [xl, xe] : [-xe, -xl], lath = s > 0 ? [xe - S, xe] : [-xe, -xe + S];
    b.block({ name: 'Catch box lath', section: '28x45', min: [lath[0], -y, zl - SUP], max: [lath[1], y, zl] });
    b.sheet({ name: 'Catch box floor', kind, thickness: T, visible: 'upper', min: [x0, -y, zl], max: [x1, y, f], remark: 'felt on top, so the ball stays quiet and does not bounce back' });
    for (const e of [-1, 0, 1]) {
      b.screw({ pos: [(lath[0] + lath[1]) / 2, e * (y - 50), zl - SUP], dir: [0, 0, 1], through: SUP, receive: T, insertion: 12, type: 'woodScrew', label: 'lath–catch box floor (from below)' });
      b.screw({ pos: [s * (xe - S), e * (y - 90) + 20, zl - SUP / 2], dir: [s, 0, 0], through: S, receive: S, insertion: 33, type: 'structuralScrew5', label: 'lath–end rail (from inside)' });
    }
    // under the goal wall a cross lath joins the field and the floor of the catch box
    const xc = s * (xl - 2);
    b.block({ name: 'Cross lath', section: '28x70', min: [xc - 35, -y, zl - SUP], max: [xc + 35, y, zl], remark: 'glue and screw it under the seam' });
    for (const e of [-1, -0.33, 0.33, 1]) b.screw({ pos: [s * (xl + 18), e * (y - 40), zl - SUP], dir: [0, 0, 1], through: SUP, receive: T, insertion: 12, type: 'woodScrew', label: 'cross lath–catch box floor (from below)' });
    b.end();
  }
  b.article('feltPads', 1, 'for the floor of the two catch boxes');
}

/** Goal wall: two blocks beside the goal and a rail over them, screwed from below through the field, and from behind to the legs. */
function goalWall({ p, b, FX, FY, T, xl, f }, s) {
  const [x0, x1] = s > 0 ? [FX, xl] : [-xl, -FX], xm = s * (FX + S / 2), zg = f + GOAL.h, side = FY - GOAL.w / 2;
  b.begin('Goal wall', 'two blocks with a rail over them; the goal is what stays open between them');
  for (const t of [-1, 1]) {
    b.block({ name: 'Goal block', section: '45x95', rip: GOAL.h, ripCuts: 1, visible: 'front', min: [x0, t > 0 ? GOAL.w / 2 : -FY, f], max: [x1, t > 0 ? FY : -GOAL.w / 2, zg] });
    for (const d of [0.22, 0.78]) b.screw({ pos: [xm + (d < 0.5 ? -8 : 8), t * (GOAL.w / 2 + side * d), f], dir: [0, 0, 1], through: GOAL.h, receive: 70, insertion: 45, type: 'structuralScrew6', label: 'goal block–goal rail (from below, before they go on the field)' });
    for (const d of [0.4, 0.62]) b.screw({ pos: [xm + (d < 0.5 ? 8 : -8), t * (GOAL.w / 2 + side * d), f - T], dir: [0, 0, 1], through: T, receive: GOAL.h, insertion: 50, type: 'structuralScrew5', label: 'field–goal block (from below)' });
  }
  b.block({ name: 'Goal rail', section: '45x70', visible: 'upper', min: [x0, -FY, zg], max: [x1, FY, p.height], remark: 'top flush with the long sides' });
  b.end();
  // from behind through the leg into the goal rail, above the end rail
  for (const t of [-1, 1]) for (const dz of [24, 36]) b.screw({ pos: [s * (xl + LEG), t * (FY - LEG / 2 - 30), zg - 10 + dz - (t > 0 ? 4 : 0)], dir: [-s, 0, 0], through: LEG, receive: S, insertion: 35, type: 'structuralScrew6', label: 'leg–goal rail (from behind)' });
}

/** The bought set: rods, men, handles, bearings (only shown) and what belongs to it. */
function rods({ p, b, FY, f, zr, xs }) {
  const ring = (x, z, r, n = 10) => Array.from({ length: n }, (_, i) => /** @type {[number, number]} */ ([x + r * Math.cos((2 * Math.PI * i) / n), z + r * Math.sin((2 * Math.PI * i) / n)]));
  const bar = (name, x, y0, y1, r, colour) => b.cladding({ name, poly: ring(x, zr, r).map(([u, z]) => [u, y0, z]), n: [0, 1, 0], as: [1, 0, 0], t: y1 - y0, colour });
  for (const [i, x] of xs.entries()) {
    const [n, team] = RODS[i], { L, c } = KIND[n], e = team ? 1 : -1, yo = FY + S, far = -e * (yo + 30), near = far + e * L;      // the handle on the side of its team
    bar('Rod', x, Math.min(far, near), Math.max(far, near), ROD / 2, '#b9bfc4');
    bar('Handle', x, Math.min(near - e * 110, near), Math.max(near - e * 110, near), 15, '#26282b');
    for (const t of [-1, 1]) bar('Bearing', x, t > 0 ? yo : -yo - 4, t > 0 ? yo + 4 : -yo, p.bearing / 2 + 7, '#26282b');
    for (let m = 0; m < n; m++) {
      const y = (m - (n - 1) / 2) * c;
      b.cladding({ name: 'Player', poly: [[x - 7, y - 11, f + 4], [x + 7, y - 11, f + 4], [x + 9, y - 11, zr + 8], [x - 9, y - 11, zr + 8]], n: [0, 1, 0], as: [1, 0, 0], t: 22, colour: TEAM[team] });
      b.cladding({ name: 'Player', poly: ring(x, zr + 18, 10).map(([u, z]) => [u, y - 9, z]), n: [0, 1, 0], as: [1, 0, 0], t: 18, colour: '#d9b08c' });
    }
  }
  b.article('footballRods', 1, '2 rods with 5 holes, 4 with 3 and 2 with 2; the goalkeeper rod gets three men, so he reaches the corners');
  b.article('footballMen', 2, 'two sets of 13 in two colours');
  b.article('footballBearings', 1, 'one from each side in every hole, with a rubber buffer on the inside');
  b.article('footballHandles', 1, 'eight handles, end caps and six balls');
  b.article('lineTape', 1, 'for the lines on the field');
}

/** A player who leans on a side; a heavy rail over the length of the table. */
function checks({ p, b, FY, xl }) {
  b.bending({ name: 'Long side (someone of 100 kg sitting on it)', L: 2 * xl, t: SIDE, w: S, P: 1000 });
  b.tilt({ name: 'a player pushing against the side (150 N)', P: 150, armLoad: p.height, armWeight: FY, extraKg: 14, advice: 'Lower the table or make the field wider.' });

}

/** Info, messages, sizes, steps. */
function texts({ p, b, FX, FY, X, f, zr, xs }) {
  const H = p.height, edge = X - 3.5 * GAP, reach = KIND[2].L - 2 * (FY + S) - 110;
  b.infoLine('Outside dimension (L × W × H)', `${2 * X} × ${2 * (FY + S)} × ${H} mm`);
  b.infoLine('Playing field', `${2 * FX} × ${2 * FY} mm, goals ${GOAL.w} × ${GOAL.h} mm`);
  b.infoLine('Rods', template('8 × Ø16 mm, {d} mm apart, first one {e} mm from the end of the long side', { d: GAP, e: edge }));
  b.infoLine('Space for playing', template('± {l} × {w} m', { l: ((2 * X + 600) / 1000).toFixed(1), w: ((2 * (FY + S) + 2 * 900) / 1000).toFixed(1) }));
  b.message('info', 'Buy the set of rods, men and bearings first and measure it: length of the rods, hole for the bearings and height of the men decide three settings here.');
  if (2 * (FY + S) > 790) b.message('warning', 'Field: with rods of a standard set this table is too wide; the men no longer reach both sides.');
  b.message('info', template('The rods stick out up to {n} mm on the other side when a player pushes them in: keep small children and faces away from the sides, or buy telescopic rods.', { n: reach }));
  b.message('info', 'Sheet for the field on purpose: boards move with the seasons and every seam turns the ball. One piece, dead flat, is what the game needs.');
  // the chain of rods under the front view
  b.size('front', [-X, 0, H], [-X + edge, 0, H], 'h', 'upper', 0);
  for (let i = 1; i < xs.length; i++) b.size('front', [xs[i - 1], 0, H], [xs[i], 0, H], 'h', 'upper', 0);
  b.size('front', [xs[7], 0, H], [X, 0, H], 'h', 'upper', 0);
  b.size('front', [-X, 0, H], [X, 0, H], 'h', 'upper', 1);
  b.size('front', [-X, 0, 0], [-X, 0, H], 'v', 'left', 1); b.size('front', [-X, 0, zr], [-X, 0, H], 'v', 'left', 0);
  b.size('front', [X, 0, 0], [X, 0, f], 'v', 'right', 0);
  b.size('side', [0, -FY - S, 0], [0, FY + S, 0], 'h', 'lower', 0);
  b.size('upper', [-FX, 0, 0], [FX, 0, 0], 'h', 'lower', 0);
  b.step('Clamp the two long sides together, mark the eight rods on them and drill a 3 mm hole through both at every cross. Take them apart and drill the holes for the bearings from both faces towards the middle, so nothing splinters.');
  b.step('Screw the support laths to the long sides from inside. Saw the field to size, paint it in two thin coats and put the lines on: centre line, centre circle and the two goal areas.');
  b.step('Bolt the two end frames together: legs, end rail and low rail. Drill with the parts clamped, so the bolts fit tight.');
  b.step('Lay the field upside down and screw the goal walls to it from below, the blocks first to their rail. Glue the cross laths under the ends with the floor of the catch boxes.');
  b.step('Bolt the long sides to the end frames, slide the field between them on the support laths and screw it from below. Then screw the legs to the goal rails from behind.');
  b.step('Press the bearings in, push each rod through one side, slide buffer and men on, and then through the other side. Fix the men in line, all feet pointing down, and put on the handles: both teams have theirs on their own side.');
  b.step('Turn the levelling feet until a ball lies still in the middle of the field. Oil the rods with a little silicone oil.');
}
