// Wall models (wall at y = 0, the piece sticks out to −y): wall shelf, spice rack, kitchen wall rack, coat rack, ski rack, drying rack, tool wall.
import { parseSize } from '../core/catalogue.js';
import { dowelJoint } from '../blocks/dowel.js';
import { knee } from '../blocks/brace.js';
import { boxBoards } from '../blocks/boardBox.js';
import { finishParameter, number } from '../blocks/parameters.js';
import { rad, norm } from '../core/geo.js';
import { orderHouseFixings } from '../blocks/houseFixings.js';
import { equalBoards, ripSize } from '../blocks/distribute.js';
import { axes, cornerCleat } from '../blocks/basis.js';

export const wallShelf = { // #47
  id: 'wallShelf', name: 'Wall shelf with brackets', sv: 'Vägghylla med konsoler', category: 'Living room', outside: false,
  description: 'Wall shelf on wooden brackets (wall piece, support arm and brace of 45°). Brackets at most 80 cm apart, with a wall rail between them.',
  parameters: [
    { id: 'length', label: 'Length', group: 'Dimensions', type: 'number', unit: 'mm', min: 400, max: 2400, step: 10, defaultValue: 1000 },
    { id: 'board', label: 'Shelf', group: 'Material', type: 'choice', defaultValue: '21x118', options: ['21x118', '45x145', '45x195'].map((m) => ({ value: m, label: m.replace('x', ' × ') + ' mm' })) },
    finishParameter('furnitureOil'),
  ],
  groups: () => ['planed', 'structural'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const { t: tp, w: D } = parseSize(p.board);
    const L = p.length, c = D <= 150 ? '21x43' : '21x69', { t: tc, w: wc } = parseSize(c);
    const zs = 1500;                                        // underside of the shelf (example height)
    const n = Math.max(2, Math.ceil(L / 600) + (L > 600 ? 0 : 0));
    const xs = Array.from({ length: n }, (_, i) => -L / 2 + 100 + (i * (L - 200)) / (n - 1));
    const armL = D - 10;
    const reach = armL - wc - 10;                          // horizontal reach of the brace
    const bs = Math.min(40, Math.floor((reach - 8) * Math.SQRT1_2));   // width of the brace (ripped)
    if (bs < 20) { b.message('error', 'Board too narrow for a bracket with a brace.'); b.abort(); return; }
    const hMasonry = wc + reach + 20;                         // the wall part runs 20 mm below the brace
    for (const xc of xs) {
      const x0 = xc - tc / 2;
      b.begin('Bracket', 'wall piece, arm and brace (glue + screws)');
      b.block({ name: 'Bracket wall piece', section: c, min: [x0, -wc, zs - hMasonry], max: [x0 + tc, 0, zs] });
      b.block({ name: 'Bracket arm', section: c, chamfer: { direction: [0, -1, -1], size: Math.round(wc * 0.3) },   min: [x0, -armL, zs - wc], max: [x0 + tc, -wc, zs] });
      // brace 45°: from the wall part (front y=-wc) to the underside of the arm (z = zs - wc)
      const s0 = zs - wc - reach;                          // underside of the brace on the wall part (45°)
      const h45 = Math.SQRT2 * bs;                         // brace ripped from 21×43
      knee(b, { name: 'Bracket brace', size: '21x43', width: bs, corner: [x0, -wc, zs - wc], post: [0, 0, -1], beam: [0, -1, 0], r: reach, n: [1, 0, 0], remark: 'ends 45°, one vertical, one horizontal', extra: { rip: bs, ripCuts: 1 } });
      b.screw({ pos: [xc, 0, zs - wc / 2], dir: [0, -1, 0], through: wc, receive: armL - wc, insertion: Math.min(40, armL - wc - 12), type: wc > 50 ? 'structuralScrew5' : 'woodScrew', label: 'wall piece–arm (+ glue)' });
      // brace: glue + a screw through the arm (from above, under the shelf) and through the wall part (from behind) at 70 % of the cut: there the
      // brace (45°) is deep enough for the screw point
      const u = 0.7 * h45, ins = Math.max(10, Math.min(30, Math.floor(u - 4))), ty = wc + ins <= 60 ? 'woodScrew' : 'structuralScrew5';
      b.screw({ pos: [xc - 4, -wc - reach + u, zs], dir: [0, 0, -1], through: wc, receive: ins + 4, insertion: ins, type: ty, label: 'arm–brace (+ glue)' });
      b.screw({ pos: [xc + 4, 0, s0 + u], dir: [0, -1, 0], through: wc, receive: ins + 4, insertion: ins, type: ty, label: 'wall piece–brace (+ glue)' });
      b.glue(3);
      b.end();
    }
    // wall rails between the brackets: the brace keeps a drill away from the wall piece and from the arm, not from these
    for (let i = 0; i + 1 < n; i++) {
      const a = xs[i] + tc / 2, e = xs[i + 1] - tc / 2, m = Math.max(2, Math.ceil((e - a) / 300) + 1);
      b.block({ name: 'Wall rail', section: '21x43', min: [a, -21, zs - 43], max: [e, 0, zs], remark: 'between the brackets, top flush: carries the shelf and the wall screws' });
      for (const [x, d, h] of [[a, -1, 0], [e, 1, 7]]) dowelJoint(b, { at: [10, 26].map((z) => [x, -10.5, zs - 43 + z + h]), dir: [d, 0, 0], d: 6, L: 30, into: 9, seam: [[x, -10.5, zs - 40], [x, -10.5, zs - 3]], label: 'wall rail–bracket' });
      for (let q = 0; q < m; q++) b.screw({ pos: [a + 30 + (q * (e - a - 60)) / (m - 1), -10.5, zs - 43], dir: [0, 0, 1], through: 43, receive: tp, insertion: Math.min(14, tp - 6), type: 'woodScrew', label: 'wall rail–shelf (from below)' });
      for (const x of [a + 60, e - 60]) b.hole({ pos: [x, -21, zs - 21], dir: [0, 1, 0], d: 8, L: 21, label: 'wall: screw 8 × 100 through the rail' });
      b.article('wallScrew8', 2, 'through the wall rails', { withPlace: true });
    }
    // in front the shelf lies on a dowel in every arm
    for (const xc of xs) dowelJoint(b, { at: [[xc, -armL + 20, zs]], dir: [0, 0, 1], L: 40, into: 13, seam: [[xc, -armL + 12, zs], [xc, -armL + 28, zs]], label: 'arm–shelf' });
    b.block({ name: 'Shelf', visible: 'upper', section: p.board, min: [-L / 2, -D, zs], max: [L / 2, 0, zs + tp] });
    b.bending({ name: 'Shelf (books 25 kg/m)', L: (L - 200) / (n - 1), t: tp, w: D, n: 1, P: 0.625 * 0.25 * ((L - 200) / (n - 1)) * 1.5, duration: 'long' });
    b.message('info', `Two screws 8 × 100 through every wall rail into the wall: in a stud or a plug, so move them to the studs. Brackets every ${Math.round((L - 200) / (n - 1))} mm.`);
    b.size('front', [-L / 2, 0, zs + tp], [L / 2, 0, zs + tp], 'h', 'upper', 0);
    b.size('side', [0, -D, zs + tp], [0, 0, zs + tp], 'h', 'upper', 0);
    b.infoLine('Shelf', `${L} × ${D} × ${tp} mm on ${n} brackets`);
    b.step(`Cut the bracket parts; brace with both ends 45° (one vertical, one horizontal), ripped from 21×43 to ${bs} mm.`);
    b.step('For each bracket glue and screw: arm against the wall piece (screw from behind), brace between them (glue + a screw through arm and wall piece).');
    b.step('Glue the wall rails with dowels between the brackets, flat on a table, in one go: the tops of rails and arms in one plane.');
    b.step('Screw the wall rails to the wall, level. Lay the shelf on the dowels of the arms with a drop of glue and screw it on from below through the wall rails.');
  },
};

