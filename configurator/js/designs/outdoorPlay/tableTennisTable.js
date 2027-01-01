// Table tennis table for outdoors in two halves that stand on their own and are bolted together under the net. The game needs a
// flat top: film-faced plywood on cross rails at most 450 mm apart, screwed from below through corner cleats.
import { axes, cornerCleat } from '../../blocks/basis.js';
import { balance, rollInfo } from '../../blocks/moving.js';
import { WOOD_OUTSIDE, finishParameter, fixMatParameter, number, speciesParameter } from '../../blocks/parameters.js';
import { boxShape, roundShape } from '../../blocks/roundShape.js';
import { everyShapes } from '../../core/model.js';

const T = 21, R = 45, RH = 95, LEG = 70, LOW = 150, WHEEL = 100, SIDE = 110, END = 60, SEAM = 170, NET = 152.5;
/** Length of one half and width of the playing surface. */
const SIZE = { full: { L: 1370, W: 1525 }, mid: { L: 1030, W: 1150 } };

export default {
  id: 'tableTennisTable', name: 'Table tennis table for outdoors', sv: 'Pingisbord för utomhusbruk', category: 'Play', outside: true,
  description: 'Solid table tennis table that can stay outside: a flat top of film-faced plywood in two halves on a sturdy frame, with knee room at both ends. Unbolt the halves to move or store it.',
  parameters: [
    { id: 'size', label: 'Playing surface', group: 'Dimensions', type: 'choice', defaultValue: 'full', options: [{ value: 'full', label: '2740 × 1525 mm (official size)' }, { value: 'mid', label: '2060 × 1150 mm (three quarters, for a small garden)' }] },
    number('height', 'Height of the playing surface', 680, 760, 760, { hint: 'official height 760 mm; 680 mm for children up to about 10 years' }),
    number('knee', 'Knee room at the ends', 250, 400, 400, { step: 25, hint: 'from the end line to the legs; 400 mm also suits a wheelchair' }),
    { id: 'net', label: 'Net', group: 'Layout', type: 'choice', defaultValue: 'bought', options: [{ value: 'bought', label: 'bought net on clamps' }, { value: 'timber', label: 'fixed net of a board' }] },
    speciesParameter(WOOD_OUTSIDE, 'treated'), fixMatParameter('hotDipGalvanised'), finishParameter('none'),
  ],
  groups: (p) => [...WOOD_OUTSIDE[p.material].groups, 'panel'],
  build(p, b) {
    const { L, W } = SIZE[p.size], H = p.height, zt = H - T, Y = W / 2 - SIDE, seam = p.size === 'full';
    let gap = 0;
    for (const h of [1, -1]) gap = half(b, axes(b, { u: [h, 0, 0] }), { L, W, H, zt, Y, seam, knee: p.knee });
    for (const s of [-1, 1]) for (const [y, z] of [[Y - 130, zt - 30], [90, zt - 65]]) b.bolt({ pos: [-R, s * y, z], dir: [1, 0, 0], clamp: 2 * R, label: 'half–half (under the net)' });
    lines(b, L, W, H);
    if (p.net === 'timber') timberNet(b, { W, H, zt }); else boughtNet(b, { W, H, zt });
    strength(b, p, { L, W, Y, gap });
    texts(b, p, { L, W, H, seam });
    const one = balance(b, { parts: everyShapes(b).filter((d) => d.middle[0] > 5) });
    rollInfo(b, one, { axle: L - p.knee + 110, grip: R }, 'Moving one half');
  },
};

