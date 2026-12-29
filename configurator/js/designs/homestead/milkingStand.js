// Milking stand for goats and sheep: a deck on a leg frame with a head gate. The gate is one fixed and one turning bar between two
// pairs of rails; a pin through the upper rails holds the turning bar.
import { axes, layer } from '../../blocks/basis.js';
import { legFrame } from '../../blocks/legFrame.js';
import { finishParameter, number } from '../../blocks/parameters.js';
import { roundShape } from '../../blocks/roundShape.js';

const T = 28, UP = 45, UW = 70, R = 28, RW = 70;           // deck; upright 45 × 70; gate rails 28 × 70
const KINDS = {
  dwarf: { label: 'dwarf goat', length: 950, width: 500, kg: 40, neck: 80, throat: 260 },
  goat: { label: 'dairy goat', length: 1150, width: 560, kg: 90, neck: 100, throat: 350 },
  sheep: { label: 'dairy sheep', length: 1150, width: 600, kg: 110, neck: 125, throat: 300 },
};

export default {
  id: 'milkingStand', name: 'Milking stand for goats and sheep', sv: 'Mjölkpall för get och får', category: 'Animals', outside: true,
  description: 'Stand that brings the udder to a comfortable height, with a head gate and a feed shelf: the animal eats quietly while you milk, trim its hooves or treat it.',
  parameters: [
    { id: 'animal', label: 'Animal', group: 'Dimensions', type: 'choice', defaultValue: 'goat', options: Object.entries(KINDS).map(([value, k]) => ({ value, label: k.label })) },
    number('height', 'Deck height', 300, 550, 420, { hint: '400–450 mm to milk from a stool; an old or heavily pregnant animal needs it lower' }),
    { id: 'feed', label: 'Feed shelf', group: 'Layout', type: 'tick', defaultValue: true },
    finishParameter('linseedOil'),
  ],
  groups: () => ['structural', 'batten', 'deckingBoards_spruce'],
  fixMat: () => 'hotDipGalvanised',
  build(p, b) {
    const a = KINDS[p.animal] ?? KINDS.goat, X = a.length / 2, Y = a.width / 2, H = p.height, zt = H - T, A = axes(b);
    b.begin('Base', 'four legs in a ring of rails under the deck');
    legFrame(A, { X, Y, top: zt, rails: [{ name: 'Top', z: zt - 95, h: 95 }, { name: 'Low', z: 70, h: 70 }], remark: 'treat the foot with end-grain preservative' });
    b.end();
    // deck boards across, so the hooves have grip; the gap lets water through
    layer(axes(b, { u: [0, 1, 0], v: [-1, 0, 0] }), { name: 'Deck board', size: '28x120', s: [-Y, Y], r: [-X, X], surface: zt, gap: 8, distribution: 'equal', fastening: 'outside', filter: /rail/, label: 'deck board–rail', extra: { groups: ['deckingBoards_spruce'], remark: 'ribbed side up' }, outside: true });
    const G = gate(b, { X, Y, H, zt, a });
    if (p.feed) feed(b, { X, H, yu: G.yu });
    report(p, b, { a, X, Y, H, top: G.top });
  },
};

/** Uprights bolted to the front end rail, two pairs of rails with the neck bars between them. */
function gate(b, { X, Y, H, zt, a }) {
  const yu = Y - 45, z1 = H + a.throat, z2 = z1 + 430, top = z2 + RW + 60, x0 = X, x1 = X + UP;
  b.begin('Head gate', 'two uprights, two pairs of rails, one fixed and one turning bar');
  for (const s of [-1, 1]) b.block({ name: 'Gate upright', section: '45x70', min: [x0, Math.min(s * yu, s * (yu - UW)), 70], max: [x1, Math.max(s * yu, s * (yu - UW)), top], chamfer: { direction: [0, 0, 1], size: 15 } });
  for (const [z, name] of /** @type {[number, string][]} */ ([[z1, 'Lower gate rail'], [z2, 'Upper gate rail']])) for (const e of [-1, 1]) {
    const xa = e < 0 ? x0 - R : x1;
    b.block({ name, section: '28x70', min: [xa, -yu, z], max: [xa + R, yu, z + RW], remark: 'round over the edges' });
    for (const s of [-1, 1]) for (const [dy, dz] of e < 0 ? [[-18, 18], [18, 52]] : [[-18, 52], [18, 18]]) b.screw({ pos: [e < 0 ? xa : xa + R, s * (yu - UW / 2) + dy, z + dz], dir: [-e, 0, 0], through: R, receive: UP, insertion: 32, type: 'deckScrew', label: 'gate rail–upright' });
  }
  // neck opening in the middle: the fixed bar on one side, the turning one on the other
  const n = a.neck / 2, bar = (name, y, extra = {}) => b.block({ name, section: '45x70', min: [x0, y, z1 - 60], max: [x1, y + UW, z2 + RW + 60], remark: 'round over the edges well', ...extra });
  bar('Fixed neck bar', -n - UW);
  for (const z of [z1, z2]) for (const e of [-1, 1]) for (const [dy, dz] of e < 0 ? [[-18, 18], [18, 52]] : [[-18, 52], [18, 18]]) b.screw({ pos: [e < 0 ? x0 - R : x1 + R, -n - UW / 2 + dy, z + dz], dir: [-e, 0, 0], through: R, receive: UP, insertion: 32, type: 'deckScrew', label: 'gate rail–fixed bar' });
  bar('Turning neck bar', n);
  b.bolt({ pos: [x0 - R, n + UW / 2, z1 + RW / 2], dir: [1, 0, 0], clamp: UP + 2 * R, d: 10, label: 'pivot of the neck bar (do not tighten; second nut)' });
  b.hole({ pos: [x0 - R, n + UW / 2, z2 + RW / 2], dir: [1, 0, 0], d: 13, L: UP + 2 * R, label: 'pin that closes the gate' });
  roundShape(b, 'Gate pin', [x0 - R - 25, n + UW / 2, z2 + RW / 2], 0, 6, UP + 2 * R + 50, '#8d9296');
  b.article('stemPin', 1, 'through the upper gate rails and the turning bar; tie it to the gate with a cord');
  b.end();
  for (const s of [-1, 1]) for (const z of [zt - 57, 105]) b.bolt({ pos: [X + UP, s * (yu - UW / 2), z], dir: [-1, 0, 0], clamp: UP + 45 + 70, d: 8, label: 'gate upright–end rail–leg' });
  return { yu, top };
}

