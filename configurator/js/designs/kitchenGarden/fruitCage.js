// Fruit and brassica cage: posts on footings with a flat top plate, cross beams and knee braces, net on walls and roof, and a
// door. Wind on the net is carried by the posts; the roof net comes off before the snow.
import { knee } from '../../blocks/brace.js';
import { greenhouseDoor } from '../../blocks/door.js';
import { WOOD_OUTSIDE, finishParameter, fixMatParameter, number, speciesParameter, windParameter, WIND_QP } from '../../blocks/parameters.js';
import { bendingStrength, elasticity } from '../../core/strength.js';

const P = 95, SHOE = 50, T = 45, BH = 95, DOOR = 900, KNEE = 450;   // post, post foot above the ground, beam 45 × 95, door leaf
// force on a net wall = cf × qp × area: share of the net that is thread (± 0.2 and 0.5) × 1.3, windward and leeward wall together × 1.8
const NETS = {
  birds: { article: 'gardenNet', cf: 0.45, seeThrough: 0.16, colour: '#3f5a45', label: 'berry net, mesh 8 mm (birds; bees get in)' },
  insects: { article: 'insectNet', cf: 1.15, seeThrough: 0.32, colour: '#eef1ee', label: 'fine cabbage net (cabbage white, cabbage fly)' },
};

export default {
  id: 'fruitCage', name: 'Fruit and brassica cage', sv: 'Bärbur med nät', category: 'Garden & patio', outside: true,
  description: 'Walk-in cage with net on all sides for berries, strawberries or cabbage. Timber frame on footings with a door; the roof net comes off for the winter.',
  parameters: [
    number('length', 'Length', 2000, 8000, 4000, { step: 50 }), number('width', 'Width (side with the door)', 2000, 6000, 3000, { step: 50 }),
    number('height', 'Clear height', 1950, 2300, 2050),
    { id: 'net', label: 'Net', group: 'Dimensions', type: 'choice', defaultValue: 'birds', options: Object.entries(NETS).map(([value, n]) => ({ value, label: n.label })) },
    windParameter({ sheltered: true }), speciesParameter(WOOD_OUTSIDE), fixMatParameter('hotDipGalvanised'), finishParameter('none'),
  ],
  groups: (p) => WOOD_OUTSIDE[p.material].groups,
  build(p, b) {
    const net = NETS[p.net] ?? NETS.birds, X = p.length / 2, Y = p.width / 2, zB = p.height, zP = zB + BH, zT = zP + T;   // beam underside, post top, plate top
    const grid = (A, max) => { const n = Math.max(1, Math.ceil((2 * A - P) / max)); return Array.from({ length: n + 1 }, (_, i) => -A + P / 2 + (i * (2 * A - P)) / n); };
    const ys = grid(Y, 3300), xs = grid(X, postSpacing(p, net, ys.length, zT)), k = { b, p, net, X, Y, zB, zP, zT, xs, ys, dl: -Y + P };
    posts(k);
    plates(k);
    beams(k);
    walls(k);
    door(k);
    netting(k);
    strength(k);
    b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
    b.size('front', [-X, 0, 0], [-X, 0, zT], 'v', 'left', 0);
    b.size('front', [xs[0], 0, 0], [xs[1], 0, 0], 'h', 'lower', 1);
    b.size('side', [0, -Y, 0], [0, Y, 0], 'h', 'lower', 0);
    b.size('side', [0, Y, 0], [0, Y, zB], 'v', 'right', 0);
    b.infoLine('Outside dimension', `${p.length} × ${p.width} × ${zT} mm`);
    b.infoLine('Bed area inside', `${(((p.length - 2 * P) * (p.width - 2 * P)) / 1e6).toFixed(1)} m²`);
    b.message('info', 'Take the roof net off after the harvest, before the first snow: wet snow stays on the mesh, and 10 cm of it on this roof weighs hundreds of kilos. Hang it on nails or screws that stick out 10 mm, so it comes off without tools.');
    if (p.net === 'insects') b.message('info', 'Cabbage flowers do not need bees, berries do: open the door or a wall while strawberries, raspberries and currants flower. Dig the lower edge of the net 100 mm into the soil against the cabbage fly.');
    else b.message('info', 'Pull the net tight and close every gap: birds get caught in loose net. Look round the cage every day in the season, also for hedgehogs at the bottom edge.');
    b.step('Set out the posts with a cord and check the diagonals. Cast the footings with the post bases to below the frost line.');
    b.step('Cut the posts to length, bolt them in the post bases and hold them upright with laths.');
    b.step('Screw the cross beams between the posts and lay the plates flat on top; joints lie in the middle of a post.');
    b.step('Screw the knee braces in the corners: they keep the cage upright in the wind.');
    b.step('Staple the wall net along the plate, pull it down tight and staple it on the posts.');
    b.step('Screw the bottom boards over the net on the outside of the posts, with the lower edge against the soil.');
    b.step('Make the door frame, staple net on the inside, and hang it on the corner post.');
    b.step('Lay a row of paving slabs under the door, 15 mm below it, so no hare gets in and the door swings free.');
    b.step('Hang the roof net on the plates and beams.');
  },
};

