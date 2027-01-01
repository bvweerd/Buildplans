// Geometry model: every part is a flat (convex) outline extruded over a thickness. Straight beams, legs cut at an
// angle (parallelogram) and sheets are therefore all the same kind of object.
// World axes: X = length of the design, Y = depth, Z = up. Unit mm.

import { parseSize } from './catalogue.js';
import { template } from '../language.js';
import { hardwareShape } from './hardwareShape.js';
import { bendingStrength, biteNeeded, creep, elasticity, GAMMA_D, ROUND } from './strength.js';
import { add, sub, mul, dot, cross, len, lineDistance, norm, mean, inside, bounds } from './geo.js';

/** Free space in front of a wall anchor for a drill with a screw. */
const DRILL = 100;
/** Hinges: within one group (door, lid, window) they have to share one axis. */
const HINGES = new Set(['pianoHinge', 'hinge75', 'teeHinge', 'strapHinge', 'strapHinge300', 'exteriorHinge', 'windowHinge', 'cupHinge', 'springHinge100', 'stableHinge']);
/** Hardware that always needs a place on the drawing (through b.hardware). */
const PLACE_BOUND = new Set(['barnRail', 'barnHanger', 'railStop', 'floorGuide', 'flushPull', 'magnetCatch', 'bracket70', 'bracket40', 'legBracket', 'lidStay', 'postShoe', 'postShoe96', 'joistShoe', 'windowOpener', 'hinge75', 'teeHinge', 'strapHinge', 'strapHinge300', 'exteriorHinge', 'windowHinge', 'espagnolette', 'cabinHook', 'mortiseLock', 'rimLock', 'pullHandle', 'hasp', 'towerBolt', 'castor', 'castor100', 'castorLow', 'tiltFitting', 'ruleJointHinge', 'routerPlate', 'safetySwitch', 'starKnob', 'hookSmall', 'liftingEye', 'eyeBolt80', 'eyeBolt140', 'eyeBolt240', 'swingBracket', 'foldingConsole', 'candleCup', 'postIron', 'dropBolt', 'liftRing', 'hatchStay', 'footingAnchor40', 'footingAnchor65', 'flushBolt', 'cupHinge', 'legrabox_m', 'legrabox_k', 'legrabox_c', 'legrabox_f', 'drawerRunner', 'levelFoot', 'shelfPin', 'cabinetHanger', 'barHandle', 'barHandle320', 'woodHandle', 'woodHandle320', 'aventos_hk', 'cabinetConnector', 'worktopConnector', 'slidingDoorHardware', 'plinthGrille', 'mirror45x60', 'mirrorSheet', 'flangeBearing25', 'shaftHub25', 'wormMotor24', 'limitSwitch', 'doorSwitch', 'controlBox', 'climateSensor', 'wallCooler', 'pressureLatch', 'motor15three', 'motor15single', 'inverter15', 'stopStation', 'plateFan250', 'fanSpeed', 'springHinge100', 'springBolt80', 'acrylicSheet5', 'wallBedFitting', 'stableHinge', 'stableRoller', 'stableLatch', 'stableGuide', 'eyeBoltShort']);

const EPS = 0.01;

// ---------- part ----------
/**
 * Makes a part from a flat outline (world coordinates), extruded over thickness t along normal n.
 * as     : direction of the length of the board (for the cut list and the part drawing)
 * length : sawn length (point to point); default: length of the outline along `as`
 * angleA/angleB : cutting angle from square (degrees) at start/end
 */
/** @returns {import('../types').Part} */
export function makePart(o) {
  const n = norm(o.n);
  const U = norm(o.as);
  const V = cross(n, U); // U x V = n
  const lower = o.poly.map((p) => [...p]);
  // o.shift[i]: extra shift of corner i at the back (bevelled ends, e.g. a sloping board with vertical end faces);
  // the side faces have to stay flat
  const upper = lower.map((p, i) => add(add(p, mul(n, o.t)), o.translate?.[i] ?? [0, 0, 0]));
  const p0 = lower[0];
  let prof = lower.map((p) => [dot(sub(p, p0), U), dot(sub(p, p0), V)]);
  const umin = Math.min(...prof.map((q) => q[0]));
  const vmin = Math.min(...prof.map((q) => q[1]));
  const umax = Math.max(...prof.map((q) => q[0]));
  const vmax = Math.max(...prof.map((q) => q[1]));
  prof = prof.map(([u, v]) => [u - umin, v - vmin]);
  const origin = add(p0, add(mul(U, umin), mul(V, vmin)));
  const part = /** @type {import('../types').Part} */ ({   // faces and middle follow below
    name: o.name,
    role: o.role ?? o.name,
    kind: o.kind ?? 'beam',
    section: o.section,
    group: o.group,
    t: o.t,
    w: o.w ?? vmax - vmin,
    length: o.length ?? umax - umin,
    angleA: o.angleA ?? 0,
    angleB: o.angleB ?? 0,
    sheet: o.sheet, // {kind, thickness, b, l}
    n, U, V, origin,
    profile: prof,
    lower, upper,
    remark: o.remark,
  });
  if (o.visible) part.visible = o.visible;
  part.surfaces = makeSurfaces(part);
  part.middle = mean([...lower, ...upper]);
  return part;
}

function makeSurfaces(d) {
  const k = d.lower.length;
  const vl = [d.lower.slice().reverse(), d.upper.slice()];
  for (let i = 0; i < k; i++) {
    const j = (i + 1) % k;
    vl.push([d.lower[i], d.lower[j], d.upper[j], d.upper[i]]);
  }
  const c = mean([...d.lower, ...d.upper]);
  return vl.map((pts) => {
    let nn = newell(pts);
    const fc = mean(pts);
    if (dot(nn, sub(fc, c)) < 0) { pts = pts.slice().reverse(); nn = mul(nn, -1); }
    return { pts, n: nn, c: fc };
  });
}

function newell(pts) {
  let n = [0, 0, 0];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    n = add(n, [(a[1] - b[1]) * (a[2] + b[2]), (a[2] - b[2]) * (a[0] + b[0]), (a[0] - b[0]) * (a[1] + b[1])]);
  }
  return norm(n);
}

// ---------- kinds of parts ----------
// `parts` holds only timber and sheets: those are sawn, screwed, counted and checked. Cladding (kind 'cladding') is only
// for display and weight and kept apart: hardware (with d.hardware) in `hardwareShapes`; cushions, roofing felt, glass
// and insulation in `otherShapes`. What is drawn (2D, 3D, manual) comes from everyShapes(): everything in the order it
// was made (which matters for depth sorting and for linking hardware to the part before it).

