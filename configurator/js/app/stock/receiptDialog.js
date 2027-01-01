// The dialog that turns a receipt into items for the stock: a photo or pasted text, then every line to check and correct, then
// onBook(items). Lines that are not certain are not ticked and say why. The photo and the text stay in the browser and are not
// kept; the text that is read from a photo is not shown, because a receipt also holds the card and the customer.
import { currentCurrency } from '../../currency.js';
import { dec, esc, section } from '../markup.js';
import { title } from './names.js';
import { parseReceipt } from './receipt.js';

/** @typedef {import('./receipt.js').Item} Item */
/** @typedef {{ raw: string, why: string[], use: boolean, options: { name: string, item: any }[], pick: number, item: any }} Row item: as corrected by the person */

const num = (/** @type {string} */ s) => Number(String(s).trim().replace(',', '.'));
const KIND_ONLY = /** @type {const} */ ({ timber: ['size', 'length'], sheet: ['size', 'width', 'length'], hardware: [], finish: [] });

/** @param {any} cat @param {(s: string, v?: any) => string} t @returns {(i: Item) => string} the name of an item in the list */
const namer = (cat, t) => (i) => {
  if (i.kind === 'timber') return i.size ? `${section(i.size)} · ${i.group ? t(cat.nameGroup(i.group)) : t('kind of wood not known')}` : t('Another board: fill in the size');
  if (i.kind === 'sheet') return `${t(cat.nameGroup(i.id))}${i.size ? ` · ${i.size} mm` : ''}`;
  if (!i.id) return `${i.note} (${t('not in the catalogue')})`;
  return [title(i, cat), i.group && t(cat.fix.materials[i.group].name)].filter(Boolean).join(' · ');
};

/** Every way a line can be read, the best first, and an own board or sheet to fill in. @param {import('./receipt.js').Line} line @param {any} cat @param {ReturnType<typeof namer>} name @param {(s: string, v?: any) => string} t */
function options(line, cat, name, t) {
  const found = [...line.items, ...line.candidates], any = found[0], plain = { count: any.count, price: any.price, unit: /** @type {const} */ ('pcs') };
  const list = found.map((item) => ({ item, name: name(item) + (item.kind === 'timber' && found.some((o) => o !== item && o.group === item.group && o.length !== item.length) ? ` · ${item.count} × ${item.length} mm` : '') }));
  list.push({ item: { ...plain, kind: 'timber' }, name: t('Another board: fill in the size') });
  for (const id of Object.keys(cat.timber.sheets)) if (!found.some((o) => o.id === id)) list.push({ item: { ...plain, kind: 'sheet', id }, name: name({ kind: 'sheet', id, count: 1, unit: 'pcs' }) });
  if (!found.some((o) => o.note)) list.push({ item: { ...plain, kind: 'hardware', note: line.raw.slice(0, 60) }, name: `${line.raw.slice(0, 60)} (${t('not in the catalogue')})` });
  return list;
}

/** What is wrong with a line that is ticked: the names of the fields. @param {any} i */
export function faults(i) {
  const bad = [];
  if (i.kind === 'timber' && !/^\d{1,3}x\d{1,3}$/.test(i.size ?? '')) bad.push('size');
  if (i.kind === 'sheet' && !(Number(i.size) > 0 && Number(i.size) < 100)) bad.push('size');
  for (const f of ['width', 'length']) if (/** @type {readonly string[]} */ (KIND_ONLY[i.kind]).includes(f) && !(i[f] >= 50 && i[f] <= 20000)) bad.push(f);
  if (!(i.count > 0)) bad.push('count');
  if (i.price !== undefined && !(i.price >= 0)) bad.push('price');
  return bad;
}

