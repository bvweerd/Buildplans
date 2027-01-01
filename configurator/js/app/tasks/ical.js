// A shopping list as tasks in a calendar (iCalendar, VTODO): one object for each line. Each one remembers what this app wrote, in
// X-BUILDPLANS: “<fingerprint> <quantity>”; another fingerprint means that the design changed. Ticks belong to a device, so each
// device remembers which tasks were done the last time it looked: that tells who ticked, here or there. What somebody adds stays. Pure.
import { print } from '../sync/merge.js';

/** @typedef {{ key: string, buy: string, facts: string, title: string, text: string, done: boolean }} Job @typedef {Map<string, { text: string, etag: string }>} There */

const OURS = ['SUMMARY', 'DESCRIPTION', 'DTSTAMP', 'LAST-MODIFIED', 'STATUS', 'PERCENT-COMPLETE', 'COMPLETED', 'X-BUILDPLANS', 'X-BUILDPLANS-PROJECT'];
const prefix = (/** @type {string} */ project) => `buildplans-${project}-`;
/** The same line of the same project has the same name on every device. @param {string} project @param {string} key */
export const fileOf = (project, key) => `${prefix(project)}${print(key)}.ics`;
/** Is this the task of a line of this project? The id of a copy starts with that of the first one: “p1” and “p1-x”. @param {string} project @param {string} file */
export const isOurs = (project, file) => file.startsWith(prefix(project)) && /^[a-z0-9]+\.ics$/.test(file.slice(prefix(project).length));

const esc = (s) => s.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');
const plain = (s) => s.replace(/\\([\\,;nN])/g, (_, c) => (c === 'n' || c === 'N' ? '\n' : c));
const field = (line) => line.split(/[;:]/, 1)[0].toUpperCase();
const value = (line) => line.slice(line.indexOf(':') + 1);
/** At most 75 bytes on a line, without cutting a character. */
function fold(line) {
  const out = []; let now = '', size = 0;
  for (const c of line) { const n = new TextEncoder().encode(c).length; if (size + n > 74) { out.push(now); now = ' '; size = 1; } now += c; size += n; }
  return [...out, now].join('\r\n');
}

/** The lines of the task itself: { before, own, after }; what is nested in it, such as a reminder, goes to `after`. @param {string} text */
function open(text) {
  const lines = text.replace(/\r?\n[ \t]/g, '').split(/\r?\n/).filter(Boolean), at = (re, from = 0) => lines.findIndex((l, i) => i >= from && re.test(l));
  const a = at(/^BEGIN:VTODO$/i), b = at(/^END:VTODO$/i), nested = at(/^BEGIN:/i, a + 1), end = nested >= 0 && nested < b ? nested : b;
  return a < 0 || b < a ? null : { before: lines.slice(0, a + 1), own: lines.slice(a + 1, end), after: lines.slice(end) };
}
/** What a task says: is it done, and the quantity and the fingerprint when we wrote it. @param {string} text */
export function readTask(text) {
  const x = open(text);
  if (!x) return null;
  const get = (n) => { const l = x.own.find((y) => field(y) === n); return l === undefined ? '' : value(l).trim(); };
  const [sum, ...buy] = plain(get('X-BUILDPLANS')).split(' ');
  return { done: get('STATUS').toUpperCase() === 'COMPLETED' || get('COMPLETED') !== '', sum, buy: buy.join(' ') };
}
/** Without the words: a device in another language must not write everything again. */
const sumOf = (/** @type {Job} */ j, /** @type {string} */ project) => print([j.key, j.facts, project].join('\n'));

