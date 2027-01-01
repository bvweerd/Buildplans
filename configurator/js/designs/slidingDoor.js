// Sliding door on a visible rail in front of a doorway: a portal of legs and a header 45 mm thick on the wall, a leaf of a flat
// frame with tongue-and-groove boards, a soft strip in the gap, floor guide and end stops. The rail set is 2 m long, for a
// leaf of 20–40 mm and at most 100 kg (Habo Retro at Hornbach and Bauhaus, read 2026-12-26).
import { axes } from '../blocks/basis.js';
import { orderHouseFixings } from './houseParts/fixings.js';
import { boardedLeaf } from '../blocks/boarded.js';
import { masonry } from '../blocks/window.js';
import { finishParameter, number } from '../blocks/parameters.js';

const PT = 45, LEG = 95, HEAD = 145, GAP = 10, OVER = 50, RAIL = 2000, MAX_KG = 100;

export default {
  id: 'slidingDoor', name: 'Sliding door on a rail', sv: 'Skjutdörr på skena (loftdörr)', category: 'Doors & windows', outside: false,
  description: 'Sliding door for a doorway without a swinging leaf: board door with a flat frame on a steel rail, in front of a solid wooden portal that carries the rail.',
  parameters: [
    number('openingWidth', 'Width of the doorway', 600, 900, 800, { hint: 'the leaf is 100 mm wider; the rail of 2 m takes doorways up to 900' }),
    number('openingHeight', 'Height of the doorway', 1950, 2150, 2100, { hint: 'from the finished floor' }),
    { id: 'direction', label: 'Slides to the', group: 'Version', type: 'choice', defaultValue: 'right', options: [{ value: 'right', label: 'right' }, { value: 'left', label: 'left' }] },
    { id: 'pattern', label: 'Door pattern', group: 'Version', type: 'choice', defaultValue: 'braces', options: [{ value: 'braces', label: 'frame with Z-braces' }, { value: 'rails', label: 'frame with three rails' }] },
    { id: 'softStrip', label: 'Soft strip in the gap', group: 'Version', type: 'tick', defaultValue: true, hint: 'against light, smell and draught; a sliding door is never as tight as a swinging one' },
    finishParameter('lacquer'),
  ],
  groups: () => ['structural', 'planed', 'tongueGroove'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const s = p.direction === 'right' ? 1 : -1, W = p.openingWidth, H = p.openingHeight;
    // u: from the middle of the doorway to the parking side; v: into the wall (0 = wall)
    const A = axes(b, { u: [s, 0, 0] }), leaf = W + 2 * OVER, c = { p, b, A, W, H, leaf, zh: H + 10, z1: H + 45, front: -PT - GAP - 33 };
    const free = RAIL - W - LEG + 150;                         // wall beside the doorway on the parking side
    masonry(b, { D: 100, opening: [W, 0, H], sides: s > 0 ? [350, free] : [free, 350] });
    portal(c); door(c); orderHouseFixings(b); info(c);
  },
};

/** Legs beside the doorway and a header as long as the rail; everything into the studs. */
function portal(c) {
  const { b, A, W, zh } = c, A0 = A.sub({ o: [0, -50, 0] });          // the wall for orientation is 100 thick, front at −50
  c.A = A0; c.u0 = -W / 2 - LEG; c.u1 = c.u0 + RAIL;
  b.begin('Portal', 'legs and header on the wall, rail on spacers on the header');
  for (const s of [-1, 1]) {
    const a = s < 0 ? -W / 2 - LEG : W / 2;
    A0.block('Portal leg', '45x95', [a, -PT, 0], [a + LEG, 0, zh], { visible: 'front', remark: 'flush with the side of the doorway, over the wall lining; round over the edges (r 3)' });
    for (const f of [0.08, 0.36, 0.64, 0.92]) b.hole({ pos: A0.p(a + LEG / 2, -PT, f * zh), dir: A0.d(0, 1, 0), d: 6, L: PT, label: 'structural screw 6 × 100 into the stud beside the doorway, countersunk and plugged' });
  }
  A0.block('Rail header', '45x145', [c.u0, -PT, zh], [c.u1, 0, zh + HEAD], { visible: 'front', remark: 'on the legs; round over the edges (r 3)' });
  const n = Math.ceil((c.u1 - c.u0 - 120) / 450) + 1;
  for (let i = 0; i < n; i++) for (const z of [35, HEAD - 28]) b.hole({ pos: A0.p(c.u0 + 60 + (i * (c.u1 - c.u0 - 120)) / (n - 1), -PT, zh + z), dir: A0.d(0, 1, 0), d: 8, L: PT, label: 'structural screw 8 × 120 into a stud (find every stud; masonry: plug and frame screw 10 × 140), countersunk and plugged' });
  rail(c);
  b.end();
}

