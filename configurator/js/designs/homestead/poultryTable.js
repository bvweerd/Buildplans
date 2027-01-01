// Slaughter and plucking table for poultry: killing cones hang over stainless pans with a drain to a bucket, beside them a washable
// worktop with a splash back and hooks for plucking, and a low stand for the scalding pan.
// Law: SJVFS 2020:22 (reprint of 2019:8) chapter 5 section 1 (cones allowed), 7 sections 3 and 18 (stunning), 8 section 3 (bleeding).
import { axes, cornerCleat, distribution } from '../../blocks/basis.js';
import { LEG, legFrame, RAIL } from '../../blocks/legFrame.js';
import { END, PAN, panTable, PITCH, RH } from '../../blocks/panTable.js';
import { finishParameter, number } from '../../blocks/parameters.js';
import { boxShape, roundShape } from '../../blocks/roundShape.js';

const TEXT = { deep: 'Blood pan', catches: 'catches blood and rinsing water', stands: 'feathers and clots stay in it' };
const UW = 70, UT = 45, CR = 95, CONE = { top: 115, low: 45, l: 430 }, OVER = 110;   // upright; cone rail; cone; room over the pan
const TOPS = {
  hdpe: { label: 'white cutting board plastic (HDPE), 10 mm', article: 'hdpeSheet', t: 10, colour: '#eef0ee' },
  stainless: { label: 'stainless steel sheet on the boards', article: 'stainlessTop', t: 2, colour: '#c9ced2' },
};
const HOOKS = 1780, TOP = 1850;

export default {
  id: 'poultryTable', name: 'Slaughter and plucking table for poultry', sv: 'Slakt- och plockbord för höns', category: 'Animals', outside: false,
  description: 'One place for the whole job when you keep chickens for your own table: killing cones over pans with a drain, a washable worktop with a splash back, hooks to pluck at eye level and a stand for the scalding pan.',
  parameters: [
    { id: 'pans', label: 'Killing cones (each over its own pan)', group: 'Dimensions', type: 'number', min: 1, max: 3, step: 1, defaultValue: 2 },
    number('worktop', 'Worktop beside the cones', 500, 1200, 800, { step: 50 }),
    number('height', 'Working height', 800, 950, 900, { hint: 'about 100 mm below your elbow' }),
    { id: 'top', label: 'Worktop surface', group: 'Material', type: 'choice', defaultValue: 'hdpe', options: Object.entries(TOPS).map(([value, t]) => ({ value, label: t.label })) },
    { id: 'hooks', label: 'Plucking hooks', group: 'Layout', type: 'tick', defaultValue: true },
    { id: 'scald', label: 'Stand for the scalding pan', group: 'Layout', type: 'tick', defaultValue: true },
    finishParameter('linseedOil'),
  ],
  groups: () => ['structural', 'planed', 'deckingBoards_spruce', 'batten'],
  fixMat: () => 'stainless_a2',
  build(p, b) {
    const k = panTable(b, { ...p, shelf: true }, TEXT), S = TOPS[p.top] ?? TOPS.hdpe;
    surface(k, S);
    rear(k, S);
    drains(k);
    if (p.scald) scaldStand(k);
    report(k);
  },
};

/** Washable sheets over the boards on both sides of the pans; the pans hang lower, so water runs into them. */
function surface({ b, X, Y, H, u0, uR }, S) {
  for (const [a, c] of [[-X, u0 - 14], [uR + 14, X]]) boxShape(b, 'Washable top', [a, -Y, H], [c, Y, H + S.t], S.colour);
  const area = (X - uR + u0 + X) * 2 * Y / 1e6;
  b.article(S.article, S.article === 'hdpeSheet' ? Math.ceil(area * 10) / 10 : Math.ceil((2 * X - uR + u0) / 1200), 'two pieces on the boards beside the pans, edges sealed with silicone');
  if (S.t >= 10) b.article('houseScrew5', Math.ceil(area / 0.04), 'white sheet on the boards, from below: 5 × 35');
  b.article('sanitarySealant', 1, 'round the edges of the top and along the splash back');
}

