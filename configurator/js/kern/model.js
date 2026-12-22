// Geometriemodel: elk onderdeel is een vlakke (convexe) contour die over een
// dikte wordt geëxtrudeerd. Daarmee zijn rechte balken, schuin afgekorte
// poten (parallellogram) en platen allemaal hetzelfde soort object.
//
// Wereldassen: X = lengte meubel, Y = diepte, Z = omhoog. Eenheid mm.

import { parseMaat } from './catalogus.js';
import { sjabloon } from '../taal.js';
import { beslagVorm } from './beslagvorm.js';
import { bendingStrength, creep, GAMMA_D } from './strength.js';
import { add, sub, mul, dot, cross, len, norm, gem, binnen, omhullende } from './geo.js';

/** Scharnieren: binnen één groep (deur, deksel, raam) moeten ze op één draaias liggen. */
const SCHARNIEREN = new Set(['gangjarn75', 'tgangjarn', 'dorrgangjarn', 'fonstergangjarn', 'potscharnier']);
/** IJzerwaren die altijd een plaats op de tekening moeten hebben (via b.beslag). */
const PLAATSGEBONDEN = new Set(['vinkel70', 'vinkel40', 'lockstod', 'stolpsko', 'stolpsko96', 'balksko', 'raamopener', 'gangjarn75', 'tgangjarn', 'dorrgangjarn', 'fonstergangjarn', 'spanjolett', 'stormhake', 'innerlas', 'ytterlas', 'dorrgrepp', 'overfallshake', 'skjutregel', 'hjul', 'krok', 'lyftogla', 'klapkonsol', 'ljuskopp', 'fotplatta', 'poeranker40', 'poeranker65', 'kantregel', 'potscharnier', 'legrabox_m', 'legrabox_k', 'legrabox_c', 'legrabox_f', 'stelpoot', 'planksteun', 'kastophanger', 'greepstang', 'greepstang320', 'aventos_hk', 'kastverbinder', 'werkbladverbinder', 'sleepdeurbeslag', 'plintrooster']);

const EPS = 0.01;

// ---------- onderdeel ----------
/**
 * Maak een onderdeel uit een vlakke contour (wereldcoördinaten), geëxtrudeerd
 * langs normaal n over dikte t.
 *  as     : richting van de lengte van de plank (voor zaaglijst/detailtekening)
 *  lengte : zaaglengte (punt tot punt). Standaard: lengte van de contour langs `as`.
 *  hoekA/hoekB : afkorthoek t.o.v. haaks (graden) aan begin/eind.
 */
/** @returns {import('../typen').Deel} */
export function maakDeel(o) {
  const n = norm(o.n);
  const U = norm(o.as);
  const V = cross(n, U); // U x V = n
  const onder = o.poly.map((p) => [...p]);
  // o.verschuif[i]: extra verschuiving van hoekpunt i aan de achterkant (schuin afgezaagde uiteinden,
  // bv. een schuin staande plank met verticale eindvlakken); zijvlakken moeten vlak blijven
  const boven = onder.map((p, i) => add(add(p, mul(n, o.t)), o.verschuif?.[i] ?? [0, 0, 0]));
  const p0 = onder[0];
  let prof = onder.map((p) => [dot(sub(p, p0), U), dot(sub(p, p0), V)]);
  const umin = Math.min(...prof.map((q) => q[0]));
  const vmin = Math.min(...prof.map((q) => q[1]));
  const umax = Math.max(...prof.map((q) => q[0]));
  const vmax = Math.max(...prof.map((q) => q[1]));
  prof = prof.map(([u, v]) => [u - umin, v - vmin]);
  const oorsprong = add(p0, add(mul(U, umin), mul(V, vmin)));
  const deel = /** @type {import('../typen').Deel} */ ({   // vlakken en midden volgen hieronder
    naam: o.naam,
    rol: o.rol ?? o.naam,
    soort: o.soort ?? 'balk',
    doorsnede: o.doorsnede,
    groep: o.groep,
    t: o.t,
    w: o.w ?? vmax - vmin,
    lengte: o.lengte ?? umax - umin,
    hoekA: o.hoekA ?? 0,
    hoekB: o.hoekB ?? 0,
    plaat: o.plaat, // {soort, dikte, b, l}
    n, U, V, oorsprong,
    profiel: prof,
    onder, boven,
    opmerking: o.opmerking,
  });
  if (o.zicht) deel.zicht = o.zicht;
  deel.vlakken = maakVlakken(deel);
  deel.midden = gem([...onder, ...boven]);
  return deel;
}

