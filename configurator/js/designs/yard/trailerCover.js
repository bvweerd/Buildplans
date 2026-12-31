// Light cover for a box trailer, for a house move: a front panel, a flat roof panel, loose posts and two braces, joined with wing nuts.
// Nothing is drilled in the trailer: the box keeps the feet in place and ratchet straps over the tarpaulin hold everything down.
// The tarpaulin lies on three laths lengthwise, the middle one higher: that keeps it tight and lets the rain run off to both sides.
// Origin: the floor of the box, in the middle; x forwards is negative (the front board is at −X), z = 0 on the floor.
import { finishParameter, fixMatParameter, number } from '../../blocks/parameters.js';
import { bendingStrength } from '../../core/strength.js';

const PLAY = 4, BOX = 30, LATH = 28, D = 45, ROOF = 70, RIM = 5;                 // play to the box, thickness of its sides, laths 28 × 45 and 28 × 70
const FRONT = 70;                                                                // front corner post 45 × 70, the 70 along the trailer
const WEAK = (0.7 * FRONT) / D;                                                  // sideways load on the front corner post, as load on its strong axis
const HEADWIND = 10, SUCTION = 0.8;                                              // m/s on top of the speed; share of the pressure on sides and roof
const TARPS = [[4, 5], [4, 6], [5, 6], [5, 8], [6, 8], [6, 10], [8, 10]];       // m
const TARP = {
  light: { label: 'Reinforced PE, ± 250 g/m² (one move)', kg: 0.25, id: 'tarpLight' },
  heavy: { label: 'PVC lorry tarpaulin, ± 600 g/m² (years)', kg: 0.6, id: 'tarpHeavy' },
};
const SPEED = { v80: 80, v100: 100 };

export default {
  id: 'trailerCover', name: 'Light cover for a trailer', sv: 'Kapellställning till släpvagn', category: 'Yard & outdoor living', outside: true,
  description: 'Temporary cover for a box trailer when you move house: a few light frames with wing nuts, a tarpaulin pulled tight over them and ratchet straps that hold it down. Nothing is drilled in the trailer.',
  parameters: [
    number('length', 'Inside length of the trailer', 2000, 3200, 2510, { hint: 'measure the box between the front board and the closed tailgate' }),
    number('width', 'Inside width of the trailer', 1100, 1600, 1310),
    number('side', 'Height of the trailer sides', 200, 450, 300),
    number('height', 'Inside height above the floor', 1200, 1900, 1500, { hint: 'under the roof laths; lower is lighter, catches less wind and saves fuel' }),
    { id: 'speed', label: 'Highest speed', group: 'Load', type: 'choice', defaultValue: 'v80', options: [{ value: 'v80', label: 'up to 80 km/h' }, { value: 'v100', label: 'up to 100 km/h' }] },
    { id: 'tarp', label: 'Tarpaulin', group: 'Material', type: 'choice', defaultValue: 'light', options: Object.entries(TARP).map(([value, x]) => ({ value, label: x.label })) },
    fixMatParameter('hotDipGalvanised'), finishParameter('none'),
  ],
  groups: () => ['batten', 'structural'],
  build(p, b) {
    const k = layout(b, p);
    frontPanel(k);
    roofPanel(k);
    postsAndBraces(k);
    cover(k);
    checks(k);
    texts(k);
  },
};

/** Longest span and widest field (mm) for a lath t deep and w wide in the wind (1.5 × 0.83 on the load). */
const moment = (t, w) => (bendingStrength({ t, w, grade: 'C14', serviceClass: 2 }) * w * t * t) / 6 / (1.5 * 0.83);
const field = (t, w, L, pressure) => (8 * moment(t, w)) / (L * L) / (pressure * 1e-6);
const span = (t, w, line) => Math.sqrt((8 * moment(t, w)) / line);

