// Tuinhuis (friggebod): houtskeletbouw op betonpoeren, zadeldak, liggende ytterpanel, buitendeur en ramen met
// kozijn uit kozijn.js (via de bouwsteen verplaatst).
//  - fundering: betonpoeren onder twee randbalken; vloerbalken ertussen (h.o.h. ≤ 600); vloer 28 × 120
//  - wanden: onderregel, stijlen h.o.h. 600, bovenregel 45 × 95; bij elke opening hoofdstijl + kreupelstijl en een
//    dubbele overligger 45 × 145 op zijn kant; onder een raam een borstweringsregel
//  - dak: spanten om de 600 – twee sparren met een bindbalk ernaast (driehoek: geen spatkracht op de wanden),
//    spikplåt op de nok; råspont, onderlaag + shingles, druiprand, windveren en boeiboord
//  - gevel: liggende ytterpanel 22 × 95 (messing en groef: één schroef per regel), hoekplanken op de hoeken;
//    de zijgevels lopen door tot onder het dak (gevelregels onder de eindspanten)
import { assen, verdeling, knip, onderdeelOp, schuinVlak } from '../bouwstenen/basis.js';
import { verplaatst } from '../bouwstenen/verplaats.js';
import { bouwDeur } from '../bouwstenen/deur.js';
import { bouwRaam, glasParameter } from '../bouwstenen/raam.js';
import { druiprand, dakbeschot, dakbedekking, dakArtikelen, windveer } from '../bouwstenen/dak.js';
import { rad, norm } from '../kern/geo.js';
import { afwerkingParameter, sneeuwParameter, WIND_QP, windParameter } from '../bouwstenen/parameters.js';
import { kskr, past } from '../bouwstenen/balk.js';
import { meldVergunning } from '../bouwstenen/permit.js';
import { boltsM10, CP, footingSide, GAMMA, GROUND, rafterLoad, snowShape, tieForce } from '../kern/loads.js';
import { sjabloon } from '../taal.js';

// posities (ondergrens) van regels/balken van breedte w tussen a0 en a1, h.o.h. hoogstens c, eerste en laatste aan de rand
const hoh = (a0, a1, w, c = 600) => { const n = Math.max(1, Math.ceil((a1 - a0 - w) / c - 1e-9)), s = (a1 - a0 - w) / n; return Array.from({ length: n + 1 }, (_, i) => a0 + i * s); };
const G_DAK = 0.35;                                             // eigen gewicht dak: shingles, råspont, sparren (kN/m²)
const modul = (a, c) => Array.from({ length: c - a + 1 }, (_, i) => a + i).map((m) => ({ waarde: String(m), label: `M${m} (${m * 100} mm)` }));