/** Is this part timber or sheet (not hardware, cushion, roofing felt, glass)? */
export const isWood = (d) => d.kind !== 'cladding';
export const woodParts = (model) => model.parts;
export const isSteel = (d) => d.material === 'steel';
/** Shapes of hardware: the plate from b.hardware and the extra shapes from hardwareShape.js (d.hardware.shape). */
export const hardwareParts = (model) => model.hardwareShapes ?? [];
/** What one place of hardware adds to the shopping list: 1, 0 for the second half of a piece or pair, 0.5 for one of a pair. */
export const piecesAt = (model, d) => model._pieces?.get(d) ?? 1;
/** Fixings to the ground (post base, ground anchor): in the manual they go with the part they hold, wherever the design makes them. */
export const GROUND_FIXINGS = new Set(['postIron', 'postShoe', 'postShoe96', 'footingAnchor40', 'footingAnchor65', 'groundScrew76', 'groundScrew71']);
/** Other shapes: cushions, roofing felt, glass, insulation, a wall for orientation. */
export const otherShapes = (model) => model.otherShapes ?? [];
/** Everything that is drawn, in the order it was made. */
export const everyShapes = (model) => model._order ?? [...model.parts, ...hardwareParts(model), ...otherShapes(model)];
/** A subset in the order it was made (e.g. parts + shapes of an assembly). */
export function inOrder(model, list) {
  const every = everyShapes(model), idx = new Map(every.map((d, i) => [d, i]));
  return [...list].sort((a, b) => (idx.get(a) ?? 0) - (idx.get(b) ?? 0));
}

/** All parts of assembly `id`, including those of nested assemblies. */
export function partsFrom(model, id) { return model.parts.filter((d) => d.assembly?.includes(id)); }
/** All shapes (hardware, cladding) of assembly `id`. */
export function shapesFrom(model, id) { return [...hardwareParts(model), ...otherShapes(model)].filter((d) => d.assembly?.includes(id)); }

// ---------- visible faces ----------
// A part with `visible` gets no screw heads in its visible face (analysis/corrections.js turns them round):
//   'upper' – the top is visible (table top, seat, shelf, lid): screws from above are hidden;
//   'front' – the front or outside is visible (backrest, panel, side board): screws through the thickness are hidden.
// The design or block sets `visible` on b.part/b.block/b.sheet; without it no face counts as visible.

// ---------- Builder: API for designs ----------
/** What a fitting is screwed to. 'own': the design lists the screws itself. @typedef {'timber' | 'wall' | 'concrete' | 'own'} Base */
export class Builder {
  // Fields that exist only when a design uses them (`??=` on first use); declared here for the type check and as overview.
  /** @type {import('../types').Hardware[] | undefined} */ hardwareItems;
  /** anchor screws without a bracket, see anchorScrews() @type {number | undefined} */ looseAnchorScrews;
  /** @type {import('../types').BuildGroup[] | undefined} */ buildGroups;
  /** @type {import('../types').Strength[] | undefined} */ strength;
  /** @type {import('../types').Tilt[] | undefined} through tilt(), checked in calculate.js */ tiltCases;
  /** @type {string[] | undefined} */ adjustments;
  /** @type {import('../types').Vec3[][] | undefined} */ chains;
  /** @type {[import('../types').Vec3, import('../types').Vec3][] | undefined} */ glueLineLines;
  /** @type {import('../types').Weld[] | undefined} through weld() */ welds;
  /** @type {boolean | undefined} through abort(): building stopped, the checks then skip some rules */ aborted;
  /** @type {{id: number, name: string, explanation: string, start: number, perKind?: boolean, turned?: boolean, together?: boolean | string[], apart?: boolean}[] | undefined} open assemblies (stack) */ _asm;
  /** @type {number} last assembly id given out */ _asmCounter = 0;
  /** @type {import('../types').Part[] | undefined} */ _units;   // first part of every separate unit after the first
  /** @type {boolean | undefined} */ _unitOpen;
  /** @type {boolean} */ outside;
  // set by calculate.js after building
  /** @type {number | undefined} */ doubled;
  /** @type {number | undefined} */ moved;
  /** @type {{flipped: number, cleats: number, pockets: number} | undefined} */ hidden;
  /** @type {unknown[] | undefined} */ glueSeams;
  /** @type {{name: string, kg: number, e: number, a: number, wide: number, extra: number, H: number, Rd: number, screws: string, door: boolean, ok: boolean}[] | undefined} through checkHinges */ hingeCheck;

  /**
   * @param cat      Catalogue
   * @param groups   allowed timber groups (in order of preference)
   * @param fixMat   material of the fastenings (stainless_a2, hotDipGalvanised, ...)
   */
  constructor(cat, { groups, fixMat, outside = false }) {
    this.cat = cat;
    this.groups = groups;
    this.fixMat = fixMat;
    /** other handles than steel ones, see blocks/pull.js @type {string | undefined} */ this.pulls = undefined;
    // does the design stand outside (service class 3 in the strength check)? Input, not part of the model: not enumerable
    Object.defineProperty(this, 'outside', { value: outside, enumerable: false });
    /** @type {import('../types').Part[]} timber and sheets */
    this.parts = [];
    /** @type {import('../types').Part[]} shapes of hardware (b.hardware, hardwareShape.js) */
    this.hardwareShapes = [];
    /** What a place of hardware adds to the shopping list (read through piecesAt; the snapshot skips `_` fields). */
    this._pieces = new WeakMap();
    /** @type {import('../types').Part[]} cushions, roofing felt, glass, insulation … (display and weight only) */
    this.otherShapes = [];
    /** @type {import('../types').Part[]} everything in the order it was made (see everyShapes) */
    this._order = [];
    /** @type {import('../types').Fastening[]} */
    this.fastening = [];
    /** @type {import('../types').Size[]} */
    this.sizes = [];
    /** @type {import('../types').Text[]} */
    this.texts = [];
    /** @type {import('../types').Message[]} */
    this.messages = [];
    /** @type {string[]} */
    this.steps = [];
    /** @type {{label: string, value: string}[]} */
    this.info = [];
    /** @type {import('../types').Article[]} */
    this.other = [];       // extra articles: {name, count, unit price, packs, explanation}
    /** @type {{label: string, min: number}[]} */
    this.extraTime = [];    // extra work: {label, min}
    /** @type {string | undefined} */ this.glueName = undefined;   // another glue than usual for inside or outside
    this.glueLine = 0;          // number of glued joints (5 ml each)
    this.wetGlue = false;       // indoor design that needs the exterior glue
    /** @type {import('../types').Assembly[]} */
    this.assemblies = []; // part drawings: {name, parts, fix, count}
    /** @type {import('../types').Hole[]} */
    this.holes = [];        // holes without a fastener (chain, eye bolt, cable): {pos, dir, d, L, label}
  }

  /**
   * Assembly (part drawing): everything made between begin() and end() belongs to it. A second assembly with the same
   * name only adds to the count (it is drawn once).
   */
  /**
   * Returns the id of the assembly. Every part and fastening made after it gets the path of open assembly ids
   * (outer → inner) in `assembly`; assemblies may be nested (e.g. a glued top inside a frame).
   * `perKind`: the manual shows every kind of part in its own step, also with more than five kinds. `turned`: made upside
   * down, so what lies below it is fitted onto it afterwards (the manual does not keep it apart to place it last).
   * `together`: glued in one go, because dowels at both ends leave no room for a part that comes later: the manual shows all
   * its kinds (true) or the kinds named in one step. `apart`: made on
   * its own and placed in or on the rest at the end.
   * @returns {number}
   */
  begin(name, explanation = '', { perKind = false, turned = false, together = false, apart = false } = {}) {
    const id = ++this._asmCounter;
    (this._asm ??= []).push({ id, name, explanation, perKind, turned, together, apart, start: this._order.length });
    return id;
  }
  end() {
    const s = this._asm?.pop();
    if (!s) return;
    (this.buildGroups ??= []).push({ id: s.id, name: s.name, explanation: s.explanation, depth: this._asm.length, ...(s.perKind ? { perKind: true } : {}), ...(s.turned ? { turned: true } : {}), ...(s.together ? { together: s.together } : {}), ...(s.apart ? { apart: true } : {}) });   // every copy (manual)
  }

