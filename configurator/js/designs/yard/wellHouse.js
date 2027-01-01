// House over a pump or over a well that already has its own approved cover. Posts and rails with upright boards, a lid of
// boards with EPDM and a skirt that hinges up and locks, and on request 45 mm PIR in the walls and lid. It is deliberately
// NOT a well cover: a timber lid rots from below in the damp of a well without anyone seeing it (ordningslagen 3 kap. 5 §;
// Boverket: covers must take people jumping on them and not be opened by young children). The well keeps its own locked,
// tight cover of concrete, composite or steel; this house keeps the pump dry and out of sight above it.
import { axes, bevelledSurface } from '../../blocks/basis.js';
import { equalBoards } from '../../blocks/distribute.js';
import { hinge } from '../../blocks/lid.js';
import { WOOD_OUTSIDE_PANEL, finishParameter, fixMatParameter, number, speciesParameter, snowParameter } from '../../blocks/parameters.js';
import { lathWall, postFrame, smallRoof } from '../../blocks/postBox.js';

const P = 45, T = 22, LH = 95, SKIRT = 28, PITCH = (8 * Math.PI) / 180;

export default {
  id: 'wellHouse', name: 'Pump house over a secured well', sv: 'Pumphus över säkrad brunn', category: 'Outbuildings', outside: true,
  description: 'House for a pump or pressure tank, or to stand over a well that already has its own approved, locked cover: boarded walls, a lid that hinges up and locks, insulated on request. It is not a well cover and does not replace one.',
  parameters: [
    number('width', 'Inside width', 700, 1400, 900), number('depth', 'Inside depth', 600, 1400, 800), number('height', 'Inside height (front)', 400, 1100, 700),
    { id: 'insulation', label: 'Insulation', group: 'Layout', type: 'choice', defaultValue: 'pir', options: [{ value: 'pir', label: 'PIR 45 mm in walls and lid (pump)' }, { value: 'none', label: 'none' }] },
    snowParameter(), speciesParameter(WOOD_OUTSIDE_PANEL), fixMatParameter('hotDipGalvanised'), finishParameter('linseedPaint'),
  ],
  groups: (p) => WOOD_OUTSIDE_PANEL[p.material].groups,
  build(p, b) {
    const warm = p.insulation === 'pir', X = p.width / 2 + P, D = p.depth + 2 * P, yv = -D / 2, ya = D / 2, ca = Math.cos(PITCH), sa = Math.sin(PITCH), tan = Math.tan(PITCH);
    // tops of the walls and frame: the lid lies flat on them, falling to the rear
    const zT = (y) => p.height + P + (ya - y) * tan;
    const k = { b, p, warm, X, D, yv, ya, ca, sa, tan, zT };
    walls(k);
    lockBlock(k);
    if (warm) insulate(k);
    lid(k);
    feet(k);
    checks(k);
  },
};

function walls({ b, p, X, yv, ya, zT }) {
  const mid = p.height > 800 ? [Math.round(p.height / 2)] : [];
  b.begin('Frame', 'posts with a bottom and top rail on every side');
  postFrame(b, { X, yv, ya, zT, rail: '45x45', sides: [0, ...mid], front: { top: true, z: [0, ...mid] }, rear: { top: true, z: [0, ...mid] } });
  b.end();
  b.begin('Walls', 'upright boards, screwed from inside through the rails');
  const rows = (y) => [22, ...mid.map((z) => z + 22), zT(y) - 23];
  for (const s of [-1, 1]) lathWall(axes(b, { o: [s * X, 0, 0], u: [0, 1, 0], v: [s, 0, 0] }), { name: 'Side board', size: '22x95', u0: yv, u1: ya, z0: 15, top: zT, rows: (y) => rows(Math.min(Math.max(y, yv), ya)), gap: 1, closed: true });
  lathWall(axes(b, { o: [0, yv, 0], u: [1, 0, 0], v: [0, -1, 0] }), { name: 'Front board', size: '22x95', u0: -X - T, u1: X + T, z0: 15, top: () => zT(yv), rows: () => rows(yv), gap: 1, closed: true, within: [-X, X] });
  lathWall(axes(b, { o: [0, ya, 0], u: [1, 0, 0], v: [0, 1, 0] }), { name: 'Rear board', size: '22x95', u0: -X - T, u1: X + T, z0: 15, top: () => zT(ya + T), rows: () => rows(ya), gap: 1, closed: true, within: [-X, X] });
  b.end();
}

