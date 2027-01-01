// Shell of a small building with a lean-to roof (outhouse, pig house): four walls of a 45 × 45 frame with upright boards, one opening with
// a casing in the front and one in the rear, rafters with boarding and felt, blocking and insect mesh under the roof.
// k holds b, X, Y (outside of the frame), ta, ca and pitch (degrees) of the roof, zF (top of the floor), ZF and ZR (top of the front and rear
// frame), zR(y) (underside of the rafters), xs (rafters), hS (their height) zb (underside of the boards) and
// under (timber under the bottom rails that the screws may use, default 115); extraAt: more studs in the front and rear.
import { axes, distribution } from './basis.js';
import { framedDoor } from './door.js';
import { eavesBlocking, leanRoof } from './leanRoof.js';
import { casingBoards, smallFrame, studs, uprightBoards } from './smallWall.js';

const TB = 20, S = 45, KV = { groups: ['structural'] };

/** The boards leave 20 mm of the studs free: the leaf closes against them. */
export const inBoards = (o) => ({ ...o, u0: o.u0 - 20, u1: o.u1 + 20, z1: o.z1 + 20 });

/** Unbreakable pane against the inside of the boards, held by beads on the studs. */
export function pane(k, A, o) {
  const { b } = k, t = 4, g = 3, P = (u, z) => A.p(u, 0, z), w = 27, tb = 15;
  b.cladding({ name: 'Clear sheet 4 mm', poly: [P(o.u0 + g, o.z0 + g), P(o.u1 - g, o.z0 + g), P(o.u1 - g, o.z1 - g), P(o.u0 + g, o.z1 - g)], n: A.d(0, 1, 0), as: A.d(1, 0, 0), t, colour: '#cfe4ee', kg: ((o.u1 - o.u0) * (o.z1 - o.z0) * t * 1.2) / 1e6, seeThrough: true });
  b.article('clearSheet4', Math.ceil(((o.u1 - o.u0) * (o.z1 - o.z0)) / 1e4) / 100, 'window pane; leave 3 mm room all round');
  const bead = (min, max) => A.block('Glazing bead', '15x27', min, max, { groups: ['planed'] });
  for (const [a, d] of [[o.u0, 1], [o.u1, -1]]) {
    bead([Math.min(a, a + d * tb), t, o.z0], [Math.max(a, a + d * tb), t + w, o.z1]);
    for (const f of [0.15, 0.85]) A.screw([a + d * tb, t + w / 2, o.z0 + f * (o.z1 - o.z0)], [-d, 0, 0], { through: tb, receive: S, insertion: 25, type: 'woodScrew', label: 'glazing bead–stud' });
  }
  for (const [a, d] of [[o.z0, 1], [o.z1, -1]]) {
    bead([o.u0 + tb, t, Math.min(a, a + d * tb)], [o.u1 - tb, t + w, Math.max(a, a + d * tb)]);
    for (const f of [0.15, 0.85]) A.screw([o.u0 + f * (o.u1 - o.u0), t + w / 2, a + d * tb], [0, 0, -d], { through: tb, receive: S, insertion: 25, type: 'woodScrew', label: 'glazing bead–stud' });
  }
}

/** Hole in the boards round a window: a rebate of 15 mm in front of the pane. */
const inWindow = (o) => ({ ...o, u0: o.u0 + 15, u1: o.u1 - 15, z0: o.z0 + 15, z1: o.z1 - 15 });

/**
 * Four walls with the frame inside. An opening with `window` gets a pane instead of a leaf; k.zbF: underside of the front boards
 * when a deck lies there; k.frameFloor: 0 when the design screws the bottom rails of front and rear itself. front, rear: the opening in each wall ({ u0, u1, z0, z1, door }); Sets k.AF
 * and k.AB, the axes of the front and the rear wall.
 */
