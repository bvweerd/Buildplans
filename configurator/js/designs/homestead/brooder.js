// Brooder for chicks: a box with a mesh lid and a warm end under a heating plate, so the chicks choose their own temperature.
import { axes } from '../../blocks/basis.js';
import { boardBox, boxBoards, meshLid } from '../../blocks/boardBox.js';
import { carryInfo } from '../../blocks/moving.js';
import { finishParameter, number } from '../../blocks/parameters.js';
import { boxShape } from '../../blocks/roundShape.js';

export default {
  id: 'brooder', name: 'Brooder for chicks', sv: 'Kycklinglåda / kycklingmor', category: 'Animals', outside: false,
  description: 'Draught-free box for the first six weeks: a warm end under a heating plate, a cool end with food and water, and a mesh lid against cats and jumping chicks.',
  parameters: [
    { id: 'chicks', label: 'Chicks', group: 'Dimensions', type: 'number', min: 5, max: 30, step: 1, defaultValue: 15 },
    number('height', 'Wall height', 350, 600, 450, { hint: 'chicks jump 400 mm high after three weeks' }),
    boxBoards(), finishParameter('none'),
  ],
  groups: () => ['planed', 'panel', 'structural'],
  fixMat: () => 'hotDipGalvanised',     // works in a damp barn or in moist air
  build(p, b) {
    // 0.05 m² per chick up to six weeks, length to depth 1.6
    const m2 = Math.max(0.4, p.chicks * 0.05), D = Math.round(Math.sqrt(m2 / 1.6) * 100) * 10 + 42, L = Math.round((m2 * 1e6) / (D - 42) / 10) * 10 + 42, X = L / 2, Y = D / 2, A = axes(b);
    b.begin('Box', 'boards screwed from the inside through the posts, bottom from below');
    const B = boardBox(A, { X, Y, z0: 0, H: p.height, size: p.board, mid: L > 1000 ? 1 : 0, low: 25 });
    b.end();
    const top = meshLid(A, { X, Y, z: B.top, xi: B.xi, yi: B.yi });
    boxShape(b, 'Heating plate (not included)', [-B.xi + 60, -Math.min(150, B.yi - 60), B.zb + 120], [-B.xi + 60 + Math.min(400, B.xi - 80), Math.min(150, B.yi - 60), B.zb + 145], '#d9b23a');
    b.bending({ name: 'Bottom boards when you lift the full box', L: D, t: 21, w: 110, n: 2, P: 200 });
    b.infoLine('Outside dimension (W × D × H)', `${L} × ${D} × ${Math.round(top)} mm`);
    carryInfo(b);
    b.infoLine('Floor area', `${m2.toFixed(2)} m² for ${p.chicks} chicks up to six weeks`);
    b.message('info', 'Warm end 35 °C at the height of the chicks in the first week, then 3 °C less every week until they have their feathers. Huddling and cheeping: too cold. Lying far away and panting: too warm.');
    b.message('info', 'Use a heating plate, not a red heat lamp: a lamp that falls into the litter is a common cause of barn fires. Keep the cable outside the box and out of reach of the chicks.');
    b.message('info', 'Litter of coarse wood shavings, 50 mm deep, kept dry; no newspaper, because smooth paper gives crooked legs. Put marbles in the water dish for the first days: chicks drown in 20 mm of water.');
    b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
    b.size('front', [-X, 0, 0], [-X, 0, top], 'v', 'left', 0);
    b.size('side', [0, -Y, 0], [0, Y, 0], 'h', 'lower', 0);
    b.step('Screw the long boards on their posts from the inside, flat on the table.');
    b.step('Screw the ends between them and the bottom boards on from below.');
    b.step('Glue and screw the lid frame, staple the mesh on it from below. The two cross pieces drop inside the walls: try it on the rim, then fit the hooks.');
    b.step('Test the heating plate for a day with a thermometer before the chicks arrive.');
  },
};
