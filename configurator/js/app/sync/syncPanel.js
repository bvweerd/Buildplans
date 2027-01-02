// Where projects and stock are kept besides this browser: the part under the list of projects, and the cloud in the head. Inside
// Nextcloud every project is a file in the user's own Files, and the stock is one beside them, by itself; on the public site one file somebody chooses.
import { Sync } from './sync.js';
import { LocalCopy, memoryIn } from './local.js';
import { cloudProjects, FILES } from './cloudProjects.js';
import { Server, NextcloudFile, PLACE } from './nextcloud.js';
import { DiskFile, canKeepFile, chooseFile, rememberFile, rememberedFile } from './diskFile.js';
import { emptyDoc, readFile, writeFile, FileError, FILE_NAME } from './file.js';
import { merge } from './merge.js';
import { Projects } from '../projects.js';
import { browserStorage, host } from '../host.js';
import { locale } from '../../language.js';
import { esc, t } from '../markup.js';

const $ = (s) => document.querySelector(s);
const TAKEN = 'buildplans.taken';
/** These stay until somebody does something. */
const PROBLEMS = ['login', 'full', 'refused', 'permission', 'damaged', 'newer', 'room'];

/** The server around this page; the page around the frame has the token of the session. */
export const server = host && !host.direct && new Server({ uid: host.uid, dav: host.dav, page: { token: () => window.parent.document.head.dataset.requesttoken ?? '', renew: host.dav.replace(/remote\.php\/dav$/, 'index.php/csrftoken') } });

/** @param {import('./sync.js').Status} status @param {string} file */
function textOf(status, file) {
  switch (status) {
    case 'saving': return t('Saving…');
    case 'saved': return t('Saved in {file}', { file });
    case 'offline': return t('Not saved in Nextcloud yet: there is no connection. Everything is safe in this browser and goes there later.');
    case 'busy': return t('{file} cannot be reached now. Everything is safe in this browser; it is tried again by itself.', { file });
    case 'login': return t('Nextcloud wants you to log in again. Your projects are safe in this browser until then.');
    case 'full': return t('There is no room for {file}. Your projects are safe in this browser.', { file });
    case 'refused': return t('Nextcloud does not allow saving {file}. Your projects are safe in this browser.', { file });
    case 'permission': return t('The browser wants to know again if this page may use {file}.', { file });
    case 'damaged': return t('{file} is not a file with projects of this page, or it is damaged. Nothing was changed in it. Move or rename it and load this page again.', { file });
    case 'newer': return t('{file} was saved by a newer version of this page. Load this page again.', { file });
    default: return t('This browser has no room left for the projects in {file}.', { file });
  }
}

export class SyncPanel {
  /** @param {{ panel: import('../projectPanel.js').ProjectPanel, stock: import('./local.js').Stock | null, notice: import('../notice.js').Notice }} app */
  constructor({ panel, stock, notice }) {
    this.panel = panel; this.notice = notice; this.stock = stock;
    /** in Nextcloud: the projects as files @type {ReturnType<typeof cloudProjects> | null} */ this.cloud = null;
    this.local = new LocalCopy(panel.projects, stock, () => panel.refresh());
    this.memory = memoryIn(browserStorage());
    /** @type {Sync | null} */ this.sync = null;
    this.file = '';
    /** projects and file are the same now @type {() => void} */ this.onSaved = () => {};
    /** @type {DiskFile | null} */ this.disk = null;
    this.el = $('#sync');
    this.el.addEventListener('click', (e) => { const b = e.target.closest('[data-sync]'); if (b) this.act(b.dataset.sync); });
    this.el.addEventListener('change', (e) => { if (e.target.type === 'file' && e.target.files[0]) this.openCopy(e.target.files[0]); });
    if (!host) $('#cloud').addEventListener('click', () => $('#projects').click());
    panel.projects.changed = () => this.changed();
    stock?.onChange((how) => { if (how !== 'other') this.changed(); });
    window.addEventListener('pagehide', () => this.sync?.last());
    window.addEventListener('beforeunload', (e) => {
      if (!this.sync?.asks()) return;
      e.preventDefault(); this.sync.run(); if (!host) $('#cloud span').textContent = t('Not saved yet');
    });
    this.draw();
  }

