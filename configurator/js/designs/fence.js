// Fence / privacy screen and garden gate: posts 95 × 95 set in concrete footings in the ground (a post base on top of a footing
// cannot carry the wind). The design picks the distance between the posts from height, wind and closedness of the screen.
import { axes } from '../blocks/basis.js';
import { fits } from '../blocks/beam.js';
import { framedDoor } from '../blocks/door.js';
import { finishParameter, fixMatParameter, number, sizeChoice, WIND_QP, windParameter } from '../blocks/parameters.js';
import { parseSize } from '../core/catalogue.js';
import { bendingStrength, GAMMA_D } from '../core/strength.js';

const PW = 95, RT = 45, RW = 95, CLEAR = 50;
const MATERIAL = ['pressureTreated', 'deckingBoards'];
/** Wind on a fence: reference period 15 years (EN 1991-1-4 (4.2), as in blocks/parameters.js) – a fence can be replaced. */
const PERIOD = 0.86;
/** Force coefficient: closed screen 1.2 (EN 1991-1-4 7.4.1, away from the free end), open screen 1.6 × closedness. */
const shape = (closed) => (closed >= 0.8 ? 1.2 : 1.6 * closed);
/** Wind on the screen in N/mm². */
const windLoad = (wind, closed) => WIND_QP[wind] * PERIOD * shape(closed) * 1e-3;

/** Depth of a post in the ground: about 0.42 × the height above it, at least 700 mm. */
const digIn = (H) => Math.max(700, Math.ceil((0.42 * H) / 50) * 50);

/** Post in the ground with its footing; z = 0 is the ground. */
function groundPost(b, { x, y0, top, dg, name, chamfer = undefined, remark }) {
  const d = b.block({ name, section: '95x95', groups: ['pressureTreated'], min: [x - PW / 2, y0, -dg], max: [x + PW / 2, y0 + PW, top], chamfer, remark });
  const poly = Array.from({ length: 16 }, (_, i) => [x + 125 * Math.cos((i * Math.PI) / 8), y0 + PW / 2 + 125 * Math.sin((i * Math.PI) / 8), -dg]);
  b.cladding({ name: 'Concrete footing', poly, n: [0, 0, 1], as: [1, 0, 0], t: dg - 40, colour: '#b9b6ae', seeThrough: 0.5 });
  return d;
}

/** Permit rule: PBL chapter 9 section 19, as amended by Lag (2025:974); Boverket, read 2026-12-26. */
function fencePermit(b, H, open) {
  if (H > 1800) b.message('warning', 'Sweden, inside a detailed plan (detaljplan): a closed fence (plank) higher than 1.8 m needs a building permit (bygglov).', 'permit.required');
  b.message('info', `Permit in Sweden: a closed fence (plank) up to 1.8 m within 3.6 m of a building, or up to 1.2 m elsewhere, needs no building permit (bygglov); closer than 4.5 m to the boundary only with the neighbours' written consent. ${open ? 'An open, low fence (staket) needs no permit. ' : ''}Many municipalities ask for free sight (at most 0.8 m high) beside a drive or street corner.`, 'permit.info');
}

/** Boards of width w over a … c with equal gaps of about `gap`: [left sides, real gap]. */
function evenly(a, c, w, gap) {
  const n = Math.max(2, Math.round((c - a + gap) / (w + gap))), g = (c - a - n * w) / (n - 1);
  return { xs: Array.from({ length: n }, (_, i) => a + i * (w + g)), g };
}

