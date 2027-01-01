// Radiator cover: open underneath, an air slot along the whole front under the top, slats in between, open at the back. The sizes follow
// from the radiator.
import { axes, cornerCleat, distribution, layer } from '../blocks/basis.js';
import { dowelJoint } from '../blocks/dowel.js';
import { finishParameter, number, sizeChoice } from '../blocks/parameters.js';
import { parseSize } from '../core/catalogue.js';

const POST = 45, TOP = 21, OV = 15;                         // posts 45 × 45; top 21 with 15 mm overhang
const LONG = 1400;                                          // longer: head rails 45 × 70 on edge instead of 45 × 45
const BESIDE = 50, BEFORE = 40;                             // free space beside and in front of the radiator

export default {
  id: 'radiatorCover', name: 'Radiator cover', sv: 'Elementskydd', category: 'Living room', outside: false,
  description: 'Slatted cover for a radiator with a shelf on top. Air comes in under the front and leaves through a slot along the whole width; the cover comes off the wall with a few screws.',
  parameters: [
    number('radiatorWidth', 'Radiator width (with valve)', 400, 2000, 1000),
    number('radiatorTop', 'Top of the radiator above the floor', 350, 900, 650),
    number('radiatorDepth', 'Front of the radiator from the wall', 60, 220, 110),
    number('airBelow', 'Open height below the front', 80, 200, 100, { group: 'Air' }),
    number('airAbove', 'Air slot under the top', 60, 150, 80, { group: 'Air' }),
    number('skirting', 'Skirting board thickness', 0, 30, 15, { step: 1 }),
    { id: 'valve', label: 'Side with the thermostat', group: 'Layout', type: 'choice', defaultValue: 'right', options: [{ value: 'none', label: 'No thermostat' }, { value: 'left', label: 'Left (that side stays open)' }, { value: 'right', label: 'Right (that side stays open)' }] },
    sizeChoice('slat', 'Slats', '21x43', ['15x27', '21x43', '15x69']),
    number('slatGap', 'Gap between the slats', 12, 40, 20, { group: 'Material', step: 1 }),
    finishParameter('furnitureOil'),
  ],
  groups: () => ['structural', 'planed'],
  fixMat: () => 'galvanised',
  build,
};

function build(p, b) {
  const { t: ts, w: ws } = parseSize(p.slat);
  const yW = 0, yF = -(p.radiatorDepth + BEFORE + POST);    // wall and front of the posts
  const X = p.radiatorWidth / 2 + BESIDE + POST, xi = X - POST;
  // the slot starts at most 20 mm below the top of the radiator, so the warm air leaves in one line
  const zS = p.radiatorTop - 20, HEAD = 2 * xi > LONG ? 70 : 45, zHead = zS + p.airAbove, zP = zHead + HEAD, H = zP + TOP, zb = p.airBelow;
  const yR = yW - p.skirting - POST;                        // front of the rear posts (clear of the skirting board)
  const A = axes(b), k = { p, A, HEAD, head: `45x${HEAD}`, X, xi, yW, yF, yR, zS, zHead, zP, zb, ts, ws, H };
  if (zS - zb < 2 * 69 + 40) { b.message('error', `No room for a front: only ${Math.round(zS - zb)} mm between the opening below and the air slot. Make the openings lower.`); b.abort(); return; }

  front(b, k);
  for (const s of [-1, 1]) side(b, k, s);
  top(b, k);
  finish(b, k);
}

/** Rail between two posts: 2 dowels + glue per end. along: 'x' or 'y'. */
function rail(b, A, name, size, from, to, along) {
  A.block(name, size, from, to);
  const i = along === 'x' ? 0 : 1, zs = [from[2] + 14, to[2] - 14], mid = (from[1 - i] + to[1 - i]) / 2;
  for (const s of [-1, 1]) {
    const e = s < 0 ? from[i] : to[i], P = (z) => (i === 0 ? A.p(e, mid, z) : A.p(mid, e, z));
    dowelJoint(b, { at: zs.map(P), dir: i === 0 ? [s, 0, 0] : [0, s, 0], d: 8, L: 40, into: i ? 16 : 20, seam: [P(from[2] + 2), P(to[2] - 2)], label: 'rail–post' });
  }
}

/** Upright slats in front of rails: evenly spaced over [a, c], from inside through every rail. */
export function slats(b, { at, size, a, c, gap, z0, z1, rails, screw }) {
  const full = parseSize(size).w, w = Math.min(full, c - a - 6), rip = w < full ? { rip: w, ripCuts: 1 } : {};   // narrow side: one ripped slat
  const n = Math.max(1, Math.round((c - a - gap) / (w + gap))), g = (c - a - n * w) / (n + 1);
  for (let i = 0; i < n; i++) {
    const m = a + g + i * (w + g) + w / 2;
    at(m - w / 2, m + w / 2, z0, z1, rip);
    for (const z of rails) for (const dz of [-16, 16]) screw(m, z + dz);
  }
  return { n, g };
}

