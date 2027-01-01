// Floor loom with four shafts in counterbalance: the simplest tie-up that gives a good shed, and the frame carries the warp tension.
// Two flat side frames joined by cross rails and beams with bolts, so the loom comes apart into flat pieces.
import { axes, cornerCleat } from '../../blocks/basis.js';
import { translated } from '../../blocks/moveTo.js';
import { finishParameter, number } from '../../blocks/parameters.js';
import { roundShape } from '../../blocks/roundShape.js';
import { stand } from '../../blocks/stand.js';

const T = 45, P = 95, H = 1450, WARP = 800;                // thickness of the timber, width of the posts, height; height of the warp
const YF = 500;                                            // outside of the front and rear posts (y = ∓ YF); beams stand outside them
const FLOOR = 170, RAIL = 500;                             // underside of the floor rail and the warp rail
const YS = 22.5, SHAFT = 38, LAMM_Y = 48, LAMM_Z = 398;    // centre of the shafts, distance between two; lamms: centre and underside
const PIVOT = -215, SLEY = 700;                            // beater: y of the pivot, underside of the sley
const CLOTH = { y: -YF + P / 2, z: 675 }, STORE = { y: YF - P / 2, z: 380 }, HINGE = { y: 440, z: 105 };
const TENSION = 12;                                        // N per cm of width: a firm linen warp
const STEEL = '#b9bec3', YARN = '#efe6d2', CORD = '#7d8b99';

export default {
  id: 'loom', name: 'Floor loom with four shafts', sv: 'Vävstol med fyra skaft', category: 'Workshop', outside: false,
  description: 'A full floor loom for wool and linen: four shafts on pulleys, treadles, a hanging beater, and beams with ratchets. Bolted together, so it comes apart into flat pieces. Reed, heddles and pulleys are bought.',
  parameters: [
    { id: 'width', label: 'Weaving width', group: 'Dimensions', type: 'choice', defaultValue: '800', options: [{ value: '600', label: '60 cm (scarves, towels)' }, { value: '800', label: '80 cm (cloth, cushions, throws)' }, { value: '1000', label: '100 cm (blankets, clothes)' }] },
    { id: 'treadles', label: 'Treadles', group: 'Layout', type: 'choice', defaultValue: '6', options: [{ value: '4', label: '4 treadles' }, { value: '6', label: '6 treadles' }], hint: 'six give plain weave and twill without tying up again' },
    { id: 'threads', label: 'Threads per cm', group: 'Layout', type: 'number', min: 3, max: 14, step: 1, defaultValue: 6, hint: 'one heddle per thread: wool blanket 4–5, linen towel 8–12' },
    { id: 'bench', label: 'Weaving bench', group: 'Layout', type: 'tick', defaultValue: true },
    number('seat', 'Height of the bench', 500, 620, 560, { hint: 'your elbows just above the breast beam', isVisible: (p) => p.bench }),
    finishParameter('none'),
  ],
  groups: () => ['structural', 'planed'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const W = Number(p.width), n = Number(p.treadles), xi = W / 2 + 80, xo = xi + 2 * T, k = { W, n, xi, xo };
    for (const s of [-1, 1]) sideFrame(b, k, s);
    beams(b, k);                                             // their pins go in both frames: before the rails join these
    crossRails(b, k);
    beater(b, k);
    shafts(b, k);
    treadles(b, k);
    warp(b, k);
    if (p.bench) bench(b, p.seat, W);
    goods(b, p, k);
    strength(b, k);
    report(b, p, k);
  },
};

