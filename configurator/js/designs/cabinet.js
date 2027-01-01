// Generic cabinet: grid of columns × rows, in two versions.
//  - solid (default): posts 45×45 with support laths, shelves of spruce boards (loose or glued), back and optional sides
//    of vertical boards;
//  - sheet: limfog/plywood with continuous shelves, dividers, back (plywood 12), plinth or legs. Pocket holes, invisible.
import { parseSize } from '../core/catalogue.js';
import { axes, layer, panel, cornerBlock, distribution } from '../blocks/basis.js';
import { finishParameter } from '../blocks/parameters.js';
import { countHinges } from '../blocks/kitchenCabinet.js';
import { pineDoor } from '../blocks/pineCabinet.js';
import { handleParameter } from '../blocks/pull.js';

const DRIVER = 160;                                         // a right-angle screwdriver with a screw of 50 mm needs this much height

const SHEET = {
  gluedPanel18: { label: 'Pine glued panel 18 mm', kind: 'gluedPanel_pine', t: 18 },
  gluedPanel28: { label: 'Pine glued panel 28 mm', kind: 'gluedPanel_pine', t: 28 },
  plywood15: { label: 'Plywood 15 mm', kind: 'plywood', t: 15 },
};

/**
 * preset: id, name, sv, category, description, defaults (width, height, depth, columns, rows, underside, back, sheet), range,
 * loadPerM (N/mm) and its name
 */
export function makeCabinet(preset) {
  const s = preset.std, r = preset.range;
  const cabinet = {
    id: preset.id, name: preset.name, sv: preset.sv, category: preset.category, outside: false, description: preset.description,
    parameters: [
      { id: 'width', label: 'Width', group: 'Dimensions', type: 'number', unit: 'mm', min: r.width[0], max: r.width[1], step: 10, defaultValue: s.width },
      { id: 'height', label: 'Height', group: 'Dimensions', type: 'number', unit: 'mm', min: r.height[0], max: r.height[1], step: 10, defaultValue: s.height },
      { id: 'depth', label: 'Depth', group: 'Dimensions', type: 'number', unit: 'mm', min: r.depth[0], max: r.depth[1], step: 10, defaultValue: s.depth, hint: 'glued panel is max 600 wide' },
      { id: 'structure', label: 'Construction', group: 'Material', type: 'choice', defaultValue: s.structure ?? 'solid', options: [{ value: 'solid', label: 'Solid spruce: uprights + boards' }, { value: 'sheet', label: 'Sheet material (glued laminated panel / plywood)' }] },
      { id: 'upright', label: 'Uprights', group: 'Material', type: 'choice', defaultValue: '45x45', isVisible: (p) => p.structure === 'solid', options: [{ value: '45x45', label: '45 × 45 mm' }, { value: '45x70', label: '45 × 70 mm (70 in depth)' }] },
      { id: 'shelf', label: 'Shelves', group: 'Material', type: 'choice', defaultValue: s.shelf ?? '21x118', isVisible: (p) => p.structure === 'solid', options: ['21x95', '21x118', '45x95', '45x120'].map((m) => ({ value: m, label: m.replace('x', ' × ') + ' mm' + (m.startsWith('45') ? ' (structural timber, robust)' : ' (planed pine)') })).concat(preset.roughShelf ? [{ value: '22x120', label: '22 × 120 baspanel (rough)' }] : []) },
      { id: 'glued', label: 'Glue shelves', group: 'Material', type: 'tick', defaultValue: false, isVisible: (p) => p.structure === 'solid', hint: 'from: loose boards with 3 mm gap' },
      { id: 'connection', label: 'Bottom rail to the upright', group: 'Material', type: 'choice', defaultValue: 'cleats', isVisible: (p) => p.structure === 'solid', options: [{ value: 'cleats', label: 'corner blocks (glued and screwed)' }, { value: 'dowels', label: 'dowels + glue (no blocks in the corners)' }], hint: 'dowels: 2 × Ø8 per rail end, the glue has to hold it; the stiffness comes from the back panel and sides' },
      { id: 'doors', label: 'Doors (ledged door per column)', group: 'Layout', type: 'tick', defaultValue: !!s.doors, isVisible: (p) => p.structure === 'solid' },
      { id: 'sidePanel', label: 'Sides', group: 'Layout', type: 'choice', defaultValue: s.sidePanel ?? 'closed', isVisible: (p) => p.structure === 'solid', options: [{ value: 'closed', label: 'Closed (vertical boards)' }, { value: 'open', label: 'Open (only uprights and battens)' }] },
      { id: 'columns', label: 'Columns', group: 'Layout', type: 'number', min: 1, max: r.columns ?? 6, step: 1, defaultValue: s.columns },
      { id: 'rows', label: 'Rows', group: 'Layout', type: 'number', min: 1, max: r.rows ?? 10, step: 1, defaultValue: s.rows },
      { id: 'backWall', label: 'Back panel', hint: 'solid: vertical boards 15 × 95; sheet: plywood 12 mm', group: 'Layout', type: 'tick', defaultValue: s.backWall ?? true },
      { id: 'sheet', label: 'Sheet material', group: 'Material', type: 'choice', defaultValue: s.sheet ?? 'gluedPanel18', isVisible: (p) => p.structure === 'sheet', options: Object.entries(SHEET).map(([value, x]) => ({ value, label: x.label })) },
      { id: 'underside', label: 'Bottom', group: 'Material', type: 'choice', defaultValue: s.underside ?? 'plinth', options: [{ value: 'plinth', label: 'Plinth' }, { value: 'legs', label: 'Legs 45×45' }, { value: 'none', label: 'Directly on the floor' }] },
      { id: 'legHeight', label: 'Leg length', group: 'Material', type: 'number', unit: 'mm', min: 60, max: 300, step: 10, defaultValue: s.legHeight ?? 150, isVisible: (p) => p.underside === 'legs' },
      finishParameter('furnitureOil'),
      handleParameter('Black handle', { isVisible: (p) => p.structure === 'solid' && p.doors }),
    ],
    groups: () => (preset.roughShelf ? ['structural', 'planed', 'panel'] : ['structural', 'planed']),
    fixMat: () => 'galvanised',
    build(p, b) { if (p.structure === 'solid') buildSolid(p, b, preset); else buildCabinet(p, b, preset); },
  };
  if (preset.derived) derivativeSizes(cabinet, preset);
  return cabinet;
}

/**
 * Cabinet whose width, height and depth follow from its content (e.g. storage boxes): the size parameters disappear, the
 * preset adds its own parameters and a function that returns { width, height, depth, … } (other fields override the
 * preset). Solid version only.
 */
