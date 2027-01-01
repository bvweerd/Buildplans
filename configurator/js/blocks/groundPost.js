// Posts set in the ground (fence, gates): a post base on top of a footing cannot carry the wind on a fence or the pull of a
// gate leaf. Also the wind on a fence and the stop lath of a gate.
import { parseSize } from '../core/catalogue.js';
import { WIND_QP } from './parameters.js';

/** Wind on a fence: reference period 15 years (EN 1991-1-4 (4.2), as in blocks/parameters.js) – a fence can be replaced. */
const PERIOD = 0.86;
/** Force coefficient: closed screen 1.2 (EN 1991-1-4 7.4.1, away from the free end), open screen 1.6 × closedness. */
const shape = (closed) => (closed >= 0.8 ? 1.2 : 1.6 * closed);
/** Wind on the screen in N/mm². */
export const windLoad = (wind, closed) => WIND_QP[wind] * PERIOD * shape(closed) * 1e-3;

/** Depth of a post in the ground: about 0.42 × the height above it, at least 700 mm. */
export const digIn = (H) => Math.max(700, Math.ceil((0.42 * H) / 50) * 50);

/**
 * Post in the ground with its footing; z = 0 is the ground. x: centre, y0: front. r: radius of the footing;
 * gravel: packed crushed stone round the post instead of concrete (posts that only stand in line).
 */
export function groundPost(b, { x, y0, top, dg, name, chamfer = undefined, remark, size = '95x95', r = 125, gravel = false }) {
  const w = parseSize(size).w;
  const d = b.block({ name, section: size, groups: ['pressureTreated'], min: [x - w / 2, y0, -dg], max: [x + w / 2, y0 + w, top], chamfer, remark });
  footing(b, { x, y: y0 + w / 2, dg, r, gravel });
  return d;
}

/**
 * Bags of concrete for n posts that stand in the ground without a form tube: what the hole of `footing` takes, less the post in it.
 * size: section of the post, its outside for a tube.
 */
export function postConcrete(b, n, { dg, r = 125, size = '95x95' }) {
  const [t, w] = size.split('x').map(Number), m3 = ((Math.PI * r * r - t * w) * (dg - 40)) / 1e9;
  b.article('concreteBag', Math.ceil(n * m3 * 87 - 0.05), `one hole Ø${2 * r} per post, ${dg} mm deep on 100 mm of gravel; no form tube`);
}

/** The footing itself (shown only): round, from dg below the ground to 40 mm below it. */
export function footing(b, { x, y, dg, r = 125, gravel = false }) {
  const poly = Array.from({ length: 16 }, (_, i) => [x + r * Math.cos((i * Math.PI) / 8), y + r * Math.sin((i * Math.PI) / 8), -dg]);
  b.cladding({ name: gravel ? 'Packed crushed stone' : 'Concrete footing', poly, n: [0, 0, 1], as: [1, 0, 0], t: dg - 40, colour: gravel ? '#a39c8e' : '#b9b6ae', seeThrough: 0.5 });
}

/** Stop lath on a gate post behind the leaf: x = face of the post, s = direction into the opening, y0 = back of the leaf. */
export function stopLath(b, { x, s, y0, z0, z1 }) {
  b.block({ name: 'Stop lath', section: '28x45', min: [Math.min(x, x + s * 45), y0, z0], max: [Math.max(x, x + s * 45), y0 + 28, z1], remark: 'the leaf closes against it' });
  const n = Math.ceil((z1 - z0 - 200) / 400) + 1;
  for (let i = 0; i < n; i++) b.screw({ pos: [x + s * 45, y0 + 14, z0 + 100 + (i * (z1 - z0 - 200)) / (n - 1)], dir: [-s, 0, 0], through: 45, receive: 95, insertion: 45, type: 'structuralScrew5', label: 'stop lath–gate post' });
}

