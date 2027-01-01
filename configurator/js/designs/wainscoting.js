// Wainscoting: tongue-and-groove boards on battens along a wall, with a skirting board, a capping shelf and optional hooks.
// Every board is screwed through its tongue only, so it can swell and shrink; the gaps at floor and side walls are covered.
import { axes } from '../blocks/basis.js';
import { orderHouseFixings } from './houseParts/fixings.js';
import { tongueBoards } from '../blocks/boarded.js';
import { finishParameter, number } from '../blocks/parameters.js';

const BT = 21, BW = 43, T = 12, FLOOR = 10, END = 8;

export default {
  id: 'wainscoting', name: 'Wainscoting (board panelling)', sv: 'Bröstpanel med pärlspont', category: 'Stairs, walls & floors', outside: false,
  description: 'Half-high wall panelling of beaded tongue-and-groove boards with a skirting board and a capping shelf, screwed out of sight. Optional row of hooks for a hall.',
  parameters: [
    number('width', 'Length of the wall', 800, 5000, 3000),
    number('height', 'Height', 700, 1800, 950, { hint: '900–1000 is usual; 1500–1700 with hooks in a hall' }),
    { id: 'ends', label: 'Ends', group: 'Version', type: 'choice', defaultValue: 'walls', options: [{ value: 'walls', label: 'between two walls' }, { value: 'left', label: 'wall on the left, right end free' }, { value: 'right', label: 'wall on the right, left end free' }, { value: 'free', label: 'both ends free' }] },
    { id: 'shelf', label: 'Capping shelf', group: 'Version', type: 'choice', defaultValue: '69', options: [{ value: '69', label: '69 mm deep' }, { value: '118', label: '118 mm deep (picture shelf)' }] },
    { id: 'hooks', label: 'Row of hooks', group: 'Version', type: 'tick', defaultValue: false, hint: 'on a hook rail under the shelf' },
    finishParameter('lacquer'),
  ],
  groups: () => ['planed', 'joinery', 'structural', 'tongueGroove'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const L = p.width, H = p.height, A = axes(b, { o: [-L / 2, 0, 0], v: [0, -1, 0] });     // v: out of the wall
    const free = { left: ['free', 'right'].includes(p.ends), right: ['free', 'left'].includes(p.ends) };
    const zt = H - BT;
    // battens: behind the skirting, under the shelf and at most 500 mm between them
    const nM = Math.max(0, Math.ceil((zt - 116) / 500) - 1), lo = FLOOR + 20, hi = zt - BW, zs = Array.from({ length: nM + 2 }, (_, i) => Math.round(lo + (i * (hi - lo)) / (nM + 1)));
    const c = { p, b, A, L, H, free, zt, zs, v: BT + T };
    battens(c); boards(c); trim(c); orderHouseFixings(b); info(c);
  },
};

function battens({ b, A, L, zs, free }) {
  b.begin('Battens', 'level on the wall, screwed into every stud');
  const a = free.left ? 0 : END, c = L - (free.right ? 0 : END);
  for (const z of zs) {
    A.block('Batten', '21x43', [a, 0, z], [c, BT, z + BW], { remark: 'level; pack out hollows in the wall' });
    const n = Math.max(2, Math.ceil((c - a - 120) / 600) + 1);
    for (let i = 0; i < n; i++) b.hole({ pos: A.p(a + 60 + (i * (c - a - 120)) / (n - 1), BT, z + BW / 2), dir: A.d(0, -1, 0), d: 5, L: BT, label: 'structural screw 5 × 70 into a stud (masonry: plug)' });
  }
  b.end();
}

function boards({ b, A, L, zt, zs, free }) {
  b.begin('Boards', 'from left to right, plumb, each screwed through its tongue');
  tongueBoards(A, { name: 'Panel board', size: '12x85', u: [free.left ? 0 : END, L - (free.right ? 0 : END)], s: [FLOOR, zt], v: BT, supports: zs.map((z) => z + BW / 2), depth: BT, L: 30, edgeLabel: 'under the corner lath', remark: 'let the boards lie in the room for a week first; no glue' });
  b.end();
}

