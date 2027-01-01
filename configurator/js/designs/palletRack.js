// Open rack for storage boxes in the style of a pallet rack:
//  - side frames: two posts (front/rear) with a zigzag of braces on the outside; separate pairs of posts between the bays;
//  - per level a beam in front and at the rear, bolted to the outside of the posts, continuous over the full width;
//  - shelves: removable per bay, deck boards from front to rear screwed from below to two ledges that fall just behind the beams; the
//    top is fixed (from below through corner cleats against the beams);
//  - rear braces in a V (wide: W) over the rear beams against racking.
// Bay sizes follow from the chosen box (blocks/boxes.js).
import { parseSize } from '../core/catalogue.js';
import { axes, clearOfBolts, cornerCleat, distribution } from '../blocks/basis.js';
import { fits, lasting, MAXL } from '../blocks/beam.js';
import { finishParameter } from '../blocks/parameters.js';
import { boxParameters, boxBay, boxInfo } from '../blocks/boxes.js';

const HMAX = 2400, BMAX = MAXL;                // width: beams in one piece (longest standard length minus sawing loss)
const SY = 45;                                  // post thickness in the depth (beams and braces on it)
const TL = 45;                                  // beam thickness
const braceOf = (deck) => (deck.startsWith('22') ? '22x95' : '21x95');   // braces of the frames and the rear: baspanel with a baspanel deck
const FLOOR = 60;                               // lowest beam above the floor
const JOISTS = ['45x95', '45x120', '45x145'];

/** @type {import('../types').Design} */
export default {
  id: 'palletRack', name: 'Pallet-style shelving for boxes', sv: 'Pallställ i trä för förvaringslådor', category: 'Storage', outside: false,
  description: 'Open shelving like a pallet rack: upright frames with braces, beams front and back with carriage bolts, shelves of deck boards. Sized for IKEA SAMLA boxes.',
  parameters: [
    ...boxParameters(),
    { id: 'columns', label: 'Bays side by side', group: 'Layout', type: 'number', min: 1, max: 6, step: 1, defaultValue: 2 },
    { id: 'rows', label: 'Rows of boxes stacked', group: 'Layout', type: 'number', min: 1, max: 8, step: 1, defaultValue: 4 },
    { id: 'upright', label: 'Uprights', group: 'Material', type: 'choice', defaultValue: '45x95', options: [{ value: '45x95', label: '45 × 95 mm (95 wide at the front)' }, { value: '45x120', label: '45 × 120 mm (more robust)' }] },
    { id: 'deck', label: 'Deck boards', group: 'Material', type: 'choice', defaultValue: '21x95', options: [{ value: '21x95', label: '21 × 95 mm planed' }, { value: '21x118', label: '21 × 118 mm planed' }, { value: '45x95', label: '45 × 95 mm structural timber (heavy boxes, deep)' }, { value: '22x95', label: '22 × 95 baspanel (rough)' }, { value: '22x120', label: '22 × 120 baspanel (rough)' }], hint: 'baspanel costs about a third; turn the planed side up and sand it; the braces follow' },
    finishParameter('none'),
  ],
  groups: () => ['structural', 'planed', 'panel'],
  fixMat: () => 'galvanised',
  build(p, b) { buildPalletRack(p, b); },
};

