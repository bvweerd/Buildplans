// Surround for a washing machine and a dryer: a solid worktop on frames beside and between the machines, open at the back, with an open bay.
//  - the frames do not touch the machines: they may vibrate freely and slide out to the front;
//  - no bottom and no back panel: air for the dryer, room for hoses, and the tap stays in reach through the open bay;
//  - outer frames clad with upright boards from inside; rails and corner blocks as in the cabinets.
import { axes, cornerBlock, cornerCleat, layer, panel } from '../blocks/basis.js';
import { finishParameter, number } from '../blocks/parameters.js';

const P = 45, T = 21, RAIL = 43, LOW = 69, TB = 15, OV = 15;  // post, board, top rail, lower rail, side boards, overhang of the top

export default {
  id: 'laundrySurround', name: 'Surround for washing machine and dryer', sv: 'Tvättbänk över tvättmaskin och torktumlare', category: 'Bathroom & sauna', outside: false,
  description: 'Solid worktop over one or two front-loading machines, with an open bay for detergent through which you reach the tap. The machines stand free, keep their air and slide out to the front.',
  parameters: [
    { id: 'machines', label: 'Machines side by side', group: 'Layout', type: 'number', min: 1, max: 2, step: 1, defaultValue: 2 },
    { id: 'bay', label: 'Open bay', group: 'Layout', type: 'choice', defaultValue: 'right', options: [{ value: 'none', label: 'None' }, { value: 'left', label: 'Left' }, { value: 'right', label: 'Right' }], hint: 'put it where the tap and the drain are' },
    number('bayWidth', 'Width of the open bay', 220, 500, 320, { group: 'Layout', isVisible: (p) => p.bay !== 'none' }),
    { id: 'shelves', label: 'Shelves in the bay', group: 'Layout', type: 'number', min: 1, max: 3, step: 1, defaultValue: 2, isVisible: (p) => p.bay !== 'none' },
    number('machineWidth', 'Machine width', 550, 700, 600, { group: 'Machines', hint: 'nearly all are 595–600' }),
    number('machineHeight', 'Machine height', 800, 900, 850, { group: 'Machines', hint: 'nearly all are 845–850; feet screwed out add up to 10' }),
    number('machineDepth', 'Machine depth', 400, 700, 600, { group: 'Machines', hint: 'without the door' }),
    number('rear', 'Space behind the machines', 60, 200, 100, { group: 'Machines', hint: 'hoses, drain and tap; ask the manual of the machine' }),
    number('gap', 'Free space beside and above each machine', 15, 60, 20, { group: 'Machines', step: 5, hint: 'the manual of the machine goes first' }),
    finishParameter('lacquer'),
  ],
  groups: () => ['planed', 'structural'],
  fixMat: () => 'stainless_a2',
  build(p, b) {
    const A = axes(b), hp = p.machineHeight + p.gap + RAIL, D = p.machineDepth + p.rear, y0 = -D / 2, y1 = D / 2;
    // bays from left to right: clear width between the posts
    const open = p.machineWidth + 2 * p.gap, bays = Array.from({ length: p.machines }, () => ({ w: open, machine: true, x0: 0, x1: 0 }));
    if (p.bay !== 'none') bays[p.bay === 'left' ? 'unshift' : 'push']({ w: p.bayWidth, machine: false, x0: 0, x1: 0 });
    const total = bays.reduce((t, v) => t + v.w + P, P), X = total / 2, frames = [-X];
    for (const v of bays) { v.x0 = frames[frames.length - 1] + P; v.x1 = v.x0 + v.w; frames.push(v.x1); }
    const c = { p, b, A, hp, D, y0, y1, bays, frames, X, H: hp + T };
    sideFrames(c);
    longRails(c);
    for (const v of bays) if (v.machine) machine(c, v); else shelves(c, v);
    worktop(c);
    finish(c);
  },
};