/** Upright boards on rails: picket fence or closed screen with boards on both sides. */
function uprightBoards(b, { p, X, top, xp, closed }) {
  const { t, w } = parseSize(p.board), rows = top <= 1300 ? 2 : 3, picket = p.style === 'picket';
  const z0 = CLEAR + 130, z1 = closed ? top - RW : top - 130 - RW;
  const zr = Array.from({ length: rows }, (_, i) => z0 + (i * (z1 - z0)) / (rows - 1));
  // rails on the front of the posts, joints on a post
  const pieces = [];
  for (let i = 0; i < xp.length - 1;) { let j = i + 1; while (j + 1 < xp.length && xp[j + 1] - xp[i] + PW <= 5300) j++; pieces.push([i, j]); i = j; }
  for (const z of zr) for (const [i, j] of pieces) {
    const a = i === 0 ? -X : xp[i], c = j === xp.length - 1 ? X : xp[j];
    b.block({ name: 'Rail', section: '45x95', min: [a, -RT, z], max: [c, 0, z + RW], remark: pieces.length > 1 ? 'joints on the middle of a post' : undefined });
    for (let k = i; k <= j; k++) {
      const u = k === i && i > 0 ? [24, 24] : k === j && j < xp.length - 1 ? [-24, -24] : [-24, 24];
      for (const [m, dz] of [22, RW - 22].entries()) b.screw({ pos: [xp[k] + u[m], -RT, z + dz], dir: [0, 1, 0], through: RT, receive: PW, insertion: 55, type: 'structuralScrew5', label: 'rail–post' });
    }
  }
  // the same whole number of boards in every bay, one on the middle of each post: no gap ever falls half on a post
  const bay = xp[1] - xp[0], m = Math.max(1, Math.round(bay / (w + (picket ? 45 : w - 36)))), pitch = bay / m, g = pitch - w;
  const xs = Array.from({ length: m * (xp.length - 1) + 1 }, (_, i) => Math.min(X - w, Math.max(-X, xp[0] + i * pitch - w / 2)));
  const seams = pieces.slice(1).map(([i]) => xp[i]);
  const pin = (x, bw, y, d) => {
    // over a joint in the rails: two screws in each rail end, one above the other
    const q = seams.find((v) => v > x + 5 && v < x + bw - 5);
    if (q !== undefined) {
      for (const z of zr) for (const [a, c] of [[x, q], [q, x + bw]]) if (c - a > 14) for (const dz of [-18, 18]) b.screw({ pos: [(a + c) / 2, y, z + RW / 2 + dz], dir: [0, d, 0], through: t, receive: RT, insertion: 27, type: 'deckScrew', label: 'board–rail' });
      return;
    }
    for (const z of zr) for (const s of bw >= 45 ? [-1, 1] : [0]) b.screw({ pos: [x + bw / 2 + s * bw / 4, y, z + RW / 2 + s * 8], dir: [0, d, 0], through: t, receive: RT, insertion: 27, type: 'deckScrew', label: 'board–rail' });
  };
  for (const x of xs) {
    b.block({ name: picket ? 'Picket' : 'Front board', section: p.board, min: [x, -RT - t, CLEAR], max: [x + w, -RT, top], chamfer: picket ? { direction: [0, 0, 1], size: w / 2 - 2 } : undefined, remark: picket ? 'top sawn to a point, so water runs off' : undefined });
    pin(x, w, -RT - t, 1);
  }
  if (closed) for (const x of xs.slice(0, -1)) {
    // rear boards behind the gaps, about 18 mm past the front boards on both sides; beside a post ripped to fit against it
    let a = x + w + g / 2 - w / 2, c = a + w;
    for (const q of xp) { if (a < q + 48 && a > q - 48) a = q + 48; if (c > q - 48 && c < q + 48) c = q - 48; }
    if (c - a < 25) continue;
    b.block({ name: 'Rear board', section: p.board, min: [a, 0, CLEAR], max: [c, t, top], rip: c - a < w - 0.001 ? c - a : undefined, ripCuts: 1 });
    pin(a, c - a, t, -1);
  }
  if (closed) {
    // capping rail over rail and boards, screwed from below through the top rail
    b.block({ name: 'Capping rail', section: '45x95', min: [-X, -RT / 2 - RW / 2, top], max: [Math.min(X, -X + 5300), -RT / 2 + RW / 2, top + 45], visible: 'upper', remark: 'plane the top with a slight fall, groove the underside (drip)' });
    if (2 * X > 5300) b.block({ name: 'Capping rail', section: '45x95', min: [-X + 5300, -RT / 2 - RW / 2, top], max: [X, -RT / 2 + RW / 2, top + 45], visible: 'upper' });
    const n = Math.ceil((2 * X - 120) / 600) + 1;
    for (let i = 0; i < n; i++) {
      let x = -X + 60 + (i * (2 * X - 120)) / (n - 1);
      if (Math.abs(x - (-X + 5300)) < 25) x += 30;
      for (const d of [-9, 9]) b.screw({ pos: [x + 2 * d, -RT / 2, top - RW], dir: [0, 0, 1], through: RW, receive: 45, insertion: 25, type: 'structuralScrew5', label: 'top rail–capping rail (from below)' });
    }
  }
  return { gap: g, rows };
}