  /** Path of open assemblies for a new part or fastening (undefined outside an assembly). */
  _asmPad() { return this._asm?.length ? this._asm.map((x) => x.id) : undefined; }

  /** After design.build: assemblies that were not closed with end() lapse; corrections fall outside them. */
  closeAssemblies() { this._asm = undefined; }

  /** Takes a screw or bolt away again (e.g. one the drill cannot reach, while others hold the part). */
  removeScrew(screw) {
    const i = this.fastening.indexOf(screw);
    if (i >= 0) this.fastening.splice(i, 1);
  }

  /** Takes a part away again (e.g. a cleat that fits nowhere); fastenings through it are up to the caller. */
  removeItem(part) {
    for (const list of [this.parts, this.hardwareShapes, this.otherShapes, this._order]) {
      const i = list.indexOf(part);
      if (i >= 0) list.splice(i, 1);
    }
  }

  /**
   * After building and the corrections: derives the part drawings (`assemblies`) from the ids. A second copy with the
   * same name only adds to the count (drawn once).
   */
  deriveAssemblies() {
    this.assemblies = [];
    for (const g of this.buildGroups ?? []) {
      const existing = this.assemblies.find((x) => x.name === g.name);
      if (existing) { existing.count++; continue; }
      const parts = partsFrom(this, g.id);
      if (parts.length || shapesFrom(this, g.id).length) this.assemblies.push({ name: g.name, explanation: g.explanation, parts, shapes: shapesFrom(this, g.id), fix: this.fastening.filter((f) => f.assembly?.includes(g.id)), count: 1 });
    }
  }

  /** Drilled hole (on the drawings, not in the shopping list): pos = start, dir = drilling direction, L = depth. */
  /**
   * Hole without a fastener. `to`: second centre → a slot (hand hole: 2 holes Ø d, saw out between them). Holes from Ø20
   * (nest box entrance, hand hole, cable hole) are also drawn as an opening (3D and elevations): a dark shape on the face
   * of the part where the hole goes in and comes out.
   * shown: draw that opening for a smaller hole too (a row of holes that sets a height).
   * outsideSize: the hole is in an outer face; its 0.5 mm shape does not count in the main sizes of the assembly drawing.
   * @param {any} o
   */
  hole({ pos, dir, d, L, label, to, outsideSize = false, shown = d >= 20 }) {
    /** @type {import('../types').Hole} */
    const g = { kind: 'hole', pos, dir: norm(dir), d, L, hole: d, label };
    if (to) g.to = to;
    this.holes.push(g);
    if (shown) this._holeOpening(g, outsideSize);
  }

