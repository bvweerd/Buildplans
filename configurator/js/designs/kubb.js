// Kubb: king, ten kubbs, six batons and six pegs after the rules of the world championship on Gotland (kubbvm.com, 2024: king
// 95 × 95 × 300, kubbs 70 × 70 × 150, batons Ø44 × 300), sawn from standard timber, with a crate that holds the whole set.
import { axes } from '../blocks/basis.js';
import { boardBox } from '../blocks/boardBox.js';
import { finishParameter, fixMatParameter } from '../blocks/parameters.js';
import { template } from '../language.js';

const KING = 300, KUBB = 70, KH = 150, BATON = 300, D = 44, PEG = 300, PT = 28, NOTCH = 30;
const CRATE = { X: 178, Y: 222, H: 190 };                             // half the outside; inside 312 long, 310 clear between the corner posts

export default {
  id: 'kubb', name: 'Kubb lawn game', sv: 'Kubbspel', category: 'Play', outside: true,
  marketPrice: { wording: 'Kubb Nordic Play, a simple set in a bag', price: 169, source: 'Hornbach 2026-12' },
  description: 'The Swedish lawn game with the championship sizes: a king with a sawn crown, ten kubbs, six batons and six pegs, with a crate to carry and keep them in.',
  parameters: [
    { id: 'king', label: 'King', group: 'Layout', type: 'choice', defaultValue: 'glued', options: [{ value: 'glued', label: 'two planks 45 × 95 glued (90 × 95)' }, { value: 'solid', label: 'solid 95 × 95 (championship size)' }], hint: 'a post 95 × 95 is only sold by the length: glued is cheaper' },
    { id: 'batons', label: 'Batons', group: 'Layout', type: 'choice', defaultValue: 'octagon', options: [{ value: 'octagon', label: 'eight-sided, from 45 × 45' }, { value: 'round', label: 'round, from a handrail Ø43–45' }], hint: 'the championship asks for round batons of Ø44' },
    { id: 'pegs', label: 'Pegs for the field', group: 'Layout', type: 'choice', defaultValue: '6', options: [{ value: '4', label: '4: the corners' }, { value: '6', label: '6: the corners and the centre line' }] },
    { id: 'crate', label: 'Crate for the set', group: 'Layout', type: 'tick', defaultValue: true },
    fixMatParameter('hotDipGalvanised'), finishParameter('none'),
  ],
  groups: () => ['structural', 'batten', 'panel'],
  build(p, b) {
    king(p, b);
    // two base lines of five kubbs as on the field, but close together
    for (const s of [-1, 1]) for (let i = -2; i <= 2; i++) {
      b.newUnit();
      b.block({ name: 'Kubb', section: '70x70', loose: true, min: [i * 130 - KUBB / 2, s * 200 - KUBB / 2, 0], max: [i * 130 + KUBB / 2, s * 200 + KUBB / 2, KH], remark: 'chamfer all edges 3 mm and sand: no splinters' });
    }
    for (let i = 0; i < 6; i++) baton(p, b, i);
    for (let i = 0; i < +p.pegs; i++) peg(b, i, +p.pegs);
    if (p.crate) carryCrate(b);
    texts(p, b);
  },
};

/** King with a crown of two crossing V-cuts: one piece; the timber is measured in full, the crown is drawn on top of it. */
function king(p, b) {
  const X = p.king === 'solid' ? 47.5 : 45, Y = 47.5, z = KING - NOTCH;
  const crown = 'crown: two V-cuts of 45° across the top, 60 wide and 30 deep, square to each other; chamfer the edges 3 mm';
  const body = (name, section, x0, x1) => b.part({ name, section, loose: p.king === 'solid', poly: [[x0, -Y, 0], [x0, Y, 0], [x0, Y, z], [x0, -Y, z]], n: [1, 0, 0], as: [0, 0, 1], length: KING, remark: crown });
  b.newUnit();
  b.begin('King', p.king === 'solid' ? 'one piece with a sawn crown' : 'two pieces glued face to face, then the crown sawn in');
  if (p.king === 'solid') body('King', '95x95', -X, X);
  else { body('Half of the king', '45x95', -X, 0); body('Half of the king', '45x95', 0, X); b.glueSeamLine([0, -Y + 3, KING / 2], [0, Y - 3, KING / 2]); b.glue(2); }
  for (const s of [-1, 1]) for (const t of [-1, 1]) {
    const x = (/** @type {number} */ q) => s * (X - q), flat = X - NOTCH;
    b.cladding({ name: 'Crown of the king', poly: [[x(0), t > 0 ? Y - flat : -Y, z], [x(X), t > 0 ? Y - flat : -Y, z], [x(flat), t > 0 ? Y - flat : -Y, KING], [x(0), t > 0 ? Y - flat : -Y, KING]], n: [0, 1, 0], as: [1, 0, 0], t: flat, colour: '#e2c48d' });
  }
  b.end();
}

