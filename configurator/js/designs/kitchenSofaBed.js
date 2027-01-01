// Pull-out kitchen bench (kökssoffa): a bench with arm boxes and a sloping back (block armBox.js) that becomes a bed for two.
//  - the slats of the bench and of the pull-out part lie side by side, like the teeth of two combs: fixed – loose – fixed – …
//  - the bench: a front and a rear beam between the side rails, each with a leg in the middle; the fixed slats lie on both;
//  - the pull-out part: a beam with a front board on three legs with castors; its slats run over the beams of the bench;
//  - a batten under the rear of the loose slats keeps them together and stops against the front beam: the part cannot be pulled out too far,
//    and the slats always keep bearing on that beam.
import { rad } from '../core/geo.js';
import { axes, cornerBlock } from '../blocks/basis.js';
import { BACK, CAP, armBox, backPlane, backRails, slopingBack } from '../blocks/armBox.js';
import { finishParameter, number } from '../blocks/parameters.js';

const T = 21, S = 45, PAD = 100, PLAY = 2, LIP = 25;         // S: section of slats, beams and legs; PAD: thickness of the foam

export default {
  id: 'kitchenSofaBed', name: 'Pull-out kitchen bench (kökssoffa)', sv: 'Kökssoffa, utdragbar', category: 'Kitchen & dining', outside: false,
  description: 'Traditional Swedish kitchen bench with a back and arm boxes that pulls out to a bed for two. The slats of both halves slide between each other; the pull-out part rolls on three legs of its own.',
  parameters: [
    { id: 'bedWidth', label: 'Bed width', group: 'Dimensions', type: 'choice', defaultValue: '1200', options: [['900', '90 cm (one person)'], ['1050', '105 cm (one, roomy)'], ['1200', '120 cm (two people)'], ['1400', '140 cm (two people, deep bench)']].map(([value, label]) => ({ value, label })), hint: 'two foam pads of half this width: one on the seat, one against the back' },
    { id: 'bedLength', label: 'Bed length', group: 'Dimensions', type: 'choice', defaultValue: '2000', options: ['1900', '2000'].map((value) => ({ value, label: `${Number(value) / 10} cm` })) },
    number('seatHeight', 'Seat height, with pad', 420, 480, 450, { hint: '440–460 at a table of 74–75 cm' }),
    { id: 'backAngle', label: 'Back angle', group: 'Dimensions', type: 'number', unit: '°', min: 93, max: 102, step: 1, defaultValue: 97, hint: 'nearly upright: it is a bench to eat at' },
    number('backHeight', 'Backrest height', 480, 800, 640, { hint: 'measured along the back, from the slats' }),
    number('armHeight', 'Armrest above the pad', 140, 240, 190),
    { id: 'position', label: 'Show as', group: 'Options', type: 'choice', defaultValue: 'bench', options: [{ value: 'bench', label: 'Bench' }, { value: 'bed', label: 'Bed (pulled out)' }] },
    { id: 'pads', label: 'Show the foam pads', group: 'Options', type: 'tick', defaultValue: true },
    finishParameter('furnitureOil'),
  ],
  groups: () => ['planed', 'structural'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const c = layout(p, b);
    if (!c) return;
    const { A, xi, yF, yR, zt, zS, zArm, V } = c;
    for (const s of [-1, 1]) armBox(A, { s, xi, yF, yR, railY: yF + T + PLAY, zS, seatRail: '45x145', zArm });
    beams(c);
    slopingBack(A, V, { xi, zS, zSeat: zt, zArm });
    slats(c);
    pullOut(c);
    if (p.pads) pads(c);
    finish(c);
  },
};