function derivativeSizes(cabinet, preset) {
  const away = new Set(['width', 'height', 'depth', 'structure', 'doors', ...(preset.derived.away ?? [])]);
  cabinet.parameters = [...preset.derived.parameters, ...cabinet.parameters.filter((d) => !away.has(d.id))];
  cabinet.build = (p, b) => {
    const { width, height, depth, rows = p.rows, columns = p.columns, shelf = p.shelf, ...over } = preset.derived.sizes(p, b);
    if (!width) { b.abort(); return; }
    buildSolid({ ...p, width, height, depth, rows, columns, shelf, structure: 'solid', doors: false }, b, { ...preset, ...over });
  };
}

function buildCabinet(p, b, preset) {
  const pl = SHEET[p.sheet], t = pl.t;
  const B = p.width, D = p.depth, H = p.height, k = p.columns, R = p.rows;
  const hs = p.underside === 'plinth' ? 70 : p.underside === 'legs' ? p.legHeight : 0;
  const tA = p.backWall ? 12 : 0, Dk = D - tA;
  const y0 = -D / 2, y1 = y0 + Dk;
  const Hi = H - hs - 2 * t;
  const hr = (Hi - (R - 1) * t) / R;
  const Wi = B - 2 * t;
  const wc = (Wi - (k - 1) * t) / k;
  if (hr < 120 || wc < 120) { b.message('error', `Compartments too small (${Math.round(wc)} × ${Math.round(hr)} mm): fewer rows/columns or a larger cabinet.`); b.abort(); return; }
  const sheet = (name, min, max, visible = undefined) => b.sheet({ name, visible, kind: pl.kind, thickness: t, min, max });
  const nP = Math.max(2, Math.round(Dk / 150));
  const ysP = Array.from({ length: nP }, (_, i) => y0 + (Dk * (i + 0.5)) / nP);
  const A = axes(b, {});
  // corner block 21x43 in an inside corner: 21 wide against the wall, 43 high under the sheet above
  const cleat = (x0, x1, z0, z1, dirWall, label) => cornerBlock(A, {
    from: [x0, y0 + 15, z0], to: [x1, y1 - 15, z1], name: 'Corner block', size: '21x43',
    targets: [{ dir: dirWall, thickness: t, label }, { dir: [0, 0, 1], thickness: t, label: label.replace(/–.*/, '') + '–sheet above it' }],
  });
  // from below through the sheet into the end of the wall (the underside is not a visible face)
  const fromLower = (x, zLower, label) => { for (const y of ysP) b.screw({ pos: [x, y, zLower], dir: [0, 0, 1], through: t, receive: 60, insertion: 35, type: 'woodScrew', label }); b.glue(1); };
  const zb = hs;                                         // underside of the bottom

  sheet('Bottom', [-B / 2, y0, zb], [B / 2, y1, zb + t]);
  sheet('Top', [-B / 2, y0, H - t], [B / 2, y1, H], 'upper');
  for (const s of [1, -1]) {
    const x0 = s > 0 ? B / 2 - t : -B / 2, xi = s > 0 ? x0 : x0 + t;
    sheet('Side panel', [x0, y0, zb + t], [x0 + t, y1, H - t]);
    cleat(xi - s * 21, xi, H - t - 43, H - t, [s, 0, 0], 'block–side panel');
    fromLower(x0 + t / 2, zb, 'bottom–side panel (from below + glue)');
  }
  // shelves (continuous) on a corner block on each side
  const zRow = (i) => zb + t + i * (hr + t);           // underside of bay i (= top of the shelf below)
  for (let i = 1; i < R; i++) {
    const z = zRow(i) - t;
    sheet('Shelf', [-B / 2 + t, y0, z], [B / 2 - t, y1, z + t], 'upper');
    for (const s of [1, -1]) { const xi = s * (B / 2 - t); cleat(xi - s * 21, xi, z - 43, z, [s, 0, 0], 'block–side panel'); }
  }
  // dividers per row: at the top a corner block under the sheet, at the bottom from below through the sheet
  for (let i = 0; i < R; i++) for (let j = 1; j < k; j++) {
    const x0 = -B / 2 + t + j * wc + (j - 1) * t;
    const za = zRow(i), ze = za + hr;
    sheet('Partition', [x0, y0, za], [x0 + t, y1, ze]);
    cleat(x0 + t, x0 + t + 21, ze - 43, ze, [-1, 0, 0], 'block–partition');
    fromLower(x0 + t / 2, za - t, 'sheet–partition (from below + glue)');
  }
  // back
  if (p.backWall) {
    b.sheet({ name: 'Back panel', kind: 'plywood', thickness: 12, min: [-B / 2, y1, zb], max: [B / 2, D / 2, H] });
    const nx = Math.max(2, Math.round(B / 250));
    const points = [];
    for (let i = 0; i < nx; i++) { const x = -B / 2 + 40 + (i * (B - 80)) / (nx - 1); points.push([x, H - t / 2], [x, zb + t / 2]); }
    const nz = Math.max(2, Math.round((H - zb) / 300));
    for (const s of [1, -1]) for (let i = 0; i < nz; i++) points.push([s * (B / 2 - t / 2), zb + t + 40 + (i * (H - zb - 2 * t - 80)) / (nz - 1)]);
    for (let i = 1; i < R; i++) points.push([0 + (k % 2 === 1 ? 0 : wc / 2 + t / 2), zRow(i) - t / 2]);
    for (const [x, z] of points) b.screw({ pos: [x, D / 2, z], dir: [0, -1, 0], through: 12, receive: 40, type: 'woodScrew', label: 'back panel' });
  }
  // underside
  if (p.underside === 'plinth') {
    const pm = '45x70';
    for (const [name, ya] of /** @type {[string, number][]} */ ([['Front plinth', y0 + 20], ['Rear plinth', y1 - 65]])) {
      b.block({ name, section: pm, min: [-B / 2 + 20, ya, 0], max: [B / 2 - 20, ya + 45, 70] });
      for (const x of [-B / 2 + 80, 0, B / 2 - 80]) b.screw({ pos: [x, ya + 22.5, zb + t], dir: [0, 0, -1], through: t, receive: 70, type: 'structuralScrew5', label: 'bottom–plinth' });
    }
    for (const s of [1, -1]) {
      const x0 = s > 0 ? B / 2 - 65 : -B / 2 + 20;
      b.block({ name: 'Side plinth', section: pm, min: [x0, y0 + 65, 0], max: [x0 + 45, y1 - 65, 70] });
      b.screw({ pos: [x0 + 22.5, (y0 + y1) / 2, zb + t], dir: [0, 0, -1], through: t, receive: 70, type: 'structuralScrew5', label: 'bottom–plinth' });
    }
  } else if (p.underside === 'legs') {
    for (const sx of [1, -1]) for (const sy of [1, -1]) {
      const x0 = sx > 0 ? B / 2 - 30 - 45 : -B / 2 + 30, ya = sy > 0 ? y1 - 30 - 45 : y0 + 30;
      b.block({ name: 'Leg', section: '45x45', min: [x0, ya, 0], max: [x0 + 45, ya + 45, hs] });
      b.screw({ pos: [x0 + 22.5, ya + 22.5, zb + t], dir: [0, 0, -1], through: t, receive: hs, type: 'structuralScrew5', label: 'bottom–leg' });
    }
  }

  // strength: distributed load (books) → equivalent point load 0.625·q·L
  const q = preset.loadPerM ?? 0.25;
  b.bending({ name: `Shelf full ${preset.loadName ?? 'books'}`, L: wc + t, t, w: Dk, n: 1, P: 0.625 * q * (wc + t) * (Dk / 300), duration: 'long' });
  if (H > 1000 || H > 3 * D) {
    b.message('warning', 'Tall cabinet: fix it to the wall with 2 angle brackets (tipping hazard, especially with children).');
    b.wallAnchor({ side: 1, explanation: 'anchor the cabinet to the wall' });
  }

  b.size('front', [-B / 2, 0, H], [B / 2, 0, H], 'h', 'upper', 0);
  b.size('front', [-B / 2 + t, 0, zb], [-B / 2 + t + wc, 0, zb], 'h', 'lower', 0);
  b.size('front', [-B / 2, 0, 0], [-B / 2, 0, H], 'v', 'left', 0);
  b.size('front', [-B / 2, 0, zb + t], [-B / 2, 0, zb + t + hr], 'v', 'left', 1);
  b.size('side', [0, -D / 2, H], [0, D / 2, H], 'h', 'upper', 0);

  b.infoLine('Outside dimension (W × D × H)', `${B} × ${D} × ${H} mm`);
  b.infoLine('Bays', `${k} × ${R}, each ${Math.round(wc)} × ${Math.round(hr)} mm (w × h), ${Dk} mm deep`);
  if (preset.info) for (const [a, c] of preset.info(p, wc, hr, Dk)) b.infoLine(a, c);
  preset.check?.(p, b, wc, hr);

  b.step('Have the sheets cut to size (cut list) or cut them with a guide rail. Sand the visible edges before assembly.');
  b.step('Cut the corner blocks (21 × 43, 30 mm shorter than the depth) and pre-drill them in two directions.');
  b.step('Screw the side panels on from below through the bottom (glue). Glue and screw the corner blocks under the top and under every shelf against the side panels; lay the boards on them and screw them on from below through the blocks. Partitions from below through the board below, at the top with a corner block.');
  if (p.backWall) b.step('Lay the cabinet on its front and screw the back panel on – that makes it square and rigid.');
  if (p.underside !== 'none') b.step(`Screw the ${p.underside === 'plinth' ? 'plinth' : 'legs'} through the base from inside.`);
}

