// Planter / raised bed (odlingslåda): lying boards around corner posts, middle posts on long sides, optionally raised on legs with a
// slatted bottom.
import { axes, cornerBlock, cornerLaths } from '../blocks/basis.js';
import { distributeBoards } from '../blocks/distribute.js';
import { parseSize } from '../core/catalogue.js';
import { finishParameter, fixMatParameter, speciesParameter, WOOD_OUTSIDE } from '../blocks/parameters.js';

const MATERIAL = { treated: WOOD_OUTSIDE.treated, spruce: { ...WOOD_OUTSIDE.spruce, label: 'Untreated spruce (lasts ± 5–8 years)' } };

export default {
  id: 'planter',
  category: 'Kitchen garden',
  name: 'Planter / raised bed',
  sv: 'Odlingslåda / pallkrage-stil',
  outside: true,
  description: 'Vegetable planter of horizontal boards round corner posts. On the ground (open bottom) or raised on legs at working height, with a slatted bottom.',
  parameters: [
    { id: 'length', label: 'Length', group: 'Dimensions', type: 'number', unit: 'mm', min: 500, max: 3000, step: 50, defaultValue: 1200 },
    { id: 'width', label: 'Width', group: 'Dimensions', type: 'number', unit: 'mm', min: 300, max: 1200, step: 10, defaultValue: 800, hint: 'max ± 1200: otherwise you cannot reach the middle' },
    { id: 'rows', label: 'Number of board rows', group: 'Dimensions', type: 'number', min: 1, max: 8, step: 1, defaultValue: 3, hint: 'determines the height of the planter' },
    { id: 'raised', label: 'Raised on legs', group: 'Dimensions', type: 'tick', defaultValue: false },
    { id: 'workHeight', label: 'Top height', group: 'Dimensions', type: 'number', unit: 'mm', min: 600, max: 1000, step: 10, defaultValue: 800, isVisible: (p) => p.raised, hint: 'easy on the back: 750–850' },
    { id: 'coverEdge', label: 'Capping rim (mitre)', group: 'Dimensions', type: 'tick', defaultValue: true, hint: 'wide rim on top: neater, protects the end grain, handy to sit on' },
    { id: 'liner', label: 'Liner (EPDM)', group: 'Dimensions', type: 'choice', defaultValue: 'auto', options: [{ value: 'auto', label: 'automatic (raised: planter, on the ground: walls)' }, { value: 'bin', label: 'bottom + walls from 1 piece (holes in the bottom)' }, { value: 'walls', label: 'only the walls (open bottom)' }, { value: 'none', label: 'none' }], hint: 'EPDM liner in one piece, corners folded, fixed under the rim: the wood stays dry' },
    speciesParameter(MATERIAL),
    { id: 'board', label: 'Boards', group: 'Material', type: 'choice', defaultValue: '28x145', options: [
      ['28x145', 'decking board'], ['28x120', 'decking board'], ['34x145', 'decking board'], ['22x95', 'decking board'], ['45x145', 'rail (heavy)'], ['22x145', 'baspanel (untreated)'], ['22x120', 'baspanel (untreated)']].map(([m, l]) => ({ value: m, label: `${m.replace('x', ' × ')} ${l}` })) },
    { id: 'post', label: 'Corner posts / legs', group: 'Material', type: 'choice', defaultValue: '45x45', options: [{ value: '45x45', label: '45 × 45 mm' }, { value: '70x70', label: '70 × 70 mm' }, { value: '95x95', label: '95 × 95 mm' }] },
    fixMatParameter('stainless_a2'),
    finishParameter('none'),
  ],
  groups: (p) => MATERIAL[p.material].groups,

  build(p, b) {
    if (p.material === 'treated' && /^22x1[24]/.test(p.board)) {
      const fresh = p.board === '22x145' ? '28x145' : '28x120';
      b.adjusted(`Base panel ${p.board.replace('x', ' × ')} does not exist in preserved timber: decking ${fresh.replace('x', ' × ')} used.`);
      p = { ...p, board: fresh };
    }
    const { t, w } = parseSize(p.board);
    const { t: pp } = parseSize(p.post);
    // the slatted bottom takes 73 mm: one row leaves no room for soil, nor for the blocks under the capping board
    if (p.raised && p.rows < 2) { b.adjusted('A raised planter needs at least 2 rows of boards: with 1 row there is no room for soil. 2 rows used.'); p = { ...p, rows: 2 }; }
    const L = p.length, B = p.width;
    const hb = p.rows * w;                          // height of the box
    const H = p.raised ? Math.max(p.workHeight, hb + 250) : hb;
    if (p.raised && p.workHeight < hb + 250) b.adjusted(`Height increased to ${H} mm (box ${hb} mm + at least 250 mm of leg).`);
    const z0 = H - hb;                                // underside of the box
    const xi = L / 2 - t, yi = B / 2 - t;             // inside of the boards
    if (xi - pp < 60 || yi - pp < 60) { b.message('error', 'Planter too small for these posts.'); b.abort(); return; }
    const screwType = t <= 28 ? 'deckScrew' : 'structuralScrew5';

    // ---- posts: corners + middle posts ----
    const nLong = Math.max(0, Math.ceil((2 * (xi - pp)) / 900) - 1);
    const nShort = Math.max(0, Math.ceil((2 * (yi - pp)) / 900) - 1);
    const xsMid = Array.from({ length: nLong }, (_, i) => -xi + pp + ((i + 1) * (2 * (xi - pp))) / (nLong + 1) - pp / 2);
    const ysMid = Array.from({ length: nShort }, (_, i) => -yi + pp + ((i + 1) * (2 * (yi - pp))) / (nShort + 1) - pp / 2);
    const postH = H;
    const posts = []; // for the bottom rails: x ranges along the long sides
    const postXLong = [xi - pp / 2, -(xi - pp / 2), ...xsMid.map((x) => x + pp / 2)];
    const postYShort = [yi - pp / 2, -(yi - pp / 2), ...ysMid.map((y) => y + pp / 2)];
    const nScrew = w >= 95 ? [0.27, 0.73] : [0.5];
    const nameMiddle = p.raised ? 'Leg (middle)' : 'Intermediate post';
    const k = { B, H, L, hb, nShort, nLong, nScrew, nameMiddle, postH, postXLong, postYShort, posts, pp, screwType, t, w, xi, xsMid, yi, ysMid, z0 };
    shortOnesFlanks(p, b, k);
    longFlanks(p, b, k);
    base(p, b, k);
    cornerLathsAndEdge(p, b, k);
    Object.assign(k, linerLay(p, b, k));
    strengthAndInfo(p, b, k);
  },
};

