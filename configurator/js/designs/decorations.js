// Seasonal and decorative: picture frame, Christmas tree, advent candle holder, nativity stable, midsummer pole.
import { parseSize } from '../core/catalogue.js';
import { finishParameter, number, sizeChoice } from '../blocks/parameters.js';
import { inside, norm } from '../core/geo.js';
import { equalBoards, ripSize } from '../blocks/distribute.js';
import { halfLap } from '../blocks/halfLap.js';
import { knee } from '../blocks/brace.js';

export const pictureFrame = { // #57
  id: 'pictureFrame', name: 'Picture / mirror frame', sv: 'Tavelram', category: 'Seasonal & decoration', outside: false,
  description: 'Frame with 45° mitred corners. Rebate on the back made with the router for glass/mirror and backing board.',
  parameters: [
    { id: 'insideB', label: 'Inside width', group: 'Dimensions', type: 'number', unit: 'mm', min: 100, max: 900, step: 5, defaultValue: 300, hint: 'sight size photo/mirror' },
    { id: 'insideH', label: 'Inside height', group: 'Dimensions', type: 'number', unit: 'mm', min: 100, max: 1500, step: 5, defaultValue: 400 },
    { id: 'list', label: 'Frame', group: 'Material', type: 'choice', defaultValue: '21x43', options: ['15x27', '15x69', '21x43', '21x69'].map((m) => ({ value: m, label: m.replace('x', ' × ') + ' mm' })) },
    finishParameter('furnitureOil'),
  ],
  groups: () => ['planed'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const { t, w } = parseSize(p.list);
    const B = p.insideB, H = p.insideH;
    const Bo = B + 2 * w, Ho = H + 2 * w;
    // the frame stands upright in the XZ plane, thickness along Y
    const piece = (name, pts, as, L) => b.part({ name, section: p.list, poly: pts.map(([x, z]) => [x, 0, z]), n: [0, 1, 0], as, length: L, angleA: 45, angleB: 45, remark: 'mitre 45° (trapezium)' });
    piece('Bottom rail', [[-Bo / 2, 0], [Bo / 2, 0], [B / 2, w], [-B / 2, w]], [1, 0, 0], Bo);
    piece('Top rail', [[-B / 2, Ho - w], [B / 2, Ho - w], [Bo / 2, Ho], [-Bo / 2, Ho]], [1, 0, 0], Bo);
    piece('Side batten', [[-Bo / 2, 0], [-B / 2, w], [-B / 2, Ho - w], [-Bo / 2, Ho]], [0, 0, 1], Ho);
    piece('Side batten', [[Bo / 2, 0], [Bo / 2, Ho], [B / 2, Ho - w], [B / 2, w]], [0, 0, 1], Ho);
    for (const [sx, sz] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) b.glueSeamLine([sx * B / 2, 0, sz ? Ho - w : w], [sx * Bo / 2, 0, sz ? Ho : 0]);   // mitres
    b.glue(4);
    b.article('pictureHanger', 1, 'on the side battens, a quarter of the height below the top');
    b.article('panelPin', 1, 'hold the backing board in the rebate');
    b.message('info', `Rout an 8 × ${Math.min(10, t - 6)} mm rebate on the back (router, rebate bit). Have the glass/mirror and backing board (e.g. plywood 4 mm) cut to ${B + 16} × ${H + 16} mm.`);
    b.size('front', [-Bo / 2, 0, Ho], [Bo / 2, 0, Ho], 'h', 'upper', 0);
    b.size('front', [-B / 2, 0, 0], [B / 2, 0, 0], 'h', 'lower', 0);
    b.size('front', [-Bo / 2, 0, 0], [-Bo / 2, 0, Ho], 'v', 'left', 0);
    b.infoLine('Outside dimension', `${Bo} × ${Ho} mm, sight size ${B} × ${H} mm`);
    b.step('Cut the mitres on the mitre saw (45°) – cut a test corner first and check with a square.');
    b.step('Rout the rebate on the back (before gluing, over the whole length).');
    b.step('Glue the corners and clamp with a strap clamp; secure the corners further with V-nails or a spline (saw kerf + veneer strip).');
    b.step('Sand, finish, fit glass/mirror and backing board (fix with panel pins). Screw the D-rings on the side battens and stretch the wire between them.');
  },
};

