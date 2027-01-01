// Sandpit with a seat rim and a lid in two halves.
import { distributeBoards } from '../blocks/distribute.js';
import { axes, cornerCleat, cornerLaths } from '../blocks/basis.js';
import { WOOD_OUTSIDE_PANEL, finishParameter, fixMatParameter, number, speciesParameter } from '../blocks/parameters.js';
import { lid, gripHole } from '../blocks/lid.js';
import { ownWeight } from '../blocks/wallHanging.js';

// ===================================================================== sandpit
export const sandpit = { // #32
  id: 'sandpit', name: 'Sandpit with seat edge and lid', sv: 'Sandlåda med lock', category: 'Play', outside: true,
  description: 'Sandpit of decking boards with corner posts, a wide seat rim with mitred corners and a lid in two halves (keeps cats and leaves out).',
  parameters: [
    { id: 'length', label: 'Length', group: 'Dimensions', type: 'number', unit: 'mm', min: 1000, max: 2400, step: 10, defaultValue: 1500 },
    { id: 'width', label: 'Width', group: 'Dimensions', type: 'number', unit: 'mm', min: 1000, max: 2000, step: 10, defaultValue: 1500 },
    { id: 'rows', label: 'Board rows (height)', group: 'Dimensions', type: 'number', min: 2, max: 4, step: 1, defaultValue: 2, hint: '145 mm per row' },
    { id: 'lid', label: 'Lid', group: 'Dimensions', type: 'tick', defaultValue: true },
    speciesParameter(WOOD_OUTSIDE_PANEL), fixMatParameter('hotDipGalvanised'),
    finishParameter('none'),
  ],
  groups: (p) => WOOD_OUTSIDE_PANEL[p.material].groups,
  build(p, b) {
    const X = p.length / 2, Y = p.width / 2, t = 28, w = 145, Hw = p.rows * w;
    const pl = '28x145', post = '45x45';
    for (const sx of [1, -1]) for (const sy of [1, -1]) {
      const x0 = sx > 0 ? X - t - 45 : -X + t, y0 = sy > 0 ? Y - t - 45 : -Y + t;
      b.block({ name: 'Corner post', section: post, min: [x0, y0, 0], max: [x0 + 45, y0 + 45, Hw] });
    }
    // walls
    for (let r = 0; r < p.rows; r++) {
      const z0 = r * w, zc = z0 + w / 2;
      for (const s of [1, -1]) {
        const y0 = s > 0 ? Y - t : -Y;
        b.block({ name: 'Long wall board', section: pl, min: [-X, y0, z0], max: [X, y0 + t, z0 + w] });
        const x0 = s > 0 ? X - t : -X;
        b.block({ name: 'Short wall board', section: pl, min: [x0, -Y + t, z0], max: [x0 + t, Y - t, z0 + w] });
        // from the inside through the corner post into the wall (no screw heads outside); long and short at different heights, so they do not cross
        // in the post
        for (const sx of [1, -1]) for (const dz of [-45, 25]) {
          b.screw({ pos: [sx * (X - t - 22.5), s * (Y - t - 45), zc + dz], dir: [0, s, 0], through: 45, insertion: t - 8, type: 'structuralScrew5', label: 'corner post–long wall (from inside)' });
          b.screw({ pos: [s * (X - t - 45), sx * (Y - t - 22.5), zc + dz + 20], dir: [s, 0, 0], through: 45, insertion: t - 8, type: 'structuralScrew5', label: 'corner post–short wall (from inside)' });
        }
      }
    }
    // corner laths over the end grain of the long wall boards (chest lesson)
    const tl = cornerLaths(b, { L: 2 * X, B: 2 * Y, t, pp: 45, z0: 0, z1: Hw, size: '28x45' });
    b.glue(2);
    // corner cleats (läkt 28 × 45, block cornerCleat) inside along the top of the walls, between the corner posts: the seat rim is screwed from
    // below through the cleat – no screw in the seat, no long screw through the wall
    const nx = Math.max(2, Math.round(2 * X / 400)), ny = Math.max(2, Math.round(2 * Y / 400));
    for (const s of [1, -1]) {
      const lang = cornerCleat(axes(b), { name: 'Long corner cleat', u0: -X + t + 45, u1: X - t - 45, v: s * (Y - t), side: -s, z: Hw, receive: t, label: 'corner cleat–wall (+ glue)' });
      const short = cornerCleat(axes(b, { u: [0, 1, 0], v: [1, 0, 0] }), { name: 'Short corner cleat', u0: -Y + t + 45, u1: Y - t - 45, v: s * (X - t), side: -s, z: Hw, receive: t, label: 'corner cleat–wall (+ glue)' });
      for (let i = 0; i <= nx; i++) lang.lower(-X + 120 + (i * (2 * X - 240)) / nx, { receive: t, label: 'seat rim–corner cleat (from below, + glue)' });
      for (let i = 0; i <= ny; i++) short.lower(-Y + 120 + (i * (2 * Y - 240)) / ny, { receive: t, label: 'seat rim–corner cleat (from below, + glue)' });
    }
    b.glue(4);
    // seat rim with mitred corners (20 mm overhang past walls and corner laths)
    const ov = 20, Xo = X + tl + ov, Yo = Y + ov, Xi = Xo - w, Yi = Yo - w;
    const edge = (name, pts, as, L) => b.part({ name, visible: 'upper', section: pl, poly: pts.map(([x, y]) => [x, y, Hw]), n: [0, 0, 1], as, length: L, angleA: 45, angleB: 45, remark: 'mitre 45°, round the edges' });
    edge('Long seat rim', [[-Xo, -Yo], [Xo, -Yo], [Xi, -Yi], [-Xi, -Yi]], [1, 0, 0], 2 * Xo);
    edge('Long seat rim', [[-Xi, Yi], [Xi, Yi], [Xo, Yo], [-Xo, Yo]], [1, 0, 0], 2 * Xo);
    edge('Short seat rim', [[-Xo, -Yo], [-Xi, -Yi], [-Xi, Yi], [-Xo, Yo]], [0, 1, 0], 2 * Yo);
    edge('Short seat rim', [[Xo, -Yo], [Xo, Yo], [Xi, Yi], [Xi, -Yi]], [0, 1, 0], 2 * Yo);
    const kg = ownWeight(b);
    // lid: two halves, boards across the width on two ledges
    if (p.lid) {
      const lp = '34x145', g = 5, zD = Hw + t;
      const A = axes(b, { u: [0, 1, 0], v: [1, 0, 0] });   // u along the boards (y), v over the width of the lid (x)
      for (const s of [-1, 1]) {
        // the lid lies on the seat rim but leaves 60 mm of rim free at the ends: so the outer board still lies over the ledges (which fall inside
        // the rim) and every board is screwed
        const Xd = Xi + Math.max(0, w - 60);
        const xa = s < 0 ? -Xd : 3, xb = s < 0 ? -3 : Xd;
        const pls = s < 0 ? distributeBoards(xa, xb, 145, g, 70) : distributeBoards(xa, xb, 145, g, 70).map((q) => ({ a0: xa + xb - q.a1, a1: xa + xb - q.a0, rip: q.rip }));
        const cy = [-(Yi - 70), Yi - 70];
        const kx0 = s < 0 ? -Xi + 15 : 20, kx1 = s < 0 ? -20 : Xi - 15;
        // ledges flat (28 × 70) under the boards, inside the seat rim; boards screwed from below through the ledges
        b.begin('Lid half', 'boards on two ledges (screwed from below); the ledges fall inside the seat rim');
        const { t: tl } = lid(A, { size: lp, s: [-Yo, Yo], boards: pls, surface: zD, ledges: cy.map((c) => c - 35), kv: [kx0, kx1], ledgeSize: '28x70', flat: true, outside: true });
        // grip hole in the middle of the inner board (at the seam between the halves): lift the half in balance
        const qi = pls.reduce((a, q) => (Math.abs(q.a0 + q.a1) < Math.abs(a.a0 + a.a1) ? q : a));
        gripHole(A, { pos: [0, (qi.a0 + qi.a1) / 2, zD + tl], L: tl });
        b.end();
        b.bending({ name: 'Lid board (child of 25 kg sitting on it)', L: 2 * Yi + w, t: tl, w: Math.min(...pls.map((q) => q.a1 - q.a0)), n: 1, P: 250 });
      }
      b.infoLine('Lid', 'two loose halves, each with a hand hole; the ledges fall inside the seat rim so the lid does not shift');
      b.message('info', 'The lid is a cover, not a play floor: do not stand or jump on it.');
    }
    b.bending({ name: 'Seat rim (adult sitting on it)', L: 2 * Xi, t: w, w: t, n: 1, P: 100 });
    b.message('info', 'Lay weed membrane (markduk) under the sand: weeds stay away and water runs off. Fill with play sand (± ' + Math.round((2 * X - 2 * t) * (2 * Y - 2 * t) * (Hw - 50) * 1e-9 * 1000) + ' litres).');
    b.size('front', [-Xo, 0, Hw + t], [Xo, 0, Hw + t], 'h', 'upper', 0);
    b.size('front', [-Xo, 0, 0], [-Xo, 0, Hw + t], 'v', 'left', 0);
    b.size('side', [0, -Yo, Hw + t], [0, Yo, Hw + t], 'h', 'upper', 0);
    b.infoLine('Outside dimension', `${2 * Xo} × ${2 * Yo} × ${Hw + t + (p.lid ? t : 0)} mm`);
    b.step('Cut wall boards, corner posts and seat rim pieces (mitre 45° on the mitre saw – cut a test corner).');
    b.step('Screw the long wall boards on from inside through the corner posts, then the short walls between them (2 screws per board per post). Check the diagonals.');
    b.step('Glue and screw a corner trim 28 × 45 on the short wall at every corner, flush with the long wall, from inside through the corner post: no end grain and no screw heads on the outside.');
    b.step('Glue and screw the corner cleats inside along the top of the walls. Lay the seat rim upside down on a flat floor (fit the mitres first), set the box upside down on it and screw the rim on through the cleats. Round over all edges and sand splinter-free.');
    b.step(`Dig a bed 3–5 cm deep and lay the weed fabric. Turn the box over with ${Math.max(2, Math.ceil(kg / 25))} people (± ${Math.round(kg)} kg) and set it level.`);
    if (p.lid) b.step('Build the two lid halves: boards on two ledges (ledges inside the seat rim), screwed from below through the ledges: no screw heads on top. Round the edges.');
  },
};

export default sandpit;
