// Wide door in a timber-framed wall: a pair of framed leaves made of cladding boards, or a sectional door bought as a set.
import { distribution } from '../basis.js';
import { framedDoor } from '../door.js';

/** Boards round the opening on the cladding: the hinges sit on them, flush with the frame of the leaves. */
function casing(c, A, o) {
  const { b, tF, tP, gap = 0, zV, zC0, PANEL } = c, w = 120, z1 = zV + o.z1, through = 2 * tP + gap, type = gap ? 'structuralScrew5' : 'deckScrew';
  const screw = (u, z) => A.screw([u, -tF - tP, z], [0, 1, 0], { through, receive: 45, insertion: 35, type, label: 'gate casing–stud (through the cladding)' });
  for (const [u0, u1] of [[o.u0 - w, o.u0], [o.u1, o.u1 + w]]) {
    A.block('Gate casing', '22x120', [u0, -tF - tP, zC0], [u1, -tF, z1], PANEL);
    const n = Math.ceil((z1 - zV - 200) / 450) + 1, near = u1 === o.u0 ? -1 : 1, e = u1 === o.u0 ? u1 : u0;
    for (let i = 0; i < n; i++) for (const d of [22, 67]) screw(e + near * d, zV + 100 + (i * (z1 - zV - 180)) / (n - 1));
  }
  A.block('Gate casing (top)', '22x120', [o.u0 - w, -tF - tP, z1], [o.u1 + w, -tF, z1 + w], { ...PANEL, remark: 'over the uprights; bevel the top outwards' });
  const n = Math.ceil((o.u1 - o.u0) / 500) + 1, at = o.above ?? Array.from({ length: n }, (_, i) => o.u0 + (i * (o.u1 - o.u0)) / (n - 1));
  for (const u of at) for (const dz of [50, 80]) screw(u, z1 + dz);
}

/** Pair of framed leaves in opening o; the passive leaf is bolted top and bottom and carries the closing batten. */
export function doubleGate(c, A, o) {
  const { b, tF, tP, zV } = c, vb = -tF + tP, z0 = zV + o.z0 + 12, z1 = zV + o.z1 - 6, um = (o.u0 + o.u1) / 2;
  casing(c, A, o);
  // stops on the jack studs and under the header
  const v0 = vb + 1, lath = (a, e) => A.block('Gate stop', '28x70', a, e, { groups: ['batten'], remark: 'the leaf closes against it' });
  for (const [u, s] of [[o.u0, 1], [o.u1, -1]]) {
    lath([Math.min(u, u + s * 28), v0, z0], [Math.max(u, u + s * 28), v0 + 70, zV + o.z1 - 28]);
    for (let i = 0; i < 6; i++) for (const dv of [-12, 12]) A.screw([u + s * 28, Math.max(v0 + 35, 25) + dv, zV + 100 + (i * (o.z1 - 200)) / 5], [-s, 0, 0], { through: 28, receive: 45, insertion: 35, type: 'structuralScrew5', label: 'gate stop–jack stud' });
  }
  lath([o.u0, v0, zV + o.z1 - 28], [o.u1, v0 + 70, zV + o.z1]);
  for (let i = 0, n = Math.ceil((o.u1 - o.u0) / 450) + 1; i < n; i++) for (const dv of [-12, 12]) A.screw([o.u0 + 60 + (i * (o.u1 - o.u0 - 120)) / (n - 1), Math.max(v0 + 35, 30) + dv, zV + o.z1 - 28], [0, 0, 1], { through: 28, receive: 95, insertion: 35, type: 'structuralScrew5', label: 'gate stop–header' });
  for (const side of [-1, 1]) {
    const u0 = side < 0 ? o.u0 + 5 : um + 2.5, u1 = side < 0 ? um - 2.5 : o.u1 - 5;
    b.begin(`Gate door ${side < 0 ? 'left' : 'right'} ${Math.round(u1 - u0)} × ${Math.round(z1 - z0)}`, 'boards with a frame and braces, screwed from the inside');
    const boards = distribution(u0, u1, 95, 2, 'equal').map((q) => [q.a0, q.a1]);
    const { yF, zK } = framedDoor(A, { u0, u1, z0, z1, v: vb, size: '22x95', boards, boardName: 'Gate board', hingeLeft: side < 0, hingeExplanation: 'on the three rails of each leaf; short leaf on the gate casing, carriage bolts through leaf and frame' });
    for (const z of zK) b.bolt({ pos: A.p(side < 0 ? u0 + 47 : u1 - 47, yF, z + 47), dir: A.d(0, 1, 0), clamp: 44, d: 8, label: 'hinge–gate leaf (nut inside)' });
    const lock = side < 0 ? u1 - 47 : u0 + 47;
    if (side < 0) {
      // closing batten on the back of the passive leaf
      A.block('Closing batten', '28x45', [u1 + 2.5 - 22.5, vb, z0 + 20], [u1 + 2.5 + 22.5, vb + 28, zV + o.z1 - 40], { groups: ['batten'], remark: 'on the passive leaf only; the other leaf closes against it' });
      for (let i = 0; i < 6; i++) A.screw([u1 - 10, vb + 28, z0 + 80 + (i * (z1 - z0 - 200)) / 5], [0, -1, 0], { through: 28, receive: 44, insertion: 30, type: 'deckScrew', label: 'closing batten–gate leaf' });
      for (const z of [z0 + 100, z1 - 130]) b.hardware({ id: 'towerBolt', pos: A.p(lock - 20, vb, z), n: A.d(0, 1, 0), as: A.d(0, 0, 1), size: [100, 30, 3], label: 'sliding bolt', explanation: 'passive leaf, top and bottom' });
    } else b.hardware({ id: 'hasp', pos: A.p(um, yF, zK[1] + 170), n: A.d(0, -1, 0), as: A.d(1, 0, 0), size: [120, 40, 4], label: 'hasp', explanation: 'with padlock, over the seam of both leaves' });
    b.hardware({ id: 'pullHandle', pos: A.p(lock, yF, zK[1] + 320), n: A.d(0, -1, 0), as: A.d(0, 0, 1), size: [150, 25, 4], label: 'door handle' });
    b.end();
  }
}

/** Sectional door as bought: four insulated panels on the inside of the opening, with its rails under the ceiling. */
export function sectionalDoor(c, A, o) {
  const { b, ws, zV } = c, z0 = zV + o.z0, h = (o.z1 - o.z0 + 20) / 4, wide = o.u1 - o.u0 > 2600;
  casing(c, A, o);
  for (let i = 0; i < 4; i++) {
    const p = (u, z) => A.p(u, ws + 14, z);
    b.cladding({ name: 'Sectional garage door (bought)', poly: [p(o.u0 - 20, z0 + i * h + 2), p(o.u1 + 20, z0 + i * h + 2), p(o.u1 + 20, z0 + (i + 1) * h - 2), p(o.u0 - 20, z0 + (i + 1) * h - 2)], n: A.d(0, 1, 0), as: A.d(1, 0, 0), t: 40, colour: '#e9e9e6', kg: ((o.u1 - o.u0) * h * 12) / 1e6 });
  }
  b.article(wide ? 'garageDoor30' : 'garageDoor25', 1, 'bought complete with rails, springs and operator; check its clear width, headroom and side room before framing the opening');
}
