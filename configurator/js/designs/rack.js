// Generic rack: side frames (2 posts + cross rails per shelf), shelves of boards, long rails at the rear against racking, a middle frame in
// long racks.
// Other racks on the same frame (seedling rack, drying rack for onions and herbs) add to the preset:
//   boards           choice of shelf boards [[section, note], …];  gap: space between them (default 8)
//   parameters       settings of their own
//   levels(p, zTop, b)  undersides of the shelves (default: evenly spaced, the highest at zTop)
//   rearInside       true: rear long rails between the cross rails, in front of the uprights, flush under the shelves (nothing sticks out at the back); cross rails chamfered at the front
//   rearBrace        true: brace from corner to corner between the rear long rails (tall racks)
//   finish(p, b, c)  parts, messages and steps of their own
import { parseSize } from '../core/catalogue.js';
import { axes } from '../blocks/basis.js';
import { rearBrace } from '../blocks/brace.js';
import { finishParameter, fixMatParameter, speciesParameter, WOOD_OUTSIDE } from '../blocks/parameters.js';
import { screwsAcross } from '../blocks/distribute.js';

const MAT_OUTSIDE = WOOD_OUTSIDE;
const opt = (l) => l.map(([m, n]) => ({ value: m, label: `${m.replace('x', ' × ')}${n ? ' ' + n : ''}` }));

export function makeRack(preset) {
  const s = preset.std, r = preset.range, outside = !!preset.outside;
  const boards = preset.boards ?? (outside ? [['28x120', 'decking board'], ['28x145', 'decking board'], ['28x70', 'picket'], ['22x95', 'decking board'], ['45x95', '']] : [['22x145', 'baspanel'], ['22x120', 'baspanel'], ['20x120', 'tongue-and-groove boarding'], ['21x95', 'planed'], ['45x95', '']]);
  return {
    id: preset.id, name: preset.name, sv: preset.sv, category: preset.category, outside, description: preset.description,
    parameters: [
      { id: 'width', label: 'Width', group: 'Dimensions', type: 'number', unit: 'mm', min: r.width[0], max: r.width[1], step: 10, defaultValue: s.width },
      { id: 'height', label: 'Height', group: 'Dimensions', type: 'number', unit: 'mm', min: r.height[0], max: r.height[1], step: 10, defaultValue: s.height },
      { id: 'depth', label: 'Depth', group: 'Dimensions', type: 'number', unit: 'mm', min: r.depth[0], max: r.depth[1], step: 10, defaultValue: s.depth },
      { id: 'shelfBoards', label: 'Number of shelves', group: 'Dimensions', type: 'number', min: 1, max: r.shelfBoards ?? 8, step: 1, defaultValue: s.shelfBoards },
      { id: 'lowest', label: 'Bottom shelf height', group: 'Dimensions', type: 'number', unit: 'mm', min: r.lowest ?? 40, max: 400, step: 10, defaultValue: s.lowest ?? 100 },
      ...(preset.parameters ?? []),
      ...(outside ? [speciesParameter(MAT_OUTSIDE)] : []),
      { id: 'upright', label: 'Uprights', group: 'Material', type: 'choice', defaultValue: s.upright ?? '45x45', options: opt([['45x45', ''], ['45x70', ''], ['45x95', '']]) },
      { id: 'board', label: 'Shelf boards', group: 'Material', type: 'choice', defaultValue: s.board, options: opt(boards) },
      ...(outside ? [fixMatParameter('stainless_a2')] : []),
      finishParameter(s.finish ?? 'none'),
    ],
    groups: (p) => (outside ? MAT_OUTSIDE[p.material].groups : ['structural', 'panel', 'planed']),
    fixMat: () => 'galvanised',
    build(p, b) { buildRack(p, b, preset); },
  };
}

