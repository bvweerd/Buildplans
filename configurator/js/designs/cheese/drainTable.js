// Draining table: stainless gastronorm pans hang by their rims between the rails. A perforated pan drains the curd into a
// deep one below it, so all the whey is caught and everything that touches cheese goes in the dishwasher.
import { axes, cornerCleat, distribution } from '../../blocks/basis.js';
import { LEG, legFrame, RAIL } from '../../blocks/legFrame.js';
import { finishParameter, number } from '../../blocks/parameters.js';
import { boxShape } from '../../blocks/roundShape.js';
import { STEEL } from './shared.js';

const PAN = { l: 530, w: 325, il: 505, iw: 300, deep: 150 };  // GN 1/1: outside with rim, body
const RH = 95, T = 28, SHELF = 200, SH = 70, END = RAIL + LEG;
const PITCH = PAN.iw + 5 + RAIL;                           // pan body, play, bearer between two pans

export default {
  id: 'cheeseDrainTable', name: 'Cheese draining table with whey pans', sv: 'Avrinningsbord för ost', category: 'Kitchen & dining', outside: false,
  description: 'Working table for moulding and draining curd: standard stainless pans hang in the frame and catch the whey, with a worktop beside them and a shelf for moulds and pails.',
  parameters: [
    { id: 'pans', label: 'Draining places (pans GN 1/1)', group: 'Dimensions', type: 'number', min: 1, max: 4, step: 1, defaultValue: 2, hint: 'one place holds two moulds of Ø200 mm' },
    number('worktop', 'Worktop beside the pans', 200, 900, 500, { step: 50 }),
    number('height', 'Working height', 800, 950, 900, { hint: 'about 100 mm below your elbow' }),
    { id: 'shelf', label: 'Shelf underneath', group: 'Layout', type: 'tick', defaultValue: true },
    finishParameter('furnitureOil'),
  ],
  groups: () => ['structural', 'planed', 'deckingBoards_spruce', 'batten'],
  fixMat: () => 'stainless_a2',
  build(p, b) {
    const H = p.height, zt = H - T, Y = (PAN.il + 5) / 2 + RAIL, yi = Y - RAIL;
    const left = END + RAIL, right = Math.max(p.worktop, left), L = left + p.pans * PITCH - RAIL + right, X = L / 2;
    const A = axes(b), k = { p, b, A, X, Y, yi, zt, H, u0: -X + left, uR: X - right };
    b.begin('Base', 'four legs, rails bolted outside the legs, bearers between the pans');
    legFrame(A, { X, Y, top: zt, rails: [{ name: 'Top', z: zt - RH, h: RH }, { name: 'Shelf', z: SHELF, h: SH }], remark: 'treat the foot with end-grain preservative; the floor gets wet' });
    bearers(k);
    b.end();
    boards(k, 'End board', -X, k.u0 - 14, k.u0 - RAIL);
    boards(k, 'Worktop board', k.uR + 14, X, k.uR);
    if (p.shelf) shelf(k);
    pans(k);
    b.bending({ name: 'Long rail (pans full of whey)', L: L - 2 * END, t: RH, w: RAIL, P: 0.5 * p.pans * 22 * 9.81 });
    b.tilt({ name: 'leaning on the front edge', P: 400, armLoad: 1, armWeight: Y });
    b.infoLine('Outside dimension (W × D × H)', `${Math.round(L)} × ${Math.round(2 * Y)} × ${H} mm`);
    b.infoLine('Pans', `${p.pans} × GN 1/1 (530 × 325 mm): a perforated pan 65 mm deep in a closed one of ${PAN.deep} mm`);
    b.infoLine('Whey', `± ${p.pans * 12} l below the perforated pans`);
    b.message('info', 'Buy the pans first and hang one between two offcuts: the body has to drop in freely and the rim has to rest on the timber on all four sides.');
    b.message('info', 'Whey is acid and stains timber: wipe the rails with water after each batch and oil them twice a year. The curd only touches the steel.');
    b.message('info', 'Whey is still good for ricotta, bread or animal feed. Do not pour many litres down a drain with a septic tank.');
    b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
    b.size('front', [-X, 0, 0], [-X, 0, H], 'v', 'left', 0);
    b.size('upper', [k.u0, -Y, H], [k.u0 + PITCH - RAIL, -Y, H], 'h', 'lower', 0);
    b.size('side', [0, -Y, 0], [0, Y, 0], 'h', 'lower', 0);
    b.step('Cut the legs and rails; drill the bolt holes in the long rails and legs together.');
    b.step('Bolt the long rails to the legs, screw the end rails on and check the diagonals.');
    b.step('Screw the bearers between the long rails with a pan as the gauge: 5 mm play in both directions.');
    b.step('Glue and screw the corner cleats, tops flush, and screw the boards on from below.');
    b.step('Oil the timber, let it dry and hang the pans.');
  },
};

/** Bearers across, under both edges of every pan. */
function bearers({ p, A, Y, yi, zt, u0 }) {
  for (let i = 0; i <= p.pans; i++) {
    const u = u0 - RAIL + i * PITCH;
    A.block('Pan bearer', '45x95', [u, -yi, zt - RH], [u + RAIL, yi, zt], { remark: 'the rims of the pans rest on it' });
    for (const d of [-1, 1]) for (const dz of [25, 70]) A.screw([u + RAIL / 2, d * Y, zt - dz], [0, -d, 0], { through: RAIL, receive: yi, insertion: 55, type: 'structuralScrew5', label: 'long rail–pan bearer' });
  }
}