function makeWallRack(preset) {
  const s = preset.std;
  return {
    id: preset.id, name: preset.name, sv: preset.sv, category: preset.category, outside: false, description: preset.description,
    parameters: [
      { id: 'width', label: 'Width', group: 'Dimensions', type: 'number', unit: 'mm', min: 250, max: 1200, step: 10, defaultValue: s.width },
      { id: 'height', label: 'Height', group: 'Dimensions', type: 'number', unit: 'mm', min: 200, max: 1000, step: 10, defaultValue: s.height },
      { id: 'boards', label: 'Shelves', group: 'Dimensions', type: 'number', min: 1, max: 6, step: 1, defaultValue: s.boards },
      { id: 'depth', label: 'Depth (board width)', group: 'Material', type: 'choice', defaultValue: s.depth, options: ['21x69', '21x95', '21x118'].map((m) => ({ value: m, label: m.split('x')[1] + ' mm' })) },
      { id: 'edge', label: 'Front rim (against falling)', group: 'Material', type: 'tick', defaultValue: s.edge },
      finishParameter('furnitureOil'),
    ],
    groups: () => ['planed'],
    fixMat: () => 'galvanised',
    build(p, b) {
      const { t, w: D } = parseSize(p.depth);
      const B = p.width, H = p.height, n = p.boards;
      const z0 = 0;
      const zs = Array.from({ length: n }, (_, i) => (n === 1 ? 0 : (i * (H - t)) / (n - 1)));
      if (n > 1 && (H - t) / (n - 1) < 90) { b.message('error', 'Too many shelves for this height.'); b.abort(); return; }
      for (const z of zs) {
        b.block({ name: 'Shelf', visible: 'upper', section: p.depth, min: [-B / 2 + t, -D, z], max: [B / 2 - t, 0, z + t] });
        for (const sx of [1, -1]) for (const f of [0.3, 0.7]) b.hole({ pos: [sx * (B / 2 - 4), -D * f, z + t / 2], dir: [-sx, 0, 0], d: 6, L: t - 4 + 25, label: 'blind dowel Ø6 + glue (side–shelf)' });
        b.glue(2);
        if (p.edge && z < H - t - 40) {
          b.block({ name: 'Rim', section: '15x27', min: [-B / 2 + t, -D, z + t], max: [B / 2 - t, -D + 15, z + t + 27] });
          for (const sx of [1, -1]) b.hole({ pos: [sx * (B / 2 - 4), -D + 7.5, z + t + 13.5], dir: [-sx, 0, 0], d: 6, L: t - 4 + 20, label: 'blind dowel Ø6 + glue (side–rim)' });
          b.glue(2);
        }
      }
      // hanging lath at the rear, under the top shelf
      const zl = H - t - 43;
      b.block({ name: 'Hanging batten', section: '21x43', min: [-B / 2 + t, -21, zl], max: [B / 2 - t, 0, zl + 43] });
      for (const sx of [1, -1]) for (const dz of [-10, 10]) b.hole({ pos: [sx * (B / 2 - 4), -10.5, zl + 21.5 + dz], dir: [-sx, 0, 0], d: 6, L: t - 4 + 25, label: 'blind dowel Ø6 + glue (side–hanging batten)' });
      b.glue(2);
      // the sides last: each goes onto all its dowels at once
      for (const sx of [1, -1]) {
        const x0 = sx > 0 ? B / 2 - t : -B / 2;
        b.block({ name: 'Side', section: p.depth, min: [x0, -D, z0], max: [x0 + t, 0, z0 + H] });
      }
      // one article for all the dowels above, and the screws into the wall
      b.article('woodDowel', b.holes.filter((h) => /^blind dowel Ø6/.test(h.label)).length, 'Ø6 × 40, with wood glue');
      for (const sx of [1, -1]) b.hole({ pos: [sx * (B / 2 - t - Math.min(60, B / 6)), -21, zl + 21.5], dir: [0, 1, 0], d: 6, L: 21, label: 'wall: screw 6 × 80 in a stud or a plug' });
      orderHouseFixings(b);
      b.bending({ name: 'Shelf (jars/bottles 5 kg)', L: B - 2 * t, t, w: D, n: 1, P: 50, duration: 'long' });
      if (preset.hooks) {
        const nh = Math.max(3, Math.round(B / 120));
        for (let i = 0; i < nh; i++) {
          const x = -B / 2 + t + ((B - 2 * t) * (i + 0.5)) / nh;
          b.hardware({ id: 'cupHook', pos: [x, -D / 2, 0], n: [0, 0, -1], as: [1, 0, 0], size: [8, 8, 40], colour: '#2a2a2a', label: 'cup hook', explanation: 'screwed in under the bottom shelf (cups, oven gloves)' });
        }
      }
      b.message('info', 'Hanging: through the hanging batten with 2 plugs and screws in the wall.' + (preset.hooks ? ' Screw the cup hooks in under the bottom shelf; pre-drill Ø2.' : ''));
      b.size('front', [-B / 2, 0, H], [B / 2, 0, H], 'h', 'upper', 0);
      b.size('front', [-B / 2, 0, 0], [-B / 2, 0, H], 'v', 'left', 0);
      b.size('side', [0, -D, H], [0, 0, H], 'h', 'upper', 0);
      b.infoLine('Outside dimension', `${B} × ${D} × ${H} mm`);
      b.step('Cut sides, boards, rims and hanging batten to length and sand everything (K120 → K180).');
      b.step('Drill the blind dowel holes Ø6 in the sides (not right through) and in the ends of the shelves, rims and hanging batten.');
      b.step('Put glue and dowels in the ends of the shelves, rims and hanging batten, set them all on one side lying flat, press the other side on, clamp and check the diagonals.');
      b.step('Finish it, find the studs or drill for plugs, and screw the rack to the wall through the hanging batten, level.' + (preset.hooks ? ' Screw the cup hooks in under the bottom shelf.' : ''));
    },
  };
}

