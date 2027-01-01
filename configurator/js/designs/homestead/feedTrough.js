// Feed trough with bars: animals put their heads through and keep them there while they eat, so hay and feed do not end up in the bedding.
import { axes } from '../../blocks/basis.js';
import { boardBox } from '../../blocks/boardBox.js';
import { WOOD_OUTSIDE, finishParameter, fixMatParameter, number, speciesParameter } from '../../blocks/parameters.js';

const KINDS = {
  goat: { label: 'goat', gap: 160, place: 350, legs: 250, bars: 650 }, sheep: { label: 'sheep', gap: 200, place: 400, legs: 150, bars: 500 },
  pig: { label: 'pig', gap: 300, place: 350, legs: 0, bars: 450 },
};
const T = 28;

export default {
  id: 'feedTrough', name: 'Low-waste feed trough with bars', sv: 'Foderbord med spillfria ätplatser', category: 'Animals', outside: true,
  description: 'Trough with a rail of bars above it: every animal has its own place, cannot climb in and drops what it spills back into the trough. For hay, greens and feed.',
  parameters: [
    { id: 'animal', label: 'Animal', group: 'Dimensions', type: 'choice', defaultValue: 'goat', options: Object.entries(KINDS).map(([value, k]) => ({ value, label: k.label })) },
    { id: 'places', label: 'Feeding places', group: 'Dimensions', type: 'number', min: 2, max: 6, step: 1, defaultValue: 4 },
    number('depth', 'Trough depth (front to back)', 400, 600, 500), speciesParameter(WOOD_OUTSIDE, 'spruce'), fixMatParameter('hotDipGalvanised'), finishParameter('none'),
  ],
  groups: (p) => WOOD_OUTSIDE[p.material].groups,
  build(p, b) {
    const a = KINDS[p.animal] ?? KINDS.goat, X = (p.places * a.place + 120) / 2, Y = p.depth / 2, A = axes(b), H = 240, z0 = a.legs + 45;
    b.begin('Trough', 'boards screwed from the inside through the posts, bottom from below');
    const B = boardBox(A, { X, Y, z0, H, size: '28x120', mid: X > 700 ? 1 : 0, outside: true, name: 'Trough', extra: { groups: WOOD_OUTSIDE[p.material].groups } });
    for (const s of [-1, 1]) b.hole({ pos: [s * X * 0.5, B.yi, B.top - 60], dir: [0, 1, 0], d: 6, L: T, label: 'screw 6 × 100 into a wall or post' });
    b.end();
    legs(b, A, { X, Y, z0, B });
    const top = bars(b, A, { p, a, X, B });
    b.bending({ name: 'Bar rail (an animal leans on it)', L: 2 * X, t: 95, w: 45, P: 800 });
    b.tilt({ name: 'an animal pushes against the bars', P: a.legs ? 120 : 200, armLoad: a.legs ? z0 + 200 : 250, armWeight: Y, extraKg: 5 });
    b.infoLine('Outside dimension (W × D × H)', `${Math.round(2 * X + 90)} × ${p.depth} × ${Math.round(top)} mm`);
    b.infoLine('Opening between the bars', `${a.gap} mm, ${a.place} mm per animal`);
    b.message('info', 'Measure your own animals: the head has to go in and out easily, the shoulders must not follow. Horned animals and lambs or kids need another opening; never leave an animal with a collar at the bars.');
    b.message('info', 'Give every animal a place and one more, so the lowest in rank can eat too. Fix the trough to a wall or post: a pig turns over what is loose.');
    b.message('info', 'Empty and dry the trough every day; mouldy hay makes goats and sheep ill. Drill four holes Ø12 in the bottom when it stands outside.');
    b.message('info', 'Use untreated timber where the animals lick and gnaw. Check every week for splinters and screw points.');
    b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
    b.size('front', [-X, 0, 0], [-X, 0, top], 'v', 'left', 0);
    b.size('side', [0, -Y, 0], [0, Y, 0], 'h', 'lower', 0);
    b.step('Screw the long boards of the trough on their posts from the inside, then the ends and the bottom.');
    b.step(a.legs ? 'Screw a cross beam under both ends from inside the trough, the legs on the cross beams and a rail between each pair of legs.' : 'Screw a cross beam under both ends, from inside the trough.');
    b.step('Fix the trough to a wall or to two posts with two long screws through the rear board.');
    b.article('houseScrew6', 2, 'rear board to a wall or post: 6 × 100');
    b.step('Lay the two bar rails side by side, mark the bars on both at once and screw the bars on.');
    b.step('Bolt the bar frame to the ends of the trough and round every edge the animals touch.');
  },
};