/** PIR between the posts in the bays of every wall, closed on the inside with boards 17 × 95. */
function insulate({ b, X, yv, ya, zT }) {
  const xi = X - P, yi0 = yv + P, yi1 = ya - P;
  const pir = (poly, n, m2) => { b.cladding({ name: 'PIR insulation 45 mm', poly, n, as: [0, 0, 1], t: P, colour: '#e9e3b8', kg: m2 * 1.5 }); b.article('pir45', Math.ceil(m2 * 1.15 * 10) / 10, 'walls and lid, with cutting waste'); };
  for (const [y, z] of [[yv, zT(yi0) - P], [yi1, zT(ya) - P]]) pir([[-xi, y, P], [xi, y, P], [xi, y, z], [-xi, y, z]], [0, 1, 0], (2 * xi * (z - P)) / 1e6);
  for (const s of [-1, 1]) pir([[s * X, yi0, P], [s * X, yi1, P], [s * X, yi1, zT(yi1) - P - 2], [s * X, yi0, zT(yi0) - P - 2]].map((q) => [q[0] - (s > 0 ? P : 0), q[1], q[2]]), [1, 0, 0], ((yi1 - yi0) * (zT(0) - 2 * P)) / 1e6);
  b.begin('Lining', 'boards on the inside of the frame over the insulation');
  const boards = (name, a, c, at, rows) => {
    const n = Math.ceil((c - a) / 95), w = (c - a) / n;
    for (let i = 0; i < n; i++) {
      const u0 = a + i * w, u1 = u0 + w, part = at(u0, u1);
      b.part({ name, section: '17x95', groups: ['panel'], ...part, rip: w < 94.99 ? w : undefined, ripCuts: 1 });
      for (const u of w >= 70 ? [u0 + 18, u1 - 18] : [(u0 + u1) / 2]) for (const [pos, dir] of rows(u)) b.screw({ pos, dir, through: 17, receive: P, insertion: 24, type: 'woodScrew', label: 'lining board–rail' });
    }
  };
  // front and rear between the posts, the sides between those linings
  for (const [y, s] of [[yi0, 1], [yi1, -1]]) {
    const top = zT(s > 0 ? yi0 + 17 : ya) - 2;
    boards('Lining board', -xi, xi, (u0, u1) => ({ poly: [[u0, y, 0], [u1, y, 0], [u1, y, top], [u0, y, top]], n: [0, s, 0], as: [0, 0, 1], length: top }),
      (x) => [22, top - 24].map((z) => [[x, y + s * 17, z], [0, -s, 0]]));
  }
  for (const s of [-1, 1]) {
    const x = s * xi;
    boards('Side lining board', yi0 + 17, yi1 - 17, (u0, u1) => ({ poly: [[x, u0, 0], [x, u1, 0], [x, u1, zT(u1) - 2], [x, u0, zT(u0) - 2]], n: [-s, 0, 0], as: [0, 0, 1], length: zT(u0) - 2 }),
      (y) => [22, zT(y) - 30].map((z) => [[x - s * 17, y, z], [s, 0, 0]]));
  }
  b.end();
}

/** Block for the staple of the hasp on the front wall, flush with the skirt of the lid. Its bolts go in before the insulation: the nuts are inside, so nobody takes the lock off from outside. */
function lockBlock({ b, X, yv, ca, zT }) {
  const zLow = zT(yv) + LH / ca - (LH + 45) / ca - 6, yBlock = yv - T - 28, boards = equalBoards(-X - T, X + T, 95, 1);
  // clear of the seams between the boards
  const clear = (/** @type {number} */ x) => { const [a, c] = boards.find(([, e]) => e > x) ?? boards[0]; return Math.min(Math.max(x, a + 22), c - 22); };
  b.begin('Lock block', 'block for the staple of the hasp, bolted through the front boards');
  b.block({ name: 'Staple block', section: '28x145', rip: 95, ripCuts: 1, min: [-105, yBlock, zLow - 95], max: [105, yv - T, zLow] });
  for (const x of [-45, 45]) b.bolt({ pos: [clear(x), yBlock, zLow - 60], dir: [0, 1, 0], clamp: 28 + T, d: 8, label: 'staple block–front board (nut inside)' });
  b.end();
}

