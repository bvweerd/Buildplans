// Light frame with a tarpaulin for a box trailer, for a house move: four flat panels that stand in the box, joined with wing nuts.
// Nothing is drilled in the trailer: the box keeps the feet in place and ratchet straps over the tarpaulin hold everything down.
// Origin: the floor of the box, in the middle; x forwards is negative (the front board is at −X), z = 0 on the floor.
import { finishParameter, fixMatParameter, number } from '../../blocks/parameters.js';
import { bendingStrength } from '../../core/strength.js';

const PLAY = 4, BOX = 30, LATH = 28, D = 45, ROOF = 70, RIM = 5, BACK = 28;       // play to the box, thickness of its sides, laths 28 × 45 and 28 × 70
const FRONT = 70;                                                                // front corner post 45 × 70, the 70 along the trailer
const HEADWIND = 10, SUCTION = 0.8;                                              // m/s on top of the speed; share of the pressure on sides and roof
const TARPS = [[4, 5], [4, 6], [5, 6], [5, 8], [6, 8], [6, 10], [8, 10]];       // m
const TARP = {
  light: { label: 'Reinforced PE, ± 250 g/m² (one move)', kg: 0.25, id: 'tarpLight' },
  heavy: { label: 'PVC lorry tarpaulin, ± 600 g/m² (years)', kg: 0.6, id: 'tarpHeavy' },
};
const SPEED = { v80: 80, v100: 100 };

export default {
  id: 'trailerCover', name: 'Light cover for a trailer', sv: 'Kapellställning till släpvagn', category: 'Yard & outdoor living', outside: true,
  description: 'Temporary cover for a box trailer when you move house: a light frame of battens in flat panels with wing nuts, a tarpaulin over it and ratchet straps that hold it down. Nothing is drilled in the trailer.',
  parameters: [
    number('length', 'Inside length of the trailer', 2000, 3200, 2510, { hint: 'measure the box between the front board and the closed tailgate' }),
    number('width', 'Inside width of the trailer', 1100, 1600, 1310),
    number('side', 'Height of the trailer sides', 200, 450, 300),
    number('height', 'Inside height above the floor', 1200, 1900, 1500, { hint: 'at the lowest side; higher means more wind and more fuel' }),
    { id: 'speed', label: 'Highest speed', group: 'Load', type: 'choice', defaultValue: 'v100', options: [{ value: 'v80', label: 'up to 80 km/h' }, { value: 'v100', label: 'up to 100 km/h' }] },
    { id: 'tarp', label: 'Tarpaulin', group: 'Material', type: 'choice', defaultValue: 'light', options: Object.entries(TARP).map(([value, x]) => ({ value, label: x.label })) },
    fixMatParameter('hotDipGalvanised'), finishParameter('none'),
  ],
  groups: () => ['batten', 'structural'],
  build(p, b) {
    const k = layout(b, p);
    frontPanel(k);
    for (const s of [-1, 1]) sidePanel(k, s);
    rearFrame(k);
    roofLaths(k);
    cover(k);
    checks(k);
    texts(k);
  },
};

/** Largest evenly loaded span carries q·(field) at 1.5 × 0.83: field in mm for a lath t deep and w wide. */
const field = (t, w, L, pressure) => {
  const fmd = bendingStrength({ t, w, grade: 'C14', serviceClass: 2 }), M = (fmd * w * t * t) / 6 / (1.5 * 0.83);
  return (8 * M) / (L * L) / (pressure * 1e-6);
};

