// Bouwsteen: keukenkast (corpus uit plaat met opdekfronten), zoals een keukenmaker hem bouwt – thuis te maken.
// Pocket holes zijn hier toegestaan (CLAUDE.md, keuken-les): alleen in de verborgen kant van het corpus.
//  - corpus: zijwanden over de volle hoogte, bodem (en bij boven-/hoge kasten een bovenblad) ertussen; onderkasten
//    bovenin een voor- en achterbinder (het werkblad komt erop). Verbinding: pocket holes + lijm (Kreg-mal, 15°,
//    schroeven 32 mm) in de onzichtbare kant – onderkant bodem, bovenkant binders en bovenblad – of deuvels Ø8 × 35
//    + lijm (zoals een keukenfabriek). De onderkant van een bovenkast is zichtbaar: daar altijd deuvels;
//  - achterwand MDF 6 mm in een groef, 16 mm voor de muur (ruimte voor leidingen), verlijmd: maakt de kast haaks;
//  - legplanken los op planksteuntjes Ø5 in een 32-mm gatenrij; boven 800 mm breed een vaste tussenwand;
//  - fronten opdek (de kast is erachter niet te zien), 3 mm naden: vlak MDF 19 gelakt, of een kaderfront (shaker):
//    stijlen en regels MDF 19 met deuvels verlijmd, een paneel MDF 6 in een groef;
//  - deuren aan potscharnieren Ø35 met demping (Blum CLIP top BLUMOTION), 2 … 5 per deur naar de hoogte;
//  - lades: Blum LEGRABOX (metalen zijkanten, volledig uittrekbaar, zachtsluitend) met bodem en achterwand MDF 16;
//  - onderkasten op stelpoten met een plint op plintclips; bovenkasten aan verdekte kastophangers op een muurrail.
//  - inbouwapparaten: een open nis (oven) of een koelkastfront op de deur van de inbouwkoelkast (sleepdeur), met
//    vaste planken boven en onder de nis en de achterwand open achter het apparaat (ventilatie);
//  - klep (bovenkast): Blum AVENTOS HK top met 2 CLIP top scharnieren op het bovenblad;
//  - hoekkast: één deur naast een blindfront, waar de kast in het andere been tegenaan komt.
// Assen: x langs de breedte (midden 0), y in de diepte (−: voorkant corpus, +: muur), z omhoog.

/** Standaardmaten (EN 1116 / gangbaar in Zweden en Nederland). */
export const KEUKEN = {
  breedtes: [300, 400, 450, 500, 600, 800, 900, 1000, 1200],
  onderHoogtes: [720, 780], bovenHoogtes: [360, 600, 720, 900], hogeHoogtes: [1950, 2100, 2250],
  onderDiep: 560, bovenDiep: 330, naad: 3, tF: 19,
};

/** Corpusplaat: MDF 19 (gelakt) of berkenmultiplex 18 (zichtbare kanten, gelakt of geolied). */
export const CORPUS = {
  mdf19: { label: 'MDF 19 mm (gelakt, zoals een keukenmaker)', soort: 'mdf', t: 19 },
  berk18: { label: 'Berkenmultiplex 18 mm (sterk, mooie kanten)', soort: 'berkplywood', t: 18 },
};

/** @type {[string, number, number][]} */
const LADE = [  // Legrabox-zijhoogtes: [id, zijhoogte, minimale fronthoogte]
  ['legrabox_m', 90.5, 120], ['legrabox_k', 128.5, 170], ['legrabox_c', 177, 230], ['legrabox_f', 241, 300],
];

/** Nishoogtes van inbouwkoelkasten (EN/fabrikanten) per hoogte van de hoge kast. */
export const KOELNIS = { 1950: 1580, 2100: 1780, 2250: 1940 };

/** Scharnieren per deur naar de hoogte (Blum): ≤ 900: 2, ≤ 1600: 3, ≤ 2000: 4, hoger: 5. */
export const aantalScharnieren = (h) => (h <= 900 ? 2 : h <= 1600 ? 3 : h <= 2000 ? 4 : 5);

/**
 * Keukenkast. o: { soort: 'onder' | 'boven' | 'hoog', B, H (corpus), D (corpus), z0 (onderkant corpus), corpus (CORPUS-sleutel),
 * front: 'vlak' | 'kader', fronten: [{ soort: 'deur' | 'lade' | 'nis' | 'klep', h, vast?, apparaat?: 'koelkast' }] van
 * onder naar boven (h: relatieve fronthoogte, of in mm met vast: true), scharnier: 'links' | 'rechts' (enkele deur),
 * legplanken: aantal per deurvak, verbinding: 'pocket' | 'deuvel', deur: { x0, x1, kant } (één deur op een deel van
 * de breedte, hoekkast), blind: { x0, x1 } (blindfront) }.
 * Geeft { xs (binnenkant zijwanden), t, fronten (met z0, z1) }.
 */