export const spiceRack = makeWallRack({ // #65
  id: 'spiceRack', name: 'Spice rack', sv: 'Kryddhylla', category: 'Kitchen & dining',
  description: 'Small wall rack for spice jars, with rims so nothing falls off.',
  std: { width: 400, height: 450, boards: 3, depth: '21x69', edge: true },
});

export const kitchenWallRack = makeWallRack({ // #67
  id: 'kitchenWallRack', name: 'Kitchen wall rack with hooks', sv: 'Kökshylla med krokar', category: 'Kitchen & dining', hooks: true,
  description: 'Open wall rack for the kitchen; hooks under the bottom shelf for cups, oven gloves or chopping boards.',
  std: { width: 800, height: 350, boards: 2, depth: '21x118', edge: false },
});

// ===================================================================== coat rack
export const coatRack = { // #55
  id: 'coatRack', name: 'Coat rack with hat shelf', sv: 'Hatthylla med krokar', category: 'Storage', outside: false, eyeLevel: true,
  description: 'Wall coat rack: hanging board with hooks and above it a hat shelf on triangular brackets.',
  parameters: [number('length', 'Length', 500, 2000, 1000), { id: 'hooks', label: 'Number of hooks', group: 'Dimensions', type: 'number', min: 2, max: 12, step: 1, defaultValue: 6 }, finishParameter('furnitureOil')],
  groups: () => ['planed'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const L = p.length, zh = 1600, hp = 118, t = 21, zt = zh + hp;
    b.block({ name: 'Hanging board', section: '21x118', min: [-L / 2, -t, zh], max: [L / 2, 0, zt], remark: 'round the edges' });
    // hat shelf: two boards 21×118, over the hanging board
    const D = 2 * 118 + 3;
    for (const [y0, y1] of [[-D, -D + 118], [-118, 0]]) {
      b.block({ name: 'Hat shelf', visible: 'upper', section: '21x118', min: [-L / 2 - 20, y0, zt], max: [L / 2 + 20, y1, zt + t], remark: 'round the front' });
    }
    const nc = L > 1200 ? 3 : 2, k = hp;                 // bracket as high as the hanging board
    const xs = Array.from({ length: nc }, (_, i) => -L / 2 + 80 + (i * (L - 160)) / (nc - 1));
    for (const x of xs) {
      const x0 = x - t / 2;
      // bracket reaches under the front hat shelf board (otherwise that one is loose)
      const kh = D - t - 10, hyp = Math.hypot(kh, k), a1 = Math.atan2(k, kh) * 180 / Math.PI;
      b.part({ name: 'Bracket', section: '21x118', poly: [[x0, -t, zt], [x0, -t - kh, zt], [x0, -t, zt - k]], n: [1, 0, 0], as: norm([0, -kh, -k]), length: hyp, angleA: +a1.toFixed(1), angleB: +(90 - a1).toFixed(1), remark: 'triangle from 21×118, round the angled edge', rip: Math.round(kh * k / hyp) });
      b.screw({ pair: true, pos: [x, 0, zt - 40], dir: [0, -1, 0], through: t, receive: 100, insertion: 30, type: 'woodScrew', label: 'hanging board–bracket (from behind, + glue)' });
      // front hat shelf board: from below at an angle through the bracket (thick enough: ≥ 25 mm of timber)
      const deep = (y) => k * (1 - (-t - y) / kh);
      for (const y of [-t - kh * (1 - 28 / k), -D + 118 - 25]) b.screw({ pos: [x, y, zt - deep(y)], dir: [0, 0, 1], through: deep(y), receive: t, insertion: 15, type: 'woodScrew', label: 'bracket–front hat shelf (from below)' });
      b.glue(2);
    }
    // corner cleat (pine 21 × 33) in front against the top of the hanging board, between the brackets: the rear hat shelf board from below
    // through the cleat – no 100–120 mm through the bracket or the hanging board
    const edges = [-L / 2, ...xs.flatMap((x) => [x - t / 2 - 3, x + t / 2 + 3]), L / 2];
    for (let i = 0; i + 1 < edges.length; i += 2) {
      const [u0, u1] = [edges[i], edges[i + 1]];
      if (u1 - u0 < 60) continue;
      const hb = cornerCleat(axes(b), { name: 'Hanging board corner cleat', u0, u1, v: -t, side: -1, z: zt, outside: false, receive: t, label: 'corner cleat–hanging board (+ glue)' });
      const n = Math.max(2, Math.ceil((u1 - u0 - 40) / 250) + 1);
      for (let j = 0; j < n; j++) hb.lower(u0 + 20 + (j * (u1 - u0 - 40)) / (n - 1), { receive: t, label: 'hat shelf–corner cleat (from below)' });
    }
    const hookAt = [];
    for (let i = 0; i < p.hooks; i++) {           // hooks visible in 3D (not in the cut list), not on a bracket
      let x = -L / 2 + (L / p.hooks) * (i + 0.5);
      const c = xs.find((q) => Math.abs(q - x) < 30);
      if (c !== undefined) {
        const opz = Math.min(30, L / p.hooks / 2 - 8);           // not further than halfway to the next hook
        x = c + (x >= c ? opz : -opz);
      }
      x = Math.max(-L / 2 + 12, Math.min(L / 2 - 12, x));
      hookAt.push(x);
      b.hardware({ id: 'hookSmall', pos: [x, -21, zh + 65], n: [0, -1, 0], as: [0, 0, 1], size: [50, 14, 3], colour: '#2a2a2a', label: 'coat hook', explanation: `every ${Math.round(L / p.hooks)} mm on the hanging board` });
    }
    // into the wall: low in the hanging board, between the hooks, where a screwdriver passes under the shelf
    const nw = Math.max(3, Math.ceil((L - 120) / 600) + 1), taken = [...xs.map((x) => [x, t / 2 + 12]), ...hookAt.map((x) => [x, 20])];
    const free = (x) => { for (let d = 0; d < 80; d += 2) for (const v of [x + d, x - d]) if (Math.abs(v) < L / 2 - 25 && taken.every(([q, r]) => Math.abs(q - v) >= r)) return v; return x; };
    for (let i = 0; i < nw; i++) b.hole({ pos: [free(-L / 2 + 60 + (i * (L - 120)) / (nw - 1)), -t, zh + 45], dir: [0, 1, 0], d: 6, L: t, label: 'wall: screw 6 × 80 in a stud or a plug' });
    orderHouseFixings(b);
    b.bending({ name: 'Hat shelf (bags, hats 10 kg)', L: (L - 160) / (nc - 1), t, w: 118, n: 2, P: 100, duration: 'long' });
    b.message('info', `Hanging: ${nw} screws 6 × 80 through the hanging board, in studs or plugs; top of the hat shelf at ± 1.75 m. Move the holes to the studs: plasterboard alone holds nothing.`);
    b.size('front', [-L / 2 - 20, 0, zt + t], [L / 2 + 20, 0, zt + t], 'h', 'upper', 0);
    b.size('side', [0, -D, zt + t], [0, 0, zt + t], 'h', 'upper', 0);
    b.size('front', [-L / 2, 0, zh], [-L / 2, 0, zt + t], 'v', 'left', 0);
    b.infoLine('Outside dimension', `${L + 40} × ${D} × ${hp + t} mm, ${p.hooks} hooks`);
    b.step('Cut hanging board, hat shelves and brackets (triangle, 45°). Round over the visible edges and sand (K120 → K180).');
    b.step('Glue and screw the brackets from behind through the hanging board and the corner cleats between them, tops flush; screw the hat shelves on from below through cleats and brackets.');
    b.step('Finish, fit the hooks and hang the coat rack level.');
  },
};

