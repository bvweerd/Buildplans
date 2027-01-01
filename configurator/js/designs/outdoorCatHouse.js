// Insulated sleeping house for a cat that lives (partly) outdoors: the frame of a small house (blocks/hut.js) with EPS between
// the studs and a plywood lining, a raised insulated floor, a small entrance to one side and a lid that lifts off with its own
// insulated ceiling. Inside sizes follow common advice of cat shelter organisations (e.g. Bideawee: at least 30 × 45 × 30 cm,
// entrance 13–15 cm): large enough to turn round, small enough to be warmed by the cat itself. Advice, no rule.
import { axes } from '../blocks/basis.js';
import { hutWalls, liftOffRoof } from '../blocks/hut.js';
import { carryInfo } from '../blocks/moving.js';
import { finishParameter, number } from '../blocks/parameters.js';
import { FLOOR_BOARD as TB, raisedFloor } from '../blocks/raisedFloor.js';
import { rad } from '../core/geo.js';
import { template } from '../language.js';

const S = 45, PLY = 9, SLOPE = 8, DW = 150, DH = 170, SILL = 90, CEIL = 17, PANEL = { groups: ['panel'] };
const EPS_COLOUR = '#f4f4f0';

export default {
  id: 'outdoorCatHouse', name: 'Outdoor cat house', sv: 'Kattkoja', category: 'Animals', outside: true,
  description: 'Insulated sleeping house for an outdoor cat: a small entrance to one side with the sleeping corner beside it, a raised floor, walls and ceiling with insulation behind a smooth lining, and a roof that lifts off for cleaning.',
  parameters: [
    number('width', 'Inside width', 450, 700, 500),
    number('depth', 'Inside depth', 350, 500, 400),
    { id: 'entrance', label: 'Entrance', group: 'Dimensions', type: 'choice', defaultValue: 'left', options: [{ value: 'left', label: 'left in the front' }, { value: 'right', label: 'right in the front' }] },
    finishParameter('linseedPaint'),
  ],
  groups: () => ['structural', 'panel', 'pressureTreated'],
  fixMat: () => 'hotDipGalvanised',
  build(p, b) {
    const X = p.width / 2 + PLY + S, Y = p.depth / 2 + PLY + S;
    const zF = 70 + 70 + TB, ta = Math.tan(rad(SLOPE)), ca = Math.cos(rad(SLOPE)), sa = Math.sin(rad(SLOPE));
    const Hi = 420;                                             // underside of the roof boards above the floor, at the rear
    const zr = (y) => zF + Hi + (Y - y) * ta;
    const k = { b, p, X, Y, zF, ta, ca, sa, zr, slope: SLOPE, zL: zF + Hi - 70 };
    raisedFloor(b, { X, Y, insulated: true, meshNote: 'under the joists, so mice cannot reach the insulation' });
    walls(k); lining(k); roof(k); report(k);
  },
};

function walls(k) {
  const { b, p, X, Y, zF } = k;
  const u0 = p.entrance === 'left' ? -X + 130 : X - 130 - DW;
  k.open = { u0, u1: u0 + DW, z0: zF + SILL, z1: zF + SILL + DH };
  const studsAt = hutWalls(k, { frontAt: [-X, X - S], frontOpenings: [k.open], rearExplanation: 'frame 45 × 45, boards screwed from the inside' });
  // a lath at the height of the top of the lining between the studs of front and rear wall
  b.begin('Lining laths', 'between the studs, carry the top of the lining');
  for (const [list, y, mirror] of /** @type {[number[], number, number][]} */ ([[studsAt.front, -Y, 1], [studsAt.rear, Y - S, -1]])) {
    list.slice(1).forEach((u, i) => {
      const a = list[i] + S, c = u, x0 = Math.min(mirror * a, mirror * c), x1 = Math.max(mirror * a, mirror * c);
      if (c - a < 30) return;
      b.block({ name: 'Lining lath', section: '45x45', groups: ['structural'], min: [x0, y, k.zL - S], max: [x1, y + S, k.zL] });
      // from inside the house, at an angle: between the studs there is no room for a drill
      for (const d of [-1, 1]) b.screw({ pos: [d < 0 ? x0 + 20 : x1 - 20, mirror > 0 ? y + S : y, k.zL - 22.5 + d * 9], dir: [d * Math.SQRT1_2, -mirror * Math.SQRT1_2, 0], through: 28.3, receive: S, insertion: 30, type: 'structuralScrew5', label: 'lining lath–stud (at an angle, from inside)' });
    });
  }
  b.end();
  // insulation between the studs of the four walls
  let m2 = 0;
  const slab = (poly, n, as) => {
    const [a, c, d] = poly, len = (v, w) => Math.hypot(...v.map((x, i) => x - w[i]));
    const area = (len(a, c) * len(c, d)) / 1e6;
    m2 += area;
    b.cladding({ name: 'Insulation EPS 30 mm', poly, n, as, t: 30, colour: EPS_COLOUR, kg: area * 0.6 });
  };
  const z0 = zF + S, z1 = k.zL - S;
  for (const [list, y, dir, mirror] of /** @type {[number[], number, number, number][]} */ ([[studsAt.front, -Y + 7, 1, 1], [studsAt.rear, Y - 7, -1, -1]])) {
    list.slice(1).forEach((u, i) => {
      const a = list[i] + S, c = u;
      if (c - a < 30) return;
      const overDoor = dir > 0 && a >= k.open.u0 - 1 && c <= k.open.u1 + 1;
      const za = overDoor ? k.open.z1 + S : z0;
      if (z1 - za < 30) return;
      slab([[mirror * a, y, za], [mirror * c, y, za], [mirror * c, y, z1], [mirror * a, y, z1]], [0, dir, 0], [1, 0, 0]);
    });
  }
  for (const s of [-1, 1]) slab([[s * (X - 7), -Y + S, z0], [s * (X - 7), Y - S, z0], [s * (X - 7), Y - S, z1], [s * (X - 7), -Y + S, z1]], [-s, 0, 0], [0, 1, 0]);
  b.article('eps30', Math.ceil((m2 + 0.3) * 10) / 10, 'between the studs of the walls and between the laths of the ceiling');
}