/** Posts on the inside, rails and the arm of the beater on the outside, two bolts M8 per crossing. */
function sideFrame(b, { xi, xo }, s) {
  const box = (/** @type {string} */ name, /** @type {number} */ layer, /** @type {number[]} */ y, /** @type {number[]} */ z, extra = {}) => b.block({ name, section: '45x95', min: [Math.min(s * (xi + layer * T), s * (xi + layer * T + T)), y[0], z[0]], max: [Math.max(s * (xi + layer * T), s * (xi + layer * T + T)), y[1], z[1]], ...extra });
  const bolts = (/** @type {string} */ label, /** @type {number[][]} */ at) => { for (const [y, z] of at) b.bolt({ pos: [s * xo, y, z], dir: [-s, 0, 0], clamp: 2 * T, d: 8, label }); };
  b.begin(s < 0 ? 'Left side frame' : 'Right side frame', 'posts on the inside, rails on the outside, bolts M8');
  box('Front post', 0, [-YF, -YF + P], [0, WARP + 15], { chamfer: { direction: [0, 0, 1], size: 12 } });
  box('Rear post', 0, [YF - P, YF], [0, WARP + 15], { chamfer: { direction: [0, 0, 1], size: 12 } });
  box('Castle post', 0, [-P, 0], [0, H]);
  box('Floor rail', 1, [-YF, YF], [FLOOR, FLOOR + P]);
  box('Warp rail', 1, [-YF, YF], [RAIL, RAIL + P], { remark: 'takes the pull of the warp between the front and the rear post' });
  box('Beater arm', 1, [PIVOT - 85, 0], [H - P, H], { chamfer: { direction: [0, -1, -1], size: 30 } });
  for (const [label, z] of /** @type {[string, number][]} */ ([['floor rail–post', FLOOR], ['warp rail–post', RAIL]])) {
    bolts(label, [[-YF + 35, z + 69], [-YF + 70, z + 25], [-70, z + 25], [-30, z + 69], [YF - 35, z + 69], [YF - 70, z + 25]]);
  }
  bolts('beater arm–castle post', [[-62, H - 70], [-35, H - 35]]);
  if (s < 0) {
    box('Lamm post', 0, [96, 96 + P], [FLOOR, RAIL + P], { remark: 'the lamms turn between this post and the castle post' });
    bolts('rails–lamm post', [[120, FLOOR + 40], [165, FLOOR + 72], [120, RAIL + 25], [165, RAIL + 60]]);
  }
  b.end();
}

/** Cross rails and the two fixed beams, bolted flat against the posts: these bolts come out when the loom is taken apart. */
function crossRails(b, { xi, xo }) {
  const rail = (/** @type {string} */ name, /** @type {string} */ section, /** @type {number} */ face, /** @type {number} */ out, /** @type {number[]} */ z, /** @type {number[]} */ zb, extra = {}) => {
    const t = section === '70x70' ? 70 : T;
    b.block({ name, section, min: [-xo, Math.min(face, face + out * t), z[0]], max: [xo, Math.max(face, face + out * t), z[1]], ...extra });
    for (const s of [-1, 1]) for (const zz of zb) b.bolt({ pos: [s * (xi + T / 2), face + out * t, zz], dir: [0, -out, 0], clamp: t + P, d: 8, label: `${name.toLowerCase()}–post` });
  };
  rail('Foot rail', '45x95', -YF, -1, [60, 155], [85, 130], { remark: 'rest your feet on it' });
  rail('Rear rail', '45x145', YF, 1, [15, 160], [50, 125]);
  rail('Castle rail', '45x145', 0, 1, [H - 150, H - 5], [H - 125, H - 52], { remark: 'the pulleys hang under it' });
  const smooth = { remark: 'round the edges to a radius of 10 mm and sand until no thread catches' };
  rail('Breast beam', '70x70', -YF, -1, [WARP - 70, WARP], [WARP - 52, WARP - 22], smooth);
  rail('Back beam', '70x70', YF, 1, [WARP - 70, WARP], [WARP - 52, WARP - 22], smooth);
}

