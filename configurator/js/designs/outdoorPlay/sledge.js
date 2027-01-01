// Sledge on two runners sawn from a plank, with a steel strip under them: a low children's sledge with a slatted seat, or a work
// sledge for firewood with stakes, side boards and a drawbar. No bent wood: the front is sawn round, where the grain still runs
// through the whole nose.
import { axes, cornerBlock, layer } from '../../blocks/basis.js';
import { finishParameter, fixMatParameter, number } from '../../blocks/parameters.js';
import { roundShape } from '../../blocks/roundShape.js';

const H = 145, Z0 = 3, ZT = Z0 + H, RISE = 92, STEEL = '#8d9095', G = 9.81;
const child = (p) => p.type === 'child', work = (p) => p.type === 'work';

export default {
  id: 'sledge', name: 'Sledge for children or firewood', sv: 'Kälke för barn eller ved', category: 'Play', outside: true,
  description: 'Traditional wooden sledge on two runners with a steel strip: a low one with a slatted seat for one or two children, or a work sledge with stakes and a drawbar to bring firewood home over the snow.',
  parameters: [
    { id: 'type', label: 'Kind of sledge', group: 'Layout', type: 'choice', defaultValue: 'child', options: [{ value: 'child', label: 'children\'s sledge' }, { value: 'work', label: 'work sledge for firewood' }] },
    number('length', 'Length', 800, 1200, 1000, { step: 50, isVisible: child, hint: 'one child 800–1000 mm, two children 1200 mm' }),
    number('width', 'Width of the seat', 340, 420, 380, { isVisible: child }),
    number('workLength', 'Length of the runners', 1400, 2200, 1800, { step: 50, isVisible: work }),
    number('workWidth', 'Width', 600, 800, 700, { step: 50, isVisible: work, hint: 'narrower than the trail you walk on' }),
    { id: 'load', label: 'Load of firewood', group: 'Load', type: 'number', unit: 'kg', min: 50, max: 200, step: 10, defaultValue: 120, isVisible: work },
    { id: 'pull', label: 'To pull with', group: 'Layout', type: 'choice', defaultValue: 'drawbar', options: [{ value: 'drawbar', label: 'drawbar: also holds the sledge back downhill' }, { value: 'rope', label: 'rope' }], isVisible: work },
    fixMatParameter('stainless_a2'), finishParameter('woodOil'),
  ],
  groups: () => ['structural', 'panel', 'deckingBoards_spruce', 'batten', 'planed'],
  build(p, b) { if (work(p)) workSledge(p, b); else childSledge(p, b); },
};

/** Outline of a runner from the side: flat sole, front sawn round over `a` mm. Points of the sole from rear to front. */
function sole(L, a) {
  const n = 8, pts = [[30, Z0]];
  for (let i = 0; i <= n; i++) { const w = (i / n) * (Math.PI / 2); pts.push([L - a + a * Math.sin(w), Z0 + RISE * (1 - Math.cos(w))]); }
  return pts;
}

/** Two runners `t` thick with their outer faces at ± Y, and the strips under them. */
function runners(b, { L, a, t, section, Y, strip }) {
  const pts = sole(L, a), poly = [...pts, [L, ZT - 18], [L - 18, ZT], [18, ZT], [0, ZT - 18], [0, 30]];
  let len = 40;                                             // turned up over the nose
  for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  for (const s of [-1, 1]) {
    const y0 = s > 0 ? Y - t : -Y;
    b.part({ name: 'Runner', section, poly: poly.map(([x, z]) => [x, y0, z]), n: [0, 1, 0], as: [1, 0, 0], length: L, remark: `saw the front round with a jigsaw (${a} mm long, ${RISE} mm up), both runners together, and round over the edges` });
    for (let i = 1; i < pts.length; i++) {
      const [p, q] = [pts[i - 1], pts[i]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), d = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], m = [d[1] * 3, -d[0] * 3], y = y0 + (t - strip) / 2;
      b.cladding({ name: 'Steel strip', poly: [p, q, [q[0] + m[0], q[1] + m[1]], [p[0] + m[0], p[1] + m[1]]].map(([x, z]) => [x, y, z]), n: [0, 1, 0], as: [d[0], 0, d[1]], t: strip, colour: STEEL, kg: l * strip * 3 * 7850e-9 });
    }
  }
  b.article('runnerStrip', Math.ceil(2 * len / 100) / 10, `two pieces of ${Math.ceil(len / 10) * 10} mm, ${strip} mm wide; bend them over the front and screw them on every 150 mm with countersunk screws 4 × 25, one also on top of the nose`);
}

