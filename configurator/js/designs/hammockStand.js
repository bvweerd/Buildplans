// Hammock stand: a double base beam on two cross feet, leaning posts and struts between the beam planks, all bolted. The height
// of the hooks follows from the angle of the ropes, because the pull on the posts does too.
import { clip, norm, rad } from '../core/geo.js';
import { leverGeometry, leverInfo, leverParameters, leverStep, leverWheels } from '../blocks/leverWheel.js';
import { balance } from '../blocks/moving.js';
import { finishParameter, fixMatParameter, number } from '../blocks/parameters.js';

const PW = 95, BT = 45, BH = 145, Z0 = PW, LEAN = 12, SEAT = 450;
/** Weight of the people (N), with some extra for getting in with a bump. */
const PEOPLE = { one: 1200, two: 2000 };

export default {
  id: 'hammockStand', name: 'Hammock stand', sv: 'Hängmattsställning', category: 'Garden furniture', outside: true,
  description: 'Free-standing stand for a hammock of one or two people: double base beam, leaning posts with struts and two wide cross feet, all with carriage bolts. No trees or anchors needed.',
  parameters: [
    number('span', 'Distance between the hooks', 2600, 3800, 3200, { step: 50, hint: 'length of the hammock with its ropes, minus about 10 %' }),
    { id: 'people', label: 'For', group: 'Load', type: 'choice', defaultValue: 'two', options: [{ value: 'one', label: 'one person (up to 120 kg)' }, { value: 'two', label: 'two people (up to 200 kg together)' }] },
    { id: 'ropeAngle', label: 'Angle of the ropes', group: 'Dimensions', type: 'number', unit: '°', min: 25, max: 35, step: 1, defaultValue: 30, hint: '30° lies best; flatter pulls much harder on the posts' },
    number('footWidth', 'Width of the cross feet', 1000, 1600, 1300, { hint: 'wider = steadier when you get in' }),
    ...leverParameters('Standing on its feet'),
    fixMatParameter('hotDipGalvanised'), finishParameter('woodOil'),
  ],
  groups: () => ['pressureTreated'],
  build(p, b) {
    const W = PEOPLE[p.people], th = rad(p.ropeAngle), zh = Math.round(SEAT + (p.span / 2) * Math.tan(th));
    const T = W / 2 / Math.sin(th), H = T * Math.cos(th), g = shape(p.span, zh);
    const across = T * Math.cos(th + rad(LEAN)), top = Math.hypot(g.hook[0] - g.joint[0], g.hook[1] - g.joint[1]);
    const Xb = g.foot + 260;
    for (const s of [-1, 1]) side(b, { s, g, W: p.footWidth / 2, foot: g.foot });
    base(b, { Xb, g });
    // pair beside the middle of the base: the far end hardly has to be lifted, and with one end on the ground it cannot tip over
    const m = balance(b), lever = p.wheels === 'lever' ? leverGeometry({ along: 0, dir: 1, faces: [[-PW / 2 - BT, -1], [PW / 2 + BT, 1]], pivot: [-60, Z0 + 105], pegZ: Z0 + 40, lift: 80, width: p.footWidth, rope: false }) : null;
    if (p.position !== 'moving' || !lever) hammock(b, p.span / 2 - 5, zh);
    b.article('carabiner', 2, 'between the eye bolts and the rings of the hammock');

    b.bending({ name: 'Post above the strut (pull of the hammock)', L: top, t: PW, w: PW, P: across, kind: 'cantilever' });
    b.bending({ name: 'Base beam (both hooks pulled together)', L: p.span, t: BH, w: BT, n: 2, P: (4 * H * (zh - Z0 - BH / 2)) / p.span });
    b.bending({ name: 'Cross foot (all the weight on one side)', L: p.footWidth / 2 - PW / 2 - BT, t: PW, w: PW, P: W / 2, kind: 'cantilever' });
    b.tilt({ name: `swinging sideways to 20° with ${W / 10} kg`, P: W * Math.tan(rad(20)), armLoad: zh, armWeight: p.footWidth / 2, extraKg: W / 10, advice: 'Choose wider cross feet or flatter ropes.' });
    b.infoLine('Outside dimension (L × W × H)', `${Math.round(2 * Math.max(Xb, g.xMax))} × ${p.footWidth} × ${Math.round(g.zMax)} mm`);
    b.infoLine('Height of the hooks', `${zh} mm: with ropes at ${p.ropeAngle}° the middle of the hammock hangs at ± ${SEAT} mm`);
    b.infoLine('Pull on each hook', `${(T / 1000).toFixed(1)} kN (${Math.round(T / 10)} kg) along the rope, ${(H / 1000).toFixed(1)} kN of it horizontal`);
    if (lever) {
      b.bending({ name: 'Base beam at the pin holes of the lever wheels', L: p.span, t: BH, w: BT, n: 1.6, P: (4 * H * (zh - Z0 - BH / 2)) / p.span });
      leverInfo(b, lever, m, g.foot);
    }
    texts(b, p, { g, zh, Xb, lever });
    if (lever) leverWheels(b, lever, { moving: p.position === 'moving', store: [-600, p.footWidth / 2 + 300] });
  },
};

