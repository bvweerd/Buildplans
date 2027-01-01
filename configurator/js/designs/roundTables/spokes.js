// Family: small round tables (coffee table, side table) on three or four splayed legs. The rails under the top run from the
// centre like spokes; each butts against the side of the next (glue + screws) and a round plate locks the joint from below.
// Every leg is glued and screwed against the side of its rail; all screws are out of sight.
import { axes, cornerCleat } from '../../blocks/basis.js';
import { roundTop } from '../../blocks/roundTop.js';
import { finishParameter, number, screwType, sizeChoice } from '../../blocks/parameters.js';
import { parseSize } from '../../core/catalogue.js';

const T = 45, PLATE = 21, RP = 59;

/** @param {any} o */
export function spokeTable({ id, name, sv, category, description, std, range, sections, rail, top: uTop, tip, load }) {
  const hr = parseSize(rail).w;
  return {
    id, name, sv, category, description,
    parameters: [
      number('diameter', 'Diameter', ...range.diameter, std.diameter),
      number('height', 'Height', ...range.height, std.height),
      { id: 'legs', label: 'Legs', group: 'Layout', type: 'choice', defaultValue: std.legs, options: [{ value: '3', label: '3 legs (never wobbles)' }, { value: '4', label: '4 legs (tips less easily)' }] },
      sizeChoice('topSection', 'Top boards', std.section, sections),
      finishParameter('hardwaxOil'),
    ],
    groups: () => ['structural', 'planed'],
    build(p, b) {
      const R = p.diameter / 2, tt = parseSize(p.topSection).t, z = p.height - tt, n = Number(p.legs), th = 360 / n;
      const ut = Math.round(uTop * R), uf = R - 8, tan = (uf - ut) / z, w = hr, wh = w * Math.hypot(1, tan), wb = Math.round(0.55 * wh);
      const cot = 1 / Math.tan((th * Math.PI) / 180), Lr = Math.min(R - 25, ut + 30);
      const A = Array.from({ length: n }, (_, i) => { const f = ((i * th + 90) * Math.PI) / 180; return axes(b, { u: [Math.cos(f), Math.sin(f), 0], v: [-Math.sin(f), Math.cos(f), 0] }); });

      b.begin('Spoke frame', 'rails under the top, each butted against the next');
      for (const a of A) {
        a.part('Spoke rail', rail, [[0, 0, z - hr], [Lr - 0.45 * hr, 0, z - hr], [Lr, 0, z - 0.55 * hr], [Lr, 0, z], [0, 0, z]], [0, 1, 0], [1, 0, 0],
          { translate: [a.d(T * cot, 0, 0), [0, 0, 0], [0, 0, 0], [0, 0, 0], a.d(T * cot, 0, 0)], length: Lr - Math.min(0, T * cot), angleA: n === 3 ? 30 : 0, remark: 'butts against the side of the next rail' });
      }
      for (const a of A) for (const dz of [0.3, 0.7]) b.screw({ pos: a.p(n === 3 ? 15 : 22, T, z - hr * dz), dir: a.d(0, -1, 0), through: T, receive: 200, insertion: 38, type: screwType(T + 38, false), label: 'rail–rail (+ glue)' });
      for (const a of A) b.glueSeamLine(a.p(2, 0, z - hr / 2), a.p(T - 3, 0, z - hr / 2));
      const plate = Array.from({ length: 24 }, (_, i) => [RP * Math.cos((i * Math.PI) / 12), RP * Math.sin((i * Math.PI) / 12), z - hr - PLATE]);
      b.part({ name: 'Round plate', section: '21x118', groups: ['planed'], poly: plate, n: [0, 0, 1], as: [1, 0, 0], length: 2 * RP, remark: 'locks the joint from below; round over the lower edge' });
      for (const a of A) { for (const u of [22, 46]) b.screw({ pos: a.p(u, T / 2, z - hr - PLATE), dir: [0, 0, 1], through: PLATE, receive: hr, insertion: 30, type: screwType(51, false), label: 'round plate–rail (+ glue)' }); b.glueSeamLine(a.p(8, T / 2, z - hr), a.p(50, T / 2, z - hr)); }
      b.glue(n + 1);
      b.end();

      for (const a of A) {
        const L = z * Math.hypot(1, tan);
        a.part('Leg', rail, [[uf - wb, -T, 0], [uf, -T, 0], [ut, -T, z], [ut - wh, -T, z]], [0, 1, 0], [-tan / Math.hypot(1, tan), 0, 1 / Math.hypot(1, tan)], { length: L + w * tan, angleA: Math.round((Math.atan(tan) * 1800) / Math.PI) / 10, angleB: Math.round((Math.atan(tan) * 1800) / Math.PI) / 10, remark: 'both ends parallel to the floor; taper the inner side' });
        const mid = (/** @type {number} */ q) => ut + (z - q) * tan - wh / 2;
        const zs = hr > 80 ? [z - 46, z - 74] : [z - 18, z - 50];
        for (const [i, q] of zs.entries()) b.screw({ pos: a.p(mid(q) + (i ? 14 : -14), T, q), dir: a.d(0, -1, 0), through: T, receive: T, insertion: 33, type: screwType(78, false), label: 'rail–leg (+ glue)' });
        b.glue(1);
      }

      const cleats = hr > 80 ? A.map((a) => cornerCleat(a, { u0: 60, u1: Math.round(ut - wh + 12), v: T, z, outside: false, receive: T })) : [];
      roundTop(b, { R, z, section: p.topSection, glued: true });
      for (const [i, a] of A.entries()) {
        if (hr > 80) {
          const c = cleats[i];
          for (const f of [0.2, 0.8]) c.lower(60 + f * (ut - wh - 48), { receive: tt, label: 'top–corner cleat (from below, in a slotted hole)' });
        } else for (const u of [68, Lr - 18]) {
          const ins = Math.min(tt - 7, 20), up = u > ut ? 0.3 * hr : 0;
          b.screw({ pos: a.p(u, T / 2, z - hr + up), dir: [0, 0, 1], through: hr - up, receive: tt, insertion: ins, type: screwType(hr - up + ins, false), label: 'top–rail (from below, in a slotted hole)' });
        }
      }

      const inner = uf * Math.cos(Math.PI / n);
      b.bending({ name: `Spoke rail (${load.name})`, L: uf, t: hr, w: T, n: 1, P: load.P / n, kind: 'cantilever' });
      b.bending({ name: `Table top (${load.name})`, L: Math.max(80, 0.5 * R), t: tt, w: 200, n: 1, P: load.P / 2, kind: 'cantilever' });
      b.tilt({ name: tip.name, P: tip.P, armLoad: Math.max(1, R - 30 - inner), armWeight: inner, advice: 'Choose 4 legs.' });
      b.infoLine('Feet', `${n}, just inside the edge of the top (${Math.round(2 * uf)} mm across)`);
      if (n === 3) b.message('info', 'Three legs always stand firm, on an uneven floor too, but tip sooner than four when someone leans on the edge between two legs.');
      b.message('info', 'Do not sit or stand on the table.');
      b.size('upper', [-R, 0, p.height], [R, 0, p.height], 'h', 'lower', 0);
      b.size('front', [-R, 0, 0], [-R, 0, p.height], 'v', 'left', 0);
      b.step(n === 3 ? 'Saw the inner end of each rail at 30°, so the three rails close around the centre. Test it dry.' : 'Saw the rails square; each butts against the side of the next. Test it dry.');
      b.step('Glue and screw the rails together, flat on a table, and lock them with the round plate from below.');
      b.step('Saw the legs from one template, taper the inner side and round over the edges.');
      b.step('Glue each leg against its rail and screw it through the rail. Stand the frame on a flat floor and check that the top is level before the glue dries.');
      b.step('Glue the boards for the top and flatten the panel. Saw the circle with a router or jigsaw on a lath that turns on a screw in the middle of the underside, and bevel the lower edge.');
      b.step('Screw the top on from below. The holes are slotted, so the wood can move.');
    },
  };
}

export const roundCoffeeTable = spokeTable({
  id: 'roundCoffeeTable', name: 'Round coffee table', sv: 'Runt soffbord', category: 'Living room',
  description: 'Low round table for the sofa on three or four splayed legs, with a glued top and no sharp corners for children to run into.',
  std: { diameter: 800, height: 420, legs: '4', section: '34x70' }, range: { diameter: [600, 1000], height: [350, 500] }, sections: ['21x118', '34x70', '45x95', '45x145'],
  rail: '45x95', top: 0.74, load: { P: 1000, name: 'a child on the edge' }, tip: { P: 100, name: 'leaning on the edge with 10 kg' },
});

export const roundSideTable = spokeTable({
  id: 'roundSideTable', name: 'Round side table', sv: 'Runt sidobord', category: 'Living room',
  description: 'Small round table for a lamp, a book and a cup of coffee, on three splayed legs that stand firm on any floor.',
  std: { diameter: 450, height: 520, legs: '3', section: '21x118' }, range: { diameter: [400, 550], height: [400, 650] }, sections: ['21x95', '21x118', '34x70'],
  rail: '45x70', top: 0.66, load: { P: 500, name: '50 kg on the top' }, tip: { P: 30, name: 'a pot plant of 3 kg on the edge' },
});