export function shellWalls(k, { front: D, rear: H }) {
  const { b, X, Y, ta, ca, zF, ZF, ZR, zR, zb, under = 115, extraAt = [], zbF = k.zb, frameFloor = under } = k, drop = S * ta;
  k.AF = axes(b, { o: [0, -Y, 0], u: [1, 0, 0], v: [0, 1, 0] });
  k.AB = axes(b, { o: [0, Y, 0], u: [-1, 0, 0], v: [0, -1, 0] });
  for (const [name, A, o, z1, bevel, top] of /** @type {[string, any, any, number, number, number][]} */ ([['Front wall', k.AF, D, ZF, -drop, zR(-Y) - 2], ['Rear wall', k.AB, H, ZR, drop, zR(Y + TB) - 2]])) {
    const hole = o.window ? inWindow(o) : inBoards(o);
    b.begin(name, 'frame 45 × 45, boards screwed from the inside');
    smallFrame(A, { u0: -X, u1: X, z0: zF, z1, at: [...studs(-X, X, 600), ...extraAt], openings: [o], headerH: 70, floor: frameFloor, bevel });
    uprightBoards(A, { size: '20x120', u0: -X - TB, u1: X + TB, z0: A === k.AF ? zbF : zb, top: () => top, openings: [hole], boardsMeet: true });
    casingBoards(A, hole, !o.window, o.z1 - o.z0 < 600 ? { heights: [0.32, 0.72] } : {});
    if (o.window) pane(k, A, o);
    b.end();
  }
  // side walls: studs under a sloping top rail, between front and rear wall
  const yi = Y - S, hv = S / ca, zu = (y) => zR(y) - hv;
  for (const s of [1, -1]) {
    b.begin('Side wall', 'studs between the bottom rail and a sloping top rail');
    const A = axes(b, { o: [s * X, 0, 0], u: [0, 1, 0], v: [-s, 0, 0] });
    A.block('Bottom rail', '45x45', [-yi, 0, zF], [yi, S, zF + S], KV);
    for (const f of [0.1, 0.4, 0.9]) A.screw([-yi + f * 2 * yi, S / 2, zF + S], [0, 0, -1], { through: S, receive: under, insertion: Math.min(70, under - 8), type: 'structuralScrew5', label: 'bottom rail–floor' });
    A.part('Sloping top rail', '45x45', [[-yi, 0, zu(-yi)], [yi, 0, zu(yi)], [yi, 0, zR(yi)], [-yi, 0, zR(-yi)]], [0, 1, 0], [0, 0, 0].map((_, i) => [1, 0, -ta][i]), { ...KV, angleA: k.pitch, angleB: k.pitch, remark: 'both ends plumb' });
    const at = [-yi, -S / 2, yi - S];
    for (const u of at) {
      A.part('Stud', '45x45', [[u, 0, zF + S], [u + S, 0, zF + S], [u + S, 0, zu(u + S)], [u, 0, zu(u)]], [0, 1, 0], [0, 0, 1], { ...KV, angleB: k.pitch, remark: 'top sawn along the roof' });
      for (const d of [-10, 10]) {
        A.screw([u + S / 2 + d, S / 2, zF], [0, 0, 1], { through: S, receive: 200, insertion: 50, type: 'structuralScrew5', label: 'bottom rail–stud (from below)' });
        A.screw([u + S / 2 + d, S / 2, zR(u + S / 2 + d)], [0, 0, -1], { through: hv, receive: 200, insertion: 50, type: 'structuralScrew5', label: 'sloping top rail–stud (from above)' });
      }
    }
    // noggings in thirds: upright boards held every ≤ 750
    const nZ = Math.ceil((ZR - zF) / 750);
    for (let i = 1; i < nZ; i++) for (const [j, [u0, u1]] of [[at[0] + S, at[1]], [at[1] + S, at[2]]].entries()) {
      const z = zF + (i * (ZR - zF)) / nZ - S / 2 + (j ? S : 0);
      A.block('Nogging', '45x45', [u0, 0, z], [u1, S, z + S], KV);
      for (const [u, d] of [[u0 - S, 1], [u1 + S, -1]]) A.screw([u, S / 2, z + S / 2], [d, 0, 0], { through: S, receive: u1 - u0, insertion: 50, type: 'structuralScrew5', label: 'stud–nogging' });
    }
    for (const e of [1, -1]) for (let i = 0; i < 4; i++) b.screw({ pos: [s * (X - S / 2), e * (yi - S), zF + 130 + (i * (ZR - zF - 330)) / 3], dir: [0, e, 0], through: S, receive: S, insertion: 40, type: 'structuralScrew5', label: 'corner: side wall–front/rear wall' });
    b.end();
  }
}

