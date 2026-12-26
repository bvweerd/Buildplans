// Storage rack for the cellar: harvest crates as slatted drawers on wooden runners, open all round for air.
import { axes, layer } from '../../blocks/basis.js';
import { brace } from '../../blocks/brace.js';
import { crate, crateInfo, crateParameters, crateSize, crateStrength } from '../../blocks/crate.js';
import { finishParameter, number } from '../../blocks/parameters.js';

const P = 45, RT = 28, RH = 45, PLAY = 4, AIR = 35;       // post, runner (28 × 45 upright), play beside a crate, air above it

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
    frames(b, { xs, z, Hp, yv, ya, D });
    rear(b, { xs, X, Hp, ya, zLow: p.lowest - 60 });
    const A = axes(b);
    b.begin('Top', 'boards on the top rails, screwed from below');
    layer(A, { name: 'Top board', size: '22x120', s: [-X - 15, X + 15], r: [yv - 15, ya + 22], surface: Hp, gap: 3, filter: /Top rail/, visible: 'upper', label: 'top board–top rail' });
    b.end();
    let n = 0;
    for (const x of xs.slice(0, -1)) for (const zi of z) ({ n } = crate(axes(b, { o: [x + P + clear / 2, -2, zi], u: [0, 1, 0], v: [-1, 0, 0] }), o));
    crateStrength(b, o, n);
    b.bending({ name: 'Runner (half a full crate)', L: D - 2 * P, t: RH, w: RT, n: 1, P: 0.625 * (content / 2) * 9.81, duration: 'long' });
    // the highest full crate pulled out for three quarters, all others empty
    b.tilt({ name: 'a full crate pulled out at the top', P: (content + 5) * 9.81, armLoad: o.L / 4, armWeight: D / 2, advice: 'Fix the rack to the wall.' });
    if (Hp > 1000) { b.message('warning', 'Tall shelving: anchor to the wall with 2 angle brackets.'); b.wallAnchor({ side: 1, explanation: 'rack against the wall' }); }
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
    b.step('Make the crates first and measure them: the bays are 8 mm wider than a crate.');
    b.step('Mark the runner heights on all posts at once, clamped side by side. Screw the runners and top rails on two posts per frame, flat on the floor.');
    b.step('Stand the frames up and screw the rear rails and the brace on the back. The rear rails are also the stop for the crates; check with a crate that every bay is square.');
    b.step('Screw the top boards on from below through the top rails.');
    if (Hp > 1000) b.step('Anchor the shelving to the wall.');
    b.step('Rub the runners with a candle, so the crates slide easily.');
  },
};

/** Per frame two posts with runners on the bay sides and a top rail; the runners hold the posts together. */
function frames(b, { xs, z, Hp, yv, ya, D }) {
  for (const [i, x] of xs.entries()) {
    const middle = i > 0 && i < xs.length - 1;
    b.begin(middle ? 'Middle frame' : 'Side frame', 'two posts with the runners on them, assemble flat on the floor');
    for (const y of [yv, ya - P]) b.block({ name: 'Post', section: '45x45', min: [x, y, 0], max: [x + P, y + P, Hp] });
    for (const s of [-1, 1]) {
      if ((s < 0 && i === 0) || (s > 0 && i === xs.length - 1)) continue;
      const x0 = s > 0 ? x + P : x - RT;
      for (const zr of [...z, Hp]) {
        b.block({ name: zr === Hp ? 'Top rail' : 'Runner', section: '28x45', groups: ['batten'], min: [x0, -D / 2, zr - RH], max: [x0 + RT, D / 2, zr], ...(zr === Hp ? {} : { remark: 'plane smooth, round over the top edges' }) });
        // both sides of a middle post: screws 16 mm beside each other
        for (const y of [yv + P / 2, ya - P / 2]) for (const dz of [-33, -12]) b.screw({ pos: [s > 0 ? x0 + RT : x0, y + (middle ? s * 9 : 0), zr + dz], dir: [-s, 0, 0], through: RT, receive: P, insertion: 32, type: 'woodScrew', label: 'runner–post' });
      }
    }
    b.end();
  }
}

/** Two rear rails (also the stop for the crates) and a brace from corner to corner between them. */
function rear(b, { xs, X, Hp, ya, zLow }) {
  const t = 22, w = 95, A = axes(b), z0 = Math.max(20, zLow), z1 = Hp - w;
  const fix = (x, z, what) => b.screw({ pos: [x, ya + t, z], dir: [0, -1, 0], through: t, receive: P, insertion: 28, type: 'woodScrew', label: `${what}–post (from behind)` });
  for (const z of [z0, z1]) {
    b.block({ name: 'Rear rail', section: '22x95', min: [-X, ya, z], max: [X, ya + t, z + w] });
    for (const x of xs) for (const dz of [22, 73]) fix(x + P / 2, z + dz, 'rear rail');
  }
  const { centre } = brace(A, { name: 'Rear brace', size: '22x95', u0: -X, v0: z0 + w, u1: X, v1: z1, surface: ya });
  for (const [i, x] of xs.entries()) {
    const xm = x + P / 2, zs = i === 0 ? [z0 + w + 14, z0 + w + 40] : i === xs.length - 1 ? [z1 - 14, z1 - 40] : [centre(xm) - 22, centre(xm) + 22];
    for (const z of zs) fix(xm, z, 'rear brace');
  }
}
