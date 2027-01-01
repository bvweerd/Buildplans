// Pallet bench: low bench on a frame, with cushions.
import { WOOD_OUTSIDE_DECKING_BOARDS, finishParameter, fixMatParameter, number, speciesParameter } from '../blocks/parameters.js';
import { cushionParameter, cushionRow } from '../blocks/cushions.js';
import { equalBoards, ripSize, screwsAcross } from '../blocks/distribute.js';

// ===================================================================== pallet bench
export const palletBench = { // #14
  id: 'palletBench', name: 'Pallet-style sofa', sv: 'Pallsoffa', category: 'Garden furniture', outside: true, sitting: true,
  description: 'Lounge sofa in pallet style, but made of new planed wood: stacked "pallets" as the seat and an upright pallet as the back. With cushions on top.',
  parameters: [number('length', 'Length', 1000, 2000, 1200), number('depth', 'Seat depth', 600, 900, 800), cushionParameter(), { id: 'layers', label: 'Layers (seat height)', group: 'Dimensions', type: 'number', min: 1, max: 3, step: 1, defaultValue: 2, hint: '± 140 mm per layer, + cushion' }, { id: 'back', label: 'Backrest', group: 'Dimensions', type: 'tick', defaultValue: true }, speciesParameter(WOOD_OUTSIDE_DECKING_BOARDS), fixMatParameter('hotDipGalvanised'), finishParameter('woodOil')],
  groups: (p) => WOOD_OUTSIDE_DECKING_BOARDS[p.material].groups,
  build(p, b) {
    const L = p.length, D = p.depth, X = L / 2, ld = '22x95', reg = '45x95';
    const ns = 4, xs = Array.from({ length: ns }, (_, i) => -X + (i * (L - 45)) / (ns - 1));   // 4 beams
    // with a back the beams run to behind the back: the back beams stand next to them, with carriage bolts
    const yRear = p.back ? D / 2 + 22 + 95 : D / 2;
    const pallet = (z0, label) => {
      b.begin('Seat pallet', 'upside down: top deck, bearers, bottom deck');
      for (const x0 of xs) b.block({ name: 'Bearer', section: reg, chamfer: { direction: [0, 0, -1], size: 15 },  min: [x0, -D / 2, z0 + 22], max: [x0 + 45, yRear, z0 + 117], remark: p.back ? 'runs through at the back to behind the back; round over the end grain' : 'round over the end grain' });
      // upper deck: boards with a gap; first, because its screws go up through the bearers where the bottom deck comes
      for (const [y0, y1] of equalBoards(-D / 2, D / 2, 95, 25)) {
        b.block({ name: 'Deck board', visible: 'upper', section: ld, min: [-X, y0, z0 + 117], max: [X, y1, z0 + 139], rip: ripSize(y1 - y0, 95), ripCuts: 1, remark: 'round the edges' });
        for (const x0 of xs) for (const y of screwsAcross(y0, y1)) b.screw({ fromRear: true, pos: [x0 + 22.5, y, z0 + 139], dir: [0, 0, -1], through: 22, receive: 95, insertion: 30, type: 'deckScrew', label: `deck board–bearer (${label})` });
      }
      // lower deck: 3 boards lengthwise
      for (const y of [-D / 2, -47.5, D / 2 - 95]) {
        b.block({ name: 'Bottom deck board', section: ld, min: [-X, y, z0], max: [X, y + 95, z0 + 22] });
        for (const x0 of xs) b.screw({ pair: true, pos: [x0 + 22.5, y + 47.5, z0], dir: [0, 0, 1], through: 22, receive: 95, insertion: 30, type: 'deckScrew', label: `bottom deck–bearer (${label})` });
      }
      b.end();
    };
    for (let i = 0; i < p.layers; i++) pallet(i * 139, `layer ${i + 1}`);
    const Hs = p.layers * 139;
    for (let i = 1; i < p.layers; i++) for (const x of [-X + 200, X - 200]) for (const sy of [1, -1]) b.angleBracket({ c: [x, sy * (D / 2 - 95), i * 139], nA: [0, 0, 1], nB: [0, -sy, 0], leg: [35, 20], explanation: 'layers joined together, behind the outer bottom deck board' });
    if (p.back) {
      // upright pallet behind the seat: beams vertical, deck boards to the front
      const ya = D / 2, Hr = Math.max(Hs + 400, 750);
      // back beams next to the beams of the seat (inside), 2 carriage bolts M10 per layer – no brackets
      const xr = xs.map((x0) => (x0 < 0 ? x0 + 45 : x0 - 45));
      for (const x0 of xr) b.block({ name: 'Back stringer', section: reg, min: [x0, ya + 22, 0], max: [x0 + 45, ya + 117, Hr], remark: 'next to the seat stringer, bolted; round over the top' });
      for (const [i, x0] of xs.entries()) for (let l = 0; l < p.layers; l++) for (const dz of [30, 65]) {
        const towardInside = x0 < 0 ? 1 : -1;
        b.bolt({ pos: [towardInside > 0 ? x0 : x0 + 45, ya + 22 + 47.5, l * 139 + 22 + dz], dir: [towardInside, 0, 0], clamp: 90, d: 10, label: 'bearer–back stringer' });
        void i;
      }
      // back boards above the seat (below it the beam ends form the rear)
      for (const [z0, z1] of equalBoards(Hs, Hr, 95, 25)) {
        b.block({ name: 'Back board', visible: 'front', section: ld, min: [-X, ya, z0], max: [X, ya + 22, z1], rip: ripSize(z1 - z0, 95), ripCuts: 1, remark: 'round the edges' });
        for (const x0 of xr) for (const z of screwsAcross(z0, z1)) b.screw({ fromRear: true, pos: [x0 + 22.5, ya, z], dir: [0, 1, 0], through: 22, receive: 95, insertion: 30, type: 'deckScrew', label: 'back board–back stringer' });
      }
      b.message('info', `Back ${Hr - Hs} mm above the deck boards; with a 10 cm seat cushion and a back cushion it sits like a lounge sofa.`);
      b.bending({ name: 'Back board (leaning back)', L: (L - 45) / (ns - 1), t: 22, w: 95, n: 2, P: 400 });
    }
    if (p.cushions && p.cushions !== 'none') cushionRow(b, { mark: p.cushions, length: L, depth: D - (p.back ? 140 : 0), as: [1, 0, 0],
      seat: (u, v) => [-X + u, -D / 2 + v, Hs], ...(p.back ? { nBack: [0, -1, 0], back: (u, s2) => [-X + u, D / 2, Hs + s2] } : {}) });
    b.bending({ name: 'Deck board (1 person)', L: (L - 45) / (ns - 1), t: 22, w: 95, n: 3, P: 1000 });
    b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
    b.size('front', [-X, 0, 0], [-X, 0, Hs], 'v', 'left', 0);
    b.size('side', [0, -D / 2, 0], [0, D / 2 + (p.back ? 117 : 0), 0], 'h', 'lower', 0);
    b.infoLine('Seat height', `${Hs} mm + cushion`);
    b.step('Cut stringers and boards; round over all edges and end grain (that makes the difference from a real pallet).');
    b.step(`Build ${p.layers} "pallets" upside down: lay the top deck boards face down with 25 mm gap, set the 4 stringers on them and screw them on from below, heads countersunk in the stringers. Then screw on the bottom deck.`);
    b.step('Stack the layers and join them with small angle brackets just behind the outer bottom deck boards, within reach from the front and the rear (short bit or angle driver). Finish and lay cushions on it.');
    if (p.back) b.step('Set the back stringers upright next to the seat stringers that run through at the back and bolt them on (2 carriage bolts M10 per layer). Screw the back boards on from behind through the back stringers, above the seat.');
  },
};

export default palletBench;
