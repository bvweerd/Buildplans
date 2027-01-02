// Generic table / stool / backless bench: four legs, apron with corner blocks, top (sheet, loose boards or glued), optional bottom shelf.
// makeTable(preset) returns a complete design object.
import { parseSize } from '../core/catalogue.js';
import { inside } from '../core/geo.js';
import { elasticity, creep } from '../core/strength.js';
import { axes, blockScrews, cornerCleat, cornerBlock, CORNER_CLEAT } from '../blocks/basis.js';
import { topParameters, topThickness, buildTop } from '../blocks/top.js';
import { finishParameter, fixMatParameter, speciesParameter, WOOD_OUTSIDE } from '../blocks/parameters.js';

const MATERIAL_OUTSIDE = WOOD_OUTSIDE;
const MAX_SAG = 4;                                          // mm, one loose board that carries the load alone
const TOP_INSIDE = [['21x118', 'planed pine'], ['21x95', 'planed pine'], ['21x69', 'planed pine'], ['45x95', 'structural timber'], ['45x145', 'structural timber'], ['22x145', 'baspanel (rough)']];
const TOP_OUTSIDE = [['28x145', 'decking board'], ['28x120', 'decking board'], ['34x145', 'decking board'], ['22x95', 'decking board'], ['45x95', 'rail'], ['45x145', 'rail']];
const opt = (list) => list.map((m) => ({ value: m, label: m.replace('x', ' × ') + ' mm' }));

/**
 * preset: { id, name, sv, category, description, outside, market price, defaults (length, width, height, overhang, top type and section, leg,
 * apron, bottom shelf, finish, direction of the top), range (length, width, height: [min, max]), load (P and name), seat: bool }
 */
export function makeTable(preset) {
  const b0 = preset.range, s = preset.std, outside = !!preset.outside;
  const aprons = outside ? ['45x70', '45x95', '45x120'] : ['21x43', '21x69', '21x95', '45x70', '45x95', '45x120'];
  const parameters = [
    { id: 'length', label: 'Length', group: 'Dimensions', type: 'number', unit: 'mm', min: b0.length[0], max: b0.length[1], step: 10, defaultValue: s.length },
    { id: 'width', label: 'Width', group: 'Dimensions', type: 'number', unit: 'mm', min: b0.width[0], max: b0.width[1], step: 10, defaultValue: s.width },
    { id: 'height', label: 'Height', group: 'Dimensions', type: 'number', unit: 'mm', min: b0.height[0], max: b0.height[1], step: 10, defaultValue: s.height, hint: preset.heightHint },
    ...(preset.extraParameters ?? []),
    ...(preset.handHole ? [{ id: 'handHole', label: 'Hand hole in the seat (for lifting)', group: 'Options', type: 'tick', defaultValue: true }] : []),
    { id: 'overhang', label: preset.overhangLabel ?? 'Top overhang', group: 'Dimensions', type: 'number', unit: 'mm', min: 0, max: preset.maxOverhang ?? 100, step: 5, defaultValue: s.overhang ?? 20 },
    ...topParameters({ inside: !outside, defaultValueType: s.topType ?? (outside ? 'boards' : 'glued'), defaultValueSection: s.topSection ?? (outside ? '28x145' : '21x118'), sectionList: outside ? TOP_OUTSIDE : TOP_INSIDE, group: preset.sitting ? 'Seat' : 'Table top' })
      .map((x) => (x.id === 'topDirection' ? { ...x, defaultValue: s.topDirection ?? 'length' } : x.id === 'topGap' && s.topGap ? { ...x, defaultValue: s.topGap } : x)),
    ...(outside ? [speciesParameter(MATERIAL_OUTSIDE)] : []),
    { id: 'leg', label: 'Legs', group: 'Material', type: 'choice', defaultValue: s.leg ?? (outside ? '70x70' : '45x45'), options: opt(outside ? ['70x70', '95x95'] : ['45x45', '45x70', '70x70', '95x95']) },
    { id: 'apron', label: 'Apron (edge rail)', group: 'Material', type: 'choice', defaultValue: s.apron ?? (outside ? '45x95' : '21x69'), options: opt(aprons) },
    ...(!outside && !preset.noneDowels ? [{ id: 'connection', label: 'Apron to the leg', group: 'Material', type: 'choice', defaultValue: s.connection ?? 'cleats', options: [{ value: 'brackets', label: 'steel corner brackets (legs come off; leg ≥ 70, apron ≥ 69 high)' }, { value: 'cleats', label: 'corner blocks (glued and screwed)' }, { value: 'dowels', label: 'dowels + glue (no blocks; apron ≥ 69 high)' }], hint: 'dowels: tighter from inside, but the glue must hold it – indoors only' }] : []),
    { id: 'lowerBoard', label: preset.lowerBoardLabel ?? 'Lower shelf', group: 'Options', type: 'tick', defaultValue: !!s.lowerBoard },
    ...(outside ? [fixMatParameter('stainless_a2')] : []),
    finishParameter(s.finish ?? (outside ? 'woodOil' : 'furnitureOil')),
  ];
  return {
    id: preset.id, name: preset.name, sv: preset.sv, category: preset.category, outside,
    marketPrice: preset.marketPrice, description: preset.description, parameters,
    groups: (p) => (outside ? MATERIAL_OUTSIDE[p.material].groups : ['planed', 'structural', 'panel']),
    fixMat: () => 'galvanised',
    build(p, b) { buildTable(preset.sitting ? steadySeat(p, b, b0) : p, b, preset); },
  };
}

const PUSH = 147, PERSON = 80;                              // leaning over the edge: 15 kg sideways (N), weight of the person (kg)

/** Seat large enough to stay upright with safety 1.5 when a person leans over the edge; the seat itself counted as 5 kg. Too large: less overhang. */
function steadySeat(p, b, range) {
  const arm = (1.5 * PUSH * p.height) / ((PERSON + 5) * 9.81), most = Math.min(range.length[1], range.width[1]);
  const overhang = Math.min(p.overhang, Math.max(0, Math.floor((most / 2 - arm) / 5) * 5));
  const min = Math.ceil((2 * (arm + overhang)) / 10) * 10, length = Math.max(p.length, min), width = Math.max(p.width, min);
  if (overhang < p.overhang) b.adjusted(`Overhang ${p.overhang} → ${overhang} mm: with the legs further in, the seat tips over too easily.`);
  if (length > p.length || width > p.width) b.adjusted(`Seat ${p.length} × ${p.width} → ${length} × ${width} mm: at a height of ${p.height} mm a narrower seat tips over too easily. Choose a lower height for a smaller seat.`);
  return { ...p, length, width, overhang };
}