/** Smooth lining of plywood on the inside of the frame, in pieces round the entrance. */
function lining(k) {
  const { b, X, Y, zF, open, zL } = k;
  const sheet = (name, min, max) => b.sheet({ name, kind: 'plywood', thickness: PLY, min, max, remark: 'screw every ± 150 mm to the frame, countersink the heads' });
  const screws = (pts, dir) => { for (const pos of pts) b.screw({ pos, dir, through: PLY, receive: S, insertion: 16, type: 'woodScrew', label: 'lining–frame (from inside)' }); };
  b.begin('Lining', 'plywood on the inside of the frame, up to the ceiling');
  const yF = -Y + S, yB = Y - S, xi = X - S, low = zF + 22, high = zL - 22;
  const sides = [-1, 1].map((s) => s * (xi - 30));
  for (const [y, dir] of [[yF, -1], [yB, 1]]) {
    const yi = y - dir * PLY, min = (xa, za) => [xa, Math.min(y, yi), za], max = (xc, zc) => [xc, Math.max(y, yi), zc];
    const face = (xs, zs) => screws(xs.flatMap((x) => zs.map((z) => [x, yi, z])), [0, dir, 0]);
    if (dir > 0) {
      sheet('Lining rear', min(-xi, zF), max(xi, zL));
      face([sides[0], 0, sides[1]], [low, high]);
      continue;
    }
    // front: left and right of the entrance over the full height, a strip below and above it
    sheet('Lining front, left of the entrance', min(-xi, zF), max(open.u0, zL));
    sheet('Lining front, right of the entrance', min(open.u1, zF), max(xi, zL));
    sheet('Lining below the entrance', min(open.u0, zF), max(open.u1, open.z0));
    sheet('Lining above the entrance', min(open.u0, open.z1), max(open.u1, zL));
    face([open.u0 - 22, open.u1 + 22], [low, (zF + zL) / 2, high]);
    face([open.u0 > 0 ? sides[0] : sides[1]], [low, high]);
    face([open.u0 + 30, open.u1 - 30], [open.z0 - 22, open.z1 + 22]);
  }
  // sides between the front and rear lining, onto the bottom rail and a nailing lath at the top
  for (const s of [1, -1]) {
    const x0 = s * (X - S), x1 = x0 - s * PLY, yi = yB - PLY;
    b.block({ name: 'Lining lath', section: '45x45', groups: ['structural'], min: [Math.min(x0, s * X), -yB, zL - S], max: [Math.max(x0, s * X), yB, zL], remark: 'between the front and rear wall' });
    for (const e of [1, -1]) b.screw({ pos: [x0, e * (yB - 21), zL - 22.5], dir: [s * Math.SQRT1_2, e * Math.SQRT1_2, 0], through: 29.7, receive: S, insertion: 28, type: 'structuralScrew5', label: 'lining lath–stud (at an angle, from inside)' });
    sheet('Lining side', [Math.min(x0, x1), -yi, zF], [Math.max(x0, x1), yi, zL]);
    screws([-yi + 40, 0, yi - 40].flatMap((y) => [zF + 22, zL - 22].map((z) => [x1, y, z])), [s, 0, 0]);
  }
  b.end();
}

