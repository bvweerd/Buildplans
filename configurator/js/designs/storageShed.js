// Berghok tegen een muur (väggförråd): ondiep kastje van regelwerk met rabatdelen,
// Z-deuren aan de voorkant en een lessenaarsdak (hoog tegen de muur, laag aan de
// voorkant) van råspont met onderlaag en shingles.
// Assen: x = breedte, y = diepte (voorkant −, muur +), z = hoogte.
import { dripEdge, roofBoarding, roofCovering, bargeboard } from '../blocks/roof.js';
import { rad, norm } from '../core/geo.js';
import { axes, bevelledSurface } from '../blocks/basis.js';
import { finishParameter, fixMatParameter, snowParameter } from '../blocks/parameters.js';
import { reportPermit } from '../blocks/permit.js';
import { driftShape, snowShape } from '../core/loads.js';
import { framedDoor } from '../blocks/door.js';
import { glazing } from '../blocks/window.js';
import { translated } from '../blocks/moveTo.js';

const GROUPS = ['pressureTreated', 'panel', 'deckingBoards', 'joinery'];   // regelwerk geïmpregneerd, bekleding ytterpanel, vloer trall

export const shed = { // #26-variant: berging tegen de garage
  id: 'shed', name: 'Lean-to storage shed', sv: 'Väggförråd / redskapsskåp', category: 'Storage', outside: true,
  description: 'Shallow storage against the side wall of a garage or house: stud framing with vertical weatherboards, one or two Z-doors, shelves inside and a mono-pitch roof with shingles sloping forward away from the wall.',
  parameters: [
    { id: 'width', label: 'Width', group: 'Dimensions', type: 'number', unit: 'mm', min: 800, max: 4000, step: 10, defaultValue: 1500 },
    { id: 'depth', label: 'Depth (framing)', group: 'Dimensions', type: 'number', unit: 'mm', min: 400, max: 900, step: 10, defaultValue: 500 },
    { id: 'height', label: 'Front height (top of roof edge)', group: 'Dimensions', type: 'number', unit: 'mm', min: 1850, max: 2300, step: 10, defaultValue: 2000 },
    { id: 'roofPitch', label: 'Roof pitch', group: 'Dimensions', type: 'number', unit: '°', min: 14, max: 30, step: 1, defaultValue: 18, hint: 'shingles: at least 14°' },
    { id: 'doors', label: 'Doors', group: 'Layout', type: 'choice', defaultValue: '2', options: [{ value: '1', label: '1 door' }, { value: '2', label: '2 doors (double)' }, { value: '3', label: '3 doors (double + single, intermediate stile)' }, { value: '4', label: '4 doors (2 × double, intermediate stile)' }], hint: 'per door 350–1000 mm wide; otherwise the nearest suitable number is chosen' },
    { id: 'doorCasing', label: 'Door frame', group: 'Layout', type: 'choice', defaultValue: 'outside', options: [{ value: 'outside', label: 'outdoor (visible frame with braces)' }, { value: 'inside', label: 'inside (flat boards outside)' }], hint: 'stiles, rails and braces on the outside or inside of the doors' },
    { id: 'shelves', label: 'Shelves', group: 'Layout', type: 'number', min: 0, max: 5, step: 1, defaultValue: 3 },
    { id: 'window', label: 'Window in the side', group: 'Layout', type: 'choice', defaultValue: 'none', options: [{ value: 'none', label: 'none' }, { value: 'right', label: 'right' }, { value: 'left', label: 'left' }, { value: 'both', label: 'both sides' }], hint: 'fixed window between the stiles, from ± 550 mm depth' },
    { id: 'backWall', label: 'Own back wall', group: 'Layout', type: 'tick', defaultValue: true, hint: 'recommended: wall stays dry and ventilated' },
    fixMatParameter('hotDipGalvanised'),
    snowParameter(),
    finishParameter('linseedPaint'),
  ],
  groups: () => GROUPS,
  build(p, b) {
    const c = layout(p, b);
    if (!c) return;
    foundation(c);
    framing(c);
    trussesAndRoof(c);
    cladding(c);
    doors(c);
    shelves(c);
    strengthAndInfo(c);
  },
};

// De bouwdelen delen hun tussenwaarden via één object `c` (zie indeling).

/** Verdeel een breedte over planken van 95 met spleet g. */
const slats = (x0, x1, g = 3) => {
  const n = Math.ceil((x1 - x0 + g) / (95 + g) - 1e-6), w = (x1 - x0 - (n - 1) * g) / n;
  return Array.from({ length: n }, (_, i) => [x0 + i * (w + g), x0 + i * (w + g) + w]);
};