class ReceiptDialog {
  /** @param {{ cat: any, t: (s: string, v?: any) => string, onBook: (items: Item[]) => void }} use */
  constructor({ cat, t, onBook }) {
    this.cat = cat; this.t = t; this.onBook = onBook;
    /** @type {Row[]} */ this.rows = []; this.rate = 1; this.symbol = 'kr';
    /** @type {AbortController | null} */ this.reading = null;
    this.back = /** @type {HTMLElement | null} */ (document.activeElement);
    const d = this.dialog = document.createElement('dialog');
    d.id = 'receiptDialog'; d.setAttribute('aria-labelledby', 'receiptTitle');
    d.innerHTML = `<div class="dialogHead"><h2 id="receiptTitle" tabindex="-1">${esc(t('Book a receipt'))}</h2><button type="button" class="button silent" data-do="close">${esc(t('Close'))}</button></div>
      <div id="receiptSay" role="status"></div><div id="receiptBody"></div>`;
    document.body.append(d);
    this.body = /** @type {HTMLElement} */ (d.querySelector('#receiptBody')); this.say = /** @type {HTMLElement} */ (d.querySelector('#receiptSay'));
    d.addEventListener('click', (e) => { const b = /** @type {any} */ (e.target).closest('[data-do]'); if (b) this.act(b.dataset.do); });
    d.addEventListener('change', (e) => this.changed(/** @type {any} */ (e.target)));
    d.addEventListener('close', () => { this.reading?.abort(); d.remove(); this.back?.focus(); });
    this.start();
    d.showModal();
  }

  /** @param {string} text translated @param {'info' | 'warning'} [kind] */
  tell(text, kind = 'info') { this.say.innerHTML = text ? `<div class="message ${kind}">${esc(text)}</div>` : ''; }

  start() {
    const { t } = this;
    this.rows = [];
    this.body.innerHTML = `<div class="receiptFrom">
        <label class="button pickFile receiptCamera">${esc(t('Take a photo'))}<input type="file" accept="image/*" capture="environment" class="unseen"></label>
        <label class="button pickFile">${esc(t('Choose a picture'))}<input type="file" accept="image/*" class="unseen"></label></div>
      <p class="hint">${esc(t('Put the receipt flat on a dark table, in even light, and let it fill the picture. The picture stays on this device; the first time the reader is loaded (± 9 MB).'))}</p>
      <label class="receiptText"><span>${esc(t('Or paste the text of a receipt or order confirmation'))}</span><textarea rows="6" spellcheck="false" autocomplete="off"></textarea></label>
      <button type="button" class="button" data-do="text">${esc(t('Read the text'))}</button>`;
  }

  /** @param {string} what */
  act(what) {
    if (what === 'close') this.dialog.close();
    else if (what === 'stop') this.reading?.abort();
    else if (what === 'again') { this.tell(''); this.start(); this.dialog.querySelector('h2').focus(); }
    else if (what === 'text') this.show(this.body.querySelector('textarea').value, 'text');
    else if (what === 'book') this.book();
  }

  /** @param {HTMLInputElement | HTMLSelectElement} el */
  changed(el) {
    if (el instanceof HTMLInputElement && el.type === 'file') { if (el.files?.length) this.photo(el.files[0]); return; }
    const li = /** @type {HTMLElement | null} */ (el.closest('[data-line]'));
    if (!li) return;
    const row = this.rows[Number(li.dataset.line)], field = el.name;
    if (el instanceof HTMLInputElement && field === 'use') row.use = el.checked;
    else if (field === 'pick') {
      row.pick = Number(el.value); row.item = { ...row.options[row.pick].item }; row.use = true;
      li.outerHTML = this.line(row, Number(li.dataset.line));
      /** @type {HTMLElement} */ (this.body.querySelector(`[data-line="${li.dataset.line}"] select`)).focus();
    } else {
      const v = el.value.trim();
      if (field === 'size') row.item.size = row.item.kind === 'timber' ? v.toLowerCase().replace(/\s/g, '').replace(/[×*]/g, 'x').split('x').map(Number).sort((a, b) => a - b).join('x') : String(num(v));
      else if (field === 'price') row.item.price = v === '' ? undefined : Math.round(num(v) * this.rate * 100) / 100;
      else row.item[field] = num(v);
      this.mark(li, row);
    }
    this.count();
  }

