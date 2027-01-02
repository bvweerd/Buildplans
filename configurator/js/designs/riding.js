// For horse and rider: a free-standing saddle rack and a pair of jump stands with poles.
import { axes, distribution } from '../blocks/basis.js';
import { knee } from '../blocks/brace.js';
import { dowelJoint } from '../blocks/dowel.js';
import { finishParameter, fixMatParameter, number } from '../blocks/parameters.js';
import { roundShape } from '../blocks/roundShape.js';

const S = 45;

/** Two posts on feet; per saddle two head pieces sawn at 45° and a sloping board on each side. */
const saddleRack = {
  id: 'saddleRack', name: 'Saddle rack', sv: 'Sadelställ', category: 'Animals', outside: false,
  description: 'Free-standing rack for one saddle, or two above each other: sloping boards carry the panels, and the gap in the middle keeps the spine free and lets it dry.',
  parameters: [
    { id: 'saddles', label: 'Saddles', group: 'Layout', type: 'choice', defaultValue: '1', options: [{ value: '1', label: 'one' }, { value: '2', label: 'two, above each other' }] },
    number('length', 'Length of the saddle support', 500, 700, 580, { hint: 'English saddle ± 550, Western saddle ± 650' }),
    finishParameter('furnitureOil'),
  ],
  groups: () => ['structural', 'planed'],
  fixMat: () => 'hotDipGalvanised',
  build(p, b) {
    const two = p.saddles === '2', L = p.length, zs = two ? [760, 1480] : [900], X = 260, Y = L / 2, A = axes(b), H = zs.at(-1);
    // two end frames of upright legs on feet, 45 mm thick, in the plane x–z
    for (const s of [-1, 1]) {
      const y0 = s > 0 ? Y - S - 40 : -Y + 40, ym = y0 + S / 2;
      b.begin('End frame', 'post on a foot with two braces; the head pieces carry the sloping boards');
      A.block('Foot', '45x95', [-X, y0, 0], [X, y0 + S, 95], { chamfer: [{ direction: [0, 0, 1], size: 45 }], remark: 'saw a hollow of 10 mm in the underside between the ends, so it does not rock' });
      A.block('Post', '45x95', [-47.5, y0, 95], [47.5, y0 + S, H]);
      dowelJoint(b, { at: [-30, 0, 30].map((x) => [x, ym, 95]), dir: [0, 0, -1], d: 12, L: 80, into: 40, seam: [[-44, ym, 95], [44, ym, 95]], label: 'post–foot' });
      for (const d of [-1, 1]) knee(b, { size: '45x70', corner: [d * 47.5, y0, 95], post: [0, 0, 1], beam: [d, 0, 0], r: 165, n: [0, 1, 0],
        fastening: { a: 50, k: 45, post: { receive: 95, insertion: 45, type: 'structuralScrew5', label: 'foot brace–post' }, beam: { receive: 95, insertion: 45, type: 'structuralScrew5', label: 'foot brace–foot' } } });
      for (const z of zs) head(b, { z, y0, s });
      b.end();
    }
    for (const z of zs) boards(b, { z, Y });
    // long rails between the feet, with a shelf for brushes
    b.begin('Shelf', 'two rails between the posts with slats for brushes and bandages');
    const zr = 300, yi = Y - 40 - S;
    A.block('Shelf rail', '45x95', [-47.5, -yi, zr - S], [47.5, yi, zr]);
    for (const s of [-1, 1]) for (const x of [-28, 28]) A.screw([x, s * (Y - 40), zr - 22], [0, -s, 0], { through: S, receive: 400, insertion: 65, type: 'structuralScrew5', label: 'post–shelf rail' });
    for (const q of distribution(-yi + 15, yi - 15, 95, 8, 'equal')) {
      A.block('Shelf slat', '21x95', [-190, q.a0, zr], [190, q.a1, zr + 21], { rip: q.rip, ripCuts: q.rip ? 1 : 0, visible: 'upper', remark: 'round the ends' });
      for (const [x, f] of [[-25, 0.25], [25, 0.75], [25, 0.25], [-25, 0.75]]) A.screw([x, q.a0 + f * (q.a1 - q.a0), zr - S], [0, 0, 1], { through: S, receive: 21, insertion: 15, type: 'woodScrew', label: 'shelf rail–slat (from below)' });
    }
    b.end();
    b.article('woodDowel', 8 * (two ? 2 : 1), 'wooden plugs Ø10 over the sunk screws of the saddle boards');
    b.tilt({ name: 'a saddle of 15 kg hung on one side only', P: 150, armLoad: 20, armWeight: X, advice: 'Longer feet.' });
    b.infoLine('Outside dimension (W × D × H)', `${2 * X} × ${L} × ${H} mm`);
    b.infoLine('Support', `${L} mm long, sloping 45° on both sides, 95 mm free for the spine`);
    if (two) b.message('warning', 'Two saddles above each other: put the heavy one below, and screw the rack to the wall when horses or children walk past.');
    b.message('info', 'Lay a saddle cloth or a strip of felt over the boards. Keep the rack out of the sun and away from a heater: leather dries out and cracks.');
    b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
    b.size('front', [-X, 0, 0], [-X, 0, H], 'v', 'left', 0);
    b.size('side', [0, -Y, 0], [0, Y, 0], 'h', 'lower', 0);
    b.step('Cut the feet, posts and braces. Glue the posts on the feet with dowels, and screw the braces on while the glue is wet.');
    b.step('Saw the head pieces at 45° on both sides and bolt them on the inside of the posts, flush with the top.');
    b.step('Screw the shelf rail between the end frames and the slats on it from below. The rack now stands by itself.');
    b.step('Round over the sloping boards on all edges. Screw them on the head pieces with sunk screws and glue a wooden plug over every screw: metal scratches leather.');
    b.step('Sand and oil everything, and lay felt over the boards.');
  },
};