/** Maten, dakgeometrie, aantal deuren en openingen, deurbalk op sneeuwlast; null (met fout) als het niet kan. */
function layout(p, b) {
  const B = p.width, D = p.depth, X = B / 2, yv = -D / 2, ya = D / 2;
  const a = rad(p.roofPitch), ta = Math.tan(a), ca = Math.cos(a), sa = Math.sin(a);
  const st = '45x70', solePlate = '45x95', ball = '45x95', clad = '22x95', floor = '28x120', rasp = '20x95';
  const ov = 150;                                     // dakoverstek voor (boven de deuren)
  const zS = 95, zV = zS + 28;                        // bovenkant fundering / vloer
  const tRoof = 20 + 5;                                // råspont + onderlaag/shingles
  // onderkant spant gaat door de voorste bovenhoek van de deurbalk (y = yv, z = zF)
  const zF = Math.round(p.height - (-ov * ta + (95 + tRoof) / ca));
  const zU = (y) => zF + (y - yv) * ta;              // onderkant spanten
  const zT = (y) => zU(y) + 95 / ca;                  // bovenkant spanten
  const yAch = ya + (p.backWall ? 22 : 0);          // achterkant (tegen de muur)
  const zB = zU(ya - 45);                             // bovenkant achterste regel
  // openingen: per opening 1 of 2 deuren, tussenstijlen ertussen
  // aantal deuren: per deur 350–850 mm; past de keuze niet, kies het dichtstbijzijnde aantal dat wel past
  let nDoor = +p.doors;
  // deurbreedte na aftrek van de aanslagstijlen (2 × 98 aan de buitenkant, 145 per tussenstijl) en kieren
  const doorB = (n) => (B - 196 - (Math.ceil(n / 2) - 1) * 145 - 6 * n) / n;
  // kader binnen: het kader moet ook vrij blijven van de deuraanslagen, dus iets bredere deuren nodig
  const bMin = p.doorCasing === 'inside' ? 420 : 350;
  const fits = (n) => doorB(n) >= bMin && doorB(n) <= 1000;
  if (!fits(nDoor)) {
    const candidates = [1, 2, 3, 4].filter(fits);
    const fresh = candidates.length ? candidates.reduce((a2, c2) => (Math.abs(c2 - nDoor) < Math.abs(a2 - nDoor) ? c2 : a2)) : (B / 4 > 1000 ? 4 : 1);
    b.adjusted(`${nDoor} ${nDoor === 1 ? 'door becomes' : 'doors become'} ${Math.round(doorB(nDoor))} mm wide (${bMin}–1000 mm is right): ${fresh} ${fresh === 1 ? 'door' : 'doors'} used.`);
    nDoor = fresh;
  }
  const m = Math.ceil(nDoor / 2);
  // tussenstijlen: openingen naar verhouding van het aantal deuren (dubbel = 2, enkel = 1) → alle deuren even breed
  const perOpening = Array.from({ length: m }, (_, k) => (nDoor % 2 === 1 && k === m - 1 ? 1 : 2));
  const xc = Array.from({ length: m - 1 }, (_, j) => -X + (B * perOpening.slice(0, j + 1).reduce((a2, c2) => a2 + c2, 0)) / nDoor);
  const opening = (k) => [k === 0 ? -X + 45 : xc[k - 1] + 22.5, k === m - 1 ? X - 45 : xc[k] - 22.5];
  const oMax = Math.max(...Array.from({ length: m }, (_, k) => opening(k)[1] - opening(k)[0]));
  // sneeuw op het dak: tegen een hoger gebouw waait sneeuw op (vormfactor tot 4, EN 1991-1-3 5.3.6; aanname: huis 10 m
  // diep, 3 m hoger); plus eigen gewicht dak 0,3 kN/m² (γ 1,2/1,5)
  const muSnow = Math.max(snowShape(p.roofPitch), driftShape({ b2: (yAch - yv + ov) / 1000, h: 3, sk: +p.snow })), qRoof = (muSnow * +p.snow + 0.24) * 1e-3;
  // deurbalk: kleinste hoogte die de sneeuwlast op de halve dakdiepte draagt
  const qS = qRoof * ((ya + (p.backWall ? 22 : 0) - (yv - ov)) / 2) * 1.5;
  const sig = (h) => 1.5 * (0.625 * qS * (oMax + 45) * (oMax + 45) / 4) / (45 * h * h / 6);
  const hDb = [145, 170, 195].find((h) => sig(h) <= 14) ?? 195;
  const lat = `45x${hDb}`;
  const zDb = zF - hDb;                               // onderkant deurbalk
  if (zDb - zV < 1400) { b.message('error', `Doorway too low (${Math.round(zDb - zV)} mm): raise the front.`); b.abort(); return null; }
  if (D < 400) { b.message('error', 'Too shallow.'); b.abort(); return null; }
  // x-posities van spanten, vloerbalken en achterstijlen: max. 600 h.o.h.
  const nV = Math.max(1, Math.ceil((B - 45) / 600));
  const xs = Array.from({ length: nV + 1 }, (_, i) => -X + (i * (B - 45)) / nV);   // linkerkant van elke regel
  return {
    p, b, B, D, X, yv, ya, ta, ca, sa, st, solePlate, ball, clad, floor, rasp, ov, zS, zV, tRoof, zF, zU, zT, yAch, zB,
    qRoof, muSnow, nDoor, m, xc, opening, oMax, hDb, lat, zDb, nV, xs,
  };
}

/** Fundering (voor- en achterbalk), vloerbalken en vloerplanken. */
function foundation(c) {
  const { b, D, X, yv, ya, solePlate, floor, zS, zV, xs } = c;
  for (const [name, y0] of [['Front foundation', yv], ['Rear foundation', ya - 45]]) {
    b.block({ name, section: solePlate, min: [-X, y0, 0], max: [X, y0 + 45, zS] });
  }
  for (const x0 of xs) {
    b.block({ name: 'Floor joist', section: solePlate, min: [x0, yv + 45, 0], max: [x0 + 45, ya - 45, zS] });
    for (const [y, d] of [[yv, 1], [ya, -1]]) b.screw({ pair: true, pos: [x0 + 22.5, y, zS / 2], dir: [0, d, 0], through: 45, receive: D - 90, insertion: 80, type: 'structuralScrew6', label: 'foundation–floor joist' });
  }
  {
    const g = 5, n = Math.ceil((D + g) / (120 + g) - 1e-6), bw = (D - (n - 1) * g) / n;
    for (let i = 0; i < n; i++) {
      const y0 = yv + i * (bw + g);
      b.block({ name: 'Floor board', visible: 'upper', section: floor, rip: bw < 119.99 ? bw : undefined, ripCuts: 1, min: [-X, y0, zS], max: [X, y0 + bw, zV] });
      for (const x0 of xs) for (const yy of bw >= 60 ? [y0 + bw * 0.27, y0 + bw * 0.73] : [y0 + bw / 2]) b.screw({ fromRear: true, pos: [x0 + 22.5, yy, zV], dir: [0, 0, -1], through: 28, receive: 95, type: 'deckScrew', label: 'floor board–beam' });
    }
  }
  b.message('info', 'Foundation: set the floor joists on concrete slabs or plinth blocks (frost-proof enough for a light shed), level, with gravel underneath. Keep 20 mm between the back wall and the house wall for ventilation.');
}