function layout(b, p) {
  const X = p.length / 2 - PLAY, Y = p.width / 2 - PLAY, fall = Math.round(0.08 * 2 * Y), slope = fall / (2 * Y), c = Math.hypot(1, slope);
  const under = (y) => p.height + slope * (y + Y), upper = (y) => under(y) + ROOF * c;       // underside and top of the roof laths
  const v = SPEED[p.speed] ?? 100, q = 0.625 * (v / 3.6 + HEADWIND) ** 2;                     // N/m²
  const zr = p.side + RIM, spanSide = under(Y) + ROOF / 2 - zr, spanRoof = 2 * Y - D;
  // bays: the side posts and the roof laths both decide
  const most = Math.min(650, field(D, LATH, spanSide, SUCTION * q), field(ROOF, LATH, spanRoof, SUCTION * q));
  const x0 = -X, x1 = X, c0 = x0 + FRONT / 2, c1 = x1 - D / 2, bays = Math.ceil((c1 - c0) / most - 1e-6), step = (c1 - c0) / bays;
  const inner = Array.from({ length: bays - 1 }, (_, i) => c0 + (i + 1) * step);             // centres of the posts between the corners
  // laths across the front, above the front board
  const zF0 = zr, zF1 = under(-Y) + 40, mostF = Math.min(600, field(D, LATH, spanRoof, q)), nF = Math.ceil((zF1 - LATH - zF0) / mostF - 1e-6);
  const front = Array.from({ length: nF + 1 }, (_, i) => zF0 + (i * (zF1 - LATH - zF0)) / nF);
  return { b, p, X, Y, x0, x1, under, upper, slope, c, v, q, zr, spanSide, spanRoof, step, inner, front, stepF: (zF1 - LATH - zF0) / nF, fall };
}

/** Wing nuts on the bolts that come loose every time. */
const hand = (b, o) => { b.bolt({ d: 8, ...o }); b.article('wingNut8', 1, 'on the carriage bolts between the panels'); };

/** Side post: y0 is its side, against the box. */
function post(k, s, name, section, x, extra = {}) {
  const { b, Y, upper } = k, y = s < 0 ? [-Y, -Y + D] : [Y - D, Y];
  return b.block({ name, section, min: [x[0], y[0], 0], max: [x[1], y[1], upper(y[0])], ...extra });
}

/** Sloping lath from side to side, beside the posts at x. */
function roofLath(k, x, name = 'Roof lath') {
  const { b, Y, under, upper, slope, c } = k, e = Y + LATH;
  b.part({ name, section: '28x70', poly: [[x, -e, under(-e)], [x, e, under(e)], [x, e, upper(e)], [x, -e, upper(-e)]], n: [1, 0, 0], as: [0, 1 / c, slope / c], length: 2 * e * c, remark: 'round the top edges, the tarpaulin lies on them' });
}
const lathBolt = (k, s, from, dir, clamp) => {
  const { b, Y, under, upper } = k, y = s * (Y - D / 2);
  hand(b, { pos: [from, y, (under(y) + upper(y)) / 2], dir: [dir, 0, 0], clamp, label: 'roof lath–post' });
};

function frontPanel(k) {
  const { b, x0, Y, front } = k;
  b.begin('Front panel', 'two corner posts with laths across them, a brace and the first roof lath');
  for (const s of [-1, 1]) post(k, s, 'Front corner post', '45x70', [x0, x0 + FRONT]);
  for (const z of front) {
    b.block({ name: 'Front lath', section: '28x45', min: [x0 - D, -Y - LATH, z], max: [x0, Y + LATH, z + LATH], remark: 'on edge, above the front board' });
    for (const s of [-1, 1]) for (const dy of [-11, 11]) b.screw({ pos: [x0 - D, s * (Y - D / 2) + dy, z + LATH / 2], dir: [1, 0, 0], through: D, receive: FRONT, insertion: 35, type: 'structuralScrew5', label: 'front lath–corner post' });
  }
  // the brace lies flat behind the laths, from the lowest to the highest
  const z0 = front[0], z1 = front[front.length - 1] + LATH, w = brace(-(Y - D) + 5, Y - D - 5, z0, z1);
  b.part({ name: 'Front brace', section: '28x45', poly: w.poly.map(([y, z]) => [x0, y, z]), n: [1, 0, 0], as: [0, w.u[0], w.u[1]], length: w.L, angleA: w.angle, angleB: w.angle });
  for (const z of front) for (const d of [-11, 11]) b.screw({ pos: [x0 + LATH, w.at(z + LATH / 2) + d, z + LATH / 2], dir: [-1, 0, 0], through: LATH, receive: D, insertion: 27, type: 'deckScrew', label: 'front brace–front lath' });
  roofLath(k, x0 + FRONT);
  for (const s of [-1, 1]) lathBolt(k, s, x0, 1, FRONT + LATH);
  b.end();
}

