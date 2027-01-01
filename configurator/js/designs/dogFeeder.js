// Raised feeder for a dog: a glued top with a hole per bowl on four legs with aprons, at the height that suits the dog.
import { axes, cornerBlock, cornerCleat } from '../blocks/basis.js';
import { dowelJoint } from '../blocks/dowel.js';
import { finishParameter, number } from '../blocks/parameters.js';
import { equalBoards, ripSize } from '../blocks/distribute.js';
import { roundShape } from '../blocks/roundShape.js';

const T = 21, LEG = 45, APRON = 69, END = 85, GAP = 50;   // END: bowl to the end of the top, GAP: between two bowls

export const raisedDogFeeder = {
  id: 'raisedDogFeeder', name: 'Raised dog feeder', sv: 'Matbar för hund', category: 'Animals', outside: false,
  description: 'Small table with a hole for each bowl, at the height that suits your dog: the bowls stay in place and no longer slide through the kitchen.',
  parameters: [
    number('bowls', 'Number of bowls', 1, 3, 2, { unit: undefined, step: 1 }),
    number('bowl', 'Diameter of the hole for the bowl', 130, 260, 200, { step: 5, hint: 'the bowl hangs on its rim: measure just below the rim' }),
    number('height', 'Height', 130, 450, 300, { hint: 'about the elbow of the dog minus 10–15 cm' }),
    finishParameter('lacquer'),
  ],
  groups: () => ['planed', 'structural'],
  fixMat: () => 'stainless_a2',
  build(p, b) {
    const A = axes(b), d = p.bowl, n = p.bowls, L = n * d + (n - 1) * GAP + 2 * END, D = d + 130, H = p.height, z = H - T;
    const X = L / 2 - 12, Y = D / 2 - 12;
    b.begin('Frame', 'four legs with aprons, glued with dowels');
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) A.block('Leg', '45x45', [sx * X, sy * Y, 0], [sx * (X - LEG), sy * (Y - LEG), z], { remark: 'round over the edges' });
    const joint = (/** @type {number[]} */ c, dir, off) => dowelJoint(b, { at: [-off, 18 - off].map((k) => [c[0], c[1], z - 26 - k]), dir, d: 8, L: 40, into: 20, seam: [[c[0], c[1], z - 4], [c[0], c[1], z - APRON + 4]], label: 'apron–leg' });
    for (const s of [-1, 1]) A.block('Short apron', '21x69', [s * (X - 8), LEG - Y, z - APRON], [s * (X - 8 - T), Y - LEG, z]);
    for (const s of [-1, 1]) {
      A.block('Long apron', '21x69', [LEG - X, s * (Y - 8), z - APRON], [X - LEG, s * (Y - 8 - T), z]);
      for (const e of [-1, 1]) {
        joint([e * (X - LEG), s * (Y - 8 - T / 2), 0], [e, 0, 0], 12);
        joint([s * (X - 8 - T / 2), e * (Y - LEG), 0], [0, e, 0], 2);
      }
    }
    const toTop = [];                                        // the screws into the top, for when it lies on the frame
    for (const s of [-1, 1]) {
      const R = axes(b, { u: [0, 1, 0], v: [-s, 0, 0], o: [s * (X - 8 - T), 0, 0] }), v1 = Y - LEG - 2;
      const c = cornerCleat(R, { u0: -v1, u1: v1, v: 0, z, outside: false, receive: T });
      toTop.push(() => { for (const f of [-0.6, 0.6]) c.lower(f * v1, { receive: T, label: 'corner cleat–top (from below)' }); });
      for (let i = 1; i < n; i++) {
        const u = -L / 2 + END + i * (d + GAP) - GAP / 2, v = Y - 8 - T;
        cornerBlock(A, { from: [u - 30, s * v, z - 43], to: [u + 30, s * (v - T), z], size: '21x43', targets: [{ dir: [0, s, 0], thickness: T, label: 'block–apron' }] });
        toTop.push(() => b.screw({ pos: [u, s * (v - T / 2), z - 43], dir: [0, 0, 1], through: 43, receive: T, insertion: 14, type: 'woodScrew', label: 'corner block–top (from below)' }));
      }
    }
    b.end();
    b.begin('Top', 'glued boards with a hole per bowl');
    const ys = equalBoards(-D / 2, D / 2, 118, 0);
    for (const [y0, y1] of ys) b.block({ name: 'Top board', section: '21x118', glued: true, rip: ripSize(y1 - y0, 118), ripCuts: 1, min: [-L / 2, y0, z], max: [L / 2, y1, H], visible: 'upper', remark: 'glued panel; round over the edges' });
    b.glue(ys.length);
    b.end();
    for (const f of toTop) f();
    for (let i = 0; i < n; i++) {
      const x = -L / 2 + END + d / 2 + i * (d + GAP);
      b.hole({ pos: [x, 0, H], dir: [0, 0, -1], d, L: T, label: `hole Ø${d} for the bowl (jigsaw, edges rounded)` });
      roundShape(b, 'Rim of the bowl', [x, 0, H], 2, d / 2 + 8, 3, '#b9bec2');
      roundShape(b, 'Inside of the bowl', [x, 0, H + 1], 2, d / 2 - 6, 4, '#8f969b');
    }
    b.article('dogBowl', n, `with a rim of at least 8 mm, for a hole of ${d} mm; not deeper than ${H - 30} mm`);
    b.article('rubberFoot', 4, 'under the legs, so it does not slide');
    b.bending({ name: 'Top (dog leans on it with 30 kg)', L: L - 100, t: T, w: 50, n: 2, P: 300 });
    b.tilt({ name: 'a dog pushes against the edge with its nose (20 N)', P: 20, armLoad: H, armWeight: Y, extraKg: 1.1 * n, advice: 'Choose a larger bowl or a lower height, or screw it to the wall.' });
    b.message('info', 'A raised bowl helps an old or stiff dog. For large dogs with a deep chest some studies see more risk of a twisted stomach with a high feeder: ask the vet, and feed those dogs low.');
    b.size('front', [-L / 2, 0, H], [L / 2, 0, H], 'h', 'upper', 0);
    b.size('front', [-L / 2, 0, 0], [-L / 2, 0, H], 'v', 'left', 0);
    b.size('side', [0, -D / 2, H], [0, D / 2, H], 'h', 'upper', 0);
    b.infoLine('Outside dimension (W × D × H)', `${L} × ${D} × ${H} mm`);
    b.step('Glue the boards of the top. Dowel and glue the two short aprons between the legs first; when those are dry the long aprons, and check it for square.');
    b.step('Glue and screw the cleats and the blocks to the inside of the aprons.');
    b.step(`Draw the holes of ø${d} on the top with the bowls at hand, drill a starting hole and saw them with a jigsaw. Try the bowls and round over the edges.`);
    b.step('Lay the frame upside down on the top and screw it on through the cleats.');
    b.step('Lacquer all sides three times, also the edge of the holes: water always gets spilled. Stick rubber feet under the legs.');
  },
};