/** The leaf, drawn closed in front of the doorway. */
function door(c) {
  const { p, b, A, leaf, z1, front } = c;
  b.begin('Sliding door', 'flat frame with pocket-hole screws, boards behind it, two hangers with wheels');
  b.newUnit();                                               // it hangs on the hangers, 10 mm from the portal
  const r = boardedLeaf(A, { u0: -leaf / 2, u1: leaf / 2, z0: 12, z1, v: front, size: '21x118', mid: 1000, braces: p.pattern === 'braces', hingeLeft: true });
  // handle on the closing side, 1000 mm high; a flush pull at the back passes the portal
  const uh = -leaf / 2 + 59;
  b.hardware({ id: 'pullHandle', pos: A.p(uh, front, 1080), n: A.d(0, -1, 0), as: [0, 0, 1], size: [200, 25, 4], label: 'door handle', explanation: 'front of the sliding door' });
  b.hardware({ id: 'flushPull', pos: A.p(uh + 50 + 22, r.back - 2, 1080), n: A.d(0, 1, 0), as: [0, 0, 1], size: [120, 40, 2], label: 'flush pull handle', explanation: 'back of the door, let in flush: it has to pass the portal at 10 mm' });
  hangers(c);
  b.end();
  c.kg = r.kg;
}

/** Rail on the header, stops at both ends, the guide on the floor and the soft strips; part of the portal. */
function rail(c) {
  const { p, b, A, zh, front, u0, W } = c, zr = zh + 82, vr = front + 21;
  b.hardware({ id: 'barnRail', pos: A.p(u0 + RAIL / 2, vr, zr), n: A.d(0, -1, 0), as: A.d(1, 0, 0), size: [RAIL - 20, 40, 6], label: 'sliding rail', explanation: 'on spacers on the header against the wall, exactly level; 5 lag screws 8 × 60' });
  for (const x of [120, 535, 990, 1445, 1880]) {
    b.cladding({ name: 'Rail spacer', poly: [[-10, -10], [10, -10], [10, 10], [-10, 10]].map(([a, z]) => A.p(u0 + x + a, vr, zr + z)), n: A.d(0, 1, 0), as: A.d(1, 0, 0), t: -PT - vr, colour: '#2b2b2b', kg: 0 });
    b.hole({ pos: A.p(u0 + x, -PT, zr), dir: A.d(0, 1, 0), d: 6, L: PT - 3, label: 'lag screw of the rail set, 8 × 60 (pre-drill Ø6)' });
  }
  for (const u of [u0 + 25, u0 + RAIL - 25]) b.hardware({ id: 'railStop', pos: A.p(u, vr - 6, zr + 12), n: A.d(0, -1, 0), as: [0, 0, 1], size: [50, 30, 18], label: 'end stop', explanation: 'on the rail against the wall: the door stops 5 mm before the end' });
  b.hardware({ id: 'floorGuide', pos: A.p(W / 2 + LEG / 2, -PT, 14), n: A.d(0, -1, 0), as: A.d(1, 0, 0), size: [50, 28, 52], label: 'floor guide', explanation: 'on the floor beside the doorway against the wall: the leaf runs through it, open and closed' });
  if (p.softStrip) {
    for (const u of [-W / 2 - LEG / 2, W / 2 + LEG / 2 - 25]) b.cladding({ name: 'Soft strip', poly: [[-6, 60], [6, 60], [6, c.H], [-6, c.H]].map(([a, z]) => A.p(u + a, -PT, z)), n: A.d(0, -1, 0), as: [0, 0, 1], t: GAP, colour: '#777777', kg: 0 });
    b.article('sealStrip', 1, 'brush or foam strip on the portal legs, 10 mm high');
  }
}