/** Largest distance between the posts that posts and top plate carry in this wind; a fine net in the open needs more posts. */
function postSpacing(p, net, rows, zT) {
  const q = (net.cf * WIND_QP[p.wind]) / 1000, fmd = bendingStrength({ t: P, w: P, duration: 'instantaneous', serviceClass: 3, outdoor: true });
  const L = zT - T - KNEE;
  const post = (s) => (1.5 * ((q * s * zT) / 2 / rows) * L) / (P ** 3 / 6), plate = (s) => (1.5 * 0.625 * q * (zT / 2) * s * s) / 4 / ((T * P * P) / 6);
  // the head of the post moves at most 1/100 of its length
  const moves = (s) => (((q * s * zT) / 2 / rows) * L ** 3) / (3 * elasticity({ t: P, w: P, outdoor: true }) * (P ** 4 / 12));
  return [2300, 2000, 1700, 1450, 1200, 1000].find((s) => moves(s) <= L / 100 && post(s) <= fmd && plate(s) <= fmd) ?? 850;
}

function posts({ b, xs, ys, zP, dl, X }) {
  const post = (x, y, remark) => {
    b.block({ name: 'Post', section: '95x95', min: [x - P / 2, y - P / 2, SHOE], max: [x + P / 2, y + P / 2, zP], ...(remark ? { remark } : {}) });
    b.hardware({ id: 'postShoe96', pos: [x, y, SHOE], n: [0, 0, -1], as: [1, 0, 0], size: [95, 95, 6], colour: '#555', label: 'post base', explanation: 'with the anchor rod in the wet concrete footing, post 50 mm above ground' });
    b.article('concreteFooting', 1, 'one per post, to below the frost line');
  };
  for (const x of xs) for (const y of ys) post(x, y);
  // lock post of the door, under the first cross beam
  const yl = dl + 1 + DOOR + 3;
  b.block({ name: 'Lock post', section: '95x95', min: [-X, yl, SHOE], max: [-X + P, yl + P, zP - BH], remark: 'under the cross beam, takes the latch of the door' });
  b.hardware({ id: 'postShoe96', pos: [-X + P / 2, yl + P / 2, SHOE], n: [0, 0, -1], as: [1, 0, 0], size: [95, 95, 6], colour: '#555', label: 'post base', explanation: 'with the anchor rod in the wet concrete footing, post 50 mm above ground' });
  b.article('concreteFooting', 1, 'one per post, to below the frost line');
}

/** Flat plates 45 × 95 over every row of posts, in lengths with joints over a post. */
function plates({ b, xs, ys, X, zP, zT }) {
  for (const y of ys) {
    let from = 0;
    while (from < xs.length - 1) {
      let to = from + 1;
      const x0 = from ? xs[from] : -X, end = (i) => (i === xs.length - 1 ? X : xs[i]);
      while (to < xs.length - 1 && end(to + 1) - x0 <= 5300) to++;
      b.block({ name: 'Top plate', section: '45x95', min: [x0, y - P / 2, zP], max: [end(to), y + P / 2, zT], remark: 'flat on the posts, joints over a post' });
      for (let i = from; i <= to; i++) {
        const joint = i > 0 && i < xs.length - 1 && (i === from || i === to), dx = !joint ? 0 : i === from ? 25 : -25;
        for (const dy of [-22, 22]) b.screw({ pos: [xs[i] + dx, y + dy, zT], dir: [0, 0, -1], through: T, receive: 300, insertion: 75, type: 'structuralScrew6', label: 'top plate–post' });
      }
      from = to;
    }
  }
}