const HB = 195, HX = 138, R2 = Math.SQRT1_2;

/** Head piece on the inner face of the post: flat over the width of the post, then 45° down on both sides. */
function head(b, { z, y0, s }) {
  const y = s > 0 ? y0 - S : y0 + S, x = 47.5, e = HX - x;
  b.part({ name: 'Head piece', section: '45x195', poly: [[-HX, y, z - HB], [HX, y, z - HB], [HX, y, z - e], [x, y, z], [-x, y, z], [-HX, y, z - e]], n: [0, 1, 0], as: [1, 0, 0], length: 2 * HX, remark: 'top corners sawn off at 45°, from the edge of the post' });
  for (const [bx, dz] of [[-18, 95], [18, 155]]) b.bolt({ pos: [bx, s > 0 ? y0 + S : y0, z - dz], dir: [0, -s, 0], clamp: 2 * S, d: 8, label: 'post–head piece' });
}

/** The two sloping boards of one saddle. */
function boards(b, { z, Y }) {
  const g = 6, w = 118, P = (d, q, y) => [d * (47.5 + q * R2), y, z - q * R2], ym = Y - 40 - S - S / 2;
  for (const d of [-1, 1]) {
    b.part({ name: 'Saddle board', section: '21x118', poly: [P(d, g, -Y), P(d, g, Y), P(d, g + w, Y), P(d, g + w, -Y)], n: [d * R2, 0, R2], as: [0, 1, 0], length: 2 * Y, remark: 'round over all edges well (r 10)' });
    for (const e of [-1, 1]) for (const q of [34, 96]) {
      const c = P(d, q, e * ym);
      b.screw({ pos: [c[0] + 21 * d * R2, c[1], c[2] + 21 * R2], dir: [-d * R2, 0, -R2], through: 21, receive: 90, insertion: 34, type: 'woodScrew', label: 'saddle board–head piece (sunk, + wood plug)' });
    }
  }
}

