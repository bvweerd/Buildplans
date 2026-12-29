// Doors over the whole front: a flat frame with boards on the outside, one leaf or a pair. A safety switch cuts the motor as
// soon as the door opens.
import { axes, panel } from '../../../blocks/basis.js';
import { boxShape } from '../../../blocks/roundShape.js';
import { PIR, R45 } from './sizes.js';

const SEAL = 3, W = 70, PAIR_FROM = 900;                    // compressed seal; stiles and rails; widest single leaf
const LIP = 12;                                            // trim in front of the edge of the clear sheet

export function doors(k) {
  const { b, s } = k, X = s.Xo, pair = 2 * X > PAIR_FROM;
  k.leaves = pair ? 2 : 1;
  const A = axes(b, { o: [0, s.y0 - SEAL, 0], v: [0, -1, 0] }), z0 = s.Zb, z1 = s.Zt - 4;
  const zs = [z0, s.Za - W / 2, z1 - W];
  if (pair) { leaf(k, A, { u0: -X, u1: -1.5, z1, zs, side: -1, active: false }); leaf(k, A, { u0: 1.5, u1: X, z1, zs, side: 1, active: true }); }
  else leaf(k, A, { u0: -X, u1: X, z1, zs, side: -1, active: true, single: true });
  // under the header at the free edge of the door that opens first
  b.hardware({ id: 'doorSwitch', pos: [pair ? 90 : s.Xi - 90, s.y0 + 22.5, s.Zt - R45], n: [0, 0, -1], as: [1, 0, 0], size: [80, 30, 25], label: 'door safety switch', explanation: 'in the 24 V feed of the motor itself, not only in the program', colour: '#c9a227' });
  b.article('sealStrip', Math.ceil((2 * (z1 - z0) + 4 * X + (pair ? z1 - z0 : 0)) / 6000), 'round the door opening');
}

function leaf(k, A, { u0, u1, z1, zs, side, active, single = false }) {
  const { b, s, gap } = k, z0 = zs[0];
  b.newUnit();
  b.begin(active ? 'Door' : 'Door (left leaf)', 'stiles and three rails, boards screwed on from inside');
  for (const u of [u0, u1 - W]) A.block('Door stile', '45x70', [u, 0, z0], [u + W, R45, z1]);
  for (const z of zs) {
    A.block('Door rail', '45x70', [u0 + W, 0, z], [u1 - W, R45, z + W]);
    for (const [u, d] of [[u0, 1], [u1, -1]]) for (const dz of [20, 50]) A.screw([u, 22.5, z + dz], [d, 0, 0], { through: W, receive: 300, insertion: 50, type: 'structuralScrew5', label: 'door stile–rail (from the edge, + glue)' });
    b.glue(2);
  }
  // boards up to the top, or up to the window with a lip of 12 mm in front of the sheet
  const zw = zs[1] + W, glazed = k.p.window;
  panel(A, { name: 'Door board', size: '22x95', s: [z0, glazed ? zw + LIP : z1], r: [u0, u1], surface: R45, direction: 'upright', distribution: 'equal', gap, visible: 'front', label: 'door board' });
  if (glazed) windowIn(k, A, { u0, u1, z0: zw, z1 });
  const xh = side * s.Xo, yh = s.y0 - SEAL / 2;
  for (const z of zs) b.hardware({ id: 'exteriorHinge', pos: [xh, yh, z + W / 2], n: [side, 0, 0], as: [0, 0, 1], hingeAxis: [0, 0, 1], pin: [xh, yh, z + W / 2], size: [66, 50, 3], label: 'door hinge', explanation: 'one leaf on the edge of the door, the other on the side of the cabinet' });
  const v = R45 + 22, zh = s.Za + 140;
  if (!single && active) {
    A.block('Cover lath', '21x43', [u0 - 20, v, z0], [u0 + 23, v + 21, z1], { groups: ['planed'], visible: 'front', remark: 'covers the joint between the leaves' });
    for (let i = 0; i < 4; i++) A.screw([u0 + 12, 0, z0 + 35 + (i * (z1 - z0 - 70)) / 3], [0, 1, 0], { through: v, receive: 21, insertion: 13, type: 'structuralScrew5', label: 'cover lath (from inside)' });
  }
  if (active) {
    b.hardware({ id: 'pullHandle', pos: A.p(single ? u1 - 42 : u0 + 54, v, zh), n: [0, -1, 0], as: [0, 0, 1], size: [150, 25, 4], label: 'door handle' });
    if (single) b.hardware({ id: 'pressureLatch', pos: [s.Xo, yh, s.Za - 60], n: [1, 0, 0], as: [0, 1, 0], size: [66, 40, 14], label: 'compression latch', explanation: 'pulls the door on its seal' });
    else b.hardware({ id: 'pressureLatch', pos: A.p(u0 - 20 - 40, v, s.Za - 60), n: [0, -1, 0], as: [1, 0, 0], size: [66, 40, 14], label: 'compression latch', explanation: 'pulls the right leaf on its seal; the hook sits on the right leaf' });
  } else for (const z of [zs[0], zs[2]]) b.hardware({ id: 'towerBolt', pos: A.p(u1 - W / 2, 0, z + W / 2), n: [0, 1, 0], as: [0, 0, 1], size: [60, 30, 2], label: 'door bolt', explanation: 'on the inside, into the sill and the header; open the right leaf first' });
  if (k.cooled) for (const i of glazed ? [0] : [0, 1]) boxShape(b, 'PIR insulation (door)', [u0 + W, s.y0 - SEAL - R45, zs[i] + W], [u1 - W, s.y0 - SEAL - R45 + PIR, zs[i + 1]], '#e8d9a0');
  b.end();
}