  /** @param {File} file */
  async photo(file) {
    const { t } = this, stop = this.reading = new AbortController();
    this.tell('');
    this.body.innerHTML = `<p id="receiptStep">${esc(t('Loading the reader …'))}</p><progress id="receiptProgress" aria-labelledby="receiptStep"></progress><div><button type="button" class="button silent" data-do="stop">${esc(t('Stop reading'))}</button></div>`;
    /** @type {HTMLElement} */ (this.body.querySelector('button')).focus();
    const step = this.body.querySelector('p'), bar = this.body.querySelector('progress');
    try {
      const { readPhoto } = await import('./receiptScan.js');
      const { text } = await readPhoto(file, { signal: stop.signal, onProgress: (part, reading) => { if (reading) { step.textContent = t('Reading the receipt …'); bar.value = Math.max(part, bar.value || 0); } } });
      this.show(text, 'photo');
    } catch (e) {
      if (!this.dialog.open) return;
      this.start(); this.dialog.querySelector('h2').focus();
      const name = /** @type {any} */ (e)?.name;
      if (name !== 'AbortError') this.tell(name === 'picture' ? t('This browser cannot open that file as a picture. Choose a JPEG or PNG, or paste the text.') : t('Reading the picture did not work in this browser. Paste the text of the receipt instead.'), 'warning');
    } finally { this.reading = null; }
  }

  /** @param {string} text @param {'photo' | 'text'} from */
  show(text, from) {
    const { t, cat } = this, { rate } = currentCurrency(), { lines, total, currency: paid } = parseReceipt(text, cat, { rate, t });
    this.rate = paid === 'EUR' ? rate : 1; this.symbol = paid === 'EUR' ? '€' : 'kr';
    if (!lines.length) {
      if (from === 'photo') { this.start(); this.dialog.querySelector('h2').focus(); }
      this.tell(from === 'photo' ? t('No articles found in this picture. Try a sharper photo with the receipt flat and filling the picture, or paste the text.') : t('No articles found in this text.'), 'warning');
      return;
    }
    const name = namer(cat, t);
    this.rows = lines.map((l) => { const o = options(l, cat, name, t); return { raw: l.raw, why: l.why, use: l.sure, options: o, pick: 0, item: { ...o[0].item } }; });
    const unsure = this.rows.filter((r) => !r.use).length, sum = lines.reduce((s, l) => s + ((l.items[0] ?? l.candidates[0]).price ?? 0), 0);
    const off = total !== undefined && Math.abs(sum - total) > 0.02 * total ? ` ${t('The lines add up to {sum}, the receipt says {total}: a discount, or a line that was missed.', { sum: this.money(sum), total: this.money(total) })}` : '';
    this.tell(`${unsure ? t('{n} lines found, {u} not certain and not ticked. Check them all, a scan makes mistakes.', { n: lines.length, u: unsure }) : t('{n} lines found. Check them all, a scan makes mistakes.', { n: lines.length })}${off}`, unsure || off ? 'warning' : 'info');
    this.body.innerHTML = `<div id="receiptLines">${this.rows.map((r, i) => this.line(r, i)).join('')}</div>
      <div class="receiptEnd"><button type="button" class="button" data-do="book"></button><button type="button" class="button silent" data-do="again">${esc(t('Another receipt'))}</button></div>`;
    this.count(); this.dialog.querySelector('h2').focus(); this.dialog.scrollTop = 0;
  }

  /** @param {number} sek as on the receipt */
  money(sek) { const x = dec((sek / this.rate).toFixed(2)); return this.symbol === '€' ? `€ ${x}` : `${x} kr`; }

