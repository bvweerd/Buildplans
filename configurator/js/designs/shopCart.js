// Rolling shop cart: a stand of posts and rails on two bolsters with braked castors straight under the legs, a thick glued top,
// drawers or a middle shelf, and the top rails run on into a push handle.
import { axes } from '../blocks/basis.js';
import { drawer, runnerLength } from '../blocks/drawer.js';
import { finishParameter, number, sizeChoice } from '../blocks/parameters.js';
import { stand } from '../blocks/stand.js';
import { buildTop } from '../blocks/top.js';
import { ownWeight } from '../blocks/wallHanging.js';
import { handleParameter } from '../blocks/pull.js';

const CASTOR = 128, OV = 25, REACH = 130, ROD = 33;          // height of the castor; overhang of the top; handle

export default {
  id: 'shopCart', name: 'Rolling shop cart', sv: 'Verkstadsvagn på hjul', category: 'Workshop', outside: false,
  description: 'Cart on four braked castors with a thick solid top, drawers or a middle shelf, a lower shelf and a push handle. Extra bench where you need it, and out of the way after.',
  parameters: [
    number('length', 'Length', 700, 1000, 900),
    number('width', 'Width', 600, 750, 650, { hint: 'wider = steadier' }),
    number('height', 'Height', 800, 950, 880, { hint: 'as high as your workbench or table saw' }),
    { id: 'layout', label: 'Under the top', group: 'Layout', type: 'choice', defaultValue: 'drawers', options: [{ value: 'drawers', label: 'Drawers' }, { value: 'shelf', label: 'Middle shelf' }] },
    { id: 'drawers', label: 'Number of drawers', group: 'Layout', type: 'number', min: 1, max: 3, step: 1, defaultValue: 2, isVisible: (p) => p.layout === 'drawers' },
    sizeChoice('top', 'Top', '45x145', ['45x95', '45x145']),
    { id: 'load', label: 'Load on the top', group: 'Load', type: 'number', unit: 'kg', min: 50, max: 200, step: 10, defaultValue: 100 },
    finishParameter('furnitureOil'),
    handleParameter(undefined, { isVisible: (p) => p.layout === 'drawers' }),
  ],
  groups: () => ['structural', 'planed', 'panel', 'dowelRod'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const X = p.length / 2 - OV, Y = p.width / 2 - OV, hp = p.height - 45, zFoot = CASTOR + 45;
    const top = buildTop(b, { topType: 'glued', topSection: p.top, topRipping: true }, { x0: -X - OV, x1: X + OV, y0: -Y - OV, y1: Y + OV, z: hp, direction: 'length' });
    const zMid = Math.round((zFoot + 92 + hp - 70) / 2) - 70;
    const levels = [{ z: zFoot, name: 'bottom rail', shelf: true }, ...(p.layout === 'shelf' ? [{ z: zMid, name: 'middle rail', shelf: true, title: 'Middle shelf' }] : [])];
    const st = stand(b, { X, Y, zFoot, zTop: hp, levels, extend: REACH });
    const c = { p, b, X, Y, hp, zFoot, top, st };
    base(c);
    fixTop(c);
    handle(c);
    c.rows = p.layout === 'drawers' ? drawers(c) : 0;
    finishCart(c);
  },
};

/** Bolsters flat under the ends, with a castor under every leg. */
function base({ b, X, Y, st }) {
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? -X : X - 145;
    b.begin('Bolster', 'flat under the legs, with two castors');
    b.block({ name: 'Bolster', section: '45x145', min: [x0, -Y, CASTOR], max: [x0 + 145, Y, CASTOR + 45] });
    for (const sy of [-1, 1]) b.hardware({ id: 'castor100', pos: [x0 + 72.5, sy * (Y - 55), CASTOR], n: [0, 0, -1], as: [1, 0, 0], size: [105, 85, 4], colour: '#8a8d91', label: 'swivel castor Ø100 with brake', explanation: 'plate with 4 screws 6 × 40 under the bolster, straight under the leg' });
    b.end();
    const up = (x, y, label) => b.screw({ pos: [x, y, CASTOR], dir: [0, 0, 1], through: 45, receive: 70, insertion: 55, type: 'structuralScrew6', label });
    for (const sy of [-1, 1]) {
      for (const x of [x0 + 15, x0 + 130]) up(x, sy * (Y - 22.5), 'bolster–long rail (from below)');
      up(s * (st.xInner + 22.5), sy * (Y / 3), 'bolster–short rail (from below)');
    }
  }
}

/** Top: from below through the top rails, clear of the glue lines. */
function fixTop({ b, X, Y, hp, top, st }) {
  const seams = top.boards.map((q) => q.a1), up = (x, y) => {
    const near = seams.find((q) => Math.abs(q - y) < 10), y1 = near === undefined ? y : near + (y >= near ? 10 : -10);
    b.screw({ pos: [x, y1, hp - 70], dir: [0, 0, 1], through: 70, receive: 45, insertion: 30, type: 'structuralScrew5', label: 'top rail–table top (from below)' });
  };
  const n = Math.ceil((2 * X - 200) / 300) + 1;
  for (const s of [-1, 1]) {
    for (let i = 0; i < n; i++) up(-X + 100 + (i * (2 * X - 200)) / (n - 1), s * (Y - 22.5));
    for (const y of [-Y / 3, Y / 3]) up(s * (st.xInner + 22.5), y);
  }
}