/** Upright frames: front and rear post with an upper and a lower rail; the outer ones clad on the outside. */
function sideFrames(c) {
  const { b, A, hp, y0, y1, frames, X } = c;
  frames.forEach((x, i) => {
    const side = i === 0 ? -1 : i === frames.length - 1 ? 1 : 0;
    b.begin(side ? 'Outer frame' : 'Middle frame', `posts, rails and corner blocks${side ? '; upright boards screwed on from inside' : ''}`);
    for (const y of [y0, y1 - P]) A.block('Post', '45x45', [x, y, 0], [x + P, y + P, hp], { remark: 'plastic glide under the end grain: the floor gets wet' });
    if (!side) for (const z of [60, hp - P]) A.block('Middle rail', '45x45', [x, y0 + P, z], [x + P, y1 - P, z + P]);
    else {
      const xr = side > 0 ? x + P - T : x;
      for (const z of [60, hp - LOW]) A.block('Side rail', '21x69', [xr, y0 + P, z], [xr + T, y1 - P, z + LOW]);
      // the boards first: blocks and cleat then cover the heads of their screws
      panel(A.sub({ o: [side * X, 0, 0], u: [0, 1, 0], v: [side, 0, 0] }), { name: 'Side board', visible: 'front', size: '15x95', s: [20, hp], r: [y0, y1], surface: 0, side: 1, direction: 'standing', distribution: 'equal', label: 'side board–side rail/post', filter: /Post|Side rail/, extra: { remark: 'ends 20 mm above the floor' } });
      cornerCleat(A.sub({ u: [0, 1, 0], v: [1, 0, 0] }), { name: 'Top cleat', u0: y0 + P, u1: y1 - P, v: side > 0 ? xr : xr + T, side: -side, z: hp, outside: false, receive: T, label: 'top cleat–side rail (+ glue)' });
    }
    for (const [y, e] of [[y0 + P, -1], [y1 - 2 * P, 1]]) {
      // corner blocks inside the thickness of the frame: beside the thin rail of an outer frame, above or below the thick one of a middle frame
      const xa = side > 0 ? x : x + T, blocks = side ? [[xa, 60, 60 + LOW], [xa, hp - LOW, hp - 33]] : [[x, 60 + P, 60 + 2 * P], [x, hp - 2 * P, hp - P]];
      blocks.forEach(([xb, z0, z1], k) => cornerBlock(A, { from: [xb, y, z0], to: [xb + (side ? P - T : P), y + P, z1], ...(side ? { extra: { rip: P - T, ripCuts: 1 } } : {}),
        targets: [side ? { dir: [side, 0, 0], thickness: T, label: 'block–side rail' } : { dir: [0, 0, k ? 1 : -1], thickness: P, label: 'block–side rail' }, { dir: [0, e, 0], thickness: P, label: 'block–post' }] }));
    }
    b.end();
  });
}

/** Front and rear rail under the top in every bay; a low rail behind the machines keeps the frames upright. */
function longRails(c) {
  const { A, hp, y0, y1, bays } = c;
  const rail = (v, name, size, y, z, h, e) => {
    A.block(name, size, [v.x0, y, z], [v.x1, y + T, z + h]);
    const ya = e < 0 ? y + T : y - (P - T);
    for (const s of [-1, 1]) cornerBlock(A, { from: [s < 0 ? v.x0 : v.x1 - P, ya, z], to: [s < 0 ? v.x0 + P : v.x1, ya + P - T, z + h], extra: { rip: P - T, ripCuts: 1 }, targets: [{ dir: [0, e, 0], thickness: T, label: 'block–long rail' }, { dir: [s, 0, 0], thickness: P, label: 'block–post' }] });
  };
  for (const v of bays) {
    rail(v, 'Front long rail', '21x43', y0, hp - RAIL, RAIL, -1);
    rail(v, 'Rear long rail', '21x43', y1 - T, hp - RAIL, RAIL, 1);
    if (v.machine) rail(v, 'Low rear rail', '21x95', y1 - T, 160, 95, 1);
  }
}

/** Outline of a machine, only as a picture. */
function machine(c, v) {
  const { p, b, y0 } = c, w = p.machineWidth, x = v.x0 + p.gap, h = p.machineHeight, name = 'Washing machine or dryer (not included)';
  b.cladding({ name, poly: [[x, y0 + 2, 0], [x + w, y0 + 2, 0], [x + w, y0 + 2 + p.machineDepth, 0], [x, y0 + 2 + p.machineDepth, 0]], n: [0, 0, 1], as: [1, 0, 0], t: h, colour: '#eef0f1', kg: 0 });
  const ring = (r) => Array.from({ length: 24 }, (_, i) => { const a = (i * Math.PI) / 12; return [x + w / 2 + r * Math.cos(a), y0 + 2, h * 0.47 + r * Math.sin(a)]; });
  b.cladding({ name, poly: ring(165), n: [0, -1, 0], as: [1, 0, 0], t: 25, colour: '#b9c0c5', kg: 0 });
  b.cladding({ name, poly: ring(125).map(([a, y, z]) => [a, y - 25, z]), n: [0, -1, 0], as: [1, 0, 0], t: 3, colour: '#4d565c', kg: 0 });
}

