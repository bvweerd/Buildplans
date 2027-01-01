// Indoor pen on legs for guinea pigs: a large floor at a height where you can reach in, low walls and a mesh lid when there is a cat or dog
// in the house. A liner protects the plywood.
import { axes } from '../../blocks/basis.js';
import { boardBox, meshLid } from '../../blocks/boardBox.js';
import { finishParameter, number } from '../../blocks/parameters.js';

const ST = 12, L = 45, R = 70;                               // floor; legs and rails 45 × 70

export default {
  id: 'petCage', name: 'Guinea pig pen on legs', sv: 'Marsvinsbur på ben', category: 'Animals', outside: false,
  description: 'Roomy indoor pen for two or more guinea pigs, at table height so children can reach in and look over the edge. Much larger than a cage from the shop.',
  parameters: [
    number('length', 'Length', 1200, 1800, 1500, { step: 50 }), number('width', 'Depth', 600, 800, 700, { hint: 'against a wall 700 mm is as far as you can reach' }),
    number('wall', 'Height of the walls', 250, 400, 340), number('floor', 'Floor above the ground', 250, 650, 450),
    { id: 'lid', label: 'Mesh lid', group: 'Options', type: 'tick', defaultValue: false, hint: 'needed with a cat or dog in the house' },
    finishParameter('lacquer'),
  ],
  groups: () => ['planed', 'structural'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const A = axes(b), X = p.length / 2, Y = p.width / 2, F = p.floor, H = p.wall;
    base({ b, A, X, Y, zc: F - ST });
    b.begin('Pen', 'boards round short posts, screwed from inside');
    const box = boardBox(A, { X, Y, z0: F, H, size: '21x118', bottom: false, mid: 1, low: p.lid ? 50 : 0, name: 'Pen' });
    b.end();
    const k = { p, b, A, X, Y, F, H, box };
    foot(k);
    if (p.lid) b.newUnit();
    if (p.lid) meshLid(A, { X, Y, z: box.top, xi: box.xi, yi: box.yi, mesh: 'weldedMesh' });
    finish(k);
  },
};

/** Table frame: four legs inside a ring of rails, a bearer in the middle and the plywood floor on top. */
function base({ b, A, X, Y, zc }) {
  b.begin('Base', 'four legs inside a ring of rails, plywood on top');
  const z = zc - R, xi = X - L, yi = Y - L;
  for (const d of [-1, 1]) {
    A.block('Long rail', '45x70', [-X, d * Y, z], [X, d * yi, zc]);
    A.block('End rail', '45x70', [d * X, -yi, z], [d * xi, yi, zc]);
    for (const e of [-1, 1]) {
      A.block('Leg', '45x70', [d * xi, e * yi, 0], [d * (xi - R), e * (yi - L), zc]);
      for (const [du, dz] of [[18, 20], [52, 50]]) A.screw([d * (xi - du), e * (yi - L), z + dz], [0, e, 0], { through: L, receive: L, insertion: 33, type: 'structuralScrew6', label: 'leg–long rail (from inside)' });
      for (const dz of [14, 36]) A.screw([d * (xi - R), e * (yi - L / 2), z + dz], [d, 0, 0], { through: R, receive: L, insertion: 30, type: 'structuralScrew6', label: 'leg–end rail (from inside)' });
    }
    for (const dz of [20, 50]) A.screw([0, d * Y, z + dz], [0, -d, 0], { through: L, receive: 300, insertion: 65, type: 'structuralScrew5', label: 'long rail–bearer (sunk, filled)' });
  }
  A.block('Floor bearer', '45x70', [-L / 2, -yi, z], [L / 2, yi, zc]);
  b.sheet({ name: 'Floor', kind: 'birchPlywood', thickness: ST, min: [-X, -Y, zc], max: [X, Y, zc + ST] });
  for (const d of [-1, 1]) for (let i = 0; i < 6; i++) A.screw([-X + 130 + (i * (2 * X - 260)) / 5, d * (Y - 36), zc + ST], [0, 0, -1], { through: ST, receive: R, insertion: 28, type: 'woodScrew', label: 'floor–rail' });
  for (const v of [-0.5, 0, 0.5]) A.screw([0, v * yi, zc + ST], [0, 0, -1], { through: ST, receive: R, insertion: 28, type: 'woodScrew', label: 'floor–bearer' });
  b.end();
}