const tuinhuis = {
  id: 'tuinhuis', naam: 'Tuinhuis (friggebod)', sv: 'Friggebod / trädgårdsstuga', categorie: 'Tuin & terras', buiten: true,
  beschrijving: 'Tuinhuis in houtskeletbouw op betonpoeren: zadeldak met shingles, liggende ytterpanel, buitendeur met kozijn en ramen in de voor- en zijgevels. Standaard 9 m² met een nok onder 3 m; in Zweden mag een bijgebouw tot 30 m² en 4,0 m nokhoogte zonder bouwvergunning.',
  parameters: [
    { id: 'lengte', label: 'Lengte (voorgevel)', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 2400, max: 5000, stap: 100, standaard: 3600 },
    { id: 'diepte', label: 'Diepte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 1800, max: 3600, stap: 100, standaard: 2500 },
    { id: 'wandhoogte', label: 'Wandhoogte (vloer tot bovenregel)', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 2150, max: 2500, stap: 10, standaard: 2150 },
    { id: 'dakhelling', label: 'Dakhelling', groep: 'Afmetingen', type: 'getal', eenheid: '°', min: 14, max: 35, stap: 1, standaard: 16, hint: 'shingles: minimaal 14°' },
    { id: 'overstek', label: 'Dakoverstek (voor en achter)', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 150, max: 500, stap: 10, standaard: 300 },
    { id: 'deurPlaats', label: 'Deur in de voorgevel', groep: 'Deur en ramen', type: 'keuze', standaard: 'midden', opties: [{ waarde: 'midden', label: 'midden' }, { waarde: 'links', label: 'links' }, { waarde: 'rechts', label: 'rechts' }] },
    { id: 'deurB', label: 'Deurbreedte (modul)', groep: 'Deur en ramen', type: 'keuze', standaard: '9', opties: modul(8, 10) },
    { id: 'deurtype', label: 'Deurblad', groep: 'Deur en ramen', type: 'keuze', standaard: 'paneel', opties: [{ waarde: 'paneel', label: 'stijl-en-regel 45 mm (onverwarmd)' }, { waarde: 'geisoleerd', label: 'geïsoleerd 79 mm' }] },
    { id: 'draairichting', label: 'Scharnierkant deur', groep: 'Deur en ramen', type: 'keuze', standaard: 'links', opties: [{ waarde: 'links', label: 'links' }, { waarde: 'rechts', label: 'rechts' }] },
    { id: 'ramenVoor', label: 'Ramen in de voorgevel', groep: 'Deur en ramen', type: 'keuze', standaard: '2', opties: [{ waarde: '0', label: 'geen' }, { waarde: '1', label: '1 (naast de deur)' }, { waarde: '2', label: '2 (aan weerszijden)' }] },
    { id: 'ramenZij', label: 'Raam in de zijgevels', groep: 'Deur en ramen', type: 'keuze', standaard: 'geen', opties: [{ waarde: 'geen', label: 'geen' }, { waarde: 'links', label: 'links' }, { waarde: 'rechts', label: 'rechts' }, { waarde: 'beide', label: 'beide' }] },
    { id: 'raamB', label: 'Raambreedte (modul)', groep: 'Deur en ramen', type: 'keuze', standaard: '7', opties: modul(5, 10) },
    { id: 'raamH', label: 'Raamhoogte (modul)', groep: 'Deur en ramen', type: 'keuze', standaard: '8', opties: modul(5, 10) },
    { id: 'raamType', label: 'Soort raam', groep: 'Deur en ramen', type: 'keuze', standaard: 'openslaand', opties: [{ waarde: 'openslaand', label: 'openslaand' }, { waarde: 'uitzet', label: 'uitzetraam' }, { waarde: 'vast', label: 'vast' }] },
    glasParameter('dubbel'),
    sneeuwParameter(),
    windParameter(),
    afwerkingParameter('traolja'),
  ],
  groepen: () => ['konstruktionsvirke', 'tryckimpregnerat', 'trall', 'panel', 'snickeri', 'planhyvlat', 'lakt'],
  bevMat: () => 'varmforzinkad',
  bouw(p, b) {
    const c = indeling(p, b);
    fundering(c);
    wanden(c);
    spanten(c);
    dak(c);
    gevelbekleding(c);
    kozijnen(c);
    sterkteEnInfo(c);
  },
};

// De bouwdelen delen hun tussenwaarden via één object `c` (zie indeling).

/** Maten, dakgeometrie en de openingen (deur, ramen voor en opzij), met aanpassingen als iets niet past. */
function indeling(p, b) {
  const L = p.lengte, D = p.diepte, X = L / 2, Y = D / 2;
  const a = rad(p.dakhelling), ta = Math.tan(a), ca = Math.cos(a), sa = Math.sin(a);
  const ov = p.overstek, tP = 22, ts = 45, ws = 95;          // panel, stijl
  const spV = D - 2 * tP - 2 * ts, zB0 = 100, hV = spV <= 2500 ? 145 : spV <= 3000 ? 170 : 195, zV = zB0 + hV + 28;              // onderkant randbalk, vloerbalk, bovenkant vloer
  const zTop = zV + p.wandhoogte;                              // bovenkant bovenregel
  // spar 45 × hS: naar de lengte, en hoger als de sneeuw (rekenwaarde qSpar in kN/m op het grondvlak) dat vraagt
  const qSpar = rafterLoad({ sk: +p.sneeuw, pitch: p.dakhelling, g: G_DAK, spacing: 0.6 });
  const hS = [145, 170, 195, 220].find((h) => h >= (Y / ca > 1700 ? 195 : Y / ca > 1350 ? 170 : 145) && past(h, ts, Y / ca, (qSpar * ca * ca) / GAMMA.q)) ?? 220;
  const yw = Y - tP;                                           // buitenkant regelwerk voor/achter
  const zU = (y) => zTop + (yw - Math.abs(y)) * ta;           // onderkant sparren (door de buitenste bovenhoek van de wand)
  const zR = (y) => zU(y) + hS / ca;                           // bovenkant sparren = onderkant råspont
  const zNok = zR(0) + 20 + 5;
  const groep = (g) => ({ groepen: g });
  const TRYCK = groep(['tryckimpregnerat', 'konstruktionsvirke']), KV = groep(['konstruktionsvirke']), PANEL = groep(['panel']);

  // ---------------- openingen ----------------
  // overligger: 2 × 45 × 95 op zijn kant tot 1200 overspanning, daarboven 2 × 45 × 145
  const lijnlast = (snowShape(p.dakhelling) * +p.sneeuw + G_DAK / ca) * 1e-3 * (Y + ov);   // N/mm op een overligger
  const hOv = (b0) => ((b0 + 2 * ts <= 1200 && past(95, 2 * ts, b0 + 2 * ts, lijnlast)) || p.wandhoogte - ts - 145 < 2000 ? 95 : 145);
  const dB = +p.deurB * 100, dH = p.wandhoogte - ts - hOv(dB) >= 2100 ? 2100 : 2000;
  const rB = +p.raamB * 100;
  let rH = +p.raamH * 100;
  const rTop = p.wandhoogte - ts - hOv(rB);                     // hoogste bovenkant raamopening
  if (rTop - rH < 600) { rH = Math.max(500, Math.floor((rTop - 600) / 100) * 100); b.aangepast(`Raam te hoog voor deze wand (borstwering min. 600 + overligger): raamhoogte M${rH / 100} gebruikt.`); }
  const borst = Math.max(600, Math.min(1000, Math.min(dH, rTop) - rH));   // bovenkant raam gelijk met de bovenkant deur
  const kant = (vx) => ({ midden: 0, links: -1, rechts: 1 })[vx];
  const xd = kant(p.deurPlaats) * (X - tP - ws - 2 * ts - dB / 2 - 200);
  const voor = [{ soort: 'deur', u0: xd - dB / 2, u1: xd + dB / 2, z0: 0, z1: dH }];
  const nVoor = +p.ramenVoor;
  const vrijL = [-X + tP + 2 * ts + 150, xd - dB / 2 - 2 * ts - 150], vrijR = [xd + dB / 2 + 2 * ts + 150, X - tP - 2 * ts - 150];
  const ramenVoor = [];
  for (const [v0, v1] of nVoor === 2 ? [vrijL, vrijR] : nVoor === 1 ? [p.deurPlaats === 'rechts' ? vrijL : vrijR] : []) {
    if (v1 - v0 >= rB + 2 * ts) ramenVoor.push((v0 + v1) / 2);
    else b.aangepast(`Geen ruimte voor een raam van ${rB} mm naast de deur: raam weggelaten (kortere deur of langere gevel).`);
  }
  for (const xr of ramenVoor) voor.push({ soort: 'raam', u0: xr - rB / 2, u1: xr + rB / 2, z0: borst, z1: borst + rH });
  const zijRamen = { geen: [], links: [-1], rechts: [1], beide: [-1, 1] }[p.ramenZij];
  if (zijRamen.length && D - 2 * tP - 2 * ws < rB + 2 * ts + 200) b.aangepast('Zijgevel te smal voor een raam: zijramen weggelaten.');
  const zij = (s) => (zijRamen.includes(s) && D - 2 * tP - 2 * ws >= rB + 2 * ts + 200 ? [{ soort: 'raam', u0: -rB / 2, u1: rB / 2, z0: borst, z1: borst + rH }] : []);
  return {
    qSpar, p, b, L, D, X, Y, ta, ca, sa, ov, tP, ts, ws, spV, zB0, hV, zV, zTop, hS, yw, zU, zR, zNok, groep, TRYCK, KV, PANEL,
    hOv, dB, dH, borst, xd, voor, ramenVoor, zijRamen, zij,
  };
}

/** Fundering: randbalken op betonpoeren, vloerbalken ertussen, vloerplanken erop. */
function fundering(c) {
  const { b, L, X, tP, ts, yw, zB0, hV, zV, groep, TRYCK } = c;
  b.begin('Fundering en balklaag', 'randbalken op betonpoeren, vloerbalken ertussen');
  const xVB = hoh(-X + tP, X - tP, ts);   // posities vloerbalken
  const nP = Math.max(2, Math.ceil((L - 2 * tP) / 1500) + 1);
  for (const s of [-1, 1]) {
    const y0 = s < 0 ? -yw : yw - ts;
    b.blok({ naam: 'Randbalk', doorsnede: `45x${hV}`, ...TRYCK, min: [-X + tP, y0, zB0], max: [X - tP, y0 + ts, zB0 + hV] });
    for (let i = 0; i < nP; i++) {
      const x = -X + tP + 100 + (i * (L - 2 * tP - 200)) / (nP - 1);
      b.bekleding({ naam: 'Betonpoer ø200', poly: [[x - 100, y0 + 22.5 - 100, 0], [x + 100, y0 + 22.5 - 100, 0], [x + 100, y0 + 22.5 + 100, 0], [x - 100, y0 + 22.5 + 100, 0]], n: [0, 0, 1], as: [1, 0, 0], t: zB0, kleur: '#9a9a9a', kg: 0 });
      b.hoekijzer({ c: [x, s < 0 ? y0 + ts : y0, zB0], nA: [0, 0, 1], nB: [0, -s, 0], toelichting: 'randbalk op de betonpoer (expanderbout)' });
    }
  }
  c.nP = nP;
  b.artikel('betongplint', 2 * nP, 'poeren onder de randbalken, vorstvrij ingegraven, op een voetplaat (maat bij de info)');
  for (const x of xVB) {
    b.blok({ naam: 'Vloerbalk', doorsnede: `45x${hV}`, ...TRYCK, min: [x, -yw + ts, zB0], max: [x + ts, yw - ts, zB0 + hV] });
    for (const s of [-1, 1]) for (const dz of [-35, 35]) b.schroef({ pos: [x + 22.5, s * yw, zB0 + hV / 2 + dz], dir: [0, -s, 0], door: ts, ontvang: 100, inslag: 80, type: 'konstruktionsskruv6', label: 'randbalk–vloerbalk' });
  }
  b.eind();
  // vloer: planken langs x, over de vloerbalken
  const vloerMid = [];
  for (const q of verdeling(-yw, yw, 120, 4, 'vol')) {
    vloerMid.push((q.a0 + q.a1) / 2);
    b.blok({ naam: 'Vloerdeel', doorsnede: '28x120', ...groep(['trall', 'tryckimpregnerat']), rip: q.rip, ripSneden: q.rip ? 1 : 0, min: [-X + tP, q.a0, zV - 28], max: [X - tP, q.a1, zV] });
    const bw = q.a1 - q.a0;
    for (const x of xVB) for (const f of bw >= 70 ? [0.27, 0.73] : [0.5]) b.schroef({ pos: [x + 22.5, q.a0 + f * bw, zV], dir: [0, 0, -1], door: 28, ontvang: hV, inslag: 40, type: 'trallskruv', label: 'vloerplank–balk' });
  }
  c.vloerMid = vloerMid;
}

/**
 * Eén wand (samenstelling) in een lokaal assenstelsel: u langs de wand, v naar binnen (v = 0: buitenkant regelwerk),
 * z omhoog. Onderregel (onderbroken bij de deur), stijlen h.o.h. 600, bovenregel; raveelwerk rond de openingen.
 */
function wand(c, naam, A, u0, u1, open) {
  const { b, ts, ws, hV, zV, zTop, hOv, vloerMid, KV, leden } = c;
  const ld = []; leden.set(naam, ld);
  b.begin(`Wand ${naam}`, 'onderregel, stijlen h.o.h. 600, bovenregel; raveelwerk rond de openingen');
  const zs0 = zV, zs1 = zV + ts, zb0 = zTop - ts;
  const deuren = open.filter((o) => o.soort === 'deur');
  // onderregel: onderbroken bij de deur
  const syll = [[u0, u1]];
  for (const d of deuren) { const i = syll.findIndex(([s0, s1]) => s0 < d.u0 && s1 > d.u1); if (i >= 0) { const [s0, s1] = syll[i]; syll.splice(i, 1, [s0, d.u0 - 2 * ts], [d.u1 + 2 * ts, s1]); } }
  const opPlank = (u) => (A.d(1, 0, 0)[1] ? vloerMid.reduce((m, c2) => (Math.abs(c2 - u) < Math.abs(m - u) ? c2 : m)) : u);
  for (const [s0, s1] of syll) {
    A.blok('Onderregel', '45x95', [s0, 0, zs0], [s1, ws, zs1], KV);
    ld.push({ h: true, u0: s0, u1: s1, z0: zs0, z1: zs1 });
    const n = Math.max(2, Math.ceil((s1 - s0) / 600));
    for (let i = 0; i < n; i++) A.schroef([opPlank(s0 + 150 + (i * (s1 - s0 - 300)) / Math.max(1, n - 1)), 22.5, zs1], [0, 0, -1], { door: ts, ontvang: 28 + hV, inslag: 70, type: 'konstruktionsskruv6', label: 'onderregel–vloer/balk', paar: true });
  }
  A.blok('Bovenregel', '45x95', [u0, 0, zb0], [u1, ws, zTop], KV);
  ld.push({ h: true, u0, u1, z0: zb0, z1: zTop });
  // stijlen
  const stijl = (naam2, su, za, zc, opts = {}) => {
    A.blok(naam2, '45x95', [su, 0, za], [su + ts, ws, zc], KV);
    ld.push({ u0: su, u1: su + ts, z0: za, z1: zc });
    if (opts.onder !== false) for (const dv of [-25, 25]) A.schroef([su + 22.5, 47.5 + dv, za - (opts.onderDoor ?? ts)], [0, 0, 1], { door: opts.onderDoor ?? ts, ontvang: zc - za, inslag: 60, type: kskr((opts.onderDoor ?? ts) + 60), label: `${naam2.toLowerCase()}–${opts.onderNaam ?? 'onderregel'} (van onderaf)` });
    if (opts.boven !== false) for (const dv of [-25, 25]) A.schroef([su + 22.5, 47.5 + dv, zc + (opts.bovenDoor ?? ts)], [0, 0, -1], { door: opts.bovenDoor ?? ts, ontvang: zc - za, inslag: 60, type: kskr((opts.bovenDoor ?? ts) + 60), label: `${opts.bovenNaam ?? 'bovenregel'}–${naam2.toLowerCase()}` });
  };
  const vrij = (su) => open.every((o) => su + ts <= o.u0 - 2 * ts - 5 || su >= o.u1 + 2 * ts + 5);
  const regPos = hoh(u0, u1, ts);
  for (const su of regPos) if (vrij(su)) stijl('Stijl', su, zs1, zb0);
  for (const o of open) {
    const hO = hOv(o.u1 - o.u0), zo0 = zV + o.z0, zo1 = zV + o.z1, zh1 = zo1 + hO;
    // hoofdstijlen (volle hoogte) en kreupelstijlen (tot onder de overligger)
    for (const [su, sk] of [[o.u0 - 2 * ts, o.u0 - ts], [o.u1 + ts, o.u1]]) {
      stijl('Hoofdstijl', su, o.soort === 'deur' ? zV : zs1, zb0, o.soort === 'deur' ? { onderDoor: 28, onderNaam: 'vloer' } : {});
      stijl('Kreupelstijl', sk, o.soort === 'deur' ? zV : zs1, zo1, { boven: false, ...(o.soort === 'deur' ? { onderDoor: 28, onderNaam: 'vloer' } : {}) });
      for (const dz of [-400, 0, 400]) A.schroef([su === o.u0 - 2 * ts ? su : su + ts, 47.5, (zs1 + zo1) / 2 + dz], [su === o.u0 - 2 * ts ? 1 : -1, 0, 0], { door: ts, ontvang: ts, inslag: 35, type: 'konstruktionsskruv5', label: 'hoofdstijl–kreupelstijl', paar: true });
    }
    // dubbele overligger op zijn kant, over de kreupelstijlen (2 × 45 = 90 breed in een wand van 95)
    for (const [v0, v1] of [[2.5, 2.5 + ts], [2.5 + ts, 2.5 + 2 * ts]]) {
      A.blok('Overligger', `45x${hO}`, [o.u0 - ts, v0, zo1], [o.u1 + ts, v1, zh1], KV);
      for (const [ue, d] of [[o.u0 - 2 * ts, 1], [o.u1 + 2 * ts, -1]]) for (const dz of [-hO / 4, hO / 4]) A.schroef([ue, (v0 + v1) / 2, zo1 + hO / 2 + dz], [d, 0, 0], { door: ts, ontvang: o.u1 - o.u0, inslag: 70, type: 'konstruktionsskruv6', label: 'hoofdstijl–overligger' });
    }
    ld.push({ h: true, u0: o.u0 - ts, u1: o.u1 + ts, z0: zo1, z1: zh1 });
    // kortlingen boven de overligger tot de bovenregel
    for (const su of regPos) if (su > o.u0 - ts + 5 && su + ts < o.u1 + ts - 5 && zb0 - zh1 > 60) stijl('Kortling boven', su, zh1, zb0, { onderDoor: hO, onderNaam: 'overligger' });
    if (o.soort === 'raam') {
      // borstweringsregel onder het raam en kortlingen eronder
      A.blok('Borstweringsregel', '45x95', [o.u0, 0, zo0 - ts], [o.u1, ws, zo0], KV);
      ld.push({ h: true, u0: o.u0, u1: o.u1, z0: zo0 - ts, z1: zo0 });
      for (const [ue, d] of [[o.u0 - ts, 1], [o.u1 + ts, -1]]) for (const dv of [-25, 25]) A.schroef([ue, 47.5 + dv, zo0 - 22.5], [d, 0, 0], { door: ts, ontvang: o.u1 - o.u0, inslag: 70, type: 'konstruktionsskruv6', label: 'kreupelstijl–borstweringsregel' });
      for (const su of regPos) if (su > o.u0 + 5 && su + ts < o.u1 - 5) stijl('Kortling onder', su, zs1, zo0 - ts, { bovenNaam: 'borstweringsregel' });
    }
  }
  b.eind();
}

/** De vier wanden (voor met deur en ramen, zij met raam) en de hoekverbindingen. */
function wanden(c) {
  const { b, X, tP, ts, ws, yw, zV, zTop, voor, zij } = c;
  c.leden = new Map();                                        // per wand de regels (voor de bekleding)
  const Avoor = assen(b, { o: [0, -yw, 0], u: [1, 0, 0], v: [0, 1, 0] });
  const Aachter = assen(b, { o: [0, yw, 0], u: [1, 0, 0], v: [0, -1, 0] });
  const yz = yw - ws;                                          // zijwanden tussen voor- en achterwand
  const Alinks = assen(b, { o: [-X + tP, 0, 0], u: [0, 1, 0], v: [1, 0, 0] });
  const Arechts = assen(b, { o: [X - tP, 0, 0], u: [0, 1, 0], v: [-1, 0, 0] });
  wand(c, 'voor', Avoor, -X + tP, X - tP, voor);
  wand(c, 'achter', Aachter, -X + tP, X - tP, []);
  wand(c, 'links', Alinks, -yz, yz, zij(-1));
  wand(c, 'rechts', Arechts, -yz, yz, zij(1));
  // hoeken: zijwand aan voor-/achterwand (2 constructieschroeven op 3 hoogtes)
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const z of [zV + 300, (zV + zTop) / 2, zTop - 300]) b.schroef({ paar: true, pos: [sx * (X - tP - 22.5), sy * (yz - ts), z], dir: [0, sy, 0], door: ts, ontvang: ws, inslag: 80, type: 'konstruktionsskruv6', label: 'hoek: zijwand–voor/achterwand' });
  Object.assign(c, { Avoor, Aachter, Alinks, Arechts });
}

