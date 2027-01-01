// Clamping table for gluing panels: pairs of beams keep the boards flat, wedges against steel pins push them together.
import { axes } from '../../blocks/basis.js';
import { roundShape } from '../../blocks/roundShape.js';
import { finishParameter, number } from '../../blocks/parameters.js';

const S = 45, B = 70, T = 21, PIN = 50;                    // beams 45 × 70, strips, pitch of the pin holes
// A pair of wedges is 46 mm wide ± 13 when each slides 50 mm; with the packing strip (half a pitch) they reach every width.
const WEDGE = { L: 180, pair: 46, thin: 11 }, PACK = PIN / 2, DEEP = 55;

export default {
  id: 'panelClampTable', name: 'Clamping table for panels', sv: 'Limbord för skivor', category: 'Workshop', outside: false,
  description: 'Press for gluing boards into a flat panel, such as a table top or a cabinet side. Wedges push the boards together and bolted beams keep them flat, so you need no long clamps.',
  parameters: [
    number('width', 'Widest panel', 300, 1000, 600, { step: 50 }),
    number('length', 'Longest panel', 600, 2400, 1200, { step: 50 }),
    { id: 'base', label: 'Base', group: 'Layout', type: 'choice', defaultValue: 'legs', options: [{ value: 'legs', label: 'With legs' }, { value: 'bench', label: 'Without legs (on a bench)' }] },
    number('height', 'Working height', 700, 950, 850, { isVisible: (p) => p.base === 'legs' }),
    finishParameter('none'),
  ],
  groups: () => ['structural', 'planed'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const A = axes(b), W = p.width / 2, legs = p.base === 'legs', z0 = legs ? p.height - B : S, z1 = z0 + B, L = p.length;
    const n = Math.max(2, Math.round((L - 200) / 350) + 1), X = L / 2, xs = Array.from({ length: n }, (_, i) => -X + 100 + (i * (L - 200)) / (n - 1));
    const yStop = -W - 43, yPin = W + 43 + PACK + WEDGE.pair + 6, yb = [yStop - 40, yPin + 45], y0 = yb[0] - 60, y1 = yb[1] + 60, yr = W - 20;
    const k = { A, b, X, L, W, z0, z1, xs, yr, yPin, yStop };
    if (legs) stand(k); else for (const s of [-1, 1]) A.block('Runner', '45x45', [-X, s * yr - 22.5, 0], [X, s * yr + 22.5, S], { remark: 'keeps the heads of the bolts off the bench' });
    lowerBeams(k, yb, y0, y1);
    for (const x of xs) for (const s of [-1, 1]) for (const d of [-1, 1]) A.screw([x + 12 * d, s * yr + 13 * d, z1], [0, 0, -1], { through: B, receive: legs ? 95 : S, insertion: 30, type: 'structuralScrew5', label: 'lower beam–rail' });
    strips(k);
    upperBeams(k, yb, y0, y1);
    b.bending({ name: 'Upper beam (pressed down with 100 kg)', L: yb[1] - yb[0], t: B, w: S, n: 1, P: 1000 });
    b.message('info', 'The bolts are long enough for boards of 21–45 mm. Lay baking paper or plastic film between the panel and the beams, or you glue the panel to the table.');
    b.message('info', 'Turn the upper beams down only hand-tight, then drive the wedges in, then tighten the nuts. Too much pressure squeezes all the glue out of the seam.');
    b.size('front', [-X, 0, z0], [X, 0, z0], 'h', 'lower', 0);
    b.size('side', [0, y0, z0], [0, y1, z0], 'h', 'lower', 0);
    if (legs) b.size('front', [-X, 0, 0], [-X, 0, z1], 'v', 'left', 0);
    b.infoLine('Largest panel', `${L} × ${p.width} mm, ${n} pairs of beams`);
    b.step('Cut all beams the same length. Clamp each pair together and drill the holes ø11 for the bolts at the same time. Drill the holes ø12 for the pins in the lower ones, 55 mm deep with a stop on the drill.');
    if (legs) b.step('Bolt the legs to the long rails and screw the cross rails between them. Check it for square.');
    b.step(`Lay the lower beams on the ${legs ? 'long rails' : 'runners'}, in line along a straight board, and screw them on. They have to lie in one plane: a twist here comes back in every panel.`);
    b.step('Screw the stop on top along a taut line. Put the bolts in from below. The upper beams come off for every panel and go back on with a wing nut and a large washer.');
    b.step('Wax all faces that touch the glue. Gluing: boards against the stop, strip against the last board, pins in the nearest holes, the packing strip when the wedges are too thin, and the wedges driven in two by two.');
  },
};

function lowerBeams({ A, b, xs, W, yPin, z0, z1 }, yb, y0, y1) {
  b.begin('Lower beams', 'screwed down in one plane, with a row of blind holes for the pins');
  for (const x of xs) {
    A.block('Lower beam', '45x70', [x - S / 2, y0, z0], [x + S / 2, y1, z1], { remark: 'the best edge up: dead straight' });
    for (const y of yb) b.hole({ pos: [x, y, z0], dir: [0, 0, 1], d: 11, L: B, label: 'hole Ø11 for the long bolt' });
    for (let y = yPin; y > -W + 200; y -= PIN) b.hole({ pos: [x, y, z1], dir: [0, 0, -1], d: 12, L: DEEP, label: `hole Ø12, ${DEEP} mm deep for a pin` });
  }
  b.end();
}