/** Horizontal slats on the front of the posts, joints on a post under a cover lath, wide capping board over the posts. */
function levelSlats(b, { p, X, top, xp }) {
  const { t, w } = parseSize(p.board);
  const { xs: zs, g } = evenly(CLEAR, top, w, 15);
  const maxBays = Math.max(1, Math.floor((5300 - PW) / (xp[1] - xp[0])));
  for (const z of zs) for (let i = 0; i < xp.length - 1; i += maxBays) {
    const j = Math.min(i + maxBays, xp.length - 1), a = i === 0 ? -X : xp[i] + 1, c = j === xp.length - 1 ? X : xp[j] - 1;
    b.block({ name: 'Slat', section: p.board, min: [a, -t, z], max: [c, 0, z + w] });
    for (let k = i; k <= j; k++) {
      const x = xp[k] + (k === i && i > 0 ? 24 : k === j && j < xp.length - 1 ? -24 : 0);
      for (const s of [-1, 1]) b.screw({ pos: [x, -t, z + w / 2 + (s * w) / 4], dir: [0, 1, 0], through: t, receive: PW, insertion: 40, type: 'deckScrew', label: 'slat–post' });
    }
  }
  // cover laths hide the screws and the joints
  for (const x of xp) {
    b.block({ name: 'Cover lath', section: '28x70', min: [x - 35, -t - 28, CLEAR], max: [x + 35, -t, top] });
    const n = Math.ceil((top - 200) / 450) + 1;
    for (let i = 0; i < n; i++) {
      const row = Math.round((i * (zs.length - 1)) / (n - 1));
      for (const s of [-1, 1]) b.screw({ pos: [x + s * 10, -t - 28, zs[row] + w / 2 + s * 6], dir: [0, 1, 0], through: 28 + t, receive: PW, insertion: 30, type: 'structuralScrew5', label: 'cover lath–post' });
    }
  }
  const yc = (-t - 28 + PW) / 2;
  for (let i = 0; i < xp.length - 1; i += maxBays) {
    const j = Math.min(i + maxBays, xp.length - 1), a = i === 0 ? -X : xp[i], c = j === xp.length - 1 ? X : xp[j];
    b.block({ name: 'Capping rail', section: '45x170', min: [a, yc - 85, top], max: [c, yc + 85, top + 45], remark: 'plane the top with a slight fall, groove the underside (drip)' });
    for (let k = i; k <= j; k++) { const x = xp[k] + (k === i && i > 0 ? 24 : k === j && j < xp.length - 1 ? -24 : 0); for (const y of [25, 70]) b.screw({ pos: [x, y, top + 45], dir: [0, 0, -1], through: 45, receive: 300, insertion: 75, type: 'structuralScrew6', label: 'capping rail–post' }); }
  }
  return { gap: g, rows: 0 };
}

const STYLES = [{ value: 'closed', label: 'closed: boards on both sides (privacy, wind passes)' }, { value: 'level', label: 'horizontal slats with a small gap' }, { value: 'picket', label: 'open picket fence' }];

