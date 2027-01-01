// Table with stainless gastronorm pans (GN 1/1) that hang by their rims between the rails, a perforated one in a closed one, and a
// worktop beside them. For everything that drips: curd (draining table), honeycomb (uncapping table).
import { axes, cornerCleat, distribution } from './basis.js';
import { LEG, legFrame, RAIL } from './legFrame.js';
import { boxShape } from './roundShape.js';
import { slattedShelf } from './workTable.js';

export const PAN = { l: 530, w: 325, il: 505, iw: 300, deep: 150 };  // GN 1/1: outside with rim, body
export const RH = 95, END = RAIL + LEG;
const T = 28, SHELF = 200, SH = 70, STEEL = '#c3c8cc';
export const PITCH = PAN.iw + 5 + RAIL;                           // pan body, play, bearer between two pans

/** Per use: what the pans are called on the drawing and in the order list. */
const WHEY = { deep: 'Whey pan', catches: 'catches the whey', stands: 'the moulds stand in it' };

/** p: { pans, worktop, height, shelf }. Returns the sizes: X, Y, yi, zt, H, L, u0 (left of the first pan), uR (right of the last). */
export function panTable(b, p, text = WHEY) {
  const H = p.height, zt = H - T, Y = (PAN.il + 5) / 2 + RAIL, yi = Y - RAIL;
  const left = END + RAIL, right = Math.max(p.worktop, left), L = left + p.pans * PITCH - RAIL + right, X = L / 2;
  const A = axes(b), k = { p, b, A, L, text, X, Y, yi, zt, H, u0: -X + left, uR: X - right };
  b.begin('Base', 'four legs, rails bolted outside the legs, bearers between the pans');
  legFrame(A, { X, Y, top: zt, rails: [{ name: 'Top', z: zt - RH, h: RH }, { name: 'Shelf', z: SHELF, h: SH }], remark: 'treat the foot with end-grain preservative; the floor gets wet' });
  // the cleats of both tops go on first: between the end rail and the nearest bearer there is no room for a screwdriver later on
  const ends = [-1, 1].map((s) => crossCleat(k, 'End rail cleat', s * (X - RAIL), -s, 'corner cleat–end rail (+ glue)'));
  b.end();
  const last = bearers(k);
  boards(k, 'End board', -X, k.u0 - 14, k.u0 - RAIL, [ends[0], last[0]]);
  boards(k, 'Worktop board', k.uR + 14, X, k.uR, [ends[1], last[1]]);
  if (p.shelf) slattedShelf(k, SHELF + SH);
  pans(k);
  return k;
}

/** Cleat from front to rear for the boards, against the face at u = face; side: which way it stands. Returns { x, k }. */
function crossCleat({ b, yi, zt }, name, face, side, label) {
  const B = axes(b, { u: [0, 1, 0], v: [1, 0, 0] });
  return { x: face + side * 10.5, k: cornerCleat(B, { name, u0: -yi + LEG, u1: yi - LEG, v: face, side, z: zt, outside: false, receive: RAIL, label }) };
}

/** Bearers across, under both edges of every pan; the outer two get their cleat first, flat on the bench. Returns those cleats [left, right]. */
function bearers(k) {
  const { b, p, A, Y, yi, zt, u0 } = k, cleats = [];
  for (let i = 0; i <= p.pans; i++) {
    const s = i === 0 ? -1 : i === p.pans ? 1 : 0;
    b.begin(s ? 'Outer bearers' : 'Bearers', s ? 'pan bearer with its cleat, flat on the bench, then between the long rails' : 'pan bearers between the long rails');
    const u = u0 - RAIL + i * PITCH;
    A.block('Pan bearer', '45x95', [u, -yi, zt - RH], [u + RAIL, yi, zt], { remark: 'the rims of the pans rest on it' });
    for (const d of [-1, 1]) for (const dz of [25, 70]) A.screw([u + RAIL / 2, d * Y, zt - dz], [0, -d, 0], { through: RAIL, receive: yi, insertion: 55, type: 'structuralScrew5', label: 'long rail–pan bearer' });
    if (s) cleats.push(crossCleat(k, 'Bearer cleat', s < 0 ? u : u + RAIL, s, 'corner cleat–bearer (+ glue)'));
    b.end();
  }
  return cleats;
}

