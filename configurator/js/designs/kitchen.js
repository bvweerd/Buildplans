// Kitchen: rack for cutting boards and pan lids, and a tray with handles.
import { equalBoards, ripSize } from '../blocks/distribute.js';
import { finishParameter, number } from '../blocks/parameters.js';

// ===================================================================== cutting board rack
export const cuttingBoardRack = { // #66
  id: 'cuttingBoardRack', name: 'Cutting board / pan lid rack', sv: 'Skärbräda- och lockställ', category: 'Kitchen & dining', outside: false,
  description: 'Rack for the worktop or in a cupboard: upright dividers on a base board.',
  parameters: [{ id: 'bays', label: 'Number of bays', group: 'Dimensions', type: 'number', min: 2, max: 8, step: 1, defaultValue: 4 }, number('bay', 'Compartment width', 25, 80, 40, { hint: 'chopping boards ± 30, lids ± 50' }), finishParameter('furnitureOil')],
  groups: () => ['planed'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const n = p.bays, v = p.bay, ts = 15, D = 118;
    const L = n * v + (n + 1) * ts;
    b.block({ name: 'Base board', visible: 'upper', section: '21x118', min: [-L / 2, -D / 2, 0], max: [L / 2, D / 2, 21], remark: 'round the edges, felt pads underneath' });
    for (let i = 0; i <= n; i++) {
      const x0 = -L / 2 + i * (v + ts);
      const tall = i === 0 || i === n;
      b.block({ name: tall ? 'End divider' : 'Divider', section: '15x95', min: [x0, -47.5, 21], max: [x0 + ts, 47.5, 21 + (tall ? 160 : 120)], remark: 'round the top corners' });
      b.screw({ pair: true, pos: [x0 + ts / 2, 0, 0], dir: [0, 0, 1], through: 21, receive: 95, insertion: 20, type: 'woodScrew', label: 'base board–divider (from below, + glue)' });
      b.glue(1);
    }
    b.size('front', [-L / 2, 0, 0], [L / 2, 0, 0], 'h', 'lower', 0);
    b.size('front', [-L / 2, 0, 0], [-L / 2, 0, 181], 'v', 'left', 0);
    b.infoLine('Outside dimension', `${L} × ${D} × 181 mm, ${n} compartments of ${v} mm`);
    b.step('Cut base board and dividers; round over the top corners of the dividers (R 20) and sand everything smooth.');
    b.step('Mark the dividers on the base board, glue them and screw from below (pre-drill, countersink the heads).');
    b.step('Finish with cooking oil or wood oil (food-safe) and stick felt pads under the base board.');
  },
};

// ===================================================================== tray
export const servingTray = { // #69
  id: 'servingTray', name: 'Serving tray with handles', sv: 'Serveringsbricka', category: 'Kitchen & dining', outside: false,
  description: 'Serving tray with a bottom of glued slats, low side rims and higher end pieces with a hand hole.',
  parameters: [number('length', 'Length', 300, 700, 500), number('width', 'Width', 200, 450, 330), finishParameter('furnitureOil')],
  groups: () => ['planed'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const L = p.length, W = p.width, tk = 15;
    let nDowel = 0;
    const dowel = (pos, dir, joint) => { nDowel++; b.hole({ pos, dir, d: 6, L: tk - 4 + 18, label: `blind dowel Ø6 + glue (${joint})` }); };
    // bottom: slats 15×69 lengthwise, glued to one panel, and a low rim on each long side
    for (const [y0, y1] of equalBoards(-W / 2 + tk, W / 2 - tk, 69, 0)) {
      b.block({ name: 'Bottom slat', section: '15x69', glued: true, min: [-L / 2 + tk, y0, 0], max: [L / 2 - tk, y1, 15], rip: ripSize(y1 - y0, 69), ripCuts: 1 });
      for (const s of [1, -1]) dowel([s * (L / 2 - 4), (y0 + y1) / 2, 7.5], [-s, 0, 0], 'end piece–bottom');
    }
    for (const s of [1, -1]) {
      const y0 = s > 0 ? W / 2 - tk : -W / 2;
      b.block({ name: 'Side rim', section: '15x69', min: [-L / 2 + tk, y0, 0], max: [L / 2 - tk, y0 + tk, 50], rip: 50, remark: 'ripped to 50 mm' });
      for (const e of [1, -1]) for (const dz of [-8, 8]) dowel([e * (L / 2 - 4), s * (W / 2 - tk / 2), 25 + dz], [-e, 0, 0], 'end piece–side rim');
    }
    // the ends last: each goes onto all its dowels at once
    for (const s of [1, -1]) {
      const x0 = s > 0 ? L / 2 - tk : -L / 2;
      b.block({ name: 'End piece with handle', section: '15x95', min: [x0, -W / 2, 0], max: [x0 + tk, W / 2, 95], remark: 'hand hole 25 × 110 mm (2 holes Ø25 + jigsaw), round over the top', rip: undefined });
      b.hole({ pos: [s > 0 ? L / 2 : -L / 2, -42.5, 65], to: [s > 0 ? L / 2 : -L / 2, 42.5, 65], dir: [-s, 0, 0], d: 25, L: tk, label: 'hand hole 25 × 110 (2× Ø25 centre to centre 85, cut out in between)' });
    }
    b.article('woodDowel', nDowel, 'Ø6 × 30, with wood glue');
    b.glue(6);
    b.size('front', [-L / 2, 0, 95], [L / 2, 0, 95], 'h', 'upper', 0);
    b.size('side', [0, -W / 2, 95], [0, W / 2, 95], 'h', 'upper', 0);
    b.infoLine('Outside dimension', `${L} × ${W} × 95 mm`);
    b.step('Cut end pieces, side rims (rip to 50 mm) and bottom slats. Drill two holes Ø25 in each end piece and saw out the hand hole between them; sand round.');
    b.step('Glue the bottom slats into a panel and let dry; sand flat. Drill the blind dowel holes Ø6 in the end pieces (not right through) and in the ends of the rims and the bottom.');
    b.step('Glue the side rims against the bottom, then press the two end pieces with their dowels onto both; clamp until the glue is dry.');
    b.step('Finish with food-safe oil or varnish.');
  },
};

export const designs = [cuttingBoardRack, servingTray];