  /** Opening of a hole (display only): the outline square to the hole, projected on the face of the part. */
  _holeOpening(g, outsideSize) {
    const part = this.parts.find((dd) => inside(dd, add(g.pos, mul(g.dir, 1.5)), 0.3));
    if (!part) return;
    const sl = g.to ? len(sub(g.to, g.pos)) : 0;
    const helpers = Math.abs(g.dir[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
    const e1 = sl ? norm(sub(g.to, g.pos)) : norm(cross(g.dir, helpers)), e2 = norm(cross(g.dir, e1));
    const r = g.d / 2, n = 12, outline = [];
    if (!sl) for (let i = 0; i < 2 * n; i++) { const a = (i * Math.PI) / n; outline.push([r * Math.cos(a), r * Math.sin(a)]); }
    else {
      for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + (i * Math.PI) / n; outline.push([sl + r * Math.cos(a), r * Math.sin(a)]); }
      for (let i = 0; i <= n; i++) { const a = Math.PI / 2 + (i * Math.PI) / n; outline.push([r * Math.cos(a), r * Math.sin(a)]); }
    }
    for (const [basis, sgn] of [[g.pos, -1], [add(g.pos, mul(g.dir, g.L ?? 0)), 1]]) {
      // face of the part where the hole goes in or comes out
      const v = part.surfaces.reduce((a, c) => (dot(c.n, g.dir) * sgn > dot(a.n, g.dir) * sgn ? c : a));
      const c = dot(v.n, g.dir);
      if (Math.abs(c) < 0.3 || Math.abs(dot(sub(basis, v.c), v.n)) > 2) continue;   // blind hole or no face
      const pts = outline.map(([a, b2]) => {
        const p = add(basis, add(mul(e1, a), mul(e2, b2)));
        return add(add(p, mul(g.dir, dot(sub(v.c, p), v.n) / c)), mul(v.n, 0.2));
      });
      const opening = this.cladding({ name: 'Opening', poly: pts, n: v.n, as: e1, t: 0.5, colour: '#1d1a17', hole: true });
      opening.holeIn = part;
      if (outsideSize) opening.outsideSize = true;
    }
  }

  /** Glue line as a line (mitre, mortise and tenon): shown on the drawings. */
  glueSeamLine(p1, p2) { (this.glueLineLines ??= []).push([p1, p2]); }

  /**
   * Weld along a run of points, on the edge where two steel parts meet. a: throat thickness (at least the wall of the thinnest
   * tube: then the weld is as strong as the tube). closed: back to the first point. flush: numbers of the runs that are ground
   * flat because something lies against them; do not count those for the strength.
   */
  weld({ points, a, label, closed = false, flush = [] }) {
    const pad = this._asmPad(), n = points.length;
    for (let i = 0; i < (closed ? n : n - 1); i++) (this.welds ??= []).push({ p1: points[i], p2: points[(i + 1) % n], a, label, ...(flush.includes(i) ? { flush: true } : {}), ...(pad ? { assembly: pad } : {}) });
  }

  /**
   * Tipping case: a load P (N) at `armLoad` from the tipping line, against the own weight (+ extraKg) at `armWeight`.
   * calculate.js checks it after building (safety ≥ 1.5).
   * @param {import('../types').Tilt} scenario
   */
  tilt(scenario) { (this.tiltCases ??= []).push(scenario); }

  /** Building stopped (impossible combination, with a message): the checks skip the coherence rules. */
  abort() { this.aborted = true; }

  /** Counts glued joints (5 ml each; the glue line itself comes from `glued`, the screw label or a glue line stroke). */
  glue(n = 1) { this.glueLine += n; }

  /** For something indoors that gets wet: the exterior glue on the shopping list. */
  waterproofGlue() { this.wetGlue = true; }

  /** A setting was adjusted automatically: message + shown above the 3D view. */
  adjusted(text) { this.message('warning', text, 'adjusted'); (this.adjustments ??= []).push(text); }

  /**
   * Message for the user (once per text). `code` says where it comes from, so tools can filter on it: 'design' (the design
   * rejects a setting or warns), 'adjusted', 'verify.*', 'material.*', 'strength.*', 'stability.*', 'buildUp.exception' …
   * @param {'error' | 'warning' | 'info'} type
   * @param {string} text
   * @param {string} [code]
   */
  message(type, text, code = 'design') { if (!this.messages.some((m) => m.text === text)) this.messages.push({ type, text, code }); }

  _group(section, groups) {
    const g = groups ?? this.groups;
    const r = this.cat.searchSection(section, g);
    if (!r) {
      const alt = this.cat.sectionList(g).filter((m) => m.split('x')[1] === section.split('x')[1]);
      this.message('error', `Section ${section.replaceAll('x', '×')} is not a standard size as ${g.map((x) => this.cat.nameGroup(x).split(/[,(]/)[0].trim()).join(' / ')}.${alt.length ? ` Available: ${alt.map((m) => m.replace('x', '×')).join(', ')}.` : ''}`, 'material.section');
      return g[0];
    }
    if (r.item.certainty === 'low') this.message('warning', `Section ${section} (${this.cat.nameGroup(r.group)}) may be hard to get – check in the shop.`, 'material.uncertain');
    return r.group;
  }

  /**
   * General part from an outline. o.rolled: { t, w } real size of this shape when it is one of the plates of a rolled section, or
   * a plate drawn on its edge (steel only): the section then says what you order.
   */
  part(o) {
    const { t, w } = parseSize(o.section);
    const group = o.group ?? this._group(o.section, o.groups);
    const d = makePart({ ...o, t: o.rolled?.t ?? t, w: o.rolled?.w ?? o.rip ?? w, group });
    if (o.rip) { d.rip = o.rip; d.ripCuts = o.ripCuts ?? 1; }
    if (o.colour) d.colour = o.colour;       // painted part: its colour in 3D
    if (o.glued) d.glued = true;             // part of a glued panel (glue lines on the drawing)
    if (o.works) d.works = true;                   // timber that moves (weatherboarding, lap boarding): deliberately 1 fastener per crossing
    if (o.loose) d.loose = o.loose;                      // removable, lies in a rebate or runner (no fastening)
    if (this.cat.isSteel(group)) { d.material = 'steel'; const { wall } = this.cat.item(group, o.section) ?? {}; if (wall) d.wall = wall; if (group === 'steelRod') d.round = true; }
    if (group === 'dowelRod') d.round = true;       // round timber: a cylinder along d.as in 3D (the 4-corner outline stays for sizes and checks)
    this._checkLength(d);
    this._freshPart(d);
    return d;
  }

  /** Block parallel to the axes between min and max; the section decides the orientation. */
  /** o.rip = real width after ripping (sawing lengthwise) on the table saw */
  block(o) {
    const { t, w: w0 } = parseSize(o.section);
    const w = o.rip ?? w0;
    if (o.rip && o.rip > w0 + EPS) throw new Error(`${o.name}: ripping to ${o.rip} mm is not possible from ${o.section}`);
    const m = sub(o.max, o.min).map(Math.abs);
    const idx = [0, 1, 2].sort((a, b) => m[a] - m[b]);
    let [iT, iW, iL] = idx;
    // thickness and width can be equal (45x45): find the right match
    if (Math.abs(m[iT] - t) > EPS && Math.abs(m[iW] - t) < EPS) [iT, iW] = [iW, iT];
    if (Math.abs(m[iT] - t) > EPS || Math.abs(m[iW] - w) > EPS) {
      // the length can be shorter than the width (short cleats)
      const alt = [0, 1, 2].find((i) => Math.abs(m[i] - t) < EPS);
      const altW = [0, 1, 2].find((i) => i !== alt && Math.abs(m[i] - w) < EPS);
      if (alt === undefined || altW === undefined) throw new Error(`Block ${o.name}: sizes ${m.map(Math.round)} do not match ${o.section}`);
      iT = alt; iW = altW; iL = 3 - iT - iW;
    }
    const e = (i) => { const v = [0, 0, 0]; v[i] = 1; return v; };
    const lo = o.min.map((x, i) => Math.min(x, o.max[i]));
    const hi = o.min.map((x, i) => Math.max(x, o.max[i]));
    const P = (a, b) => { const p = [...lo]; p[iL] = a ? hi[iL] : lo[iL]; p[iW] = b ? hi[iW] : lo[iW]; return p; };
    let poly = [P(0, 0), P(1, 0), P(1, 1), P(0, 1)];
    // bevelled corners (45°): o.bevel = { direction: [x,y,z], size } or a list of them.
    // direction across the width → both corners on that side (e.g. underside of a rail, at both ends);
    // direction along the length → both corners at that end (e.g. front of an armrest);
    // direction along both (e.g. [0, -1, -1]) → only that corner (free front at the bottom).
    const list = o.chamfer ? (Array.isArray(o.chamfer) ? o.chamfer : [o.chamfer]) : [];
    if (list.length) {
      const corners = [[0, 0], [1, 0], [1, 1], [0, 1]], bevelled = new Map();
      for (const a of list) {
        // direction with two components (length and width): only that corner
        if (Math.abs(a.direction[iL]) > 0.3 && Math.abs(a.direction[iW]) > 0.3) {
          const pL = a.direction[iL] > 0 ? 1 : 0, pW = a.direction[iW] > 0 ? 1 : 0;
          const size = Math.min(a.size ?? 25, m[iW] / 2 - 1, m[iL] / 2 - 1);
          corners.forEach(([ha, hb], i) => { if (ha === pL && hb === pW) bevelled.set(i, size); });
          continue;
        }
        const k = [0, 1, 2].reduce((x, y) => (Math.abs(a.direction[y]) > Math.abs(a.direction[x]) ? y : x), 0);
        const pos = a.direction[k] > 0 ? 1 : 0;
        const size = Math.min(a.size ?? 25, m[iW] / 2 - 1, m[iL] / 2 - 1);
        corners.forEach(([ha, hb], i) => { if ((k === iW && hb === pos) || (k === iL && ha === pos)) bevelled.set(i, size); });
      }
      const pt = (/** @type {number[]} */ [ha, hb]) => P(ha, hb);
      const toward = (p, q, d) => { const v = sub(q, p), L = Math.hypot(...v); return p.map((x, i) => x + (v[i] / L) * d); };
      poly = [];
      corners.forEach((h, i) => {
        if (!bevelled.has(i)) { poly.push(pt(h)); return; }
        const previous = pt(corners[(i + 3) % 4]), next = pt(corners[(i + 1) % 4]), p = pt(h), d = bevelled.get(i);
        poly.push(toward(p, previous, d), toward(p, next, d));
      });
      // a chamfer along the thickness cuts no corner of the outline: nothing to say about it
      if (bevelled.size) o = { ...o, remark: [o.remark, `corners chamfered 45° (${Math.round(Math.max(...bevelled.values()))} mm)`].filter(Boolean).join(' · ') };
    }
    return this.part({ ...o, poly, n: e(iT), as: e(iL), length: m[iL] });
  }

  /** Sheet (limfog/plywood) as a block parallel to the axes. b/l follow from the sizes. */
  /**
   * Cladding (e.g. roof shingles): only shown in 3D and on the drawing, not in the parts list, cutting plan or finish.
   * The material goes into the shopping list through b.article().
   * o: {name, poly, n, as, t, colour}
   */
  cladding(o) {
    const d = makePart({ ...o, kind: 'cladding', group: 'cladding', w: o.w, length: o.length });
    d.colour = o.colour ?? '#333333';
    d.kg = o.kg ?? 0;                               // explicit weight (e.g. shingles); 0 = negligible
    if (o.seeThrough != null) d.seeThrough = o.seeThrough;   // see-through in 3D (glass, multiwall sheet)
    if (o.mesh) d.mesh = true;                        // net or mesh: outline only on the drawings
    if (o.hole) d.hole = true;                        // opening of a hole (display only)
    if (o.hardware) d.hardware = o.hardware;              // hardware: {id, label, shape?} (goes into hardwareShapes)
    this._freshPart(d);
    return d;
  }

  sheet(o) {
    const m = sub(o.max, o.min).map(Math.abs);
    const iT = [0, 1, 2].find((i) => Math.abs(m[i] - o.thickness) < EPS);
    if (iT === undefined) throw new Error(`Sheet ${o.name}: no axis with thickness ${o.thickness}`);
    const rest = [0, 1, 2].filter((i) => i !== iT).sort((a, b) => m[b] - m[a]);
    const [iL, iW] = rest;
    const e = (i) => { const v = [0, 0, 0]; v[i] = 1; return v; };
    const lo = o.min.map((x, i) => Math.min(x, o.max[i]));
    const hi = o.max.map((x, i) => Math.max(x, o.min[i]));
    const P = (a, b) => { const p = [...lo]; p[iL] = a ? hi[iL] : lo[iL]; p[iW] = b ? hi[iW] : lo[iW]; return p; };
    const p = this.cat.sheet(o.kind);
    if (!p) this.message('error', `Sheet type ${o.kind} unknown.`, 'material.sheetType');
    else if (!p.thicknesses.includes(o.thickness)) this.message('error', `${p.name ?? p.name_sv}: thickness ${o.thickness} mm not in the catalogue (${p.thicknesses.join(', ')}).`, 'material.sheetThickness');
    const sheet = { kind: o.kind, thickness: o.thickness, b: m[iW], l: m[iL] };
    const fmt = this.cat.chooseSheetFormat(o.kind, o.thickness, sheet.b, sheet.l);
    if (!fmt) this.message('error', `${o.name}: ${Math.round(sheet.b)} × ${Math.round(sheet.l)} mm is larger than the largest standard sheet ${p?.name_sv ?? o.kind}. Choose boards or a smaller size.`, 'material.sheetFormat');
    const d = makePart({
      ...o, kind: 'sheet', section: `${o.thickness}`, group: o.kind, t: o.thickness, w: m[iW],
      poly: [P(0, 0), P(1, 0), P(1, 1), P(0, 1)], n: e(iT), as: e(iL), length: m[iL], sheet,
    });
    if (o.loose) d.loose = o.loose;                      // removable or on an appliance (no fastening of its own)
    this._freshPart(d);
    return d;
  }

  _freshPart(d) {
    const pad = this._asmPad();
    if (pad) d.assembly = pad;
    (isWood(d) ? this.parts : d.hardware ? this.hardwareShapes : this.otherShapes).push(d);
    this._order.push(d);
    if (this._unitOpen && isWood(d)) { (this._units ??= []).push(d); this._unitOpen = false; }
  }

  _newFastening(f) {
    const pad = this._asmPad();
    if (pad) f.assembly = pad;
    this.fastening.push(f);
  }

  _checkLength(d) {
    const max = Math.max(...(isSteel(d) ? this.cat.lengthOptions(d.group, d.section).map((o) => o.length) : this.cat.standardLengths));
    if (d.length > max) this.message('error', `${d.name} is ${Math.round(d.length)} mm – longer than the longest standard length (${max} mm).`, 'material.length');
  }

  // ---------- fastening ----------
  /**
   * Carriage bolt through `clamp` mm of timber. pos = head side, dir = direction into the timber. nut: 'nutLock' (what turns or shakes),
   * 'nutWing' (loosened by hand) or false: the design lists the nut itself (star knob, eye nut). nuts: 2 for two against each other.
   * @param {{ pos: number[], dir: number[], clamp: number, d?: number, label: string, nut?: 'nutHex' | 'nutLock' | 'nutWing' | false, nuts?: number }} o
   */
  bolt({ pos, dir, clamp, d = 10, label, nut = undefined, nuts = 1 }) {
    const b = this.cat.chooseBolt(d, clamp, nuts);
    if (b.too_short) this.message('error', `No carriage bolt M${d} long enough for ${clamp} mm.`, 'material.bolt');
    this._newFastening({ kind: 'bolt', d, L: b.L, clamp, pos, dir: norm(dir), mat: this.fixMat, label, hole: d + this.cat.fix.bolts.carriageBolt.holeClearance_mm, ...(nut !== undefined ? { nut } : {}), ...(nuts > 1 ? { nuts } : {}) });
  }

  /** Screw. through = thickness of the first part (the one being fixed), receive = available depth in the second part. */
  screw(o) {
    // pair: two screws side by side (rule: at least 2 per crossing), within both parts
    if (o.pair) {
      const { pair, ...r } = o, n = norm(o.dir);
      const insideD = (d, pt, tol = -3) => inside(d, pt, tol);
      const at = (p, k) => p.map((v, i) => v + n[i] * k);
      const head = this.parts.find((d) => insideD(d, at(o.pos, 1), 0.3));
      const L = (o.through ?? 0) + (o.insertion ?? 20);
      const recv = head && this.parts.find((d) => d !== head && insideD(d, at(o.pos, L - 2), 0.3));
      const axes = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].filter((a) => Math.abs(a[0] * n[0] + a[1] * n[1] + a[2] * n[2]) < 0.5);
      const mv = (a, k) => o.pos.map((v, i) => v + a[i] * k);
      const candidate = [];
      for (const d of [15, 12, 20, 10, 8]) for (const a of axes) candidate.push([mv(a, -d), mv(a, d)]);
      if (axes.length === 2) for (const d of [10, 8]) { const [a, c] = axes; candidate.push([mv(a, -d).map((v, i) => v - c[i] * d), mv(a, d).map((v, i) => v + c[i] * d)], [mv(a, -d).map((v, i) => v + c[i] * d), mv(a, d).map((v, i) => v - c[i] * d)]); }
      for (const d of [20, 16]) for (const a of axes) candidate.push([o.pos, mv(a, d)], [o.pos, mv(a, -d)]);
      if (head && recv) for (const [pa, pc] of candidate) {
        if ([pa, pc].every((p) => insideD(head, at(p, (o.through ?? 2) / 2), -2.5) && insideD(recv, at(p, ((o.through ?? 0) + L) / 2), -2.5) && insideD(recv, at(p, L - 2), 0.3))) { this.screw({ ...r, pos: pa }); this.screw({ ...r, pos: pc }); return; }
      }
      this.screw(r);
      return;
    }
    return this._screw(o);
  }

