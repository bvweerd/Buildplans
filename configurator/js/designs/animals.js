// For animals in the garden: nest box and insect hotel.
import { roofCovering, roofBoarding, dripEdge } from '../blocks/roof.js';
import { rad } from '../core/geo.js';
import { bevelledSurface } from '../blocks/basis.js';
import { WOOD_OUTSIDE_PANEL, finishParameter, fixMatParameter, number, speciesParameter } from '../blocks/parameters.js';

// ===================================================================== nest box
export const nestBox = { // #33
  id: 'nestBox', name: 'Nest box / birdhouse', sv: 'Fågelholk', category: 'Animals', outside: true,
  description: 'Nest box with angled roof for tits, made of untreated boards. Hole according to bird species.',
  parameters: [
    { id: 'kind', label: 'Bird', group: 'Dimensions', type: 'choice', defaultValue: 'greatTit', options: [{ value: 'blames', label: 'Blue tit (hole ø28)' }, { value: 'greatTit', label: 'Great tit (hole ø32)' }, { value: 'sparrow', label: 'House sparrow / starling (hole ø45)' }] },
    { id: 'roofPitch', label: 'Roof pitch', group: 'Dimensions', type: 'number', unit: '°', min: 8, max: 25, step: 1, defaultValue: 15 },
    finishParameter('none'),
  ],
  groups: () => ['panel', 'structural'],
  fixMat: () => 'stainless_a2',
  build(p, b) {
    const t = 22, w = 145, board = '22x145';
    const hole = p.kind === 'blames' ? 28 : p.kind === 'greatTit' ? 32 : 45;
    const D = p.kind === 'sparrow' ? 140 : 120;               // inside depth
    const Bi = w - 2 * t;                                     // inside width 101
    const hf = p.kind === 'sparrow' ? 310 : 285;               // height of the front (top): the hole at least 170 above the floor, out of reach of a cat's paw
    const a = rad(p.roofPitch), tan = Math.tan(a), ct = Math.cos(a), st = Math.sin(a);
    const yF = -D / 2 - t, yB = D / 2 + t;
    // underside of the roof: rests on the top of the front and rises to the rear
    const r = (y) => hf + (y - yF) * tan;
    // front and rear over the full width; top bevelled so the roof closes
    b.part({ name: 'Front', section: board, poly: [[-w / 2, yF, 0], [w / 2, yF, 0], [w / 2, yF, hf], [-w / 2, yF, hf]], n: [0, 1, 0], as: [0, 0, 1], length: hf, remark: `entrance hole ø${hole} at ${hf - 70} mm (centre); roughen the inside below the hole` });
    b.part({ name: 'Rear side', section: board, poly: [[-w / 2, D / 2, 0], [w / 2, D / 2, 0], [w / 2, D / 2, r(D / 2)], [-w / 2, D / 2, r(D / 2)]], n: [0, 1, 0], as: [0, 0, 1], length: r(D / 2), remark: 'top angled under the roof pitch' });
    for (const s of [1, -1]) {
      const x0 = s > 0 ? Bi / 2 : -Bi / 2 - t, g = s > 0 ? 0 : 1;              // the side that opens has 1 mm of play all round
      const poly = [[x0, -D / 2 + g, 0], [x0, D / 2 - g, 0], [x0, D / 2 - g, r(D / 2 - g) - 2 * g], [x0, -D / 2 + g, r(-D / 2 + g) - 2 * g]];
      b.part({ name: s > 0 ? 'Side' : 'Side (opens, cleaning)', section: board, poly, n: [1, 0, 0], as: [0, 0, 1], length: r(D / 2), angleA: p.roofPitch, angleB: 0, remark: s > 0 ? 'top angled under the roof pitch' : 'pivots on 2 nails at the top, at the bottom two locking screws front and back', rip: D - 2 * g, ripCuts: 1 });
      // two locking screws at the bottom of the hinged side (rule: two per crossing), one hinge nail at the top to pivot on
      for (const [y, d] of [[yF, 1], [yB, -1]]) for (const z of s > 0 ? [40, r(-D / 2) - 40] : [40, 75, r(-D / 2) - 40]) {
        // hinged side: pivots at the top, at the bottom a locking screw you take out to open it
        const label = s > 0 ? 'front/back–side' : z < 100 ? 'locking screw (turn it out to open the side)' : 'hinge nail (side opens)';
        b.screw({ pos: [s * (Bi / 2 + t / 2), y, z], dir: [0, d, 0], through: t, receive: D, insertion: 20, type: 'woodScrew', label });
      }
    }
    b.block({ name: 'Bottom', section: board, min: [-Bi / 2, -D / 2, 5], max: [Bi / 2, D / 2, 5 + t], remark: '5 mm higher (drip edge), 4 drainage holes ø6', rip: Bi, ripCuts: 1 });
    b.screw({ pair: true, pos: [Bi / 2 + t, 0, 5 + t / 2], dir: [-1, 0, 0], through: t, receive: Bi, insertion: 20, type: 'woodScrew', label: 'side–bottom' });
    for (const y of [yF, yB]) b.screw({ pair: true, pos: [0, y, 5 + t / 2], dir: [0, y < 0 ? 1 : -1, 0], through: t, receive: D, insertion: 20, type: 'woodScrew', label: 'front/back–bottom' });
    // roof: two boards 22×95 side by side (30 mm side overhang), 60 mm overhang in front, with a strip of roofing felt
    const ya = yF - 60, ye = D / 2 + t;
    const d = [0, ct, st], nrm = [0, -st, ct];
    const P0 = [0, ya, r(ya)], Ls = (ye - ya) / ct, xd = w / 2 + 30;
    const Q = bevelledSurface(P0, d, nrm);
    for (const [x0, x1] of [[-xd, 0], [0, xd]]) b.part({ name: 'Roof board', section: '22x95', poly: [Q(0, x0), Q(0, x1), Q(Ls, x1), Q(Ls, x0)], n: nrm, as: [0, ct, st], length: Ls, angleA: p.roofPitch, angleB: p.roofPitch, rip: xd < 94.99 ? xd : undefined, ripCuts: 1, remark: 'joint is covered with roofing felt' });
    roofCovering(b, Q, { kind: 'roofingFelt', s0: -5, s1: Ls, x0: -xd - 5, x1: xd + 5, h: t, n: nrm });
    // roofing felt folded 15 mm over the end grain all round (works as a drip edge)
    dripEdge(b, Q, { s0: -5, s1: Ls, x0: -xd - 5, x1: xd + 5, hTop: t + 2, flap: 17, edges: ['begin', 'end', 'left', 'right'], dir: d, article: false, label: 'Roofing felt (folded edge)' });
    for (const x of [-w / 2 + t / 2, -w / 4, w / 4, w / 2 - t / 2]) for (const y of [yF + t / 2, D / 2 + t / 2]) b.screw({ pos: Q((y - ya) / ct, x, t), dir: [0, st, -ct], through: t, receive: 40, insertion: 20, type: 'woodScrew', label: 'roof–front/back' });
    b.article('roofingFeltStrip', 1, 'over the roof, folded round the edges; a left-over piece is enough');
    b.article('roofingNail', 1, 'along the folded edge of the roofing felt');
    // entrance hole (visible in 3D) and hanging lath at the rear
    const zg = hf - 70;
    b.hole({ pos: [0, yF, zg], dir: [0, 1, 0], d: hole, L: t, label: `entrance hole Ø${hole} (hole saw)` });
    const zl0 = -100, zl1 = r(ye) + 100;
    b.block({ name: 'Hanging batten', section: '22x95', min: [-47.5, ye, zl0], max: [47.5, ye + t, zl1], remark: 'at the top and bottom a hole for a stainless screw or tree strap' });
    for (const z of [40, r(D / 2) - 40]) b.screw({ pos: [0, ye + t, z], dir: [0, -1, 0], through: t, receive: t, insertion: 18, type: 'woodScrew', label: 'hanging batten–back' });
    b.message('info', 'Hang the nest box at 2–4 m height, with the opening facing east/south-east, out of full sun and leaning slightly forward. No perch (helps predators). Clean it every autumn via the pivoting side. Do not impregnate or paint the inside.');
    b.size('side', [0, ya, 0], [0, ye + t, 0], 'h', 'lower', 0);
    b.size('front', [-xd, 0, 0], [xd, 0, 0], 'h', 'lower', 0);
    b.size('front', [-w / 2, 0, 0], [-w / 2, 0, hf], 'v', 'left', 0);
    b.size('front', [w / 2, 0, 0], [w / 2, 0, zg], 'v', 'right', 0);
    b.infoLine('Outside dimension (W × D × H)', `${2 * xd} × ${Math.round(ye + t - ya)} × ${Math.round(r(ye) + t * ct)} mm`);
    b.infoLine('Inside dimension', `${Bi} × ${D} mm (bottom), hole ø${hole} at ${zg} mm`);
    b.step('Cut front and back, sides (top angled), bottom and roof boards from untreated boards.');
    b.step(`Drill the entrance hole ø${hole} with a hole saw; roughen the inside below the hole so the young can climb out.`);
    b.step('Screw the front and back onto the fixed side and the bottom (5 mm higher, drainage holes). Fix the other side with 2 nails at the top so it can pivot; at the bottom front and back two locking screws, which you unscrew to clean the box.');
    b.step('Screw the roof boards on and lay a strip of roofing felt over them (cover the joint, fold it over and nail it down). Screw the hanging batten onto the back.');
  },
};