function buildTable(p, b, preset) {
  const outside = !!preset.outside;
  // dowels instead of corner blocks (indoors only): 2 dowels per apron end, staggered with those of the apron at right angles so they do not
  // meet in the leg; the apron has to be high enough for the lever arm (seats > 1 m: ≥ 95)
  let dowels = !outside && p.connection === 'dowels';
  const minW = preset.sitting && p.length > 1000 ? 95 : 69;
  if (dowels && parseSize(p.apron).w < minW) { b.adjusted(`Apron ${p.apron} is too low for dowels (≥ ${minW} mm needed for the stiffness): corner blocks used.`); dowels = false; }
  // the corner blocks need ≥ 19 mm on the leg next to the apron: a thicker leg if necessary (not with dowels)
  if (!dowels || p.lowerBoard) {   // with dowels only blocks on the bottom rail
    const { t: t1, w: w1 } = parseSize(p.leg), { t: tz1 } = parseSize(p.apron), m = Math.min(t1, w1);
    if (m - tz1 - Math.max(0, Math.min(5, m - tz1)) < 19) {
      const fresh = tz1 + 24 <= 70 ? '70x70' : '95x95';
      b.adjusted(`Leg ${p.leg} → ${fresh}: with an apron of ${tz1} mm thick the leg must project inward, so that the corner blocks can be screwed to it.`);
      p = { ...p, leg: fresh };
    }
  }
  const brackets = !outside && p.connection === 'brackets' && bracketsFit(p, b);
  const { t: tp, w: wp } = parseSize(p.leg);
  const { t: tz, w: wz } = parseSize(p.apron);
  const ov = p.overhang, H = p.height;
  const recess = 5;
  const tt = topThickness(p);
  const heavy = tz >= 40;

  const nTop0 = b.parts.length;
  const k = { H, outside, dowels, brackets, nTop0, ov, recess, tp, tt, tz, wp, wz, heavy };
  const topOut = topMaking(p, b, preset, k);
  if (!topOut) return;
  Object.assign(k, topOut);
  Object.assign(k, connections(p, b, preset, k));
  Object.assign(k, frames(p, b, preset, k));
  crossRails(p, b, k);
  topFasten(p, b, preset, k);
  lowerBoard(p, b, preset, k);
  strengthAndInfo(p, b, preset, k);
}

const BRACKET = { h: 60, flange: 18, t: 2.5 };               // steel corner bracket between two aprons, with two hanger bolts in the leg

/** The bracket stands diagonally between the aprons against the corner of the leg: that corner has to stick out 30 to 60 mm. */
function bracketsFit(p, b) {
  const leg = parseSize(p.leg), apron = parseSize(p.apron);
  const out = leg.t - apron.t - Math.max(0, Math.min(5, leg.t - apron.t));
  // room between two brackets for a corner cleat under the top
  const free = Math.min(p.length, p.width) - 2 * p.overhang - 2 * leg.t - 2 * BRACKET.flange;
  const why = p.lowerBoard ? 'The lower shelf ties the legs together' : leg.t !== leg.w || out < 30 || out > 60 ? `Leg ${p.leg} does not fit a corner bracket (square, 70 or 95 mm)` : apron.w < 69 ? `Apron ${p.apron} is too low for a corner bracket (≥ 69 mm needed)` : free < 250 ? 'Too little room between the legs for corner brackets' : '';
  if (why) b.adjusted(`${why}: corner blocks used.`);
  return !why;
}

/** A steel bracket in every corner, screwed to both aprons; two hanger bolts through it pull the leg against the ends of the aprons. */
function legBrackets(b, { xo, yo, px, py, tz, recess, hp }) {
  const out = px - tz - recess, q = Math.SQRT1_2, z = hp - 5 - BRACKET.h / 2;
  for (const sx of [1, -1]) for (const sy of [1, -1]) {
    const n = [-sx * q, -sy * q, 0], c = [sx * (xo - px), sy * (yo - py), z];
    b.hardware({ id: 'legBracket', pos: [c[0] + 2 * n[0], c[1] + 2 * n[1], z], n, as: [-sx * q, sy * q, 0], size: [2 * out * Math.SQRT2 - 2, BRACKET.h, BRACKET.t], colour: '#a9adb0', label: 'corner bracket for a table leg', explanation: 'with 2 hanger bolts M8 × 80, washers, nuts and screws 4 × 16' });
    for (const d of [-15, 15]) b.hole({ pos: [c[0], c[1], z + d], dir: [sx, sy, 0], d: 6, L: 50, label: 'hole Ø6 for a hanger bolt M8, square to the planed corner' });
  }
}

