// Ties the stock to the page: the text box in the settings, the buttons, the dialogs and other tabs.
import { openBuilt } from './built.js';
import { Finder } from './finder.js';
import { StockPanel } from './panel.js';
import { t } from '../markup.js';
import { onOtherTab } from '../host.js';

const $ = (s) => /** @type {any} */ (document.querySelector(s));
/** The dialog that reads a receipt: openReceiptDialog({ cat, t, onBook(items) }). Without it there is no button. */
const RECEIPT = './receiptDialog.js';

export class StockDesk {
  /**
   * @param {any} state
   * @param {{ plan: () => void, flush: () => void, choose: (id: string) => void, notice: import('../notice.js').Notice, made: () => { key: string, name: string } }} app
   *   plan: calculate again; flush: calculate now; made: what the design on the screen is called, and how to recognise it
   */
  constructor(state, app) {
    this.state = state; this.app = app;
    const { stock: store } = state, cat = () => state.cat, find = () => this.finder.open(), made = () => this.made();
    this.finder = new Finder({ store, cat, type: (text) => { store.type(text); }, choose: (id) => { if (id !== state.design.id) app.choose(id); } });
    this.panel = new StockPanel({ store, cat, notice: app.notice, made, find, scan: RECEIPT ? () => this.scan() : null });
    this.box = $('#stock'); this.box.value = store.text;
    if (store.items.length) $('#stockBlock').open = true;
    this.box.addEventListener('input', () => store.type(this.box.value));
    this.box.addEventListener('change', () => store.endTyping());
    $('#stockOpen').addEventListener('click', () => this.panel.open());
    for (const b of ['#stockFind', '#designFind']) $(b).addEventListener('click', find);
    $('#stockMade').addEventListener('click', made);
    store.onChange(() => {
      if (this.box !== document.activeElement) this.box.value = store.text;
      this.panel.draw(); app.plan();
    });
    onOtherTab((key) => store.changed(key));
  }

  made() {
    const { state, app } = this, { stock: store } = state;
    app.notice.hide('done');
    app.flush();   // the cutting plan of the stock as it is now
    openBuilt({ res: state.res, store, ...app.made(), done: (id) => this.panel.tell(t('Taken from the stock.'), id) });
  }

  async scan() {
    const { notice } = this.app, { stock: store, cat } = this.state;
    try {
      const { openReceiptDialog } = await import(RECEIPT);
      openReceiptDialog({ cat, t, onBook: (items) => this.panel.tell(t('The receipt is in your stock.'), store.book('receipt', { in: items })) });
    } catch (e) { console.warn(e); notice.show('done', t('Reading a receipt could not be loaded. Check the connection and try again.'), [], true); }
  }
}