/** Laths inside along the foot of the walls: they hold the pen on its floor, and the liner folds over them. */
function foot({ b, A, F, box: { xi, yi } }) {
  const p = 45, h = 33;
  b.begin('Foot laths', 'screwed to the walls and down through the floor', { perKind: true });
  const lath = (/** @type {(u: number, v: number, z: number) => number[]} */ q, a, e, v, dir) => {
    A.block('Foot lath', '21x33', q(a, v, F), q(e, v - 21, F + h));
    const n = Math.max(2, Math.ceil((e - a - 120) / 350) + 1);
    for (let i = 0; i < n; i++) {
      const u = a + 60 + (i * (e - a - 120)) / (n - 1);
      A.screw(q(u, v - 21, F + h / 2), dir, { through: 21, receive: 21, insertion: 14, type: 'woodScrew', label: 'foot lath–wall (+ glue)' });
      A.screw(q(u + 25, v - 10.5, F + h), [0, 0, -1], { through: h, receive: 60, insertion: 27, type: 'woodScrew', label: 'foot lath–floor' });
    }
    b.glue(1);
  };
  for (const d of [-1, 1]) {
    for (const [a, e] of [[-xi + p, -p / 2], [p / 2, xi - p]]) lath((u, v, z) => [u, d * v, z], a, e, yi, [0, d, 0]);
    lath((u, v, z) => [d * v, u, z], -yi + p, yi - p, xi, [d, 0, 0]);
  }
  b.end();
}

function finish({ p, b, X, Y, F, H, box }) {
  const area = (4 * box.xi * box.yi) / 1e6, liner = ((2 * box.xi + 300) * (2 * box.yi + 300)) / 1e6;
  b.article('cageLiner', Math.ceil(liner * 10) / 10, 'in one piece, folded up 150 mm along the walls; or a shop tray of plastic');
  b.bending({ name: 'Floor (child of 30 kg climbing in)', L: 0.9 * Y, t: ST, w: 400, P: 300 });
  b.tilt({ name: 'child of 30 kg hanging on the edge', P: 300, armLoad: 10, armWeight: Y, advice: 'Make the pen deeper, or fix it to the wall.' });
  b.infoLine('Outside dimension (L × D × H)', `${p.length} × ${p.width} × ${Math.round(box.top + (p.lid ? 42 : 0))} mm`);
  b.infoLine('Floor', `${area.toFixed(2)} m², walls ${H} mm above it`);
  b.message('info', 'Guinea pigs live in pairs or groups. The smallest floor allowed in Sweden is in SJVFS 2019:15 (Jordbruksverket): check it for the number you keep. More floor is always better than more height.');
  b.message('info', 'Give every animal its own hiding place with two exits, hay in a rack, and water. Stand the pen out of the sun and the draught, not next to the television.');
  b.message('info', 'Gnawing: leave the inside unpainted or use a finish that is safe for toys (EN 71-3), and no treated timber. Check the edge of the liner every week.');
  if (!p.lid) b.message('info', 'Without a lid a cat or dog gets in: choose the mesh lid when you have one. Guinea pigs themselves do not jump over a wall of 250 mm.');
  b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
  b.size('front', [-X, 0, 0], [-X, 0, F], 'v', 'left', 0);
  b.size('front', [-X, 0, F], [-X, 0, F + H], 'v', 'left', 0);
  b.size('side', [0, -Y, 0], [0, Y, 0], 'h', 'lower', 0);
  b.step('Cut the legs, rails and boards. Screw the legs inside the long rails, then the end rails and the bearer between them. Check the diagonals.');
  b.step('Screw the plywood on the rails and lacquer it twice, the edges too.');
  b.step('Screw the walls round the short posts from inside, on a flat floor. Stand the pen on the base and screw the foot laths to the walls and down into the floor.');
  b.step('Lay the liner over the floor, fold it over the foot laths up the walls and fix it with staples along its edge or a bead of sanitary silicone.');
  b.step('Round over every edge the children lean on, stick felt under the legs and let everything air for two weeks before the animals move in.');
}