/** Last of all: the stop is screwed on and the panel is laid in while the top is still open. */
function upperBeams({ A, b, xs, z0, z1 }, yb, y0, y1) {
  b.begin('Upper beams', 'loose on long bolts with wing nuts');
  for (const x of xs) {
    A.block('Upper beam', '45x70', [x - S / 2, y0, z1 + T], [x + S / 2, y1, z1 + T + B], { loose: true, remark: 'plane the underside 1 mm hollow towards the ends, so it also presses in the middle' });
    for (const y of yb) {
      b.hole({ pos: [x, y, z1 + T], dir: [0, 0, 1], d: 11, L: B, label: 'hole Ø11 for the long bolt' });
      roundShape(b, 'Bolt M10 × 200', [x, y, z0 - 6], 2, 5, 200, '#9aa0a4');
      roundShape(b, 'Wing nut', [x, y, z1 + T + B], 2, 14, 9, '#8d9499');
      b.article('longBolt10', 1, 'through a pair of beams, head at the bottom');
      b.article('wingNut10', 1, 'on the bolts of the upper beams');
    }
  }
  b.end();
}

function strips({ A, b, X, xs, W, z1, yPin, yStop }) {
  b.begin('Stop, strip and wedges', 'the panel lies between the stop and the loose strip');
  A.block('Stop', '21x43', [-X, yStop, z1], [X, yStop + 43, z1 + T], { remark: 'dead straight' });
  for (const x of xs) for (const d of [-10, 10]) A.screw([x + d, yStop + 21.5 + d, z1 + T], [0, 0, -1], { through: T, receive: B, insertion: 29, type: 'woodScrew', label: 'stop–lower beam' });
  A.block('Loose strip', '21x43', [-X, W, z1], [X, W + 43, z1 + T], { loose: true, remark: 'protects the last board and spreads the pressure' });
  A.block('Packing strip', '21x43', [-X, W + 43, z1], [X, W + 43 + PACK, z1 + T], { rip: PACK, loose: true, remark: 'in or out: together with the wedges it bridges the distance between two holes' });
  const y = W + 43 + PACK, h = WEDGE.L / 2, c = WEDGE.pair, e = WEDGE.thin;
  for (const x of xs) {
    const wedge = (/** @type {number[][]} */ q) => A.part('Wedge', '21x95', q.map(([u, v]) => [x + u, y + v, z1]), [0, 0, 1], [1, 0, 0], { length: WEDGE.L, rip: c - e, loose: true, remark: `${c - e} mm wide at one end and ${e} mm at the other; two from one piece sawn at a slant` });
    wedge([[-h, 0], [h, 0], [h, e], [-h, c - e]]);
    wedge([[-h, c - e], [h, e], [h, c], [-h, c]]);
    roundShape(b, 'Steel pin Ø12', [x, yPin, z1], 2, 6, T - 1, '#9aa0a4');
  }
  b.article('roundBar12', Math.ceil((xs.length * 78) / 100) / 10, `${xs.length} pins of ${DEEP + T - 1} mm, sawn and filed smooth; they stay below the upper beams`);
  b.end();
}

function stand({ A, b, X, yr, z0, xs }) {
  b.begin('Stand', 'legs bolted inside the long rails, with cross rails');
  const xl = X - 60, zl = 180;
  for (const s of [-1, 1]) {
    const v = [s * yr - 22.5, s * yr + 22.5], inner = s > 0 ? [v[0] - S, v[0]] : [v[1], v[1] + S];
    for (const z of [z0 - 95, zl]) A.block(z === zl ? 'Lower rail' : 'Long rail', '45x95', [-X, v[0], z], [X, v[1], z + 95]);
    for (const e of [-1, 1]) {
      A.block('Leg', '45x95', [e * xl, inner[0], 0], [e * (xl - 95), inner[1], z0 - 2], { remark: 'round over the bottom edges' });
      for (const z of [z0 - 95, zl]) for (const [d, h] of [[-20, 59], [20, 28]]) b.bolt({ pos: [e * (xl - 47.5) + d, s * (yr + 22.5), z + h], dir: [0, -s, 0], clamp: 90, d: 8, label: 'rail–leg' });
    }
  }
  const yi = yr - 22.5;
  for (const e of [-1, 1]) for (const z of [z0 - 200, zl + 110]) {
    A.block('Cross rail', '45x95', [e * (xl - 95), -yi, z], [e * (xl - 140), yi, z + 95]);
    for (const s of [-1, 1]) for (const h of [25, 70]) A.screw([e * (xl - 140), s * (yi - 22.5), z + h], [e, 0, 0], { through: S, receive: 95, insertion: 50, type: 'structuralScrew5', label: 'cross rail–leg' });
  }
  b.end();
}