/** Boards from front to rear on [u0, u1], screwed from below through the cross cleats cl on the end rail and on the bearer at `ub`. */
function boards(k, name, u0, u1, ub, cl) {
  const { b, A, X, Y, yi, zt, H } = k, s = u0 < -X + 1 ? -1 : 1;
  b.begin(s < 0 ? 'End top' : 'Worktop', 'boards from front to rear, screwed from below through the cleats');
  // inside of the end rail (between the legs) and the side of the bearer that looks at the boards
  const end = s * (X - RAIL), bearer = s < 0 ? ub : ub + RAIL;
  const long = [];
  for (const d of [-1, 1]) {
    const a = s < 0 ? end + LEG : bearer + 24, c = s < 0 ? bearer - 24 : end - LEG;   // 24: clear of the cleat on the bearer
    if (c - a > 90) long.push({ a, c, k: cornerCleat(A, { name: 'Long rail cleat', u0: a, u1: c, v: d * yi, side: -d, z: zt, outside: false, receive: RAIL, label: 'corner cleat–long rail (+ glue)' }) });
  }
  for (const q of distribution(u0, u1, 120, 3, 'equal')) {
    A.block(name, '28x120', [q.a0, -Y, zt], [q.a1, Y, H], { groups: ['deckingBoards_spruce'], rip: q.rip, ripCuts: q.rip ? 1 : 0, visible: 'upper', remark: 'smooth side up; round over the edges' });
    let n = 0;
    for (const l of long) { const lo = Math.max(q.a0 + 14, l.a + 10), hi = Math.min(q.a1 - 14, l.c - 10); if (hi - lo >= 20) for (const u of [lo, hi]) { l.k.lower(u, { receive: T, label: 'board–corner cleat (from below)' }); n++; } }
    if (!n) for (const c of cl) if (c.x > q.a0 + 8 && c.x < q.a1 - 8) for (const y of [-(yi - LEG - 40), 0, yi - LEG - 40]) c.k.lower(y, { receive: T, label: 'board–corner cleat (from below)' });
  }
  b.end();
}

/** The pans: rim on the timber, a closed body and the perforated one in it (display). */
function pans({ p, b, zt, u0, text }) {
  for (let i = 0; i < p.pans; i++) {
    const u = u0 + i * PITCH + (PITCH - RAIL) / 2, w = PAN.iw / 2, l = PAN.il / 2, rw = PAN.w / 2 - 0.5, rl = PAN.l / 2;
    const wall = (name, x0, x1, y0, y1, z0, z1) => boxShape(b, name, [u + x0, y0, z0], [u + x1, y1, z1], STEEL);
    for (const s of [-1, 1]) {
      wall(text.deep, Math.min(s * w, s * (w - 3)), Math.max(s * w, s * (w - 3)), -l, l, zt - PAN.deep, zt);
      wall(text.deep, -w, w, Math.min(s * l, s * (l - 3)), Math.max(s * l, s * (l - 3)), zt - PAN.deep, zt);
      wall('Pan rim', Math.min(s * rw, s * (w - 3)), Math.max(s * rw, s * (w - 3)), -rl, rl, zt, zt + 5);
      wall('Pan rim', -w, w, Math.min(s * rl, s * (l - 3)), Math.max(s * rl, s * (l - 3)), zt, zt + 5);
    }
    wall(text.deep, -w, w, -l, l, zt - PAN.deep, zt - PAN.deep + 2);
    wall('Perforated pan', -w + 4, w - 4, -l + 4, l - 4, zt - 65, zt - 63);
  }
  b.article('gnPanDeep', p.pans, text.catches);
  b.article('gnPanPerforated', p.pans, text.stands);
}
