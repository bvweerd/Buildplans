// Inside Nextcloud: the projects of this browser as plans for common/cloudmenu.js, which keeps each of them in step with a file.
import { cloudMenu } from '../common/cloudmenu.js';
import { host } from '../common/host.js';
import { readLink } from '../migrate.js';
import { t } from '../markup.js';
import { numbered } from '../projects.js';
import { cleanProject, fromFile, toFile } from './projectFile.js';

/** How the files of this app are called in Nextcloud. */
export const FILES = { ext: '.buildplans.json', folder: 'Buildplans' };

/**
 * @param {{ panel: import('../projectPanel.js').ProjectPanel, choose: (design: string, settings: URLSearchParams, id: string) => Promise<void>, flush: () => void, shown: (state: string) => void }} app
 */
export function cloudProjects({ panel, choose, flush, shown }) {
  const { projects } = panel, uid = host?.uid ?? '';
  /** the code of the design of this project is on its way: it is the open one already @type {string | null} */ let going = null;
  const at = () => { const id = going ?? panel.id; return id && projects.get(id) ? id : null; };
  const read = (/** @type {string} */ id) => { const r = projects.get(id); return r && toFile(id, r, uid); };
  /** @param {string} id */
  async function open(id) {
    const r = projects.get(id); if (!r) return;
    const { id: design, query } = readLink(r.link);
    going = id;
    try { await choose(design, query, id); } finally { if (going === id) { going = null; cloud.changed(); } }
  }
  /** Of two files with one key (a copy made in Files) the oldest keeps it, on every device. @param {any} meta @param {{ id: string }} other a project here */
  const first = (meta, other) => { const f = cloud.link(other.id); return !f || f.gone || Number(meta?.id) <= Number(f.id); };
  /** As a project of its own. @param {any} r */
  const alone = (r, /** @type {string} */ key) => { delete r.tasks; delete r.others; delete r.id; r.key = key; return r; };
  const room = (/** @type {boolean} */ ok) => { if (!ok) { panel.full(); throw new Error('This browser has no room left.'); } };

  const cloud = cloudMenu({
    button: /** @type {HTMLElement} */ (document.querySelector('#cloud')), ...FILES, shown, loose: () => t('Save this design as a project, under Projects: then it is a file too.'),
    plans: {
      id: at, project: () => read(/** @type {string} */ (at())), read, keep: flush, clean: cleanProject, open,
      list: () => projects.list().map(({ id, name }) => ({ id, name })),
      take: (p, meta) => {
        const id = /** @type {string} */ (at()), r = fromFile(p, uid), other = projects.withKey(r.key, id), own = !!other && !first(meta, other);
        if (own) { const k = projects.keyOf(id); alone(r, k === r.key ? projects.newId() : k); } else if (other) cloud.within(other.id, () => room(projects.put(other.id, alone(other, projects.newId()))));
        room(projects.put(id, r)); panel.refresh(); return own;
      },
      add: (p, meta) => {
        const r = fromFile(p, uid), id = projects.newId(), old = projects.withKey(r.key), own = !!old && !first(meta, old);
        // the stock and the tasks belong to the one whose file this is; the other goes on as a project of its own
        if (own) alone(r, id);
        room(projects.put(id, { ...r, key: r.key ?? id }));
        if (old && !own) cloud.within(old.id, () => room(projects.put(old.id, { ...alone(old, projects.newId()), name: projects.freeName(old.name, old.id) })));
        open(id); return own;
      },
      // it leaves a file that is there: the stock and the tasks stay with that one
      apart: (id, link) => { const r = projects.get(id); if (r && !link?.gone) { room(projects.put(id, { ...alone(r, projects.newId()), name: projects.freeName(numbered(r.name, 2), id) })); panel.title(); } },
      link: (id) => projects.file(id), setLink: (id, link) => projects.setFile(id, link),
      busy: () => !!going || !!document.querySelector('dialog[open]'), fresh: () => panel.act('new', ''),
    },
  });

  /** Before a project is deleted here: its file goes to the trash bin of Files. @param {string} id @returns {Promise<string>} why not; empty: it is gone */
  panel.away = (id) => cloud.queue(async () => {
    const l = cloud.link(id);
    if (!l || l.gone) return '';
    if (l.readonly) return t('You may look at this project, but not delete it.');
    try {
      const m = await cloud.cloud.find(l);
      return !m || await cloud.cloud.remove(m.path, l.rev) ? '' : t('Not deleted: this project was changed somewhere else. Look at it first.');
    } catch (e) {
      console.warn('Nextcloud', e);
      if (e.status === 401) return t('Nextcloud wants you to log in again. Your projects are safe in this browser until then.');
      if (e.status === 403) return t('You may look at this project, but not delete it.');
      return t('Not deleted: Nextcloud cannot be reached now. Try again later.');
    }
  });
  panel.opened = cloud.changed;
  return cloud;
}