/** Front: two posts, rails behind the slats, head rail above the air slot. */
function front(b, k) {
  const { p, A, head, xi, X, yF, zS, zHead, zP, zb, ts } = k;
  b.begin('Front', 'two posts with rails, slats screwed on from behind; open below and above the slats', { together: ['Front post', 'Front rail', 'Front head rail'] });
  for (const x of [-X, xi]) A.block('Front post', '45x45', [x, yF, 0], [x + POST, yF + POST, zP]);
  const yr = yF + ts, rows = [zb, zS - 69];
  for (const z of rows) rail(b, A, 'Front rail', '21x69', [-xi, yr, z], [xi, yr + 21, z + 69], 'x');
  rail(b, A, 'Front head rail', head, [-xi, yF, zHead], [xi, yF + POST, zP], 'x');
  k.front = slats(b, {
    size: p.slat, a: -xi, c: xi, gap: p.slatGap, z0: zb, z1: zS, rails: rows.map((z) => z + 34.5),
    at: (a, c, z0, z1, rip) => A.block('Slat', p.slat, [a, yF, z0], [c, yr, z1], { visible: 'front', ...rip }),
    screw: (x, z) => A.screw([x, yr + 21, z], [0, -1, 0], { through: 21, receive: ts, insertion: ts - 6, type: 'woodScrew', label: 'rail–slat (from behind)' }),
  });
  b.end();
}

/** Side: rear post, rails and slats; the side with the thermostat gets a high rail only. */
function side(b, k, s) {
  const { p, A, X, xi, yF, yR, zS, zHead, zb, ts } = k, open = p.valve === (s < 0 ? 'left' : 'right');
  const x0 = s > 0 ? xi : -X, ya = yF + POST, yc = yR;
  b.begin(open ? 'Side at the thermostat' : 'Side', open ? 'rear post and rails; stays open for the hand and for room air at the thermostat' : 'rear post, rails and slats screwed on from inside');
  A.block('Rear post', '45x45', [x0, yR, 0], [x0 + POST, yR + POST, zHead]);
  const xr = s > 0 ? X - ts - 21 : -X + ts, rows = [zb, zS - 69];
  if (yc - ya >= 60) {
    for (const z of rows) rail(b, A, 'Side rail', '21x69', [xr, ya, z], [xr + 21, yc, z + 69], 'y');
    if (!open) slats(b, {
      size: p.slat, a: ya, c: yc, gap: p.slatGap, z0: zb, z1: zS, rails: rows.map((z) => z + 34.5),
      at: (a, c, z0, z1, rip) => A.block('Side slat', p.slat, s > 0 ? [X - ts, a, z0] : [-X, a, z0], s > 0 ? [X, c, z1] : [-X + ts, c, z1], { visible: 'front', ...rip }),
      screw: (y, z) => A.screw([s > 0 ? xr : xr + 21, y, z], [s, 0, 0], { through: 21, receive: ts, insertion: ts - 6, type: 'woodScrew', label: 'rail–slat (from behind)' }),
    });
  } else for (const z of rows) rail(b, A, 'Side rail', '21x69', [xr, ya, z], [xr + 21, yc, z + 69], 'y');
  b.end();
}

/** Rear head rail on the rear posts against the wall, and the glued top on corner cleats. */
function top(b, k) {
  const { A, X, HEAD, head, yF, yW, yR, zP, zHead } = k;
  A.block('Rear head rail', head, [-X, yW - POST, zHead], [X, yW, zP], { remark: 'against the wall, on the rear posts' });
  // on the rear posts: one dowel each, in the part of the post under the rail
  const yd = (yW - POST + yR + POST) / 2;
  for (const s of [-1, 1]) dowelJoint(b, { at: [A.p(s * (X - POST / 2), yd, zHead)], dir: [0, 0, 1], d: 8, L: 50, seam: [A.p(s * (X - POST + 4), yd, zHead), A.p(s * (X - 4), yd, zHead)], label: 'rear post–rear head rail' });
  const y0 = yF - OV, boards = distribution(y0, yW, 118, 0, 'equal');
  const at = (v) => boards.reduce((m, q) => { const c = Math.min(q.a1 - 12, Math.max(q.a0 + 12, v)); return Math.abs(c - v) < Math.abs(m - v) ? c : m; }, Infinity);
  b.begin('Top', 'boards glued to one panel, screwed on from below');
  layer(A, { name: 'Top', visible: 'upper', size: '21x118', s: [-X - OV, X + OV], r: [y0, yW], surface: zP, glued: true, distribution: 'equal', fastening: '', label: 'top', extra: { remark: 'round the edges' } });
  if (boards.length > 1) b.glue(2 * (boards.length - 1));
  b.end();
  // from below: through head rails of 45; next to head rails of 70 through a corner cleat
  const n = Math.max(3, Math.ceil((2 * X - 160) / 400) + 1), x = (i) => -X + POST + 35 + (i * (2 * (X - POST) - 70)) / (n - 1);
  for (const [face, side, mid] of [[yF + POST, 1, yF + POST / 2], [yW - POST, -1, yW - POST / 2]]) {
    const cleat = HEAD > 45 && cornerCleat(A, { u0: -X + POST + 5, u1: X - POST - 5, v: face, side, z: zP, outside: false, receive: POST, label: 'corner cleat–head rail (+ glue)' });
    for (let i = 0; i < n; i++) {
      if (cleat) cleat.lower(x(i), { receive: TOP, label: 'corner cleat–top (from below)', dv: Math.max(-5, Math.min(5, at(face + (side * cleat.b) / 2) - face - (side * cleat.b) / 2)) });
      else A.screw([x(i), at(mid), zHead], [0, 0, 1], { through: HEAD, receive: TOP, insertion: 15, type: 'woodScrew', label: 'head rail–top (from below)' });
    }
  }
}

