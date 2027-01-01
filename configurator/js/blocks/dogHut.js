// Insulated house for a dog (dog house, night house in a dog run): raised floor, frame with tongue-and-groove boards, an inner
// wall against draught beside the opening and a lean-to roof that lifts off. Opening in the front (−y), at the left end.
import { axes } from './basis.js';
import { hutWalls, liftOffRoof } from './hut.js';
import { FLOOR_BOARD as TB, raisedFloor } from './raisedFloor.js';
import { studs, uprightBoards } from './smallWall.js';
import { rad } from '../core/geo.js';

const S = 45, SLOPE = 8, KV = { groups: ['structural'] };

/** Four walls: front with the opening, rear, and two ends under the slope of the roof. */
function walls(k) {
  const { b, p, X, zF, zr, Y, dw, dh, sill } = k;
  const u0 = -X + S, open = [{ u0, u1: u0 + dw, z0: zF + sill, z1: zF + sill + dh }];
  if (open[0].z1 + S > zr(-Y + S) - S) { b.message('error', 'The opening does not fit under the front wall.'); b.abort(); return; }
  k.open = open[0]; k.xp = u0 + dw + 60;                          // inner wall: its boards start here
  const atF = studs(-X, X, 700).filter((x) => !p.lobby || Math.abs(x - (k.xp + TB)) > 100 || x === -X);
  hutWalls(k, { frontAt: [...atF, ...(p.lobby ? [k.xp + TB] : [])], frontOpenings: open, inner: p.lobby ? () => lobby(k) : undefined });
}

/** Inner wall beside the opening: the dog walks round it to its bed. */
function lobby(k) {
  const { b, Y, zF, zr, dw, xp } = k;
  if (!k.open) return;
  const y0 = -Y + S, y1 = Math.max(y0 + 150, Y - S - dw), x0 = xp + TB, zt = zr(y1) - 70;
  b.begin('Inner wall', 'keeps the wind away from the bed');
  b.block({ name: 'Inner bottom rail', section: '45x45', ...KV, min: [x0, y0, zF], max: [x0 + S, y1, zF + S] });
  for (const y of [y0 + 30, (y0 + y1) / 2, y1 - 75]) b.screw({ pos: [x0 + 22.5, y, zF + S], dir: [0, 0, -1], through: S, receive: TB, insertion: 15, type: 'structuralScrew5', label: 'inner wall–floor' });
  for (const dx of [-10, 10]) b.screw({ pos: [x0 + 22.5 + dx, y1 - 22.5, zF], dir: [0, 0, 1], through: S, receive: 200, insertion: 50, type: 'structuralScrew5', label: 'inner rail–post' });
  b.block({ name: 'Inner post', section: '45x45', ...KV, min: [x0, y1 - S, zF + S], max: [x0 + S, y1, zt - S] });
  b.block({ name: 'Inner top rail', section: '45x45', ...KV, min: [x0, y0, zt - S], max: [x0 + S, y1, zt] });
  for (const dx of [-10, 10]) b.screw({ pos: [x0 + 22.5 + dx, y1 - 22.5, zt], dir: [0, 0, -1], through: S, receive: 200, insertion: 50, type: 'structuralScrew5', label: 'inner rail–post' });
  for (const z of [zF + 22.5, zt - 22.5]) for (const d of [-9, 9]) b.screw({ pos: [x0 + 22.5 + d, -Y, z + d], dir: [0, 1, 0], through: S, receive: 150, insertion: 50, type: 'structuralScrew5', label: 'front wall–inner wall' });
  const A = axes(b, { o: [x0, 0, 0], u: [0, 1, 0], v: [1, 0, 0] });
  uprightBoards(A, { name: 'Inner wall board', size: '20x120', u0: y0, u1: y1, z0: zF, top: () => zt });
  b.end();
}

/** Roof that lifts off, held by two casement stays beside the opening. */
function roof(k) {
  const { b, X, Y, zr } = k;
  if (!k.open) return;
  const { m2, L, x1, ya, ye } = liftOffRoof(k);
  // beside the opening, not over it
  for (const x of [k.open.u1 + 60, X - 120]) b.hardware({ id: 'cabinHook', pos: [x, -Y - TB, zr(-Y) - 75], n: [0, -1, 0], as: [0, 0, 1], size: [90, 20, 3], label: 'casement stay (holds the roof)', explanation: 'eye in the front roof lath, hook on the wall: the roof does not blow off' });
  Object.assign(k, { m2, L, x1, ya, ye, roofKg: m2 * (TB * 0.48 + 4) + 8 * x1 * 0.001 + 4 });
}


/**
 * The whole house around the origin. p: lobby (inner wall), insulated (floor); dog: withers and body (nose to tail base) in mm;
 * width and height: clear sizes as a multiple of the withers; beds: how many dogs lie side by side.
 * Returns k: Ls × Di × Hi (clear length, depth and lowest height of the bed), dw × dh (opening), open, X, Y, zF, zr(y), x1, ya, ye, roofKg.
 */
export function dogHut(b, p, dog, { width, height, beds = 1 }) {
  const up = (v) => Math.ceil(v / 10) * 10;
  // clear sizes inside the frame; the opening is lower than the dog: it ducks, the warmth stays inside
  const Ls = up(Math.max(dog.body * 1.1, dog.withers)), Di = up(Math.max(dog.withers * width * beds, 420));
  const dw = up(Math.max(220, dog.withers * 0.6)), dh = up(Math.max(220, dog.withers * 0.8)), sill = 2 * S;
  const Hi = up(Math.max(dog.withers * height, sill + dh + 2 * S - (Di + S) * Math.tan(rad(SLOPE))));
  const Li = Ls + (p.lobby ? dw + 60 + S + TB : 0);
  const X = Li / 2 + S, Y = Di / 2 + S;                         // outside of the frame
  const zF = 70 + 70 + TB, ta = Math.tan(rad(SLOPE)), ca = Math.cos(rad(SLOPE)), sa = Math.sin(rad(SLOPE));
  const zr = (y) => zF + Hi + 5 + (Y - y) * ta;                 // underside of the roof boards: lowest at the rear (+y)
  const k = { b, p, dog, Ls, Di, Hi, dw, dh, sill, Li, X, Y, zF, ta, ca, sa, zr, slope: SLOPE };
  raisedFloor(b, { X, Y, insulated: p.insulated }); walls(k); roof(k);
  return k;
}