/** Cross beams between the posts, and the knee braces in both directions. */
function beams({ b, xs, ys, zB, zP, X }) {
  const last = xs.length - 1, screwT = { receive: 200, insertion: 45, type: 'structuralScrew5' };
  for (const [i, x] of xs.entries()) for (let j = 0; j + 1 < ys.length; j++) {
    const y0 = ys[j] + P / 2, y1 = ys[j + 1] - P / 2, xb = i === 0 ? -X : i === last ? X - T : x - T / 2;   // the end walls flush with the posts
    b.block({ name: 'Cross beam', section: '45x95', min: [xb, y0, zB], max: [xb + T, y1, zP] });
    // screwed at an angle is not needed: long screws through the post before the plate goes on
    for (const [y, d] of [[y0 - P, 1], [y1 + P, -1]]) for (const dz of [25, 70]) b.screw({ pos: [xb + T / 2, y, zB + dz + (d < 0 ? 6 : -6)], dir: [0, d, 0], through: P, receive: 200, insertion: 65, type: 'structuralScrew6', label: 'post–cross beam' });
    if (i === 0 && j === 0) for (const dy of [-20, 20]) b.screw({ pos: [xb + T / 2, y0 + 1 + DOOR + 3 + P / 2 + dy, zP], dir: [0, 0, -1], through: BH, receive: 300, insertion: 65, type: 'structuralScrew6', label: 'cross beam–lock post (from above)' });
    for (const [y, d] of /** @type {[number, number][]} */ ([[y0, 1], [y1, -1]])) {
      if (i === 0 && j === 0 && d > 0) continue;            // the door is there
      knee(b, { name: 'Knee brace', size: '45x95', corner: [xb, y, zB], post: [0, 0, -1], beam: [0, d, 0], r: KNEE, n: [1, 0, 0], fastening: { a: 60, k: 45, post: { ...screwT, label: 'knee brace–post' }, beam: { ...screwT, label: 'knee brace–cross beam' } } });
    }
  }
  // lengthways under the plates; inner rows stay free to walk
  for (const y of [ys[0], ys[ys.length - 1]]) {
    const yk = y < 0 ? y - P / 2 : y + P / 2 - T;
    for (const [i, x] of xs.entries()) for (const d of [-1, 1]) {
      if ((i === 0 && d < 0) || (i === last && d > 0) || (i > 0 && i < last)) continue;
      knee(b, { name: 'Knee brace', size: '45x95', corner: [x + (d * P) / 2, yk, zP], post: [0, 0, -1], beam: [d, 0, 0], r: KNEE, n: [0, 1, 0], fastening: { a: 60, k: 45, post: { ...screwT, label: 'knee brace–post' }, beam: { ...screwT, receive: T, insertion: 38, label: 'knee brace–top plate' } } });
    }
  }
}

/** Bottom boards outside the posts; they clamp the lower edge of the net. */
function walls({ b, xs, ys, X, Y, dl }) {
  const t = 28, h = 120, yl = dl + 1 + DOOR + 3;
  const run = (along, plane, side, from, to, stops) => {
    const V = (a, v, z) => (along === 'x' ? [a, v, z] : [v, a, z]), dir = (d) => (along === 'x' ? [0, d, 0] : [d, 0, 0]);
    // boards of at most 5.3 m with the joint on a post
    const cuts = [from, ...stops.filter((s) => s > from + 60 && s < to - 60), to];
    let a = 0;
    while (a < cuts.length - 1) {
      let c = a + 1;
      while (c < cuts.length - 1 && cuts[c + 1] - cuts[a] <= 5300) c++;
      const v0 = side > 0 ? plane : plane - t;
      b.block({ name: 'Bottom board', section: '28x120', min: V(cuts[a], v0, 10), max: V(cuts[c], v0 + t, 10 + h), remark: 'clamps the net; fill up with soil to its lower edge' });
      for (const s of [...stops, from + P / 2, to - P / 2]) {
        const at = s === cuts[a] ? s + 25 : s === cuts[c] ? s - 25 : s;
        if (at <= cuts[a] || at >= cuts[c] || (s !== from + P / 2 && s !== to - P / 2 && stops.indexOf(s) < 0)) continue;
        for (const z of [72, 112]) b.screw({ pos: V(at, side > 0 ? plane + t : plane - t, z), dir: dir(-side), through: t, receive: P, insertion: 27, type: 'deckScrew', label: 'bottom board–post' });
      }
      a = c;
    }
  };
  const inX = xs.slice(1, -1), inY = ys.slice(1, -1);
  run('x', Y, 1, -X, X, inX); run('x', -Y, -1, -X, X, inX);
  run('y', X, 1, -Y - 28, Y + 28, [...inY]);
  run('y', -X, -1, yl, Y + 28, inY);
}