// ---------------------------------------------------------------------------
// Solid: cabinet body of spruce, made from blocks.
//  - four corner posts (down to the floor: feet, or behind the plinth);
//  - bottom rails front/rear and side rails: the underside of front and sides is at the same height everywhere;
//  - continuous bottom and top; between the bays a closed divider (no gap between two posts);
//  - shelves per bay on support laths; ledged doors per bay;
//  - all boards screwed from the inside (through rails, posts, corner cleats): no screw heads outside.
// The parts share their values through one object `c`.
// Other cabinets on the same carcass (chest of drawers, wardrobe, vanity) call buildSolid with hooks in the preset:
//   levels(c, j)   undersides of the shelves in bay j (default: the rows evenly spaced)
//   recess         how far shelves and support battens stay behind the front (room for ledges and braces of doors)
//   contents(c)    what goes in the bays, before the back panel
//   backFirst(c)   the back panel goes on before the shelves (a wall of shelves that is stood up as an empty carcass); returns the
//                  height of a back rail halfway, clear of the shelves
//   fronts(c)      drawers or doors of its own instead of the ledged doors
//   finish(c)      strength, sizes, info and steps of its own
//   anchors        number of wall anchors (default 2)
//   origin         middle of the cabinet on the floor, when it stands inside another design (own fronts and finish needed)
export function buildSolid(p, b, preset) {
  const c = solidLayout(p, b, preset);
  if (!c) return;
  // the order in which a drill still reaches every screw: the sides flat on the bench, the top while the bays are empty, and
  // every shelf made outside the cabinet and slid in
  solidSides(c);
  solidCarcass(c);
  solidBase(c);
  solidDividers(c);
  solidTopSupports(c);
  solidTabletop(c);
  if (preset.backFirst) { for (let j = 0; j < c.k; j++) backRail(c, j, preset.backFirst(c)); solidBack(c); }
  solidShelves(c);
  preset.contents?.(c);
  if (!preset.backFirst) solidBack(c);
  laidShelves(c);
  if (preset.fronts) preset.fronts(c);
  else if (p.doors) solidDoors(c);
  if (p.underside === 'plinth') solidPlinth(c);
  (preset.finish ?? solidStrengthAndInfo)(c);
}

/** Sizes of the solid cabinet; null (with an error message) when the bays get too small. */
function solidLayout(p, b, preset) {
  const A = axes(b, { o: preset.origin });
  const { t: ps, w: pd } = parseSize(p.upright);      // ps along X, pd along Y
  const { t: tp, w: wp } = parseSize(p.shelf);
  const B = p.width, D = p.depth, H = p.height, k = p.columns, R = p.rows, X = B / 2;
  const tb = 15, rd = '15x95';                          // boards of back / side
  const tD = 45, wall = ['45x95', '45x120'].find((m) => b.cat.searchSection?.(m, b.groups)) ?? '45x95';   // divider
  const ov = 15, rH = 69;                               // overhang of the top, height of bottom/side rails
  const hLeg = p.underside === 'legs' ? Math.max(60, p.legHeight) : p.underside === 'plinth' ? 70 : 0;
  const zr0 = hLeg, zbot = zr0 + rH;                   // underside of the rails (= underside of front and side), underside of the bottom
  const zTop = H - tp;                                  // underside of the top
  const cw = (B - 2 * ps - (k - 1) * tD) / k;           // width of a bay
  const extraUpper = preset.extraUpper ?? 0;            // extra height of the top bay (e.g. for the front rail)
  const hr = (zTop - zbot - R * tp - extraUpper) / R;   // clear height per bay
  if (cw < 150 || hr < 120) { b.message('error', `Compartments too small (${Math.round(cw)} × ${Math.round(hr)} mm): fewer rows/columns or a larger cabinet.`); b.abort(); return null; }
  const xL = (j) => -X + ps + j * (cw + tD);            // left side of bay j
  const zBoard = (i) => zbot + i * (tp + hr);           // underside of shelf i (0 = bottom)
  const yv = -D / 2, ya = D / 2, yA = p.backWall ? ya - 21 : ya;   // support laths stop before the rear rails
  const c0 = { zTop, zbot, tp, hr, R };
  const levels = (j) => preset.levels?.(c0, j) ?? Array.from({ length: R - 1 }, (_, i) => zBoard(i + 1));
  const recess = preset.recess ?? 0;
  const filterCarcass = /upright|rail|partition|corner cleat|support batten|rear cleat/i;
  const gap = p.glued ? 0 : 3;
  return { p, b, preset, A, ps, pd, tp, wp, B, D, H, k, R, X, tb, rd, tD, wall, ov, rH, zr0, zbot, zTop, cw, hr, xL, zBoard, yv, ya, yA, levels, recess, filterCarcass, gap };
}