const evenly = (a, c, n) => Array.from({ length: n }, (_, i) => a + (i * (c - a)) / (n - 1));

function childSledge(p, b) {
  const L = p.length, t = 28, Y = p.width / 2 - 10, yi = Y - t, A = axes(b), sx = L - 130, n = L > 1000 ? 4 : 3, xs = evenly(45, sx - 45, n);
  /** The corner blocks, after the seat: they lie under the screws of the outer slats. @type {(() => void)[]} */
  const blocks = [];
  b.begin('Base', 'two runners with the crosspieces between them');
  runners(b, { L, a: 260, t, section: '28x145', Y, strip: 25 });
  const z1 = ZT - 45;
  for (const x of xs) {
    A.block('Crosspiece', '45x70', [x - 35, -yi, z1], [x + 35, yi, ZT]);
    for (const s of [-1, 1]) for (const d of [-18, 18]) {
      A.screw([x + d, s * Y, z1 + 22], [0, -s, 0], { through: t, receive: 2 * yi, insertion: 60, type: 'structuralScrew5', label: 'runner–crosspiece' });
    }
    blocks.push(() => { for (const s of [-1, 1]) cornerBlock(A, { size: '28x45', extra: { groups: ['batten'] }, from: [x - 35, s * yi, z1 - 45], to: [x + 35, s * (yi - 28), z1], targets: [{ dir: [0, s, 0], thickness: t, label: 'runner' }, { dir: [0, 0, 1], thickness: 45, label: 'crosspiece' }] }); });
  }
  // slots between the crosspieces: grips for the hands, and less weight
  for (let i = 1; i < n; i++) for (const s of [-1, 1]) {
    const u0 = xs[i - 1] + 95, u1 = xs[i] - 95;
    if (u1 - u0 > 20) b.hole({ pos: [u0, s * Y, 76], to: [u1, s * Y, 76], dir: [0, -s, 0], d: 56, L: t, label: 'slot 56 mm high (grip): drill both ends, saw out between' });
  }
  A.block('Front bar', '45x45', [L - 95, -yi, 98], [L - 50, yi, 143], { remark: 'round over well: the feet rest here' });
  for (const s of [-1, 1]) for (const d of [-9, 9]) A.screw([L - 72.5 + d, s * Y, 120.5 + d], [0, -s, 0], { through: t, receive: 2 * yi, insertion: 60, type: 'structuralScrew5', label: 'runner–front bar' });
  b.end();
  b.begin('Seat', 'slats from front to rear, screwed from below through the crosspieces');
  const slats = layer(A, { name: 'Seat slat', size: '21x69', s: [-20, sx], r: [-p.width / 2, p.width / 2], surface: ZT, distribution: 'equal', gap: 7, fastening: '', label: '', visible: 'upper', extra: { remark: 'round over all edges; 7 mm apart, so no finger fits between them' } });
  // two screws side by side per crossing; the outer slats half over the runner: in what lies on the crosspiece
  for (const q of slats.distribution) {
    const y = (Math.max(q.a0, -yi) + Math.min(q.a1, yi)) / 2;
    for (const x of xs) for (const d of [-16, 16]) A.screw([x + d, y, z1], [0, 0, 1], { through: 45, receive: 21, insertion: 15, type: 'structuralScrew5', label: 'crosspiece–seat slat (from below)' });
  }
  b.end();
  b.begin('Corner blocks', 'one under every joint, glued and screwed when the seat is on');
  for (const f of blocks) f();
  b.end();
  rope(b, L, Y, t);
  const m = slats.distribution.length, { a0, a1 } = slats.distribution[0];
  b.bending({ name: 'Seat slats (80 kg)', L: xs[1] - xs[0], t: 21, w: Math.floor(a1 - a0), n: Math.min(m, 3), P: 800 });
  b.bending({ name: 'Crosspiece (80 kg)', L: 2 * yi, t: 45, w: 70, P: 800 });
  b.bending({ name: 'Runners over a bump (100 kg)', L: L - 260, t: H, w: t, n: 2, P: 1000 });
  b.infoLine('Outside dimension (L × W × H)', `${L + 20} × ${p.width} × ${ZT + 21} mm`);
  b.infoLine('For', L > 1000 ? 'two children or an adult and a child, up to 100 kg' : 'one child, or an adult of up to 80 kg');
  b.message('warning', 'Every child wears a ski helmet and sits upright, feet in front: lying head first gives the worst injuries. Choose a hill with a long, flat run-out, without trees, fences, water or a road, and never tow a sledge behind a car or snowmobile.');
  b.message('info', 'Steer and brake with your feet. The seat is low on purpose: this sledge does not tip over easily in a bend.');
  care(b);
  sizes(b, L, p.width, ZT + 21);
  b.size('side', [0, -Y, 0], [0, Y, 0], 'h', 'lower', 0);
  steps(b);
  b.step('Saw out the slots. Screw the crosspieces between the runners, tops flush, and the front bar between the noses. Check the diagonals.');
  b.step('Lay the base upside down on the seat slats and screw them on from below through the crosspieces. Then glue and screw a corner block under every joint.');
  last(b);
}