/** Short sides: corner posts (+ middle posts) with the short side boards. */
function shortOnesFlanks(p, b, k) {
  const { L, nShort, nScrew, nameMiddle, postH, postYShort, pp, screwType, t, w, xi, yi, ysMid, z0 } = k;
  for (const s of [1, -1]) {
    b.begin('Short side', `2 ${p.raised ? 'legs' : 'corner posts'}${nShort ? ' + mid post' : ''} with ${p.rows} short side boards, screwed from inside`);
    for (const sy of [1, -1]) {
      const x0 = s > 0 ? xi - pp : -xi, y0 = sy > 0 ? yi - pp : -yi;
      b.block({ name: p.raised ? 'Leg (corner)' : 'Corner post', section: p.post, min: [x0, y0, 0], max: [x0 + pp, y0 + pp, postH] });
    }
    for (const y0 of ysMid) {
      const x0 = s > 0 ? xi - pp : -xi;
      b.block({ name: nameMiddle, section: p.post, min: [x0, y0, 0], max: [x0 + pp, y0 + pp, postH] });
    }
    for (let r = 0; r < p.rows; r++) {
      const z = z0 + r * w, x0 = s > 0 ? xi : -L / 2;
      b.block({ name: 'Short side board', visible: 'front', section: p.board, min: [x0, -yi, z], max: [x0 + t, yi, z + w] });
      for (const y of postYShort) for (const f of nScrew) b.screw({ fromRear: true, pos: [s * L / 2, y, z + f * w], dir: [-s, 0, 0], through: t, receive: pp, type: screwType, label: 'side board–post' });
    }
    b.end();
  }
}

