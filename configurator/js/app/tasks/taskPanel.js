// Inside Nextcloud: the shopping list of a project in a list of tasks of the user. Off until somebody sends it; from then on it follows
// the design, and what is ticked off there counts as bought here. What was bought goes into the stock only after a yes. Every time the
// projects are saved the tasks follow (sync/): so the list is made of the newest settings, never of old ones on a screen that lags behind.
import { compareTasks, doneIn, fileOf, knownDone, readTask } from './ical.js';
import { bookBought, again, standing } from './bought.js';
import { shoppingLines } from './shopping.js';
import { TaskLists, OWN_NAME } from './lists.js';
import { SourceError } from '../sync/sync.js';
import { storage } from '../state.js';
import { detail, quantity, title } from '../stock/names.js';
import { openDialog } from '../stock/dialog.js';
import { esc, t } from '../markup.js';
import { locale } from '../../language.js';

const NEW = '+', DAYS = 60;
const $ = (s) => /** @type {any} */ (document.querySelector(s));
/** @typedef {import('../projects.js').Project} Project */

export class TaskPanel {
  /** @param {any} state @param {{ server: import('../sync/nextcloud.js').Server, file: import('../sync/syncPanel.js').SyncPanel, panel: import('../projectPanel.js').ProjectPanel, checklist: import('../checklist.js').Checklist, notice: import('../notice.js').Notice }} app */
  constructor(state, { server, file, panel, checklist, notice }) {
    this.state = state; this.file = file; this.panel = panel; this.checklist = checklist; this.notice = notice;
    this.lists = new TaskLists(server);
    /** our tasks as they were at a version of the list @type {{ project: string, list: string, version: string, there: import('./ical.js').There } | null} */ this.seen = null;
    /** @type {Promise<any>} one thing at a time */ this.chain = Promise.resolve();
    this.told = '';
    checklist.ticks.changed = () => this.soon(); file.onSaved = () => { this.sync(); };
    $('#tasksOpen').hidden = false;
    $('#tasksOpen').addEventListener('click', () => this.open());
  }

  soon() { this.file.soon(); }
  /** What the tasks and the stock know a project by: the same on every device. @param {string} id */
  key(id) { return this.panel.projects.keyOf(id); }
  /** Is this project open, saved, and is what the screen shows its newest version, calculated? @param {string} id */
  steady(id) { const p = this.project; return this.file.saved && this.id === id && !!p && !this.state.loading && !!document.body.dataset.ready && this.panel.same(p.link); }
  /** Saves first. @param {string} id */
  async settle(id) {
    for (let i = 0; i < 5; i++) { await this.file.run(); if (this.steady(id)) return; await new Promise((ok) => setTimeout(ok, 300)); }
    throw new SourceError('busy');
  }
  /** @template T @param {() => Promise<T>} fn @returns {Promise<T>} */
  queue(fn) { const r = this.chain.then(fn); this.chain = r.catch(() => {}); return r; }

  get id() { return this.panel.id; }
  /** @returns {Project | null} the open project */
  get project() { return this.id ? this.panel.projects.get(this.id) : null; }
  /** When this project was made, unless it is going to be made once more. @param {string} id */
  made(id) { return standing(this.state.stock, this.key(id)); }
  slot(id) { return `project.${id}`; }
  lines() { const { res, cat, stock } = this.state; return this.id ? shoppingLines(res, cat, stock.items, this.checklist.ticks.read(this.slot(this.id))) : []; }

  /** Brings the open project and its tasks together, and takes away the tasks of projects that are gone. */
  sync() {
    return this.queue(async () => {
      try { await this.clean(); await this.both(); if (this.told) { this.told = ''; this.notice.hide('tasks'); } }
      catch (e) {
        const kind = /** @type {any} */ (e).kind;
        if (!kind) throw e;
        if (kind !== 'login' && kind !== 'offline' && this.told !== kind) { this.told = kind; this.notice.show('tasks', t('The shopping list in your tasks could not be brought up to date. It is tried again by itself.'), [], true); }   // those two are said by the saving of projects
      }
    });
  }