export function keukenkast(b, o) {
  const { soort, B, H, D, z0 = 0, front = 'kader', fronten, scharnier = 'links', legplanken = 1, verbinding = 'pocket', deur: deurX, blind } = o;
  const pl = CORPUS[o.corpus ?? 'mdf19'], t = pl.t, X = B / 2, yv = -D / 2, ya = D / 2, N = KEUKEN.naad, tF = KEUKEN.tF;
  const z1 = z0 + H, xi = X - t;                           // binnenkant zijwanden: ±xi
  const yA = ya - 16, tA = 6;                              // achterwand: 16 mm voor de muur
  const plaat = (naam, min, max, extra = {}) => b.plaat({ naam, soort: pl.soort, dikte: t, min, max, ...extra });
  let nDeuvel = 0;
  // deuvels Ø8 × 35 (12 in het vlak, 23 in de kopse kant) langs een naad, om de ± 150, min. 2
  const deuvels = (van, tot, dir, label) => {
    const L = Math.hypot(...tot.map((v, i) => v - van[i])), n = Math.max(2, Math.round(L / 150) + 1);
    for (let i = 0; i < n; i++) {
      const f = (i + 0.5) / n, p = van.map((v, k) => v + f * (tot[k] - v));
      b.gat({ pos: p.map((v, k) => v - dir[k] * 12), dir, d: 8, L: 35, label: `deuvel Ø8 × 35 + lijm (${label})` });
    }
    b.lijmLijn(van, tot); b.lijmen(1); nDeuvel += n;
  };
  // pocket holes (15°) in de verborgen kant 'kant' van het aangezette deel; dir wijst van het ontvangende deel in het
  // aangezette deel (zoals bij deuvels). Schroef 32 mm: ± 20 in het aangezette deel, 12 in het ontvangende.
  const tan = Math.tan(Math.PI / 12);
  let nPocket = 0;
  const pockets = (van, tot, dir, label, kant, tOnt = t) => {
    const L = Math.hypot(...tot.map((v, i) => v - van[i])), n = Math.max(2, Math.round(L / 200) + 1);
    const d0 = dir.map((v, k) => -v - kant[k] * tan), ld = Math.hypot(...d0), d = d0.map((v) => v / ld);
    for (let i = 0; i < n; i++) {
      const f = (i + 0.5) / n, p = van.map((v, k) => v + f * (tot[k] - v));
      b.schroef({ pos: p.map((v, k) => v + dir[k] * 19 + kant[k] * 19 * tan), dir: d, door: 19 / Math.cos(Math.PI / 12), ontvang: tOnt, inslag: Math.min(12, tOnt - 6), type: 'snedskruv', label: `pocket hole + lijm (${label})` });
    }
    b.lijmLijn(van, tot); b.lijmen(1); nPocket += n;
  };
  const pocket = verbinding === 'pocket';
  const verbind = (van, tot, dir, label, kant, tOnt) => (pocket && kant ? pockets(van, tot, dir, label, kant, tOnt) : deuvels(van, tot, dir, label));
  const ONDER = [0, 0, -1], BOVEN = [0, 0, 1];

  const k = { B, BOVEN, D, N, ONDER, X, blind, deurX, deuvels, front, fronten, legplanken, pl, plaat, pocket, scharnier, soort, t, tA, tF, verbind, xi, yA, ya, yv, z0, z1 };
  Object.assign(k, corpus(b, o, k));
  Object.assign(k, fronthoogtes(b, o, k));
  Object.assign(k, frontenMaken(b, o, k));
  const { legplankTeller, nScharnier, uit, zIn0, zIn1 } = k;
  if (nDeuvel) b.artikel('houtdeuvel', nDeuvel, 'deuvels Ø8 × 35 (geribbeld) met houtlijm: corpus');
  if (nPocket) b.melding('info', `Pocket holes: ${nPocket} gaten met een pocket-hole-mal (Kreg, ingesteld op 19 mm) in de verborgen kant – onderkant bodem, bovenkant binders/bovenblad – met lijm in de naad.`);
  return { t, xi, zIn0, zIn1, fronten: uit, nScharnier, legplanken: legplankTeller };
}

