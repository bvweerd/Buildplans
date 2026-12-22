// Zandbak met zitrand en deksel in twee helften.
import { distributeBoards } from '../blocks/distribute.js';
import { axes, cornerCleat, cornerLaths } from '../blocks/basis.js';
import { WOOD_OUTSIDE_PANEL, finishParameter, fixMatParameter, number, speciesParameter } from '../blocks/parameters.js';
import { lid, gripHole } from '../blocks/lid.js';

// ===================================================================== zandbak
export const sandpit = { // #32
  id: 'sandpit', name: 'Sandpit with seat edge and lid', sv: 'Sandlåda med lock', category: 'Garden & patio', outside: true,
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
    // wanden
    for (let r = 0; r < p.rows; r++) {
      const z0 = r * w, zc = z0 + w / 2;
      for (const s of [1, -1]) {
        const y0 = s > 0 ? Y - t : -Y;
        b.block({ name: 'Long wall board', section: pl, min: [-X, y0, z0], max: [X, y0 + t, z0 + w] });
        const x0 = s > 0 ? X - t : -X;
        b.block({ name: 'Short wall board', section: pl, min: [x0, -Y + t, z0], max: [x0 + t, Y - t, z0 + w] });
        // van binnenuit door de hoekpaal in de wand (geen schroefkoppen buiten); lang en kort op verschillende hoogte,
        // zodat ze in de paal niet kruisen
        for (const sx of [1, -1]) for (const dz of [-45, 25]) {
          b.screw({ pos: [sx * (X - t - 22.5), s * (Y - t - 45), zc + dz], dir: [0, s, 0], through: 45, insertion: t - 8, type: 'structuralScrew5', label: 'corner post–long wall (from inside)' });
          b.screw({ pos: [s * (X - t - 45), sx * (Y - t - 22.5), zc + dz + 20], dir: [s, 0, 0], through: 45, insertion: t - 8, type: 'structuralScrew5', label: 'corner post–short wall (from inside)' });
        }
      }
    }
    for (const sx of [1, -1]) for (const sy of [1, -1]) {
      const x0 = sx > 0 ? X - t - 45 : -X + t, y0 = sy > 0 ? Y - t - 45 : -Y + t;
      b.block({ name: 'Corner post', section: post, min: [x0, y0, 0], max: [x0 + 45, y0 + 45, Hw] });
    }
    // hoeklatten over de kopse kanten van de lange wandplanken (kist-les)
    const tl = cornerLaths(b, { L: 2 * X, B: 2 * Y, t, pp: 45, z0: 0, z1: Hw, size: '28x45' });
    b.glue(2);
    // zitrand met verstekhoeken (20 mm overstek voorbij wanden en hoeklatten)
    const ov = 20, Xo = X + tl + ov, Yo = Y + ov, Xi = Xo - w, Yi = Yo - w;
    const edge = (name, pts, as, L) => b.part({ name, visible: 'upper', section: pl, poly: pts.map(([x, y]) => [x, y, Hw]), n: [0, 0, 1], as, length: L, angleA: 45, angleB: 45, remark: 'mitre 45°, round the edges' });
    edge('Long seat rim', [[-Xo, -Yo], [Xo, -Yo], [Xi, -Yi], [-Xi, -Yi]], [1, 0, 0], 2 * Xo);
    edge('Long seat rim', [[-Xi, Yi], [Xi, Yi], [Xo, Yo], [-Xo, Yo]], [1, 0, 0], 2 * Xo);
    edge('Short seat rim', [[-Xo, -Yo], [-Xi, -Yi], [-Xi, Yi], [-Xo, Yo]], [0, 1, 0], 2 * Yo);
    edge('Short seat rim', [[Xo, -Yo], [Xo, Yo], [Xi, Yi], [Xi, -Yi]], [0, 1, 0], 2 * Yo);
    // hoekbalkjes (läkt 28 × 45, bouwsteen hoekbalkje) binnen langs de bovenkant van de wanden, tussen de hoekpalen:
    // de zitrand wordt van onderaf door het balkje geschroefd – geen schroef in de zitting, geen lange schroef door de wand
    const nx = Math.max(2, Math.round(2 * X / 400)), ny = Math.max(2, Math.round(2 * Y / 400));
    for (const s of [1, -1]) {
      const lang = cornerCleat(axes(b), { name: 'Long corner cleat', u0: -X + t + 45, u1: X - t - 45, v: s * (Y - t), side: -s, z: Hw, receive: t, label: 'corner cleat–wall (+ glue)' });
      const short = cornerCleat(axes(b, { u: [0, 1, 0], v: [1, 0, 0] }), { name: 'Short corner cleat', u0: -Y + t + 45, u1: Y - t - 45, v: s * (X - t), side: -s, z: Hw, receive: t, label: 'corner cleat–wall (+ glue)' });
      for (let i = 0; i <= nx; i++) lang.lower(-X + 120 + (i * (2 * X - 240)) / nx, { receive: t, label: 'seat rim–corner cleat (from below, + glue)' });
      for (let i = 0; i <= ny; i++) short.lower(-Y + 120 + (i * (2 * Y - 240)) / ny, { receive: t, label: 'seat rim–corner cleat (from below, + glue)' });
    }
    b.glue(4);
    // deksel: twee helften, planken over de breedte op twee klampen
    if (p.lid) {
      const lp = '34x145', g = 5, zD = Hw + t;
      const A = axes(b, { u: [0, 1, 0], v: [1, 0, 0] });   // u langs de planken (y), v over de breedte van het deksel (x)
      for (const s of [-1, 1]) {
        // deksel ligt op de zitrand maar laat aan de kopse kanten 60 mm rand vrij: zo ligt ook de buitenste
        // plank nog over de klampen (die binnen de rand vallen) en is elke plank vastgeschroefd
        const Xd = Xi + Math.max(0, w - 60);
        const xa = s < 0 ? -Xd : 3, xb = s < 0 ? -3 : Xd;
        const pls = s < 0 ? distributeBoards(xa, xb, 145, g, 70) : distributeBoards(xa, xb, 145, g, 70).map((q) => ({ a0: xa + xb - q.a1, a1: xa + xb - q.a0, rip: q.rip }));
        const cy = [-(Yi - 70), Yi - 70];
        const kx0 = s < 0 ? -Xi + 15 : 20, kx1 = s < 0 ? -20 : Xi - 15;
        // klampen plat (28 × 70) onder de planken, binnen de zitrand; planken van onderaf door de klampen geschroefd
        b.begin('Lid half', 'boards on two ledges (screwed from below); the ledges fall inside the seat rim');
        const { t: tl } = lid(A, { size: lp, s: [-Yo, Yo], boards: pls, surface: zD, ledges: cy.map((c) => c - 35), kv: [kx0, kx1], ledgeSize: '28x70', flat: true, outside: true });
        // greepgat midden in de binnenste plank (bij de naad tussen de helften): de helft in balans optillen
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
    b.step('Dig the sandpit 3–5 cm in, lay weed fabric and set the box level.');
    b.step('Screw the seat rim onto walls and posts (fit the mitres first), round over all edges and sand splinter-free.');
    if (p.lid) b.step('Build the two lid halves: boards on two ledges (ledges inside the seat rim), screwed from below through the ledges: no screw heads on top. Round the edges.');
  },
};

export default sandpit;