/** Regelwerk: voorstijlen met zijregel, tussenstijlen, achterstijlen, deurbalk en achterregel. */
function framing(c) {
  const { b, D, X, yv, ya, st, ball, zV, zF, zB, xc, hDb, lat, zDb, xs } = c;
  // stijl op de vloer: 2 schuine constructieschroeven (20°) vanaf de buitenkant door vloer en fundering
  // (de bekleding dekt de koppen af) – geen hoekijzers (hoekijzer-les 2)
  const bevelled = (xm, yFace, towardInside) => { for (const dx of [-11, 11]) b.screw({ pos: [xm + dx, yFace, zV + 35], dir: [0, towardInside * 0.342, -0.94], through: 37, receive: 120, insertion: 63, type: 'structuralScrew5', label: 'stile–floor–foundation (angled)' }); };
  for (const s of [1, -1]) {
    const x0 = s > 0 ? X - 45 : -X;
    b.block({ name: 'Front stile', section: st, min: [x0, yv, zV], max: [x0 + 45, yv + 70, zDb] });
    bevelled(x0 + 22.5, yv, 1);
    // zijregel halverwege (spijkerregel voor de bekleding)
    const zm = Math.round((zV + zDb) / 2);
    b.block({ name: 'Side rail', section: st, min: [x0, yv + 70, zm], max: [x0 + 45, ya - 70, zm + 70] });
    for (const [y, d] of [[yv, 1], [ya, -1]]) for (const dz of [-15, 15]) b.screw({ pos: [x0 + 22.5, y, zm + 35 + dz], dir: [0, d, 0], through: 70, receive: D - 140, insertion: 80, type: 'structuralScrew6', label: 'stile–side rail' });
  }
  for (const x of xc) {
    b.block({ name: 'Front intermediate stile', section: st, min: [x - 22.5, yv, zV], max: [x + 22.5, yv + 70, zDb] });
    bevelled(x, yv, 1);
    b.screw({ pos: [x, yv + 22.5, zF], dir: [0, 0, -1], through: hDb, receive: 400, insertion: 80, type: 'structuralScrew6', label: 'door beam–intermediate stile' });
  }
  for (const x0 of xs) {
    b.block({ name: 'Rear stile', section: st, min: [x0, ya - 70, zV], max: [x0 + 45, ya, zB - 95] });
    bevelled(x0 + 22.5, ya, -1);
  }
  // deurbalk (voor, op zijn kant) en achterregel
  b.block({ name: 'Door beam', section: lat, min: [-X, yv, zDb], max: [X, yv + 45, zF], remark: 'bevel the top to the roof pitch' });
  for (const s of [1, -1]) b.screw({ pos: [s * (X - 22.5), yv + 22.5, zF], dir: [0, 0, -1], through: hDb, receive: 400, insertion: 80, type: 'structuralScrew6', label: 'door beam–stile' });
  b.block({ name: 'Back rail', section: ball, min: [-X, ya - 45, zB - 95], max: [X, ya, zB], remark: 'bevel the top to the roof pitch' });
  for (const x0 of xs) b.screw({ pos: [x0 + 22.5, ya - 22.5, zB], dir: [0, 0, -1], through: 95, receive: 400, insertion: 80, type: 'structuralScrew6', label: 'back rail–stile' });
}

/** Spanten met stormankers, dakbeschot (råspont), onderlaag + shingles, druiprand en boeiboord. */
function trussesAndRoof(c) {
  const { p, b, X, yv, ya, ta, ca, sa, ball, clad, rasp, ov, zF, zU, zT, yAch, zB, xs } = c;
  const yf = yv - ov;                                 // voorkant spanten (loodrecht afgezaagd)
  for (const x0 of xs) {
    const poly = [[x0, yf, zU(yf)], [x0, yAch, zU(yAch)], [x0, yAch, zT(yAch)], [x0, yf, zT(yf)]];
    b.part({ name: 'Rafter', section: ball, poly, n: [1, 0, 0], as: norm([0, 1, ta]), length: (yAch - yf) / ca + 95 * ta, angleA: p.roofPitch, angleB: p.roofPitch, remark: 'ends square (vertical in place)' });
    // hoekijzer aan de kant van het hok (het laatste spant aan zijn linkerkant: niet buiten de zijwand)
    const final = x0 === Math.max(...xs);
    for (const [y, z] of [[yv + 22.5, zF], [ya - 22.5, zB]]) b.angleBracket({ c: [final ? x0 : x0 + 45, y, z], nA: [0, 0, 1], nB: [final ? -1 : 1, 0, 0], explanation: 'hurricane tie (hurricane tie (takstolsankare)): rafters on door beam and back rail' });
  }
  // ================= dakbeschot (råspont), shingles, boeiboord, windveren =================
  const dS = [0, ca, sa], nD = [0, -sa, ca];            // langs het dak omhoog / normaal naar boven
  const P0 = [0, yf, zT(yf)];
  const Ls = (yAch - yf) / ca;
  const xD = X + 22 + 30;                               // over bekleding/windveer + 30 mm
  const nR = Math.ceil(Ls / 95 - 1e-6), bR = Ls / nR;
  const Q = bevelledSurface(P0, dS, nD);
  const rows = Array.from({ length: nR }, (_, i) => ({ a0: i * bR, a1: i * bR + bR, rip: bR < 94.99 ? bR : undefined }));
  roofBoarding(b, Q, { rows, x0: -xD, x1: xD, n: nD, part: { name: 'Roof boarding (tongue-and-groove boarding)', section: rasp },
    attach: (sm) => { for (const x0 of xs) b.screw({ pair: true, pos: Q(sm, x0 + 22.5, 20), dir: [0, sa, -ca], through: 20, receive: 95, insertion: 30, type: 'woodScrew', label: 'tongue-and-groove boarding–rafter' }); } });
  // onderlaag + shingles (± 11 kg/m²) met 10 mm overstek voor/opzij
  const roofM2 = roofCovering(b, Q, { kind: 'shingles', s0: -10 / ca, s1: Ls, x0: -xD - 10, x1: xD + 10, h: 20, n: nD, m2: ((2 * xD + 20) * (Ls + 10)) / 1e6, articles: true });
  // druiprand over de voorkant (lage kant, boven de boeiboord) en langs de zijkanten (over de windveer)
  dripEdge(b, Q, { s0: 0, s1: Ls, x0: -xD - 10, x1: xD + 10, hTop: 25, flap: 50, edges: ['begin', 'left', 'right'], dir: dS });
  // boeiboord voor op de spantkoppen
  b.block({ name: 'Fascia', section: clad, min: [-xD + 30, yf - 22, zT(yf) - 95], max: [xD - 30, yf, zT(yf)] });
  for (const x0 of xs) b.screw({ pair: true, pos: [x0 + 22.5, yf - 22, zT(yf) - 47.5], dir: [0, 1, 0], through: 22, receive: 300, insertion: 40, type: 'woodScrew', label: 'fascia–rafter' });
  Object.assign(c, { yf, xD, roofM2 });
}

