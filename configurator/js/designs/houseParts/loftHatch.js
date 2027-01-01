// Insulated loft hatch: a plywood shaft through the ceiling and the loft insulation, with a rim on top, and an insulated lid on it that
// opens upwards on two hinges. The long rims are wider than the hole: they go on from the loft, above the joists.
// Its weight presses the draught strip shut. Mitred architrave on the ceiling.
import { axes } from '../../blocks/basis.js';
import { LAMBDA, reportU, uLayers, uWeighted } from '../../blocks/insulation.js';
import { hinge } from '../../blocks/lid.js';
import { finishParameter, number } from '../../blocks/parameters.js';
import { orderHouseFixings } from './fixings.js';

const PT = 15, S = 45, OUT = PT + S;                        // plywood of the shaft, posts and rim; lid flush with the rim
const LT = 34, LH = 70, UNDER = 12, UPPER = 9, PIR = 30;    // lid: laths on edge, plywood below and above, two layers of insulation
const ARC = { size: '12x70', t: 12, w: 70, back: 5 }, ABOVE = 60, FREE = 20;   // architrave; rim above the insulation, and above the joists (room for the drill)

export default {
  id: 'loftHatch', name: 'Insulated loft hatch', sv: 'Isolerad vindslucka', category: 'Stairs, walls & floors', outside: false,
  description: 'Airtight way to the loft: a shaft as high as the insulation, a lid with 60 mm PIR on a draught strip, hinges, two locking stays and a mitred architrave on the ceiling.',
  parameters: [
    number('width', 'Clear width', 450, 800, 600, { hint: 'between the joists: 30 mm more on both sides together, and room for wedges' }),
    number('length', 'Clear length', 600, 1100, 850),
    number('insulation', 'Insulation in the loft', 150, 500, 300, { hint: 'the shaft rises 60 mm above it' }),
    number('joists', 'Height of the joists', 120, 300, 220, { hint: 'the rim has to lie above them' }),
    number('ceiling', 'Thickness of the ceiling', 10, 50, 25, { step: 1, hint: 'plasterboard, battens and boards together' }),
    finishParameter('paint'),
  ],
  groups: () => ['structural', 'joinery'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const k = { p, b, A: axes(b), X: p.width / 2, Y: p.length / 2, zr: p.ceiling + Math.max(p.insulation + ABOVE, p.joists + FREE + S) };
    shaft(k); longRims(k); lid(k); architrave(k); house(k); orderHouseFixings(b); finish(k);
  },
};

const row = (/** @type {number} */ a, /** @type {number} */ e, /** @type {number} */ max) => { const n = Math.max(2, Math.ceil((e - a) / max) + 1); return Array.from({ length: n }, (_, i) => a + (i * (e - a)) / (n - 1)); };

/** What goes through the hole as one piece: four plywood walls on posts outside, with the rims on the short sides. */
function shaft(k) {
  const { b, A, X, Y, zr } = k, yo = Y + OUT, zs = row(40, zr - S - 30, 180), both = [-1, 1];
  b.begin('Shaft', 'plywood walls on corner posts outside and a rim on both short sides; all screws from the outside');
  for (const e of both) b.sheet({ name: 'Short wall', kind: 'plywood', thickness: PT, min: [-X, e < 0 ? -Y - PT : Y, 0], max: [X, e < 0 ? -Y : Y + PT, zr], visible: 'front', remark: 'the good side to the opening' });
  for (const s of both) for (const e of both) {
    const x = s < 0 ? -X : X - S, y = e < 0 ? -yo : Y + PT;
    A.block('Corner post', '45x45', [x, y, 0], [x + S, y + S, zr - S], { remark: 'outside the shaft, in the corner' });
    for (const z of zs) {
      A.screw([s * (X + PT), y + S / 2 - e * 8, z], [-s, 0, 0], { through: PT, receive: S, insertion: 30, type: 'woodScrew', label: 'long wall–corner post (from outside, + glue)' });
      A.screw([x + S / 2 - s * 10, e * yo, z + 14], [0, -e, 0], { through: S, receive: PT, insertion: 9, type: 'woodScrew', label: 'corner post–short wall (from outside, + glue)' });
    }
  }
  for (const s of both) b.sheet({ name: 'Long wall', kind: 'plywood', thickness: PT, min: [s < 0 ? -X - PT : X, -yo, 0], max: [s < 0 ? -X : X + PT, yo, zr], visible: 'front', remark: 'the good side to the opening' });
  for (const e of both) {
    A.block('Short rim', '45x45', [-X, e < 0 ? -yo : Y + PT, zr - S], [X, e < 0 ? -Y - PT : yo, zr]);
    for (const u of row(-X + 60, X - 60, 200)) A.screw([u, e * yo, zr - S / 2], [0, -e, 0], { through: S, receive: PT, insertion: 9, type: 'woodScrew', label: 'rim–shaft wall (from outside, + glue)' });
  }
  b.glue(10);
  b.end();
}

