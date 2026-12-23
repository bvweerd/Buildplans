// One message with actions ("Deleted … Undo"), above the tabs or in the dialog while that is open. It stays until the person
// answers or closes it, or until what it says is no longer true.
import { esc, t } from './markup.js';

export class Notice {
  /** @param {() => HTMLElement} host where a message shows now @param {() => HTMLElement} rest where the focus goes when the button used is gone */
  constructor(host, rest) { this.host = host; this.rest = rest; this.now = null; }

  /** @param {string} kind @param {string} text translated @param {{ label: string, run: () => void }[]} [actions] @param {boolean} [warning] */
  show(kind, text, actions = [], warning = false) {
    if (this.now?.kind === kind && this.now.text === text) { this.now.actions = actions; return; }   // said already: do not repeat it
    this.now = { kind, text, actions, warning };
    this.draw();
  }

  /** @param {string} [kind] only when this message is the one that shows */
  hide(kind) { if (this.now && (!kind || this.now.kind === kind)) { this.now = null; this.draw(); } }

  /** Also after the dialog opens or closes. */
  draw() {
    for (const old of document.querySelectorAll('.notice')) old.replaceChildren();
    if (!this.now) return;
    const { text, actions, warning } = this.now, el = document.createElement('div');
    el.className = `message ${warning ? 'warning' : 'info'}`;
    el.innerHTML = `<span>${esc(text)}</span>${actions.map((a) => `<button type="button" class="button silent">${esc(a.label)}</button>`).join('')}<button type="button" class="button silent" aria-label="${esc(t('Close message'))}">✕</button>`;
    [...el.querySelectorAll('button')].forEach((b, i) => b.addEventListener('click', () => {
      const run = this.now.actions[i]?.run;
      this.hide(); run?.();
      if (!document.activeElement || document.activeElement === document.body) this.rest().focus();
    }));
    this.host().append(el);
  }
}