/** All sizes. The depth of the bench follows from the bed width. */
export function layout(p, b, low = false) {
  const A = axes(b), L = +p.bedLength, xi = L / 2 + 5, zt = p.seatHeight - PAD, zb = zt - S, zS = zt - 145, zArm = p.seatHeight + p.armHeight - T;
  const beta = rad(p.backAngle - 90), hS = BACK.board + BACK.rail + BACK.stile;
  const sizes = (W) => {
    const yF = -W / 2 - 100, V = backPlane({ yB: yF + W, z0: zt, beta, L: p.backHeight - T });
    // the rear beam stands behind the stiles, with room for the corner blocks behind it
    const yR = Math.ceil(Math.max(V.yAt(zArm - 10, hS) + 6, V.yAt(zt, hS) + PLAY + 2 * S));
    const fb = yF + T + S + PLAY, rb = yR - 2 * S;           // front of the front and of the rear beam
    const run = rb - PLAY - 43 - (fb + S);                   // how far the part comes out: the batten goes from the rear beam to the front beam
    return { W, yF, V, yR, fb, rb, run, bed: W - T + run };
  };
  const first = sizes(600), size = sizes(600 + (+p.bedWidth - first.bed) / 2), k = Math.ceil((+p.bedWidth - size.bed) / 2 - 1e-6);
  const g = sizes(Math.ceil(size.W + Math.max(0, k)));
  if (g.V.top < zArm + 60) { b.message('error', 'The back is hardly higher than the armrests: choose a higher back or lower armrests.'); b.abort(); return null; }
  return { p, b, A, L, xi, zt, zb, zS, zArm, low, ...g, off: p.position === 'bed' ? g.run : 0 };
}

/** Front and rear beam with corner blocks against the side rails and a leg in the middle. */
export function beams(c) {
  const { b, A, xi, fb, rb, zb } = c;
  for (const [name, y] of /** @type {[string, number][]} */ ([['Front beam', fb], ['Rear beam', rb]])) {
    b.begin(name, 'beam 45 × 95 with a leg in the middle, two corner blocks under it');
    A.block(name, '45x95', [-xi, y, zb - 95], [xi, y + S, zb], { remark: 'plane the top smooth and rub it with candle wax: the loose slats slide over it' });
    A.block('Middle leg', '45x45', [-S / 2, y, 0], [S / 2, y + S, zb - 95]);
    for (const s of [-1, 1]) cornerBlock(A, { from: [s * S / 2, y, zb - 95 - 70], to: [s * (S / 2 + S), y + S, zb - 95], targets: [{ dir: [-s, 0, 0], thickness: S, label: 'block–middle leg' }, { dir: [0, 0, 1], thickness: 95, label: 'block–beam' }] });
    b.end();
    for (const s of [-1, 1]) cornerBlock(A, { from: [s * (xi - S), y + S, zb - 95], to: [s * xi, y + 2 * S, zb], targets: [{ dir: [0, -1, 0], thickness: S, label: y === rb ? 'block–rear beam from behind' : 'block–front beam' }, { dir: [s, 0, 0], thickness: S, label: 'block–seat side rail' }] });
  }
}

/** Fixed slats over both beams; the loose ones get the places between them. */
export function slats(c) {
  const { b, A, xi, fb, rb, zb, zt } = c, half = xi - S - 3;   // clear of the back stiles
  let n = Math.floor((2 * half + 6) / (S + 6)); if (n % 2 === 0) n--;
  const pitch = (2 * half - S) / (n - 1), x = (i) => -half + i * pitch;
  c.free = pitch - S;
  c.loose = [];
  for (let i = 0; i < n; i++) {
    if (i % 2) { c.loose.push(x(i)); continue; }
    A.block('Fixed slat', '45x45', [x(i), fb, zb], [x(i) + S, rb + S, zt], { remark: 'straight pieces; round over the top edges' });
    for (const y of [fb, rb]) A.screw([x(i) + S / 2, y + S / 2, zt], [0, 0, -1], { through: S, receive: 95, insertion: 35, type: 'structuralScrew5', label: 'fixed slat–beam (under the mattress)' });
  }
  c.fixed = n - c.loose.length;
}

/**
 * Pull-out part: front board and beam on three legs with castors, loose slats, batten at the rear.
 * c.low: a beam of 45 × 120 straight on the castors, without legs, and a front board that stands LIP mm above the slats to hold the mattress.
 */