/** Spanten (twee sparren + bindbalk, spikplåt op de nok) en gevelregels onder de eindspanten. */
function spanten(c) {
  const { p, b, X, Y, ta, ca, sa, ov, tP, ts, yw, zTop, hS, zU, zR, zNok, KV } = c;
  const xSp = hoh(-X + tP, X - tP, ts);
  // spatkracht (rekenwaarde): 2 of 3 slotbouten M10 per eind; de eerste 8·d van de kopse kant van de bindbalk
  const trek = tieForce({ q: c.qSpar, span: (2 * yw) / 1000, rise: (yw * ta) / 1000 });
  const dy2 = Math.min(185, Math.max(130, 85 / ta)), houdt = (n) => boltsM10(n, dy2 - 80);   // steil dak: dichter op elkaar, ≥ 2·d uit de rand
  const nBout = trek > houdt(2) && 290 * ta < 85 ? 3 : 2;
  Object.assign(c, { trek, nBout, houdt: houdt(nBout) });
  const yE = Y + ov;                                           // einde spar (loodrechte snede)
  for (const [i, xs] of xSp.entries()) {
    const eind = i === 0 ? -1 : i === xSp.length - 1 ? 1 : 0;
    const xb = eind === 1 ? xs - ts : xs + ts;                 // bindbalk naast de spar, naar binnen
    b.begin('Spant', 'twee sparren met een bindbalk ernaast (slotbouten), spikplåt op de nok');
    for (const s of [-1, 1]) {
      const P = (y, z) => [xs, y, z];
      b.deel({ naam: 'Spar', doorsnede: `45x${hS}`, ...KV, poly: [P(s * yE, zU(yE)), P(0, zU(0)), P(0, zR(0)), P(s * yE, zR(yE))], n: [1, 0, 0], as: norm([0, -s * ca, sa]), lengte: yE / ca + hS * ta, hoekA: p.dakhelling, hoekB: 90 - p.dakhelling, opmerking: 'beide uiteinden loodrecht (verticaal in het werk); sparvoet op de bovenregel' });
    }
    b.blok({ naam: 'Bindbalk', doorsnede: '45x145', ...KV, min: [xb, -yw, zTop], max: [xb + ts, yw, zTop + 145] });
    for (const s of [-1, 1]) {
      for (const dy of [80, dy2, 2 * dy2 - 80].slice(0, nBout)) { const y = s * (yw - dy), zc = Math.min(zTop + 110, (zU(y) + zTop + 145) / 2 + 15); b.bout({ pos: [eind === 1 ? xs - ts : xs, y, Math.max(zc, zU(y) + 30)], dir: [1, 0, 0], klem: 90, d: 10, label: 'spar–bindbalk (slotbout)' }); }
      for (const dx of [12, 33]) b.schroef({ pos: [xb + dx, s * (yw - 47.5), zTop + 145], dir: [0, 0, -1], door: 145, ontvang: 45, inslag: 40, type: 'konstruktionsskruv8', label: 'bindbalk–bovenregel' });
    }
    for (const sxp of [-1, 1]) b.beslag({ id: 'spikplat', pos: [sxp < 0 ? xs : xs + ts, 0, (zU(0) + zR(0)) / 2], n: [sxp, 0, 0], as: [0, 1, 0], maat: [160, 100, 1.5], label: 'spikplåt (nok)', toelichting: 'sparren op de nok, aan beide kanten' });
    b.eind();
  }
  // gevelregels onder de eindspanten (tussen de wandstijlen), voor de gevelbekleding
  const gevelLeden = { links: [], rechts: [] };
  for (const [sx, xs, nm] of [[-1, xSp[0], 'links'], [1, xSp[xSp.length - 1], 'rechts']]) {
    // gevelregels om de ≤ 600, alleen waar ze minstens 120 hoog worden (bij de dakvoet zit de spar er vlak boven)
    const yMax = yw - 120 / ta - 22.5, nG = Math.max(1, Math.ceil((2 * yMax) / 600));
    const yLijst = nG % 2 ? Array.from({ length: nG + 1 }, (_, i) => -yMax + (i * 2 * yMax) / nG).filter((y) => Math.abs(y) <= yMax + 1) : Array.from({ length: nG + 1 }, (_, i) => -yMax + (i * 2 * yMax) / nG);
    for (const yc of yLijst) {
      const y0 = yc - 22.5, y1 = yc + 22.5;
      let poly = [[y0, zTop], [y1, zTop], [y1, zNok], [y0, zNok]];
      poly = knip(poly, [ta, 1], zTop + yw * ta); poly = knip(poly, [-ta, 1], zTop + yw * ta);   // z ≤ zU(y)
      b.deel({ naam: 'Gevelregel', doorsnede: '45x95', ...KV, poly: poly.map(([y, z]) => [xs + (sx < 0 ? 0 : ts), y, z]).map((q) => [sx < 0 ? xs : xs, q[1], q[2]]), n: [1, 0, 0], as: [0, 0, 1], lengte: Math.max(...poly.map((q) => q[1])) - zTop, opmerking: 'bovenkant schuin onder de spar' });
      gevelLeden[nm].push({ u0: y0, u1: y1, z0: zTop, z1: Math.max(...poly.map((q) => q[1])) });
      for (const dy of [-12, 12]) b.schroef({ pos: [xs + 22.5, yc + dy, zTop - ts], dir: [0, 0, 1], door: ts, ontvang: 300, inslag: 60, type: 'konstruktionsskruv6', label: 'bovenregel–gevelregel (van onderaf)' });
      b.schroef({ pos: [xs + 22.5, yc, zR(yc)], dir: [0, 0, -1], door: hS / ca, ontvang: 200, inslag: 60, type: 'konstruktionsskruv8', label: 'spar–gevelregel (van boven)' });
    }
  }
  Object.assign(c, { xSp, yE, gevelLeden });
}