/**
 * Vast raam in een zijwand: raamregel boven in het regelwerk, karm 45 × 70 (70 = regelwerk + bekleding) op de
 * zijregel, glas 4 mm tussen glaslatten 12 × 44, waterslag onder; bekleding boven het raam begint op de karm.
 */
function sideWindow(c, s, { y0, y1, z0, z1 }) {
  const { b, D, X, yv, ya, st } = c;
  b.begin('Side window', 'frame 45 × 70 with glass between glazing beads; window rail in the framing above');
  const x0 = s > 0 ? X - 45 : -X, xk0 = s > 0 ? X - 45 : -X - 25, xk1 = xk0 + 70;   // regelwerk | karm (tot buitenkant bekleding)
  b.block({ name: 'Sash rail', section: st, min: [x0, yv + 70, z1 + 70], max: [x0 + 45, ya - 70, z1 + 140] });
  for (const [y, d] of [[yv, 1], [ya, -1]]) for (const dz of [-15, 15]) b.screw({ pos: [x0 + 22.5, y, z1 + 105 + dz], dir: [0, d, 0], through: 70, receive: D - 140, insertion: 80, type: 'structuralScrew6', label: 'stile–window rail' });
  // karm: stijlen over de volle hoogte, dorpels ertussen; karm zit tussen zijregel en raamregel
  const kz0 = z0, kz1 = z1 + 70;
  for (const [a, c2] of [[y0, y0 + 45], [y1 - 45, y1]]) b.block({ name: 'Window frame jamb', section: '45x70', groups: ['joinery'], min: [xk0, a, kz0], max: [xk1, c2, kz1] });
  for (const [name, za] of [['Window frame bottom', kz0], ['Window frame top', kz1 - 45]]) {
    b.block({ name, section: '45x70', groups: ['joinery'], min: [xk0, y0 + 45, za], max: [xk1, y1 - 45, za + 45], remark: name.endsWith('bottom') ? 'top 5° fall outwards' : '' });
    for (const [y, d] of [[y0, 1], [y1, -1]]) b.screw({ pos: [xk0 + 35, y, za + 22.5], dir: [0, d, 0], through: 45, receive: 45, insertion: 35, type: 'structuralScrew5', label: 'frame jamb–sill (+ glue)' });
    b.glue(2);
    b.hole({ pos: [(xk0 + xk1) / 2 - s * 12, (y0 + y1) / 2, name.endsWith('bottom') ? za + 45 : za], dir: [0, 0, name.endsWith('bottom') ? -1 : 1], d: 5, L: 45 + 50, label: 'frame screw (karmskruv) 5 × 100 (in side rail / window rail)' });
  }
  b.article('frameScrew', 2, 'window in the side wall');
  // glas + glaslatten aan beide kanten (bouwsteen glazing uit raam.js: buiten een vaste sponning, binnen
  // uitneembaar); glazing tekent in het xz-vlak met de buitenkant aan −y, verplaatst draait dat naar de zijwand
  const gy0 = y0 + 45, gy1 = y1 - 45, gz0 = kz0 + 45, gz1 = kz1 - 45;
  const Bz = translated(b, { rot: s > 0 ? 90 : 270 });
  glazing(Bz, { gx0: s > 0 ? gy0 : -gy1, gx1: s > 0 ? gy1 : -gy0, gz0, gz1, y0: s > 0 ? -xk1 : xk0, deep: 70, glass: 'single' });
  b.article('singleGlazing', Math.ceil(((gy1 - gy0) * (gz1 - gz0)) / 1e5) / 10, 'storage shed window (toughened glass or polycarbonate)');
  const xw = s > 0 ? X + 25 : -X - 25;
  b.cladding({ name: 'Window sill', poly: [[xw, y0 - 20, kz0 + 5], [xw, y1 + 20, kz0 + 5], [xw + s * 40, y1 + 20, kz0 - 10], [xw + s * 40, y0 - 20, kz0 - 10]], n: [0, 0, 1], as: [0, 1, 0], t: 1, colour: '#4d4d4d', kg: 0.5 });
  b.article('sillFlashing', Math.ceil((y1 - y0 + 40) / 100) / 10, 'window sill flashing below the window');
  b.end();
}

