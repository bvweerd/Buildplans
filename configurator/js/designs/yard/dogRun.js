// Dog run (hundgård): braced frames of treated 45 × 70 with welded mesh on the inside, a door that opens inwards, a roof over one
// end with an insulated dog house, a timber floor and a raised place to lie and look out.
// Axes of the run: x = length, from the roofed end (x = 0) to the door (x = L); y = width, the roof falls to the rear (+y). The
// dog house stands around the origin of the model, so the run is moved over it (`translated`).
// Sources: SJVFS 2020:8 (Jordbruksverket, official text read 2026-12-31): chapter 10 section 4 (area of a run), section 8 table 4
// (place to lie: 1.1 × body, 1.1 × withers wide, 1.2 × withers high), chapter 3 sections 16, 17, 24 and 25 (look-out, shade, house).
import { axes } from '../../blocks/basis.js';
import { distributeBoards } from '../../blocks/distribute.js';
import { dogHut } from '../../blocks/dogHut.js';
import { framedPanelDoor } from '../../blocks/door.js';
import { DEEP, eavesMesh, endWall, longWall, mesh, PH, rafter, roof, S, SLOPE, Z0 } from '../../blocks/meshRun.js';
import { translated } from '../../blocks/moveTo.js';
import { finishParameter, fixMatParameter, number, snowParameter, windParameter, WIND_QP } from '../../blocks/parameters.js';
import { reportPermit } from '../../blocks/permit.js';
import { studs } from '../../blocks/smallWall.js';
import { norm, rad } from '../../core/geo.js';
import { bendingStrength } from '../../core/strength.js';
import { template } from '../../language.js';

/** Classes of the rule: height at the withers and body (nose to tail base) that we build for, m² for the first and every other dog. */
const DOGS = {
  w25: { label: 'up to 25 cm at the withers (dachshund)', withers: 250, body: 480, first: 7, more: 4 },
  w35: { label: '25–35 cm (beagle, small terrier)', withers: 350, body: 620, first: 10, more: 6 },
  w45: { label: '36–45 cm (cocker spaniel)', withers: 450, body: 770, first: 15, more: 8 },
  w55: { label: '46–55 cm (border collie, spitz)', withers: 550, body: 930, first: 16, more: 10 },
  w65: { label: '56–65 cm (labrador, German shepherd)', withers: 650, body: 1100, first: 18, more: 12 },
  w80: { label: 'over 65 cm (Bernese mountain dog, great Dane)', withers: 780, body: 1300, first: 20, more: 14 },
};
const DOOR = 800, DOOR_TOP = 1800, ROOM = 90, TB = 28, TIE = 95, APRON = 500;
const WOOD = { groups: ['pressureTreated'] }, TRALL = { groups: ['deckingBoards'] };

