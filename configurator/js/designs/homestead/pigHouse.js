// Pig house for two or three pigs outdoors: the small shell with a lean-to roof on treated skids, with a thick floor and kick boards
// inside, a doorway they walk through and a hatch at the rear to muck out.
import { axes, distribution } from '../../blocks/basis.js';
import { fits } from '../../blocks/beam.js';
import { balance } from '../../blocks/moving.js';
import { finishParameter, snowParameter } from '../../blocks/parameters.js';
import { inBoards, shellDoor, shellGables, shellRoof, shellWalls } from '../../blocks/smallShell.js';
import { studs } from '../../blocks/smallWall.js';
import { rad } from '../../core/geo.js';
import { GAMMA, rafterLoad } from '../../core/loads.js';

const TB = 20, S = 45, SK = 95, FT = 45, PITCH = 8, KICK = 34;     // skids, floor boards, roof pitch, kick boards

export default {
  id: 'pigHouse', name: 'Pig house for outdoors', sv: 'Grishus för utegrisar', category: 'Animals', outside: true,
  description: 'Strong shelter for two to four pigs in a field: thick floor, kick boards on the inside, a felt roof and a hatch to muck out. It stands on skids with holes for a towing sling: one person moves it with a hand winch.',
  parameters: [
    { id: 'pigs', label: 'Pigs', group: 'Dimensions', type: 'number', min: 2, max: 4, step: 1, defaultValue: 2 },
    { id: 'size', label: 'Kind', group: 'Dimensions', type: 'choice', defaultValue: 'fattening', options: [{ value: 'small', label: 'small breeds (up to 80 kg)' }, { value: 'fattening', label: 'fattening pigs (up to 130 kg)' }] },
    snowParameter(), finishParameter('linseedPaint'),
  ],
  groups: () => ['structural', 'panel', 'pressureTreated', 'deckingBoards'],
  fixMat: () => 'hotDipGalvanised',
  build(p, b) {
    const each = p.size === 'small' ? 0.8 : 1.2, D = 1400, W = Math.max(1500, Math.ceil((p.pigs * each * 1e6) / D / 50) * 50), front = p.size === 'small' ? 1150 : 1300;
    const X = W / 2 + S, Y = D / 2 + S, a = rad(PITCH), ta = Math.tan(a), ca = Math.cos(a), zF = SK + FT, ZF = zF + front;
    const zR = (y) => ZF - (y + Y) * ta, xs = studs(-X, X, 600), sp = (xs[1] - xs[0]) / 1000, q = rafterLoad({ sk: +p.snow, pitch: PITCH, g: 0.35, spacing: sp });
    const hS = [95, 120, 145].find((h) => fits(h, S, 2 * Y, (q * ca * ca) / GAMMA.q)) ?? 145;
    const k = /** @type {any} */ ({ b, p, pitch: PITCH, X, Y, ta, ca, zF, ZF, ZR: zR(Y - S), zR, xs, hS, zb: zF - 28, under: FT, extraAt: [-X + S, X - 2 * S], dw: p.size === 'small' ? 500 : 600, dh: p.size === 'small' ? 750 : 900 });
    floor(k);
    const door = { u0: -k.dw / 2, u1: k.dw / 2, z0: zF, z1: zF + k.dh, door: true }, hatch = { u0: -350, u1: 350, z0: zF, z1: zF + 700, door: true };
    shellWalls(k, { front: door, rear: hatch });
    shellRoof(k, { front: 250 }); shellGables(k);
    kickBoards(k, door, hatch);                              // last: behind them nobody reaches the screws of the side boards
    curtain(k, door); rearHatch(k, hatch);
    report(k, { W, D, q, front });
  },
};