// ===================================================================== ski/sledge rack
export const skiRack = { // #84
  id: 'skiRack', name: 'Ski and pole rack (wall)', sv: 'Skidställ för vägg', category: 'Storage', outside: true,
  description: 'Wall rack for skis: pairs of pegs between which the skis hang (tip up), with a pole shelf underneath. Also for the shed or carport.',
  parameters: [{ id: 'pairs', label: 'Pair of skis', group: 'Dimensions', type: 'number', min: 1, max: 8, step: 1, defaultValue: 4 }, number('groove', 'Space between the pegs', 40, 90, 60, { hint: 'cross-country ± 50, alpine ± 80' }), finishParameter('woodOil')],
  groups: () => ['pressureTreated', 'structural'],
  fixMat: () => 'hotDipGalvanised',
  build(p, b) {
    const n = p.pairs, g = p.groove, a = g + 45 + 110;      // centres per pair (peg + slot + room for the binding)
    const L = n * a + 60, zl = 1500;
    b.block({ name: 'Wall rail', section: '45x95', chamfer: { direction: [0, 0, -1], size: 25 },  min: [-L / 2, -45, zl], max: [L / 2, 0, zl + 95], remark: 'cut the ends at an angle' });
    for (let i = 0; i < n; i++) {
      const xc = -L / 2 + 30 + a / 2 + i * a;
      for (const s of [1, -1]) {
        const x0 = s > 0 ? xc + g / 2 : xc - g / 2 - 45;
        b.block({ name: 'Peg', section: '45x45', min: [x0, -45 - 180, zl + 25], max: [x0 + 45, -45, zl + 70], remark: 'round the front, top 5° sloping towards the wall' });
        b.screw({ pair: true, pos: [x0 + 22.5, 0, zl + 47.5], dir: [0, -1, 0], through: 45, receive: 180, insertion: 80, type: 'structuralScrew6', label: 'wall rail–peg (from behind, + glue)' });
      }
    }
    // pole board with holes, lower
    const zs = 900;
    b.block({ name: 'Pole rail', section: '45x95', min: [-L / 2, -45, zs], max: [L / 2, 0, zs + 95] });
    b.block({ name: 'Pole shelf', section: '28x120', groups: ['deckingBoards', 'pressureTreated'], min: [-L / 2 + 45, -120, zs + 95], max: [L / 2 - 45, 0, zs + 123], remark: `${2 * n} holes Ø 30 for the poles` });
    for (const x of [-L / 2 + 100, 0, L / 2 - 100]) b.screw({ pos: [x, -22, zs + 123], dir: [0, 0, -1], through: 28, receive: 95, insertion: 40, type: 'structuralScrew5', label: 'pole shelf–rail' });
    for (let i = 0; i < n; i++) for (const dx of [-20, 20]) b.hole({ pos: [-L / 2 + 30 + a / 2 + i * a + dx, -60, zs + 123], dir: [0, 0, -1], d: 30, L: 28, label: 'ski pole' });
    // upright side rails join the top and bottom rail (one piece, easy to hang)
    for (const s of [1, -1]) {
      const x0 = s > 0 ? L / 2 - 45 : -L / 2;
      b.block({ name: 'Side rail', section: '45x45', min: [x0, -90, zs], max: [x0 + 45, -45, zl + 95] });
      for (const z of [zs + 47.5, zl + 47.5]) b.screw({ pos: [x0 + 22.5, -90, z], dir: [0, 1, 0], through: 45, receive: 45, insertion: 35, type: 'structuralScrew5', label: 'side rail–wall rail' });
    }
    // into the wall: above and below each other on both rails, in the room between two pairs of skis
    const mids = Array.from({ length: n + 1 }, (_, i) => (i === 0 ? -L / 2 + 65 : i === n ? L / 2 - 65 : -L / 2 + 30 + i * a)).filter((_, i) => i === 0 || i === n || i % Math.max(1, Math.floor(600 / a)) === 0);
    for (const z of [zs + 30, zl + 68]) for (const x of mids) b.hole({ pos: [x, -45, z], dir: [0, 1, 0], d: 6, L: 45, label: 'wall: screw 6 × 120 in a stud or a plug' });
    orderHouseFixings(b);
    { const nh = Math.max(2, Math.ceil(L / 500)); for (let i = 0; i < nh; i++) b.angleBracket({ c: [-L / 2 + 120 + (i * (L - 240)) / (nh - 1), -45, zs + 95], nA: [0, -1, 0], nB: [0, 0, -1], explanation: 'support the pole shelf' }); }
    b.bending({ name: 'Peg (skis 4 kg)', L: 180, t: 45, w: 45, n: 1, P: 40 * 1.5, kind: 'cantilever' });
    b.message('info', `Wall rails: ${2 * mids.length} screws 6 × 120 in the studs of the shed or in plugs, half of them in each rail. Move the holes to the studs.`);
    b.size('front', [-L / 2, 0, zl + 95], [L / 2, 0, zl + 95], 'h', 'upper', 0);
    b.size('front', [-L / 2, 0, 0], [-L / 2, 0, zl + 95], 'v', 'left', 0);
    b.infoLine('Places', `${n} pair of skis, ${2 * n} poles`);
    b.step('Cut wall rails, pegs and pole shelf. Round over the front of the pegs; drill the holes Ø30 in the pole shelf.');
    b.step('Screw the pins from behind through the wall rail (glue + 2 structural screws), groove ' + g + ' mm.');
    b.step('Screw the pole shelf on the pole rail with the angle brackets underneath, and the two side rails on both wall rails: one piece. Hang it level and screw both rails to the wall.');
  },
};

