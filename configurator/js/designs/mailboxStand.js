// Mailbox stand (brevlådeställ): boards on two or three posts for one or more mailboxes, with a small roof.
import { bevelledSurface, distribution } from '../blocks/basis.js';
import { digIn, footing, postConcrete } from '../blocks/groundPost.js';
import { WOOD_OUTSIDE_PANEL, finishParameter, fixMatParameter, number, snowParameter, speciesParameter } from '../blocks/parameters.js';
import { smallRoof } from '../blocks/postBox.js';

const P = 95, OPENING = 60;                              // post; opening of the mailbox below its top

export default {
  id: 'mailboxStand', name: 'Mailbox stand', sv: 'Brevlådeställ', category: 'Yard & outdoor living', outside: true,
  description: 'Stand for 1–6 mailboxes along the road, with the openings at the height PostNord asks for and a roof that keeps post and postman dry.',
  parameters: [
    { id: 'boxes', label: 'Mailboxes', group: 'Dimensions', type: 'number', min: 1, max: 6, step: 1, defaultValue: 2 },
    number('opening', 'Height of the mail opening', 900, 1100, 1000, { hint: 'PostNord: 90–110 cm above the ground' }),
    number('boxB', 'Mailbox width', 250, 450, 370), number('boxH', 'Mailbox height', 300, 500, 400), number('boxD', 'Mailbox depth', 100, 300, 180),
    { id: 'roof', label: 'Roof', group: 'Dimensions', type: 'tick', defaultValue: true },
    speciesParameter(WOOD_OUTSIDE_PANEL), snowParameter('2.5', { isVisible: (p) => p.roof }), fixMatParameter('hotDipGalvanised'), finishParameter('linseedPaint'),
  ],
  groups: (p) => [...WOOD_OUTSIDE_PANEL[p.material].groups, 'pressureTreated'],
  build(p, b) {
    const pitchX = p.boxB + 60, L = Math.max(600, p.boxes * pitchX + 40), X = L / 2, yp = -P / 2, tB = 28;
    const zBox = p.opening + OPENING - p.boxH, zBoxTop = zBox + p.boxH;
    // roof falls to the rear; a lid on top of the mailbox needs room to open
    const pitch = (10 * Math.PI) / 180, tan = Math.tan(pitch), ca = Math.cos(pitch), sa = Math.sin(pitch);
    const yFront = yp - tB - p.boxD, y0 = yFront - 100, y1 = P / 2 + 110, zT = (y) => zBoxTop + 300 + (yFront - y) * tan + (P + p.boxD) * tan;
    const inset = 60, nP = Math.max(2, Math.ceil((L - 2 * inset - P) / 900) + 1), xc = Array.from({ length: nP }, (_, i) => -X + inset + P / 2 + (i * (L - 2 * inset - P)) / (nP - 1));
    const zPost = p.roof ? null : zBoxTop + 40;
    // in one line across the wind and the snow on the roof: the posts stand in the ground, a post base would bend
    const dg = digIn(zPost ?? zT(-yp));
    for (const x of xc) {
      const ztop = (y) => zPost ?? zT(y);
      b.part({ name: 'Post', section: '95x95', groups: ['pressureTreated'], poly: [[x - P / 2, yp, -dg], [x - P / 2, -yp, -dg], [x - P / 2, -yp, ztop(-yp)], [x - P / 2, yp, ztop(yp)]], n: [1, 0, 0], as: [0, 0, 1], length: ztop(yp) + dg, remark: p.roof ? `${dg} mm in the ground, top cut at 10°` : `${dg} mm in the ground; saw the top at a slight slope, so water runs off` });
      footing(b, { x, y: 0, dg });
      postConcrete(b, 1, { dg });
    }
    // boards behind the mailboxes, screwed on every post; the ends pass the outer posts
    b.begin('Back panel', 'boards that carry the mailboxes');
    for (const q of distribution(zBox - 10, zBoxTop + 10, 120, 5, 'equal')) {
      b.block({ name: 'Back board', section: '28x120', min: [-X, yp - tB, q.a0], max: [X, yp, q.a1], rip: q.rip, ripCuts: q.rip ? 1 : 0, remark: 'round the edges' });
      for (const x of xc) for (const z of [q.a0 + 25, q.a1 - 25]) b.screw({ pos: [x, yp - tB, z], dir: [0, 1, 0], through: tB, receive: P, insertion: 45, type: 'deckScrew', label: 'back board–post' });
    }
    b.end();
    if (p.roof) roof(b, { xc, X, y0, y1, zT, ca, sa, tan, snow: +p.snow, D: y1 - y0 });
    for (let i = 0; i < p.boxes; i++) {
      const x = (i - (p.boxes - 1) / 2) * pitchX;
      const box = (xa, xb, ya, yb, za, zb, colour) => b.cladding({ name: 'Mailbox (not included)', poly: [[xa, ya, za], [xb, ya, za], [xb, ya, zb], [xa, ya, zb]], n: [0, 1, 0], as: [1, 0, 0], t: yb - ya, colour, kg: 0 });
      box(x - p.boxB / 2, x + p.boxB / 2, yFront, yp - tB, zBox, zBoxTop, '#4b5a63');
      box(x - p.boxB / 2 + 30, x + p.boxB / 2 - 30, yFront - 2, yFront, p.opening - 15, p.opening + 15, '#1d1a17');
    }
    if (p.boxH < 340 || p.boxB < 250) b.message('info', 'A mailbox of at least 340 mm high, 250 mm wide and 130 mm deep takes a large letter flat (recommended size).');
    b.message('info', 'PostNord: the opening faces the road, 90–110 cm above the ground, with name and address readable from the road. Along a public road the stand is at least 50 cm from the edge of the road (Trafikverket); ask PostNord about the place before you cast the footings.');
    b.message('info', 'Place the stand where the snow plough does not hit it and the postman can reach every mailbox from the car.');
    b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
    b.size('front', [xc[0], 0, 0], [xc[1], 0, 0], 'h', 'lower', 1);
    b.size('front', [X, 0, 0], [X, 0, p.opening], 'v', 'right', 0);
    const zHigh = p.roof ? zT(y0) + 25 : zPost;
    b.size('side', [0, yFront, 0], [0, yFront, p.roof ? zT(y0) : zHigh], 'v', 'left', 0);
    if (p.roof) b.size('side', [0, y0, 0], [0, y1, 0], 'h', 'lower', 0);
    b.infoLine('Outside dimension', p.roof ? `${Math.round(L + 100)} × ${Math.round(y1 - y0)} × ${Math.round(zHigh)} mm` : `${Math.round(L)} × ${Math.round(P / 2 - yFront)} × ${Math.round(zHigh)} mm`);
    b.infoLine('Places', `${p.boxes} mailbox${p.boxes > 1 ? 'es' : ''} of ${p.boxB} × ${p.boxH} mm, opening at ${p.opening} mm`);
    b.bending({ name: 'Post (somebody leans on the mailboxes)', L: p.opening + 200, t: P, w: P, n: 1, P: 500, kind: 'cantilever', duration: 'short' });
    b.step(`Cut the posts to length. Dig the holes, ${dg + 100} mm deep, and pack 100 mm of gravel in the bottom.`);
    b.step('Lay the posts flat side by side at the distance on the drawing and screw the back boards on them with 5 mm between them.');
    b.step('Stand the frame in the holes with two people, check it with a level in both directions, prop it and pour the concrete. Let it harden for a week.');
    if (p.roof) b.step('Bolt the roof arms beside the posts, screw on the boarding, lay the EPDM in one piece and clamp it with the drip edge.');
    b.step('Screw the mailboxes on the back boards at the same height: opening 90–110 cm above the ground. Add name and address.');
  },
};