/** Front: vlak MDF 19, of een kader (stijlen + regels MDF 19, gedeuveld) met een paneel MDF 6 in een groef. */
export function frontPaneel(b, { x0, x1, z0, z1, y0, front, regel = 70, lade = false, extra = {} }) {
  const tF = KEUKEN.tF, W = x1 - x0, H = z1 - z0, st = Math.min(70, W / 4);
  const kader = front === 'kader' && H - 2 * regel >= 40 && W - 2 * st >= 60;
  if (!kader) {
    b.plaat({ naam: lade ? 'Ladefront' : 'Deur', soort: 'mdf', dikte: tF, min: [x0, y0, z0], max: [x1, y0 + tF, z1], zicht: 'voor', ...extra, opmerking: front === 'kader' ? 'vlak (te laag voor een kader), randen R2, gelakt' : 'randen R2, gelakt' });
    return { kader: false, regel };
  }
  const naam = lade ? 'Ladefront' : 'Deur';
  for (const [xa, xb] of [[x0, x0 + st], [x1 - st, x1]]) b.plaat({ naam: `${naam} stijl`, soort: 'mdf', dikte: tF, min: [xa, y0, z0], max: [xb, y0 + tF, z1], zicht: 'voor', ...extra, opmerking: 'groef 6 × 10 aan de binnenkant, binnenrand profiel (kwartrond R6)' });
  for (const [za, zb] of [[z0, z0 + regel], [z1 - regel, z1]]) {
    b.plaat({ naam: `${naam} regel`, soort: 'mdf', dikte: tF, min: [x0 + st, y0, za], max: [x1 - st, y0 + tF, zb], zicht: 'voor', opmerking: 'groef 6 × 10, met 2 deuvels per eind in de stijlen' });
    for (const s of [-1, 1]) {
      const xs = s < 0 ? x0 + st : x1 - st;
      for (const dz of [regel * 0.3, regel * 0.7]) b.gat({ pos: [xs + s * 12, y0 + tF / 2, za + dz], dir: [-s, 0, 0], d: 8, L: 35, label: 'deuvel Ø8 × 35 + lijm (stijl–regel)' });
      b.lijmLijn([xs, y0 + tF / 2, za + 3], [xs, y0 + tF / 2, zb - 3]);
    }
  }
  b.lijmen(4);
  // paneel: 6 mm, 6,5 mm terug van de voorkant (verdiept), in de groef verlijmd
  b.plaat({ naam: `${naam} paneel`, soort: 'mdf', dikte: 6, min: [x0 + st, y0 + 6.5, z0 + regel], max: [x1 - st, y0 + 12.5, z1 - regel], zicht: 'voor', opmerking: 'in de groef van stijlen en regels (+ 2 × 10 mm), verlijmd' });
  b.lijmLijn([x0 + st, y0 + 9.5, z0 + regel + 5], [x0 + st, y0 + 9.5, z1 - regel - 5]);
  b.artikel('houtdeuvel', 8, 'deuvels Ø8 × 35 in het kaderfront');
  return { kader: true, regel };
}

/** Stelpoten onder de bodem (4, bij > 600 breed 6) en (plint: true) een plint op plintclips, 60 mm achter de fronten. */
export function stelpotenEnPlint(b, { B, D, hP, plint = true, rooster = false }) {
  const X = B / 2, yv = -D / 2, ya = D / 2;
  const xs = B > 600 ? [-X + 50, 0, X - 50] : [-X + 50, X - 50];
  const yPlint = yv - KEUKEN.tF + 60;                     // voorkant plint
  for (const x of xs) for (const y of [yPlint + 16 + 40, ya - 60]) b.beslag({ id: 'stelpoot', pos: [x, y, hP], n: [0, 0, -1], as: [1, 0, 0], maat: [50, 50, hP], kleur: '#2f2f2f', label: 'stelpoot', toelichting: `in hoogte verstelbaar (${hP} mm), onder de bodem geschroefd` });
  if (plint) plintStuk(b, { x0: -X, x1: X, y0: yPlint, hP, clips: xs, rooster });
  return { xs, yPlint };
}

/** Plint MDF 16 (voor, of as: 'y' langs de zijkant: zijplint) op plintclips aan de stelpoten. */
export function plintStuk(b, { x0, x1, y0, hP, clips, rooster = false, naam = 'Plint', as = 'x' }) {
  b.begin(naam, `MDF 16 gelakt, op plintclips aan de stelpoten${as === 'x' ? ', 60 mm achter de fronten' : ''}`);
  const min = as === 'x' ? [x0, y0, 2] : [y0, x0, 2], max = as === 'x' ? [x1, y0 + 16, hP] : [y0 + 16, x1, hP];
  b.plaat({ naam, soort: 'mdf', dikte: 16, min, max, zicht: as === 'x' ? 'voor' : undefined, opmerking: as === 'x' ? 'onderkant 2 mm boven de vloer (plintrubber eronder)' : 'zijplint: loopt om de hoek tot tegen de muur, in verstek met de voorplint' });
  for (const c of clips) b.gat({ pos: as === 'x' ? [c, y0 + 16 + 0.5, hP / 2] : [y0 + 16 + 0.5, c, hP / 2], dir: as === 'x' ? [0, -1, 0] : [-1, 0, 0], d: 5, L: 8, label: 'plintclip (klikt op de stelpoot)' });
  if (rooster) b.beslag({ id: 'plintrooster', pos: [(x0 + x1) / 2, y0 + 2.5, hP / 2], n: [0, -1, 0], as: [1, 0, 0], maat: [Math.min(500, x1 - x0 - 100), Math.min(80, hP - 20), 5], kleur: '#b8bcc0', label: 'ventilatierooster', toelichting: 'uitsparing in de plint, luchttoevoer voor het apparaat' });
  b.eind();
}