/** Top: loose or glued boards or a sheet; the outer board reaches onto the corner cleat. null when it does not fit. */
function topMaking(p, b, preset, k) {
  const { H, outside, dowels, brackets, ov, recess, tp, tt, tz, wp, wz } = k;
  const reach = tt <= 28 ? recess + tz + Math.min(24, (outside ? CORNER_CLEAT.outside : CORNER_CLEAT.inside).b) : recess + tz / 2 + 15;
  b.begin(preset.sitting ? 'Seat with corner cleats' : 'Top with corner cleats', 'screwed together on the bench from below; the underframe comes into this ring', { apart: true });
  const top = buildTop(b, p, { x0: -p.length / 2, x1: p.length / 2, y0: -p.width / 2, y1: p.width / 2, z: H - tt, outside, name: preset.sitting ? 'Seat board' : 'Top board', overhang: p.overhang + reach - 30 });
  const nTop1 = b.parts.length;
  const L = top.x1 - top.x0, B = top.y1 - top.y0;
  let ovX = ov, ovY = ov;
  if (top.type === 'boards') {
    const pl = top.boards, wpl = Math.min(pl[0].a1 - pl[0].a0, pl[pl.length - 1].a1 - pl[pl.length - 1].a0);   // outer boards
    // the outer board also has to land on the corner cleat (≥ 21 mm), so it can be fixed from below with short screws – not only on the apron
    // (the screw would then go 120 mm through the apron)
    const maxOv = Math.max(0, Math.floor(wpl - reach));
    if (tt <= 28 && wpl < recess + tz + 18) {                // 18: middle of the cleat plus the edge distance of a screw
      b.message('error', `The outermost board is only ${Math.round(wpl)} mm wide and does not reach the corner cleat beside the apron: change the size of the top a little or choose a thinner apron.`);
      b.abort(); return null;
    }
    if (top.direction === 'width' && ovX > maxOv) { ovX = maxOv; b.adjusted(`Overhang at the short sides limited to ${maxOv} mm, so that the outermost board rests ${tt <= 28 ? 'on the corner cleat beside the apron' : 'on the apron'}.`); }
    if (top.direction === 'length' && ov > maxOv) { ovY = maxOv; b.adjusted(`Overhang at the long sides limited to ${maxOv} mm, so that the outermost board rests ${tt <= 28 ? 'on the corner cleat beside the apron' : 'on the apron'}.`); }
  }
  const [px, py] = tp === wp ? [tp, tp] : [wp, tp];
  // a small top on thick legs: less overhang, so that 100 mm stays between the legs
  const roomX = Math.floor(L / 2 - px - 50), roomY = Math.floor(B / 2 - py - 50);
  if (ovX > roomX && roomX >= 0) { ovX = roomX; b.adjusted(`Overhang at the short sides limited to ${ovX} mm, so that the legs fit.`); }
  if (ovY > roomY && roomY >= 0) { ovY = roomY; b.adjusted(`Overhang at the long sides limited to ${ovY} mm, so that the legs fit.`); }
  const xo = L / 2 - ovX, yo = B / 2 - ovY;
  if (xo * 2 < 2 * px + 100 || yo * 2 < 2 * py + 100) {
    b.message('error', 'Too small for these legs and overhang: reduce the overhang or choose thinner legs.');
    b.abort(); return null;
  }
  const hp = H - tt;
  if (hp - wz < 100) { b.message('error', 'Too low for this apron.'); b.abort(); return null; }

  const lx = 2 * xo - 2 * px, ly = 2 * yo - 2 * py, crossX = crossPositions(b, p, preset.load?.P ?? 500, top, xo);
  // the corner cleats under the top stop short of the brackets
  const clear = brackets ? px - recess - tz + BRACKET.flange + 7 : 0;
  const bRects = topCleats(p, b, preset, { ...k, top, clear, lx, ly, px, hp, xo, yo, crossX });
  b.end();

  const zW = preset.wheels ? 75 : preset.feet ? 45 : 0;                   // castors Ø50: ± 75 mm high
  const legs = (sx) => { for (const sy of [1, -1]) {
    const x0 = sx > 0 ? xo - px : -xo, y0 = sy > 0 ? yo - py : -yo;
    b.block({ name: 'Leg', section: p.leg, min: [x0, y0, zW], max: [x0 + px, y0 + py, hp] });
    if (preset.wheels) {
      const xc = x0 + px / 2, yc = y0 + py / 2, r = Math.min(px, py) / 2 - 2;
      b.hardware({ id: 'castor', pos: [xc, yc, zW], n: [0, 0, -1], as: [1, 0, 0], size: [2 * r, 2 * r, 6], colour: '#2b2b2b', label: 'swivel castor Ø50', explanation: 'with brake; plate with 4 screws under the leg' });
    }
  }
  };
  const feet = (sx) => { if (preset.feet) crossFoot(b, { x: sx * (xo - px / 2), y: yo - py / 2, half: footHalf(p, preset) }); };   // when the legs are joined
  if (preset.wheels) {
    b.infoLine('Wheels', '4 swivel castors Ø50 with brake');
  }

  const cleatText = (withTop) => (brackets ? 'steel bracket in every corner + corner cleat under the top' : dowels && withTop ? `2 dowels + glue per end in the leg${withTop ? ' + corner cleat under the top' : ''}` : `corner blocks on the inside${withTop ? ' + corner cleat under the top' : ''} (glue and screw)`);
  return { bRects, B, L, top, hp, cleatText, lx, ly, nTop1, legs, feet, px, py, xo, yo, crossX };
}

/** Half the length of the cross feet: wider than the top, so a narrow bench does not tip sideways. */
const footHalf = (p, preset) => Math.max(preset.feet, p.width + 50) / 2;

/** Flat foot across under the two legs of a side frame. */
function crossFoot(b, { x, y, half }) {
  b.block({ name: 'Cross foot', section: '45x95', min: [x - 47.5, -half, 0], max: [x + 47.5, half, 45], chamfer: [{ direction: [0, 1, 1], size: 20 }, { direction: [0, -1, 1], size: 20 }], remark: 'against tipping sideways' });
  for (const s of [-1, 1]) for (const d of [-15, 15]) b.screw({ pos: [x + d, s * y + d, 0], dir: [0, 0, 1], through: 45, receive: 400, insertion: 75, type: 'structuralScrew6', label: 'cross foot–leg (from below, into the end grain)' });
}

/** Loose boards lengthwise only lie on the two short aprons, and nothing ties them together: whoever leans on one board pushes down that
 * board alone. Where that is more than MAX_SAG, cross rails go under them. Returns the middles of those rails. */
function crossPositions(b, p, P, top, xo) {
  if (top.type !== 'boards' || top.direction !== 'length') return [];
  const { t, w } = parseSize(p.topSection), I = (w * t ** 3) / 12, E = elasticity({ t, w, outdoor: b.outside });
  const spanMax = Math.cbrt((MAX_SAG * 48 * E * I) / (P * creep('short', b.outside ? 3 : 1)));
  const fields = Math.ceil((2 * xo) / spanMax - 1e-6);
  return Array.from({ length: fields - 1 }, (_, i) => -xo + ((i + 1) * 2 * xo) / fields);
}

/** An apron so low that only a sliver of corner block would fit under the corner cleat: the blocks are as high as the apron then, and the
 * cleats lie between them. @param {number} w height of the apron @param {{ h: number }} HB the corner cleat */
const lowApron = (w, HB) => w - HB.h < 20;

/**
 * The corner cleats under the top, made with it: on the bench they are screwed to it from below, then the underframe goes into this ring
 * and the cleats are screwed sideways to the aprons. (Once they are on the aprons, the corner blocks are in the way of the drill.)
 * Continuous on the inside of every apron, from leg to leg over the corner blocks, 2 screws per board; and beside every cross rail.
 */