/** Middle posts in the long sides and the long side boards. */
function longFlanks(p, b, k) {
  const { B, L, nScrew, nameMiddle, postH, postXLong, posts, pp, screwType, t, w, xsMid, yi, z0 } = k;
  const sides = Array.from({ length: p.rows }, (_, r) => [1, -1].map((s) => ({ s, z: z0 + r * w }))).flat();
  for (const { s, z } of sides) {
    const y0 = s > 0 ? yi : -B / 2;
    b.block({ name: 'Long side board', visible: 'front', section: p.board, min: [-L / 2, y0, z], max: [L / 2, y0 + t, z + w] });
  }
  // the middle posts go in against the boards
  for (const x0 of xsMid) for (const sy of [1, -1]) {
    const y0 = sy > 0 ? yi - pp : -yi;
    b.block({ name: nameMiddle, section: p.post, min: [x0, y0, 0], max: [x0 + pp, y0 + pp, postH] });
    posts.push(x0);
  }
  for (const { s, z } of sides) for (const x of postXLong) for (const f of nScrew) b.screw({ fromRear: true, pos: [x, s * B / 2, z + f * w], dir: [0, -s, 0], through: t, receive: pp, type: screwType, label: 'side board–post' });
}

/** Corner laths over the end grain and the capping board with mitred corners. */
function cornerLathsAndEdge(p, b, k) {
  const { B, H, L, pp, t, xi, xsMid, yi, ysMid, z0 } = k;
  const tl = cornerLaths(b, { L, B, t, pp, z0, z1: H, size: '28x45', extra: { groups: ['pressureTreated', 'batten'] }, type: 'structuralScrew5' });
  b.glue(2);

  // ---- capping board with mitred corners (20 mm overhang past the corner laths) ----
  if (p.coverEdge) {
    const [ra, wr] = t > 28 ? ['28x145', 145] : ['28x120', 120], ov = 20, Xo = L / 2 + tl + ov, Yo = B / 2 + ov, Xi = Xo - wr, Yi = Yo - wr;
    const edge = (name, pts, as, Lr) => b.part({ name, visible: 'upper', section: ra, groups: ['deckingBoards', 'pressureTreated', 'structural'], poly: pts.map(([x, y]) => [x, y, H]), n: [0, 0, 1], as, length: Lr, angleA: 45, angleB: 45, remark: 'mitre 45°, round the edges' });
    // fixed from the inside: per post a corner block next to it, against the wall and under the capping board (screwed into the post and up
    // into the board; no screws in the top of the board)
    const A = axes(b);
    const hK = p.raised ? Math.min(70, H - z0 - 45 - 28 - 5) : Math.max(30, Math.min(70, H - 78));   // low box: keep the block above the bottom slats
    const cleat = (from, to, dirPost) => cornerBlock(A, { from: [from[0], from[1], H - hK], to, size: '45x45', targets: [{ dir: dirPost, thickness: pp, label: 'block–post' }, { dir: [0, 0, 1], thickness: 28, label: 'block–capping rim' }] });
    for (const sy of [1, -1]) for (const x0 of [-xi, xi - pp, ...xsMid]) {              // long walls
      const toward = x0 + pp + 45 <= xi - pp - 2 ? 1 : -1, xk = toward > 0 ? x0 + pp : x0 - 45;
      const yk = sy > 0 ? yi - 45 : -yi;
      cleat([xk, yk, H - 70], [xk + 45, yk + 45, H], [-toward, 0, 0]);
    }
    for (const sx of [1, -1]) for (const y0 of [-yi, yi - pp, ...ysMid]) {              // short walls
      const toward = y0 + pp + 45 <= yi - pp - 2 ? 1 : -1, yk = toward > 0 ? y0 + pp : y0 - 45;
      const xk = sx > 0 ? xi - 45 : -xi;
      cleat([xk, yk, H - 70], [xk + 45, yk + 45, H], [0, -toward, 0]);
    }
    edge('Long capping rim', [[-Xo, -Yo], [Xo, -Yo], [Xi, -Yi], [-Xi, -Yi]], [1, 0, 0], 2 * Xo);
    edge('Long capping rim', [[-Xi, Yi], [Xi, Yi], [Xo, Yo], [-Xo, Yo]], [1, 0, 0], 2 * Xo);
    edge('Short capping rim', [[-Xo, -Yo], [-Xi, -Yi], [-Xi, Yi], [-Xo, Yo]], [0, 1, 0], 2 * Yo);
    edge('Short capping rim', [[Xo, -Yo], [Xo, Yo], [Xi, Yi], [Xi, -Yi]], [0, 1, 0], 2 * Yo);
    b.glue(4);
  }
}