/** Shelf for a feed bowl on two arms bolted beside the uprights. */
function feed(b, { X, H, yu }) {
  const z = H + 60, L = 330, x0 = X - 45, x1 = X + UP + R + L;
  b.begin('Feed shelf', 'two arms with boards and a rim');
  for (const s of [-1, 1]) {
    b.block({ name: 'Shelf arm', section: '45x95', min: [x0, Math.min(s * yu, s * (yu + 45)), z], max: [x1, Math.max(s * yu, s * (yu + 45)), z + 95], chamfer: { direction: [1, 0, -1], size: 40 } });
    for (const dz of [27, 68]) b.bolt({ pos: [X + 22.5, s * (yu + 45), z + dz], dir: [0, -s, 0], clamp: 45 + UW, d: 8, label: 'shelf arm–upright' });
  }
  layer(axes(b, { u: [0, 1, 0], v: [-1, 0, 0] }), { name: 'Shelf board', size: '28x120', s: [-yu - 45, yu + 45], r: [-x1, -(X + UP + R + 8)], surface: z + 95, gap: 6, distribution: 'equal', fastening: 'outside', filter: /arm/, label: 'shelf board–arm', extra: { groups: ['deckingBoards_spruce'] }, outside: true });
  b.end();
}

function report(p, b, { a, X, Y, H, top }) {
  b.bending({ name: 'Deck board (one hoof)', L: 2 * Y - 90, t: T, w: 110, P: a.kg * 9.81 * 0.75 });
  b.bending({ name: 'Long top rail', L: 2 * X - 230, t: 95, w: 45, P: a.kg * 9.81 });
  b.tilt({ name: 'the animal pulls back sideways', P: a.kg * 2, armLoad: H + a.throat, armWeight: Y - 45, extraKg: a.kg });
  const shelf = p.feed ? 403 : 73;
  b.infoLine('Outside dimension (W × D × H)', `${Math.round(2 * X + shelf)} × ${Math.round(2 * Y)} × ${Math.round(top)} mm`);
  b.infoLine('Neck opening', `${a.neck} mm, closed by the turning bar and a pin`);
  b.message('info', 'Measure the neck of your own animal just behind the ears: the bars must stop the head, not touch the throat. Never leave an animal alone in the gate.');
  b.message('info', 'Let the animal walk on and eat a few days before you close the gate. Stand the stand against a wall on the side where you do not milk.');
  b.message('info', 'Scrub the deck after milking and let it dry; a rubber mat gives more grip but keeps the wood wet. Horned animals need a wider gate opening above the neck: leave the turning bar fully open when the head goes through.');
  b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
  b.size('front', [-X, 0, 0], [-X, 0, H], 'v', 'left', 0);
  b.size('side', [0, -Y, 0], [0, Y, 0], 'h', 'lower', 0);
  b.size('side', [0, Y, 0], [0, Y, top], 'v', 'right', 0);
  b.size('side', [0, -a.neck / 2, H + a.throat + 250], [0, a.neck / 2, H + a.throat + 250], 'h', 'upper', 0);
  b.step('Bolt the long rails to the legs, screw the end rails on and check the diagonals.');
  b.step('Screw the deck boards on with equal gaps.');
  b.step('Lay the two uprights on two rails, put the neck bars between them and screw the other two rails on. Screw the fixed bar, bolt the turning bar so that it moves freely.');
  b.step('Bolt the gate to the end rails. Close the turning bar and drill the hole for the pin through both upper rails and the bar at once.');
  if (p.feed) b.step('Bolt the two arms beside the uprights and screw the shelf boards on. Set a bowl on it, or a bucket in a hole of its size.');
  b.step('Round all edges the animal touches and sand them; no splinters and no sharp screw ends.');
}
