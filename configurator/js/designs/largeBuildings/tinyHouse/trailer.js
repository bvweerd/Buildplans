// The bought trailer under the tiny house: only drawn, with the brackets that hold the floor frame on it.
import { boxShape, roundShape } from '../../../blocks/roundShape.js';

/** Trailers of 3500 kg: length of the platform, own weight, article. The one of 5.4 m is a real one (Vlemmix TH540), the others follow from it. */
export const TRAILERS = {
  54: { length: 5400, own: 570, id: 'tinyTrailer54' },
  60: { length: 6000, own: 630, id: 'tinyTrailer60' },
  66: { length: 6600, own: 690, id: 'tinyTrailer66' },
};
export const GROSS = 3500, DECK = 620, WIDE = 2440, TOW = 1300;      // total weight; height of the platform; its width; drawbar
const R = 262, GREY = '#8d9095', BLACK = '#26272a', BEAM = 100;

/** Cross members (x) the floor frame lies on. */
export const crossMembers = (L) => { const n = Math.ceil((L - 200) / 900); return Array.from({ length: n + 1 }, (_, i) => -L / 2 + 100 + (i * (L - 200)) / n); };

export function drawTrailer(b, t) {
  const X = t.length / 2, z0 = DECK - BEAM, box = (/** @type {number[]} */ lo, /** @type {number[]} */ hi, name = 'Trailer (bought)', colour = GREY) => boxShape(b, name, lo, hi, colour);
  for (const y of [-WIDE / 2 + 30, -550, 550, WIDE / 2 - 30]) box([-X, y - 30, z0], [X, y + 30, DECK]);
  for (const x of crossMembers(t.length)) box([x - 25, -WIDE / 2 + 60, z0 + 20], [x + 25, WIDE / 2 - 60, DECK]);
  for (const x of [-380, 380]) for (const s of [-1, 1]) {
    roundShape(b, 'Trailer wheel', [x + 150, s * 1090 - 90, R], 1, R, 180, BLACK);
    roundShape(b, 'Trailer wheel rim', [x + 150, s > 0 ? 1180 : -1184, R], 1, 150, 4, '#b9bcc0');
  }
  for (const x of [-230, 530]) box([x - 30, -1000, R - 30], [x + 30, 1000, R + 30], 'Trailer axle');
  for (const x of [-230, 530]) for (const s of [-1, 1]) box([x - 30, s * 700 - 30, R + 30], [x + 30, s * 700 + 30, z0], 'Trailer axle');
  // drawbar: two beams that meet at the coupling
  for (const s of [-1, 1]) b.cladding({ name: 'Trailer drawbar', poly: [[-X, s * 520, z0], [-X, s * 620, z0], [-X - TOW, s * 50, z0], [-X - TOW, 0, z0]], n: [0, 0, 1], as: [1, 0, 0], t: 90, colour: GREY, kg: 0 });
  box([-X - TOW - 180, -40, z0 + 10], [-X - TOW, 40, z0 + 100], 'Trailer coupling', BLACK);
  box([-X - 760, -35, 120], [-X - 690, 35, DECK + 60], 'Jockey wheel', BLACK);
  for (const x of [-X + 180, X - 180]) for (const s of [-1, 1]) box([x - 25, s * 950 - 25, 0], [x + 25, s * 950 + 25, z0], 'Corner steady (down when parked)', GREY);
  b.article(t.id, 1, 'total weight 3500 kg, with papers for registration; compare the platform and its height with the drawing before you build');
}

/** Steel angles from the edge beams to the cross members. Returns their number. */
export function chassisBrackets(c, xs, joists) {
  const { b, yw, ts, hV } = c; let n = 0;
  for (const x0 of xs) for (const s of [-1, 1]) {
    // beside a joist, over the cross member: 80 mm of angle with its bolt in the middle
    const near = joists.find((/** @type {number} */ j) => Math.abs(j - x0) < 22.5 + 45), x = near === undefined ? x0 : near + (x0 >= near ? 68 : -68), y = s * (yw - ts);
    b.hole({ pos: [x, s * yw, DECK + hV / 2], dir: [0, -s, 0], d: 13, L: ts, label: 'hole Ø13 for the bolt M12' });
    b.hardware({ id: 'chassisBracket', pos: [x, y, DECK + hV / 2], n: [0, -s, 0], as: [1, 0, 0], size: [80, hV, 8], label: 'steel angle on the chassis', explanation: 'one bolt M12 through the edge beam, one through the cross member or the hole the maker made for it' });
    n++;
  }
  return n;
}