/** Uprights bolted to the rear rails, the cone rail, the splash back below it and the hook rail at the top. */
function rear(k, S) {
  const { p, b, X, Y, zt, H, u0, uR } = k, zc = H + OVER + CONE.l - 30, top = p.hooks ? TOP : zc + CR, ui = X - END - UW;
  const us = [u0, u0 + p.pans * PITCH, ui];       // beside the pan bearers, so the bolts and nuts stay clear of them
  b.begin('Rear frame', 'uprights with the cone rail, the splash back and the hook rail');
  for (const u of us) {
    b.block({ name: 'Upright', section: '45x70', min: [u, Y, 160], max: [u + UW, Y + UT, top], chamfer: { direction: [0, 1, 1], size: 20 } });
  }
  const rail = (name, z) => {
    b.block({ name, section: '45x95', min: [u0, Y - RAIL, z], max: [ui + UW, Y, z + CR], visible: 'front', remark: 'round over the edges' });
    for (const u of us) for (const [du, dz] of [[18, 25], [52, 70]]) b.screw({ pos: [u + du, Y + UT, z + dz], dir: [0, -1, 0], through: UT, receive: RAIL, insertion: 35, type: 'structuralScrew5', label: 'upright–rail (from behind)' });
  };
  rail('Cone rail', zc);
  if (p.hooks) rail('Hook rail', TOP - CR);
  boxShape(b, 'Splash back', [u0, Y - 3, H + S.t], [ui + UW, Y, zc], '#f4f5f3');
  for (let i = 0; i < p.pans; i++) {
    const u = u0 + i * PITCH + (PITCH - RAIL) / 2, y = Y - RAIL - CONE.top - 4, zTop = zc + CR - 15;
    b.hardware({ id: 'killingCone', pos: [u, Y - RAIL, zTop - 25], n: [0, -1, 0], as: [1, 0, 0], size: [120, 40, 3], colour: '#b9c0c5', label: 'killing cone', explanation: 'two screws 6 × 40 through its back plate into the cone rail; lifts off to wash' });
    for (const s of [-1, 1]) b.hole({ pos: [u + s * 48, Y - RAIL, zTop - 25], dir: [0, 1, 0], d: 4, L: 36, label: 'screw 6 × 40 of the killing cone' });
    cone(b, [u, y, zTop]);
  }
  if (p.hooks) {
    const a = uR + 60, c = ui + UW - 60, n = Math.max(2, Math.floor((c - a) / 300) + 1);
    for (let i = 0; i < n; i++) b.hardware({ id: 'pluckingHook', pos: [a + (i * (c - a)) / (n - 1), Y - RAIL, HOOKS + 20], n: [0, -1, 0], as: [0, 0, 1], size: [60, 30, 25], colour: '#aab1b6', label: 'plucking hook', explanation: 'on the hook rail over the worktop; the feet hang in the two slots' });
  }
  b.end();
  for (const u of us) for (const [z, dz] of [[200, [24, 24]], [zt - RH, [25, 55]]]) for (const [i, d] of /** @type {number[]} */ (dz).entries()) b.bolt({ pos: [u + (i ? 50 : 20), Y + UT, /** @type {number} */ (z) + d], dir: [0, -1, 0], clamp: UT + RAIL, d: 8, label: 'upright–long rail' });
  for (const u of us) b.hole({ pos: [u + UW / 2, Y, top - (p.hooks ? CR : 0) - 60 - (p.hooks ? 0 : CR)], dir: [0, 1, 0], d: 6, L: UT, label: 'screw 6 × 100 into the wall, so the frame cannot tip when you pull at a hook' });
  b.article('houseScrew6', us.length, 'uprights to the wall (6 × 100)');
  b.article('houseScrew6', 2 * p.pans, 'killing cones on their rail (6 × 40)');
  b.article('pvcLining', Math.ceil((2 * (ui + UW - u0) * (zc - H)) / 1e5) / 10, 'splash back on the uprights, screwed at the edges and sealed to the top');
  Object.assign(k, { top, zc });
}