function buildPalletRack(p, b) {
  const { x, bw, cw, hr, d, q } = boxBay(p);
  const sX = parseSize(p.upright).w;           // width of the post at the front
  const { t: tp, w: wp } = parseSize(p.deck), brace = braceOf(p.deck);

  // ---- beam: the lightest that spans the bay (half the load per beam) ----
  const Lv = cw + sX;                            // post centres
  const qL = q / 2;
  const joist = JOISTS.find((m) => fits(parseSize(m).w, TL, Lv, qL, 1.5, lasting(parseSize(m).w, TL))) ?? JOISTS[JOISTS.length - 1];
  const hL = parseSize(joist).w;

  // ---- sizes: width, depth, height ----
  const widthAt = (k) => (k + 1) * sX + k * cw;
  let K = p.columns;
  while (K > 1 && widthAt(K) > BMAX) K--;
  if (widthAt(K) > BMAX) { b.message('error', `One bay with ${p.perBay} × ${x.name} becomes ${Math.round(widthAt(1))} mm wide: fewer boxes per bay.`); b.abort(); return; }
  if (K < p.columns) b.adjusted(`Bays side by side limited to ${K}: with ${p.columns} the shelving becomes wider than 5.4 m (longest beam).`);
  const B = widthAt(K), X = B / 2;
  const D = Math.max(d, 2 * (TL + SY) + 120);    // outside size over the beams = depth of the shelf
  const Y = D / 2;
  const zDeck0 = FLOOR + hL;                      // underside of the lowest shelf
  const pitchStep = tp + hr + hL;                    // from shelf to shelf
  // always a top on the upper beams: otherwise the posts stick out as stubs above the boxes
  const nDeck = (R) => R + 1;
  const height = (R) => zDeck0 + R * pitchStep + tp;
  let R = p.rows;
  while (R > 1 && height(R) > HMAX) R--;
  if (R < p.rows) b.adjusted(`Rows limited to ${R}: with ${p.rows} rows ${x.name} the rack becomes taller than 2.4 m.`);
  const H = height(R), N = nDeck(R);
  const zDeck = (i) => zDeck0 + i * pitchStep;          // underside of shelf i (= top of the beams)
  const frameX = Array.from({ length: K + 1 }, (_, j) => -X + j * (sX + cw));   // left side of post pair j
  const yF = -Y + TL, yB = Y - TL - SY;           // front of the front / rear post
  const Hs = zDeck(N - 1);                          // posts up to the top

  // ---- side frames and middle posts ----
  for (const [j, x0] of frameX.entries()) {
    const end = j === 0 || j === K;
    if (end) b.begin(`Side frame ${j === 0 ? 'left' : 'right'}`, 'two uprights with a zigzag of braces on the outside; assemble flat on the floor');
    for (const y0 of [yF, yB]) b.block({ name: 'Upright', section: p.upright, min: [x0, y0, 0], max: [x0 + sX, y0 + SY, Hs], remark: 'top square and flat (capping board on top)' });
    if (end) { braces(b, { brace, x: j === 0 ? x0 : x0 + sX, side: j === 0 ? -1 : 1, y0: yF, y1: yB + SY, z0: FLOOR, z1: H }); b.end(); }
  }

  // ---- beams in front and at the rear, with carriage bolts at every post ----
  b.begin('Beams', `per level a joist ${joist.replace('x', ' × ')} at front and rear, with 2 carriage bolts M8 to every upright`);
  const zBolt = (zt) => [zt - 35, zt - hL + 25 + (hL - 95) / 2];   // 4d to the loaded upper edge, ≥ 3d to the lower edge
  for (let i = 0; i < N; i++) {
    const zt = zDeck(i);
    for (const [ya, sy, name] of /** @type {[number, number, string][]} */ ([[-Y, 1, 'Front beam'], [Y - TL, -1, 'Rear beam']])) {
      b.block({ name, section: joist, min: [-X, ya, zt - hL], max: [X, ya + TL, zt], remark: 'lightly round over the end grain' });
      for (const x0 of frameX) for (const z of zBolt(zt)) b.bolt({ pos: [x0 + sX / 2, sy > 0 ? -Y : Y, z], dir: [0, sy, 0], clamp: TL + SY, d: 8, label: 'bearer–upright' });
    }
  }
  b.end();

  // ---- shelves: removable per bay (deck boards on two ledges that fall behind the beams); the top is fixed: deck boards from below
  // through corner cleats against the beams ----
  const As = axes(b);
  const deckDistribution = (a0, a1) => distribution(a0, a1, wp, 4, 'equal');
  const LEDGE = '21x33', kh = 33, kb = 21, playful = 2;   // ledge upright; play to beam and post
  let deckW = wp;
  for (let i = 0; i < N; i++) for (let j = 0; j < K; j++) {
    const zt = zDeck(i), xa = frameX[j] + sX, xb = frameX[j + 1];
    const upper = i === N - 1;
    if (upper) {
      b.begin('Top', 'deck boards on the beams, screwed from below through corner cleats against the beams');
      const battens = [
        cornerCleat(As, { u0: xa + 2, u1: xb - 2, v: -Y + TL, side: 1, z: zt, outside: false, receive: TL, label: 'corner cleat–bearer (+ glue)' }),
        cornerCleat(As, { u0: xa + 2, u1: xb - 2, v: Y - TL, side: -1, z: zt, outside: false, receive: TL, label: 'corner cleat–bearer (+ glue)' }),
      ];
      for (const qd of deckDistribution(xa + 2, xb - 2)) {   // 2 mm from the posts, the cover board over them fits
        b.block({ name: 'Top board', section: p.deck, visible: 'upper', min: [qd.a0, -Y, zt], max: [qd.a1, Y, zt + tp], rip: qd.rip, ripCuts: qd.rip ? 1 : 0, remark: 'lightly round the edges' });
        const xm = (qd.a0 + qd.a1) / 2, bw2 = qd.a1 - qd.a0, dx = bw2 >= 70 ? [-bw2 / 4, bw2 / 4] : [0];
        for (const bk of battens) for (const ddx of dx) bk.lower(xm + ddx, { receive: tp, label: 'top board–corner cleat (from below)' });
      }
      b.end();
      continue;
    }
    // removable shelf: its boards lie on the beams, the ledges fall just behind them (so it cannot slide), the posts enclose it at the sides;
    // lift it and take it out at an angle
    b.begin('Shelf', 'removable: deck boards screwed from below onto two ledges; rests loose on the beams');
    const xk0 = xa + playful + 10, xk1 = xb - playful - 10;
    const yk = [-Y + TL + playful, Y - TL - playful - kb];
    for (const y0 of yk) b.block({ name: 'Shelf ledge', section: LEDGE, min: [xk0, y0, zt - kh], max: [xk1, y0 + kb, zt], remark: 'falls 2 mm behind the beam; round the edges' });
    for (const qd of deckDistribution(xa + playful, xb - playful)) {
      b.block({ name: 'Deck board', section: p.deck, visible: 'upper', min: [qd.a0, -Y, zt], max: [qd.a1, Y, zt + tp], rip: qd.rip, ripCuts: qd.rip ? 1 : 0, remark: 'lightly round the edges' });
      deckW = qd.a1 - qd.a0;
      const xm = (qd.a0 + qd.a1) / 2, dx = deckW >= 70 ? [-deckW / 4, deckW / 4] : [0];
      for (const y0 of yk) for (const ddx of dx) {
        const xs = Math.min(Math.max(xm + ddx, xk0 + 15), xk1 - 15);
        const ins = Math.max(9, Math.min(tp - 6, 25));
        b.screw({ pos: [xs, y0 + kb / 2, zt - kh], dir: [0, 0, 1], through: kh, receive: tp, insertion: ins, type: 'woodScrew', label: 'deck board–ledge (from below)' });
      }
    }
    b.end();
  }

  // ---- top: cover board over every pair of posts (otherwise a hole between front and rear post) ----
  {
    const zt = zDeck(N - 1), wa = sX - 4;
    const coverPart = [95, 118, 120, 145].map((w) => `${tp}x${w}`).find((m) => parseSize(m).w >= wa && b.cat.searchSection(m, b.groups)) ?? p.deck;
    let nDowel = 0;
    b.begin('Capping boards', 'over the uprights, on glued dowels in the end grain of the uprights and glued to the beams');
    for (const x0 of frameX) {
      const d = b.block({ name: 'Capping board', section: coverPart, visible: 'upper', min: [x0 + 2, -Y, zt], max: [x0 + sX - 2, Y, zt + tp], rip: parseSize(coverPart).w > wa + 0.01 ? wa : undefined, ripCuts: 1, remark: 'lightly round the edges' });
      d.glued = true;
      for (const ys of [yF + SY / 2, yB + SY / 2]) {
        for (const dx of [-22, 22]) b.hole({ pos: [x0 + sX / 2 + dx, ys, zt + Math.min(12, tp - 9)], dir: [0, 0, -1], d: 8, L: 40, label: 'dowel Ø8 × 40 + glue (capping board–upright)' });
        b.glueSeamLine([x0 + 8, ys, zt], [x0 + sX - 8, ys, zt]);
        nDowel += 2;
      }
      for (const yl of [-Y + TL / 2, Y - TL / 2]) b.glueSeamLine([x0 + 8, yl, zt], [x0 + sX - 8, yl, zt]);
      b.glue(1);
    }
    b.article('woodDowel', nDowel, 'dowels Ø8 × 40 capping board–upright (fluted, with wood glue)');
    b.end();
  }

  // ---- rear braces over the beams: against racking ----
  const anchors = rearBraces(b, { brace, X, Y, joists: Array.from({ length: N }, (_, i) => [zDeck(i) - hL, zDeck(i)]) });

  // ---- strength ----
  const load = `${x.name} filled (± ${x.kg} kg per box)`;
  b.bending({ name: `Joist ${joist.replace('x', ' × ')} (${load})`, L: Lv, t: hL, w: TL, n: 1, P: 0.625 * qL * Lv, duration: 'long' });
  const Ld = D - TL;                                // deck board from beam to beam (centre to centre)
  b.bending({ name: `Deck board (${load})`, L: Ld, t: tp, w: deckW, n: 1, P: 0.625 * q * (deckW + 4), duration: 'long' });
  if (H > 1000) { b.message('warning', `Tall shelving: anchor to the wall with ${anchors.length} angle brackets (tipping hazard).`); b.wallAnchor({ side: 1, xs: anchors, explanation: 'shelving against the wall, under the top beam' }); }

  // ---- sizes, info, steps ----
  b.size('front', [-X, 0, H], [X, 0, H], 'h', 'upper', 0);
  b.size('front', [frameX[0] + sX, 0, zDeck(0) + tp], [frameX[1], 0, zDeck(0) + tp], 'h', 'lower', 0);
  b.size('front', [-X, 0, 0], [-X, 0, H], 'v', 'left', 0);
  if (N > 1) b.size('front', [-X, 0, zDeck(0) + tp], [-X, 0, zDeck(1) - hL], 'v', 'left', 1);
  b.size('side', [0, -Y, H], [0, Y, H], 'h', 'upper', 0);
  const nBox = K * R * p.perBay;
  b.infoLine('Outside dimension (W × D × H)', `${Math.round(B)} × ${Math.round(D + parseSize(brace).t)} × ${Math.round(H)} mm (depth with the rear braces)`);
  b.infoLine('Bays', `${K} × ${R}, each ${Math.round(cw)} wide, ${Math.round(hr)} clear under the beam, ${Math.round(D)} deep`);
  b.infoLine(...boxInfo(p, nBox, cw, hr));
  b.infoLine('Beams', `${joist.replace('x', ' × ')} on edge, ${N} levels front and back`);

  b.step('Cut uprights, bearers, braces, ledges, corner cleats and deck boards to length (cut-list). Sand and lightly round over the visible edges.');
  b.step('Side frames: lay two uprights flat on the floor at the right distance, square, and screw the braces on the outside (2 screws per crossing). The braces make the frame stiff.');
  b.step('Stand the side frames and the intermediate uprights up. Clamp the beams front and back onto the uprights, drill through beam and upright (Ø9) and fix them with carriage bolts M8; start at the bottom and check that everything is level and square.');
  b.step('Shelves: for each shelf lay the deck boards upside down on a flat surface (4 mm gap, a batten as spacer), lay the two ledges on them and screw them on (2 screws per board per ledge). Turn the shelf over and lay it on the beams: the ledges fall just behind the beams.');
  b.step('Top: for each bay glue and screw the corner cleats against the inside of the top beams, tops flush. Lay the deck boards on them (4 mm gap) and screw them on from below through the corner cleats.');
  b.step('Capping boards over the uprights: for each upright drill 2 dowel holes Ø8 in the end grain and in the board (dowel points), glue dowels, upright and beam ends and clamp the board until the glue is dry.');
  b.step('Screw the rear braces over the rear beams (2 screws per beam); measure the diagonals equal, then the shelving is square.');
  if (H > 1000) b.step(`Anchor the shelving to the wall with ${anchors.length} angle brackets: under the top beam, with a long screw through the rear brace into the wall.`);
}

