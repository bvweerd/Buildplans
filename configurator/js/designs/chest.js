// Generic chest with lid: lying boards around corner posts, bottom on rails (slats outdoors / plywood indoors), lid of boards on
// ledges, hinges.
import { parseSize } from '../core/catalogue.js';
import { axes, cornerLaths, layer, panel, distribution } from '../blocks/basis.js';
import { lid, gripHole, hinge, ledgeReach, KNUCKLE } from '../blocks/lid.js';
import { finishParameter, fixMatParameter, speciesParameter, WOOD_OUTSIDE } from '../blocks/parameters.js';

const MATERIAL_OUTSIDE = { treated: WOOD_OUTSIDE.treated, spruce: { ...WOOD_OUTSIDE.spruce, label: 'Untreated spruce (paint)' } };
const opt = (l) => l.map(([m, n]) => ({ value: m, label: `${m.replace('x', ' × ')} ${n}` }));

/** preset: id, name, sv, category, description, outside, defaults (length, width, height, board), range, to sit on, safety */
export function makeChest(preset) {
  const s = preset.std, r = preset.range, outside = !!preset.outside;
  const boards = outside ? [['28x120', 'decking board'], ['28x145', 'decking board'], ['22x95', 'decking board'], ['22x120', 'baspanel'], ['22x145', 'baspanel']]
    : [['21x118', 'planed pine'], ['21x95', 'planed pine'], ['22x120', 'baspanel (rough)'], ['22x145', 'baspanel (rough)']];
  return {
    id: preset.id, name: preset.name, sv: preset.sv, category: preset.category, outside, description: preset.description,
    parameters: [
      { id: 'length', label: 'Length', group: 'Dimensions', type: 'number', unit: 'mm', min: r.length[0], max: r.length[1], step: 10, defaultValue: s.length },
      { id: 'width', label: 'Depth', group: 'Dimensions', type: 'number', unit: 'mm', min: r.width[0], max: r.width[1], step: 10, defaultValue: s.width },
      { id: 'height', label: 'Height (± due to board width)', group: 'Dimensions', type: 'number', unit: 'mm', min: r.height[0], max: r.height[1], step: 10, defaultValue: s.height },
      { id: 'lid', label: 'Lid with hinges', group: 'Dimensions', type: 'tick', defaultValue: true },
      { id: 'handles', label: 'Carrying handles (end grain)', group: 'Dimensions', type: 'choice', defaultValue: s.handles ?? 'none', options: [{ value: 'none', label: 'none' }, { value: 'handHole', label: 'hand hole in the wall (2× Ø30, cut out)' }, { value: 'handle', label: 'bow handle (hardware)' }] },
      ...(outside ? [speciesParameter(MATERIAL_OUTSIDE)] : []),
      { id: 'board', label: 'Boards', group: 'Material', type: 'choice', defaultValue: s.board, options: opt(boards) },
      ...(outside ? [fixMatParameter('stainless_a2')] : []),
      finishParameter(outside ? 'woodOil' : 'furnitureOil'),
    ],
    groups: (p) => (outside ? MATERIAL_OUTSIDE[p.material].groups : ['planed', 'panel', 'structural']),
    fixMat: () => 'galvanised',
    build(p, b) { buildChest(p, b, preset); },
  };
}

/**
 * Handle on the end: hand hole (2 holes Ø30 with the wood between sawn out, in one board, ± 50 below the top) or a pull handle
 * (screwed from the inside).
 */
function carryHandle(b, kind, { sx, L, hb, t, wall, outside }) {
  if (!kind || kind === 'none') return;
  const zr = (d) => { const z = [...d.lower, ...d.upper].map((q) => q[2]); return [Math.min(...z), Math.max(...z)]; };
  if (kind === 'handHole') {
    // the highest board that is wide enough (≥ 70: hole 30 + 20 wood above and below) and not too low
    const candidate = wall.map((d) => ({ d, z: zr(d) })).filter((x) => x.z[1] - x.z[0] >= 70 && x.z[1] > hb - 160).sort((a, c) => c.z[1] - a.z[1]);
    if (!candidate.length) { b.adjusted('Hand hole does not fit in the top wall boards (too narrow): bow handle used.'); kind = 'handle'; }
    else {
      const zc = Math.max((candidate[0].z[0] + candidate[0].z[1]) / 2, candidate[0].z[1] - 45);
      b.hole({ pos: [sx * L / 2, -35, zc], to: [sx * L / 2, 35, zc], dir: [-sx, 0, 0], d: 30, L: t, label: 'hand hole 30 × 100 (2× Ø30 centre to centre 70, cut out in between, round the edges)' });
      return;
    }
  }
  b.hardware({ id: 'pullHandle', pos: [sx * L / 2, 0, hb - 70], n: [sx, 0, 0], as: [0, 1, 0], size: [160, 22, 4], label: 'carrying handle', explanation: outside ? 'carrying handle on the end (stainless steel screws)' : 'carrying handle on the end (from inside with short bolts or screws)' });
}