export function pullOut(c) {
  const { b, A, xi, yF, rb, zb, zt, off, loose, low } = c, hb = low ? 120 : 95, y0 = yF + T - off, x = xi - 5, xf = xi + S - 3, yS = rb + S - off, yb = rb - PLAY - 43 - off;
  b.begin('Pull-out part', low ? 'front board and beam on castors; loose slats joined by a batten at the rear' : 'front board and beam on three legs with castors; loose slats joined by a batten at the rear');
  A.block('Pull-out beam', `45x${hb}`, [-x, y0, zb - hb], [x, y0 + S, zb]);
  const top = low ? [zt + LIP - 95, 95] : [zt - 69, 69];
  for (const [z, w, rows] of /** @type {[number, number, number[]][]} */ ([[top[0], top[1], [zt - 57]], [top[0] - 69, 69, [zt - 84, zt - 122]]])) {
    A.block('Front board', `21x${w}`, [-xf, y0 - T, z], [xf, y0, z + w], { visible: 'front', glued: true, remark: 'two boards glued to one; round over the edges. You pull at its lower edge' });
    for (const r of rows) for (let i = 0; i < 6; i++) A.screw([-x + 70 + (i * (2 * x - 140)) / 5, y0 + S, r], [0, -1, 0], { through: S, receive: T, insertion: 15, type: 'structuralScrew5', label: 'pull-out beam–front board (from behind)' });
  }
  b.glue(3);
  // the middle castor stands beside the middle leg of the front beam, so its wheel can turn round (± 50 mm) when the part is pushed in
  for (const [i, xl] of [-x + 40, (low ? 130 : 95) - S / 2, x - 40 - S].entries()) {
    if (!low) A.block('Pull-out leg', '45x45', [xl, y0, 75], [xl + S, y0 + S, zb - 95]);
    for (const s of low ? [] : [[1], [-1, 1], [-1]][i]) {
      const xa = s > 0 ? xl + S : xl;
      cornerBlock(A, { from: [xa, y0, zb - 95 - 60], to: [xa + s * S, y0 + S, zb - 95], targets: [{ dir: [-s, 0, 0], thickness: S, label: 'block–pull-out leg' }, { dir: [0, 0, 1], thickness: 95, label: 'block–pull-out beam' }] });
    }
    b.hardware({ id: 'castor', pos: [xl + S / 2, y0 + S / 2, 75], n: [0, 0, -1], as: [1, 0, 0], size: [41, 41, 6], colour: '#2b2b2b', label: 'swivel castor Ø50', explanation: low ? 'with brake; plate with 4 screws under the beam' : 'with brake; plate with 4 screws under the leg' });
  }
  for (const a of loose) {
    A.block('Loose slat', '45x45', [a, y0, zb], [a + S, yS, zt], { remark: 'straight pieces; round over the top edges, wax the underside' });
    A.screw([a + S / 2, y0 + S / 2, zt], [0, 0, -1], { through: S, receive: 95, insertion: 35, type: 'structuralScrew5', label: 'loose slat–pull-out beam (under the mattress, + glue)' });
    for (const d of [-9, 9]) A.screw([a + S / 2 + d, yb + 21.5 + d, zb - T], [0, 0, 1], { through: T, receive: S, insertion: 30, type: 'woodScrew', label: 'slat batten–loose slat (from below, + glue)' });
  }
  // last: it is screwed on from below when the part is in its place
  A.block('Slat batten', '21x43', [-(xi - S - 5), yb, zb - T], [xi - S - 5, yb + 43, zb], { remark: 'under the loose slats; stops against the front beam' });
  b.glue(4);
  b.end();
}

/** The two foam pads: seat and back, or side by side on the bed. */
function pads(c) {
  const { p, b, L, yF, zt, V, off } = c, w = +p.bedWidth / 2, x = L / 2, as = [1, 0, 0];
  const flat = (y) => b.cladding({ name: 'Foam pad', poly: [[-x, y, zt], [x, y, zt], [x, y + w, zt], [-x, y + w, zt]], n: [0, 0, 1], as, t: PAD, colour: '#c9c1ad', kg: L * w * PAD * 3.5e-8 });
  if (off) { flat(yF + T - off); flat(yF + T - off + w); } else {
    flat(yF + 4);
    b.cladding({ name: 'Foam pad', poly: [V.Q(PAD + 6, -x), V.Q(PAD + 6, x), V.Q(PAD + 6 + w, x), V.Q(PAD + 6 + w, -x)], n: V.nF, as, t: PAD, colour: '#bfb7a2', kg: L * w * PAD * 3.5e-8 });
  }
  b.article('foamPad', +((2 * L * w) / 1e6).toFixed(2), `2 pads of ${w} × ${L} × ${PAD} mm, with covers of your own`);
}