/** One half: long rails outside the legs, cross rails between them, low rails and the top. Returns the largest field of the top. */
function half(b, A, { L, W, H, zt, Y, seam, knee }) {
  const yi = Y - R, x1 = L - END, in0 = SEAM + R / 2, out0 = L - knee - LEG, B = axes(b, { u: [0, 1, 0], v: A.d(1, 0, 0) });
  b.begin('Half of the table', 'legs, long rails bolted outside them, cross rails between and the top screwed on from below');
  b.begin('Half frame', 'legs, long rails, cross rails and corner cleats');
  for (const s of [-1, 1]) {
    const at = (a, c) => (s > 0 ? [a, c] : [-c, -a]), [v0, v1] = at(yi, Y), [l0, l1] = at(yi - LEG, yi);
    A.block('Long rail', '45x95', [0, v0, zt - RH], [x1, v1, zt], { chamfer: { direction: A.d(1, 0, -1), size: 35 } });
    A.block('Low rail', '45x70', [in0 - 20, v0, LOW], [out0 + LEG + 20, v1, LOW + 70], { chamfer: { direction: [0, 0, -1], size: 15 } });
    for (const x of [in0, out0]) {
      A.block('Leg', '70x70', [x, l0, 0], [x + LEG, l1, zt], { remark: 'treat the foot with end-grain preservative' });
      for (const [z, d] of [[zt - 25, -14], [zt - 68, 14], [LOW + 22, -14], [LOW + 48, 14]]) b.bolt({ pos: A.p(x + LEG / 2 + d, s * Y, z), dir: [0, -s, 0], clamp: R + LEG, d: 8, label: 'rail–leg' });
    }
  }
  // two small wheels behind the outer legs, 5 mm clear: lift the net end and the half rolls like a wheelbarrow
  for (const s of [-1, 1]) {
    const y = s * (yi - LEG / 2), q = A.p(out0 + LEG + 110, y - 20, WHEEL + 5);
    b.hardware({ id: 'wheelBracket', pos: A.p(out0 + LEG, y, 100), n: A.d(1, 0, 0), as: [0, 0, 1], size: [90, 40, 5], label: 'wheel with bracket', explanation: 'behind the outer leg, 5 mm above the slab' });
    roundShape(b, 'Wheel Ø200', [q[0], Math.min(q[1], A.p(0, y + 20, 0)[1]), q[2]], 1, WHEEL, 40, '#33383c');
  }
  // cross rails: under the net, under the seam (beside the inner legs), beside the outer legs, at the end and evenly between
  const field = out0 - in0 - R, n = Math.max(0, Math.ceil(field / 450) - 1);
  const rails = [[0, 0], [in0 - R, 1], ...Array.from({ length: n }, (_v, i) => [in0 + ((i + 1) * (field + R)) / (n + 1) - R, 0]), [out0 - R, 1], [x1 - R, 0]];
  const cleats = [];
  for (const [i, [x, leg]] of rails.entries()) {
    A.block(i ? 'Cross rail' : 'Net rail', '45x95', [x, -yi, zt - RH], [x + R, yi, zt]);
    for (const s of [-1, 1]) {
      for (const dz of [25, 70]) A.screw([x + R / 2, s * Y, zt - dz], [0, -s, 0], { through: R, receive: 400, insertion: 55, type: 'structuralScrew5', label: 'long rail–cross rail' });
      if (leg) for (const [dy, dz] of [[20, 45], [50, 82]]) A.screw([x, s * (yi - dy), zt - dz], [1, 0, 0], { through: R, receive: LEG, insertion: 45, type: 'structuralScrew5', label: 'cross rail–leg' });
    }
    const side = i === 0 ? 1 : -1;
    cleats.push([cornerCleat(B, { u0: -yi + 5, u1: yi - 5, v: side > 0 ? x + R : x, side, z: zt, outside: true, receive: R }), yi - 5]);
    if (seam && i === 1) cleats.push([cornerCleat(B, { u0: -yi + LEG + 5, u1: yi - LEG - 5, v: x + R, side: 1, z: zt, outside: true, receive: R }), yi - LEG - 5]);
  }
  for (const [x, e] of [[in0 + LEG, -1], [out0 - R, 1]]) {
    A.block('Low cross rail', '45x70', [x, -yi, LOW], [x + R, yi, LOW + 70]);
    for (const s of [-1, 1]) for (const dy of [20, 50]) A.screw([e > 0 ? x : x + R, s * (yi - dy), LOW + 35], [e, 0, 0], { through: R, receive: LEG, insertion: 45, type: 'structuralScrew5', label: 'low cross rail–leg' });
  }
  b.end();
  const sheet = (name, x0, xe, y0, y1) => {
    const P1 = A.p(x0, y0, zt), P2 = A.p(xe, y1, H);
    b.sheet({ name, kind: 'filmFacedPlywood', thickness: T, min: P1.map((v, i) => Math.min(v, P2[i])), max: P1.map((v, i) => Math.max(v, P2[i])), visible: 'upper', remark: 'round over the upper edges 2 mm; seal every sawn edge with three coats of paint' });
  };
  if (seam) { for (const s of [-1, 1]) sheet('Net strip', 0, SEAM, s < 0 ? -W / 2 : 0, s < 0 ? 0 : W / 2); sheet('Table top', SEAM, L, -W / 2, W / 2); }
  else sheet('Table top', 0, L, -W / 2, W / 2);
  for (const [c, u] of cleats) {
    const m = 2 * Math.ceil((u - 45) / 300);
    for (let i = 0; i <= m; i++) { const y = -u + 45 + (i * 2 * (u - 45)) / m; c.lower(Math.abs(y) < 5 ? 25 : y, { receive: T, label: 'corner cleat–table top (from below)' }); if (Math.abs(y) < 5) c.lower(-25, { receive: T, label: 'corner cleat–table top (from below)' }); }
  }
  b.end();
  return Math.max(...rails.slice(1).map(([x], i) => x - rails[i][0]));
}