export const fence = {
  id: 'fence', name: 'Fence / privacy screen', sv: 'Plank / staket', category: 'Garden & patio', outside: true,
  description: 'Fence in three styles: closed screen with boards on both sides, horizontal slats or an open picket fence. Posts in concrete; the distance between them follows from height and wind.',
  parameters: [
    number('length', 'Length', 1000, 10000, 3900, { step: 50 }),
    number('height', 'Height', 700, 2000, 1800),
    { id: 'style', label: 'Style', group: 'Layout', type: 'choice', defaultValue: 'closed', options: STYLES },
    sizeChoice('board', 'Boards', '22x95', ['22x95', '28x70', '28x120']),
    windParameter({ sheltered: true }),
    fixMatParameter('hotDipGalvanised'), finishParameter('none'),
  ],
  groups: () => MATERIAL,
  build(p, b) {
    const X = p.length / 2, H = p.height, picket = p.style === 'picket', level = p.style === 'level', top = picket ? H : H - 45, { w } = parseSize(p.board);
    const share = picket ? w / (w + 45) : 1, q = windLoad(p.wind, share);
    // bay from the bending of the posts: M = q · s · H²/2
    const fmd = bendingStrength({ t: PW, w: PW, duration: 'instantaneous', serviceClass: 3, outdoor: true });
    const most = (fmd * PW ** 3) / 6 / (1.5 * GAMMA_D.low * q * (H * H) / 2), max = Math.min(1800, 0.98 * most);
    // the slats or rails must carry the wind over the bay as well
    const wood = (t, h) => ({ grade: 'C14', fmd: bendingStrength({ t, w: h, duration: 'instantaneous', serviceClass: 3, outdoor: true }) });
    const crosswise = (s) => (level ? fits(parseSize(p.board).t, w, s, q * (w + 15), 1.5, wood(parseSize(p.board).t, w)) : fits(RT, RW, s, (q * H * 1.1) / (top <= 1300 ? 2 : 3), 1.5, wood(RT, RW)));
    let n = Math.max(1, Math.ceil((p.length - PW) / max - 1e-6));
    while (!crosswise((p.length - PW) / n)) n++;
    const bay = (p.length - PW) / n, dg = digIn(H);
    const xp = Array.from({ length: n + 1 }, (_, i) => -X + PW / 2 + i * bay);
    for (const x of xp) groundPost(b, { x, y0: 0, dg, name: 'Post', top: level ? top : picket ? H - 60 : top - 10, chamfer: level ? undefined : { direction: [0, 1, 1], size: 40 }, remark: `${dg} mm in the ground${level ? '' : '; top bevelled, so water runs off'}` });
    const r = level ? levelSlats(b, { p, X, top, xp }) : uprightBoards(b, { p, X, top, xp, closed: !picket });
    b.article('concreteFooting', xp.length, `one per post, ${dg} mm deep on 100 mm of gravel`);
    b.bending({ name: 'Post (wind on the fence)', L: H / 2, t: PW, w: PW, P: q * bay * H, kind: 'cantilever', duration: 'instantaneous' });
    if (level) b.bending({ name: 'Slat (wind)', L: bay, t: parseSize(p.board).t, w, P: 0.625 * q * (w + r.gap) * bay, duration: 'instantaneous' });
    else b.bending({ name: 'Rail (wind)', L: bay, t: RT, w: RW, P: (0.625 * q * bay * H * 1.1) / r.rows, duration: 'instantaneous' });
    b.infoLine('Outside dimension', `${p.length} × ${H} mm`);
    b.infoLine('Posts', `${xp.length} pieces, c/c ${Math.round(bay)} mm, ${dg} mm in the ground`);
    b.infoLine('Wind', `${(q * 1000).toFixed(2)} kN/m² on the fence: the posts carry this up to ${Math.round(most)} mm apart`);
    b.infoLine('Gap between the boards', `${r.gap.toFixed(0)} mm`);
    b.message('info', 'Frost can lift short footings in clay or silt: there, go below the frost line (Värmland ± 1 m). The boards stay 50 mm clear of the ground. On a slope, step the bays.');
    fencePermit(b, H, picket);
    b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
    b.size('front', [-X, 0, 0], [-X, 0, H], 'v', 'left', 0);
    b.size('front', [X, 0, -dg], [X, 0, 0], 'v', 'right', 0);
    b.size('front', [xp[0], 0, H], [xp[1], 0, H], 'h', 'upper', 0);
    b.step(`Stretch a line and dig the post holes, ${dg + 100} mm deep, with 100 mm of gravel at the bottom. Set the end posts plumb in concrete, the others in line between them; let the concrete harden for two days.`);
    if (level) {
      b.step('Screw the slats to the posts from the bottom upwards with a spacer, joints on the middle of a post.');
      b.step('Screw the cover laths over the slat ends and joints, saw the posts to one height and screw the capping rail on top.');
    } else {
      b.step('Screw the rails level to the front of the posts, joints on the middle of a post.');
      b.step(picket ? 'Saw the points on the pickets and screw them to the rails with a spacer, from the middle to both ends.' : 'Screw the front boards to the rails with a spacer, then the rear boards behind the gaps.');
      if (!picket) b.step('Screw the capping rail from below through the top rail.');
    }
  },
};

