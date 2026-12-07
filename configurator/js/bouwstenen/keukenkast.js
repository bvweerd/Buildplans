// Bouwsteen: keukenkast (corpus uit plaat met opdekfronten), zoals een keukenmaker hem bouwt – thuis te maken.
//  - corpus: zijwanden over de volle hoogte, bodem (en bij boven-/hoge kasten een bovenblad) ertussen; onderkasten
//    bovenin een voor- en achterbinder (het werkblad komt erop). Verbinding: deuvels Ø8 × 35 + lijm (geen pocket
//    holes: een keukenkast wordt gedeuveld en verlijmd, de kopse kanten blijven strak voor het lakwerk);
//  - achterwand MDF 6 mm in een groef, 16 mm voor de muur (ruimte voor leidingen), verlijmd: maakt de kast haaks;
//  - legplanken los op planksteuntjes Ø5 in een 32-mm gatenrij; boven 800 mm breed een vaste tussenwand;
//  - fronten opdek (de kast is erachter niet te zien), 3 mm naden: vlak MDF 19 gelakt, of een kaderfront (shaker):
//    stijlen en regels MDF 19 met deuvels verlijmd, een paneel MDF 6 in een groef;
//  - deuren aan potscharnieren Ø35 met demping (Blum CLIP top BLUMOTION), 2 … 5 per deur naar de hoogte;
//  - lades: Blum LEGRABOX (metalen zijkanten, volledig uittrekbaar, zachtsluitend) met bodem en achterwand MDF 16;
//  - onderkasten op stelpoten met een plint op plintclips; bovenkasten aan verdekte kastophangers op een muurrail.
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

/** Scharnieren per deur naar de hoogte (Blum): ≤ 900: 2, ≤ 1600: 3, ≤ 2000: 4, hoger: 5. */
export const aantalScharnieren = (h) => (h <= 900 ? 2 : h <= 1600 ? 3 : h <= 2000 ? 4 : 5);

/**
 * Keukenkast. o: { soort: 'onder' | 'boven' | 'hoog', B, H (corpus), D (corpus), z0 (onderkant corpus), corpus (CORPUS-sleutel),
 * front: 'vlak' | 'kader', fronten: [{ soort: 'deur' | 'lade', h }] van onder naar boven (h = fronthoogte),
 * scharnier: 'links' | 'rechts' (enkele deur), legplanken: aantal per deurvak, plint (hoogte onder de kast) }.
 * Geeft { xs (binnenkant zijwanden), t, fronten (met z0, z1) }.
 */
