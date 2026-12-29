// Storage rack for the cellar: harvest crates as slatted drawers on wooden runners, open all round for air.
import { axes } from '../../blocks/basis.js';
import { crate, crateInfo, crateParameters, crateSize, crateStrength } from '../../blocks/crate.js';
import { finishParameter, number } from '../../blocks/parameters.js';
import { POST, RUNNER, runnerRack } from '../../blocks/runnerRack.js';

const P = POST, RT = RUNNER.t, RH = RUNNER.h, PLAY = 4, AIR = 35;       // play beside a crate, air above it

export default {
  id: 'produceRack', name: 'Fruit and potato rack with slatted drawers', sv: 'Potatis- och frukthylla med lådor', category: 'Storage', outside: false,
  description: 'Rack for the cellar or larder: slatted crates slide in on wooden runners, with air all round the harvest. Take a crate out and carry it to the kitchen.',
  parameters: [
    { id: 'bays', label: 'Bays side by side', group: 'Dimensions', type: 'number', min: 1, max: 3, step: 1, defaultValue: 2 },
    { id: 'tiers', label: 'Crates above each other', group: 'Dimensions', type: 'number', min: 2, max: 6, step: 1, defaultValue: 4 },
    number('crateLength', 'Crate length (depth of the rack)', 400, 600, 600), number('crateWidth', 'Crate width', 300, 400, 400),
    number('lowest', 'Lowest crate above the floor', 80, 300, 120, { hint: 'air under it, clear of a damp floor' }),
    ...crateParameters(), finishParameter('none'),
  ],
  groups: () => ['structural', 'planed', 'panel', 'batten'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const o = { L: p.crateLength, W: p.crateWidth, rows: p.crateRows, board: p.crateBoard }, { H, content } = crateSize(o);
    const pitch = H + AIR + RH, D = o.L + 4, yv = -D / 2, ya = D / 2, clear = o.W + 2 * PLAY;
    const z = Array.from({ length: p.tiers }, (_, i) => p.lowest + i * pitch), Hp = z[p.tiers - 1] + H + AIR + RH;
    const X = (p.bays * clear + (p.bays + 1) * P) / 2, xs = Array.from({ length: p.bays + 1 }, (_, i) => -X + i * (clear + P));
    runnerRack(b, { xs, z, Hp, yv, ya, D, zLow: p.lowest - 60 });
    // before the crates, so the manual fits the brackets with the top and not with a crate
    if (Hp > 1000) { b.message('warning', 'Tall shelving: anchor to the wall with 2 angle brackets.'); b.wallAnchor({ side: 1, explanation: 'rack against the wall' }); }
    let n = 0;
    for (const x of xs.slice(0, -1)) for (const zi of z) ({ n } = crate(axes(b, { o: [x + P + clear / 2, -2, zi], u: [0, 1, 0], v: [-1, 0, 0] }), o));
    crateStrength(b, o, n);
    b.bending({ name: 'Runner (half a full crate)', L: D - 2 * P, t: RH, w: RT, n: 1, P: 0.625 * (content / 2) * 9.81, duration: 'long' });
    // the highest full crate pulled out for three quarters, all others empty
    b.tilt({ name: 'a full crate pulled out at the top', P: (content + 5) * 9.81, armLoad: o.L / 4, armWeight: D / 2, advice: 'Fix the rack to the wall.' });
    const all = p.bays * p.tiers;
    crateInfo(b, o);
    b.infoLine('Room for', `${all} crates, ± ${Math.round((all * content) / 10) * 10} kg of potatoes`);
    b.infoLine('Outside dimension (W × D × H)', `${Math.round(2 * X + 30)} × ${Math.round(D + 37)} × ${Math.round(Hp + 22)} mm`);
    b.message('info', 'Potatoes keep best in the dark at 4–6 °C with fresh air: light turns them green and poisonous. Hang a jute cloth in front of the rack when the cellar has a window; cloth lets the air through, plastic does not.');
    b.message('info', 'Apples give off ethylene, which makes potatoes sprout and carrots bitter. Store apples in another room, or at least in their own bay near the air outlet, and take out rotten fruit every week.');
    b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
    b.size('front', [-X, 0, 0], [-X, 0, Hp + 22], 'v', 'left', 0);
    b.size('front', [X, 0, z[0]], [X, 0, z[1]], 'v', 'right', 0);
    b.size('side', [0, yv, 0], [0, ya + 22, 0], 'h', 'lower', 0);
    b.step('Mark the runner heights on all posts at once, clamped side by side. Screw the runners and top rails on two posts per frame, flat on the floor.');
    b.step('Stand the frames up and screw the rear rails and the brace on the back. The rear rails are also the stop for the crates; check that every bay is square.');
    b.step('Screw the top boards on from below through the top rails.');
    if (Hp > 1000) b.step('Anchor the shelving to the wall.');
    b.step('Make the crates to fit: the bays are 8 mm wider than a crate.');
    b.step('Rub the runners with a candle, so the crates slide easily.');
  },
};
