// Insulation of a timber-framed building: mineral wool between studs, joists and ties, membranes, and the U-values that follow.
import { nlU, uLayers } from '../insulation.js';

const WOOL = 0.037, WOOD = 0.13, COLOUR = '#e8d9a0';
/** U of a layer build-up with a share of timber through the insulated layers (area-weighted, an estimate). */
const mixed = (layers, share) => (1 - share) * uLayers([...layers.map((d) => [d, WOOL]), [12, WOOD]]) + share * uLayers([...layers.map((d) => [d, WOOD]), [12, WOOD]]);

/** Wool in the bays between studs of a wall that are free of openings. */
function bays(c, A, name) {
  const { b, ts, ws, zV, zTop, nTop } = c, z0 = zV + ts, z1 = zTop - nTop * ts;
  const at = c.members.get(name).filter((m) => !m.h && m.z1 - m.z0 > (z1 - z0) * 0.95).map((m) => m.u0).sort((x, y) => x - y);
  for (let i = 0; i + 1 < at.length; i++) {
    const a = at[i] + ts, e = at[i + 1];
    if (e - a < 60 || c.openings[name].some((o) => o.u0 < e && o.u1 > a)) continue;
    b.cladding({ name: 'Insulation (mineral wool)', poly: [A.p(a, 0, z0), A.p(e, 0, z0), A.p(e, 0, z1), A.p(a, 0, z1)], n: A.d(0, 1, 0), as: A.d(0, 0, 1), t: ws, colour: COLOUR, kg: ((e - a) * (z1 - z0) * ws * 20) / 1e9 });
  }
}

/**
 * All insulation and membranes; on and between the ties, or with `rafters` (wool thickness) between the rafters up to the ridge.
 * `carried`: the wool of the floor lies on boards on battens along the underside of the joists (nothing else is below it).
 */
export function insulate(c, { floor = 0, rafters = 0, carried = false } = {}) {
  const { b, L, D, ws, tF, zV, zTop, openings } = c;
  for (const [name, A] of [['front', c.YFront], ['rear', c.YBack], ['left', c.ALeft], ['right', c.ARight]]) bays(c, A, name);
  const every = Object.values(openings).flat(), holes = every.reduce((t, o) => t + ((o.u1 - o.u0) * (o.z1 - o.z0)) / 1e6, 0);
  const wall = Math.max(1, (2 * (L + D) * (zTop - zV)) / 1e6 - holes), plan = ((L - 2 * (tF + ws)) * (D - 2 * (tF + ws))) / 1e6, m2 = (v) => Math.ceil(v * 1.05);
  b.article(`mineralWool${ws}`, m2(wall), 'walls, between the studs');
  const gables = (c.yw - ws) ** 2 * c.ta * 2e-6, slope = plan / c.ca;
  if (rafters) { b.article(`mineralWool${rafters}`, m2(slope), 'roof, between the rafters, 50 mm of air above it'); b.article(`mineralWool${ws}`, m2(gables), 'both gables'); } else {
    b.article('mineralWool145', m2(plan), 'ceiling, between the ties');
    b.article('mineralWool195', m2(plan), 'ceiling, crosswise over the ties');
  }
  if (floor) b.article(`mineralWool${floor}`, m2(plan), 'floor, between the joists');
  if (floor && carried) {
    b.article('underfloorBoard', m2(plan), 'on the battens between the joists: carries the wool of the floor and keeps the wind out of it');
    b.article('stopLath', Math.ceil((2 * plan) / (c.joistSpacing / 1000)), 'along the underside of the joists, on both sides: carries the boards under the wool');
  }
  b.article('windBarrier', m2(wall * 1.1 + (floor && !carried ? plan * 1.1 : 0)), 'outside of the studs, under the battens, overlaps taped');
  b.article('vapourBarrier', Math.ceil(((wall + (rafters ? slope + gables : plan)) * 1.15) / 67.5), 'warm side of walls and ceiling, overlaps taped, no holes');
  b.article('mouseMesh', Math.ceil(((L + D) * 2 * 0.1) / 1000), 'strip along the lower edge of the ventilated gap');
  const uW = mixed([ws], 0.15), uC = rafters ? mixed([rafters], 0.1) : mixed([145, 195], 0.06), uF = floor ? mixed([floor], 0.1) : null;
  if (rafters) b.infoLine('U-value of walls, roof and floor (estimate)', `walls ${nlU(uW)} · roof ${nlU(uC)}${uF ? ` · floor ${nlU(uF)}` : ''} W/m²K`);
  else b.infoLine('U-value of walls, ceiling and floor (estimate)', `walls ${nlU(uW)} · ceiling ${nlU(uC)}${uF ? ` · floor ${nlU(uF)}` : ''} W/m²K`);
  return { uW, uC, uF, wall, plan, slope, gables };
}
