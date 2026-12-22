// Werkbank: poten met regels die aan de buitenkant op de poten geschroefd
// worden (sterk, eenvoudig), tussenregels onder het blad, optionele onderplank.
import { distributeBoards } from '../blocks/distribute.js';
import { parseSize } from '../core/catalogue.js';
import { inside } from '../core/geo.js';
import { topParameters, topThickness, buildTop, atTop, boardCentres } from '../blocks/top.js';
import { finishParameter } from '../blocks/parameters.js';
import { axes, cornerCleat, CORNER_CLEAT } from '../blocks/basis.js';

export default {
  id: 'workbench',
  category: 'Workshop',
  name: 'Workbench',
  sv: 'Arbetsbänk',
  outside: false,
  description: 'Sturdy workbench of structural timber: rails screwed onto the legs, top of glued beams, loose boards or sheet, with lower shelf. The first project – you build the rest on that.',
  parameters: [
    { id: 'length', label: 'Length', group: 'Dimensions', type: 'number', unit: 'mm', min: 900, max: 2700, step: 50, defaultValue: 1600 },
    { id: 'depth', label: 'Depth', group: 'Dimensions', type: 'number', unit: 'mm', min: 450, max: 900, step: 10, defaultValue: 650 },
    { id: 'height', label: 'Working height', group: 'Dimensions', type: 'number', unit: 'mm', min: 750, max: 1050, step: 10, defaultValue: 900, hint: 'rule of thumb: wrist height with arms hanging' },
    { id: 'overhang', label: 'Top overhang', group: 'Dimensions', type: 'number', unit: 'mm', min: 0, max: 100, step: 5, defaultValue: 40, hint: 'handy for clamping to the top' },
    ...topParameters({ inside: true, defaultValueType: 'glued', defaultValueSection: '45x145', sectionList: [
      ['45x145', 'structuralTimber'], ['45x120', 'structuralTimber'], ['45x95', 'structuralTimber'], ['21x118', 'planed pine'], ['22x145', 'baspanel (rough)']] }).map((x) => (x.id === 'topDirection' ? { ...x, defaultValue: 'length' } : x)),
    { id: 'leg', label: 'Legs', group: 'Base', type: 'choice', defaultValue: '45x95', options: [{ value: '45x95', label: '45 × 95 mm' }, { value: '70x70', label: '70 × 70 mm' }, { value: '95x95', label: '95 × 95 mm' }] },
    { id: 'rail', label: 'Rails', group: 'Base', type: 'choice', defaultValue: '45x95', options: [{ value: '45x95', label: '45 × 95 mm' }, { value: '45x120', label: '45 × 120 mm' }, { value: '45x145', label: '45 × 145 mm' }] },
    { id: 'lowerBoard', label: 'Lower shelf', group: 'Base', type: 'tick', defaultValue: true },
    finishParameter('none', { group: 'Finish' }),
  ],
  groups: () => ['structural', 'planed', 'panel'],
  fixMat: () => 'galvanised',

  build(p, b) {
    const H = p.height, ov = p.overhang;
    const { t: tl, w: wl } = parseSize(p.leg);           // poot: wl langs X, tl langs Y
    const { t: tr, w: wr } = parseSize(p.rail);           // regel: tr dik, wr hoog
    const tt = topThickness(p);
    const hp = H - tt;

    // ---- blad ----
    // dunne losse planken: de buitenste plank moet tot op het hoekbalkje reiken (aan de korte kant over de poot
    // heen, aan de lange kant over de regel) – dan blijven de buitenste planken vol en komt de gerepte in het midden
    const reach = tt <= 28 ? (p.topDirection === 'width' ? wl - CORNER_CLEAT.inside.b : tr) + 22 : 0;
    const nTop0 = b.parts.length;
    const top = buildTop(b, p, { x0: -p.length / 2, x1: p.length / 2, y0: -p.depth / 2, y1: p.depth / 2, z: hp, overhang: p.overhang + Math.max(0, reach - 30) });
    const nTop1 = b.parts.length;
    const L = top.x1 - top.x0, B = top.y1 - top.y0;
    let ovX = ov, ovY = ov;
    if (top.type === 'boards') { // buitenste plank moet op een regel rusten
      const pl = top.boards, wpl = Math.min(pl[0].a1 - pl[0].a0, pl[pl.length - 1].a1 - pl[pl.length - 1].a0);   // buitenste planken
      // ≥ 35 mm van de buitenste plank op de regel; dunne planken ook ≥ 22 mm op het hoekbalkje (zie onder)
      const thinP = tt <= 28, hbB = CORNER_CLEAT.inside.b;
      const maxY = Math.max(0, Math.floor(Math.min(wpl - 35, thinP ? wpl - tr - 22 : Infinity)));
      const maxX = Math.max(0, Math.floor(Math.min(wpl - 35, thinP ? wpl - wl + hbB - 22 : Infinity)));
      if (top.direction === 'length' && ov > maxY) { ovY = maxY; b.adjusted(`Overhang at the long sides limited to ${maxY} mm (outermost board must rest on the rail${thinP ? ' and the corner cleat' : ''}).`); }
      if (top.direction === 'width' && ov > maxX) { ovX = maxX; b.adjusted(`Overhang at the short sides limited to ${maxX} mm (outermost board must rest on the rail${thinP ? ' and the corner cleat' : ''}).`); }
    }
    const X = L / 2 - ovX, Y = B / 2 - ovY;                // buitenkant regels
    if (X - wl - tr < 150 || Y - tr - tl < 40) { b.message('error', 'Workbench too small for these legs and rails.'); b.abort(); return; }

    // ---- poten ----
    const legs = (sx) => { for (const sy of [1, -1]) {
      const x0 = sx > 0 ? X - wl : -X, y0 = sy > 0 ? Y - tr - tl : -(Y - tr);
      b.block({ name: 'Leg', section: p.leg, min: [x0, y0, 0], max: [x0 + wl, y0 + tl, hp] });
    } };

    // ---- regels (boven en onder) ----
    const zb = 150;
    const xInner = X - wl - tr;                             // hart korte regel = xInner + tr/2
    const span = 2 * xInner;
    const nMid = Math.max(0, Math.ceil(span / 800) - 1);
    const midX = Array.from({ length: nMid }, (_, i) => -xInner + ((i + 1) * span) / (nMid + 1) - tr / 2);
    const upperRails = []; // [x0,x1,y0,y1] voetafdruk voor bladschroeven
    // korte regel van zijframe s: tegen de binnenkant van de poten, door de poot heen geschroefd
    const short = (s, z0, nameK, withMiddle) => {
      const x0 = s > 0 ? xInner : -xInner - tr;
      b.block({ name: nameK, section: p.rail, min: [x0, -(Y - tr), z0], max: [x0 + tr, Y - tr, z0 + wr] });
      if (withMiddle) upperRails.push([x0, x0 + tr, -(Y - tr), Y - tr]);
      for (const sy of [1, -1]) for (const dz of [-0.25, 0.25])
        b.screw({ pos: [s * X, sy * (Y - tr - tl / 2), z0 + wr / 2 + dz * wr], dir: [-s, 0, 0], through: wl, receive: tr, insertion: 40, type: 'structuralScrew6', label: 'leg–short rail' });
    };
    // lange regels aan de buitenkant op de poten, ook in de kopse kant van de korte regels geschroefd
    const lang = (z0, nameL, withMiddle) => {
      for (const s of [1, -1]) {
        const y0 = s > 0 ? Y - tr : -Y;
        b.block({ name: nameL, section: p.rail, min: [-X, y0, z0], max: [X, y0 + tr, z0 + wr], remark: 'screwed onto the legs (outside)' });
        if (withMiddle) upperRails.push([-X, X, y0, y0 + tr]);
        // lange regel → poot: 2 schroeven per kruising
        for (const sx of [1, -1]) for (const dz of [-0.25, 0.25])
          b.screw({ pos: [sx * (X - wl / 2), s * Y, z0 + wr / 2 + dz * wr], dir: [0, -s, 0], through: tr, receive: tl, type: 'structuralScrew6', label: 'long rail–leg' });
        for (const sx of [1, -1]) for (const dz of [-0.25, 0.25]) {
          const x0 = sx > 0 ? xInner : -xInner - tr;
          b.screw({ pos: [x0 + tr / 2, s * Y, z0 + wr / 2 + dz * wr], dir: [0, -s, 0], through: tr, receive: 80, type: 'structuralScrew6', label: 'long rail–short rail' });
        }
      }
      if (withMiddle) for (const x0 of midX) {
        b.block({ name: 'Intermediate rail', section: p.rail, min: [x0, -(Y - tr), z0], max: [x0 + tr, Y - tr, z0 + wr] });
        upperRails.push([x0, x0 + tr, -(Y - tr), Y - tr]);
        for (const sy of [1, -1]) for (const dz of [-0.25, 0.25])
          b.screw({ pos: [x0 + tr / 2, sy * Y, z0 + wr / 2 + dz * wr], dir: [0, -sy, 0], through: tr, receive: 80, type: 'structuralScrew6', label: 'long rail–intermediate rail' });
      }
    };
    // eerst de twee zijframes (2 poten + korte regel boven [+ onder]), dan de lange regels
    for (const sx of [1, -1]) {
      b.begin('Side frame', `2 legs + short top rail${p.lowerBoard ? ' and bottom' : ''}, screwed through the leg`);
      legs(sx);
      short(sx, hp - wr, 'Short top rail', true);
      if (p.lowerBoard) short(sx, zb, 'Short bottom rail', false);
      b.end();
    }
    lang(hp - wr, 'Long top rail', true);
    if (p.lowerBoard) lang(zb, 'Long bottom rail', false);

    const k = { B, H, L, X, Y, top, upperRails, hp, midX, nTop0, nTop1, nMid, tl, tr, tt, wl, wr, xInner, zb };
    Object.assign(k, topFasten(p, b, k));
    lowerBoard(p, b, k);
    strengthAndInfo(p, b, k);
  },
};