/** The two sides: uprights, side rails and (closed) the boards on them, screwed together flat from the inside. */
function solidSides(c) {
  const { p, b, A, ps, pd, X, tb, rd, rH, zr0, zTop, yv, ya, filterCarcass } = c, closed = p.sidePanel === 'closed';
  // side rails at the bottom and top, in the plane of the side; only with closed sides: the side boards fix them to the uprights
  const zSide = [zr0, zTop - rH]; if (zTop - zr0 > 1300) zSide.push(Math.round((zr0 + zTop) / 2 - rH / 2));
  for (const sx of [1, -1]) {
    if (closed) b.begin('Side frame', 'two uprights and side rails with vertical boards 15 × 95, screwed together flat on the bench from inside; left and right mirrored');
    for (const y0 of [yv, ya - pd]) { const x0 = sx > 0 ? X - ps : -X; A.block('Upright', p.upright, [x0, y0, 0], [x0 + ps, y0 + pd, zTop]); }
    if (!closed) continue;
    for (const z of zSide) { const x0 = sx > 0 ? X - 21 : -X; A.block('Side rail', '21x69', [x0, yv + pd, z], [x0 + 21, ya - pd, z + rH]); }
    const As = A.sub({ o: [sx * X, 0, 0], u: [0, 1, 0], v: [sx, 0, 0] });
    panel(As, { name: 'Side board', visible: 'front', size: rd, s: [zr0, zTop], r: [yv, ya + (p.backWall ? tb : 0)], surface: 0, side: 1, direction: 'standing', distribution: 'equal', label: 'side board–side rail/upright', filter: filterCarcass });
    b.end();
  }
}

/** Body: bottom rails with corner blocks between the sides, and cross rails under the bottom. */
function solidCarcass(c) {
  const { p, b, A, B, ps, X, k, tD, zr0, zbot, xL, yv, ya } = c;
  b.begin('Carcass', 'bottom rails with corner blocks between the two sides', { together: p.connection === 'dowels' ? ['Front bottom rail', 'Rear bottom rail'] : false });
  // bottom rails front and rear between the posts (pocket holes inside)
  for (const [y0, name, sy] of [[yv, 'Front bottom rail', 1], [ya - 21, 'Rear bottom rail', -1]]) {
    A.block(name, '21x69', [-X + ps, y0, zr0], [X - ps, y0 + 21, zbot]);
    const yk = sy > 0 ? y0 + 21 : y0 - 21;             // corner block behind the rail, against the post
    if (p.connection === 'dowels') {
      // 2 dowels Ø8 × 50 per rail end, 25 mm in the end grain and 25 mm in the post
      for (const sx of [-1, 1]) {
        const xv = sx < 0 ? -X + ps : X - ps;
        for (const z of [zr0 + 17, zbot - 17]) A.hole([xv - sx * 25, y0 + 10.5, z], [sx, 0, 0], { d: 8, L: 50, label: 'dowel Ø8 × 50 + glue (bottom rail–upright, 25 mm into each part)' });
        b.glueSeamLine(A.p(xv, y0 + 10.5, zr0 + 3), A.p(xv, y0 + 10.5, zbot - 3));
        b.glue(1);
        c.nDowel = (c.nDowel ?? 0) + 2;
      }
      continue;
    }
    const wk = Math.min(43, Math.floor(X - ps - 1));     // narrow cabinet: the two blocks ripped, so they fit side by side
    for (const sx of [-1, 1]) {
      const xk = sx < 0 ? -X + ps : X - ps - wk;
      cornerBlock(A, { from: [xk, yk, zr0], to: [xk + wk, yk + 21, zbot], size: '21x43', extra: wk < 43 ? { rip: wk, ripCuts: 1 } : {}, targets: [{ dir: [sx, 0, 0], thickness: ps, label: 'bottom rail–upright' }, { dir: [0, -sy, 0], thickness: 21, label: 'block–bottom rail' }] });
    }
  }
  if (c.nDowel) b.article('woodDowel', c.nDowel, 'dowels Ø8 × 50 lower rail–upright (fluted, with wood glue)');
  b.end();

  // cross rails under the bottom: under every divider and otherwise at most every 60 cm
  const xsWallM = Array.from({ length: k - 1 }, (_, j) => xL(j + 1) - tD / 2);
  const cross = [];
  cross.push(-X + ps + 43 + 10.5, X - ps - 43 - 10.5);   // along the sides, next to the corner blocks
  { const limit = [-X + ps + 64, ...xsWallM, X - ps - 64];
    for (let i = 0; i + 1 < limit.length; i++) { const a = limit[i], c2 = limit[i + 1], n = Math.ceil((c2 - a) / 600) - 1; for (let m = 1; m <= n; m++) cross.push(a + (m * (c2 - a)) / (n + 1)); }
    cross.push(...xsWallM); }
  for (const xm of cross) {
    // made on the bench: between two blocks there is no room for a drill any more
    b.begin('Cross rail', 'with its two corner blocks, screwed together on the bench');
    A.block('Lower cross rail', '21x69', [xm - 10.5, yv + 21, zr0], [xm + 10.5, ya - 21, zbot]);
    const sx = xm > 0 ? -1 : 1;                         // block on the inside of the rail
    // two rails close together with their blocks facing each other (narrow cabinet): both blocks ripped
    const facing = cross.filter((q) => (q - xm) * sx > 0 && (q > 0) !== (xm > 0)).map((q) => Math.floor((Math.abs(q - xm) - 21) / 2 - 1));
    const wk = Math.min(43, ...facing), xk = sx > 0 ? xm + 10.5 : xm - 10.5 - wk;
    for (const [yk, dy] of [[yv + 21, -1], [ya - 42, 1]]) cornerBlock(A, { from: [xk, yk, zr0], to: [xk + wk, yk + 21, zbot], size: '21x43', extra: wk < 43 ? { rip: wk, ripCuts: 1 } : {}, targets: [{ dir: [0, dy, 0], thickness: 21, label: 'cross rail–bottom rail' }, { dir: [-sx, 0, 0], thickness: 21, label: 'cross rail–block', reverse: true }] });
    b.end();
  }
  // long cabinet: middle feet at every partition, up to the underside of the bottom, in the corner of bottom rail and cross rail
  if (p.underside === 'legs' && B > 1200) for (const xm of xsWallM) for (const [y0, dy] of [[yv + 21, -1], [ya - 21 - 45, 1]]) {
    const sx = xm > 0 ? 1 : -1, x0 = sx > 0 ? xm + 10.5 : xm - 10.5 - 45;   // the blocks of the cross rail lie on its other side
    A.block('Intermediate leg', '45x45', [x0, y0, 0], [x0 + 45, y0 + 45, zbot]);
    for (const [f, z] of [[12, zbot - 52], [33, zbot - 16]]) A.screw([x0 + f, dy < 0 ? y0 + 45 : y0, z], [0, dy, 0], { through: 45, receive: 21, insertion: 15, type: 'woodScrew', label: 'intermediate leg–bottom rail (from inside, + glue)' });
    for (const [f, z] of [[12, zbot - 34], [33, zbot - 34]]) A.screw([sx > 0 ? x0 + 45 : x0, y0 + f, z], [-sx, 0, 0], { through: 45, receive: 21, insertion: 15, type: 'woodScrew', label: 'intermediate leg–cross rail (+ glue)' });
    b.glue(1);
  }
}