  _screw({ pos, dir, through, receive = Infinity, type, label, insertion, fromRear = false }) {
    // fromBehind: the screw is drawn through the visible board (pos on the visible face, dir to the support). It is driven
    // from the other side: through the support, with the point ≥ 6 mm below the visible face.
    if (fromRear) {
      const n = norm(dir), at = (k) => pos.map((v, i) => v + n[i] * k);
      const insideD = (d, pt) => inside(d, pt, 0.3);
      const support = this.parts.find((d) => insideD(d, at(through + 2)) && !insideD(d, at(through / 2)));
      if (support) {
        let T = 2; while (T < 400 && insideD(support, at(through + T + 0.5))) T += 0.5;
        const choice = this._fromBehind(T, through, type);
        if (choice) {
          const Tb = T - choice.cb, e = this._besideTimber({ pos: at(through + T), n, T, through, support });
          return this._screw({ pos: at(through + Tb).map((v, i) => v + e[i]), dir: n.map((v) => -v), through: Tb, receive: through, insertion: choice.l - Tb, type: choice.ty, label: `${label} (from below/behind${choice.cb ? `, head ${Math.round(choice.cb)} mm countersunk` : ''})` });
        }
      }
    }
    const s0 = this.cat.fix.screws[type];
    const desired = through + (insertion ?? Math.max(8 * s0.diameter, through));
    const maxL = through + receive - 5;
    let s = this.cat.chooseScrew(type, Math.min(desired, maxL));
    if (s.L > maxL) {
      const shorter = [...s0.lengths].reverse().find((l) => l <= maxL);
      if (shorter) s = { ...s, L: shorter };
      else this.message('warning', `${label}: no ${s0.name} short enough (max ${Math.round(maxL)} mm).`, 'material.screw');
    }
    // no length from the shop grips the second part well (4 × 50 through 43 mm into a board of 21): sink the head (hole Ø10)
    // nor as deep as the joint needs (analysis/screwBite.js)
    const need = biteNeeded(s0.diameter, receive), best = Math.max(Math.min(receive - 6, 4 * s0.diameter, desired - through), Math.ceil(need)), grip = s.L - through, sunk = Math.round(best - grip), n = norm(dir);
    const short = grip < need - 1 && !/glue|countersunk/i.test(label) && !/angle|pocket|45°/i.test(label);
    if ((short || grip < Math.min(best, Math.max(10, 2.3 * s0.diameter))) && sunk >= 2 && sunk <= through / 2 && through - sunk >= 20 && s0.diameter <= 6 && !/countersunk/.test(label)) {
      pos = pos.map((v, i) => v + n[i] * sunk);
      label = `${label} (head ${sunk} mm countersunk)`;
    } else if (s.L < through + 5 && desired > s.L) this.message('warning', `${label}: no ${s0.name} long enough to hold (longest ${s.L} mm through ${Math.round(through)} mm).`, 'material.screw');
    this._newFastening({ kind: 'screw', type, d: s.d, L: s.L, pos, dir: n, mat: this.fixMat, label, pilot: s0.predrill_mm });
  }