/** Lath 45 wide in the plane (a, z) with both ends sawn level, from a0 at z0 to a1 at z1. */
function brace(a0, a1, z0, z1) {
  const h = z1 - z0, dir = Math.sign(a1 - a0);
  let run = Math.abs(a1 - a0) - D, m = 0;                              // m: its width measured level
  for (let i = 0; i < 20; i++) { m = (D * Math.hypot(run, h)) / h; run = Math.abs(a1 - a0) - m; }
  const L = Math.hypot(run, h), u = [(dir * run) / L, h / L], at = (z) => a0 + dir * (m / 2 + (run * (z - z0)) / h);
  return { poly: [[a0, z0], [a0 + dir * m, z0], [a1, z1], [a1 - dir * m, z1]], u, L: L + (m * run) / L, angle: Math.round((Math.atan2(run, h) * 1800) / Math.PI) / 10, at, m };
}

function sidePanel(k, s) {
  const { b, x0, x1, Y, zr, under, inner } = k, y = s < 0 ? [-Y - LATH, -Y] : [Y, Y + LATH], out = s * (Y + LATH);
  const top = under(s < 0 ? -Y - LATH : Y), end = x1 + BACK, zs = [zr, top - D];
  b.begin(s < 0 ? 'Side panel, low side' : 'Side panel, high side', 'posts with two rails and a brace on the outside');
  for (const x of inner) post(k, s, 'Side post', '28x45', [x - LATH / 2, x + LATH / 2]);
  for (const z of zs) {
    b.block({ name: z === zr ? 'Bottom rail' : 'Top rail', section: '28x45', min: [x0, y[0], z], max: [end, y[1], z + D], ...(z === zr ? { remark: 'lies just above the side of the trailer' } : {}) });
    for (const x of inner) for (const d of [-1, 1]) b.screw({ pos: [x + d * 6, out, z + D / 2 + d * 11], dir: [0, -s, 0], through: LATH, receive: D, insertion: 27, type: 'deckScrew', label: 'rail–side post' });
    for (const x of [x0 + FRONT / 2, x1 - D / 2]) hand(b, { pos: [x, out, z + D / 2], dir: [0, -s, 0], clamp: LATH + D, label: 'side panel–corner post' });
  }
  // from the bottom at the back to the top at the front: pressed together by the headwind
  const lo = zr + D, hi = top - D, run = end - x0;                     // ends sawn plumb: m = its width measured plumb
  let m = D;
  for (let i = 0; i < 20; i++) m = (D * Math.hypot(run, hi - lo - m)) / run;
  const rise = hi - lo - m, Lb = Math.hypot(run, rise), u = [-run / Lb, 0, rise / Lb], zAt = (x) => lo + m / 2 + (rise * (end - x)) / run;
  const angle = Math.round((Math.atan2(rise, run) * 1800) / Math.PI) / 10;
  b.part({ name: 'Side brace', section: '28x45', poly: [[end, y[0], lo], [end, y[0], lo + m], [x0, y[0], hi], [x0, y[0], hi - m]], n: [0, 1, 0], as: u, length: Lb + D * Math.tan((angle * Math.PI) / 180), angleA: angle, angleB: angle, remark: 'fits between the rails' });
  for (const x of inner) for (const d of [-1, 1]) b.screw({ pos: [x + d * 6, out, zAt(x + d * 6) + d * 8], dir: [0, -s, 0], through: LATH, receive: D, insertion: 27, type: 'deckScrew', label: 'side brace–side post' });
  for (const x of [x0 + 42, x1 - D / 2]) hand(b, { pos: [x, out, zAt(x)], dir: [0, -s, 0], clamp: LATH + D, label: 'side brace–corner post' });
  b.end();
}

function rearFrame(k) {
  const { b, x1 } = k;
  b.begin('Rear frame', 'two corner posts and the last roof lath: the back stays open for loading');
  for (const s of [-1, 1]) post(k, s, 'Rear corner post', '45x45', [x1 - D, x1], { remark: 'against the tailgate' });
  roofLath(k, x1 - D - LATH);
  for (const s of [-1, 1]) lathBolt(k, s, x1, -1, D + LATH);
  b.end();
}

