// The shell of the kamado hut: four corner posts of two planks each, beams on the outer planks, framed walls with horizontal
// boards between the posts and a lean-to roof that falls to the rear. x = 0 is the middle of the hut, the cook at −y.
import { axes, distribution, panel } from '../../blocks/basis.js';
import { fits } from '../../blocks/beam.js';
import { cementBoard } from '../../blocks/cementBoard.js';
import { openDome } from '../../blocks/kamadoUnit.js';
import { eavesBlocking, leanRoof } from '../../blocks/leanRoof.js';
import { clip, rad } from '../../core/geo.js';
import { bendingStrength, shopGrade } from '../../core/strength.js';

export const S = 45, POST = 95, WALL = 70, TB = 20, LOW = 100, CB = 8, OPEN = rad(85);
const PITCH = 5, HR = 95, TAN = Math.tan(rad(PITCH)), COS = Math.cos(rad(PITCH)), FRAME = { groups: ['pressureTreated'] };
/** Least free height between the open dome and the lining of the roof. */
export const FREE = 450;

const outdoors = (t) => ({ grade: shopGrade(t, S, true), fmd: bendingStrength({ t, w: S, duration: 'medium', serviceClass: 3, outdoor: true }) });

/** Levels and lines. headroom: under the edge of the open hatch; the roof goes up when the open dome needs the height. */
export function hutSizes(p, k) {
  const Xi = (k.xe[1] - k.xe[0]) / 2 + 3, yf = -k.yi - 98, Yi = k.yi + 248, Yo = Yi + 2 * S, low = k.H - 60, dome = openDome(k.m);
  const head = (p.headroom - low * Math.cos(OPEN)) / (1 - Math.cos(OPEN)), hot = k.H + dome.high + FREE + CB + (Math.min(dome.back, Yi) - yf) * TAN - 75;
  const zh = Math.ceil(Math.max(head, hot)), zR = (y) => zh + 75 - (y - yf) * TAN;            // zh: hinge line of the hatch
  const q = (0.8 * Number(p.snow) + 0.35) * 1e-3, field = 2 * Xi + POST, line = q * ((Yo - yf) / 2 + 150);
  const hb = [145, 170, 195].find((h) => fits(h - 5, S, field, 0.8 * line, 1.5, outdoors(h))) ?? 195;
  const wide = 2 * Xi + 2 * WALL - S;
  let n = Math.max(2, Math.ceil(wide / 600));
  while (n < 10 && !fits(HR, S, Yo - yf - S, (q * wide) / n, 1.5, outdoors(HR))) n++;
  const x0 = -Xi - WALL, xs = Array.from({ length: n + 1 }, (_, i) => x0 + (i * wide) / n);
  return { k, Xi, X: Xi + POST, yf, Yi, Yo, zh, zR, hb, xs, q, line, field, L: zh - low, raised: hot > head + 1, xc: (k.xe[0] + k.xe[1]) / 2, s: k.sides[0].s, dark: p.colour === 'dark' ? { colour: '#2c2d2e' } : {} };
}

/** Lying plank 45 thick along x with its top bevelled to the roof, from zBot up. */
const bevelled = (b, h, name, section, [x0, x1], y, zBot, extra = {}) => {
  const z = h.zR(y), up = [0, 0, -S * TAN], o = [0, 0, 0], w = z - zBot, full = Number(section.split('x')[1]);
  return b.part({ name, section, ...FRAME, poly: [[x0, y, zBot], [x1, y, zBot], [x1, y, z], [x0, y, z]], translate: [o, o, up, up], n: [0, 1, 0], as: [1, 0, 0], w, ...(w < full - 0.1 ? { rip: w, ripCuts: 1 } : {}), remark: `top bevelled to the roof pitch (${PITCH}°)`, ...extra });
};
/** Upright with its thickness of 45 along y and its top in the plane top(y). */
const upright = (b, name, section, x, w, y, z0, top, extra = {}) => {
  const z = top(y), up = [0, 0, top(y + S) - z], o = [0, 0, 0];
  return b.part({ name, section, ...FRAME, poly: [[x, y, z0], [x + w, y, z0], [x + w, y, z], [x, y, z]], translate: [o, o, up, up], n: [0, 1, 0], as: [0, 0, 1], length: z - z0, ...extra });
};
const T5 = (label, o = {}) => ({ through: S, receive: S, insertion: 35, type: 'structuralScrew5', label, ...o });

