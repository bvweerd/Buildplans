// Ground-mounted rack for solar panels: trestles of treated timber, aluminium rails across them, panels upright and clamped at
// their long sides. Wind decides: everything is about keeping it on the ground.
import { clip } from '../../blocks/basis.js';
import { fits } from '../../blocks/beam.js';
import { besideJoint, lengths } from '../../blocks/house/common.js';
import { number, snowParameter, WIND_QP, windParameter } from '../../blocks/parameters.js';
import { reportPreliminary } from '../../blocks/permit.js';
import { norm, rad } from '../../core/geo.js';
import { ballast, boltsM10, footingSide, GAMMA, snowShape } from '../../core/loads.js';
import { shopGrade } from '../../core/strength.js';

const T = 45, LEG = 95, BASE = 145, Z0 = 100, RAIL = 40;
/** Panel of 440 W: long side, short side, frame, play between two panels, kN/m² with rails. */
const PANEL = { l: 1762, w: 1134, t: 30, gap: 20, g: 0.15 };
/** Net force coefficients of a free-standing pitched face, lifted from below and pressed from above (EN 1991-1-4 table 7.6). */
const CF = [[15, -1.4, 0.7], [20, -1.4, 0.8], [25, -1.6, 1.0], [30, -1.8, 1.2]];
const SITE = { south: { label: 'southern Sweden (Malmö, 55.6°)', lat: 55.6 }, middle: { label: 'central Sweden (Stockholm, 59.3°)', lat: 59.3 }, north: { label: 'northern Sweden (Umeå, 63.8°)', lat: 63.8 } };
const nl = (/** @type {number} */ v, n = 1) => v.toFixed(n);

export default {
  id: 'solarRack', name: 'Solar panel rack (preliminary design)', sv: 'Solpanelställning (preliminär)', category: 'Yard & outdoor living', outside: true,
  description: 'Preliminary design of a rack for solar panels on the ground: trestles of treated timber on ground screws, footings or ballast, calculated for wind that lifts the panels. Not a drawing to submit or build from unchecked: a structural engineer checks foundation and structure, the municipality the permit, an electrician does the installation.',
  parameters: [
    number('columns', 'Panels side by side', 2, 8, 6, { step: 1, unit: '' }),
    { id: 'rows', label: 'Panels above each other', group: 'Dimensions', type: 'choice', defaultValue: '1', options: [{ value: '1', label: '1' }, { value: '2', label: '2' }] },
    { id: 'tilt', label: 'Tilt of the panels', group: 'Dimensions', type: 'number', unit: '°', min: 25, max: 60, step: 5, defaultValue: 40, hint: 'to the south in Sweden 30–50°; steeper sheds snow better and catches more wind' },
    number('clearance', 'Lower edge above the ground', 500, 1000, 700, { step: 50, hint: 'room for the snow that slides off, and for mowing' }),
    { id: 'foundation', label: 'Foundation', group: 'Layout', type: 'choice', defaultValue: 'screws', options: [{ value: 'screws', label: 'ground screws' }, { value: 'footings', label: 'cast concrete footings' }, { value: 'ballast', label: 'concrete slabs as ballast (no digging)' }] },
    { id: 'site', label: 'Place (for the distance between rows)', group: 'Load', type: 'choice', defaultValue: 'middle', options: Object.entries(SITE).map(([value, { label }]) => ({ value, label })) },
    snowParameter(), windParameter(),
  ],
  groups: () => ['pressureTreated'], fixMat: () => 'hotDipGalvanised',
  build(p, b) {
    const k = layout(p);
    k.b = b;
    for (const x of k.xs) trestle(k, x);
    tieRails(k); braces(k); panels(k); foundation(k); checks(k); texts(k);
  },
};

/** Net wind coefficients at a tilt; the table ends at 30°, steeper keeps its last values (assumption). */
function coefficients(tilt) {
  const i = CF.findIndex(([t]) => t >= tilt);
  if (i < 0) return { up: -1.8, down: 1.2 };
  if (i === 0) return { up: CF[0][1], down: CF[0][2] };
  const [t0, u0, d0] = CF[i - 1], [t1, u1, d1] = CF[i], f = (tilt - t0) / (t1 - t0);
  return { up: u0 + f * (u1 - u0), down: d0 + f * (d1 - d0) };
}