export const christmasTree = { // #91
  id: 'christmasTree', name: 'Wooden Christmas tree', sv: 'Julgran i trä', category: 'Seasonal & decoration', outside: false,
  description: 'Scandinavian wooden Christmas tree: slats of decreasing length on a centre post, turned alternately, on a cross base.',
  parameters: [
    { id: 'height', label: 'Height', group: 'Dimensions', type: 'number', unit: 'mm', min: 600, max: 2000, step: 10, defaultValue: 1500 },
    { id: 'width', label: 'Bottom slat width', group: 'Dimensions', type: 'number', unit: 'mm', min: 300, max: 1000, step: 10, defaultValue: 700 },
    { id: 'laths', label: 'Number of slats', group: 'Dimensions', type: 'number', min: 4, max: 20, step: 1, defaultValue: 10 },
    finishParameter('none'),
  ],
  groups: () => ['structural', 'planed'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const H = p.height, Bmax = p.width, n = p.laths;
    const foot = '45x45', post = '45x45', lath = '21x43';
    const Lv = Math.max(400, Bmax * 0.6);
    b.begin('Cross base', 'two pieces halved over each other and glued');
    const lower = b.block({ name: 'Base with the notch on top', visible: 'upper', section: foot, min: [-Lv / 2, -22.5, 0], max: [Lv / 2, 22.5, 45] });
    const upper = b.block({ name: 'Base with the notch below', visible: 'upper', section: foot, min: [-22.5, -Lv / 2, 0], max: [22.5, Lv / 2, 45] });
    halfLap(b, lower, upper, [0, 0, 0]);
    b.end();
    b.block({ name: 'Centre post', section: post, min: [-22.5, -22.5, 45], max: [22.5, 22.5, H] });
    b.screw({ pos: [0, 0, 0], dir: [0, 0, 1], through: 45, receive: 200, insertion: 60, type: 'structuralScrew6', label: 'foot–post (from below)' });
    // four small braces (45°) from the pole to the feet – no brackets
    const rS = Math.min(160, Lv / 2 - 22.5 - 40);
    for (const d of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]]) {
      const n = d[0] ? [0, 1, 0] : [1, 0, 0];
      knee(b, { name: 'Base brace', size: '21x43', corner: [d[0] * 22.5 - n[0] * 10.5, d[1] * 22.5 - n[1] * 10.5, 45], post: [0, 0, 1], beam: d, r: rS, n,
        fastening: { a: 30, k: 25, post: { type: 'woodScrew', receive: 45, insertion: 30, label: 'small brace–post' }, beam: { type: 'woodScrew', receive: 45, insertion: 30, label: 'small brace–foot' } } });
    }
    const z0 = 250, z1 = H - 80;
    if ((z1 - z0) / Math.max(1, n - 1) < 50) { b.message('error', `Too many slats for this height (min. 50 mm between the slats): max. ${Math.floor((z1 - z0) / 50) + 1}.`); b.abort(); return; }
    const surfaces = [[0, -1], [1, 0], [0, 1], [-1, 0]];     // lath against the front, right, rear, left of the pole
    for (let i = 0; i < n; i++) {
      const z = z0 + (i * (z1 - z0)) / Math.max(1, n - 1);
      const L = Math.max(150, Bmax * (1 - (i / Math.max(1, n - 1)) * 0.75));
      const [fx, fy] = surfaces[i % 4];
      if (fy !== 0) {
        const y0 = fy < 0 ? -22.5 - 21 : 22.5;
        b.block({ name: 'Slat', section: lath, min: [-L / 2, y0, z - 21.5], max: [L / 2, y0 + 21, z + 21.5] });
        for (const e of [-1, 1]) b.screw({ fromRear: true, pos: [e * 10, fy < 0 ? y0 : y0 + 21, z + e * 9], dir: [0, -fy, 0], through: 21, receive: 45, type: 'woodScrew', label: 'slat–post' });
      } else {
        const x0 = fx < 0 ? -22.5 - 21 : 22.5;
        b.block({ name: 'Slat', section: lath, min: [x0, -L / 2, z - 21.5], max: [x0 + 21, L / 2, z + 21.5] });
        for (const e of [-1, 1]) b.screw({ fromRear: true, pos: [fx < 0 ? x0 : x0 + 21, e * 10, z + e * 9], dir: [-fx, 0, 0], through: 21, receive: 45, type: 'woodScrew', label: 'slat–post' });
      }
    }
    b.message('info', 'Tip: cut the slats slightly shorter than calculated if you want a slimmer tree; the slat lengths are in the parts list.');
    b.size('front', [-Bmax / 2, 0, z0], [Bmax / 2, 0, z0], 'h', 'lower', 0);
    b.size('front', [-Bmax / 2, 0, 0], [-Bmax / 2, 0, H], 'v', 'left', 0);
    b.infoLine('Size', `${Bmax} wide × ${H} high`);
    b.step('Cut the base (2 parts), the centre post and the slats (each slat shorter, see parts list).');
    b.step('Make the cross base: saw a notch halfway in both pieces, 45 mm wide and half the height deep, and glue them over each other. Set the post on it (screw from below) and screw the 4 small braces (45°) between post and base arms.');
    b.step('Screw the slats alternately (front, right, back, left) onto the post with two screws each, so they cannot turn, from large to small.');
  },
};

