// The heavy part: rolled beam, wedge, cylinder mount and sled with the pusher.
import { roundShape } from '../../../blocks/roundShape.js';
import { AXIS, LUG, SLED, WEDGE } from './sizes.js';

const RED = '#9c3b2e', BRIGHT = '#b9bcc0', GREY = '#8d9095';

/** Plate in the plane across y, from y to y + t: shapes in [x, z]; the first counts as the part. */
function upright(b, name, section, y, shapes, length, remark) {
  /** @type {any} */ let head;
  for (const s of shapes) {
    const d = b.part({ name, section, poly: s.map(([x, z]) => [x, y, z]), n: [0, 1, 0], as: [1, 0, 0], length, ...(head ? {} : { remark }) });
    if (head) d.continuationFrom = head; else head = d;
  }
}

/** Plate standing on its edge, drawn from above: outline in [x, y] between z0 and z1. */
function standing(b, name, section, poly, [z0, z1], length, remark) {
  b.part({ name, section, rolled: { t: z1 - z0, w: 20 }, poly: poly.map((q) => [...q, z0]), n: [0, 0, 1], as: [1, 0, 0], length, ...(remark ? { remark } : {}) });
}

/** HEB beam as its three plates: one piece to order. */
function beam(b, s) {
  const lay = (w, t, z) => b.part({ name: 'Beam', section: s.beam, rolled: { t, w }, poly: [[s.x0, -w / 2, z], [s.x1, -w / 2, z], [s.x1, w / 2, z], [s.x0, w / 2, z]], n: [0, 0, 1], as: [1, 0, 0], length: s.x1 - s.x0 });
  const top = lay(s.bf, s.tf, s.zt - s.tf);
  for (const d of [lay(s.tw, s.h - 2 * s.tf, s.zb + s.tf), lay(s.bf, s.tf, s.zb)]) d.continuationFrom = top;
}

/** Plates between the flanges beside the web: they bring the pull of a plate on top into the web. */
function stiffeners(b, s, xs) {
  const z0 = s.zb + s.tf, z1 = s.zt - s.tf, t = 10, w = (s.bf - s.tw) / 2 - 1;
  for (const x of xs) for (const e of [-1, 1]) {
    const y0 = (e * s.tw) / 2, y1 = y0 + e * w, poly = [[x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1]];
    b.part({ name: 'Stiffener', section: '10x80', poly, n: [1, 0, 0], as: [0, 0, 1], length: z1 - z0, remark: 'cut both corners at the web 15 mm at 45°: the beam is rounded there' });
    for (const f of [x, x + t]) b.weld({ points: [[f, y0 + e * 15, z1], [f, y1, z1]], a: 5, label: 'stiffener–flange' });
    for (const f of [x, x + t]) {
      b.weld({ points: [[f, y0, z0 + 15], [f, y0, z1 - 15]], a: 4, label: 'stiffener–web' });
      b.weld({ points: [[f, y0 + e * 15, z0], [f, y1, z0]], a: 4, label: 'stiffener–flange' });
    }
  }
}

function wedge(b, s) {
  const { length: l, t, h } = WEDGE, x = s.xw, z = s.zt, H = t / 2, W = 50, g = 40;
  standing(b, 'Wedge', '20x220', [[x, 0], [x + 50, -H], [x + l, -H], [x + l, H], [x + 50, H]], [z, z + h], l, 'grind the front 50 mm from both sides to an edge; no razor edge');
  b.weld({ points: [[x + 50, -H, z], [x + l, -H, z], [x + l, H, z], [x + 50, H, z]], a: 6, label: 'wedge–beam' });
  for (const e of [-1, 1]) b.weld({ points: [[x + 2, 0, z], [x + 50, e * H, z]], a: 6, label: 'wedge–beam' });
  for (const e of [-1, 1]) {
    const Z = /** @type {[number, number]} */ ([z + g, z + g + 170]), run = 150, rise = W - H, back = 10 * Math.hypot(1, run / rise);
    standing(b, 'Spreader', '10x170', [[x + 55, e * H], [x + 55 + run, e * W], [x + 55 + run, e * (W - 10 * Math.hypot(1, rise / run))], [x + 55 + back, e * H]], Z, Math.hypot(run, rise), 'bevel the front edge until it lies against the wedge');
    standing(b, 'Spreader rib', '10x170', [[x + 55 + run, e * H], [x + 65 + run, e * H], [x + 65 + run, e * W], [x + 55 + run, e * W]], Z, W - H);
    for (const [u, v, label] of /** @type {[number, number, string][]} */ ([[55, H, 'spreader–wedge'], [55 + run, W, 'spreader–rib'], [65 + run, H, 'rib–wedge']])) b.weld({ points: [[x + u, e * v, Z[0]], [x + u, e * v, Z[1]]], a: 5, label });
  }
}