/** Shelves in the open bay on support battens against the posts; the space behind them stays free for the tap. */
function shelves(c, v) {
  const { p, b, A, hp, y0, y1 } = c, n = p.shelves, low = 100, step = (hp - RAIL - low) / n, yE = y1 - p.rear;
  c.clear = step - T;
  for (let i = 0; i < n; i++) {
    const z = low + i * step;
    b.begin('Shelf', 'boards on two support battens');
    for (const [x, s] of [[v.x0, -1], [v.x1 - T, 1]]) {
      A.block('Support batten', '21x43', [x, y0 + 8, z - 43], [x + T, y1 - 5, z], { chamfer: { direction: [0, -1, -1], size: 12 } });
      for (const y of [y0 + 20, y0 + 36, y1 - 34, y1 - 18]) A.screw([s > 0 ? x : x + T, y, z - 21.5], [s, 0, 0], { through: T, receive: P, insertion: 25, type: 'woodScrew', label: 'support batten–post (+ glue)' });
      b.glue(1);
    }
    layer(A, { name: 'Shelf', visible: 'upper', size: '21x95', s: [v.x0, v.x1], r: [y0, yE], surface: z, distribution: 'equal', gap: 4, label: 'shelf–support batten', filter: /Support batten/ });
    b.end();
  }
  b.bending({ name: 'Support batten (full shelf, 20 kg)', L: c.D - 2 * P, t: 43, w: T, n: 2, P: 125, duration: 'long' });
}

/** Glued worktop over the whole length. */
function worktop(c) {
  const { b, A, hp, y0, y1, X } = c, xT = X + TB + OV;
  b.begin('Worktop', 'boards glued into one panel; screwed on from below through rails and cleats');
  const top = layer(A, { name: 'Top board', visible: 'upper', size: '21x118', s: [-xT, xT], r: [y0 - OV, y1], surface: hp, distribution: 'equal', glued: true, label: 'top–rail', filter: /long rail|Top cleat|Middle rail/, extra: { remark: 'round over the edges' } });
  b.glue(3 * (top.boards.length - 1));
  b.end();
  c.xT = xT;
}

/** Strength, anchors, sizes, info and steps. */
function finish(c) {
  const { p, b, H, D, y0, y1, bays, xT } = c, m = bays.find((v) => v.machine), r = Math.round;
  b.bending({ name: 'Worktop (laundry basket and someone leaning on it, 75 kg)', L: m.w, t: T, w: 300, P: 750 });
  b.wallAnchor({ side: 1, explanation: 'anchor the worktop to the wall' });
  b.message('info', 'Nothing of the surround may touch the machines: a washing machine shakes when it spins. Level it on its own feet on the floor, never on a wooden base, and keep the free space all round.');
  b.message('info', 'Dryer: leave the front, the back and the space beside it open, so the warm air can get away. A vented dryer needs a hose to the outside. The clearances in the manual of the machine go before those of this drawing.');
  b.message('warning', 'Do not put a machine on the worktop or on a shelf: it weighs 50–80 kg and shakes. A dryer on top of the washing machine needs the stacking kit of the manufacturer, and does not fit in this surround.');
  b.message('info', p.bay === 'none' ? 'The tap must stay in reach without moving a machine. Without an open bay that only works when the tap is above the worktop or beside the surround.' : 'Tap and drain: through the open bay you reach the tap without moving a machine. Close the tap when you go away, and put a drip tray with a leak alarm under the machine.');
  b.size('front', [-xT, 0, H], [xT, 0, H], 'h', 'upper', 0);
  for (const v of bays) b.size('front', [v.x0, 0, 0], [v.x1, 0, 0], 'h', 'lower', 0);
  b.size('front', [-xT, 0, 0], [-xT, 0, H], 'v', 'left', 0);
  b.size('front', [xT, 0, 0], [xT, 0, c.hp - RAIL], 'v', 'right', 0);
  b.size('side', [0, y0 - OV, H], [0, y1, H], 'h', 'upper', 0);
  b.infoLine('Outside dimension (W × D × H)', `${r(2 * xT)} × ${r(D + OV)} × ${H} mm`);
  b.infoLine('Opening per machine', `${m.w} × ${c.hp - RAIL} mm (w × h), ${D} mm deep with ${p.rear} mm for the hoses`);
  if (p.bay !== 'none') b.infoLine('Open bay', `${p.bayWidth} mm wide, ${p.shelves} shelves with ${r(c.clear)} mm between them; ${p.rear} mm free behind the shelves`);
  b.step('Measure your machines, with the feet screwed out and the hoses connected, and find the tap, the drain and the socket. Check the clearances in the manuals and change the sizes before you cut.');
  b.step('Frames: lay front and rear post with the upper and lower rail flat and screw the upright boards of the outer frames on from inside. Then glue and screw the corner blocks in the corners and the top cleats along the upper rails.');
  b.step('Set the frames upright and join them with the front and rear rails and corner blocks; the low rail goes behind the machines. Check the diagonals and that a machine passes everywhere.');
  if (p.bay !== 'none') b.step('Open bay: glue and screw the support battens to the posts, level left and right, and screw the shelves on from below.');
  b.step('Glue the worktop from boards (rip the edges straight), let it dry 24 hours and sand it flat. Lay it on the frames and screw it on from below; make the holes oval across the grain, so it can move.');
  b.step('Varnish everything at least three times, also the end grain of the posts and the underside of the top. Fit plastic glides under the posts.');
  b.step('Put the surround against the wall and screw the two angle brackets under the top to the wall. Then slide the machines in and level them.');
}