export function shell(b, h) {
  corners(b, h);
  for (const s of [-1, 1]) sideWall(b, h, s);
  rearWall(b, h);
  roof(b, h);
  linings(b, h);
}

/** Posts of an outer plank up to the beam and an inner plank up to the rafters: a rebate for the beam without chiselling. */
function corners(b, h) {
  const { X, Xi, yf, Yi, Yo, zR, hb } = h;
  for (const [f, name, beam, yb, y2] of /** @type {[number, string, string, number, number][]} */ ([[-1, 'Front', 'Front beam', yf, yf + S], [1, 'Rear', 'Rear beam', Yo - S, Yi]])) {
    b.begin(`${name} posts and beam`, 'each post of two planks; the beam lies on the outer planks, against the inner ones');
    const zb = zR(yb) - hb, face = f < 0 ? y2 + S : y2;
    for (const s of [-1, 1]) {
      const x0 = s < 0 ? -X : Xi;
      b.block({ name: `${name} post, outer plank`, section: '45x95', ...FRAME, min: [x0, yb, 0], max: [x0 + POST, yb + S, zb] });
      upright(b, `${name} post, inner plank`, '45x95', x0, POST, y2, 0, zR, { remark: 'top cut to the roof pitch' });
      const n = Math.ceil((zb - 200) / 350);
      for (let i = 0; i <= n; i++) for (const dx of [18, 77]) b.screw({ pos: [x0 + dx, face, 150 + (i * (zb - 230)) / n + (dx > 50 ? 25 : 0)], dir: [0, f, 0], ...T5('inner plank–outer plank') });
      for (const dx of [18, 77]) for (const z of [zb + 30, zb + hb - 45]) b.screw({ pos: [x0 + dx, face, z + (dx > 50 ? 8 : 0)], dir: [0, f, 0], ...T5('inner plank–beam', { type: 'structuralScrew6' }) });
      b.hardware({ id: 'footingAnchor65', pos: [x0 + POST / 2, face, 45], n: [0, -f, 0], as: [0, 0, 1], size: [90, 65, 2.5], label: 'anchor bracket (post on the footing)', explanation: '6 anchor screws 5 × 35 in the post, 1 concrete screw 10 × 80 in the footing or slab' });
    }
    b.article('concreteScrew', 2, 'one in every anchor bracket, in the footing or slab');
    bevelled(b, h, beam, `45x${hb}`, [-X, X], yb, zb, { visible: f < 0 ? 'front' : undefined });
    const cleat = bevelled(b, h, 'Rafter cleat', '45x45', [-Xi, Xi], y2, zR(y2) - S), m = Math.ceil((2 * Xi - 160) / 280);
    for (let i = 0; i <= m; i++) b.screw({ pos: [-Xi + 80 + (i * (2 * Xi - 160)) / m, face, zR(y2) - (i % 2 ? 16 : 31)], dir: [0, f, 0], ...T5('rafter cleat–beam') });
    for (const x of h.xs.slice(1, -1)) for (const dx of [12, 33]) b.screw({ pos: [x + dx, y2 + 22 + (dx > 20 ? 6 : -6), zR(y2) - S], dir: [0, 0, 1], through: S, receive: HR, insertion: 50, type: 'structuralScrew5', label: 'rafter cleat–rafter (from below)' });
    h[f < 0 ? 'cleatF' : 'cleatR'] = cleat;
    b.end();
  }
  h.zRear = zR(Yo - S) - hb;
}