  /** @param {{ choose: any, flush: () => void, fresh: boolean }} app fresh: the address asks for no design */
  async begin({ choose, flush, fresh }) {
    if (host) {
      this.cloud = cloudProjects({ panel: this.panel, choose, flush, shown: () => this.done() });
      if (server) this.start(new NextcloudFile(server), PLACE);   // the app of a phone gives only the plans: there the stock stays on the phone
      if (fresh && !this.panel.projects.list().length) await this.cloud.first();
      this.draw(); await this.cloud.begin();
    }
    else if (canKeepFile()) { const handle = await rememberedFile(); if (handle) this.keepIn(new DiskFile(handle)); }
  }

  /** @param {import('./sync.js').Source} source @param {string} file */
  start(source, file) {
    this.file = file;
    this.sync = new Sync({ source, stock: !!host, local: host ? this.onlyStock() : this.local, memory: this.memory, show: (s) => this.show(s) });
    this.sync.watch(); this.sync.run();
  }
  onlyStock() { return (this.inFile = new LocalCopy(null, this.stock)); }
  /** @param {DiskFile} disk */
  keepIn(disk) { this.disk = disk; this.start(disk, disk.name); }

  /** Something changed here; not when it came from the file. */
  changed() {
    this.cloud?.changed();
    if (this.sync && !this.local.applying && !this.inFile?.applying) { if (!PROBLEMS.includes(this.sync.status)) this.sync.show('saving'); this.sync.soon(); }
  }
  /** For the tasks (tasks/taskPanel.js): is everything saved, save it soon, save it now. */
  get saved() { return this.sync?.status === 'saved' && (!this.cloud || this.cloud.state() === 'saved'); }
  soon() { this.sync?.soon(); }
  async run() { await Promise.all([this.sync?.run(), this.cloud?.saveAll()]); }
  /** the tasks look for themselves if the open project is saved too; those of a deleted one go without an open project */
  done() { if (this.sync?.status === 'saved') this.onSaved(); }

  /** @param {import('./sync.js').Status} status */
  show(status) {
    const cloud = $('#cloud'), text = textOf(status, this.file);
    if (!host) {   // there it is about the open project (common/cloudmenu.js)
      cloud.hidden = false; cloud.dataset.state = status; cloud.title = text;
      cloud.querySelector('span').textContent = { saved: t('Saved'), saving: t('Saving…') }[status] ?? t('Not saved yet');
    }
    if (PROBLEMS.includes(status)) this.notice.show('sync', text, this.actions(status), true); else this.notice.hide('sync');
    this.draw();
    if (status === 'saved') this.done();
  }
  actions(status) {
    if (status === 'login') return [{ label: t('Log in'), run: () => window.open(host?.files, '_blank', 'noopener') }];
    if (status === 'permission') return [{ label: t('Go on with {file}', { file: this.file }), run: () => this.act('allow') }];
    return [];
  }