/** Forces at the feet of one trestle (design values, kN): biggest pull on one foot, upward and sideways force of the whole. */
function forces({ qp, tilt, area, yF, yR, P }) {
  const { up, down } = coefficients(tilt), a = rad(tilt), S = Math.sin(a), C = Math.cos(a), d = yR - yF;
  let pull = 0;
  const lift = Math.max(0, (GAMMA.q * qp * -up - GAMMA.gFav * PANEL.g * C) * area), press = GAMMA.q * qp * down * area;
  // the resultant lies between a quarter and three quarters of the face
  for (const e of [0.25, 0.5, 0.75]) {
    const [y, z] = P(e), arm = ((y - yF) * C + (z - Z0) * S) / d;
    pull = Math.max(pull, lift * arm, lift * (C - arm), press * (arm - C), -press * arm);
  }
  return { pull, lift: lift * C, slide: Math.max(lift, press) * S };
}

function layout(p) {
  const rows = +p.rows, a = rad(p.tilt), C = Math.cos(a), S = Math.sin(a), Ls = rows * PANEL.l + (rows - 1) * PANEL.gap, W = p.columns * PANEL.w + (p.columns - 1) * PANEL.gap;
  const qp = WIND_QP[p.wind] ?? 0.55, snow = snowShape(p.tilt) * +p.snow, { down } = coefficients(p.tilt);
  const qn = snow * C * C + PANEL.g * C + 0.6 * qp * down;                                // on the face, characteristic
  // aluminium rail 40 × 40: about 0.45 kNm design moment
  const most = Math.min(1500, Math.sqrt((10 * 0.45) / (1.5 * qn * (PANEL.l / 2000))) * 1000);
  const n = Math.max(2, Math.ceil((W - 700) / most) + 1), sx = (W - 700) / (n - 1), xs = Array.from({ length: n }, (_, i) => -W / 2 + 350 + i * sx);
  // sloping beam on legs at 0.2 and 0.8 of the face
  const s1 = 0.2 * Ls, s2 = 0.8 * Ls, L = s2 - s1, hB = [145, 195].find((h) => fits(h, T, L, qn * 1e-3 * sx, 1.5, { grade: shopGrade(h, T, true) })) ?? 195;
  const Q = (s, h) => [s * C - h * S, p.clearance + s * S + h * C], mid = -RAIL - hB / 2;
  const [yF, zF] = Q(s1, mid), [yR, zR] = Q(s2, mid);
  const F = forces({ qp, tilt: p.tilt, area: (sx * Ls) / 1e6, yF, yR, P: (e) => Q(e * Ls, 0) });
  return { b: null, p, rows, C, S, Ls, W, qp, snow, qn, xs, sx, s1, s2, L, hB, Q, yF, zF, yR, zR, F, down: (qn * C * sx * Ls) / 1e6 * 0.75, zTop: Q(Ls, PANEL.t)[1] };
}