function buildChest(p, b, preset) {
  if (p.material === 'treated' && /^22x1[24]/.test(p.board ?? '')) {
    const fresh = p.board === '22x145' ? '28x145' : '28x120';
    b.adjusted(`Base panel ${p.board.replace('x', ' × ')} does not exist in preserved timber: decking ${fresh.replace('x', ' × ')} used.`);
    p = { ...p, board: fresh };
  }
  // Chest from blocks: corner posts inside, walls of lying boards screwed from the inside through the corner posts and bottom
  // rails; bottom and lid from below through their rails.
  const outside = !!preset.outside;
  const A = axes(b);
  const { t, w } = parseSize(p.board);
  const pp = 45, post = '45x45';
  const groupPost = outside ? ['pressureTreated', 'structural'] : ['structural'];
  const L = p.length, B = p.width, hb = p.height;
  const xi = L / 2 - t, yi = B / 2 - t;
  if (xi - pp < 80 || yi - pp < 80) { b.message('error', 'Chest too small.'); b.abort(); return; }
  const filter = /Corner post|Bottom rail|Bottom end strip|Lid stay block/;

  // ---- corner posts, short walls flat on the bench, then the bottom rails (they cover the lowest screws of the short walls) ----
  b.begin('Chest body', 'corner posts and bottom rails; walls screwed from inside');
  for (const sx of [1, -1]) for (const sy of [1, -1]) {
    const x0 = sx > 0 ? xi - pp : -xi, y0 = sy > 0 ? yi - pp : -yi;
    A.block('Corner post', post, [x0, y0, 0], [x0 + pp, y0 + pp, hb], { groups: groupPost, remark: 'corner cleat: screw the wall boards on from inside' });
  }
  const rs = 45, xb = xi - pp;
  // the bottom lies between the corner posts: a strip closes the 45 mm beside it, flush with its top
  const zBottom = rs + (outside ? 28 : 12), yp = yi - pp;
  for (const sx of [1, -1]) A.block('Bottom end strip', '45x45', [sx > 0 ? xb : -xi, -yp, zBottom - 45], [sx > 0 ? xi : -xb, yp, zBottom], { groups: groupPost, remark: 'between the corner posts, top flush with the bottom: nothing falls through beside it' });
  // as thick as the corner post: brings the lid stay into the plane of the lid ledge
  const yStay = yp - 69.5, zStay = hb - 110;
  if (p.lid) for (const sx of [1, -1]) A.block('Lid stay block', '45x45', [sx > 0 ? xb : -xi, yStay - 22.5, Math.max(zBottom + 1, zStay - 80)], [sx > 0 ? xi : -xb, yStay + 22.5, zStay + 90], { groups: groupPost, remark: 'on the end wall, in front of the rear corner post' });
  // A hand hole needs a wide board at the top: when the top boards would be ripped narrow, the whole board goes on top and
  // the ripped ones at the bottom (behind the plinth); otherwise the hole would end up low, behind the plinth.
  const ripLow = p.handles === 'handHole' && distribution(0, hb, w, 0).some((q) => q.a1 > hb - 1 && q.a1 - q.a0 < 70) && w >= 70;
  // ---- walls: the short ones go between the long ones, which run over the full length ----
  for (const sx of [1, -1]) {
    const wall = panel(A.sub({ o: [sx * xi, 0, 0], u: [0, 1, 0], v: [sx, 0, 0] }), { name: 'Short wall board', size: p.board, s: [-yi, yi], r: [0, hb], surface: 0, side: 1, gap: 0, label: 'wall board–corner post', filter, outside, ripLow });
    carryHandle(b, p.handles, { sx, L, hb, t, wall, outside });
  }
  for (const sy of [1, -1]) {
    const y0 = sy > 0 ? yi - rs : -yi;
    A.block('Bottom rail', '45x45', [-xb, y0, 0], [xb, y0 + rs, rs], { groups: groupPost });
  }
  for (const sy of [1, -1]) panel(A.sub({ o: [0, sy * yi, 0], u: [1, 0, 0], v: [0, sy, 0] }), { name: 'Long wall board', size: p.board, s: [-L / 2, L / 2], r: [0, hb], surface: 0, side: 1, gap: 0, label: 'wall board–corner post/rail', filter, outside, ripLow });
  b.end();
  // ---- finish: plinth all round (mitred) and corner laths over the end corners ----
  // Without them the end grain of the long boards shows and the chest looks like a crate; a plinth all round and a lath on
  // every corner (flush with the plinth) make it furniture; both screwed from the inside through corner post/bottom rail +
  // wall board (+ glue), no screw heads outside.
  const [lathM, plinthM] = outside ? ['28x45', '28x70'] : ['21x43', '21x69'];
  const { t: tl } = parseSize(lathM), { w: hp } = parseSize(plinthM);
  const extraLath = outside ? {} : { groups: ['planed'] };
  // screw length: as long as possible, point ≥ 5 mm below the visible face (lengths per 10 mm)
  const insertion = (through) => Math.floor((through + tl - 5) / 10) * 10 - through;
  b.begin('Plinth and corner trims', 'mitred plinth all round and corner trims over the end grain, screwed from inside + glue');
  for (const sy of [1, -1]) {
    const y = sy * B / 2;
    b.part({ name: 'Long plinth', section: plinthM, ...extraLath, poly: [[-L / 2, y, 0], [L / 2, y, 0], [L / 2, y, hp], [-L / 2, y, hp]], n: [0, sy, 0], as: [1, 0, 0], length: L + 2 * tl, angleA: 45, angleB: 45, translate: [[-tl, 0, 0], [tl, 0, 0], [tl, 0, 0], [-tl, 0, 0]], remark: 'both ends 45° mitre, top edge lightly rounded' });
    const nx = Math.max(2, Math.ceil((2 * xb) / 450) + 1);
    for (let i = 0; i < nx; i++) {
      const x = -xb + 60 + (i * (2 * xb - 120)) / (nx - 1);
      b.screw({ pos: [x, sy * (yi - rs), rs / 2], dir: [0, sy, 0], through: rs + t, insertion: insertion(rs + t), type: 'structuralScrew5', label: 'bottom rail–plinth (from inside, + glue)' });
    }
  }
  for (const sx of [1, -1]) {
    const x = sx * L / 2;
    b.part({ name: 'Short plinth', section: plinthM, ...extraLath, poly: [[x, -B / 2, 0], [x, B / 2, 0], [x, B / 2, hp], [x, -B / 2, hp]], n: [sx, 0, 0], as: [0, 1, 0], length: B + 2 * tl, angleA: 45, angleB: 45, translate: [[0, -tl, 0], [0, tl, 0], [0, tl, 0], [0, -tl, 0]], remark: 'both ends 45° mitre, top edge lightly rounded' });
    for (const sy of [1, -1]) {
      b.glueSeamLine([sx * L / 2, sy * B / 2, 0], [sx * (L / 2 + tl), sy * (B / 2 + tl), hp]);
      const yS = sy * (yi - pp / 2);
      b.screw({ pos: [sx * (xi - pp), yS, rs + 11], dir: [sx, 0, 0], through: pp + t, insertion: insertion(pp + t), type: 'structuralScrew5', label: 'corner post–plinth (from inside, above the bottom rail, + glue)' });
    }
  }
  // corner lath on the end, flush with the long wall: covers the end grain of the long boards
  cornerLaths(b, { L, B, t, pp, z0: hp, z1: hb, size: lathM, extra: extraLath });
  b.glue(4);
  b.end();

  // ---- bottom (after the plinth: its screws go through the bottom rails from inside) ----
  if (outside) {
    const lath = '28x120';
    layer(A.sub({ u: [0, 1, 0], v: [1, 0, 0] }), { name: 'Bottom slat', size: lath, s: [-yi, yi], r: [-xb, xb], surface: rs, gap: 10, label: 'bottom slat–rail', filter: /Bottom rail/, outside, extra: { groups: ['deckingBoards', 'pressureTreated', 'panel'] } });
  } else {
    b.sheet({ name: 'Bottom', kind: 'plywood', thickness: 12, min: [-xb, -yi, rs], max: [xb, yi, rs + 12] });
    for (const sy of [1, -1]) for (const x of [-xb + 40, 0, xb - 40]) b.screw({ pos: [x, sy * (yi - rs / 2), 0], dir: [0, 0, 1], through: rs, receive: 12, insertion: 8, type: 'woodScrew', label: 'bottom rail–bottom (from below)' });
  }

  // ---- lid: boards on lid rails, screwed from below through the rails ----
  if (p.lid) {
    // overhang past plinth and corner laths; limited in front and at the rear: the outer board needs ≥ 32 mm on the lid rail
    // (which lies inside the wall)
    const ov = tl + 12, gap = outside ? 5 : 2;
    const lath = outside ? '45x45' : '21x69';
    const { t: tla, w: wla } = parseSize(lath);
    const hl = outside ? tla : wla;
    const dx = xb - 40;
    const lathX = L > (preset.sitting ? 600 : 1000) ? [-dx, 0, dx] : [-dx, dx];
    const front = B / 2 + KNUCKLE - ledgeReach(B / 2 + KNUCKLE + yi, hl - KNUCKLE);          // front end of the ledges: free of the front wall when the lid turns
    b.begin('Lid', 'boards on lid ledges (screwed from below), hinges at the back');
    let ovY = ov, boards = distribution(-B / 2 - ovY, B / 2 + ovY, w, gap, 'equal');
    while (ovY > 15 && boards[0].a1 - front < 32) { ovY -= 3; boards = distribution(-B / 2 - ovY, B / 2 + ovY, w, gap, 'equal'); }
    lid(A, {
      size: p.board, s: [-L / 2 - ov, L / 2 + ov], boards, surface: hb, ledges: lathX.map((x) => x - tla / 2), kv: [front, yi - 8],
      ledgeName: 'Lid ledge', ledgeSize: lath, ledgeExtra: outside ? { groups: groupPost } : {}, label: 'lid board–rail (from below)', outside, extra: {},
    });
    // grip hole in the front lid board (2 holes Ø30, saw out between them): lift the lid without hardware
    gripHole(A, { pos: [0, (boards[0].a0 + boards[0].a1) / 2, hb + t], L: t });
    b.end();
    const wReal = boards[0].a1 - boards[0].a0;
    // hinges outside on the rear wall, at the top (the other leaf under the lid)
    const xsch = L > 1000 ? [-(L / 2 - 120), 0, L / 2 - 120] : [-(L / 2 - 120), L / 2 - 120];
    for (const x of xsch) hinge(b, { kind: outside ? 'teeHinge' : 'hinge75', pos: [x, B / 2, hb - (outside ? 60 : 18)], pin: [x, B / 2 + KNUCKLE, hb - KNUCKLE], n: [0, 1, 0], as: outside ? [0, 0, 1] : [1, 0, 0], hingeAxis: [1, 0, 0], ...(outside ? { leaf: { dir: [0, -1, 0], n: [0, 0, -1], off: -KNUCKLE } } : {}), group: 'lid', explanation: 'lid on the back wall' });
    // lid stay (gas spring/lockstöd) on both short walls, in front of the rear corner post: the lid stays open and does not fall
    // shut (soft close on children's chests), as on bought cushion boxes
    for (const sx of [1, -1]) b.hardware({ id: 'lidStay', count: sx > 0 ? 1 : 0, pos: [sx * xb, yStay, zStay], n: [-sx, 0, 0], as: [0, 0, 1], size: [140, 25, 4], label: 'lid stay (gas strut)', explanation: preset.safety ? 'on its block and the lid ledge; soft-close: lid does not fall on fingers' : 'on its block and the lid ledge; holds the lid open' });
    b.bending({ name: preset.sitting ? 'Lid board (someone sitting on it)' : 'Lid board (leaning)', L: lathX.length === 3 ? dx : 2 * dx, t, w: wReal, n: 2, P: preset.sitting ? 1000 : 500 });
    if (preset.safety) b.message('warning', preset.safety);
  }
  const liter = Math.round(((2 * xi) * (2 * yi) * (hb - rs)) / 1e6);
  b.infoLine('Outside dimension (L × D × H)', `${L + 2 * tl} × ${B + 2 * tl} × ${hb + (p.lid ? t : 0)} mm (body ${L} × ${B})`);
  b.infoLine('Volume', `± ${liter} litres`);
  b.size('front', [-L / 2, 0, 0], [L / 2, 0, 0], 'h', 'lower', 0);
  b.size('front', [-L / 2, 0, 0], [-L / 2, 0, hb], 'v', 'left', 0);
  b.size('side', [0, -B / 2, 0], [0, B / 2, 0], 'h', 'lower', 0);
  b.step(`Cut wall boards, corner posts, bottom rails and lid parts to length; the ${ripLow ? 'lower wall boards are' : 'top wall board is'} ripped lengthwise to width so the height is exactly right.`);
  b.step(`Screw each short wall on its two corner posts${p.lid ? ', the bottom end strip and the lid stay block' : ' and the bottom end strip'}, flat on the bench and from inside (2 screws per board per post, + glue). Set the bottom rails between the posts and screw the long walls on, also from inside: no screw heads on the outside.`);
  b.step(`Finish: saw the plinth (${plinthM.replace('x', ' × ')}) in mitre all round and glue + screw it from inside through base rails and corner posts; above it on every corner a corner lath (${lathM.replace('x', ' × ')}) over the end grain, flush with the long wall, also screwed from inside through the corner post. Round the visible edges slightly.`);
  b.step(`Lay the ${outside ? 'base laths (gap for drainage)' : 'base sheet'} on the base rails and screw them from below.`);
  if (p.lid) b.step('Lid: screw the boards from below through the lid ledges (which fall exactly inside the walls) and fit the hinges at the back. Fit a lid stay (gas strut) on both sides, from the block on the short wall to the outer lid ledge.');
  if (p.lid && outside) b.step('The short leaf of every T-hinge lies under the lid: let it 3 mm into the top edge of the back wall, so that the lid closes flat.');
}