/** Outline of the right side in x and z: post, strut and the points where they meet. */
function shape(span, zh) {
  const a = rad(LEAN), u = [Math.sin(a), Math.cos(a)], m = [Math.cos(a), -Math.sin(a)], along = (q, k, e = 0) => [q[0] + u[0] * k + m[0] * e, q[1] + u[1] * k + m[1] * e];
  const face = [span / 2 + 34, zh + 8], hook = along(face, 0, PW / 2), len = (hook[1] - Z0) / u[1], foot = hook[0] - len * u[0];
  const top = along(hook, 140), clipZ = (poly) => clip(poly, [0, -1], -Z0);
  const post = clipZ([along(hook, -len - 200, -PW / 2), along(hook, -len - 200, PW / 2), along(top, 0, PW / 2), along(top, -25, -PW / 2)]);
  // strut from the base to the post, 420 mm below the hook; steeper when the stand is short
  const J = along(face, -420), run = Math.min((J[1] - Z0 - BH / 2) / Math.tan(rad(38)), J[0] - 260), beta = Math.atan2(J[1] - Z0 - BH / 2, run);
  const d = [Math.cos(beta), Math.sin(beta)], q = [-d[1], d[0]], P = (k, e) => [J[0] + d[0] * k + q[0] * e, J[1] + d[1] * k + q[1] * e];
  const strut = clip(clipZ([P(-3000, -PW / 2), P(300, -PW / 2), P(300, PW / 2), P(-3000, PW / 2)]), m, m[0] * J[0] + m[1] * J[1]);
  const onPost = (z) => [foot + ((z - Z0) * u[0]) / u[1], z], onStrut = (z) => [J[0] - (J[1] - z) / Math.tan(beta), z];
  return { u, m, face, hook, foot, post, strut, d, beta, joint: along(J, 0, PW / 2), J, onPost, onStrut, zMax: Math.max(...post.map((v) => v[1])), xMax: Math.max(...post.map((v) => v[0])) };
}

function side(b, { s, g, W, foot }) {
  const at = (/** @type {number[]} */ [x, z], y) => [s * x, y, z], dir = (/** @type {number[]} */ [x, z]) => [s * x, 0, z];
  b.begin('Post with strut', 'strut screwed to the post; then both between the base planks');
  const deg = (x) => +((x * 180) / Math.PI).toFixed(1);
  b.part({ name: 'Leaning post', section: '95x95', poly: g.post.map((q) => at(q, -PW / 2)), n: [0, 1, 0], as: norm(dir(g.u)), angleA: LEAN, angleB: 15, remark: `leans outwards ${LEAN}°; foot sawn level, top bevelled so water runs off` });
  b.part({ name: 'Strut', section: '95x95', poly: g.strut.map((q) => at(q, -PW / 2)), n: [0, 1, 0], as: norm(dir(g.d)), angleA: deg(Math.PI / 2 - g.beta), angleB: deg(g.beta) + LEAN, remark: 'foot sawn level, upper end flat against the post' });
  for (const [k, y] of [[-62, -22], [-30, 22], [5, -22]]) {
    const q = [g.J[0] + g.u[0] * k + g.m[0] * PW, g.J[1] + g.u[1] * k + g.m[1] * PW];
    b.screw({ pos: at(q, y), dir: dir([-g.m[0], -g.m[1]]), through: PW, receive: 90, insertion: 45, type: 'structuralScrew6', label: 'post–strut' });
  }
  // eye bolt right through the post, square to it
  b.hardware({ id: 'eyeBolt140', pos: at(g.face, 0), n: dir([-g.m[0], -g.m[1]]), as: dir(g.u), size: [40, 40, 4], label: 'eye bolt', explanation: 'M12 through the post, large washer and nut on the outside' });
  b.hole({ pos: at(g.face, 0), dir: dir(g.m), d: 13, L: PW, label: 'hole Ø13 for the eye bolt' });
  b.end();
  b.block({ name: 'Cross foot', section: '95x95', min: [s * foot - PW / 2, -W, 0], max: [s * foot + PW / 2, W, PW], chamfer: { direction: [0, 0, 1], size: 45 }, remark: 'upper corners bevelled 45°' });
}