/** Bottom of the raised box. */
function base(p, b, k) {
  const { B, hb, pp, t, w, xi, xsMid, yi, z0 } = k;
  if (p.raised) {
    const rs = 45; // bottom rail 45x45
    const limits = [-xi + pp, ...xsMid.flatMap((x) => [x, x + pp]), xi - pp].sort((a, c) => a - c);
    for (const s of [1, -1]) for (let i = 0; i < limits.length; i += 2) {
      const a0 = limits[i], a1 = limits[i + 1];
      if (a1 - a0 < 60) continue;
      const y0 = s > 0 ? yi - rs : -yi;
      b.block({ name: 'Bottom rail', section: '45x45', min: [a0, y0, z0], max: [a1, y0 + rs, z0 + rs] });
      const n = Math.max(2, Math.round((a1 - a0) / 250));
      for (let k = 0; k < n; k++) b.screw({ fromRear: true, pos: [a0 + 30 + (k * (a1 - a0 - 60)) / (n - 1), s * B / 2, z0 + rs / 2], dir: [0, -s, 0], through: t, receive: rs, type: 'structuralScrew5', label: 'side board–bottom rail' });
    }
    // slats across, not where the posts are
    const { t: tlat, w: wLath } = parseSize('28x120');
    const lathGroup = ['deckingBoards', 'pressureTreated', 'panel', 'structural'];
    const gap = 10;
    const free = [];
    for (let i = 0; i < limits.length; i += 2) free.push([limits[i], limits[i + 1]]);
    let nLath = 0;
    for (const [a0, a1] of free) {
      if (a1 - a0 < 60) continue;
      for (const q of distributeBoards(a0, a1, wLath, gap)) {
        const x0 = q.a0, wq = q.a1 - q.a0;
        b.block({ name: 'Bottom slat', section: '28x120', groups: lathGroup, rip: q.rip, ripCuts: 1, min: [x0, -yi, z0 + rs], max: [x0 + wq, yi, z0 + rs + tlat] });
        for (const s of [1, -1]) b.screw({ pos: [x0 + wq / 2, s * (yi - rs / 2), z0 + rs + tlat], dir: [0, 0, -1], through: tlat, receive: rs, type: 'deckScrew', label: 'bottom slat–bottom rail' });
        nLath++;
      }
    }
    // strength of a bottom slat under wet soil (uniform load → equivalent point load 0.625·q·L)
    const spanLath = 2 * yi - rs;
    const q = 1800 * 9.81 * (hb / 1000) * (wLath / 1e6); // N/mm
    b.bending({ name: 'Bottom slat under wet soil', L: spanLath, t: tlat, w: wLath, n: 1, P: 0.625 * q * spanLath, duration: 'long' });
    // the bottom rail is screwed to the side board every 25 cm: the lowest side board (on edge) carries half the soil load over the bay
    // between two posts
    const fieldB = Math.max(...free.map(([a0, a1]) => a1 - a0)) + pp;
    const qLong = (1800 * 9.81 * (hb / 1000) * (yi / 1000)) / 1000; // N/mm along the side
    b.bending({ name: 'Bottom side board on edge (weight of soil)', L: fieldB, t: w, w: t, n: 1, P: 0.625 * qLong * fieldB, duration: 'long' });
    b.infoLine('Bottom', `${nLath} slats with ${gap} mm gap (drainage); lay weed fabric on it`);
  }
}