export function keukenkast(b, o) {
  const { soort, B, H, D, z0 = 0, front = 'kader', fronten, scharnier = 'links', legplanken = 1 } = o;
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

  // ================= corpus =================
  b.begin(soort === 'boven' ? 'Corpus bovenkast' : soort === 'hoog' ? 'Corpus hoge kast' : 'Corpus onderkast', `${pl.label.replace(/ \(.*/, '')}: zijwanden, bodem${soort === 'onder' ? ', voor- en achterbinder' : ', bovenblad'}, achterwand in een groef; deuvels + lijm`);
  for (const s of [-1, 1]) plaat('Zijwand', [s < 0 ? -X : xi, yv, z0], [s < 0 ? -xi : X, ya, z1], { opmerking: `groef 6 × 8 voor de achterwand, 16 mm uit de achterkant; gatenrij Ø5 (32-systeem) voor de planksteuntjes${soort === 'onder' ? '' : ''}` });
  plaat('Bodem', [-xi, yv, z0], [xi, ya, z0 + t], { zicht: 'boven' });
  for (const s of [-1, 1]) deuvels([s * xi, yv + 30, z0 + t / 2], [s * xi, ya - 30, z0 + t / 2], [-s, 0, 0], 'zijwand–bodem');
  let zTop;                                               // onderkant bovenblad of binders
  if (soort === 'onder') {
    zTop = z1 - t;
    plaat('Voorbinder', [-xi, yv, zTop], [xi, yv + 100, z1], { opmerking: 'plat, het werkblad wordt er van onderaf aan geschroefd' });
    plaat('Achterbinder', [-xi, ya - 100, zTop], [xi, ya, z1]);
    for (const s of [-1, 1]) for (const [y0, y1] of [[yv, yv + 100], [ya - 100, ya]]) deuvels([s * xi, y0 + 25, zTop + t / 2], [s * xi, y1 - 25, zTop + t / 2], [-s, 0, 0], 'zijwand–binder');
  } else {
    zTop = z1 - t;
    plaat('Bovenblad', [-xi, yv, zTop], [xi, ya, z1]);
    for (const s of [-1, 1]) deuvels([s * xi, yv + 30, zTop + t / 2], [s * xi, ya - 30, zTop + t / 2], [-s, 0, 0], 'zijwand–bovenblad');
  }
  b.plaat({ naam: 'Achterwand', soort: 'mdf', dikte: tA, min: [-xi, yA - tA, z0 + t], max: [xi, yA, zTop], opmerking: 'in de groef van zijwanden, bodem en bovenblad (8 diep), verlijmd: maakt de kast haaks' });
  for (const s of [-1, 1]) b.lijmLijn([s * xi, yA - tA / 2, z0 + t + 20], [s * xi, yA - tA / 2, zTop - 20]);
  b.lijmLijn([-xi + 20, yA - tA / 2, z0 + t], [xi - 20, yA - tA / 2, z0 + t]);
  b.lijmen(2);
  // vaste tussenwand bij brede kasten met deuren (legplanken buigen anders door)
  const deurVak = fronten.some((f) => f.soort === 'deur');
  const tussen = deurVak && B > 800 && fronten.every((f) => f.soort === 'deur' || f === fronten[fronten.length - 1]);
  b.eind();

  // ================= fronten =================
  // fronthoogtes van onder naar boven; onderkasten: onderkant gelijk met de kast, bovenaan 3 mm onder het werkblad
  let zf = soort === 'onder' ? z0 : z0 + N / 2;
  const uit = [];
  const zL = (soort === 'onder' ? z1 - N : z1 - N / 2);
  const som = fronten.reduce((s, f) => s + f.h, 0);
  const schaal = (zL - zf - (fronten.length - 1) * N) / som;
  for (const f of fronten) { const h = f.h * schaal; uit.push({ ...f, z0: zf, z1: zf + h }); zf += h + N; }
  // binnenruimte per front (voor lades): van bovenkant bodem tot onderkant binders
  const zIn0 = z0 + t, zIn1 = zTop;
  const yF1 = yv, yF0 = yv - tF;                           // fronten tegen de voorkant van het corpus
  const xF0 = -X + N / 2, xF1 = X - N / 2;
  let nScharnier = 0, legplankTeller = 0;
  for (const [i, f] of uit.entries()) {
    const hF = f.z1 - f.z0;
    if (f.soort === 'deur') {
      const twee = B > 600;
      const bladen = twee ? [[xF0, -N / 2, 'links'], [N / 2, xF1, 'rechts']] : [[xF0, xF1, scharnier]];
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
        const zg = soort === 'boven' ? f.z0 + Math.min(120, hF / 3) : f.z1 - Math.min(120, hF / 3);
        b.beslag({ id: lang ? 'greepstang320' : 'greepstang', pos: [xg, yF0, zg], n: [0, -1, 0], as: [0, 0, 1], maat: [lang ? 340 : 180, 12, 30], label: `greep ${lang ? 320 : 160}` });
        b.eind();
      }
      // legplanken los op planksteuntjes, gelijk verdeeld over het deurvak
      const za = Math.max(zIn0, f.z0), zb2 = Math.min(zIn1, f.z1), nL = f.legplanken ?? legplanken;
      const vakken = twee && tussen ? [[-xi, -t / 2], [t / 2, xi]] : [[-xi, xi]];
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
          legplankTeller++;
        }
        b.buiging({ naam: 'Legplank (borden, pannen)', L: vakken[0][1] - vakken[0][0], t, w: D - 30, P: 0.625 * 0.5 * (vakken[0][1] - vakken[0][0]), E: pl.soort === 'mdf' ? 3500 : 8000, fmd: pl.soort === 'mdf' ? 8 : 20 });
      }
    } else {
      // lade: front + Legrabox (zijkanten met geleiders) + bodem en achterwand MDF 16
      const [id, hz] = (LADE.filter(([, , m]) => hF >= m).pop() ?? LADE[0]);
      b.begin(`Lade ${Math.round(xF1 - xF0)} × ${Math.round(hF)}`, `LEGRABOX ${id.slice(-1).toUpperCase()} (zijkant ${hz} hoog), bodem en achterwand MDF 16; front ${front === 'kader' ? 'kader' : 'vlak'}`);
      const fr = frontPaneel(b, { x0: xF0, x1: xF1, z0: f.z0, z1: f.z1, y0: yF0, front, regel: hF > 300 ? 70 : 50, lade: true });
      const NL = Math.min(500, Math.floor((yA - tA - yv - 10) / 50) * 50);   // nominale ladelengte
      const xb0 = -xi + 17.5, xb1 = xi - 17.5, tb = 16;
      const zbod = Math.max(f.z0 + 12, i === 0 ? zIn0 + 5 : f.z0 + 12);
      b.plaat({ naam: 'Ladebodem', soort: 'mdf', dikte: tb, min: [xb0, yv, zbod], max: [xb1, yv + NL, zbod + tb], opmerking: `${Math.round(xb1 - xb0)} breed (lichte breedte − 35), in de LEGRABOX-zijkanten geschroefd` });
      const zAch1 = Math.min(zbod + tb + hz - 20, f.z1 - 5);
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
  b.artikel('houtdeuvel', nDeuvel, 'deuvels Ø8 × 35 (geribbeld) met houtlijm: corpus en kaderfronten');
  return { t, xi, zIn0, zIn1, fronten: uit, nScharnier, legplanken: legplankTeller };
}