/** Rims on the long sides: wider than the hole, so fitted from the loft once the shaft hangs. */
function longRims(k) {
  const { b, A, X, Y, zr } = k, yo = Y + OUT;
  b.begin('Long rims', 'from the loft, above the joists, when the shaft is in its place');
  for (const s of [-1, 1]) {
    A.block('Long rim', '45x45', [s < 0 ? -X - OUT : X + PT, -yo, zr - S], [s < 0 ? -X - PT : X + OUT, yo, zr]);
    for (const v of row(-Y + 40, Y - 40, 200)) A.screw([s * (X + OUT), v, zr - S / 2], [-s, 0, 0], { through: S, receive: PT, insertion: 9, type: 'woodScrew', label: 'rim–shaft wall (from outside, + glue)' });
    for (const e of [-1, 1]) A.screw([s * (X + OUT), e * (yo - S / 2), zr - S / 2], [-s, 0, 0], { through: S + PT, receive: 200, insertion: 50, type: 'structuralScrew5', label: 'rim corner' });
  }
  b.glue(2);
  b.end();
}

/** Mitred architrave on the underside of the ceiling, over the edge of the plywood and the gap round it. */
function architrave(k) {
  const { b, X, Y } = k, { size, t, w, back } = ARC, x = X + back, y = Y + back, G = { groups: ['joinery'], visible: 'lower', angleA: 45, angleB: 45, remark: 'both ends 45° mitre; glue and nail to the edge of the plywood and through the ceiling' };
  b.begin('Architrave', 'mitred at the corners');
  for (const s of [-1, 1]) {
    b.part({ name: 'Long architrave', section: size, poly: [[s * x, -y, -t], [s * x, y, -t], [s * (x + w), y + w, -t], [s * (x + w), -y - w, -t]], n: [0, 0, 1], as: [0, 1, 0], length: 2 * (y + w), ...G });
    b.part({ name: 'Short architrave', section: size, poly: [[-x, s * y, -t], [x, s * y, -t], [x + w, s * (y + w), -t], [-x - w, s * (y + w), -t]], n: [0, 0, 1], as: [1, 0, 0], length: 2 * (x + w), ...G });
    // pairs of nails: one in the edge of the plywood, one through the ceiling
    const nail = (/** @type {number} */ u, /** @type {number} */ v) => b.hole({ pos: [u, v, -t], dir: [0, 0, 1], d: 1.6, L: 40, label: 'finishing nail (dyckert) + glue' });
    for (const v of row(-Y + 40, Y - 40, 250)) for (const q of [PT / 2, back + w - 12]) nail(s * (X + q), v);
    for (const u of row(-X + 40, X - 40, 250)) for (const q of [PT / 2, back + w - 8]) nail(u, s * (Y + q));
    for (const e of [-1, 1]) b.glueSeamLine([s * x, e * y, -t], [s * (x + w), e * (y + w), -t]);
  }
  b.article('panelPin', 1, 'architrave');
  b.end();
}