// ===================================================================== advent candle holder
export const adventCandlestick = { // #92
  id: 'adventCandlestick', name: 'Advent candle holder', sv: 'Adventsljusstake', category: 'Seasonal & decoration', outside: false,
  description: 'Wooden block for four Advent candles in metal candle cups. Simple, Scandinavian.',
  parameters: [number('length', 'Length', 300, 700, 450), sizeChoice('block', 'Block', '45x95', ['45x95', '45x145', '70x70']), finishParameter('furnitureOil')],
  groups: () => ['structural'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const L = p.length, { t, w } = parseSize(p.block);
    b.block({ name: 'Block', section: p.block, min: [-L / 2, -w / 2, 0], max: [L / 2, w / 2, t], remark: 'round the edges, 4 holes Ø 40 × 15 for the candle cups' });
    const r = 24;
    for (let i = 0; i < 4; i++) {
      const x = -L / 2 + L / 8 + (i * L) / 4;
      const pts = Array.from({ length: 10 }, (_, k) => [x + r * Math.cos((k * Math.PI) / 5), r * Math.sin((k * Math.PI) / 5), t]);
      b.cladding({ name: 'Candle', poly: pts, n: [0, 0, 1], as: [1, 0, 0], t: 150 - i * 0, colour: '#f4efe6' });
      b.hardware({ id: 'candleCup', pos: [x, 0, t - 1], n: [0, 0, 1], as: [1, 0, 0], size: [52, 52, 2], colour: '#8a8a8a', label: 'candle cup', explanation: 'metal cup, candles never stand directly on the wood' });
    }
    for (let i = 0; i < 4; i++) b.hole({ pos: [-L / 2 + L / 8 + (i * L) / 4, 0, t], dir: [0, 0, -1], d: 40, L: 15, label: 'cup' });
    b.message('warning', 'Fire safety: always use metal candle cups, never leave candles burning unattended, place the block on a non-flammable coaster.');
    b.size('front', [-L / 2, 0, 0], [L / 2, 0, 0], 'h', 'lower', 0);
    b.infoLine('Outside dimension', `${L} × ${w} × ${t} mm`);
    b.step('Cut the block, round over all edges and sand fine (K240).');
    b.step('Drill 4 holes Ø40 × 15 mm (Forstner bit) for the candle cups.');
    b.step('Finish with oil or white stain, fit the candle cups and candles.');
  },
};

