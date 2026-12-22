// The picked part: which one, which come next, and does it still exist after a change. Pure (no DOM). A part is remembered by
// its name and its place among the parts with that name, because a new calculation makes new objects.
import { everyShapes, isWood } from '../core/model.js';

/** @typedef {{ name: string, nth: number }} Picked */

/** Names that can be picked: timber first, then hardware and covering. @returns {{ name: string, count: number, wood: boolean }[]} */
export function partNamesOf(model) {
  const names = new Map();
  for (const d of everyShapes(model)) {
    if (d.hole) continue;
    const n = names.get(d.name) ?? names.set(d.name, { name: d.name, count: 0, wood: isWood(d) }).get(d.name);
    if (!d.continuationFrom) n.count++;
  }
  return [...names.values()].sort((a, b) => Number(b.wood) - Number(a.wood));
}

/** Indexes (in everyShapes) of all parts with this name. */
export const indexesOf = (model, name) => everyShapes(model).flatMap((d, i) => (d.name === name && !d.hole ? [i] : []));

/** @param {any} model @param {number} index @returns {Picked} */
export function pickedAt(model, index) {
  const { name } = everyShapes(model)[index];
  return { name, nth: indexesOf(model, name).indexOf(index) };
}

/** Index of the picked part, or -1 when the design has no such part any more. @param {any} model @param {Picked | null} picked */
export function indexOf(model, picked) {
  if (!picked) return -1;
  const all = indexesOf(model, picked.name);
  return all.length ? all[Math.min(picked.nth, all.length - 1)] : -1;
}

/** The next (or previous) kind of part, round and round. @param {any} model @param {Picked | null} picked @param {1 | -1} step @returns {Picked | null} */
export function neighbour(model, picked, step) {
  const names = partNamesOf(model);
  if (!names.length) return null;
  const i = picked ? names.findIndex((n) => n.name === picked.name) : -1;
  const j = i < 0 ? (step > 0 ? 0 : names.length - 1) : (i + step + names.length) % names.length;
  return { name: names[j].name, nth: 0 };
}

/**
 * Of the parts under the pointer: the front one; pressing the same place again takes the one behind it.
 * @param {any} model @param {number[]} under nearest first @param {Picked | null} picked
 */
export function pickThrough(model, under, picked) {
  if (!under.length) return null;
  const at = under.indexOf(indexOf(model, picked));
  return pickedAt(model, under[(at + 1) % under.length]);
}