/** One trestle: base beam, sloping beam and diagonal in one plane, double legs bolted on both sides. */
function trestle(k, x) {
  const { b, C, S, Ls, Q, hB, yF, zF, yR, zR } = k, z1 = Z0 + BASE, P = ([y, z]) => [x - T / 2, y, z], TR = { groups: ['pressureTreated'] };
  b.begin('Trestle', 'base beam, sloping beam and diagonal between double legs; carriage bolts M10');
  b.block({ name: 'Base beam', section: `45x${BASE}`, ...TR, min: [x - T / 2, yF - 270, Z0], max: [x + T / 2, yR + 220, z1], remark: 'on a strip of felt, free of standing water' });
  const [sa, se] = [250, Ls - 250];
  b.part({ name: 'Sloping beam', section: `45x${hB}`, ...TR, poly: [Q(sa, -RAIL - hB), Q(se, -RAIL - hB), Q(se, -RAIL), Q(sa, -RAIL)].map(P), n: [1, 0, 0], as: [0, C, S], length: se - sa, remark: 'carries the rails' });
  // legs: top cut parallel to the panels, just below the rails
  const [ny, nz] = [-S, C], lim = ny * Q(0, -RAIL - 8)[0] + nz * Q(0, -RAIL - 8)[1];
  for (const [y, name] of /** @type {[number, string][]} */ ([[yF, 'Front leg'], [yR, 'Rear leg']])) {
    const poly = clip([[y - LEG / 2, Z0 + 5], [y + LEG / 2, Z0 + 5], [y + LEG / 2, 9999], [y - LEG / 2, 9999]], [ny, nz], lim), top = Math.max(...poly.map((q) => q[1]));
    for (const x0 of [x - 1.5 * T, x + T / 2]) b.part({ name, section: `45x${LEG}`, ...TR, poly: poly.map(([u, z]) => [x0, u, z]), n: [1, 0, 0], as: [0, 0, 1], length: top - Z0 - 5, angleA: k.p.tilt, remark: 'one on each side; top cut parallel to the panels' });
  }
  // diagonal from the foot of the front leg to the head of the rear leg, clear of both beams
  const end = 78, under = (y, z) => ny * y + nz * z - (ny * Q(0, -RAIL - hB)[0] + nz * Q(0, -RAIL - hB)[1]);
  let za = z1 + 60, ze = zR - 60, u = [0, 0];
  for (let q = 0; q < 400; q++) {
    u = norm([yR - yF, ze - za, 0]);
    const low = za - end * u[1] - (LEG / 2) * u[0], high = Math.max(...[-1, 1].map((s) => under(yR + end * u[0] - s * (LEG / 2) * u[1], ze + end * u[1] + s * (LEG / 2) * u[0])));
    if (low >= z1 + 4 && high <= -4) break;
    if (low < z1 + 4) za += 2; if (high > -4) ze -= 2;
  }
  const corner = (y, z, l, s) => P([y + l * u[0] - s * (LEG / 2) * u[1], z + l * u[1] + s * (LEG / 2) * u[0]]);
  b.part({ name: 'Diagonal', section: `45x${LEG}`, ...TR, poly: [corner(yF, za, -end, -1), corner(yR, ze, end, -1), corner(yR, ze, end, 1), corner(yF, za, -end, 1)], n: [1, 0, 0], as: [0, u[0], u[1]], length: Math.hypot(yR - yF, ze - za) + 2 * end, remark: 'between the legs' });
  const bolt = (y, z) => b.bolt({ pos: [x - 1.5 * T, y, z], dir: [1, 0, 0], clamp: 3 * T, d: 10, label: 'trestle joint (carriage bolt)' });
  for (const [y, z] of [[yF, zF], [yR, zR]]) for (const d of [-1, 1]) bolt(y + d * 12, z + d * 30);
  for (const y of [yF, yR]) for (const d of [-1, 1]) bolt(y + d * 14, Z0 + BASE / 2 + 2 + d * 26);
  bolt(yF, za); bolt(yR, ze);
  b.end();
}

/** Rails over the ends of the base beams: keep the trestles at their distance and hold them together against sliding. */
function tieRails(k) {
  const { b, xs, yF, yR } = k, z = Z0 + BASE, a = xs[0] - 60, e = xs[xs.length - 1] + 60;
  for (const y0 of [yF - 230, yR + 65]) for (const run of lengths(a, e, xs, y0 < 0 ? 0 : 1)) {
    b.block({ name: 'Tie rail', section: '45x95', groups: ['pressureTreated'], min: [run[0], y0, z], max: [run[1], y0 + LEG, z + T], remark: 'over the ends of the base beams; joints on a trestle' });
    for (const x of xs) if (x > run[0] - 1 && x < run[1] + 1) for (const d of [25, 70]) b.screw({ pos: [besideJoint(x, run, 11), y0 + d, z + T], dir: [0, 0, -1], through: T, receive: BASE, insertion: 60, type: 'structuralScrew5', label: 'tie rail–base beam' });
  }
}