function roofLaths(k) {
  for (const x of k.inner) {
    roofLath(k, x + LATH / 2);
    for (const s of [-1, 1]) lathBolt(k, s, x - LATH / 2, 1, 2 * LATH);
  }
}

/** Trailer (display), tarpaulin, clamping laths, and the straps over it. */
function cover(k) {
  const { b, p, x0, x1, X, Y, zr, upper, under, front, inner, slope, c } = k, tarp = TARP[p.tarp] ?? TARP.light, S = p.side;
  const Xi = X + PLAY, Yi = Y + PLAY, grey = { colour: '#9aa3a8', seeThrough: 0.35, mesh: true, kg: 0, w: S };
  for (const s of [-1, 1]) b.cladding({ name: 'Trailer side', poly: [[-Xi, s < 0 ? -Yi - BOX : Yi, 0], [Xi, s < 0 ? -Yi - BOX : Yi, 0], [Xi, s < 0 ? -Yi - BOX : Yi, S], [-Xi, s < 0 ? -Yi - BOX : Yi, S]], n: [0, 1, 0], as: [1, 0, 0], t: BOX, ...grey });
  for (const x of [-Xi - BOX, Xi]) b.cladding({ name: x < 0 ? 'Trailer front board' : 'Tailgate', poly: [[x, -Yi, 0], [x, Yi, 0], [x, Yi, S], [x, -Yi, S]], n: [1, 0, 0], as: [0, 1, 0], t: BOX, ...grey });
  b.cladding({ name: 'Trailer floor', poly: [[-Xi, -Yi, -15], [Xi, -Yi, -15], [Xi, Yi, -15], [-Xi, Yi, -15]], n: [0, 0, 1], as: [1, 0, 0], t: 14, ...grey });

  // clamping laths over the tarpaulin, where the wind would lift its folds
  const e = Y + LATH, xb = x1 + BACK, f0 = x0 - D, zTop = front[front.length - 1] + LATH;
  b.begin('Clamping laths', 'screwed through the tarpaulin, last of all');
  for (const s of [-1, 1]) {
    const ya = s < 0 ? -e : e - 27;
    b.block({ name: 'Clamping lath, front', section: '15x27', groups: ['planed'], min: [f0 - 15, ya, zr], max: [f0, ya + 27, zTop], remark: 'over the folds of the tarpaulin' });
    for (const z of front) b.screw({ pos: [f0 - 15, ya + 13.5, z + LATH / 2], dir: [1, 0, 0], through: 15, receive: D, insertion: 27, type: 'deckScrew', label: 'clamping lath–front lath (through the tarpaulin)' });
    const t = under(s < 0 ? -e : Y), yo = s < 0 ? -e - 15 : e;
    b.block({ name: 'Clamping lath, rear', section: '15x27', groups: ['planed'], min: [xb - 27, yo, zr], max: [xb, yo + 15, t], remark: 'on the ends of the rails' });
    for (const z of [zr + D / 2, t - D / 2]) b.screw({ pos: [xb - 13.5, s * (e + 15), z], dir: [0, -s, 0], through: 15, receive: LATH, insertion: 17, type: 'facadeScrew', label: 'clamping lath–rail (through the tarpaulin)' });
  }
  b.end();

  const cloth = { colour: '#5f7f95', seeThrough: 0.45, mesh: true, t: 1 }, low = S - 80, yo = e + 1.5;
  const sheet = (name, poly, n) => b.cladding({ name, poly, n, as: [1, 0, 0], kg: 0, ...cloth });
  b.cladding({ name: 'Tarpaulin, roof', poly: [[f0, -e, upper(-e) + 1], [xb, -e, upper(-e) + 1], [xb, e, upper(e) + 1], [f0, e, upper(e) + 1]], n: [0, -slope / c, 1 / c], as: [1, 0, 0], kg: 0, ...cloth });
  for (const s of [-1, 1]) sheet('Tarpaulin, side', [[f0, s * yo, low], [xb, s * yo, low], [xb, s * yo, upper(s * e)], [f0, s * yo, upper(s * e)]], [0, s, 0]);
  b.cladding({ name: 'Tarpaulin, front', poly: [[f0 - 1.5, -e, low], [f0 - 1.5, e, low], [f0 - 1.5, e, upper(e)], [f0 - 1.5, -e, upper(-e)]], n: [-1, 0, 0], as: [0, 1, 0], kg: 0, ...cloth });

  // hold-down straps over the roof laths between the corners, at most ± 1.3 m apart
  const nStrap = Math.max(2, Math.ceil((x1 - x0) / 1300)), at = [...new Set(Array.from({ length: nStrap }, (_, i) => Math.round(((i + 0.5) * inner.length) / nStrap - 0.5)))].map((i) => inner[i] + LATH);
  const strap = { colour: '#d9822b', mesh: true, kg: 0, t: 2 };
  for (const x of at) {
    for (const s of [-1, 1]) b.cladding({ name: 'Ratchet strap', poly: [[x - 17, s * (yo + 2), -20], [x + 17, s * (yo + 2), -20], [x + 17, s * (yo + 2), upper(s * e) + 3], [x - 17, s * (yo + 2), upper(s * e) + 3]], n: [0, s, 0], as: [0, 0, 1], ...strap });
    b.cladding({ name: 'Ratchet strap', poly: [[x - 17, -yo, upper(-e) + 3], [x + 17, -yo, upper(-e) + 3], [x + 17, yo, upper(e) + 3], [x - 17, yo, upper(e) + 3]], n: [0, -slope / c, 1 / c], as: [0, 1, 0], ...strap });
  }
  // two thin straps crossed under the roof laths, round the corner posts: they keep the open back square
  for (const s of [-1, 1]) {
    const A = [x0 + FRONT + 10, s * (Y - D)], B = [x1 - D - 10, -s * (Y - D)], L = Math.hypot(B[0] - A[0], B[1] - A[1]), nx = (-(B[1] - A[1]) / L) * 12, ny = ((B[0] - A[0]) / L) * 12, z = (y) => under(y) - (s < 0 ? 4 : 8);
    /** @param {number[]} o @param {number} m */ const pt = ([x, y], m) => [x + m * nx, y + m * ny, z(y + m * ny)];
    b.cladding({ name: 'Cross strap', poly: [pt(A, -1), pt(B, -1), pt(B, 1), pt(A, 1)], n: [0, -slope / c, 1 / c], as: [(B[0] - A[0]) / L, (B[1] - A[1]) / L, 0], ...strap, colour: '#3f6f9f' });
  }
  const drop = upper(e) - low, need = [(2 * e + 2 * drop) / 1000, (xb - f0 + 2 * drop) / 1000].sort((a, d) => a - d);
  const size = TARPS.find((m) => m[0] >= need[0] && m[1] >= need[1]) ?? TARPS[TARPS.length - 1], m2 = size[0] * size[1];
  b.article(tarp.id, m2, `one sheet of ${size[0]} × ${size[1]} m with eyelets (needed ${need[0].toFixed(1)} × ${need[1].toFixed(1)} m), folded round the front corners like a parcel`);
  b.article('trailerStrap', at.length, 'over the tarpaulin, hooked to the lashing points of the trailer');
  b.article('hiveStrap', 2, 'crossed under the roof laths, round the corner posts');
  b.article('tarpCord', 1, 'through the eyelets, round the box and over the back');
  Object.assign(k, { straps: at.length, tarpKg: m2 * tarp.kg, roofArea: (2 * e * (xb - f0)) / 1e6, frontArea: (2 * e * (upper(0) - S)) / 1e6 });
}