/** Cloth beam and warp beam: square beams with a steel pin in both ends, turning in bushes in the posts; ratchet on the right. */
function beams(b, { xi }) {
  const xe = xi - 5;
  for (const [name, c, pawl] of /** @type {[string, { y: number, z: number }, number[]][]} */ ([['Cloth beam', CLOTH, [-425, 585]], ['Warp beam', STORE, [425, 485]]])) {
    b.newUnit();
    b.begin(name, 'square beam with a steel pin in both ends and a ratchet wheel');
    b.block({ name, section: '70x70', min: [-xe, c.y - 35, c.z - 35], max: [xe, c.y + 35, c.z + 35], loose: true, remark: 'bevel the four edges 8 mm; the ratchet wheel slides over the end' });
    for (const s of [-1, 1]) {
      b.hole({ pos: [s * xe, c.y, c.z], dir: [-s, 0, 0], d: 20, L: 80, label: 'steel pin Ø20, 80 deep' });
      b.hardware({ id: 'beamPin20', pos: [s * xe, c.y, c.z], n: [s, 0, 0], as: [0, 1, 0], size: [20, 20, 4], label: 'steel pin', explanation: `in both ends of the beams, locked with the spring pin` });
    }
    for (const [x, d] of /** @type {[number, number[]][]} */ ([[xe - 62, [0, 1, 0]], [xe - 100, [0, 0, 1]]])) b.hole({ pos: [x, c.y - d[1] * 35, c.z - d[2] * 35], dir: d, d: 28, L: 70, label: 'hole Ø28 for the winding rod' });
    roundShape(b, 'Ratchet wheel', [xe - 34, c.y, c.z], 0, 75, 18, '#d9b06a');
    b.end();
    for (const s of [-1, 1]) {
      b.hole({ pos: [s * xi, c.y, c.z], dir: [s, 0, 0], d: 28, L: T, label: 'bush Ø28' });
      b.hardware({ id: 'bush20', pos: [s * xi, c.y, c.z], n: [-s, 0, 0], as: [0, 1, 0], size: [36, 36, 3], label: 'bush', explanation: 'in the posts, for the pins of the beams' });
    }
    b.hardware({ id: 'loomRatchet', pos: [xi, pawl[0], pawl[1]], n: [-1, 0, 0], as: [0, 1, 0], size: [40, 28, 24], label: 'pawl', explanation: 'pawl on the right post, wheel on the end of the beam' });
  }
}

/** Beater: two swords that hang from the arms, a sley and a cap with the reed in a groove between them. */
function beater(b, { W, xi, xo }) {
  const y0 = PIVOT - 35, x1 = xi + 60;
  b.begin('Beater', 'hangs from the arms; the reed stands in the grooves of sley and cap');
  for (const s of [-1, 1]) {
    b.block({ name: 'Beater sword', section: '34x70', min: [Math.min(s * (xi + 11), s * (xi + T)), y0, SLEY - 20], max: [Math.max(s * (xi + 11), s * (xi + T)), y0 + 70, H - 18] });
    b.bolt({ pos: [s * xo, PIVOT, H - 60], dir: [-s, 0, 0], clamp: T + 34, d: 10, nut: 'nutLock', label: 'beater pivot (washers, lock nut)' });
    for (const z of [SLEY + 18, SLEY + 52]) b.bolt({ pos: [s * (xi + 28), y0 - T, z], dir: [0, 1, 0], clamp: T + 70, d: 8, label: 'sley–sword' });
    b.bolt({ pos: [s * (xi + 28), y0 - T, SLEY + 188], dir: [0, 1, 0], clamp: T + 70, d: 8, label: 'cap–sword (wing nut)', nut: 'nutWing' });
  }
  b.block({ name: 'Sley', section: '45x70', min: [-x1, y0 - T, SLEY], max: [x1, y0, SLEY + 70], remark: 'groove 12 deep in the top for the reed; sand smooth, the shuttle runs over it' });
  b.block({ name: 'Beater cap', section: '45x45', min: [-x1, y0 - T, SLEY + 166], max: [x1, y0, SLEY + 211], remark: 'groove 12 deep in the underside for the reed; round over the top' });
  b.cladding({ name: 'Reed', poly: [[-W / 2, y0 - 27, SLEY + 70], [W / 2, y0 - 27, SLEY + 70], [W / 2, y0 - 27, SLEY + 166], [-W / 2, y0 - 27, SLEY + 166]], n: [0, 1, 0], as: [1, 0, 0], t: 8, colour: STEEL, seeThrough: 0.5, kg: 1 });
  b.end();
}

