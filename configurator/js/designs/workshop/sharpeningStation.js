// Sharpening station: a sturdy narrow table with a rim that keeps the water in, holders that clamp the stones, a strop and a
// rail behind it with a hole per chisel.
import { axes } from '../../blocks/basis.js';
import { finishParameter, number } from '../../blocks/parameters.js';
import { boxShape } from '../../blocks/roundShape.js';
import { SLOTS, workTable } from '../../blocks/workTable.js';

const T = 21, STONE = { l: 210, w: 70, h: 25 };

export default {
  id: 'sharpeningStation', name: 'Sharpening station', sv: 'Slipstation', category: 'Workshop', outside: false,
  description: 'Fixed place to sharpen chisels, planes and knives: a heavy table at the right height with a rim for the water, holders for the stones, a strop and a rail where the sharp tools stand safely.',
  parameters: [
    number('length', 'Length', 800, 1400, 1000, { step: 50 }), number('depth', 'Depth', 450, 650, 550, { step: 50 }),
    number('height', 'Working height', 750, 950, 850, { hint: 'about 100 mm below your elbow' }),
    { id: 'stones', label: 'Stone holders', group: 'Layout', type: 'number', min: 1, max: 4, step: 1, defaultValue: 3 },
    { id: 'rail', label: 'Rail for chisels', group: 'Layout', type: 'tick', defaultValue: true },
    finishParameter('lacquer'),
  ],
  groups: () => ['structural', 'planed', 'batten'],
  fixMat: () => 'stainless_a2',
  build(p, b) {
    const X = p.length / 2 - 20, Y = p.depth / 2 - 20, H = p.height, A = axes(b);
    b.glueName = 'glueLine_water';                          // water on the table: D4
    workTable(b, { X, Y, H, name: 'Table top' });
    rim(A, { X, Y, H, high: p.rail });
    const n = Math.min(p.stones, Math.floor((2 * X - 40) / 150));
    if (n < p.stones) b.adjusted(`Stone holders ${p.stones} → ${n}: they need 150 mm each to move your hands.`);
    for (let i = 0; i < n; i++) holder(b, -((n - 1) * 150) / 2 + i * 150 - 60, -45, H);
    strop(b, (n * 150) / 2 + 40, -45, H);
    b.bending({ name: 'Top between the bearers', L: 500, t: 45, w: 190, P: 1000 });
    b.tilt({ name: 'pulling a chisel back over the stone', P: 80, armLoad: H + 60, armWeight: Y, extraKg: 10, advice: 'Make the table deeper or fix it to the wall.' });
    b.infoLine('Outside dimension (W × D × H)', `${p.length} × ${p.depth} × ${H} mm`);
    b.infoLine('Stones', `${STONE.l} × ${STONE.w} mm: 400, 1000 and 6000 grit do nearly everything`);
    b.message('info', 'Flatten the back of a new chisel first, then grind 25° and hone at 30° until you feel a burr over the whole width; take it off on the strop, pulling away from the edge.');
    b.message('info', 'Put it against a wall: the hard push goes that way. Wipe the top dry after use and keep water stones free of frost. With a grinder on the table: wear eye protection, and no gloves near the wheel.');
    b.size('front', [-X - 20, 0, 0], [X + 20, 0, 0], 'h', 'lower', 0);
    b.size('front', [-X - 20, 0, 0], [-X - 20, 0, H], 'v', 'left', 0);
    b.size('side', [0, -Y - 20, 0], [0, Y + 20, 0], 'h', 'lower', 0);
    b.step('Cut the legs and rails; drill the bolt holes in the long rails and legs together. Bolt them, screw the end rails on and check the diagonals.');
    b.step('Screw the bearers between the long rails, tops flush, and the shelf on its cleats.');
    b.step('Glue the top boards with waterproof glue (D4), plane them flat.');
    b.step(SLOTS);
    b.step('Glue the front and rear rim on the top with waterproof glue. Glue the end rims only over the first 120 mm at the front and lay the rest on sanitary silicone: they lie across the grain. Seal the inside corner; varnish the top three times, also the edges.');
    if (p.rail) b.step('Drill the holes in the rail and glue it on the two blocks against the rear rim.');
    b.step('Make the stone holders: glue the stops on the base to the length of your own stone, with a wedge at one end. Glue leather on the strop board.');
  },
};