/**
 * Zigzag of braces (flat on the outside of a side frame, x = plane of the posts, side = ±1 outwards): a rail at the bottom and top and
 * between them diagonals that run alternately from front to rear, with plumb-cut ends flush with the outside of the posts; two
 * sloping ends on the same post stay 10 mm apart (as in the upright frame of a pallet rack).
 */
function braces(b, { brace, x, side, y0, y1, z0, z1 }) {
  const { t, w } = parseSize(brace);
  const n = [side, 0, 0];
  const rail = (za, name) => {
    b.block({ name, section: brace, min: [side > 0 ? x : x - t, y0, za], max: [side > 0 ? x + t : x, y1, za + w] });
    for (const y of [y0 + 22.5, y1 - 22.5]) b.screw({ pair: true, pos: [x + side * t, y, za + w / 2], dir: [-side, 0, 0], through: t, receive: 95, insertion: 35, type: 'woodScrew', label: 'brace–upright' });
  };
  rail(z0, 'Lower frame rail');
  rail(z1 - w, 'Upper frame rail');
  const za = z0 + w + 10, zb = z1 - w - 10, Ly = y1 - y0;
  const nS = Math.max(1, Math.round((zb - za) / (1.2 * Ly)));
  const hS = (zb - za) / nS;
  for (let s = 0; s < nS; s++) {
    // diagonal from (yA, lower rail) to (yB, upper rail); vertical width of the sloping board w' = w / cos α
    const lo = za + s * hS + (s > 0 ? 5 : 0), hi = za + (s + 1) * hS - (s < nS - 1 ? 5 : 0);
    const ga = Math.atan2(hi - lo, Ly);
    let wv = w / Math.cos(ga);
    if (wv > (hi - lo) / 2) wv = (hi - lo) / 2;
    const [ya, yb] = s % 2 === 0 ? [y0, y1] : [y1, y0];
    const poly = [[x, ya, lo], [x, ya, lo + wv], [x, yb, hi], [x, yb, hi - wv]];
    const L = Math.hypot(Ly, hi - lo - wv), corner = +(90 - (Math.atan2(hi - lo - wv, Ly) * 180) / Math.PI).toFixed(1);
    b.part({ name: 'Frame brace', section: brace, poly, n, as: [0, (yb - ya) / Ly, 0], length: L, angleA: corner, angleB: corner, remark: 'ends cut vertically, flush with the outside of the uprights' });
    for (const [y, z] of [[ya + Math.sign(yb - ya) * 22.5, lo + wv / 2 + 4], [yb - Math.sign(yb - ya) * 22.5, hi - wv / 2 - 4]]) {
      b.screw({ pair: true, pos: [x + side * t, y, z], dir: [-side, 0, 0], through: t, receive: 95, insertion: 35, type: 'woodScrew', label: 'brace–upright' });
    }
  }
}