/** White lines: 20 mm along the edges, 3 mm down the middle. */
function lines(b, L, W, H) {
  const line = (x0, y0, x1, y1) => boxShape(b, 'White line', [x0, y0, H], [x1, y1, H + 0.4], '#f4f4f0');
  for (const s of [-1, 1]) {
    line(-L, s > 0 ? W / 2 - 20 : -W / 2, L, s > 0 ? W / 2 : -W / 2 + 20);
    line(s > 0 ? L - 20 : -L, -W / 2 + 20, s > 0 ? L : -L + 20, W / 2 - 20);
  }
  line(-L + 20, -1.5, L - 20, 1.5);
  b.article('lineTape', 1, `lines of 20 mm along the edges (${((4 * L + 2 * W) / 1000).toFixed(1)} m); the centre line of 3 mm with a white paint marker`);
  b.article('tablePaint', 1, 'primer for smooth surfaces and dark matt outdoor paint, two coats, also on the sawn edges');
}

function boughtNet(b, { W, H, zt }) {
  const y = W / 2 + NET;
  b.cladding({ name: 'Net', poly: [[-1, -y, H], [-1, y, H], [-1, y, H + NET], [-1, -y, H + NET]], n: [1, 0, 0], as: [0, 1, 0], t: 2, colour: '#23405e', seeThrough: 0.5, mesh: true });
  for (const s of [-1, 1]) {
    boxShape(b, 'Net post', [-10, s > 0 ? y - 20 : -y, zt - 20], [10, s > 0 ? y : -y + 20, H + NET], '#33373b');
    boxShape(b, 'Net clamp', [-10, s > 0 ? W / 2 : -y + 20, zt - 20], [10, s > 0 ? y - 20 : -W / 2, zt], '#33373b');
    b.hardware({ id: 'tableNet', count: s > 0 ? 1 : 0, pos: [30, s * W / 2, zt + T / 2], n: [0, s, 0], as: [1, 0, 0], size: [50, 18, 5], shape: false, label: 'net clamp', explanation: 'net with two posts that clamp on the edge of the top; take it inside after the game' });
  }
}

/** Board on edge between two laths at each end, on a bearer under both halves. */
function timberNet(b, { W, H, zt }) {
  const y = W / 2 + NET, z0 = zt - RH;
  b.begin('Net', 'a board between two pairs of laths on a bearer');
  b.block({ name: 'Net bearer', section: '45x95', min: [-47.5, -y, z0 - 45], max: [47.5, y, z0], chamfer: { direction: [0, 0, -1], size: 20 } });
  b.block({ name: 'Net board', section: '22x145', min: [-11, -y, H + 7.5], max: [11, y, H + NET], remark: 'paint it white along the top (15 mm); 7 mm above the table, so the rain runs off' });
  for (const s of [-1, 1]) {
    for (const e of [-1, 1]) {
      const x0 = e > 0 ? 11 : -39;
      b.block({ name: 'Net lath', section: '28x70', groups: ['pressureTreated', 'batten'], min: [x0, s > 0 ? y - 70 : -y, z0], max: [x0 + 28, s > 0 ? y : -y + 70, H + NET], remark: 'round over the top' });
      for (const d of [18, 52]) b.screw({ pos: [x0 + 14, s * (y - d), z0 - 45], dir: [0, 0, 1], through: 45, receive: 200, insertion: 55, type: 'structuralScrew5', label: 'net bearer–net lath (from below)' });
      for (const [x, d] of [[e * 22, 150], [e * 34, 175]]) b.screw({ pos: [x, s * (W / 2 - SIDE - d), z0 - 45], dir: [0, 0, 1], through: 45, receive: RH, insertion: 45, type: 'structuralScrew5', label: 'net bearer–net rail (from below)' });
    }
    for (const z of [H + 45, H + 110]) b.bolt({ pos: [-39, s * (y - 35), z], dir: [1, 0, 0], clamp: 78, d: 8, label: 'net lath–net board' });
  }
  b.end();
}

