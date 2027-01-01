// Rack for tool cases: every case slides on its own pair of runners, so the lowest one comes out without lifting the rest.
import { finishParameter } from '../../blocks/parameters.js';
import { boxShape } from '../../blocks/roundShape.js';
import { POST, RUNNER, runnerRack } from '../../blocks/runnerRack.js';

/** Common cases: width (across the runners), depth, usual heights (mm). */
const CASES = {
  systainer: { label: 'Systainer M (396 × 296)', w: 396, d: 296, heights: [112, 137, 187, 237, 337] },
  systainerL: { label: 'Systainer L (508 × 296)', w: 508, d: 296, heights: [137, 187, 237] },
  lboxx: { label: 'L-Boxx (442 × 357)', w: 442, d: 357, heights: [118, 152, 254, 390] },
};

export default {
  id: 'toolCaseRack', name: 'Rack for tool cases', sv: 'Hylla för verktygsväskor', category: 'Workshop', outside: false,
  description: 'Rack in which every tool case (Systainer, L-Boxx) slides on its own runners: take out the lowest one without lifting the stack.',
  parameters: [
    { id: 'case', label: 'Cases', group: 'Dimensions', type: 'choice', defaultValue: 'systainer', options: Object.entries(CASES).map(([value, c]) => ({ value, label: c.label })) },
    { id: 'caseHeight', label: 'Height of the cases', group: 'Dimensions', type: 'number', unit: 'mm', min: 110, max: 400, step: 1, defaultValue: 187, hint: 'measure the highest one; lower cases fit too' },
    { id: 'bays', label: 'Bays side by side', group: 'Dimensions', type: 'number', min: 1, max: 4, step: 1, defaultValue: 2 },
    { id: 'tiers', label: 'Cases above each other', group: 'Dimensions', type: 'number', min: 2, max: 8, step: 1, defaultValue: 5 },
    { id: 'load', label: 'Weight per case', group: 'Load', type: 'number', unit: 'kg', min: 5, max: 25, step: 1, defaultValue: 12 },
    finishParameter('furnitureOil'),
  ],
  groups: () => ['structural', 'planed', 'panel', 'batten'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const c = CASES[p.case] ?? CASES.systainer, play = 8, bay = c.w + play, D = c.d + 20, P = POST, pitch = p.caseHeight + RUNNER.h + 12, z0 = 130;   // the case slides in under the runners of the next one
    const tiers = Math.min(p.tiers, Math.floor((2000 - z0) / pitch));
    if (tiers < p.tiers) b.adjusted(`Cases above each other ${p.tiers} → ${tiers}: higher than 2 m you cannot lift a case out safely.`);
    const z = Array.from({ length: tiers }, (_, i) => z0 + i * pitch), Hp = z0 + tiers * pitch + RUNNER.h;
    const X = (p.bays * bay + (p.bays + 1) * P) / 2, xs = Array.from({ length: p.bays + 1 }, (_, i) => -X + i * (bay + P));
    runnerRack(b, { xs, z, Hp, yv: -D / 2, ya: D / 2, D, zLow: 25 });
    for (const x of xs.slice(0, -1)) for (const zi of z) boxShape(b, 'Tool case', [x + P + play / 2, -D / 2 + 5, zi + 1], [x + P + play / 2 + c.w, -D / 2 + 5 + c.d, zi + p.caseHeight], '#6b7d8a', { seeThrough: 0.55 });
    b.bending({ name: 'Runner under a case', L: D - 2 * P, t: RUNNER.h, w: RUNNER.t, n: 1, P: (p.load * 9.81) / 2, duration: 'long' });
    b.wallAnchor({ side: 1, explanation: 'rack against the wall: pulling out a heavy case must not tip it' });
    b.infoLine('Room for', `${tiers * p.bays} cases up to ${p.caseHeight} mm high`);
    b.infoLine('Outside dimension (W × D × H)', `${Math.round(2 * X + 30)} × ${D + 37} × ${Math.round(Hp + 22)} mm`);
    b.message('info', 'Rub candle wax on the runners. Heavy cases go between knee and hip height, light ones at the top, and anchor the rack to the wall before you fill it.');
    b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
    b.size('front', [xs[0] + P, 0, z[0]], [xs[1], 0, z[0]], 'h', 'lower', 1);
    b.size('front', [-X, 0, 0], [-X, 0, Hp + 22], 'v', 'left', 0);
    b.size('front', [X, 0, z[0]], [X, 0, z[1]], 'v', 'right', 0);
    b.size('side', [0, -D / 2, 0], [0, D / 2 + 22, 0], 'h', 'lower', 0);
    b.step('Measure your own cases first: they need 8 mm play in the width.');
    b.step('Mark the runner heights on all posts at once, clamped side by side. Screw the runners and top rails on two posts per frame, flat on the floor.');
    b.step('Stand the frames up and screw the rear rails and the brace on the back; check that every bay is square.');
    b.step('Screw the top boards on from below through the top rails.');
    b.step('Anchor the rack to the wall with the two brackets.');
  },
};
