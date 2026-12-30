// Upper half of the threshing chamber: two sloping guide panels in the corners and the lid. The slanting guide laths under them
// push the straw a little further along the drum at every turn, towards the outlet.
import { distribution } from '../../../blocks/basis.js';
import { lid } from '../../../blocks/lid.js';
import { slope } from '../../../blocks/slope.js';
import { BOARD, HEAD, LEG, PLY, STUD, YI } from './sizes.js';

const W = 285, BASE = HEAD - W / Math.SQRT2, B45 = 45, TURN = 20, LATH = 33;   // panel: three boards of 95; its foot above the axle
const LEAD = 250 * Math.tan((TURN * Math.PI) / 180);

export function guidePanels(k) {
  const { b, s } = k;
  for (const d of [-1, 1]) {
    // rear: from the feed end to the straw outlet; front: from the feed opening to the straw end
    const [xa, xb] = d < 0 ? [s.feed[1] + STUD, s.XI] : [-s.XI, s.straw[0] - STUD], S = slope(b, { o: [d * YI, s.za + BASE], angle: 45, side: -d });
    const n = S.n, back = n.map((v) => -v);
    b.begin(d < 0 ? 'Front guide panel' : 'Rear guide panel', 'three boards on two triangles; the laths slant towards the straw outlet');
    for (const x of [xa, xb - B45]) {
      b.part({ name: 'Guide triangle', section: '45x145', rip: W / 2, ripCuts: 1, poly: [S.point(x, 0), S.point(x, W), [x, d * YI, s.top]], n: [1, 0, 0], as: S.d, length: W, angleA: 45, angleB: 45 });
      for (const z of [105, 165]) b.screw({ pos: [x + B45 / 2, d * (YI + BOARD), s.za + z], dir: [0, -d, 0], through: BOARD, receive: 50, insertion: 30, type: 'woodScrew', label: 'wall board–guide triangle' });
    }
    for (let i = 0; i < 3; i++) {
      S.along('Guide panel board', '20x95', [xa, xb], [i * 95, (i + 1) * 95], -BOARD);
      for (const x of [xa, xb - B45]) for (const [j, u] of [[38, 76], [28, 67], [19, 57]][i].entries()) S.screw(x + B45 / 2 + (j ? 9 : -9), i * 95 + u, -BOARD, n, { through: BOARD, receive: 50, insertion: 28, type: 'woodScrew', label: 'guide panel board–triangle (from inside)' });
    }
    // laths: the crop goes up the rear panel and down the front one, always towards +x
    const end = Math.min(xb - B45, s.straw[0] + 50) - LEAD - LATH, start = xa + B45 + 20, count = Math.max(1, Math.floor((end - start) / 120) + 1);
    for (let i = 0; i < count; i++) {
      const x0 = start + i * 120, [sa, sb] = [18, 268], at = (/** @type {number} */ f) => x0 + LATH / 2 + LEAD * (d > 0 ? f : 1 - f), h = -BOARD - 21;
      const [p, q] = [S.point(at(0), sa, h), S.point(at(1), sb, h)], u = q.map((v, j) => (v - p[j]) / Math.hypot(...q.map((w, m) => w - p[m])));
      const side = [u[1] * n[2] - u[2] * n[1], u[2] * n[0] - u[0] * n[2], u[0] * n[1] - u[1] * n[0]], move = (r, m) => r.map((v, j) => v + side[j] * m);
      b.part({ name: 'Guide lath', section: '21x33', poly: [move(p, -LATH / 2), move(q, -LATH / 2), move(q, LATH / 2), move(p, LATH / 2)], n, as: u });
      for (let j = 0; j < 3; j++) for (const w of [28, 67]) { const f = (j * 95 + w - sa) / (sb - sa); S.screw(at(f), j * 95 + w, 0, back, { through: BOARD, receive: 21, insertion: 15, type: 'woodScrew', label: 'guide panel–lath (from behind)' }); }
    }
    b.end();
  }
}

export function top(k) {
  const { b, A, s } = k, xl = s.XI + PLY + LEG, u = s.XI + PLY + (LEG - 43) / 2, yo = YI + BOARD;
  b.begin('Lid', 'glued boards on two ledges that drop between the legs; four star knobs hold it down');
  lid(A, { name: 'Lid board', size: '21x118', s: [-xl, xl], boards: distribution(-yo, yo, 118, 0, 'equal'), surface: s.top, ledges: [-u - 43, u], kv: [-YI + LEG + 5, YI - LEG - 5], ledgeName: 'Lid ledge', ledgeSize: '21x43', flat: true, ledgeExtra: { groups: ['planed'] }, extra: { glued: true, remark: 'round the edges' } });
  b.glue(5);
  // short guide laths under the lid, between the panels: rear to front, a little further each time
  const t = Math.tan((TURN * Math.PI) / 180), start = -s.XI + B45 + 20 + LEAD + 45, count = Math.max(1, Math.floor((s.straw[0] - 40 - start) / 120) + 1);
  for (let i = 0; i < count; i++) {
    const x = start + i * 120, dir = [Math.sin(Math.atan(t)), -Math.cos(Math.atan(t)), 0], side = [-dir[1], dir[0], 0], at = (/** @type {number} */ m, /** @type {number} */ q) => [x + dir[0] * m + side[0] * q, dir[1] * m + side[1] * q, s.top - 45];
    b.part({ name: 'Lid guide lath', section: '45x45', poly: [at(-46, -22.5), at(46, -22.5), at(46, 22.5), at(-46, 22.5)], n: [0, 0, 1], as: dir });
    for (const m of [-30, 30]) for (const q of [-9, 9]) b.screw({ pos: at(m + q / 2, q), dir: [0, 0, 1], through: 45, receive: 21, insertion: 15, type: 'woodScrew', label: 'guide lath–lid (from below)' });
  }
  b.hardware({ id: 'pullHandle', pos: [0, -yo + 60, s.top + 21], n: [0, 0, 1], as: [1, 0, 0], size: [150, 30, 30], label: 'lid handle' });
  for (const e of [-1, 1]) for (const d of [-1, 1]) {
    A.hole([e * s.legX, d * s.legY, s.top + 21], [0, 0, -1], { d: 9, L: 21, label: 'hanger bolt M8 (screwed 50 mm into the leg)' });
    b.hardware({ id: 'starKnob', pos: [e * s.legX, d * s.legY, s.top + 21], n: [0, 0, 1], as: [1, 0, 0], size: [26, 26, 8], label: 'star knob M8', explanation: 'on a hanger bolt M8 × 80 in the end of the leg; four knobs, so the drum has stopped before the lid is off' });
  }
  b.article('hangerBolt80', 4, 'in the ends of the legs, for the lid');
  b.end();
  b.hardware({ id: 'doorSwitch', pos: [s.legX - 12, -yo, s.top - 32], n: [0, -1, 0], as: [1, 0, 0], size: [70, 30, 25], label: 'lid safety switch', explanation: 'its key sits on the lid: the drum cannot run with the lid off', colour: '#c9a227' });
}