/** Roof: an arm 45 × 95 beside every post (two carriage bolts), boarding across. */
function roof(b, { xc, X, y0, y1, zT, ca, sa, tan, snow, D }) {
  const h = 95, hv = h / ca, a = y0 + 25, c = y1 - 25, mid = (xc.length - 1) / 2, bottom = (y) => zT(y) - hv;
  const xs = xc.map((x, i) => ({ s: i <= mid && xc.length > 1 && i !== mid ? 1 : i === mid ? 1 : -1, x }));
  for (const { s, x } of xs) {
    const x0 = s > 0 ? x + P / 2 : x - P / 2 - 45;
    // lower corners of the ends bevelled
    b.part({ name: 'Roof arm', section: '45x95', poly: [[x0, a, zT(a) - 40], [x0, a + 55, bottom(a + 55)], [x0, c - 55, bottom(c - 55)], [x0, c, zT(c) - 40], [x0, c, zT(c)], [x0, a, zT(a)]], n: [1, 0, 0], as: [0, ca, -sa], length: (c - a) / ca, remark: 'lower corners bevelled, ends cut plumb' });
    for (const [y, dz] of [[-22, 70], [22, 46]]) b.bolt({ pos: [s > 0 ? x0 + 45 : x0, y, zT(y) - dz / ca], dir: [-s, 0, 0], clamp: P + 45, d: 10, label: 'roof arm–post' });
  }
  const n = [0, sa, ca], dir = [0, ca, -sa], Q = bevelledSurface([0, y0, zT(y0)], dir, n), xR = X + 50;
  b.begin('Roof', 'boarding, EPDM and drip edge on the roof arms');
  const supports = xs.map(({ s, x }) => x + s * (P / 2 + 22.5));
  smallRoof(b, Q, { Ls: (y1 - y0) / ca, x0: -xR, x1: xR, n, dir, supports, from: 25 / ca, to: (c - y0) / ca });
  b.end();
  const q = snow * 0.8e-3, bay = Math.max(...supports.slice(1).map((x, i) => x - supports[i])), end = xR - Math.abs(supports[0]);
  b.bending({ name: 'Roof boarding (snow, between the arms)', L: bay, t: 20, w: 95, n: 1, P: 0.625 * q * 95 * bay, duration: 'medium' });
  b.bending({ name: 'Roof boarding (snow, overhang)', L: end, t: 20, w: 95, n: 1, P: 0.5 * q * 95 * end, kind: 'cantilever', duration: 'medium' });
  const e = -P / 2 - y0;
  b.bending({ name: 'Roof arm (snow, front)', L: e, t: 95, w: 45, n: 1, P: 0.5 * q * e * Math.min(bay, D * 3), kind: 'cantilever', duration: 'medium' });
}