/** Strength, tipping, sizes and info of the frame; seat: text about the seat, pads: text about the foam. */
export function checks(c, seat, pads) {
  const { p, b, L, W, xi, yF, yR, fb, zb, zt, zArm, V, run, off, free, fixed, loose } = c, X = xi + CAP, r = Math.round, top = V.top + T * V.cb, gap = 2 * free + S;
  b.bending({ name: 'Slat of the pulled-out part (person of 100 kg on 3 slats)', L: fb - (yF + T + S - run), t: S, w: S, n: 3, P: 1000, duration: 'medium' });
  b.bending({ name: 'Front beam (half of two people, both halves of the bed lie on it)', L: xi, t: 95, w: S, P: 1000 * 0.625 * 2, duration: 'medium' });
  b.bending({ name: 'Pull-out beam (someone sits on the edge of the bed)', L: xi + 30, t: c.low ? 120 : 95, w: S, P: 1000 });
  b.bending({ name: 'Back rails (3 × leaning with 30 kg)', L: 2 * xi, t: 45, w: 70, n: backRails(xi), P: 570 });
  b.tilt({ name: 'leaning back hard (25 kg against the top of the back, with a person of 80 kg)', P: 250, armLoad: V.top, armWeight: yR - (yF + W / 2), extraKg: 80, advice: 'Lower back or a wider bed.' });
  b.message('info', 'Set the brakes of the castors before you sit or lie down on the pulled-out part. Keep fingers away from between the slats while you push it in, and let children do it only with an adult.');
  b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
  b.size('front', [-xi, 0, zArm + T], [xi, 0, zArm + T], 'h', 'upper', 0);
  b.size('front', [-X, 0, 0], [-X, 0, top], 'v', 'left', 1);
  b.size('front', [-X, 0, 0], [-X, 0, zArm + T], 'v', 'left', 0);
  b.size('side', [0, yF - off, 0], [0, yR, 0], 'h', 'lower', 0);
  b.size('side', [0, yF - off, 0], [0, yF - off, zt], 'v', 'left', 0);
  b.infoLine('Outside dimension (W × D × H)', `${r(2 * X)} × ${r(yR - yF)} × ${r(top)} mm`);
  b.infoLine('Seat', seat);
  b.infoLine('Pulled out', `${r(W - T + run)} × ${L} mm of slats at ${zt} mm, lying height ${p.seatHeight} mm; the part comes out ${r(run)} mm`);
  b.infoLine('Room in front', `${r(run + 600)} mm free in front of the bench to pull it out and get past`);
  b.infoLine('Foam pads', pads);
  b.infoLine('Slats', `${fixed} fixed and ${loose.length} loose, 45 × 45 mm; ${r(free * 10) / 10} mm play on each side, ${r(gap)} mm between the slats of the bed`);
}

function finish(c) {
  const { p, b, L, W, free } = c;
  checks(c, `${Math.round(W - PAD)} mm deep in front of the back pad, ${p.seatHeight} mm high`, `2 × ${+p.bedWidth / 2} × ${L} × ${PAD} mm`);
  b.step('Pick straight, dry 45 × 45 for the slats and sort out what is bent or twisted: the slats slide with only a few millimetres between them. Cut everything to length (cut list) and round over the edges.');
  b.step('Arm boxes (left and right mirrored): lay the legs flat, glue and screw the seat side rail and the upper arm rail onto them from inside, then the slats, and last the arm board from below.');
  b.step('Front and rear beam: fit the middle leg under each with two corner blocks. Set the beams between the side rails with corner blocks behind them. Check that the diagonals are equal and that both beams are level: the slats run over them.');
  b.step('Back: screw the boards onto the rails from behind and fit the capping board. Glue and screw the back stiles inside against the side rails, in front of the rear beam, and screw the back on from behind.');
  b.step(`Fixed slats: start at one side and use two spacers: one of 45 mm for a loose slat and one of ${(free * 2).toFixed(1)} mm for the play. Drill first and screw them onto both beams.`);
  b.step('Pull-out part: glue and screw the front board to the beam, fit the three legs with corner blocks and the castors. Put it in front of the bench, lay the loose slats between the fixed ones and screw them to the beam.');
  b.step('Glue and screw the batten under the loose slats from below, with the part pushed in: just in front of the rear beam. It holds the slats together and stops the part when it is out. Wax everything that slides and try it before you oil the wood.');
}