  /** @returns {Promise<boolean>} false: not now; the next time the projects are saved it is done */
  async both() {
    const { id, project: p } = this;
    if (!id || !p || !this.steady(id)) return false;
    const key = this.key(id);
    if (!p.tasks) { this.remember(id, null); return true; }
    if (this.made(id)) return true;   // it is made: what was ticked off stays ticked off
    const version = await this.lists.version(p.tasks);
    if (version === null) { this.setList(id, undefined); this.notice.show('tasks', t('The list with the tasks of this project is gone, so its shopping list is no longer kept there.')); return true; }
    const same = this.seen?.project === id && this.seen.list === p.tasks && this.seen.version === version;
    const there = same && this.seen ? this.seen.there : await this.lists.tasks(p.tasks, key);
    if (!this.steady(id) || this.project?.tasks !== p.tasks) return false;
    const lines = this.lines(), last = this.kept()[id], c = compareTasks(key, this.project?.name ?? p.name, there, lines, knownDone(last?.list === p.tasks ? last : undefined, there)), { ticks } = this.checklist, changed = Object.entries(c.ticks);
    const before = ticks.read(this.slot(id)), marks = { ...before };
    // bought, and in the stock by now (booked on another device): the tick has done its work, and must not count for a next time
    for (const line of Object.keys(marks)) if (c.done.includes(fileOf(key, line)) && !lines.some((l) => l.key === line)) delete marks[line];
    if (changed.length || Object.keys(marks).length !== Object.keys(before).length) {
      for (const [line, tick] of changed) if (tick) marks[line] = { buy: tick.buy, title: lines.find((l) => l.key === line)?.name ?? line }; else delete marks[line];
      this.checklist.kept(ticks.write(marks, this.slot(id))); this.checklist.paint();
      const n = changed.filter(([, x]) => x).length;
      if (n) this.notice.show('bought', t('Ticked off in your tasks: {n}. They count as bought here.', { n }), [{ label: t('Put in the stock…'), run: () => this.open() }]);
    }
    this.seen = { project: id, list: p.tasks, version, there };
    if (c.put.length || c.remove.length) {
      this.remember(id, { list: p.tasks, key, done: doneIn(key, there), sent: Object.fromEntries(c.put.map((x) => [x.name, !!readTask(x.text)?.done])) });
      this.seen = null;   // what is written now is read again the next time
      if (!await this.lists.put(p.tasks, c.put)) return false;   // somebody was there in the meantime: compared again the next time
      await this.lists.remove(p.tasks, c.remove);
    }
    this.remember(id, { list: p.tasks, key, done: c.done });
    return true;
  }

  /** The list of a project, kept with the project so that every device knows it. @param {string} id @param {string | undefined} list */
  setList(id, list) { const p = this.panel.projects.get(id); if (p) { const { tasks: _, ...rest } = p; this.panel.projects.put(id, list ? { ...rest, tasks: list } : rest); } }
  /** What this device knows of the tasks: their list, also when the project is gone, and which were done; sent: what was written without an answer yet. @returns {Record<string, { list: string, key?: string, done: string[], sent?: Record<string, boolean> }>} */
  kept() { return storage.read('tasks', {}); }
  /** @param {string} id @param {{ list: string, key?: string, done: string[], sent?: Record<string, boolean> } | null} what */
  remember(id, what) { const { [id]: old, ...all } = this.kept(); if (JSON.stringify(old ?? null) !== JSON.stringify(what)) storage.write('tasks', what ? { ...all, [id]: what } : all); }
  async clean() {
    for (const [id, { list, key = id }] of Object.entries(this.kept())) {
      if (this.panel.projects.get(id)) continue;
      if (await this.lists.version(list) !== null) await this.take(list, key, false);
      this.remember(id, null);
    }
  }
  /** Takes our tasks of a project off a list. @param {string} list @param {string} key @param {boolean} all also what was bought */
  async take(list, key, all) {
    const there = await this.lists.tasks(list, key), gone = compareTasks(key, '', there, []).remove;
    await this.lists.remove(list, all ? [...there].map(([name, { etag }]) => ({ name, etag })) : gone);
    this.seen = null;
  }

  /** All our tasks of a project go; what was ticked off there since the last time comes along first. @param {string} list @param {string} id */
  async leave(list, id) { await this.both(); if (await this.lists.version(list) !== null) await this.take(list, this.key(id), true); }