/** Bottom rail, short studs, middle rail level with the worktop, short studs, sloping top rail: all screws through the flat rails. */
function sideWall(b, h, s) {
  const { Xi, yf, Yi, zR, k, dark } = h, H = k.H, a = yf + 2 * S, x0 = s < 0 ? -Xi - WALL : Xi, xm = x0 + WALL / 2, L = Yi - a;
  b.begin(s < 0 ? 'Left wall' : 'Right wall', 'a flat frame first, then the boards from inside, then between the posts');
  for (const z of [LOW, H - S]) b.block({ name: 'Wall rail', section: '45x70', ...FRAME, min: [x0, a, z], max: [x0 + WALL, Yi, z + S] });
  const zu = (y) => zR(y) - S / COS, n = [0, TAN * COS, COS], end = [0, -S * TAN * COS, S * TAN * TAN * COS];
  b.part({ name: 'Sloping top rail', section: '45x70', ...FRAME, poly: [[x0, a, zu(a)], [x0, Yi, zu(Yi)], [x0 + WALL, Yi, zu(Yi)], [x0 + WALL, a, zu(a)]], translate: [end, end, end, end], n, as: [0, COS, -TAN * COS], length: L / COS, remark: 'both ends plumb' });
  const m = Math.max(1, Math.ceil((L - S) / 600)), ys = Array.from({ length: m + 1 }, (_, i) => a + (i * (L - S)) / m), y0 = (y) => y + S / 2;
  // an upper stud in the field stands beside the lower one, so its screws go up through the middle rail; the end studs hang on the posts
  const up = (/** @type {number} */ i) => ys[i] + (i > 0 && i < m ? S : 0);
  for (const [i, y] of ys.entries()) {
    b.block({ name: 'Wall stud, lower', section: '45x70', ...FRAME, min: [x0, y, LOW + S], max: [x0 + WALL, y + S, H - S] });
    upright(b, 'Wall stud, upper', '45x70', x0, WALL, up(i), H, zu, { remark: 'top cut to the roof pitch' });
    for (const [z, d, dx] of /** @type {[number, number, number][]} */ ([[LOW, 1, 18], [H, -1, 12], ...(up(i) > y ? [[H - S, 1, 18]] : [])])) for (const e of [-dx, dx]) b.screw({ pos: [xm + e, y0(z === H - S ? up(i) : y) + (d < 0 ? 8 : -8) * (up(i) > y && d < 0 ? -1 : 1), z], dir: [0, 0, d], through: S, receive: 300, insertion: 55, type: 'structuralScrew5', label: 'wall rail–stud' });
    for (const e of [-16, 16]) b.screw({ pos: [xm + e, y0(up(i)), zR(y0(up(i)))], dir: [0, 0, -1], through: S / COS, receive: 300, insertion: 55, type: 'structuralScrew5', label: 'top rail–stud (before the rafter lies on it)' });
    // through the end studs into the corner posts
    if (i === 0 || i === m) for (const z of [LOW + 110, (LOW + H) / 2, H - 120, H + 80, (H + zu(y)) / 2, zu(y) - 70]) for (const e of [-20, 20]) b.screw({ pos: [xm + e, i ? y : y + S, z + (e > 0 ? 14 : 0)], dir: [0, i ? 1 : -1, 0], ...T5('end stud–post (from inside)') });
  }
  for (const f of [0.1, 0.37, 0.63, 0.9]) { const y = a + f * L; for (const e of [0, 14]) b.screw({ pos: [s < 0 ? x0 + 12 + 18 : x0 + 58 - 18, y + e, zu(y + e)], dir: [0, 0, 1], through: S / COS, receive: HR, insertion: 45, type: 'structuralScrew5', label: 'top rail–end rafter (from below)' }); }
  // boards: whole rows, and a last one cut along the filler rail of the roof
  const hv = HR / COS, zS = (y) => zR(y) + hv - Math.min(95, hv - 5) - 2, zEnd = zS(Yi) - Math.min(42, 118 - (zS(a) - zS(Yi))), A = axes(b, { o: [s * (Xi + WALL), 0, 0], u: [0, 1, 0], v: [s, 0, 0] });
  const extra = { groups: ['panel'], remark: 'tongue and groove, tongue up', ...dark }, o = { size: '20x120', s: /** @type {[number, number]} */ ([a, Yi]), surface: 0, side: 1, gap: 0, outside: true, extra, filter: /^Wall stud/ };
  panel(A, { ...o, name: 'Wall board', r: [LOW - 15, zEnd], distribution: 'equal', visible: 'front', label: 'stud–wall board' });
  const poly = clip([[a, zEnd], [Yi, zEnd], [Yi, zEnd + 200], [a, zEnd + 200]], [TAN, 1], zS(0)), w = zS(a) - zEnd;
  A.part('Wall board, top', '20x120', poly.map(([y, z]) => [y, 0, z]), [0, 1, 0], [1, 0, 0], { ...extra, visible: 'front', rip: w, ripCuts: 1, remark: 'cut along the roof' });
  for (const y of ys.map((_, i) => up(i))) for (const [e, f] of [[-9, 0.3], [9, 0.68]]) A.screw([y0(y) + e, -WALL, zEnd + f * (zS(y0(y)) - zEnd)], [0, 1, 0], { through: WALL, receive: TB, insertion: 14, type: 'structuralScrew5', label: 'stud–wall board (from inside)' });
  b.end();
}