export default {
  id: 'dogRun', name: 'Dog run with a dog house', sv: 'Hundgård med koja', category: 'Animals', outside: true,
  description: 'Dog run that follows the Swedish rules for your dog: braced frames with strong welded mesh, a door that opens inwards, a roof over an insulated dog house, a timber floor and a raised place to lie and look out.',
  parameters: [
    { id: 'dog', label: 'Dog', group: 'Dimensions', type: 'choice', defaultValue: 'w55', options: Object.entries(DOGS).map(([value, d]) => ({ value, label: d.label })) },
    { id: 'dogs', label: 'Number of dogs', group: 'Dimensions', type: 'choice', defaultValue: '1', options: [{ value: '1', label: 'one' }, { value: '2', label: 'two that like each other' }] },
    number('width', 'Width', 2400, 3200, 2900, { step: 100 }),
    number('extra', 'Longer than the rules ask', 0, 4000, 0, { step: 100, hint: 'the length follows from the area the rules ask for your dog; more room is always better' }),
    number('height', 'Height under the roof at the low side', 1850, 2100, 1900),
    { id: 'dig', label: 'Against digging', group: 'Fittings', type: 'choice', defaultValue: 'mesh', options: [{ value: 'mesh', label: 'mesh flat on the ground outside' }, { value: 'slabs', label: 'paving slabs along the inside' }, { value: 'none', label: 'nothing: the run stands on rock or concrete' }] },
    { id: 'lobby', label: 'Draught lobby in the dog house', group: 'Fittings', type: 'tick', defaultValue: true, hint: 'the dog lies behind it, out of the wind' },
    fixMatParameter('hotDipGalvanised'), snowParameter('3.0'), windParameter(), finishParameter('none'),
  ],
  groups: () => ['pressureTreated', 'deckingBoards', 'structural', 'panel'],
  build(p, b) {
    const dog = DOGS[p.dog] ?? DOGS.w55, n = Number(p.dogs), hut = dogHut(b, { lobby: p.lobby, insulated: true }, dog, { width: 1.1, height: 1.2, beds: n });
    if (!hut.open) return;
    const k = layout(b, p, dog, n, hut);
    if (!k) { b.message('error', 'No rafter carries this snow over this width: choose a narrower run.'); b.abort(); return; }
    const far = { half: DOOR / 2, head: Z0 + DOOR_TOP, opening: true }, third = (k.h - DEEP) / 3 - S / 2;
    b.newUnit();
    longWall(k, -1); longWall(k, 1); endWall(k, 0, { half: third, head: k.zn, opening: 'rail' }); endWall(k, 1, far);
    studTops(k, 0, third); studTops(k, 1, DOOR / 2);
    roof(k, { xs: k.xsRoof, end: k.C + S }); ties(k); door(k); b.newUnit(); deck(k); lookout(k); netting(k); report(k);
  },
};

/** All sizes. The roof covers the dog house and the look-out; the length gives the area of the rules between the mesh. */
function layout(b, p, dog, n, hut) {
  const look = { l: Math.ceil((dog.body * 1.1 + 6) / 126) * 126 - 6, w: Math.ceil(Math.max(dog.withers * 1.1 * n, 300) / 10) * 10, z: Math.min(500, Math.max(250, Math.round(dog.withers * 0.08) * 10)) };
  const deepHut = hut.ye - hut.ya, W = Math.max(p.width, Math.ceil((2 * DEEP + ROOM + deepHut + 700) / 100) * 100);
  if (W > p.width) b.adjusted(`Width ${p.width} → ${W} mm: in front of the dog house the dogs need 700 mm to pass.`);
  const h = W / 2, beside = W - 2 * DEEP - ROOM - deepHut < look.w + 650;       // no room for the look-out opposite the house
  const C = Math.ceil((DEEP + ROOM + 2 * hut.x1 + 60 + (beside ? look.l + 100 : 0)) / 50) * 50;
  const need = dog.first + (n - 1) * dog.more, L = Math.max(Math.ceil((need * 1e6 / (W - 2 * DEEP) + 2 * DEEP) / 100) * 100, C + 900) + p.extra;
  const ta = Math.tan(rad(SLOPE)), ca = Math.cos(rad(SLOPE)), sa = Math.sin(rad(SLOPE)), q = Number(p.snow) * 0.8 + 0.2, span = W - DEEP;
  // the widest spacing with a rafter from the shop that carries the snow: every rafter asks two footings
  let RH = 0, xsRoof = [];
  for (const c of [1000, 800, 650, 500, 400]) {
    if (RH) break;
    xsRoof = studs(0, C + S, c);
    RH = [145, 170, 195].find((rh) => (1.5 * q * 1e-3 * (xsRoof[1] - xsRoof[0]) * span * span * 6 * 1.27) / (8 * S * rh * rh) <= bendingStrength({ t: rh, w: S, duration: 'medium', serviceClass: 3, outdoor: true })) ?? 0;
  }
  if (!RH) return null;
  const open = studs(C, L, 1000).slice(1), xsTie = open.filter((_, i) => (open.length - 1 - i) % 2 === 0), o = [-(DEEP + ROOM + hut.x1), -(h - DEEP - ROOM - hut.ye), 0];
  const zr = (y) => Z0 + p.height + (h - y) * ta;
  return { b: translated(b, { o }), o, raw: b, names: ['Long wall at the front', 'Long wall at the rear'], p: { ...p, roof: 'sheet' }, dog, n, hut, look, beside, W, h, L, C, need, xsRoof, xsTie, xs: [...xsRoof, ...open], anchored: [...xsRoof, ...xsTie], ta, ca, sa, q, zr, RH, hv: RH / ca, purlinMax: Number(p.snow) >= 4.5 ? 450 : 600, zn: Z0 + 950 };
}

