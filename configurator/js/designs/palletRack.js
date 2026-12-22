// Open stelling voor opbergboxen in de stijl van een palletstelling:
//  - zijframes: twee staanders (voor/achter) met een zigzag van schoren op de buitenkant, zoals de staanderframes
//    van een palletstelling; tussen de vakken losse staanderparen;
//  - per niveau een ligger voor en achter, op de buitenkant van de staanders en met slotbouten vastgezet,
//    doorlopend over de hele breedte;
//  - legborden: per vak uitneembaar, dekplanken van voor naar achter van onderaf op twee klampen geschroefd die
//    net achter de liggers vallen; het bovenblad zit vast (van onderaf door hoekbalkjes tegen de liggers);
//  - achterschoren in een V (breed: W) over de achterste liggers tegen scheeftrekken in de breedte.
// Vakmaten volgen uit de gekozen box (bouwstenen/boxen.js).
import { parseSize } from '../core/catalogue.js';
import { axes, cornerCleat, distribution } from '../blocks/basis.js';
import { fits, lasting, MAXL } from '../blocks/beam.js';
import { finishParameter } from '../blocks/parameters.js';
import { boxParameters, boxBay, boxInfo } from '../blocks/boxes.js';

const HMAX = 2400, BMAX = MAXL;                // breedte: liggers in één stuk (langste standaardlengte min zaagverlies)
const SY = 45;                                  // staanderdikte in de diepte (liggers en schoren erop)
const TL = 45;                                  // liggerdikte
const BRACE = '21x95';                         // schoren van de frames en de achterschoor
const FLOOR = 60;                               // onderste ligger boven de vloer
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
    { id: 'deck', label: 'Deck boards', group: 'Material', type: 'choice', defaultValue: '21x95', options: [{ value: '21x95', label: '21 × 95 mm planed' }, { value: '21x118', label: '21 × 118 mm planed' }, { value: '45x95', label: '45 × 95 mm structural timber (heavy boxes, deep)' }] },
    finishParameter('none'),
  ],
  groups: () => ['structural', 'planed'],
  fixMat: () => 'galvanised',
  build(p, b) { buildPalletRack(p, b); },
};