function topCleats(p, b, preset, k) {
  const { top, outside, clear, lx, ly, px, tt, tz: t, hp: z, xo, yo, crossX } = k, A = axes(b, {}), bRects = [];
  const recess = k.recess, what = `${preset.sitting ? 'seat' : 'top'}–corner cleat (from below)`;
  const HB = outside ? CORNER_CLEAT.outside : CORNER_CLEAT.inside, dS = 0.22 * 60, yIn0 = yo - recess - t, xIn0 = xo - recess - t;
  const low = lowApron(k.wz, HB), corner = low && !k.brackets && !k.dowels ? 45 : clear, beside = low ? 45 : 0;
  const hit = (x, y) => top.type !== 'boards' || top.boards.some((q) => { const v = top.direction === 'length' ? y : x; return v >= q.a0 + 5 && v <= q.a1 - 5; });
  const series = (half, cross) => {
    const m = half - 20;
    if (m < 0) return [];
    let c;
    // per board that crosses the cleat (a glued top too: every board its own screws)
    if (top.boards?.length && top.direction === cross) c = top.boards.map((q) => [Math.max(q.a0 + 18, -m), Math.min(q.a1 - 18, m), (q.a0 + q.a1) / 2]).filter(([a0, a1]) => a0 <= a1).map(([a0, a1, mid]) => Math.min(a1, Math.max(a0, mid)));
    else { const n = Math.max(2, Math.ceil((2 * m) / 450) + 1); c = Array.from({ length: n }, (_, i) => -m + (2 * m * i) / (n - 1)); }
    const out = [];
    for (const x of c.sort((p1, p2) => p1 - p2)) if (!out.length || x - out[out.length - 1] >= 62) out.push(x);
    return out;
  };
  // where a short cleat or the cleat of a cross rail stands in front of a long one, no screw goes in
  const ends = px < recess + t + HB.b ? [[-xIn0 - 9, -xIn0 + HB.b + 9], [xIn0 - HB.b - 9, xIn0 + 9]] : [];
  const blocked = [...ends, ...crossX.map((c) => [c + t / 2 - 9, c + t / 2 + HB.b + 9])];
  for (const s of [1, -1]) {
    const yIn = s * yIn0, xIn = s * xIn0;
    if (lx >= 40) {
      // in pieces when cross rails stand between the long aprons
      const cuts = [-lx / 2 + corner, ...crossX.flatMap((c) => [c - t / 2, c + t / 2 + beside]), lx / 2 - corner];
      for (let i = 0; i < cuts.length; i += 2) {
        const u0 = cuts[i], u1 = cuts[i + 1], mid = (u0 + u1) / 2;
        if (u1 - u0 < 40) continue;
        const hb = cornerCleat(A, { name: 'Apron corner cleat', u0, u1, v: yIn, side: -s, z, outside, receive: t, label: 'corner cleat–apron (+ glue)', blocked });
        const yk = yIn - s * HB.b / 2;
        bRects.push([[u0, Math.min(yIn, yIn - s * HB.b)], [u1, Math.max(yIn, yIn - s * HB.b)]]);
        for (const x of series((u1 - u0) / 2, 'width').map((v) => v + mid)) if (hit(x - dS, yk) && hit(x + dS, yk)) for (const dx of [-dS, dS]) hb.lower(x + dx, { receive: tt, label: what });
      }
    }
    // the short cleat stops against the long cleats when those reach over the short apron (thin leg)
    const hy = Math.min(ly / 2 - corner, px < recess + t + HB.b ? yIn0 - HB.b : ly / 2);
    // a narrow side with two corner blocks: no room for a screwdriver between them, and the boards already lie on the long cleats
    const narrow = !k.brackets && !k.dowels && 2 * hy < 130 && top.type === 'boards' && top.direction === 'length';
    if (2 * hy >= 40 && !narrow) {
      const hb = cornerCleat(axes(b, { u: [0, 1, 0], v: [1, 0, 0] }), { name: 'Short apron corner cleat', u0: -hy, u1: hy, v: xIn, side: -s, z, outside, receive: t, label: 'corner cleat–apron (+ glue)' });
      const xk = xIn - s * HB.b / 2;
      bRects.push([[Math.min(xIn, xIn - s * HB.b), -hy], [Math.max(xIn, xIn - s * HB.b), hy]]);
      for (const y of series(hy, 'length')) if (hit(xk, y - dS) && hit(xk, y + dS)) for (const dy of [-dS, dS]) hb.lower(y + dy, { receive: tt, label: what });
    }
  }
  for (const c of crossX) {
    const x = c + t / 2, hy = yIn0 - Math.max(HB.b, beside);
    const cleat = cornerCleat(axes(b, { u: [0, 1, 0], v: [1, 0, 0] }), { name: 'Cross rail corner cleat', u0: -hy, u1: hy, v: x, side: 1, z, outside, receive: t, label: 'corner cleat–cross rail (+ glue)' });
    bRects.push([[x, -hy], [x + HB.b, hy]]);
    for (const q of top.boards) {
      const a0 = Math.max(q.a0 + 12, -hy + 12), a1 = Math.min(q.a1 - 12, hy - 12);
      if (a1 - a0 < 10) continue;
      for (const y of a1 - a0 < 30 ? [(a0 + a1) / 2] : [Math.max(a0, (a0 + a1) / 2 - 13.2), Math.min(a1, (a0 + a1) / 2 + 13.2)]) cleat.lower(y, { receive: tt, label: what });
    }
  }
  return bRects;
}

/** The cross rails between the long aprons: a corner block at each end; the corner cleat beside them comes with the top. */
function crossRails(p, b, k) {
  const { crossX, outside, hp, tz, wz, yo, recess } = k;
  const HB = outside ? CORNER_CLEAT.outside : CORNER_CLEAT.inside, A = axes(b, {}), yIn = yo - recess - tz, z0 = hp - wz;
  for (const c of crossX) {
    b.block({ name: 'Cross rail', section: p.apron, min: [c - tz / 2, -yIn, z0], max: [c + tz / 2, yIn, hp], remark: 'corner blocks at the ends + corner cleat under the boards (glue and screw)' });
    // in a low block the screws in two directions pass above each other
    const x = c + tz / 2, low = lowApron(wz, HB), aside = low ? 8 : 0;
    for (const s of [1, -1]) cornerBlock(A, { from: [x, s * (yIn - 45), z0], to: [x + 45, s * yIn, hp - (low ? 0 : HB.h)], targets: [{ dir: [0, s, 0], thickness: tz, label: 'block–apron', aside }, { dir: [-1, 0, 0], thickness: tz, label: 'block–cross rail', aside: -aside }] });
  }
}