/** Bekleding (rabatdelen verticaal): zijkanten (met raam en windveer), achterwand en voorkant boven de deuren. */
function cladding(c) {
  const { p, b, X, yv, ya, ta, ca, clad, zS, zV, zF, zU, zT, yAch, zB, zDb, xs, yf } = c;
  // zijkanten: bovenkant volgt de dakhelling (tot onderkant windveer)
  for (const s of [1, -1]) {
    const xb = s > 0 ? X : -X - 22;
    const pl = slats(yv - 22, yAch);
    // vast raam: opening over hele planken tussen voor- en achterstijl, op de zijregel
    const wantWindow = p.window === 'both' || (p.window === 'right' && s > 0) || (p.window === 'left' && s < 0);
    const inside2 = pl.filter(([y0, y1]) => y0 >= yv + 70 + 5 && y1 <= ya - 70 - 5);
    let window = null;
    if (wantWindow) {
      const zo0 = Math.round((zV + zDb) / 2) + 70, zo1 = Math.min(zo0 + 600, zDb - 120);
      if (inside2.length < 3 || zo1 - zo0 < 300) b.adjusted(`No window ${s > 0 ? 'right' : 'left'}: the side is too shallow or too low (at least 3 boards between the studs needed, depth ± 550 mm).`);
      else window = { y0: inside2[0][0], y1: inside2[inside2.length - 1][1], z0: zo0, z1: zo1 };
    }
    if (window) sideWindow(c, s, window);
    for (const [y0, y1] of pl) {
      const w = y1 - y0;
      if (window && y0 >= window.y0 - 0.1 && y1 <= window.y1 + 0.1) {
        // plank onderbroken door het raam: stuk onder en stuk boven
        b.block({ name: 'Side cladding below window', section: clad, rip: w < 94.99 ? w : undefined, ripCuts: 1, min: [xb, y0, 30], max: [xb + 22, y1, window.z0] });
        b.part({ name: 'Side cladding above window', section: clad, poly: [[xb, y0, window.z1 + 70], [xb, y1, window.z1 + 70], [xb, y1, zT(y1) - 95], [xb, y0, zT(y0) - 95]], n: [1, 0, 0], as: [0, 0, 1], length: zT(y1) - 95 - window.z1 - 70, angleB: p.roofPitch, rip: w < 94.99 ? w : undefined, ripCuts: 1, remark: `top ${p.roofPitch}° angled` });
        const ym = (y0 + y1) / 2;
        for (const z of [45, window.z0 - 35, window.z1 + 105]) b.screw({ pair: true, pos: [s * (X + 22), ym, z], dir: [-s, 0, 0], through: 22, receive: 45, insertion: 25, type: 'woodScrew', label: 'cladding–framing' });
        continue;
      }
      b.part({ name: 'Side cladding', section: clad, poly: [[xb, y0, 30], [xb, y1, 30], [xb, y1, zT(y1) - 95], [xb, y0, zT(y0) - 95]], n: [1, 0, 0], as: [0, 0, 1], length: zT(y1) - 95 - 30, angleB: p.roofPitch, rip: w < 94.99 ? w : undefined, ripCuts: 1, remark: `top ${p.roofPitch}° angled` });
      const ym = (y0 + y1) / 2;
      const zm = Math.round((zV + zDb) / 2) + 35;
      if (ym > yv + 70 && ym < ya - 70) {
        for (const z of [45, 80, zm]) b.screw({ pair: true, pos: [s * (X + 22), ym, z], dir: [-s, 0, 0], through: 22, receive: 45, insertion: 25, type: 'woodScrew', label: 'cladding–framing' });
      } else if (ym > yv && ym < ya) for (const z of [45, 80, zm, zDb - 40]) b.screw({ pos: [s * (X + 22), ym, z], dir: [-s, 0, 0], through: 22, receive: 45, insertion: 25, type: 'woodScrew', label: 'cladding–stile' });
    }
    // windveer over de bovenkant van de zijbekleding, onder het dakbeschot
    const xw = s > 0 ? X : -X - 22;                     // in het vlak van de bekleding, direct op het spant
    bargeboard(b, { x: xw, y0: yf, y1: yAch, zTop: zT, h: 95, section: clad, length: (yAch - yf) / ca, angleA: p.roofPitch, angleB: p.roofPitch, remark: 'ends square' });
    for (const yy of [yv + 60, ya - 60]) b.screw({ pos: [s * (X + 22), yy, zT(yy) - 40], dir: [-s, 0, 0], through: 22, receive: 45, insertion: 30, type: 'woodScrew', label: 'bargeboard–rafter' });
  }
  // achterwand
  if (p.backWall) {
    for (const [x0, x1] of slats(-X, X)) {
      b.block({ name: 'Back cladding', section: clad, rip: x1 - x0 < 94.99 ? x1 - x0 : undefined, ripCuts: 1, min: [x0, ya, 30], max: [x1, yAch, zU(ya) - 2] });
    }
    for (const [x0, x1] of slats(-X, X)) {
      const stud = xs.find((q) => q + 45 > x0 + 8 && q < x1 - 8);
      const xm = stud === undefined ? (x0 + x1) / 2 : Math.min(x1 - 6, Math.max(x0 + 6, stud + 22.5));
      for (const z of [zS / 2, zB - 50]) if (stud !== undefined || z === zS / 2) b.screw({ pair: true, pos: [xm, yAch, z], dir: [0, -1, 0], through: 22, receive: 45, insertion: 25, type: 'woodScrew', label: 'back cladding–framing' });
    }
  }
  // voorkant boven de deuren
  const zDoorTop = zDb + 60;                           // deur overlapt de deurbalk 60 mm (aanslag)
  for (const [x0, x1] of slats(-X, X)) {
    b.block({ name: 'Front cladding top', section: clad, rip: x1 - x0 < 94.99 ? x1 - x0 : undefined, ripCuts: 1, min: [x0, yv - 22, zDoorTop + 4], max: [x1, yv, zU(yv - 22) - 2] });
    b.screw({ pair: true, pos: [(x0 + x1) / 2, yv - 22, (zDoorTop + zF) / 2], dir: [0, 1, 0], through: 22, receive: 45, insertion: 25, type: 'woodScrew', label: 'front cladding–door beam' });
  }
  c.zDoorTop = zDoorTop;
}