/** Bovenkast: twee verdekte kastophangers bovenin achter (op de zijwanden) en een ophangrail op de muur. */
export function kastophangers(b, { B, D, z1, t }) {
  const xi = B / 2 - t, ya = D / 2;
  for (const s of [-1, 1]) b.beslag({ id: 'kastophanger', pos: [s * xi, ya - 16 - 6 - 40, z1 - t - 60], n: [-s, 0, 0], as: [0, 1, 0], maat: [60, 70, 15], label: 'kastophanger', toelichting: 'verdekt in de hoek achter, haakt in de rail op de muur; hoogte en diepte verstelbaar' });
  b.artikel('ophangrail', Math.ceil(B / 2000), 'ophangrail op de muur, met pluggen om de 300 mm in de muur');
}

/** Corpus: zijwanden, bodem, binders, legplanken. */
function corpus(b, o, k) {
  const { BOVEN, ONDER, X, pl, plaat, pocket, soort, t, verbind, xi, ya, yv, z0, z1 } = k;
  b.begin(soort === 'boven' ? 'Corpus bovenkast' : soort === 'hoog' ? 'Corpus hoge kast' : 'Corpus onderkast', `${pl.label.replace(/ \(.*/, '')}: zijwanden, bodem${soort === 'onder' ? ', voor- en achterbinder' : ', bovenblad'}, achterwand in een groef; ${pocket ? 'pocket holes' : 'deuvels'} + lijm`);
  for (const s of [-1, 1]) plaat('Zijwand', [s < 0 ? -X : xi, yv, z0], [s < 0 ? -xi : X, ya, z1], { opmerking: `groef 6 × 8 voor de achterwand, 16 mm uit de achterkant; gatenrij Ø5 (32-systeem) voor de planksteuntjes${soort === 'onder' ? '' : ''}` });
  plaat('Bodem', [-xi, yv, z0], [xi, ya, z0 + t], { zicht: 'boven' });
  for (const s of [-1, 1]) verbind([s * xi, yv + 30, z0 + t / 2], [s * xi, ya - 30, z0 + t / 2], [-s, 0, 0], 'zijwand–bodem', soort === 'boven' ? null : ONDER);
  let zTop;                                               // onderkant bovenblad of binders
  if (soort === 'onder') {
    zTop = z1 - t;
    plaat('Voorbinder', [-xi, yv, zTop], [xi, yv + 100, z1], { opmerking: 'plat, het werkblad wordt er van onderaf aan geschroefd' });
    plaat('Achterbinder', [-xi, ya - 100, zTop], [xi, ya, z1]);
    for (const s of [-1, 1]) for (const [y0, y1] of [[yv, yv + 100], [ya - 100, ya]]) verbind([s * xi, y0 + 25, zTop + t / 2], [s * xi, y1 - 25, zTop + t / 2], [-s, 0, 0], 'zijwand–binder', BOVEN);
  } else {
    zTop = z1 - t;
    plaat('Bovenblad', [-xi, yv, zTop], [xi, ya, z1]);
    for (const s of [-1, 1]) verbind([s * xi, yv + 30, zTop + t / 2], [s * xi, ya - 30, zTop + t / 2], [-s, 0, 0], 'zijwand–bovenblad', BOVEN);
  }
  return { zTop };
}

