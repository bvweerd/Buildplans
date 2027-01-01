// Harvest crate (skördelåda): slatted, stackable, and it slides into the produce rack.
import { axes } from '../../blocks/basis.js';
import { BATTEN, crate, crateInfo, crateParameters, crateSize, crateStrength } from '../../blocks/crate.js';
import { finishParameter, number } from '../../blocks/parameters.js';

export default {
  id: 'harvestCrate', name: 'Harvest crate (stackable)', sv: 'Skördelåda, stapelbar', category: 'Kitchen garden', outside: false, wetGlue: true,
  description: 'Slatted crate for potatoes, apples and roots, with hand holes. Battens under the bottom drop into the crate below, and it slides into the produce rack.',
  parameters: [
    number('length', 'Length', 400, 600, 600, { hint: '600 × 400 is the common crate size' }), number('width', 'Width', 300, 400, 400),
    ...crateParameters(),
    { id: 'count', label: 'Number of crates', group: 'Crates', type: 'number', min: 1, max: 5, step: 1, defaultValue: 2 },
    finishParameter('none'),
  ],
  groups: () => ['planed'],
  fixMat: () => 'stainless_a2',
  build(p, b) {
    const o = { L: p.length, W: p.width, rows: p.crateRows, board: p.crateBoard }, { H } = crateSize(o);
    let n = 0;
    for (let i = 0; i < p.count; i++) {
      if (i) b.newUnit();
      ({ n } = crate(axes(b, { o: [0, 0, BATTEN + i * H] }), o));
    }
    const top = BATTEN + p.count * H;
    crateStrength(b, o, n);
    crateInfo(b, o);
    if (p.count > 1) b.infoLine('Height of the stack', `${p.count} crates, ${Math.round(top)} mm`);
    b.infoLine('Outside dimension', `${p.length} × ${p.width} × ${Math.round(top)} mm`);
    b.message('info', 'Leave the wood untreated or use an oil that is safe for food. Let the crates dry in the sun after washing.');
    b.size('front', [-p.length / 2, 0, 0], [p.length / 2, 0, 0], 'h', 'lower', 0);
    b.size('front', [-p.length / 2, 0, 0], [-p.length / 2, 0, BATTEN + H], 'v', 'left', 0);
    if (p.count > 1) b.size('front', [p.length / 2, 0, 0], [p.length / 2, 0, top], 'v', 'right', 0);
    b.size('side', [0, -p.width / 2, 0], [0, p.width / 2, 0], 'h', 'lower', 0);
    b.step('Cut all boards to length with a stop on the mitre saw, so every crate is the same size and they stack.');
    b.step('Drill two holes Ø30 in the highest end boards, saw out between them and round over the edges.');
    b.step('Screw and glue the end boards on two corner posts each, from inside, with a spacer of 10 mm between the boards.');
    b.step('Screw the side boards on the corner posts from inside and check the diagonals.');
    b.step('Screw the bottom slats from below into the end boards, with equal gaps.');
    b.step('Screw the two stacking battens under the bottom, 3 mm inside the end boards and clear of the corner posts. Try the crate on another one.');
  },
};
