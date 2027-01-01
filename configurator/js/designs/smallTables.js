// Small tables: C-shaped side table (slides over the sofa) and folding wall table (balcony).
import { axes, cornerBlock } from '../blocks/basis.js';
import { WOOD_OUTSIDE_DECKING_BOARDS, finishParameter, fixMatParameter, number, speciesParameter } from '../blocks/parameters.js';
import { equalBoards, ripSize } from '../blocks/distribute.js';

// ===================================================================== C-shaped side table
export const cSideTable = { // #42
  id: 'cSideTable', name: 'C-shaped side table', sv: 'Soffbord C-format', category: 'Living room', outside: false,
  description: 'C-shaped small table of glued boards: the foot slides under the sofa, the top hangs above the seat – for a laptop or coffee.',
  parameters: [number('length', 'Depth (reach)', 300, 600, 420, { hint: 'how far the top reaches over the sofa' }), number('width', 'Width', 250, 500, 330), number('height', 'Height', 500, 750, 620, { hint: 'armrest + ± 5 cm' }), finishParameter()],
  groups: () => ['planed'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const L = p.length, W = p.width, H = p.height, t = 21, pl = '21x118';
    const xs = L / 2 - t;                                  // post on the +x side
    const panel = (name, x0, x1, z0, z1, alongX, visible = undefined) => {
      for (const [y0, y1] of equalBoards(-W / 2, W / 2, 118, 0)) b.block({ name, visible, section: pl, glued: true, min: [x0, y0, z0], max: [x1, y1, z1], rip: ripSize(y1 - y0, 118), ripCuts: 2, remark: alongX ? 'glued panel' : 'glued panel, grain vertical' });
    };
    panel('Table top', -L / 2, L / 2, H - t, H, true, 'upper');
    panel('Upright', xs, L / 2, t, H - t, false);
    panel('Foot', -L / 2, L / 2, 0, t, true, 'upper');
    const ys = equalBoards(-W / 2, W / 2, 118, 0).map(([a, c]) => (a + c) / 2);
    // top to the post: corner block in the inner corner (from the inside, no screw through the top)
    cornerBlock(axes(b), { from: [L / 2 - t - 21, -W / 2 + 20, H - t - 43], to: [L / 2 - t, W / 2 - 20, H - t], size: '21x43', targets: [{ dir: [1, 0, 0], thickness: t, label: 'block–upright' }, { dir: [0, 0, 1], thickness: t, label: 'block–sheet' }] });
    for (const y of ys) {
      b.screw({ pos: [L / 2 - t / 2, y, 0], dir: [0, 0, 1], through: t, receive: H - 2 * t, insertion: 35, type: 'woodScrew', label: 'foot–upright (from below, + glue)' });
    }
    const n = ys.length;
    b.glue(Math.ceil((3 * (n - 1) * t * L * 1e-6 * 200) / 5) + 4);
    b.extraTime.push({ label: '3 glue panels + sand flat', min: 3 * (15 + (n - 1) * 6) });
    b.bending({ name: 'Table top (cantilevered, laptop 5 kg)', L: L - t, t, w: W, n: 1, P: 50, kind: 'cantilever' });
    b.message('info', 'The table is stable as long as the foot is under the sofa. Stick felt pads under the foot; they also keep the screw heads off the floor.');
    b.size('front', [-L / 2, 0, H], [L / 2, 0, H], 'h', 'upper', 0);
    b.size('front', [L / 2, 0, 0], [L / 2, 0, H], 'v', 'right', 0);
    b.size('side', [0, -W / 2, H], [0, W / 2, H], 'h', 'upper', 0);
    b.infoLine('Outside dimension', `${L} × ${W} × ${H} mm, ${n} boards per panel`);
    b.step('Glue three panels (top, upright, foot) from boards 21 × 118, rip the outer boards to width; sand flat after 24 hours.');
    b.step('Cut the panels to length. Glue and screw the corner block across the inside of the upright, flush with its top.');
    b.step('Glue the foot under the upright and screw it on from below, heads countersunk. Glue the top on the upright and screw it on from below through the corner block; check for square. Round over the edges and finish.');
  },
};
// ===================================================================== folding wall table
export const wallFoldingTable = { // #18
  id: 'wallFoldingTable', name: 'Fold-down wall table (balcony)', sv: 'Fällbart väggbord', category: 'Garden furniture', outside: true,
  description: 'Table top on a wall rail with hinges, on two folding brackets. Folded down, almost nothing of it remains – ideal for a small balcony.',
  parameters: [number('length', 'Length', 500, 1400, 800), number('depth', 'Depth', 250, 500, 400), number('height', 'Top height', 700, 1100, 750, { hint: 'table 750, bar 1050' }), speciesParameter(WOOD_OUTSIDE_DECKING_BOARDS), fixMatParameter('hotDipGalvanised'), finishParameter('woodOil')],
  groups: (p) => WOOD_OUTSIDE_DECKING_BOARDS[p.material].groups,
  build(p, b) {
    const L = p.length, D = p.depth, H = p.height, tb = 28;
    b.block({ name: 'Wall rail', section: '45x70', min: [-L / 2, -45, H - tb - 70], max: [L / 2, 0, H - tb], remark: 'chamfer the top 2° towards the front' });
    // top: boards lengthwise, with two ledges below
    const kl = [-L / 2 + 60, L / 2 - 60 - 28];
    for (const x of kl) b.block({ name: 'Ledge', section: '28x70', min: [x, -D + 20, H - tb - 70], max: [x + 28, -45, H - tb] });
    for (const [y0, y1] of equalBoards(-D, 0, 120, 5)) {
      b.block({ name: 'Top board', visible: 'upper', section: '28x120', min: [-L / 2, y0, H - tb], max: [L / 2, y1, H], rip: ripSize(y1 - y0, 120), ripCuts: 1, remark: 'round the edges' });
      const lo = Math.max(y0 + 8, -D + 28), hi = Math.min(y1 - 8, -53);   // part of the board above the ledge
      const ys2 = hi - lo >= 16 ? [lo + (hi - lo) * 0.2, lo + (hi - lo) * 0.8].map((v, k2, a) => (k2 === 1 && a[1] - a[0] < 16 ? Math.min(hi, a[0] + 16) : v)) : hi >= lo ? [(lo + hi) / 2] : [];
      for (const x of kl) for (const y of ys2) b.screw({ fromRear: true, pos: [x + 14, y, H], dir: [0, 0, -1], through: tb, receive: 70, insertion: 30, type: 'deckScrew', label: 'top board–ledge' });
    }
    for (let i = 0; i < 4; i++) b.hole({ pos: [-L / 2 + 60 + (i * (L - 120)) / 3, -45, H - tb - 35], dir: [0, 1, 0], d: 10, L: 45, label: 'wall plug/anchor bolt Ø8' });
    for (const x of [-L / 2 + 150, L / 2 - 150]) b.hardware({ id: 'hinge75', pos: [x, -45 - 20, H - tb], n: [0, 0, -1], as: [0, 1, 0], hingeAxis: [1, 0, 0], size: [75, 35, 2], label: 'hinge 75', explanation: 'top on the wall rail (underside of the top)' });
    const nk = L > 1000 ? 3 : 2;
    for (let i = 0; i < nk; i++) b.hardware({ id: 'foldingConsole', pos: [-L / 2 + (L * (i + 0.5)) / nk + (nk === 3 && i === 1 ? 0 : 0), -45, H - tb - 170], n: [0, -1, 0], as: [0, 0, 1], size: [300, 30, 30], label: 'folding bracket', explanation: 'folding bracket under the top, on the wall rail' });
    for (let i = 0; i < nk; i++) {
      const x = -L / 2 + 150 + (i * (L - 300)) / (nk - 1);
      const r = Math.min(300, D - 80);
      b.cladding({ name: 'Folding bracket', poly: [[x, -45, H - tb], [x, -45 - r, H - tb], [x, -45, H - tb - r]], n: [1, 0, 0], as: [0, -1, 0], t: 4, colour: '#2b2b2b' });
    }
    b.bending({ name: 'Top board (leaning, 30 kg)', L: (L - 300) / (nk - 1), t: tb, w: 120, n: 2, P: 300 });
    b.message('warning', 'Wall rail with anchor bolts or 4 plugs 8 mm in masonry (not in plasterboard). Folding brackets rated for at least 50 kg each.');
    b.size('front', [-L / 2, 0, H], [L / 2, 0, H], 'h', 'upper', 0);
    b.size('side', [0, -D, H], [0, 0, H], 'h', 'upper', 0);
    b.size('side', [0, -D, 0], [0, -D, H], 'v', 'left', 0);
    b.infoLine('Table top', `${L} × ${D} mm at ${H} mm height, ${nk} folding brackets`);
    b.step('Cut wall rail, top boards and ledges; round over all edges.');
    b.step('Screw the top boards onto the ledges (5 mm gap) – this makes the top one whole.');
    b.step('Fix the wall rail level; fix the top to the wall rail with two hinges and fit the folding brackets underneath.');
  },
};

export const designs = [cSideTable, wallFoldingTable];