export const gardenGate = {
  id: 'gardenGate', name: 'Garden gate (single or double)', sv: 'Trädgårdsgrind', category: 'Garden & patio', outside: true,
  description: 'Framed gate with braces between two posts in concrete, with one or two leaves, T-hinges and a gate latch. Closed or with gaps, to match the fence.',
  parameters: [
    number('width', 'Clear width between the posts', 800, 3400, 1000),
    number('height', 'Height', 900, 1800, 1200),
    { id: 'leaves', label: 'Leaves', group: 'Layout', type: 'choice', defaultValue: 'single', options: [{ value: 'single', label: 'single' }, { value: 'double', label: 'double' }] },
    { id: 'style', label: 'Style', group: 'Layout', type: 'choice', defaultValue: 'picket', options: [{ value: 'picket', label: 'open, with gaps' }, { value: 'closed', label: 'closed' }] },
    { id: 'hingeSide', label: 'Hinges', group: 'Layout', type: 'choice', defaultValue: 'left', options: [{ value: 'left', label: 'left' }, { value: 'right', label: 'right' }], isVisible: (p) => p.leaves === 'single' && p.width <= 1300 },
    sizeChoice('board', 'Boards', '22x95', ['22x95', '28x120']),
    fixMatParameter('hotDipGalvanised'), finishParameter('none'),
  ],
  groups: () => MATERIAL,
  build(p, b) {
    const X = p.width / 2, H = p.height, { t, w } = parseSize(p.board), dg = digIn(H) + 100;
    let two = p.leaves === 'double';
    if (!two && p.width > 1300) { two = true; b.adjusted(`One leaf of ${p.width} mm hangs too heavily on its post (at most 1300 mm): made as a double gate.`); }
    if (two && p.width < 1000) { two = false; b.adjusted(`Two leaves in ${p.width} mm are too narrow: made as a single gate.`); }
    const z0 = 60, z1 = H - 40, yv = 0, A = axes(b), yF = -2 * t, gapH = 8, gapL = two ? 8 : 10;
    // posts flush with the frame at the front, so the T-hinges lie flat
    for (const s of [-1, 1]) {
      b.newUnit();
      groundPost(b, { x: s * (X + PW / 2), y0: yF, dg, top: H, name: 'Gate post', chamfer: { direction: [0, 1, 1], size: 30 }, remark: `${dg} mm in the ground; top bevelled, so water runs off` });
    }
    const lw = (p.width - gapH * (two ? 2 : 1) - gapL) / (two ? 2 : 1);
    const leaves = two ? [[-X + gapH, true], [X - gapH - lw, false]] : [p.hingeSide === 'left' ? [-X + gapH, true] : [X - gapH - lw, false]];
    let mass = 0;
    for (const [xa, left] of /** @type {[number, boolean][]} */ (leaves)) {
      const xb = xa + lw, lock = left ? xb : xa, d = left ? -1 : 1, active = !two || left;
      b.newUnit();
      b.begin(two ? `Gate leaf (door, ${active ? 'with the latch' : 'with the drop bolt'})` : 'Gate leaf (door)', 'frame with braces, boards screwed from behind');
      const pl = evenly(xa, xb, w, p.style === 'closed' ? 6 : 45);
      const boards = p.style === 'closed' && pl.g < 3 ? closedBoards(xa, xb, w) : pl.xs.map((x) => [x, x + w]);
      const { zK, ks } = framedDoor(A, { u0: xa, u1: xb, z0, z1, v: yv, size: p.board, boards, boardName: 'Gate board', casing: 'outside', ks: w, hingeLeft: left, hingeExplanation: 'on the rails, with a carriage bolt M8 through leaf, rail and board' });
      mass = boards.length * w * (z1 - z0) * t * 0.48e-6 + 2.6 * (z1 - z0 + lw) * w * t * 0.48e-6;
      if (active) {
        b.hardware({ id: 'gateLatch', pos: [lock + d * 20, yF, zK.at(-1) + ks / 2], n: [0, -1, 0], as: [1, 0, 0], size: [120, 40, 5], label: 'gate latch (handle)', explanation: two ? 'keeper on the other leaf' : 'keeper on the post' });
      } else {
        b.hardware({ id: 'towerBolt', pos: [lock + d * w / 2, yF, z0 + 160], n: [0, -1, 0], as: [0, 0, 1], size: [200, 35, 4], label: 'drop bolt (gate leaf)', explanation: 'into a tube in a small footing in the middle of the opening' });
        // stop lath behind the seam, on the fixed leaf
        b.block({ name: 'Stop lath', section: '28x70', min: [lock - gapL - 25, yv, z0], max: [lock + 45 - gapL, yv + 28, z1] });
        const inner = lock + 22;
        const n = Math.ceil((z1 - z0 - 200) / 400) + 1;
        for (let i = 0; i < n; i++) b.screw({ pos: [inner, yv + 28, z0 + 100 + (i * (z1 - z0 - 200)) / (n - 1)], dir: [0, -1, 0], through: 28, receive: 2 * t, insertion: 2 * t - 8, type: 'structuralScrew5', label: 'stop lath–gate leaf' });
      }
      b.end();
      // hinge leaves on the post: carriage bolts right through
      const xp = left ? -X - 36 : X + 36;
      for (const z of zK) for (const dz of [-25, 25]) b.hole({ pos: [xp, yF, z + ks / 2 + dz], dir: [0, 1, 0], d: 9, L: PW, label: 'carriage bolt M8 × 110 through the hinge and the post' });
    }
    if (!two) stopLath(b, { x: p.hingeSide === 'left' ? X : -X, s: p.hingeSide === 'left' ? -1 : 1, y0: yv + 2, z0, z1 });
    const arm = lw * 1.5 * 400 + mass * 9.81 * lw * 0.5;
    b.bending({ name: 'Gate post (leaf with a load of 40 kg at its end)', L: H, t: PW, w: PW, P: arm / 1.5 / H, kind: 'cantilever', duration: 'short' });
    b.article('concreteFooting', 2, `one per gate post, ${dg} mm deep on 100 mm of gravel`);
    b.infoLine('Leaf', `${two ? '2 × ' : ''}${Math.round(lw)} × ${z1 - z0} mm, approx. ${Math.round(mass)} kg`);
    b.infoLine('Outside dimension', `${p.width + 2 * PW} × ${H} mm`);
    b.message('info', 'The gate opens towards the hinge side (outwards). Gate posts carry more than fence posts: set them deeper, let the concrete harden for a week before the leaf hangs on them, and keep 60 mm clear of the ground for snow. On a drive the gate may not open over the road.');
    fencePermit(b, H, p.style === 'picket');
    b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
    b.size('front', [-X - PW, 0, 0], [-X - PW, 0, H], 'v', 'left', 0);
    b.size('front', [X + PW, 0, -dg], [X + PW, 0, 0], 'v', 'right', 0);
    b.step(`Dig both holes ${dg + 100} mm deep, put 100 mm of gravel at the bottom and set the posts plumb and parallel in concrete, with a lath of exactly ${p.width} mm between them at the top and bottom.`);
    b.step('Lay the frame of the leaf flat and square, screw the boards from behind to stiles, rails and braces. The brace runs from the bottom at the hinge side to the top at the lock side.');
    b.step('Set the leaf between the posts on blocks of 60 mm, screw the T-hinges to the rails and bolt them through the posts.');
    b.step(two ? 'Screw the stop lath behind the seam, fix the drop bolt with its tube in the ground, and the latch.' : 'Screw the stop lath to the lock post, so the closed leaf rests against it, and fix the latch.');
  },
};

/** Boards side by side with 5 mm between them over the whole leaf, all equally wide. */
function closedBoards(a, c, w) {
  const n = Math.ceil((c - a + 5) / (w + 5)), bw = (c - a - (n - 1) * 5) / n;
  return Array.from({ length: n }, (_, i) => [a + i * (bw + 5), a + i * (bw + 5) + bw]);
}

function stopLath(b, { x, s, y0, z0, z1 }) {
  b.block({ name: 'Stop lath', section: '28x45', min: [Math.min(x, x + s * 45), y0, z0], max: [Math.max(x, x + s * 45), y0 + 28, z1], remark: 'the leaf closes against it' });
  const n = Math.ceil((z1 - z0 - 200) / 400) + 1;
  for (let i = 0; i < n; i++) b.screw({ pos: [x + s * 45, y0 + 14, z0 + 100 + (i * (z1 - z0 - 200)) / (n - 1)], dir: [-s, 0, 0], through: 45, receive: PW, insertion: 45, type: 'structuralScrew5', label: 'stop lath–gate post' });
}

export const designs = [fence, gardenGate];
