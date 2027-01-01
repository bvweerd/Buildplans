// Room divider (folding screen): panels hinged to each other that stand in a zigzag. Every panel is a frame of 45 × 45 stiles with
// a double set of rails; the slats are glued between the two rails, so both sides look the same and no screw is visible.
import { axes } from '../blocks/basis.js';
import { dowelJoint } from '../blocks/dowel.js';
import { finishParameter, number } from '../blocks/parameters.js';
import { parseSize } from '../core/catalogue.js';
import { rad } from '../core/geo.js';

const ST = 45, RAIL = '15x69', T = 15, WR = 69, CAP = 21;   // 3 × 15 = the thickness of the stile
const FILL = {
  narrow: { size: '15x27', gap: 20, label: 'Narrow slats 27 mm, half open' },
  wide: { size: '15x69', gap: 12, label: 'Wide slats 69 mm with a small gap' },
  closed: { size: '15x95', gap: 2, label: 'Closed (boards 95 mm)' },
};

export default {
  id: 'roomDivider', name: 'Room divider (folding screen)', sv: 'Rumsavdelare / vikskärm', category: 'Living room', outside: false,
  description: 'Folding screen of hinged panels with slats, the same on both sides. Folds flat against the wall.',
  parameters: [
    number('height', 'Height', 1200, 2000, 1700),
    number('panelWidth', 'Width per panel', 350, 700, 500),
    { id: 'panels', label: 'Number of panels', group: 'Layout', type: 'number', min: 3, max: 6, step: 1, defaultValue: 3 },
    { id: 'fold', label: 'Angle of each panel to the wall', group: 'Layout', type: 'number', unit: '°', min: 15, max: 45, step: 1, defaultValue: 30, hint: 'more angle = stands more firmly' },
    { id: 'fill', label: 'Filling', group: 'Layout', type: 'choice', defaultValue: 'narrow', options: Object.entries(FILL).map(([value, f]) => ({ value, label: f.label })) },
    finishParameter('furnitureOil'),
  ],
  groups: () => ['planed', 'structural'],
  fixMat: () => 'galvanised',
  build,
};

function build(p, b) {
  const a = rad(p.fold), w = p.panelWidth, H = p.height, n = p.panels;
  const add = (q, d, s) => q.map((v, i) => v + d[i] * s);
  const uv = (i) => { const s = i % 2 ? -a : a; return { u: [Math.cos(s), Math.sin(s), 0], v: [-Math.sin(s), Math.cos(s), 0] }; };
  // width along the wall, to put the middle at x = 0
  const total = n * (w * Math.cos(a) + ST * Math.sin(a)), depth = w * Math.sin(a);
  let o = [-total / 2 + ST * Math.sin(a), -(depth + ST * Math.cos(a)) / 2, 0], pin = null;
  for (let i = 0; i < n; i++) {
    const { u, v } = uv(i);
    // peak joints (after an even panel) turn on the face v = 0, valley joints on the face v = 45: the pin is a shared corner
    if (pin) o = i % 2 ? pin : add(pin, v, -ST);
    const A = axes(b, { o, u, v });
    const asm = b.begin('Panel', 'two stiles, double rails with the slats glued between them, and a cap');
    makePanel(b, A, p);
    b.end();
    const face = i % 2 ? ST : 0;
    const next = A.p(w, face, 0);
    if (i > 0) hinges(A, i - 1, i % 2 ? 0 : ST, 0, asm);      // leaf on the start stile
    if (i < n - 1) hinges(A, i, face, w, asm);                 // leaf on the end stile
    pin = next;
  }

  /** Leaves of the three hinges of joint j on this panel, at u = `at` (0 or w), on the face v = face. */
  function hinges(A, j, face, at, asm) {
    const out = face ? 1 : -1, first = at > 0;
    for (const z of [180, H / 2, H - 180]) b.hardware({
      id: 'hinge75', count: first ? 1 : 0, leafId: asm, group: `joint ${j + 1}${first ? 'a' : 'b'}`, pos: A.p(at ? at - 17.5 : 17.5, face, z), n: A.d(0, out, 0), as: [0, 0, 1],
      hingeAxis: [0, 0, 1], pin: A.p(at, face, z), size: [75, 35, 2], label: 'hinge 75', explanation: 'joint between two panels: alternately on one side and on the other, so the screen folds like a harmonica',
    });
  }

  const D = depth + ST * Math.cos(a), X = total / 2;
  // light furniture on edges of 45 mm: a nudge of 1 kg at the top is what a zigzag screen can take
  b.tilt({ name: 'a nudge of 1 kg at the top', P: 10, armLoad: H, armWeight: D / 2, advice: 'Give the panels more angle, or make them wider or lower.' });
  b.message('info', 'A folding screen stands by its zigzag only: never set it up straight. With small children or pets, fix the outer panel to the wall with a hinge.');
  b.size('front', [-X, 0, H], [X, 0, H], 'h', 'upper', 0);
  b.size('front', [-X, 0, 0], [-X, 0, H], 'v', 'left', 0);
  b.size('side', [0, -D / 2, H], [0, D / 2, H], 'h', 'upper', 0);
  b.infoLine('Outside dimension (W × D × H)', `${Math.round(total)} × ${Math.round(D)} × ${H} mm`);
  b.infoLine('Folded', `${w} × ${n * (ST + 5)} mm, ${H} mm high`);
  b.step('Cut stiles, rails, slats and caps to length. Drill the dowel holes Ø6 in the ends of the rails and in the stiles with a dowel jig, and sand everything; between the slats you cannot reach it later.');
  b.step('Panel: glue all rails (front and back) with their dowels to one stile. Slide the slats between the rails from the open side, with glue on both faces, and set them with spacers. Then glue on the second stile and clamp; check that the diagonals are equal.');
  b.step('Glue the cap with a dowel on each stile. Round over all edges.');
  b.step('Lay two panels flat on each other and screw three hinges to the stiles. Turn the pile over for the next joint: the hinges sit alternately on one side and on the other.');
  b.article('feltPads', 1, 'under the stiles');
  b.step('Finish according to the finishing list, stick felt under the stiles and set the screen up in a zigzag.');
}

