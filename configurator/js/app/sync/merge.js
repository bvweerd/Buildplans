// Joins what two devices did to the same file. base = what both had the last time; so it is clear who changed what. Nothing is
// written over: a project that was changed on both sides stays twice, a changed project wins from a deletion, and the bookings
// of the stock are simply put together (the stock is their sum). Pure.

import { merge as joinBookings } from '../stock/items.js';

/** @typedef {import('./file.js').Doc} Doc @typedef {import('./file.js').Project} Project */

const same = (a, b) => !!a && !!b && a.name === b.name && a.link === b.link && a.tasks === b.tasks;
/** A short name that follows from a text. @param {string} s */
export const print = (s) => { let a = 5381, b = 52711; for (let i = 0; i < s.length; i++) { a = ((a * 33) ^ s.charCodeAt(i)) | 0; b = ((b * 31) ^ s.charCodeAt(i)) | 0; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); };

/** The one value of a field when only one side changed it. @returns {any} undefined: both did */
const field = (b, m, t) => (m === t || t === b ? m : m === b ? t : undefined);

const listOf = (/** @type {string | undefined} */ tasks) => (tasks ? { tasks } : {});
/** A project that is there on both sides. @returns {{ one: Project, other?: Project }} other: has to stay beside it */
function both(base, mine, theirs) {
  const name = field(base?.name, mine.name, theirs.name), link = field(base?.link, mine.link, theirs.link);
  const tasks = listOf(field(base?.tasks, mine.tasks, theirs.tasks) ?? mine.tasks);
  const made = Math.min(mine.made, theirs.made), saved = Math.max(mine.saved, theirs.saved);
  // another name on both sides is no reason for a second project: the last one counts
  if (link !== undefined) return { one: { name: name ?? (theirs.saved > mine.saved ? theirs : mine).name, made, saved, link, ...tasks } };
  return { one: mine, other: theirs };
}

/**
 * @param {Doc} base what this device and the file had in common the last time (empty: never)
 * @param {Doc} mine here now; a project that is in base but not here was deleted here
 * @param {Doc} theirs in the file now; only `gone` says that something was deleted there, so an old or emptied file deletes nothing
 * @param {number} [now] @returns {Doc}
 */
export function merge(base, mine, theirs, now = Date.now()) {
  /** @type {Doc} */
  const out = { projects: {}, gone: { ...base.gone, ...mine.gone, ...theirs.gone }, bookings: joinBookings(mine.bookings, theirs.bookings) };
  /** @type {[string, Project][]} */ const beside = [];
  for (const id of new Set([...Object.keys(base.projects), ...Object.keys(mine.projects), ...Object.keys(theirs.projects)])) {
    const b = base.projects[id], m = mine.projects[id], t = theirs.projects[id];
    let keep = null;
    if (m && t) { const r = both(b, m, t); keep = r.one; if (r.other) beside.push([id, r.other]); }
    else if (m) keep = theirs.gone[id] && same(b, m) ? null : m;
    else if (t) keep = b && same(b, t) ? null : t;
    if (keep) { out.projects[id] = keep; delete out.gone[id]; } else out.gone[id] ??= now;
  }
  const names = new Set(Object.values(out.projects).map((p) => p.name));
  for (const [id, p] of beside) {
    const copy = `${id.split('-')[0]}-${print(p.link)}`, first = p.name.replace(/ \(\d+\)$/, '');   // the same on every device and at every try
    if (out.projects[copy]) continue;
    let name = p.name;
    for (let n = 2; names.has(name); n++) name = `${first} (${n})`;
    names.add(name); delete out.gone[copy];
    out.projects[copy] = { name, made: p.made, saved: p.saved, link: p.link };   // without tasks: they belong to the first
  }
  return out;
}
