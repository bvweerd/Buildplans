// A text box with the timber of the stock. It books only what somebody changes in it: stock that arrives from another tab or
// device while the box still shows the old text stays. Lengths that cannot be right (metres instead of mm) are named under it.
import { tooShort } from '../../analysis/lists.js';
import { esc, t } from '../markup.js';

export class TypingBox {
  /** @param {HTMLTextAreaElement} box @param {import('./store.js').StockStore} store */
  constructor(box, store) {
    this.box = box; this.store = store;
    this.warning = document.createElement('p'); this.warning.className = 'hint tooShort'; this.warning.setAttribute('role', 'status');
    box.after(this.warning);
    this.fill();
  }

  /** Shows the stock as it is now; not while somebody is typing. */
  show() { if (this.box !== document.activeElement) this.fill(); }
  fill() { this.box.value = this.store.text; this.booked = this.box.value; this.warn(); }

  /** Books what was typed since the last time. */
  book() {
    const before = this.booked;
    this.booked = this.box.value; this.warning.textContent = '';
    this.store.type(this.booked, before);
  }

  /** Somebody left the box. */
  end() { this.store.endTyping(); this.fill(); }

  warn() {
    const wrong = tooShort(this.box.value);
    this.warning.innerHTML = wrong.length ? esc(t('Not counted, too short for mm: {list}. Write 2400 for 2.4 m.', { list: wrong.join(', ') })) : '';
  }
}