function rearWall(b, h) {
  const { Xi, Yi, zRear, k, dark } = h, H = k.H, zt = zRear, y = Yi, L = 2 * Xi - S, m = Math.ceil(L / 600), xs = Array.from({ length: m + 1 }, (_, i) => -Xi + (i * L) / m);
  b.begin('Rear wall', 'a flat frame first, then the boards from inside, then between the posts under the beam');
  for (const [z, name] of /** @type {[number, string][]} */ ([[LOW, 'Wall rail'], [H - S, 'Wall rail'], [zt - S, 'Wall rail']])) b.block({ name, section: '45x70', ...FRAME, min: [-Xi, y, z], max: [Xi, y + WALL, z + S] });
  for (const [i, x] of xs.entries()) {
    const xu = x + (i > 0 && i < m ? S : 0);                                  // beside the lower stud, as in the side walls
    for (const [name, z0, z1, xs] of /** @type {[string, number, number, number][]} */ ([['Wall stud, lower', LOW + S, H - S, x], ['Wall stud, upper', H, zt - S, xu]])) b.block({ name, section: '45x70', ...FRAME, min: [xs, y, z0], max: [xs + S, y + WALL, z1] });
    for (const [z, d, dy] of /** @type {[number, number, number][]} */ ([[LOW, 1, 18], [H, -1, 12], ...(xu > x ? [[H - S, 1, 18]] : []), [zt, -1, 18]])) for (const e of [-dy, dy]) b.screw({ pos: [(z === zt || z === H - S ? xu : x) + S / 2 + (d < 0 && !(xu > x && z === H) ? 8 : -8), y + WALL / 2 + e, z], dir: [0, 0, d], through: S, receive: 300, insertion: 55, type: 'structuralScrew5', label: 'wall rail–stud' });
    if (i === 0 || i === m) for (const z of [LOW + 110, (LOW + H) / 2, H - 120, H + 80, (H + zt) / 2, zt - 110]) for (const e of [22, 56]) b.screw({ pos: [i ? x : x + S, y + e, z + (e > 30 ? 14 : 0)], dir: [i ? 1 : -1, 0, 0], ...T5('end stud–post (from inside)', { receive: POST }) });
  }
  const n = Math.ceil((2 * Xi - 200) / 400);
  for (let i = 0; i <= n; i++) b.screw({ pos: [-Xi + 100 + (i * (2 * Xi - 200)) / n, y + 58, zt - S], dir: [0, 0, 1], ...T5('top rail–rear beam (from below)', { receive: h.hb, insertion: 50 }) });
  panel(axes(b, { o: [0, Yi + WALL, 0] }), { name: 'Wall board (rear)', size: '20x120', s: [-Xi, Xi], r: [LOW - 15, zt - 2], surface: 0, side: 1, gap: 0, distribution: 'equal', outside: true, extra: { groups: ['panel'], remark: 'tongue and groove, tongue up', ...dark }, filter: /^Wall stud/, label: 'stud–wall board' });
  b.end();
}

