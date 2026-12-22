// Bedden: bedframe met lattenbodem en los hoofdeinde (sänggavel).
// Bedframe met lattenbodem: zijbalken en kopbalken 45×145 tussen vier poten,
// middenbalk met middenpoten, latregels aan de binnenkant, latten 34×70,
// optioneel hoofdeinde van verticale planken op verlengde hoofdpoten.
import { distributeBoards, equalBoards, ripSize } from '../blocks/distribute.js';
import { parseSize } from '../core/catalogue.js';
import { axes, cornerBlock } from '../blocks/basis.js';
import { finishParameter, number, sizeChoice } from '../blocks/parameters.js';

export const bedFrame = {
  id: 'bedFrame', name: 'Bed frame with slatted base', sv: 'Sängram med ribbotten', category: 'Bedroom & kids\' room', outside: false,
  description: 'Sturdy bed frame in structural timber for a 90–180 × 200 cm mattress, with slatted base and optional headboard.',
  parameters: [
    { id: 'mattressB', label: 'Mattress width', group: 'Dimensions', type: 'choice', defaultValue: '1600', options: ['900', '1200', '1400', '1600', '1800'].map((m) => ({ value: m, label: `${Number(m) / 10} cm` })) },
    { id: 'mattressL', label: 'Mattress length', group: 'Dimensions', type: 'choice', defaultValue: '2000', options: ['2000', '2100'].map((m) => ({ value: m, label: `${Number(m) / 10} cm` })) },
    { id: 'height', label: 'Height of top of slats', group: 'Dimensions', type: 'number', unit: 'mm', min: 200, max: 450, step: 10, defaultValue: 300, hint: 'with a 20 cm mattress: seat height ± 500' },
    { id: 'headboard', label: 'Headboard', group: 'Dimensions', type: 'tick', defaultValue: true },
    { id: 'headHeight', label: 'Headboard height', group: 'Dimensions', type: 'number', unit: 'mm', min: 700, max: 1300, step: 10, defaultValue: 1000, isVisible: (p) => p.headboard },
    { id: 'leg', label: 'Legs', group: 'Material', type: 'choice', defaultValue: '70x70', options: [{ value: '70x70', label: '70 × 70' }, { value: '95x95', label: '95 × 95' }] },
    finishParameter('furnitureOil'),
  ],
  groups: () => ['structural', 'planed', 'panel'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const A = axes(b, {});
    const MB = +p.mattressB, ML = +p.mattressL;
    const { t: pt } = parseSize(p.leg);
    const beam = '45x145', { t: tb, w: wb } = parseSize(beam);
    const slatRail = '45x45', lat = '34x70', { t: tl, w: wl } = parseSize(lat);
    const space = 10;                                     // speling matras
    const Xi = ML / 2 + space, Yi = MB / 2 + space;      // binnenkant balken (X = lengte, Y = breedte)
    const Xo = Xi + tb, Yo = Yi + tb;
    const zLat = p.height;                                 // bovenkant latten
    const zBeamTop = zLat + 40, zBeamBottomZ = zBeamTop - wb;   // balk steekt 40 mm boven de latten uit (matras blijft liggen)
    const zRailTop = zLat - tl, zRailBottomZ = zRailTop - 45;
    if (zBeamBottomZ < 60) { b.message('error', 'Bed too low for beams of 145 mm.'); b.abort(); return; }
    const hMain = p.headboard ? p.headHeight : zBeamTop;
    // eerst de twee kopframes: 2 poten (binnen de balken) + kopbalk aan de buitenkant, van binnenuit geschroefd
    const zMiddle = (dz) => (zBeamTop + zBeamBottomZ) / 2 + dz * wb;
    for (const sx of [-1, 1]) {
      const main = sx < 0;                                // hoofdeinde aan -X
      b.begin(main ? 'Head end frame' : 'Foot end frame', `2 legs${main && p.headboard ? ' (running through to the headboard)' : ''} + head beam, screwed from inside through the leg`);
      for (const sy of [1, -1]) {
        const x0 = sx > 0 ? Xi - pt : -Xi, y0 = sy > 0 ? Yi - pt : -Yi;
        b.block({ name: main && p.headboard ? 'Head end leg' : 'Leg', section: p.leg, min: [x0, y0, 0], max: [x0 + pt, y0 + pt, main ? hMain : zBeamTop] });
      }
      const x0 = sx > 0 ? Xi : -Xo;
      b.block({ name: 'End beam', section: beam, min: [x0, -Yi, zBeamBottomZ], max: [x0 + tb, Yi, zBeamTop] });
      for (const e of [1, -1]) for (const dz of [-0.25, 0.25])
        b.screw({ pos: [sx * (Xi - pt), e * (Yi - pt / 2), zMiddle(dz)], dir: [sx, 0, 0], through: pt, receive: tb, insertion: 35, type: 'structuralScrew6', label: 'leg–end beam (from inside)' });
      b.end();
    }
    // dan de zijbalken (langs X) aan de buitenkant van de poten
    for (const s of [1, -1]) {
      const y0 = s > 0 ? Yi : -Yo;
      b.block({ name: 'Side beam', section: beam, min: [-Xo, y0, zBeamBottomZ], max: [Xo, y0 + tb, zBeamTop] });
      // van binnenuit door de poot in de balk: geen schroefkop aan de buitenkant
      for (const e of [1, -1]) for (const dz of [-0.25, 0.25])
        b.screw({ pos: [e * (Xi - pt / 2), s * (Yi - pt), zMiddle(dz)], dir: [0, s, 0], through: pt, receive: tb, insertion: 35, type: 'structuralScrew6', label: 'leg–side beam (from inside)' });
      // latregel aan de binnenkant van de zijbalk, tussen de poten
      const yr = s > 0 ? Yi - 45 : -Yi;
      b.block({ name: 'Slat rail', section: slatRail, min: [-(Xi - pt), yr, zRailBottomZ], max: [Xi - pt, yr + 45, zRailTop] });
      const n = Math.max(2, Math.round((2 * (Xi - pt)) / 300));
      for (let i = 0; i < n; i++) b.screw({ pos: [-(Xi - pt) + 50 + (i * (2 * (Xi - pt) - 100)) / (n - 1), s > 0 ? yr : yr + 45, zRailBottomZ + 22.5], dir: [0, s, 0], through: 45, receive: tb, insertion: 35, type: 'structuralScrew5', label: 'slat rail–side beam (from inside + glue)' });
    }
    // middenbalk met middenpoten (breedte ≥ 1200)
    const middle = MB >= 1200;
    if (middle) {
      b.block({ name: 'Centre beam', section: beam, min: [-Xi, -tb / 2, zRailTop - wb], max: [Xi, tb / 2, zRailTop] });
      const zo0 = Math.max(zBeamBottomZ, zRailTop - wb), zo1 = Math.min(zBeamTop, zRailTop);   // overlap kopbalk/middenbalk
      // hoekklossen naast het uiteinde van de middenbalk, tegen de kopbalk
      for (const s of [1, -1]) for (const e of [1, -1]) cornerBlock(A, { from: [s * (Xi - 45), e * tb / 2, zo0], to: [s * Xi, e * (tb / 2 + 45), zo1], targets: [{ dir: [s, 0, 0], thickness: tb, label: 'block–end beam' }, { dir: [0, -e, 0], thickness: tb, label: 'block–centre beam' }] });
      for (const x of [-ML / 4, ML / 4]) {
        b.block({ name: 'Centre leg', section: p.leg, min: [x - pt / 2, tb / 2, 0], max: [x + pt / 2, tb / 2 + pt, zRailTop] });
        for (const dz of [-25, 25]) b.screw({ pos: [x, -tb / 2, zRailTop - wb / 2 + dz], dir: [0, 1, 0], through: tb, receive: pt, type: 'structuralScrew6', label: 'centre beam–centre leg' });
      }
    }
    // latten dwars (langs Y) op de latregels, ± 70 mm tussenruimte
    const xa = -(Xi - pt), xb = Xi - pt;
    const nLat = Math.floor((xb - xa + 70) / (wl + 70));
    const sp = (xb - xa - nLat * wl) / (nLat - 1);
    for (let i = 0; i < nLat; i++) {
      const x0 = xa + i * (wl + sp);
      b.block({ name: 'Slat', section: lat, min: [x0, -Yi, zRailTop], max: [x0 + wl, Yi, zLat] });
      for (const y of [-(Yi - 22.5), Yi - 22.5, ...(middle ? [0] : [])]) b.screw({ pos: [x0 + wl / 2, y, zLat], dir: [0, 0, -1], through: tl, receive: 45, type: 'woodScrew', label: 'slat–rail' });
    }
    // hoofdeinde: verticale planken tussen de hoofdpoten, op twee dwarsregels
    if (p.headboard) {
      const x0 = -Xi;                                       // tegen de binnenkant van de hoofdpoten? → buitenkant kopbalk-zijde
      const zr = hMain - 120 >= zBeamTop + 40 + 70 + 60 ? [zBeamTop + 40, hMain - 120] : [Math.round((zBeamTop + 20 + hMain - 20) / 2 - 35)];   // laag hoofdeinde: één regel
      for (const z of zr) {
        b.block({ name: 'Headboard rail', section: '45x70', min: [x0, -(Yi - pt), z], max: [x0 + 45, Yi - pt, z + 70] });
        // hoekklos onder het uiteinde van de regel, tegen de binnenkant van de hoofdpoot
        for (const s of [1, -1]) cornerBlock(A, { from: [x0, s * (Yi - pt), z - 45], to: [x0 + 45, s * (Yi - pt - 45), z], targets: [{ dir: [0, s, 0], thickness: pt, label: 'block–head leg' }, { dir: [0, 0, 1], thickness: 70, label: 'block–rail' }] });
      }
      const pl = '21x95', { t: tp, w: wp } = parseSize(pl);
      const gap = 8;
      for (const q of distributeBoards(-(Yi - pt), Yi - pt, wp, gap)) {
        const y0 = q.a0, wq = q.a1 - q.a0;
        // planken aan de buitenkant (muurzijde); binnen ligt de matras
        b.block({ name: 'Headboard board', visible: 'front', section: pl, rip: q.rip, ripCuts: 1, min: [x0 - tp, y0, zBeamTop + 20], max: [x0, y0 + wq, hMain - 20] });
        for (const z of zr) for (const fy of wq >= 40 ? [0.25, 0.75] : wq >= 30 ? [10 / wq, 1 - 10 / wq] : [0.5]) b.screw({ fromRear: true, pos: [x0 - tp, y0 + wq * fy, z + 35], dir: [1, 0, 0], through: tp, receive: 45, type: 'woodScrew', label: 'board–rail' });
      }
    }
    // sterkte
    b.bending({ name: 'Slat (2 people, 200 kg distributed)', L: middle ? Yi : 2 * Yi, t: tl, w: wl, n: 1, P: (2000 / nLat) * 2, duration: 'medium' });
    b.bending({ name: 'Side beam (upright, person on the edge)', L: 2 * (Xi - pt), t: wb, w: tb, n: 1, P: 1000, duration: 'medium' });
    if (middle) b.bending({ name: 'Centre beam', L: ML / 2, t: wb, w: tb, n: 1, P: 2000 * 0.625, duration: 'medium' });

    b.size('front', [-Xo, 0, zBeamTop], [Xo, 0, zBeamTop], 'h', 'upper', 0);
    b.size('front', [-Xo, 0, 0], [-Xo, 0, hMain], 'v', 'left', 0);
    b.size('front', [-Xo, 0, 0], [-Xo, 0, zLat], 'v', 'left', 1);
    b.size('side', [0, -Yo, zBeamTop], [0, Yo, zBeamTop], 'h', 'upper', 0);
    b.infoLine('Outside dimension (L × W)', `${Math.round(2 * Xo)} × ${Math.round(2 * Yo)} mm`);
    b.infoLine('Mattress', `${MB / 10} × ${ML / 10} cm, edge stands 40 mm above the slats`);
    b.infoLine('Slats', `${nLat} pieces 34 × 70, spacing ${Math.round(sp)} mm`);
    b.step('Cut the legs, beams, slat rails and slats to length (cut-list). Round over the top edges of the beams.');
    b.step('Screw the end beams to the legs (2 structural screws per leg, pre-drill), then the side beams. Measure the diagonals.');
    b.step('Glue and screw the slat rails to the inside of the side beams.' + (middle ? ' Fit the centre beam with centre legs.' : ''));
    b.step('Lay the slats with equal spacing (spacer block) and screw them down.');
    if (p.headboard) b.step('Screw the rails between the head legs and fix the headboard boards onto them.');
  },
};