/** Skirting, laths at the ends, shelf with a lath or a hook rail under it. */
function trim({ p, b, A, L, H, free, zt, zs, v }) {
  b.begin('Skirting and shelf', 'cover the gaps at the floor, the ends and the top');
  const D = +p.shelf, hook = p.hooks;
  const pin = (u, z, t, label) => b.hole({ pos: A.p(u, v + t, z), dir: A.d(0, -1, 0), d: 1.6, L: t + T + 14, label });
  const row = (a, c, max = 600) => { const n = Math.max(2, Math.ceil((c - a - 100) / max) + 1); return Array.from({ length: n }, (_, i) => a + 50 + (i * (c - a - 100)) / (n - 1)); };
  const NAIL = 'finishing nail (dyckert) through a board into the batten, filled';
  A.block('Skirting board', '15x95', [0, v, 0], [L, v + 15, 95], { visible: 'front', remark: 'bevel or round over the top edge; not glued to the boards' });
  for (const u of row(0, L)) pin(u, zs[0] + BW / 2, 15, NAIL);
  const under = hook ? 95 : 33, ends = [[free.left, 0, -1], [free.right, L, 1]];
  for (const [isFree, u, s] of ends) {
    // the lath covers the gap at the wall or the nails in the edge board
    A.block('Corner lath', '12x21', [u, v, 95], [u - s * 21, v + 12, zt - under], { groups: ['joinery'], visible: 'front' });
    for (const z of zs) if (z + BW / 2 > 100 && z + BW / 2 < zt - under - 5) pin(u - s * 14, z + BW / 2, 12, NAIL);
    b.glueSeamLine(A.p(u - s * 10, v, 98), A.p(u - s * 10, v, zt - under - 3)); b.glue(1);
    if (!isFree) continue;
    A.block('End board', '21x69', [u, 0, 0], [u + s * 21, 52, zt], { rip: 52, ripCuts: 1, visible: 'front', remark: 'covers the ends of battens, boards and skirting; round over the edges' });
    for (const z of zs) for (const dz of [12, 31]) b.hole({ pos: A.p(u + s * 21, BT / 2, z + dz), dir: A.d(-s, 0, 0), d: 1.6, L: 60, label: 'finishing nail 1.6 × 60 (dyckert) into the end of the batten, filled' });
  }
  const over = 21 + 12;
  A.block('Capping shelf', D === 69 ? '21x69' : '21x118', [free.left ? -over : 0, 0, zt], [L + (free.right ? over : 0), D, H], { visible: 'upper', remark: 'scribe to the wall; round over the front edge (r 5)' });
  for (const u of row(0, L, 500)) b.hole({ pos: A.p(u, BT / 2, H), dir: [0, 0, -1], d: 1.6, L: 55, label: 'finishing nail 1.6 × 60 (dyckert) into the top batten, filled (+ glue)' });
  if (hook) {
    A.block('Hook rail', '21x95', [0, v, zt - 95], [L, v + BT, zt], { visible: 'front', remark: 'under the shelf; screw the hooks right through into the batten' });
    for (const u of row(0, L)) for (const z of [zt - 12, zt - 33]) pin(u + 25, z, BT, NAIL);
    const n = Math.max(2, Math.round((L - 200) / 200) + 1);
    for (let i = 0; i < n; i++) b.hardware({ id: 'hookSmall', pos: A.p(100 + (i * (L - 200)) / (n - 1), v + BT, zt - 46), n: A.d(0, 1, 0), as: [0, 0, 1], size: [60, 20, 3], label: 'coat hook', explanation: 'on the hook rail: upper screw 4 × 60 into the batten' });
  } else {
    A.block('Shelf lath', '21x33', [0, v, zt - 33], [L, v + BT, zt], { visible: 'front', remark: 'bevel the lower edge' });
    for (const u of row(0, L)) pin(u + 25, zt - 16, BT, NAIL);
  }
  b.glueSeamLine(A.p(3, v + 10, zt), A.p(L - 3, v + 10, zt)); b.glue(2);
  b.article('panelPin', 1, 'skirting, laths and shelf');
  b.end();
}

function info({ p, b, A, L, H, free, v }) {
  const n = Math.ceil((L - (free.left ? 0 : END) - (free.right ? 0 : END)) / 85);
  b.cladding({ name: 'Wall (for orientation)', poly: [[-150, 0], [L + 150, 0], [L + 150, H + 350], [-150, H + 350]].map(([u, z]) => A.p(u, 0, z)), n: A.d(0, -1, 0), as: [1, 0, 0], t: 60, colour: '#cfcfcf', kg: 0 });
  b.size('front', A.p(0, 0, 0), A.p(L, 0, 0), 'h', 'lower', 0);
  b.size('front', A.p(0, 0, 0), A.p(0, 0, H), 'v', 'left', 0);
  b.size('side', A.p(0, 0, H), A.p(0, +p.shelf, H), 'h', 'upper', 0);
  b.infoLine('Boards', `${n} boards with tongue and groove, 85 mm visible width (sold as 12 × 95)`);
  b.infoLine('Depth', `${v} mm, shelf ${p.shelf} mm`);
  b.message('info', 'Pine boards swell and shrink with the seasons, about 1 mm per board: keep 8 mm free at the side walls and 10 mm at the floor, and do not glue the tongues. Paint the tongues before fitting, so no bare edge shows in winter.');
  b.message('info', 'Sockets and switches in the panelling: have an electrician bring the boxes forward to the face of the boards first. Do not cover junction boxes, and leave 100 mm of air round a radiator.');
  b.message('info', 'Outside wall or basement: only on a dry wall. Do not drill through the vapour barrier more than needed and add no insulation behind the panelling without advice: moisture can condense there.');
  b.step('Take off the old skirting. Mark the height level round the room, find the studs and screw the battens level on the wall; pack out hollows.');
  b.step('Work out the boards first: start with a whole board, or with a ripped one when the last board would be narrower than 60 mm.');
  b.step('Set the first board plumb, 8 mm from the wall. Screw every board at 45° through its tongue into each batten and push the next one over it. Check for plumb every five boards.');
  b.step('Fix the corner laths, the skirting board and the shelf with its lath: glue and finishing nails, sunk and filled.');
  b.step(`Sand, prime knots with knot sealer and paint twice.${p.hooks ? ' Screw the hooks on last.' : ''}`);
}