/** Lining: EPDM in one piece, corners folded, over the top of the wall. */
function linerLay(p, b, k) {
  const { H, pp, t, xi, xsMid, yi, ysMid, z0 } = k;
  const liner = p.liner === 'auto' || !p.liner ? (p.raised ? 'bin' : 'walls') : p.liner;
  if (liner !== 'none') {
    const te = 1.2, zb = p.raised ? z0 + 45 + 28 : z0, kl = '#2a2a2a';
    const sheetPage = (name, pts, n, as) => b.cladding({ name, poly: pts, n, as, t: te, colour: kl, kg: 0 });
    // per wall: pieces between the posts against the wall, and around every post (inner face + side faces)
    const wall = (asU, posU, s, postsU) => {
      // asU: 'x' or 'y' (direction along the wall); face at ± (axis square to it) = s * inside
      const surface = asU === 'x' ? yi : xi, P = (u, v, z) => (asU === 'x' ? [u, s * v, z] : [s * v, u, z]);
      const nIn = asU === 'x' ? [0, -s, 0] : [-s, 0, 0], asV = asU === 'x' ? [1, 0, 0] : [0, 1, 0];
      const upright = [...postsU].sort((a, c) => a[0] - c[0]);
      for (let i = 0; i + 1 < upright.length; i++) {
        const u0 = upright[i][1], u1 = upright[i + 1][0];
        if (u1 - u0 > 2) sheetPage('EPDM liner', [P(u0, surface, zb), P(u1, surface, zb), P(u1, surface, H), P(u0, surface, H)], nIn, asV);
      }
      for (const [u0, u1] of upright) {
        sheetPage('EPDM liner', [P(u0, surface - pp, zb), P(u1, surface - pp, zb), P(u1, surface - pp, H), P(u0, surface - pp, H)], nIn, asV);
      }
      // extra length over the top of the wall boards (under the capping board)
      sheetPage('EPDM liner (over the edge)', [P(posU[0], surface, H), P(posU[1], surface, H), P(posU[1], surface + t - 3, H), P(posU[0], surface + t - 3, H)], [0, 0, 1], asV);
    };
    const postsX = [[-xi, -xi + pp], [xi - pp, xi], ...xsMid.map((x) => [x, x + pp])];
    const postsY = [[-yi, -yi + pp], [yi - pp, yi], ...ysMid.map((y) => [y, y + pp])];
    for (const s2 of [1, -1]) { wall('x', [-xi, xi], s2, postsX); wall('y', [-yi, yi], s2, postsY); }
    const over = t - 3 + 20;                                       // over the top + 20 mm spare
    let m2;
    if (liner === 'bin') {
      sheetPage('EPDM liner (base)', [[-xi, -yi, zb], [xi, -yi, zb], [xi, yi, zb], [-xi, yi, zb]], [0, 0, 1], [1, 0, 0]);
      const vL = 2 * xi + 2 * (H - zb + over), vB = 2 * yi + 2 * (H - zb + over);
      m2 = (vL * vB) / 1e6;
      for (let x = -xi + 100; x < xi - 50; x += 200) for (let y = -yi + 100; y < yi - 50; y += 200) b.hole({ pos: [x, y, zb + te], dir: [0, 0, -1], d: 10, L: te + 28, label: 'drainage hole Ø10 in the EPDM bottom (between the slats)' });
      b.infoLine('Liner', `EPDM 1.14 mm in 1 piece ${Math.round(vL)} × ${Math.round(vB)} mm: base + walls, corners folded (do not cut), ${Math.round(over)} mm over the top of the wall; holes Ø10 in the base`);
    } else {
      const outline = 4 * xi + 4 * yi + 150;                         // 150 mm overlap at one corner
      m2 = (outline * (H - zb + over + 100)) / 1e6;                  // + 100 mm folded inwards at the bottom
      b.infoLine('Liner', `EPDM 1.14 mm from 1 strip ${Math.round(outline)} × ${Math.round(H - zb + over + 100)} mm round the walls (overlap 150 mm at a corner), open bottom`);
    }
    b.article('epdm', Math.ceil(m2 * 10) / 10, 'planter liner, 1 piece to size');
    // pappspik (galvanised clout nail) every 150 mm on the top of the wall, under the capping board; without a capping board on the inside
    // 25 mm below the upper edge (cut the liner off neatly there)
    const outlineB = 4 * xi + 4 * yi, nSp = Math.ceil(outlineB / 150);
    for (const s2 of [1, -1]) {
      for (const x of [-xi + 75, 0, xi - 75]) b.hole(p.coverEdge ? { pos: [x, s2 * (yi + t / 2), H + te], dir: [0, 0, -1], d: 3, L: 20, label: 'roofing nail (pappspik) 2.8 × 20 every 150 mm (EPDM on the wall, under the capping rim)' } : { pos: [x, s2 * (yi - te), H - 25], dir: [0, s2, 0], d: 3, L: 20, label: 'roofing nail (pappspik) 2.8 × 20 every 150 mm (EPDM inside, 25 under the rim)' });
      for (const y of [-yi + 75, yi - 75]) b.hole(p.coverEdge ? { pos: [s2 * (xi + t / 2), y, H + te], dir: [0, 0, -1], d: 3, L: 20, label: 'roofing nail (pappspik) 2.8 × 20 every 150 mm (EPDM on the wall, under the capping rim)' } : { pos: [s2 * (xi - te), y, H - 25], dir: [s2, 0, 0], d: 3, L: 20, label: 'roofing nail (pappspik) 2.8 × 20 every 150 mm (EPDM inside, 25 under the rim)' });
    }
    b.article('roofingNail', 1, `± ${nSp} roofing nails every 150 mm (fix the EPDM)`);
  }
  return { liner };
}