function rope(b, L, Y, t) {
  for (const s of [-1, 1]) {
    b.hole({ pos: [L - 28, s * Y, 112], dir: [0, -s, 0], d: 13, L: t, label: 'hole Ø13 for the rope' });
    roundShape(b, 'Rope', [L - 28, s > 0 ? Y : -Y - 12, 112], 1, 9, 12, '#b9925a');
  }
  for (const s of [-1, 1]) b.cladding({ name: 'Rope', poly: [[L - 28, s * (Y + 2), 107], [L - 28, s * (Y + 10), 107], [L + 330, s * 8, 187], [L + 330, 0, 187]], n: [-0.218, 0, 0.976], as: [1, 0, 0], t: 8, colour: '#b9925a' });
  b.article('pullRope', 1, 'through both noses, with a knot on the outside');
}

function workSledge(p, b) {
  const L = p.workLength, W = p.workWidth, t = 45, Y = W / 2 - t, yi = Y - t, A = axes(b), zD = ZT + 45 + 22, a = 350, n = Math.max(3, Math.ceil((L - a - 100) / 650) + 1), xs = evenly(60, L - a - 40, n);
  b.begin('Base', 'two runners, cross beams on top, corner blocks inside and a front bar');
  runners(b, { L, a, t, section: '45x145', Y, strip: 30 });
  for (const x of xs) {
    A.block('Cross beam', '45x95', [x - 47.5, -W / 2, ZT], [x + 47.5, W / 2, ZT + 45], { chamfer: { direction: [0, 0, -1], size: 15 } });
    for (const s of [-1, 1]) {
      for (const d of [-28, 28]) A.screw([x + d, s * (Y - t / 2 + d / 5), ZT + 45], [0, 0, -1], { through: 45, receive: H, insertion: 55, type: 'structuralScrew5', label: 'cross beam–runner' });
      cornerBlock(A, { from: [x - 47.5, s * yi, ZT - 45], to: [x + 47.5, s * (yi - 45), ZT], targets: [{ dir: [0, s, 0], thickness: t, label: 'runner' }, { dir: [0, 0, 1], thickness: 45, label: 'cross beam' }] });
    }
  }
  A.block('Front bar', '45x45', [L - 195, -yi, 60], [L - 150, yi, 105]);
  for (const s of [-1, 1]) for (const d of [-9, 9]) A.screw([L - 172.5 + d, s * Y, 82.5 + d], [0, -s, 0], { through: t, receive: 2 * yi, insertion: 55, type: 'structuralScrew5', label: 'runner–front bar' });
  b.end();
  const x0 = 0, x1 = L - a + 60;
  b.begin('Load bed', 'boards along the sledge, screwed on from above');
  layer(A, { name: 'Bed board', size: '22x95', s: [x0, x1], r: [-Y + 3, Y - 3], surface: ZT + 45, distribution: 'equal', gap: 18, fastening: 'outside', filter: /^Cross beam$/, label: 'bed board–cross beam', outside: true });
  b.end();
  stakes(b, A, { xs, W, Y, t, zD, x0, x1 });
  const reach = p.pull === 'drawbar' ? drawbar(b, { L, yi, t }) : (rope(b, L, Y, t), 0);
  workStrength(p, b, { L, a, n, xs, Y, t, yi, zD });
  workTexts(p, b, { L, W, a, zD, reach, bed: x1 - x0, inside: 2 * Y - 44, Y });
}

