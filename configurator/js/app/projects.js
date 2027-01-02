// The projects this browser keeps: a name, a date and a share link with every setting. Because it is a link, migrate.js also
// reads the projects of an older version. Every project has a key of its own, so tabs with different projects never touch
// each other's; for two tabs with the same one, save() refuses to write over settings this tab has not seen. No DOM.
export const PLACE = 'buildplans.project.';
/** Which file in Nextcloud a project is (sync/cloudProjects.js). */
export const FILE = 'buildplans.file.';
export const MAX_NAME = 80;
/** The last moment a date can hold. */
const LAST = 8.64e15;
/** @param {any} x */
export const isTime = (x) => Number.isFinite(x) && x >= 0 && x <= LAST;
/** "Bench" → "Bench (2)", also when the name is as long as it may be. @param {string} name @param {number} n */
export function numbered(name, n) { const end = ` (${n})`; return name.replace(/ \(\d+\)$/, '').slice(0, MAX_NAME - end.length) + end; }

/** @typedef {{ name: string, made: number, saved: number, link: string, tasks?: string, others?: Record<string, string>, key?: string }} Project
 *   tasks: the list in Nextcloud where its shopping list is; others: those of the people it is shared with; key: what the stock and the tasks know it by,
 *   the same on every device (without it: the id) */

/** @param {string | null} text @returns {Project | null} */
function parse(text) {
  try {
    const r = JSON.parse(text ?? 'null');
    return typeof r?.link === 'string' && r.link ? { name: String(r.name ?? '').slice(0, MAX_NAME), made: isTime(r.made) ? r.made : 0, saved: isTime(r.saved) ? r.saved : 0, link: r.link, ...(typeof r.tasks === 'string' && r.tasks ? { tasks: r.tasks } : {}), ...(r.others && typeof r.others === 'object' ? { others: r.others } : {}), ...(typeof r.key === 'string' && r.key ? { key: r.key } : {}) } : null;
  } catch { return null; }
}

export class Projects {
  /** @param {Storage | null} store @param {() => number} [now] */
  constructor(store, now = Date.now) {
    this.store = store; this.now = now;
    /** something was written or removed here */ this.changed = () => {};
  }

  newId() { return `${this.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`; }
  /** @param {string} id */
  keyOf(id) { return this.get(id)?.key ?? id; }
  /** The project here with this key, other than `id`. @param {string | undefined} key @param {string} [id] */
  withKey(key, id) { return key ? this.list().find((r) => r.id !== id && (r.key ?? r.id) === key) : undefined; }
  /** What is known of its file in Nextcloud (common/cloudsync.js); setFile throws when there is no room. @param {string} id */
  file(id) { try { return JSON.parse(this.store.getItem(FILE + id) ?? 'null'); } catch { return null; } }
  /** @param {string} id @param {any} link */
  setFile(id, link) { if (link) this.store.setItem(FILE + id, JSON.stringify(link)); else this.store.removeItem(FILE + id); }

  /** Every project, the one changed last first. @returns {(Project & { id: string })[]} */
  list() {
    const out = [];
    try {
      for (let i = 0; i < this.store.length; i++) {
        const k = this.store.key(i) ?? '', r = k.startsWith(PLACE) ? parse(this.store.getItem(k)) : null;
        if (r) out.push({ id: k.slice(PLACE.length), ...r });
      }
    } catch { /* blocked: no projects */ }
    return out.sort((a, b) => b.saved - a.saved || a.id.localeCompare(b.id));
  }

  /** @param {string} id */
  get(id) { try { return parse(this.store.getItem(PLACE + id)); } catch { return null; } }

  /** Writes a project as it is (also to put a deleted one back). @param {string} id @param {Project} project @returns {boolean} false: no room, or blocked */
  put(id, project) {
    try { this.store.setItem(PLACE + id, JSON.stringify(project)); } catch { return false; }
    this.changed(); return true;
  }

  /** A new project beside the others. @param {string} name @param {string} link @returns {string | null} its id, null when it could not be saved */
  add(name, link) {
    const id = this.newId(), at = this.now();
    return this.put(id, { name: this.freeName(name), made: at, saved: at, link }) ? id : null;
  }

  /**
   * Saves other settings in a project.
   * @param {string} id @param {string} link
   * @param {string | undefined} base the link in the project as this tab knows it
   * @returns {'saved' | 'full' | 'gone' | 'changed'} gone: deleted; changed: another tab saved something else meanwhile
   */
  save(id, link, base) {
    const r = this.get(id);
    if (!r) return 'gone';
    if (r.link !== base) return 'changed';
    return this.put(id, { ...r, saved: this.now(), link }) ? 'saved' : 'full';
  }

  /** @param {string} id @param {string} name @returns {boolean} */
  rename(id, name) { const r = this.get(id); return !!r && this.put(id, { ...r, name: this.freeName(name, id) }); }

  /** @param {string} id */
  remove(id) { try { this.store.removeItem(PLACE + id); this.store.removeItem(FILE + id); } catch { return; } this.changed(); }

  /** The name, with a number behind it when another project has it: "Bench (2)". @param {string} name @param {string} [id] this project's own name does not count */
  freeName(name, id) {
    const used = new Set(this.list().filter((r) => r.id !== id).map((r) => r.name)), first = name.trim().slice(0, MAX_NAME);
    if (!used.has(first)) return first;
    for (let n = 2; ; n++) if (!used.has(numbered(first, n))) return numbered(first, n);
  }
}
