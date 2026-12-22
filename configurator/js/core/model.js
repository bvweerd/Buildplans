// Geometriemodel: elk onderdeel is een vlakke (convexe) contour die over een
// dikte wordt geëxtrudeerd. Daarmee zijn rechte balken, schuin afgekorte
// poten (parallellogram) en platen allemaal hetzelfde soort object.
//
// Wereldassen: X = lengte meubel, Y = diepte, Z = omhoog. Eenheid mm.

import { parseSize } from './catalogue.js';
import { template } from '../language.js';
import { hardwareShape } from './hardwareShape.js';
import { bendingStrength, creep, GAMMA_D } from './strength.js';
import { add, sub, mul, dot, cross, len, norm, mean, inside, bounds } from './geo.js';

/** Scharnieren: binnen één groep (deur, deksel, raam) moeten ze op één draaias liggen. */
const HINGES = new Set(['hinge75', 'teeHinge', 'exteriorHinge', 'windowHinge', 'cupHinge']);
/** IJzerwaren die altijd een plaats op de tekening moeten hebben (via b.beslag). */
const PLACE_BOUND = new Set(['bracket70', 'bracket40', 'lidStay', 'postShoe', 'postShoe96', 'joistShoe', 'windowOpener', 'hinge75', 'teeHinge', 'exteriorHinge', 'windowHinge', 'espagnolette', 'cabinHook', 'innerSplice', 'rimLock', 'pullHandle', 'overfallshake', 'towerBolt', 'castor', 'hookSmall', 'liftingEye', 'foldingConsole', 'candleCup', 'footPad', 'footingAnchor40', 'footingAnchor65', 'edgeRail', 'cupHinge', 'legrabox_m', 'legrabox_k', 'legrabox_c', 'legrabox_f', 'levelFoot', 'shelfPin', 'cabinetHanger', 'barHandle', 'barHandle320', 'aventos_hk', 'cabinetConnector', 'worktopConnector', 'slidingDoorHardware', 'plinthGrille']);

const EPS = 0.01;

// ---------- onderdeel ----------
/**
 * Maak een onderdeel uit een vlakke contour (wereldcoördinaten), geëxtrudeerd
 * langs normaal n over dikte t.
 *  as     : richting van de lengte van de plank (voor zaaglijst/detailtekening)
 *  lengte : zaaglengte (punt tot punt). Standaard: lengte van de contour langs `as`.
 *  hoekA/hoekB : afkorthoek t.o.v. haaks (graden) aan begin/eind.
 */