function layout(b, p) {
  const X = p.length / 2 - PLAY, Y = p.width / 2 - PLAY, e = Y + LATH, H = p.height, top = H + ROOF, eaves = top + LATH, ridge = top + ROOF;
  const v = SPEED[p.speed] ?? 80, q = 0.625 * (v / 3.6 + HEADWIND) ** 2, side = SUCTION * q;      // N/m²
  const zr = p.side + RIM, spanSide = H + ROOF / 2 - zr, spanRoof = 2 * Y - D;
  // line load (N/mm) on an eaves lath: the side pulls on its strong axis, the roof on its weak one (0.7: not both at their worst);
  // 2/3: the tarpaulin also hangs on the posts, so the load runs down to nothing at each of them (wL²/12 instead of wL²/8)
  const eavesLoad = (2 / 3) * side * 1e-6 * (spanSide / 2 + 0.7 * (D / LATH) * (Y / 2)), middleLoad = side * 1e-6 * Y;
  const most = Math.min(1300, field(D, D, spanSide, side), field(ROOF, LATH, spanRoof, side), span(D, LATH, eavesLoad), span(ROOF, LATH, middleLoad),
    (2 * ((8 * moment(FRONT, D)) / spanSide ** 2 - q * 1e-6 * Y)) / (WEAK * side * 1e-6));     // front corner post, see checks()
  const x0 = -X, x1 = X, c0 = x0 + FRONT / 2, c1 = x1 - D / 2, bays = Math.max(2, Math.ceil((c1 - c0) / most - 1e-6)), step = (c1 - c0) / bays;
  const inner = Array.from({ length: bays - 1 }, (_, i) => c0 + (i + 1) * step);             // centres of the posts between the corners
  // laths across the front, above the front board; the top one is 45 × 45, flush with the eaves laths
  const zF1 = eaves - D, nF = Math.ceil((zF1 - zr) / Math.min(600, field(D, LATH, spanRoof, q)) - 1e-6), stepF = (zF1 - zr) / nF;
  const front = Array.from({ length: nF }, (_, i) => zr + i * stepF);
  const laths = [x0 + FRONT, ...inner.map((x) => x + D / 2), x1];                              // front faces of the roof laths, behind their posts
  return { b, p, X, Y, e, H, top, eaves, ridge, x0, x1, end: x1 + LATH, v, q, side, zr, spanSide, spanRoof, step, inner, front, stepF, laths, eavesLoad, middleLoad };
}

/** Wing nuts on the bolts that come loose every time. */
const hand = (b, o) => { b.bolt({ d: 8, ...o }); b.article('wingNut8', 1, 'on the carriage bolts between the panels'); };

/** Post against the side of the box. */
function post({ b, Y }, s, name, section, x, z, extra = {}) {
  return b.block({ name, section, min: [x[0], s < 0 ? -Y : Y - D, 0], max: [x[1], s < 0 ? -Y + D : Y, z], ...extra });
}

