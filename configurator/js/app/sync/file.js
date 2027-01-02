// The file with all projects and the stock: one JSON document that a person can read, in a folder that is synchronised or as a copy.
// In Nextcloud every project is a file of its own (projectFile.js), and this one holds only the stock. What comes from outside is checked here; a file that is not right is never written over.
import { MAX_NAME, isTime } from '../projects.js';
import { cleanBooking } from '../stock/items.js';

export const FILE_NAME = 'buildplans.json';
const VERSION = 1, MAX_LINK = 20000;

/**
 * @typedef {import('../projects.js').Project} Project
 * @typedef {import('../stock/items.js').Booking} Booking
 * @typedef {{ projects: Record<string, Project>, gone: Record<string, number>, bookings: Booking[] }} Doc   gone: id of a deleted project → when
 */

/** A file that cannot be used: 'damaged', or 'newer' than this page. */
export class FileError extends Error {
  /** @param {'damaged' | 'newer'} kind */
  constructor(kind) { super(kind); this.kind = kind; }
}

/** @returns {Doc} */
export const emptyDoc = () => ({ projects: {}, gone: {}, bookings: [] });
/** @param {Doc} d */
export const isEmpty = (d) => !Object.keys(d.projects).length && !Object.keys(d.gone).length && !d.bookings.length;

/** The names that every object has (“constructor”) are no ids. */
export const isId = (k) => /^[a-z0-9][\w-]{0,79}$/i.test(k) && !(k in Object.prototype);
const object = (x) => { if (!x || typeof x !== 'object' || Array.isArray(x)) throw new FileError('damaged'); return Object.entries(x); };

/** Can the file hold this project? @param {string} id @param {any} r */
export const fits = (id, r) => isId(id) && typeof r?.name === 'string' && typeof r.link === 'string' && /^#[\w-]+/.test(r.link) && r.link.length <= MAX_LINK && isTime(r.made) && isTime(r.saved)
  && (r.key === undefined || isId(r.key)) && (r.tasks === undefined || (typeof r.tasks === 'string' && r.tasks.length <= 200));
/** @param {any} r @returns {Project} */
const project = (r) => ({ name: r.name.slice(0, MAX_NAME), made: r.made, saved: r.saved, link: r.link, ...(r.tasks ? { tasks: r.tasks } : {}), ...(r.key ? { key: r.key } : {}) });

/** @param {string} text @returns {Doc} */
export function readFile(text) {
  let x;
  try { x = JSON.parse(text); } catch { throw new FileError('damaged'); }
  if (x?.app !== 'buildplans') throw new FileError('damaged');
  if (x.version !== VERSION || (x.stock && x.stock.version !== 1)) throw new FileError(x.version > VERSION || x.stock?.version > 1 ? 'newer' : 'damaged');
  const doc = emptyDoc();
  for (const [id, r] of object(x.projects ?? {})) { if (!fits(id, r)) throw new FileError('damaged'); doc.projects[id] = project(r); }
  for (const [id, at] of object(x.gone ?? {})) { if (!isId(id) || !isTime(at)) throw new FileError('damaged'); doc.gone[id] = at; }
  for (const b of x.stock?.bookings ?? []) { const ok = cleanBooking(b); if (!ok) throw new FileError('damaged'); doc.bookings.push(ok); }
  return doc;
}

const sorted = (o, each = (x) => x) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => (a < b ? -1 : 1)).map(([id, x]) => [id, each(x)]));
/** The same contents always give the same text. @param {Doc} doc @param {boolean} [stock] only the stock */
export const writeFile = ({ projects, gone, bookings }, stock = false) => `${JSON.stringify({
  app: 'buildplans', version: VERSION, ...(!stock ? { projects: sorted(projects, project), gone: sorted(gone) } : {}),
  stock: { kind: 'buildplans.stock', version: 1, bookings: bookings.slice().sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1)) },
}, null, 1)}\n`;
