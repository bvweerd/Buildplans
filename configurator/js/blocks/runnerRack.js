// Rack of post frames with runners on the bay sides: harvest crates slide on them (produce rack) or loose planks lie on them
// (cheese rack). Open all round for air; two rear rails and a brace keep it square, boards close the top.
import { axes, layer } from './basis.js';
import { rearBrace } from './brace.js';

/** Post 45 × 45; runner 28 × 45 upright: thickness, height. */
export const POST = 45, RUNNER = { t: 28, h: 45 };

/**
 * xs: left side of every post; z: top of the runners from the bottom up; Hp: top of the posts; yv/ya: front and rear of the
 * posts; D: length of the runners (around y = 0); zLow: underside of the lowest rear rail; extra: for the boards on top
 * @param {any} b
 * @param {{ xs: number[], z: number[], Hp: number, yv: number, ya: number, D: number, zLow: number }} o
 */
export function runnerRack(b, o) {
  frames(b, o);
  rear(b, o);
  b.begin('Top', 'boards on the top rails, screwed from below');
  const X = o.xs[o.xs.length - 1] + POST;
  layer(axes(b), { name: 'Top board', size: '22x120', s: [-X - 15, X + 15], r: [o.yv - 15, o.ya + 22], surface: o.Hp, gap: 3, filter: /Top rail/, visible: 'upper', label: 'top board–top rail' });
  b.end();
}

/** Per frame two posts with runners on the bay sides and a top rail; the runners hold the posts together. */
function frames(b, { xs, z, Hp, yv, ya, D }) {
  const P = POST, RT = RUNNER.t, RH = RUNNER.h;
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

/** Two rear rails (also the stop for what lies on the runners) and a brace from corner to corner between them. */
function rear(b, { xs, Hp, ya, zLow }) {
  const P = POST, X = xs[xs.length - 1] + P, t = 22, w = 95, A = axes(b), z0 = Math.max(20, zLow), z1 = Hp - w;
  const fix = (x, z, what) => b.screw({ pos: [x, ya + t, z], dir: [0, -1, 0], through: t, receive: P, insertion: 28, type: 'woodScrew', label: `${what}–post (from behind)` });
  for (const z of [z0, z1]) {
    b.block({ name: 'Rear rail', section: '22x95', min: [-X, ya, z], max: [X, ya + t, z + w] });
    for (const x of xs) for (const dz of [22, 73]) fix(x + P / 2, z + dz, 'rear rail');
  }
  rearBrace(A, { u0: -X, u1: X, v0: z0 + w, v1: z1, surface: ya, posts: xs.map((x) => x + P / 2), depth: P });
}
