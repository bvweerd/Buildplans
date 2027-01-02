// Projects in the page: the button in the head, the dialog with the list, and keeping the open project up to date. A design is
// loose (only in the address bar) until it gets a name; from then on every change is saved in its project. The project that is
// open belongs to the page in the history of the tab (history.state): a reload keeps it, a link or another design leaves it.
import { Projects, MAX_NAME, PLACE } from './projects.js';
import { browserStorage, host, key as own, onOtherTab } from './host.js';
import { persist } from './common/shell.js';
import { readLink, writeLink } from './migrate.js';
import { readParams, writeParams } from './params.js';
import { defaultParams } from '../calculate.js';
import { entryOf } from '../designs/load.js';
import { esc, t } from './markup.js';
import { locale } from '../language.js';

const $ = (s) => document.querySelector(s);
/** The link of a project holds every setting: another default later does not change it. */
const fullLink = (design, params) => writeLink(design.id, writeParams(params, {}));

export class ProjectPanel {
  /**
   * @param {any} state
   * @param {{ choose: (design: string, settings?: Record<string, any> | URLSearchParams, id?: string | null) => void, change: (params: Record<string, any>) => void,
   *   flush: () => void, copyLink: () => Promise<boolean>, checklist: import('./checklist.js').Checklist, notice: import('./notice.js').Notice }} app
   */
  constructor(state, app) {
    this.state = state; this.app = app;
    this.projects = new Projects(browserStorage());
    /** base: the link in the project as this tab knows it; shown: the settings here at that moment @type {{ id: string, base: string | undefined, shown: string } | null} */
    this.open = null;
    this.renaming = null;
    /** @type {string | null} */ this.told = null;
    /** another project is open, or none @type {() => void} */ this.opened = () => {};
    /** in Nextcloud: the file of a project goes first @type {((id: string) => Promise<string>) | null} */ this.away = null;
    this.dialog = $('#projectDialog');
    $('#projects').addEventListener('click', () => this.show());
    this.dialog.addEventListener('close', () => app.notice.draw());
    this.dialog.addEventListener('click', (e) => { const b = e.target.closest('[data-do]'); if (b) this.act(b.dataset.do, b.dataset.id); });
    this.dialog.addEventListener('submit', (e) => { e.preventDefault(); const name = e.target.elements.name.value; if (e.target.dataset.id) this.rename(e.target.dataset.id, name); else this.saveNew(name); });
    this.dialog.addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.renaming) { e.preventDefault(); this.act('stop', this.renaming); } });
    onOtherTab((key) => { if (key === null || key.startsWith(PLACE)) this.refresh(); });
  }

  show() { this.renaming = null; this.draw(); this.dialog.showModal(); this.app.notice.draw(); }

  get id() { return this.open?.id ?? null; }
  link() { return fullLink(this.state.design, this.state.params); }
  slot() { return this.open ? `project.${this.open.id}` : `design.${this.state.design.id}`; }

  /** All settings of a stored link of the design on the screen. @param {URLSearchParams} query */
  settings(query) { const o = this.state.design; return { ...defaultParams(o), ...readParams(o, query) }; }
  same(link) { const { id, query } = readLink(link), o = this.state.design; return id === o.id && fullLink(o, this.settings(query)) === this.link(); }

  /** The design on the screen belongs to this project from now on (null: to none). @param {string | null} id */
  use(id) {
    const r = id ? this.projects.get(id) : null;
    this.open = r ? { id, base: this.same(r.link) ? r.link : undefined, shown: this.link() } : null;
    this.app.checklist.use(this.slot());
    this.app.notice.hide('project');
    this.title(); this.app.flush();
  }

  /** Another tab or device changed projects. What is on the screen follows when nothing was changed here; undo brings it back. */
  refresh() {
    const r = this.open && this.projects.get(this.open.id);
    if (r && this.open.base !== undefined && r.link !== this.open.base && this.link() === this.open.shown && !this.same(r.link)) this.takeOver();
    this.keep(); this.title();
    if (this.dialog.open && !this.renaming) this.drawList();
  }

  /** Saves the changes in the open project. @returns {boolean} false: the settings on the screen are not saved anywhere */
  keep() {
    if (!this.open) return false;
    const { notice } = this.app, { id, base, shown } = this.open, r = this.projects.get(id), link = this.link();
    if (r && r.link !== base && this.same(r.link)) { this.open.base = r.link; this.open.shown = link; }
    else if (r?.link === base && link === shown) { /* nothing changed */ }
    else {
      const result = this.projects.save(id, link, base), name = r?.name ?? '';
      if (result === 'gone') {
        this.open = null; this.app.checklist.use(this.slot()); this.title();
        notice.show('gone', t('This project was deleted in another tab or on another device. The design is still here: save it again to keep it.'), [], true);
        return false;
      }
      if (result === 'changed') {
        notice.show('project', t('The settings here are not saved: “{name}” has other settings, for example from another tab.', { name }), [
          { label: t('Save these as a copy'), run: () => this.saveNew(name) }, { label: t('Use the saved settings'), run: () => this.takeOver() }], true);
        return false;
      }
      if (result === 'full') { this.full(); return false; }
      Object.assign(this.open, { base: link, shown: link });
    }
    notice.hide('project');
    return true;
  }

  full() {
    const { notice, copyLink } = this.app;
    notice.show('project', t('Not saved: this browser has no room left or does not allow storage. Delete a project, or keep the link of this design.'),
      [{ label: t('Copy link'), run: async () => notice.show('copied', t(await copyLink() ? 'Copied ✓' : 'Copy failed')) }], true);
  }

  /** The settings another tab saved; undo brings back the ones that were here. */
  takeOver() {
    const r = this.open && this.projects.get(this.open.id);
    if (!r) return;
    const { id, query } = readLink(r.link);
    if (!entryOf(id)) return;
    if (id !== this.state.design.id) { this.app.choose(id, query, this.open.id); return; }
    this.app.change(this.settings(query));
    this.open.base = r.link; this.open.shown = this.link();
  }

  /** The design on the screen becomes a new project and stays open; its ticks go with it. @param {string} name */
  saveNew(name) {
    const { checklist, notice } = this.app, { ticks } = checklist, from = this.open ? null : this.slot(), marks = ticks.read(this.slot());
    const id = this.projects.add(name.trim() || t(this.state.design.name), this.link());
    if (!id) { this.full(); return; }
    if (!host) persist(own('buildplans.persist'));   // ask the browser not to clean it up
    this.use(id);
    if (ticks.write(marks) && from) ticks.write({}, from);
    checklist.paint();
    notice.show('done', t('Saved as “{name}”. From now on every change is saved.', { name: this.projects.get(id)?.name ?? name }));
    if (this.dialog.open) { this.draw(); this.focus('open', id); }
  }

  rename(id, name) {
    if (name.trim() && !this.projects.rename(id, name)) { if (this.projects.get(id)) this.full(); }
    this.act('stop', id); this.title();
  }

  /** The buttons of the dialog. @param {string} what @param {string} id */
  act(what, id) {
    const { projects, app } = this, r = id ? projects.get(id) : null;
    if (what === 'close') this.dialog.close();
    else if (what === 'new') { this.dialog.close(); app.choose(this.state.design.id); }
    else if (what === 'stop') { this.renaming = null; this.draw(); this.focus('rename', id); }
    else if (!r) this.draw();   // deleted in another tab
    else if (what === 'rename') { this.renaming = id; this.drawList(); const f = this.dialog.querySelector('#rename'); f.focus(); f.select(); }
    else if (what === 'open') {
      const { id: design, query } = readLink(r.link);
      if (!entryOf(design)) { app.notice.show('done', t('The design of this project does not exist any more.'), [], true); return; }
      this.dialog.close();
      if (id !== this.id) app.choose(design, query, id);
    } else if (what === 'copy') {
      const copy = projects.add(r.name, r.link);
      if (copy) { this.drawList(); this.focus('open', copy); app.notice.show('done', t('Copied as “{name}”.', { name: projects.get(copy)?.name ?? '' })); } else this.full();
    } else if (what === 'delete' && !this.away) this.remove(id, r);
    else if (what === 'delete') this.away?.(id).then((why) => { const now = projects.get(id); if (why) app.notice.show('done', why, [], true); else if (now) this.remove(id, now); });
  }

  /** @param {string} id @param {import('./projects.js').Project} r */
  remove(id, r) {
    const { checklist, notice } = this.app, { ticks } = checklist, slot = `project.${id}`, marks = ticks.read(slot), wasOpen = id === this.id;
    this.projects.remove(id); ticks.write({}, slot);
    if (wasOpen) { this.use(null); checklist.paint(); }
    this.draw(); this.dialog.querySelector('h2').focus();
    notice.show('done', t('“{name}” deleted.', { name: r.name }), [{ label: t('Undo'), run: () => {
      if (!this.projects.put(id, r)) { this.full(); return; }
      ticks.write(marks, slot);
      if (wasOpen && !this.open && this.same(r.link)) { this.use(id); checklist.paint(); }
      this.draw(); this.focus('open', id);
    } }]);
  }

  focus(what, id) { this.dialog.querySelector(`[data-do="${what}"][data-id="${id}"]`)?.focus(); }

  /** The name of the open project in the head. */
  title() {
    const id = this.id;
    if (id !== this.told) { this.told = id; this.opened(); }
    $('#projectName').textContent = this.open ? this.projects.get(this.open.id)?.name ?? '' : '';
  }

  draw() {
    const r = this.id && this.projects.get(this.id), name = this.projects.freeName(t(this.state.design.name));
    $('#projectNow').innerHTML = r
      ? `<p>${esc(t('Open now: “{name}”. Every change is saved.', { name: r.name }))}</p><button type="button" class="button silent" data-do="new">${t('Start a new design')}</button>`
      : `<form class="nameRow"><label for="newName">${t('Name for this design')}</label><input id="newName" name="name" maxlength="${MAX_NAME}" value="${esc(name)}" autocomplete="off"><button class="button">${t('Save as a project')}</button></form>`;
    this.drawList();
  }

  /** Has this project a file in Nextcloud? @param {string} id */
  inFile(id) { const f = this.projects.file(id); return !!f && !f.gone; }

  drawList() {
    const date = new Intl.DateTimeFormat(locale(), { dateStyle: 'medium', timeStyle: 'short' });
    const list = this.projects.list().filter((r) => !host || r.id === this.id || !this.inFile(r.id));   // in Nextcloud the list is that of the files
    $('#projectList').innerHTML = list.length ? list.map((r) => {
      const button = (what, label) => `<button type="button" class="button silent" data-do="${what}" data-id="${esc(r.id)}" aria-label="${esc(`${label}: ${r.name}`)}">${label}</button>`;
      if (r.id === this.renaming) return `<li><form class="nameRow" data-id="${esc(r.id)}"><label for="rename">${t('New name')}</label><input id="rename" name="name" maxlength="${MAX_NAME}" value="${esc(r.name)}" autocomplete="off"><button class="button">${t('Save')}</button><button type="button" class="button silent" data-do="stop" data-id="${esc(r.id)}">${t('Cancel')}</button></form></li>`;
      const o = entryOf(readLink(r.link).id);
      return `<li${r.id === this.id ? ' class="now"' : ''}><button type="button" class="projectOpen" data-do="open" data-id="${esc(r.id)}"${r.id === this.id ? ' aria-current="true"' : ''}><strong>${esc(r.name)}</strong>
        <small>${o ? `${esc(t(o.name))} · ` : ''}${esc(date.format(r.saved))}</small></button><span class="projectActions">${button('rename', t('Rename'))}${button('copy', t('Duplicate'))}${button('delete', t('Delete'))}</span></li>`;
    }).join('') : host ? '' : `<li class="hint">${t('No projects yet.')}</li>`;
  }
}