/** Joints apron–leg (dowels or corner blocks) and the side frame. */
function connections(p, b, preset, k) {
  const { outside, dowels, brackets, cleatText, lx, ly, px, py, tt, xo, yo } = k;
  const dowelCounter = { n: 0 };
  const dowelConnection = (long, e, surface, mid, z0, w, t) => {
    const d = t <= 22 ? 8 : 10, Ld = t <= 22 ? 50 : 60, jump = d + 8;
    const zs = [z0 + 15, z0 + w - 15 - jump].map((z) => z + (long ? 0 : jump));
    for (const z of zs) {
      const pos = long ? [e * (surface - Ld / 2), mid, z] : [mid, e * (surface - Ld / 2), z], dir = long ? [e, 0, 0] : [0, e, 0];
      b.hole({ pos, dir, d, L: Ld, label: `dowel Ø${d} × ${Ld} + glue (apron–leg, ${Ld / 2} mm into each part)` });
      dowelCounter.n++;
    }
    const v = long ? (z) => [e * surface, mid, z] : (z) => [mid, e * surface, z];
    b.glueSeamLine(v(z0 + 3), v(z0 + w - 3));
    b.glue(1);
  };
  const A = axes(b, {});
  // 1 or -1: the short apron of that side frame; 'long': the two long aprons between the side frames
  // the corner blocks go on the loose legs first (part 'blocks', for the long aprons at end `ends`): later there is no room for the
  // screwdriver between two blocks; then the apron, screwed through the blocks (part 'apron')
  // the two blocks on a leg, and the two directions in a block, each at their own heights: otherwise the screws meet
  const LOW = [0.2, 0.6], HIGH = [0.4, 0.8];
  const apron = (z0, size, name, withTop, what, part = 'apron', ends = [1, -1]) => {
    const { t, w } = parseSize(size);
    // setback: max 5 mm, but the rail has to stay inside the leg (otherwise the corners clash)
    const recess = Math.max(0, Math.min(5, Math.min(px, py) - t));
    if (t > Math.min(px, py)) { b.message('error', `${name} (${size}) is thicker than the leg – choose a thicker leg.`); return; }
    const dTop = withTop ? [{ dir: [0, 0, 1], thickness: tt, label: `block–${preset.sitting ? 'seat' : 'top'} (from below)` }] : [];
    // corner block per apron end: against the inside of the apron and against the leg (within the shadow of the leg, so the two blocks in a
    // corner do not touch)
    const cleat = (from, to, [toApron, toLeg]) => {
      const kd = Math.min(...[0, 1].map((i) => Math.abs(to[i] - from[i])));
      if (part === 'blocks') cornerBlock(A, { from, to, targets: [toLeg], extra: kd < 44.99 ? { rip: kd, ripCuts: 1 } : {} });
      else blockScrews(A, { from, to, targets: [toApron] });
    };
    // under the top the corner cleats run from leg to leg; the corner blocks end below them
    const HB = outside ? CORNER_CLEAT.outside : CORNER_CLEAT.inside, zk = z0 + w - (withTop && !lowApron(w, HB) ? HB.h : 0);
    for (const s of what === 'long' ? [1, -1] : [what]) {
      const long = what === 'long';
      const y0 = s > 0 ? yo - recess - t : -yo + recess, x0 = s > 0 ? xo - recess - t : -xo + recess;
      if (part === 'blocks' && (brackets || (dowels && withTop))) continue;
      if (part === 'apron') {
        if (long) b.block({ name, section: size, min: [-lx / 2, y0, z0], max: [lx / 2, y0 + t, z0 + w], remark: cleatText(withTop) });
        else b.block({ name: name + ' short', section: size, min: [x0, -ly / 2, z0], max: [x0 + t, ly / 2, z0 + w], remark: cleatText(withTop) });
      }
      const yIn = s > 0 ? y0 : y0 + t, xIn = s > 0 ? x0 : x0 + t;
      const kdY = Math.min(45, py - t - recess), kdX = Math.min(45, px - t - recess);
      if (!brackets) for (const e of ends) {
        if (dowels && withTop) { dowelConnection(long, e, long ? lx / 2 : ly / 2, long ? y0 + t / 2 : x0 + t / 2, z0, w, t); continue; }
        if (long) {
          cleat([e * (lx / 2 - 45), yIn - s * kdY, z0], [e * lx / 2, yIn, zk],
            [{ dir: [0, s, 0], thickness: t, label: `cleat–${name.toLowerCase()}`, at: HIGH }, { dir: [e, 0, 0], thickness: px, label: 'block–leg', at: LOW }]);
        } else {
          cleat([xIn - s * kdX, e * (ly / 2 - 45), z0], [xIn, e * ly / 2, zk],
            [{ dir: [s, 0, 0], thickness: t, label: `cleat–${name.toLowerCase()}`, at: LOW }, { dir: [0, e, 0], thickness: py, label: 'block–leg', at: HIGH }]);
        }
      }
      if (withTop && part === 'apron') {
        zRects.push(long ? [[-lx / 2, y0], [lx / 2, y0 + t]] : [[x0, -ly / 2], [x0 + t, ly / 2]]);
      }
    }
  };
  const zRects = [];
  return { dowelCounter, zRects, apron };
}

