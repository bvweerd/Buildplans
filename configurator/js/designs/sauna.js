// Sauna bench (bastulave): upper bench and optional lower bench/step on frames of studs, seat slats of resin-free aspen (asp) with a gap,
// screws from below. Wall at y = 0, the bench sticks out to −y.
import { finishParameter, number } from '../blocks/parameters.js';
import { saunaBenches } from '../blocks/saunaBench.js';

export const saunaBench = { // #86
  id: 'saunaBench', name: 'Sauna bench (upper bench + step)', sv: 'Bastulave', category: 'Bathroom & sauna', outside: false,
  description: 'Sauna benches on two levels against the wall: frames of studwork, seat slats of aspen (resin-free, does not get hot) with gaps, screws from below. Optionally a backrest of slats.',
  parameters: [
    number('length', 'Length', 800, 2700, 1800, { hint: 'longest sauna slat 3 m' }),
    number('heightUpper', 'Upper bench height', 850, 1150, 1000, { hint: 'high = warmer; ± 1 m below the ceiling' }),
    number('depthUpper', 'Upper bench depth', 450, 750, 600),
    { id: 'lowerBench', label: 'Lower bench / step', group: 'Dimensions', type: 'tick', defaultValue: true },
    number('heightLower', 'Lower bench height', 400, 550, 480, { isVisible: (p) => p.lowerBench }),
    number('depthLower', 'Lower bench depth', 300, 550, 450, { isVisible: (p) => p.lowerBench }),
    { id: 'back', label: 'Backrest (slats on the wall)', group: 'Dimensions', type: 'tick', defaultValue: true },
    finishParameter('none'),
  ],
  groups: () => ['saunaRoom', 'structural'],
  fixMat: () => 'stainless_a2',
  build(p, b) {
    const L = p.length, X = L / 2, tl = 28;
    const Hb = p.heightUpper, Db = p.depthUpper, Ho = p.heightLower, Do = p.depthLower, lower = p.lowerBench;
    if (lower && Hb - Ho < 350) { b.message('warning', 'Less than 35 cm height difference between the benches: you sit with your knees high.'); }
    const n = saunaBenches(b, p, 'Bench frame');
    b.bending({ name: 'Seat slat (person 100 kg on 2 slats)', L: (L - 85) / (n - 1), t: tl, w: 90, n: 2, P: 1000, consequence: 'high' });
    b.bending({ name: 'Upper joist (person 100 kg)', L: Db - 110, t: 70, w: 45, n: 1, P: 1000, consequence: 'high' });
    b.message('warning', 'Fire: keep the safety distances around the sauna heater that the manufacturer prescribes, also to benches, backrests and the guard.');
    b.message('info', 'In the sauna: seat slats of aspen or alder (no spruce – resin and hot), stainless screws and only from below, leave untreated or use sauna oil (paraffin). Keep 10 mm between slats and wall for air circulation.');
    b.size('side', [0, -(lower ? Db + Do : Db), 0], [0, 0, 0], 'h', 'lower', 0);
    b.size('side', [0, 0, 0], [0, 0, Hb], 'v', 'right', 0);
    if (lower) b.size('side', [0, -Db - Do, 0], [0, -Db - Do, Ho], 'v', 'left', 0);
    b.size('front', [-X, 0, Hb], [X, 0, Hb], 'h', 'upper', 0);
    b.infoLine('Benches', `upper ${Db} deep at ${Hb} mm${lower ? `, lower ${Do} deep at ${Ho} mm` : ''}, ${n} trusses`);
    b.step('Cut studwork (frames) and seat slats. Round over all edges and end grain of the slats and sand smooth (K120).');
    b.step('Make the frames: the upper joist beside the tops of the rear leg and the front leg with a carriage bolt and two screws each, the low frame rail on the same side; the lower-bench joist goes beside the front leg and its own short leg.');
    b.step('Set the frames every max. 60 cm against the wall, level, and fix them at the top with an angle bracket.');
    if (p.back) b.step('Screw the back slats from behind onto the back rails, flat on the floor. Set this panel on the frames and fix it with the brackets, at the foot and to the wall at the top.');
    b.step('Screw the seat slats from below through the joists (stainless), 10 mm gap, 10 mm clear of the wall.');
  },
};

export const designs = [saunaBench];
