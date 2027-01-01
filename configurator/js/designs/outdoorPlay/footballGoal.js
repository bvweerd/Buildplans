// Football goal for the garden. A loose goal that tips over kills children, so the frame is bolted to four ground screws and
// everything is worked out for the test loads of EN 16579: above 42 kg 1800 N down and 1100 N forward or back on the crossbar,
// between 10 and 42 kg 1000 N and 700 N.
import { leverGeometry, leverInfo, leverParameters, leverStep, leverWheels } from '../../blocks/leverWheel.js';
import { balance, carryInfo } from '../../blocks/moving.js';
import { finishParameter, fixMatParameter, number } from '../../blocks/parameters.js';
import { clip, rad } from '../../core/geo.js';

const S = 45, R = 70, FOOT = 145, HOLD = 2000, TOP = 345;   // stay and splice; side rail; splice board; what one ground screw holds (N); foot board with lever wheels
/** Clear width and height, square of post and crossbar. */
const SIZE = { small: { W: 1800, H: 1200, P: 70 }, medium: { W: 2400, H: 1600, P: 95 }, large: { W: 3000, H: 2000, P: 95 } };

export default {
  id: 'footballGoal', name: 'Football goal with ground anchors', sv: 'Fotbollsmål med markförankring', category: 'Play', outside: true,
  description: 'Football goal of treated timber with a net, for the garden. Four ground screws keep it from tipping over, and it has no open hooks or gaps for fingers.',
  parameters: [
    { id: 'size', label: 'Size of the goal', group: 'Dimensions', type: 'choice', defaultValue: 'medium', options: [{ value: 'small', label: '1.8 × 1.2 m (children up to about 7 years)' }, { value: 'medium', label: '2.4 × 1.6 m (children up to about 12 years)' }, { value: 'large', label: '3 × 2 m (also for adults)' }] },
    number('depth', 'Depth at the ground', 800, 1500, 1100, { step: 50, hint: 'deeper stands firmer and gives the net more room' }),
    ...leverParameters('Set up for playing', 'lever'),
    fixMatParameter('hotDipGalvanised'), finishParameter('none'),
  ],
  groups: () => ['pressureTreated'],
  build(p, b) {
    const { W, H, P } = SIZE[p.size];
    let D = p.depth;
    const wheels = p.wheels === 'lever', F = frame(b, { W, H, P, D, wheels });
    const need = forces({ ...F, H, P, D });
    if (need.each > HOLD) {
      while (forces({ ...F, H, P, D }).each > HOLD) D += 50;
      b.message('error', `With a depth of ${p.depth} mm every ground screw has to hold ${Math.round(need.each / 10)} kg. Choose at least ${D} mm.`);
    }
    net(b, { W, H, P, D: p.depth });
    const m = balance(b), xo = W / 2 + P + S;
    const g = wheels ? levers(m, { xo, H, P, D: p.depth }) : null;
    const ground = anchors(b, { W, P, D: p.depth });
    const all = { ...F, ...need, W, H, P, D: p.depth, m, g };
    strength(b, all);
    texts(b, all);
    if (g) leverWheels(b, g, { moving: p.position === 'moving', store: [-600, p.depth + 420], ground });
  },
};

/** How high the rear may come above the grass before the weight passes the axle and the goal falls forward. */
const fallsAt = (g, m, D) => g.lift + ((D - R / 2 - g.axle) * (m.at[1] - g.axle)) / (m.at[2] + g.lift);

/**
 * Lever wheels with the pin through foot board and post; the rope pulls the goal rear first. They swing so far past the middle that
 * the axle comes well in front of the posts. The handle ends below the stay, so no finger gets caught between the two.
 */
function levers(m, { xo, H, P, D }) {
  const e = [D - 130 - P / 2, 110 - H], L = Math.hypot(e[0], e[1]), n = [-e[1] / L, e[0] / L];       // square to the stay, up and to the rear
  let g;
  for (let past = 20; past <= 40; past += 5) {
    const a = rad(past), free = n[1] * (H - 70 - 285) - 35 - 35, corner = 93 * (n[0] * Math.cos(a) - n[1] * Math.sin(a));
    const handle = Math.floor(Math.min(900, (free - corner) / (n[0] * Math.sin(a) + n[1] * Math.cos(a))) / 10) * 10;
    g = leverGeometry({ along: 1, dir: 1, faces: [[-xo, -1], [xo, 1]], pivot: [P / 2, 285], past, handle, top: TOP, through: S + P });
    if (fallsAt(g, m, D) >= 350) break;
  }
  return g;
}