/** Stakes outside the runners, against the first and the last cross beam, with two side boards inside them. */
function stakes(b, A, { xs, W, Y, t, zD, x0, x1 }) {
  const top = zD + 400;
  for (const s of [-1, 1]) {
    const [v0, v1] = s > 0 ? [Y, W / 2] : [-W / 2, -Y];
    b.begin('Side', 'stakes bolted to runner and cross beam, two side boards inside');
    for (const [x, e] of [[xs[0], 1], [xs.at(-1), -1]]) {
      const u0 = e > 0 ? x + 47.5 : x - 47.5 - 45;
      A.block('Stake', '45x45', [u0, v0, ZT - 90], [u0 + 45, v1, top], { chamfer: { direction: [0, 0, 1], size: 12 }, remark: 'round over the top' });
      b.bolt({ pos: [u0 + 22.5, s * W / 2, ZT - 45], dir: [0, -s, 0], clamp: 45 + t, d: 8, label: 'stake–runner' });
      b.bolt({ pos: [e > 0 ? x - 47.5 : x + 47.5, s * (Y + 22.5), ZT + 22.5], dir: [e, 0, 0], clamp: 95 + 45, d: 8, label: 'cross beam–stake' });
      for (const z of [zD + 60, zD + 290]) for (const d of [-25, 25]) A.screw([u0 + 22.5 + d * 0.4, s * (Y - 22), z + 47.5 + d], [0, s, 0], { through: 22, receive: 45, insertion: 33, type: 'deckScrew', label: 'side board–stake (from inside)' });
    }
    for (const z of [zD + 60, zD + 290]) A.block('Side board', '22x95', [x0, s > 0 ? Y - 22 : -Y, z], [x1, s > 0 ? Y : -Y + 22, z + 95]);
    b.end();
  }
}

/** Two shafts that turn on a bolt in the noses, with a crossbar at hand height. Returns how far it sticks out in front. */
function drawbar(b, { L, yi, t }) {
  const c = [L - 62, 100], end = [L + 1080, 950], l = Math.hypot(end[0] - c[0], end[1] - c[1]), d = [(end[0] - c[0]) / l, (end[1] - c[1]) / l], m = [-d[1], d[0]];
  const Q = (/** @type {number} */ k, /** @type {number} */ r) => [c[0] + d[0] * k + m[0] * r, c[1] + d[1] * k + m[1] * r];
  b.begin('Drawbar', 'two shafts with a crossbar; it turns on the bolts in the noses of the runners');
  for (const s of [-1, 1]) {
    const y = s > 0 ? yi - 45 : -yi;
    b.part({ name: 'Shaft', section: '45x45', poly: [Q(-45, -22.5), Q(l, -22.5), Q(l, 22.5), Q(-45, 22.5)].map(([x, z]) => [x, y, z]), n: [0, 1, 0], as: [d[0], 0, d[1]], length: l + 45, remark: 'round the lower end, so it can turn' });
    b.bolt({ pos: [c[0], s * (yi + t), c[1]], dir: [0, -s, 0], clamp: t + 45, label: 'runner–shaft (two nuts: it has to turn)' });
    for (const k of [l - 34, l - 11]) { const q = Q(k, -22.5); b.screw({ pos: [q[0], s * (yi - 22.5), q[1]], dir: [m[0], 0, m[1]], through: 45, receive: 45, insertion: 35, type: 'structuralScrew5', label: 'shaft–crossbar (from below)' }); }
  }
  b.part({ name: 'Crossbar', section: '45x45', poly: [[l - 45, -yi], [l - 45, yi], [l, yi], [l, -yi]].map(([k, y]) => { const q = Q(k, 22.5); return [q[0], y, q[1]]; }), n: [m[0], 0, m[1]], as: [0, 1, 0], remark: 'round over well: it lies in your hands or against your hips' });
  b.end();
  return Q(l, 0)[0] - L;
}