/** Blad op de regels: dun blad van onderaf door hoekbalkjes, dik blad met een lange schroef door de regel. */
function topFasten(p, b, k) {
  const { H, X, Y, top, upperRails, hp, midX, nTop0, nTop1, tl, tr, tt, wr, xInner } = k;
  const thin = tt <= 28, hb = CORNER_CLEAT.inside;
  const carriers = thin ? [] : upperRails;
  if (thin) {
    const yB = Y - tr - hb.b - 2;
    // korte regels: balkje aan de buitenkant, tussen de poten – daar ligt de buitenste plank (boven poot en regel)
    const yP = Y - tr - tl - 2;
    const dw = [[xInner + tr, 1, yP], [-xInner - tr, -1, yP], ...midX.map((x0) => [x0 + tr, 1, yB])];
    for (const [v, side, half] of dw) {
      cornerCleat(axes(b, { u: [0, 1, 0], v: [1, 0, 0] }), { name: 'Short top rail corner cleat', u0: -half, u1: half, v, side, z: hp, outside: false, receive: tr, label: 'corner cleat–top rail (+ glue)' });
      carriers.push([Math.min(v, v + side * hb.b), Math.max(v, v + side * hb.b), -half, half]);
    }
    // lange balkjes in stukken tussen de tussenregels (+ hun balkje)
    const cuts = midX.map((x0) => [x0, x0 + tr + hb.b]).sort((a, c) => a[0] - c[0]);
    let x = -xInner;
    for (const [c0, c1] of [...cuts, [xInner, xInner]]) {
      if (c0 - x >= 60) for (const sy of [1, -1]) {
        cornerCleat(axes(b), { name: 'Top rail corner cleat', u0: x, u1: c0, v: sy * (Y - tr), side: -sy, z: hp, outside: false, receive: tr, label: 'corner cleat–top rail (+ glue)' });
        carriers.push([x, c0, ...(sy > 0 ? [Y - tr - hb.b, Y - tr] : [-(Y - tr), -(Y - tr) + hb.b])]);
      }
      x = c1;
    }
  }
  const atRail = (x, y) => carriers.some(([a0, a1, c0, c1]) => x >= a0 + 8 && x <= a1 - 8 && y >= c0 + 8 && y <= c1 - 8);
  const screwTop = (x, y) => {
    let [x2, y2] = atTop(top, x, y);
    // verlijmd blad: niet precies op een lijmnaad schroeven
    if (top.type === 'glued') for (const q of top.boards) {
      const along = top.direction === 'length', v = along ? y2 : x2;
      for (const seam of [q.a0, q.a1]) if (Math.abs(v - seam) < 12) { const v2 = seam + (v >= seam ? 12 : -12); if (along) y2 = v2; else x2 = v2; }
    }
    if (!atRail(x2, y2)) return;
    b.screw({ fromRear: true, pos: [x2, y2, H], dir: [0, 0, -1], through: tt, receive: thin ? hb.h : wr, type: thin ? 'woodScrew' : 'structuralScrew5', label: thin ? 'sheet–corner cleat' : 'sheet–rail' });
  };
  const perBoardX = top.type === 'boards' && top.direction === 'width';
  const perBoardY = top.type === 'boards' && top.direction === 'length';
  const xs = perBoardX ? boardCentres(top).map((x) => Math.min(Math.max(x, -X + 12), X - 12)) : Array.from({ length: Math.max(2, Math.round((2 * X) / 300)) }, (_, i) => -X + 60 + (i * (2 * X - 120)) / Math.max(1, Math.round((2 * X) / 300) - 1));
  for (const x of xs) for (const s of [1, -1]) screwTop(x, s * (thin ? Y - tr - hb.b / 2 : Y - tr / 2));
  const cross = thin ? [-xInner - tr - hb.b / 2, xInner + tr + hb.b / 2, ...midX.map((x) => x + tr + hb.b / 2)] : [-xInner - tr / 2, xInner + tr / 2, ...midX.map((x) => x + tr / 2)];
  const ys = perBoardY ? boardCentres(top).map((y) => Math.min(Math.max(y, -Y + 12), Y - 12)) : [-(Y - tr) / 2, (Y - tr) / 2];
  for (const x of cross) for (const y of ys) screwTop(x, y);
  // planken die tussen deze posities vallen: 2 schroeven door de drager (balkje of regel) eronder
  for (const d of b.parts.slice(nTop0, nTop1)) {
    if (b.fastening.some((f) => f.pos && inside(d, f.pos.map((v, i) => v + f.dir[i] * (f.L - 2))))) continue;
    const pts = [...d.lower, ...d.upper], lo = [0, 1].map((i) => Math.min(...pts.map((q) => q[i]))), hi = [0, 1].map((i) => Math.max(...pts.map((q) => q[i])));
    const vl = carriers.map(([a0, a1, c0, c1]) => [[Math.max(lo[0], a0) + 9, Math.max(lo[1], c0) + 9], [Math.min(hi[0], a1) - 9, Math.min(hi[1], c1) - 9]]).filter(([q0, q1]) => q0[0] <= q1[0] && q0[1] <= q1[1]);
    let n = 0;
    for (const [q0, q1] of vl) {
      const lang = q1[0] - q0[0] >= q1[1] - q0[1] ? 0 : 1, piece = q1[lang] - q0[lang];
      for (const t of vl.length === 1 && piece >= 40 ? [0.25, 0.75] : [0.5]) {
        const c = [0, 1].map((i) => (i === lang ? q0[i] + t * piece : (q0[i] + q1[i]) / 2));
        b.screw({ fromRear: true, pos: [c[0], c[1], H], dir: [0, 0, -1], through: tt, receive: thin ? hb.h : wr, type: thin ? 'woodScrew' : 'structuralScrew5', label: thin ? 'sheet–corner cleat' : 'sheet–rail' });
        n++;
      }
      if (n >= 2) break;
    }
  }
  return { thin };
}

