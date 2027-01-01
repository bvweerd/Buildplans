// Family: round table on a cross foot (dining table, garden table). Two beams 45 × 145 cross in a half lap, at the floor and
// under the top; four posts stand in the corners of both crosses and every beam is bolted between two posts. So the column is
// stiff in all directions and no leg is in the way of a chair. On the upper cross two bearers across the boards.
import { axes } from '../../blocks/basis.js';
import { halfLap } from '../../blocks/halfLap.js';
import { roundTop } from '../../blocks/roundTop.js';
import { finishParameter, fixMatParameter, number, screwType, sizeChoice, speciesParameter, WOOD_OUTSIDE } from '../../blocks/parameters.js';
import { parseSize } from '../../core/catalogue.js';

const T = 45, HB = 145, FOOT = 45, D45 = Math.SQRT1_2;
const LEVELS = { A: [42, 92], B: [67, 117] };              // bolts from the end of the posts: the two beams at their own heights

/** Seats at a round table: 600 mm of edge each. */
export const seatsAt = (/** @type {number} */ d) => Math.floor((Math.PI * d) / 600);

/** One cross: two beams at 45° with a half lap; `up` = the straight side is on top (under the table top). */
function cross(b, { z0, r, post, up, name }) {
  const z = (/** @type {number} */ q) => (up ? z0 + HB - q : z0 + q), xK = T / 2 + post + 12;   // q = from the straight side
  const beams = [];
  for (const [s, label] of /** @type {[number, string][]} */ ([[1, 'A'], [-1, 'B']])) {
    const A = axes(b, { u: [D45, s * D45, 0], v: [-s * D45, D45, 0] });
    const poly = [[-r, -T / 2, z(0)], [r, -T / 2, z(0)], [r, -T / 2, z(62)], [xK, -T / 2, z(HB)], [-xK, -T / 2, z(HB)], [-r, -T / 2, z(62)]];
    beams.push(A.part(`${name} ${label}`, `${T}x${HB}`, poly, [0, 1, 0], [1, 0, 0], { length: 2 * r, remark: `half lap in the middle, ends tapered to 62 mm` }));
    for (const x of [-1, 1]) for (const [i, q] of LEVELS[label].entries()) {
      const d = i ? 1 : -1;
      b.bolt({ pos: A.p(x * Math.round((T + post) / 2), d * (T / 2 + post), z(q)), dir: A.d(0, -d, 0), clamp: 2 * post + T, d: 10, label: 'post–beam–post' });
    }
    if (!up) for (const e of [-1, 1]) {
      const u = [e * r, e * (r - 95)].sort((p, q) => p - q);
      A.part('Foot block', '45x45', [[u[0], -T / 2, 0], [u[1], -T / 2, 0], [u[1], -T / 2, FOOT], [u[0], -T / 2, FOOT]], [0, 1, 0], [1, 0, 0], { length: 95, remark: 'under the end of the foot beam; round over the lower edges' });
      for (const du of [22, 73]) b.screw({ pos: A.p(e * (r - du), 0, 0), dir: [0, 0, 1], through: FOOT, receive: 60, insertion: 30, type: screwType(75, b.outside), label: 'foot block–foot beam (from below, + glue)' });
      b.glue(1);
      b.glueSeamLine(A.p(u[0] + 5, 0, FOOT), A.p(u[1] - 5, 0, FOOT));
    }
  }
  halfLap(b, up ? beams[1] : beams[0], up ? beams[0] : beams[1], [0, 0, z0]);
  return beams;
}