// ===================================================================== nativity stable
export const nativity = { // #90
  id: 'nativity', name: 'Nativity stable', sv: 'Julkrubba', category: 'Seasonal & decoration', outside: false,
  description: 'Open stable with a gable roof for Christmas figures: bottom, back wall with pointed gable, two front posts and roof boards.',
  parameters: [number('width', 'Width', 300, 800, 500), number('depth', 'Depth', 200, 400, 250), finishParameter('none')],
  groups: () => ['planed'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const W = p.width, D = p.depth, X = W / 2, he = Math.round(W * 0.55), hn = he + Math.round(W * 0.3);   // eaves and ridge height
    const tb = 15, a = Math.atan2(hn - he, X), ca = Math.cos(a), sa = Math.sin(a);
    for (const [y0, y1] of equalBoards(-D / 2, D / 2, 95, 0)) { const bd = b.block({ name: 'Bottom', section: '15x95', min: [-X - 20, y0, 0], max: [X + 20, y1, tb], rip: ripSize(y1 - y0, 95), ripCuts: 1, remark: 'glue boards into a panel' }); bd.glued = true; }
    // rear wall: vertical boards, top follows the roof
    const yA = D / 2 - tb, zr = (x) => he + (hn - he) * (1 - Math.abs(x) / X);
    for (const [x0, x1] of equalBoards(-X, X, 95, 2)) {
      const pts = [[x0, yA, tb], [x1, yA, tb], [x1, yA, zr(x1)], ...(x0 < 0 && x1 > 0 ? [[0, yA, hn]] : []), [x0, yA, zr(x0)]];
      b.part({ name: 'Back panel board', section: '15x95', poly: pts, n: [0, 1, 0], as: [0, 0, 1], length: Math.max(zr(x0), zr(x1), x0 < 0 && x1 > 0 ? hn : 0) - tb, angleB: +(a * 180 / Math.PI).toFixed(0), rip: ripSize(x1 - x0, 95), ripCuts: 1 });
      b.screw({ pos: [(x0 + x1) / 2, D / 2 - 7.5, 0], dir: [0, 0, 1], through: tb, receive: 60, insertion: 12, type: 'woodScrew', label: 'bottom–back panel (from below)' });
    }
    // front posts and rafters of the front gable
    for (const s of [1, -1]) {
      const x0 = s > 0 ? X - 21 : -X;
      const h = 30 / ca;
      b.block({ name: 'Post', section: '21x43', min: [x0, -D / 2, tb], max: [x0 + 21, -D / 2 + 43, he - h] });
      b.screw({ pos: [x0 + 10.5, -D / 2 + 21.5, 0], dir: [0, 0, 1], through: tb, receive: 100, insertion: 25, type: 'woodScrew', label: 'bottom–post (+ glue)' });
      const xr = s > 0 ? X : -X, xr2 = 0;
      b.part({ name: 'Front rafter', section: '21x43', poly: [[xr, -D / 2, he - h], [xr2, -D / 2, hn - h], [xr2, -D / 2, hn], [xr, -D / 2, he]], n: [0, 1, 0], as: norm([-s * X, 0, hn - he]), length: X / ca, angleA: +(a * 180 / Math.PI).toFixed(0), angleB: +(90 - a * 180 / Math.PI).toFixed(0), rip: 30, remark: 'ripped to 30, bottom rests on the post' });
      { const xs = s * (X - 10.5), ztop = he + 10.5 * Math.tan(a);   // rafter on the post
        b.screw({ pos: [xs, -D / 2 + 10.5, ztop], dir: [0, 0, -1], through: h + 10.5 * Math.tan(a), receive: he - h - tb, insertion: 20, type: 'woodScrew', label: 'rafter–post (+ glue, under the roof)' }); }
    }
    // roof: per side boards along the depth, in the roof plane
    for (const s of [1, -1]) {
      const d = [s * ca, 0, -sa], nrm = [s * sa, 0, ca];
      const Ls = X / ca + 30, R = [0, 0, hn];
      // ridge closed: the right half runs over the left one, the left stops below it (no V-groove)
      const s2a = Math.sin(2 * a), uStart = s > 0 ? -tb / s2a : (tb * Math.cos(2 * a)) / s2a;
      for (const [s0, s1] of equalBoards(uStart, Ls, 95, 0)) {
        const Q = (u, y) => [R[0] + u * d[0], y, R[2] + u * d[2]];
        b.part({ name: 'Roof board', section: '15x95', poly: [Q(s0, -D / 2 - 20), Q(s1, -D / 2 - 20), Q(s1, D / 2 + 10), Q(s0, D / 2 + 10)], n: nrm, as: [0, 1, 0], length: D + 30, rip: ripSize(s1 - s0, 95), ripCuts: 1 });
        // on the front rafter and on the rear wall: 2 small screws per board per support
        const lo = s0 + 10, hi = Math.min(s1 - 10, Ls - 30 - 8);   // not in the overhang past the gable
        // two screws that land in the same part below (the rear wall consists of loose boards)
        const lower = (u, y) => { const q = Q(u, y); return b.parts.find((e) => e.name !== 'Roof board' && inside(e, [q[0] - nrm[0] * 5, y, q[2] - nrm[2] * 5], -3) && inside(e, [q[0] - nrm[0] * 14, y, q[2] - nrm[2] * 14], -3)); };
        const pair = (y) => {
          const us = []; for (let u = lo; u <= hi + 0.01; u += 2) us.push(u);
          for (const a of us) for (const c of us) if (c - a >= 16 && lower(a, y) && lower(a, y) === lower(c, y)) return [a, c];
          const one = us.find((u) => lower(u, y)); return one !== undefined ? [one] : [];
        };
        for (const y of [-D / 2 + 10.5, yA + 7.5]) for (const u of pair(y)) {
          const q = Q(u, y); b.screw({ pos: [q[0] + nrm[0] * tb, y, q[2] + nrm[2] * tb], dir: [-nrm[0], 0, -nrm[2]], through: tb, receive: 30, insertion: 15, type: 'woodScrew', label: y < 0 ? 'roof board–rafter' : 'roof board–back panel' });
        }
      }
    }
    b.glue(10);
    b.message('info', 'Glue and small screws 4×30 (pre-drill 2.5 mm); the stable is decorative. Sprinkle some straw or moss on the bottom.');
    b.size('front', [-X - 20, 0, 0], [X + 20, 0, 0], 'h', 'lower', 0);
    b.size('front', [-X - 20, 0, 0], [-X - 20, 0, hn], 'v', 'left', 0);
    b.infoLine('Outside dimension', `${W + 40} × ${D + 30} × ${hn + 20} mm`);
    b.step('Cut bottom, back wall and roof boards, posts and trusses. Cut the top of the back wall boards to the roof pitch.');
    b.step('Glue and nail the back wall onto the bottom, set the posts and the front trusses.');
    b.step('Lay the roof boards; let them overhang 20 mm at the front. Finish with stain if you like, or leave the wood rough.');
  },
};