/** The studs of an end wall to the rafter over them: a screw at an angle on both sides. */
function studTops(k, far, half) {
  const { b, L, zr } = k, x = far ? L - S / 2 : S / 2;
  for (const s of [-1, 1]) for (const [y, d] of [[s * half, s], [s * (half + S), -s]]) b.screw({ pos: [x, y, zr(y) - 35], dir: norm([0, d * 0.42, 1]), through: 38, receive: 90, insertion: 45, type: 'structuralScrew5', label: 'end stud–rafter (at an angle)' });
}

/** Cross ties over the open part: they keep the long walls apart when a dog jumps against them. */
function ties(k) {
  const { b, h, xsTie } = k;
  b.begin('Cross ties', 'over the open part, flush with the long walls');
  for (const x of xsTie) rafter(k, { x, y0: -h, y1: h, rh: TIE, name: 'Cross tie' });
  b.end();
}

/** Door on the inside of its studs: a dog that jumps against it pushes it shut. */
function door(k) {
  const { b, L } = k, A = axes(b, { o: [L - DEEP, 0, 0], u: [0, 1, 0], v: [-1, 0, 0] }), x = L - DEEP;
  const u0 = -DOOR / 2 - 30, u1 = DOOR / 2 + 30, z0 = Z0 + 5, z1 = Z0 + DOOR_TOP + 30;
  b.begin('Door', 'braced frame with mesh on the inside; it opens inwards and shuts against the door studs');
  const { rails } = framedPanelDoor(A, { u0, u1, z0, z1, v: 0, size: '45x70' });
  for (const [r0, r1] of rails) b.hardware({ id: 'teeHinge', pos: A.p(u0 + 150, S, (r0 + r1) / 2), n: [-1, 0, 0], as: [0, 1, 0], hingeAxis: [0, 0, 1], pin: A.p(u0, S, (r0 + r1) / 2), size: [300, 40, 3], label: 'T-hinge', explanation: 'door: short leaf round the corner onto the door stud' });
  const zm = (rails[1][0] + rails[1][1]) / 2;
  b.hardware({ id: 'towerBolt', pos: [x, DOOR / 2 - 45, zm], n: [1, 0, 0], as: [0, 1, 0], size: [70, 30, 8], label: 'sliding bolt', explanation: 'on the outside of the middle rail; it slides into a hole Ø12 in the door stud' });
  b.hardware({ id: 'pullHandle', pos: [x, DOOR / 2 - 20, zm + 190], n: [1, 0, 0], as: [0, 0, 1], size: [150, 25, 4], label: 'handle', explanation: 'outside, to pull the door shut' });
  b.hardware({ id: 'pullHandle', pos: [x - S, DOOR / 2 - 5, zm + 190], n: [-1, 0, 0], as: [0, 0, 1], size: [150, 25, 4], label: 'handle', explanation: 'inside, to open the door' });
  b.article('carabiner', 1, 'through the bolt: a dog does not open it, nor does a child');
  b.end();
  k.door = { u0, u1, z0, z1 };
}