/** Bottom: continuous over the full width. */
function solidBase(c) {
  const { p, A, ps, X, zbot, yv, ya, gap, filterCarcass } = c;
  const bod = layer(A, { name: 'Bottom', size: p.shelf, s: [-X + ps, X - ps], r: [yv, ya], surface: zbot, glued: p.glued, gap: gap, label: 'bottom–rail', filter: filterCarcass });
  c.bod = bod;
  c.bw = bod.distribution[0].a1 - bod.distribution[0].a0;
}

/** Dividers (closed, between the bays) with corner cleats under the top. */
function solidDividers(c) {
  const { p, b, A, k, tD, wall, tp, rH, zr0, zbot, zTop, xL, yv, ya, yA, bod } = c;
  const xsWall = Array.from({ length: k - 1 }, (_, j) => xL(j + 1) - tD);
  for (const x0 of xsWall) {
    b.begin('Partition', 'vertical boards 45 mm; fixed from below at the bottom, at the top with corner cleats under the top');
    const za = zbot + tp, zb = zTop;
    for (const q of distribution(yv, ya, parseSize(wall).w, 0, 'equal')) {
      const d = A.block('Partition', wall, [x0, q.a0, za], [x0 + tD, q.a1, zb], { rip: q.rip, ripCuts: q.rip ? 1 : 0 });
      d.glued = true;                                // boards of the divider glued together
    }
    b.glue(2);
    // underside: from below through the cross rail and the bottom into the divider (no cleats on the bottom)
    const yO = bod.distribution.map((q) => (q.a0 + q.a1) / 2).filter((y) => y > yv + 30 && y < ya - 30);   // in the middle of a bottom board, not in a gap
    for (const y of yO.length >= 2 ? yO : [yv + 50, ya - 50]) {
      A.screw([x0 + tD / 2, y, zr0], [0, 0, 1], { through: rH + tp, receive: 300, insertion: 40, type: 'structuralScrew6', label: 'cross rail–bottom–partition (from below, + glue)' });
    }
    // top: corner cleats under the top, in the upper corner as a cabinet maker does; screw to the top in the middle of a board
    // when it would fall in (or too close to) a gap
    const top = distribution(yv - c.ov - (p.doors ? 21 : 0), ya + (p.backWall ? c.tb : 0), c.wp, c.gap, 'equal');
    const atTop = (y) => {
      if (top.some((q) => y >= q.a0 + 12 && y <= q.a1 - 12)) return y;
      const m = top.map((q) => (q.a0 + q.a1) / 2).filter((m2) => m2 > yv + 30 && m2 < yA - 30);
      return m.length ? m.reduce((a2, m2) => (Math.abs(m2 - y) < Math.abs(a2 - y) ? m2 : a2)) : y;
    };
    for (const [x1, d] of [[x0 - 45, 1], [x0 + tD, -1]]) for (const [z0, dz] of [[zb - 45, -1]]) {
      A.block('Corner cleat', '45x45', [x1, yv + (p.doors ? 20 : 21), z0], [x1 + 45, yA - 20, z0 + 45]);   // open cabinet: behind the front rail
      const n = Math.max(2, Math.ceil((yA - yv - 40) / 250));
      for (let i = 0; i < n; i++) {
        const y = yv + 40 + (i * (yA - yv - 80)) / (n - 1);
        A.screw([d > 0 ? x1 : x1 + 45, y, z0 + 22.5], [d, 0, 0], { through: 45, receive: tD, insertion: 35, type: 'woodScrew', label: 'corner cleat–partition (no glue: the partition moves)' });
        A.screw([x1 + 22.5, atTop(y + 12), dz > 0 ? z0 + 45 : z0], [0, 0, -dz], { through: 45, receive: tp, insertion: Math.max(9, tp - 6), type: 'structuralScrew5', label: dz > 0 ? 'corner cleat–bottom' : 'corner cleat–top (from below)' });
      }
    }
    b.end();
  }
}