/** Dak: råspont, onderlaag + shingles, druiprand, boeiboord; windveren met opvulregel op de zijgevels. */
function dak(c) {
  const { p, b, X, Y, ca, sa, tP, hS, zU, zR, xSp, yE, PANEL } = c;
  const xD0 = -X - 30, xD1 = X + 30, Lsl = yE / ca;           // råspont langs x; helling-lengte nok → eind
  for (const s of [-1, 1]) {
    const d = [0, s * ca, -sa], nD = [0, s * sa, ca];
    const Q = schuinVlak([0, 0, zR(0)], d, nD);
    dakbeschot(b, Q, { rijen: verdeling(0, Lsl, 95, 0, 'vol'), x0: xD0, x1: xD1, n: nD, deel: { naam: 'Dakbeschot (råspont)', doorsnede: '20x95', ...PANEL, werkt: true, opmerking: 'messing en groef' },
      bevestig: (um) => { for (const xs of xSp) b.schroef({ pos: Q(um, xs + 22.5, 20), dir: nD.map((v) => -v), door: 20, ontvang: hS, inslag: 40, type: 'trallskruv', label: 'råspont–spar' }); } });
    dakbedekking(b, Q, { soort: 'shingles', s0: -30, s1: Lsl + 10, x0: xD0 - 10, x1: xD1 + 10, h: 20, n: nD });
    druiprand(b, Q, { s0: 0, s1: Lsl, x0: xD0 - 10, x1: xD1 + 10, hTop: 25, flap: 50, randen: ['eind', 'links', 'rechts'], dir: d });
    // boeiboord op de sparkoppen
    const zb = zU(yE), yb = s * yE;
    b.blok({ naam: 'Boeiboord', doorsnede: '22x145', ...PANEL, min: [-X, s < 0 ? yb - 22 : yb, zb], max: [X, s < 0 ? yb : yb + 22, zb + 145], opmerking: 'op de loodrechte sparkoppen, tussen de windveren' });
    for (const xs of xSp) for (const dz of [-30, 30]) b.schroef({ pos: [xs + 22.5, s * (yE + 22), zb + 72.5 + dz], dir: [0, -s, 0], door: 22, ontvang: hS, inslag: 50, type: 'trallskruv', label: 'boeiboord–spar' });
  }
  const m2dak = (2 * Lsl * (xD1 - xD0)) / 1e6;
  dakArtikelen(b, 'shingles', m2dak);
  // windveren op de zijgevels, onder de råspont-overstek
  //  onder de dakrand: windveer over de topgevel; in het overstek een opvulregel tussen windveer en eindspar
  for (const sx of [-1, 1]) for (const s of [-1, 1]) {
    const yA = s * (yE + 22), zt = (y) => zR(y);
    windveer(b, { x: sx < 0 ? -X - 22 : X, y0: 0, y1: yA, zTop: zt, h: 145 / ca, doorsnede: '22x145', extra: PANEL, lengte: (yE + 22) / ca, hoekA: 90 - p.dakhelling, hoekB: 90 - p.dakhelling, opmerking: 'op de nok in verstek met de andere windveer; onderkant loodrecht gelijk met het boeiboord' });
    const xf = sx < 0 ? -X : X - 22, F = (y, z) => [xf, y, z], yf0 = s * (Y - tP), yf1 = s * yE;
    b.deel({ naam: 'Opvulregel windveer', doorsnede: '22x95', ...PANEL, poly: [F(yf0, zt(yf0) - 95 / ca), F(yf1, zt(yf1) - 95 / ca), F(yf1, zt(yf1)), F(yf0, zt(yf0))], n: [1, 0, 0], as: norm([0, s * ca, -sa]), lengte: (yE - Y + tP) / ca, opmerking: 'in het dakoverstek tegen de eindspar, even dik als de gevelbekleding' });
    for (const f of [0.25, 0.75]) { const y = yf0 + f * (yf1 - yf0); b.schroef({ pos: [sx * X, y, zt(y) - 47 / ca], dir: [-sx, 0, 0], door: 22, ontvang: 45, inslag: 30, type: 'trallskruv', label: 'opvulregel–eindspar' }); }
    const yS = []; for (let y = 300; y < yE - 60; y += 500) yS.push(y);
    for (const y of yS) b.schroef({ pos: [sx * (X + 22), s * y, zt(s * y) - 50 / ca], dir: [-sx, 0, 0], door: 22 + 22, ontvang: 45, inslag: 30, type: 'trallskruv', label: 'windveer–eindspar (door gevel/opvulregel)' });
  }
}