/** Lid: boarding with EPDM on ledges 45 × 95 that lie on the walls, a skirt on the front and sides, hinges at the rear. */
function lid(k) {
  const { b, p, warm, X, yv, ya, zT, ca, sa } = k, dir = [0, ca, -sa], n = [0, sa, ca];
  const y0 = yv - T - 3 - SKIRT, y1 = ya + T, Ls = (y1 - y0) / ca, xo = X + T + 3;           // xo: inside of the side skirts
  const o = [0, y0, zT(y0) + LH / ca];
  const Q = bevelledSurface(o, dir, n), sOf = (y) => (y - y0) / ca, xR = xo + SKIRT + 12;
  b.begin('Lid', 'ledges, boarding with EPDM, skirt, handle and hinges');
  const first = sOf(yv - T), last = Ls - P, nK = Math.max(3, Math.ceil((last - first) / 390) + 1);
  const sk = Array.from({ length: nK }, (_, i) => first + (i * (last - first)) / (nK - 1));
  for (const [i, s] of sk.entries()) b.part({ name: i === 0 ? 'Front lid ledge' : i === nK - 1 ? 'Rear lid ledge' : 'Lid ledge', section: '45x95', poly: [Q(s, -xo, -LH), Q(s, xo, -LH), Q(s, xo, 0), Q(s, -xo, 0)], n: dir, as: [1, 0, 0], length: 2 * xo, remark: 'on edge, lies on the walls' });
  if (warm) {
    for (let i = 0; i + 1 < nK; i++) {
      const s0 = sk[i] + P, s1 = sk[i + 1];
      b.cladding({ name: 'PIR insulation 45 mm', poly: [Q(s0, -X + P, -P), Q(s0, X - P, -P), Q(s1, X - P, -P), Q(s1, -X + P, -P)], n, as: [1, 0, 0], t: P, colour: '#e9e3b8', kg: 0.6 });
    }
    b.article('pir45', Math.ceil(((2 * X * (last - first)) / 1e6) * 10) / 10, 'walls and lid, with cutting waste');
    b.article('puGlue', 1, 'insulation in the lid, glued under the boarding');
  }
  smallRoof(b, Q, { Ls, x0: -xR, x1: xR, n, dir, supports: sk.map((s) => s + P / 2), from: -xo, to: xo, down: true, label: 'roof boarding–lid ledge' });
  // skirt: front across, sides along the slope
  const zs = LH + 45;
  b.part({ name: 'Front skirt', section: '28x145', poly: [Q(0, -xo - SKIRT, -zs), Q(0, xo + SKIRT, -zs), Q(0, xo + SKIRT, 0), Q(0, -xo - SKIRT, 0)], n: dir, as: [1, 0, 0], length: 2 * (xo + SKIRT), rip: zs < 144.9 ? zs : undefined, ripCuts: 1 });
  for (const x of [-xo + 30, -100, 100, xo - 30]) b.screw({ pos: Q(0, x, -LH / 2), dir, through: SKIRT, receive: P, insertion: 30, type: 'deckScrew', label: 'front skirt–front ledge' });
  for (const e of [-1, 1]) {
    const a = e < 0 ? -xo - SKIRT : xo, c = a + SKIRT;
    b.part({ name: 'Side skirt', section: '28x145', poly: [Q(SKIRT, a, -zs), Q(Ls, a, -zs), Q(Ls, a, 0), Q(SKIRT, a, 0)], n: [1, 0, 0], as: dir, length: Ls - SKIRT, rip: zs < 144.9 ? zs : undefined, ripCuts: 1 });
    for (const s of sk) for (const h of [-70, -25]) b.screw({ pos: Q(s + P / 2, e < 0 ? a : c, h), dir: [-e, 0, 0], through: SKIRT, receive: 2 * xo, insertion: 40, type: 'structuralScrew5', label: 'side skirt–lid ledge' });
  }
  b.end();
  b.hardware({ id: 'hasp', pos: Q(0, 0, -zs + 45), n: dir.map((v) => -v), as: [0, 0, -1], size: [140, 40, 4], label: 'hasp', explanation: 'hinge part on the skirt, staple on the block; close it with a padlock' });
  b.article('padlock', 1, 'for the hasp');
  b.hardware({ id: 'pullHandle', pos: Q(0, xo / 2, -LH / 2), n: dir.map((v) => -v), as: [1, 0, 0], size: [150, 25, 4], label: 'lid handle' });
  for (const s of [-1, 1]) hinge(b, { kind: 'teeHinge', pos: [s * (X - 120), y1, zT(ya) - 22], n: [0, 1, 0], as: [1, 0, 0], hingeAxis: [1, 0, 0], explanation: 'one leaf on the rear wall, the other on the rear lid ledge' });
  for (const s of [-1, 1]) b.hardware({ id: 'lidStay', count: s > 0 ? 1 : 0, pos: [s * (X - P), 0, zT(0) - 70], n: [-s, 0, 0], as: [0, 1, 0], size: [140, 25, 4], label: 'lid stay (gas strut)', explanation: 'one on each side: holds the lid open' });
  k.Q = Q; k.sk = sk; k.Ls = Ls; k.xR = xR; k.y0 = y0; k.y1 = y1; k.xo = xo;
}