function roof(b, h) {
  const { Xi, yf, Yo, zR, xs } = h, hv = HR / COS, y0 = yf - 140, y1 = Yo + 100;
  h.R = leanRoof(b, { xs, X: Xi + WALL + TB, tc: TB, hS: HR, y0, y1, Y: 0, zR, pitch: PITCH, cover: 'capSheet', fascia: '22x120', fullFiller: true });
  const zt = (y) => zR(y) + 70 - S * TAN;
  for (const [ya, s] of [[yf, -1], [Yo - S, 1]]) eavesBlocking(b, { xs, ya, s, zt: zt(ya), zR, hv, bev: S * TAN });
  b.article('insectMesh', Math.ceil(4 * Xi * 0.15 / 1e2) / 10, 'over the slits under the roof at the front and rear');
  h.roofFront = y0;
}

/** Fibre cement board round the kamado, above the worktop: on the studs and under the rafters, with air behind it. */
function linings(b, h) {
  const { Xi, Yi, yf, zR, k, s, xc, zRear } = h, H = k.H, bay = -s, xa = s * k.e - xc, x1 = bay * Xi, grey = { colour: '#c9c8c2' };
  const [x0, xe] = [Math.min(xa, x1), Math.max(xa, x1)], za = H + 6, zt = zRear - S, name = 'Fibre cement board', y0 = yf + 2 * S + 2;
  const m2 = [((xe - x0) * (zt - za)) / 1e6, ((Yi - CB - y0) * (zR(0) - S - za)) / 1e6, ((xe - x0) * (Yi - y0)) / 1e6], kg = (i) => m2[i] * CB * 1.6;
  b.cladding({ name, poly: [[x0, Yi - CB, za], [xe, Yi - CB, za], [xe, Yi - CB, zt], [x0, Yi - CB, zt]], n: [0, 1, 0], as: [1, 0, 0], t: CB, kg: kg(0), ...grey });
  const xw = bay > 0 ? Xi - CB : -Xi, zs = (y) => zR(y) - CB - 4;
  b.cladding({ name, poly: [[xw, y0, za], [xw, Yi - CB, za], [xw, Yi - CB, zs(Yi - CB)], [xw, y0, zs(y0)]], n: [1, 0, 0], as: [0, 1, 0], t: CB, kg: kg(1), ...grey });
  b.cladding({ name, poly: [[x0, y0, zR(y0)], [xe, y0, zR(y0)], [xe, Yi, zR(Yi)], [x0, Yi, zR(Yi)]], n: [0, -TAN * COS, -COS], as: [1, 0, 0], t: CB, kg: kg(2), ...grey });
  cementBoard(b, Math.ceil(m2.reduce((t, x) => t + x, 0) * 2.2) / 2, 'behind, beside and above the kamado; stainless screws in holes 3 mm larger');
}