// ===================================================================== midsummer pole
export const midsummerPole = { // #93
  id: 'midsummerPole', name: 'Midsummer pole (maypole)', sv: 'Midsommarstång', category: 'Seasonal & decoration', outside: true,
  description: 'Upright pole with cross beam and two rings, to be covered with birch branches and flowers. Bottom 60 cm in the ground or in a ground socket.',
  parameters: [number('height', 'Height above the ground', 2500, 4500, 3200), number('crossBeam', 'Cross beam length', 1000, 2000, 1400), finishParameter('none')],
  groups: () => ['pressureTreated'],
  fixMat: () => 'hotDipGalvanised',
  build(p, b) {
    const H = p.height, Lb = p.crossBeam, zd = H - 700;
    // above 3.08 m a post 95 × 95 (not sold as graded timber) sways more than H/100: two boards 45 × 145 C24 glued flat together
    const glued = H > 3080, hx = glued ? 72.5 : 47.5, hy = glued ? 45 : 47.5;
    if (!glued) b.block({ name: 'Post', section: '95x95', min: [-hx, -hy, -600], max: [hx, hy, H], remark: 'cut the top at an angle (pyramid), bottom 600 in the ground' });
    else {
      b.begin('Post', 'two boards glued and screwed together');
      for (const y of [-45, 0]) b.block({ name: 'Post board', section: '45x145', glued: true, min: [-hx, y, -600], max: [hx, y + 45, H], remark: 'C24; cut the top at an angle (pyramid), bottom 600 in the ground' });
      const n = Math.ceil((H + 400) / 400);
      for (let i = 0; i <= n; i++) for (const s of [1, -1]) b.screw({ pos: [s * 42, 45, -500 + (i * (H + 400)) / n], dir: [0, -1, 0], through: 45, receive: 45, insertion: 35, type: 'structuralScrew5', label: 'post board–post board (+ glue)' });
      b.glueSeamLine([0, 0, -600], [0, 0, H]);
      b.glue(4);
      b.end();
    }
    b.block({ name: 'Cross beam', section: '45x95', chamfer: { direction: [0, 0, -1], size: 30 },  min: [-Lb / 2, -hy - 45, zd], max: [Lb / 2, -hy, zd + 95], remark: 'round the ends' });
    b.bolt({ pos: [0, -hy - 45, zd + 30], dir: [0, 1, 0], clamp: 45 + 2 * hy, d: 10, label: 'cross beam–post' });
    b.bolt({ pos: [0, -hy - 45, zd + 70], dir: [0, 1, 0], clamp: 45 + 2 * hy, d: 10, label: 'cross beam–post' });
    // two rings (green: wire + branches) at the ends
    const R = 330, r = 270, N = 16;
    for (const s of [1, -1]) {
      const xc = s * (Lb / 2 - 60), zc = zd - R;
      for (let i = 0; i < N; i++) {
        const t0 = Math.PI / 2 + (i * 2 * Math.PI) / N, t1 = t0 + (2 * Math.PI) / N;
        const P = (rr, t) => [xc + rr * Math.cos(t), -hy - 45 - 30, zc + rr * Math.sin(t)];
        b.cladding({ name: 'Ring (green)', poly: [P(r, t0), P(R, t0), P(R, t1), P(r, t1)], n: [0, 1, 0], as: [1, 0, 0], t: 30, colour: '#4f7d3a' });
      }
    }
    b.article('ringBar6', 2, 'bent to two rings of Ø 600, the ends overlap 100 mm and are tied with wire');
    b.article('sisalRope', 3, 'to hang each ring at two points on the cross beam');
    b.bending({ name: 'Post (wind on greenery, 15 kg sideways at the top)', L: H, t: 2 * hy, w: 2 * hx, n: 1, P: 150, kind: 'cantilever' });
    b.message('info', 'Bury the pole 60 cm (with gravel) or in a ground socket (post base).');
    b.size('front', [-Lb / 2, 0, zd + 95], [Lb / 2, 0, zd + 95], 'h', 'upper', 0);
    b.size('front', [-Lb / 2, 0, 0], [-Lb / 2, 0, H], 'v', 'left', 0);
    b.infoLine('Post', `${glued ? '2 × 45 × 145 glued' : '95 × 95'}, ${H + 600} mm (of which 600 in the ground)`);
    if (glued) b.step('Glue the two boards of the pole flat together (waterproof glue) and screw them from the back, two screws every 40 cm.');
    b.step('Cut pole and cross beam; cut the top of the pole as a pyramid.');
    b.step('Bolt the cross beam at 70 cm below the top (2 carriage bolts M10).');
    b.step('Bend the two steel bars into rings of Ø ± 600 round a bucket or a drum, overlap the ends by 100 mm and tie them with wire.');
    b.step('Cover the pole, cross beam and rings with birch branches and flowers (on Midsummer Eve). Tie each ring under an end of the cross beam with rope at two points, and raise the pole together.');
  },
};

export const designs = [pictureFrame, christmasTree, adventCandlestick, nativity, midsummerPole];