/** Baton i, lying in front: eight-sided from 45 × 45 and sanded, or bought round. */
function baton(p, b, i) {
  const x = (i - 2.5) * 90, y = -480;
  if (p.batons === 'round') {
    const ring = Array.from({ length: 16 }, (_, j) => [(D / 2) * Math.cos((j * Math.PI) / 8), (D / 2) * Math.sin((j * Math.PI) / 8)]);
    b.cladding({ name: 'Baton', poly: ring.map(([u, v]) => [x + u, y - BATON / 2, D / 2 + v]), n: [0, 1, 0], as: [1, 0, 0], t: BATON, colour: '#e0c08a' });
    if (!i) b.article('handrail45', 1, 'six batons of 300 mm: saw square, chamfer the ends 3 mm');
    return;
  }
  b.newUnit();
  const d = b.block({ name: 'Baton', section: '45x45', loose: true, min: [x - 22.5, y - BATON / 2, 0], max: [x + 22.5, y + BATON / 2, 45], remark: 'plane or saw off the four corners, 13 mm from each side, then sand it round' });
  d.round = true;                                                     // shown as it ends up
}

/** Peg i: pointed lath, drawn standing beside the crate. */
function peg(b, i, n) {
  const x = (i - (n - 1) / 2) * 60, y = 440, t = PT / 2;
  b.newUnit();
  b.part({ name: 'Peg', section: '28x45', rip: PT, loose: true, poly: [[x - t, y - t, 60], [x, y - t, 0], [x + t, y - t, 60], [x + t, y - t, PEG], [x - t, y - t, PEG]], n: [0, 1, 0], as: [0, 0, 1], length: PEG, remark: 'sawn to a point over 60 mm; paint the top 50 mm red, so you find it in the grass' });
}

/** Crate of rough boards, open on top, with a hand hole in both ends. */
function carryCrate(b) {
  const { X, Y, H } = CRATE, A = axes(b, { o: [0, 760, 0] });
  b.newUnit();
  const { top, t } = boardBox(A, { X, Y, z0: 0, H, size: '22x95', drain: 8, outside: true, name: 'Crate', extra: { remark: 'rough side in; sand the outside and round over the edges' } });
  for (const s of [-1, 1]) A.hole([s * X, -35, top - 45], [-s, 0, 0], { d: 30, L: t, to: A.p(s * X, 35, top - 45), outsideSize: true, label: 'hand hole (2 × Ø30, saw out between)' });
}

/** Info, messages, sizes, steps. */
function texts(p, b) {
  b.infoLine('In the set', template('1 king, 10 kubbs, 6 batons, {n} pegs', { n: +p.pegs }));
  b.infoLine('Field', '8 × 5 m, smaller for children');
  if (p.crate) b.infoLine('Crate, outside', `${2 * CRATE.X} × ${2 * CRATE.Y} × ${CRATE.H + 22} mm`);
  b.message('info', p.king === 'solid' ? 'Sizes after the championship on Gotland: king 95 × 95 × 300, kubbs 70 × 70 × 150, batons Ø44 × 300.' : 'Sizes: the championship king is 95 × 95 mm, this one 90 × 95 from two planks; nobody notices it on the lawn. Kubbs 70 × 70 × 150 and batons of 300 mm are the real sizes.');
  b.message('info', 'Timber: untreated spruce or pine, nothing pressure-treated: children hold it all afternoon. Let it dry before it goes in the crate. Birch lasts longer if you have it.');
  b.message('warning', 'Safety: nobody stands beside or behind the kubbs while somebody throws; batons fly underhand and end over end, never sideways like a helicopter.');
  b.size('front', [-47.5, 0, 0], [-47.5, 0, KING], 'v', 'left', 0);
  b.size('front', [260 - 35, -200, 0], [260 + 35, -200, 0], 'h', 'lower', 0);
  b.size('front', [295, -200, 0], [295, -200, KH], 'v', 'right', 0);
  b.size('side', [0, -630, 0], [0, -330, 0], 'h', 'lower', 0);
  b.step('Set a stop on the mitre saw and saw ten kubbs of 150 mm in a row; then all pieces of 300 mm with the same setting. Hold short pieces with a clamp, never with your fingers near the blade.');
  if (p.king === 'glued') b.step('Glue the two halves of the king face to face with waterproof glue, clamp them for a night and sand the seam flat.');
  b.step('King: draw a V, 60 mm wide and 30 mm deep, on all four sides of the top. Clamp the king upright in the vice and saw along the lines with a hand saw, first from front to rear, then square to it: four points stay, the crown.');
  b.step(p.batons === 'round' ? 'Saw six batons from the handrail and chamfer the ends.' : 'Batons: plane or saw the four corners off the 45 × 45 in one long piece, 13 mm in from each side, until it has eight equal sides. Saw it into six batons and sand them round enough for your hand.');
  b.step('Pegs: rip the lath to 28 × 28, saw a point on each and paint the tops.');
  if (p.crate) b.step('Crate: glue and screw the walls to the corner posts from inside, then the bottom slats from below. Kubbs go in two deep with their ends together, the king, batons and pegs beside and on top of them.');
  b.step('Chamfer and sand every edge. Oil the set with raw linseed oil if it stays outside; hang the cloths up to dry, they can catch fire by themselves.');
}