function buildRack(p, b, preset) {
  const outside = !!preset.outside;
  const { t: st, w: sw } = parseSize(p.upright);     // st along X, sw along Y
  const rail = outside ? '45x45' : '45x45';
  const { t: tr, w: wr } = parseSize(rail);
  const { t: tp, w: wp } = parseSize(p.board);
  const B = p.width, D = p.depth, H = p.height, n = p.shelfBoards;
  const gap = preset.gap ?? 8;
  const screw = outside ? (tp <= 28 ? 'deckScrew' : 'structuralScrew5') : 'structuralScrew5';
  if (D < 2 * sw + 40) { b.message('error', 'Depth too small for these uprights.'); b.abort(); return; }
  const zTop = H - tp;                                   // top shelf on the top
  const lowest = Math.min(p.lowest, n > 1 ? zTop - 150 * (n - 1) : zTop);
  if (lowest < p.lowest) b.adjusted(`Bottom shelf limited to ${Math.round(lowest)} mm: with ${n} shelves and 150 mm between them it does not fit any higher.`);
  if (lowest < 50) { b.message('error', 'Too many shelves for this height.'); b.abort(); return; }
  const zs = preset.levels ? preset.levels(p, zTop, b) : n === 1 ? [lowest] : Array.from({ length: n }, (_, i) => lowest + (i * (zTop - lowest)) / (n - 1));
  // frames: x positions (outside of the left post)
  const nFields = Math.max(1, Math.ceil((B - 2 * st) / (preset.maxField ?? 1000)));
  const frameX = Array.from({ length: nFields + 1 }, (_, i) => -B / 2 + (i * (B - st)) / nFields);
  // two screws per crossing on a diagonal; on both sides of a middle upright the diagonals cross, so the points do not meet
  const two = (sy, za, put, turn = -1) => { for (const e of [-1, 1]) put(sy * (D / 2 - sw / 2) + e * Math.max(10, sw * 0.22), za + wr / 2 + turn * e * 8); };
  // long rails between the cross rails under the lowest and the top shelf: joined through the cross rails, before a middle
  // upright covers those screws; in front of the rear uprights, so the screws into those stay within reach
  const inner = !!preset.rearInside, yl = D / 2 - sw, joined = inner ? [...new Set([zs[0], zs[zs.length - 1]])] : [];
  const front = preset.rearInside ? { chamfer: { direction: [0, -1, -1], size: 25 }, remark: 'front chamfered at 45°' } : {};
  for (const z of joined) for (let v = 0; v < nFields; v++) {
    const a = frameX[v] + st + tr, c = frameX[v + 1] - tr;
    b.begin('Shelf frame', 'a long rail between two cross rails, an upright away from their rear ends');
    for (const x of [a - tr, c]) b.block({ name: 'Cross rail', section: rail, min: [x, -D / 2, z - wr], max: [x + tr, D / 2, z], ...front });
    b.block({ name: 'Rear long rail', section: rail, min: [a, yl - tr, z - wr], max: [c, yl, z] });
    for (const [x, s1] of [[a, 1], [c, -1]]) for (const e of [-1, 1]) b.screw({ pos: [x - s1 * tr, yl - tr / 2 + e * 10, z - wr / 2 + e * 10], dir: [s1, 0, 0], through: tr, receive: c - a, insertion: 55, type: 'structuralScrew5', label: 'cross rail–long rail' });
    b.end();
  }
  for (const [fi, x0] of frameX.entries()) {
    b.begin(fi > 0 && fi < frameX.length - 1 ? 'Middle frame' : 'Side frame', 'uprights with cross rails, assemble flat on the floor');
    for (const sy of [1, -1]) {
      const y0 = sy > 0 ? D / 2 - sw : -D / 2;
      b.block({ name: 'Upright', section: p.upright, min: [x0, y0, 0], max: [x0 + st, y0 + sw, H] });
    }
    // cross rail under every shelf, on the inside of the frame (end frames) or centred on it
    const xr = fi === 0 ? x0 + st : fi === frameX.length - 1 ? x0 - tr : x0 + st / 2 - tr / 2;
    const middle = fi > 0 && fi < frameX.length - 1;
    for (const z of zs) {
      const za = z - wr;
      if (middle) {
        // middle frame: a rail on both sides of the post
        for (const xx of [x0 - tr, x0 + st]) {
          if (!joined.includes(z)) b.block({ name: 'Cross rail', section: rail, min: [xx, -D / 2, za], max: [xx + tr, D / 2, z] });
          for (const sy of [1, -1]) two(sy, za, (y, z2) => b.screw({ pos: [xx === x0 - tr ? xx : xx + tr, y, z2], dir: [xx === x0 - tr ? 1 : -1, 0, 0], through: tr, receive: st, insertion: preset.rearInside ? 15 : 35, type: 'structuralScrew5', label: 'cross rail–upright (+ glue)' }), xx < x0 && !preset.rearInside ? 1 : -1);
        }
      } else {
        if (!joined.includes(z)) b.block({ name: 'Cross rail', section: rail, min: [xr, -D / 2, za], max: [xr + tr, D / 2, z], ...front });
        const side = fi === 0 ? -1 : 1;                  // screw from the inside through the rail
        for (const sy of [1, -1]) two(sy, za, (y, z2) => b.screw({ pos: [fi === 0 ? xr + tr : xr, y, z2], dir: [side, 0, 0], through: tr, receive: st, type: 'structuralScrew5', label: 'cross rail–upright (+ glue)' }));
      }
      b.glue(2);
    }
    b.end();
  }
  // shelves: boards between the outer frames (they run over the middle frames)
  const nPl = Math.max(1, Math.ceil((D + gap) / (wp + gap) - 1e-6));   // shelf completely filled: rip the boards to width
  const wReal = (D - (nPl - 1) * gap) / nPl;
  if (wReal > wp + 0.5) b.message('info', 'Shelf boards slightly narrower than the depth: a larger gap remains.');
  const width = Math.min(wp, wReal);
  const sp = nPl > 1 ? (D - nPl * width) / (nPl - 1) : 0;
  // long rails at the rear (stability lengthwise)
  const zl = preset.rearInside ? [] : [zs[0] - wr - 5 - wr, H - 120].filter((z, i, a) => z >= 0 && (i === 0 || Math.abs(z - a[0]) > wr + 10 || a[0] < 0));
  for (const z of zl) {
    b.block({ name: 'Rear long rail', section: rail, min: [-B / 2, D / 2, z], max: [B / 2, D / 2 + tr, z + wr] });
    // thin post: from the inside, no screw heads on the back; deep post: from the back through the rail, or the screws get too long
    for (const x0 of frameX) {
      if (sw > 45) b.screw({ pair: true, pos: [x0 + st / 2, D / 2 + tr, z + wr / 2], dir: [0, -1, 0], through: tr, receive: sw, insertion: 45, type: 'structuralScrew5', label: 'long rail–upright (from the back)' });
      else b.screw({ pair: true, pos: [x0 + st / 2, D / 2 - sw, z + wr / 2], dir: [0, 1, 0], through: sw, receive: tr, insertion: Math.max(12, tr - 6), type: 'structuralScrew5', label: 'upright–long rail (from inside)' });
    }
  }
  // per bay: board from the inside of one frame to the inside of the next, resting on the cross rails at both ends
  for (let v = 0; v < nFields; v++) {
    const x0 = frameX[v] + st, x1 = frameX[v + 1];
    const rL = x0 + tr / 2, rR = x1 - tr / 2;            // centre of the cross rails in this bay
    for (const z of zs) for (let i = 0; i < nPl; i++) {
      const y0 = -D / 2 + i * (width + sp);
      b.block({ name: 'Shelf board', visible: 'upper', section: p.board, min: [x0, y0, z], max: [x1, y0 + width, z + tp], rip: Math.abs(width - wp) > 0.01 ? width : undefined, ripCuts: 1 });
      for (const x of [rL, rR]) if (tp >= 45) for (const d of width >= 70 ? [-width * 0.22, width * 0.22] : [0]) b.screw({ pos: [x, y0 + width / 2 + d, z - wr], dir: [0, 0, 1], through: wr, receive: tp, insertion: 30, type: screw, label: 'shelf–rail (from below)' });
      else for (const y of screwsAcross(y0, y0 + width)) b.screw({ fromRear: true, pos: [x, y, z + tp], dir: [0, 0, -1], through: tp, receive: wr, type: screw, label: 'shelf–rail' });
    }
  }
  if (preset.rearBrace && zl.length > 1) rearBrace(axes(b), { u0: -B / 2, u1: B / 2, v0: zl[0] + wr, v1: zl[1], surface: D / 2, posts: frameX.map((x) => x + st / 2), depth: sw });
  // strength
  const field = (B - st) / nFields;
  const q = preset.loadPerM ?? 0.5;
  b.bending({ name: `Shelf board (${preset.loadName ?? '50 kg/m'})`, L: field, t: tp, w: width, n: 1, P: 0.625 * q * field * (width / D) * 2, duration: 'long' });
  if (H > 1000) { b.message('warning', 'Tall shelving: anchor to the wall with 2 angle brackets.'); b.wallAnchor({ side: 1, explanation: 'shelving against the wall' }); }

  b.size('front', [-B / 2, 0, H], [B / 2, 0, H], 'h', 'upper', 0);
  b.size('front', [-B / 2, 0, 0], [-B / 2, 0, H], 'v', 'left', 0);
  if (n > 1) b.size('front', [-B / 2, 0, zs[0] + tp], [-B / 2, 0, zs[1] + tp], 'v', 'left', 1);
  b.size('side', [0, -D / 2, H], [0, D / 2, H], 'h', 'upper', 0);
  b.infoLine('Outside dimension (W × D × H)', `${B} × ${D + (inner ? 0 : tr)} × ${H} mm`);
  b.infoLine('Shelves', `${zs.length} × ${Math.round(B)} × ${D} mm, ${nPl} boards per shelf`);

  b.step('Cut uprights, cross rails, shelf boards and long rails to length (cut-list).');
  if (inner) b.step('Join the cross rails of the lowest and the top shelf with the long rails first, screwed through the cross rails: flush at the top, and the width of an upright away from their rear ends, so the uprights fit beside them.');
  b.step(inner ? 'Screw the uprights on these shelf frames, then the cross rails of the shelves between them (2 screws per crossing, glue).' : 'Make the side frames flat on the floor: 2 uprights + cross rails at the shelf heights (2 screws per crossing, glue).');
  b.step(inner ? 'Stand the rack up and check for square.' : 'Stand the frames up, screw the long rails on at the back and check for square.');
  if (preset.rearBrace && zl.length > 1) b.step('Screw the brace on the back from corner to corner: it keeps the loaded rack from leaning sideways.');
  b.step('Screw the shelf boards on from below through the cross rails (boards at the front and back fit between the uprights).');
  preset.finish?.(p, b, { B, D, H, st, sw, zs, frameX, zTop, tr, wr });
  if (H > 1000) b.step('Anchor the shelving to the wall.');
}