/** Two skids under the ends, or two pairs of legs with a cross rail. */
function legs(b, A, { X, Y, z0, B }) {
  b.begin('Feet', 'a cross beam under both ends, on legs when the trough stands higher');
  for (const s of [-1, 1]) {
    const u = s * (X - 130), a = u - 35;
    A.block('Cross beam', '45x70', [a, -Y, z0 - 45], [a + 70, Y, z0]);
    for (const v of [-B.yi + 70, 0, B.yi - 70]) for (const du of [-20, 20]) A.screw([u + du, v, B.zb], [0, 0, -1], { through: T, receive: 45, insertion: 35, type: 'structuralScrew5', label: 'trough bottom–cross beam' });
    if (z0 <= 45) continue;
    for (const d of [-1, 1]) {
      A.block('Trough leg', '45x95', [a + 70, d * (Y - 10), 0], [a + 115, d * (Y - 105), z0], {});
      for (const [dv, dz] of [[-24, -13], [24, -32]]) A.screw([a, d * (Y - 57.5) + dv, z0 + dz], [1, 0, 0], { through: 70, receive: 45, insertion: 40, type: 'structuralScrew5', label: 'cross beam–leg' });
    }
    A.block('Leg rail', '45x70', [a + 25, -Y + 10, 60], [a + 70, Y - 10, 130]);
    for (const d of [-1, 1]) for (const [dv, dz] of [[-24, 20], [24, 50]]) A.screw([a + 25, d * (Y - 57.5) + dv, 60 + dz], [1, 0, 0], { through: 45, receive: 45, insertion: 40, type: 'structuralScrew5', label: 'leg rail–leg' });
  }
  b.end();
}

/** Two uprights outside the ends with two rails and the bars between the feeding places. */
function bars(b, A, { p, a, X, B }) {
  const z1 = B.top + 25, z2 = z1 + a.bars, top = z2 + 95, v = -B.yi + 60;                 // rails; the bars stand on their front
  b.begin('Bar frame', 'two uprights with rails, bars between the feeding places');
  for (const s of [-1, 1]) {
    A.block('Bar upright', '45x95', [s * X, v, B.zb - 10], [s * (X + 45), v + 95, top], { chamfer: { direction: [0, 0, 1], size: 20 } });
    for (const [dv, z] of [[28, B.zb + 60], [67, B.zb + 175]]) b.bolt({ pos: A.p(s * (X + 45), v + dv, z), dir: [-s, 0, 0], clamp: 45 + T, d: 10, label: 'upright–trough end' });
  }
  for (const [name, z] of /** @type {[string, number][]} */ ([['Lower bar rail', z1], ['Upper bar rail', z2]])) {
    A.block(name, '45x95', [-X, v + 25, z], [X, v + 70, z + 95], { remark: 'round over the edges' });
    for (const s of [-1, 1]) for (const dz of [28, 67]) A.screw([s * (X + 45), v + 47.5, z + dz], [-s, 0, 0], { through: 45, receive: 400, insertion: 55, type: 'structuralScrew5', label: 'upright–bar rail' });
  }
  // between two places stand two bars; the opening is `gap` wide
  const w = 45, half = (a.place - a.gap) / 2;
  for (let i = 0; i <= p.places; i++) {
    const c = -((p.places * a.place) / 2) + i * a.place, spots = [];
    if (i > 0) spots.push(c - half);
    if (i < p.places) spots.push(c + half - w);
    for (const u of spots.length === 2 && spots[1] - spots[0] < w + 1 ? [(spots[0] + spots[1]) / 2] : spots) {
      A.block('Bar', '28x45', [u, v - 3, z1 + 10], [u + w, v + 25, z2 + 85], { remark: 'round over all edges' });
      for (const z of [z1 + 47, z2 + 47]) for (const dz of [-20, 20]) A.screw([u + w / 2 + dz / 2, v - 3, z + dz], [0, 1, 0], { through: 28, receive: 45, insertion: 30, type: 'deckScrew', label: 'bar–rail' });
    }
  }
  b.end();
  return top;
}