/** Rim round the top: front and ends low, the rear one high enough to carry the chisel rail. */
function rim(A, { X, Y, H, high }) {
  const { b } = A, x = X + 20, y = Y + 20, G = { glued: true, visible: 'front', remark: 'round over the edges' };
  b.begin('Rim', 'glued on the top; keeps the water in and tools on the table');
  // high: two boards on edge, so that the chisels hang free of the top
  for (const i of high ? [0, 1] : [0]) A.block('Rear rim', high ? '21x95' : '21x43', [-x, y - T, H + i * 95], [x, y, H + (high ? (i + 1) * 95 : 43)], G);
  b.glueSeamLine([-x + 20, y - T / 2, H], [x - 20, y - T / 2, H]);
  for (const s of [-1, 1]) {
    A.block('End rim', '15x27', [Math.min(s * x, s * (x - 15)), -y + 15, H], [Math.max(s * x, s * (x - 15)), y - T, H + 27], G);
    // across the grain of the top: glued at the front only, the rest lies on sealant, so the top can move
    b.glueSeamLine([s * (x - 7.5), -y + 20, H], [s * (x - 7.5), -y + 120, H]);
  }
  A.block('Front rim', '15x27', [-x, -y, H], [x, -y + 15, H + 27], G);
  b.glueSeamLine([-x + 20, -y + 7.5, H], [x - 20, -y + 7.5, H]);
  b.glue(4);
  b.article('sanitarySealant', 1, 'under the end rims behind the glued part, and along the inside corner of the rim');
  if (high) {
    const l = Math.min(x - 100, 350), z = H + 190, slots = Math.floor((2 * l - 60) / 60) + 1;
    A.block('Chisel rail', '21x95', [-l, y - T - 95, z - T], [l, y - T, z], { visible: 'upper', glued: true, remark: 'holes 20 mm wide, round over the edges' });
    for (const s of [-1, 1]) {
      A.block('Rail block', '45x70', [Math.min(s * l, s * (l - 45)), y - T - 70, H], [Math.max(s * l, s * (l - 45)), y - T, z - T], { glued: true, groups: ['structural'] });
      b.glueSeamLine([s * (l - 22), y - T - 60, H], [s * (l - 22), y - T - 10, H]);
      b.glueSeamLine([s * (l - 22), y - T, H + 15], [s * (l - 22), y - T, z - T - 15]);
      b.glueSeamLine([s * (l - 22), y - T - 60, z - T], [s * (l - 22), y - T - 10, z - T]);
    }
    b.glueSeamLine([-l + 20, y - T, z - T / 2], [l - 20, y - T, z - T / 2]);
    b.glue(8);
    for (let i = 0; i < slots; i++) {
      const u = -((slots - 1) * 60) / 2 + i * 60;
      if (Math.abs(u) < l - 60) b.hole({ pos: [u, y - T - 60, z], dir: [0, 0, -1], d: 20, L: T, label: 'hole Ø20 for a chisel or file' });
    }
  }
  b.end();
}

/** Loose holder: a base with a fixed stop, a wedge stop and a hook under the front that rests on the rim. */
function holder(b, x, y, H) {
  b.newUnit();
  b.begin('Stone holder', 'base with two glued stops; a wedge locks the stone');
  const w = 95, l = STONE.l + 100, x0 = x - w / 2, y0 = y - l / 2, z = H;
  const o = { loose: 'loose on the table', groups: ['planed'] };
  b.block({ name: 'Holder base', section: '21x95', min: [x0, y0, z], max: [x0 + w, y0 + l, z + T], ...o });
  for (const [name, v] of /** @type {[string, number][]} */ ([['Fixed stop', y0], ['Wedge stop', y0 + l - 43]])) {
    b.block({ name, section: '21x43', min: [x0, v, z + T], max: [x0 + w, v + 43, z + 2 * T], glued: true, ...o, remark: name === 'Wedge stop' ? 'saw it with a slope of 1 : 8 and use the off-cut as the wedge' : 'edge square' });
    for (const dx of [20, w - 20]) b.screw({ pos: [x0 + dx, v + 21, z], dir: [0, 0, 1], through: T, receive: T, insertion: 12, type: 'woodScrew', label: 'holder base–stop (from below, + glue)' });
    b.glue(1);
  }
  boxShape(b, 'Sharpening stone', [x - STONE.w / 2, y0 + 43, z + T], [x + STONE.w / 2, y0 + 43 + STONE.l, z + T + STONE.h], '#b8a07a');
  b.end();
}

function strop(b, x, y, H) {
  b.newUnit();
  b.begin('Strop', 'board with leather glued on');
  b.block({ name: 'Strop board', section: '21x69', groups: ['planed'], min: [x - 34.5, y - 160, H], max: [x + 34.5, y + 160, H + T], loose: 'loose on the table', remark: 'glue leather 60 × 250 on it, rough side up, and rub in polishing paste' });
  boxShape(b, 'Leather', [x - 30, y - 150, H + T], [x + 30, y + 100, H + T + 3], '#7a5230');
  b.end();
}