// ===================================================================== hoofdeinde
export const headboard = { // #72
  id: 'headboard', name: 'Headboard', sv: 'Sänggavel', category: 'Bedroom & kids\' room', outside: false,
  description: 'Free-standing headboard against the wall behind the bed: two uprights, vertical panels and a capping board.',
  parameters: [number('width', 'Bed width', 800, 2000, 1600, { hint: 'headboard becomes 100 mm wider' }), number('height', 'Height', 900, 1400, 1100), sizeChoice('panel', 'Panels', '21x95', ['21x95', '21x118']), finishParameter('furnitureOil')],
  groups: () => ['planed', 'structural'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const B = p.width + 100, H = p.height, X = B / 2, { w: wp } = parseSize(p.panel);
    for (const s of [1, -1]) b.block({ name: 'Upright', section: '45x70', min: [s > 0 ? X - 45 : -X, -70, 0], max: [s > 0 ? X : -X + 45, 0, H - 21] });
    const zr = [250, H - 21 - 70];
    for (const z of zr) {
      b.block({ name: 'Rail', section: '45x70', min: [-X + 45, -45, z], max: [X - 45, 0, z + 70] });
      for (const s of [1, -1]) b.screw({ pair: true, pos: [s * X, -22.5, z + 35], dir: [-s, 0, 0], through: 45, receive: 300, insertion: 80, type: 'structuralScrew6', label: 'upright–rail' });
    }
    for (const [x0, x1] of equalBoards(-X + 45, X - 45, wp, 3)) {
      b.block({ name: 'Panel', visible: 'front', section: p.panel, min: [x0, -45 - 21, 200], max: [x1, -45, H - 21], rip: ripSize(x1 - x0, wp), ripCuts: 1, remark: 'edges lightly chamfered' });
      for (const z of zr) b.screw({ pair: true, fromRear: true, pos: [(x0 + x1) / 2, -66, z + 35], dir: [0, 1, 0], through: 21, receive: 45, insertion: 25, type: 'woodScrew', label: 'panel–rail (countersink, fill)' });
    }
    b.block({ name: 'Capping board', visible: 'upper', section: '21x118', min: [-X - 15, -100, H - 21], max: [X + 15, 18, H], remark: 'round the front and corners' });
    { const n = Math.max(2, Math.ceil((2 * X - 90) / 400) + 1); for (let i = 0; i < n; i++) b.screw({ pair: true, fromRear: true, pos: [-X + 45 + 25 + (i * (2 * X - 140)) / (n - 1), -22.5, H], dir: [0, 0, -1], through: 21, receive: 70, insertion: 15, type: 'woodScrew', label: 'capping board–rail' }); }
    b.wallAnchor({ side: 1, explanation: 'headboard against the wall (tipping)' });
    b.size('front', [-X - 15, 0, H], [X + 15, 0, H], 'h', 'upper', 0);
    b.size('front', [-X, 0, 0], [-X, 0, H], 'v', 'left', 0);
    b.infoLine('Outside dimension', `${B + 30} × 118 × ${H} mm`);
    b.step('Cut uprights, rails, panels and capping board. Lightly chamfer the edges of the panels (block plane or sanding block) for a V-groove.');
    b.step('Screw the rails between the uprights, check for square and screw the panels on (3 mm gap).');
    b.step('Screw the capping board on, finish it and fix the headboard to the wall with 2 angle brackets.');
  },
};

export const designs = [bedFrame, headboard];