/** Timber floor in front of the dog house: joists on paving slabs, decking boards along the run. */
function deck(k) {
  const { b, h, C, hut, o } = k, y0 = -h + DEEP + 12, y1 = -o[1] - hut.Y - 20 - 12, x0 = DEEP + 12, x1 = C;
  b.begin('Timber floor', 'decking boards on joists, in front of the dog house');
  const xj = studs(x0, x1, 550);
  for (const x of xj) b.block({ name: 'Floor joist', section: '45x70', ...WOOD, min: [x, y0, 0], max: [x + S, y1, 70], remark: 'treated for ground contact (NTR A); on paving slabs laid flush in the gravel' });
  for (const q of distributeBoards(y0, y1, 120, 6, 60)) {
    b.block({ name: 'Floor board', section: '28x120', ...TRALL, rip: q.rip, ripCuts: q.rip ? 1 : 0, min: [x0, q.a0, 70], max: [x1, q.a1, 70 + TB], remark: 'rounded edges up; 6 mm gap, no claw gets caught' });
    for (const x of xj) b.screw({ pair: true, pos: [x + S / 2, (q.a0 + q.a1) / 2, 70 + TB], dir: [0, 0, -1], through: TB, receive: 70, insertion: 42, type: 'structuralScrew5', label: 'floor board–joist' });
  }
  b.end();
  const along = Math.ceil((y1 - y0) / 900) + 1;
  k.slabs = xj.length * along; Object.assign(k, { zd: 70 + TB, joists: xj[1] - xj[0], deckM2: ((x1 - x0) * (y1 - y0)) / 1e6 });
}

/** Look-out: a raised place to lie for all dogs, under the roof. */
function lookout(k) {
  const { b, h, hut, look, beside, zd } = k, x0 = beside ? DEEP + ROOM + 2 * hut.x1 + 100 : DEEP + 30, x1 = x0 + look.l;
  const y0 = beside ? h - DEEP - 30 - look.w : -h + DEEP + 30, y1 = y0 + look.w, zg = beside ? 0 : zd, zt = zg + look.z, zb = zt - TB, R = 95;
  const A = axes(b, { o: [x0, y0, 0], u: [1, 0, 0], v: [0, 1, 0] }), l = look.l, w = look.w;
  if (beside) b.newUnit();
  b.begin('Look-out', 'raised place to lie: rails bolted to four legs, decking boards across');
  const mid = w > 700 ? [w / 2 - S / 2] : [];
  for (const v of [0, w - S]) A.block('Look-out rail', '45x95', [0, v, zb - R], [l, v + S, zb], WOOD);
  for (const [u, d] of [[0, 1], [l - S, -1]]) {
    A.block('Look-out end rail', '45x95', [u, S, zb - R], [u + S, w - S, zb], WOOD);
    for (const [v, e] of [[0, 1], [w, -1]]) {
      for (const dz of [25, 70]) A.screw([u + S / 2, v, zb - dz], [0, e, 0], { through: S, receive: w - 2 * S, insertion: 55, type: 'structuralScrew5', label: 'look-out rail–end rail' });
      const ua = d > 0 ? u + S : u - 95, va = e > 0 ? S : w - 2 * S;
      A.block('Look-out leg', '45x95', [ua, va, zg], [ua + 95, va + S, zb], { ...WOOD, remark: beside ? 'on a paving slab' : 'on the timber floor, loose, so you can sweep under it' });
      for (const [du, dz] of [[30, 35], [65, 65]]) b.bolt({ pos: A.p(ua + du, v, zb - dz), dir: [0, e, 0], clamp: 2 * S, d: 8, label: 'look-out rail–leg' });
    }
  }
  for (const v of mid) {
    A.block('Look-out middle rail', '45x95', [S, v, zb - R], [l - S, v + S, zb], WOOD);
    for (const [u, d] of [[0, 1], [l, -1]]) for (const dz of [25, 70]) A.screw([u, v + S / 2, zb - dz], [d, 0, 0], { through: S, receive: l, insertion: 55, type: 'structuralScrew5', label: 'end rail–middle rail' });
  }
  const screwed = (u, v, label) => A.screw([u, v, zt], [0, 0, -1], { through: TB, receive: 95, insertion: 42, type: 'structuralScrew5', label });
  for (const q of distributeBoards(0, l, 120, 6, 60)) {
    A.block('Look-out board', '28x120', [q.a0, 0, zb], [q.a1, w, zt], { ...TRALL, rip: q.rip, ripCuts: q.rip ? 1 : 0, remark: 'ends rounded' });
    const first = q.a0 < 1, edge = first || q.a1 > l - 1;
    for (const v of [0, ...mid, w - S]) if (edge && v && v < w - S) for (const u of [62, 100]) screwed(first ? u : l - u, v + S / 2, 'look-out board–rail');
    else A.screw([(q.a0 + q.a1) / 2, v + S / 2, zt], [0, 0, -1], { pair: true, through: TB, receive: 95, insertion: 42, type: 'structuralScrew5', label: 'look-out board–rail' });
    if (edge) for (const f of [0.3, 0.7]) screwed(first ? S / 2 : l - S / 2, f * w, 'look-out board–end rail');
  }
  b.end();
  if (beside) k.slabs += 4;
  k.lookSpan = (w - S) / (mid.length + 1); k.zt = zt;
}