/** Lean-to roof on the walls, with blocking and insect mesh between the rafters; k.R = the result of leanRoof. */
export function shellRoof(k, { front = 280, rear = 120 } = {}) {
  const { b, X, Y, ca, zR, xs, hS, ZF, ZR } = k, W = Y + TB, hv = hS / ca, cb = Math.max(0, Math.ceil(hv + 24 - 120)), thr = hv - cb, sunk = cb ? ` (head ${cb} mm countersunk)` : '';      // screw 6 × 120: the head sunk as far as 24 mm of bite needs
  k.R = leanRoof(b, { xs, X: X + TB, tc: TB, hS, y0: -W - front, y1: W + rear, Y: W, zR, pitch: k.pitch, cover: 'capSheet', fascia: '22x120' });
  for (const x of xs) for (const s of [-1, 1]) for (const e of [-9, 9]) { const y = s * (Y - S / 2) + e; b.screw({ pos: [x + S / 2 + e, y, zR(y) + thr], dir: [0, 0, -1], through: thr, receive: S, insertion: 24, type: 'structuralScrew6', label: `rafter–top rail (from above)${sunk}` }); }
  // end rafters also on the sloping rails of the side walls
  for (const x of [xs[0], xs.at(-1)]) for (const f of [-0.5, 0.5]) { const y = f * Y; b.screw({ pos: [x + S / 2, y, zR(y) + thr], dir: [0, 0, -1], through: thr, receive: S / ca, insertion: 24, type: 'structuralScrew6', label: `end rafter–sloping top rail (from above)${sunk}` }); }
  for (let i = 0; i + 1 < xs.length; i++) for (const [s, z] of [[-1, ZF], [1, ZR]]) eavesBlocking(b, { xs: xs.slice(i, i + 2), ya: s * (Y - S / 2) - S / 2, s, zt: z + 70 - S * k.ta, zR, hv, bev: S * k.ta, ...KV });
  b.article('insectMesh', Math.ceil(4 * X * 0.15 / 1e2) / 10, 'over the slits under the roof at the front and rear');
}

/** Upright boards on the two side walls, up to the roof. */
export function shellGables(k) {
  const { b, X, Y, R } = k;
  for (const s of [1, -1]) {
    b.begin('Side cladding', 'boards cut along the roof, screwed from the inside');
    uprightBoards(axes(b, { o: [s * X, 0, 0], u: [0, 1, 0], v: [-s, 0, 0] }), { size: '20x120', u0: -Y, u1: Y, z0: k.zb, top: (y) => R.zB(y) - 2, under: k.hS / k.ca, boardsMeet: true });
    b.end();
  }
}

/** Boarded leaf on the casing of opening o (as inBoards gives it), hinged on the left; ends inside the assembly: add the furniture and b.end(). */
export function shellDoor(b, A, o, note, name, text, { side = 5, below = 10 } = {}) {
  const u0 = o.u0 + 4, u1 = o.u1 - side, z0 = o.z0 + below, z1 = o.z1 - 6;
  b.begin(name, note);
  const { yF } = framedDoor(A, { u0, u1, z0, z1, v: 0, size: '20x95', boards: distribution(u0, u1, 95, 2, 'equal').map((q) => [q.a0, q.a1]), hingeExplanation: text });
  return { u0, u1, z0, z1, yF };
}
