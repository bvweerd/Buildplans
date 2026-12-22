// Wijnrek: twee ladderframes (staanders + regels voor en achter). Per rij liggen
// liggers in de diepte op de regels; elke fles ligt tussen twee liggers (geen
// inkepingen nodig) en de liggers houden de flessen ook uit elkaar. Bovenblad van planken.
import { parseSize } from '../core/catalogue.js';
import { finishParameter } from '../blocks/parameters.js';

const BOTTLE = { d: 82, length: 300, kg: 1.5 };

export default {
  id: 'wineRack',
  category: 'Kitchen & dining',
  name: 'Wine rack',
  sv: 'Vinställ',
  outside: false,
  description: 'Free-standing wine rack for lying bottles (cork stays wet). For each row bearers in depth on a front and rear rail; the bottle lies between two bearers. With a top of boards.',
  parameters: [
    { id: 'columns', label: 'Bottles per row', group: 'Dimensions', type: 'number', min: 2, max: 12, step: 1, defaultValue: 6 },
    { id: 'rows', label: 'Number of rows', group: 'Dimensions', type: 'number', min: 2, max: 12, step: 1, defaultValue: 5 },
    { id: 'depth', label: 'Depth', group: 'Dimensions', type: 'number', unit: 'mm', min: 200, max: 320, step: 10, defaultValue: 250, hint: 'bottle ± 300 mm: the neck sticks out slightly' },
    { id: 'upright', label: 'Uprights', group: 'Material', type: 'choice', defaultValue: '45x45', options: [{ value: '45x45', label: '45 × 45 mm (spruce)' }, { value: '34x70', label: '34 × 70 mm (spruce)' }] },
    { id: 'lat', label: 'Slats', group: 'Material', type: 'choice', defaultValue: '21x43', options: [{ value: '21x43', label: '21 × 43 mm planed pine' }, { value: '21x69', label: '21 × 69 mm planed pine' }] },
    finishParameter('furnitureOil'),
  ],
  groups: () => ['planed', 'structural'],
  fixMat: () => 'galvanised',

  build(p, b) {
    const { t: pw, w: pt } = parseSize(p.upright);   // smalle kant naar voren: pt langs X (breed), pw langs Y
    const { t: lt, w: lw } = parseSize(p.lat);          // regel op zijn kant: lt dik (Y), lw hoog (Z)
    const lie = { size: '21x43', t: 21, w: 43 };        // ligger plat (21 hoog, 43 breed)
    const k = p.columns, R = p.rows, D = p.depth;
    const gap = 55;                                  // ruimte tussen twee liggers: fles zakt erin
    const bay = gap + lie.w;                         // hart-op-hart liggers = afstand tussen flessen
    const Wi = k * bay + lie.w;                         // k + 1 liggers
    const X = Wi / 2 + pt;
    const bag = Math.sqrt((BOTTLE.d / 2) ** 2 - (gap / 2) ** 2);   // hart fles boven de liggers
    const pitchZ = Math.ceil(lw + lie.t + bag + BOTTLE.d / 2 + 15);
    const z0 = 60;
    if (D - 2 * pw - 2 * lt < 100) { b.message('error', `Depth ${D} mm too small for these uprights and rails.`); b.abort(); return; }
    const Hp = z0 + (R - 1) * pitchZ + lw + lie.t + bag + BOTTLE.d / 2 + 25;   // ruimte voor de bovenste fles
    const Htot = Math.round(Hp);

    // ---- voor- en achterframe: 2 staanders + per rij een regel (lijm + schroef); daarna de liggers erop ----
    const yV = -D / 2 + pw, yA = D / 2 - pw;            // binnenkant staanders
    const xs = Array.from({ length: k + 1 }, (_, i) => -Wi / 2 + lie.w / 2 + i * bay);
    for (const sy of [-1, 1]) {
      b.begin(sy < 0 ? 'Front frame' : 'Rear frame', `2 uprights + ${R} rails on the inside (glue + screw)`);
      for (const sx of [1, -1]) {
        const x0 = sx > 0 ? X - pt : -X, y0 = sy > 0 ? D / 2 - pw : -D / 2;
        b.block({ name: 'Upright', section: p.upright, min: [x0, y0, 0], max: [x0 + pt, y0 + pw, Htot] });
      }
      for (let r = 0; r < R; r++) {
        const zr = z0 + r * pitchZ;
        if (sy < 0) b.block({ name: 'Front rail', section: p.lat, min: [-X, yV, zr], max: [X, yV + lt, zr + lw] });
        else b.block({ name: 'Rear rail', section: p.lat, min: [-X, yA - lt, zr], max: [X, yA, zr + lw] });
        for (const sx of [1, -1]) b.screw({ pos: [sx * (X - pt / 2), sy < 0 ? yV + lt : yA - lt, zr + lw / 2], dir: [0, sy, 0], through: lt, receive: pw, type: 'woodScrew', label: 'rail–upright (+ glue)' });
        b.glue(2);
      }
      b.end();
    }
    // ---- zijlatten (stijfheid in de diepte); bovenste gelijk met de bovenkant ----
    const zSide = [20, Htot - lw];
    if (Htot > 900) zSide.splice(1, 0, Math.round(Htot / 2 - lw / 2));
    for (const sx of [1, -1]) for (const z of zSide) {
      const x0 = sx > 0 ? X : -X - lt;
      b.block({ name: 'Side batten', section: p.lat, min: [x0, -D / 2, z], max: [x0 + lt, D / 2, z + lw] });
      for (const sy of [1, -1]) b.screw({ pos: [sx * (X + lt), sy * (D / 2 - pw / 2), z + lw / 2], dir: [-sx, 0, 0], through: lt, receive: pt, type: 'woodScrew', label: 'side batten–upright (+ glue)' });
      b.glue(2);
    }
    // ---- liggers op de regels (na de zijlatten: het rek staat dan al haaks) ----
    for (let r = 0; r < R; r++) {
      const zr = z0 + r * pitchZ;
      for (const x of xs) {
        b.block({ name: 'Bearer', section: lie.size, min: [x - lie.w / 2, yV, zr + lw], max: [x + lie.w / 2, yA, zr + lw + lie.t], remark: 'round the front' });
        for (const y of [yV + lt / 2, yA - lt / 2]) b.screw({ pos: [x, y, zr + lw + lie.t], dir: [0, 0, -1], through: lie.t, receive: lw, insertion: 20, type: 'woodScrew', label: 'bearer–rail (pre-drill)' });
      }
    }
    // ---- bovenblad van planken (dwars, 10 mm overstek rondom) ----
    const Lt = 2 * (X + lt) + 20, Dt = D + 20, nb = Math.ceil((Dt + 3) / (95 + 3)), bw = Math.floor((Dt - (nb - 1) * 3) / nb);
    for (let i = 0; i < nb; i++) {
      const y0 = -Dt / 2 + i * (bw + 3);
      b.block({ name: 'Top board', visible: 'upper', section: '21x95', rip: bw < 94.5 ? bw : undefined, min: [-Lt / 2, y0, Htot], max: [Lt / 2, y0 + bw, Htot + 21] });
      for (const sx of [1, -1]) b.screw({ fromRear: true, pos: [sx * (X + lt / 2), y0 + bw / 2, Htot + 21], dir: [0, 0, -1], through: 21, receive: lw, insertion: 25, type: 'woodScrew', label: 'top board–side batten' });
    }

    // ---- sterkte en stabiliteit ----
    b.bending({ name: 'Rail with full row of bottles', L: Wi + pt, t: lw, w: lt, n: 1, P: k * BOTTLE.kg * 10 * 0.5 * 1.5, duration: 'long' });
    b.bending({ name: 'Bearer (2 bottles)', L: D - 2 * pw - lt, t: lie.t, w: lie.w, n: 1, P: 2 * BOTTLE.kg * 10 * 1.5, duration: 'long' });
    const width = 2 * X + 2 * lt;
    if (Htot > 3 * D) {
      b.message('warning', `Tall and shallow (${Htot} mm high, ${D} mm deep): fix the rack to the wall with 2 angle brackets.`);
      b.wallAnchor({ side: 1, explanation: 'fix the rack to the wall' });
    }

    b.size('front', [-Lt / 2, 0, Htot + 21], [Lt / 2, 0, Htot + 21], 'h', 'upper', 0);
    b.size('front', [-X, 0, 0], [-X, 0, Htot + 21], 'v', 'left', 0);
    b.size('front', [-X, 0, z0], [-X, 0, z0 + pitchZ], 'v', 'left', 1);
    b.size('front', [xs[0], 0, z0], [xs[1], 0, z0], 'h', 'lower', 0);
    b.size('side', [0, -Dt / 2, Htot + 21], [0, Dt / 2, Htot + 21], 'h', 'upper', 0);

    b.infoLine('Outside dimension (W × D × H)', `${Math.round(Lt)} × ${Dt} × ${Htot + 21} mm`);
    b.infoLine('Bottles', `${k * R} (${R} rows × ${k}), bearers centre-to-centre ${bay} mm`);
    b.infoLine('Weight full', `± ${Math.round(k * R * BOTTLE.kg)} kg wine`);
    void width;

    b.step('Cut uprights, rails, bearers, side battens and top boards to length (cut-list). Round over the front of the bearers and sand everything before assembly.');
    b.step(`Lay the two front uprights flat and screw the front rails onto them (glue + 1 screw per crossing, pre-drill Ø2.5). Spacer block of ${pitchZ - lw} mm between the rails. Do the same with the rear frame.`);
    b.step('Join front and rear frame with the side battens on the outside. Check for square (measure diagonals).');
    b.step(`For each row screw ${k + 1} bearers onto the rails, centre-to-centre ${bay} mm (a ${gap} mm block as a spacer between the bearers).`);
    b.step('Screw the top boards onto the side battens (10 mm overhang all round), round over the edges and finish.');
  },
};