/**
 * Gevelbekleding van één gevel: liggende ytterpanel 22 × 95, onderbroken bij de openingen; de topgevel loopt door tot
 * onder de råspont. Elke plank wordt geschroefd in het hout dat er echt achter zit.
 */
function bekleed(c, A, u0, u1, open, gevel = null) {
  const { b, ta, tP, yw, zV, zTop, hS, ca, zU, zNok, zB0, Y, PANEL } = c;
  const zC0 = zB0 + 20, zCtop = zU(Y) - 1;                     // gevel voor/achter: tot onder de sparren
  const zMax = gevel ? zNok : zCtop;
  for (const q of verdeling(zC0, zMax, 95, 0, 'vol')) {
    const za = q.a0, zb = q.a1;
    // breedte van de rij (zijgevel: tot onder de sparren)
    let rij = [[u0, za], [u1, za], [u1, zb], [u0, zb]];
    if (gevel) { rij = knip(rij, [ta, 1], zTop + yw * ta + hS / ca); rij = knip(rij, [-ta, 1], zTop + yw * ta + hS / ca); }   // topgevel: tot onder de råspont
    if (rij.length < 3) continue;
    const ru0 = Math.min(...rij.map((r) => r[0])), ru1 = Math.max(...rij.map((r) => r[0]));
    if (ru1 - ru0 < 60) continue;
    // onderbreken bij openingen
    let stukken = [[ru0, ru1]];
    for (const o of open) {
      const oz0 = zV + o.z0, oz1 = zV + o.z1;
      if (zb <= oz0 || za >= oz1) continue;
      stukken = stukken.flatMap(([s0, s1]) => (s1 <= o.u0 || s0 >= o.u1 ? [[s0, s1]] : [[s0, o.u0], [o.u1, s1]].filter(([c0, c1]) => c1 - c0 > 40)));
    }
    for (const [s0, s1] of stukken) {
      const poly = knip(knip(rij, [-1, 0], -s0), [1, 0], s1);
      if (poly.length < 3 || Math.max(...poly.map((q2) => q2[1])) - Math.min(...poly.map((q2) => q2[1])) < 40) continue;   // snippers in de nok: de windveer dekt daar af
      A.deel('Gevelplank', '22x95', poly.map(([u, z]) => [u, -tP, z]), [0, 1, 0], [1, 0, 0], { ...PANEL, rip: q.rip, ripSneden: q.rip ? 1 : 0, werkt: true, lengte: s1 - s0, opmerking: 'liggende ytterpanel, messing boven' });
      const zs = poly.map((q2) => q2[1]), zc = (Math.min(...zs) + Math.max(...zs)) / 2;   // hart van dit stuk (schuine topgevel!)
      // schroeven in wat er achter de plank zit: één per stijl/regel, om de ± 400 in een liggende balk
      // zoekhoogte: het hart van de plank, of iets erboven/eronder als dat precies op een naad tussen twee regels valt
      const zoek = (zz) => {
        let run = null; const runs = [];
        for (let u = s0 + 15; u <= s1 - 15; u += 5) {
          const strook = knip(knip(poly, [1, 0], u + 12), [-1, 0], -(u - 12));
          const inPlank = strook.some(([, z]) => z >= zz + 12) && strook.some(([, z]) => z <= zz - 12);
          const d = inPlank ? onderdeelOp(b, A.p(u, 12, zz), [], /^(?!Dakbeschot|Windveer|Opvulregel)/) : null;
          if (d && run && run.d === d) run.u1 = u; else { if (run) runs.push(run); run = d ? { d, u0: u, u1: u } : null; }
        }
        if (run) runs.push(run);
        return runs.filter((r) => r.u1 - r.u0 >= 20);
      };
      let zz = zc, runs = [];
      for (const dz of [0, 10, -10, 18, -18]) { runs = zoek(zc + dz); zz = zc + dz; if (runs.length) break; }
      for (const r of runs) {
        const n = Math.max(1, Math.round((r.u1 - r.u0) / 400));
        for (let i = 0; i < n; i++) A.schroef([r.u0 + ((i + 0.5) * (r.u1 - r.u0)) / n, -tP, zz], [0, 1, 0], { door: tP, ontvang: 40, inslag: 30, type: 'trallskruv', label: 'gevelplank–regel (verzonken)' });
      }
    }
  }
}