function strength(b, p, { L, W, Y, gap }) {
  b.bending({ name: 'Table top between the cross rails (100 kg)', L: gap, t: T, w: 400, P: 1000, E: 6000, fmd: 18 });
  b.bending({ name: 'Cross rail (somebody sits on the table)', L: 2 * (Y - R), t: RH, w: R, P: 1000 });
  b.bending({ name: 'Long rails past the legs (somebody sits on the end)', L: p.knee - END, t: RH, w: R, n: 2, P: 1000, kind: 'cantilever' });
  b.tilt({ name: 'somebody of 100 kg sits on the end of the table', P: 1000, armLoad: p.knee, armWeight: L - p.knee });
  b.tilt({ name: 'somebody of 100 kg sits on the side of the table', P: 1000, armLoad: W / 2 - Y + R, armWeight: Y - R });
}

function texts(b, p, { L, W, H, seam }) {
  const wide = W + 2 * NET;
  b.infoLine('Outside dimension (L × W × H)', `${2 * L} × ${wide} × ${H + NET} mm with the net`);
  b.infoLine('Free space', `${((2 * L) / 1000 + 4).toFixed(1)} × ${(W / 1000 + 2).toFixed(1)} m: 2 m behind both ends and 1 m beside the table`);
  b.infoLine('Net', '152.5 mm high, 152.5 mm past the table on both sides');
  b.message('info', 'Let it stand on four paving slabs per half, level in both directions, with the tops of the two halves flush: put a slip of plastic under a foot where needed. Never leave a half alone with children while it is not bolted to the other one.');
  b.message('info', 'It does not fold, on purpose: a folding half of this weight has crushed children. To store it, undo the four bolts, lift a half at the net rail and roll it away on its two wheels, flat and with two people to steer.');
  b.message('info', 'Rain does no harm when every sawn edge is sealed: touch up the paint each spring. Wipe the top dry before you play, and use a cover that lets air through at the sides, or the paint stays damp underneath.');
  if (seam) b.message('info', 'The seams lie 170 mm from the net and under the centre line, where hardly a ball bounces, on top of a rail. Fill them with two-component filler and sand them flat before you paint. A single sheet of 1525 × 3050 mm has no seams, but it costs almost twice as much and has to be ordered.');
  if (p.size === 'full') b.infoLine('Price to compare', 'a light folding table for outdoors is sold from about 3 400 kr, a heavy one with a weatherproof top for 11 000 kr');
  b.size('front', [-L, 0, 0], [L, 0, 0], 'h', 'lower', 1); b.size('front', [L - p.knee, 0, 0], [L, 0, 0], 'h', 'lower', 0);
  b.size('front', [-L, 0, 0], [-L, 0, H], 'v', 'left', 0);
  b.size('side', [0, -W / 2, 0], [0, W / 2, 0], 'h', 'lower', 0); b.size('side', [0, W / 2, H], [0, W / 2, H + NET], 'v', 'right', 0);
  b.step('Drill the bolt holes in the legs and long rails together, bolt the two leg pairs of a half and screw the cross rails and the low cross rails between them. Check the diagonals.');
  b.step('Glue and screw the corner cleats against the cross rails, flush with the top. Lay a long straight edge over the rails and plane down what sticks out: the top becomes as flat as the frame.');
  b.step(seam ? 'Have the two sheets sawn in the shop: one large piece from each, and two net strips from each offcut. Sand the edges, seal them, and screw the pieces on from below.' : 'Have the sheet sawn in two halves in the shop, sand the edges, seal them, and screw them on from below.');
  b.step('Screw two wheels behind the outer legs of each half, 5 mm clear of the floor.');
  b.step('Stand the halves against each other, clamp the net rails together with the tops flush, drill the four holes through both and bolt them.');
  b.step('Sand the film lightly, prime it and paint it dark green or blue and matt. Put on the lines when the paint is hard, after about a week.');
  b.step(p.net === 'timber' ? 'Screw the net bearer under both net rails and bolt the net board between the laths.' : 'Clamp the net on both sides exactly above the joint and check the height: 152.5 mm.');
}