/** Lid: laths between two sheets of plywood, filled with PIR; hinges, handle and stays. */
function lid(k) {
  const { b, A, X, Y, zr } = k, x = X + OUT, y = Y + OUT, z1 = zr + UNDER, z2 = z1 + LH, bar = Y > 400;
  b.newUnit();
  b.begin('Lid', 'laths between two sheets of plywood, filled with insulation; draught strip on the rim');
  for (const s of [-1, 1]) {
    A.block('Long lid lath', '34x70', [s < 0 ? -x : x - LT, -y, z1], [s < 0 ? -x + LT : x, y, z2]);
    A.block('Short lid lath', '34x70', [-x + LT, s < 0 ? -y : y - LT, z1], [x - LT, s < 0 ? -y + LT : y, z2]);
    for (const e of [-1, 1]) for (const z of [18, 52]) A.screw([s * x, e * (y - LT / 2), z1 + z], [-s, 0, 0], { through: LT, receive: 200, insertion: 46, type: 'structuralScrew5', label: 'corner of the lid laths' });
  }
  if (bar) { A.block('Middle lid lath', '34x70', [-x + LT, -LT / 2, z1], [x - LT, LT / 2, z2]); for (const s of [-1, 1]) for (const z of [18, 52]) A.screw([s * x, 0, z1 + z], [-s, 0, 0], { through: LT, receive: 200, insertion: 46, type: 'structuralScrew5', label: 'middle lath of the lid' }); }
  b.sheet({ name: 'Lid underside', kind: 'plywood', thickness: UNDER, min: [-x, -y, zr], max: [x, y, z1], visible: 'front', remark: 'the good side down' });
  b.sheet({ name: 'Lid top', kind: 'plywood', thickness: UPPER, min: [-x, -y, z2], max: [x, y, z2 + UPPER] });
  // from below in the edge that lies on the rim: no head in sight when the hatch is closed
  const put = (/** @type {number} */ u, /** @type {number} */ v) => {
    A.screw([u, v, zr], [0, 0, 1], { through: UNDER, receive: LH, insertion: 23, type: 'woodScrew', label: 'lid underside–lath (+ glue)' });
    A.screw([u, v, z2 + UPPER], [0, 0, -1], { through: UPPER, receive: LH, insertion: 26, type: 'woodScrew', label: 'lid top–lath (+ glue)' });
  };
  for (const s of [-1, 1]) { for (const v of row(-y + 50, y - 50, 200)) put(s * (x - LT / 2), v); for (const u of row(-x + 90, x - 90, 200)) put(u, s * (y - LT / 2)); }
  const cells = bar ? [[-y + LT, -LT / 2], [LT / 2, y - LT]] : [[-y + LT, y - LT]];
  for (const [a, e] of cells) b.cladding({ name: 'Insulation PIR 2 × 30', poly: [[-x + LT, a], [x - LT, a], [x - LT, e], [-x + LT, e]].map(([u, v]) => [u, v, z1]), n: [0, 0, 1], as: [1, 0, 0], t: 2 * PIR, colour: '#e9e3b8', kg: (2 * (x - LT) * (e - a) * 2 * PIR * 33) / 1e9 });
  b.article('pir30', Math.ceil((2 * 4 * (x - LT) * (y - LT)) / 1e5) / 10, 'two layers with staggered joints in the lid');
  b.article('sealStrip', Math.ceil((4 * (X + Y) + 180) / 6000), 'two rows on the rim, with closed corners');
  b.glue(8);
  for (const s of [-1, 1]) hinge(b, { kind: 'teeHinge', pos: [s * (X - S / 2), y, zr], n: [0, 1, 0], as: [0, 0, 1], hingeAxis: [1, 0, 0], explanation: 'one blade on the rim and the post, the other on the lath of the lid' });
  b.hardware({ id: 'pullHandle', pos: [0, -Y + 70, zr], n: [0, 0, -1], as: [1, 0, 0], size: [160, 22, 4], label: 'handle', explanation: 'on the underside, bolted through the plywood: pull the lid shut with it' });
  b.end();
  for (const s of [-1, 1]) b.hardware({ id: 'hatchStay', pos: [s * x, 0, zr - S / 2], n: [s, 0, 0], as: [0, 1, 0], size: [260, 18, 5], label: 'locking stay', explanation: 'one on each side, between rim and lid: locks by itself when the lid stands at ± 100°' });
  const m2 = (4 * x * y) / 1e6, wood = ((4 * y + (bar ? 6 : 4) * (x - LT)) * LT * LH) / 1e9;
  Object.assign(k, { x, y, zl: z2 + UPPER, kg: Math.round(480 * (wood + (m2 * (UNDER + UPPER)) / 1000) + m2 * 2), m2, wood });
}

/** Screws into the joists and trimmers, and the ceiling to show how it lies. */
function house(k) {
  const { b, p, X, Y } = k, zs = [p.ceiling + 40, p.ceiling + Math.min(110, p.joists - 55)];   // both inside the height of the joists
  for (const s of [-1, 1]) for (const z of zs) {
    for (const y of row(-Y + 80, Y - 80, 400)) b.hole({ pos: [s * X, y, z], dir: [s, 0, 0], d: 6, L: PT, label: 'structural screw 6 × 80 into the joist, with a wedge behind the wall' });
    for (const e of [-1, 1]) b.hole({ pos: [e * (X - 12), s * Y, z + 20], dir: [0, s, 0], d: 6, L: PT + S, label: 'structural screw 6 × 120 into the trimmer, through the corner post' });
  }
  const x = X + PT + 5, y = Y + OUT + 5, g = 220, c = p.ceiling;
  for (const q of [[-x - g, -y - g, x + g, -y], [-x - g, y, x + g, y + g], [-x - g, -y, -x, y], [x, -y, x + g, y]]) {
    b.cladding({ name: 'Ceiling that is already there (for orientation)', poly: [[q[0], q[1], 0], [q[2], q[1], 0], [q[2], q[3], 0], [q[0], q[3], 0]], n: [0, 0, 1], as: [1, 0, 0], t: c, colour: '#dcdcdc', seeThrough: 0.5, kg: 0 });
  }
}