/** Brackets that hold the house to the slab, on the inside of the side bottom rails. */
function feet({ b, warm, X, yv, ya }) {
  const x = X - P - (warm ? 17 : 0);                              // on the lining when there is one: the screws go on into the rail
  for (const s of [-1, 1]) for (const y of [yv + 120, ya - 120]) b.hardware({ id: 'footingAnchor40', pos: [s * x, y, 20], n: [-s, 0, 0], as: [0, 1, 0], size: [90, 40, 2.5], label: 'anchor bottom rail on the slab', explanation: 'angle anchor on the inside of each side: anchor screws into the bottom rail, 1 concrete screw in the slab' });
  b.article('concreteScrew', 4, 'the brackets on the slab');
}

function checks(k) {
  const { b, p, warm, X, D, yv, zT, Q, sk, xo, xR, y0, y1 } = k;
  b.bending({ name: 'Lid ledge (an adult standing on the lid)', L: 2 * X - P, t: LH, w: P, n: 1, P: 1500, duration: 'short' });
  b.bending({ name: 'Lid ledge (snow on the lid)', L: 2 * X - P, t: LH, w: P, n: 1, P: 0.625 * +p.snow * 0.8 * 1000 * 0.45 * (2 * X / 1000), duration: 'medium' });
  b.bending({ name: 'Boarding (a foot between two ledges, 100 kg)', L: sk[1] - sk[0], t: 20, w: 95, n: 2, P: 1000 });
  const kg = Math.round((4 * xR * (y1 - y0) * 20 + sk.length * 2 * xo * P * LH * 2) / 1e9 * 500 * 0.6 + 4);
  b.infoLine('Lid weight', `± ${kg} kg`);
  b.message('info', 'This house is not a well cover. An open or weakly covered well must first get its own approved, tight and locked cover of concrete, composite or steel, anchored so children cannot move it (ordningslagen 3 kap. 5 §). Ask the municipality if you are unsure.');
  if (warm) b.message('info', 'Insulation only delays the frost. In a hard winter the pipes must lie below the frost line or be drained, or an electrician fits a frost heater.');
  b.message('info', 'Stand it on a level slab or ring of paving that leaves the well cover free, with a strip of roofing felt under the bottom rails. Drill holes for pipes and cables and seal them; keep surface water away from the well.');
  b.message('info', 'Keep it locked and take the key out. Do not let children sit or play on the lid.');
  b.size('front', [-X - T, 0, 0], [X + T, 0, 0], 'h', 'lower', 0);
  b.size('front', [-xR, 0, 0], [xR, 0, 0], 'h', 'lower', 1);
  b.size('front', [-X - T, 0, 0], [-X - T, 0, zT(yv)], 'v', 'left', 0);
  b.size('side', [0, yv - T, 0], [0, D / 2 + T, 0], 'h', 'lower', 0);
  b.size('side', [0, y0, 0], [0, y0, Q(0, 0, 20)[2]], 'v', 'left', 0);
  b.infoLine('Outside dimension', `${Math.round(2 * xR)} × ${Math.round(y1 - y0)} × ${Math.round(Q(0, 0, 25)[2])} mm`);
  b.infoLine('Inside', `${p.width} × ${p.depth} × ${p.height} mm`);
  b.step('Check the well cover first: approved, whole, tight, locked and anchored. Without that, do not build this over a well.');
  b.step('Make two side frames of posts and rails, join them with the front and rear rails and check the diagonals.');
  b.step('Screw the boards on from inside, 15 mm clear of the slab. Bolt the block for the padlock to the front, with the nuts inside.' + (warm ? ' Cut the insulation tight into the bays and close it with the lining boards.' : ''));
  b.step('Make the lid upside down: ledges, then the boarding, the skirt and the EPDM with its drip edge.' + (warm ? ' Glue the insulation between the ledges.' : ''));
  b.step('Set the house on its slab, fix the brackets, hang the lid on the hinges and fit the stays, the hasp and the padlock.');
}