/** Cone, open at both ends (display). */
function cone(b, [x, y, z]) {
  const n = 20, ring = (r, i) => [r * Math.cos((2 * Math.PI * i) / n), r * Math.sin((2 * Math.PI * i) / n), 0];
  const poly = Array.from({ length: n }, (_, i) => ring(CONE.top, i).map((v, a) => v + [x, y, z][a]));
  const translate = Array.from({ length: n }, (_, i) => ring(CONE.low - CONE.top, i));
  b.cladding({ name: 'Killing cone', poly, n: [0, 0, -1], as: [1, 0, 0], t: CONE.l, translate, colour: '#c3c9cd', kg: 0 });
}

/** Waste valve in every pan, a hose to the bucket on the shelf. */
function drains({ p, b, zt, u0 }) {
  for (let i = 0; i < p.pans; i++) {
    const u = u0 + i * PITCH + (PITCH - RAIL) / 2;
    roundShape(b, 'Waste valve', [u, 0, zt - PAN.deep - 45], 2, 22, 45, '#8d9296');
    roundShape(b, 'Bucket', [u, 0, 299], 2, 135, 280, '#d9dcdc');
  }
  b.article('wasteValve', p.pans, 'in a hole Ø45 in the bottom of the closed pan; the bucket stands under it');
  b.article('bucketFood', p.pans + 1, 'one under every pan, one for the giblets');
}

/** Low, separate stand: a pan of 25–30 l stands on it with its rim at elbow height. */
function scaldStand(k) {
  const { b, X, Y } = k, w = 250, h = 420, T = 28, zt = h - T, A = axes(b, { o: [X + 260 + w, 0, 0] });
  b.newUnit();
  b.begin('Scalding stand', 'low stand on its own legs beside the table');
  legFrame(A, { X: w, Y: w, top: zt, rails: [{ name: 'Stand', z: zt - RH, h: RH }], remark: 'treat the foot with end-grain preservative' });
  const yi = w - RAIL, u1 = w - END - 4, c = [-1, 1].map((d) => cornerCleat(A, { name: 'Stand cleat', u0: -u1 + 24, u1: u1 - 24, v: d * yi, side: -d, z: zt, outside: false, receive: RAIL, label: 'corner cleat–stand rail (+ glue)' }));
  // the outer boards lie beside the legs: they are held by a cleat on each end rail
  const B = axes(b, { o: [X + 260 + w, 0, 0], u: [0, 1, 0], v: [1, 0, 0] });
  const ends = [-1, 1].map((d) => cornerCleat(B, { name: 'Stand end cleat', u0: -yi + LEG + 2, u1: yi - LEG - 2, v: d * (w - RAIL), side: -d, z: zt, outside: false, receive: RAIL, label: 'corner cleat–stand rail (+ glue)' }));
  const rows = /** @type {any[]} */ (distribution(-w, w, 120, 6, 'equal'));
  for (const [i, q] of rows.entries()) {
    A.block('Stand board', '28x120', [q.a0, -w, zt], [q.a1, w, h], { groups: ['deckingBoards_spruce'], rip: q.rip, ripCuts: q.rip ? 1 : 0, visible: 'upper' });
    const lo = Math.max(q.a0 + 16, -u1 + 36), hi = Math.min(q.a1 - 16, u1 - 36);
    if (i === 0 || i === rows.length - 1) for (const v of [-60, 60]) ends[i ? 1 : 0].lower(v, { receive: T, label: 'stand board–cleat (from below)' });
    else for (const e of c) for (const u of [lo, hi]) if (hi - lo > 15) e.lower(u, { receive: T, label: 'stand board–cleat (from below)' });
  }
  b.end();
  roundShape(b, 'Scalding pan (not included)', [X + 260 + w, 0, h], 2, 190, 330, '#b8bfc4');
  b.article('thermometerProbe', 1, 'in the scalding water');
  k.right = X + 260 + 2 * w; k.Ys = Math.max(Y, w);
}