// ===================================================================== boot/glove drying rack
export const dryingRack = { // #85
  id: 'dryingRack', name: 'Boot and glove drying rack', sv: 'Torkställ för stövlar och vantar', category: 'Storage', outside: false,
  description: 'Wall rack with round pegs angled upwards: bottom for boots (upside down), top for gloves and hats. By the radiator or in the utility room.',
  parameters: [number('length', 'Length', 400, 1600, 800), { id: 'pins', label: 'Pegs per row', group: 'Dimensions', type: 'number', min: 2, max: 10, step: 1, defaultValue: 5 }, finishParameter('furnitureOil')],
  groups: () => ['planed', 'dowelRod'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const L = p.length, n = p.pins, z0 = 400, H = 600, a = rad(20);
    // panel of lying boards (visible side in front), with two support rails behind it against the wall: the boards are screwed from behind through
    // the rails – no screw heads in front
    const boards = equalBoards(z0, z0 + H, 118, 3);
    for (const [z1, z2] of boards) b.block({ name: 'Back board', visible: 'front', section: '21x118', min: [-L / 2, -42, z1], max: [L / 2, -21, z2], rip: ripSize(z2 - z1, 118), ripCuts: 1, chamfer: { direction: [0, -1, 0], size: 2 }, remark: 'front edges lightly chamfered (V-groove between the boards)' });
    for (const x of [-L / 2 + 60, L / 2 - 60]) {
      b.block({ name: 'Support rail', section: '21x43', min: [x - 21.5, -21, z0], max: [x + 21.5, 0, z0 + H], remark: 'behind the boards, against the wall' });
      for (const [z1, z2] of boards) for (const dz of [-25, 25]) b.screw({ pos: [x, 0, (z1 + z2) / 2 + dz], dir: [0, -1, 0], through: 21, receive: 21, insertion: 15, type: 'woodScrew', label: 'support rail–board (from behind)' });
      // hanging: through board and support rail into the wall, countersunk and filled with a wood plug
      for (const z of [z0 + 60, z0 + H - 60]) b.hole({ pos: [x, -42, z], dir: [0, 1, 0], d: 10, L: 42, label: 'wall: screw 6 × 80 + plug, Ø10 countersunk and filled with a wood plug' });
    }
    orderHouseFixings(b);
    b.article('woodDowel', 4, 'wooden plug Ø10 over the countersunk wall screws (glue in, plane flush)');
    const pin = (x, z, len) => {
      const d = 27, dy = Math.cos(a), dz = Math.sin(a);
      const y0 = -42, P = (l, h) => [x - d / 2, y0 - l * dy, z + l * dz + h];
      b.part({ name: len > 200 ? 'Boot peg (round rod Ø27)' : 'Glove peg (round rod Ø27)', section: '27x27', groups: ['dowelRod'], poly: [P(0, -d / 2), P(len, -d / 2 - 0), P(len, d / 2), P(0, d / 2)].map((q, i) => (i < 2 ? q : q)), n: [1, 0, 0], as: norm([0, -dy, dz]), length: len, angleA: 20, remark: '15 mm deep in a hole Ø27 at 20°, glued; round over the end' });
      b.glue(1);
      b.glueSeamLine([x - d / 2, y0, z], [x + d / 2, y0, z]);   // peg glued in the hole
    };
    const nMax = Math.max(1, Math.floor((L - 240) / 60) + 1);
    if (n > nMax) b.adjusted(`At most ${nMax} pins per row at ${L} mm (at least 60 mm between them); ${nMax} used.`);
    const nP = Math.min(n, nMax);
    for (let i = 0; i < nP; i++) {
      const x = nP === 1 ? 0 : -L / 2 + 60 + 60 + (i * (L - 240)) / (nP - 1);
      pin(x, z0 + 130, 280);
      pin(x + (n > 1 ? 0 : 0), z0 + 450, 160);
    }
    b.message('info', 'Drill the holes Ø27 at 20° (drilling jig: block with angled hole). Glue in the pegs. Hang with 4 screws and plugs through boards and support rails; holes countersunk and closed with a wooden plug.');
    b.size('front', [-L / 2, 0, z0 + H], [L / 2, 0, z0 + H], 'h', 'upper', 0);
    b.size('front', [-L / 2, 0, z0], [-L / 2, 0, z0 + H], 'v', 'left', 0);
    b.infoLine('Pegs', `${nP} for boots (280 mm), ${nP} for gloves (160 mm), 20° upwards`);
    b.step('Cut the back boards, support rails and pegs (round rod Ø27). Lightly chamfer the front edges of the boards and screw them from behind through the support rails (2 per board per rail).');
    b.step('Drill the holes at 20° and glue in the pegs; round over the ends.');
    b.step('Finish and hang the rack, preferably above or next to a radiator.');
  },
};