/** Bottom rail, the two side frames and the long aprons. */
function frames(p, b, preset, k) {
  const { outside, dowelCounter, dowels, brackets, hp, legs, feet, tz, wz, apron, heavy } = k;
  const railLower = heavy ? '45x45' : '21x43', lathLower = outside ? '28x120' : heavy ? '22x145' : '21x95';
  const zrLower = Math.min(preset.lowerBoardHeight ?? 120, hp * 0.25);
  const withLower = p.lowerBoard && zrLower + parseSize(railLower).w + parseSize(lathLower).t <= hp - wz - 40;
  if (p.lowerBoard && !withLower) b.message('warning', 'No room for a lower shelf under the apron (too low) – omitted.');
  if (brackets) {
    // the aprons and brackets make a frame under the top; the legs come last and come off again
    b.begin('Apron frame', 'two short and two long aprons joined by a steel bracket in every corner', { perKind: true });
    for (const sx of [1, -1]) apron(hp - wz, p.apron, 'Apron', true, sx);
    apron(hp - wz, p.apron, 'Apron', true, 'long');
    legBrackets(b, k);
    b.end();
    for (const sx of [1, -1]) { legs(sx); feet(sx); }
    return { lathLower, withLower, railLower, zrLower };
  }
  // first the two side frames (2 legs + short apron [+ short bottom rail] with corner blocks), then the long aprons
  for (const sx of [1, -1]) {
    b.begin('Side frame', `${preset.rails ? 'foot rail with dowels, ' : ''}2 legs + short apron${withLower ? ' + short lower rail' : ''}, ${dowels ? 'apron with dowels + glue' + (withLower ? ', lower rail with corner blocks' : '') : 'corner blocks glued and screwed'}`);
    preset.rails?.side(p, b, k, sx);                     // dowelled at both ends: before the legs
    legs(sx);
    for (const what of [sx, 'long']) {
      apron(hp - wz, p.apron, 'Apron', true, what, 'blocks', what === 'long' ? [sx] : undefined);
      if (withLower) apron(zrLower, railLower, 'Bottom rail', false, what, 'blocks', what === 'long' ? [sx] : undefined);
    }
    apron(hp - wz, p.apron, 'Apron', true, sx);
    if (withLower) apron(zrLower, railLower, 'Bottom rail', false, sx);
    feet(sx);
    b.end();
  }
  preset.rails?.long(p, b, k);                           // dowelled too: they join the two frames before the aprons do
  apron(hp - wz, p.apron, 'Apron', true, 'long');
  if (dowelCounter.n) b.article('woodDowel', dowelCounter.n, `dowels Ø${tz <= 22 ? 8 : 10} apron–leg (fluted, with wood glue)`);
  return { lathLower, withLower, railLower, zrLower };
}

/** Boards of the top between the fixed screw positions: from below through the corner cleat or the apron. */
function topFasten(p, b, preset, k) {
  const { H, bRects, top, outside, hp, nTop0, nTop1, tt, wz, zRects } = k;
  const HBb = outside ? CORNER_CLEAT.outside : CORNER_CLEAT.inside;
  let nLegDowel = 0;
  for (const d of b.parts.slice(nTop0, nTop1)) {
    if (b.fastening.some((f) => f.pos && inside(d, f.pos.map((v, i) => v + f.dir[i] * (f.L - 2))))) continue;
    const pts = [...d.lower, ...d.upper], lo = [0, 1].map((i) => Math.min(...pts.map((q) => q[i]))), hi = [0, 1].map((i) => Math.max(...pts.map((q) => q[i])));
    const surfaces = (rects, edge) => rects.map(([r0, r1]) => [[0, 1].map((i) => Math.max(lo[i], r0[i]) + edge), [0, 1].map((i) => Math.min(hi[i], r1[i]) - edge)]).filter(([a0, a1]) => a0[0] <= a1[0] && a0[1] <= a1[1]);
    // a thick loose board that hardly reaches the corner cleat: through the apron, in the middle of the board, and along the whole length
    const thick = tt > 28 && top.type === 'boards', atBatten = surfaces(bRects, thick ? 14 : 8);
    const [rects, receive, toward] = atBatten.length ? [atBatten, HBb.h, 'corner cleat'] : [surfaces(zRects, 7), wz, 'apron'];
    // glued top: a board outside the cleat is glued to its neighbours – no long screw through the apron
    if (!atBatten.length && top.type === 'glued') continue;
    let n = 0;
    // when the board only lies on the ends of the legs (thick leg, narrow board): a dowel + glue in every leg
    if (!rects.length) {
      const dd = tt >= 28 ? 10 : 8, inTop = Math.min(25, tt - 6);
      for (const pt of b.parts.filter((q) => q.name === 'Leg')) {
        const qs = [...pt.lower, ...pt.upper], plo = [0, 1].map((i) => Math.min(...qs.map((q) => q[i]))), phi = [0, 1].map((i) => Math.max(...qs.map((q) => q[i])));
        const o0 = [0, 1].map((i) => Math.max(lo[i], plo[i])), o1 = [0, 1].map((i) => Math.min(hi[i], phi[i]));
        if (o1[0] - o0[0] < 2 * dd || o1[1] - o0[1] < 2 * dd) continue;
        b.hole({ pos: [(o0[0] + o1[0]) / 2, (o0[1] + o1[1]) / 2, hp - 25], dir: [0, 0, 1], d: dd, L: 25 + inTop, label: `dowel Ø${dd} + glue (${preset.sitting ? 'seat board' : 'top board'} on the leg, ${inTop} mm in the board)` });
        nLegDowel++;
      }
      continue;
    }
    const size = ([a0, a1]) => Math.max(a1[0] - a0[0], a1[1] - a0[1]), main = [...rects].sort((q, r) => size(r) - size(q))[0];
    if (thick && !atBatten.length && size(main) > 300) {
      const [a0, a1] = main, along = a1[0] - a0[0] >= a1[1] - a0[1] ? 0 : 1, m = Math.ceil((size(main) - 80) / 400) + 1;
      for (let i = 0; i < m; i++) {
        const c = [0, 1].map((j) => (j === along ? a0[j] + 40 + (i * (size(main) - 80)) / (m - 1) : (a0[j] + a1[j]) / 2));
        b.screw({ fromRear: true, pos: [c[0], c[1], H], dir: [0, 0, -1], through: tt, receive, type: outside ? 'deckScrew' : 'woodScrew', label: `${preset.sitting ? 'seat' : 'sheet'}–${toward}` });
      }
      continue;
    }
    for (const [a0, a1] of rects) {
      // two screws per board: on one cleat apart along the cleat, otherwise one per cleat/apron
      const long = a1[0] - a0[0] >= a1[1] - a0[1] ? 0 : 1, piece = a1[long] - a0[long];
      const positions = rects.length === 1 && piece >= 40 ? [a0[long] + piece * 0.25, a0[long] + piece * 0.75] : [(a0[long] + a1[long]) / 2];
      for (const q of positions) {
        const c = [0, 1].map((i) => (i === long ? q : (a0[i] + a1[i]) / 2));
        b.screw({ fromRear: true, pos: [c[0], c[1], H], dir: [0, 0, -1], through: tt, receive, type: outside ? 'deckScrew' : 'woodScrew', label: `${preset.sitting ? 'seat' : 'top'}–${toward}` });
        n++;
      }
      if (n >= 2 && top.type === 'boards') break;
    }
  }

  if (nLegDowel) { b.article('woodDowel', nLegDowel, 'dowels top board–leg (with wood glue)'); b.glue(nLegDowel); }
}

