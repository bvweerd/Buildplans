// Which settings belong to which part? Not written down per design (116 of them) but measured: change one setting, build again
// and see which parts become different. The same measurement tells which setting moves an outer face of the design, so that
// dimension can be dragged. Pure (no DOM).
import { buildModel } from '../calculate.js';
import { everyShapes } from '../core/model.js';
import { limits } from '../core/geo.js';
import { isTechnical } from './steps.js';

/** @typedef {import('../types').ParameterDef} ParameterDef */
/**
 * @typedef {object} Handle  a dimension of the whole design that one setting controls
 * @property {string} id         setting
 * @property {number} axis       0 = x, 1 = y, 2 = z
 * @property {number} atMin      how far the face at the low end moves outwards when the setting grows by 1
 * @property {number} atMax      the same at the high end
 */

/** What each part name looks like in a model: own shape (size, section, number, timber) and place. */
function signatures(shapes) {
  /** @type {Map<string, { own: string[], place: string[] }>} */
  const names = new Map();
  const r = (x) => Math.round(x * 2) / 2;
  for (const d of shapes) {
    if (d.hole) continue;
    const s = names.get(d.name) ?? names.set(d.name, { own: [], place: [] }).get(d.name);
    s.own.push(d.kind === 'cladding' ? d.lower.length + ':' + r(d.length ?? 0) + 'x' + r(d.w ?? 0) : [d.section, d.group, r(d.length), r(d.w), r(d.t), r(d.angleA ?? 0), r(d.angleB ?? 0)].join('/'));
    s.place.push(d.middle.map(r).join('/'));
  }
  return new Map([...names].map(([k, s]) => [k, { own: s.own.sort().join('|'), place: s.place.sort().join('|') }]));
}

const words = (s) => (s.toLowerCase().match(/[a-z]{3,}/g) ?? []).map((w) => w.replace(/s$/, ''));
/** "Legs" and "Leg", "Top boards" and "Top board". */
const sharesWord = (a, b) => words(a).some((w) => words(b).includes(w));

/** Another value of a setting to try, or none. @param {ParameterDef} p */
function otherValues(p, value) {
  if (p.type === 'tick') return [!value];
  if (p.type === 'choice') return p.options.map((/** @type {any} */ o) => o.value).filter((v) => v !== value).slice(0, 3);
  if (p.type !== 'number') return [];
  const step = p.step || 1, d = Math.max(step, Math.round((p.max - p.min) / 10 / step) * step);
  return [value + d, value - d].filter((v) => v >= p.min && v <= p.max);
}

/** @param {import('../types').Design} design */
export const shapesFor = (design, params, cat) => everyShapes(buildModel(design, params, cat));

/**
 * Measures the influence of one setting on a design.
 * @returns {{ own: Set<string>, place: Set<string>, handle: Handle | null }}  names of the parts it changes or only moves
 */
function measure(design, params, cat, p, base) {
  const out = { own: new Set(), place: new Set(), handle: null };
  for (const v of otherValues(p, params[p.id])) {
    const shapes = shapesFor(design, { ...params, [p.id]: v }, cat);
    if (!shapes.length) continue;                   // cannot be built: says nothing
    const now = signatures(shapes);
    for (const [name, s] of base.names) {
      const n = now.get(name);
      if (!n || n.own !== s.own) out.own.add(name); else if (n.place !== s.place) out.place.add(name);
    }
    if (p.type !== 'number') continue;
    if (p.unit === 'mm') out.handle = handleFrom(p.id, v - params[p.id], base.limits, limits(shapes.filter((d) => !d.hole)));
    if (out.own.size || out.place.size) break;      // the first value that builds is enough for a number
  }
  return out;
}

function handleFrom(id, delta, was, now) {
  const grow = [0, 1, 2].map((a) => ((now.max[a] - now.min[a]) - (was.max[a] - was.min[a])) / delta);
  const axis = grow.findIndex((g) => g > 0.9 && g < 1.1);
  if (axis < 0 || grow.some((g, a) => a !== axis && Math.abs(g) > 0.6)) return null;
  return { id, axis, atMin: (was.min[axis] - now.min[axis]) / delta, atMax: (now.max[axis] - was.max[axis]) / delta };
}

/**
 * Influence of all settings, one setting at a time so the page stays quick: call next() until it returns false.
 */
export class Influence {
  /** @param {import('../types').Design} design @param {Record<string, any>} params @param {any} cat */
  constructor(design, params, cat) {
    this.design = design; this.params = { ...params }; this.cat = cat;
    // lengths first: they give the handles
    this.queue = design.parameters.filter((p) => p.type !== 'finish' && (!p.isVisible || p.isVisible(params)))
      .sort((a, b) => Number(b.unit === 'mm') - Number(a.unit === 'mm'));
    /** @type {Map<string, { own: Set<string>, place: Set<string>, handle: Handle | null }>} */
    this.found = new Map();
    this.base = null;
  }

  get done() { return !this.queue.length; }

  /** Measures one more setting. */
  next() {
    if (!this.base) {
      const shapes = shapesFor(this.design, this.params, this.cat);
      if (!shapes.length) { this.queue = []; return false; }
      this.base = { names: signatures(shapes), limits: limits(shapes.filter((d) => !d.hole)) };
    }
    const p = this.queue.shift();
    if (p) this.found.set(p.id, measure(this.design, this.params, this.cat, p, this.base));
    return !this.done;
  }

  /**
   * Settings of a part: `own` changes the part itself, most specific first (a setting that changes few other parts); `other`
   * only moves it.
   * @param {string} name @returns {{ own: ParameterDef[], other: ParameterDef[] }}
   */
  settingsOf(name) {
    const defs = this.design.parameters.filter((p) => this.found.has(p.id));
    // the setting called after the part first, the technical ones last, and in between: the fewer other parts it changes, the earlier
    const rank = (p) => (isTechnical(p) ? 2000 : 0) - (sharesWord(p.label, name) ? 1000 : 0) + this.found.get(p.id).own.size;
    return {
      own: defs.filter((p) => this.found.get(p.id).own.has(name)).sort((a, b) => rank(a) - rank(b)),
      other: defs.filter((p) => this.found.get(p.id).place.has(name) && !this.found.get(p.id).own.has(name)),
    };
  }

  /** At most one dimension per direction, the first setting that controls it. @returns {Handle[]} */
  handles() {
    const out = [];
    for (const p of this.design.parameters) {
      const h = this.found.get(p.id)?.handle;
      if (h && !out.some((x) => x.axis === h.axis)) out.push(h);
    }
    return out;
  }
}