/** Soil pressure on the side boards, sizes, info and steps. */
function strengthAndInfo(p, b, k) {
  const { B, H, L, hb, nShort, nLong, pp, t, liner, w, xi, xsMid, yi, z0 } = k;
  const field = Math.max(...[-xi + pp, ...xsMid.flatMap((x) => [x, x + pp]), xi - pp].sort((a, c) => a - c).map((x, i, a) => (i ? x - a[i - 1] : 0)));
  const pLower = 0.5 * 1800 * 9.81 * (hb / 1000) / 1e6; // N/mm² (active soil pressure, wet soil)
  b.bending({ name: 'Bottom side board (soil pressure)', L: field + pp, t, w, n: 1, P: 0.625 * pLower * w * (field + pp), duration: 'long' });

  const liter = Math.round(((2 * xi) * (2 * yi) * hb) / 1e6);
  b.infoLine('Outside dimension (L × W × H)', p.coverEdge ? `${L + 40} × ${B + 40} × ${H + 28} mm (incl. capping rim)` : `${L} × ${B} × ${H} mm`);
  b.infoLine('Volume', `± ${liter} litres of soil (${(liter / 50).toFixed(0)} bags of 50 l)`);
  if (liner === 'none') b.message('info', 'Tip: choose an EPDM liner: the wood stays drier and lasts much longer.');
  if (p.raised && pp < 70) b.message('warning', 'Raised planter with 45×45 legs: with wet soil it gets heavy – 70×70 or 95×95 is sturdier.');

  // ---- sizes ----
  b.size('front', [-L / 2, 0, H], [L / 2, 0, H], 'h', 'upper', 0);
  b.size('front', [-L / 2, 0, 0], [-L / 2, 0, H], 'v', 'left', 0);
  if (p.raised) b.size('front', [-L / 2, 0, z0], [-L / 2, 0, H], 'v', 'left', 1);
  b.size('side', [0, -B / 2, H], [0, B / 2, H], 'h', 'upper', 0);
  b.size('upper', [-L / 2, -B / 2, 0], [-L / 2, B / 2, 0], 'v', 'left', 0);

  b.step('Cut the side boards and posts to length. Short side boards are 2 × board thickness shorter than the width.');
  b.step('For each short side screw the boards to two corner posts, from inside through the posts (2 screws per board per post).');
  b.step('Stand the two short sides up and screw the long side boards to them, also from inside. Check for square with the diagonals.');
  if (nLong || nShort) b.step('Screw the intermediate posts to the inside of the long (and wide) sides.');
  if (p.raised) b.step('Screw the bottom rails on the inside against the bottom board, lay the bottom slats on them with a 10 mm gap and screw them on.');
  b.step('Glue and screw a corner trim 28 × 45 on the short side at every corner, flush with the long wall: it covers the end grain of the long boards. From inside through the corner post (with posts 95 × 95 from outside, countersunk and filled).');
  if (liner !== 'none') b.step(liner === 'bin'
    ? 'Liner: lay the EPDM in one piece in the planter, push it into the corners and fold the surplus at each corner flat against the short wall as a triangle (do not cut). Fold the excess length over the top of the wall and fix it there with roofing nails every 150 mm. Punch holes Ø10 in the bottom between the slats.'
    : 'Liner: lay the EPDM strip round against the walls (150 mm overlap at a corner, folded 100 mm inwards at the bottom), fold the excess length over the top of the wall and fix it with roofing nails every 150 mm.');
  if (p.coverEdge) b.step('Glue and screw a corner block beside every post, flush with the top of the wall. Cut the capping rim with mitre angles of 45° (test corner first), and screw it on from below via the blocks, with 20 mm overhang beyond walls and corner trims. Round over the edges.');
  if (!p.raised) b.step('Set the planter on a level surface; against voles, mesh under the planter if needed.');
}