/** Fronthoogtes, vaste planken bij een apparaatnis, achterwand en tussenwand. */
function fronthoogtes(b, o, k) {
  const { B, N, ONDER, deurX, fronten, pl, soort, t, tA, verbind, xi, yA, yv, z0, z1, zTop } = k;
  let zf = soort === 'onder' ? z0 : z0 + N / 2;
  const uit = [];
  const zL = (soort === 'onder' ? z1 - N : z1 - N / 2);
  const somVast = fronten.reduce((s, f) => s + (f.vast ? f.h : 0), 0), som = fronten.reduce((s, f) => s + (f.vast ? 0 : f.h), 0);
  const schaal = som ? (zL - zf - (fronten.length - 1) * N - somVast) / som : 1;
  for (const f of fronten) { const h = f.vast ? f.h : f.h * schaal; uit.push({ ...f, z0: zf, z1: zf + h }); zf += h + N; }
  const zIn0 = z0 + t, zIn1 = zTop;

  // vaste planken onder en boven een apparaatnis (open nis of koelkast): het apparaat staat op de onderste
  const vaste = [];
  for (const f of uit) {
    if (f.soort !== 'nis' && f.apparaat !== 'koelkast') continue;
    if (f.z0 - t > zIn0 + 1) vaste.push({ z0: f.z0 - t, z1: f.z0, naam: 'Vaste plank (onder het apparaat)', vent: 0 });
    if (f.z1 + t < zIn1 - 1) vaste.push({ z0: f.z1, z1: f.z1 + t, naam: 'Vaste plank (boven het apparaat)', vent: f.apparaat === 'koelkast' ? 50 : 0 });
  }
  if (vaste.length) {
    for (const v of vaste) {
      b.plaat({ naam: v.naam, soort: pl.soort, dikte: t, min: [-xi, yv, v.z0], max: [xi, yA - tA - v.vent, v.z1], opmerking: v.vent ? `${v.vent} mm korter dan de legplanken: ventilatiespleet achter (koelkast)` : 'draagt het apparaat (± 40 kg)' });
      for (const s of [-1, 1]) verbind([s * xi, yv + 30, (v.z0 + v.z1) / 2], [s * xi, yA - tA - v.vent - 30, (v.z0 + v.z1) / 2], [-s, 0, 0], 'zijwand–vaste plank', ONDER);
    }
  }
  const plankOnder = (f) => Math.max(zIn0, f.z0, ...vaste.filter((v) => v.z1 <= f.z0 + t + 1).map((v) => v.z1));
  const plankBoven = (f) => Math.min(zIn1, f.z1, ...vaste.filter((v) => v.z0 >= f.z1 - t - 1).map((v) => v.z0));

  // achterwand: in de groef, verlijmd; open achter een apparaat (ventilatie, stekker)
  const open = uit.filter((f) => f.soort === 'nis' || f.apparaat === 'koelkast').map((f) => [f.z0 - t / 2, f.z1 + t / 2]);
  let stukken = [[z0 + t, zTop]];
  for (const [a, c] of open) stukken = stukken.flatMap(([p, q]) => [[p, Math.min(q, a)], [Math.max(p, c), q]]).filter(([p, q]) => q - p > 40);
  for (const [p, q] of stukken) {
    b.plaat({ naam: 'Achterwand', soort: 'mdf', dikte: tA, min: [-xi, yA - tA, p], max: [xi, yA, q], opmerking: open.length ? 'in de groef van de zijwanden (8 diep), verlijmd; achter het apparaat open' : 'in de groef van zijwanden, bodem en bovenblad (8 diep), verlijmd: maakt de kast haaks' });
    for (const s of [-1, 1]) b.lijmLijn([s * xi, yA - tA / 2, p + 20], [s * xi, yA - tA / 2, q - 20]);
    if (p <= z0 + t + 1) b.lijmLijn([-xi + 20, yA - tA / 2, z0 + t], [xi - 20, yA - tA / 2, z0 + t]);
    b.lijmen(2);
  }
  b.eind();                                                // corpus
  // vaste tussenwand bij brede kasten met deuren (legplanken buigen anders door)
  const deurVak = fronten.some((f) => f.soort === 'deur' && !f.apparaat);
  const tussen = !deurX && deurVak && B > 800 && fronten.every((f) => f.soort === 'deur' || f === fronten[fronten.length - 1]);
  return { plankBoven, plankOnder, tussen, uit, zIn0, zIn1 };
}