function buildPalletRack(p, b) {
  const { x, bw, cw, hr, d, q } = boxBay(p);
  const sX = parseSize(p.upright).w;           // breedte van de staander aan de voorkant
  const { t: tp, w: wp } = parseSize(p.deck);

  // ---- ligger: de lichtste die het vak overspant (halve last per ligger) ----
  const Lv = cw + sX;                            // hart–hart staanders
  const qL = q / 2;
  const joist = JOISTS.find((m) => fits(parseSize(m).w, TL, Lv, qL, 1.5, lasting(parseSize(m).w, TL))) ?? JOISTS[JOISTS.length - 1];
  const hL = parseSize(joist).w;

  // ---- maten: breedte, diepte, hoogte ----
  const widthAt = (k) => (k + 1) * sX + k * cw;
  let K = p.columns;
  while (K > 1 && widthAt(K) > BMAX) K--;
  if (widthAt(K) > BMAX) { b.message('error', `One bay with ${p.perBay} × ${x.name} becomes ${Math.round(widthAt(1))} mm wide: fewer boxes per bay.`); b.abort(); return; }
  if (K < p.columns) b.adjusted(`Bays side by side limited to ${K}: with ${p.columns} the shelving becomes wider than 5.4 m (longest beam).`);
  const B = widthAt(K), X = B / 2;
  const D = Math.max(d, 2 * (TL + SY) + 120);    // buitenmaat over de liggers = diepte van het legbord
  const Y = D / 2;
  const zDeck0 = FLOOR + hL;                      // onderkant onderste legbord
  const pitchStep = tp + hr + hL;                    // van legbord tot legbord
  // altijd een bovenblad op de bovenste liggers: anders steken de staanders als losse stompjes boven de boxen uit
  const nDeck = (R) => R + 1;
  const height = (R) => zDeck0 + R * pitchStep + tp;
  let R = p.rows;
  while (R > 1 && height(R) > HMAX) R--;
  if (R < p.rows) b.adjusted(`Rows limited to ${R}: with ${p.rows} rows ${x.name} the rack becomes taller than 2.4 m.`);
  const H = height(R), N = nDeck(R);
  const zDeck = (i) => zDeck0 + i * pitchStep;          // onderkant legbord i (= bovenkant liggers)
  const frameX = Array.from({ length: K + 1 }, (_, j) => -X + j * (sX + cw));   // linkerkant staanderpaar j
  const yF = -Y + TL, yB = Y - TL - SY;           // voorkant voorste / achterste staander
  const Hs = zDeck(N - 1);                          // staanders tot onder het bovenblad

  // ---- zijframes en tussenstaanders ----
  for (const [j, x0] of frameX.entries()) {
    const end = j === 0 || j === K;
    if (end) b.begin(`Side frame ${j === 0 ? 'left' : 'right'}`, 'two uprights with a zigzag of braces on the outside; assemble flat on the floor');
    for (const y0 of [yF, yB]) b.block({ name: 'Upright', section: p.upright, min: [x0, y0, 0], max: [x0 + sX, y0 + SY, Hs], remark: 'top square and flat (capping board on top)' });
    if (end) { braces(b, { x: j === 0 ? x0 : x0 + sX, side: j === 0 ? -1 : 1, y0: yF, y1: yB + SY, z0: FLOOR, z1: H }); b.end(); }
  }

  // ---- liggers voor en achter, met slotbouten aan elke staander ----
  b.begin('Beams', `per level a joist ${joist.replace('x', ' × ')} at front and rear, with 2 carriage bolts M8 to every upright`);
  const zBolt = (zt) => [zt - 35, zt - hL + 25 + (hL - 95) / 2];   // 4d tot de belaste bovenrand, ≥ 3d tot de onderrand
  for (let i = 0; i < N; i++) {
    const zt = zDeck(i);
    for (const [ya, sy, name] of /** @type {[number, number, string][]} */ ([[-Y, 1, 'Front beam'], [Y - TL, -1, 'Rear beam']])) {
      b.block({ name, section: joist, min: [-X, ya, zt - hL], max: [X, ya + TL, zt], remark: 'lightly round over the end grain' });
      for (const x0 of frameX) for (const z of zBolt(zt)) b.bolt({ pos: [x0 + sX / 2, sy > 0 ? -Y : Y, z], dir: [0, sy, 0], clamp: TL + SY, d: 8, label: 'bearer–upright' });
    }
  }
  b.end();

  // ---- legborden: uitneembaar per vak (dekplanken op twee klampen die achter de liggers vallen); het bovenblad
  //      zit vast: dekplanken van onderaf door hoekbalkjes tegen de liggers ----
  const As = axes(b);
  const deckDistribution = (a0, a1) => distribution(a0, a1, wp, 4, 'equal');
  const LEDGE = '21x33', kh = 33, kb = 21, playful = 2;   // klamp rechtop; speling tot ligger en staander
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
      for (const qd of deckDistribution(xa + 2, xb - 2)) {   // 2 mm van de staanders, de afdekplank erover sluit aan
        b.block({ name: 'Top board', section: p.deck, visible: 'upper', min: [qd.a0, -Y, zt], max: [qd.a1, Y, zt + tp], rip: qd.rip, ripCuts: qd.rip ? 1 : 0, remark: 'lightly round the edges' });
        const xm = (qd.a0 + qd.a1) / 2, bw2 = qd.a1 - qd.a0, dx = bw2 >= 70 ? [-bw2 / 4, bw2 / 4] : [0];
        for (const bk of battens) for (const ddx of dx) bk.lower(xm + ddx, { receive: tp, label: 'top board–corner cleat (from below)' });
      }
      b.end();
      continue;
    }
    // uitneembaar legbord: ligt met de planken op de liggers, de klampen vallen er net achter (kan niet
    // verschuiven), opzij sluiten de staanders het in; optillen en schuin naar voren eruit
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

  // ---- bovenblad: afdekplank over elk staanderpaar (anders een gat tussen voor- en achterstaander) ----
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
        b.glueLineStrokeLine([x0 + 8, ys, zt], [x0 + sX - 8, ys, zt]);
        nDowel += 2;
      }
      for (const yl of [-Y + TL / 2, Y - TL / 2]) b.glueLineStrokeLine([x0 + 8, yl, zt], [x0 + sX - 8, yl, zt]);
      b.glue(1);
    }
    b.article('woodDowel', nDowel, 'dowels Ø8 × 40 capping board–upright (fluted, with wood glue)');
    b.end();
  }

  // ---- achterschoren over de liggers: tegen scheeftrekken in de breedte ----
  const anchors = rearBraces(b, { X, Y, joists: Array.from({ length: N }, (_, i) => [zDeck(i) - hL, zDeck(i)]) });

  // ---- sterkte ----
  const load = `${x.name} filled (± ${x.kg} kg per box)`;
  b.bending({ name: `Joist ${joist.replace('x', ' × ')} (${load})`, L: Lv, t: hL, w: TL, n: 1, P: 0.625 * qL * Lv, duration: 'long' });
  const Ld = D - TL;                                // dekplank van ligger tot ligger (hart–hart)
  b.bending({ name: `Deck board (${load})`, L: Ld, t: tp, w: deckW, n: 1, P: 0.625 * q * (deckW + 4), duration: 'long' });
  if (H > 1000) { b.message('warning', `Tall shelving: anchor to the wall with ${anchors.length} angle brackets (tipping hazard).`); b.wallAnchor({ side: 1, xs: anchors, explanation: 'shelving against the wall, under the top beam' }); }

  // ---- maten, info, stappen ----
  b.size('front', [-X, 0, H], [X, 0, H], 'h', 'upper', 0);
  b.size('front', [frameX[0] + sX, 0, zDeck(0) + tp], [frameX[1], 0, zDeck(0) + tp], 'h', 'lower', 0);
  b.size('front', [-X, 0, 0], [-X, 0, H], 'v', 'left', 0);
  if (N > 1) b.size('front', [-X, 0, zDeck(0) + tp], [-X, 0, zDeck(1) - hL], 'v', 'left', 1);
  b.size('side', [0, -Y, H], [0, Y, H], 'h', 'upper', 0);
  const nBox = K * R * p.perBay;
  b.infoLine('Outside dimension (W × D × H)', `${Math.round(B)} × ${Math.round(D + 21)} × ${Math.round(H)} mm (depth with the rear braces)`);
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
 * Zigzag van schoren (plat op de buitenkant van een zijframe, x = vlak van de staanders, kant = ±1 naar buiten):
 * een regel onder en boven en daartussen diagonalen die beurtelings van voor naar achter lopen, met verticaal
 * afgezaagde uiteinden gelijk met de buitenkant van de staanders; twee schuine einden op dezelfde staander laten
 * 10 mm tussen elkaar (zoals bij een staanderframe van een palletstelling).
 */
