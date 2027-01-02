// A project as a file in Nextcloud: the record of projects.js as a small JSON document, with what the other devices and the people it is
// shared with have to know. What comes from outside is checked here. No DOM.
import { MAX_NAME, isTime } from '../projects.js';
import { entryOf } from '../../designs/load.js';
import { readLink } from '../migrate.js';
import { isId, fits } from './file.js';

const VERSION = 1;
/** @typedef {import('../projects.js').Project} Project */
/** @typedef {{ app: string, version: number, key?: string, name: string, made: number, saved: number, link: string, tasks?: Record<string, string> }} ProjectFile   tasks: per person the list with the shopping list */

/** @param {any} x @returns {Record<string, string>} sorted, so that the same lists always give the same file */
const listsOf = (x) => Object.fromEntries(Object.entries(x && typeof x === 'object' && !Array.isArray(x) ? x : {}).filter(([who, list]) => who && typeof list === 'string' && list && list.length <= 200).sort(([a], [b]) => (a < b ? -1 : 1)));

/** A file as it should be; throws on something that is not a project, or of a design that does not exist. @param {any} x @returns {ProjectFile} */
export function cleanProject(x) {
  if (x?.app !== 'buildplans' || !(x.version <= VERSION) || typeof x.name !== 'string' || !isTime(x.made) || !isTime(x.saved)
    || !fits('x', { name: x.name, made: x.made, saved: x.saved, link: x.link }) || !entryOf(readLink(x.link).id)) throw new Error('not a project');
  const tasks = listsOf(x.tasks);
  return { app: 'buildplans', version: VERSION, ...(typeof x.key === 'string' && isId(x.key) ? { key: x.key } : {}), name: x.name.slice(0, MAX_NAME), made: x.made, saved: x.saved, link: x.link, ...(Object.keys(tasks).length ? { tasks } : {}) };
}

/** @param {string} id @param {Project} r @param {string} uid who works here @returns {ProjectFile} */
export const toFile = (id, { name, made, saved, link, tasks, others, key }, uid) => cleanProject({ app: 'buildplans', version: VERSION, key: key ?? id, name, made, saved, link, tasks: { ...others, ...(tasks ? { [uid]: tasks } : {}) } });

/** @param {ProjectFile} file @param {string} uid @returns {Project} */
export function fromFile({ key, name, made, saved, link, tasks = {} }, uid) {
  const { [uid]: own, ...others } = tasks;
  return { name, made, saved, link, ...(own ? { tasks: own } : {}), ...(Object.keys(others).length ? { others } : {}), ...(key ? { key } : {}) };
}