/** Categories: the name of the project, and what somebody added. */
function categories(own, project) {
  const before = own.find((l) => field(l) === 'X-BUILDPLANS-PROJECT'), old = before ? plain(value(before)) : null;
  const theirs = own.filter((l) => field(l) === 'CATEGORIES').flatMap((l) => value(l).match(/(?:\\.|[^,\\])+/g) ?? []).map((c) => plain(c).trim());
  return [...new Set([project, ...theirs.filter((c) => c && c !== old)])];
}
/** @param {Job} job @param {string} project its name @param {string} uid @param {number} n place in the list @param {string | null} [old] what is there @param {Date} [now] */
export function writeTask(job, project, uid, n, old = null, now = new Date()) {
  const x = old ? open(old) : null, stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const lines = [`DTSTAMP:${stamp}`, `LAST-MODIFIED:${stamp}`, `SUMMARY:${esc(job.title)}`, `DESCRIPTION:${esc(job.text)}`, `CATEGORIES:${categories(x?.own ?? [], project).map(esc).join(',')}`,
    ...(job.done ? ['STATUS:COMPLETED', 'PERCENT-COMPLETE:100', x?.own.find((l) => field(l) === 'COMPLETED') ?? `COMPLETED:${stamp}`] : ['STATUS:NEEDS-ACTION', 'PERCENT-COMPLETE:0']),
    `X-BUILDPLANS:${esc(`${sumOf(job, project)} ${job.buy}`)}`, `X-BUILDPLANS-PROJECT:${esc(project)}`];
  const out = x ? [...x.before, ...x.own.filter((l) => !OURS.includes(field(l)) && field(l) !== 'CATEGORIES'), ...lines, ...x.after]
    : ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//bvweerd//Buildplans//EN', 'CALSCALE:GREGORIAN', 'BEGIN:VTODO', `UID:${uid}`, `CREATED:${stamp}`, `X-APPLE-SORT-ORDER:${n}`, ...lines, 'END:VTODO', 'END:VCALENDAR'];
  return [...out, ''].map(fold).join('\r\n');
}

/** Which of our tasks are done in the list. @param {string} project @param {There} there */
export const doneIn = (project, there) => [...there].filter(([file, { text }]) => isOurs(project, file) && readTask(text)?.done).map(([file]) => file);
/** Which tasks were done when this device looked last. Of what it wrote then, no answer may have come: a task that says what was written is as
 * this device left it, so nobody else changed it. @param {{ done: string[], sent?: Record<string, boolean> } | undefined} last @param {There} there */
export function knownDone(last, there) {
  const known = new Set(last?.done ?? []);
  for (const [file, done] of Object.entries(last?.sent ?? {})) { const now = there.get(file); if (now && !!readTask(now.text)?.done === done) { if (done) known.add(file); else known.delete(file); } }
  return [...known];
}

/**
 * What has to be done to bring the tasks and the list of a project together.
 * @param {string} project id @param {string} name @param {There} there our objects in the calendar, by file name @param {Job[]} jobs @param {string[]} known files of the tasks that were done when this device looked last
 * @returns {{ ticks: Record<string, { buy: string } | null>, done: string[], put: { name: string, text: string, etag: string | null }[], remove: { name: string, etag: string }[] }}
 *   ticks: what was changed in the tasks; buy: the quantity that was asked when it was ticked; done: to remember for the next time
 */
export function compareTasks(project, name, there, jobs, known = []) {
  const ticks = {}, done = [], put = [], remove = [], wanted = new Set();
  for (const [n, one] of jobs.entries()) {
    const file = fileOf(project, one.key), old = there.get(file), is = old && readTask(old.text);
    let job = one;
    wanted.add(file);
    // ticked there; or the tick was taken away there, for the same quantity
    if (is && is.done !== known.includes(file) && is.done !== job.done && (is.done || is.buy === job.buy)) {
      ticks[job.key] = is.done ? { buy: is.buy } : null;
      job = { ...job, done: is.done && is.buy === job.buy };   // bought for another quantity: it asks again, with the new one
    }
    if (job.done) done.push(file);
    if (is && is.sum === sumOf(job, name) && is.done === job.done && is.buy === job.buy) continue;
    put.push({ name: file, text: writeTask(job, name, file.slice(0, -4), n + 1, is ? old.text : null), etag: old?.etag ?? null });
  }
  // not on the list any more: what is still open goes; what was bought stays as it is, and is no new tick when the line comes back
  for (const [file, { text, etag }] of there) {
    if (!isOurs(project, file) || wanted.has(file)) continue;
    if (readTask(text)?.done) done.push(file); else remove.push({ name: file, etag });
  }
  return { ticks, done, put, remove };
}
