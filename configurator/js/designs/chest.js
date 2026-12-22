// Generieke kist met deksel: liggende planken rond hoekpalen, bodem op regels
// (latten buiten / multiplex binnen), deksel van planken op dwarslatten, scharnieren.
import { parseSize } from '../core/catalogue.js';
import { axes, cornerLaths, layer, panel, distribution } from '../blocks/basis.js';
import { lid, gripHole, hinge } from '../blocks/lid.js';
import { finishParameter, fixMatParameter, speciesParameter, WOOD_OUTSIDE } from '../blocks/parameters.js';

const MATERIAL_OUTSIDE = { treated: WOOD_OUTSIDE.treated, spruce: { ...WOOD_OUTSIDE.spruce, label: 'Untreated spruce (paint)' } };
const opt = (l) => l.map(([m, n]) => ({ value: m, label: `${m.replace('x', ' × ')} ${n}` }));

/** preset: {id,naam,sv,categorie,beschrijving,buiten,std:{lengte,breedte,hoogte,plank},bereik,zitten,veiligheid} */
export function makeChest(preset) {
  const s = preset.std, r = preset.range, outside = !!preset.outside;
  const boards = outside ? [['28x120', 'deckingBoards'], ['28x145', 'deckingBoards'], ['22x95', 'deckingBoards'], ['22x120', 'basicPanel'], ['22x145', 'basicPanel']]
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

/** Draaggreep op de kopse kant: handgat (2 gaten Ø30 met ertussen uitzagen, in één plank, ± 50 onder de
 *  bovenkant) of een beugelgreep (beslag, van binnenuit vastgeschroefd). */
function carryHandle(b, kind, { sx, L, hb, t, wall, outside }) {
  if (!kind || kind === 'none') return;
  const zr = (d) => { const z = [...d.lower, ...d.upper].map((q) => q[2]); return [Math.min(...z), Math.max(...z)]; };
  if (kind === 'handHole') {
    // de hoogste plank die breed genoeg is (≥ 70: gat 30 + 20 hout boven en onder) en niet te laag zit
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
  // Kist op bouwstenen: hoekpalen (hoekbalkjes) binnenin, wanden van liggende planken die van binnenuit
  // door de hoekpalen en bodemregels zijn geschroefd; bodem en deksel van onderaf door hun regels.
  const outside = !!preset.outside;
  const A = axes(b);
  const { t, w } = parseSize(p.board);
  const pp = 45, post = '45x45';
  const groupPost = outside ? ['pressureTreated', 'structural'] : ['structural'];
  const L = p.length, B = p.width, hb = p.height;
  const xi = L / 2 - t, yi = B / 2 - t;
  if (xi - pp < 80 || yi - pp < 80) { b.message('error', 'Chest too small.'); b.abort(); return; }
  const filter = /Corner post|Bottom rail/;

  // ---- hoekpalen + bodemregels (eerst: de wanden worden erop geschroefd) ----
  b.begin('Chest body', 'corner posts and bottom rails; walls screwed from inside');
  for (const sx of [1, -1]) for (const sy of [1, -1]) {
    const x0 = sx > 0 ? xi - pp : -xi, y0 = sy > 0 ? yi - pp : -yi;
    A.block('Corner post', post, [x0, y0, 0], [x0 + pp, y0 + pp, hb], { groups: groupPost, remark: 'corner cleat: screw the wall boards on from inside' });
  }
  const rs = 45, xb = xi - pp;
  for (const sy of [1, -1]) {
    const y0 = sy > 0 ? yi - rs : -yi;
    A.block('Bottom rail', '45x45', [-xb, y0, 0], [xb, y0 + rs, rs], { groups: groupPost });
  }
  // ---- wanden: lange wanden over de volle lengte, korte wanden ertussen ----
  for (const sy of [1, -1]) panel(A.sub({ o: [0, sy * yi, 0], u: [1, 0, 0], v: [0, sy, 0] }), { name: 'Long wall board', size: p.board, s: [-L / 2, L / 2], r: [0, hb], surface: 0, side: 1, gap: 0, label: 'wall board–corner post/rail', filter, outside });
  for (const sx of [1, -1]) {
    const wall = panel(A.sub({ o: [sx * xi, 0, 0], u: [0, 1, 0], v: [sx, 0, 0] }), { name: 'Short wall board', size: p.board, s: [-yi, yi], r: [0, hb], surface: 0, side: 1, gap: 0, label: 'wall board–corner post', filter, outside });
    carryHandle(b, p.handles, { sx, L, hb, t, wall, outside });
  }
  b.end();
  // ---- bodem ----
  if (outside) {
    const lat = '28x120';
    layer(A.sub({ u: [0, 1, 0], v: [1, 0, 0] }), { name: 'Bottom slat', size: lat, s: [-yi, yi], r: [-xb, xb], surface: rs, gap: 10, label: 'bottom slat–rail', filter: /Bottom rail/, outside, extra: { groups: ['deckingBoards', 'pressureTreated', 'panel'] } });
  } else {
    b.sheet({ name: 'Bottom', kind: 'plywood', thickness: 12, min: [-xb, -yi, rs], max: [xb, yi, rs + 12] });
    for (const sy of [1, -1]) for (const x of [-xb + 40, 0, xb - 40]) b.screw({ pos: [x, sy * (yi - rs / 2), 0], dir: [0, 0, 1], through: rs, receive: 12, insertion: 8, type: 'woodScrew', label: 'bottom rail–bottom (from below)' });
  }

  // ---- afwerking: plint rondom (verstek) en hoeklatten over de kopse hoeken ----
  // Zonder afwerking zie je op de kopse kanten de kopse kanten van de lange wandplanken en staat de kist als een
  // krat op de vloer. Een plint rondom en een hoeklat op elke hoek (gelijk met de plint) maken er een meubel van;
  // beide van binnenuit door hoekpaal/bodemregel + wandplank geschroefd (+ lijm), geen schroefkoppen buiten.
  const [latM, plinthM] = outside ? ['28x45', '28x70'] : ['21x43', '21x69'];
  const { t: tl } = parseSize(latM), { w: hp } = parseSize(plinthM);
  const extraLat = outside ? {} : { groups: ['planed'] };
  // schroeflengte: zo lang mogelijk, punt ≥ 5 mm onder het zichtvlak (lengtes per 10 mm)
  const insertion = (through) => Math.floor((through + tl - 5) / 10) * 10 - through;
  b.begin('Plinth and corner trims', 'mitred plinth all round and corner trims over the end grain, screwed from inside + glue');
  for (const sy of [1, -1]) {
    const y = sy * B / 2;
    b.part({ name: 'Long plinth', section: plinthM, ...extraLat, poly: [[-L / 2, y, 0], [L / 2, y, 0], [L / 2, y, hp], [-L / 2, y, hp]], n: [0, sy, 0], as: [1, 0, 0], length: L + 2 * tl, angleA: 45, angleB: 45, translate: [[-tl, 0, 0], [tl, 0, 0], [tl, 0, 0], [-tl, 0, 0]], remark: 'both ends 45° mitre, top edge lightly rounded' });
    const nx = Math.max(2, Math.ceil((2 * xb) / 450) + 1);
    for (let i = 0; i < nx; i++) {
      const x = -xb + 60 + (i * (2 * xb - 120)) / (nx - 1);
      b.screw({ pos: [x, sy * (yi - rs), rs / 2], dir: [0, sy, 0], through: rs + t, insertion: insertion(rs + t), type: 'structuralScrew5', label: 'bottom rail–plinth (from inside, + glue)' });
    }
  }
  for (const sx of [1, -1]) {
    const x = sx * L / 2;
    b.part({ name: 'Short plinth', section: plinthM, ...extraLat, poly: [[x, -B / 2, 0], [x, B / 2, 0], [x, B / 2, hp], [x, -B / 2, hp]], n: [sx, 0, 0], as: [0, 1, 0], length: B + 2 * tl, angleA: 45, angleB: 45, translate: [[0, -tl, 0], [0, tl, 0], [0, tl, 0], [0, -tl, 0]], remark: 'both ends 45° mitre, top edge lightly rounded' });
    for (const sy of [1, -1]) {
      b.glueLineStrokeLine([sx * L / 2, sy * B / 2, 0], [sx * (L / 2 + tl), sy * (B / 2 + tl), hp]);
      const yS = sy * (yi - pp / 2);
      b.screw({ pos: [sx * (xi - pp), yS, hp / 2], dir: [sx, 0, 0], through: pp + t, insertion: insertion(pp + t), type: 'structuralScrew5', label: 'corner post–plinth (from inside, + glue)' });
    }
  }
  // hoeklat op de kopse kant, gelijk met de lange wand: dekt de kopse kant van de lange wandplanken
  cornerLaths(b, { L, B, t, pp, z0: hp, z1: hb, size: latM, extra: extraLat });
  b.glue(4);
  b.end();

  // ---- deksel: planken op dekselregels, van onderaf door de regels geschroefd ----
  if (p.lid) {
    // overstek tot voorbij plint en hoeklatten; voor en achter begrensd: de buitenste plank moet ≥ 32 mm op de
    // dekselregel liggen (die valt binnen de wand)
    const ov = tl + 12, gap = outside ? 5 : 2;
    const lat = outside ? '45x45' : '21x69';
    const { t: tla, w: wla } = parseSize(lat);
    const hl = outside ? tla : wla;
    const dx = xb - 40;
    const latX = L > (preset.sitting ? 600 : 1000) ? [-dx, 0, dx] : [-dx, dx];
    const latLen = 2 * (yi - 8);
    b.begin('Lid', 'boards on lid ledges (screwed from below), hinges at the back');
    let ovY = ov, boards = distribution(-B / 2 - ovY, B / 2 + ovY, w, gap, 'equal');
    while (ovY > 15 && boards[0].a1 - (-(yi - 8)) < 32) { ovY -= 3; boards = distribution(-B / 2 - ovY, B / 2 + ovY, w, gap, 'equal'); }
    lid(A, {
      size: p.board, s: [-L / 2 - ov, L / 2 + ov], boards, surface: hb, ledges: latX.map((x) => x - tla / 2), kv: [-latLen / 2, latLen / 2],
      ledgeName: 'Lid ledge', ledgeSize: lat, ledgeExtra: outside ? { groups: groupPost } : {}, label: 'lid board–rail (from below)', outside, extra: {},
    });
    // greepgat in de voorste dekselplank (2 gaten Ø30, ertussen uitzagen): deksel optillen zonder beslag
    gripHole(A, { pos: [0, (boards[0].a0 + boards[0].a1) / 2, hb + t], L: t });
    b.end();
    const wReal = boards[0].a1 - boards[0].a0;
    // scharnieren buiten op de achterwand, bovenaan (het andere blad onder het deksel)
    const xsch = L > 1000 ? [-(L / 2 - 120), 0, L / 2 - 120] : [-(L / 2 - 120), L / 2 - 120];
    for (const x of xsch) hinge(b, { kind: outside ? 'teeHinge' : 'hinge75', pos: [x, B / 2, hb - (outside ? 60 : 40)], n: [0, 1, 0], as: [0, 0, 1], hingeAxis: [1, 0, 0], group: 'lid', explanation: 'lid on the back wall' });
    // dekselhouder (gasveer/lockstöd) aan beide korte wanden, vóór de achterste hoekpaal: deksel blijft open staan
    // en valt niet dicht (bij kinderkisten soft-close) – zoals bij gekochte kussenboxen
    for (const sx of [1, -1]) b.hardware({ id: 'lidStay', count: sx > 0 ? 1 : 0, pos: [sx * xi, yi - pp - 70, hb - 110], n: [-sx, 0, 0], as: [0, 0, 1], size: [140, 25, 4], label: 'lid stay (gas strut)', explanation: preset.safety ? 'soft-close: lid does not fall on fingers' : 'holds the lid open' });
    b.bending({ name: preset.sitting ? 'Lid board (someone sitting on it)' : 'Lid board (leaning)', L: latX.length === 3 ? dx : 2 * dx, t, w: wReal, n: 2, P: preset.sitting ? 1000 : 500 });
    if (preset.safety) b.message('warning', preset.safety);
  }
  const liter = Math.round(((2 * xi) * (2 * yi) * (hb - rs)) / 1e6);
  b.infoLine('Outside dimension (L × D × H)', `${L + 2 * tl} × ${B + 2 * tl} × ${hb + (p.lid ? t : 0)} mm (body ${L} × ${B})`);
  b.infoLine('Volume', `± ${liter} litres`);
  b.size('front', [-L / 2, 0, 0], [L / 2, 0, 0], 'h', 'lower', 0);
  b.size('front', [-L / 2, 0, 0], [-L / 2, 0, hb], 'v', 'left', 0);
  b.size('side', [0, -B / 2, 0], [0, B / 2, 0], 'h', 'lower', 0);
  b.step('Cut wall boards, corner posts, bottom rails and lid parts to length; the top wall board is ripped lengthwise to width so the height is exactly right.');
  b.step('Set up the corner posts and bottom rails and screw the wall boards on from inside (2 screws per board per post, + glue): no screw heads on the outside.');
  b.step(`Finish: saw the plinth (${plinthM.replace('x', ' × ')}) in mitre all round and glue + screw it from inside through base rails and corner posts; above it on every corner a corner lath (${latM.replace('x', ' × ')}) over the end grain, flush with the long wall, also screwed from inside through the corner post. Round the visible edges slightly.`);
  b.step(`Lay the ${outside ? 'base laths (gap for drainage)' : 'base sheet'} on the base rails and screw them from below.`);
  if (p.lid) b.step('Lid: screw the boards from below through the lid ledges (which fall exactly inside the walls) and fit the hinges at the back. On both short walls fit a lid stay (gas strut) between wall and lid ledge.');
}