const jumpStands = {
  id: 'horseJump', name: 'Horse jump: two stands and poles', sv: 'Hinder för häst: stöd och bommar', category: 'Animals', outside: true,
  description: 'Two jump stands on wide feet with holes every 50 mm for bought jump cups, and eight-sided poles you plane yourself.',
  parameters: [
    number('height', 'Height of the stands', 1000, 1700, 1300, { step: 50 }),
    number('pole', 'Length of the poles', 2500, 4000, 3000, { step: 100, hint: '2.5 m for ponies, 3 to 3.5 m for horses' }),
    { id: 'poles', label: 'Poles', group: 'Layout', type: 'number', min: 1, max: 4, step: 1, defaultValue: 2 },
    fixMatParameter('hotDipGalvanised'), finishParameter('linseedPaint'),
  ],
  groups: () => ['pressureTreated', 'structural'],
  fixMat: (p) => p.fixMat,
  build(p, b) {
    const H = p.height, xs = p.pole / 2 + 60;
    for (const s of [-1, 1]) stand(b, { H, x: s * xs });
    const n = Math.min(p.poles, Math.floor((H - 250) / 250) + 1), zs = Array.from({ length: n }, (_, i) => H - 150 - i * 250 - ((H - 150) % 50));
    if (n < p.poles) b.adjusted(`Poles ${p.poles} → ${n}: they hang 250 mm above each other.`);
    for (const z of zs) pole(b, { z, L: p.pole, xs });
    b.article('jumpCup', 2 * n, 'one pair per pole, with their pins; the two at the back of a spread are safety cups');
    b.infoLine('Outside dimension (W × D × H)', `${2 * xs + 70} × 600 × ${H} mm`);
    b.infoLine('Heights', `every 50 mm from 250 to ${zs[0]} mm`);
    b.infoLine('Poles', `${n} × ${p.pole} mm, eight-sided 95 × 95`);
    b.message('warning', 'A pole has to fall at a light touch: use flat or shallow cups, never tie a pole, and use safety cups that give way for the back pole of a spread. Take empty cups off the stands.');
    b.message('info', 'Ride with a helmet and body protector, with someone beside you, on ground that is not slippery. Keep everything round: no sharp edges, no bolt sticking out.');
    b.size('front', [-xs - 35, 0, 0], [xs + 35, 0, 0], 'h', 'lower', 0);
    b.size('front', [-xs - 35, 0, 0], [-xs - 35, 0, H], 'v', 'left', 0);
    b.size('front', [xs + 35, 0, 0], [xs + 35, 0, zs[0]], 'v', 'right', 0);
    b.size('side', [0, -300, 0], [0, 300, 0], 'h', 'lower', 0);
    b.step('Cut the posts, feet and braces. Clamp both posts together and drill the holes for the cup pins through both at once, with a guide, so the poles hang level.');
    b.step('Bolt the foot beams to both sides of the post and screw the braces in. Check that the post is square to the feet.');
    b.step('Plane the corners off the poles until they are eight-sided, with even faces, and sand them: no splinters for the legs of the horse.');
    b.step('Prime and paint everything. Paint the poles in two colours in blocks of 500 mm: a horse judges the height better.');
    b.step('Set the stands on level ground, hang the cups at the same height and lay the poles in.');
  },
};

/** Post between two foot beams, with a brace to both sides; the cups hang on the face towards the other stand. */
function stand(b, { H, x }) {
  const A = axes(b, { o: [x, 0, 0] }), h = 35;
  b.newUnit();
  b.begin('Jump stand', 'post bolted between two foot beams, a cross foot and two braces');
  A.block('Post', '70x70', [-h, -h, 0], [h, h, H], { groups: ['pressureTreated'], remark: 'round over the edges and the top; holes Ø12 every 50 mm for the pins' });
  for (const d of [-1, 1]) A.block('Foot beam', '45x95', [d * h, -300, 0], [d * (h + S), 300, 95], { groups: ['pressureTreated'], chamfer: { direction: [0, 0, 1], size: 45 } });
  for (const [v, z] of [[-14, 45], [14, 72]]) b.bolt({ pos: [x - h - S, v, z], dir: [1, 0, 0], clamp: 70 + 2 * S, d: 10, label: 'foot beam–post–foot beam' });
  // the braces stand between the foot beams, against the post
  for (const d of [-1, 1]) {
    knee(b, { size: '70x70', corner: [x - h, d * h, 0], post: [0, 0, 1], beam: [0, d, 0], r: 262, n: [1, 0, 0], extra: { groups: ['pressureTreated'] }, remark: 'one end against the post, one on the ground between the foot beams' });
    for (const [q, zz] of [[215, 20], [185, 45]]) for (const e of [-1, 1]) b.screw({ pos: [x + e * (h + S), d * (h + q - (e > 0 ? 8 : 0)), zz + (e > 0 ? 8 : 0)], dir: [-e, 0, 0], through: S, receive: 70, insertion: 30, type: 'structuralScrew5', label: 'foot beam–brace' });
    b.screw({ pos: [x, d * (h + 45), 262 - 45], dir: [0, -d, 0], through: 45, receive: 70, insertion: 45, type: 'structuralScrew5', label: 'brace–post' });
  }
  for (let z = 250; z <= H - 50; z += 50) A.hole([0, -h, z], [0, 1, 0], { d: 12, L: 70, label: 'hole Ø12 for the pin of a cup' });
  b.end();
}

/** Eight-sided pole (95 × 95 with planed corners), loose in its cups. */
function pole(b, { z, L, xs }) {
  const r = 47.5;
  b.newUnit();
  const d = b.block({ name: 'Pole', section: '95x95', groups: ['pressureTreated'], min: [-L / 2, -r - 90, z], max: [L / 2, r - 90, z + 95], remark: 'plane the four corners off: 28 mm from every edge, until it is eight-sided' });
  d.loose = 'lies in the cups';
  for (const s of [-1, 1]) roundShape(b, 'Jump cup', [s * (xs - 35 - 45), -90, z - 8], 2, 45, 8, '#3a3f44');
}

export const riding = [saddleRack, jumpStands];