  draw() {
    const on = this.sync, button = (what, text) => `<button type="button" class="button silent" data-sync="${what}">${esc(text)}</button>`;
    const time = on?.at ? new Intl.DateTimeFormat(locale(), { timeStyle: 'short' }).format(on.at) : '', before = this.before();
    const says = on ? `<p role="status"><strong>${esc(textOf(on.status, this.file))}</strong>${on.status === 'saved' ? ` · ${esc(time)}` : ''}</p>` : '';
    const hint = host ? t('Every project is a file in the folder {folder} of your own Nextcloud, and your stock is a file beside them. Every device where you open this app works with the same ones.', { folder: FILES.folder })
      : on ? t('Your projects and your stock are in this file too. Every device that opens the same file, for example in a folder that Nextcloud synchronises, works with the same ones.')
        : t('Projects are kept in this browser only. Clearing the browser data removes them; a copied link is a way to keep or share a design.');
    const all = this.cloud ? button('files', t('All my projects')) : '', choose = host || on || !canKeepFile() ? '' : button('new', t('Keep them in a new file')) + button('choose', t('Use a file that is there'));
    const focus = /** @type {HTMLElement | null} */ (document.activeElement)?.dataset?.sync;
    this.el.innerHTML = `<h3>${esc(t('Where your projects are kept'))}</h3>${says}<p class="hint">${esc(hint)}</p><p class="syncActions">${on?.status === 'permission' ? button('allow', t('Go on with {file}', { file: this.file })) : ''}${all}${choose}
      ${button('save', t('Save as a file'))}<label class="button silent" for="syncOpen">${esc(t('Open a file'))}</label><input type="file" id="syncOpen" class="unseen" accept=".json,application/json">
      ${before.length ? button('before', t('Take over {n} projects that this browser kept before', { n: before.length })) : ''}${this.disk ? button('stop', t('Stop using this file')) : ''}</p>`;
    if (focus) this.el.querySelector(`[data-sync="${focus}"]`)?.focus();
  }

  /** @param {string} what */
  async act(what) {
    if (what === 'files') { $('#projectDialog').close(); this.cloud?.menu(); }
    else if (what === 'save') this.saveCopy();
    else if (what === 'before') this.takeBefore();
    else if (what === 'allow') { if (await this.disk?.allow()) this.sync?.run(); }
    else if (what === 'stop') this.disconnect();
    else {
      const handle = await chooseFile(what === 'new');
      if (!handle) return;
      this.memory.forget();
      const disk = new DiskFile(handle);
      if (!await disk.allow()) return;
      await rememberFile(handle).catch(() => {});   // then it has to be chosen again the next time
      this.keepIn(disk);
    }
  }

  /** The file stays as it is, and so does everything in this browser. */
  disconnect() {
    this.sync?.stop(); this.sync = null; this.disk = null; this.memory.forget(); rememberFile(null).catch(() => {});
    this.notice.hide('sync'); $('#cloud').hidden = true; this.draw(); $('#projectDialog h2').focus();
  }

  saveCopy() {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([writeFile(this.local.read())], { type: 'application/json' })); a.download = FILE_NAME;
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  /** What is in the file comes beside what is here. @param {File} file */
  async openCopy(file) {
    try { this.add(readFile(await file.text())); }
    catch (e) { if (!(e instanceof FileError)) throw e; this.notice.show('done', textOf(/** @type {any} */ (e.kind), file.name), [], true); }
    this.draw();
  }
  /** A project that is here under another id (its file was opened from Nextcloud) is the same one. @param {import('./file.js').Doc} doc @returns {import('./file.js').Doc} */
  known(doc) {
    const { projects } = this.panel, all = Object.entries(doc.projects), taken = new Set(all.map(([id]) => id));
    return { ...doc, projects: Object.fromEntries(all.map(([id, p]) => { const here = projects.withKey(p.key ?? id, id); return [here && !projects.get(id) && !taken.has(here.id) ? here.id : id, p]; })) };
  }
  /** @param {import('./file.js').Doc} doc */
  add(doc) {
    const now = this.local.read(), to = merge(emptyDoc(), now, this.known(doc)), n = Object.keys(to.projects).length - Object.keys(now.projects).length;
    const room = this.local.apply(to, now);
    this.changed();
    this.notice.show('done', room ? t('{n} projects added. What you had is still there.', { n }) : textOf('room', this.file || FILE_NAME), [], !room);
  }

  /** Projects of this browser from before it was known whose they are (the page on the same address, without an account). */
  before() {
    if (!host) return [];
    try { return localStorage.getItem(TAKEN) ? [] : new Projects(localStorage).list(); } catch { return []; }
  }
  takeBefore() {
    this.add({ ...emptyDoc(), projects: Object.fromEntries(this.before().map(({ id, ...p }) => [id, p])) });
    localStorage.setItem(TAKEN, '1'); this.draw();
  }
}