/** One panel in its own axes: u = width, v = thickness (0–45), z = up. */
function makePanel(b, A, p) {
  const w = p.panelWidth, H = p.height, z1 = H - CAP, f = FILL[p.fill], { w: ws } = parseSize(f.size), wi = w - 2 * ST;
  const rect = (name, size, [u0, u1], v, [z0, zt], along, extra = {}) => A.part(name, size, [[u0, v, z0], [u1, v, z0], [u1, v, zt], [u0, v, zt]], [0, 1, 0], along, extra);
  const levels = [80, z1 - WR]; if (H > 1300) levels.splice(1, 0, (80 + z1 - WR) / 2);
  for (const u0 of [0, w - ST]) rect('Stile', '45x45', [u0, u0 + ST], 0, [0, z1], [0, 0, 1], { remark: `lower edge of the rails at ${levels.map(Math.round).join(' / ')} mm` });
  for (const z0 of levels) for (const v of [0, 2 * T]) {
    rect('Rail', RAIL, [ST, w - ST], v, [z0, z0 + WR], [1, 0, 0]);
    for (const s of [-1, 1]) {
      const u = s < 0 ? ST : w - ST, vm = v + T / 2;
      dowelJoint(b, { at: [15, WR - 15].map((dz) => A.p(u, vm, z0 + dz)), dir: A.d(s, 0, 0), d: 6, L: 30, seam: [A.p(u, vm, z0 + 3), A.p(u, vm, z0 + WR - 3)], label: 'rail–stile' });
    }
  }
  // slats evenly spaced, the gap at the stiles the same as between them; closed: whole boards, ripped equally
  const n = p.fill === 'closed' ? Math.ceil((wi - f.gap) / (ws + f.gap)) : Math.max(1, Math.round((wi - f.gap) / (ws + f.gap)));
  const wl = p.fill === 'closed' ? (wi - (n + 1) * f.gap) / n : ws, g = (wi - n * wl) / (n + 1);
  for (let i = 0; i < n; i++) {
    const u0 = ST + g + i * (wl + g), rip = wl < ws - 0.01 ? { rip: wl, ripCuts: 1 } : {};
    rect('Slat', f.size, [u0, u0 + wl], T, [80, z1], [0, 0, 1], rip);
    for (const z0 of levels) for (const v of [T, 2 * T]) b.glueSeamLine(A.p(u0 + wl / 2, v, z0 + 4), A.p(u0 + wl / 2, v, z0 + WR - 4));
  }
  b.glue(Math.ceil((n * levels.length) / 4));                 // small faces of ± 27 × 69
  // cap over stiles, rails and slats
  A.part('Cap', '21x43', [[0, 1, z1], [w, 1, z1], [w, 44, z1], [0, 44, z1]], [0, 0, 1], [1, 0, 0], { visible: 'upper', remark: 'round over the edges' });
  for (const u of [ST / 2, w - ST / 2]) dowelJoint(b, { at: [A.p(u, ST / 2, z1)], dir: [0, 0, 1], d: 8, L: 40, into: 14, seam: [A.p(u - 18, ST / 2, z1), A.p(u + 18, ST / 2, z1)], label: 'cap–stile' });
  b.glueSeamLine(A.p(ST + 5, T / 2, z1), A.p(w - ST - 5, T / 2, z1));
}