/** Crossed straps on the rear legs of the outer bays: stand firm along the row. */
function braces(k) {
  const { b, xs, yR, zR } = k, bays = xs.length > 2 ? [[0, 1], [xs.length - 2, xs.length - 1]] : [[0, 1]], y = yR + LEG / 2, za = Z0 + BASE + 40, ze = zR - 60;
  let m = 0;
  for (const [i, j] of bays) for (const s of [-1, 1]) {
    const x0 = xs[i], x1 = xs[j], L = Math.hypot(x1 - x0, ze - za);
    b.hardware({ id: 'bracing', count: 0, pos: [(x0 + x1) / 2, y, (za + ze) / 2], n: [0, 1, 0], as: norm([x1 - x0, 0, s * (ze - za)]), size: [L + 60, 40, 2], label: 'wind bracing strip', explanation: 'crosswise on the rear legs of the outer bays, pulled tight, 10 anchor nails per end' });
    m += L / 1000 + 0.1;
  }
  b.article('bracing', Math.ceil(m / 10), 'crosswise on the rear legs'); b.article('anchorNail', 1, 'for the straps');
}

/** Rails, panels and clamps (bought): drawn, counted in the articles. */
function panels(k) {
  const { b, p, rows, W, Q, C, S, xs } = k, n = [0, -S, C], as = [0, C, S];
  const slab = (name, x0, x1, s0, s1, h, t, colour, extra = {}) => b.cladding({ name, poly: [[x0, ...Q(s0, h)], [x1, ...Q(s0, h)], [x1, ...Q(s1, h)], [x0, ...Q(s1, h)]], n, as, t, colour, kg: 0, ...extra });
  const rails = Array.from({ length: rows }, (_, r) => [0.22, 0.78].map((f) => r * (PANEL.l + PANEL.gap) + f * PANEL.l)).flat();
  for (const s of rails) {
    slab('Mounting rail', -W / 2 - 40, W / 2 + 40, s - RAIL / 2, s + RAIL / 2, -RAIL, RAIL - 1, '#c3c7cb');
    for (const x of xs) { const [y, z] = Q(s, -RAIL - 40); b.hardware({ id: 'solarFoot', pos: [x + T / 2, y, z], n: [1, 0, 0], as: n, size: [70, 40, 5], colour: '#b4b8bc', label: 'L-foot of the mounting rail', explanation: 'two screws 8 × 40 in the side of the sloping beam, hammer-head bolt in the rail' }); }
  }
  for (let r = 0; r < rows; r++) for (let c = 0; c < p.columns; c++) {
    const x0 = -W / 2 + c * (PANEL.w + PANEL.gap), s0 = r * (PANEL.l + PANEL.gap);
    slab('Solar panel (bought)', x0, x0 + PANEL.w, s0, s0 + PANEL.l, 0, PANEL.t, '#14213a', { kg: 21 });
    for (let i = 1; i < 3; i++) slab('Solar panel (bought)', x0 + 12, x0 + PANEL.w - 12, s0 + (i * PANEL.l) / 3 - 1, s0 + (i * PANEL.l) / 3 + 1, PANEL.t, 0.6, '#5a6a86');
  }
  const N = rows * p.columns;
  b.article('solarPanel440', N, `${rows} × ${p.columns} upright`);
  b.article('solarRail', Math.ceil((rails.length * (W + 80)) / 1000), `${rails.length} rails of ${Math.round(W + 80)} mm, spliced beside a trestle`);
  b.article('solarClampEnd', 4 * rows, 'at both ends of every rail'); b.article('solarClampMid', 2 * rows * (p.columns - 1), 'between two panels, on every rail');
  k.kW = (N * 440) / 1000;
}