/** What the top is screwed to in every bay: support battens against the uprights, a front rail (open cabinet) and the back rail. */
function solidTopSupports(c) {
  const { p, b, A, ps, pd, k, cw, rH, zTop, xL, yv, ya, yA } = c;
  for (let j = 0; j < k; j++) {
    const a = xL(j), c2 = a + cw;
    // support lath under the top against the outer posts (at a divider there is a corner cleat already); open cabinet: front rail
    // at the top between the posts, flush with the front (stiffens the top and covers the support laths, which start behind it)
    const open = !p.doors;
    if (open) A.block('Top front rail', '21x69', [a, yv, zTop - rH], [c2, yv + 21, zTop], { remark: 'flush with the front of the uprights; screwed from below into the top' });
    for (const [x0, sx, onUpright] of [[a, -1, j === 0], [c2 - 21, 1, j === k - 1]]) if (onUpright) {
      A.block('Support batten', '21x43', [x0, open ? yv + 21 : yv + 5, zTop - 43], [x0 + 21, yA, zTop]);
      for (const y of [yv + pd / 2, ya - pd / 2].filter((y) => y > yv + 13 && y < yA - 8)) A.screw([sx > 0 ? x0 : x0 + 21, y, zTop - 21.5], [sx, 0, 0], { through: 21, receive: ps, insertion: 25, type: 'woodScrew', label: 'support batten–upright (+ glue)' });
      b.glue(1);
    }
    if (p.backWall) {                                 // rear rail at the top (under the top) per bay
      A.block('Back rail', '21x69', [a + (j === 0 ? 21 : 0), ya - 21, zTop - rH], [c2 - (j === k - 1 ? 21 : 0), ya, zTop], { remark: 'screwed from below into the top' });
    }
  }
}

/** Shelves per bay: each made on the bench with its two support battens (and back rail), slid in and screwed to the sides of the bay. A bay too low for a screwdriver gets a loose shelf (laidShelves). */
function solidShelves(c) {
  const { p, b, A, k, tp, rH, zTop, cw, xL, levels, recess, yv, ya, yA, gap } = c, yS = yv + recess;
  c.laid = [];
  for (let j = 0; j < k; j++) {
    const a = xL(j), c2 = a + cw;
    const floors = [c.zbot, ...levels(j)].map((x) => x + tp), roofs = [...levels(j).map((x) => x - 43), zTop - rH];
    for (const z of levels(j)) {
      if (floors.some((x) => x < z && z - 43 - x < DRIVER) || roofs.some((x) => x > z && x - z - tp < DRIVER)) { c.laid.push([j, z]); continue; }
      c.made = true;
      b.begin('Shelf', 'boards on two support battens; make it on the bench, slide it in and screw the battens to the sides of the bay');
      shelfBattens(c, j, z);
      if (p.backWall && !c.preset.backFirst) {        // rear rail under the shelf, for the back
        A.block('Back rail', '21x43', [a + 21, ya - 21, z - 43], [c2 - 21, ya, z], { remark: 'screwed from below into the shelf' });
      }
      layer(A, { name: 'Shelf', visible: 'upper', size: p.shelf, s: [a, c2], r: [yS, yA], surface: z, glued: p.glued, gap: gap, label: 'shelf–support batten', filter: /Support batten|Rear cleat|Back rail/ });
      b.end();
    }
  }
}

/** The two battens under the shelf at height z in bay j, screwed to the sides of the bay. */
function shelfBattens(c, j, z) {
  const { b, A, ps, pd, k, tD, cw, xL, recess, yv, ya, yA } = c, yS = yv + recess, yb = yS + 8, a = xL(j), c2 = a + cw;
  for (const [x0, neighbours] of /** @type {[number, string][]} */ ([[a, j === 0 ? 'upright' : 'divider'], [c2 - 21, j === k - 1 ? 'upright' : 'divider']])) {
    // support lath 8 mm back and bevelled at the front: nearly disappears under the shelf
    A.block('Support batten', '21x43', [x0, yb, z - 43], [x0 + 21, yA, z], { chamfer: { direction: [0, -1, -1], size: 12 }, remark: 'front chamfered at 45°' });
    const sx = x0 === a ? -1 : 1;
    const ys = neighbours === 'upright' ? [recess ? (yb + yv + pd) / 2 : yv + pd / 2, ya - pd / 2].filter((y) => y > yv + 5 + 8 && y < yA - 8) : [yS + 60, (yv + yA) / 2, yA - 40];
    for (const y of ys) A.screw([sx > 0 ? x0 : x0 + 21, y + sx * 4, z - 21.5], [sx, 0, 0], { through: 21, receive: neighbours === 'upright' ? ps : tD, insertion: 25, type: 'woodScrew', label: neighbours === 'upright' ? 'bearer lath–upright (+ glue)' : 'bearer lath–divider (no glue: the partition moves)' });
    if (neighbours === 'upright') b.glue(1);
  }
}

/** Shelves in low bays, once the top and the back are on: glued panels that slide in and lie loose on their battens. */
function laidShelves(c) {
  const { p, b, A, xL, cw, yv, yA, recess } = c;
  for (const [j, z] of c.laid) {
    b.begin('Loose shelf', 'boards glued to one panel, loose on its two battens');
    shelfBattens(c, j, z);
    for (const d of layer(A, { name: 'Shelf', visible: 'upper', size: p.shelf, s: [xL(j), xL(j) + cw], r: [yv + recess, yA], surface: z, glued: true, fastening: null, label: '', extra: { remark: 'loose on the support battens' } }).boards) d.loose = 'loose on the support battens';
    b.glue(1);
    b.end();
  }
}

/** Back rail of bay j at height z, on corner blocks: holds the back boards where no shelf is fixed to them. */
export function backRail(c, j, z) {
  const { A, xL, cw, ya } = c, a = xL(j), e = a + cw;
  A.block('Back rail', '21x69', [a, ya - 21, z - 34.5], [e, ya, z + 34.5]);
  for (const [x, s] of [[a, -1], [e - 43, 1]]) cornerBlock(A, { from: [x, ya - 42, z - 34.5], to: [x + 43, ya - 21, z + 34.5], size: '21x43', targets: [{ dir: [s, 0, 0], thickness: 45, label: 'back rail–upright' }, { dir: [0, 1, 0], thickness: 21, label: 'block–back rail' }] });
}

/** Back panel: upright boards on the rear. */
function solidBack(c) {
  const { p, b, preset, A, X, k, tb, rd, tp, cw, hr, zr0, zbot, zTop, xL, ya, filterCarcass } = c;
  // ---- back: upright boards on the rear, from the inside through the rails ----
  if (p.backWall) {
    // screwed from behind on the body (posts, rear rails and the rear of the dividers): the rear stands against the wall, and from
    // the inside the screw would have to go 80–100 mm through the depth of a divider
    b.begin('Back panel', 'vertical boards 15 × 95, screwed from behind onto uprights, back rails and partitions');
    const Ab = A.sub({ o: [0, ya, 0], u: [1, 0, 0], v: [0, 1, 0] });
    panel(Ab, { name: 'Back panel board', size: rd, s: [zr0, zTop], r: [-X, X], surface: 0, side: 1, direction: 'standing', distribution: 'equal', fastening: 'rear', label: 'back panel–carcass', filter: filterCarcass, pairFrom: 30 });
    if (preset.cableHole) for (let j = 0; j < k; j++) b.hole({ pos: [xL(j) + cw / 2, ya + tb, zbot + tp + hr / 2], dir: [0, -1, 0], d: 60, L: tb, label: 'cable hole' });
    b.end();
  }
}