/** Bottom shelf. */
function lowerBoard(p, b, preset, k) {
  const { outside, lathLower, ly, withLower, px, py, railLower, recess, xo, yo, apron, zrLower } = k;
  if (withLower) lowerBoard();
  function lowerBoard() {
    const rail = railLower, lath = lathLower, zr = zrLower;
    const { w: wr } = parseSize(rail);
    const { t: ts, w: ws } = parseSize(lath);
    apron(zr, rail, 'Bottom rail', false, 'long');
    const zTop = zr + wr;
    const insideX = 2 * xo - 2 * px;
    const g = outside ? 8 : 5;                                  // gap between the slats
    const n = insideX >= 60 ? Math.ceil((insideX + g) / (ws + g) - 1e-6) : 0;   // bottom shelf completely filled
    if (n < 1) b.message('warning', 'No room for a lower board between the legs – left out.');
    const wl = Math.min(ws, (insideX - (n - 1) * g) / n);         // rip the slats to width if necessary
    const sp = n > 1 ? (insideX - n * wl) / (n - 1) : 0;
    const ly2 = 2 * yo - 2 * recess;
    const shelfScrew = (x, y) => b.screw({ fromRear: true, pos: [x, y, zTop + ts], dir: [0, 0, -1], through: ts, receive: wr, type: outside ? 'deckScrew' : 'woodScrew', label: 'lower shelf–bottom rail' });
    const groupsLath = outside ? ['deckingBoards', 'pressureTreated', 'panel'] : undefined;
    for (let i = 0; i < n; i++) {
      const x0 = -insideX / 2 + i * (wl + sp) + (n === 1 ? (insideX - wl) / 2 : 0);
      b.block({ name: 'Lower shelf slat', visible: 'upper', section: lath, groups: groupsLath, rip: wl < ws - 0.01 ? wl : undefined, ripCuts: 1, min: [x0, -ly2 / 2, zTop], max: [x0 + wl, ly2 / 2, zTop + ts] });
      for (const s2 of [1, -1]) for (const f of wl >= 70 ? [0.25, 0.75] : [0.5]) shelfScrew(x0 + f * wl, s2 * (ly2 / 2 - parseSize(rail).t / 2));
    }
    // the shelf runs on between the legs up to the short bottom rails: one narrow board at each end, on the rail and its corner blocks
    const { t: tr } = parseSize(rail), rr = Math.max(0, Math.min(recess, Math.min(px, py) - tr)), xa = insideX / 2 + g, xb = xo - rr, we = xb - xa, hy = ly / 2 - 2;
    if (n >= 1 && we >= tr) for (const s of [-1, 1]) {
      b.block({ name: 'Lower shelf end board', visible: 'upper', section: lath, groups: groupsLath, rip: we < ws - 0.01 ? we : undefined, ripCuts: 1, min: [s > 0 ? xa : -xb, -hy, zTop], max: [s > 0 ? xb : -xa, hy, zTop + ts], remark: 'between the legs, on the short bottom rail' });
      const m = Math.max(hy * 0.5, hy - 70), ns = Math.max(2, Math.ceil((2 * m) / 300) + 1);
      for (let i = 0; i < ns; i++) shelfScrew(s * (xb - tr / 2), -m + (2 * m * i) / (ns - 1));
    }
    if (n > 1 && sp > 40) b.message('info', `Gap between the lower laths is ${Math.round(sp)} mm.`);
    if (n >= 1) b.bending({ name: 'Lower shelf slat', L: ly, t: ts, w: wl, n: 1, P: 300 });
  }
}

