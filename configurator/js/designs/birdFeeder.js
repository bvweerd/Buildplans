// Bird feeder: a roof on four posts above a catch tray, on a post. Seed and suet hang in tubes and balls from a beam under the
// ridge; the tray only catches what falls. That is what BirdLife Sverige and SVA advise: birds that sit in their food spread
// salmonella (press release "Nya råd om fågelmatning" and the SVA fact sheet, read 2026-12-26).
import { clearOfBolts, distribution } from '../blocks/basis.js';
import { gableRoof } from '../blocks/gableRoof.js';
import { finishParameter, fixMatParameter, number, WIND_QP } from '../blocks/parameters.js';
import { deg } from '../core/geo.js';

const P = 95, T = 22, OX = 60, OY = 38;                     // post, boards, roof overhang

export default {
  id: 'birdFeeder', name: 'Bird feeder with roof (on a post)', sv: 'Fågelbord med tak', category: 'Animals', outside: true,
  description: 'Feeding place for small birds: a gable roof with a beam to hang seed tubes and suet balls from, above a tray that catches what falls. On a post in a concrete footing or on a wooden cross foot.',
  parameters: [
    number('width', 'Tray width', 400, 700, 520),
    number('depth', 'Tray depth', 300, 500, 400),
    number('height', 'Tray height above the ground', 1200, 1800, 1500, { hint: '1.5 m or more keeps most cats away' }),
    number('roofHeight', 'Height tray to eaves', 250, 450, 330, { hint: 'a seed tube is 250–400 mm long' }),
    { id: 'foot', label: 'Base', group: 'Dimensions', type: 'choice', defaultValue: 'ground', options: [{ value: 'ground', label: 'post base in a concrete footing' }, { value: 'cross', label: 'cross foot (movable)' }] },
    fixMatParameter('hotDipGalvanised'),
    finishParameter('none'),
  ],
  groups: () => ['structural', 'panel', 'pressureTreated'],
  build(p, b) {
    const W = p.width, D = p.depth, zt = p.height, X = W / 2, Y = D / 2;
    const PANEL = { groups: ['panel'] }, KV = { groups: ['structural'] };
    const rise = Math.min(105, Y * Math.tan(0.61)), pitch = deg(Math.atan(rise / Y)), tan = rise / Y;   // gable out of one board of 145
    const zf = zt + T, ze = zf + p.roofHeight, zr = ze + rise;

    foot(p, b, zt);
    b.begin('Feeding tray', 'boards on two bearers, with an edge all round and corner posts');
    // bearers on both sides of the post, ends bevelled
    for (const s of [1, -1]) b.block({ name: 'Tray bearer', section: '45x70', ...KV, min: [-X, s > 0 ? P / 2 : -P / 2 - 45, zt - 70], max: [X, s > 0 ? P / 2 + 45 : -P / 2, zt], chamfer: { direction: [0, 0, -1], size: 35 } });
    for (const dx of [-22, 22]) b.bolt({ pos: [dx, -P / 2 - 45, zt - 35 + Math.sign(dx) * 8], dir: [0, 1, 0], clamp: P + 90, d: 8, label: 'bearers–post' });
    const boards = distribution(-X, X, 95, 6, 'equal');
    for (const q of boards) {
      b.block({ name: 'Tray board', section: '22x95', ...PANEL, rip: q.rip, ripCuts: q.rip ? 1 : 0, min: [q.a0, -Y, zt], max: [q.a1, Y, zf], remark: '6 mm gap: rain runs off, seed can be brushed out' });
      const lo = Math.max(q.a0 + 14, -X + 38), hi = Math.min(q.a1 - 14, X - 38);   // clear of the bevel of the bearer
      for (const s of [1, -1]) for (const x0 of [lo, hi]) {
        const x = x0 + clearOfBolts(b, (k) => [x0 + k, s * (P / 2 + 22.5), zt - 70], [0, 0, 1], 80);
        b.screw({ pos: [x, s * (P / 2 + 22.5), zt - 62], dir: [0, 0, 1], through: 62, receive: T, insertion: 18, type: 'structuralScrew5', label: 'bearer–tray board (from below)' });
        b.hole({ pos: [x, s * (P / 2 + 22.5), zt - 70], dir: [0, 0, 1], d: 12, L: 8, label: 'counterbore Ø12 × 8 for the screw head' });
      }
    }
    // edge all round: 22 × 95 ripped to 60, top 38 above the tray
    const z0 = zt, z1 = zt + 60, R = { section: '22x95', ...PANEL, rip: 60, ripCuts: 1 };
    for (const s of [1, -1]) {
      b.block({ name: 'Long tray edge', ...R, min: [-X - T, s > 0 ? Y : -Y - T, z0], max: [X + T, s > 0 ? Y + T : -Y, z1], remark: 'round the top edge' });
      b.block({ name: 'Short tray edge', ...R, min: [s > 0 ? X : -X - T, -Y, z0], max: [s > 0 ? X + T : -X, Y, z1], remark: 'round the top edge' });
      for (const e of [1, -1]) {
        for (const dz of [-8, 8]) b.screw({ pos: [e * (X - 22.5) + dz, s * (Y + T), zf + 22 + dz], dir: [0, -s, 0], through: T, receive: 45, insertion: 30, type: 'deckScrew', label: 'tray edge–corner post' });
        for (const dz of [-8, 8]) b.screw({ pos: [s * (X + T), e * (Y - 22.5) + dz, zf + 22 - dz], dir: [-s, 0, 0], through: T, receive: 45, insertion: 30, type: 'deckScrew', label: 'tray edge–corner post' });
      }
    }
    // corner posts, screwed from below through the tray
    for (const sx of [1, -1]) for (const sy of [1, -1]) {
      b.block({ name: 'Roof post', section: '45x45', ...KV, min: [sx > 0 ? X - 45 : -X, sy > 0 ? Y - 45 : -Y, zf], max: [sx > 0 ? X : -X + 45, sy > 0 ? Y : -Y + 45, ze] });
      for (const e of [-10, 10]) b.screw({ pos: [sx * (X - 22.5) + e, sy * (Y - 22.5), zt], dir: [0, 0, 1], through: T, receive: 200, insertion: 33, type: 'deckScrew', label: 'tray–roof post (from below)' });
    }
    b.end();

    b.begin('Feeder roof', 'two gables, hanging beam and boards with roofing felt');
    for (const s of [1, -1]) {
      const x0 = s > 0 ? X : -X - T, zb = zr - 145;
      b.part({ name: 'Feeder gable', section: '22x145', ...PANEL, poly: [[x0, -Y, zb], [x0, Y, zb], [x0, Y, ze], [x0, 0, zr], [x0, -Y, ze]], n: [1, 0, 0], as: [0, 1, 0], length: D, remark: `top cut at ${Math.round(pitch)}° on both sides` });
      const zm = (Math.max(zb, zf) + ze) / 2;
      for (const sy of [1, -1]) for (const e of [-9, 9]) b.screw({ pos: [s * (X + T), sy * (Y - 22.5) + e, zm + e * 0.6], dir: [-s, 0, 0], through: T, receive: 45, insertion: 30, type: 'deckScrew', label: 'gable–roof post' });
    }
    const zB = zr - 22.5 * tan - 1;                              // hanging beam: upper corners just under the boards
    b.block({ name: 'Hanging beam', section: '45x70', ...KV, min: [-X, -22.5, zB - 70], max: [X, 22.5, zB] });
    for (const s of [1, -1]) for (const dz of [-18, 18]) b.screw({ pos: [s * (X + T), 0, zB - 35 + dz], dir: [-s, 0, 0], through: T, receive: 200, insertion: 50, type: 'deckScrew', label: 'gable–hanging beam' });
    const nh = W >= 560 ? 3 : 2;
    for (let i = 0; i < nh; i++) b.hardware({ id: 'eyeScrew', pos: [-X + (W * (i + 0.5)) / nh, 0, zB - 70], n: [0, 0, -1], as: [1, 0, 0], size: [16, 16, 3], label: 'eye screw for a seed tube', explanation: 'under the hanging beam, for seed tubes and suet balls' });
    const H = Y + OY;                                              // small, so the lowest board still lies on the gable
    gableRoof(b, { spread: 'equal', pitch, H, zr, x0: -X - T - OX, x1: X + T + OX, section: '22x95', part: { name: 'Feeder roof board', ...PANEL }, cover: 'roofingFelt', flap: 17, articles: false, edgeLabel: 'Roofing felt (folded edge)',
      attach: (Q, down, sm, q) => {
        const wide = q.a1 - q.a0 >= 60 ? [-20, 20] : [0];
        for (const s of [1, -1]) for (const e of wide) {
          const l = Math.min(Math.max(sm + e, 14), Y / Math.cos(Math.atan(tan)) - 8);
          b.screw({ pos: Q(l, s * (X + T / 2), T), dir: down, through: T, receive: 60, insertion: 32, type: 'deckScrew', label: 'roof board–gable' });
        }
      } });
    b.article('roofingFeltStrip', 1, 'one strip over both halves, folded over the edges and nailed');
    b.article('roofingNail', 1, 'nail down the roofing felt');
    b.end();
    stability(p, b, { X, Y, zt, zr });

    b.infoLine('Outside dimension (W × D × H)', `${W + 2 * T + 2 * OX} × ${Math.round(2 * H)} × ${Math.round(zr + 30)} mm`);
    b.infoLine('Free height under the hanging beam', `${Math.round(zB - 70 - zf)} mm`);
    b.message('info', 'Hang the food in tubes and holders and use the tray only to catch what falls: birds that walk through their food spread salmonella. Give no more than they eat in one or two days, mainly from November to April (advice of BirdLife Sverige and SVA).');
    b.message('info', 'Brush the tray every few days and wash it with warm water and soap a few times per season, with gloves on. Sick or dead birds: stop feeding for 2–4 weeks and clean everything.');
    b.message('info', 'Place it 2–3 m from bushes (shelter near, but no hiding place for cats) and either closer than 1 m to a window or far away from it. Leave the tray and the roof unpainted inside.');
    b.size('front', [-X - T - OX, 0, zr + 60], [X + T + OX, 0, zr + 60], 'h', 'upper', 0);
    b.size('front', [-X - T - OX, 0, 0], [-X - T - OX, 0, zt], 'v', 'left', 0);
    b.size('front', [X + T, 0, zf], [X + T, 0, ze], 'v', 'right', 0);
    b.size('side', [0, -Y - T, zt], [0, Y + T, zt], 'h', 'lower', 0);
    b.size('side', [0, -H, zr + 60], [0, H, zr + 60], 'h', 'upper', 0);
    b.step(p.foot === 'cross' ? 'Make the cross foot: every arm lies against one side of the post and against the end of the next arm. Screw them round the post one after the other.' : 'Dig a hole for the footing, set the form tube, fill it with concrete and place the post base plumb in it. Let it harden before you mount the post.');
    b.step('Saw the bevels on the bearers and bolt them on both sides of the post, flush with its top. Drill the counterbores under them and screw the tray boards on from below with 6 mm gaps.');
    b.step('Rip the tray edges to 60 mm. Screw the edges round the tray, stand the corner posts in the corners and screw them on from below and through the edges.');
    b.step('Saw both gables from one board each, screw them to the posts and fix the hanging beam between them.');
    b.step('Screw on the roof boards from the eaves up; at the ridge one half runs over the other. Fold the roofing felt over the ridge and all edges and nail it. Turn in the eye screws and hang up the tubes.');
  },
};

