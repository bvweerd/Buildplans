// Shelf for preserving jars: shelves screwed on the runners of the post rack, with a rim at the front. Full jars are heavy, so
// the bay length follows from the load.
import { parseSize } from '../../core/catalogue.js';
import { axes, layer } from '../../blocks/basis.js';
import { boxBoards } from '../../blocks/boardBox.js';
import { finishParameter, number } from '../../blocks/parameters.js';
import { roundShape } from '../../blocks/roundShape.js';
import { POST, runnerRack } from '../../blocks/runnerRack.js';

const RIM = 43, RT = 21;                                   // rim 21 × 43

/** Preserving jars: diameter, height and weight when full (kg). */
const JARS = {
  half: { label: 'half-litre jars', d: 100, h: 110, kg: 0.95 },
  one: { label: '1 litre jars', d: 110, h: 180, kg: 1.65 },
  two: { label: '2 litre jars', d: 130, h: 220, kg: 3.1 },
};

export default {
  id: 'jarShelf', name: 'Shelf for preserving jars', sv: 'Hylla för konserveringsburkar', category: 'Storage', outside: false,
  description: 'Shallow shelf for the pantry or cellar: two or three jars deep so nothing is forgotten, a rim that stops the jars and boards that carry their full weight.',
  parameters: [
    { id: 'jar', label: 'Jars', group: 'Dimensions', type: 'choice', defaultValue: 'one', options: Object.entries(JARS).map(([value, j]) => ({ value, label: j.label })) },
    { id: 'deep', label: 'Jars behind each other', group: 'Dimensions', type: 'number', min: 1, max: 3, step: 1, defaultValue: 2 },
    { id: 'bays', label: 'Bays side by side', group: 'Dimensions', type: 'number', min: 1, max: 3, step: 1, defaultValue: 1 },
    { id: 'tiers', label: 'Shelves above each other', group: 'Dimensions', type: 'number', min: 3, max: 8, step: 1, defaultValue: 6 },
    number('bayWidth', 'Shelf length per bay', 400, 900, 700, { step: 50 }),
    boxBoards('turn the planed side up and sand it'), finishParameter('furnitureOil'),
  ],
  groups: () => ['structural', 'planed', 'panel', 'batten'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const j = JARS[p.jar] ?? JARS.one, T = parseSize(p.board).t, D = Math.max(p.deep * (j.d + 8) + RT + 6, 150), pitch = j.h + 45 + T, z0 = 150, P = POST, A = axes(b);
    const z = Array.from({ length: p.tiers }, (_, i) => z0 + i * pitch), Hp = z[p.tiers - 1] + T + j.h + 60, X = (p.bays * p.bayWidth + (p.bays + 1) * P) / 2;
    const xs = Array.from({ length: p.bays + 1 }, (_, i) => -X + i * (p.bayWidth + P)), along = Math.floor((p.bayWidth - 10) / (j.d + 4));
    if (Hp > 2100) b.message('warning', 'The highest jars are out of reach: choose fewer shelves, or keep a step beside the rack.');
    runnerRack(b, { xs, z, Hp, yv: -D / 2, ya: D / 2, D, zLow: 30 });
    b.begin('Shelves', 'boards screwed on the runners from below, a rim on the front board', { perKind: true });
    for (const x of xs.slice(0, -1)) for (const zi of z) {
      const u0 = x + P + 1, u1 = x + P + p.bayWidth - 1;
      layer(A, { name: 'Jar shelf board', size: p.board, s: [u0, u1], r: [-D / 2, D / 2], surface: zi, gap: 3, distribution: 'equal', filter: /Runner/, visible: 'upper', label: 'shelf board–runner' });
      A.block('Shelf rim', '21x43', [u0 + 29, -D / 2, zi + T], [u1 - 29, -D / 2 + RT, zi + T + RIM], { visible: 'front', remark: 'keeps the jars on the shelf; round over the edges' });
      const n = Math.max(2, Math.round(p.bayWidth / 250));
      for (let i = 0; i < n; i++) A.screw([u0 + 80 + (i * (u1 - u0 - 160)) / (n - 1), -D / 2 + RT / 2, zi], [0, 0, 1], { through: T, receive: RIM, insertion: 24, type: 'woodScrew', label: 'shelf board–rim (from below)' });
      for (let i = 0; i < along; i++) for (let k = 0; k < p.deep; k++) roundShape(b, 'Preserving jar', [x + P + ((i + 0.5) * p.bayWidth) / along, -D / 2 + RT + 4 + (k + 0.5) * ((D - RT - 6) / p.deep), zi + T], 2, j.d / 2 - 1, j.h, ['#b5532f', '#7d9b46', '#d6a441'][(i + k) % 3], { seeThrough: 0.35 });
    }
    b.end();
    const perShelf = along * p.deep, kg = perShelf * j.kg, n = perShelf * p.tiers * p.bays;
    b.bending({ name: 'Shelf boards full of jars', L: p.bayWidth, t: T, w: D - 6, P: 0.625 * kg * 9.81, duration: 'long' });
    b.wallAnchor({ side: 1, explanation: 'rack against the wall: full jars make it top-heavy' });
    b.infoLine('Room for', `${n} jars, together ± ${Math.round(n * j.kg)} kg`);
    b.infoLine('Load per shelf', `± ${Math.round(kg)} kg`);
    b.infoLine('Outside dimension (W × D × H)', `${Math.round(2 * X + 30)} × ${Math.round(D + 37)} × ${Math.round(Hp + 22)} mm`);
    b.message('info', 'Anchor the rack to the wall before you fill it and put the heaviest jars at the bottom. Check that the floor carries the weight.');
    b.message('info', 'Keep preserves dark, dry and below 15 °C, and write the date on the lid. Store jars without the clamp or ring: a lid that comes loose shows at once that the content has spoiled.');
    b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
    b.size('front', [-X, 0, 0], [-X, 0, Hp + 22], 'v', 'left', 0);
    b.size('front', [X, 0, z[0]], [X, 0, z[1]], 'v', 'right', 0);
    b.size('side', [0, -D / 2, 0], [0, D / 2 + 22, 0], 'h', 'lower', 0);
    b.step('Mark the runner heights on all posts at once, clamped side by side. Screw the runners and top rails on two posts per frame, flat on the floor.');
    b.step('Stand the frames up and screw the rear rails and the brace on the back; check that every bay is square.');
    b.step('Screw the rim on the front board of every shelf from below, then screw the boards on the runners from the bottom shelf up.');
    b.step('Screw the top boards on from below through the top rails.');
    b.step('Anchor the rack to the wall with the two brackets.');
  },
};