/** @param {any} o */
export function pedestalTable({ id, name, sv, category, description, outside = false, std, range, sections, load, tip }) {
  return {
    id, name, sv, category, outside, description,
    parameters: [
      number('diameter', 'Diameter', range[0], range[1], std.diameter, { hint: '600 mm of edge per person' }),
      number('height', 'Height', 700, 780, 750),
      sizeChoice('topSection', 'Top boards', std.section, sections),
      ...(outside ? [{ id: 'gap', label: 'Gap between boards', group: 'Material', type: 'number', unit: 'mm', min: 5, max: 10, step: 1, defaultValue: 6, hint: 'rain drains between the boards' }] : []),
      sizeChoice('post', 'Posts of the column', '70x70', ['70x70', '95x95']),
      ...(outside ? [speciesParameter(WOOD_OUTSIDE), fixMatParameter('stainless_a2')] : []),
      finishParameter(outside ? 'woodOil' : 'hardwaxOil'),
    ],
    groups: (p) => (outside ? WOOD_OUTSIDE[p.material].groups : ['structural', 'planed']),
    build(p, b) {
      const R = p.diameter / 2, tt = parseSize(p.topSection).t, post = parseSize(p.post).t;
      const BEARER = outside ? '45x145' : '45x95';
      const zB = p.height - tt, zA = zB - T, c = Math.round(0.35 * R), wB = parseSize(BEARER).w;   // underside of the top, top of the cross
      const rTop = Math.round(c * Math.SQRT2 + 80), rFoot = Math.round((0.86 * R) / 10) * 10;

      b.begin('Upper cross', 'two beams with a half lap');
      cross(b, { z0: zA - HB, r: rTop, post, up: true, name: 'Top beam' });
      b.end();
      b.begin('Cross foot', 'two beams with a half lap, foot blocks under the ends');
      cross(b, { z0: FOOT, r: rFoot, post, up: false, name: 'Foot beam' });
      b.end();
      const P = axes(b, { u: [D45, D45, 0], v: [-D45, D45, 0] });
      for (const su of [-1, 1]) for (const sv2 of [-1, 1]) {
        const u = [su * T / 2, su * (T / 2 + post)].sort((q, r) => q - r), v = [sv2 * T / 2, sv2 * (T / 2 + post)].sort((q, r) => q - r);
        P.part('Post', p.post, [[u[0], v[0], FOOT], [u[1], v[0], FOOT], [u[1], v[0], zA], [u[0], v[0], zA]], [0, 1, 0], [0, 0, 1], { length: zA - FOOT, remark: 'four equal posts; round over the edges' });
      }

      // the bearers run on to 12 mm from the edge, their ends sawn along the circle: so the outer boards rest on them too
      const yAt = (/** @type {number} */ x) => Math.sqrt((R - 12) ** 2 - x * x), yi = yAt(c - wB / 2), yo = yAt(c + wB / 2), reach = yAt(c) - 18;
      for (const s of [-1, 1]) {
        const xi = s * (c - wB / 2), xo = s * (c + wB / 2);
        b.part({ name: 'Bearer', section: BEARER, poly: [[xi, -yi, zA], [xo, -yo, zA], [xo, yo, zA], [xi, yi, zA]], n: [0, 0, 1], as: [0, 1, 0], length: 2 * yi, remark: outside ? 'across the boards; saw the ends along the circle, 12 mm inside the edge' : 'across the boards; drill slotted holes 6 × 14 mm along the bearer, so the top can move' });
        for (const e of [-1, 1]) for (const k of [-13, 13]) {
          const q = [s * (c + k), e * (c + k), zB];   // on the centre line of the beam under it
          b.screw({ pos: q, dir: [0, 0, -1], through: T, receive: HB, insertion: 40, type: screwType(85, outside), label: 'bearer–top beam (before the top goes on)' });
        }
      }

      const top2 = roundTop(b, { R, z: zB, section: p.topSection, glued: !outside, gap: p.gap, reach });
      for (const { y0, y1 } of top2.boards) for (const s of [-1, 1]) {
        const lo = Math.max(y0 + 14, -reach), hi = Math.min(y1 - 14, reach);
        if (hi - lo < 0) continue;
        const ys = hi - lo < 24 ? [(lo + hi) / 2] : [lo + 0.03 * (hi - lo), hi - 0.03 * (hi - lo)];
        // clear of the beam under the bearer: the screw head has to be reached from below
        for (const y of ys) {
          const x = s * c + (Math.abs(Math.abs(y) - c) < 60 ? (Math.abs(y) < c ? 1 : -1) * s * 30 : 0);
          b.screw({ pos: [x, y, zA], dir: [0, 0, 1], through: T, receive: tt, insertion: Math.min(tt - 7, 28), type: screwType(T + Math.min(tt - 7, 28), outside), label: outside ? 'top board–bearer (from below)' : 'top–bearer (from below, in the slotted hole)' });
        }
      }

      const arm = c * Math.SQRT2 - T / 2 - post;
      b.bending({ name: `Top beam (${load.name})`, L: arm, t: HB, w: T, n: 1, P: load.P, kind: 'cantilever' });
      b.bending({ name: `Bearer (${load.name})`, L: yi - c, t: T, w: wB, n: 1, P: load.P, kind: 'cantilever' });
      b.bending({ name: `${outside ? 'Top board' : 'Table top'} (${load.name})`, L: R - c - wB / 2, t: tt, w: outside ? top2.w : 300, n: outside ? 2 : 1, P: load.P, kind: 'cantilever' });
      b.bending({ name: 'Foot beam', L: rFoot - 47 - T / 2 - post, t: 100, w: T, n: 1, P: load.P, kind: 'cantilever' });
      const a = rFoot * D45;
      b.tilt({ name: tip.name, P: tip.P, armLoad: Math.max(1, R - 50 - a), armWeight: a, advice: 'Choose thicker boards or a smaller top.' });

      b.infoLine('Seats', `${seatsAt(p.diameter)} people`);
      b.infoLine('Cross foot', `${2 * rFoot} mm across, no legs at the edge`);
      b.message('info', 'Do not sit or stand on the edge: a table on one column can tip over then.');
      if (!outside) b.message('info', 'Let the wood get used to the room for two weeks before you glue the top, and keep the table away from a radiator.');
      b.size('upper', [-R, 0, p.height], [R, 0, p.height], 'h', 'lower', 0);
      b.size('front', [-R, 0, 0], [-R, 0, p.height], 'v', 'left', 0);
      b.size('front', [-a, 0, 0], [a, 0, 0], 'h', 'lower', 0);
      b.step('Saw the beams of both crosses, taper the ends and mark the half laps: half the height, exactly as wide as the other beam is thick. Saw to the line and chisel the waste away.');
      b.step('Glue the half laps square and glue and screw the blocks under the ends of the foot.');
      b.step('Clamp the four posts in the corners of the crosses, check that they stand plumb, drill the bolt holes through post, beam and post, and tighten the bolts. The two beams have their bolts at different heights, so they miss each other.');
      b.step('Screw the two bearers on the upper cross.');
      b.step(outside ? 'Lay the boards upside down on the floor with spacers and screw two laths across them for the time being.' : 'Glue the boards for the top and flatten the panel.');
      b.step('Saw the circle now, while the middle of the underside is still free: a router or jigsaw on a lath that turns on a screw in that middle. Take three passes with the router. Round over both edges and sand.');
      b.step(outside ? 'Lay the boards upside down on the floor, put the frame on them, screw the bearers on from below and take the two laths off.' : 'Lay the top upside down, put the frame on it and screw it on from below through the slotted holes.');
    },
  };
}

export const roundDiningTable = pedestalTable({
  id: 'roundDiningTable', name: 'Round dining table', sv: 'Runt matbord', category: 'Kitchen & dining',
  description: 'Round table on a cross foot: a thick glued top, a column of four posts and no legs in the way, so there is always room for one more chair.',
  std: { diameter: 1200, section: '45x145' }, range: [1000, 1500], sections: ['45x95', '45x120', '45x145'],
  load: { P: 1000, name: 'leaning on the edge' }, tip: { P: 400, name: 'leaning on the edge with 40 kg' },
});

export const roundGardenTable = pedestalTable({
  id: 'roundGardenTable', name: 'Round garden table', sv: 'Runt trädgårdsbord', category: 'Garden furniture', outside: true,
  description: 'Round table for the terrace on a cross foot, with a top of loose boards with gaps for the rain. Chairs fit all round, and only four small feet touch the ground.',
  std: { diameter: 1200, section: '45x120' }, range: [1000, 1400], sections: ['28x120', '28x145', '34x145', '45x120', '45x145'],
  load: { P: 1000, name: 'leaning on the edge' }, tip: { P: 400, name: 'leaning on the edge with 40 kg' },
});