/** Four shafts of two laths with heddles between them; they hang in pairs from the pulleys. */
function shafts(b, { W }) {
  const x = W / 2 + 30, cord = (/** @type {number[]} */ q, /** @type {number} */ L) => roundShape(b, 'Cord', q, 2, 2, L, CORD);
  const top = WARP + 134, big = H - 150 - 75, small = big - 100;
  for (const i of [0, 1, 2, 3]) {
    const y = YS + (i - 1.5) * SHAFT;
    b.begin('Heddle shaft', 'two laths; the heddles slide on them');
    for (const [name, z] of /** @type {[string, number][]} */ ([['Upper shaft lath', top - 33], ['Lower shaft lath', WARP - 134]])) {
      b.newUnit();                                         // only the heddles join the two laths
      b.block({ name, section: '21x33', min: [-x, y - 10.5, z], max: [x, y + 10.5, z + 33], loose: true, remark: 'round the edges, no splinters; cord holes Ø6 at a quarter from the ends and in the middle' });
    }
    b.cladding({ name: 'Heddles', poly: [[-W / 2, y - 1, WARP - 101], [W / 2, y - 1, WARP - 101], [W / 2, y - 1, WARP + 101], [-W / 2, y - 1, WARP + 101]], n: [0, 1, 0], as: [1, 0, 0], t: 2, colour: '#f3f1ea', mesh: true, seeThrough: 0.25, kg: 0.1 });
    b.end();
    for (const s of [-1, 1]) cord([s * W / 4, y, top], small - top);
    cord([0, y, LAMM_Z + 43], WARP - 134 - LAMM_Z - 43);
  }
  for (const s of [-1, 1]) {
    const q = s * W / 4;
    b.hardware({ id: 'loomPulleys', pos: [q, YS, H - 150], n: [0, 0, -1], as: [1, 0, 0], size: [30, 30, 6], label: 'pulley set', explanation: 'the large pulley on top, two small ones under it, each with two shafts' });
    cord([q, YS, big + 30], 45);
    roundShape(b, 'Pulley', [q - 8, YS, big], 0, SHAFT, 16, '#b98d55');
    for (const d of [-1, 1]) { roundShape(b, 'Pulley', [q - 6, YS + d * SHAFT, small], 0, SHAFT / 2, 12, '#b98d55'); cord([q, YS + d * SHAFT, small + 19], big - small - 19); }
  }
}

/** Lamms on a steel rod on the left, treadles on a rod at the rear. Every treadle is tied to the lamms of the shafts it pulls down. */
function treadles(b, { n, xi }) {
  const xr = -(xi + T / 2), pitch = 62, x0 = -((n - 1) * pitch) / 2, a = Math.atan(0.17), c = Math.cos(a), d = Math.sin(a), len = 800;
  for (const i of [0, 1, 2, 3]) {
    const y = LAMM_Y + (i - 1.5) * 23.5;
    b.newUnit();
    b.block({ name: 'Lamm', section: '21x43', min: [xr - 52, y - 10.5, LAMM_Z], max: [-x0 + 60, y + 10.5, LAMM_Z + 43], loose: true, remark: 'round the end at the rod; cord holes Ø6 above every treadle and in the middle' });
    b.hole({ pos: [xr, y - 10.5, LAMM_Z + 21.5], dir: [0, 1, 0], d: 13, L: 21, label: 'lamm rod Ø12' });
  }
  roundShape(b, 'Lamm rod Ø12', [xr, -40, LAMM_Z + 21.5], 1, 6, 231, STEEL);
  b.hole({ pos: [xr, 96 + P, LAMM_Z + 21.5], dir: [0, -1, 0], d: 12, L: P, label: 'lamm rod Ø12' });
  b.hole({ pos: [xr, 0, LAMM_Z + 21.5], dir: [0, -1, 0], d: 12, L: 40, label: 'lamm rod Ø12, 40 deep' });
  const xc = -x0 + 22.5 + 12;                                // inside of the hinge blocks
  for (const s of [-1, 1]) {
    b.block({ name: 'Treadle block', section: '45x95', min: [Math.min(s * xc, s * (xc + T)), YF - P, 15], max: [Math.max(s * xc, s * (xc + T)), YF, 160], remark: 'against the rear rail; carries the treadle rod' });
    for (const [dx, z] of [[-10, 50], [10, 125]]) b.screw({ pos: [s * (xc + T / 2) + dx, YF + T, z], dir: [0, -1, 0], through: T, receive: P, insertion: 55, type: 'structuralScrew5', label: 'rear rail–treadle block' });
    b.hole({ pos: [s * xc, HINGE.y, HINGE.z], dir: [s, 0, 0], d: 12, L: T, label: 'treadle rod Ø12' });
  }
  roundShape(b, 'Treadle rod Ø12', [-xc - T, HINGE.y, HINGE.z], 0, 6, 2 * (xc + T), STEEL);
  const at = (/** @type {number} */ x, /** @type {number} */ s, /** @type {number} */ h) => [x, HINGE.y - s * c + h * d, HINGE.z + s * d + h * c];
  for (let i = 0; i < n; i++) {
    const x = x0 + i * pitch;
    b.newUnit();
    b.part({ name: 'Treadle', section: '45x45', poly: [at(x - 22.5, -40, -22.5), at(x - 22.5, len - 40, -22.5), at(x - 22.5, len - 40, 22.5), at(x - 22.5, -40, 22.5)], n: [1, 0, 0], as: [0, -c, d], length: len, loose: true, remark: 'round over all edges; cord holes Ø8 under the lamms' });
    b.hole({ pos: [x - 22.5, HINGE.y, HINGE.z], dir: [1, 0, 0], d: 13, L: 45, label: 'treadle rod Ø12' });
    // six treadles pull two shafts each (twill and plain weave); of four treadles each pulls one, and you press two together
    for (const j of n === 4 ? [i] : [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [1, 3]][i]) {
      const y = LAMM_Y + (j - 1.5) * 23.5, zt = HINGE.z + (HINGE.y - y) * 0.17 + 22.5;
      roundShape(b, 'Cord', [x, y, zt], 2, 2, LAMM_Z - zt, CORD);
    }
  }
  b.article('roundBar12', Math.ceil((231 + 2 * (xc + T)) / 100) / 10, 'rods for the lamms and the treadles, sawn to length');
}