/** Window in the upper half of a leaf: trim with a lip outside, two clear sheets with a spacer lath between them. */
function windowIn(k, A, { u0, u1, z0, z1 }) {
  const { b } = k, a = u0 + W, c = u1 - W, zt = z1 - W, w = W + LIP, zl = z0 + LIP;
  const trim = (name, p0, p1) => A.block(name, '22x95', p0, p1, { rip: w, ripCuts: 1, visible: 'front', remark: 'round over the edges' });
  for (const [p0, d] of [[u0, 1], [u1, -1]]) {
    trim('Window trim', [p0, R45, zl], [p0 + d * w, R45 + 22, z1]);
    const m = Math.max(2, Math.ceil((z1 - zl) / 300) + 1);
    for (let i = 0; i < m; i++) for (const du of [18, 52]) A.screw([p0 + d * du, 0, zl + 30 + (i * (z1 - zl - 60)) / (m - 1)], [0, 1, 0], { through: R45, receive: 22, insertion: 15, type: 'woodScrew', label: 'stile–window trim (from inside)' });
  }
  trim('Window trim (top)', [u0 + w, R45, z1 - w], [u1 - w, R45 + 22, z1]);
  for (const u of [u0 + w + 40, u1 - w - 40]) for (const dz of [18, 52]) A.screw([u, 0, z1 - dz], [0, 1, 0], { through: R45, receive: 22, insertion: 15, type: 'woodScrew', label: 'rail–window trim (from inside)' });
  // spacer laths 27 deep between the sheets, against the frame
  const lath = (p0, p1, at, dir) => {
    A.block('Spacer lath', '15x27', p0, p1, { groups: ['planed'], remark: 'the sheets lie against it on both sides, with sealant' });
    for (const q of at) A.screw(q, dir, { through: 15, receive: W, insertion: 25, type: 'woodScrew', label: 'spacer lath–frame' });
  };
  const v0 = 14, v1 = 41, vm = 27.5;
  for (const [u, d] of [[a, 1], [c, -1]]) lath([u, v0, z0], [u + d * 15, v1, zt], [0.15, 0.5, 0.85].map((f) => [u + d * 15, vm, z0 + f * (zt - z0)]), [-d, 0, 0]);
  for (const [z, d] of [[z0, 1], [zt, -1]]) lath([a + 15, v0, z], [c - 15, v1, z + d * 15], [0.15, 0.85].map((f) => [a + f * (c - a), vm, z + d * 15]), [0, 0, -d]);
  for (const v of [v1, v0 - 4]) b.cladding({ name: 'Clear sheet', poly: [A.p(a + 1, v, z0 + 1), A.p(c - 1, v, z0 + 1), A.p(c - 1, v, zt - 1), A.p(a + 1, v, zt - 1)], n: A.d(0, 1, 0), as: [1, 0, 0], t: 4, colour: '#cfe3ea', kg: ((c - a) * (zt - z0) * 4 * 1.2e-6), seeThrough: 0.25 });
  const area = ((c - a) * (zt - z0)) / 1e6;
  k.glass += area;
  b.article('clearSheet4', Math.ceil(area * 2 * 10) / 10, 'two sheets per window, cut 2 mm smaller; sealant round the edges');
}
