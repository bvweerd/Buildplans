// Handles on the 3D model: a label at the end of the length, width and height that can be dragged. Every handle is a slider
// for the keyboard too: arrows 1 cm, with Shift 10 cm.
import { defaultParams } from '../calculate.js';
import { esc, short, t } from './markup.js';

const GAP = 26, SMALL = 60;   // px between label and model; a side shorter than SMALL px gets no handle

export class Handles {
  /**
   * @param {HTMLElement} host the 3D view @param {any} state
   * @param {(id: string, value: number, run: string | null) => void} change
   */
  constructor(host, state, change) {
    this.host = host; this.state = state; this.change = change;
    /** @type {{ h: import('./influence.js').Handle, def: any, el: HTMLButtonElement }[]} */
    this.list = [];
    this.box = document.createElement('div'); this.box.className = 'handles';
    host.append(this.box);
    state.viewer.onRender = () => this.place();
  }

  /** @param {import('./influence.js').Handle[]} handles */
  set(handles) {
    if (JSON.stringify(handles) === JSON.stringify(this.list.map((x) => x.h))) return;
    const key = (l) => l.map((h) => h.id + h.axis).join();
    if (key(handles) === key(this.list.map((x) => x.h))) { this.list.forEach((x, i) => { x.h = handles[i]; }); this.place(); return; }   // keep the focus
    this.list = handles.map((h) => {
      const def = this.state.design.parameters.find((p) => p.id === h.id), el = document.createElement('button');
      el.type = 'button'; el.className = 'handle'; el.setAttribute('role', 'slider'); el.dataset.handle = h.id;
      el.setAttribute('aria-label', t(def.label));
      el.setAttribute('aria-valuemin', def.min); el.setAttribute('aria-valuemax', def.max);
      const item = { h, def, el };
      el.addEventListener('pointerdown', (e) => this.drag(item, e));
      el.addEventListener('keydown', (e) => this.key(item, e));
      el.addEventListener('keyup', () => this.change(def.id, this.value(def), null));
      return item;
    });
    this.box.replaceChildren(...this.list.map((x) => x.el));
    this.place();
  }

  value(def) { return this.state.params[def.id] ?? defaultParams(this.state.design)[def.id]; }

  /** End of the dimension on the model, in pixels, and the direction in which it grows (pixels per mm). */
  geometry({ h }) {
    const { viewer } = this.state, { min, max } = viewer.final.limits;   // of the model on screen
    const low = h.axis < 2 && h.atMin > 0.2 && (h.atMax <= 0.2 || viewer.lowSideNear(h.axis));
    // length and width along the floor, height at the top corner that is highest on the screen: beside the model, not over it
    let base = [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, min[2]];
    if (h.axis === 2) {
      const corners = [[min[0], min[1]], [min[0], max[1]], [max[0], min[1]], [max[0], max[1]]].map((c) => [...c, max[2]]);
      base = corners.sort((a, b) => viewer.toScreen(a)[1] - viewer.toScreen(b)[1])[0];
    }
    const at = (v) => viewer.toScreen(base.map((x, a) => (a === h.axis ? v : x)));
    const end = low ? min[h.axis] : max[h.axis], sign = low ? -1 : 1;
    const p = at(end), other = at(low ? max[h.axis] : min[h.axis]), q = at(end + sign * 10);
    return { p, per: [(q[0] - p[0]) / 10, (q[1] - p[1]) / 10], side: Math.hypot(p[0] - other[0], p[1] - other[1]), moves: low ? h.atMin : h.atMax };
  }

  place() {
    const { res, viewer } = this.state;
    if (!res || !viewer.final) return;
    const w = this.host.clientWidth, hh = this.host.clientHeight;
    for (const x of this.list) {
      const v = this.value(x.def), text = `${v} ${x.def.unit}`;
      const g = this.geometry(x), len = Math.hypot(...g.per);
      const off = viewer.explode > 0 || g.moves <= 0.2 || (!this.dragging && document.activeElement !== x.el && (g.side < SMALL || w < 240)) || (x.def.isVisible && !x.def.isVisible({ ...defaultParams(this.state.design), ...this.state.params }));
      x.el.hidden = off;
      if (off) continue;
      if (x.el.dataset.text !== text) {
        x.el.dataset.text = text; x.el.innerHTML = `<span>${esc(short(t(x.def.label)))}</span> <b>${esc(text)}</b>`;
        x.el.setAttribute('aria-valuenow', String(v)); x.el.setAttribute('aria-valuetext', text);
      }
      const bw = x.el.offsetWidth / 2, bh = x.el.offsetHeight / 2;
      const X = g.p[0] + (len ? (g.per[0] / len) * (GAP + bw * 0.7) : 0), Y = g.p[1] + (len ? (g.per[1] / len) * GAP : 0);
      x.el.style.left = `${Math.min(w - bw - 4, Math.max(bw + 4, X))}px`; x.el.style.top = `${Math.min(hh - bh - 4, Math.max(bh + 4, Y))}px`;
    }
  }

  clamp(def, v) { return Math.min(def.max, Math.max(def.min, def.min + Math.round((v - def.min) / def.step) * def.step)); }

  drag(x, e) {
    if (e.button) return;
    const g = this.geometry(x), len2 = g.per[0] ** 2 + g.per[1] ** 2, start = this.value(x.def), run = `drag ${x.def.id}`;
    if (len2 < 1e-6) return;
    e.preventDefault(); x.el.focus(); x.el.setPointerCapture(e.pointerId); this.dragging = true;
    let last = start;
    const move = (m) => {
      const mm = ((m.clientX - e.clientX) * g.per[0] + (m.clientY - e.clientY) * g.per[1]) / len2;
      const v = this.clamp(x.def, start + mm / g.moves);
      if (v !== last) { last = v; this.change(x.def.id, v, run); }
    };
    const stop = () => {
      x.el.removeEventListener('pointermove', move); x.el.removeEventListener('pointerup', stop); x.el.removeEventListener('pointercancel', stop);
      this.dragging = false; this.change(x.def.id, last, null);
    };
    x.el.addEventListener('pointermove', move); x.el.addEventListener('pointerup', stop); x.el.addEventListener('pointercancel', stop);
  }

  key(x, e) {
    const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key], { def } = x;
    const v = e.key === 'Home' ? def.min : e.key === 'End' ? def.max : by ? this.value(def) + by * Math.max(def.step, e.shiftKey ? 100 : 10) : null;
    if (v === null) return;
    e.preventDefault(); e.stopPropagation();
    this.change(def.id, this.clamp(def, v), `key ${def.id}`);
  }
}