function braces(b, { x, side, y0, y1, z0, z1 }) {
  const { t, w } = parseSize(BRACE);
  const n = [side, 0, 0];
  const rail = (za, name) => {
    b.block({ name, section: BRACE, min: [side > 0 ? x : x - t, y0, za], max: [side > 0 ? x + t : x, y1, za + w] });
    for (const y of [y0 + 22.5, y1 - 22.5]) b.screw({ pair: true, pos: [x + side * t, y, za + w / 2], dir: [-side, 0, 0], through: t, receive: 95, insertion: 35, type: 'woodScrew', label: 'brace–upright' });
  };
  rail(z0, 'Lower frame rail');
  rail(z1 - w, 'Upper frame rail');
  const za = z0 + w + 10, zb = z1 - w - 10, Ly = y1 - y0;
  const nS = Math.max(1, Math.round((zb - za) / (1.2 * Ly)));
  const hS = (zb - za) / nS;
  for (let s = 0; s < nS; s++) {
    // diagonaal van (yA, onderband) naar (yB, bovenband); verticale breedte van de schuine plank w' = w / cos α
    const lo = za + s * hS + (s > 0 ? 5 : 0), hi = za + (s + 1) * hS - (s < nS - 1 ? 5 : 0);
    const ga = Math.atan2(hi - lo, Ly);
    let wv = w / Math.cos(ga);
    if (wv > (hi - lo) / 2) wv = (hi - lo) / 2;
    const [ya, yb] = s % 2 === 0 ? [y0, y1] : [y1, y0];
    const poly = [[x, ya, lo], [x, ya, lo + wv], [x, yb, hi], [x, yb, hi - wv]];
    const L = Math.hypot(Ly, hi - lo - wv), corner = +(90 - (Math.atan2(hi - lo - wv, Ly) * 180) / Math.PI).toFixed(1);
    b.part({ name: 'Frame brace', section: BRACE, poly, n, as: [0, (yb - ya) / Ly, 0], length: L, angleA: corner, angleB: corner, remark: 'ends cut vertically, flush with the outside of the uprights' });
    for (const [y, z] of [[ya + Math.sign(yb - ya) * 22.5, lo + wv / 2 + 4], [yb - Math.sign(yb - ya) * 22.5, hi - wv / 2 - 4]]) {
      b.screw({ pair: true, pos: [x + side * t, y, z], dir: [-side, 0, 0], through: t, receive: 95, insertion: 35, type: 'woodScrew', label: 'brace–upright' });
    }
  }
}