/** Ground screws, footings or slabs under both ends of every base beam, sized for the wind that lifts. */
function foundation(k) {
  const { b, p, xs, yF, yR, F, sx } = k, kind = p.foundation, foot = [yF - 140, yR + 140], kg = ballast(F.pull);
  const plate = (name, x, y0, y1, w, colour) => b.cladding({ name, poly: [[x - w / 2, y0, 0], [x + w / 2, y0, 0], [x + w / 2, y1, 0], [x - w / 2, y1, 0]], n: [0, 0, 1], as: [0, 1, 0], t: Z0, colour, kg: 0 });
  const how = { screws: 'steel angle on the M16 top of the ground screw, both sides of the base beam', footings: 'base beam to the concrete footing, both sides: expansion bolt M10', ballast: 'base beam to the concrete slab, both sides: expansion bolt M10' }[kind];
  if (kind === 'ballast') {
    // the whole weight also keeps it from sliding (friction 0.4)
    const total = Math.max(2 * kg, ballast(F.lift + F.slide / 0.4)), len = (yR - yF + 660) / 1000, h = [0.2, 0.25, 0.3, 0.4, 0.5].find((t) => total / 2400 / len / t <= Math.min(1, sx / 1000 - 0.1)) ?? 0.5, w = Math.max(0.4, Math.ceil((total / 2400 / len / h) * 20) / 20);
    for (const x of xs) plate('Concrete slab (ballast)', x, yF - 340, yR + 320, w * 1000, '#b9b6ae');
    b.article('concrete', Math.ceil(xs.length * len * h * w * 10) / 10, `${xs.length} slabs of ${nl(len)} × ${nl(w, 2)} × ${nl(h, 2)} m, ${Math.round(total / 10) * 10} kg each`);
    b.infoLine('Ballast', `${Math.round(total / 10) * 10} kg of concrete under every trestle: ${nl(len)} × ${nl(w, 2)} × ${nl(h, 2)} m, let into the ground as far as it is thicker than 100 mm`);
    if (w * 1000 > sx) b.message('warning', 'The ballast slabs touch each other: cast one slab under the whole rack, or choose ground screws.');
  } else for (const x of xs) for (const y of foot) {
    if (kind === 'screws') { plate('Ground screw', x, y - 38, y + 38, 76, '#8d9196'); continue; }
    plate('Concrete footing', x, y - 125, y + 125, 250, '#b9b6ae');
  }
  if (kind === 'screws') { b.article('groundScrew76', 2 * xs.length, 'length and number after a pull-out test on the spot'); b.infoLine('Ground screws', `${2 * xs.length} pieces, each has to hold ${nl(F.pull)} kN of pull (design value)`); }
  if (kind === 'footings') { b.article('concrete', Math.ceil(((2 * xs.length * kg) / 2400) * 10) / 10, `${2 * xs.length} footings of ${kg} kg`); b.infoLine('Footings', `${2 * xs.length} pieces of at least ${kg} kg (${nl(kg / 2400, 2)} m³) against ${nl(F.pull)} kN of pull, to frost-free depth, base at least ${footingSide(k.down)} × ${footingSide(k.down)} mm`); }
  if (kind !== 'screws') b.article('expansionBolt10', 4 * xs.length, 'one in every steel angle, in the concrete');
  for (const x of xs) for (const y of foot) for (const d of [-1, 1]) b.hardware({ id: 'footingAnchor65', pos: [x + (d * T) / 2, y, Z0 + 45], n: [d, 0, 0], as: [0, 0, 1], size: [90, 65, 2.5], label: 'anchor base beam on foundation', explanation: how });
}

function checks(k) {
  const { b, p, L, hB, qn, sx, F, xs, W, zTop, yF, yR, snow, kW } = k, own = { duration: 'medium', consequence: 'high' };
  b.bending({ name: 'Sloping beam (snow, wind and panels)', L, t: hB, w: T, n: 1, P: 0.625 * qn * 1e-3 * sx * L, ...own });
  const holds = 2 * boltsM10(2, 70);
  if (F.pull > holds) b.message('error', `Every leg pulls with ${nl(F.pull)} kN in a storm, its bolts hold ${nl(holds)} kN. Choose one row of panels or a less steep tilt.`, 'strength.failure');
  b.infoLine('Trestles', `${xs.length} pieces, c/c ${Math.round(sx)} mm, sloping beam 45 × ${hB}`);
  b.infoLine('Wind per trestle (design value)', `${nl(F.lift)} kN up, ${nl(F.slide)} kN sideways, ${nl(F.pull)} kN of pull on one foot`);
  b.infoLine('Snow on the panels', `${nl(snow)} kN/m²`);
  b.infoLine('Power', `${nl(kW)} kW peak (${p.columns * k.rows} panels of 440 W)`);
  b.infoLine('Outside dimension (W × D × H)', `${W} × ${Math.round(yR - yF + 490)} × ${Math.round(zTop)} mm`);
}