/** Gevelbekleding op alle vier de gevels en hoekplanken op de hoeken. */
function gevelbekleding(c) {
  const { b, X, Y, tP, ws, zV, zTop, ts, zU, zB0, voor, zij, gevelLeden, Avoor, Aachter, Alinks, Arechts, PANEL } = c;
  bekleed(c, Avoor, -X + tP, X - tP, voor);
  bekleed(c, Aachter, -X + tP, X - tP, []);
  bekleed(c, Alinks, -Y + tP, Y - tP, zij(-1), gevelLeden.links);
  bekleed(c, Arechts, -Y + tP, Y - tP, zij(1), gevelLeden.rechts);
  // hoekplanken (knutbrädor) 22 × 95 en 22 × 120 tegen elkaar: dekken de kopse kanten van de bekleding
  const zC0 = zB0 + 20;
  const zHk = zU(Y + 22) - 2;                                  // hoekplanken: tot onder sparren en windveer
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    const xv = sx * X, yv2 = sy * Y;
    b.blok({ naam: 'Hoekplank voor', doorsnede: '22x95', ...PANEL, min: [sx < 0 ? xv : xv - 95, sy < 0 ? yv2 - 22 : yv2, zC0], max: [sx < 0 ? xv + 95 : xv, sy < 0 ? yv2 : yv2 + 22, zHk] });
    b.blok({ naam: 'Hoekplank zij', doorsnede: '22x120', ...PANEL, min: [sx < 0 ? xv - 22 : xv, sy < 0 ? yv2 - 22 : yv2 - 98, zC0], max: [sx < 0 ? xv : xv + 22, sy < 0 ? yv2 + 98 : yv2 + 22, zHk] });
    for (const z of [zV + ts + 150, (zV + zHk) / 2, zTop - ts - 150]) {   // in de hoekstijl (tussen onder- en bovenregel)
      b.schroef({ paar: true, pos: [sx * (X - 47.5), sy * (Y + 22), z], dir: [0, -sy, 0], door: 22 + 22, ontvang: ws, inslag: 35, type: 'trallskruv', label: 'hoekplank–hoekstijl' });
      b.schroef({ paar: true, pos: [sx * (X + 22), sy * (Y - 60), z], dir: [-sx, 0, 0], door: 22 + 22, ontvang: ws, inslag: 35, type: 'trallskruv', label: 'hoekplank–hoekstijl' });
    }
  }
}