/** U-value, weight, sizes, safety and steps. */
function finish(k) {
  const { p, b, X, Y, x, y, zr, zl, kg, m2, wood } = k, hole = [2 * (X + PT) + 10, 2 * (Y + OUT) + 10];
  const lathArea = (wood * 1e9) / LH / 1e6, core = uLayers([[UNDER + UPPER, LAMBDA.wood], [2 * PIR, LAMBDA.pir]]), edge = uLayers([[UNDER + UPPER + LH, LAMBDA.wood]]);
  const { U } = uWeighted([{ name: 'insulation', A: m2 - lathArea, U: core }, { name: 'laths', A: lathArea, U: edge }], [{ l: (4 * (X + Y)) / 1000, psi: 0.05 }]);
  reportU(b, { what: 'of the lid', U, parts: [['insulation', core], ['laths', edge]] });
  b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
  b.size('front', [-x, 0, zl], [x, 0, zl], 'h', 'upper', 0);
  b.size('front', [x, 0, 0], [x, 0, zr], 'v', 'right', 0);
  b.size('side', [0, -Y, 0], [0, Y, 0], 'h', 'lower', 0);
  b.size('side', [0, -y, zl], [0, y, zl], 'h', 'upper', 0);
  b.infoLine('Hole between joists and trimmers', `${hole[0]} × ${hole[1]} mm, 5 mm for wedges on every side`);
  b.infoLine('Height of the shaft', `${Math.round(zr)} mm, the rim ${Math.round(zr - S - p.ceiling - p.joists)} mm above the joists`);
  b.infoLine('Clear opening', `${p.width} × ${p.length} mm`);
  b.infoLine('Weight of the lid', `± ${kg} kg, ± ${Math.round(kg / 2)} kg in the hand when you push it open`);
  b.infoLine('Free height above the hatch', `± ${Math.round((zr + 2 * y) / 10) * 10} mm above the ceiling, for the open lid`);
  b.message('info', 'Never saw through a joist or the bottom chord of a roof truss for a hatch without a structural engineer: that is the bearing structure of the roof. A trimmer on both short sides, carried by whole joists, has to be there first.');
  b.message('info', 'Airtight on the warm side: tape the vapour barrier of the ceiling to the outside of the shaft all round. Warm, damp air that leaks past a hatch gives mould in the loft.');
  b.message('info', 'Falls: use a ladder that hooks on or stands in a groove, at 65–75°, and open the lid from a step where you still have both feet firm. Let both stays lock before you climb on, and never stand on the closed lid: it is not a floor.');
  b.message('info', 'A hatch in a fire-separating ceiling (flats, a garage below) needs a tested fire hatch: do not use this one there.');
  b.step(`Find the joists, and look for cables in the ceiling. Frame a hole of ${hole[0]} × ${hole[1]} mm with trimmers, and cut the ceiling to the same size.`);
  b.step('Glue and screw the corner posts to the short walls and then the long walls to the posts. Add the rim on the two short sides, flush with the top. Leave the long rims off: with them the shaft is wider than the hole.');
  b.step('Lift the shaft into the hole, flush with the underside of the ceiling. Wedge it square and screw it through the walls into joists and trimmers; fill the heads. Tape the vapour barrier to it.');
  b.step('Climb into the loft and glue and screw the two long rims on from outside: they lie above the joists. Plane the whole rim flat, because the draught strip has to touch all round.');
  b.step('Screw the laths of the lid together, glue the underside on, fill it with two layers of insulation, press them tight and glue the top on. Screw the underside only along the edge that lies on the rim. Bring the lid up through the shaft on its side.');
  b.step('Stick two rows of draught strip on the rim. Hang the lid on the two hinges, fit the handle and both stays and try them ten times from the ladder.');
  b.step('Saw the architrave in mitre, 5 mm back from the inside of the shaft, and glue and nail it on. Fill, sand and paint shaft, underside and architrave.');
  b.step('Lay the loft insulation against the shaft all round, up to just below the rim.');
}
