// Folding drying rack for indoors: two frames of pine legs with round rods, one frame inside the other, turning on one
// carriage bolt per side with a washer between the legs. A cord near the floor stops it from sliding open; folded it is flat.
import { axes } from '../blocks/basis.js';
import { dowelJoint } from '../blocks/dowel.js';
import { finishParameter, number } from '../blocks/parameters.js';
import { parseSize } from '../core/catalogue.js';
import { volume } from '../core/geo.js';

const ROD = 27, WASHER = 2;
const ZCORD = 0.22;                                         // height of the cord as a share of the height

export default {
  id: 'foldingClothesHorse', name: 'Folding drying rack (indoors)', sv: 'Fällbar torkställning för inomhusbruk', category: 'Bathroom & sauna', outside: false,
  description: 'Folding clothes horse of pine with round rods: two frames on a bolt per side, a cord against sliding open; folds flat.',
  parameters: [
    number('width', 'Length of the rods', 500, 1100, 800, { hint: 'clear length of the inner frame' }),
    number('height', 'Height', 900, 1200, 1050, { hint: 'height of the open rack' }),
    number('spread', 'Footprint depth', 500, 800, 650),
    { id: 'rods', label: 'Rods per side', group: 'Layout', type: 'number', min: 3, max: 4, step: 1, defaultValue: 4 },
    { id: 'leg', label: 'Legs', group: 'Material', type: 'choice', defaultValue: '21x69', options: [{ value: '21x69', label: '21 × 69 mm pine (light)' }, { value: '34x70', label: '34 × 70 mm spruce (sturdy)' }] },
    { id: 'load', label: 'Wet laundry', group: 'Load', type: 'number', unit: 'kg', min: 8, max: 25, step: 1, defaultValue: 15, hint: 'a spun 7 kg wash weighs ± 11 kg' },
    finishParameter('lacquer'),
  ],
  groups: () => ['planed', 'structural', 'dowelRod'],
  fixMat: () => 'stainless_a2',
  build(p, b) {
    const { t, w } = parseSize(p.leg), H = p.height, s = p.spread - w;
    const phi = Math.atan(s / H), wh = w / Math.cos(phi);       // width of a leg measured level
    // inner frame B: legs from x = W/2; outer frame A outside it, with a washer between
    const xB = p.width / 2, xA = xB + t + WASHER;
    const c = { p, b, A: axes(b), t, w, H, s, phi, wh, xB, xA, y: (dir, f) => dir * (-s / 2 + f * s) };
    const top = 0.95, step = p.rods === 4 ? 0.11 : 0.13;
    c.rodAt = [...Array.from({ length: p.rods - 1 }, (_, i) => top - i * step), 0.13];
    frame(c, 'Outer frame', xA, 1);
    frame(c, 'Inner frame', xB, -1);
    joints(c);
    finish(c);
  },
};

/** Two legs leaning the same way, rods between them (round, on a dowel each) and a flat lower rail on two dowels. */
function frame(c, name, x, dir) {
  const { b, t, H, s, phi, wh, y } = c;
  b.begin(name, 'round rods on a dowel with glue at each end, a lower rail on two dowels per end, two legs pressed onto them');
  const length = Math.round(Math.hypot(H, s) + c.w * Math.tan(phi));
  const deep = Math.min(13, t - 6);
  const joint = (z, ym, dz, d, label) => {
    for (const side of [-1, 1]) dowelJoint(b, { at: dz.map((v) => [side * x, ym + v, z]), dir: [side, 0, 0], d, L: 30, into: deep, seam: [[side * x, ym - 10, z], [side * x, ym + 10, z]], label });
  };
  for (const [i, f] of c.rodAt.entries()) {
    const z = f * H, ym = y(dir, f), low = i === c.rodAt.length - 1;
    if (low) {
      b.block({ name: 'Lower rail', section: '21x43', min: [-x, ym - 21.5, z - 10.5], max: [x, ym + 21.5, z + 10.5] });
      joint(z, ym, [-10, 10], 8, 'lower rail–leg');
    } else {
      b.block({ name: `Rod (round rod ø${ROD})`, section: `${ROD}x${ROD}`, groups: ['dowelRod'], min: [-x, ym - ROD / 2, z - ROD / 2], max: [x, ym + ROD / 2, z + ROD / 2] });
      joint(z, ym, [0], 10, 'rod–leg');
    }
  }
  // the legs last: each goes onto all its dowels at once
  for (const side of [-1, 1]) {
    const x0 = side > 0 ? x : -x - t, y0 = y(dir, 0), y1 = y(dir, 1);
    b.part({ name: 'Leg', section: c.p.leg, poly: [[x0, y0 - wh / 2, 0], [x0, y0 + wh / 2, 0], [x0, y1 + wh / 2, H], [x0, y1 - wh / 2, H]], n: [1, 0, 0], as: [0, dir * s, H], length, angleA: Math.round((phi * 180) / Math.PI), angleB: Math.round((phi * 180) / Math.PI), visible: 'front', remark: 'both ends sawn level; round the other edges' });
  }
  b.end();
}