/** Deur en ramen uit kozijn.js, via de bouwsteen verplaatst. */
function kozijnen(c) {
  const { p, b, X, Y, zV, dH, borst, xd, ramenVoor, zij } = c;
  const pDeur = { modulB: p.deurB, modulH: String(dH / 100), muur: '120', deurtype: p.deurtype, glasDeur: 'geen', draairichting: p.draairichting, droppbleck: false, afwerking: p.afwerking };
  bouwDeur(pDeur, verplaatst(b, { o: [xd, -Y + 60, zV] }), { buiten: true, los: false });
  const pRaam = (vlak) => ({ modulB: p.raamB, modulH: p.raamH, borstwering: borst, muur: '120', type: p.raamType, vakken: 'auto', glas: p.glas, droppbleck: vlak !== 'voor', afwerking: p.afwerking });
  for (const xr of ramenVoor) bouwRaam(pRaam('voor'), verplaatst(b, { o: [xr, -Y + 60, zV] }), { los: false });
  if (zij(-1).length) bouwRaam(pRaam('zij'), verplaatst(b, { o: [-X + 60, 0, zV], rot: 270 }), { los: false });
  if (zij(1).length) bouwRaam(pRaam('zij'), verplaatst(b, { o: [X - 60, 0, zV], rot: 90 }), { los: false });
}

/**
 * Windverband: gekruiste stalen strips op de binnenkant van de wanden zonder opening (achter en de zijgevels). De
 * gevelplanken met één schroef per stijl en de stijlen zelf houden de wind niet tegen.
 */
function windverband(c) {
  const { p, b, L, D, X, tP, ws, yw, zV, zTop, zNok, zij } = c;
  const nl = (v) => v.toFixed(1).replace('.', ','), qp = WIND_QP[p.wind] ?? 0.55, KAP = 8;   // KAP: kN trek per strip 40 × 2
  const z0 = zV + 25, z1 = zTop - 25, h = (z1 - z0) / 1000;
  const F = (breed) => (GAMMA.q * qp * CP.wall * (breed / 1000) * ((zTop - zV) / 2 + (zNok - zTop))) / 1000;   // kN aan de bovenkant van de wanden
  let m = 0, n = 0;
  const kruis = (naam, a, e, nrm, Fw) => {
    const br = Math.hypot(e[0] - a[0], e[1] - a[1]) / 1000, Ls = Math.hypot(br, h) * 1000, kap = (KAP * br) / Math.hypot(br, h);
    for (const [p0, p1] of [[a, e], [e, a]]) {
      const d = norm([p1[0] - p0[0], p1[1] - p0[1], z1 - z0]);
      b.beslag({ id: 'windverband', aantal: 0, pos: [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, (z0 + z1) / 2], n: nrm, as: d, maat: [Ls, 40, 2], label: 'windverbandstrip', toelichting: 'kruislings over stijlen en regels, strak gespannen en genageld met kamnagels' });
      m += Ls / 1000; n += 1;
    }
    if (Fw > kap) b.melding('let op', sjabloon('Windverband: {naam} moet {F} kN opnemen, de gekruiste strips houden {kap} kN. Zet er een plaat multiplex of OSB van 12 mm op, rondom om de 100 mm genageld.', { naam, F: nl(Fw), kap: nl(kap) }), 'wind.racking');
  };
  const yb = yw - ws, xb = X - tP - ws;
  kruis('de achterwand', [-xb + 20, yb], [xb - 20, yb], [0, -1, 0], F(D));
  const dicht = [-1, 1].filter((s) => !zij(s).length);
  for (const s of dicht) kruis('elke zijgevel', [s * xb, -yb + 20], [s * xb, yb - 20], [-s, 0, 0], F(L) / 2);
  if (dicht.length < 2) b.melding('let op', sjabloon('Windverband: een zijgevel met een raam heeft geen plek voor gekruiste strips en moet {F} kN wind opnemen. Zet naast het raam aan beide kanten een plaat multiplex of OSB van 12 mm over de volle wandhoogte, rondom om de 100 mm genageld.', { F: nl(F(L) / 2) }), 'wind.racking');
  b.artikel('windverband', Math.ceil(m / 10), `${n} strips, ${nl(m)} m: kruislings op de binnenkant van de dichte wanden`);
  b.artikel('kamnagel', 1, '± 10 kamnagels per stripeind');
  b.infoRegel('Windverband', `gekruiste strips 40 × 2 op de achterwand en ${dicht.length === 2 ? 'beide zijgevels' : dicht.length ? 'één zijgevel' : 'geen zijgevel'}; wind ${nl(F(L) / 2)} kN per zijgevel, ${nl(F(D))} kN in de lengte`);
}