/** Rear part of the worktop on bearers between the kitchen and the rear wall; it ties the two together. */
export function rearWorktop(b, h) {
  const { k, xc, Xi, Yi, s } = h, { yi, H, e, a } = k, W = k.sides[0].W, zu = H - 34, y0 = yi + S, y1 = Yi - S, z = zu - 70;
  b.begin('Rear part of the worktop', 'bearers and a ledge, screwed to the kitchen and to the studs of the rear wall');
  b.block({ name: 'Rear ledge', section: '45x70', ...FRAME, min: [-Xi + 2, y1, z], max: [Xi - 2, Yi, zu] });
  const us = [-(a - 60), a - 60, e + 2 * S + 30, ...(W > 550 ? [e + S + W / 2] : []), e + W - 30];
  for (const u of us) {
    const x = s * u - xc;
    b.block({ name: 'Worktop bearer', section: '45x70', ...FRAME, min: [x - S / 2, y0, z], max: [x + S / 2, y1, zu] });
    // in front of the kamado the plate ledge covers the top of the rail: both screws side by side under it
    const low = Math.abs(u) < k.a + S;
    for (const [j, zs] of [z + 18, z + 52].entries()) {
      b.screw({ pos: low ? [x + (j ? 11 : -11), yi, z + 15] : [x, yi, zs], dir: [0, 1, 0], ...T5('rear rail–worktop bearer (from inside)', { receive: 200, insertion: 50 }) });
      b.screw({ pos: [x, Yi, zs], dir: [0, -1, 0], ...T5('rear ledge–worktop bearer', { receive: 200, insertion: 50 }) });
    }
    for (const [dy, dx] of [[125, -8], [180, 8]]) b.screw({ pos: [x + dx, yi + dy, z], dir: [0, 0, 1], through: 70, receive: 34, insertion: 20, type: 'structuralScrew5', label: 'bearer–worktop board (from below)' });
  }
  const m = Math.ceil((2 * Xi - S) / 600);
  for (let i = 0; i <= m; i++) for (const [dx, dz] of [[14, 12], [31, 46]]) b.screw({ pos: [-Xi + (i * (2 * Xi - S)) / m + dx, y1, z + dz], dir: [0, 1, 0], ...T5('rear ledge–wall stud (from the front)', { receive: WALL, insertion: 50 }) });
  b.block({ name: 'Worktop board', section: '34x145', groups: ['deckingBoards'], min: [-Xi + 3, yi + 100, zu], max: [Xi - 3, Yi - 3, H], visible: 'upper', remark: 'planed smooth, edges rounded' });
  const n = Math.ceil((2 * Xi - 240) / 400);
  for (let i = 0; i <= n; i++) for (const d of [12, 32]) b.screw({ pos: [-Xi + 120 + (i * (2 * Xi - 240)) / n + d, y1 + d, z], dir: [0, 0, 1], through: 70, receive: 34, insertion: 20, type: 'structuralScrew5', label: 'rear ledge–worktop board (from below)' });
  b.end();
}

/** Low rail at the front between the posts; the face stiles of the kitchen stand on it. */
export function frontRail(b, h) {
  const { k, xc, Xi } = h, { yi } = k;
  b.block({ name: 'Front bottom rail', section: '45x70', ...FRAME, min: [-Xi, -yi - S, LOW], max: [Xi, -yi, LOW + 70], visible: 'front' });
  for (const x of k.posts) for (const [dx, z] of [[14, 20], [31, 50]]) b.screw({ pos: [x + dx - xc, -yi + 70, LOW + z], dir: [0, -1, 0], through: 70, receive: S, insertion: 30, type: 'structuralScrew5', label: 'post–front bottom rail (from inside)' });
}

/** Point loads in the middle that give the moment of the spread load (beam) or a little more (rafter). */
export function shellStrength(b, h) {
  const P = 0.5 * h.line * h.field, sp = h.xs[1] - h.xs[0], D = h.Yo - h.yf - S;
  b.bending({ name: 'Front beam (snow)', L: h.field, t: h.hb - 5, w: S, P, grade: 'C24', duration: 'medium', consequence: 'high' });
  b.bending({ name: 'Roof rafter (snow)', L: D, t: HR, w: S, P: 0.625 * h.q * sp * D, duration: 'medium', consequence: 'high' });
}