  /** @param {Row} row @param {number} n */
  line(row, n) {
    const { t } = this, i = row.item, unit = i.unit === 'l' ? t('Litres') : t('Number');
    const field = (/** @type {string} */ name, /** @type {string} */ label, /** @type {any} */ value, mode = 'numeric') => `<label>${esc(label)}<input name="${name}" type="text" inputmode="${mode}" autocomplete="off" value="${esc(dec(value ?? ''))}"></label>`;
    const fields = [
      i.kind === 'timber' ? field('size', t('Section (mm)'), i.size && section(i.size), 'text') : i.kind === 'sheet' ? field('size', t('Thickness (mm)'), i.size, 'decimal') : '',
      i.kind === 'sheet' ? field('width', t('Width (mm)'), i.width) : '',
      i.kind === 'timber' || i.kind === 'sheet' ? field('length', t('Length (mm)'), i.length) : '',
      field('count', unit, i.count, 'decimal'), field('price', t('Price of the line ({c})', { c: this.symbol }), i.price === undefined ? '' : (i.price / this.rate).toFixed(2), 'decimal')];
    return `<div data-line="${n}" role="group" aria-labelledby="receiptLine${n}"><label class="tick"><input type="checkbox" name="use"${row.use ? ' checked' : ''}><span id="receiptLine${n}">${esc(row.raw)}</span></label>
      ${row.why.length ? `<p class="receiptWhy">${esc(row.why.map((w) => this.reason(w)).join(' '))}</p>` : ''}
      <label class="receiptPick">${esc(t('Article'))}<select name="pick">${row.options.map((o, k) => `<option value="${k}"${k === row.pick ? ' selected' : ''}>${esc(o.name)}</option>`).join('')}</select></label>
      <div class="receiptFields">${fields.join('')}</div></div>`;
  }

  /** @param {string} why */
  reason(why) {
    const { t } = this;
    switch (why) {
      case 'length': return t('The length is not certain.');
      case 'size': return t('This size is not in the catalogue.');
      case 'group': return t('The kind of wood is not certain.');
      case 'count': return t('The number is not certain.');
      case 'price': return t('The price does not fit this size.');
      case 'noprice': return t('No price was read.');
      case 'read': return t('The size was hard to read.');
      case 'match': return t('It looks like this article, but it can be another.');
      default: return t('Not recognised.');
    }
  }

  /** @param {HTMLElement} li @param {Row} row @returns {HTMLElement | null} the first field that is wrong */
  mark(li, row) {
    const bad = row.use ? faults(row.item) : [];
    for (const f of li.querySelectorAll('.receiptFields input')) { if (bad.includes(/** @type {HTMLInputElement} */ (f).name)) f.setAttribute('aria-invalid', 'true'); else f.removeAttribute('aria-invalid'); }
    return li.querySelector('[aria-invalid]');
  }

  count() {
    const n = this.rows.filter((r) => r.use).length, b = /** @type {HTMLButtonElement} */ (this.body.querySelector('[data-do=book]'));
    b.disabled = !n; b.textContent = n === 1 ? this.t('Add 1 line to the stock') : this.t('Add {n} lines to the stock', { n });
  }

  book() {
    const wrong = [...this.body.querySelectorAll('[data-line]')].map((li, i) => this.mark(/** @type {HTMLElement} */ (li), this.rows[i])).find((x) => x);
    if (wrong) { this.tell(this.t('Fill in the marked fields, or take the tick off that line.'), 'warning'); wrong.focus(); return; }
    const items = this.rows.filter((r) => r.use).map((r) => {
      const i = { ...r.item };
      if (i.width > i.length) [i.width, i.length] = [i.length, i.width];
      return /** @type {Item} */ (Object.fromEntries(Object.entries(i).filter(([, v]) => v !== undefined)));
    });
    this.dialog.close();
    this.onBook(items);
  }
}

/**
 * Opens the dialog. It removes itself when it closes.
 * @param {{ cat: any, t: (s: string, v?: any) => string, onBook: (items: Item[]) => void }} use onBook: only the lines the person ticked
 * @returns {HTMLDialogElement}
 */
export const openReceiptDialog = (use) => new ReceiptDialog(use).dialog;