/** Top with overhang (also past overlay doors), fixed from below. */
function solidTabletop(c) {
  const { p, b, A, B, D, R, k, X, tb, tp, wp, ov, zTop, yv, ya, gap, filterCarcass } = c;
  const yTa = ya + (p.backWall ? tb : 0), xT = X + (p.sidePanel === 'closed' ? tb : 0) + ov;
  const yTv = yv - ov - (p.doors ? 21 : 0);              // overhang also past overlay doors (21 mm)
  layer(A, { name: 'Top', visible: 'upper', size: p.shelf, s: [-xT, xT], r: [yTv, yTa], surface: zTop, distribution: 'equal', glued: p.glued, gap: gap, label: 'top–upright/rail', filter: /upright|rail|corner cleat|support batten|rear cleat/i,   // not through a (low) divider: there are corner cleats there
    extra: { remark: 'round the edges' } });
  if (p.glued) {
    b.glue(Math.ceil(((D / wp) * tp * B * 1e-6 * 200 * (R * k + 1)) / 5));
    b.step('Glue the bottom, shelves and top each into a panel (rip the edges straight), let dry 24 hours and sand flat.');
  }
  Object.assign(c, { yTa, xT });
}

/** A glued top moves across its boards: only the front row of screws holds it in place. */
export const TOP_MOVES = ' Fix it at the front and make the holes at the rear slotted (5 × 12 mm, from front to rear), because a glued top shrinks and swells across its boards.';

export const DOOR_STEP = 'Doors: glue the boards of each door edge to edge into a panel, let it dry and sand it flat. Screw the ledges on from inside through slotted holes, without glue. Drill the cup holes Ø35 × 13 and hang the doors on the concealed hinges; set the gaps with the screws of the hinges.';

/** Concealed hinges: the door covers 19 mm of the upright or partition it hangs on; free height a mounting plate needs. */
const OVERLAY = 19, PLATE = 70;

/**
 * Overlay doors on concealed hinges: they turn within their own width, so two doors side by side never touch, whichever opens.
 * (A butt hinge behind a 21 mm door swings its edge 21 mm into the neighbour.) Each bay has one door, or a pair when it is wide.
 * c.pairs: pairs or single doors whatever the width; c.longPulls: long handles.
 */
export function solidDoors(c) {
  const { b, A, k, tp, cw, zbot, zTop, xL, levels, yv } = c;
  const za = zbot, zb = zTop - 3, yF = A.p(0, yv, 0)[1];
  c.doorWidth = 0;
  for (let j = 0; j < k; j++) {
    const a = xL(j), e = a + cw, x0 = a - OVERLAY, x1 = e + OVERLAY;
    // what a hinge plate or a ledge may not meet: bottom, top with its battens, shelves with theirs
    const taken = [[zbot, zbot + tp + 5], [zTop - 50, zTop + tp], ...levels(j).map((z) => [z - 48, z + tp + 5])];
    const free = (z, h) => taken.every(([lo, hi]) => z + h <= lo || z >= hi);
    const nearest = (want, h) => { for (let d = 0; d < zb - za; d += 5) for (const s of [1, -1]) { const z = want + s * d; if (z >= za + 15 && z + h <= zb - 15 && free(z, h)) return z; } return null; };
    const pair = c.pairs ?? x1 - x0 > 650, xm = (x0 + x1) / 2;
    const left1 = j % 2 === 0 && !(k % 2 && k > 1 && j === k - 1);
    for (const [nr, xa, xb, left] of /** @type {[string, number, number, boolean][]} */ (pair ? [['a', x0, xm - 1.5, true], ['b', xm + 1.5, x1, false]] : [['', x0, x1, left1]])) {
      const h = zb - za, n = Math.max(2, countHinges(h)), zHinges = [];
      for (let i = 0; i < n; i++) {
        const z = nearest(za + 55 + (i * (h - 110 - PLATE)) / (n - 1), PLATE);
        if (z !== null && !zHinges.some((q) => Math.abs(q - z) < 90)) zHinges.push(z);
      }
      const zLedges = [];
      for (const want of n > 2 ? [za + 60, za + h / 2 - 21, zb - 110] : [za + 60, zb - 110]) { const z = nearest(want, 43); if (z !== null && !zLedges.some((q) => Math.abs(q - z) < 90)) zLedges.push(z); }
      if (zHinges.length < 2) b.message('warning', 'Bays too low for two hinges on a door: fewer rows or a higher cabinet.');
      const keep = 45;                                     // room for cup and arm of the hinge beside the ledges
      pineDoor({ b, A, yF, xi: 0 }, { xa, xb, za, zb, side: left ? 'left' : 'right', size: '21x95', zLedges, xIn: [left ? a + keep : Math.max(xa + 24, a + 3), left ? Math.min(xb - 24, e - 3) : e - keep],
        zHandle: Math.min(zb - 150, zbot + 900), group: `door ${j + 1}${nr}`, zHinges: zHinges.map((z) => z + PLATE / 2), xPlate: left ? a : e,
        handle: { long: c.longPulls, ...(c.longPulls ? {} : { steel: { id: 'pullHandle', size: [120, 20, 4], label: 'door handle', explanation: 'knob/handle' } }) } });
      c.doorWidth = Math.max(c.doorWidth, xb - xa);
    }
  }
  b.message('info', 'The boards of each door are glued into one panel; ledges inside, screwed through slotted holes without glue, keep it flat. The concealed hinges close the door by themselves and can be adjusted in three directions.');
}