/** Deuren: aanslagstijlen en deuraanslagen, daarna de kaderdeuren (Z-deuren) met greep, sluiting en grendels. */
function doors(c) {
  const { p, b, X, yv, clad, zS, zV, zDb, nDoor, m, xc, opening, zDoorTop } = c;
  const zD0 = zS - 40, hole = 3;
  const pages = [];                                  // [xa, xb, scharnier links?]
  for (let k = 0; k < m; k++) {
    // naast elke deur een aanslagstijl voor het korte blad van de scharnieren: 98 aan de buitenkanten,
    // 145 breed over een tussenstijl (scharnieren van twee deuren naast elkaar)
    const sa = k === 0 ? -X + 98 + hole : xc[k - 1] + 72.5 + hole, sb = k === m - 1 ? X - 98 - hole : xc[k] - 72.5 - hole;
    const two = !(nDoor % 2 === 1 && k === m - 1);
    if (two) { const w = (sb - sa - hole) / 2; pages.push([sa, sa + w, true, true, k], [sb - w, sb, false, true, k]); }
    else pages.push([sa, sb, true, false, k]);
  }
  const kInside = p.doorCasing === 'inside';
  // aanslagstijlen: staande planken op de voorstijlen/tussenstijlen, in het vlak van de scharnieren (kader buiten:
  // 2 lagen, kader binnen: 1 laag); het korte blad van elk T-scharnier wordt hierop geschroefd. Erachter een
  // deuraanslag (lat in de opening) waar de gesloten deur tegenaan valt.
  const zA0 = zD0, zA1 = zDoorTop, stops = [];
  for (const s2 of [-1, 1]) stops.push({ xa: s2 < 0 ? -X + 3 : X - 98, xb: s2 < 0 ? -X + 98 : X - 3, xv: s2 < 0 ? [-X - 22, -X + 98] : [X - 98, X + 22], xs: s2 * (X - 22.5), lat: s2 < 0 ? [[-X + 45, -X + 140]] : [[X - 140, X - 45]] });
  for (const x of xc) stops.push({ xa: x - 72.5, xb: x + 72.5, xv: [x - 72.5, x + 72.5], xs: x, lat: [[x - 117.5, x - 22.5], [x + 22.5, x + 117.5]] });
  const nA = Math.max(3, Math.ceil((zA1 - zA0) / 500) + 1), zsA = Array.from({ length: nA }, (_, i) => zA0 + 80 + (i * (zA1 - zA0 - 160)) / (nA - 1));
  for (const a2 of stops) {
    b.block({ name: 'Door stop stile', section: a2.xb - a2.xa > 100 ? '22x145' : clad, min: [a2.xa, yv - 22, zA0], max: [a2.xb, yv, zA1], remark: 'hinge board: short leaf of the T-hinges' });
    if (!kInside) {
      b.block({ name: 'Front door stop stile', section: a2.xv[1] - a2.xv[0] > 130 ? '22x145' : '22x120', min: [a2.xv[0], yv - 44, zA0], max: [a2.xv[1], yv - 22, zA1], remark: 'second coat (same plane as the door frame), glued onto the first' });
      b.glueLineStrokeLine([a2.xa, yv - 22, zA0], [a2.xa, yv - 22, zA1]);
    }
    for (const z of zsA) b.screw({ pair: true, pos: [a2.xs, kInside ? yv - 22 : yv - 44, z], dir: [0, 1, 0], through: kInside ? 22 : 44, receive: 70, insertion: 40, type: 'woodScrew', label: `stop stile–${a2.xs === 0 || xc.includes(a2.xs) ? 'intermediate stile' : 'front stile'}` });
    for (const [l0, l1] of a2.lat) {
      b.block({ name: 'Door stop', section: clad, min: [l0, yv, zV + 80], max: [l1, yv + 22, zDb], remark: 'batten in the opening: the closed door rests against this' });
      for (const z of [zV + 200, (zV + zDb) / 2, zDb - 120]) b.screw({ pair: true, pos: [(l0 + l1) / 2 + (l0 < a2.xs ? 10 : -10), yv + 22, z], dir: [0, -1, 0], through: 22, receive: 22, insertion: 13, type: 'woodScrew', label: 'door stop–door stop stile (from inside)' });
    }
  }
  b.glue(stops.length);
  const latEnd = stops.flatMap((a2) => a2.lat);
  for (const [xa, xb, hingeLeft, pair, k] of pages) {
    b.begin(`Door (hinge ${hingeLeft ? 'left' : 'right'}, ${Math.round(xb - xa)} wide)`, `framed door: boards with stiles, rails and braces on the ${kInside ? 'inside' : 'outside'}`);
    // kader aan de buitenkant (zichtbaar, zoals bij Zweedse bergingen) of binnen de deuropening (vrij van stijlen,
    // vloer en deurbalk); elk scharnier zit op een regel (één vlak, één draaias)
    const ks = 95, [o0, o1] = opening(k);
    const freeL = Math.max(o0 + 5, ...latEnd.filter(([l0, l1]) => l0 < xa + 50 && l1 > xa).map(([, l1]) => l1 + 3));
    const freeR = Math.min(o1 - 5, ...latEnd.filter(([l0, l1]) => l1 > xb - 50 && l0 < xb).map(([l0]) => l0 - 3));
    const { yF, xi1 } = framedDoor(axes(b), {
      u0: xa, u1: xb, z0: zD0, z1: zDoorTop, v: yv, size: clad, boards: slats(xa, xb, 2), casing: p.doorCasing, ks, hingeLeft,
      casingU: kInside ? [Math.max(xa, freeL), Math.min(xb, freeR)] : [xa, xb], casingZ: kInside ? [zV + 5, zDb - 5] : [zD0, zDoorTop],
    });
    b.hardware({ id: 'pullHandle', pos: [hingeLeft ? xb - ks / 2 : xa + ks / 2, yF, zD0 + 1000], n: [0, -1, 0], as: [0, 0, 1], size: [150, 25, 4], label: 'door handle' });
    // hangslotbeugel op de slotkant (bij een paar: op de rechterdeur, over de naad); de vaste deur van een paar
    // krijgt binnen twee schuifgrendels (boven en onder)
    if (!pair || !hingeLeft) b.hardware({ id: 'overfallshake', pos: [hingeLeft ? xb : xa, yF, zD0 + 1150], n: [0, -1, 0], as: [1, 0, 0], size: [180, 40, 4], label: 'hasp', explanation: 'with padlock, one per opening' });
    if (pair && hingeLeft) for (const z of [zD0 + 120, zDoorTop - 120]) b.hardware({ id: 'towerBolt', pos: [xb - 40, kInside && xb - 40 > xi1 ? yv + 22 : yv, z], n: [0, 1, 0], as: [0, 0, 1], size: [100, 30, 3], label: 'sliding bolt', explanation: 'fix the fixed door of each pair top and bottom' });
    b.end();
  }
}