/** Sterkte, vergunning, info, maten en bouwstappen. */
function sterkteEnInfo(c) {
  const { p, b, L, D, X, Y, ca, ov, tP, ts, spV, hV, zTop, hS, zNok, dB, dH, ramenVoor, zijRamen, qSpar, trek, nBout } = c;
  const nl = (v, n = 1) => v.toFixed(n).replace('.', ',');
  const qDak = snowShape(p.dakhelling) * +p.sneeuw + G_DAK / ca;   // sneeuw + dak op het grondvlak (kN/m²)
  b.buiging({ naam: 'Spar (dak + sneeuw)', L: Y / ca, t: hS, w: ts, n: 1, P: (0.625 * qSpar * ca * Y) / GAMMA.q, grade: 'C24', duration: 'medium', serviceClass: 2, consequence: 'high' });
  b.buiging({ naam: 'Vloerbalk (2 kN/m² + vloer)', L: spV, t: hV, w: ts, n: 1, P: 0.625 * 2.4e-3 * 600 * spV, grade: 'C24', duration: 'medium', serviceClass: 2, consequence: 'high' });
  const bO = Math.max(dB, ramenVoor.length ? +p.raamB * 100 : 0);
  b.buiging({ naam: 'Overligger deur en ramen (dak + sneeuw)', L: bO + 2 * ts, t: c.hOv(bO), w: 2 * ts, n: 1, P: 0.625 * qDak * 1e-3 * (Y + ov) * (bO + 2 * ts), grade: 'C24', duration: 'medium', serviceClass: 2, consequence: 'high' });
  const m2 = (L * D) / 1e6;
  meldVergunning(b, { m2, ridge: zNok });
  if (trek > c.houdt) b.melding('fout', sjabloon('Spatkracht: de sneeuw duwt de sparren met {trek} kN uit elkaar, {n} slotbouten M10 per eind van de bindbalk houden {houdt} kN. Kies een steiler dak of een minder diep huis.', { trek: nl(trek), n: nBout, houdt: nl(c.houdt) }), 'sterkte.breuk');
  // fundering: dak, vloer (2 + 0,4 kN/m²) en wanden (0,35 kN/m²) op de poeren (alle lasten karakteristiek)
  const nPoer = 2 * c.nP, last = (qDak * (L * (D + 2 * ov))) / 1e6 + 2.4 * m2 + (0.35 * 2 * (L + D) * p.wandhoogte) / 1e6, N = last / nPoer, voet = footingSide(N);
  b.infoRegel('Poeren', `${nPoer} stuks, ± ${nl(N)} kN per poer: voetplaat minstens ${voet} × ${voet} mm (draagkracht grond ${GROUND} kN/m²)`);
  windverband(c);
  b.infoRegel('Buitenmaat', `${L} × ${D} mm (${m2.toFixed(1).replace('.', ',')} m²), nok op ${Math.round(zNok)} mm`);
  b.infoRegel('Wanden', `regelwerk 45 × 95 h.o.h. 600, wandhoogte ${p.wandhoogte} mm, liggende ytterpanel 22 × 95`);
  b.infoRegel('Dak', `zadeldak ${p.dakhelling}°, sparren 45 × ${hS} om de ± 600 met bindbalk, overstek ${ov} mm, shingles`);
  b.infoRegel('Deur en ramen', `deur M${p.deurB} × ${dH / 100}${ramenVoor.length ? `, ${ramenVoor.length} raam/ramen voor` : ''}${zijRamen.length ? `, zijramen: ${p.ramenZij}` : ''} (M${p.raamB} × ${p.raamH})`);
  b.maat('voor', [-X, 0, 0], [X, 0, 0], 'h', 'onder', 0);
  b.maat('voor', [-X, 0, 0], [-X, 0, zNok], 'v', 'links', 0);
  b.maat('zij', [0, -Y, 0], [0, Y, 0], 'h', 'onder', 0);
  b.maat('zij', [0, -Y, 0], [0, -Y, zTop], 'v', 'links', 0);
  b.stap('Poeren: graaf de gaten vorstvrij uit, leg onder elke poer een voetplaat (maat bij de info), zet de plintkokers waterpas op hoogte (diagonalen gelijk) en stort ze vol. Leg de randbalken erop en zet ze vast met hoekijzers en expanderbouten.');
  b.stap('Balklaag: vloerbalken h.o.h. ≤ 600 tussen de randbalken (2 constructieschroeven per eind), controleer haaksheid; schroef de vloerplanken erop.');
  b.stap('Wanden plat op de vloer maken: onderregel, stijlen, bovenregel; rond deur en ramen hoofd- en kreupelstijlen met een dubbele overligger. Wanden overeind zetten, te lood en aan elkaar schroeven. Spijker de windverbandstrips kruislings en strak op de binnenkant van de dichte wanden; schoor tijdelijk tot het dak dicht is.');
  b.stap('Spanten op de grond maken (twee sparren + bindbalk, slotbouten, spikplåt op de nok), om de 600 op de bovenregels zetten en vastschroeven. Gevelregels onder de eindspanten.');
  b.stap('Råspont op de sparren, onderlaag erover (van onder naar boven, 10 cm overlap), druiprand langs de randen, shingles en nokstroken. Boeiboord en windveren.');
  b.stap('Gevel: liggende ytterpanel van onder naar boven (messing boven), één verzonken schroef per regel; hoekplanken op de hoeken.');
  b.stap('Kozijnen: deur en ramen in de openingen stellen met kilparen, karmskruv, drevremsa en foder (zie de losse deur/raam-ontwerpen). Alles schilderen of oliën.');
}

export default tuinhuis;
