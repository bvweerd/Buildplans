// Moving by hand: weight, centre of gravity and what somebody has to lift, for everything that is rolled, carried or dragged.
// Guide: one person lifts up to 25 kg, two people up to 50 kg together; more than that asks for wheels or loose halves.
import { volume } from '../core/geo.js';
import { everyShapes, isWood } from '../core/model.js';

export const ONE = 25, TWO = 50;

/** Weight (kg) and centre of gravity [x, y, z] of these parts (default: all of the design so far); extra: what is not drawn, such as bolts, oil or a load. */
export function balance(b, { parts = everyShapes(b), extra = /** @type {{kg: number, at: number[]}[]} */ ([]) } = {}) {
  let kg = 0; const at = [0, 0, 0];
  const add = (/** @type {number} */ m, /** @type {number[]} */ q) => { kg += m; for (let i = 0; i < 3; i++) at[i] += m * q[i]; };
  for (const d of parts) add(isWood(d) ? volume(d) * 1e-9 * b.cat.density(d.group) : d.kg ?? 0, d.middle);
  for (const e of extra) add(e.kg, e.at);
  return { kg, at: at.map((v) => v / (kg || 1)) };
}

/** What somebody lifts (kg) at the grip of a thing that turns about its axle; along: 0 = x, 1 = y; axle and grip: places along it. */
export const liftAtGrip = (m, { along = 0, axle, grip }) => (m.kg * Math.abs(m.at[along] - axle)) / Math.abs(grip - axle);

/**
 * A machine on feet whose wheels hang `gap` above the ground, `back` behind the edge of its rear feet, is wound up at the other
 * end by a jockey wheel `reach` in front of that edge. It turns about the edge until the wheels stand, then about the axle.
 * Returns how far the front goes up before the wheels carry (touch) and how high the rear feet are after `wind` mm (free).
 */
export function windUp({ gap, back, reach, wind }) {
  const touch = (gap * reach) / back, turned = (wind - touch) / (reach + back);
  return { touch, free: turned * back };
}

/** The smallest number of people for this lift. */
const hands = (/** @type {number} */ kg) => (Math.round(kg) <= ONE ? 'one person' : Math.round(kg) <= TWO ? 'two people' : `${Math.ceil(kg / ONE)} people`);

/** Info line for something with two wheels and a grip. Returns the lift in kg. */
export function rollInfo(b, m, place, label = 'Moving') {
  const lift = Math.ceil(liftAtGrip(m, place));
  b.infoLine(label, `± ${Math.round(m.kg)} kg, of which ± ${lift} kg to lift at the grip: ${hands(lift)}`);
  return lift;
}

/** Info line for something that is carried. */
export function carryInfo(b, m = balance(b), label = 'Moving') {
  b.infoLine(label, `± ${Math.round(m.kg)} kg to carry: ${hands(m.kg)}`);
  return m.kg;
}

/** Info line for something on castors: on a flat hard floor about 5 % of the weight sets it rolling. */
export function pushInfo(b, kg, label = 'Moving') {
  b.infoLine(label, `± ${Math.round(kg)} kg on castors, ± ${Math.ceil(kg * 0.05)} kg to push on a hard flat floor`);
}