/** Mesh on the inside of the frames and the door, and the strip on the ground against digging. */
function netting(k) {
  const { b, p, L, h, zr, xs, door: dr } = k, yi = h - DEEP, x1 = L - DEEP;
  for (const s of [-1, 1]) mesh(k, 'Wall mesh', [[DEEP, s * yi, Z0], [x1, s * yi, Z0], [x1, s * yi, zr(s * yi)], [DEEP, s * yi, zr(s * yi)]], [0, -s, 0]);
  const end = (x, n, ya, yc, za) => mesh(k, 'End mesh', [[x, ya, za], [x, yc, za], [x, yc, zr(yc)], [x, ya, zr(ya)]], n);
  end(DEEP, [1, 0, 0], -yi, yi, Z0);
  const half = DOOR / 2 + 32;
  end(x1, [-1, 0, 0], -yi, -half, Z0); end(x1, [-1, 0, 0], half, yi, Z0); end(x1, [-1, 0, 0], -half, half, dr.z1 + 2);
  const xd = x1 - S;
  mesh(k, 'Door mesh', [[xd, dr.u0, dr.z0], [xd, dr.u1, dr.z0], [xd, dr.u1, dr.z1], [xd, dr.u0, dr.z1]], [-1, 0, 0]);
  eavesMesh(k, { xs: k.xsRoof, ends: [[0, -1]] });
  if (p.dig === 'mesh') {
    for (const [a, c] of [[[-APRON, -h - APRON], [L + APRON, -h]], [[-APRON, h], [L + APRON, h + APRON]], [[-APRON, -h], [0, h]], [[L, -h], [L + APRON, h]]]) mesh(k, 'Ground apron (mesh flat on the ground)', [[a[0], a[1], 1], [c[0], a[1], 1], [c[0], c[1], 1], [a[0], c[1], 1]], [0, 0, 1]);
    b.article('meshPin', Math.ceil((2 * L + 4 * h) / 500), 'hold the apron on the ground until grass grows through it');
  } else if (p.dig === 'slabs') k.slabs += Math.ceil((2 * (L - k.C) + 2 * h) / 400);
  // the studs without a ground anchor rest on a slab
  for (const x of xs.filter((v) => !k.anchored.includes(v))) for (const s of [-1, 1]) {
    const y = s * (h - DEEP / 2), c = x + S / 2;
    b.cladding({ name: 'Paving slab', poly: [[c - 100, y - 100, 0], [c + 100, y - 100, 0], [c + 100, y + 100, 0], [c - 100, y + 100, 0]], n: [0, 0, 1], as: [1, 0, 0], t: Z0, colour: '#b9b6ae', kg: 0 });
    k.slabs += 0.25;
  }
  b.article('fenceMesh', Math.ceil(k.meshM2 * 10) / 10, 'frames, door, eaves and ground strip, with overlaps');
  b.article('meshStaples', Math.ceil(k.meshM2 / 15), 'every 10 cm along every stud, rail and edge');
  b.article('pavingSlab', Math.ceil(k.slabs) + 4, 'flush in the gravel under the floor joists and the dog house, a quarter under the studs without a footing');
}