/** Warp and cloth on the loom, for orientation. */
function warp(b, { W }) {
  const sheet = (/** @type {string} */ name, /** @type {number[]} */ q, /** @type {number[]} */ r, /** @type {string} */ colour, extra = {}) => {
    const v = [0, r[0] - q[0], r[1] - q[1]], l = Math.hypot(...v), n = [0, -v[2] / l, v[1] / l];
    b.cladding({ name, poly: [[-W / 2, ...q], [W / 2, ...q], [W / 2, ...r], [-W / 2, ...r]], n, as: [1, 0, 0], t: 1, colour, kg: 0, ...extra });
  };
  sheet('Cloth', [-YF - 70, WARP + 1], [-YF + 130, WARP + 1], '#c9684f');
  sheet('Warp', [-YF + 130, WARP + 1], [YF + 70, WARP + 1], YARN, { seeThrough: 0.6 });
  roundShape(b, 'Cloth on the beam', [-W / 2, CLOTH.y, CLOTH.z], 0, 52, W, '#c9684f', { seeThrough: 0.8 });
  roundShape(b, 'Warp on the beam', [-W / 2, STORE.y, STORE.z], 0, 62, W, YARN, { seeThrough: 0.8 });
}

/** Bench of the same timber, its own unit in front of the loom; seat boards fixed from below through corner cleats. */
function bench(b, h, W) {
  const X = Math.min(700, W) / 2, B = translated(b, { o: [0, -YF - 70 - 330, 0] });
  b.newUnit();
  b.begin('Weaving bench', 'frame of 45 × 70 with two seat boards');
  const st = stand(B, { X: X - 30, Y: 140, zTop: h - T, levels: [{ z: 120, name: 'bottom rail', shelf: false }] });
  const A = axes(B, { u: [0, 1, 0], v: [1, 0, 0] });
  const cleats = [-1, 1].map((s) => cornerCleat(A, { u0: 25 - st.yInner, u1: st.yInner - 25, v: s * (st.xInner), side: -s, z: h - T, outside: false }));
  for (const y0 of [-145, 0]) {
    B.block({ name: 'Seat board', section: '45x145', visible: 'upper', min: [-X, y0, h - T], max: [X, y0 + 145, h], remark: 'round over the edges' });
    for (const k of cleats) for (const y of [30, 70]) k.lower(y0 < 0 ? -y : y, { receive: T, label: 'seat board–corner cleat (from below)' });
  }
  b.end();
}

function goods(b, p, { W }) {
  b.article('weavingReed', 1, `dents to suit the yarn, ${W / 10} cm long`);
  b.article('heddles100', Math.ceil((W / 10) * p.threads / 100), 'one heddle per thread, divided over the four shafts');
  b.article('loomCord', 1, 'ties shafts, lamms and treadles; the length can be set per hole');
  b.article('loomApron', 1, 'the warp is tied to them; the lease sticks keep the cross');
  b.article('windingRod', 1, 'sticks in the holes of the beams');
}