/**
 * Achterschoren: plat over de achterkant van de achterste liggers, in een V (of bij een brede stelling een W):
 * de breedte in een even aantal stukken van hooguit 1,2 m, per stuk een schoor van de bovenste naar de onderste
 * ligger, beurtelings andersom, te beginnen in de buitenhoek boven. Per gekruiste ligger 2 schroeven; uiteinden
 * horizontaal, gelijk met de bovenkant van de bovenste en de onderkant van de onderste ligger. Zo gaat de stelling
 * niet scheef in de breedte, bij elke vakbreedte en vakhoogte.
 *   liggers: [[onderkant, bovenkant], …] van de achterste liggers; Y: achterkant liggers
 * Geeft per toppunt een x net onder de bovenste ligger (plek voor een muuranker, door de schoor).
 */
function rearBraces(b, { X, Y, joists }) {
  if (joists.length < 2) return [];                // één niveau: laag genoeg, de zijframes houden hem
  const { t, w } = parseSize(BRACE);
  const lo = joists[0][0], hi = joists[joists.length - 1][1], zAnchor = joists[joists.length - 1][0] - 25;
  const n = 2 * Math.ceil((2 * X) / 2400), xk = Array.from({ length: n + 1 }, (_, k) => -X + (k * 2 * X) / n);
  const anchors = [];
  b.begin('Rear braces', `${n === 2 ? 'V' : 'zigzag'} over the rear joists, 2 screws per joist`);
  for (let k = 0; k < n; k++) {
    // schoor van boven (xb) naar onder (xo): onderkant [xo, xo + s·wh], bovenkant [xb − s·wh, xb]
    const [xb, xo] = k % 2 === 0 ? [xk[k], xk[k + 1]] : [xk[k + 1], xk[k]];
    const s = Math.sign(xb - xo), al = Math.atan2(hi - lo, Math.abs(xb - xo)), wh = w / Math.sin(al);
    const poly = [[xo, Y, lo], [xo + s * wh, Y, lo], [xb, Y, hi], [xb - s * wh, Y, hi]];
    const middle = (z) => xo + (s * wh) / 2 + ((z - lo) / (hi - lo)) * (xb - s * wh - xo);
    const deg = +((al * 180) / Math.PI).toFixed(1);
    b.part({ name: 'Rear brace', section: BRACE, poly, n: [0, 1, 0], as: [s, 0, 0], length: Math.hypot(Math.abs(xb - xo), hi - lo) + wh / 2, angleA: deg, angleB: deg, remark: 'ends cut horizontally, flush with the bottom and top beam' });
    for (const [za, zb] of joists) {
      // schroeven in het deel van de ligger dat de schoor bedekt (bij de uiteinden niet midden op de ligger)
      const zm = za === lo ? za + Math.min(30, (zb - za) / 2) : zb === hi ? zb - Math.min(30, (zb - za) / 2) : (za + zb) / 2;
      b.screw({ pair: true, pos: [middle(zm), Y + t, zm], dir: [0, -1, 0], through: t, receive: TL, insertion: 30, type: 'woodScrew', label: 'rear brace–bearer' });
    }
    if (k % 2 === 0 || k === n - 1) anchors.push(middle(zAnchor));   // één anker per toppunt
  }
  b.end();
  return anchors;
}