function maakVlakken(d) {
  const k = d.onder.length;
  const vl = [d.onder.slice().reverse(), d.boven.slice()];
  for (let i = 0; i < k; i++) {
    const j = (i + 1) % k;
    vl.push([d.onder[i], d.onder[j], d.boven[j], d.boven[i]]);
  }
  const c = gem([...d.onder, ...d.boven]);
  return vl.map((pts) => {
    let nn = newell(pts);
    const fc = gem(pts);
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
export const isHout = (d) => d.soort !== 'bekleding';
/** Alle onderdelen van hout en plaat. */
export const houtDelen = (model) => model.delen;
/** Vormen van ijzerwaren: het plaatje uit b.beslag en de extra vormen uit beslagvorm.js (d.beslag.vorm). */
export const beslagDelen = (model) => model.beslagVormen ?? [];
/** Overige vormen: kussens, dakleer, glas, isolatie, muur ter oriëntatie. */
export const overigeVormen = (model) => model.overigeVormen ?? [];
/** Alles wat getekend wordt (hout, plaat, ijzerwaren, bekleding), in de volgorde van maken. */
export const alleVormen = (model) => model._volgorde ?? [...model.delen, ...beslagDelen(model), ...overigeVormen(model)];
/** Een deelverzameling in de volgorde van maken (bv. delen + vormen van een samenstelling). */
export function inVolgorde(model, lijst) {
  const alle = alleVormen(model), idx = new Map(alle.map((d, i) => [d, i]));
  return [...lijst].sort((a, b) => (idx.get(a) ?? 0) - (idx.get(b) ?? 0));
}

/** Alle delen van samenstelling `id` (ook die van geneste samenstellingen erin). */
export function delenVan(model, id) { return model.delen.filter((d) => d.samenstelling?.includes(id)); }
/** Alle vormen (ijzerwaren, bekleding) van samenstelling `id`. */
export function vormenVan(model, id) { return [...beslagDelen(model), ...overigeVormen(model)].filter((d) => d.samenstelling?.includes(id)); }

// ---------- zichtvlakken ----------
// Een deel met `zicht` krijgt geen schroefkoppen in zijn zichtvlak (analyse/correcties.js draait ze om):
//   'boven' – de bovenkant is zichtvlak (blad, zitting, legplank, deksel): schroeven van bovenaf worden verborgen;
//   'voor'  – de voor-/buitenkant is zichtvlak (rugleuning, paneel, zijplank): schroeven door de dikte worden verborgen.
// Het ontwerp of de bouwsteen zet `zicht` op b.deel/b.blok/b.plaat; zonder `zicht` geen zichtvlak.

// ---------- Bouwer: API voor ontwerpen ----------
export class Bouwer {
  // Velden die pas ontstaan als een ontwerp ze gebruikt. Declaraties zonder waarde: ze blijven undefined tot
  // het eerste gebruik (`??=`), net als voorheen; ze staan hier voor de typecontrole en als overzicht.
  /** @type {import('../typen').Beslag[] | undefined} */ beslagen;
  /** @type {import('../typen').BouwGroep[] | undefined} */ bouwGroepen;
  /** @type {import('../typen').Sterkte[] | undefined} */ sterkte;
  /** @type {import('../typen').Kantel[] | undefined} via kantel(), getoetst in bereken.js */ kantelgevallen;
  /** @type {string[] | undefined} */ aanpassingen;
  /** @type {import('../typen').Vec3[][] | undefined} */ kettingen;
  /** @type {[import('../typen').Vec3, import('../typen').Vec3][] | undefined} */ lijmLijnen;
  /** @type {boolean | undefined} via afbreken(): de opbouw is gestopt (de controle slaat dan regels over) */ afgebroken;
  /** @type {{id: number, naam: string, toelichting: string, start: number}[] | undefined} open samenstellingen (stapel) */ _sam;
  /** @type {number} laatst uitgedeelde samenstelling-id */ _samTeller = 0;
  /** @type {import('../typen').Deel[] | undefined} */ _eenheden;   // eerste deel van elke losse eenheid na de eerste
  /** @type {boolean | undefined} */ _eenheidOpen;
  /** @type {boolean} */ buiten;
  // gezet door bereken.js na de opbouw
  /** @type {number | undefined} */ verdubbeld;
  /** @type {{omgedraaid: number, klossen: number, pockets: number} | undefined} */ verborgen;
  /** @type {unknown[] | undefined} */ lijmnaden;
  /** @type {{naam: string, kg: number, e: number, a: number, breed: number, extra: number, H: number, Rd: number, schroeven: string, deur: boolean, ok: boolean}[] | undefined} via toetsScharnieren */ scharnierToets;

  /**
   * @param cat       Catalogus
   * @param groepen   toegestane houtgroepen (volgorde = voorkeur)
   * @param bevMat    materiaal bevestiging (rvs_a2, varmforzinkad, ...)
   */
  constructor(cat, { groepen, bevMat, buiten = false }) {
    this.cat = cat;
    this.groepen = groepen;
    this.bevMat = bevMat;
    // staat het ontwerp buiten (klimaatklasse 3 bij de sterktecontrole)? Invoer, geen deel van het model: niet opsombaar
    Object.defineProperty(this, 'buiten', { value: buiten, enumerable: false });
    /** @type {import('../typen').Deel[]} hout en plaat */
    this.delen = [];
    /** @type {import('../typen').Deel[]} vormen van ijzerwaren (b.beslag, beslagvorm.js) */
    this.beslagVormen = [];
    /** @type {import('../typen').Deel[]} kussens, dakleer, glas, isolatie … (alleen weergave en gewicht) */
    this.overigeVormen = [];
    /** @type {import('../typen').Deel[]} alles in de volgorde van maken (zie alleVormen) */
    this._volgorde = [];
    /** @type {import('../typen').Bevestiging[]} */
    this.bevestiging = [];
    /** @type {import('../typen').Maat[]} */
    this.maten = [];
    /** @type {import('../typen').Tekst[]} */
    this.teksten = [];
    /** @type {import('../typen').Melding[]} */
    this.meldingen = [];
    /** @type {string[]} */
    this.stappen = [];
    /** @type {{label: string, waarde: string}[]} */
    this.info = [];
    /** @type {import('../typen').Artikel[]} */
    this.overig = [];       // extra artikelen: {naam, aantal, prijsSt, verpakkingen, toelichting}
    /** @type {{label: string, min: number}[]} */
    this.extraTijd = [];    // extra werk: {label, min}
    this.lijm = 0;          // aantal lijmverbindingen (à 5 ml)
    /** @type {import('../typen').Samenstelling[]} */
    this.samenstellingen = []; // deeltekeningen: {naam, delen, bev, aantal}
    /** @type {import('../typen').Gat[]} */
    this.gaten = [];        // boorgaten zonder bevestigingsmiddel (doorvoer ketting, oogbout, kabel): {pos, dir, d, L, label}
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
  begin(naam, toelichting = '') {
    const id = ++this._samTeller;
    (this._sam ??= []).push({ id, naam, toelichting, start: this._volgorde.length });
    return id;
  }
  eind() {
    const s = this._sam?.pop();
    if (!s) return;
    (this.bouwGroepen ??= []).push({ id: s.id, naam: s.naam, toelichting: s.toelichting, diepte: this._sam.length });   // alle exemplaren (handleiding)
  }

  /** Pad van open samenstellingen voor een nieuw deel of een nieuwe bevestiging (undefined buiten een samenstelling). */
  _samPad() { return this._sam?.length ? this._sam.map((x) => x.id) : undefined; }

  /** Na ontwerp.bouw: open (niet met eind() gesloten) samenstellingen vervallen; correcties vallen erbuiten. */
  sluitOpbouw() { this._sam = undefined; }

  /** Onderdeel weer weghalen (bv. een klos die nergens past); bevestigingen erdoor moet de aanroeper zelf laten. */
  verwijder(deel) {
    for (const lijst of [this.delen, this.beslagVormen, this.overigeVormen, this._volgorde]) {
      const i = lijst.indexOf(deel);
      if (i >= 0) lijst.splice(i, 1);
    }
  }

  /**
   * Na de opbouw en de correcties: de deeltekeningen (`samenstellingen`) afleiden uit de id's. Een tweede exemplaar
   * met dezelfde naam telt alleen mee in het aantal (wordt één keer getekend). Niet-gesloten samenstellingen vervallen.
   */
  leidSamenstellingenAf() {
    this.samenstellingen = [];
    for (const g of this.bouwGroepen ?? []) {
      const bestaand = this.samenstellingen.find((x) => x.naam === g.naam);
      if (bestaand) { bestaand.aantal++; continue; }
      const delen = delenVan(this, g.id);
      if (delen.length || vormenVan(this, g.id).length) this.samenstellingen.push({ naam: g.naam, toelichting: g.toelichting, delen, vormen: vormenVan(this, g.id), bev: this.bevestiging.filter((f) => f.samenstelling?.includes(g.id)), aantal: 1 });
    }
  }

  /** Boorgat (komt op de tekeningen, niet in de bestellijst): pos = begin, dir = boorrichting, L = diepte. */
  /**
   * Boorgat zonder bevestigingsmiddel. `tot`: tweede middelpunt → een sleuf (handgat/greepgat: 2 gaten Ø d, ertussen
   * uitzagen). Gaten vanaf Ø20 (invlieggat, handgat, kabelgat) worden ook als opening getekend (3D en aanzichten):
   * een donkere vorm op het intree- en uittreevlak van het deel waar het gat in zit.
   */
  gat({ pos, dir, d, L, label, tot }) {
    /** @type {import('../typen').Gat} */
    const g = { soort: 'gat', pos, dir: norm(dir), d, L, gat: d, label };
    if (tot) g.tot = tot;
    this.gaten.push(g);
    if (d >= 20) this._gatOpening(g);
  }

  /** Opening van een gat (alleen weergave): de omtrek loodrecht op het gat, geprojecteerd op het zijvlak van het deel. */
  _gatOpening(g) {
    const deel = this.delen.find((dd) => binnen(dd, add(g.pos, mul(g.dir, 1.5)), 0.3));
    if (!deel) return;
    const sl = g.tot ? len(sub(g.tot, g.pos)) : 0;
    const hulp = Math.abs(g.dir[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
    const e1 = sl ? norm(sub(g.tot, g.pos)) : norm(cross(g.dir, hulp)), e2 = norm(cross(g.dir, e1));
    const r = g.d / 2, n = 12, omtrek = [];
    if (!sl) for (let i = 0; i < 2 * n; i++) { const a = (i * Math.PI) / n; omtrek.push([r * Math.cos(a), r * Math.sin(a)]); }
    else {
      for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + (i * Math.PI) / n; omtrek.push([sl + r * Math.cos(a), r * Math.sin(a)]); }
      for (let i = 0; i <= n; i++) { const a = Math.PI / 2 + (i * Math.PI) / n; omtrek.push([r * Math.cos(a), r * Math.sin(a)]); }
    }
    for (const [basis, sgn] of [[g.pos, -1], [add(g.pos, mul(g.dir, g.L ?? 0)), 1]]) {
      // zijvlak van het deel waar het gat in- of uitkomt
      const v = deel.vlakken.reduce((a, c) => (dot(c.n, g.dir) * sgn > dot(a.n, g.dir) * sgn ? c : a));
      const c = dot(v.n, g.dir);
      if (Math.abs(c) < 0.3 || Math.abs(dot(sub(basis, v.c), v.n)) > 2) continue;   // blind gat of geen vlak
      const pts = omtrek.map(([a, b2]) => {
        const p = add(basis, add(mul(e1, a), mul(e2, b2)));
        return add(add(p, mul(g.dir, dot(sub(v.c, p), v.n) / c)), mul(v.n, 0.2));
      });
      this.bekleding({ naam: 'Opening', poly: pts, n: v.n, as: e1, t: 0.5, kleur: '#1d1a17', gat: true }).gatIn = deel;
    }
  }

  /** Lijmnaad als lijn (verstek, pen in een gat): komt op de tekeningen. */
  lijmLijn(p1, p2) { (this.lijmLijnen ??= []).push([p1, p2]); }

  /**
   * Kantelgeval: een last P (N) op arm `armLast` om de kantellijn, tegen het eigen gewicht (+ extraKg) op arm
   * `armGewicht`. bereken.js toetst het na de opbouw (veiligheid ≥ 1,5).
   * @param {import('../typen').Kantel} geval
   */
  kantel(geval) { (this.kantelgevallen ??= []).push(geval); }

  /** Opbouw afgebroken (ongeldige combinatie, met een melding): de controle slaat de samenhangregels over. */
  afbreken() { this.afgebroken = true; }

  /** Lijmverbindingen tellen (à 5 ml; de lijmnaad zelf komt via `verlijmd`, het schroeflabel of lijmLijn). */
  lijmen(n = 1) { this.lijm += n; }

  /** Instelling automatisch aangepast: melding + zichtbaar boven de 3D-weergave. */
  aangepast(tekst) { this.melding('let op', tekst, 'aangepast'); (this.aanpassingen ??= []).push(tekst); }

  /**
   * Melding voor de gebruiker (eenmaal per tekst). `code` zegt waar hij vandaan komt, zodat tools erop kunnen filteren:
   * 'ontwerp' (het ontwerp keurt een instelling af of waarschuwt), 'aangepast', 'controle.*', 'materiaal.*',
   * 'sterkte.*', 'stabiliteit.*', 'opbouw.exceptie' …
   * @param {'fout' | 'let op' | 'info'} type
   * @param {string} tekst
   * @param {string} [code]
   */
  melding(type, tekst, code = 'ontwerp') { if (!this.meldingen.some((m) => m.tekst === tekst)) this.meldingen.push({ type, tekst, code }); }

  _groep(doorsnede, groepen) {
    const g = groepen ?? this.groepen;
    const r = this.cat.zoekDoorsnede(doorsnede, g);
    if (!r) {
      const alt = this.cat.doorsneden(g).filter((m) => m.split('x')[1] === doorsnede.split('x')[1]);
      this.melding('fout', `Doorsnede ${doorsnede.replace('x', '×')} is niet standaard verkrijgbaar als ${g.map((x) => this.cat.naamGroep(x).split(/[,(]/)[0].trim()).join(' / ')}.${alt.length ? ` Wel: ${alt.map((m) => m.replace('x', '×')).join(', ')}.` : ''}`, 'materiaal.doorsnede');
      return g[0];
    }
    if (r.item.zekerheid === 'laag') this.melding('let op', `Doorsnede ${doorsnede} (${this.cat.naamGroep(r.groep)}) is onzeker verkrijgbaar – controleer in de winkel.`, 'materiaal.onzeker');
    return r.groep;
  }

  /** Algemeen onderdeel uit contour. */
  deel(o) {
    const { t, w } = parseMaat(o.doorsnede);
    const groep = o.groep ?? this._groep(o.doorsnede, o.groepen);
    const d = maakDeel({ ...o, t, w: o.rip ?? w, groep });
    if (o.rip) { d.rip = o.rip; d.ripSneden = o.ripSneden ?? 1; }
    if (o.verlijmd) d.verlijmd = true;             // deel van een verlijmd paneel (lijmnaden op de tekening)
    if (o.werkt) d.werkt = true;                   // werkend hout (rabat, potdekselwerk): bewust 1 bevestiging per kruising
    if (o.los) d.los = o.los;                      // uitneembaar, ligt in een sponning/geleider (geen bevestiging)
    if (groep === 'rundstav') d.rond = true;       // rondhout: in 3D als cilinder langs d.as (de 4-hoek blijft voor maten/controle)
    this._checkLengte(d);
    this._nieuwDeel(d);
    return d;
  }

  /** As-parallel blok tussen min en max; de doorsnede bepaalt de oriëntatie. */
  /** o.rip = werkelijke breedte na rippen (in de lengte zagen) op de tafelzaag */
  blok(o) {
    const { t, w: w0 } = parseMaat(o.doorsnede);
    const w = o.rip ?? w0;
    if (o.rip && o.rip > w0 + EPS) throw new Error(`${o.naam}: rippen tot ${o.rip} mm kan niet uit ${o.doorsnede}`);
    const m = sub(o.max, o.min).map(Math.abs);
    const idx = [0, 1, 2].sort((a, b) => m[a] - m[b]);
    let [iT, iW, iL] = idx;
    // dikte/breedte kunnen gelijk zijn (45x45) – zoek de juiste toewijzing
    if (Math.abs(m[iT] - t) > EPS && Math.abs(m[iW] - t) < EPS) [iT, iW] = [iW, iT];
    if (Math.abs(m[iT] - t) > EPS || Math.abs(m[iW] - w) > EPS) {
      // lengte kan korter zijn dan breedte (korte klosjes)
      const alt = [0, 1, 2].find((i) => Math.abs(m[i] - t) < EPS);
      const altW = [0, 1, 2].find((i) => i !== alt && Math.abs(m[i] - w) < EPS);
      if (alt === undefined || altW === undefined) throw new Error(`Blok ${o.naam}: maten ${m.map(Math.round)} passen niet bij ${o.doorsnede}`);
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
    const lijst = o.afschuin ? (Array.isArray(o.afschuin) ? o.afschuin : [o.afschuin]) : [];
    if (lijst.length) {
      const hoeken = [[0, 0], [1, 0], [1, 1], [0, 1]], schuin = new Map();
      for (const a of lijst) {
        // richting met twee componenten (langs lengte én breedte, bv. [0, -1, -1]): alleen die ene hoek
        if (Math.abs(a.richting[iL]) > 0.3 && Math.abs(a.richting[iW]) > 0.3) {
          const pL = a.richting[iL] > 0 ? 1 : 0, pW = a.richting[iW] > 0 ? 1 : 0;
          const maat = Math.min(a.maat ?? 25, m[iW] / 2 - 1, m[iL] / 2 - 1);
          hoeken.forEach(([ha, hb], i) => { if (ha === pL && hb === pW) schuin.set(i, maat); });
          continue;
        }
        const k = [0, 1, 2].reduce((x, y) => (Math.abs(a.richting[y]) > Math.abs(a.richting[x]) ? y : x), 0);
        const pos = a.richting[k] > 0 ? 1 : 0;
        const maat = Math.min(a.maat ?? 25, m[iW] / 2 - 1, m[iL] / 2 - 1);
        hoeken.forEach(([ha, hb], i) => { if ((k === iW && hb === pos) || (k === iL && ha === pos)) schuin.set(i, maat); });
      }
      const pt = (/** @type {number[]} */ [ha, hb]) => P(ha, hb);
      const naar = (p, q, d) => { const v = sub(q, p), L = Math.hypot(...v); return p.map((x, i) => x + (v[i] / L) * d); };
      poly = [];
      hoeken.forEach((h, i) => {
        if (!schuin.has(i)) { poly.push(pt(h)); return; }
        const vorige = pt(hoeken[(i + 3) % 4]), volgende = pt(hoeken[(i + 1) % 4]), p = pt(h), d = schuin.get(i);
        poly.push(naar(p, vorige, d), naar(p, volgende, d));
      });
      o = { ...o, opmerking: [o.opmerking, `hoeken 45° afgeschuind (${Math.round(Math.max(...schuin.values()))} mm)`].filter(Boolean).join(' · ') };
    }
    return this.deel({ ...o, poly, n: e(iT), as: e(iL), lengte: m[iL] });
  }

  /**
   * Plaat (limfog/plywood) als as-parallel blok. b/l worden bepaald uit de maten.
   */
  /**
   * Bekleding (bv. dakshingels): alleen zichtbaar in 3D en op de tekening, niet in
   * stuklijst/zaagplan/afwerking. Het materiaal komt via b.artikel() in de bestellijst.
   * o: {naam, poly, n, as, t, kleur}
   */
  bekleding(o) {
    const d = maakDeel({ ...o, soort: 'bekleding', groep: 'bekleding', w: o.w, lengte: o.lengte });
    d.kleur = o.kleur ?? '#333333';
    d.kg = o.kg ?? 0;                               // gewicht expliciet (bv. shingles); 0 = verwaarloosbaar
    if (o.doorzicht != null) d.doorzicht = o.doorzicht;   // doorzichtig in 3D (glas, kanaalplaat)
    if (o.gat) d.gat = true;                        // opening van een gat (alleen weergave)
    if (o.beslag) d.beslag = o.beslag;              // ijzerwaren: {id, label, vorm?} (komt in beslagVormen)
    this._nieuwDeel(d);
    return d;
  }

  plaat(o) {
    const m = sub(o.max, o.min).map(Math.abs);
    const iT = [0, 1, 2].find((i) => Math.abs(m[i] - o.dikte) < EPS);
    if (iT === undefined) throw new Error(`Plaat ${o.naam}: geen as met dikte ${o.dikte}`);
    const rest = [0, 1, 2].filter((i) => i !== iT).sort((a, b) => m[b] - m[a]);
    const [iL, iW] = rest;
    const e = (i) => { const v = [0, 0, 0]; v[i] = 1; return v; };
    const lo = o.min.map((x, i) => Math.min(x, o.max[i]));
    const hi = o.max.map((x, i) => Math.max(x, o.min[i]));
    const P = (a, b) => { const p = [...lo]; p[iL] = a ? hi[iL] : lo[iL]; p[iW] = b ? hi[iW] : lo[iW]; return p; };
    const p = this.cat.plaat(o.soort);
    if (!p) this.melding('fout', `Plaatsoort ${o.soort} onbekend.`, 'materiaal.plaatsoort');
    else if (!p.diktes.includes(o.dikte)) this.melding('fout', `${p.naam_nl ?? p.naam_sv}: dikte ${o.dikte} mm niet in catalogus (${p.diktes.join(', ')}).`, 'materiaal.plaatdikte');
    const plaat = { soort: o.soort, dikte: o.dikte, b: m[iW], l: m[iL] };
    const fmt = this.cat.kiesPlaatformaat(o.soort, o.dikte, plaat.b, plaat.l);
    if (!fmt) this.melding('fout', `${o.naam}: ${Math.round(plaat.b)} × ${Math.round(plaat.l)} mm is groter dan de grootste standaardplaat ${p?.naam_sv ?? o.soort}. Kies planken of een kleinere maat.`, 'materiaal.plaatformaat');
    const d = maakDeel({
      ...o, soort: 'plaat', doorsnede: `${o.dikte}`, groep: o.soort, t: o.dikte, w: m[iW],
      poly: [P(0, 0), P(1, 0), P(1, 1), P(0, 1)], n: e(iT), as: e(iL), lengte: m[iL], plaat,
    });
    if (o.los) d.los = o.los;                      // uitneembaar of op een apparaat (geen eigen bevestiging)
    this._nieuwDeel(d);
    return d;
  }

  _nieuwDeel(d) {
    const pad = this._samPad();
    if (pad) d.samenstelling = pad;
    (isHout(d) ? this.delen : d.beslag ? this.beslagVormen : this.overigeVormen).push(d);
    this._volgorde.push(d);
    if (this._eenheidOpen && isHout(d)) { (this._eenheden ??= []).push(d); this._eenheidOpen = false; }
  }

  _nieuweBevestiging(f) {
    const pad = this._samPad();
    if (pad) f.samenstelling = pad;
    this.bevestiging.push(f);
  }

  _checkLengte(d) {
    const max = Math.max(...this.cat.standaardlengtes);
    if (d.lengte > max) this.melding('fout', `${d.naam} is ${Math.round(d.lengte)} mm – langer dan de langste standaardlengte (${max} mm).`, 'materiaal.lengte');
  }

  // ---------- bevestiging ----------
  /** Slotbout door `klem` mm hout. pos = kopzijde, dir = richting in het hout. */
  bout({ pos, dir, klem, d = 10, label }) {
    const b = this.cat.kiesBout(d, klem);
    if (b.te_kort) this.melding('fout', `Geen slotbout M${d} lang genoeg voor ${klem} mm.`, 'materiaal.bout');
    this._nieuweBevestiging({ soort: 'bout', d, L: b.L, klem, pos, dir: norm(dir), mat: this.bevMat, label, gat: d + this.cat.bev.bouten.slottbult.gatspeling_mm });
  }

  /**
   * Schroef. door = dikte van het eerste (vast te zetten) deel,
   * ontvang = beschikbare diepte in het tweede deel.
   */
  schroef(o) {
    // paar: twee schroeven naast elkaar (regel: min. 2 per kruising), binnen beide onderdelen
    if (o.paar) {
      const { paar, ...r } = o, n = norm(o.dir);
      const binnenD = (d, pt, tol = -3) => binnen(d, pt, tol);
      const op = (p, k) => p.map((v, i) => v + n[i] * k);
      const kop = this.delen.find((d) => binnenD(d, op(o.pos, 1), 0.3));
      const L = (o.door ?? 0) + (o.inslag ?? 20);
      const ontv = kop && this.delen.find((d) => d !== kop && binnenD(d, op(o.pos, L - 2), 0.3));
      const assen = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].filter((a) => Math.abs(a[0] * n[0] + a[1] * n[1] + a[2] * n[2]) < 0.5);
      const mv = (a, k) => o.pos.map((v, i) => v + a[i] * k);
      const kand = [];
      for (const d of [15, 12, 20, 10, 8]) for (const a of assen) kand.push([mv(a, -d), mv(a, d)]);
      if (assen.length === 2) for (const d of [10, 8]) { const [a, c] = assen; kand.push([mv(a, -d).map((v, i) => v - c[i] * d), mv(a, d).map((v, i) => v + c[i] * d)], [mv(a, -d).map((v, i) => v + c[i] * d), mv(a, d).map((v, i) => v - c[i] * d)]); }
      for (const d of [20, 16]) for (const a of assen) kand.push([o.pos, mv(a, d)], [o.pos, mv(a, -d)]);
      if (kop && ontv) for (const [pa, pc] of kand) {
        if ([pa, pc].every((p) => binnenD(kop, op(p, (o.door ?? 2) / 2), -2.5) && binnenD(ontv, op(p, ((o.door ?? 0) + L) / 2), -2.5) && binnenD(ontv, op(p, L - 2), 0.3))) { this.schroef({ ...r, pos: pa }); this.schroef({ ...r, pos: pc }); return; }
      }
      this.schroef(r);
      return;
    }
    return this._schroef(o);
  }

  _schroef({ pos, dir, door, ontvang = Infinity, type, label, inslag, vanAchter = false }) {
    // vanAchter: de schroef is getekend door de zichtplank (pos op het zichtvlak, dir naar de ondergrond).
    // Hij wordt van de andere kant gezet: door de ondergrond heen, met de punt ≥ 6 mm onder het zichtvlak.
    if (vanAchter) {
      const n = norm(dir), op = (k) => pos.map((v, i) => v + n[i] * k);
      const binnenD = (d, pt) => binnen(d, pt, 0.3);
      const steun = this.delen.find((d) => binnenD(d, op(door + 2)) && !binnenD(d, op(door / 2)));
      if (steun) {
        let T = 2; while (T < 400 && binnenD(steun, op(door + T + 0.5))) T += 0.5;
        // lengte uit de catalogus die ≥ 8 mm in de plank grijpt en ≥ 6 mm onder het zichtvlak blijft;
        // past er geen, dan wordt de kop van onderaf verzonken (verzinkgat Ø10)
        const gMin = Math.min(8, door - 6), gMax = door - 6;
        const soorten = [...(['traskruv', 'trallskruv'].includes(type) ? [type] : []), 'konstruktionsskruv5', 'konstruktionsskruv6'];
        let keuze = null;
        for (const ty of soorten) { const l = this.cat.bev.schroeven[ty].lengtes.find((x) => x >= T + gMin && x <= T + gMax); if (l) { keuze = { ty, l, cb: 0 }; break; } }
        if (!keuze) for (const ty of soorten) { const l = [...this.cat.bev.schroeven[ty].lengtes].reverse().find((x) => x <= T + gMax && x >= T + gMin - Math.min(50, T / 2)); if (l) { keuze = { ty, l, cb: T + gMin - l }; break; } }
        if (keuze && T + gMax <= 200) {
          const Tb = T - keuze.cb;
          return this._schroef({ pos: op(door + Tb), dir: n.map((v) => -v), door: Tb, ontvang: door, inslag: keuze.l - Tb, type: keuze.ty, label: `${label} (van onderaf/achteren${keuze.cb ? `, kop ${Math.round(keuze.cb)} mm verzonken` : ''})` });
        }
      }
    }
    const s0 = this.cat.bev.schroeven[type];
    const gewenst = door + (inslag ?? Math.max(8 * s0.diameter, door));
    const maxL = door + ontvang - 5;
    let s = this.cat.kiesSchroef(type, Math.min(gewenst, maxL));
    if (s.L > maxL) {
      const korter = [...s0.lengtes].reverse().find((l) => l <= maxL);
      if (korter) s = { ...s, L: korter };
      else this.melding('let op', `${label}: geen ${s0.naam_nl} kort genoeg (max ${Math.round(maxL)} mm).`, 'materiaal.schroef');
    }
    this._nieuweBevestiging({ soort: 'schroef', type, d: s.d, L: s.L, pos, dir: norm(dir), mat: this.bevMat, label, voorboor: s0.voorboren_mm });
  }

  // ---------- annotaties ----------
  /** Maatlijn. view: voor|zij|boven ; richting: h|v ; zijde: boven|onder|links|rechts */
  maat(view, p1, p2, richting, zijde, niveau = 0, tekst) {
    this.maten.push({ view, p1, p2, richting, zijde, niveau, tekst });
  }
  tekst(view, p, tekst, dx = 0, dy = 0) { this.teksten.push({ view, p, tekst, dx, dy }); }
  stap(tekst) { this.stappen.push(tekst); }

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
  nieuweEenheid() { this._eenheidOpen = true; }
  get eenheden() { return (this._eenheden ?? []).filter((d) => this.delen.includes(d)); }

  /** Ketting (alleen weergave): polylijn van punten. */
  ketting(punten) { (this.kettingen ??= []).push(punten); }

  /** Los artikel uit catalogus bevestiging.beslag (ketting, dakleer, lijm …). IJzerwaren met een vaste plek
   *  (scharnier, slot, hoekijzer, wiel, haak …) horen via b.beslag/b.hoekijzer/b.muuranker, zodat de positie
   *  op de tekening staat – anders een controlefout. verpakt: kopen per verpakking uit de catalogus (verpakkingen). */
  artikel(id, aantal, toelichting = '', { metPlaats = false, verpakt = false } = {}) {
    if (!metPlaats && PLAATSGEBONDEN.has(id)) this.melding('fout', `Controle: ${id} is ijzerwaren met een vaste plek – gebruik b.beslag/b.hoekijzer/b.muuranker (positie op de tekening).`, 'controle.ijzerwarenPlaats');
    const a = this.cat.bev.beslag?.[id] ?? this.cat.bev.overig?.[id];
    if (!a) { this.melding('fout', `Controle: artikel ${id} staat niet in de catalogus.`, 'controle.artikel'); return; }
    const bestaand = this.overig.find((o) => o.id === id);
    if (bestaand) { bestaand.aantal += aantal; return; }
    this.overig.push({ id, naam: a.naam_nl, sv: a.naam_sv, aantal, prijsSt: a.prijs_st, ...(verpakt && a.verpakkingen ? { verpakkingen: a.verpakkingen } : {}), toelichting: toelichting || a.opmerking || '' });
  }

  /**
   * IJzerwaren mét plaats (scharnier, slot, hoekijzer, wiel, haak …): komt in de bestellijst (artikel),
   * in 3D en op de tekeningen (positie gemaat op het onderdeel waar het op zit).
   *   pos: midden van het contactvlak · n: normaal van dat vlak, naar buiten (het beslag ligt aan die kant)
   *   as: lengterichting van het beslag · maat: [lengte, breedte, dikte] in mm
   */
  beslag({ id, pos, n, as, maat = [60, 30, 3], label = '', kleur = '#3b3b3b', aantal = 1, toelichting, draaias = null, groep = null, pen = null, vorm = true, blad = undefined }) {
    this.artikel(id, aantal, toelichting ?? label, { metPlaats: true });
    const N = norm(n), A = norm(as), B = cross(N, A), [l, w, t] = maat;
    const hoek = (a, c) => add(pos, add(mul(A, a * l / 2), mul(B, c * w / 2)));
    const naam = label || this.cat.bev.beslag?.[id]?.naam_nl || id;
    const d = this.bekleding({ naam, poly: [hoek(-1, -1), hoek(1, -1), hoek(1, 1), hoek(-1, 1)], n: N, as: A, t, kleur, kg: 0, beslag: { id, label: naam } });
    // scharnieren: draaias + groep (één deur/deksel) voor de controle "alle scharnieren op één as"
    const sch = SCHARNIEREN.has(id);
    const grp = groep ?? (this._sam?.length ? `sam${this._sam[this._sam.length - 1].start}` : toelichting ?? label);
    (this.beslagen ??= []).push({ id, pos, n: N, as: A, maat, label: d.beslag.label, toelichting, deel: d, ...(sch ? { draaias: norm(draaias ?? as), groep: grp, pen: pen ?? pos, ...(blad != null ? { blad } : {}) } : {}) });
    if (vorm) beslagVorm(this, { id, pos, n: N, as: A, maat, draaias: sch ? norm(draaias ?? as) : null, pen: pen ?? null });
    return d;
  }

  /**
   * Hoekijzer (vinkel 70 × 70) in een binnenhoek: c = punt op de hoeklijn, nA/nB = buitennormalen van de
   * twee vlakken waar de benen op liggen (bv. bovenkant voetbalk [0,0,1] en zijkant staander [1,0,0]).
   * nB = null: tegen de muur (alleen het been op het meubel telt als onderdeel-positie).
   */
  hoekijzer({ c, nA, nB, toelichting = '', id = 'vinkel70', been = 70, breed = 40 }) {
    const A = norm(nA), B = norm(nB), [bA, bB] = Array.isArray(been) ? been : [been, been];
    this.beslag({ id, pos: add(c, mul(B, bA / 2)), n: A, as: B, maat: [bA, breed, 3], label: `hoekijzer ${Math.max(bA, bB)}`, toelichting });
    this.beslag({ id, aantal: 0, pos: add(c, mul(A, bB / 2)), n: B, as: A, maat: [bB, breed, 3], label: `hoekijzer ${Math.max(bA, bB)}`, toelichting });
  }

  /** Hoekijzers om het meubel aan de muur te zetten (muur aan kant +y of −y), op een deel dat tegen de muur staat
   *  (hoogste eerst). Liefst onzichtbaar: onder dat deel, het staande been tegen de muur in een vrije ruimte (geen
   *  achterwand ertussen); anders op de bovenkant. Het liggende blad ligt helemaal op het hout: diep genoeg →
   *  hoekijzer 70, anders een klein hoekijzer 40; x schuift zo nodig naar het midden van het deel. */
  muuranker({ kant = 1, xs = null, aantal = 2, toelichting = 'aan de muur verankeren' }) {
    const delen = houtDelen(this), bb = omhullende;
    const B = delen.map(bb), yW = kant > 0 ? Math.max(...B.map((b) => b[1][1])) : Math.min(...B.map((b) => b[1][0]));
    const x0 = Math.min(...B.map((b) => b[0][0])), x1 = Math.max(...B.map((b) => b[0][1]));
    const lijst = xs ?? Array.from({ length: aantal }, (_, i) => x0 + 80 + (i * (x1 - x0 - 160)) / Math.max(1, aantal - 1));
    const inD = (d, p) => binnen(d, p, -0.3);
    const vrij = (p) => !delen.some((d) => binnen(d, p, 0.3));
    const yIn = (t) => yW - kant * t;
    const zMin = Math.min(...B.map((b) => b[2][0])), zMax = Math.max(...B.map((b) => b[2][1]));
    const gebruikt = [];
    for (const xw of lijst) {
      // kandidaten: delen die tegen de muur staan, hoogste bovenkant eerst; x eventueel naar het midden van het deel
      const kand = delen.map((d, i) => ({ d, b: B[i] })).filter(({ b }) => Math.abs((kant > 0 ? b[1][1] : b[1][0]) - yW) < 25 && b[0][0] - 150 <= xw && b[0][1] + 150 >= xw)
        .sort((p1, p2) => p2.b[2][1] - p1.b[2][1]);
      let gekozen = null;
      // eerst overal onder het deel proberen (onzichtbaar), dan pas op de bovenkant
      for (const onder of [true, false]) {
        for (const { d, b } of kand) {
          const z = onder ? b[2][0] : b[2][1], dz = onder ? 1 : -1;
          // onder: alleen bovenin het meubel (niet onder een poot op de vloer)
          if (onder && (z - 75 < zMin + 100 || z < zMin + 0.6 * (zMax - zMin))) continue;
          const xm = Math.min(Math.max(xw, b[0][0] + 12), b[0][1] - 12);
          const mid = (b[0][0] + b[0][1]) / 2, naarMidden = Math.sign(mid - xm);
          for (const x of onder ? [xm, xm + naarMidden * 60, xm + naarMidden * 120, mid] : [xm, mid]) {
            // onder: staan er een achterwand (en achterregel) tegen de muur, dan komt het staande been tegen de
            // binnenkant daarvan (lange schroef erdoor in de muur)
            let a = 0;
            if (onder) while (a < 70 && !vrij([x, yIn(a + 1), z - 5])) a += 1;
            if (a >= 70) continue;
            if (!inD(d, [x, yIn(a + 2), z + dz])) continue;
            let diep = 0; while (diep < 75 && inD(d, [x, yIn(a + diep + 3), z + dz])) diep += 1;
            const been = diep >= 72 ? 70 : diep >= 42 ? 40 : 0, breed = been === 70 ? 40 : 20;
            if (!been || ![-1, 1].every((s2) => inD(d, [x + s2 * breed / 2, yIn(a + been - 2), z + dz]) && inD(d, [x + s2 * breed / 2, yIn(a + 2), z + dz]))) continue;
            // onder: het staande been moet in vrije ruimte vallen (geen regel of plank ertussen)
            if (onder && ![-1, 0, 1].every((s2) => [3, been / 2, been - 2].every((k) => vrij([x + s2 * breed / 2, yIn(a + 1.5), z - k])))) continue;
            if (gebruikt.some((g) => Math.abs(g - x) < 60)) continue;
            gekozen = { x, z, been, breed, onder, a }; break;
          }
          if (gekozen) break;
        }
        if (gekozen) break;
      }
      if (!gekozen) { this.melding('let op', `Muuranker bij x = ${Math.round(xw)}: geen deel tegen de muur met plek voor een hoekijzer – zet het meubel met een ophangoog of een strip aan de muur.`, 'muuranker'); continue; }
      gebruikt.push(gekozen.x);
      this.hoekijzer({ c: [gekozen.x, yIn(gekozen.a ?? 0), gekozen.z], nA: [0, 0, gekozen.onder ? -1 : 1], nB: [0, -kant, 0], toelichting: gekozen.onder ? `${toelichting} (onder het deel${gekozen.a ? ', door de achterwand' : ''}, onzichtbaar)` : toelichting, id: gekozen.been === 70 ? 'vinkel70' : 'vinkel40', been: gekozen.been, breed: gekozen.breed });
    }
  }

  buiging({ naam, L, t, w, n = 1, P = 1000, soort = 'midden', E = 9000, fmd: eigen, g = 1.5, grade, duration = 'short', serviceClass = this.buiten ? 3 : 1, consequence = 'low', limit = creep(duration, 1) > 1 ? 150 : 200 }) {
    if (!(L > 0)) return;
    const fmd = eigen ?? Math.round(bendingStrength({ t, w, grade, duration, serviceClass, outdoor: this.buiten }) * 10) / 10;
    const I = (n * w * t ** 3) / 12, W = (n * w * t ** 2) / 6;
    const midden = soort === 'midden';
    const d = (midden ? (P * L ** 3) / (48 * E * I) : (P * L ** 3) / (3 * E * I)) * creep(duration, serviceClass);
    const M = midden ? (P * L) / 4 : P * L;
    const sigma = (g * GAMMA_D[consequence] * M) / W;                        // g: belastingsfactor γ (EN 13031-1: γ·KFI)
    const max = Math.max(2, midden ? L / limit : L / 100);
    const r = { naam, L, soort, P, n, doorbuiging: d, max, sigma, fmd, ok: sigma <= fmd && d <= max };
    (this.sterkte ??= []).push(r);
    const kg = Math.round(P / 10);
    // sjabloon(): de naam (met lastgeval) los vertalen, niet elke combinatie als eigen sleutel (taal.js)
    const komma = (x) => x.toFixed(1).replace('.', ','), soortTekst = midden ? 'overspanning' : 'uitkraging';
    if (sigma > fmd) this.melding('fout', sjabloon('Sterkte: {naam} is te zwak – {soort} {L} mm, {kg} kg geeft {sigma} N/mm² (max {fmd}). Kies dikker hout of een kortere overspanning.', { naam, soort: soortTekst, L: Math.round(L), kg, sigma: komma(sigma), fmd: komma(fmd) }), 'sterkte.breuk');
    else if (d > max) this.melding('let op', sjabloon('Sterkte: {naam} buigt {d} mm door bij {kg} kg (comfortgrens {max} mm) – voelt verend. Dikker hout of kortere {soort} helpt.', { naam, d: komma(d), kg, max: komma(max), soort: soortTekst }), 'sterkte.doorbuiging');
    return r;
  }
  infoRegel(label, waarde) { this.info.push({ label, waarde }); }
}