function checks(k) {
  const { b, q, v, Y, step, stepF, spanSide, spanRoof } = k, side = SUCTION * q * 1e-6;
  const lath = (name, L, t, w, load) => b.bending({ name, L, t, w, P: (load * L) / 2, grade: 'C14', serviceClass: 2, limit: 100 });
  const at = `wind at ${v} km/h`;
  lath(`Roof lath (${at})`, spanRoof, ROOF, LATH, side * step);
  lath(`Side post (${at})`, spanSide, D, LATH, side * step);
  lath(`Front lath (${at})`, spanRoof, D, LATH, q * 1e-6 * stepF);
  lath(`Front corner post (${at})`, spanSide, FRONT, D, q * 1e-6 * Y);
}

function texts(k) {
  const { b, p, q, x0, x1, Y, X, zr, under, upper, inner, tarpKg, straps, roofArea, frontArea, v, front } = k, e = Y + LATH;
  const wood = b.parts.reduce((m, d) => m + d.t * d.w * d.length * 480e-9, 0), kg = wood + tarpKg + 0.7 * straps + 2.5;       // bolts, cross straps, cord
  const round5 = (n) => 5 * Math.round(n / 5);
  b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
  b.size('front', [x0, 0, 0], [x0, 0, p.side], 'v', 'left', 0);
  b.size('front', [x0, 0, 0], [x0, 0, upper(e)], 'v', 'left', 1);
  b.size('front', [x0, 0, 0], [inner[0] ?? x1, 0, 0], 'h', 'lower', 1);
  b.size('side', [0, -Y, 0], [0, Y, 0], 'h', 'lower', 0);
  b.size('side', [0, -Y, 0], [0, -Y, under(-Y)], 'v', 'left', 0);
  b.size('side', [0, Y, 0], [0, Y, upper(e)], 'v', 'right', 0);
  b.infoLine('Weight of the cover', `± ${Math.round(kg)} kg (timber ${Math.round(wood)} kg, tarpaulin ${Math.round(tarpKg)} kg)`);
  b.infoLine('Clear between the posts', `${Math.round(2 * (Y - D))} mm`);
  b.infoLine('Space for the load', `± ${((2 * X * 2 * Y * p.height) / 1e9).toFixed(1)} m³`);
  b.infoLine('Height above the road', `± ${10 * Math.round((upper(e) + 550) / 10)} mm with the floor at 550 mm`);
  b.infoLine(`Wind at ${v} km/h (with ${Math.round(HEADWIND * 3.6)} km/h headwind)`, `lifts the roof with ± ${round5((SUCTION * q * roofArea) / 9.81)} kg, pushes the front with ± ${round5((q * frontArea) / 9.81)} kg`);
  b.message('warning', 'The cover only keeps the rain off. Tie the load itself to the lashing eyes in the floor with its own straps: they have to hold 80% of its weight when you brake and half of it in a bend.', 'trailer.load');
  b.message('warning', 'Never drive without the straps over the cover: the wind lifts it off the trailer. Tighten them again after 50 km and at every stop, and wait when there is a storm warning.', 'trailer.straps');
  b.message('info', `What you may load is the total weight in the registration certificate, minus the empty trailer, minus this cover (± ${Math.round(kg)} kg). Put heavy things low and over the axle, and check the weight on the tow ball.`);
  b.message('info', 'Ask the inspection of the country where the trailer is registered whether a loose cover counts as load. Lights, reflectors and number plate stay visible, and many countries allow only 80 km/h with a trailer.');
  b.step('Measure the box and check the length and width at the floor and at the rim: the frame must drop in without force.');
  b.step('Screw the front panel together flat on the floor, check both diagonals, and bolt the first roof lath behind the posts.');
  b.step('Screw the two side panels together flat: posts, rails, then the brace. Mark low and high: the roof drains to the low side.');
  b.step('Clamp every side panel to its corner posts and drill the holes Ø9 through both at once. Number the joints.');
  b.step('Stand the front panel in the box, then the side panels, then the rear corner posts, and put in the bolts with wing nuts on the inside.');
  b.step('Bolt the roof laths beside the posts. Pull the two thin straps crosswise round the corner posts until the back is square.');
  b.step('Round or tape every edge that touches the tarpaulin, lay it on, and fold the front corners backwards so the wind closes them.');
  b.step(`Screw the four clamping laths through the tarpaulin. Pull the elastic cord through the eyelets round the box.`);
  b.step(`Lay the ${straps} ratchet straps over the roof laths, with a piece of old carpet on the corners, hook them to the trailer and tighten.`);
}