/** Air, strength, wall anchors, sizes, info and steps. */
function finish(b, k) {
  const { p, X, HEAD, yW, yF, zb, zS, zHead, H, front: f, ws } = k, W = 2 * (X + OV), D = yW - yF + OV, open = 2 * (X - POST);
  // the air openings against the section of the radiator itself (width × depth): at least 70 %
  const need = 0.7 * p.radiatorWidth * p.radiatorDepth, below = open * zb, above = open * p.airAbove, cm2 = (v) => Math.round(v / 100);
  if (Math.min(below, above) < need) b.message('warning', `The ${above <= below ? 'air slot at the top' : 'opening below'} (${cm2(Math.min(below, above))} cm²) is small for this radiator (± ${cm2(need)} cm² wanted): the room gets less heat. Make the opening higher.`);
  b.bending({ name: 'Head rail under the top (leaning with 50 kg)', L: open, t: HEAD, w: 45, n: 2, P: 500 });
  b.message('warning', 'Fix the cover to the wall with the two angle brackets under the ends of the top: it is shallow, and children climb on it.');
  // on the ends of the rear head rail: behind the radiator a drill does not reach
  for (const s of [-1, 1]) b.angleBracket({ c: [s * X, yW, zHead + HEAD / 2], nA: [s, 0, 0], nB: [0, -1, 0], explanation: 'anchor the cover to the wall, on the end of the rear head rail', id: 'bracket40', leg: 40, wide: 20 });
  b.message('info', p.valve === 'none' ? 'Without a cover the radiator always gives a little more heat: keep both openings free of dust and curtains.' : 'A thermostat behind a cover measures warm air and closes too early: that side stays open; better still is a thermostat with a remote sensor outside the cover.');
  b.message('info', 'Electric radiators: only cover them when the manufacturer allows it (fire hazard).');
  b.size('front', [-X - OV, 0, H], [X + OV, 0, H], 'h', 'upper', 0);
  b.size('front', [-X - OV, 0, 0], [-X - OV, 0, H], 'v', 'left', 0);
  b.size('front', [-X, 0, 0], [-X, 0, zb], 'v', 'left', 1);
  b.size('front', [-X, 0, zS], [-X, 0, zHead], 'v', 'left', 1);
  b.size('side', [0, yF - OV, H], [0, yW, H], 'h', 'upper', 0);
  b.infoLine('Outside dimension (W × D × H)', `${Math.round(W)} × ${Math.round(D)} × ${Math.round(H)} mm`);
  b.infoLine('Air openings', `below ${cm2(below)} cm², above ${cm2(above)} cm² (wanted: at least ${cm2(need)} cm²)`);
  b.infoLine('Slats', `${f.n} with gaps of ${f.g.toFixed(1)} mm (${Math.round((100 * (open - f.n * ws)) / open)} % open)`);
  b.infoLine('Space round the radiator', `${BESIDE} mm on both sides, ${BEFORE} mm in front`);
  b.step('Measure the radiator with valve, pipes and brackets, and the skirting board. Cut posts, rails and slats to length and sand them before assembly.');
  b.step('Drill two dowel holes Ø8 in every rail end and in the posts (dowel jig). Glue the front: two posts, two rails and the head rail; check that the diagonals are equal.');
  b.step('Screw the slats on from behind with spacers of the same width, flush with the underside of the lower rail.');
  b.step('Glue the side rails between front and rear posts, set the rear head rail with dowels on the rear posts and screw on the side slats from inside.');
  b.step(HEAD > 45 ? 'Glue the top from boards and sand it flat. Glue and screw the corner cleats to the head rails, flush with the top edge, and screw the top on from below through the cleats.' : 'Glue the top from boards, sand it flat and screw it on from below through the head rails.');
  b.step('Finish everything before you put it up, with a finish that can take heat. Slide the cover over the radiator and screw the brackets at the ends of the rear head rail to the wall; loosen them to bleed or paint the radiator.');
}