function frontPanel(k) {
  const { b, x0, Y, e, front, eaves, zr } = k;
  b.begin('Front panel', 'two corner posts with laths across them and a brace');
  for (const s of [-1, 1]) post(k, s, 'Front corner post', '45x70', [x0, x0 + FRONT], eaves);
  for (const z of front) b.block({ name: 'Front lath', section: '28x45', min: [x0 - D, -e, z], max: [x0, e, z + LATH], remark: 'on edge, above the front board' });
  b.block({ name: 'Top front lath', section: '45x45', min: [x0 - D, -e, eaves - D], max: [x0, e, eaves], remark: 'round the top edge at the front' });
  const levels = [...front.map((z) => z + LATH / 2), eaves - D / 2];
  for (const z of levels) for (const s of [-1, 1]) for (const dy of [-11, 11]) b.screw({ pos: [x0 - D, s * (Y - D / 2) + dy, z], dir: [1, 0, 0], through: D, receive: FRONT, insertion: 35, type: 'structuralScrew5', label: 'front lath–corner post' });
  // the brace lies flat behind the laths, from the lowest to the highest
  const w = brace(-(Y - D) + 5, Y - D - 5, zr, eaves);
  b.part({ name: 'Front brace', section: '28x45', poly: w.poly.map(([y, z]) => [x0, y, z]), n: [1, 0, 0], as: [0, w.u[0], w.u[1]], length: w.L, angleA: w.angle, angleB: w.angle });
  for (const z of levels) for (const d of [-11, 11]) b.screw({ pos: [x0 + LATH, w.at(z) + d, z], dir: [-1, 0, 0], through: LATH, receive: D, insertion: 27, type: 'deckScrew', label: 'front brace–front lath' });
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

/** Roof as one flat panel: laths across, and along them two eaves laths and a higher middle lath that keep the tarpaulin tight. */
function roofPanel(k) {
  const { b, x0, end, e, H, top, eaves, ridge, laths } = k, first = laths[0];
  b.begin('Roof panel', 'laths across, with a lath along both eaves and a higher one in the middle: the tarpaulin is pulled over these');
  for (const x of laths) b.block({ name: 'Roof lath', section: '28x70', min: [x, -e, H], max: [x + LATH, e, top] });
  for (const s of [-1, 1]) {
    b.block({ name: 'Eaves lath', section: '28x45', min: [first, s < 0 ? -e : e - D, top], max: [end, s < 0 ? -e + D : e, eaves], remark: 'round the outer edge, the tarpaulin is pulled over it' });
    for (const x of laths) b.screw({ pos: [x + LATH / 2, s * (e - D / 2), eaves], dir: [0, 0, -1], through: LATH, receive: ROOF, insertion: 47, type: 'deckScrew', label: 'eaves lath–roof lath' });
  }
  b.block({ name: 'Middle lath', section: '28x70', min: [x0, -LATH / 2, top], max: [end, LATH / 2, ridge], remark: 'on edge, round both top edges' });
  for (const x of laths) b.screw({ pos: [x + LATH / 2, 0, ridge], dir: [0, 0, -1], through: ROOF, receive: ROOF, insertion: 50, type: 'structuralScrew5', label: 'middle lath–roof lath' });
  b.end();
}

function postsAndBraces(k) {
  const { b, x0, x1, end, Y, e, H, top, zr, inner, laths } = k;
  for (const s of [-1, 1]) {
    for (const x of inner) post(k, s, 'Post', '45x45', [x - D / 2, x + D / 2], top);
    post(k, s, 'Post', '45x45', [x1 - D, x1], top);
    laths.forEach((x, i) => { const w = i ? D : FRONT; hand(b, { pos: [x - w, s * (Y - D / 2), H + ROOF / 2], dir: [1, 0, 0], clamp: w + LATH, label: 'roof lath–post' }); });
  }
  // side brace from the bottom at the back to the top at the front: pressed together by the headwind; ends sawn plumb
  const run = end - x0;
  let m = D;                                                                                    // its width measured plumb
  for (let i = 0; i < 20; i++) m = (D * Math.hypot(run, H - zr - m)) / run;
  const rise = H - zr - m, L = Math.hypot(run, rise), zAt = (x) => zr + m / 2 + (rise * (end - x)) / run, angle = Math.round((Math.atan2(rise, run) * 1800) / Math.PI) / 10;
  for (const s of [-1, 1]) {
    const y = s < 0 ? -e : Y;
    b.part({ name: 'Side brace', section: '28x45', poly: [[end, y, zr], [end, y, zr + m], [x0, y, H], [x0, y, H - m]], n: [0, 1, 0], as: [-run / L, 0, rise / L], length: L + D * Math.tan((angle * Math.PI) / 180), angleA: angle, angleB: angle, remark: 'on the outside of the posts, above the side of the trailer' });
    for (const x of [x0 + 42, ...inner, x1 - D / 2]) hand(b, { pos: [x, s * e, zAt(x)], dir: [0, -s, 0], clamp: LATH + D, label: 'side brace–post' });
  }
}

/** Trailer (display), tarpaulin, clamping laths, and the straps over it. */
function cover(k) {
  const { b, p, x0, x1, X, Y, e, H, zr, front, eaves, ridge, laths, end } = k, tarp = TARP[p.tarp] ?? TARP.light, S = p.side;
  const Xi = X + PLAY, Yi = Y + PLAY, grey = { colour: '#9aa3a8', seeThrough: 0.35, mesh: true, kg: 0, w: S };
  for (const s of [-1, 1]) b.cladding({ name: 'Trailer side', poly: [[-Xi, s < 0 ? -Yi - BOX : Yi, 0], [Xi, s < 0 ? -Yi - BOX : Yi, 0], [Xi, s < 0 ? -Yi - BOX : Yi, S], [-Xi, s < 0 ? -Yi - BOX : Yi, S]], n: [0, 1, 0], as: [1, 0, 0], t: BOX, ...grey });
  for (const x of [-Xi - BOX, Xi]) b.cladding({ name: x < 0 ? 'Trailer front board' : 'Tailgate', poly: [[x, -Yi, 0], [x, Yi, 0], [x, Yi, S], [x, -Yi, S]], n: [1, 0, 0], as: [0, 1, 0], t: BOX, ...grey });
  b.cladding({ name: 'Trailer floor', poly: [[-Xi, -Yi, -15], [Xi, -Yi, -15], [Xi, Yi, -15], [-Xi, Yi, -15]], n: [0, 0, 1], as: [1, 0, 0], t: 14, ...grey });

  const f0 = x0 - D;
  b.begin('Clamping laths', 'screwed through the tarpaulin, last of all');
  for (const s of [-1, 1]) {
    const y = s < 0 ? -e : e - 27;
    b.block({ name: 'Clamping lath', section: '15x27', groups: ['planed'], min: [f0 - 15, y, zr], max: [f0, y + 27, eaves - 5], remark: 'over the folds of the tarpaulin' });
    for (const z of [...front.map((v) => v + LATH / 2), eaves - D / 2]) b.screw({ pos: [f0 - 15, y + 13.5, z], dir: [1, 0, 0], through: 15, receive: D, insertion: 27, type: 'deckScrew', label: 'clamping lath–front lath (through the tarpaulin)' });
  }
  b.end();

  const low = S - 80, yo = e + 1.5, rise = ridge - eaves, l = Math.hypot(e, rise);
  const sheet = (name, poly, n) => b.cladding({ name, poly, n, as: Math.abs(n[0]) ? [0, 1, 0] : [1, 0, 0], kg: 0, colour: '#5f7f95', seeThrough: 0.45, mesh: true, t: 1 });
  const strap = { colour: '#d9822b', mesh: true, kg: 0, t: 2 };
  // straps over the roof laths, from the first to the last, at most ± 1.3 m apart
  const nS = Math.ceil((laths[laths.length - 1] - laths[0]) / 1300) + 1, over = [...new Set(Array.from({ length: nS }, (_, i) => laths[Math.round((i * (laths.length - 1)) / (nS - 1))] + LATH / 2))];
  for (const s of [-1, 1]) {
    const n = [0, (s * rise) / l, e / l], roof = (xa, xb, dz) => [[xa, 0, ridge + dz], [xb, 0, ridge + dz], [xb, s * e, eaves + dz], [xa, s * e, eaves + dz]];
    sheet('Tarpaulin, roof', roof(f0, end, 1), n);
    sheet('Tarpaulin, side', [[f0, s * yo, low], [end, s * yo, low], [end, s * yo, eaves], [f0, s * yo, eaves]], [0, s, 0]);
    for (const x of over) {
      b.cladding({ name: 'Ratchet strap', poly: roof(x - 17, x + 17, 3), n, as: [0, e / l, (-s * rise) / l], ...strap });
      b.cladding({ name: 'Ratchet strap', poly: [[x - 17, s * (yo + 2), -20], [x + 17, s * (yo + 2), -20], [x + 17, s * (yo + 2), eaves + 3], [x - 17, s * (yo + 2), eaves + 3]], n: [0, s, 0], as: [0, 0, 1], ...strap });
    }
  }
  sheet('Tarpaulin, front', [[f0 - 1.5, -e, low], [f0 - 1.5, e, low], [f0 - 1.5, e, eaves], [f0 - 1.5, 0, ridge], [f0 - 1.5, -e, eaves]], [-1, 0, 0]);
  // two thin straps crossed under the roof laths, round the corner posts: they keep the open back square
  for (const s of [-1, 1]) {
    const A = [x0 + FRONT + 10, s * (Y - D)], B = [x1 - D - 10, -s * (Y - D)], L = Math.hypot(B[0] - A[0], B[1] - A[1]), nx = (-(B[1] - A[1]) / L) * 12, ny = ((B[0] - A[0]) / L) * 12, z = H - (s < 0 ? 4 : 8);
    const pt = (o, m) => [o[0] + m * nx, o[1] + m * ny, z];
    b.cladding({ name: 'Cross strap', poly: [pt(A, -1), pt(B, -1), pt(B, 1), pt(A, 1)], n: [0, 0, 1], as: [(B[0] - A[0]) / L, (B[1] - A[1]) / L, 0], ...strap, colour: '#3f6f9f' });
  }
  const need = [(2 * l + 2 * (eaves - low)) / 1000, (end - f0 + 2 * (ridge - low)) / 1000].sort((a, d) => a - d);
  const size = TARPS.find((m) => m[0] >= need[0] && m[1] >= need[1]) ?? TARPS[TARPS.length - 1], m2 = size[0] * size[1];
  b.article(tarp.id, m2, `one sheet of ${size[0]} × ${size[1]} m with eyelets (needed ${need[0].toFixed(1)} × ${need[1].toFixed(1)} m), folded round the front corners like a parcel`);
  b.article('trailerStrap', over.length, 'over the tarpaulin, hooked to the lashing points of the trailer');
  b.article('hiveStrap', 2, 'crossed under the roof laths, round the corner posts');
  b.article('tarpCord', 1, 'through the eyelets, round the box and over the back');
  Object.assign(k, { straps: over.length, tarpKg: m2 * tarp.kg, roofArea: (2 * e * (end - f0)) / 1e6, frontArea: (2 * e * (ridge - S)) / 1e6 });
}

function checks(k) {
  const { b, q, side, v, Y, step, stepF, spanSide, spanRoof, eavesLoad, middleLoad } = k, at = `wind at ${v} km/h`;
  const lath = (name, L, t, w, line) => b.bending({ name: `${name} (${at})`, L, t, w, P: (line * L) / 2, grade: 'C14', serviceClass: 2, limit: 100 });
  lath('Roof lath', spanRoof, ROOF, LATH, side * 1e-6 * step);
  lath('Post', spanSide, D, D, side * 1e-6 * step);
  lath('Eaves lath', step, D, LATH, eavesLoad);
  lath('Middle lath', step, ROOF, LATH, middleLoad);
  lath('Front lath', spanRoof, D, LATH, q * 1e-6 * stepF);
  // the wind pushes the front corner post backwards and pulls it sideways: together, 0.7 on the weaker one (EN 1995-1-1, 6.1.6)
  lath('Front corner post', spanSide, FRONT, D, q * 1e-6 * Y + side * 1e-6 * (step / 2) * WEAK);
}

function texts(k) {
  const { b, p, q, x0, Y, X, H, ridge, inner, tarpKg, straps, roofArea, frontArea, v } = k;
  const wood = b.parts.reduce((m, d) => m + d.t * d.w * d.length * 480e-9, 0), kg = wood + tarpKg + 0.7 * straps + 2.5;       // bolts, cross straps, cord
  const round5 = (n) => 5 * Math.round(n / 5);
  b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
  b.size('front', [x0, 0, 0], [x0, 0, p.side], 'v', 'left', 0);
  b.size('front', [x0, 0, 0], [x0, 0, ridge], 'v', 'left', 1);
  b.size('front', [x0, 0, 0], [inner[0], 0, 0], 'h', 'lower', 1);
  b.size('side', [0, -Y, 0], [0, Y, 0], 'h', 'lower', 0);
  b.size('side', [0, -Y, 0], [0, -Y, H], 'v', 'left', 0);
  b.size('side', [0, Y, 0], [0, Y, ridge], 'v', 'right', 0);
  b.infoLine('Weight of the cover', `± ${Math.round(kg)} kg (timber ${Math.round(wood)} kg, tarpaulin ${Math.round(tarpKg)} kg)`);
  b.infoLine('Clear between the posts', `${Math.round(2 * (Y - D))} mm`);
  b.infoLine('Space for the load', `± ${((2 * X * 2 * Y * p.height) / 1e9).toFixed(1)} m³`);
  b.infoLine('Height above the road', `± ${10 * Math.round((ridge + 550) / 10)} mm with the floor at 550 mm`);
  b.infoLine(`Wind at ${v} km/h (with ${Math.round(HEADWIND * 3.6)} km/h headwind)`, `lifts the roof with ± ${round5((SUCTION * q * roofArea) / 9.81)} kg, pushes the front with ± ${round5((q * frontArea) / 9.81)} kg`);
  b.message('warning', 'The cover only keeps the rain off. Tie the load itself to the lashing eyes in the floor with its own straps: they have to hold 80% of its weight when you brake and half of it in a bend.', 'trailer.load');
  b.message('warning', 'Never drive without the straps over the cover: the wind lifts it off the trailer. Tighten them again after 50 km and at every stop, and wait when there is a storm warning.', 'trailer.straps');
  b.message('info', `What you may load is the total weight in the registration certificate, minus the empty trailer, minus this cover (± ${Math.round(kg)} kg). Put heavy things low and over the axle, and check the weight on the tow ball.`);
  b.message('info', 'Ask the inspection of the country where the trailer is registered whether a loose cover counts as load. Lights, reflectors and number plate stay visible, and many countries allow only 80 km/h with a trailer.');
  b.step('Measure the box and check the length and width at the floor and at the rim: the frame must drop in without force.');
  b.step('Screw the front panel together flat on the floor and check both diagonals.');
  b.step('Screw the roof panel together flat: laths across first, then the eaves laths and the higher middle lath.');
  b.step('Lay posts, roof laths and braces against each other, clamp them and drill the holes Ø9 through both at once. Number the joints.');
  b.step('Stand the front panel in the box. Bolt the loose posts to the roof panel, lift it in with two people and bolt it to the front panel, wing nuts on the inside.');
  b.step('Bolt the two side braces on the outside of the posts. Pull the two thin straps crosswise round the corner posts until the back is square.');
  b.step('Round or tape every edge that touches the tarpaulin, lay it on, and fold the front corners backwards so the wind closes them.');
  b.step('Pull the tarpaulin tight in this order, with two people: screw it down under the two clamping laths at the front, pull it to the back and down over the tailgate, then pull both long sides down at the same time. Fold the surplus inwards below the edge of the box.');
  b.step('Pull the elastic cord through the eyelets round the box and hook it every 500 mm: it takes up the slack while you drive.');
  b.step(`Lay the ${straps} ratchet straps over the roof laths, with a piece of old carpet on the corners, hook them to the trailer and tighten.`);
}