/** Two side frames, crossbar and rear bar. Returns the weight and where it lies behind the front. */
function frame(b, { W, H, P, D, wheels }) {
  const X = W / 2, xo = X + P, mid = X + P / 2, round = 'round over all long edges 10 mm';
  for (const s of [-1, 1]) {
    const at = (a, c) => (s > 0 ? [a, c] : [-c, -a]), box = (name, section, [xa, xb], [y0, y1], [z0, z1], extra = {}) => { const [q0, q1] = at(xa, xb); return b.block({ name, section, min: [q0, y0, z0], max: [q1, y1, z1], ...extra }); };
    b.begin('Side frame', 'side rail, post, foot board and stay, bolted; make one left and one right');
    box('Side rail', '70x70', [xo - R, xo], [0, D], [0, R], { remark: round });
    box('Goal post', `${P}x${P}`, [X, xo], [0, P], [R, H], { remark: round });
    box('Foot board', '45x145', [xo, xo + S], [0, FOOT], [0, wheels ? TOP : 300], { chamfer: { direction: [0, 0, 1], size: wheels ? 10 : 25 }, remark: round });
    for (const y of [45, 105]) b.bolt({ pos: [s * (xo - R), y, 41], dir: [s, 0, 0], clamp: R + S, label: 'side rail–foot board' });
    for (const z of wheels ? [140, 215] : [170, 245]) b.bolt({ pos: [s * X, P / 2, z], dir: [s, 0, 0], clamp: P + S, label: 'post–foot board' });
    // stay in the plane of the foot board, one bolt at the post and one at the rail
    const a = [P / 2, H - 70], e = [D - 130, 40], L = Math.hypot(e[0] - a[0], e[1] - a[1]), d = [(e[0] - a[0]) / L, (e[1] - a[1]) / L], m = [-d[1], d[0]];
    const Q = (/** @type {number} */ k, /** @type {number} */ r) => [a[0] + d[0] * k + m[0] * r, a[1] + d[1] * k + m[1] * r];
    let poly = [Q(-60, -R / 2), Q(L + 120, -R / 2), Q(L + 120, R / 2), Q(-60, R / 2)];
    poly = clip(poly, [0, -1], 0); poly = clip(poly, [-1, 0], 0); poly = clip(poly, [0, 1], H);
    const ks = poly.map(([y, z]) => (y - a[0]) * d[0] + (z - a[1]) * d[1]), tilt = +(Math.atan2(d[0], -d[1]) * 180 / Math.PI).toFixed(1);
    b.part({ name: 'Stay', section: '45x70', poly: poly.map(([y, z]) => [s > 0 ? xo : -xo - S, y, z]), n: [1, 0, 0], as: [0, d[0], d[1]], length: Math.max(...ks) - Math.min(...ks), angleB: tilt, remark: `lower end sawn level; ${round}` });
    b.bolt({ pos: [s * X, a[0], a[1]], dir: [s, 0, 0], clamp: P + S, label: 'post–stay' });
    b.bolt({ pos: [s * (xo - R), e[0], e[1]], dir: [s, 0, 0], clamp: R + S, label: 'side rail–stay' });
    b.end();
  }
  b.block({ name: 'Crossbar', section: `${P}x${P}`, min: [-xo, 0, H], max: [xo, P, H + P], remark: round });
  b.block({ name: 'Rear bar', section: '45x70', min: [-xo, D - R, R], max: [xo, D, R + S], remark: round });
  for (const s of [-1, 1]) {
    for (const d of [-15, 15]) {
      b.screw({ pos: [s * mid + d, P / 2 + d * 0.7, H + P], dir: [0, 0, -1], through: P, receive: 400, insertion: P === 70 ? 90 : 105, type: 'structuralScrew8', label: 'crossbar–post (countersunk, with a plug)' });
      b.bolt({ pos: [s * (xo - (d < 0 ? 34 : 53)), D - R / 2 + d, R + S], dir: [0, 0, -1], clamp: R + S, d: 8, label: 'rear bar–side rail' });
    }
    cornerBoard(b, { s, xc: mid, zc: H + P / 2, xo, zo: H + P, P });
  }
  let kg = 0, my = 0;
  for (const q of b.parts) { const m = q.t * q.w * q.length * 600e-9; kg += m; my += m * q.middle[1]; }
  return { kg, yc: my / kg };
}

/** Board at 45° across the corner behind post and crossbar: keeps the goal square. */
function cornerBoard(b, { s, xc, zc, xo, zo, P }) {
  const w = 95, r = 330, h = Math.SQRT1_2, c0 = [xc, zc - r], c1 = [xc - r, zc], L = r / h;
  const Q = (/** @type {number} */ k, /** @type {number} */ q) => [c0[0] - h * k + h * q, c0[1] + h * k + h * q];
  let poly = [Q(-75, -w / 2), Q(L + 75, -w / 2), Q(L + 75, w / 2), Q(-75, w / 2)];
  poly = clip(poly, [1, 0], xo); poly = clip(poly, [0, 1], zo);
  b.part({ name: 'Corner board', section: '45x95', poly: poly.map(([x, z]) => [s * x, P, z]), n: [0, 1, 0], as: [-s * h, 0, h], length: L + 150, remark: 'lies flat against the back of post and crossbar; round over the edges' });
  for (const c of [c0, c1]) for (const k of [-18, 18]) b.screw({ pos: [s * (c[0] + (c === c0 ? k * 0.6 : k)), P + S, c[1] + (c === c0 ? k : k * 0.6)], dir: [0, -1, 0], through: S, receive: P, insertion: 50, type: 'structuralScrew6', label: 'corner board–post and crossbar (from behind)' });
}