/** Treated skids along the width with bevelled ends and thick boards across them. */
function floor({ b, X, Y, zF }) {
  b.begin('Floor', 'thick boards on treated skids, two screws per crossing');
  const ys = [-Y, -SK / 2, Y - SK];
  for (const y of ys) b.block({ name: 'Skid', section: '95x95', groups: ['pressureTreated'], min: [-X, y, 0], max: [X, y + SK, SK], chamfer: [-1, 1].map((e) => ({ direction: [e, 0, -1], size: 50 })), remark: 'treated for ground contact (NTR A); the bevelled ends slide over the grass' });
  for (const s of [-1, 1]) for (const e of [-1, 1]) b.hole({ pos: [e * (X - 160), s * Y, 50], dir: [0, -s, 0], d: 30, L: SK, label: 'hole Ø30 for the towing sling' });
  b.article('roundSling', 2, 'through the holes at one end and round the end of the skid, both loops on the hook of the winch');
  for (const q of distribution(-X, X, 145, 4, 'equal')) {
    b.block({ name: 'Floor board', section: '45x145', groups: ['structural'], rip: q.rip, ripCuts: q.rip ? 1 : 0, min: [q.a0, -Y, SK], max: [q.a1, Y, zF], remark: 'untreated: pigs chew' });
    for (const y of ys) for (const f of [0.22, 0.78]) b.screw({ pos: [q.a0 + f * (q.a1 - q.a0), y + SK / 2 + (f < 0.5 ? -12 : 12), zF], dir: [0, 0, -1], through: FT, receive: SK, insertion: 55, type: 'structuralScrew6', label: 'floor board–skid' });
  }
  b.end();
}

/** Kick boards inside: lying boards on the studs, so pigs do not push the cladding off. */
function kickBoards({ b, X, Y, zF }, door, hatch) {
  const G = { groups: ['deckingBoards'] }, yi = Y - S, xi = X - S, rows = 4, z0 = zF;
  b.begin('Kick boards', 'lying boards on the inside of the studs; the second stud in the corners carries their ends', { perKind: true });
  const lie = (A, u0, u1) => {
    for (let i = 0; i < rows; i++) {
      const z = z0 + i * 148;
      A.block('Kick board', '34x145', [u0, S, z], [u1, S + KICK, z + 145], { ...G, remark: 'screwed on from inside; round over the top one' });
      const at = b.parts.filter((d) => /^Stud$/.test(d.name)).map((d) => ({ u: A.extent(d, 'u'), v: A.extent(d, 'v') })).filter((e) => Math.abs(e.v[1] - S) < 1 && e.v[0] > -1 && e.u[1] > u0 + 20 && e.u[0] < u1 - 20);
      for (const m of new Set(at.map((e) => Math.round((Math.max(e.u[0], u0) + Math.min(e.u[1], u1)) / 2)))) for (const dz of i ? [38, 107] : [62, 117]) A.screw([m, S + KICK, z + dz], [0, -1, 0], { through: KICK, receive: S, insertion: 36, type: 'structuralScrew5', label: 'kick board–stud' });
    }
  };
  // the sides first: their screws in the corners lie behind the boards of front and rear
  for (const s of [-1, 1]) lie(axes(b, { o: [s * X, 0, 0], u: [0, 1, 0], v: [-s, 0, 0] }), -yi, yi);
  for (const [s, o] of /** @type {[number, any][]} */ ([[-1, door], [1, hatch]])) {
    const A = axes(b, { o: [0, s * Y, 0], u: [-s, 0, 0], v: [0, -s, 0] });
    for (const [u0, u1] of [[-xi + KICK, o.u0], [o.u1, xi - KICK]]) lie(A, u0, u1);
  }
  b.end();
}

/** Strips of rubber in the doorway keep the wind out. */
function curtain({ b, Y, dw }, o) {
  const n = Math.round(dw / 100), y = -Y - 2 * TB - 6;
  for (let i = 0; i < n; i++) {
    const a = o.u0 - 15 + (i * (dw + 30)) / n;
    b.cladding({ name: 'Rubber strip', poly: [[a, y + (i % 2) * 2, o.z0 + 40], [a + (dw + 30) / n + 8, y + (i % 2) * 2, o.z0 + 40], [a + (dw + 30) / n + 8, y + (i % 2) * 2, o.z1 + 70], [a, y + (i % 2) * 2, o.z1 + 70]], n: [0, -1, 0], as: [0, 0, 1], t: 2, colour: '#2f3134', kg: 0.3 });
  }
  b.article('epdm', Math.ceil(((dw + 100) * (o.z1 - o.z0 + 40)) / 1e5) / 10, 'curtain in the doorway: strips of 100 mm under a lath; from November to April');
}