/** Bolts through both legs on each side, and the cord between the legs near the floor. */
function joints(c) {
  const { b, t, H, xB, xA, y } = c, zc = Math.round(ZCORD * H);
  for (const side of [-1, 1]) {
    b.bolt({ pos: [side * (xA + t), 0, H / 2], dir: [-side, 0, 0], clamp: 2 * t + WASHER, d: 8, nut: 'nutLock', label: 'pivot: outer leg–washer–inner leg (lock nut, not too tight)' });
    b.article('pivotWasher', 1, 'between the two legs, on the carriage bolt');
    const ends = /** @type {[number, number][]} */ ([[xA, y(1, ZCORD)], [xB, y(-1, ZCORD)]]);
    for (const [x, ym] of ends) b.hole({ pos: [side * (x + t), ym, zc], dir: [-side, 0, 0], d: 7, L: t, label: 'hole Ø7 for the cord (knot on the outside of the leg)' });
    b.chain(ends.map(([x, ym]) => [side * (x + t / 2), ym, zc]));
  }
  c.cord = Math.abs(y(1, ZCORD) - y(-1, ZCORD));
  b.article('cord6', 1, `two stops of ± ${Math.round(c.cord / 10) + 15} cm each, knots included`);
}

function finish(c) {
  const { p, b, t, w, H, s, xB, xA, rodAt, y } = c, n = p.rods - 1;
  const span = 2 * xA, L = Math.round(Math.hypot(H, s));
  // folded: the rods of the outer frame come to lie on the edges of the inner legs, the nearest one to the pivot first
  const near = Math.min(...rodAt.map((f) => Math.abs(f - 0.5))) * L, angle = Math.asin((w / 2 + ROD / 2) / near);
  const flat = 5 * Math.round((L * Math.sin(angle / 2) + w) / 5);
  const perRod = Math.max(4, (2 * p.load) / (2 * n));      // a wet towel or a pair of jeans: twice the share, at least 4 kg
  b.bending({ name: 'One rod with a wet item', L: span, t: ROD, w: ROD, round: true, P: Math.round(0.625 * perRod * 9.81), duration: 'medium' });
  // each leg stands on the floor with a quarter; the load on the upper rods pushes its own side out, the cord holds it
  const own = b.parts.reduce((m, d) => m + volume(d) * 1e-9 * b.cat.density(d.group), 0);
  const G = (p.load + own) * 9.81, yLoad = rodAt.slice(0, n).reduce((m, f) => m + y(1, f), 0) / n;
  const pull = Math.round((1.5 * (G / 4) * (s / 2 + yLoad)) / (H * (0.5 - ZCORD)));
  b.infoLine('Stop cord', `${Math.round(c.cord)} mm between the legs; carries ± ${pull} N per side (a 6 mm polyester cord breaks above 5000 N)`);
  b.message('info', 'Open it fully until both cords are tight before you hang anything on it, and hang the heavy things low and evenly on both sides. Not for climbing: keep small children away from it when it is loaded.');
  b.size('front', [-xA - t, 0, H], [xA + t, 0, H], 'h', 'upper', 0);
  b.size('front', [-xB, 0, 0], [xB, 0, 0], 'h', 'lower', 0);
  b.size('front', [-xA - t, 0, 0], [-xA - t, 0, H], 'v', 'left', 0);
  b.size('side', [0, -s / 2 - c.wh / 2, 0], [0, s / 2 + c.wh / 2, 0], 'h', 'lower', 0);
  b.infoLine('Open (W × D × H)', `${Math.round(2 * (xA + t))} × ${Math.round(s + c.wh)} × ${H} mm`);
  b.infoLine('Folded', `± ${Math.round(2 * (xA + t))} × ${flat} × ${L} mm`);
  b.infoLine('Hanging length', `${2 * n} rods and 2 lower rails of ${Math.round(p.width / 10) / 100} m: ± ${Math.round((2 * n * 2 * xB) / 100) / 10} m`);
  b.step(`Cut the legs with both ends level (cut-list), round over all edges and drill the holes: dowels at the marked heights, Ø9 for the pivot exactly in the middle and Ø7 for the cord. Drill both legs of a side together, so they match.`);
  b.step('Cut rods and lower rails to length. Drill the dowel holes in the ends exactly in the middle with a jig.');
  b.step('Glue each frame on a flat floor: put glue and dowels in the rods and the lower rail, press one leg onto all of them, then the other; check the diagonals and clamp until dry. Sand smooth: splinters catch in laundry.');
  b.step('Varnish everything at least twice, also the ends and holes: wet laundry hangs on it.');
  b.step('Set the inner frame in the outer one, push the carriage bolts through from outside with a washer between the legs, and tighten the lock nuts so it still folds easily.');
  b.step('Open the rack to the drawn depth and knot the two cords through their holes so that both are tight at the same time.');
}
