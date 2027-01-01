// Wall bars (ribbstol): uprights on edge with rounded bars between them, held away from the wall so toes fit behind the bars. Three rails
// carry the wall screws.
import { axes } from '../../blocks/basis.js';
import { finishParameter, number } from '../../blocks/parameters.js';
import { ownWeight, wallCheck, wallParameter, wallPositions } from '../../blocks/wallHanging.js';

const T = 45, D = 145, BAR = 45, LOW = 105, PITCH = 130;   // less than 89 mm clear between the bars and under the lowest one: no child slips through up to the head

export default {
  id: 'wallBars', name: 'Wall bars for gymnastics', sv: 'Ribbstol', category: 'Play', outside: false,
  description: 'Climbing and training rack on the wall for children and adults, as in a gym: bars you can hold and stand on, with room for your toes behind them.',
  parameters: [
    number('width', 'Width', 780, 850, 800, { hint: 'two studs at 600 mm fit behind it; longer bars bend too much' }),
    number('height', 'Height', 1800, 2500, 2300, { hint: 'leave 300 mm to the ceiling for the head of a climbing child' }),
    wallParameter, finishParameter('lacquer'),
  ],
  groups: () => ['structural'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const A = axes(b), X = p.width / 2, xi = X - T, H = p.height, y1 = -D + 8, y0 = y1 + T;
    b.begin('Uprights', 'two uprights on edge; the bars are screwed through them');
    for (const s of [-1, 1]) A.block('Upright', '45x145', [s * X, -D, 0], [s * xi, 0, H], { remark: 'round over the front edges; notch the foot for the skirting board' });
    b.end();
    const n = Math.ceil((H - LOW - 60) / PITCH) + 1, pitch = (H - 60 - LOW) / (n - 1);
    b.begin('Bars', 'rounded bars between the uprights, two screws in each end, glued');
    for (let i = 0; i < n; i++) {
      const z = LOW + i * pitch;
      A.block('Bar', '45x45', [-xi, y1, z - BAR / 2], [xi, y0, z + BAR / 2], { visible: 'front', remark: 'round over all four edges (r 12); choose pieces without big knots' });
      for (const s of [-1, 1]) for (const dy of [-11, 11]) A.screw([s * X, (y0 + y1) / 2 + dy, z], [-s, 0, 0], { through: T, receive: 400, insertion: 75, type: 'structuralScrew5', label: 'upright–bar (sunk, plugged, + glue)' });
    }
    b.glue(n);
    b.end();
    const rails = [120, H / 2 - 47, H - 95 - 40];
    for (const z of rails) {
      A.block('Wall rail', '45x95', [-xi, -T, z], [xi, 0, z + 95]);
      for (const s of [-1, 1]) for (const dz of [25, 70]) A.screw([s * X, -T / 2, z + dz], [-s, 0, 0], { through: T, receive: 400, insertion: 75, type: 'structuralScrew6', label: 'upright–wall rail (sunk, plugged)' });
    }
    const { xs, short } = wallPositions(2 * xi, p.wall);
    for (const z of rails) for (const x of xs) b.hole({ pos: [x, -T, z + 47], dir: [0, 1, 0], d: 7, L: T, label: p.wall === 'studs' ? 'wall: screw 6 × 120 in a stud' : 'wall: screw 7 × 120 in a plug 10 × 60' });
    b.article('woodDowel', 4 * n + 4 * rails.length, 'plugs over the sunk screws in the uprights, sawn off flush');
    // two hands or two feet 300 mm apart: the same moment as a load P·(1 − 300/L) in the middle
    const L = 2 * xi;
    b.bending({ name: 'Bar (adult of 100 kg, hands or feet 300 mm apart)', L, t: BAR, w: T, P: Math.round(1000 * (1 - 300 / L)) });
    wallCheck(b, { kg: 130 + ownWeight(b), e: D, h: H - 90, top: xs.length, all: rails.length * xs.length, wall: p.wall, short });
    b.infoLine('Outside dimension (W × D × H)', `${p.width} × ${D} × ${H} mm`);
    b.infoLine('Bars', `${n}, ${Math.round(pitch)} mm centre to centre, ${Math.round(pitch - BAR)} mm clear between them, ${D - 8 - T} mm clear of the wall`);
    b.message('warning', 'For use under supervision: lay a mat of at least 80 mm in front of it, 2 m deep, and keep furniture and window panes 1.5 m away.');
    b.message('info', 'Pull hard on every bar before the first use and every half year after that. A bar that creaks or turns gets new screws, or is replaced.');
    b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
    b.size('front', [-X, 0, 0], [-X, 0, H], 'v', 'left', 0);
    b.size('front', [X, 0, LOW], [X, 0, LOW + pitch], 'v', 'right', 0);
    b.size('side', [0, -D, 0], [0, 0, 0], 'h', 'lower', 0);
    b.step('Saw the bars all to exactly the same length. Round over the four long edges with a router (r 12) and sand them smooth.');
    b.step('Clamp the two uprights together, mark the bars and drill the screw holes through both, with a countersink for a plug.');
    b.step('Screw the wall rails between the uprights, flush with the back. Then glue and screw in the bars, from the bottom upwards.');
    b.step('Glue plugs over the screws, sand and lacquer.');
    b.step(p.wall === 'studs' ? 'Find the studs, stand the rack against them and screw each rail to two studs. Put packers behind it where the wall is hollow.' : 'Stand the rack level against the wall, drill through the rails and screw it on with plugs. Put packers behind it where the wall is hollow.');
  },
};