/** Front: vlak MDF 19, of een kader (stijlen + regels MDF 19, gedeuveld) met een paneel MDF 6 in een groef. */
function frontPaneel(b, { x0, x1, z0, z1, y0, front, regel = 70, lade = false }) {
  const tF = KEUKEN.tF, W = x1 - x0, H = z1 - z0, st = Math.min(70, W / 4);
  const kader = front === 'kader' && H - 2 * regel >= 40 && W - 2 * st >= 60;
  if (!kader) {
    b.plaat({ naam: lade ? 'Ladefront' : 'Deur', soort: 'mdf', dikte: tF, min: [x0, y0, z0], max: [x1, y0 + tF, z1], zicht: 'voor', opmerking: front === 'kader' ? 'vlak (te laag voor een kader), randen R2, gelakt' : 'randen R2, gelakt' });
    return { kader: false, regel };
  }
  const naam = lade ? 'Ladefront' : 'Deur';
  for (const [xa, xb] of [[x0, x0 + st], [x1 - st, x1]]) b.plaat({ naam: `${naam} stijl`, soort: 'mdf', dikte: tF, min: [xa, y0, z0], max: [xb, y0 + tF, z1], zicht: 'voor', opmerking: 'groef 6 × 10 aan de binnenkant, binnenrand profiel (kwartrond R6)' });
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

/** Stelpoten onder de bodem (4, bij > 600 breed 6) en een plint op plintclips, 60 mm achter de fronten. */
export function stelpotenEnPlint(b, { B, D, hP }) {
  const X = B / 2, yv = -D / 2, ya = D / 2;
  const xs = B > 600 ? [-X + 50, 0, X - 50] : [-X + 50, X - 50];
  const yPlint = yv - KEUKEN.tF + 60;                     // voorkant plint
  for (const x of xs) for (const y of [yPlint + 16 + 40, ya - 60]) b.beslag({ id: 'stelpoot', pos: [x, y, hP], n: [0, 0, -1], as: [1, 0, 0], maat: [50, 50, hP], kleur: '#2f2f2f', label: 'stelpoot', toelichting: `in hoogte verstelbaar (${hP} mm), onder de bodem geschroefd` });
  b.begin('Plint', `MDF 16 gelakt, op plintclips aan de stelpoten, ${60} mm achter de fronten`);
  b.plaat({ naam: 'Plint', soort: 'mdf', dikte: 16, min: [-X, yPlint, 2], max: [X, yPlint + 16, hP], zicht: 'voor', opmerking: 'onderkant 2 mm boven de vloer (plintrubber eronder); bij een eindkast ook een zijplint' });
  for (const x of xs) b.gat({ pos: [x, yPlint + 16 + 0.5, hP / 2], dir: [0, -1, 0], d: 5, L: 8, label: 'plintclip (klikt op de stelpoot)' });
  b.eind();
}

/** Bovenkast: twee verdekte kastophangers bovenin achter (op de zijwanden) en een ophangrail op de muur. */
export function kastophangers(b, { B, D, z1, t }) {
  const xi = B / 2 - t, ya = D / 2;
  for (const s of [-1, 1]) b.beslag({ id: 'kastophanger', pos: [s * xi, ya - 16 - 6 - 40, z1 - t - 60], n: [-s, 0, 0], as: [0, 1, 0], maat: [60, 70, 15], label: 'kastophanger', toelichting: 'verdekt in de hoek achter, haakt in de rail op de muur; hoogte en diepte verstelbaar' });
  b.artikel('ophangrail', Math.ceil(B / 2000), 'ophangrail op de muur, met pluggen om de 300 mm in de muur');
}