/** Strength and numbers. */
function report(k) {
  const { b, p, dog, n, hut, W, h, L, C, zr, xsRoof, q, m2, purlinGap, RH, need, look } = k;
  const bay = xsRoof[1] - xsRoof[0], span = W - DEEP, strong = { duration: 'medium', serviceClass: 3, consequence: 'high' };
  b.bending({ name: 'Rafter (snow on the roof)', L: span, t: RH, w: S, P: 0.625 * q * 1e-3 * bay * span, ...strong });
  b.bending({ name: 'Purlin (snow on the roof)', L: bay - S, t: PH, w: S, P: 0.625 * q * 1e-3 * purlinGap * bay, ...strong });
  b.bending({ name: 'Floor boards (person of 100 kg)', L: k.joists, t: TB, w: 120, n: 2, P: 1000 });
  b.bending({ name: 'Look-out boards (person of 100 kg sits on it)', L: k.lookSpan, t: TB, w: 120, n: 2, P: 1000 });
  b.bending({ name: 'Stud (dog of 60 kg jumps against the mesh)', L: p.height - 2 * S, t: DEEP, w: S, P: 550 });
  const up = Math.max(0, WIND_QP[p.wind] * 1.3 * m2 * 1.5 - 0.9 * 1.2), each = Math.round((up * 100) / (2 * xsRoof.length)), wide = each > 90;
  if (each > 180) b.message('error', 'The wind lifts this roof more than the footings hold: choose a narrower run or a more sheltered place.');
  b.article('concreteFooting', (wide ? 4 : 2) * xsRoof.length + 2 * k.xsTie.length, wide ? 'two sets of concrete per stud under the roof, one under the studs with a cross tie; top 50 mm above the ground' : 'under the studs that carry the roof or a cross tie, top 50 mm above the ground');
  const area = ((L - 2 * DEEP) * (W - 2 * DEEP)) / 1e6;
  b.infoLine('Outside dimension (L × W × H)', `${k.x1 > L ? k.x1 - k.x0 : L - k.x0} × ${Math.round(k.y1 - k.y0)} × ${Math.round(zr(k.y0) + k.hv + PH + 20)} mm (frames ${L} × ${W} mm)`);
  b.infoLine('Area inside the mesh', template('{m2} m²; the rules ask {need} m² for {n} of this height (house and look-out count)', { m2: area.toFixed(1), need, n: n === 1 ? '1 dog' : '2 dogs' }));
  b.infoLine('Bed in the dog house (L × W × lowest height)', template('{l} × {w} × {h} mm; the rules ask {a} × {c} × {e} mm', { l: hut.Ls, w: hut.Di, h: hut.Hi, a: Math.round(dog.body * 1.1), c: Math.round(dog.withers * 1.1 * n), e: Math.round(dog.withers * 1.2) }));
  b.infoLine('Look-out', template('{l} × {w} mm, {z} mm high, under the roof', { l: look.l, w: look.w, z: look.z }));
  b.infoLine('Wind', template('up to {kg} kg of lift per footing under the roof: make footings of Ø{d} mm, 600 mm deep', { kg: each, d: wide ? 300 : 200 }));
  messages(k, area);
  reportPermit(k.raw, { m2: (C * W) / 1e6, ridge: zr(k.y0) + k.hv + PH + 50 });
  sizes(k);
}

