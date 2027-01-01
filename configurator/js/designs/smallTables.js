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
    // the same in the corner of foot and upright: end grain alone does not hold a load on the far edge
    cornerBlock(axes(b), { from: [L / 2 - t - 21, -W / 2 + 20, t], to: [L / 2 - t, W / 2 - 20, t + 43], size: '21x43', targets: [{ dir: [1, 0, 0], thickness: t, label: 'block–upright' }, { dir: [0, 0, -1], thickness: t, label: 'block–foot' }] });
    // top to the post: corner block in the inner corner (from the inside, no screw through the top)
    cornerBlock(axes(b), { from: [L / 2 - t - 21, -W / 2 + 20, H - t - 43], to: [L / 2 - t, W / 2 - 20, H - t], size: '21x43', targets: [{ dir: [1, 0, 0], thickness: t, label: 'block–upright' }, { dir: [0, 0, 1], thickness: t, label: 'block–sheet' }] });
    for (const y of ys) {
      b.screw({ pos: [L / 2 - t / 2, y, 0], dir: [0, 0, 1], through: t, receive: H - 2 * t, insertion: 35, type: 'woodScrew', label: 'foot–upright (from below, + glue)' });
    }
    const n = ys.length;
    b.glue(Math.ceil((3 * (n - 1) * t * L * 1e-6 * 200) / 5) + 4);
    b.extraTime.push({ label: '3 glue panels + sand flat', min: 3 * (15 + (n - 1) * 6) });
    b.article('feltPads', 1, 'under the foot');
    b.bending({ name: 'Table top (cantilevered, laptop 5 kg)', L: L - t, t, w: W, n: 1, P: 50, kind: 'cantilever' });
    b.message('info', 'The table is stable as long as the foot is under the sofa. Stick felt pads under the foot; they also keep the screw heads off the floor.');
    b.size('front', [-L / 2, 0, H], [L / 2, 0, H], 'h', 'upper', 0);
    b.size('front', [L / 2, 0, 0], [L / 2, 0, H], 'v', 'right', 0);
    b.size('side', [0, -W / 2, H], [0, W / 2, H], 'h', 'upper', 0);
    b.infoLine('Outside dimension', `${L} × ${W} × ${H} mm, ${n} boards per panel`);
    b.step('Glue three panels (top, upright, foot) from boards 21 × 118, rip the outer boards to width; sand flat after 24 hours.');
    b.step('Cut the panels to length. Glue and screw a corner block across the inside of the upright at both ends, flush with its top and with its lower end.');
    b.step('Glue the foot under the upright, screw it on from below, heads countersunk, and from above through the lower corner block. Glue the top on the upright and screw it on from below through the corner block; check for square. Round over the edges and finish.');
  },
};
// ===================================================================== folding wall table
export const wallFoldingTable = { // #18
  id: 'wallFoldingTable', name: 'Fold-down wall table (balcony)', sv: 'Fällbart väggbord', category: 'Garden furniture', outside: true,
  description: 'Table top hinged to a strip on a wall rail, on folding brackets. Folded down it sticks out only 11 cm – ideal for a small balcony.',
  parameters: [number('length', 'Length', 500, 1400, 800), number('depth', 'Depth', 250, 500, 400), number('height', 'Top height', 700, 1100, 750, { hint: 'table 750, bar 1050' }), speciesParameter(WOOD_OUTSIDE_DECKING_BOARDS), fixMatParameter('hotDipGalvanised'), finishParameter('woodOil')],
  groups: (p) => WOOD_OUTSIDE_DECKING_BOARDS[p.material].groups,
  build(p, b) {
    const L = p.length, D = p.depth, H = p.height, tb = 28, X = L / 2, zt = H - tb;
    const S = 80, yj = -S - 1;                             // depth of the fixed strip: the ledges fold down in front of the rail; rear of the top
    const nk = L > 1000 ? 3 : 2, xk = Array.from({ length: nk }, (_, i) => -X + 190 + (i * (L - 380)) / (nk - 1)), lu = 250;
    b.begin('Wall rail with strip', 'rail on the wall with the fixed strip on it, an upright behind each bracket');
    b.block({ name: 'Wall rail', section: '45x70', min: [-X, -45, zt - 70], max: [X, 0, zt] });
    b.block({ name: 'Fixed strip', visible: 'upper', section: '28x120', min: [-X, -S, zt], max: [X, 0, H], rip: S, ripCuts: 1, remark: 'round the edges' });
    const n = Math.ceil((L - 100) / 250) + 1;
    for (let i = 0; i < n; i++) for (const d of [-1, 1]) b.screw({ fromRear: true, pos: [-X + 50 + (i * (L - 100)) / (n - 1) + d * 12, -22.5 + d * 9, H], dir: [0, 0, -1], through: tb, receive: 70, insertion: 30, type: 'deckScrew', label: 'fixed strip–wall rail' });
    b.end();
    for (const x of xk) b.block({ name: 'Bracket upright', section: '45x70', min: [x - 35, -45, zt - 70 - lu], max: [x + 35, 0, zt - 70], remark: 'behind the folding bracket' });
    const rail = Array.from({ length: 4 }, (_, i) => -X + 75 + (i * (L - 150)) / 3);
    for (const x of rail) b.hole({ pos: [x, -45, zt - 35], dir: [0, 1, 0], d: 10, L: 45, label: 'wall screw through the rail' });
    for (const x of xk) for (const z of [zt - 70 - 100, zt - 70 - lu + 30]) b.hole({ pos: [x + 24, -45, z], dir: [0, 1, 0], d: 10, L: 45, label: 'wall screw through the upright' });
    b.article('ledgerScrew', 4 + 2 * nk, 'wall rail and uprights on the wall; masonry: with a frame anchor');
    // top: boards lengthwise on two flat ledges, hinged under the joint with the strip
    const leafId = b.begin('Hinged top', 'boards on two flat ledges, screwed from below');
    const kl = [-X + 20, X - 90];
    for (const x of kl) b.block({ name: 'Ledge', section: '28x70', min: [x, -D + 20, zt - tb], max: [x + 70, yj - 5, zt] });
    for (const [y0, y1] of equalBoards(-D, yj, 120, 5)) {
      b.block({ name: 'Top board', visible: 'upper', section: '28x120', min: [-X, y0, zt], max: [X, y1, H], rip: ripSize(y1 - y0, 120), ripCuts: 1, remark: 'round the edges' });
      const lo = Math.max(y0 + 18, -D + 34), hi = Math.min(y1 - 18, yj - 19);
      for (const x of kl) for (const [y, dx] of [[lo, 17], [hi, 53]]) b.screw({ fromRear: true, pos: [x + dx, y, H], dir: [0, 0, -1], through: tb, receive: tb, insertion: 14, type: 'deckScrew', label: 'top board–ledge' });
    }
    b.end();
    for (const s of [-1, 1]) b.hardware({ id: 'hinge75', pos: [s * (X - 132), yj + 1, zt], n: [0, 0, -1], as: [1, 0, 0], hingeAxis: [1, 0, 0], group: 'top', leafId, size: [75, 35, 2], label: 'hinge 75', explanation: 'under the joint between the fixed strip and the top' });
    const r = Math.min(300, D - 70);
    for (const x of xk) {
      b.hardware({ id: 'foldingConsole', pos: [x, -45, zt - 152], n: [0, -1, 0], as: [0, 0, 1], size: [300, 30, 30], label: 'folding bracket', explanation: 'on the rail and the upright; the top lies loose on it' });
      b.cladding({ name: 'Folding bracket', poly: [[x, -45, zt - 2], [x, -45 - r, zt - 2], [x, -45, zt - 2 - r]], n: [1, 0, 0], as: [0, -1, 0], t: 4, colour: '#2b2b2b', kg: 0, hardware: { id: 'shape', label: 'Folding bracket', shape: true } });
    }
    b.bending({ name: 'Top board (leaning, 30 kg)', L: Math.max(190, (L - 380) / (nk - 1)), t: tb, w: 120, n: 2, P: 300 });
    b.message('warning', 'Screw the wall rail and the uprights into studs or masonry (not in plasterboard or cladding alone). Folding brackets rated for at least 50 kg each.');
    b.size('front', [-L / 2, 0, H], [L / 2, 0, H], 'h', 'upper', 0);
    b.size('side', [0, -D, H], [0, 0, H], 'h', 'upper', 0);
    b.size('side', [0, -D, 0], [0, -D, H], 'v', 'left', 0);
    b.infoLine('Table top', `${L} × ${D} mm at ${H} mm height, ${nk} folding brackets`);
    b.infoLine('Folded', `${S + 1 + tb} mm from the wall`);
    b.step('Cut the wall rail, uprights, strip, top boards and ledges; round over all edges. Screw the strip on the rail from below, flush at the wall.');
    b.step('Screw the ledges flat across the top boards from below (5 mm gap) – this makes the top one whole.');
    b.step('Fix the wall rail level and the uprights under it. Fit the folding brackets on them, folded out, lay the top on them against the strip and screw the two hinges under the joint. Do not screw the brackets to the top: to fold it, first let the brackets down, then the top.');
  },
};

export const designs = [cSideTable, wallFoldingTable];
