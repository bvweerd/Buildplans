// Ripening rack for cheese: loose planks on runners, open all round. The clear height follows from the cheese.
import { parseSize } from '../../core/catalogue.js';
import { distribution } from '../../blocks/basis.js';
import { boxBoards } from '../../blocks/boardBox.js';
import { finishParameter, number } from '../../blocks/parameters.js';
import { roundShape } from '../../blocks/roundShape.js';
import { POST, runnerRack } from '../../blocks/runnerRack.js';
import { template } from '../../language.js';
import { CHEESE, cheeseKg, FOOD_WOOD, PLANK_REMARK } from './shared.js';

const PLAY = 3, AIR = 60;                                   // play beside its ends, air above a cheese (and a hand)

export default {
  id: 'cheeseRack', name: 'Cheese ripening rack with loose planks', sv: 'Osthylla med lösa plankor', category: 'Storage', outside: false,
  description: 'Rack for a cellar or cool room: cheeses ripen on loose, bare planks that you lift out to scrub and dry, with air all round.',
  parameters: [
    { id: 'bays', label: 'Bays side by side', group: 'Dimensions', type: 'number', min: 1, max: 3, step: 1, defaultValue: 1 },
    { id: 'tiers', label: 'Shelves above each other', group: 'Dimensions', type: 'number', min: 2, max: 8, step: 1, defaultValue: 5 },
    number('shelfLength', 'Shelf length per bay', 400, 1000, 800), number('depth', 'Depth', 200, 500, 300),
    number('cheeseDiameter', 'Cheese diameter', 100, 350, 200), number('cheeseHeight', 'Cheese height', 40, 160, 90),
    number('lowest', 'Lowest shelf above the floor', 150, 400, 250, { hint: 'the floor is the coldest and dirtiest place' }),
    boxBoards('turn the planed side up and sand it'), finishParameter('none'),
  ],
  groups: () => ['structural', 'planed', 'panel', 'batten'],
  fixMat: () => 'stainless_a2',
  build(p, b) {
    const { t: T, w } = parseSize(p.board);
    let depth = p.depth;
    if (depth < p.cheeseDiameter + 20) { depth = p.cheeseDiameter + 20; b.adjusted(template('Depth set to {d} mm: the cheese and 10 mm on both sides have to fit.', { d: depth })); }
    let clear = p.shelfLength;
    if (clear < p.cheeseDiameter + 30) { clear = p.cheeseDiameter + 30; b.adjusted(template('Shelf length set to {d} mm: one cheese has to fit.', { d: clear })); }
    const P = POST, H = p.cheeseHeight, pitch = Math.max(H + AIR, 45 + 30) + T, D = depth;
    // the highest cheese stays free of the top rail too
    const z = Array.from({ length: p.tiers }, (_, i) => p.lowest + i * pitch), Hp = z[p.tiers - 1] + T + H + AIR + 20;
    const X = (p.bays * clear + (p.bays + 1) * P) / 2, xs = Array.from({ length: p.bays + 1 }, (_, i) => -X + i * (clear + P));
    runnerRack(b, { xs, z, Hp, yv: -D / 2, ya: D / 2, D, zLow: p.lowest - 95 });
    const along = Math.floor(clear / (p.cheeseDiameter + 20)), deep = Math.floor(D / (p.cheeseDiameter + 20)), perShelf = along * deep, kg = perShelf * cheeseKg(p.cheeseDiameter, H);
    for (const x of xs.slice(0, -1)) for (const zi of z) {
      for (const q of distribution(-D / 2, D / 2, w, 6, 'equal')) b.block({ name: 'Shelf plank', section: p.board, rip: q.rip, ripCuts: q.rip ? 1 : 0, min: [x + P + PLAY, q.a0, zi], max: [x + P + clear - PLAY, q.a1, zi + T], loose: true, visible: 'upper', remark: PLANK_REMARK });
      for (let i = 0; i < along; i++) for (let j = 0; j < deep; j++) roundShape(b, 'Cheese', [x + P + ((i + 0.5) * clear) / along, -D / 2 + ((j + 0.5) * D) / deep, zi + T], 2, p.cheeseDiameter / 2, H, CHEESE);
    }
    b.bending({ name: 'Shelf plank full of cheese', L: clear, t: T, w: D - 12, P: 0.625 * kg * 9.81, duration: 'long', serviceClass: 2 });
    b.wallAnchor({ side: 1, explanation: 'rack against the wall' });
    const n = perShelf * p.tiers * p.bays;
    b.infoLine('Room for', `${n} cheeses of ± ${cheeseKg(p.cheeseDiameter, H).toFixed(1)} kg`);
    b.infoLine('Clear height per shelf', `${pitch - T} mm`);
    b.infoLine('Outside dimension (W × D × H)', `${Math.round(2 * X + 30)} × ${Math.round(D + 37)} × ${Math.round(Hp + 22)} mm`);
    b.message('info', FOOD_WOOD);
    b.message('info', 'Most hard and semi-hard cheeses ripen at 10–14 °C and 80–90 % humidity. Hang a thermometer with a hygrometer in the rack, and keep blue and white-mould cheeses in a room or box of their own: their mould spreads.');
    b.message('info', 'Turn a cheese every day in its first two weeks, every two or three days up to six weeks, then once a week. Set it on a dry part of the plank each time.');
    b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
    b.size('front', [-X, 0, 0], [-X, 0, Hp + 22], 'v', 'left', 0);
    b.size('front', [X, 0, z[0]], [X, 0, z[1]], 'v', 'right', 0);
    b.size('side', [0, -D / 2, 0], [0, D / 2 + 22, 0], 'h', 'lower', 0);
    b.step('Mark the runner heights on all posts at once, clamped side by side. Screw the runners and top rails on two posts per frame, flat on the floor.');
    b.step('Stand the frames up and screw the rear rails and the brace on the back; check that every bay is square.');
    b.step('Screw the top boards on from below through the top rails.');
    b.step('Anchor the rack to the wall with the two brackets: it is shallow for its height.');
    b.step('Cut the planks 6 mm shorter than the bay, plane and round over the edges, and lay them loose on the runners. Cut a few spare ones, so a clean dry set is always ready.');
  },
};