/** Fronten: deuren, laden en blindfront. */
function frontenMaken(b, o, k) {
  const { B, BOVEN, D, N, ONDER, X, blind, deurX, deuvels, front, legplanken, pl, plankBoven, plankOnder, pocket, scharnier, soort, t, tA, tF, tussen, uit, verbind, xi, yA, yv, z0, zIn0, zIn1, zTop } = k;
  const yF1 = yv, yF0 = yv - tF;                           // fronten tegen de voorkant van het corpus
  const xF0 = -X + N / 2, xF1 = X - N / 2;
  let nScharnier = 0, legplankTeller = 0;
  // blindfront (hoekkast): vlak, over de volle fronthoogte, van binnenuit vast
  if (blind) {
    b.begin('Blindfront', 'vlak MDF 19 voor het blinde deel van de hoekkast; de kast in het andere been komt ertegenaan');
    b.plaat({ naam: 'Blindfront', soort: 'mdf', dikte: tF, min: [blind.x0, yF0, uit[0].z0], max: [blind.x1, yF1, uit[uit.length - 1].z1], zicht: 'voor', opmerking: 'gelakt zoals de fronten; het zichtbare deel naast de deur is de paslat' });
    const xa = Math.max(blind.x0, -xi) + 30, xb = Math.min(blind.x1, xi) - 30;
    verbind([xa, yv, z0 + t / 2], [xb, yv, z0 + t / 2], [0, 1, 0], 'bodem–blindfront', pocket ? ONDER : null, tF);
    verbind([xa, yv, zTop + t / 2], [xb, yv, zTop + t / 2], [0, 1, 0], 'binder–blindfront', pocket ? BOVEN : null, tF);
    b.eind();
  }
  const legplankenIn = (za, zb2, nL, vakken) => {
    for (let k = 1; k <= nL; k++) {
      const z = za + (k * (zb2 - za)) / (nL + 1) - t / 2;
      for (const [xa, xb] of vakken) {
        const lp = b.plaat({ naam: 'Legplank', soort: pl.soort, dikte: t, min: [xa + 1, yv + 3, z], max: [xb - 1, yA - tA - 2, z + t], zicht: 'boven', opmerking: 'los op 4 planksteuntjes Ø5; voorkant 3 mm terug' });
        lp.los = 'op planksteuntjes';
        for (const xs2 of [xa, xb]) for (const y of [yv + 50, yA - tA - 50]) {
          const sx = xs2 === xa ? 1 : -1;
          b.gat({ pos: [xs2 - sx * 0.5, y, z - 6], dir: [-sx, 0, 0], d: 5, L: 12, label: 'gatenrij Ø5 × 12 (32-systeem)' });
          b.beslag({ id: 'planksteun', pos: [xs2, y, z - 3], n: [sx, 0, 0], as: [0, 1, 0], maat: [16, 6, 6], label: 'planksteun Ø5' });
        }
        // lange legplank (> 900): voorlat 40 hoog onder de voorkant verlijmd – verstijft hem (geen verende plank)
        if (xb - xa > 900) {
          b.plaat({ naam: 'Legplank voorlat', soort: pl.soort, dikte: t, min: [xa + 1, yv + 3, z - 40], max: [xb - 1, yv + 3 + t, z], opmerking: 'onder de voorkant van de legplank verlijmd (+ 3 pocket holes of deuvels)' });
          b.lijmLijn([xa + 20, yv + 3 + t / 2, z], [xb - 20, yv + 3 + t / 2, z]); b.lijmen(1);
        }
        legplankTeller++;
      }
      const Lv = vakken[0][1] - vakken[0][0], w = D - 30;
      // met voorlat: gelijkwaardige dikte uit I = w·t³/12 + t·(t + 40)³/12
      const tEq = Lv > 900 ? Math.cbrt(t ** 3 + (t * (t + 40) ** 3) / w) : t;
      b.buiging({ naam: Lv > 900 ? 'Legplank met voorlat (borden, pannen)' : 'Legplank (borden, pannen)', L: Lv, t: tEq, w, P: 0.625 * 0.5 * Lv, E: pl.soort === 'mdf' ? 3500 : 8000, fmd: pl.soort === 'mdf' ? 8 : 20, duration: 'long' });
    }
  };
  for (const [i, f] of uit.entries()) {
    const hF = f.z1 - f.z0;
    if (f.soort === 'nis') continue;                       // open nis: het apparaat heeft een eigen front
    if (f.soort === 'deur' && f.apparaat === 'koelkast') {
      // koelkastfront: op de deur van de inbouwkoelkast (sleepdeurgeleiders), geen eigen scharnieren
      b.begin(`Koelkastfront ${Math.round(xF1 - xF0)} × ${Math.round(hF)}`, 'front op de deur van de inbouwkoelkast, met de meegeleverde sleepdeurgeleiders');
      frontPaneel(b, { x0: xF0, x1: xF1, z0: f.z0, z1: f.z1, y0: yF0, front, regel: 70, extra: { los: 'op de koelkastdeur (sleepdeurgeleiders)' } });
      for (const z of [f.z0 + hF * 0.25, f.z0 + hF * 0.75]) b.beslag({ id: 'sleepdeurbeslag', aantal: z < f.z0 + hF / 2 ? 1 : 0, pos: [xF1 - 60, yF1, z], n: [0, 1, 0], as: [0, 0, 1], maat: [200, 30, 8], label: 'sleepdeurgeleider', toelichting: 'achter op het front, glijdt in de geleider op de koelkastdeur' });
      const xg = scharnier === 'links' ? xF1 - 40 : xF0 + 40;
      b.beslag({ id: 'greepstang320', pos: [xg, yF0, f.z1 - Math.min(400, hF / 3)], n: [0, -1, 0], as: [0, 0, 1], maat: [340, 12, 30], label: 'greep 320' });
      b.eind();
      continue;
    }
    if (f.soort === 'klep') {
      const samK = b.begin(`Klep ${Math.round(xF1 - xF0)} × ${Math.round(hF)}`, 'klep omhoog open: Blum AVENTOS HK top (2 klepbeslagen) + 2 CLIP top scharnieren op het bovenblad');
      const fr = frontPaneel(b, { x0: xF0, x1: xF1, z0: f.z0, z1: f.z1, y0: yF0, front, regel: hF > 300 ? 70 : 50 });
      for (const x of [-X + 100, X - 100]) {
        b.gat({ pos: [x, yF1, f.z1 - 22.5], dir: [0, -1, 0], d: 35, L: 13, label: 'potgat Ø35 × 13 (scharnier)' });
        b.beslag({ id: 'potscharnier', blad: samK, pos: [x, yv + 37, zTop], n: [0, 0, -1], as: [0, 1, 0], draaias: [1, 0, 0], pen: [0, yF0, f.z1], maat: [50, 40, 12], label: 'scharnier CLIP top 120° (klep)', toelichting: 'montageplaat onder het bovenblad, 37 mm uit de voorkant' });
        nScharnier++;
      }
      for (const s of [-1, 1]) b.beslag({ id: 'aventos_hk', aantal: s < 0 ? 1 : 0, pos: [s * xi, yv + 70, zTop - 110], n: [-s, 0, 0], as: [0, 0, 1], maat: [180, 70, 25], kleur: '#d8d8d8', label: 'AVENTOS HK top', toelichting: 'kracht-unit op de zijwand, arm aan de klep (blijft in elke stand staan)' });
      b.beslag({ id: xF1 - xF0 > 700 ? 'greepstang320' : 'greepstang', pos: [0, yF0, fr.kader ? f.z0 + fr.regel / 2 : f.z0 + 50], n: [0, -1, 0], as: [1, 0, 0], maat: [xF1 - xF0 > 700 ? 340 : 180, 12, 30], label: 'greep (onderaan de klep)' });
      b.eind();
      legplankenIn(plankOnder(f), plankBoven(f), f.legplanken ?? 0, [[-xi, xi]]);
      continue;
    }
    if (f.soort === 'deur') {
      const twee = !deurX && B > 600;
      const bladen = deurX ? [[deurX.x0, deurX.x1, deurX.kant]] : twee ? [[xF0, -N / 2, 'links'], [N / 2, xF1, 'rechts']] : [[xF0, xF1, scharnier]];
      // vaste tussenwand achter de naad
      if (twee && tussen) {
        const zt0 = Math.max(zIn0, f.z0), zt1 = Math.min(zIn1, f.z1);
        b.plaat({ naam: 'Tussenwand', soort: pl.soort, dikte: t, min: [-t / 2, yv, zt0], max: [t / 2, yA - tA, zt1], opmerking: 'vast: houdt de legplanken kort en de kast recht' });
        deuvels([0, yv + 30, zt0], [0, yA - tA - 30, zt0], [0, 0, 1], 'bodem–tussenwand');
        if (zt1 >= zIn1 - 1) deuvels([0, yv + 30, zt1], [0, yA - tA - 30, zt1], [0, 0, -1], soort === 'onder' ? 'binder–tussenwand' : 'bovenblad–tussenwand');
      }
      for (const [xa, xb, kant] of bladen) {
        const samD = b.begin(`Deur ${Math.round(xb - xa)} × ${Math.round(hF)}`, front === 'kader' ? 'kaderfront: stijlen en regels MDF 19 met deuvels, paneel MDF 6 in een groef' : 'vlak front MDF 19, gelakt');
        frontPaneel(b, { x0: xa, x1: xb, z0: f.z0, z1: f.z1, y0: yF0, front, regel: hF > 300 ? 70 : 50 });
        // potscharnieren: kom Ø35 in de deur (22,5 uit de kant), montageplaat op de zijwand (37 uit de voorkant)
        const links = kant === 'links', xs = links ? -xi : xi, xKom = links ? xa + 22.5 : xb - 22.5;
        const n = aantalScharnieren(hF), dz = Math.min(100, hF / 4);
        const zs = Array.from({ length: n }, (_, k) => f.z0 + dz + (k * (hF - 2 * dz)) / (n - 1));
        for (const z of zs) {
          b.gat({ pos: [xKom, yF1, z], dir: [0, -1, 0], d: 35, L: 13, label: 'potgat Ø35 × 13 (scharnier)' });
          b.beslag({ id: 'potscharnier', blad: samD, pos: [xs, yv + 37, z], n: [links ? 1 : -1, 0, 0], as: [0, 1, 0], draaias: [0, 0, 1], pen: [links ? xa : xb, yF0, 0], maat: [50, 40, 12], label: 'scharnier CLIP top BLUMOTION', toelichting: `deur ${kant}: montageplaat op de zijwand, 37 mm uit de voorkant` });
          nScharnier++;
        }
        // greep: verticaal aan de slotkant, op ± 1/4 van boven (onderkast) / onder (bovenkast)
        const xg = links ? xb - 40 : xa + 40, lang = hF > 1200;
        const zg = soort === 'boven' || (soort === 'hoog' && f.z0 > z0 + 900) ? f.z0 + Math.min(120, hF / 3) : f.z1 - Math.min(120, hF / 3);
        b.beslag({ id: lang ? 'greepstang320' : 'greepstang', pos: [xg, yF0, zg], n: [0, -1, 0], as: [0, 0, 1], maat: [lang ? 340 : 180, 12, 30], label: `greep ${lang ? 320 : 160}` });
        b.eind();
      }
      // legplanken los op planksteuntjes, gelijk verdeeld over het deurvak
      legplankenIn(plankOnder(f), plankBoven(f), f.legplanken ?? legplanken, twee && tussen ? [[-xi, -t / 2], [t / 2, xi]] : [[-xi, xi]]);
    } else {
      // lade: front + Legrabox (zijkanten met geleiders) + bodem en achterwand MDF 16
      const tb = 16, zbod = i === 0 ? zIn0 + 5 : Math.max(f.z0 + 12, plankOnder(f) + 5), top = Math.min(f.z1 - 5, plankBoven(f) - 5);
      const [id, hz] = (LADE.filter(([, h2, m]) => hF >= m && zbod + h2 <= top).pop() ?? LADE[0]);
      b.begin(`Lade ${Math.round(xF1 - xF0)} × ${Math.round(hF)}`, `LEGRABOX ${id.slice(-1).toUpperCase()} (zijkant ${hz} hoog), bodem en achterwand MDF 16; front ${front === 'kader' ? 'kader' : 'vlak'}`);
      const fr = frontPaneel(b, { x0: xF0, x1: xF1, z0: f.z0, z1: f.z1, y0: yF0, front, regel: hF > 300 ? 70 : 50, lade: true });
      const NL = Math.min(500, Math.floor((yA - tA - yv - 10) / 50) * 50);   // nominale ladelengte
      const xb0 = -xi + 17.5, xb1 = xi - 17.5;
      b.plaat({ naam: 'Ladebodem', soort: 'mdf', dikte: tb, min: [xb0, yv, zbod], max: [xb1, yv + NL, zbod + tb], opmerking: `${Math.round(xb1 - xb0)} breed (lichte breedte − 35), in de LEGRABOX-zijkanten geschroefd` });
      const zAch1 = Math.min(zbod + tb + hz - 20, top);
      b.plaat({ naam: 'Ladeachterwand', soort: 'mdf', dikte: tb, min: [xb0, yv + NL - tb, zbod + tb], max: [xb1, yv + NL, zAch1], opmerking: 'op de bodem, aan de achterhoeken van de zijkanten geschroefd' });
      for (const x of [xb0 + 40, (xb0 + xb1) / 2, xb1 - 40]) b.schroef({ pos: [x, yv + NL - tb / 2, zbod], dir: [0, 0, 1], door: tb, ontvang: zAch1 - zbod - tb, inslag: 25, type: 'traskruv', label: 'ladebodem–achterwand (van onderaf)' });
      for (const s of [-1, 1]) b.beslag({ id, aantal: s < 0 ? 1 : 0, pos: [s * xi, yv + NL / 2, zbod + hz / 2], n: [-s, 0, 0], as: [0, 1, 0], maat: [NL, hz, 13], kleur: '#8a8d91', label: `LEGRABOX ${id.slice(-1).toUpperCase()} zijkant + geleider`, toelichting: 'geleider op de zijwand (32-systeem), zijkant klikt erop' });
      // front aan de LEGRABOX-frontbevestiging: 2 gaten Ø10 per kant in de achterkant van het front
      for (const s of [-1, 1]) for (const dz of [hz * 0.3, hz * 0.7]) b.gat({ pos: [s * (xi - 25), yF1 + 1, zbod + dz], dir: [0, -1, 0], d: 10, L: 12, label: 'frontbevestiging Ø10 × 12 (LEGRABOX)' });
      const lang = xF1 - xF0 > 700;
      b.beslag({ id: lang ? 'greepstang320' : 'greepstang', pos: [0, yF0, fr.kader ? f.z1 - fr.regel / 2 : hF < 200 ? (f.z0 + f.z1) / 2 : f.z1 - 50], n: [0, -1, 0], as: [1, 0, 0], maat: [lang ? 340 : 180, 12, 30], label: `greep ${lang ? 320 : 160}` });
      b.eind();
    }
  }
  return { legplankTeller, nScharnier };
}