function report(k) {
  const { p, b, X, Y, H, L, zc, top } = k, right = k.right ?? X;
  b.bending({ name: 'Long rail (pans and a person leaning)', L: L - 2 * END, t: RH, w: RAIL, P: 0.5 * (p.pans * 20 + 90) * 9.81 });
  b.bending({ name: 'Cone rail (a cone with a bird of 6 kg in the middle)', L: X, t: RAIL, w: CR, P: 150 });
  b.tilt({ name: 'leaning on the front edge', P: 400, armLoad: 1, armWeight: Y });
  b.infoLine('Outside dimension (W × D × H)', `${Math.round(X + right)} × ${Math.round(2 * Y + UT)} × ${Math.round(top)} mm`);
  b.infoLine('Pans', `${p.pans} × GN 1/1 (530 × 325 mm): a perforated pan 65 mm deep in a closed one of ${PAN.deep} mm with a waste valve`);
  b.infoLine('Killing cone', `for chickens of 1.5–4 kg, ${2 * CONE.top} mm wide at the top; its lower end ${OVER} mm above the table`);
  b.message('info', 'Stun first: Swedish law (SJVFS 2019:8) requires it, also at home. For your own household a hard blow on the back of the head is allowed; the bird must lose consciousness at once. Check that it is stunned, put it in the cone straight away and open both carotid arteries. Learn it from somebody who can do it.');
  b.message('info', 'For your own use only. If you sell or give away the meat other rules apply: ask the county board (länsstyrelsen) and the municipality first.');
  b.message('info', 'Take the feed away at most 12 hours before slaughter, never the water. Keep the other birds out of sight, in the dark and quiet.');
  b.message('info', 'Scald at 60 °C for 45–60 seconds (young birds 55–58 °C): the feathers let go without the skin tearing. Hotter water cooks the skin. Pluck at once, on the hook.');
  b.message('info', 'Cool the bird to below 4 °C as fast as you can, in ice water or a fridge, within a few hours; let it rest a day there before you cook or freeze it. Keep the gut whole: rinse and disinfect at once if it tears.');
  b.message('info', 'Rinse with cold water first, then wash with hot water and washing-up liquid, and disinfect the top, the cones and the knives. Put 10 mm of packing under the legs at the right, so that water runs into the pans.');
  if (p.scald) b.message('info', 'Scalding water burns: a full pan weighs 25 kg or more, so fill and empty it where it stands. An electric preserving pan goes on a 230 V socket with a residual-current device (jordfelsbrytare); a gas burner only outdoors on the ground, never on this wooden stand.');
  b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
  b.size('front', [-X, 0, 0], [-X, 0, H], 'v', 'left', 0);
  b.size('front', [-X, 0, 0], [-X, 0, zc], 'v', 'left', 1);
  b.size('side', [0, -Y, 0], [0, Y + UT, 0], 'h', 'lower', 0);
  b.size('side', [0, Y + UT, 0], [0, Y + UT, top], 'v', 'right', 0);
  b.step('Cut the legs and rails; drill the bolt holes in the long rails and legs together. Bolt them, screw the end rails on and check the diagonals. Glue and screw the cross cleats on the end rails and on the two outer bearers now: later there is no room for the screwdriver. Screw the bearers between the long rails.');
  b.step('Glue and screw the cleats on the long rails, tops flush, and screw the boards on from below. Oil all timber on every side, the end grain twice.');
  b.step('Bolt the uprights to the rear rails and screw the cone rail and the hook rail on from behind. Screw every upright to the wall.');
  b.step('Lay the washable top on the boards: screw plastic on from below with short screws, glue steel down with silicone. Fix the splash back and seal every seam with silicone, so no water stays behind it.');
  b.step('Drill a hole of 45 mm in every closed pan, fit the waste valve and hang the pans in. Screw the cones on and hang the hooks.');
}
