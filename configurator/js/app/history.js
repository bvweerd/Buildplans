// Undo and redo of the settings. A drag or a held arrow key reports many changes in a row: with the same `run` they are one step.
export class History {
  constructor() { this.clear(null); }

  /** Start again with this state. @param {Record<string, any> | null} state */
  clear(state) { this.past = []; this.future = []; this.now = state && { ...state }; this.run = null; }

  /** @param {Record<string, any>} state @param {string | null} [run] name of the running action (null = a step of its own) */
  commit(state, run = null) {
    const same = Object.keys({ ...this.now, ...state }).every((k) => this.now[k] === state[k]);
    if (same) return;
    if (!run || run !== this.run) { this.past.push(this.now); this.future = []; if (this.past.length > 200) this.past.shift(); }
    this.now = { ...state }; this.run = run;
  }

  /** The running action has ended: the next change is a new step. */
  end() { this.run = null; }

  undo() { return this.step(this.past, this.future); }
  redo() { return this.step(this.future, this.past); }

  /** @returns {Record<string, any> | null} the state to show, or null when there is nothing */
  step(from, to) {
    if (!from.length) return null;
    to.push(this.now); this.now = from.pop(); this.run = null;
    return { ...this.now };
  }
}