/**
 * Rear braces: flat over the back of the rear beams, in a V (or a W for a wide rack): the width in an even number of pieces of at most
 * 1.2 m, per piece a brace from the top beam to the bottom one, alternating, starting in the outer corner at the top. Two screws per
 * crossed beam; ends horizontal, flush with the top of the top beam and the underside of the bottom beam. So the rack does not go
 * out of square over its width, at any bay width and height.
 * beams: [[bottom, top], …] of the rear beams; Y: rear of the beams
 * Returns an x just below the top beam for every apex (place for a wall anchor, through the brace).
 */
function rearBraces(b, { brace, X, Y, joists }) {
  if (joists.length < 2) return [];                // one level: low enough, the side frames hold it
  const { t, w } = parseSize(brace);
  const lo = joists[0][0], hi = joists[joists.length - 1][1], zAnchor = joists[joists.length - 1][0] - 25;
  const n = 2 * Math.ceil((2 * X) / 2400), xk = Array.from({ length: n + 1 }, (_, k) => -X + (k * 2 * X) / n);
  const anchors = [];
  b.begin('Rear braces', `${n === 2 ? 'V' : 'zigzag'} over the rear joists, 2 screws per joist`);
  for (let k = 0; k < n; k++) {
    // brace from the top (xb) to the bottom (xo): lower edge [xo, xo + s·wh], upper edge [xb − s·wh, xb]
    const [xb, xo] = k % 2 === 0 ? [xk[k], xk[k + 1]] : [xk[k + 1], xk[k]];
    const s = Math.sign(xb - xo), al = Math.atan2(hi - lo, Math.abs(xb - xo)), wh = w / Math.sin(al);
    const poly = [[xo, Y, lo], [xo + s * wh, Y, lo], [xb, Y, hi], [xb - s * wh, Y, hi]];
    const middle = (z) => xo + (s * wh) / 2 + ((z - lo) / (hi - lo)) * (xb - s * wh - xo);
    const deg = +((al * 180) / Math.PI).toFixed(1);
    b.part({ name: 'Rear brace', section: brace, poly, n: [0, 1, 0], as: [s, 0, 0], length: Math.hypot(Math.abs(xb - xo), hi - lo) + wh / 2, angleA: deg, angleB: deg, remark: 'ends cut horizontally, flush with the bottom and top beam' });
    for (const [za, zb] of joists) {
      // screws in the part of the beam that the brace covers (not in the middle of the beam at the ends)
      const z0 = za === lo ? za + Math.min(30, (zb - za) / 2) : zb === hi ? zb - Math.min(30, (zb - za) / 2) : (za + zb) / 2;
      const zm = z0 + clearOfBolts(b, (q) => [-15, 15].map((d) => [middle(z0 + q) + d, Y + t, z0 + q]), [0, -1, 0], t + 30, { d: 4 });
      b.screw({ pair: true, pos: [middle(zm), Y + t, zm], dir: [0, -1, 0], through: t, receive: TL, insertion: 30, type: 'woodScrew', label: 'rear brace–bearer' });
    }
    if (k % 2 === 0 || k === n - 1) anchors.push(middle(zAnchor));   // one anchor per apex
  }
  b.end();
  return anchors;
}