  /**
   * Screw from behind through T mm of support into a visible board of `through` mm: the point stays ≥ 6 mm below the face and grips
   * 4·d, or what the board allows. First the asked kind, then a heavier one; no length that fits: the head countersunk (hole Ø10),
   * as little as possible. null: no screw from behind reaches it.
   */
  _fromBehind(T, through, type) {
    const room = through - 6, kinds = [...new Set([...(['woodScrew', 'deckScrew'].includes(type) ? [type] : []), 'structuralScrew5', 'structuralScrew6'])];
    const sizes = kinds.flatMap((ty) => { const s = this.cat.fix.screws[ty]; return s.lengths.map((/** @type {number} */ l) => ({ ty, l, want: Math.min(room, 4 * s.diameter) })); }).filter((q) => q.l <= T + room && q.l <= 200);
    const deep = T >= 80;                                 // longScrews() in verify.js: never 80 mm or more of screw in the support
    const good = sizes.find((q) => q.l - T >= Math.max(q.want - 3, Math.min(q.want, 8)));
    if (good && !deep) return { ...good, cb: 0 };
    const sunk = sizes.map((q) => ({ ...q, cb: T + q.want - q.l })).filter((q) => T - q.cb >= 20 && T - q.cb < 80 && q.cb <= Math.min(50, T / 2)).sort((x, y) => x.cb - y.cb)[0];
    const near = sizes.filter((q) => q.l - T >= Math.min(12, room - 1)).sort((x, y) => y.l - x.l)[0];
    return (near && !(deep && sunk) ? { ...near, cb: 0 } : sunk) ?? null;
  }