/** @returns {import('../types').Part} */
export function makePart(o) {
  const n = norm(o.n);
  const U = norm(o.as);
  const V = cross(n, U); // U x V = n
  const lower = o.poly.map((p) => [...p]);
  // o.verschuif[i]: extra verschuiving van hoekpunt i aan de achterkant (schuin afgezaagde uiteinden,
  // bv. een schuin staande plank met verticale eindvlakken); zijvlakken moeten vlak blijven
  const upper = lower.map((p, i) => add(add(p, mul(n, o.t)), o.translate?.[i] ?? [0, 0, 0]));
  const p0 = lower[0];
  let prof = lower.map((p) => [dot(sub(p, p0), U), dot(sub(p, p0), V)]);
  const umin = Math.min(...prof.map((q) => q[0]));
  const vmin = Math.min(...prof.map((q) => q[1]));
  const umax = Math.max(...prof.map((q) => q[0]));
  const vmax = Math.max(...prof.map((q) => q[1]));
  prof = prof.map(([u, v]) => [u - umin, v - vmin]);
  const origin = add(p0, add(mul(U, umin), mul(V, vmin)));
  const part = /** @type {import('../types').Part} */ ({   // vlakken en midden volgen hieronder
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
    sheet: o.sheet, // {soort, dikte, b, l}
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

// ---------- soorten onderdelen ----------
// `delen` bevat alleen hout en plaat: dat wordt gezaagd, geschroefd, geteld en gecontroleerd. Bekleding (soort
// 'bekleding') is alleen weergave en gewicht en staat apart: ijzerwaren (met d.beslag) in `beslagVormen`, kussens,
// dakleer, glas en isolatie in `overigeVormen`. Wat getekend wordt (2D, 3D, handleiding) komt uit alleVormen(): alles in
// de volgorde van maken (die telt bij de dieptesortering en bij het koppelen van ijzerwaren aan het deel ervóór).

/** Is dit onderdeel hout of plaat (geen ijzerwaren, kussen, dakleer, glas)? */
export const isWood = (d) => d.kind !== 'cladding';
/** Alle onderdelen van hout en plaat. */
export const woodParts = (model) => model.parts;
/** Vormen van ijzerwaren: het plaatje uit b.beslag en de extra vormen uit beslagvorm.js (d.beslag.vorm). */
export const hardwareParts = (model) => model.hardwareShapes ?? [];
/** Overige vormen: kussens, dakleer, glas, isolatie, muur ter oriëntatie. */
export const otherShapes = (model) => model.otherShapes ?? [];
/** Alles wat getekend wordt (hout, plaat, ijzerwaren, bekleding), in de volgorde van maken. */
export const everyShapes = (model) => model._order ?? [...model.parts, ...hardwareParts(model), ...otherShapes(model)];
/** Een deelverzameling in de volgorde van maken (bv. delen + vormen van een samenstelling). */
export function inOrder(model, list) {
  const every = everyShapes(model), idx = new Map(every.map((d, i) => [d, i]));
  return [...list].sort((a, b) => (idx.get(a) ?? 0) - (idx.get(b) ?? 0));
}

/** Alle delen van samenstelling `id` (ook die van geneste samenstellingen erin). */
export function partsFrom(model, id) { return model.parts.filter((d) => d.assembly?.includes(id)); }
/** Alle vormen (ijzerwaren, bekleding) van samenstelling `id`. */
export function shapesFrom(model, id) { return [...hardwareParts(model), ...otherShapes(model)].filter((d) => d.assembly?.includes(id)); }

// ---------- zichtvlakken ----------
// Een deel met `zicht` krijgt geen schroefkoppen in zijn zichtvlak (analyse/correcties.js draait ze om):
//   'boven' – de bovenkant is zichtvlak (blad, zitting, legplank, deksel): schroeven van bovenaf worden verborgen;
//   'voor'  – de voor-/buitenkant is zichtvlak (rugleuning, paneel, zijplank): schroeven door de dikte worden verborgen.
// Het ontwerp of de bouwsteen zet `zicht` op b.deel/b.blok/b.plaat; zonder `zicht` geen zichtvlak.

// ---------- Bouwer: API voor ontwerpen ----------
export class Builder {
  // Velden die pas ontstaan als een ontwerp ze gebruikt. Declaraties zonder waarde: ze blijven undefined tot
  // het eerste gebruik (`??=`), net als voorheen; ze staan hier voor de typecontrole en als overzicht.
  /** @type {import('../types').Hardware[] | undefined} */ hardwareItems;
  /** @type {import('../types').BuildGroup[] | undefined} */ buildGroups;
  /** @type {import('../types').Strength[] | undefined} */ strength;
  /** @type {import('../types').Tilt[] | undefined} via kantel(), getoetst in bereken.js */ tiltCases;
  /** @type {string[] | undefined} */ adjustments;
  /** @type {import('../types').Vec3[][] | undefined} */ chains;
  /** @type {[import('../types').Vec3, import('../types').Vec3][] | undefined} */ glueLineLines;
  /** @type {boolean | undefined} via afbreken(): de opbouw is gestopt (de controle slaat dan regels over) */ aborted;
  /** @type {{id: number, name: string, explanation: string, start: number}[] | undefined} open samenstellingen (stapel) */ _asm;
  /** @type {number} laatst uitgedeelde samenstelling-id */ _asmCounter = 0;
  /** @type {import('../types').Part[] | undefined} */ _units;   // eerste deel van elke losse eenheid na de eerste
  /** @type {boolean | undefined} */ _unitOpen;
  /** @type {boolean} */ outside;
  // gezet door bereken.js na de opbouw
  /** @type {number | undefined} */ doubled;
  /** @type {{flipped: number, cleats: number, pockets: number} | undefined} */ hidden;
  /** @type {unknown[] | undefined} */ glueSeams;
  /** @type {{name: string, kg: number, e: number, a: number, wide: number, extra: number, H: number, Rd: number, screws: string, door: boolean, ok: boolean}[] | undefined} via toetsScharnieren */ hingeCheck;

  /**
   * @param cat       Catalogus
   * @param groups   toegestane houtgroepen (volgorde = voorkeur)
   * @param fixMat    materiaal bevestiging (rvs_a2, varmforzinkad, ...)
   */
  constructor(cat, { groups, fixMat, outside = false }) {
    this.cat = cat;
    this.groups = groups;
    this.fixMat = fixMat;
    // staat het ontwerp buiten (klimaatklasse 3 bij de sterktecontrole)? Invoer, geen deel van het model: niet opsombaar
    Object.defineProperty(this, 'outside', { value: outside, enumerable: false });
    /** @type {import('../types').Part[]} hout en plaat */
    this.parts = [];
    /** @type {import('../types').Part[]} vormen van ijzerwaren (b.beslag, beslagvorm.js) */
    this.hardwareShapes = [];
    /** @type {import('../types').Part[]} kussens, dakleer, glas, isolatie … (alleen weergave en gewicht) */
    this.otherShapes = [];
    /** @type {import('../types').Part[]} alles in de volgorde van maken (zie alleVormen) */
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
    this.other = [];       // extra artikelen: {naam, aantal, prijsSt, verpakkingen, toelichting}
    /** @type {{label: string, min: number}[]} */
    this.extraTime = [];    // extra werk: {label, min}
    this.glueLine = 0;          // aantal lijmverbindingen (à 5 ml)
    /** @type {import('../types').Assembly[]} */
    this.assemblies = []; // deeltekeningen: {naam, delen, bev, aantal}
    /** @type {import('../types').Hole[]} */
    this.holes = [];        // boorgaten zonder bevestigingsmiddel (doorvoer ketting, oogbout, kabel): {pos, dir, d, L, label}
  }

  /**
   * Samenstelling (deeltekening): alles wat tussen begin() en eind() wordt gemaakt,
   * hoort bij die samenstelling. Een tweede samenstelling met dezelfde naam telt
   * alleen mee in het aantal (wordt één keer getekend).
   */
  /**
   * Geeft de id van de samenstelling. Elk deel en elke bevestiging die daarna wordt gemaakt, krijgt in
   * `samenstelling` het pad van open samenstelling-id's (buiten → binnen); geneste samenstellingen (bv. een verlijmd
   * blad binnen een frame) zijn toegestaan.
   * @returns {number}
   */
  begin(name, explanation = '') {
    const id = ++this._asmCounter;
    (this._asm ??= []).push({ id, name, explanation, start: this._order.length });
    return id;
  }
  end() {
    const s = this._asm?.pop();
    if (!s) return;
    (this.buildGroups ??= []).push({ id: s.id, name: s.name, explanation: s.explanation, depth: this._asm.length });   // alle exemplaren (handleiding)
  }

  /** Pad van open samenstellingen voor een nieuw deel of een nieuwe bevestiging (undefined buiten een samenstelling). */
  _asmPad() { return this._asm?.length ? this._asm.map((x) => x.id) : undefined; }

  /** Na ontwerp.bouw: open (niet met eind() gesloten) samenstellingen vervallen; correcties vallen erbuiten. */
  closeBuildUp() { this._asm = undefined; }

  /** Onderdeel weer weghalen (bv. een klos die nergens past); bevestigingen erdoor moet de aanroeper zelf laten. */
  removeItem(part) {
    for (const list of [this.parts, this.hardwareShapes, this.otherShapes, this._order]) {
      const i = list.indexOf(part);
      if (i >= 0) list.splice(i, 1);
    }
  }

  /**
   * Na de opbouw en de correcties: de deeltekeningen (`samenstellingen`) afleiden uit de id's. Een tweede exemplaar
   * met dezelfde naam telt alleen mee in het aantal (wordt één keer getekend). Niet-gesloten samenstellingen vervallen.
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

  /** Boorgat (komt op de tekeningen, niet in de bestellijst): pos = begin, dir = boorrichting, L = diepte. */
  /**
   * Boorgat zonder bevestigingsmiddel. `tot`: tweede middelpunt → een sleuf (handgat/greepgat: 2 gaten Ø d, ertussen
   * uitzagen). Gaten vanaf Ø20 (invlieggat, handgat, kabelgat) worden ook als opening getekend (3D en aanzichten):
   * een donkere vorm op het intree- en uittreevlak van het deel waar het gat in zit.
   */
  hole({ pos, dir, d, L, label, to }) {
    /** @type {import('../types').Hole} */
    const g = { kind: 'hole', pos, dir: norm(dir), d, L, hole: d, label };
    if (to) g.to = to;
    this.holes.push(g);
    if (d >= 20) this._holeOpening(g);
  }

  /** Opening van een gat (alleen weergave): de omtrek loodrecht op het gat, geprojecteerd op het zijvlak van het deel. */
  _holeOpening(g) {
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
      // zijvlak van het deel waar het gat in- of uitkomt
      const v = part.surfaces.reduce((a, c) => (dot(c.n, g.dir) * sgn > dot(a.n, g.dir) * sgn ? c : a));
      const c = dot(v.n, g.dir);
      if (Math.abs(c) < 0.3 || Math.abs(dot(sub(basis, v.c), v.n)) > 2) continue;   // blind gat of geen vlak
      const pts = outline.map(([a, b2]) => {
        const p = add(basis, add(mul(e1, a), mul(e2, b2)));
        return add(add(p, mul(g.dir, dot(sub(v.c, p), v.n) / c)), mul(v.n, 0.2));
      });
      this.cladding({ name: 'Opening', poly: pts, n: v.n, as: e1, t: 0.5, colour: '#1d1a17', hole: true }).holeIn = part;
    }
  }

  /** Lijmnaad als lijn (verstek, pen in een gat): komt op de tekeningen. */
  glueLineStrokeLine(p1, p2) { (this.glueLineLines ??= []).push([p1, p2]); }

  /**
   * Kantelgeval: een last P (N) op arm `armLast` om de kantellijn, tegen het eigen gewicht (+ extraKg) op arm
   * `armGewicht`. bereken.js toetst het na de opbouw (veiligheid ≥ 1,5).
   * @param {import('../types').Tilt} scenario
   */
  tilt(scenario) { (this.tiltCases ??= []).push(scenario); }

  /** Opbouw afgebroken (ongeldige combinatie, met een melding): de controle slaat de samenhangregels over. */
  abort() { this.aborted = true; }

  /** Lijmverbindingen tellen (à 5 ml; de lijmnaad zelf komt via `verlijmd`, het schroeflabel of lijmLijn). */
  glue(n = 1) { this.glueLine += n; }

  /** Instelling automatisch aangepast: melding + zichtbaar boven de 3D-weergave. */
  adjusted(text) { this.message('warning', text, 'adjusted'); (this.adjustments ??= []).push(text); }

  /**
   * Melding voor de gebruiker (eenmaal per tekst). `code` zegt waar hij vandaan komt, zodat tools erop kunnen filteren:
   * 'ontwerp' (het ontwerp keurt een instelling af of waarschuwt), 'aangepast', 'controle.*', 'materiaal.*',
   * 'sterkte.*', 'stabiliteit.*', 'opbouw.exceptie' …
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
      this.message('error', `Section ${section.replace('x', '×')} is not a standard size as ${g.map((x) => this.cat.nameGroup(x).split(/[,(]/)[0].trim()).join(' / ')}.${alt.length ? ` Available: ${alt.map((m) => m.replace('x', '×')).join(', ')}.` : ''}`, 'material.section');
      return g[0];
    }
    if (r.item.certainty === 'low') this.message('warning', `Section ${section} (${this.cat.nameGroup(r.group)}) may be hard to get – check in the shop.`, 'material.uncertain');
    return r.group;
  }

  /** Algemeen onderdeel uit contour. */
  part(o) {
    const { t, w } = parseSize(o.section);
    const group = o.group ?? this._group(o.section, o.groups);
    const d = makePart({ ...o, t, w: o.rip ?? w, group });
    if (o.rip) { d.rip = o.rip; d.ripCuts = o.ripCuts ?? 1; }
    if (o.glued) d.glued = true;             // deel van een verlijmd paneel (lijmnaden op de tekening)
    if (o.works) d.works = true;                   // werkend hout (rabat, potdekselwerk): bewust 1 bevestiging per kruising
    if (o.loose) d.loose = o.loose;                      // uitneembaar, ligt in een sponning/geleider (geen bevestiging)
    if (group === 'dowelRod') d.round = true;       // rondhout: in 3D als cilinder langs d.as (de 4-hoek blijft voor maten/controle)
    this._checkLength(d);
    this._freshPart(d);
    return d;
  }

  /** As-parallel blok tussen min en max; de doorsnede bepaalt de oriëntatie. */
  /** o.rip = werkelijke breedte na rippen (in de lengte zagen) op de tafelzaag */
  block(o) {
    const { t, w: w0 } = parseSize(o.section);
    const w = o.rip ?? w0;
    if (o.rip && o.rip > w0 + EPS) throw new Error(`${o.name}: ripping to ${o.rip} mm is not possible from ${o.section}`);
    const m = sub(o.max, o.min).map(Math.abs);
    const idx = [0, 1, 2].sort((a, b) => m[a] - m[b]);
    let [iT, iW, iL] = idx;
    // dikte/breedte kunnen gelijk zijn (45x45) – zoek de juiste toewijzing
    if (Math.abs(m[iT] - t) > EPS && Math.abs(m[iW] - t) < EPS) [iT, iW] = [iW, iT];
    if (Math.abs(m[iT] - t) > EPS || Math.abs(m[iW] - w) > EPS) {
      // lengte kan korter zijn dan breedte (korte klosjes)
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
    // afgeschuinde hoeken (45°): o.afschuin = { richting: [x,y,z], maat } of een lijst daarvan.
    // richting langs de breedte → beide hoeken aan die kant (bv. onderkant van een regel, aan beide uiteinden);
    // richting langs de lengte → beide hoeken aan dat uiteinde (bv. voorkant van een armleuning);
    // richting langs lengte én breedte (bv. [0, -1, -1]) → alleen die ene hoek (vrije voorkant onder).
    const list = o.chamfer ? (Array.isArray(o.chamfer) ? o.chamfer : [o.chamfer]) : [];
    if (list.length) {
      const corners = [[0, 0], [1, 0], [1, 1], [0, 1]], bevelled = new Map();
      for (const a of list) {
        // richting met twee componenten (langs lengte én breedte, bv. [0, -1, -1]): alleen die ene hoek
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
      o = { ...o, remark: [o.remark, `corners chamfered 45° (${Math.round(Math.max(...bevelled.values()))} mm)`].filter(Boolean).join(' · ') };
    }
    return this.part({ ...o, poly, n: e(iT), as: e(iL), length: m[iL] });
  }

  /**
   * Plaat (limfog/plywood) als as-parallel blok. b/l worden bepaald uit de maten.
   */
  /**
   * Bekleding (bv. dakshingels): alleen zichtbaar in 3D en op de tekening, niet in
   * stuklijst/zaagplan/afwerking. Het materiaal komt via b.artikel() in de bestellijst.
   * o: {naam, poly, n, as, t, kleur}
   */
  cladding(o) {
    const d = makePart({ ...o, kind: 'cladding', group: 'cladding', w: o.w, length: o.length });
    d.colour = o.colour ?? '#333333';
    d.kg = o.kg ?? 0;                               // gewicht expliciet (bv. shingles); 0 = verwaarloosbaar
    if (o.seeThrough != null) d.seeThrough = o.seeThrough;   // doorzichtig in 3D (glas, kanaalplaat)
    if (o.hole) d.hole = true;                        // opening van een gat (alleen weergave)
    if (o.hardware) d.hardware = o.hardware;              // ijzerwaren: {id, label, vorm?} (komt in beslagVormen)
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
    if (o.loose) d.loose = o.loose;                      // uitneembaar of op een apparaat (geen eigen bevestiging)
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
    const max = Math.max(...this.cat.standardLengths);
    if (d.length > max) this.message('error', `${d.name} is ${Math.round(d.length)} mm – longer than the longest standard length (${max} mm).`, 'material.length');
  }

  // ---------- bevestiging ----------
  /** Slotbout door `klem` mm hout. pos = kopzijde, dir = richting in het hout. */
  bolt({ pos, dir, clamp, d = 10, label }) {
    const b = this.cat.chooseBolt(d, clamp);
    if (b.too_short) this.message('error', `No carriage bolt M${d} long enough for ${clamp} mm.`, 'material.bolt');
    this._newFastening({ kind: 'bolt', d, L: b.L, clamp, pos, dir: norm(dir), mat: this.fixMat, label, hole: d + this.cat.fix.bolts.carriageBolt.holeClearance_mm });
  }

  /**
   * Schroef. door = dikte van het eerste (vast te zetten) deel,
   * ontvang = beschikbare diepte in het tweede deel.
   */
  screw(o) {
    // paar: twee schroeven naast elkaar (regel: min. 2 per kruising), binnen beide onderdelen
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
    // vanAchter: de schroef is getekend door de zichtplank (pos op het zichtvlak, dir naar de ondergrond).
    // Hij wordt van de andere kant gezet: door de ondergrond heen, met de punt ≥ 6 mm onder het zichtvlak.
    if (fromRear) {
      const n = norm(dir), at = (k) => pos.map((v, i) => v + n[i] * k);
      const insideD = (d, pt) => inside(d, pt, 0.3);
      const support = this.parts.find((d) => insideD(d, at(through + 2)) && !insideD(d, at(through / 2)));
      if (support) {
        let T = 2; while (T < 400 && insideD(support, at(through + T + 0.5))) T += 0.5;
        // lengte uit de catalogus die ≥ 8 mm in de plank grijpt en ≥ 6 mm onder het zichtvlak blijft;
        // past er geen, dan wordt de kop van onderaf verzonken (verzinkgat Ø10)
        const gMin = Math.min(8, through - 6), gMax = through - 6;
        const kinds = [...(['woodScrew', 'deckScrew'].includes(type) ? [type] : []), 'structuralScrew5', 'structuralScrew6'];
        let choice = null;
        for (const ty of kinds) { const l = this.cat.fix.screws[ty].lengths.find((x) => x >= T + gMin && x <= T + gMax); if (l) { choice = { ty, l, cb: 0 }; break; } }
        if (!choice) for (const ty of kinds) { const l = [...this.cat.fix.screws[ty].lengths].reverse().find((x) => x <= T + gMax && x >= T + gMin - Math.min(50, T / 2)); if (l) { choice = { ty, l, cb: T + gMin - l }; break; } }
        if (choice && T + gMax <= 200) {
          const Tb = T - choice.cb;
          return this._screw({ pos: at(through + Tb), dir: n.map((v) => -v), through: Tb, receive: through, insertion: choice.l - Tb, type: choice.ty, label: `${label} (from below/behind${choice.cb ? `, head ${Math.round(choice.cb)} mm countersunk` : ''})` });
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
    this._newFastening({ kind: 'screw', type, d: s.d, L: s.L, pos, dir: norm(dir), mat: this.fixMat, label, pilot: s0.predrill_mm });
  }

  // ---------- annotaties ----------
  /** Maatlijn. view: voor|zij|boven ; richting: h|v ; zijde: boven|onder|links|rechts */
  size(view, p1, p2, direction, flank, level = 0, text) {
    this.sizes.push({ view, p1, p2, direction, flank, level, text });
  }
  text(view, p, text, dx = 0, dy = 0) { this.texts.push({ view, p, text, dx, dy }); }
  step(text) { this.steps.push(text); }

  /**
   * Sterktecontrole van een plank op buiging (vereenvoudigd, Eurocode 5-achtig).
   *  soort 'midden'      : puntlast P midden tussen twee steunpunten (overspanning L)
   *  soort 'uitkraging'  : puntlast P op het vrije uiteinde (uitkraging L)
   *  n planken delen de last. E = 9000 N/mm² (aanname tussen C14 en C24), fm,d uit strength.js: sterkteklasse (grade),
   *  belastingduur (duration: short/medium/long/permanent) en klimaatklasse (serviceClass 1–3, buiten standaard 3).
   *  Belastingfactor 1,5 × γd: consequence 'low' (meubel, 0,83) of 'high' (dak, bed op hoogte, gebouw: 1).
   *  Doorbuiging (met kruip bij een blijvende last) max L/200 (overspanning; L/150 met kruip) of L/100 (uitkraging).
   */
  /** Vanaf hier begint een losse eenheid (bv. de tweede bank van een set): eigen samenhang-controle. */
  // Het deel zelf wordt bewaard (geen index in delen): verwijder() verschuift de indexen.
  newOnesUnit() { this._unitOpen = true; }
  get units() { return (this._units ?? []).filter((d) => this.parts.includes(d)); }

  /** Ketting (alleen weergave): polylijn van punten. */
  chain(points) { (this.chains ??= []).push(points); }

  /** Los artikel uit catalogus bevestiging.beslag (ketting, dakleer, lijm …). IJzerwaren met een vaste plek
   *  (scharnier, slot, hoekijzer, wiel, haak …) horen via b.beslag/b.hoekijzer/b.muuranker, zodat de positie
   *  op de tekening staat – anders een controlefout. verpakt: kopen per verpakking uit de catalogus (verpakkingen). */
  article(id, count, explanation = '', { withPlace = false, packed = false } = {}) {
    if (!withPlace && PLACE_BOUND.has(id)) this.message('error', `Check: ${id} is ironmongery with a fixed place – use b.hardware/b.angleBracket/b.wallAnchor (position on the drawing).`, 'verify.ironmongeryPlace');
    const a = this.cat.fix.hardware?.[id] ?? this.cat.fix.other?.[id];
    if (!a) { this.message('error', `Check: article ${id} is not in the catalogue.`, 'verify.article'); return; }
    const existing = this.other.find((o) => o.id === id);
    if (existing) { existing.count += count; return; }
    this.other.push({ id, name: a.name, sv: a.name_sv, count, priceSt: a.price_st, ...(packed && a.packs ? { packs: a.packs } : {}), explanation: explanation || a.remark || '' });
  }

  /**
   * IJzerwaren mét plaats (scharnier, slot, hoekijzer, wiel, haak …): komt in de bestellijst (artikel),
   * in 3D en op de tekeningen (positie gemaat op het onderdeel waar het op zit).
   *   pos: midden van het contactvlak · n: normaal van dat vlak, naar buiten (het beslag ligt aan die kant)
   *   as: lengterichting van het beslag · maat: [lengte, breedte, dikte] in mm
   */
  hardware({ id, pos, n, as, size = [60, 30, 3], label = '', colour = '#3b3b3b', count = 1, explanation, hingeAxis = null, group = null, pin = null, shape = true, top = undefined }) {
    this.article(id, count, explanation ?? label, { withPlace: true });
    const N = norm(n), A = norm(as), B = cross(N, A), [l, w, t] = size;
    const corner = (a, c) => add(pos, add(mul(A, a * l / 2), mul(B, c * w / 2)));
    const name = label || this.cat.fix.hardware?.[id]?.name || id;
    const d = this.cladding({ name, poly: [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)], n: N, as: A, t, colour, kg: 0, hardware: { id, label: name } });
    // scharnieren: draaias + groep (één deur/deksel) voor de controle "alle scharnieren op één as"
    const sch = HINGES.has(id);
    const grp = group ?? (this._asm?.length ? `asm${this._asm[this._asm.length - 1].start}` : explanation ?? label);
    (this.hardwareItems ??= []).push({ id, pos, n: N, as: A, size, label: d.hardware.label, explanation, part: d, ...(sch ? { hingeAxis: norm(hingeAxis ?? as), group: grp, pin: pin ?? pos, ...(top != null ? { top } : {}) } : {}) });
    if (shape) hardwareShape(this, { id, pos, n: N, as: A, size, hingeAxis: sch ? norm(hingeAxis ?? as) : null, pin: pin ?? null });
    return d;
  }

  /**
   * Hoekijzer (vinkel 70 × 70) in een binnenhoek: c = punt op de hoeklijn, nA/nB = buitennormalen van de
   * twee vlakken waar de benen op liggen (bv. bovenkant voetbalk [0,0,1] en zijkant staander [1,0,0]).
   * nB = null: tegen de muur (alleen het been op het meubel telt als onderdeel-positie).
   */
  angleBracket({ c, nA, nB, explanation = '', id = 'bracket70', been = 70, wide = 40 }) {
    const A = norm(nA), B = norm(nB), [bA, bB] = Array.isArray(been) ? been : [been, been];
    this.hardware({ id, pos: add(c, mul(B, bA / 2)), n: A, as: B, size: [bA, wide, 3], label: `angle bracket ${Math.max(bA, bB)}`, explanation });
    this.hardware({ id, count: 0, pos: add(c, mul(A, bB / 2)), n: B, as: A, size: [bB, wide, 3], label: `angle bracket ${Math.max(bA, bB)}`, explanation });
  }

  /** Hoekijzers om het meubel aan de muur te zetten (muur aan kant +y of −y), op een deel dat tegen de muur staat
   *  (hoogste eerst). Liefst onzichtbaar: onder dat deel, het staande been tegen de muur in een vrije ruimte (geen
   *  achterwand ertussen); anders op de bovenkant. Het liggende blad ligt helemaal op het hout: diep genoeg →
   *  hoekijzer 70, anders een klein hoekijzer 40; x schuift zo nodig naar het midden van het deel. */
  wallAnchor({ side = 1, xs = null, count = 2, explanation = 'anchor to the wall' }) {
    const parts = woodParts(this), bb = bounds;
    const B = parts.map(bb), yW = side > 0 ? Math.max(...B.map((b) => b[1][1])) : Math.min(...B.map((b) => b[1][0]));
    const x0 = Math.min(...B.map((b) => b[0][0])), x1 = Math.max(...B.map((b) => b[0][1]));
    const list = xs ?? Array.from({ length: count }, (_, i) => x0 + 80 + (i * (x1 - x0 - 160)) / Math.max(1, count - 1));
    const inD = (d, p) => inside(d, p, -0.3);
    const free = (p) => !parts.some((d) => inside(d, p, 0.3));
    const yIn = (t) => yW - side * t;
    const zMin = Math.min(...B.map((b) => b[2][0])), zMax = Math.max(...B.map((b) => b[2][1]));
    const used = [];
    for (const xw of list) {
      // kandidaten: delen die tegen de muur staan, hoogste bovenkant eerst; x eventueel naar het midden van het deel
      const candidate = parts.map((d, i) => ({ d, b: B[i] })).filter(({ b }) => Math.abs((side > 0 ? b[1][1] : b[1][0]) - yW) < 25 && b[0][0] - 150 <= xw && b[0][1] + 150 >= xw)
        .sort((p1, p2) => p2.b[2][1] - p1.b[2][1]);
      let chosen = null;
      // eerst overal onder het deel proberen (onzichtbaar), dan pas op de bovenkant
      for (const lower of [true, false]) {
        for (const { d, b } of candidate) {
          const z = lower ? b[2][0] : b[2][1], dz = lower ? 1 : -1;
          // onder: alleen bovenin het meubel (niet onder een poot op de vloer)
          if (lower && (z - 75 < zMin + 100 || z < zMin + 0.6 * (zMax - zMin))) continue;
          const xm = Math.min(Math.max(xw, b[0][0] + 12), b[0][1] - 12);
          const mid = (b[0][0] + b[0][1]) / 2, towardMiddle = Math.sign(mid - xm);
          for (const x of lower ? [xm, xm + towardMiddle * 60, xm + towardMiddle * 120, mid] : [xm, mid]) {
            // onder: staan er een achterwand (en achterregel) tegen de muur, dan komt het staande been tegen de
            // binnenkant daarvan (lange schroef erdoor in de muur)
            let a = 0;
            if (lower) while (a < 70 && !free([x, yIn(a + 1), z - 5])) a += 1;
            if (a >= 70) continue;
            if (!inD(d, [x, yIn(a + 2), z + dz])) continue;
            let deep = 0; while (deep < 75 && inD(d, [x, yIn(a + deep + 3), z + dz])) deep += 1;
            const been = deep >= 72 ? 70 : deep >= 42 ? 40 : 0, wide = been === 70 ? 40 : 20;
            if (!been || ![-1, 1].every((s2) => inD(d, [x + s2 * wide / 2, yIn(a + been - 2), z + dz]) && inD(d, [x + s2 * wide / 2, yIn(a + 2), z + dz]))) continue;
            // onder: het staande been moet in vrije ruimte vallen (geen regel of plank ertussen)
            if (lower && ![-1, 0, 1].every((s2) => [3, been / 2, been - 2].every((k) => free([x + s2 * wide / 2, yIn(a + 1.5), z - k])))) continue;
            if (used.some((g) => Math.abs(g - x) < 60)) continue;
            chosen = { x, z, been, wide, lower, a }; break;
          }
          if (chosen) break;
        }
        if (chosen) break;
      }
      if (!chosen) { this.message('warning', `Wall anchor at x = ${Math.round(xw)}: no part against the wall with room for an angle bracket – fix the furniture to the wall with a hanging eye or a strap.`, 'wallAnchor'); continue; }
      used.push(chosen.x);
      this.angleBracket({ c: [chosen.x, yIn(chosen.a ?? 0), chosen.z], nA: [0, 0, chosen.lower ? -1 : 1], nB: [0, -side, 0], explanation: chosen.lower ? `${explanation} (under the part${chosen.a ? ', through the back panel' : ''}, invisible)` : explanation, id: chosen.been === 70 ? 'bracket70' : 'bracket40', been: chosen.been, wide: chosen.wide });
    }
  }

  bending({ name, L, t, w, n = 1, P = 1000, kind = 'middle', E = 9000, fmd: own, g = 1.5, grade, duration = 'short', serviceClass = this.outside ? 3 : 1, consequence = 'low', limit = creep(duration, 1) > 1 ? 150 : 200 }) {
    if (!(L > 0)) return;
    const fmd = own ?? Math.round(bendingStrength({ t, w, grade, duration, serviceClass, outdoor: this.outside }) * 10) / 10;
    const I = (n * w * t ** 3) / 12, W = (n * w * t ** 2) / 6;
    const middle = kind === 'middle';
    const d = (middle ? (P * L ** 3) / (48 * E * I) : (P * L ** 3) / (3 * E * I)) * creep(duration, serviceClass);
    const M = middle ? (P * L) / 4 : P * L;
    const sigma = (g * GAMMA_D[consequence] * M) / W;                        // g: belastingsfactor γ (EN 13031-1: γ·KFI)
    const max = Math.max(2, middle ? L / limit : L / 100);
    const r = { name, L, kind, P, n, deflection: d, max, sigma, fmd, ok: sigma <= fmd && d <= max };
    (this.strength ??= []).push(r);
    const kg = Math.round(P / 10);
    // sjabloon(): de naam (met lastgeval) los vertalen, niet elke combinatie als eigen sleutel (taal.js)
    const comma = (x) => x.toFixed(1), kindText = middle ? 'span' : 'cantilever';
    if (sigma > fmd) this.message('error', template('Strength: {name} is too weak – {kind} {L} mm, {kg} kg gives {sigma} N/mm² (max {fmd}). Choose thicker wood or a shorter span.', { name, kind: kindText, L: Math.round(L), kg, sigma: comma(sigma), fmd: comma(fmd) }), 'strength.failure');
    else if (d > max) this.message('warning', template('Strength: {name} deflects {d} mm at {kg} kg (comfort limit {max} mm) – feels springy. Thicker wood or a shorter {kind} helps.', { name, d: comma(d), kg, max: comma(max), kind: kindText }), 'strength.deflection');
    return r;
  }
  infoLine(label, value) { this.info.push({ label, value }); }
}