/** Plinth: between the posts, 10 mm back, in front and on both sides, with corner blocks on the inside. */
function solidPlinth(c) {
  const { b, A, ps, pd, X, zr0, yv, ya } = c;
  const recess = 10, tP = 15, hP = zr0;
  b.begin('Plinth', 'between the uprights, 10 mm back; with corner blocks on the inside');
  A.block('Front plinth', '15x95', [-X + ps, yv + recess, 0], [X - ps, yv + recess + tP, hP], { rip: hP < 94.99 ? hP : undefined, ripCuts: 1 });
  for (const sx of [-1, 1]) {
    const xk = sx < 0 ? -X + ps : X - ps - 43;
    cornerBlock(A, { from: [xk, yv + recess + tP, 0], to: [xk + 43, yv + recess + tP + 21, hP], size: '21x43', targets: [{ dir: [sx, 0, 0], thickness: ps, label: 'plinth–upright' }, { dir: [0, -1, 0], thickness: tP, label: 'block–plinth' }] });
    const x0 = sx > 0 ? X - recess - tP : -X + recess;
    A.block('Side plinth', '15x95', [x0, yv + pd, 0], [x0 + tP, ya - pd, hP], { rip: hP < 94.99 ? hP : undefined, ripCuts: 1 });
    const xk2 = sx > 0 ? x0 - 21 : x0 + tP;
    for (const [yk, dy] of (ya - pd - (yv + pd) >= 2 * 43 + 5 ? [[yv + pd, -1], [ya - pd - 43, 1]] : [[yv + pd, -1]])) cornerBlock(A, { from: [xk2, yk, 0], to: [xk2 + 21, yk + 43, hP], size: '21x43', targets: [{ dir: [0, dy, 0], thickness: pd, label: 'side plinth–upright' }, { dir: [sx, 0, 0], thickness: tP, label: 'block–plinth' }] });
  }
  b.end();
}

/** The steps of the carcass up to the back panel, in the order of the picture manual. `between(b)`: steps for what goes in the bays. */
export function solidSteps(c, { between = null, shelves = true, laid = 'Low bays: screw the support battens on (+ glue) now that the top is on. Glue the boards of each shelf into one panel, sand it flat and slide it in: it lies loose, because a screwdriver does not fit under it.' } = {}) {
  const { p, b, k, preset } = c, back = () => { if (p.backWall) b.step('Back panel: fix vertical boards (3 mm gap) from behind onto the back rails and uprights; check first that the diagonals are equal.'); };
  if (p.sidePanel === 'closed') b.step('Make the two sides first, flat on the bench and mirrored: lay the side rails between the front and rear upright and screw the vertical boards on from inside. Later the battens and the bottom are in the way of the drill.');
  b.step('Screw every cross rail to its two corner blocks on the bench (+ glue).');
  if (p.connection === 'dowels') b.step('Carcass: for each lower rail end drill two dowel holes Ø8 (dowel jig or centre points), 27 mm deep in the end grain and in the upright. Put glue in the holes and on the end grain, insert the dowels and clamp until the glue is dry. Then screw the cross rails between the lower rails.');
  else b.step('Carcass: set the bottom rails (front/back) with corner blocks between the sides, and screw the cross rails between them.');
  b.step('Lay the bottom on the rails and screw it on from below.' + (k > 1 ? ' Set the partitions (glued boards) on the bottom and screw them on from below through cross rail and bottom; screw the corner cleats along their top without glue, in slotted holes at the back.' : ''));
  b.step('Screw the support battens for the top to the uprights. Lay the top face down on a blanket, set the carcass upside down on it with the rails for the top in place, and screw the top on from below while the bays are still empty.' + (p.glued ? TOP_MOVES : ''));
  if (p.glued) b.step('The glued bottom and shelves move too: make their holes slotted as well, except in the front row.');
  if (preset.backFirst) back();
  if (shelves && c.made) b.step(p.backWall && !preset.backFirst ? 'Make every shelf on the bench: screw its boards from below onto the two support battens and the back rail. Slide it into its bay and screw the battens sideways to upright (+ glue) and partition (no glue).' : 'Make every shelf on the bench: screw its boards from below onto the two support battens. Slide it into its bay and screw the battens sideways to upright (+ glue) and partition (no glue).');
  between?.();
  if (!preset.backFirst) back();
  if (c.laid.length) b.step(laid);
}

/** Strength, stability, sizes, info and steps. */
export function solidStrengthAndInfo(c) {
  const { p, b, preset, D, H, k, R, X, tp, wp, ov, cw, hr, zbot, xL, yv, bw, xT, yTa } = c;
  // ---- strength, stability ----
  const q = preset.loadPerM ?? 0.25;
  b.bending({ name: `Shelf full ${preset.loadName ?? 'books'}`, L: cw, t: tp, w: p.glued ? D : bw, n: 1, P: 0.625 * q * cw * ((p.glued ? D : bw) / 300), duration: 'long' });
  if (H > 1000 || H > 3 * D) {
    // preset.anchors: a wall of cabinets needs more than two
    b.message('warning', preset.anchors ? `Fix it to the wall with ${preset.anchors} angle brackets, in studs or solid masonry (tipping hazard).` : 'Tall cabinet: fix it to the wall with 2 angle brackets (tipping hazard, especially with children).');
    b.wallAnchor({ side: 1, ...(preset.anchors ? { count: preset.anchors } : {}), explanation: 'anchor the cabinet to the wall' });
  }
  if (p.sidePanel === 'open' && !p.backWall && H > 600) b.message('warning', 'Without a back panel and sides the cabinet is not rigid (racking): fix it to the wall or choose a back panel.');

  // ---- sizes, info, steps ----
  const Bo = 2 * xT, Do = yTa - (yv - ov);
  b.size('front', [-xT, 0, H], [xT, 0, H], 'h', 'upper', 0);
  b.size('front', [xL(0), 0, zbot], [xL(0) + cw, 0, zbot], 'h', 'lower', 0);
  b.size('front', [-X, 0, 0], [-X, 0, H], 'v', 'left', 0);
  b.size('front', [-X, 0, zbot + tp], [-X, 0, zbot + tp + hr], 'v', 'left', 1);
  b.size('side', [0, yv - ov, H], [0, yTa, H], 'h', 'upper', 0);
  b.infoLine('Outside dimension (W × D × H)', `${Math.round(Bo)} × ${Math.round(Do)} × ${H} mm`);
  b.infoLine('Bays', `${k} × ${R}, each ${Math.round(cw)} × ${Math.round(hr)} mm (w × h), ${D} mm deep`);
  b.infoLine('Shelf', `${p.shelf.replace('x', ' × ')}${bw < wp - 0.5 ? ` ripped to ${Math.round(bw)}` : ''}, ${p.glued ? 'glued' : 'loose boards'}; bottom and top run through`);
  if (preset.info) for (const [a, c2] of preset.info(p, cw, hr, D)) b.infoLine(a, c2);
  preset.check?.(p, b, cw, hr);
  b.step('Cut uprights, rails, support battens, corner cleats and boards to length (cut-list). Rip to width where needed, sand everything before assembly (P120 → P180) and lightly round over visible edges.');
  solidSteps(c);
  if (p.doors) b.step(DOOR_STEP);
  if (p.underside === 'plinth') b.step('Fit the plinth between the uprights (front and sides, 10 mm back), with corner blocks on the inside.');
}