  // ---------- the dialog ----------
  async open() {
    const { body, dialog } = openDialog('tasksDialog', t('Shopping list in Tasks')), { id, project: p } = this;
    if (!id || !p) { body.innerHTML = `<p>${esc(t('First save this design with a name, under Projects. Then its shopping list can go to your tasks.'))}</p>`; return; }
    body.innerHTML = `<p role="status">${esc(t('Loading…'))}</p>`;
    /** @type {{ id: string, name: string }[]} */ let lists;
    try { lists = await this.lists.all(); } catch { body.innerHTML = `<p class="message warning">${esc(t('Nextcloud cannot be reached now. Try again later.'))}</p>`; return; }
    if (!dialog.open || this.id !== id) return;
    const on = lists.find((l) => l.id === p.tasks), first = on?.id ?? storage.read('taskList', NEW), own = lists.some((l) => l.name === OWN_NAME);
    const made = this.made(id), day = made ? new Intl.DateTimeFormat(locale(), { dateStyle: 'medium' }).format(made.at) : '';
    const options = [...(own ? [] : [{ id: NEW, name: t('A new list: {name}', { name: OWN_NAME }) }]), ...lists];
    const choice = options.some((l) => l.id === first) ? first : lists.find((l) => l.name === OWN_NAME)?.id ?? options[0]?.id;
    if (made && on) {
      body.innerHTML = `<p>${esc(t('You made “{name}” on {day}. Its shopping list in your tasks stays as it was.', { name: p.name, day }))}</p>
        <div class="actions"><button type="button" class="button" id="tasksAgain">${esc(t('Make it once more'))}</button><button type="button" class="button silent" id="tasksStop">${esc(t('Take it out of my tasks'))}</button></div>
        <p class="hint">${esc(t('For another one the list shows again what you have to buy, less what is in your stock.'))}</p>${this.boughtHtml(id)}`;
      body.querySelector('#tasksAgain')?.addEventListener('click', () => this.again(id));
      body.querySelector('#tasksStop')?.addEventListener('click', () => this.stop(id));
      return;
    }
    body.innerHTML = `${made ? `<p>${esc(t('You made “{name}” on {day}. This list is for another one.', { name: p.name, day }))}</p>` : ''}<p>${esc(on ? t('The shopping list of “{name}” is in your tasks, in the list “{list}”, and follows the design.', { name: p.name, list: on.name })
      : t('Puts what you still have to buy for “{name}” in your tasks, one line for each thing. What is in your stock is left out.', { name: p.name }))}</p>
      <form class="nameRow"><label for="taskList">${esc(t('List'))}</label><select id="taskList" name="list">${options.map((l) => `<option value="${esc(l.id)}"${l.id === choice ? ' selected' : ''}>${esc(l.name)}</option>`).join('')}</select>
        <button class="button${on ? ' silent' : ''}"${on ? ' disabled' : ''}>${esc(on ? t('Move to this list') : t('Send the shopping list'))}</button>${on ? `<button type="button" class="button silent" id="tasksStop">${esc(t('Take it out of my tasks'))}</button>` : ''}</form>
      <p class="hint">${esc(t('Tick a line off in the shop, on a phone in any app that reads your Nextcloud tasks (CalDAV): it counts as bought here the next time this project is open. To see the list in Nextcloud itself, the app Tasks has to be installed there.'))}</p>${this.boughtHtml(id)}`;
    body.querySelector('form')?.addEventListener('submit', (e) => { e.preventDefault(); this.send(id, body.querySelector('select')?.value ?? NEW); });
    body.querySelector('select')?.addEventListener('change', (e) => { const b = body.querySelector('form button'); if (on) /** @type {HTMLButtonElement} */ (b).disabled = /** @type {HTMLSelectElement} */ (e.target).value === on.id; });
    body.querySelector('#tasksStop')?.addEventListener('click', () => this.stop(id));
    body.querySelector('#bookBought')?.addEventListener('click', () => this.book(id, body));
  }
  busy() { for (const b of document.querySelectorAll('#tasksDialog .body button')) /** @type {HTMLButtonElement} */ (b).disabled = true; }

  /** The tasks open again for another one. @param {string} id */
  startAgain(id) { again(this.state.stock, this.key(id)); this.checklist.kept(this.checklist.ticks.write({}, this.slot(id))); this.checklist.paint(); }
  /** @param {string} id */
  async again(id) {
    this.busy(); this.startAgain(id);
    await this.queue(async () => { await this.settle(id); await this.both(); }).catch((e) => { if (!e.kind) throw e; });   // otherwise the next time the projects are saved
    this.notice.show('tasks', t('The shopping list follows the design again, for another one.'));
    await this.open();
  }