/** Legplanken: draaglat op de achterstijlen, legbordregel tussen de stijlen per opening, planken in de diepte. */
function shelves(c) {
  const { p, b, X, yv, ya, st, clad, zV, zDb, m, opening, oMax, xs } = c;
  const nL = p.shelves;
  if (nL > 0) {
    const z0 = zV + 450, z1 = zDb - 300;
    const zs = nL === 1 ? [Math.round((z0 + z1) / 2)] : Array.from({ length: nL }, (_, i) => Math.round(z0 + (i * (z1 - z0)) / (nL - 1)));
    for (const z of zs) {
      b.block({ name: 'Rear cleat', section: '45x45', min: [-X + 45, ya - 70 - 45, z - 45], max: [X - 45, ya - 70, z] });
      for (const x0 of xs) if (x0 + 22.5 > -X + 45 && x0 + 22.5 < X - 45) b.screw({ pos: [x0 + 22.5, ya - 115, z - 22.5], dir: [0, 1, 0], through: 45, receive: 70, insertion: 40, type: 'structuralScrew5', label: 'support batten–stile' });
      for (let k = 0; k < m; k++) {
        const [o0, o1] = opening(k);
        b.block({ name: 'Front shelf rail', section: st, min: [o0, yv + 25, z - 70], max: [o1, yv + 70, z] });
        b.screw({ pair: true, pos: [o0 - 45, yv + 47, z - 35 + 12], dir: [1, 0, 0], through: 45, receive: 300, insertion: 80, type: 'structuralScrew6', label: 'stile–shelf rail' });
        b.screw({ pair: true, pos: [o1 + 45, yv + 47, z - 35 - 12], dir: [-1, 0, 0], through: 45, receive: 300, insertion: 80, type: 'structuralScrew6', label: 'stile–shelf rail' });
        const ly0 = yv + 25, ly1 = ya - 70;
        for (const [x0, x1] of slats(o0, o1, 10)) {
          b.block({ name: 'Shelf', visible: 'upper', section: clad, rip: x1 - x0 < 94.99 ? x1 - x0 : undefined, ripCuts: 1, min: [x0, ly0, z], max: [x1, ly1, z + 22] });
          for (const y of [ly0 + 22, ly1 - 22]) b.screw({ fromRear: true, pos: [(x0 + x1) / 2, y, z + 22], dir: [0, 0, -1], through: 22, receive: 45, insertion: 25, type: 'woodScrew', label: 'shelf–rail' });
        }
      }
    }
    b.bending({ name: 'Shelf rail (paint, tools 30 kg/m)', L: oMax, t: 70, w: 45, n: 1, P: 0.625 * 0.15 * oMax * 1.5, duration: 'long', serviceClass: 2 });
  }
}