// ===================================================================== tool wall
export const toolWall = { // #79
  id: 'toolWall', name: 'Tool wall (slatted)', sv: 'Verktygstavla av ribbor', category: 'Workshop', outside: false,
  description: 'Wall of horizontal slats with gaps on vertical rails: hooks and holders slide in anywhere. Simpler alternative to French cleats.',
  parameters: [number('width', 'Width', 600, 2400, 1200), number('height', 'Height', 400, 1200, 800), number('gap', 'Gap between the slats', 10, 25, 15, { hint: 'hooks ± 15 mm' }), boxBoards('turn the planed side outwards and sand it', 95), finishParameter('none')],
  groups: () => ['planed', 'panel', 'structural'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const { t } = parseSize(p.board), B = p.width, H = p.height, g = p.gap, z0 = 900;
    const nR = Math.max(2, Math.ceil((B - 45) / 600) + 1);
    const xs = Array.from({ length: nR }, (_, i) => -B / 2 + 30 + (i * (B - 105)) / (nR - 1));
    for (const x0 of xs) b.block({ name: 'Vertical rail', section: '45x45', min: [x0, -45, z0], max: [x0 + 45, 0, z0 + H] });
    const n = Math.max(2, Math.ceil((H + g) / (95 + g) - 1e-6)), w = (H - (n - 1) * g) / n;
    for (let i = 0; i < n; i++) {
      const z = z0 + i * (w + g);
      b.block({ name: 'Slat', section: p.board, min: [-B / 2, -45 - t, z], max: [B / 2, -45, z + w], rip: ripSize(w, 95), ripCuts: 1, remark: 'lightly chamfer the top (hooks grip better)' });
      for (const x0 of xs) for (const d of w >= 70 ? [-1, 1] : [0]) b.screw({ fromRear: true, pos: [x0 + 22.5 + d * 8, -45 - t, z + w / 2 + d * 0.24 * w], dir: [0, 1, 0], through: t, receive: 45, insertion: 25, type: 'woodScrew', label: 'slat–rail' });
    }
    // wall screws in the gaps between the slats: at the top, at the bottom and every ≤ 450 mm between
    const m = Math.min(n - 1, Math.max(2, Math.ceil(H / 450))), gaps = Array.from({ length: m }, (_, i) => Math.round(m > 1 ? (i * (n - 2)) / (m - 1) : 0));
    for (const x0 of xs) for (const i of gaps) b.hole({ pos: [x0 + 22.5, -45, z0 + (i + 1) * (w + g) - g / 2], dir: [0, 1, 0], d: 7, L: 45, label: 'wall screw through the rail' });
    b.article('houseScrew6', xs.length * gaps.length, 'on the wall: as long as the timber + 50 mm in the stud or plug');
    b.article('toolHook', Math.round(B / 100), 'hooks to hang between the slats');
    b.message('info', 'Vertical rails on studs, or with plugs in masonry. Gap ' + g + ' mm: use a spacer batten when screwing.');
    b.size('front', [-B / 2, 0, z0 + H], [B / 2, 0, z0 + H], 'h', 'upper', 0);
    b.size('front', [-B / 2, 0, z0], [-B / 2, 0, z0 + H], 'v', 'left', 0);
    b.infoLine('Slats', `${n} × ${t} × 95${w < 94.99 ? ` (ripped to ${Math.round(w)})` : ''}, gap ${g} mm`);
    b.step('Cut rails and slats; lightly bevel the top of each slat.');
    b.step(`Lay the slats face down with a ${g} mm spacer batten and screw the vertical rails on from behind, 2 screws per crossing.`);
    b.step('Hold the tool wall level against the wall and screw it on through the gaps between the slats, through the rails into the studs or plugs.');
  },
};

export const designs = [wallShelf, spiceRack, kitchenWallRack, coatRack, skiRack, dryingRack, toolWall];