/** Test loads for this weight and the pull on one ground screw, with 1.5 safety: forward on the rear pair, back on the front pair. */
function forces({ kg, yc, H, P, D }) {
  const heavy = kg > 42, Fh = heavy ? 1100 : 700, Fv = heavy ? 1800 : 1000, M = 1.5 * Fh * (H + P / 2), G = kg * 9.81;
  const rear = (M - G * yc) / (D - 35), front = (M - G * (D - yc)) / (D - FOOT - 35);
  return { heavy, Fh, Fv, rear, front, each: Math.max(rear, front, 0) / 2 };
}

/** Ground screws with a U of 71 mm in which the side rails lie. */
function anchors(b, { W, P, D }) {
  const made = [];
  for (const s of [-1, 1]) for (const y of [FOOT + 35, D - 35]) {
    const x = s * (W / 2 + P - R / 2);
    made.push(b.hardware({ id: 'groundScrew71', pos: [x, y, 0], n: [0, 0, -1], as: [0, 1, 0], size: [60, 70, 5], colour: '#8a8f94', label: 'ground screw with a U-bracket', explanation: 'turned into firm ground until the U lies at ground level; two coach screws 10 × 50 through each side of the U into the side rail, heads countersunk' }));
    made.push(b.cladding({ name: 'Ground screw', poly: Array.from({ length: 10 }, (_, i) => [x + 28 * Math.cos((i * Math.PI) / 5), y + 28 * Math.sin((i * Math.PI) / 5), -700]), n: [0, 0, 1], as: [1, 0, 0], t: 694, colour: '#8a8f94', seeThrough: 0.5 }));
    b.article('coachScrew50', 4, 'two through each side of the U');
  }
  return made;
}

function net(b, { W, H, P, D }) {
  const X = W / 2 + P / 2, N = { colour: '#d9dcdf', seeThrough: 0.75, mesh: true, t: 2 }, dy = D - R - P, dz = H + P - R - S, l = Math.hypot(dy, dz);
  b.cladding({ name: 'Net', poly: [[-X, P, H + P], [X, P, H + P], [X, D - R, R + S], [-X, D - R, R + S]], n: [0, dz / l, dy / l], as: [1, 0, 0], ...N });
  for (const s of [-1, 1]) b.cladding({ name: 'Net', poly: [[s * X, P, R], [s * X, D - R, R], [s * X, D - R, R + S], [s * X, P, H + P]], n: [1, 0, 0], as: [0, 1, 0], ...N });
  const n = Math.ceil((2 * W + 2 * H + 2 * D) / 250);
  b.article('goalNet', 1, `for a goal of ${(W / 1000).toFixed(1)} × ${(H / 1000).toFixed(1)} m, at the ground ${(D / 1000).toFixed(1)} m deep; mesh at most 100 mm`);
  b.article('netClip', n, 'every 250 mm behind the crossbar and the posts and along the side rails and the rear bar; closed clips, never open hooks');
}

function strength(b, { W, H, P, D, kg, yc, Fh, Fv }) {
  b.bending({ name: `Crossbar (test load of ${Fv / 10} kg, somebody hangs on it)`, L: W + P, t: P, w: P, P: Fv, g: 1, duration: 'instantaneous', consequence: 'high', limit: 100 });
  const hold = (/** @type {number} */ arm, /** @type {number} */ y) => (2 * HOLD * arm) / y / 9.81, h = H + P / 2;
  b.tilt({ name: `crossbar pulled forward with ${Fh} N, held by the rear ground screws`, P: Fh, armLoad: h, armWeight: yc, kg, extraKg: hold(D - 35, yc), advice: 'Make the goal deeper.' });
  b.tilt({ name: `crossbar pushed back with ${Fh} N, held by the front ground screws`, P: Fh, armLoad: h, armWeight: D - yc, kg, extraKg: hold(D - FOOT - 35, D - yc), advice: 'Make the goal deeper.' });
}