/** Sterkte, verankering aan de gevel, afwerking (alleen wat je ziet), maten, info en bouwstappen. */
function strengthAndInfo(c) {
  const { qRoof, muSnow, p, b, B, D, X, zV, tRoof, zT, yAch, zB, nDoor, m, opening, oMax, hDb, lat, zDb, nV, yf, xD, roofM2 } = c;
  // ================= sterkte, stabiliteit =================
  // sneeuw (met ophoping tegen de gevel) op de helft van de dakdiepte → deurbalk
  const q = qRoof * ((yAch - yf) / 2) * 1.5;          // N/mm
  b.bending({ name: 'Door beam (snow)', L: oMax + 45, t: hDb, w: 45, n: 1, P: 0.625 * q * (oMax + 45), duration: 'medium', serviceClass: 2, consequence: 'high' });
  const field = (B - 45) / nV;
  b.bending({ name: 'Tongue-and-groove roof boarding (råspont) (snow + person during maintenance)', L: field, t: 20, w: 95, n: 1, P: 0.625 * qRoof * 95 * field, duration: 'medium', serviceClass: 2, consequence: 'high' });
  // aan de gevel: hoekijzers aan de achterkant van beide zijwanden, hoog en laag (met pluggen in de gevel)
  for (const s of [1, -1]) for (const z of [zV + 250, zB - 250]) b.angleBracket({ c: [s * (X + 22), yAch, z], nA: [s, 0, 0], nB: [0, -1, 0], explanation: 'fix the shed to the facade, with wall plugs' });
  b.message('warning', 'Fix the shed to the house wall (angle brackets with wall plugs) – it is tall and shallow, wind can push it over.');
  b.infoLine('Snow on the roof', `${(muSnow * +p.snow).toFixed(1)} kN/m² (sk ${String(p.snow)} × ${muSnow.toFixed(1)}: snow drifted against the facade)`);
  b.message('warning', 'Snow sliding off the roof of the house is not included: do not place the shed below a roof without a snow guard.');
  reportPermit(b, { extension: true });

  // ================= afwerking: alleen wat je ziet schilderen =================
  const outerSide = { 'Side cladding': 0.6, 'Back cladding': 0.6, 'Front cladding top': 0.6, Fascia: 0.6, Bargeboard: 0.6, 'Door board': 1, 'Door stile': 1, 'Door rail': 1, 'Door brace': 1 };
  for (const d of b.parts) { if (d.name in outerSide) d.applyFinishFactor = outerSide[d.name]; else d.finishing = false; }
  b.infoLine('Painting', 'cladding (outside + end grain), doors, fascia and bargeboards; framing and floor pressure-treated/untreated');

  // ================= maten =================
  b.size('front', [-xD, 0, p.height], [xD, 0, p.height], 'h', 'upper', 0);
  b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
  b.size('front', [-xD, 0, 0], [-xD, 0, p.height], 'v', 'left', 0);
  b.size('front', [-X + 45, 0, zV], [-X + 45, 0, zDb], 'v', 'left', 1);
  b.size('side', [0, yf - 22, 0], [0, yAch, 0], 'h', 'lower', 0);
  b.size('side', [0, yAch, 0], [0, yAch, zT(yAch) + tRoof], 'v', 'right', 0);
  b.text('side', [0, 0, zT(0) + 120], `${p.roofPitch}°`);

  const Hach = Math.round(zT(yAch) + tRoof);
  b.infoLine('Outside dimension (W × D × H)', `${Math.round(2 * xD)} × ${Math.round(yAch - yf + 22)} × ${Hach} mm (front ${p.height}, back ${Hach})`);
  b.infoLine('Doors', `${nDoor} × ± ${Math.round(B / nDoor)} mm wide`);
  b.infoLine('Door beam', `${lat.replace('x', ' × ')} (chosen for snow load)`);
  b.infoLine('Door opening', `${Array.from({ length: m }, (_, k) => Math.round(opening(k)[1] - opening(k)[0])).join(' + ')} × ${Math.round(zDb - zV)} mm (${nDoor} ${nDoor === 1 ? 'door' : 'doors'}${m > 1 ? `, ${m - 1} intermediate stud${m > 2 ? 'and' : ''}` : ''})`);
  b.infoLine('Roof', `${roofM2.toFixed(1)} m², ${p.roofPitch}°, tongue-and-groove boarding + underlay YAP 2200 + shingles`);
  b.infoLine('Interior space', `${Math.round(B - 90)} × ${Math.round(D - 70 - 25)} mm deep`);

  b.step('Lay concrete slabs or plinth blocks level on gravel, 20 mm from the wall. Make the foundation: front and rear beam with floor joists between (max. 600 c/c), check the diagonals. Screw the floor boards on.');
  b.step(`Stand the stiles on the floor: 2 angled structural screws per stile from outside through floor and foundation. Bevel the top of the door beam and back rail at ${p.roofPitch}° (circular saw tilted), place them on the stiles and screw down from above. Fit the side rails between the front and rear stiles.`);
  b.step(`Cut the rafters with both ends square (${p.roofPitch}°), lay them on the door beam and back rail and fix them with hurricane ties (hurricane tie (takstolsankare), on the inside). Fix the frame to the wall with angle brackets.`);
  b.step('Screw the roof boarding (råspont) onto the rafters, with the tongue facing up (ridge). Fit the fascia and bargeboards.');
  b.step('Roof: drip edge along the front and sides, underlay (YAP 2200) parallel to the front edge with 10 cm overlap, nailed down. Shingles: start with a starter row along the front edge, then row by row upwards, 4 nails per strip. Finish the top against the wall with a strip of underlay running 10 cm up the wall, covered with a wall trim.');
  b.step('Clad the sides and back wall with vertical weatherboards (3 mm gap, bottom 30 mm above the ground, cut at an angle against the bargeboard).');
  b.step(`Make the ${nDoor === 1 ? 'door' : 'doors'}: boards with a frame on the outside: two stiles over the full height, rails between them (three for a tall door: bottom, middle, top) and in every bay a brace from the bottom at the hinge side to the top at the lock side, at each end fitting with two saw cuts in the corner between rail and stile (mark on the door); screw from inside through the boards into the ledges. Paint the Z in a contrasting colour (white) if you like. Hang them with T-hinges, fit the handle, hasp${nDoor >= 2 ? ' and slide bolts on the fixed door of each pair' : ''}.`);
  if (p.shelves > 0) b.step('Inside, for each shelf screw a rail between the front and intermediate stiles and a cleat on the rear stiles, and lay the shelves on them (boards across the depth).');
  b.step('Paint everything with linseed-oil paint (e.g. Falu red or linseed oil paint), 2 coats; end grain extra.');
}

// Voorbeeld: breed berghok met 4 deuren (2 × dubbel, tussenstijl in het midden)
export const shedWide = {
  ...shed, id: 'wideShed', name: 'Wide lean-to shed (4 doors)', sv: 'Väggförråd, 4 dörrar',
  description: 'Wide lean-to shed against the garage: two double Z-doors with an intermediate stile, shelves behind each opening, mono-pitch roof with shingles.',
  parameters: shed.parameters.map((q) => (q.id === 'width' ? { ...q, defaultValue: 3000 } : q.id === 'doors' ? { ...q, defaultValue: '4' } : q)),
};

/** De ontwerpen in dit bestand (voor het register in index.js). */
export const designs = [shed, shedWide];