/** Strength, sizes, info and steps. */
function strengthAndInfo(p, b, preset, k) {
  const { B, H, L, top, outside, dowels, brackets, hp, lx, px, py, recess, tt, tz, wz, xo, yo, crossX } = k;
  if (preset.handHole && p.handHole && top.type !== 'sheet') {
    // hand hole in the seat: 2 holes Ø30 (70 centres), saw out between them, in one board, with free space below for the hand (not above an apron
    // or block)
    const alongX = top.direction === 'length';
    const candidate = top.type === 'boards' ? top.boards.filter((q) => q.a1 - q.a0 >= 70).map((q) => (q.a0 + q.a1) / 2) : [0, -40, 40, -80, 80];
    candidate.sort((q, r) => Math.abs(q) - Math.abs(r));
    const free = (P) => [0, 1, 2].every((t) => { const q = [P[0], P[1], H - tt - 5 - t * 15]; return !b.parts.some((d) => d.surfaces.every((v) => (q[0] - v.c[0]) * v.n[0] + (q[1] - v.c[1]) * v.n[1] + (q[2] - v.c[2]) * v.n[2] <= 0)); });
    const pos = (mid, d) => (alongX ? [d, mid, H] : [mid, d, H]);
    const mid = candidate.find((m) => [-50, 0, 50].every((d) => free(pos(m, d))));
    if (mid === undefined) b.adjusted('No hand hole: there is no free spot under the seat (apron or boards too narrow).');
    else b.hole({ pos: pos(mid, -35), to: pos(mid, 35), dir: [0, 0, -1], d: 30, L: tt, label: 'hand hole 30 × 100 (2× Ø30 centre to centre 70, cut out in between, round the edges)' });
  }
  const load = preset.load ?? { P: 500, name: 'seated child / heavy pot' };
  // loose boards carry in their own direction; a glued top/sheet rests on all four aprons → shortest span
  const spanTop = top.type === 'boards' ? (top.direction === 'length' ? (2 * xo) / (crossX.length + 1) : 2 * yo) : Math.min(2 * xo, 2 * yo);
  b.bending({ name: `${top.type === 'boards' ? (preset.sitting ? 'Seat board' : 'Top board') : preset.sitting ? 'Seat' : 'Table top'} (${load.name})`, L: spanTop, t: tt, w: top.wStrength ?? 300, n: top.type === 'boards' ? 2 : 1, P: load.P });
  b.bending({ name: `Long apron (${load.name})`, L: lx, t: wz, w: tz, n: 2, P: load.P });
  if (crossX.length) b.bending({ name: `Cross rail (${load.name})`, L: 2 * yo, t: wz, w: tz, n: 1, P: load.P });
  // the centre of gravity of someone sitting on the end is ± 150 mm inside the edge
  if (preset.sitting) b.tilt({ name: 'sit on the end', P: 1000, armLoad: Math.max(0, L / 2 - 150 - xo), armWeight: xo, advice: 'Smaller overhang at the short sides.' });
  if (preset.sitting) b.tilt({ name: 'leaning over the edge (15 kg sideways at seat height, with a person of 80 kg)', P: PUSH, armLoad: H, armWeight: Math.min(xo, yo), extraKg: PERSON, advice: 'Larger seat or a lower stool.' });

  if (preset.feet) b.tilt({ name: 'pushing sideways while you scrape or file (60 N at working height)', P: 60, armLoad: H, armWeight: footHalf(p, preset), extraKg: 4, advice: 'Make the bench lower or wider.' });

  preset.na?.(p, b, { xo, yo, px, py, hp, H, tt, L, B, outside });

  // ---- sizes ----
  b.size('front', [-L / 2, 0, H], [L / 2, 0, H], 'h', 'upper', 0);
  b.size('front', [-xo, 0, 0], [xo, 0, 0], 'h', 'lower', 0);
  b.size('front', [-L / 2, 0, 0], [-L / 2, 0, H], 'v', 'left', 0);
  b.size('front', [-L / 2, 0, hp - wz], [-L / 2, 0, hp], 'v', 'left', 1);
  b.size('side', [0, -B / 2, H], [0, B / 2, H], 'h', 'upper', 0);
  const yFloor = preset.feet ? footHalf(p, preset) : yo;
  b.size('side', [0, -yFloor, 0], [0, yFloor, 0], 'h', 'lower', 0);
  b.size('upper', [-L / 2, -B / 2, H], [-L / 2, B / 2, H], 'v', 'left', 0);

  b.infoLine('Outside dimension (L × W × H)', `${Math.round(L)} × ${Math.round(Math.max(B, preset.feet ? 2 * yFloor : 0))} × ${H} mm`);
  if (preset.info) for (const [k, v] of preset.info(p, L, B)) b.infoLine(k, v);

  b.step('Cut legs, apron and (if chosen) lower rails and slats according to the cut list. Sand everything before assembly (K120).');
  const crossText = `Glue and screw the cross rail${crossX.length > 1 ? 's' : ''} between the long aprons with a corner block at each end, top flush: with the corner cleat${crossX.length > 1 ? 's that come against them they tie' : ' that comes against it it ties'} the loose boards together, so that no board sags on its own.`;
  const ring = `Lay the ${preset.sitting ? 'seat surface' : 'top'} with the good side down on a blanket, mark the underframe on it and screw the corner cleats onto it from below, with a strip of card between cleat and apron line so the frame slides in (with a glued top, make the holes in the cleats oval across the grain, so that the top can move).`;
  const turned = 'Put the underframe upside down into the ring of corner cleats and glue and screw the cleats sideways to the aprons, from inside.';
  if (brackets) {
    b.step('Saw the corner cleats (pine 21 × 33); they stop short of the brackets.');
    b.step(ring);
    b.step('Lay the aprons upside down on a flat floor round four scraps of leg and screw a bracket into every corner, 5 mm below the top edge. Check that the diagonals are equal.');
    if (crossX.length) b.step(crossText);
    b.step(turned);
    b.step('Plane the inner corner of every leg flat over the height of the bracket, 12 mm wide. Mark the holes through your own bracket, drill them Ø6 and 50 mm deep, square to that flat, and turn the hanger bolts in with two nuts locked against each other.');
    b.step('Put the legs in the corners with the bolts through the brackets and tighten the nuts: the legs are pulled against the aprons. Tighten them again after the first winter.');
    b.step('Finish according to the finishing list.');
    return;
  }
  b.step(ring);
  if (dowels) {
    const dd = tz <= 22 ? 8 : 10, Ld = tz <= 22 ? 50 : 60;
    b.step(`Saw the corner cleats (pine 21 × 33, from leg to leg)${p.lowerBoard ? ' and the corner blocks for the bottom rails' : ''}. Drill the dowel holes Ø${dd} with a dowel jig or centre points, ${Ld / 2 + 2} mm deep in the end grain of the apron and in the leg; those of the short and the long apron are ${dd + 8} mm apart in height, so that they do not meet in the leg.`);
    b.step(`Make two side frames: 2 legs + short apron${p.lowerBoard ? ' (+ short bottom rail with corner blocks)' : ''}, apron ${recess} mm back from the outside of the leg (spacer block). Glue in the holes and on the end grain, dowels in, clamp until the glue is dry.`);
  } else {
    b.step(`Saw the corner blocks (45 × 45, ripped to thickness if needed) and the corner cleats (${outside ? 'batten 28 × 45' : 'pine 21 × 33'}, from leg to leg; the corner blocks end below them). Pre-drill them: across to apron and leg, and the cleats also vertically for the screws to the ${preset.sitting ? 'seat surface' : 'top'}.`);
    b.step(`Glue and screw the corner blocks on the loose legs first, 2 screws each, with an offcut of the apron as a spacer and the apron ${recess} mm back from the outside of the leg: later there is no room for the screwdriver between two blocks.`);
    if (preset.rails) b.step(preset.rails.steps[0]);
    b.step('Make two side frames: put the short apron (and the short lower rail) between two legs against the blocks, and screw it on from inside through the blocks, 2 screws per end, + glue.');
  }
  if (preset.feet) b.step('Lay each side frame on its side and screw a cross foot under the two legs: pre-drill Ø4 in the end grain, two screws per leg.');
  if (preset.rails) b.step(preset.rails.steps[1]);
  b.step(dowels ? 'Join both side frames with the long aprons. Check for square (equal diagonals) before the glue sets.' : 'Join both side frames with the long aprons, screwed through the blocks as well. Check for square (equal diagonals) before the glue sets.');
  if (crossX.length) b.step(crossText);
  if (p.lowerBoard) b.step('Screw the lower shelf slats on from below through the lower rails (pre-drill).');
  b.step(turned);
  if (preset.lastStep) b.step(preset.lastStep);
  b.step('Finish according to the finishing list.');
}