function rearHatch(k, o) {
  const { b } = k, B = k.AB, H = shellDoor(b, B, inBoards(o), 'to muck out and put straw in', 'Rear hatch', 'hatch on the casing'), z = (H.z0 + H.z1) / 2;
  b.hardware({ id: 'hasp', pos: B.p(H.u1 + 2, H.yF, z + 110), n: B.d(0, -1, 0), as: B.d(1, 0, 0), size: [110, 35, 4], label: 'hasp', explanation: 'with a carabiner: pigs lift a hook' });
  b.hardware({ id: 'pullHandle', pos: B.p(H.u1 - 47, H.yF, z - 40), n: B.d(0, -1, 0), as: B.d(0, 0, 1), size: [120, 25, 30], label: 'hatch handle' });
  b.article('carabiner', 1, 'through the eye of the hasp of the rear hatch');
  b.end();
}

function report({ b, p, X, Y, ca, zF, dw, dh, hS, R }, { W, D, q, front }) {
  b.bending({ name: 'Rafter (snow)', L: (2 * Y - S) / ca, t: hS, w: S, P: ((0.625 * q * ca * ca) / GAMMA.q) * ((2 * Y - S) / ca), grade: 'C24', duration: 'medium', serviceClass: 2 });
  b.bending({ name: 'Floor boards (a pig on two feet)', L: Y - SK, t: FT, w: 145, P: p.size === 'small' ? 600 : 1000 });
  b.infoLine('Outside dimension (W × D × H)', `${Math.round(R.width)} × ${Math.round(R.depth)} × ${Math.round(R.zMax)} mm`);
  b.infoLine('Room inside (W × D)', `${W} × ${D} mm = ${((W * D) / 1e6).toFixed(1)} m², ${((W * D) / 1e6 / p.pigs).toFixed(1)} m² each, ${front} mm high at the front`);
  b.infoLine('Doorway (W × H)', `${dw} × ${dh} mm`);
  b.message('info', 'Pigs lie together on deep, dry straw: that keeps them warm down to frost. Turn the doorway away from the wind and put the house on a high, dry spot.');
  b.message('info', 'Summer: pigs cannot sweat and burn in the sun. Give a mud pool and shade, open the rear hatch and take the curtain away.');
  b.message('info', 'Rules: every place with pigs, also two for your own table, has to be registered (Sweden: Jordbruksverket; Netherlands: RVO). Never feed kitchen scraps: that is forbidden because of swine fever. Fence against wild boar.');
  const { kg } = balance(b), pull = Math.ceil((kg * 0.6) / 10) * 10;      // timber over grass: friction about 0.6
  b.infoLine('Moving', `± ${Math.round(kg)} kg on skids, ± ${pull} kg to pull over grass: one person with a hand winch`);
  b.message('info', 'Move the house empty and slowly over level ground: a round sling through the hole at one end of both outer skids, and a hand winch of at least 500 kg on a tree, a gate post or a vehicle with its brake on. A quad bike or a small tractor does it too. Stand beside the cable, never in line with it. Pigs lift what is loose: lay the house level and fill the holes they dig under it.');
  b.size('front', [-X - TB, 0, 0], [X + TB, 0, 0], 'h', 'lower', 0);
  b.size('front', [-X - TB, 0, 0], [-X - TB, 0, Math.round(R.zMax)], 'v', 'left', 0);
  b.size('front', [-dw / 2, -Y, zF], [dw / 2, -Y, zF], 'h', 'lower', 1);
  b.size('side', [0, -Y - TB, 0], [0, Y + TB, 0], 'h', 'lower', 0);
  b.step('Bevel the ends of the three skids, drill a hole of 30 mm through both ends of the outer ones and round its edges, so it does not cut the sling. Lay them level on gravel and screw the floor boards on, 4 mm apart so it drains.');
  b.step('Build the frames of the front and rear wall flat, stand them on the floor and close the box with the two side frames.');
  b.step('Screw the wall boards of the front and rear on from inside, then the casings round the openings.');
  b.step('Lay the rafters and the blocking, screw on the roof boards, the felt and the edges, and close the side walls up to the roof, screwed from inside.');
  b.step('Screw the kick boards on the studs: four rows, tight on the floor. They come last: they cover the screws of the side walls.');
  b.step('Make the hatch and hang it. Hang the rubber strips in the doorway and put in 300 mm of straw.');
}