// ===================================================================== insect hotel
export const insectHotel = { // #34
  id: 'insectHotel', name: 'Insect hotel', sv: 'Insektshotell', category: 'Animals', outside: true,
  description: 'Box with compartments for bees and other insects, with an angled roof with a large overhang. Fill with hollow stems, drilled blocks and pine cones.',
  parameters: [
    { id: 'width', label: 'Width', group: 'Dimensions', type: 'number', unit: 'mm', min: 300, max: 800, step: 10, defaultValue: 450 },
    { id: 'height', label: 'Height (front)', group: 'Dimensions', type: 'number', unit: 'mm', min: 350, max: 1000, step: 10, defaultValue: 600 },
    { id: 'rows', label: 'Rows of compartments', group: 'Dimensions', type: 'number', min: 2, max: 6, step: 1, defaultValue: 3 },
    speciesParameter(WOOD_OUTSIDE_PANEL), fixMatParameter('hotDipGalvanised'),
    finishParameter('none'),
  ],
  groups: (p) => [...new Set([...WOOD_OUTSIDE_PANEL[p.material].groups, 'structural'])],
  build(p, b) {
    const W = p.width, Hf = p.height, t = 22, D = 145, pl = '22x145', rear = '22x95';
    const slope = rad(15), tg = Math.tan(slope), cs = Math.cos(slope), sn = Math.sin(slope);
    const yv = -D / 2, ya = D / 2;
    const zTop = (y) => Hf - (y - yv) * tg;                 // top of the side (sloping down to the rear)
    const Hb = zTop(ya);
    const zBase = 0;
    const R = p.rows, hr = (Hb - t - (R - 1) * t - 20) / R; // clear height per row (20 mm extra under the sloping side)
    if (hr < 90) { b.message('error', 'Too many rows for this height (min. 90 mm per bay).'); b.abort(); return; }
    // sides (trapezium)
    for (const s of [1, -1]) {
      const x0 = s > 0 ? W / 2 - t : -W / 2;
      b.part({ name: 'Side panel', section: pl, poly: [[x0, yv, 0], [x0, ya, 0], [x0, ya, Hb], [x0, yv, Hf]], n: [1, 0, 0], as: [0, 0, 1], length: Hf, angleB: 15, remark: 'top 15° angled' });
    }
    const xi = W / 2 - t;
    // bottom and shelves, back
    const zs = Array.from({ length: R }, (_, i) => zBase + i * (hr + t));
    for (const [i, z] of zs.entries()) {
      b.block({ name: i === 0 ? 'Bottom' : 'Intermediate bottom', section: pl, min: [-xi, yv, z], max: [xi, ya, z + t] });
      for (const s of [1, -1]) for (const y of [yv + 35, ya - 35]) b.screw({ pos: [s * W / 2, y, z + t / 2], dir: [-s, 0, 0], through: t, receive: W / 2, insertion: 30, type: 'deckScrew', label: 'side panel–bottom' });
      // vertical divider in every other row
      if (i % 2 === 1 || R === 2 && i === 0) {
        b.block({ name: 'Divider', section: pl, rip: D - 10, ripCuts: 1, min: [-t / 2, yv + 10, z + t], max: [t / 2, ya, z + t + hr] });
        if (i < R - 1) for (const dy of [-30, 30]) b.screw({ pos: [0, (yv + ya) / 2 + dy, z + t + hr + t], dir: [0, 0, -1], through: t, receive: hr, insertion: 30, type: 'deckScrew', label: 'intermediate bottom–divider' });
        else b.screw({ pos: [0, (yv + ya) / 2, z], dir: [0, 0, 1], through: t, receive: hr, insertion: 30, type: 'deckScrew', label: 'bottom–divider (from below)' });
      }
    }
    // back: vertical boards behind the sides
    const nA = Math.ceil((W + 3) / (95 + 3) - 1e-6), bA = (W - (nA - 1) * 3) / nA;
    for (let i = 0; i < nA; i++) {
      const x0 = -W / 2 + i * (bA + 3);
      b.block({ name: 'Back panel board', section: rear, rip: bA < 94.99 ? bA : undefined, ripCuts: 1, min: [x0, ya, 0], max: [x0 + bA, ya + t, zTop(ya + t)], remark: 'top 15° angled' });
      for (const z of zs) for (const xs of bA >= 50 ? [x0 + bA / 2 - 12, x0 + bA / 2 + 12] : [x0 + bA / 2]) b.screw({ pos: [xs, ya + t, z + t / 2], dir: [0, -1, 0], through: t, receive: 100, insertion: 25, type: 'deckScrew', label: 'back panel–bottom' });
    }
    // two battens hold the box clear of the wall, so the roof can drip off behind it; the wall screws go through back and batten
    for (const s of [-1, 1]) {
      const xc = s * (W / 2 - bA / 2 - 32), yb = ya + t;
      b.block({ name: 'Hanging batten', section: '45x45', min: [xc - 22.5, yb, 0], max: [xc + 22.5, yb + 45, zTop(yb + 45) - 1], remark: 'top 15° angled' });
      for (const z of zs) b.screw({ pos: [xc, yb + 45, z + t / 2], dir: [0, -1, 0], through: 45 + t, receive: D, insertion: 33, type: 'structuralScrew5', label: 'hanging batten–intermediate bottom' });
      b.hole({ pos: [xc, ya, zs[R - 1] + t + hr - 35], dir: [0, 1, 0], d: 7, L: t + 45, label: 'hole Ø7 for the wall screw, from inside the top bay' });
    }
    b.article('houseScrew6', 2, 'through the back and the battens into the wall or post: 6 × 120');
    // roof: boards in the sloping plane, 60 mm overhang in front and at the sides, 30 mm at the rear
    const ov = 60, yA = yv - ov * cs, yB = ya + t + 42;
    const d = [0, cs, -sn];                                  // along the slope (to the rear, down)
    const nrm = [0, sn, cs];                                 // normal upwards
    const P0 = [0, yA, zTop(yA)];
    const Ls = (yB - yA) / cs;
    const nD = Math.ceil((Ls + 3) / (145 + 3) - 1e-6), bD = (Ls - (nD - 1) * 3) / nD;
    const rows = Array.from({ length: nD }, (_, i) => ({ a0: i * (bD + 3), a1: i * (bD + 3) + bD, rip: bD < 144.99 ? bD : undefined }));
    roofBoarding(b, bevelledSurface(P0, d), { rows, x0: -W / 2 - ov, x1: W / 2 + ov, n: nrm, part: { name: 'Roof board', section: pl }, attach: (_, { a0: s0, a1: s1 }) => {
      // every roof board fixed: into the sides where it lies above them, otherwise into the back boards
      const y0p = P0[1] + s0 * d[1], y1p = P0[1] + s1 * d[1];
      const lo = Math.max(y0p, yv) + 12, hi = Math.min(y1p, ya) - 12;
      const atBoard = (y, x, label) => { const sm = (y - P0[1]) / d[1]; b.screw({ pos: [x, y + nrm[1] * t, P0[2] + sm * d[2] + nrm[2] * t], dir: [0, -nrm[1], -nrm[2]], through: t, receive: 100, insertion: 30, type: 'deckScrew', label }); };
      if (hi - lo >= 0) for (const sx of [1, -1]) for (const y of hi - lo >= 30 ? [lo + 5, hi - 5] : [(lo + hi) / 2]) atBoard(y, sx * (W / 2 - t / 2), 'roof board–side panel');
      else if (y1p > ya + 5) for (let k = 0; k < nA; k++) atBoard(ya + t / 2, -W / 2 + k * (bA + 3) + bA / 2, 'roof board–back panel');
    } });
    // roofing felt over the boards (the gaps leak otherwise), folded over all round as a drip edge
    { const Qh = bevelledSurface(P0, d, nrm);
      roofCovering(b, Qh, { kind: 'roofingFelt', s0: -5, s1: Ls + 5, x0: -W / 2 - ov - 5, x1: W / 2 + ov + 5, h: t, n: nrm });
      dripEdge(b, Qh, { s0: -5, s1: Ls + 5, x0: -W / 2 - ov - 5, x1: W / 2 + ov + 5, hTop: t + 2, flap: 17, edges: ['begin', 'end', 'left', 'right'], dir: d, article: false, label: 'Roofing felt (folded edge)' });
      b.article('roofingFeltStrip', 1, 'over the roof, folded round the edges; a left-over piece is enough');
      b.article('roofingNail', 1, 'along the folded edge of the roofing felt'); }
    b.message('info', 'Filling: hollow stems (bamboo, reed) of 10–20 cm, blocks of hardwood with holes Ø 3–9 mm (8–10 cm deep, do not drill through), pine cones and straw. Hang it at 1–2 m height, open side facing south/south-east, out of the wind.');
    b.size('front', [-W / 2 - ov, 0, Hf + 40], [W / 2 + ov, 0, Hf + 40], 'h', 'upper', 0);
    b.size('front', [-W / 2, 0, 0], [-W / 2, 0, Hf], 'v', 'left', 0);
    b.size('side', [0, yv, 0], [0, ya + t + 45, 0], 'h', 'lower', 0);
    b.infoLine('Outside dimension', `${W + 2 * ov} × ${Math.round(ya + t + 45 - yA)} × ${Math.round(Hf + 40)} mm`);
    b.infoLine('Bays', `${R} rows, ${Math.round(hr)} mm high, ${D} mm deep`);
    b.step('Cut side walls (top 15° angled), bottoms, dividers, back wall and roof boards.');
    b.step('Screw the bottoms between the side walls (from outside, pre-drill), then the dividers and the back wall. Screw the two hanging battens on behind it.');
    b.step('Screw the roof onto the side walls; round over the overhangs. Lay a piece of roofing felt over it, fold it round the ends and nail it down.');
    b.step('Hang the hotel on a wall or post with two long screws from inside the top bay, through the back wall and the battens. Then fill the compartments.');
  },
};

export const designs = [nestBox, insectHotel];