/** The warp pulls over its whole width: as strong as half of the load in the middle, and it bends as with 0.625 of it. */
function strength(b, { W, xi }) {
  const N = (W / 10) * TENSION, L = 2 * xi;
  b.bending({ name: 'Breast beam (warp tension)', L: L + T, t: 70, w: 70, P: 0.625 * Math.SQRT2 * N, duration: 'medium' });
  b.bending({ name: 'Warp beam (warp tension)', L: L + T, t: 70, w: 70, P: 0.625 * N, duration: 'medium' });
  b.bending({ name: 'Post above the warp rail (warp tension)', L: WARP - RAIL - P / 2, t: P, w: T - 8, P: N / 2, kind: 'cantilever', duration: 'medium' });
  b.bending({ name: 'Treadle (heavy foot)', L: 700, t: 45, w: 45, P: 300 });
  b.tilt({ name: 'pulling at the beater', P: 200, armLoad: SLEY + 190, armWeight: YF });
}

function report(b, p, { W, xo }) {
  const N = (W / 10) * TENSION;
  b.infoLine('Outside dimension (W × D × H)', `${2 * xo} × ${2 * YF + 140} × ${H} mm${p.bench ? ', with the bench ± 500 mm deeper' : ''}`);
  b.infoLine('Warp tension', `calculated for ${N} N (± ${Math.round(N / 9.81)} kg) over ${W / 10} cm`);
  b.infoLine('Weaving shed', '± 40 mm at the reed: room for a flat shuttle or a boat shuttle');
  b.message('info', 'Look for a used loom first. Floor looms of 100 cm with reeds and heddles are offered for 1500 to 6000 kr (advertisements in Norway, December 2026), often less than the timber and parts of this one. Build it because you want this size, or because you enjoy it. New, a small floor loom costs ± 16 000 kr.');
  b.message('info', 'Meant for wool, linen and cotton up to a firm household cloth. Not for heavy rag rugs: they need twice the tension and a much heavier beater and frame.');
  b.message('info', 'Counterbalance works best when as many shafts go down as stay up: plain weave and 2/2 twill. Patterns with one shaft against three give a smaller shed.');
  b.message('info', 'A tight warp holds a lot of force. Keep your hand on the winding rod before you lift the pawl, let the beam turn slowly, and take the rod out again. Let the warp go slack when you stop for the day.');
  b.size('front', [-xo, 0, 0], [xo, 0, 0], 'h', 'lower', 0);
  b.size('front', [-W / 2, 0, WARP], [W / 2, 0, WARP], 'h', 'upper', 0);
  b.size('side', [0, -YF - 70, 0], [0, YF + 70, 0], 'h', 'lower', 0);
  b.size('side', [0, YF + 70, 0], [0, YF + 70, WARP], 'v', 'left', 0);
  b.size('side', [0, YF + 70, 0], [0, YF + 70, H], 'v', 'left', 1);
  b.step('Choose straight, dry timber without twist. Drill the holes in the left and right posts and rails in pairs, clamped together, so both sides are the same.');
  b.step('Bolt the two side frames together flat on the floor. Drill the holes Ø28 for the beams and press the bushes in.');
  b.step('Fix the steel pins in the ends of the beams, exactly in the centre, with a spring pin across. Drill two holes Ø28 crosswise through each beam for the winding rod. Slide the ratchet wheel over the right end and glue it.');
  b.step('Stand the side frames up, put the two turning beams between them, and bolt the cross rails, breast beam and back beam on. Measure both diagonals before you tighten the bolts.');
  b.step('Slide the treadles and the lamms on their rods. Screw the pawls on: they have to drop into the teeth by their own weight.');
  b.step('Rout or saw the grooves in the sley and the cap, hang the swords from the arms and set the reed in. The beater has to swing freely and hang square to the warp.');
  b.step('Hang the pulleys and shafts so that the eyes of the heddles are level with the breast beam. Tie the lamms horizontal, and the treadles with their front end ± 230 mm above the floor.');
  if (p.treadles === '4') b.step('Tie every treadle to one shaft and press two together, one with each foot: 1+3 and 2+4 give plain weave, 1+2, 2+3, 3+4 and 4+1 twill.');
  else b.step('Tie every treadle to two shafts: 1+2, 2+3, 3+4 and 4+1 give twill, 1+3 and 2+4 plain weave.');
  b.step('Sand everything the yarn touches very smooth and rub it with a little beeswax. Pull a woollen thread over the beams and the sley: it must not catch anywhere.');
}