function door({ b, X, zB, dl, net }) {
  const z0 = 70, z1 = zB - 5;
  greenhouseDoor(b, { name: 'Net door', xOutside: -X, nx: -1, dl, doorTop: DOOR, z0, z1, cladding: { name: 'Net', t: 2, colour: net.colour, seeThrough: net.seeThrough, mesh: true, kgM2: 0.05, wording: 'net', side: 'stapled on the inside of the frame' } });
  // slabs under the door, so no hare gets in and no weeds hold the door
  b.cladding({ name: 'Paving slab', poly: [[-X - 200, dl, 5], [-X + 200, dl, 5], [-X + 200, dl + DOOR + 4, 5], [-X - 200, dl + DOOR + 4, 5]], n: [0, 0, 1], as: [0, 1, 0], t: 50, colour: '#a9aaa6', kg: 0 });
}

/** Net on walls and roof (display and shopping list), staples and nails. */
function netting({ b, p, net, X, Y, zT, zB, dl }) {
  const yl = dl + 1 + DOOR + 3, z0 = 130, o = { t: 2, colour: net.colour, seeThrough: net.seeThrough, mesh: true, kg: 0 };
  const wall = (poly, n, as) => b.cladding({ name: 'Net', poly, n, as, ...o });
  for (const s of [-1, 1]) wall([[-X, s * (Y + 1), z0], [X, s * (Y + 1), z0], [X, s * (Y + 1), zT], [-X, s * (Y + 1), zT]], [0, s, 0], [1, 0, 0]);
  wall([[X + 1, -Y, z0], [X + 1, Y, z0], [X + 1, Y, zT], [X + 1, -Y, zT]], [1, 0, 0], [0, 1, 0]);
  wall([[-X - 1, yl + 5, z0], [-X - 1, Y, z0], [-X - 1, Y, zT], [-X - 1, yl + 5, zT]], [-1, 0, 0], [0, 1, 0]);
  wall([[-X - 1, -Y, zB], [-X - 1, yl + 5, zB], [-X - 1, yl + 5, zT], [-X - 1, -Y, zT]], [-1, 0, 0], [0, 1, 0]);
  b.cladding({ name: 'Roof net', poly: [[-X, -Y, zT + 1], [X, -Y, zT + 1], [X, Y, zT + 1], [-X, Y, zT + 1]], n: [0, 0, 1], as: [1, 0, 0], ...o });
  const m2 = (2 * (p.length + p.width) * (zT + 100) + (p.length + 400) * (p.width + 400)) / 1e6;
  b.article(net.article, Math.ceil(m2 * 1.1), 'walls, roof and door, 10 % for overlaps');
  b.article('meshStaples', Math.ceil(m2 / 60), 'every 100 mm along plates, posts and boards');
  b.article('roofingNail', 1, 'to hang the roof net: every 250 mm, let them stick out 10 mm');
}

function strength({ b, p, net, X, Y, xs, ys, zT }) {
  const q = net.cf * WIND_QP[p.wind], bay = (2 * X - P) / (xs.length - 1) / 1000, bayY = (2 * Y - P) / (ys.length - 1) / 1000, h = zT / 1000;
  // wind on the long side: per frame half the wall height goes to the top, shared by the posts, which bend below the knee brace
  const F = (q * bay * h) / 2 / ys.length, Lp = zT - T - KNEE;
  b.bending({ name: 'Post (wind on the net)', L: Lp, t: P, w: P, n: 1, P: F * 1000, kind: 'cantilever', duration: 'instantaneous', consequence: 'high' });
  b.bending({ name: 'Top plate (wind on the net)', L: bay * 1000, t: P, w: T, n: 1, P: 0.625 * q * 1000 * (h / 2) * bay, duration: 'instantaneous', consequence: 'high' });
  b.bending({ name: 'Cross beam (wet net and leaves, 10 kg/m²)', L: bayY * 1000 - P, t: BH, w: T, n: 1, P: 0.625 * 0.1 * bay * bayY * 1000, duration: 'medium' });
  // moment of the wind over the width of the cage: pull on a footing, without the weight of the timber
  const up = (q * bay * h * h) / 2 / ((2 * Y - P) / 1000);
  b.infoLine('Wind on one frame', `± ${Math.round(q * bay * h * 100)} kg`);
  b.infoLine('Pull on a footing in a storm', `± ${Math.round(up * 100)} kg (a footing of 50 kg and the soil round it hold ± 100 kg)`);
  if (up * 100 > 100) b.message('warning', 'This net catches so much wind that the footings can be pulled up: make them 300 mm wide and 900 mm deep, or take the net off when a storm is coming.');
}