/** Two hangers with wheels on the stiles, over the rail. */
function hangers({ b, A, leaf, z1, zh, front }) {
  const zr = zh + 82;
  for (const s of [-1, 1]) {
    const u = s * (leaf / 2 - 59);
    b.hardware({ id: 'barnHanger', pos: A.p(u, front, (z1 - 190 + zr + 62) / 2), n: A.d(0, -1, 0), as: [0, 0, 1], size: [zr + 62 - z1 + 190, 40, 5], label: 'hanger with wheel', explanation: 'on the front of the stile, the wheel on the rail against the wall' });
    for (const z of [z1 - 45, z1 - 150]) b.hole({ pos: A.p(u, front, z), dir: A.d(0, 1, 0), d: 11, L: 33, label: 'hole Ø11 for the bolt M10 of the hanger (cap nut countersunk at the back)' });
  }
}

function info(c) {
  const { b, A, W, H, leaf, z1, zh, front, u0, u1, kg } = c, total = kg + 6;
  if (total > MAX_KG) b.message('error', `The door weighs ± ${Math.round(total)} kg: more than the rail carries (${MAX_KG} kg).`);
  // the hangers pull the header down and tip it off the wall: withdrawal of the upper row of screws
  b.bending({ name: 'Rail header between two studs (door + 60 kg hanging on it)', L: 600, t: HEAD, w: PT, n: 1, P: total * 10 + 600 });
  b.size('front', A.p(-W / 2, 0, 0), A.p(W / 2, 0, 0), 'h', 'lower', 0);
  b.size('front', A.p(-leaf / 2, 0, 0), A.p(leaf / 2, 0, 0), 'h', 'lower', 1);
  b.size('front', A.p(u0, 0, zh + HEAD), A.p(u1, 0, zh + HEAD), 'h', 'upper', 0);
  b.size('front', A.p(-leaf / 2, 0, 12), A.p(-leaf / 2, 0, z1), 'v', c.p.direction === 'right' ? 'left' : 'right', 0);
  b.size('front', A.p(u1, 0, 0), A.p(u1, 0, zh + HEAD), 'v', c.p.direction === 'right' ? 'right' : 'left', 0);
  b.size('side', A.p(0, front, 0), A.p(0, 0, 0), 'h', 'lower', 0);
  b.infoLine('Door leaf', `${leaf} × ${Math.round(z1 - 12)} × 33 mm, ± ${Math.round(kg)} kg`);
  b.infoLine('Doorway', `${W} × ${H} mm; free wall beside it at least ${Math.round(u1 - W / 2)} mm`);
  b.infoLine('Height needed above the doorway', `${zh + HEAD - H + 20} mm`);
  b.message('info', `The wall beside the doorway has to be free over ${Math.round(u1 - W / 2)} mm: no switch, socket, skirting thicker than 45 mm or radiator behind the parked door. Screw the header into every stud; plasterboard alone holds nothing.`);
  b.message('info', 'Not for a bathroom, or anywhere sound and smell have to stay inside: a door in front of the wall never closes tightly. Lock: a hook on the inside, if you need one.');
  b.step('Glue and screw the frame of the door flat on a table, with the pocket holes at the back; check the diagonals. Add the braces.');
  b.step('Lay the boards on the back with the smooth side up and screw each one through its tongue into the rails – no glue, the boards have to move. Lacquer the leaf on all sides before you hang it.');
  b.step('Find the studs. Fix the portal legs flush with the doorway, then the header exactly level on top of them, two screws in every stud.');
  b.step('Screw the rail on its spacers to the header, bolt the hangers to the stiles and lift the door on the rail with two people. Turn the anti-lift discs of the set over the rail and fix both end stops.');
  b.step('Set the floor guide so the leaf runs freely 10 mm from the portal, and stick the soft strips on the legs. Fit the handles.');
}