  /**
   * Shift for a screw from behind whose head (pos, on the rear of `support`) would sit under another timber, such as the end of
   * a rail against the same post: the nearest place beside it, still in both parts. Nothing free: no shift.
   */
  _besideTimber({ pos, n, T, through, support }) {
    const sum = (a, k, d, l) => a.map((v, i) => v + n[i] * k + d[i] * l);
    const covered = (d, l) => this.parts.some((q) => q !== support && inside(q, sum(pos, 8, d, l), 0));
    if (!covered(n, 0)) return [0, 0, 0];
    const axes = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].filter((a) => Math.abs(a[0] * n[0] + a[1] * n[1] + a[2] * n[2]) < 0.1);
    const board = this.parts.find((q) => q !== support && inside(q, sum(pos, -T - through / 2, n, 0), 0));
    for (const l of [10, 16, 22, 30, 40, 50, 65, 80]) for (const d of axes) for (const s of [l, -l]) {
      if (covered(d, s) || !board || !inside(board, sum(pos, -T - through / 2, d, s), -9) || !inside(support, sum(pos, -T / 2, d, s), -9)) continue;
      if (this.fastening.some((f) => f.pos && Math.hypot(...f.pos.map((v, i) => v - pos[i] - d[i] * s)) < 12)) continue;
      return d.map((v) => v * s);
    }
    return [0, 0, 0];
  }

  // ---------- annotations ----------
  /** Dimension line. view: front|side|upper ; direction: h|v ; flank: upper|lower|left|right */
  size(view, p1, p2, direction, flank, level = 0, text) {
    this.sizes.push({ view, p1, p2, direction, flank, level, text });
  }
  text(view, p, text, dx = 0, dy = 0) { this.texts.push({ view, p, text, dx, dy }); }
  step(text) { this.steps.push(text); }

  /**
   * Bending check of a board (simplified, in the manner of Eurocode 5).
   * kind 'middle'      : point load P halfway between two supports (span L)
   * kind 'cantilever'  : point load P at the free end (cantilever L)
   * n boards share the load. E and fm,d from strength.js: strength class (grade,
   * otherwise what the shop sells in that section), load duration (short/medium/long/permanent) and service class (1–3, outdoors 3 by default).
   * Load factor 1.5 × γd: consequence 'low' (furniture, 0.83) or 'high' (roof, raised bed, building: 1).
   * Deflection (with creep under a permanent load) at most L/200 (span; L/150 with creep) or L/100 (cantilever).
   */
  /** A separate unit starts here (e.g. the second bench of a set): it gets its own coherence check. */
  // The part itself is kept, not an index in `parts`: removing parts shifts the indexes.
  newUnit() { this._unitOpen = true; }
  get units() { return (this._units ?? []).filter((d) => this.parts.includes(d)); }

  /** Chain (display only): polyline of points. */
  chain(points) { (this.chains ??= []).push(points); }

  /**
   * Loose article from the catalogue, fastening.hardware (chain, roofing felt, glue …). Hardware with a fixed place
   * (hinge, lock, bracket, wheel, hook …) goes through b.hardware/b.angleBracket/b.wallAnchor, so its position is on the
   * drawing; otherwise a check fails. packed: buy per pack from the catalogue.
   */
  article(id, count, explanation = '', { withPlace = false, packed = false } = {}) {
    if (!withPlace && PLACE_BOUND.has(id)) this.message('error', `Check: ${id} is ironmongery with a fixed place – use b.hardware/b.angleBracket/b.wallAnchor (position on the drawing).`, 'verify.ironmongeryPlace');
    const a = this.cat.fix.hardware?.[id] ?? this.cat.fix.other?.[id];
    if (!a) { this.message('error', `Check: article ${id} is not in the catalogue.`, 'verify.article'); return; }
    const existing = this.other.find((o) => o.id === id);
    if (existing) { existing.count = Math.round((existing.count + count) * 1e4) / 1e4; return; }
    this.other.push({ id, name: a.name, sv: a.name_sv, count, priceSt: a.price_st, ...(packed && a.packs ? { packs: a.packs } : {}), explanation: explanation || a.remark || '' });
  }

  /** Anchor screws 5 × 35 that no angle bracket accounts for (post irons, post bases); see analysis/bracketScrews.js. @param {number} n */
  anchorScrews(n) { this.looseAnchorScrews = (this.looseAnchorScrews ?? 0) + n; }

  /**
   * Hardware with a place (hinge, lock, bracket, wheel, hook …): goes into the shopping list, the 3D view and the drawings
   * (dimensioned on the part it sits on).
   * pos: middle of the contact face · n: outward normal of that face (the hardware lies on that side)
   * as: long direction of the hardware · size: [length, width, thickness] in mm
   * leafId: assembly of the door or window a hinge carries, when the hinge is set outside that assembly
   */
  hardware({ id, pos, n, as, size = [60, 30, 3], label = '', colour = '#3b3b3b', count = 1, explanation, hingeAxis = null, group = null, pin = null, shape = true, leafId = undefined, leaf = undefined, crop = false, base = /** @type {Base} */ ('timber') }) {
    this.article(id, count, explanation ?? label, { withPlace: true });
    const N = norm(n), A = norm(as), B = cross(N, A), [l, w, t] = size;
    const corner = (a, c) => add(pos, add(mul(A, a * l / 2), mul(B, c * w / 2)));
    const name = label || this.cat.fix.hardware?.[id]?.name || id;
    // a turned knob stands on a round foot, everything else on a plate
    const poly = id === 'woodKnob' ? Array.from({ length: 12 }, (_, i) => corner(0.5 * Math.cos((i * Math.PI) / 6), 0.5 * Math.sin((i * Math.PI) / 6)))
      : [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)];
    const d = this.cladding({ name, poly, n: N, as: A, t, colour, kg: 0, hardware: { id, label: name } });
    this._pieces.set(d, count);
    // hinges: hinge axis + group (one door/lid) for the check "all hinges on one axis"
    // (a fitting that is given an axis, such as a folding bracket, turns as well)
    const sch = HINGES.has(id) || hingeAxis !== null;
    const grp = group ?? (this._asm?.length ? `asm${this._asm[this._asm.length - 1].start}` : explanation ?? label);
    (this.hardwareItems ??= []).push({ id, pos, n: N, as: A, size, label: d.hardware.label, explanation, part: d, ...(crop ? { crop } : {}), ...(leaf ? { leaf } : {}), ...(base !== 'timber' ? { base } : {}), ...(sch ? { hingeAxis: norm(hingeAxis ?? as), group: grp, pin: pin ?? pos, ...(leafId != null ? { leafId } : {}) } : {}) });
    if (shape) hardwareShape(this, { id, pos, n: N, as: A, size, hingeAxis: sch ? norm(hingeAxis ?? as) : null, pin: pin ?? null, leaf });
    return d;
  }

  /**
   * Angle bracket (70 × 70) in an inside corner: c = point on the corner line, nA/nB = outward normals of the two faces
   * the legs lie on (e.g. top of the foot beam [0,0,1] and side of the post [1,0,0]).
   * baseA/baseB: what that leg is screwed to, 'timber', 'wall' or 'concrete'. The screws come on the shopping list by themselves
   * (analysis/bracketScrews.js); do not list them in the design.
   */
  angleBracket({ c, nA, nB, explanation = '', id = 'bracket70', leg = 70, wide = 40, baseA = /** @type {Base} */ ('timber'), baseB = /** @type {Base} */ ('timber') }) {
    const A = norm(nA), B = norm(nB), [bA, bB] = Array.isArray(leg) ? leg : [leg, leg];
    this.hardware({ id, pos: add(c, mul(B, bA / 2)), n: A, as: B, size: [bA, wide, 3], label: `angle bracket ${Math.max(bA, bB)}`, explanation, base: baseA });
    this.hardware({ id, count: 0, pos: add(c, mul(A, bB / 2)), n: B, as: A, size: [bB, wide, 3], label: `angle bracket ${Math.max(bA, bB)}`, explanation, base: baseB });
  }

  /**
   * Brackets that fix the furniture to the wall (wall at +y or −y), on a part that stands against the wall (highest
   * first). Preferably invisible: under that part, the upright leg against the wall in free space (no back panel between), with
   * room for a drill in front of it;
   * otherwise on top. The flat leg lies completely on timber: deep enough → bracket 70, otherwise a small bracket 40;
   * x shifts towards the middle of the part when needed.
   */
  wallAnchor({ side = 1, xs = null, count = 2, explanation = 'anchor to the wall' }) {
    const parts = woodParts(this), bb = bounds;
    const B = parts.map(bb), yW = side > 0 ? Math.max(...B.map((b) => b[1][1])) : Math.min(...B.map((b) => b[1][0]));
    const x0 = Math.min(...B.map((b) => b[0][0])), x1 = Math.max(...B.map((b) => b[0][1]));
    const list = xs ?? Array.from({ length: count }, (_, i) => x0 + 80 + (i * (x1 - x0 - 160)) / Math.max(1, count - 1));
    const inD = (d, p) => inside(d, p, -0.3);
    const free = (p) => !parts.some((d) => inside(d, p, 0.3));
    // drawers come out for it
    const reach = (p) => !parts.some((d) => !/[Dd]rawer/.test(d.name) && inside(d, p, 0.3));
    const yIn = (t) => yW - side * t;
    const zMin = Math.min(...B.map((b) => b[2][0])), zMax = Math.max(...B.map((b) => b[2][1]));
    const used = [];
    for (const xw of list) {
      // candidates: parts against the wall, highest top first; x shifted to the middle of the part if needed
      const candidate = parts.map((d, i) => ({ d, b: B[i] })).filter(({ b }) => Math.abs((side > 0 ? b[1][1] : b[1][0]) - yW) < 25 && b[0][0] - 150 <= xw && b[0][1] + 150 >= xw)
        .sort((p1, p2) => p2.b[2][1] - p1.b[2][1]);
      let chosen = null, noRoom = false;
      // first try under the part everywhere (invisible), only then on top
      for (const lower of [true, false]) {
        // no room for a hand under it, or a bracket in sight on a low top: a long screw straight through a rail against the wall instead
        if (!lower && (noRoom || zMax - zMin < 1100) && this._throughRail({ xw, candidate, used, side, yIn, inD, free, reach, zLow: zMin + 0.6 * (zMax - zMin), explanation })) { chosen = true; break; }
        for (const { d, b } of candidate) {
          const z = lower ? b[2][0] : b[2][1], dz = lower ? 1 : -1;
          // under: only high up in the furniture (not under a leg on the floor)
          if (lower && (z - 75 < zMin + 100 || z < zMin + 0.6 * (zMax - zMin))) continue;
          const xm = Math.min(Math.max(xw, b[0][0] + 12), b[0][1] - 12);
          const mid = (b[0][0] + b[0][1]) / 2, towardMiddle = Math.sign(mid - xm) || 1;
          for (const x of lower ? [xm, ...[60, 120, 180].map((q) => xm + towardMiddle * q), mid] : [xm, mid]) {
            // under: with a back panel (and rear rail) against the wall, the upright leg goes against its inside
            // (long screw through it into the wall)
            let a = 0;
            if (lower) while (a < 70 && !free([x, yIn(a + 1), z - 5])) a += 1;
            if (a >= 70) continue;
            if (!inD(d, [x, yIn(a + 2), z + dz])) continue;
            let deep = 0; while (deep < 75 && inD(d, [x, yIn(a + deep + 3), z + dz])) deep += 1;
            const leg = deep >= 72 ? 70 : deep >= 42 ? 40 : 0, wide = leg === 70 ? 40 : 20;
            if (!leg || ![-1, 1].every((s2) => inD(d, [x + s2 * wide / 2, yIn(a + leg - 2), z + dz]) && inD(d, [x + s2 * wide / 2, yIn(a + 2), z + dz]))) continue;
            // under: the upright leg needs free space (no rail or board between)
            if (lower && ![-1, 0, 1].every((s2) => [3, leg / 2, leg - 2].every((k) => free([x + s2 * wide / 2, yIn(a + 1.5), z - k])))) continue;
            // the flat leg lies against the part, not across a rail or cleat below it, and a drill reaches the screws into the wall
            if (lower && ![-1, 1].every((s2) => [6, leg / 2, leg - 3].every((k) => free([x + (s2 * wide) / 3, yIn(a + k), z - 1.5])))) { noRoom = true; continue; }
            if (lower && ![-15, 15 - leg].every((dz2) => [8, 25, 50, 75, DRILL].every((k) => reach([x, yIn(a + k), z + dz2])))) { noRoom = true; continue; }
            if (used.some((g) => Math.abs(g - x) < 60)) continue;
            chosen = { x, z, leg, wide, lower, a }; break;
          }
          if (chosen) break;
        }
        if (chosen) break;
      }
      if (!chosen) { this.message('warning', `Wall anchor at x = ${Math.round(xw)}: no part against the wall with room for an angle bracket – fix the furniture to the wall with a hanging eye or a strap.`, 'wallAnchor'); continue; }
      if (chosen === true) continue;
      used.push(chosen.x);
      this.angleBracket({ c: [chosen.x, yIn(chosen.a ?? 0), chosen.z], nA: [0, 0, chosen.lower ? -1 : 1], nB: [0, -side, 0], baseB: 'wall', explanation: chosen.lower ? `${explanation} (under the part${chosen.a ? ', through the back panel' : ''}, invisible)` : explanation, id: chosen.leg === 70 ? 'bracket70' : 'bracket40', leg: chosen.leg, wide: chosen.wide });
    }
  }