/** Boards from front to rear on [u0, u1], screwed from below through cleats on the end rail and on the bearer at `ub`. */
function boards(k, name, u0, u1, ub) {
  const { b, A, X, Y, yi, zt, H } = k, s = u0 < -X + 1 ? -1 : 1;
  const B = axes(b, { u: [0, 1, 0], v: [1, 0, 0] });
  b.begin(s < 0 ? 'End top' : 'Worktop', 'boards from front to rear, screwed from below through the cleats');
  // inside of the end rail (between the legs) and the side of the bearer that looks at the boards
  const end = s * (X - RAIL), bearer = s < 0 ? ub : ub + RAIL;
  const cl = [];
  const long = [];
  for (const d of [-1, 1]) {
    const a = s < 0 ? end + LEG : bearer, c = s < 0 ? bearer : end - LEG;
    if (c - a > 90) long.push({ a, c, k: cornerCleat(A, { name: 'Long rail cleat', u0: a, u1: c, v: d * yi, side: -d, z: zt, outside: false, receive: RAIL, label: 'corner cleat–long rail (+ glue)' }) });
  }
  cl.push({ x: end - s * 10.5, k: cornerCleat(B, { name: 'End rail cleat', u0: -yi + LEG, u1: yi - LEG, v: end, side: -s, z: zt, outside: false, receive: RAIL, label: 'corner cleat–end rail (+ glue)' }) });
  if (Math.abs(bearer - end) > 60) cl.push({ x: bearer + s * 10.5, k: cornerCleat(B, { name: 'Bearer cleat', u0: -yi + LEG, u1: yi - LEG, v: bearer, side: s, z: zt, outside: false, receive: RAIL, label: 'corner cleat–bearer (+ glue)' }) });
  for (const q of distribution(u0, u1, 120, 3, 'equal')) {
    A.block(name, '28x120', [q.a0, -Y, zt], [q.a1, Y, H], { groups: ['deckingBoards_spruce'], rip: q.rip, ripCuts: q.rip ? 1 : 0, visible: 'upper', remark: 'smooth side up; round over the edges' });
    let n = 0;
    for (const l of long) { const lo = Math.max(q.a0 + 14, l.a + 10), hi = Math.min(q.a1 - 14, l.c - 10); if (hi - lo >= 20) for (const u of [lo, hi]) { l.k.lower(u, { receive: T, label: 'board–corner cleat (from below)' }); n++; } }
    if (!n) for (const c of cl) if (c.x > q.a0 + 8 && c.x < q.a1 - 8) for (const y of [-(yi - LEG - 40), 0, yi - LEG - 40]) c.k.lower(y, { receive: T, label: 'board–corner cleat (from below)' });
  }
  b.end();
}

/** Slatted shelf between the legs. */
function shelf({ b, A, X, Y, yi }) {
  const u1 = X - END - 6, zt = SHELF + SH;
  const cleats = [-1, 1].map((d) => cornerCleat(A, { name: 'Shelf cleat', u0: -u1, u1, v: d * yi, side: -d, z: zt, outside: false, receive: RAIL, label: 'corner cleat–shelf rail (+ glue)' }));
  b.begin('Shelf', 'slats from front to rear between the legs, screwed from below');
  for (const q of distribution(-u1, u1, 70, 18, 'equal')) {
    A.block('Shelf slat', '28x70', [q.a0, -Y, zt], [q.a1, Y, zt + T], { groups: ['batten'], rip: q.rip, ripCuts: q.rip ? 1 : 0, visible: 'upper' });
    for (const c of cleats) for (const u of [q.a0 + 16, q.a1 - 16]) c.lower(u, { receive: T, label: 'slat–cleat (from below)' });
  }
  b.end();
}

/** The pans: rim on the timber, a closed body and the perforated one in it (display). */
function pans({ p, b, zt, u0 }) {
  for (let i = 0; i < p.pans; i++) {
    const u = u0 + i * PITCH + (PITCH - RAIL) / 2, w = PAN.iw / 2, l = PAN.il / 2, rw = PAN.w / 2 - 0.5, rl = PAN.l / 2;
    const wall = (name, x0, x1, y0, y1, z0, z1) => boxShape(b, name, [u + x0, y0, z0], [u + x1, y1, z1], STEEL);
    for (const s of [-1, 1]) {
      wall('Whey pan', Math.min(s * w, s * (w - 3)), Math.max(s * w, s * (w - 3)), -l, l, zt - PAN.deep, zt);
      wall('Whey pan', -w, w, Math.min(s * l, s * (l - 3)), Math.max(s * l, s * (l - 3)), zt - PAN.deep, zt);
      wall('Pan rim', Math.min(s * rw, s * (w - 3)), Math.max(s * rw, s * (w - 3)), -rl, rl, zt, zt + 5);
      wall('Pan rim', -w, w, Math.min(s * rl, s * (l - 3)), Math.max(s * rl, s * (l - 3)), zt, zt + 5);
    }
    wall('Whey pan', -w, w, -l, l, zt - PAN.deep, zt - PAN.deep + 2);
    wall('Perforated pan', -w + 4, w - 4, -l + 4, l - 4, zt - 65, zt - 63);
  }
  b.article('gnPanDeep', p.pans, 'catches the whey');
  b.article('gnPanPerforated', p.pans, 'the moulds stand in it');
}
