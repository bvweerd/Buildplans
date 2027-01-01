// Ladder leaning against the wall: two sloping stiles (parallelogram), with horizontal shelves on cleats (ladder shelf, plant ladder)
// or round rungs (towel ladder). Top rail at the rear for stiffness; fix the top to the wall.
import { parseSize } from '../core/catalogue.js';
import { rad, norm } from '../core/geo.js';
import { finishParameter, speciesParameter, WOOD_OUTSIDE } from '../blocks/parameters.js';

const MAT_OUTSIDE = WOOD_OUTSIDE;

/** preset: id, name, sv, category, description, outside, kind (shelf or rung), defaults, range */
export function makeLadder(preset) {
  const s = preset.std, r = preset.range, outside = !!preset.outside;
  const rung = preset.kind === 'rung';
  return {
    id: preset.id, name: preset.name, sv: preset.sv, category: preset.category, outside, description: preset.description,
    parameters: [
      { id: 'height', label: 'Height', group: 'Dimensions', type: 'number', unit: 'mm', min: r.height[0], max: r.height[1], step: 10, defaultValue: s.height },
      { id: 'width', label: 'Width', group: 'Dimensions', type: 'number', unit: 'mm', min: r.width[0], max: r.width[1], step: 10, defaultValue: s.width },
      { id: 'corner', label: 'Angle to the wall', group: 'Dimensions', type: 'number', unit: '°', min: 8, max: 25, step: 1, defaultValue: s.corner },
      { id: 'treads', label: rung ? 'Number of rungs' : 'Number of shelves', group: 'Dimensions', type: 'number', min: 2, max: r.treads ?? 8, step: 1, defaultValue: s.treads },
      ...(outside ? [speciesParameter(MAT_OUTSIDE)] : []),
      { id: 'stile', label: 'Stiles', group: 'Material', type: 'choice', defaultValue: s.stile, options: (outside ? ['45x70', '45x95'] : ['45x45', '45x70', '21x69', '21x95']).map((m) => ({ value: m, label: m.replace('x', ' × ') + ' mm' })) },
      ...(rung ? [] : [{ id: 'board', label: 'Shelves', group: 'Material', type: 'choice', defaultValue: s.board, options: (outside ? ['28x120', '28x145', '22x95'] : ['21x95', '21x118', '22x145']).map((m) => ({ value: m, label: m.replace('x', ' × ') + ' mm' })) }]),
      finishParameter(outside ? 'woodOil' : 'furnitureOil'),
    ],
    groups: (p) => (outside ? MAT_OUTSIDE[p.material].groups : ['planed', 'structural', 'panel', 'dowelRod']),
    fixMat: () => (outside ? 'stainless_a2' : 'galvanised'),
    build(p, b) { buildLadder(p, b, preset); },
  };
}