function cylinderMount(b, s) {
  const z = s.zt, { x0, x1, pin, t } = LUG, h = LUG.gap / 2;
  for (const e of [-1, 1]) {
    upright(b, 'Cylinder lug', '15x160', e > 0 ? h : -h - t, [[[x0, z], [pin + 47, z], [pin + 47, z + 130], [pin + 22, z + 160], [pin - 30, z + 160], [x0, z + 110]], [[pin + 47, z], [x1, z], [x1, z + 25], [pin + 47, z + 55]]], x1 - x0,
      `hole Ø${s.pin + 0.5} at ${AXIS} mm above the beam, both plates clamped together; inner corner with a radius of 15 mm; bevel the outer lower edge 10 mm at 45°`);
    b.hole({ pos: [pin, e * (h + t), z + AXIS], dir: [0, -e, 0], d: s.pin + 0.5, L: t, label: `hole Ø${s.pin + 0.5} for the cylinder pin` });
    b.weld({ points: [[x0, e * (h + t), z], [x1, e * (h + t), z], [x1, e * h, z]], a: 8, label: 'cylinder lug–beam (bevelled, 3 runs)' });
    b.weld({ points: [[x0, e * (h + t), z], [x0, e * (h + t), z + 100]], a: 5, label: 'rear plate–lug' });
  }
  const w = h + t;
  b.part({ name: 'Rear plate', section: '15x160', poly: [[-LUG.rear, -w, z], [-LUG.rear, w, z], [-LUG.rear, w, z + 100], [-LUG.rear, -w, z + 100]], n: [1, 0, 0], as: [0, 1, 0], length: 2 * w, remark: '100 mm high; ties both lugs together' });
  b.weld({ points: [[-LUG.rear, -w, z], [-LUG.rear, w, z]], a: 8, label: 'rear plate–beam' });
}

/** Sled on the top flange with keepers under it; the keepers are bolted, so it goes on after painting. */
function sled(b, s) {
  const z = s.zt, a = s.xf - SLED.length, c = s.xf, t = SLED.t, hw = s.bf / 2 + 2 + SLED.wide, ys = s.bf / 2 + 2, h = LUG.gap / 2, zs = z + t, xb = c - SLED.pusher;
  b.begin('Sled with the pusher', 'pusher and two ears on the sled plate; the two keeper rails are bolted under it');
  b.part({ name: 'Sled plate', section: '12x200', poly: [[a, -hw, z], [c, -hw, z], [c, hw, z], [a, hw, z]], n: [0, 0, 1], as: [0, 1, 0], length: 2 * hw });
  b.part({ name: 'Pusher', section: '20x200', poly: [[xb, -80, zs], [xb, 80, zs], [xb, 80, zs + 200], [xb, -80, zs + 200]], n: [1, 0, 0], as: [0, 1, 0], length: 160, remark: 'weld a few beads across the front so the log does not slip' });
  b.weld({ points: [[xb, -80, zs], [xb, 80, zs]], a: 6, label: 'pusher–sled' });
  for (const e of [-1, 1]) {
    upright(b, 'Pusher ear', '15x160', e > 0 ? h : -h - LUG.t, [[[xb, zs], [xb, zs + 155], [xb - 70, zs + 155], [xb - 102, zs]]], 102, `hole Ø${s.pin + 0.5} at ${AXIS - t} mm above the sled and ${SLED.ear} mm behind the pusher`);
    b.hole({ pos: [xb - SLED.ear, e * (h + LUG.t), z + AXIS], dir: [0, -e, 0], d: s.pin + 0.5, L: LUG.t, label: `hole Ø${s.pin + 0.5} for the cylinder pin` });
    b.weld({ points: [[xb - 102, e * (h + LUG.t), zs], [xb, e * (h + LUG.t), zs], [xb, e * (h + LUG.t), zs + 155]], a: 6, label: 'ear–pusher and sled' });
  }
  for (const e of [-1, 1]) {
    const y0 = e * ys, y1 = e * hw, yi = e * (hw - 50), low = z - SLED.bar, ym = (y0 + y1) / 2;
    b.block({ name: 'Side bar', section: '16x25', min: [a, Math.min(y0, y1), low], max: [c, Math.max(y0, y1), z] });
    b.block({ name: 'Keeper', section: '10x50', min: [a, Math.min(yi, y1), low - SLED.keeper], max: [c, Math.max(yi, y1), low] });
    b.weld({ points: [[a, y1, low], [c, y1, low]], a: 4, label: 'side bar–keeper' });
    for (const x of [a + 30, c - 100, c - 30]) {
      b.hole({ pos: [x, ym, zs], dir: [0, 0, -1], d: 13, L: SLED.t + SLED.bar + SLED.keeper, label: 'hole Ø13 for the sled bolt' });
      b.hardware({ id: 'sledBolt', pos: [x, ym, zs], n: [0, 0, 1], as: [1, 0, 0], size: [20, 20, 8], label: 'bolt M12 × 55', explanation: 'sled plate, side bar and keeper' });
    }
  }
  b.end();
}

function cylinder(b, s) {
  const z = s.zt + AXIS, r = s.bore / 2 + 7.5, p1 = LUG.pin, p2 = s.xf - SLED.pusher - SLED.ear;
  roundShape(b, 'Cylinder (bought)', [p1 + 55, 0, z], 0, r, s.S + 115, RED, { kg: s.bore === 70 ? 16 : 23 });
  roundShape(b, 'Cylinder rod', [p1 + 170 + s.S, 0, z], 0, s.rod / 2, p2 - p1 - 205 - s.S, BRIGHT);
  for (const x of [p1, p2]) {
    roundShape(b, 'Cylinder eye', [x, -16, z], 1, 32, 32, RED);
    roundShape(b, 'Pin (bought)', [x, -40, z], 1, s.pin / 2, 80, GREY);
  }
  roundShape(b, 'Cylinder eye', [p1 + 25, 0, z], 0, 16, 32, RED);
  b.article(s.cylinder, 1, `stroke ${s.S} mm; measure its closed length before you weld on the lugs (drawn: ${p2 - p1} mm between the pins)`);
  b.article(s.pinId, 2, 'one at each end of the cylinder');
}

export function splittingBeam(k) {
  const { b, s } = k;
  b.begin('Beam with wedge and cylinder mount', 'all welds that carry the splitting force; do not grind them');
  beam(b, s);
  stiffeners(b, s, [LUG.pin + 30, LUG.x1 - 12, s.xw + 55]);
  wedge(b, s);
  cylinderMount(b, s);
  b.end();
  sled(b, s);
  cylinder(b, s);
}