/** Wall screw 8 × 100 through a rail against the wall, near x = xw; true when there is one with room for a drill in front of it. */
  _throughRail({ xw, candidate, used, side, yIn, inD, free, reach, zLow, explanation }) {
    for (const { d, b } of candidate) for (const dx of [0, 15, -15, 30, -30, 60, -60]) for (const dz of [0, 12, -12, 22, -22]) {
      const x = xw + dx, z = (b[2][0] + b[2][1]) / 2 + dz;
      if (z < zLow || b[2][1] - z < 14 || z - b[2][0] < 14 || x - b[0][0] < 20 || b[0][1] - x < 20 || used.some((g) => Math.abs(g - x) < 60)) continue;
      let gap = 0; while (gap < 25 && free([x, yIn(gap + 1), z])) gap += 1;
      let deep = 0; while (deep < 60 && inD(d, [x, yIn(gap + deep + 1.5), z])) deep += 1;
      if (deep < 18 || deep > 50 || ![4, 20, 45, 70, DRILL].every((k) => reach([x, yIn(gap + deep + k), z]))) continue;
      const y = yIn(gap + deep);
      if (this.fastening.some((f) => f.pos && lineDistance([x, y, z], [0, side, 0], deep, f.pos, f.dir, f.L) < 14)) continue;
      used.push(x);
      this.hole({ pos: [x, y, z], dir: [0, side, 0], d: 8, L: deep, label: 'wall: screw 8 × 100 through the rail' });
      this.article('wallScrew8', 1, `${explanation} (through the rail)`);
      return true;
    }
    return false;
  }

  /** For a tube: `tube` = { I, W } from core/steel.js, with E and fmd of steel. @param {any} o */
  bending({ name, L, t, w, round = false, tube = undefined, n = 1, P = 1000, kind = 'middle', grade, E = elasticity({ t, w, grade, outdoor: this.outside }), fmd: own, g = 1.5, duration = 'short', serviceClass = this.outside ? 3 : 1, consequence = 'low', limit = creep(duration, 1) > 1 ? 150 : 200 }) {
    if (!(L > 0)) return;
    const fmd = own ?? Math.round(bendingStrength({ t, w, grade, duration, serviceClass, outdoor: this.outside }) * 10) / 10;
    const shape = round ? ROUND : 1, I = tube ? n * tube.I : (shape * n * w * t ** 3) / 12, W = tube ? n * tube.W : (shape * n * w * t ** 2) / 6;
    const middle = kind === 'middle';
    const d = (middle ? (P * L ** 3) / (48 * E * I) : (P * L ** 3) / (3 * E * I)) * (tube ? 1 : creep(duration, serviceClass));
    const M = middle ? (P * L) / 4 : P * L;
    const sigma = (g * GAMMA_D[consequence] * M) / W;                        // g: load factor γ (EN 13031-1: γ·KFI)
    const max = Math.max(2, middle ? L / limit : L / 100);
    const r = { name, L, kind, P, n, deflection: d, max, sigma, fmd, ok: sigma <= fmd && d <= max };
    (this.strength ??= []).push(r);
    const kg = Math.round(P / 10);
    // template(): translate the name (with load case) separately, not every combination as its own key (language.js)
    const comma = (x) => x.toFixed(1), kindText = middle ? 'span' : 'cantilever';
    if (tube) this._steelMessage(r);
    else if (sigma > fmd) this.message('error', template('Strength: {name} is too weak – {kind} {L} mm, {kg} kg gives {sigma} N/mm² (max {fmd}). Choose thicker wood or a shorter span.', { name, kind: kindText, L: Math.round(L), kg, sigma: comma(sigma), fmd: comma(fmd) }), 'strength.failure');
    else if (d > max) this.message('warning', template('Strength: {name} deflects {d} mm at {kg} kg (comfort limit {max} mm) – feels springy. Thicker wood or a shorter {kind} helps.', { name, d: comma(d), kg, max: comma(max), kind: kindText }), 'strength.deflection');
    return r;
  }
  /** Adds a strength case of steel that was worked out elsewhere (sway of a frame, core/steel.js). */
  steelCase(r) { (this.strength ??= []).push(r); this._steelMessage(r); }

  _steelMessage({ name, P, sigma, fmd, deflection, max }) {
    const kg = Math.round(P / 10), c = (x) => x.toFixed(1);
    if (sigma > fmd) this.message('error', template('Strength: {name} is too weak – {kg} kg gives {sigma} N/mm² (max {fmd}). Choose a heavier tube.', { name, kg, sigma: c(sigma), fmd: c(fmd) }), 'strength.failure');
    else if (deflection > max) this.message('warning', template('Strength: {name} moves {d} mm at {kg} kg (comfort limit {max} mm). Choose a heavier tube.', { name, kg, d: c(deflection), max: c(max) }), 'strength.deflection');
  }
  infoLine(label, value) { this.info.push({ label, value }); }
}