function roof(k) {
  const { b, X, zr, Y } = k;
  // ceiling: boards under the inner laths, with EPS between the laths
  const ceiling = (r) => {
    const x0 = Math.min(...r.inner), x1 = Math.max(...r.inner) + S, { Q, n, d } = r;
    const rows = Math.ceil((r.sa1 - r.sa0) / 95), w = (r.sa1 - r.sa0) / rows;
    for (let i = 0; i < rows; i++) {
      const s0 = r.sa0 + i * w;
      b.part({ name: 'Ceiling board', section: '17x95', ...PANEL, rip: w < 94.99 ? w : undefined, ripCuts: w < 94.99 ? 1 : 0, poly: [Q(s0, x0, -S - CEIL), Q(s0, x1, -S - CEIL), Q(s0 + w, x1, -S - CEIL), Q(s0 + w, x0, -S - CEIL)], n, as: [1, 0, 0], length: x1 - x0, remark: 'under the insulation, tongue and groove' });
      for (const x of r.inner) for (const f of [0.28, 0.72]) b.screw({ pos: Q(s0 + f * w, x + 22.5, -S - CEIL), dir: n, through: CEIL, receive: S, insertion: 23, type: 'woodScrew', label: 'ceiling board–lath (from below)' });
    }
    const a = x0 + S, c = x1 - S;
    b.cladding({ name: 'Insulation EPS 30 mm', poly: [Q(r.sa0, a, -30), Q(r.sa0, c, -30), Q(r.sa1, c, -30), Q(r.sa1, a, -30)], n, as: d, t: 30, colour: EPS_COLOUR, kg: 0.2 });
  };
  const r = liftOffRoof(k, { inset: PLY + 6, extra: ceiling });
  for (const s of [-1, 1]) b.hardware({ id: 'cabinHook', pos: [s * (X + TB), 0, zr(0) - 70], n: [s, 0, 0], as: [0, 0, 1], size: [90, 20, 3], label: 'casement stay (holds the roof)', explanation: 'eye in the roof lath above, hook on the wall: the wind does not lift the roof' });
  Object.assign(k, { roofM2: r.m2, L: r.L, x1: r.x1, ya: r.ya, ye: r.ye, roofKg: r.m2 * (TB * 0.48 + 4) + 5 });
  k.Y = Y;
}

function report(k) {
  const { b, p, X, Y, zF, zr, open, x1, ya, ye } = k;
  b.bending({ name: 'Floor boards (cat of 8 kg and a hand with a cloth, 40 kg)', L: 480, t: TB, w: 120, n: 1, P: 400 });
  b.bending({ name: 'Roof boards (a dog or child of 40 kg on the roof)', L: 2 * Y, t: TB, w: 120, n: 2, P: 400 });
  b.infoLine('Outside dimension (W × D × H)', `${Math.round(2 * x1)} × ${Math.round(ye - ya)} × ${Math.round(zr(ya) + 25)} mm`);
  carryInfo(b);
  b.infoLine('Inside dimension', template('{w} × {d} mm, about {h} mm high', { w: p.width, d: p.depth, h: k.zL - zF }));
  b.infoLine('Entrance (W × H)', `${DW} × ${DH} mm, threshold ${open.z0 - zF} mm above the floor`);
  b.infoLine('Roof', template('about {kg} kg, lifts off in one piece', { kg: Math.round(k.roofKg) }));
  b.message('info', 'Put a flap of thick rubber or heavy plastic strips in the entrance in winter. Turn the entrance away from the wind, and put the house off the ground in a quiet, dry spot, for instance against the house wall under the eaves.');
  b.message('info', 'Bedding: straw, not blankets or towels – straw stays dry and warm. Replace it when it gets damp and lift the roof off to clean the inside.');
  b.message('info', 'A sleeping house is not a home for the winter on its own: a pet cat needs a warm place indoors too, and food and water that do not freeze. Keep treated timber and paint off the inside.');
  b.size('front', [-x1, 0, zr(ya) + 40], [x1, 0, zr(ya) + 40], 'h', 'upper', 0);
  b.size('front', [-X - TB, 0, 0], [X + TB, 0, 0], 'h', 'lower', 0);
  b.size('front', [open.u0, -Y, open.z0], [open.u1, -Y, open.z0], 'h', 'lower', 1);
  b.size('front', [open.u1, -Y, open.z0], [open.u1, -Y, open.z1], 'v', 'right', 1);
  b.size('front', [x1, 0, 0], [x1, 0, zr(ya)], 'v', 'right', 0);
  b.size('side', [0, -Y - TB, 0], [0, Y + TB, 0], 'h', 'lower', 0);
  b.size('side', [0, ye, 0], [0, ye, zr(ye)], 'v', 'right', 0);
  b.step('Screw rim joists and floor joists together, turn the frame over and staple the mesh under it. Screw the skids on, turn it back, lay the insulation between the joists and screw the floor on.');
  b.step('Build the frames of the front and rear wall flat, stand them on the floor and connect them with the bottom rails and sloping top rails of the two ends.');
  b.step('Screw the outer boards on from the inside; saw the entrance pieces to size first and round the edges of the entrance.');
  b.step('Cut the insulation tight between the studs, push it in and screw the lining over it. Sand the edges of the entrance.');
  b.step('Build the roof upside down: outer laths round the walls, boards screwed through the laths, then the insulation between the inner laths and the ceiling boards under it. Nail on the roofing felt and drip edges.');
  b.step('Paint the outside, lay the straw in, set the roof on and close the two stays.');
}