  /** @param {string} id @param {string} choice */
  async send(id, choice) {
    if (this.file.cloud?.state() === 'readonly') { this.notice.show('tasks', t('You may only look at this project, so its shopping list cannot be kept with it. Save it as a file of your own first: press the cloud at the top.'), [], true); return; }
    this.busy();
    if (this.made(id)) this.startAgain(id);
    try {
      await this.queue(async () => {
        await this.settle(id);
        const list = choice === NEW ? await this.lists.create() : choice, old = this.project?.tasks;
        if (old && old !== list) { await this.leave(old, id); this.remember(id, null); }
        storage.write('taskList', list); this.setList(id, list); this.seen = null;
        await this.settle(id);
        if (!await this.both()) throw new SourceError('busy');
      });
      this.notice.show('tasks', t('The shopping list is in your tasks and follows this design.'));
    } catch (e) { if (!(/** @type {any} */ (e).kind)) throw e; this.notice.show('tasks', t('The shopping list could not be put in your tasks. Try again later.'), [], true); }
    await this.open();
  }
  /** @param {string} id */
  async stop(id) {
    this.busy();
    try {
      await this.queue(async () => { await this.settle(id).catch(() => {}); const list = this.panel.projects.get(id)?.tasks; if (list) await this.leave(list, id); this.setList(id, undefined); this.remember(id, null); });
      this.notice.show('tasks', t('The shopping list is out of your tasks. What you put there yourself is still there.'));
    } catch (e) { if (!(/** @type {any} */ (e).kind)) throw e; this.notice.show('tasks', t('Nextcloud cannot be reached now. Try again later.'), [], true); }
    await this.open();
  }

  // ---------- what was bought, into the stock ----------
  /** Ticked, and not in the stock yet: a receipt that was booked counts as stock, so its lines are not here. */
  bought() { return this.lines().filter((l) => l.done); }
  /** @param {string} id */
  boughtHtml(id) {
    const { cat, stock } = this.state, lines = this.made(id) ? [] : this.bought(), date = new Intl.DateTimeFormat(locale(), { dateStyle: 'medium' });
    const row = (i) => `<strong>${esc(title(i, cat))}</strong><small>${esc(detail(i, cat))}</small>`;
    const before = stock.bookings.filter((b) => b.in.length && !stock.undone(b.id) && ((b.what === 'add' && b.key === `project:${this.key(id)}`) || (b.what === 'receipt' && b.at > Date.now() - DAYS * 86400000)));
    if (!lines.length && !before.length) return '';
    return `${lines.length ? `<h3>${esc(t('Bought, not in your stock yet'))}</h3><p class="hint">${esc(t('Put each purchase in the stock once: here, or with the receipt. If you are going to scan the receipt, leave it to that.'))}</p>
      <ul class="items">${lines.map((l) => `<li><label><input type="checkbox" checked value="${esc(l.key)}"><span class="what">${row(l.item)}</span><span class="buy">${esc(quantity(l.item))}</span></label></li>`).join('')}</ul>
      <div class="actions"><button type="button" class="button" id="bookBought">${esc(t('Put in the stock'))}</button></div>` : ''}
      ${before.length ? `<details class="extra"${lines.length ? ' open' : ''}><summary>${esc(t('Put in the stock before, for this project or with a receipt'))}</summary><ul class="items">${before.flatMap((b) => b.in.map((i) => `<li><span class="what">${row(i)}<small>${esc(date.format(b.at))}${b.what === 'receipt' ? ` · ${esc(t('receipt'))}` : ''}</small></span><span class="buy">${esc(quantity(i))}</span></li>`)).join('')}</ul></details>` : ''}`;
  }

  /** @param {string} id @param {HTMLElement} body */
  book(id, body) {
    const { ticks } = this.checklist, chosen = [...body.querySelectorAll('.items input:checked')].map((x) => /** @type {HTMLInputElement} */ (x).value);
    const lines = this.bought().filter((l) => chosen.includes(l.key)), marks = { ...ticks.read(this.slot(id)) };
    bookBought(this.state.stock, this.key(id), this.project?.name ?? '', lines);
    for (const l of lines) delete marks[l.key];   // it is in the stock now: the tick must not count for a next purchase
    this.checklist.kept(ticks.write(marks, this.slot(id))); this.checklist.paint();
    this.notice.show('tasks', t('In the stock: {n} lines.', { n: lines.length }));
    this.open();
  }
}