/** Onderplank op hoekbalkjes tegen de onderregels. */
function lowerBoard(p, b, k) {
  const { X, Y, tr, wl, wr, xInner, zb } = k;
  if (p.lowerBoard) {
    const zTop = zb + wr, tsP = 22, wsP = 145;
    // hoekbalkje (grenen 21 × 33) tegen de binnenkant van elke lange onderregel, tussen de korte regels: de
    // onderplanken van onderaf door het balkje – geen 100 mm door de regel
    // ook tegen de binnenkant van de korte onderregels, tussen de balkjes van de lange regels
    const yK = Y - tr - CORNER_CLEAT.inside.b - 2;
    const hbK = [1, -1].map((sx) => /** @type {[number, ReturnType<typeof cornerCleat>]} */ ([sx, cornerCleat(axes(b, { u: [0, 1, 0], v: [1, 0, 0] }), { name: 'Short bottom rail corner cleat', u0: -yK, u1: yK, v: sx * xInner, side: -sx, z: zTop, outside: false, receive: tr, label: 'corner cleat–bottom rail (+ glue)' })]));
    const hbs = [1, -1].map((sy) => cornerCleat(axes(b), { name: 'Bottom rail corner cleat', u0: -xInner, u1: xInner, v: sy * (Y - tr), side: -sy, z: zTop, outside: false, receive: tr, label: 'corner cleat–bottom rail (+ glue)' }));
    for (const q of distributeBoards(-(X - wl), X - wl, wsP, 5, 80)) {   // geen strook < 80 mm: de buitenste plank ligt dan over het balkje
      const x0 = q.a0, wq = q.a1 - q.a0;
      b.block({ name: 'Lower shelf', visible: 'upper', section: '22x145', rip: q.rip, ripCuts: 1, min: [x0, -Y, zTop], max: [x0 + wq, Y, zTop + tsP] });
      const a0 = Math.max(x0 + 10, -xInner + 15), a1 = Math.min(x0 + wq - 10, xInner - 15);
      if (a1 >= a0) for (const hb of hbs) for (const x of a1 - a0 >= 30 ? [a0 + 0.15 * (a1 - a0), a1 - 0.15 * (a1 - a0)] : [(a0 + a1) / 2]) hb.lower(x, { receive: tsP, label: 'lower shelf–corner cleat (from below)' });
      // buitenste planken (boven de korte onderregel): door het balkje tegen de korte regel
      for (const [sx, hk] of hbK) {
        const lo = Math.max(x0 + 4, sx > 0 ? xInner - hk.b + 3 : -xInner + 3), hi = Math.min(x0 + wq - 4, sx > 0 ? xInner - 3 : -xInner + hk.b - 3);
        if (hi >= lo) for (const y of [-yK / 2, yK / 2]) hk.lower(y, { receive: tsP, label: 'lower shelf–corner cleat (from below)', dv: (lo + hi) / 2 - sx * (xInner - hk.b / 2) });
      }
    }
    b.bending({ name: 'Lower shelf (heavy machine 50 kg)', L: 2 * Y - tr, t: tsP, w: wsP, n: 1, P: 500, duration: 'long' });
  }
}

