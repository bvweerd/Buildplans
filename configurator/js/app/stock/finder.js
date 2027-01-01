// "What can I make from this?": the designs that the stock is enough for, then those that need a little more. Works in small slices,
// so the page keeps answering while it looks.
import { matchDesign, sortMatches } from '../../analysis/leftover.js';
import { openDialog } from './dialog.js';
import { TypingBox } from './typing.js';
import { entryOf } from '../../designs/load.js';
import { dec, esc, kr, m, section, short, t } from '../markup.js';
import { picture } from '../host.js';

/** A frame has 16 ms; the page gets the rest. */
const SLICE = 8;
/** Lines of what has to be bought that are written out. */
const WRITTEN = 3;
/** @type {Promise<Record<string, import('../../analysis/leftover.js').Need>> | null} */ let needs = null;
const fetchNeeds = () => (needs ??= fetch('timber.json', { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); }).catch((e) => { needs = null; throw e; }));
const pause = () => new Promise((ok) => setTimeout(ok));

/** @param {import('../../analysis/leftover.js').Match} match @param {any} cat */
function toGet({ buy }, cat) {
  const words = buy.slice(0, WRITTEN).map((b) => (b.section ? `${section(b.section)} ${short(t(cat.nameGroup(b.group)))} ${m(b.length)}` : `${t(cat.sheet(b.sheet)?.name ?? b.sheet)} ${b.thickness} × ${b.width} × ${b.length}`) + (b.count > 1 ? ` (${b.count}×)` : ''));
  return words.join(', ') + (buy.length > WRITTEN ? ` ${t('and {n} more', { n: buy.length - WRITTEN })}` : '');
}

export class Finder {
  /** @param {{ store: import('./store.js').StockStore, cat: () => any, choose: (id: string) => void }} app */
  constructor(app) { this.app = app; this.run = 0; this.timer = 0; }

  open() {
    const { dialog, body } = openDialog('finderDialog', t('What can I make from this?')), { store } = this.app;
    this.body = body;
    body.innerHTML = `<label for="finderStock">${t('Your timber: one line per section, lengths in mm')}</label>
      <textarea id="finderStock" rows="4" spellcheck="false" placeholder="45x95 2400, 1200&#10;22x95 3000"></textarea>
      <p id="finderCount" role="status"></p><div id="finderList"></div>
      <p class="hint">${t('Every design at its default sizes. Screws, hardware and finish come on top. After choosing one, the cutting plan uses your stock.')}</p>`;
    const box = /** @type {HTMLTextAreaElement} */ (body.querySelector('textarea'));
    this.box = new TypingBox(box, store);
    const typed = () => { clearTimeout(this.timer); this.timer = 0; this.box.book(); this.search(); };
    box.addEventListener('input', () => { clearTimeout(this.timer); this.timer = window.setTimeout(typed, 250); });
    box.addEventListener('change', () => { if (this.timer) typed(); this.box.end(); });
    body.addEventListener('click', (e) => {
      const b = /** @type {HTMLElement} */ (e.target).closest('[data-id]'); if (!b) return;
      dialog.close(); this.app.choose(/** @type {HTMLElement} */ (b).dataset.id);
    });
    if (!store.items.length) box.focus();
    this.search();
  }

  /** The stock changed while this is open: something came from another tab or device. @param {string} how */
  changed(how) {
    if (how !== 'other' || !this.body?.isConnected || !this.body.closest('dialog[open]')) return;
    this.box.show(); this.search();
  }

  async search() {
    const mine = ++this.run, { store } = this.app, cat = this.app.cat(), stock = store.plan(), count = this.body.querySelector('#finderCount'), list = this.body.querySelector('#finderList');
    list.setAttribute('aria-busy', 'true');
    if (!stock.length) { this.show([], t('Nothing typed yet. Example: 45x95 2400, 1200')); return; }
    let all;
    try { all = Object.entries(await fetchNeeds()); } catch {
      if (mine !== this.run) return;
      this.show([], t('The list of designs could not be loaded. Check the connection.'));
      const again = document.createElement('button'); again.type = 'button'; again.className = 'button'; again.textContent = t('Try again');
      again.addEventListener('click', () => this.search()); list.append(again); return;
    }
    const found = []; let since = performance.now();
    for (const [id, need] of all) {
      if (mine !== this.run) return;
      const hit = entryOf(id) && matchDesign(id, need, cat, stock);
      if (hit) found.push(hit);
      if (performance.now() - since > SLICE) { await pause(); since = performance.now(); }
    }
    if (mine !== this.run || !count.isConnected) return;
    const { whole, nearly } = sortMatches(found);
    const row = (x) => { const o = entryOf(x.id); return `<li><button type="button" data-id="${esc(x.id)}"><img loading="lazy" width="96" height="66" alt="" src="${esc(picture(`gallery/img/${x.id}.jpg`))}"><span class="what"><strong>${esc(t(o.name))}</strong>
      <small>${x.buy.length ? `${esc(t('{n}% is there, still ± {kr} of timber', { n: Math.round(x.share * 100), kr: kr(x.price) }))}<br>${esc(t('Buy:'))} ${esc(toGet(x, cat))}` : esc(x.usedM ? t('Uses {m} m of your timber', { m: dec(x.usedM.toFixed(1)) }) : t('The sheets are there'))}</small></span></button></li>`; };
    this.show([[t('All the timber is there'), whole.map(row)], [t('Nearly: something to buy'), nearly.map(row)]],
      found.length ? t('{n} designs can be made now, {m} more with something extra.', { n: whole.length, m: nearly.length }) : t('No design uses these sizes at its default settings.'));
  }

  /** @param {[string, string[]][]} groups @param {string} text */
  show(groups, text) {
    this.body.querySelector('#finderCount').textContent = text;
    const list = this.body.querySelector('#finderList');
    list.innerHTML = groups.filter(([, rows]) => rows.length).map(([head, rows]) => `<h3>${head}</h3><ul class="items">${rows.join('')}</ul>`).join('');
    list.setAttribute('aria-busy', 'false');
  }
}