function buildLadder(p, b, preset) {
  const outside = !!preset.outside, rung = preset.kind === 'rung';
  const { t: ts, w: ws } = parseSize(p.stile);              // ts along X, ws in the sloping plane
  const H = p.height, Bw = p.width, a = rad(p.corner), ta = Math.tan(a), ca = Math.cos(a);
  const wh = ws / ca;
  const yA = (z) => -(H - z) * ta;                           // rear of the stile; wall at y = 0
  const yV = (z) => yA(z) - wh;                              // front of the stile
  const xi = Bw / 2 - ts;                                    // inside of the stile
  const screw = outside ? 'structuralScrew5' : 'woodScrew';

  for (const s of [1, -1]) {
    const x0 = s > 0 ? xi : -Bw / 2;
    const poly = [[x0, yV(0), 0], [x0, yA(0), 0], [x0, yA(H), H], [x0, yV(H), H]];
    b.part({ name: 'Stile', section: p.stile, poly, n: [1, 0, 0], as: norm([0, ta, 1]), length: H / ca + ws * ta, angleA: p.corner, angleB: p.corner, remark: 'both ends parallel, horizontal when installed' });
  }
  // top rail at the rear against the wall
  const zBR = H - 80;
  const treated = outside && p.material === 'treated';         // no thin planed pine in treated timber: thicker sections
  const br = rung ? '21x43' : treated ? '28x70' : '21x69';
  const { t: tbr, w: wbr } = parseSize(br);
  // top rail inside the stile at its lowest point (the stile leans to the rear)
  const yBR = yA(zBR) - 2;
  b.block({ name: 'Top rail', section: br, groups: outside ? ['pressureTreated', 'deckingBoards', 'planed'] : ['planed'], min: [-xi, yBR - tbr, zBR], max: [xi, yBR, zBR + wbr] });
  // two dowels Ø8 per end + glue (no screw heads in the side of the stiles)
  for (const s of [1, -1]) for (const dz of [-0.25, 0.25]) b.hole({ pos: [s * (xi - 25), yBR - tbr / 2, zBR + wbr / 2 + dz * wbr], dir: [s, 0, 0], d: 8, L: 25 + Math.min(25, ts - 8), label: 'dowel Ø8 + glue (top rail–stile)' });
  b.glue(2);
  b.article('woodDowel', 4, 'top rail in the stiles');

  const z0 = rung ? 300 : 250, zN = H - (rung ? 150 : 250);
  const minDist = rung ? 180 : 200;                       // clear space for pots / towels
  const nMax = Math.max(1, Math.floor((zN - z0) / minDist) + 1);
  let n = p.treads;
  if (n > nMax) { b.adjusted( `At ${H} mm height at most ${nMax} ${rung ? 'rungs' : 'shelves'} fit (at least ${minDist} mm between them): ${nMax} used.`); n = nMax; }
  // spread evenly between the lowest and highest position; a single shelf halfway
  const zs = n === 1 ? [Math.round((z0 + zN) / 2)] : Array.from({ length: n }, (_, i) => Math.round(z0 + (i * (zN - z0)) / (n - 1)));

  if (rung) {
    const r = '27x27';
    for (const z of zs) {
      const yc = (yA(z) + yV(z)) / 2;
      const rungPart = b.block({ name: 'Rung (round rod ø27)', section: r, groups: ['dowelRod'], min: [-xi, yc - 13.5, z - 13.5], max: [xi, yc + 13.5, z + 13.5] });
      // rung 15 mm in a drilled hole in each stile (mortise and tenon) + glue: nothing visible outside
      rungPart.length += 2 * Math.min(15, ts - 10); rungPart.remark = `${2 * Math.min(15, ts - 10)} mm longer: ${Math.min(15, ts - 10)} mm in each stile (hole Ø27)`;
      for (const s of [1, -1]) b.hole({ pos: [s * (xi - 10), yc, z], dir: [s, 0, 0], d: 27, L: 10 + Math.min(15, ts - 10), label: 'hole Ø27 for the rung (+ glue)' });
      b.glue(2);
    }
    b.bending({ name: 'Rung (wet towels, 5 kg)', L: 2 * xi, t: 27, w: 27, round: true, n: 1, P: 50 });
  } else {
    const { t: tp, w: wp } = parseSize(p.board);
    const kl = treated ? '28x45' : '21x43', { t: tk, w: wk } = parseSize(kl);
    for (const [iz, z] of zs.entries()) {
      b.begin(`Shelf ${iz + 1} (from the bottom)`, 'boards on two blocks; blocks against the stiles');
      // cleat on the inside of each stile, within the range of the stile at that height, from the front of the stile to the wall; fixed in
      // the part that lies against the stile
      const za = z - wk, ya0 = yV(z) + 3, ya1 = -5, yStile = (yV(z) + yA(za)) / 2, dyS = Math.max(12, (yA(za) - yV(z)) / 2 - 15);
      for (const s of [1, -1]) {
        const x0 = s > 0 ? xi - tk : -xi;
        b.block({ name: 'Small block', section: kl, groups: outside ? ['pressureTreated', 'deckingBoards', 'planed'] : ['planed'], min: [x0, ya0, za], max: [x0 + tk, ya1, z] });
        // the block cantilevers to the wall: two screws as far apart as the stile allows, so it cannot turn like a hinge
        for (const e of [-1, 1]) b.screw({ pos: [s > 0 ? x0 : x0 + tk, yStile + e * dyS, za + wk / 2], dir: [s, 0, 0], through: tk, receive: ts, type: outside ? 'structuralScrew5' : 'woodScrew', label: 'small block–stile (+ glue)' });
        b.glue(1);
      }
      // shelves from the front of the stile to the wall
      const D = -5 - yV(z);
      // whole boards; rip the rear board so the shelf reaches the wall
      let np = Math.max(1, Math.ceil((D + 5) / (wp + 5) - 1e-6)), gap = 5;
      let final = D - (np - 1) * (wp + gap);
      if (final < 25 && np > 1) { np -= 1; final = D - (np - 1) * (wp + gap); }
      if (final > wp) { gap = 5 + (final - wp) / Math.max(1, np - 1); final = wp; }
      const widths = Array.from({ length: np }, (_, i) => (i === np - 1 ? Math.min(wp, final) : wp));
      let y0 = yV(z);
      for (const wE of widths) {
        b.block({ name: 'Shelf', visible: 'upper', section: p.board, min: [-xi, y0, z], max: [xi, y0 + wE, z + tp], rip: Math.abs(wE - wp) > 0.01 ? wE : undefined, ripCuts: 1 });
        // a wide board gets two screws, clear of the screws from the block into the stile
        const lo = Math.max(ya0 + 8, y0 + 6), hi = Math.min(ya1 - 8, y0 + wE - 6), clear = (/** @type {number} */ y) => { const e = [-1, 1].find((q) => Math.abs(y - yStile - q * dyS) < 9); return e === undefined ? y : yStile + e * (dyS - 12); };
        const at = wE >= 70 && hi - lo > 40 ? [clear(Math.max(lo, y0 + 0.24 * wE)), clear(Math.min(hi, y0 + 0.76 * wE))] : [Math.min(hi, Math.max(lo, y0 + wE / 2))];
        if (hi > lo) for (const ys of at) for (const s of [1, -1]) b.screw({ fromRear: true, pos: [s * (xi - tk / 2), ys, z + tp], dir: [0, 0, -1], through: tp, receive: wk, type: outside ? 'deckScrew' : 'woodScrew', label: 'shelf–small block' });
        else b.message('warning', 'A shelf lies in front of/behind the cleat: glue it or put an extra lath under it.');
        y0 += wE + gap;
      }
      b.end();
    }
    const Dmax = -5 - yV(zs[0]);
    b.bending({ name: 'Shelf (10 kg pots/books)', L: 2 * xi - tk, t: tp, w: Math.min(wp, Dmax), n: 1, P: 100, duration: 'long' });
    b.infoLine('Shelf depth', `${Math.round(-5 - yV(zs[zs.length - 1]))}–${Math.round(Dmax)} mm (deeper at the bottom)`);
  }
  b.message('warning', 'Fix the ladder to the wall at the top (angle bracket or hanging eye), certainly with children or cats in the house.');
  b.wallAnchor({ side: 1, explanation: 'top against the wall' });

  b.size('side', [0, yV(0), 0], [0, 0, 0], 'h', 'lower', 0);
  b.size('side', [0, 0, 0], [0, 0, H], 'v', 'right', 0);
  b.size('front', [-Bw / 2, 0, H], [Bw / 2, 0, H], 'h', 'upper', 0);
  b.text('side', [0, yV(0) + 30, 150], `${p.corner}°`);
  b.infoLine('Outside dimension (W × D × H)', `${Bw} × ${Math.round(-yV(0))} × ${H} mm`);

  b.step('Cut the stiles with both ends parallel at the angle (cut one, use that as a template).');
  b.step(rung ? 'Drill holes Ø27 in the inside of the stiles for the rungs, not right through, and glue the rungs in.' : 'Glue and screw the blocks to the inside of the stiles, measured level (the stiles are angled!).');
  b.step('Join the stiles with the top rail and check that the ladder is not skewed.');
  if (!rung) b.step('Lay the shelves on the blocks and screw them on from below.');
  b.step('Set the ladder against the wall and fix the top.');
}