/** Sterkte, maten, info en bouwstappen. */
function strengthAndInfo(p, b, k) {
  const { B, H, L, X, Y, top, thin, midX, nMid, tr, tt, wl, wr, xInner, zb } = k;
  const steps = [-xInner, ...midX.map((x) => x + tr / 2), xInner].sort((a, c) => a - c);
  let maxField = 0; for (let i = 1; i < steps.length; i++) maxField = Math.max(maxField, steps[i] - steps[i - 1]);
  const spanTop = top.type === 'boards' ? (top.direction === 'width' ? 2 * Y - tr : maxField) : Math.min(maxField, 2 * Y - tr);
  b.bending({ name: 'Leaf (100 kg / hammer in the middle of a span)', L: spanTop, t: tt, w: top.wStrength ?? 300, n: top.type === 'boards' ? 2 : 1, P: 1000 });
  b.bending({ name: 'Long top rail', L: 2 * (X - wl), t: wr, w: tr, n: 2, P: 2000 });

  // ---- maten ----
  b.size('front', [-L / 2, 0, H], [L / 2, 0, H], 'h', 'upper', 0);
  b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
  b.size('front', [-L / 2, 0, 0], [-L / 2, 0, H], 'v', 'left', 0);
  if (p.lowerBoard) b.size('front', [-L / 2, 0, 0], [-L / 2, 0, zb + wr + 22], 'v', 'left', 1);
  b.size('side', [0, -B / 2, H], [0, B / 2, H], 'h', 'upper', 0);
  b.size('side', [0, -Y, 0], [0, Y, 0], 'h', 'lower', 0);
  b.size('upper', [-L / 2, -B / 2, H], [-L / 2, B / 2, H], 'v', 'left', 0);

  b.infoLine('Outside dimension (L × W × H)', `${Math.round(L)} × ${Math.round(B)} × ${H} mm`);
  b.infoLine('Intermediate rails', `${nMid}`);

  b.step('Cut legs and rails to length according to the cut list. Check that the ends are square – the whole bench depends on it.');
  b.step('Make two side frames: two legs + short top rail (and bottom). Set the short rail against the inside of the legs and screw through the leg (structural screw 6 mm, pre-drill Ø4).');
  b.step('Stand the side frames up and screw the long rails on the outside onto the legs, 2 screws per crossing. Measure the diagonals: equal = square.');
  if (nMid) b.step(`Place ${nMid} intermediate rail(s) between the long rails and screw them through the long rails.`);
  if (thin) b.step('Glue and screw the corner cleats (pine 21 × 33) against the inside of the top rails, tops flush.');
  b.step(`Lay the top with the good side down, put the underframe upside down on it with equal overhang all round and screw it from below ${thin ? 'through the corner cleats' : 'through the top rails (countersink the hole)'}.`);
  if (p.lowerBoard) b.step('Glue and screw the corner cleats against the inside of the bottom rails and screw the lower boards on from below.');
}