/** Post with a post base in concrete, or with four arms that lie round it like a pinwheel. */
function foot(p, b, zt) {
  const h = P / 2;
  b.block({ name: 'Feeder post', section: '95x95', groups: ['pressureTreated'], min: [-h, -h, 0], max: [h, h, zt] });
  if (p.foot !== 'cross') {
    b.hardware({ id: 'postShoe96', pos: [0, 0, 0], n: [0, 0, -1], as: [1, 0, 0], size: [95, 95, 6], colour: '#555', label: 'post base', explanation: 'cast in the wet concrete footing, post 50 mm above the ground' });
    b.article('concreteFooting', 1, 'one footing under the post');
    return;
  }
  const R = 750, arm = (min, max, dir) => b.block({ name: 'Foot arm', section: '45x95', groups: ['pressureTreated'], min, max, chamfer: { direction: dir.map((v, i) => (i === 2 ? 1 : v)), size: 40 } });
  arm([-h, h, 0], [R, h + 45, 95], [1, 0, 0]); arm([h, -R, 0], [h + 45, h, 95], [0, -1, 0]);
  arm([-R, -h - 45, 0], [h, -h, 95], [-1, 0, 0]); arm([-h - 45, -h, 0], [-h, R, 95], [0, 1, 0]);
  // each arm to the post (two screws) and into the end of the next arm (two screws)
  const screw = (pos, dir, insertion, label) => { for (const dz of [-22, 22]) b.screw({ pos: [pos[0], pos[1], 47.5 + dz], dir, through: 45, receive: 95, insertion, type: 'structuralScrew6', label }); };
  for (const [ox, oy, dir] of [[-10, h + 45, [0, -1, 0]], [h + 45, 10, [-1, 0, 0]], [10, -h - 45, [0, 1, 0]], [-h - 45, -10, [1, 0, 0]]]) screw([ox, oy], dir, 35, 'foot arm–post');
  screw([h + 22.5, h + 45], [0, -1, 0], 55, 'foot arm–foot arm'); screw([h + 45, -h - 22.5], [-1, 0, 0], 55, 'foot arm–foot arm');
  screw([-h - 22.5, -h - 45], [0, 1, 0], 55, 'foot arm–foot arm'); screw([-h - 45, h + 22.5], [1, 0, 0], 55, 'foot arm–foot arm');
}

/** Wind on roof and post against the weight: only for the cross foot (with four paving slabs of 10 kg on it). */
function stability(p, b, { X, Y, zt, zr }) {
  b.bending({ name: 'Tray board (cat of 6 kg on the edge)', L: Math.max(60, Y - P / 2 - 22), t: T, w: 60, P: 60, kind: 'cantilever' });
  if (p.foot !== 'cross') return;
  const area = (2 * X * (zr - zt) * 0.5 + P * zt) / 1e6, F = Math.round(WIND_QP.garden * 1000 * 1.2 * area);
  b.tilt({ name: 'wind on the feeder (garden)', P: F, armLoad: (zt + zr) / 2 * 0.75, armWeight: 750 * Math.SQRT1_2, extraKg: 40, advice: 'Use a post base in concrete.' });
  b.message('warning', 'Cross foot: lay a paving slab of at least 10 kg on each arm corner, or fix the arms with ground pegs. In an open, windy place use the concrete footing.');
}