function texts(k) {
  const { b, p, W, Q, Ls, zTop } = k, { lat } = SITE[p.site];
  // shade: height of the sun at noon on 15 February (declination −12.6°) and 21 December (−23.4°)
  const rise = (zTop - p.clearance) / 1000, far = (dec) => { const e = 90 - lat + dec; return e > 1 ? rise / Math.tan(rad(e)) : 99; };
  reportPreliminary(b);
  b.infoLine('Free distance behind the rack', `${nl(far(-12.6))} m for no shade at noon in mid-February, ${far(-23.4) > 40 ? 'over 40' : nl(far(-23.4))} m on 21 December`);
  b.message('info', 'Permit in Sweden: a rack on the ground is not on the list of installations that need a building permit (PBL chapter 9, read 2026-12-26), but the detailed plan, shore protection, nature protection, defence areas and valuable surroundings can still require one. Always ask the municipality first.', 'permit.info');
  b.message('info', 'Electrics: panels give voltage as soon as light falls on them. Connection, inverter, earthing, lightning protection and the notice to the grid company are work for a registered electrical installer. Bury the cable to the electrician\'s instructions.');
  b.message('info', 'Clamp the panels only in the zones on the long sides that the installation manual of your panel gives, with its torque; move the rails to suit. Check the rails with the span table of the supplier for the snow and wind in the info.');
  if (p.tilt > 30) b.message('info', 'Wind: the table of the standard for free-standing pitched faces (EN 1991-1-4 table 7.6) ends at 30°. For a steeper rack its highest values are kept, which is an assumption: let the structural engineer check it.', 'wind.uplift');
  b.message('info', { screws: 'Ground screws hold only as much as the soil: have a pull-out test done on the spot before you order, and choose longer ones in clay or loose sand. Look up cables and pipes in the ground first (ledningskollen.se).', footings: 'Cast the footings to frost-free depth on drained ground; the weight in the info is the least they need against the wind. Look up cables and pipes in the ground first (ledningskollen.se).', ballast: 'Ballast only on level, firm and drained ground: remove the turf and lay 150 mm of compacted gravel. Frost can lift it: check level and bolts every spring.' }[p.foundation]);
  b.message('info', 'Snow: it slides off and piles up under the lower edge. Keep that strip free, and choose at least 700 mm in the north. Leave nothing under the panels that burns easily; keep grass short.');
  const front = Q(0, 0)[0];
  b.size('front', [-W / 2, front, 0], [W / 2, front, 0], 'h', 'lower', 0);
  b.size('front', [-W / 2, front, 0], [-W / 2, front, zTop], 'v', 'left', 0);
  b.size('side', [0, Q(0, 0)[0], 0], [0, Q(Ls, 0)[0], 0], 'h', 'lower', 0);
  b.size('side', [0, front, 0], [0, front, p.clearance], 'v', 'left', 0);
  b.step({ screws: 'Set out the row facing south, measure the diagonals and turn the ground screws in, their tops level.', footings: 'Set out the row facing south, measure the diagonals, dig to frost-free depth and cast the footings with their tops level.', ballast: 'Set out the row facing south, take off the turf, lay and compact the gravel and cast the slabs level.' }[p.foundation]);
  b.step('Make one trestle flat on the ground: base beam, sloping beam and diagonal between the legs. Drill the bolt holes through all layers at once and use it as the template for the others.');
  b.step('Brush the sawn ends with preservative. Set the outer trestles on the foundation, plumb them, stretch a string and put the others on the line; anchor every base beam on both sides.');
  b.step('Screw the tie rails over the ends of the base beams, two screws per trestle. Nail the crossed straps on the rear legs of the outer bays and pull them tight before the panels go on.');
  b.step('Fix the L-feet and the rails: straight, parallel and in one plane. Lay the panels from one end with two people on a calm day, clamp them with the torque from the manual.');
  b.step('Let the electrician connect, earth and test the installation. Retighten all bolts after the first winter.');
}