function texts(b, { W, H, P, D, kg, Fh, Fv, each, rear, front, m, g }) {
  const w = W + 2 * P + 2 * S, up = (/** @type {number} */ v) => Math.ceil(v / 98.1) * 10;
  b.infoLine('Outside dimension (W × D × H)', `${w} × ${D} × ${H + P} mm`);
  const high = g ? Math.floor(fallsAt(g, m, D) / 10) * 10 : 0;
  if (g) {
    leverInfo(b, g, m, D - R / 2);
    b.infoLine('Falls forward over its wheels', `when the rear comes more than ${high} mm above the grass`);
  } else carryInfo(b, m);
  b.infoLine('Test loads (EN 16579)', `${Fv} N down and ${Fh} N forward or back on the crossbar, for a goal of ± ${Math.round(kg)} kg`);
  b.infoLine('Every ground screw has to hold', `${up(each)} kg (with 1.5 safety)`);
  b.infoLine('Without ground screws', `it would take ${up(Math.max(rear, 0))} kg on the rear bar and ${up(Math.max(front, 0))} kg against the posts: too much for a garden, so there is no version with ballast`);
  b.message('warning', 'Danger to life: a goal that is not anchored tips over when a child hangs on the crossbar, and children have died from this. Fix all four ground screws before anybody plays, also for one afternoon. Nobody may climb on it or hang from it or from the net.');
  b.message('info', `Test it after setting up and every spring: pull the crossbar forward and push it back with two adults. When a ground screw moves, the ground is too loose: use one of 1000 mm or more, or set it in concrete. Loose sand and peat do not hold ${up(each)} kg.`);
  b.message('info', 'Only on grass or soil. Before you dig or turn in the ground screws, check where cables and pipes lie (ledningskollen.se).');
  if (g) b.message('info', 'Two ways to take it off the ground screws. To move it: put the lever wheels on first, then unscrew it, and fix it again straight after moving. To store it: unscrew it with two adults and lay it down on its front straight away. A goal that stands loose is dangerous, also in a shed. Cover or remove the brackets that stay in the grass.');
  else b.message('info', 'When you take it off the ground screws, lay it down on its front straight away. A goal that stands loose is dangerous, also in a shed. Cover or remove the brackets that stay in the grass.');
  if (g) {
    b.message('warning', 'On its wheels nothing holds the goal: a small pull on the crossbar tips it over. Keep children away, let an adult hold it all the time, and never leave it standing on its wheels. Fix it to the ground screws again straight after moving, before anybody plays.');
    b.message('info', 'The levers stick out beside the posts: take them off before anybody plays, press the plugs into the pin holes and store the levers out of reach. Use them only on level ground and only to move this goal.');
    b.message('info', 'The sides of the U-brackets may stand no higher than the side rails (70 mm): the wheels lift the goal 85 mm. Saw off what is longer and round the edge with a file.');
  }
  b.message('info', 'Keep 2 m free beside and behind the goal, with nothing hard to run into. This is a goal for your own garden: a club, school or public place needs a goal that a test institute has approved.');
  const X = W / 2;
  b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0); b.size('front', [-X - P - S, 0, 0], [X + P + S, 0, 0], 'h', 'lower', 1);
  b.size('front', [-X - P, 0, 0], [-X - P, 0, H], 'v', 'left', 0); b.size('front', [-X - P, 0, 0], [-X - P, 0, H + P], 'v', 'left', 1);
  b.size('side', [0, 0, 0], [0, D, 0], 'h', 'lower', 0);
  b.step('Round over all long edges with a router, 10 mm, and sand them: a player who runs into a sharp edge gets hurt.');
  b.step('Make the two side frames flat on the floor, as mirror images: drill post, side rail, foot board and stay together and bolt them with the round heads on the inside of the goal and the nuts countersunk on the outside.');
  if (g) {
    b.step('Drill the pin hole Ø20 square through each foot board and post, in the middle of the post, and press a plug into both sides.');
    leverStep(b, g);
  }
  b.step('Lay the side frames on their front, screw the crossbar on the posts, bolt the rear bar on the side rails and screw the corner boards behind the corners. Check the diagonals.');
  b.step('Stand the goal in place with two people, mark the four ground screws beside the foot boards and at the rear, and lay the goal down again. Turn the screws in until the brackets are level with the grass.');
  b.step('Lower the side rails into the brackets and fix them with coach screws. Then put on the net with closed clips, and test the goal.');
  if (g) {
    b.step('To move it: one adult holds the goal from now on. Put both levers on the outside of the foot boards with the handle leaning forward, and secure each pin with its linch pin. Only then take out the coach screws of the ground screws. Pull one handle up and back until the block rests on the foot board, then the other.');
    b.step('Tie the rope round the middle of the rear bar, lift it and pull the goal rear first: this way the ground pushes the wheels against their stop. Keep the rear low, just clear of the grass: lifted too high, the goal falls forward over its wheels. Push it back over the new ground screws, lower the rear and swing the handles forward again. Screw the rails to the brackets at once, take off the levers and press the plugs in.');
  }
}