/** Round rod between the ends of the top rails. */
function handle({ b, X, Y, hp, st }) {
  const x = X + REACH - 35, z = hp - 35, l = st.yInner;
  b.block({ name: 'Push handle (round rod ø33)', section: '33x33', groups: ['dowelRod'], min: [x - ROD / 2, -l, z - ROD / 2], max: [x + ROD / 2, l, z + ROD / 2] });
  for (const s of [-1, 1]) for (const dz of [-8, 8]) b.screw({ pos: [x, s * Y, z + dz], dir: [0, -s, 0], through: 45, receive: 200, insertion: 45, type: 'structuralScrew5', label: 'top rail–handle (+ glue)' });
  b.glue(2);
}

/** Drawers over the full width, fronts in the plane of the rails; returns how many fit. */
function drawers(c) {
  const { p, b, X, Y, hp, zFoot, st } = c, A = axes(b), z1 = hp - 73, room = z1 - (zFoot + 92) - 150;
  const n = Math.min(p.drawers, Math.floor(room / 120)), hF = Math.min(150, Math.floor(room / n));   // fronts 120–150 high
  if (n < p.drawers) b.adjusted(`Drawers ${p.drawers} → ${n}: at least 150 mm stays free above the lower shelf.`);
  const u = st.xLeg - 21, y0 = -Y + 21, NL = runnerLength(st.yInner - y0 - 5);
  const fronts = Array.from({ length: n }, (_, i) => ({ x0: -X + 3, x1: X - 3, z0: z1 - (i + 1) * hF + 3, z1: z1 - i * hF }));
  for (const f of fronts) for (const s of [-1, 1]) {        // all bearers first: the drawers hang on them
    const zr = f.z0 + 47;                                    // middle of the runner, as drawer() places it
    A.block('Runner bearer', '21x69', [Math.min(s * u, s * (u + 21)), y0, zr - 34.5], [Math.max(s * u, s * (u + 21)), st.yInner, zr + 34.5]);
    for (const y of [-(st.yInner - 22.5), st.yInner - 22.5]) for (const dz of [-24, 24]) A.screw([s * u, y, zr + dz], [s, 0, 0], { through: 21, receive: 70, insertion: 34, type: 'woodScrew', label: 'runner bearer–leg' });
  }
  for (const f of fronts) drawer(A, { u0: -u, u1: u, y0, NL, front: f, low: f.z0 + 12, high: f.z1 - 12 });
  c.NL = NL;
  return n;
}

/** Tipping, strength, castors, sizes and steps. */
function finishCart(c) {
  const { p, b, X, Y, hp, zFoot, top, rows, NL } = c, own = ownWeight(b) + 6, H = p.height, track = Y - 55 - 35;   // castor turned inwards: 35 mm trail
  const kg = own + p.load + 40;
  b.tilt({ name: 'leaning on the long edge of the top (40 kg)', P: 400, armLoad: Y + OV - track, armWeight: track, kg: own, advice: 'Make the cart wider.' });
  b.tilt({ name: 'pushed sideways over a threshold with a full load on top', P: 0.1 * 9.81 * (own + p.load), armLoad: H + 100, armWeight: track, kg: own + p.load, advice: 'Make the cart wider.' });
  if (rows) b.tilt({ name: 'one drawer pulled right out with 20 kg', P: 200, armLoad: Y - 21 + NL / 2 - track, armWeight: track, kg: own, advice: 'Make the cart wider.' });
  b.bending({ name: 'Table top (load in the middle)', L: 2 * Y - 45, t: 45, w: Math.min(300, top.wStrength ?? 300), n: 1, P: 10 * p.load, duration: 'medium' });
  b.bending({ name: 'Long top rail (half of the load in the middle)', L: 2 * (X - 70), t: 70, w: 45, n: 1, P: 5 * p.load, duration: 'medium' });
  b.infoLine('Castors', `4 × Ø100 with brake, 200 kg each; ± ${Math.round(kg / 3)} kg per castor when only three touch the floor`);
  b.message('info', 'Brakes on before you work on it. Heavy machines on the lower shelf, not on top, and pull out one drawer at a time. Push at the handle, over a threshold along the length.');
  b.size('front', [-X - OV, 0, H], [X + OV, 0, H], 'h', 'upper', 0);
  b.size('front', [X + OV, 0, hp], [X + REACH, 0, hp], 'h', 'upper', 0);
  b.size('front', [-X - OV, 0, 0], [-X - OV, 0, H], 'v', 'left', 0);
  b.size('front', [-X, 0, 0], [-X, 0, zFoot + 92], 'v', 'left', 1);
  b.size('side', [0, -Y - OV, H], [0, Y + OV, H], 'h', 'upper', 0);
  b.size('side', [0, -Y + 55, 0], [0, Y - 55, 0], 'h', 'lower', 0);
  b.infoLine('Outside dimension', `${Math.round(2 * X + OV + REACH)} × ${Math.round(2 * Y + 2 * OV)} × ${H} mm`);
  b.step('Make two side frames: two legs with the short rails on the inside, screwed through the legs (pre-drill Ø4). Join them with the long rails on the outside; the two top rails run on for the handle.');
  b.step('Screw the bolsters under the rails from below, then the castors under the bolsters, straight under the legs. Set the cart on its wheels and check that it stands level.');
  b.step('Glue the corner cleats against the inside of the long rails and screw the shelf boards on from below.');
  b.step('Glue the handle between the ends of the top rails and screw it from outside; pre-drill the end grain.');
  if (rows) b.step('Screw the runner bearers to the legs, level and parallel. Build the drawers, hang them on the runners and screw the fronts on last, from inside, with 3 mm between them.');
  b.step('Lay the top face down, set the cart upside down on it with equal overhang and screw it on from below through the top rails.');
}