function workStrength(p, b, { L, a, n, xs, Y, t, yi, zD }) {
  const P = p.load * G * 1.5;                                 // 1.5 for bumps
  b.bending({ name: 'Cross beam (firewood, with bumps)', L: 2 * Y - t, t: 45, w: 95, P: (0.625 * P) / (n - 1) });
  b.bending({ name: 'Bed boards between the cross beams (somebody stands on it)', L: xs[1] - xs[0], t: 22, w: 95, n: 2, P: 1000 });
  b.bending({ name: 'Runners over a bump (firewood)', L: L - a, t: H, w: t, n: 2, P });
  b.bending({ name: 'Stakes (load slides sideways)', L: 200 + zD - ZT - 22, t: 45, w: 45, n: 2, P: 0.4 * p.load * G, kind: 'cantilever' });
  if (p.pull === 'drawbar') b.bending({ name: 'Crossbar (pulling)', L: 2 * yi - 45, t: 45, w: 45, P: 500 });
  const kg = p.load, h = zD + 150;
  b.tilt({ name: 'loaded sledge on a side slope of 1 in 5', P: 0.2 * kg * G, armLoad: h, armWeight: Y, extraKg: kg, advice: 'Make the sledge wider.' });
}

function workTexts(p, b, { L, W, a, zD, reach, bed, inside, Y }) {
  const m = p.load + 25, pull = (/** @type {number} */ s) => Math.round(m * (0.08 + s)), kPa = (m * G) / (2 * 45 * (L - a)) * 1000;
  b.infoLine('Outside dimension (L × W × H)', `${L}${reach ? ` + ${Math.round(reach)} drawbar` : ''} × ${W} × ${zD + 400} mm`);
  b.infoLine('Load bed', `${bed} × ${Math.round(inside)} mm, ${((bed * inside * 400) / 1e9).toFixed(2)} m³ up to the top of the stakes`);
  b.infoLine('To pull', `about ${pull(0)} kg on a flat packed trail, ${pull(0.1)} kg up a slope of 1 in 10 (steel on snow, friction 0.08)`);
  b.infoLine('Pressure on the snow', `${Math.round(kPa)} kPa: it needs a trail that is packed and frozen; in loose snow a flat pulk carries better`);
  if (pull(0.1) > 40) b.message('info', `Up a slope of 1 in 10 this load takes two people, or two trips with ${Math.round(p.load / 20) * 10} kg.`);
  b.message('warning', p.pull === 'rope' ? 'With a rope nothing holds the sledge back: downhill it runs into your legs. Use it on flat ground, or let the sledge go down in front of you on the rope; for hills choose the drawbar.' : 'Downhill, walk in front between the shafts only on a gentle slope. On a steep one, turn the sledge round and let it go down in front of you. Never let children ride on the load, and do not tow it behind a vehicle.');
  b.message('info', 'Stack the logs crosswise or lengthwise between the side boards, the heaviest at the bottom and a little behind the middle, and tie them down with the two straps.');
  b.article('hiveStrap', 2, 'round the load and the cross beams');
  care(b);
  sizes(b, L, W, zD + 400);
  b.size('side', [0, -Y, 0], [0, Y, 0], 'h', 'lower', 0); b.size('side', [0, W / 2, 0], [0, W / 2, zD], 'v', 'right', 0);
  steps(b);
  b.step('Screw the cross beams on the runners, glue and screw the corner blocks inside, and screw the front bar between the runners. Check the diagonals.');
  b.step('Screw the bed boards on the cross beams, bolt on the stakes and screw the side boards inside them.');
  if (p.pull === 'drawbar') b.step('Screw the crossbar on the shafts and bolt the shafts inside the noses. Lock each bolt with a second nut and leave 1 mm of play, so the drawbar turns.');
  last(b);
}

function sizes(b, L, w, h) {
  b.size('front', [0, 0, 0], [L, 0, 0], 'h', 'lower', 0);
  b.size('front', [0, 0, 0], [0, 0, h], 'v', 'left', 0);
  b.size('side', [0, -w / 2, 0], [0, w / 2, 0], 'h', 'lower', 1);
}
const care = (b) => b.message('info', 'Dry it after use and hang it up clear of the floor. Rub the steel with a little oil in spring and with candle wax or ski wax in winter: it does not rust and glides better.');
const steps = (b) => b.step('Draw the round front on one plank with a bent lath, clamp the two runners together and saw them in one go. Sand them equal, then round over the edges; leave the sole square.');
const last = (b) => b.step('Bend the steel strips cold round the front: screw them on at the rear first and press them forward along the sole. Countersink the holes, so no screw head drags in the snow. Oil the wood twice, also the end grain.');