function messages(k, area) {
  const { b, p, dog } = k;
  b.message('info', 'Rules: the Swedish rules for keeping dogs (SJVFS 2020:8, Jordbruksverket) give the area by height at the withers, and ask for shade, sun, shelter, a house or free way indoors, a raised place to lie with a view and drained ground. New rules are in preparation: check the current text.');
  b.message('info', 'A run is not a home: the dog needs company, a walk somewhere else every day and something to do, such as a place to dig and posts to walk round. Only a dog with a coat for it may stay outside in the cold season.');
  b.message('info', 'Measure your dog at the withers and from nose to tail base. Is it longer than the body we built for, choose the next size up, so that it can stretch out in the house.', 'dogRun.measure');
  b.message('info', 'Mesh: on the inside, so the dog pushes it against the timber and cannot chew the treated frames. Stiff welded mesh with wire of at least 2 mm, 3 mm for a strong dog; bend every cut end away. No head fits through 50 × 100 mm, but for puppies close the lowest 500 mm with a finer mesh.');
  b.message('info', 'Ground: 150 mm of coarse gravel that drains, with sand or bark on top, up to the bottom rail so no gap stays under it. Place the roofed end against the wind and keep a part in the sun.');
  b.message('info', 'Inside the dog house the timber stays bare. Fill the bed with straw in the cold season and replace it when damp. The roof of the house lifts off for cleaning.');
  if (dog.withers >= 550) b.message('info', 'Some dogs climb or clear 2 metres from a standing jump. Is yours one of them, staple mesh over the cross ties as well.');
  if (area < 9 && p.extra === 0) b.message('info', 'This is the least that the rules allow. A few metres more cost little and the dog uses them.');
}

function sizes(k) {
  const { raw: b, o, L, C, h, zr } = k, P = (x, y, z) => [x + o[0], y + o[1], z];
  b.size('front', P(0, 0, 0), P(L, 0, 0), 'h', 'lower', 0);
  b.size('front', P(0, 0, 0), P(C + S, 0, 0), 'h', 'lower', 1);
  b.size('front', P(L, 0, 0), P(L, 0, zr(-h)), 'v', 'right', 0);
  b.size('side', P(0, -h, 0), P(0, h, 0), 'h', 'lower', 0);
  b.size('side', P(0, -h, 0), P(0, -h, zr(-h)), 'v', 'left', 0);
  b.size('side', P(0, h, 0), P(0, h, zr(h)), 'v', 'right', 0);
  b.size('upper', P(0, -h, 0), P(L, -h, 0), 'h', 'lower', 0);
  b.size('upper', P(L, -h, 0), P(L, h, 0), 'v', 'right', 0);
  b.text('side', P(0, 0, zr(0) + 300), `${SLOPE}°`);
  b.step('Mark out the run (equal diagonals). Dig the holes for the footings below the frost line, and 150 mm of soil out of the run for gravel.');
  b.step('Make the two long walls flat on the ground: rails, studs, halfway rails and braces. Screw the ground anchors with a bolt through the lowest hole to the studs and stand the walls over the holes on temporary struts.');
  b.step('Fit the two end walls between them, check for square and level, fill the holes with concrete round the ground anchors and let it harden for a week.');
  b.step('Lay the rafters and cross ties over the studs, then the purlins and the roof sheet.');
  b.step('Build the dog house: floor, walls, inner wall, then the roof that lifts off. Set it level on slabs under the roof, before the door end is closed.');
  b.step('Lay the joists of the timber floor on slabs, screw the boards on and build the look-out on it.');
  b.step('Staple the mesh on the inside of the frames, overlap the rolls by one mesh and close the strips under the roof. Fold no sharp ends inwards.');
  b.step('Hang the door on the inside of its studs, drill the hole for the bolt and fit both handles. Lay the strip against digging and fill the run with gravel up to the bottom rail.');
}