/** The hammock (display only): ropes to 0.6 of the half span, then the cloth. */
function hammock(b, X, zh) {
  const low = (zh - SEAT) / 2, z = (f) => (f > 0.6 ? zh - (1 - f) * 2 * low : zh - 0.8 * low - 1.2 * low * (1 - (f / 0.6) ** 2) * 0.5 - 0.35 * low * (1 - f / 0.6));
  const f = [1, 0.8, 0.6, 0.4, 0.2, 0, -0.2, -0.4, -0.6, -0.8, -1];
  for (const y of [-1, -0.5, 0, 0.5, 1]) b.chain(f.map((k) => [k * X, y * 330 * Math.sqrt(1 - Math.abs(k)), z(Math.abs(k)) + (y * y) * 110 * (1 - Math.abs(k))]));
}

/** Two planks on either side of posts and struts, on the cross feet; the screws stand outside the bolts of the sloping post. */
function base(b, { Xb, g }) {
  for (const y of [-PW / 2 - BT, PW / 2]) {
    b.block({ name: 'Base plank', section: '45x145', min: [-Xb, y, Z0], max: [Xb, y + BT, Z0 + BH], chamfer: { direction: [0, 0, 1], size: 60 }, remark: 'upper corners bevelled 45°' });
    for (const s of [-1, 1]) for (const dx of [-34, -3]) b.screw({ pos: [s * (g.foot + dx), y + BT / 2, Z0 + BH], dir: [0, 0, -1], through: BH, receive: PW, insertion: 55, type: 'structuralScrew8', label: 'base plank–cross foot (countersunk head)' });
  }
  for (const s of [-1, 1]) for (const [name, f] of [['post', g.onPost], ['strut', g.onStrut]]) for (const z of [Z0 + 43, Z0 + BH - 42]) {
    b.bolt({ pos: [s * f(z)[0], -PW / 2 - BT, z], dir: [0, 1, 0], clamp: PW + 2 * BT, d: 10, label: `base plank–${name}–base plank` });
  }
}

function texts(b, p, { g, zh, Xb, lever }) {
  if (lever) b.message('info', 'Take the hammock off before you put the lever wheels on, and never use it while the stand is on its wheels. Keep fingers and feet away from the cross feet when it comes down, and take the levers off at once.');
  b.message('info', `Hang the hammock with its ropes at about ${p.ropeAngle}°: hang it higher or tighter and the pull grows fast (at 15° twice as much as at 30°). A hammock with spreader bars hangs flatter and tips more easily: choose a Mexican or Brazilian one.`);
  b.message('info', 'Stand it on level, firm ground or paving. Sit down in the middle first; no jumping or standing up in the hammock, and no hard surface or sharp objects under it. Tighten the bolts again after a few weeks: timber shrinks.');
  b.message('warning', 'Safety: check the eye bolts, carabiners and ropes every spring. For children: only with an adult nearby, because a hammock can turn over.');
  b.size('front', [-g.xMax, 0, 0], [g.xMax, 0, 0], 'h', 'lower', 1);
  b.size('front', [-Xb, 0, 0], [Xb, 0, 0], 'h', 'lower', 0);
  b.size('front', [-p.span / 2, 0, zh], [p.span / 2, 0, zh], 'h', 'upper', 0);
  b.size('front', [-g.xMax, 0, 0], [-g.xMax, 0, zh], 'v', 'left', 0);
  b.size('front', [g.foot, 0, 0], [g.onStrut(Z0 + BH / 2)[0], 0, 0], 'h', 'lower', 2);
  b.size('side', [0, -p.footWidth / 2, 0], [0, p.footWidth / 2, 0], 'h', 'lower', 0);
  b.step(`Saw the posts (foot ${LEAN}° off square) and the struts (both ends from the drawing). Cut one, check it on the floor and use it as a template.`);
  b.step('Screw each strut to its post from the outside, drill Ø13 for the eye bolt square through the post and fit it with a large washer.');
  b.step('Lay one base plank flat, lay both posts with their struts on it at the drawn places and the second plank on top; drill Ø11 through all three and fit the carriage bolts.');
  b.step('Turn the frame upright with two people, set it on the cross feet and screw the planks from above to the feet with 8 mm screws.');
  if (lever) {
    b.step('Drill two holes Ø20 square through each base plank at the drawn places, clear of the bolts, and press plugs into both sides.');
    leverStep(b, lever);
    b.step('To move the stand: put the two lower pins through the planks first, they are the stops. Hang a lever on each side with its pin, the handles leaning to the left, and secure the pins with their linch pins. Pull the handles up and to the right until the levers rest against the stops. Lift the right-hand end a little by its post and pull.');
  }
  b.step('Hang the hammock with the carabiners and load it carefully with the full weight before you trust it.');
}
