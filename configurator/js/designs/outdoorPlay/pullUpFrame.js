// Pull-up bars in the garden: posts cast in the ground with a galvanised tube through them. The tube is held by both posts, so it bends
// far less than a bar that lies on hooks.
import { digIn, groundPost, postConcrete } from '../../blocks/groundPost.js';
import { finishParameter, fixMatParameter, number } from '../../blocks/parameters.js';
import { roundShape } from '../../blocks/roundShape.js';
import { E_STEEL, FY } from '../../core/steel.js';

const P = 95, D = 33.7, WALL = 3.25;
const I = (Math.PI / 64) * (D ** 4 - (D - 2 * WALL) ** 4);

export default {
  id: 'pullUpFrame', name: 'Outdoor pull-up bars', sv: 'Räckhävsställning', category: 'Play', outside: true,
  description: 'One or two pull-up bars of galvanised tube between posts in concrete; the second bar can hang lower for children or for dips.',
  parameters: [
    number('height', 'Height of the high bar', 1900, 2400, 2250, { hint: 'your reach with stretched arms plus 50 mm' }),
    { id: 'bays', label: 'Bars', group: 'Layout', type: 'choice', defaultValue: '2', options: [{ value: '1', label: 'one' }, { value: '2', label: 'two at different heights' }] },
    number('low', 'Height of the low bar', 1000, 1900, 1500, { isVisible: (p) => p.bays === '2', hint: 'children: 1500; lying rows and dips: 1000 to 1200' }),
    number('grip', 'Room between the posts', 900, 1100, 1000, { hint: 'a wide grip needs 1000' }),
    fixMatParameter('hotDipGalvanised'), finishParameter('woodOil'),
  ],
  groups: () => ['pressureTreated'],
  fixMat: (p) => p.fixMat,
  build(p, b) {
    const n = p.bays === '2' ? 2 : 1, pitch = p.grip + P, heights = n === 2 ? [p.height, Math.min(p.low, p.height - 200)] : [p.height], X = (n * pitch) / 2;
    const tops = Array.from({ length: n + 1 }, (_, i) => Math.max(heights[i] ?? 0, heights[i - 1] ?? 0) + 100), dg = Math.max(900, digIn(tops[0]));
    b.begin('Posts with the bars', 'the bars go through the posts before the whole frame stands in the holes');
    for (const [i, top] of tops.entries()) {
      const x = -X + i * pitch;
      if (i) b.newUnit();                                   // the tube joins the posts, no wood does
      groundPost(b, { x, y0: -P / 2, top, dg, r: 150, name: 'Post', chamfer: { direction: [0, 0, 1], size: 20 }, remark: 'hole Ø35 for the bar, drilled square with a guide; round over the edges' });
      for (const z of new Set([heights[i], heights[i - 1]].filter(Boolean))) b.hole({ pos: [x - P / 2, 0, z], dir: [1, 0, 0], d: 35, L: P, label: 'hole Ø35 for the bar' });
    }
    postConcrete(b, n + 1, { dg, r: 150 });
    for (const [i, z] of heights.entries()) {
      const x0 = -X + i * pitch, L = pitch + P + 30;
      roundShape(b, 'Pull-up bar Ø33.7', [x0 - P / 2 - 15, 0, z], 0, D / 2, L, '#9aa0a4');
      // the pin keeps the tube from turning in your hands
      for (const [x, e] of [[x0, -1], [x0 + pitch, 1]]) b.hole({ pos: [x + e * 18, -P / 2, z], dir: [0, 1, 0], d: 5, L: P / 2 - D / 2 + 20, label: 'hole Ø5 through the front of the post into the bar, for the locking screw' });
    }
    b.end();
    b.article('houseScrew5', 2 * heights.length, '5 × 60, one per post through the hole Ø5 in the bar: locks the bar');
    b.article('gripTube', Math.ceil(heights.length * (pitch + P + 30) / 100) / 10, 'pull-up bar, sawn to length, ends filed smooth and closed with a cap');
    b.article('pipeCap', 2 * heights.length, 'caps in the ends of the tubes');
    // held at both ends: a quarter of the moment at the supports, half that of a loose bar
    const L = p.grip;
    b.bending({ name: 'Bar (adult of 100 kg swinging, held by both posts)', L: L / 2, t: D, w: D, P: 1800, tube: { I, W: I / (D / 2) }, E: E_STEEL, fmd: FY.S195 });
    // along the bar: the locked bar moves both posts together
    b.bending({ name: 'Posts (swinging sideways, 30 kg at the top)', L: tops[0], t: P, w: P, n: 2, P: 300, kind: 'cantilever' });
    b.infoLine('Outside dimension (W × H)', `${Math.round(2 * X + P + 30)} × ${tops[0]} mm`);
    b.infoLine('Bars', heights.length > 1 ? `${heights[0]} mm high and ${heights[1]} mm high` : `${heights[0]} mm high`);
    b.message('warning', 'For training by adults and older children under supervision. Free space: 1.5 m in front, behind and beside it, without edging, stones or other equipment.');
    b.message('info', 'Ground: grass is enough under a bar up to 1.5 m. Higher bars for children need 200 to 300 mm of bark or sand below them.');
    b.message('info', 'Shake the posts every spring and feel whether the bar has rust or sharp spots. Wood that is soft at ground level: replace the post.');
    b.size('front', [-X, 0, 0], [-X + pitch, 0, 0], 'h', 'lower', 0);
    for (const [i, z] of heights.entries()) b.size('front', [i ? X : -X, 0, 0], [i ? X : -X, 0, z], 'v', i ? 'right' : 'left', 0);
    b.size('front', [-X, 0, -dg], [-X, 0, 0], 'v', 'left', 0);
    b.step('Saw the posts. Clamp the posts that share a bar together and drill the hole Ø35 through both, square, with a drilling guide. Round over every edge and oil the holes.');
    b.step('Saw the tubes, file the ends smooth and close them with the caps.');
    b.step(`Dig the holes: Ø300 and ${dg + 100} mm deep, with 100 mm of gravel. Put the bars through the posts first, then stand the whole frame in the holes.`);
    b.step('Level the bars, prop the posts plumb and fill up with concrete. Wait a week before anyone hangs on it.');
    b.step('Drill a hole Ø5 through the bar in each post and drive the locking screws in, so the bar cannot turn.');
  },
};
