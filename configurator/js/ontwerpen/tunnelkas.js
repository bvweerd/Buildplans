// Tunnelkas (boogkas) met houten ladderbogen: halfronde bogen uit een buitenlat en een binnenlat, koud over een mal
// gebogen, met klosjes ertussen (lat, klosjes, lat), op een syll 45 × 145 aan beide langszijden; gordingen 45 × 70 aan de binnenkant van de bogen,
// windverbandstrips in de eindvakken; kopgevels met een stijlwerk 45 × 70 en een deur in beide gevels.
// Bekleding: kasfolie in klemprofielen (standaard) of buigbaar polycarbonaat 10 mm met H-profielen op de bogen.
// Assen: x = lengte (0 … L), y = breedte (0 … B), z = hoogte; de bogen staan in vlakken x = const.
//
// Opbouw: kiesBoog (belasting → boogafstand, latdikte, klosjes) → syll → bogen → gordingen → kopgevels (stijlwerk, deur,
// gevelbekleding) → dakbekleding → windverband → verankering, sterkte, maten, info en stappen.
import { binnen, norm, ruimteIndex, volume } from '../kern/geo.js';
import { parseMaat } from '../kern/catalogus.js';
import { afwerkingParameter, bevMatParameter, houtsoortParameter, sneeuwParameter, windParameter, WIND_QP } from '../bouwstenen/parameters.js';
import { boog, boogKrachten, boogVorm, klosSegmenten, latDikte, latSchroef } from '../bouwstenen/boog.js';
import { kasdeur } from '../bouwstenen/deur.js';
import { MAXL, kskr } from '../bouwstenen/balk.js';
import { korbeel } from '../bouwstenen/schoor.js';

const MAT = {
  douglas: { label: 'Douglas (onbehandeld)', groepen: ['douglas'] },
  tryck: { label: 'Geïmpregneerd vuren (tryckimpregnerat)', groepen: ['tryckimpregnerat', 'panel'] },
  gran: { label: 'Onbehandeld vuren (verven/oliën)', groepen: ['konstruktionsvirke', 'panel', 'trall_gran', 'lakt'] },
};
const SY = '45x145', RG = '45x70', LAT = '45x95';
const KLOS = [45, 70, 95, 120, 145];                   // klosjes uit 45 × 45 … 45 × 145 (hoogte = afstand tussen de latten); ook een stukje lat (hk = t)
const VOET = 3;                                         // klosje op elk segment in de onderste 3 segmenten (grootste dwarskracht)
const KLOS_L = [60, 100, 150];                           // lengte van een klosje langs de boog
const FOLIE_B = [4000, 5000, 6000, 7000, 8000, 9000, 10000, 12000, 14000]; // gangbare rolbreedtes växthusplast
const PC_B = 2100, PC_L = [2000, 3000, 4000, 5000, 6000, 7000];   // kanaalplaat 10 mm: breedte en lengtes (bouwmarkt)
const PC_HOH = Math.floor((PC_B - 45 / 2) / 3 / 10) * 10;          // 690: 3 vakken per plaat, de eerste plaat vanaf de buitenkant van de eindboog
const ZC = 145;                                          // middelpunt van de boog: bovenkant syll
const BX = 45;                                           // breedte van de boog (langs x)
const kN = (v) => v.toFixed(1).replace('.', ',');
const nl = (v, d = 2) => v.toFixed(d).replace('.', ',');
const BEKLEDING = {
  folie: { naam: 'Kasfolie', omschrijving: 'kasfolie 200 µm', t: 1, kleur: '#e9f2ef', doorzicht: 0.3, kgM2: 0.2, g: 0.05 },
  pc: { naam: 'Kanaalplaat 10 mm', omschrijving: 'kanaalplaat 10 mm', t: 10, kleur: '#d9ecf2', doorzicht: 0.35, kgM2: 1.7, g: 0.1 },
};

/**
 * Belastingen op één boog (N per mm booglengte, [verticaal omlaag, horizontaal +y]) en de toets van een ladderboog.
 * Sneeuw op een cilindrisch dak (EN 1991-1-3 §5.3.5): geval i gelijkmatig μ1 = 0,8; geval ii asymmetrisch met
 * μ3 = 0,2 + 10·h/b ≤ 2,0 (halve cirkel: 2,0), driehoekig, 0,5·μ3 aan de loefzijde; alleen waar de helling ≤ 60°.
 * Wind (gewelfd dak, vereenvoudigd): loef onderste kwart cpe +0,6, midden −1,1, lij −0,4, loodrecht op de boog.
 * Ladderboog: het moment geeft een trek-/drukkracht M/d in de latten (d = hart-op-hart van de latten), de
 * dwarskracht buigt de latten tussen de klosjes (Vierendeel: V/2 per lat, momentennulpunt halverwege).
 */
function boogToets(p, { R, t, hk, hoh, gOpp, rho, elk = 2, lk = 150, trek = null, steun = null }) {
  const trekY = trek && trek.z - ZC, steunX = steun ? [steun.y, -steun.y] : [];
  const sk = +p.sneeuw, qp = WIND_QP[p.wind] ?? 0.55, h = 2 * t + hk;
  const opp = (kNm2) => kNm2 * 1e-3 * hoh;              // kN/m² → N/mm per mm boog
  const eigen = (rho * 9.81e-9 * BX * (2 * t + hk * 0.4)) + opp(gOpp);   // latten + klosjes (± 40 %) + bekleding
  const in60 = (a) => a > Math.PI / 6 && a < (5 * Math.PI) / 6;
  const ls = 2 * R * Math.cos(Math.PI / 6), mu1 = 0.8, mu3 = Math.min(2.0, 0.2 + 10 * (R / (2 * R)));
  // sneeuw op het dak: volle last (Eurocode) of de grens bij vegen (gelijkmatig en aan één kant ≤ SVEGEN)
  const winter = winterKeuze(p), s1 = winter === 'staan' ? mu1 * sk : winter === 'vegen' ? SVEGEN : 0, s3 = winter === 'staan' ? mu3 * sk : winter === 'vegen' ? SVEGEN : 0;
  const S1 = (a) => (in60(a) ? opp(s1) * Math.sin(a) : 0);
  const S2 = (a) => {
    if (!in60(a)) return 0;
    const u = -R * Math.cos(a) + ls / 2, q = ls / 4;
    const mu = u < ls / 2 ? 0.5 * mu3 * (u < q ? u / q : (ls / 2 - u) / q) : mu3 * (u - ls / 2 < q ? (u - ls / 2) / q : (ls - u) / q);
    return opp((mu / mu3) * s3) * Math.sin(a);
  };
  const cpe = (a) => (a < Math.PI / 4 ? 0.6 : a < (3 * Math.PI) / 4 ? -1.1 : -0.4);
  const W = (a) => { const q = opp(cpe(a) * qp); return [-q * Math.sin(a), q * Math.cos(a)]; };   // druk naar binnen
  const gevallen = [
    { naam: 'sneeuw gelijkmatig', fmd: 12, f: (a) => [1.2 * eigen + 1.5 * S1(a), 0] },
    { naam: 'sneeuw asymmetrisch', fmd: 12, f: (a) => [1.2 * eigen + 1.5 * S2(a), 0] },
    { naam: 'wind dwars', fmd: 16, f: (a) => { const [v, hz] = W(a); return [0.9 * eigen + 1.5 * v, 1.5 * hz]; } },
  ];
  const Af = BX * t, Wf = (BX * t * t) / 6, d = t + hk, rm = R - h / 2;
  const dphi = Math.PI / 37, vrij = elk * rm * dphi - lk;    // klosje op elk (tweede) segment, lk lang
  // bij de dwarslat een klosje op elk segment (s − 2 … s + 2): de puntlast van de trekband geeft daar dwarskracht
  const bijTrek = (a) => trek && [trek.s, 36 - trek.s].some((s) => a >= (s - 2) * dphi && a <= (s + 3) * dphi);
  // onderaan (de eerste VOET segmenten boven de voeten) ook: daar is de dwarskracht het grootst
  const bijVoet = (a) => a <= VOET * dphi || a >= (37 - VOET) * dphi;
  // bij een steunpaal ook (de paal drukt als een puntlast)
  const bijSteun = (a) => steun && [steun.s, 36 - steun.s].some((s) => a >= (s - 2) * dphi && a <= (s + 3) * dphi);
  const vrijBij = (a) => (bijTrek(a) || bijVoet(a) || bijSteun(a) ? rm * dphi - lk : vrij);
  const kr = Math.min(1, 0.76 + (0.001 * (R - h)) / t);   // koud gebogen latten (EN 1995 6.4.2)
  let slechtst = null, T = 0, Pmax = 0, Vvoet = 0, Hvoet = 0;
  const voeten = [];                                     // oplegkrachten per geval (voor de syll)
  for (const g of gevallen) {
    const r = boogKrachten(rm, g.f, Infinity, 180, trekY, steunX);
    T = Math.max(T, r.T); Pmax = Math.max(Pmax, ...r.P, 0); Vvoet = Math.max(Vvoet, r.Rmax); Hvoet = Math.max(Hvoet, Math.abs(r.H));
    voeten.push({ V: r.Rmax, H: Math.abs(r.H), fmd: g.fmd });
    const sigma = r.M.reduce((mx, m, i) => Math.max(mx, Math.abs(m) / (d * Af) + Math.max(Math.abs(r.H), r.Rmax) / (2 * Af) + ((r.V[i] / 2) * (vrijBij((Math.PI * (i + 0.5)) / 180) / 2)) / Wf), 0);
    const fmd = g.fmd * kr;
    if (!slechtst || sigma / fmd > slechtst.sigma / slechtst.fmd) slechtst = { ...g, ...r, sigma, fmd };
  }
  // doorbuiging (karakteristiek, asymmetrische sneeuw), half samenwerkende latten; grens overspanning/150
  const EI = 11000 * (2 * (BX * t ** 3) / 12 + 0.5 * 2 * Af * (d / 2) ** 2);
  const dk = boogKrachten(rm, (a) => [eigen + S2(a), 0], EI, 180, trekY, steunX);
  const ref = boogKrachten(rm, (a) => [eigen + S1(a), 0], Infinity, 180, trekY, steunX);
  return { ...slechtst, T, Pmax, Vvoet, Hvoet, voeten, doorbuiging: dk.doorbuiging, max: (2 * R) / 150, Hk: ref.H, sk, qp, mu3, kr, s1, s3, winter, elk, lk };
}

/** Boogafstand, latdikte en klosjes: de dunste, dan lichtste ladderboog die de sneeuw en wind houdt. */
function kiesBoog(p, b) {
  const B = p.breedte, R = B / 2 - 45;
  const bek = BEKLEDING[p.bekleding], rho = b.cat.dichtheid(MAT[p.materiaal].groepen[0]);
  let hoh = p.boogAfstand;
  if (p.bekleding === 'pc' && hoh > PC_HOH) { b.aangepast(`Bogen om de ≤ ${PC_HOH} mm (i.p.v. ${hoh}): een kanaalplaat van ${PC_B} breed gaat over 3 vakken (naad op een boog) en overspant dwars op de kanalen hooguit ± 800 mm.`); hoh = PC_HOH; }
  const start = hoh, { t, stroken } = latDikte(R - 200);
  // klosjes: een stukje lat (hk = t) of 45 × hk (koopbaar), lengte 60/100/150, op elk tweede of elk segment;
  // de dunste en dan de lichtste (minste klosjeshout per boog) die het haalt; pas als niets past de bogen dichter
  // een stukje lat als klosje alleen als er een buitenschroef in past (door lat en klosje tot in de andere lat)
  const hks = [...(latSchroef(t, t) ? [t] : []), ...KLOS.filter((hk) => b.cat.zoekDoorsnede(`45x${hk}`, MAT[p.materiaal].groepen))];
  const opties = [];
  for (const elk of [2, 1]) for (const hk of hks) for (const lk of KLOS_L) opties.push({ elk, hk, lk, v: (elk === 2 ? 19 : 37) * hk * lk });
  opties.sort((a, c) => a.hk - c.hk || a.v - c.v || c.elk - a.elk);   // eerst zo dun mogelijk (zoals in de praktijk), dan het minste hout
  const hohs = []; for (let h2 = start; h2 > 500; h2 -= 50) hohs.push(h2);
  hohs.push(500);                                       // de kleinste boogafstand ook echt proberen
  for (hoh of hohs) {
    for (const { elk, hk, lk } of opties) {
      const steun = steunSegment(p, R, 2 * t + hk), trek = trekSegment(p, R, 2 * t + hk, steun);
      const r = boogToets(p, { R, t, hk, hoh, gOpp: bek.g, rho, elk, lk, trek, steun });
      if (r.sigma <= r.fmd) {
        if (hoh < start) b.aangepast(`Bogen om de ≤ ${hoh} mm (i.p.v. ${start}): de ladderboog haalt anders de ${r.naam} niet.`);
        return { R, t, stroken, hk, elk, lk, h: 2 * t + hk, hoh, toets: r, trek, steun };
      }
    }
  }
  const hk = hks[hks.length - 1], steun = steunSegment(p, R, 2 * t + hk), trek = trekSegment(p, R, 2 * t + hk, steun), r = boogToets(p, { R, t, hk, hoh: 500, gOpp: bek.g, rho, elk: 1, lk: 150, trek, steun });
  b.melding('fout', `Sterkte: de ladderboog haalt de ${r.naam} niet (${nl(r.sigma, 1)} / ${nl(r.fmd, 1)} N/mm²), ook niet met klosjes 45 × ${hk} × 150 om de ± 20 cm en bogen om de 500 mm. ${r.winter === 'staan' ? `Kies "sneeuw vegen"${p.steunrij ? '' : ', steunrijen'} of maak de tunnel smaller.` : 'Maak de tunnel smaller.'}`);
  return { R, t, stroken, hk, elk: 1, lk: 150, h: 2 * t + hk, hoh: 500, toets: r, trek, steun };
}

/** Gordingrijen om de ± 1 m langs de binnenkant: segmenten met een klosje (even), symmetrisch, de kruin in het midden. */
function gordingRijen(nS, rIn) {
  const nRij = Math.max(2, Math.ceil((Math.PI * rIn) / 1000)), rijen = [];
  const even = (s) => 2 * Math.round(s / 2);
  for (let k = 1; k < nRij; k++) { const s = k < nRij / 2 ? even(Math.floor((k * nS) / nRij)) : k === nRij / 2 ? (nS - 1) / 2 : nS - 1 - even(Math.floor(((nRij - k) * nS) / nRij)); if (!rijen.includes(s)) rijen.push(s); }
  return rijen;
}

/**
 * Dwarslat (trekband) in elke tussenboog: op het segment zo dicht mogelijk bij de gewenste hoogte, tussen 25° en 65°
 * (daarboven wordt de schuine kop te lang), niet in de hoogte van een gording; heeft dat segment geen klosje, dan komt
 * er een bij. Geeft { s, z (hart van het klosje) } of null.
 */
function trekSegment(p, R, h, steun = null) {
  if (!p.dwarslat || p.steunrij) return null;           // met een steunrij is de dwarslat overbodig
  const V = boogVorm({ ym: 0, zc: ZC, R, h }), rijen = gordingRijen(V.nS, V.rIn), rm = R - h / 2;
  // z-bereik van elke gording (70 breed langs de boog, 45 naar binnen)
  const gz = rijen.map((g) => { const f = V.binnenFacet(g, 0); const zs = [-35, 35].flatMap((u) => [0, 45].map((w) => f.p[2] + f.tan[2] * u + f.nIn[2] * w)); return [Math.min(...zs), Math.max(...zs)]; });
  const kand = [];
  for (let s = 0; s < (V.nS - 1) / 2; s++) {
    const pm = ((s + 0.5) * V.dphi * 180) / Math.PI, z = V.opKoord(0, s, rm)[2];
    if (pm < 25 || pm > 65 || gz.some(([a, c]) => z + 22.5 + 5 > a && z - 22.5 - 5 < c)) continue;
    if (steun && z + 22.5 + 20 > steun.zOnder) continue;   // onder de ligger van de steunrij door
    kand.push({ s, z });
  }
  return kand.sort((a, c) => Math.abs(a.z - p.dwarslatHoogte) - Math.abs(c.z - p.dwarslatHoogte))[0] ?? null;
}

/**
 * Steunrij: het segment onder de boog zo dicht mogelijk bij 1/3 van de breedte (φ = arccos 1/3 ≈ 70°), niet bij een
 * gording (de zadelklos past binnen één segment). Geeft { s, y (t.o.v. het midden, links negatief), z (binnenvlak),
 * zOnder (laagste onderkant van de ligger, ≤ 220 hoog) } of null; de dwarslat komt daaronder (trekSegment).
 */
function steunSegment(p, R, h) {
  if (!p.steunrij) return null;
  const V = boogVorm({ ym: 0, zc: ZC, R, h }), rijen = gordingRijen(V.nS, V.rIn), doel = Math.acos(1 / 3);
  const kand = [];
  for (let s = VOET; s < (V.nS - 1) / 2; s++) {
    if (rijen.some((r) => Math.abs(r - s) * V.dphi * V.rIn - 35 < 92.5 + 10)) continue;   // zadelklos (185 breed) vrij van de gordingen
    const f = V.binnenFacet(s, 0);
    kand.push({ s, y: f.p[1], z: f.p[2], zOnder: f.p[2] - 80 - 40 - 220 });
  }
  return kand.sort((a, c) => Math.abs((a.s + 0.5) * V.dphi - doel) - Math.abs((c.s + 0.5) * V.dphi - doel))[0] ?? null;
}

/** Winter: 'vegen' (sneeuw van de tunnel vegen), 'folieEraf' (alleen bij folie) of 'staan' (volle sneeuwlast). */
const winterKeuze = (p) => (p.winter === 'folieEraf' && p.bekleding !== 'folie' ? 'vegen' : p.winter);
const SVEGEN = 0.5;                                      // kN/m²: ± 10 cm natte of 20 cm verse sneeuw

/** Stukken tot MAXL langs x met de naad op een van de gegeven plekken (verspringend met `verschuif`). */
function delen(x0, x1, plekken, verschuif = 0) {
  const uit = []; let s = x0;
  while (x1 - s > MAXL - verschuif) { const c = plekken.filter((c2) => c2 > s + 600 && c2 - s <= MAXL - verschuif).pop(); if (c === undefined) break; uit.push([s, c]); s = c; }
  uit.push([s, x1]);
  return uit;
}

export const tunnelkas = {
  id: 'tunnelkas', naam: 'Tunnelkas met gebogen houten bogen', sv: 'Tunnelväxthus med böjda träbågar', categorie: 'Tuin & terras', buiten: true,
  beschrijving: 'Halfronde tunnelkas: ladderbogen uit twee latten met klosjes ertussen, die je zelf over een mal buigt, op een syll aan beide langszijden, met gordingen en windverband. Kopgevels met een deur aan beide kanten; kasfolie in klemprofielen of buigbaar polycarbonaat.',
  parameters: [
    { id: 'lengte', label: 'Lengte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 3000, max: 15000, stap: 10, standaard: 10000 },
    { id: 'breedte', label: 'Breedte (buitenkant syll)', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 4000, max: 6000, stap: 10, standaard: 5000, hint: 'halve cirkel: de hoogte is ± de halve breedte' },
    { id: 'boogAfstand', label: 'Bogen h.o.h. (max.)', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 600, max: 1200, stap: 10, standaard: 1000, hint: 'dichter op elkaar = kleinere klosjes tussen de latten' },
    { id: 'dwarslat', label: 'Dwarslat in elke boog', groep: 'Afmetingen', type: 'vink', standaard: true, zichtbaar: (p) => !p.steunrij, hint: 'trekband: houdt de boog bij elkaar, zodat hij veel minder buigt; ook om tomaten aan op te binden (niet nodig met steunrijen)' },
    { id: 'dwarslatHoogte', label: 'Hoogte dwarslat', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 1200, max: 2400, stap: 10, standaard: 1950, zichtbaar: (p) => p.dwarslat && !p.steunrij, hint: 'lager = sterker, hoger = meer stahoogte; komt op het dichtstbijzijnde klosje' },
    { id: 'steunrij', label: 'Steunrijen (palen op 1/3 en 2/3)', groep: 'Afmetingen', type: 'vink', standaard: false, hint: 'twee rijen palen met een dubbele langsligger onder de bogen: de boog buigt veel minder, zo houdt een slanke ladderboog meer sneeuw; vervangt de dwarslat (tomaten aan de ligger opbinden)' },
    { id: 'bekleding', label: 'Bekleding', groep: 'Bekleding en deuren', type: 'keuze', standaard: 'folie', opties: [{ waarde: 'folie', label: 'kasfolie 200 µm in klemprofielen' }, { waarde: 'pc', label: 'polycarbonaat kanaalplaat 10 mm (gebogen)' }] },
    { id: 'deurBreedte', label: 'Breedte deurblad', groep: 'Bekleding en deuren', type: 'getal', eenheid: 'mm', min: 700, max: 1000, stap: 10, standaard: 900, hint: 'een deur in beide kopgevels (doortocht en ventilatie)' },
    { id: 'deurHoogte', label: 'Hoogte deurblad', groep: 'Bekleding en deuren', type: 'getal', eenheid: 'mm', min: 1600, max: 2100, stap: 10, standaard: 1850, hint: 'met een luik erboven: lager geeft een groter luik' },
    { id: 'zijwand', label: 'Zijwanden', groep: 'Ventilatie', type: 'keuze', standaard: 'oprolbaar', opties: [{ waarde: 'oprolbaar', label: 'oprolbaar tot ± 1 m (folie op een rolbuis met slinger)' }, { waarde: 'vast', label: 'vast (folie of plaat tot de syll)' }], hint: 'oprolbare zijwanden kan alleen met folie' },
    { id: 'gevelluik', label: 'Luik boven de deuren', groep: 'Ventilatie', type: 'vink', standaard: true, hint: 'klepraam boven elke deur: warme lucht ontsnapt bovenin' },
    { id: 'winter', label: 'Sneeuw in de winter', groep: 'Belasting', type: 'keuze', standaard: 'vegen', opties: [{ waarde: 'vegen', label: 'sneeuw vegen (max. ± 10 cm op de tunnel)' }, { waarde: 'folieEraf', label: 'folie eraf in de winter' }, { waarde: 'staan', label: 'sneeuw blijft liggen (volle sneeuwlast)' }], hint: 'een ladderboog draagt geen volle Zweedse sneeuwlast op een halfrond dak' },
    sneeuwParameter(),
    windParameter({ beschut: true, standaard: 'beschut' }),
    houtsoortParameter(MAT, 'douglas'),
    bevMatParameter('rvs_a2'),
    afwerkingParameter('geen'),
  ],
  groepen: (p) => MAT[p.materiaal].groepen,
  bouw(p, b) {
    const L = p.lengte, B = p.breedte, ym = B / 2, bek = BEKLEDING[p.bekleding];
    const keuze = kiesBoog(p, b);
    const { R, t, stroken, hk, elk, lk, h, hoh: hohMax, toets, trek, steun } = keuze;
    const klosNaam = `${hk === t ? `stukjes lat ${t} × 45` : `45 × ${hk}`} × ${lk}`;
    if (p.winter === 'folieEraf' && p.bekleding !== 'folie') b.aangepast('Kanaalplaat blijft de hele winter zitten: gerekend met sneeuw vegen.');
    if (p.zijwand === 'oprolbaar' && p.bekleding !== 'folie') b.aangepast('Oprolbare zijwanden kan alleen met folie: bij kanaalplaat vaste zijwanden.');
    const rol = p.zijwand === 'oprolbaar' && p.bekleding === 'folie';
    const V = boogVorm({ ym, zc: ZC, R, h });
    const rIn = V.rIn, yL = ym - rIn, yR = ym + rIn;   // binnenkant van de boogvoeten
    const nB = Math.max(2, Math.ceil((L - BX) / hohMax - 1e-9)), hoh = (L - BX) / nB;
    const xs = Array.from({ length: nB + 1 }, (_, i) => i * hoh), cs = xs.map((x) => x + BX / 2);

    // ================= syll (langs beide zijden, op zijn kant), naden midden in een vak met een lasplaat =================
    // de syll steekt 60 mm voorbij de eindbogen: bouten ≥ 4·d van de kopse kant
    const midden = xs.slice(0, -1).map((x) => x + BX + (hoh - BX) / 2), SO = 60;
    const Lp = Math.min(600, Math.floor(hoh - BX - 40));
    for (const kant of [-1, 1]) {
      const y0 = kant < 0 ? 0 : B - 45;
      const stukken = delen(-SO, L + SO, midden, kant < 0 ? 0 : 900);
      for (const [a, c] of stukken) b.blok({ naam: 'Syll', doorsnede: SY, min: [a, y0, 0], max: [c, y0 + 45, 145], opmerking: stukken.length > 1 ? 'naad midden in een vak, lasplaat aan de binnenkant; 60 mm voorbij de eindboog' : 'op poeren of een betonband, waterpas; 60 mm voorbij de eindboog' });
      for (const [, c] of stukken.slice(0, -1)) {
        b.blok({ naam: 'Lasplaat syll', doorsnede: SY, min: [c - Lp / 2, kant < 0 ? 45 : B - 90, 0], max: [c + Lp / 2, kant < 0 ? 90 : B - 45, 145], opmerking: 'tegen de binnenkant van de syll over de naad' });
        for (const dx of [-Lp / 4, Lp / 4]) for (const z of [45, 100]) b.bout({ pos: [c + dx, kant < 0 ? 0 : B, z], dir: [0, -kant, 0], klem: 90, d: 10, label: 'syll–lasplaat' });
      }
    }

    // ================= fundering: poeren onder de syll, om de één of twee bogen =================
    // de syll (45 × 145 op zijn kant) overspant van poer tot poer; een boogvoet tussen twee poeren drukt er als puntlast op
    // (verticaal: sterke as, spatkracht: zwakke as). Eén anker per poer (syll + boogvoet); de andere voeten zitten met
    // twee slotbouten aan de syll vast.
    const syllOk = (st) => { const Ls = st * hoh; return toets.voeten.every((v) => (v.V * Ls) / 4 / ((45 * 145 * 145) / 6) + (v.H * Ls) / 4 / ((145 * 45 * 45) / 6) <= v.fmd); };
    const stPoer = nB >= 2 && syllOk(2) && 2 * hoh <= 2000 ? 2 : 1;
    const poerX = new Set([...xs.filter((_, i) => i % stPoer === 0), xs[nB]]);
    if (!syllOk(1)) b.melding('let op', `Syll: een boogvoet drukt ${kN(toets.Vvoet / 1000)} kN (rekenwaarde) op de syll; leg hem op een doorlopende betonband in plaats van poeren.`);

    // ================= bogen =================
    let boogInfo = null;
    for (const x of xs) {
      b.begin('Ladderboog', `buitenlat en binnenlat ${t} × 45 over de mal gebogen, klosjes (${klosNaam}) ertussen om de ± ${elk * 200} mm; naden op een lang klosje, verspringend`);
      boogInfo = boog(b, { x0: x, ym, zc: ZC, R, t, hk, elk, lk, maat: LAT, stroken, klosMaat: `45x${hk}`, extraKlos: [...Array.from({ length: VOET }, (_, d) => [d, V.nS - 1 - d]).flat(), ...(trek && x !== xs[0] && x !== xs[nB] ? [-2, -1, 0, 1, 2].flatMap((d) => [trek.s + d, V.nS - 1 - trek.s - d]) : []), ...(steun && x !== xs[0] && x !== xs[nB] ? [-2, -1, 0, 1, 2].flatMap((d) => [steun.s + d, V.nS - 1 - steun.s - d]) : [])] });
      b.eind();
      // boogvoet tegen de binnenkant van de syll: 2 slotbouten M10 per voet
      for (const kant of [-1, 1]) for (const z of [45, 100]) b.bout({ pos: [x + BX / 2, kant < 0 ? 0 : B, z], dir: [0, -kant, 0], klem: 45 + h, d: 10, label: 'syll–boogvoet' });
      // anker aan de binnenkant van de boogvoet boven een poer (spatkracht en opwaaien via de syll naar de poer)
      // (bij een eindboog op de binnenkant van de voet: tegen de binnenkant zit de voetregel van de kopgevel)
      const eind = x === xs[0] || x === xs[nB];
      if (poerX.has(x)) for (const kant of [-1, 1]) {
        const yv = kant < 0 ? yL : yR;
        if (eind) b.beslag({ id: 'fotplatta', pos: [x === 0 ? BX : x, yv + kant * h / 2, 55], n: [x === 0 ? 1 : -1, 0, 0], as: [0, 0, 1], maat: [90, 40, 3], label: 'anker boogvoet op poer', toelichting: 'boogvoet en syll op de betonpoer verankeren (ankerbout of hoekanker)' });
        else b.beslag({ id: 'fotplatta', pos: [x + BX / 2, yv, 55], n: [0, -kant, 0], as: [0, 0, 1], maat: [90, 40, 3], label: 'anker boogvoet op poer', toelichting: 'boogvoet en syll op de betonpoer verankeren (ankerbout of hoekanker)' });
      }
    }

    // ================= gordingen: 45 × 70 plat tegen de binnenkant van de bogen =================
    // rijen om de ± 1 m op een segment met een klosje: de schroeven gaan door de binnenlat in het klosje
    const rijen = gordingRijen(V.nS, rIn);
    const gording = (s) => {
      const f = V.binnenFacet(s, 0);
      const Q = (x, u, w = 0) => [x, f.p[1] + f.tan[1] * u + f.nIn[1] * w, f.p[2] + f.tan[2] * u + f.nIn[2] * w];
      return { f, Q };
    };
    for (const [j, s] of rijen.entries()) {
      const { f, Q } = gording(s);
      const stukken = delen(0, L, cs.slice(1, -1), (j % 2) * 1000);
      for (const [a, c] of stukken) b.deel({ naam: 'Gording', doorsnede: RG, poly: [Q(a, -35), Q(c, -35), Q(c, 35), Q(a, 35)], n: f.nIn, as: [1, 0, 0], lengte: c - a, opmerking: stukken.length > 1 ? 'naad op het hart van een boog' : 'plat tegen de binnenkant van de bogen' });
      for (const xc of cs) {
        const naad = stukken.some(([a, c]) => Math.abs(a - xc) < 1 || Math.abs(c - xc) < 1);
        const dir = f.nIn.map((v) => -v);
        // twee schroeven per gordingstuk door de binnenlat in het klosje
        const plekken = naad ? [[xc - 11.5, -15], [xc - 11.5, 15], [xc + 11.5, -15], [xc + 11.5, 15]] : [[xc - 12, 0], [xc + 12, 0]];
        for (const [x, u] of plekken) b.schroef({ pos: Q(x, u, 45), dir, door: 45, ontvang: t + hk, inslag: Math.min(t + 30, 2 * t + hk - 6), type: 'konstruktionsskruv5', label: 'gording–binnenlat–klosje' });
      }
    }
    // ================= dwarslat (trekband) in elke tussenboog: tegen de zijkant, uiteinden evenwijdig aan de boog =================
    // in de eindbogen niet: daar houden de kopgevel en de deurposten de boog in vorm
    let trekInfo = null;
    if (p.dwarslat && !p.steunrij && !trek) b.aangepast(`Geen dwarslat: tussen 25° en 65° op de boog is geen plek vrij van de gordingen${steun ? ' en onder de steunrij' : ''}.`);
    if (trek) {
      const TREK = ['22x45', '28x45', '45x45'].find((m) => b.cat.zoekDoorsnede(m, MAT[p.materiaal].groepen)) ?? '45x45';
      const tT = parseMaat(TREK).t, pm = (trek.s + 0.5) * V.dphi, rc = (R - t) * Math.cos(V.dphi / 2), rk = R - h / 2;
      const zt = V.opKoord(0, trek.s, rk)[2], z1 = zt - 22.5, z2 = zt + 22.5;
      // uiteinde op het koord van de binnenkant van de buitenlat: de lat ligt tegen klosje en binnenlat
      const yOp = (z) => { const u = (z - ZC - rc * Math.sin(pm)) / Math.cos(pm); return ym - rc * Math.cos(pm) + u * Math.sin(pm); };
      const y1 = yOp(z1), y2 = yOp(z2), lengte = Math.round(B - 2 * y1), hoekK = Math.round((90 - (pm * 180) / Math.PI) * 10) / 10;
      if (Math.abs(zt - p.dwarslatHoogte) > 200) b.aangepast(`Dwarslat op ${Math.round(zt)} mm (i.p.v. ${p.dwarslatHoogte}): hij komt tussen 25° en 65° op de boog, niet in de hoogte van een gording${steun ? ' en onder de ligger van de steunrij' : ''}.`);
      const T = toets.T, nS = T > 1400 ? 3 : 2;
      const a = Math.max(8, Math.min(lk / 2 - 12, 14.5 / Math.cos(pm), 25));
      const us = nS === 3 ? [-a, 0, a] : [-a, a];
      for (const x of xs.slice(1, -1)) {
        const xa = x + BX;
        b.deel({ naam: 'Dwarslat boog', doorsnede: TREK, poly: [[xa, y1, z1], [xa, B - y1, z1], [xa, B - y2, z2], [xa, y2, z2]], n: [1, 0, 0], as: [0, 1, 0], lengte, hoekA: hoekK, hoekB: hoekK, opmerking: `trekband op zijn kant tegen de zijkant van de boog, uiteinden ${nl(hoekK, 1)}° schuin (evenwijdig aan de boog); ${nS} schroeven per kant in het klosje` });
        for (const kant of [-1, 1]) for (const u of us) {
          const q = V.opKoord(xa + tT, trek.s, rk, u);
          b.schroef({ pos: [q[0], kant < 0 ? q[1] : B - q[1], q[2]], dir: [-1, 0, 0], door: tT, ontvang: BX, inslag: 30, type: kskr(tT + 30), label: 'dwarslat–klosje' });
        }
      }
      trekInfo = { zt, TREK, T, nS, lengte };
      if (T > 3 * 750) b.melding('fout', `Dwarslat: trekkracht ${kN(T / 1000)} kN (rekenwaarde) is meer dan 3 schroeven in het klosje houden (± 2,2 kN). Zet de dwarslat lager of de bogen dichter.`, 'dwarslat');
    }

    // ================= steunrijen: palen 95 × 95 met een dubbele langsligger en een zadelklos onder elke tussenboog =================
    // de palen staan midden in een vak (niet in het vlak van een boog of dwarslat), de ligger klemt de paal (slotbouten),
    // korbelen in de lengte; onder elke tussenboog een zadelklos, bovenkant evenwijdig aan de boog
    let steunInfo = null, steunGevel = [];                 // y-midden van de palen in de kopgevel
    if (p.steunrij && !steun) b.aangepast('Geen steunrij: onder de boog is op ± 1/3 van de breedte geen plek vrij van gordingen en dwarslat.');
    if (steun) {
      const Pd = toets.Pmax, q = Pd / hoh, PW = 95, fmdL = 12;
      // eindpalen in de kopgevel (vervangen daar een gevelstijl; de ligger loopt tot in de gevel), daartussen zo weinig
      // mogelijk palen midden in een vak, symmetrisch; ligger 2 × 45 × hL op sterkte en doorbuiging (L/300).
      // Past de paal niet naast de deurposten of de boogvoet, dan net binnen de gevel (ligger-eind 100 mm vrij van de
      // gevelstijlen, eindpaal 30 mm van het schuine eind).
      const dlE = Math.round(ym - (p.deurBreedte + 4) / 2) - 140, yc0 = ym - Math.abs(steun.y);
      const inGevel = yc0 + 92.5 + 70 < dlE && yc0 - 92.5 - 70 > yL + h;
      const xA = inGevel ? 0 : BX + 100, xB = L - xA;
      const x0 = inGevel ? PW / 2 : xA + 30 + PW / 2, x1 = L - x0, MAXV = 4000, E0 = 11000;
      const liggerOk = (Lv, hh) => {
        const I = (2 * 45 * hh ** 3) / 12, W = (2 * 45 * hh * hh) / 6;
        return (q * Lv * Lv) / 8 / W <= fmdL && (5 * (q / 1.4) * Lv ** 4) / (384 * E0 * I) <= Lv / 300;
      };
      const koop = (m) => b.cat.zoekDoorsnede(m, MAT[p.materiaal].groepen) || b.cat.zoekDoorsnede(m, ['tryckimpregnerat']);
      let keus = null;
      for (let n = 0; n <= nB && !keus; n++) {
        const js = [];
        for (let i = 1; i <= n; i++) {
          const ideaal = x0 + (i * (x1 - x0)) / (n + 1);
          js.push(i <= n / 2 ? Math.round((ideaal - BX) / hoh - 0.5) : null);
        }
        if (n % 2 === 1 && nB % 2 === 0) continue;                   // geen vak precies in het midden
        for (let i = 0; i < n; i++) if (js[i] === null) js[i] = i === (n - 1) / 2 ? (nB - 1) / 2 : nB - 1 - js[n - 1 - i];
        if (new Set(js).size < n || js.some((jj) => jj < 1 || jj > nB - 2)) continue;
        const xs2 = [x0, ...js.map((jj) => midden[jj]), x1], Lv = Math.max(...xs2.slice(1).map((x2, i) => x2 - xs2[i]));
        if (Lv > MAXV) continue;
        const hL = [145, 195, 220].filter((hh) => koop(`45x${hh}`)).find((hh) => liggerOk(Lv, hh));
        if (hL) keus = { xP: xs2, hL, Lmax: Lv };
      }
      if (!keus) { const xs2 = [x0, ...midden.slice(1, -1), x1]; keus = { xP: xs2, hL: 220, Lmax: Math.max(...xs2.slice(1).map((x2, i) => x2 - xs2[i])) }; b.melding('fout', `Steunrij: de ligger 2 × 45 × 220 houdt ${kN(Pd / 1000)} kN per boog niet, ook niet met een paal in elk vak.`, 'sterkte.breuk'); }
      const { xP, hL, Lmax } = keus, LIG = `45x${hL}`, k = Lmax / hoh;
      // palen en korbelen 95 × 95: in de gekozen houtsoort, anders geïmpregneerd (staan op de poer)
      const grp = (m) => (b.cat.zoekDoorsnede(m, MAT[p.materiaal].groepen) ? {} : { groepen: ['tryckimpregnerat'] });
      const rPaal = q * Lmax;                                 // rekenwaarde per tussenpaal (N, ± twee halve velden)
      const nBout = Math.max(2, Math.min(3, Math.ceil(rPaal / 7000)));
      const reach = Math.min(450, (hoh - BX) / 2 - PW / 2 - 5), h45 = PW * Math.SQRT2;
      for (const kant of [-1, 1]) {
        const yc = ym + kant * Math.abs(steun.y), y0 = yc - PW / 2;
        const zTop = Math.min(V.zBinnen(yc - 92.5), V.zBinnen(yc + 92.5)) - 40, zOnder = zTop - hL;
        b.begin(kant < 0 ? 'Steunrij links' : 'Steunrij rechts', `palen 95 × 95 tussen een dubbele ligger 2 × ${LIG.replace('x', ' × ')} (slotbouten M12), korbelen in de lengte; zadelklos onder elke tussenboog`);
        // ligger: twee balken; naden midden tussen twee palen met een lasplaat aan de buitenkant (verspringend)
        for (const [i, yb] of [[0, yc - 92.5], [1, yc + PW / 2]]) {
          const off = (a, c) => Math.max(reach + 350, (c - a) / 4);   // lasplaat vrij van de korbelen
          const naden = xP.slice(1).map((x2, i2) => [xP[i2], x2]).filter(([a, c]) => c - a - off(a, c) >= 400).map(([a, c]) => (i === 0 ? a + off(a, c) : c - off(a, c)));
          const stukken = delen(xA, xB, naden);
          for (const [a, c] of stukken) b.blok({ naam: 'Ligger steunrij', doorsnede: LIG, ...grp(LIG), ...(inGevel ? {} : { afschuin: { richting: [0, 0, -1], maat: 60 } }), min: [a, yb, zOnder], max: [c, yb + 45, zTop], opmerking: `op zijn kant, ${inGevel ? 'tot in de kopgevels (klemt de paal in de gevel)' : 'van kopgevel tot kopgevel'}${stukken.length > 1 ? '; naad op ± 1/4 van een veld (verspringend), lasplaat aan de buitenkant' : ''}` });
          for (const [, c] of stukken.slice(0, -1)) {
            const yl = i === 0 ? yb - 45 : yb + 45;
            b.blok({ naam: 'Lasplaat ligger', doorsnede: LIG, ...grp(LIG), min: [c - 300, yl, zOnder], max: [c + 300, yl + 45, zTop], opmerking: 'over de naad, buiten tegen de ligger' });
            for (const dx of [-220, -120, 120, 220]) for (const dz of [hL / 3, (2 * hL) / 3]) b.bout({ pos: [c + dx, i === 0 ? yl : yl + 45, zOnder + dz], dir: [0, i === 0 ? 1 : -1, 0], klem: 90, d: 12, label: 'lasplaat–ligger' });
          }
        }
        if (inGevel) steunGevel.push(yc);
        for (const xc of xP) {
          const eindP = xc === xP[0] || xc === xP[xP.length - 1];
          b.blok({ naam: 'Paal steunrij', doorsnede: '95x95', ...grp('95x95'), min: [xc - PW / 2, y0, 0], max: [xc + PW / 2, y0 + PW, zTop], opmerking: !eindP ? 'op een paalvoet op een betonpoer, bovenkant gelijk met de ligger' : inGevel ? 'in de kopgevel (in plaats van een gevelstijl), buitenkant gelijk met de gevel; op een paalvoet op een betonpoer, de voetregel sluit er aan beide kanten op aan' : 'tegen de binnenkant van de kopgevel, op een paalvoet op een betonpoer' });
          b.beslag({ id: 'stolpsko', pos: [xc, yc, 0], n: [0, 0, -1], as: [1, 0, 0], maat: [150, 150, 5], label: 'paalvoet', toelichting: 'op de betonpoer (ankerstaaf ingegoten)' });
          const xBout = inGevel && eindP ? xc + (xc < L / 2 ? 5 : -5) : xc;   // ≥ 4·d van het ligger-eind in de gevel
          for (let n2 = 0; n2 < nBout; n2++) b.bout({ pos: [xBout, y0 - 45, zOnder + ((n2 + 1) * hL) / (nBout + 1)], dir: [0, 1, 0], klem: 45 + PW + 45, d: 12, label: 'ligger–paal–ligger' });
          // korbelen naar beide kanten (in het vlak van de paal, tussen de liggers)
          if (reach >= 200) for (const kk of [-1, 1]) {
            const xFace = kk > 0 ? xc + PW / 2 : xc - PW / 2;
            if ((kk < 0 && xFace - reach < xA + 20) || (kk > 0 && xFace + reach > xB - 20)) continue;
            korbeel(b, { naam: 'Korbeel steunrij', maat: '95x95', extra: grp('95x95'), hoek: [xFace, y0, zTop], paal: [0, 0, -1], balk: [kk, 0, 0], r: reach, n: [0, 1, 0], opmerking: 'paalhout; één uiteinde verticaal, één horizontaal (gelijk met de bovenkant ligger)' });
            b.schroef({ paar: true, pos: [kk > 0 ? xc - PW / 2 : xc + PW / 2, yc, zTop - reach + h45 / 2], dir: [kk, 0, 0], door: PW, ontvang: 80, inslag: 60, type: 'konstruktionsskruv6', label: 'paal–korbeel' });
            b.bout({ pos: [xFace + kk * (reach - h45 / 2 - 40), y0 - 45, zTop - Math.min(70, hL / 2)], dir: [0, 1, 0], klem: 45 + PW + 45, d: 10, label: 'ligger–korbeel–ligger' });
          }
        }
        // zadelklos onder elke tussenboog: onderkant op de ligger, bovenkant langs het binnenvlak van de boog
        const sS = kant < 0 ? steun.s : V.nS - 1 - steun.s, f = V.binnenFacet(sS, 0), du = Math.max(10, Math.min(25, lk / 2 - 10));
        const ya = yc - 92.5, yb2 = yc + 92.5;
        const knik = Array.from({ length: V.nS + 1 }, (_, i) => V.P(0, rIn, i * V.dphi)).filter((q2) => q2[1] > ya + 1 && q2[1] < yb2 - 1).map((q2) => [q2[1], q2[2]]);
        const boven = [[ya, V.zBinnen(ya)], ...knik, [yb2, V.zBinnen(yb2)]].sort((a, c) => c[0] - a[0]);
        for (const x of xs.slice(1, -1)) {
          b.deel({ naam: 'Zadelklos', doorsnede: '45x195', poly: [[x, ya, zTop], [x, yb2, zTop], ...boven.map(([yy, zz]) => [x, yy, zz])], n: [1, 0, 0], as: [0, 1, 0], lengte: 185, opmerking: 'uit 45 × 195, bovenkant evenwijdig aan de boog; op de ligger geschroefd, schuin in de boog' });
          for (const yy of [yc - 70, yc + 70]) { const zz = V.zBinnen(yy) - 1; b.schroef({ pos: [x + BX / 2, yy, zz], dir: [0, 0, -1], door: zz - zTop, ontvang: 45, inslag: 60, type: kskr(zz - zTop + 60), label: 'zadelklos–ligger (van boven, vóór de boog erop)' }); }
          // twee schuine schroeven vanaf de zijkanten door de binnenlat in het klosje
          const dIn = f.nIn.map((v) => -v), c3 = Math.sqrt(1 - 0.3 ** 2);
          for (const [sx, u] of [[1, -du], [-1, du]]) {
            const F = [x, f.p[1] + f.tan[1] * u, f.p[2] + f.tan[2] * u];
            const start = [sx > 0 ? x + 3 : x + BX - 3, F[1] + f.nIn[1] * 30, F[2] + f.nIn[2] * 30];
            const dir = norm([sx * 0.3, dIn[1] * c3, dIn[2] * c3]);
            const door = 30 / c3 + t / c3, inslag = 20 / c3;
            b.schroef({ pos: start, dir, door, ontvang: hk, inslag, type: kskr(door + inslag), label: 'zadelklos–binnenlat–klosje (schuin)' });
          }
        }
        b.eind();
        steunInfo = { inGevel, k, hL, LIG, n: xP.length, Lmax, zTop, Pd, rPaal, nBout, reach };
      }
      b.artikel('betongplint', 2 * xP.length, `${2 * xP.length} poeren ø200 onder de palen van de steunrijen, tot onder de vorstgrens; paalvoet met ankerstaaf ingieten`);
      b.buiging({ naam: `Ligger steunrij 2 × ${LIG.replace('x', ' × ')}`, L: Lmax, t: hL, w: 45, n: 2, P: (q * Lmax) / 2 / 1.5, fmd: fmdL });
    }

    // y-bereik van de gordingen in het gevelvlak (stijlen eronder of ernaast)
    const gordingY = rijen.map((s) => { const { Q } = gording(s); const ys = [Q(0, -35), Q(0, 35), Q(0, -35, 45), Q(0, 35, 45)].map((q) => q[1]); return { s, y0: Math.min(...ys), y1: Math.max(...ys), Q }; });

    // ================= oprolbare zijwand: klemregel buiten op de bogen (± 1 m hoog), folie op een rolbuis =================
    // de regel ligt op een segment met een klosje (schroeven door de buitenlat in het klosje), zo dicht mogelijk bij 1 m
    const klosSeg = klosSegmenten(V.nS, elk).filter((s) => s < (V.nS - 1) / 2);
    const sR = klosSeg.reduce((a, s) => (Math.abs(V.opKoord(0, s, R)[2] - 1000) < Math.abs(V.opKoord(0, a, R)[2] - 1000) ? s : a), klosSeg[0]);
    const buitenFacet = (s) => {
      const pm = (s + 0.5) * V.dphi, nOut = [0, -Math.cos(pm), Math.sin(pm)], tan = [0, Math.sin(pm), Math.cos(pm)];
      const Q = (x, u, w = 0) => { const o = V.opKoord(x, s, R); return [x, o[1] + tan[1] * u + nOut[1] * w, o[2] + tan[2] * u + nOut[2] * w]; };
      return { nOut, tan, Q };
    };
    const rolRijen = rol ? [sR, V.nS - 1 - sR] : [];
    let hRol = 0;
    for (const [j, s] of rolRijen.entries()) {
      const { nOut, Q } = buitenFacet(s);
      hRol = Math.min(Q(0, -35)[2], Q(0, 35)[2]) - ZC;
      const stukken = delen(0, L, cs.slice(1, -1), j * 1000);
      for (const [a, c] of stukken) b.deel({ naam: 'Klemregel zijwand', doorsnede: RG, poly: [Q(a, -35), Q(c, -35), Q(c, 35), Q(a, 35)], n: nOut, as: [1, 0, 0], lengte: c - a, opmerking: `plat op de buitenkant van de bogen; dakfolie en bovenrand van de rolfolie in het klemprofiel${stukken.length > 1 ? '; naad op het hart van een boog' : ''}` });
      for (const xc of cs) {
        const naad = stukken.some(([a, c]) => Math.abs(a - xc) < 1 || Math.abs(c - xc) < 1);
        const plekken = naad ? [[xc - 11.5, -15], [xc - 11.5, 15], [xc + 11.5, -15], [xc + 11.5, 15]] : [[xc - 12, 0], [xc + 12, 0]];
        for (const [x, u] of plekken) b.schroef({ pos: Q(x, u, 45), dir: nOut.map((v) => -v), door: 45, ontvang: t + hk, inslag: Math.min(t + 30, 2 * t + hk - 6), type: 'konstruktionsskruv5', label: 'klemregel–buitenlat–klosje' });
      }
      b.bekleding({ naam: 'Klemprofiel zijwand', poly: [Q(0, -15, 45.5), Q(L, -15, 45.5), Q(L, 15, 45.5), Q(0, 15, 45.5)], n: nOut, as: [1, 0, 0], t: 8, kleur: '#b9bdc1', kg: 0 });
    }

    // ================= kopgevels: voetregel, stijlen, deurposten, bovendorpel, deur, gevelbekleding =================
    const deurBlad = p.deurBreedte, dl = Math.round(ym - (deurBlad + 4) / 2), dr = dl + deurBlad + 4;
    const z0d = 80;
    // de deur moet onder de boog (en de gordingen) passen: bovendorpel 70 + 30 vrij
    const vrijBoven = (y) => {
      let z = V.zBinnen(y);
      for (const g of gordingY) if (y >= g.y0 - 1 && y <= g.y1 + 1) z = Math.min(z, g.Q(0, -35, 45)[2], g.Q(0, 35, 45)[2]);
      return z;
    };
    let deurH = p.deurHoogte;
    const maxH = Math.floor(Math.min(vrijBoven(dl - 140), vrijBoven(dr + 140)) - 100 - z0d - 3);
    if (maxH < deurH) {
      if (maxH < 1500) b.melding('fout', `De deur past niet onder de boog: hooguit ${maxH} mm hoog bij ${deurBlad} mm breed. Maak de tunnel breder of de deur smaller.`);
      else b.aangepast(`Deurblad ${maxH} mm hoog (i.p.v. ${deurH}): hoger past niet onder de boog bij ${deurBlad} mm breed.`);
      deurH = Math.max(1200, maxH);
    }
    const z1d = z0d + deurH, zo = z1d + 3;                // onderkant bovendorpel
    // luik boven de deur: kopregel 45 × 45 tegen de boog (of gording), luik tussen bovendorpel en kopregel
    let zTop = Infinity;
    for (let y = dl; y <= dr; y += 10) zTop = Math.min(zTop, vrijBoven(y));
    const zK0 = Math.floor(zTop - 2 - 45), luikH = zK0 - (zo + 70) - 4;
    if (p.gevelluik && luikH < 200) b.aangepast(`Geen luik boven de deuren: tussen deur en boog is maar ${Math.max(0, Math.round(luikH))} mm (min. 200). Maak de deur lager of de tunnel breder.`);
    const luik = p.gevelluik && luikH >= 200;
    // stijlafstand: gevelstijl 45 × 70 (45 in de windrichting) op wind; deurposten dubbel
    const qp = WIND_QP[p.wind] ?? 0.55, Hst = V.zBinnen(dl - 140) - 70;
    // zelfde rekenregel als b.buiging: puntlast-equivalent 0,625·q·L in het midden, factor 1,5 en L/200
    // gevelstijlen: 45 × 70 plat in de gevel of 45 × 95 op zijn kant (95 diep, naar binnen)
    const stijlP = (a) => 0.625 * ((qp * 0.85 * a) / 1000) * Hst;
    const stijlOk = (a, t, w) => (1.5 * stijlP(a) * Hst) / 4 / ((w * t * t) / 6) <= 12 && (stijlP(a) * Hst ** 3) / (48 * 9000 * ((w * t ** 3) / 12)) <= Hst / 200;
    const afstand = (t, w) => { let a = 600; while (a > 300 && !stijlOk(a, t, w)) a -= 25; return a; };
    const sp70 = afstand(45, 70), sp95 = afstand(95, 45);
    // de lichtste oplossing (hout per meter gevel), en 45 × 70 alleen als die het haalt
    const diep = !stijlOk(sp70, 45, 70) || (95 * 45) / sp95 < (70 * 45) / sp70;
    const sp = diep ? sp95 : sp70;
    const SW = diep ? 45 : 70;                           // breedte van een gewone gevelstijl in het gevelvlak
    const stijlBoven = (y0, y1) => {
      // bovenkant: onder een gording (evenwijdig aan de gording) of tegen het binnenvlak van de boog
      for (const g of gordingY) if (y1 > g.y0 + 0.5 && y0 < g.y1 - 0.5) {      // (deels) onder een gording: onder de gording door
        const { Q } = g, a = Q(0, -35, 45), c = Q(0, 35, 45);
        const zOp = (y) => a[2] + ((y - a[1]) * (c[2] - a[2])) / (c[1] - a[1]);
        return [zOp(y0), zOp(y1), true, g, zOp];
      }
      return [V.zBinnen(y0), V.zBinnen(y1), false];
    };
    // schuif een stijl opzij als hij half onder een gording valt
    const vrijeY = (y) => {
      for (let k = 0; k < 40; k++) {
        const g = gordingY.find((q) => y + SW > q.y0 + 0.5 && y < q.y1 - 0.5 && !(y >= q.y0 - 0.5 && y + SW <= q.y1 + 0.5));
        if (!g) return y;
        y = y + SW / 2 < (g.y0 + g.y1) / 2 ? g.y0 - SW - 1 : g.y1 + 1;
      }
      return y;
    };
    const gevels = [{ xg: 0, nx: -1, naam: 'Kopgevel voor' }, { xg: L - BX, nx: 1, naam: 'Kopgevel achter' }];
    for (const g of gevels) {
      const { xg } = g, xm = xg + BX / 2, xBuiten = g.nx < 0 ? 0 : L;
      b.begin(g.naam, `voetregel en stijlen ${diep ? '45 × 95 op zijn kant' : '45 × 70'} in het vlak van de eindboog, dubbele deurposten 45 × 70, bovendorpel; stijlen om de ≤ ${sp} mm`);
      // voetregel; langer dan een standaardlengte: twee stukken met de naad onder de binnenste deurpost links
      const naad = yR - yL > MAXL ? dl - 35 : null;
      // bij een paal van de steunrij in de gevel: de voetregel sluit aan beide kanten op de paal aan
      const grenzen = [yL, ...(naad ? [naad, naad] : []), ...steunGevel.flatMap((yc) => [yc - 47.5, yc + 47.5]), yR].sort((a, c) => a - c);
      const vrStukken = []; for (let i = 0; i < grenzen.length; i += 2) vrStukken.push([grenzen[i], grenzen[i + 1]]);
      for (const [a, c] of vrStukken) b.blok({ naam: 'Voetregel kopgevel', doorsnede: RG, min: [xg, a, 0], max: [xg + BX, c, 70], opmerking: `op zijn kant tussen de boogvoeten, op de fundering verankerd${naad ? '; naad onder de deurpost' : ''}` });
      for (const [y, d] of [[yL + 40, -1], [yR - 40, 1]]) b.schroef({ paar: true, pos: [xm, y, 70], dir: norm([0, d * 0.8, -0.6]), door: 50, ontvang: h, inslag: 40, type: 'konstruktionsskruv5', label: 'voetregel–boogvoet (schuin)' });
      for (const y of [dl - 70, dr + 70]) b.beslag({ id: 'fotplatta', pos: [xg + (g.nx < 0 ? BX : 0), y, 35], n: [-g.nx, 0, 0], as: [0, 1, 0], maat: [90, 40, 3], label: 'anker voetregel op poer', toelichting: 'voetregel kopgevel onder de deurpost op de betonpoer verankeren' });
      // stijlen: vaste deurposten (dubbel) en daartussen gelijkmatig tot de boogvoet
      const vast = [dl - 140, dl - 70, dr, dr + 70];
      const ys = [];
      const vul = (a, c) => { const n = Math.ceil((c - a) / sp - 1e-9); for (let q = 1; q < n; q++) ys.push(vrijeY(a + (q * (c - a)) / n - SW / 2)); };
      // tussen boogvoet en deurposten; de paal van de steunrij (met de ligger ernaast, 185 breed) telt als stijl
      const vakken = [[yL, dl - 140], [dr + 140, yR]].flatMap(([a, c]) => {
        const st = steunGevel.filter((yc) => yc > a && yc < c).sort((u, w) => u - w), uit = []; let a2 = a;
        for (const yc of st) { uit.push([a2, yc - 92.5]); a2 = yc + 92.5; }
        return [...uit, [a2, c]];
      });
      for (const [a, c] of vakken) vul(a, c);
      const stijl = (y, zb, naam, sw = 70) => {
        const y1 = y + sw, [zg0, zg1, onderGording, gd, zOp] = stijlBoven(y, y1);
        let za = zg0, zc2 = zg1;
        const poly = [[xg, y, zb], [xg, y1, zb], [xg, y1, zc2], [xg, y, za]];
        const hoek = (Math.atan2(Math.abs(zc2 - za), sw) * 180) / Math.PI;
        // half onder een gording: ingekeept – het vrije deel loopt door tot de boog (tweede convexe vorm)
        const vrij = gd && !(y >= gd.y0 - 0.5 && y1 <= gd.y1 + 0.5) ? (y < gd.y0 ? [y, gd.y0] : [gd.y1, y1]) : null;
        // 45 × 95 op zijn kant: zijvlak bij y, 95 diep naar binnen, schuine bovenkant via verschuif aan de achterkant
        const x0 = g.nx < 0 ? xg : xg + BX - 95;
        const kop = sw === 45 ? b.deel({ naam, doorsnede: '45x95', poly: [[x0, y, zb], [x0 + 95, y, zb], [x0 + 95, y, za], [x0, y, za]], n: [0, 1, 0], as: [0, 0, 1], verschuif: [[0, 0, 0], [0, 0, 0], [0, 0, zc2 - za], [0, 0, zc2 - za]], lengte: Math.max(za, zc2) - zb, hoekB: Math.round(hoek * 10) / 10, opmerking: `op zijn kant (95 diep, naar binnen), bovenkant ${nl(hoek, 1)}° schuin ${onderGording ? 'onder de gording' : 'tegen de boog'}` }) : b.deel({ naam, doorsnede: RG, poly, n: [1, 0, 0], as: [0, 0, 1], lengte: (vrij ? Math.max(V.zBinnen(vrij[0]), V.zBinnen(vrij[1])) : Math.max(za, zc2)) - zb, hoekB: Math.round(hoek * 10) / 10, opmerking: vrij ? `ingekeept voor de gording, rest ${nl(hoek, 1)}° schuin tegen de boog` : `bovenkant ${nl(hoek, 1)}° schuin ${onderGording ? 'onder de gording' : 'tegen de boog'}` });
        if (vrij && sw === 70) {
          const [fa, fb] = vrij;
          const st = b.deel({ naam, doorsnede: RG, poly: [[xg, fa, zOp(fa)], [xg, fb, zOp(fb)], [xg, fb, V.zBinnen(fb)], [xg, fa, V.zBinnen(fa)]], n: [1, 0, 0], as: [0, 0, 1], lengte: 1 });
          st.vervolgVan = kop;
          if (fa === y) za = V.zBinnen(y); else zc2 = V.zBinnen(y1);
        }
        const idx = ruimteIndex(b.delen);                // voor de schroefzoeker hieronder
        // onder: van onderaf door de voetregel of bovendorpel; boven: twee schuine schroeven in boog of gording
        const lbl = zb > 100 ? 'bovendorpel–stijl' : 'voetregel–stijl';
        if (zb < 100 && naad > y && naad < y1) for (const yy of [y + 17, y1 - 17]) b.schroef({ pos: [xm, yy, zb - 70], dir: [0, 0, 1], door: 70, ontvang: 1000, inslag: 70, type: kskr(140), label: lbl });
        else b.schroef({ paar: true, pos: [xm, y + sw / 2, zb - 70], dir: [0, 0, 1], door: 70, ontvang: 1000, inslag: 70, type: kskr(140), label: lbl });
        for (const [yy, d, zt] of [[y, 1, za], [y1, -1, zc2]]) {
                    // zoek een hoogte en hoek waarbij de hele schroef in hout zit en de punt in boog of gording
          // dunne latten (stukjes lat als klosje): ook een kortere schroef proberen, de punt blijft dan in de binnenlat
          const doel = /lat boog|Gording|Klosje/, hout = /lat boog|Gording|Klosje|stijl|Deurpost/;
          const pad = (pos, q, n) => [...Array(n)].map((_, k) => pos.map((v, i) => v + q[i] * (3 + k * 2)));
          const op = (pt, re, tol) => idx.kandidaten(pt, tol).some((x) => re.test(x.naam) && binnen(x, pt, tol));
          const past = (p0, q, n) => { const pts = pad(p0, q, n); return op(pts[pts.length - 1], doel, -2) && op(pts[1], /stijl|Deurpost/, -2) && pts.every((pt) => op(pt, hout, 0.6)); };
          let pos = [xm, yy, zt - 40], dir = norm([0, d * 0.45, 0.89]), n = 38;
          const zoekt = () => {
            for (const nn of [38, 28]) {
              for (const dz of [40, 32, 50, 25, 60, 18]) for (const [a, c] of [[0.45, 0.89], [0.7, 0.71], [0.6, 0.8], [0.8, 0.6], [0.3, 0.95], [0.1, 0.99]]) {
                const p0 = [xm, yy, zt - dz], q = norm([0, d * a, c]);
                if (past(p0, q, nn)) { pos = p0; dir = q; n = nn; return; }
              }
              // geen ruimte vanaf de zijkant (deels onder een gording, steile voet): schuin vanaf de binnenkant van de stijl
              for (const dz of [40, 30, 50, 60, 20, 10]) for (const [a, c] of [[0.5, 0.87], [0.35, 0.94], [0.65, 0.76]]) {
                const p0 = [g.nx < 0 ? xg + BX : xg, yy + d * 15, zt - dz], q = norm([g.nx < 0 ? -a : a, 0, c]);
                if (past(p0, q, nn)) { pos = p0; dir = q; n = nn; return; }
              }
            }
          };
          zoekt();
          b.schroef({ pos, dir, door: n === 38 ? 46 : 36, ontvang: n === 38 ? 45 : 30, inslag: n === 38 ? 35 : 22, type: 'konstruktionsskruv5', label: onderGording ? 'stijl–gording (schuin)' : 'stijl–boog (schuin)' });
        }
      };
      for (const y of vast) stijl(y, 70, Math.abs(y - (dl - 70)) < 0.5 || Math.abs(y - dr) < 0.5 ? 'Deurpost' : 'Gevelstijl naast de deur');
      for (const y of ys) stijl(y, 70, 'Gevelstijl', SW);
      // dubbele deurposten aan elkaar
      for (const y of [dl - 140, dr + 140]) for (const z of [400, 1200, Math.min(2000, zo - 200)]) b.schroef({ pos: [xm, y, z], dir: [0, y < ym ? 1 : -1, 0], door: 70, ontvang: 70, inslag: 50, type: kskr(120), label: 'dubbele deurpost' });
      // bovendorpel tussen de deurposten, stijlen erboven tot de boog
      b.blok({ naam: 'Bovendorpel', doorsnede: RG, min: [xg, dl, zo], max: [xg + BX, dr, zo + 70], opmerking: 'op zijn kant tussen de deurposten' });
      for (const [y, d] of [[dl - 70, 1], [dr + 70, -1]]) b.schroef({ paar: true, pos: [xm, y, zo + 35], dir: [0, d, 0], door: 70, ontvang: dr - dl, inslag: 60, type: 'konstruktionsskruv5', label: 'deurpost–bovendorpel' });
      if (!luik) {
        const boven = [];
        { const n = Math.ceil((dr - dl) / sp - 1e-9); for (let q = 1; q < n; q++) boven.push(vrijeY(dl + (q * (dr - dl)) / n - 35)); }
        for (const y of boven) if (Math.min(...stijlBoven(y, y + 70).slice(0, 2)) - (zo + 70) > 100) stijl(y, zo + 70, 'Gevelstijl boven de deur');   // kort: 45 × 70 volstaat
      } else {
        // vaste kopregel 45 × 45 tussen de deurposten, tegen de boog/gording; het luik hangt eraan
        b.blok({ naam: 'Kopregel luik', doorsnede: '45x45', min: [xg, dl, zK0], max: [xg + BX, dr, zK0 + 45], opmerking: 'tussen de deurposten, onder de boog; scharnieren van het luik erop' });
        // de deurpost kan schuin onder boog of gording eindigen: schroef zo hoog als hij aan de buitenkant nog hout heeft
        const posten = b.delen.filter((x) => x.naam === 'Deurpost');
        for (const [y, d] of [[dl - 70, 1], [dr + 70, -1]]) {
          // (onder een gording ingekeept: dan iets naar binnen beginnen, in het vrije deel van de post)
          const plek = [0, 4, 8, 12].flatMap((dy) => [22.5, 18, 14, 10].map((dz) => [dy, zK0 + dz])).find(([dy, zz]) => posten.some((x) => binnen(x, [xm, y + d * (dy + 1), zz], -0.5))) ?? [0, zK0 + 22.5];
          b.schroef({ pos: [xm, y + d * plek[0], plek[1]], dir: [0, d, 0], door: 70 - plek[0], ontvang: dr - dl, inslag: 60, type: 'konstruktionsskruv5', label: 'deurpost–kopregel luik' });
        }
      }
      b.eind();
      if (luik) {
        const ua = dl + 2, ub = dr - 2, za = zo + 70 + 3, zb = zK0 - 1, xIn = xBuiten - g.nx * BX;
        b.begin(`Gevelluik (klepraam) ${ub - ua} × ${zb - za}`, `kader 45 × 45 verlijmd en geschroefd, ${bek.omschrijving} aan de binnenkant, scharnieren boven aan de kopregel, uitzetter onder`);
        for (const [a, c] of [[ua, ua + 45], [ub - 45, ub]]) b.blok({ naam: 'Luikstijl', doorsnede: '45x45', min: [xg, a, za], max: [xg + BX, c, zb] });
        for (const [naam, z0] of [['Luikregel onder', za], ['Luikregel boven', zb - 45]]) {
          b.blok({ naam, doorsnede: '45x45', min: [xg, ua + 45, z0], max: [xg + BX, ub - 45, z0 + 45] });
          for (const [y, d] of [[ua, 1], [ub, -1]]) b.schroef({ pos: [xm, y, z0 + 22.5], dir: [0, d, 0], door: 45, ontvang: 45, inslag: 35, type: 'konstruktionsskruv5', label: 'luikstijl–luikregel (+ lijm)' });
          b.lijmen(2);
        }
        b.lijmLijn([xm, ua + 45, za], [xm, ua + 45, zb]); b.lijmLijn([xm, ub - 45, za], [xm, ub - 45, zb]);
        b.bekleding({ naam: `${bek.naam} luik`, poly: [[xIn, ua, za], [xIn, ub, za], [xIn, ub, zb], [xIn, ua, zb]], n: [-g.nx, 0, 0], as: [0, 1, 0], t: bek.t, kleur: bek.kleur, doorzicht: bek.doorzicht, kg: ((ub - ua) * (zb - za) * (bek.kgM2 ?? 1)) / 1e6 });
        for (const y of [ua + 110, ub - 110]) b.beslag({ id: 'fonstergangjarn', pos: [xBuiten, y, zb + 1], n: [g.nx, 0, 0], as: [0, 0, 1], draaias: [0, 1, 0], pen: [xBuiten, y, zb + 1], maat: [90, 30, 2], label: 'luikscharnier', toelichting: 'buiten, blad op de luikregel en de kopregel' });
        b.beslag({ id: 'stormhake', pos: [xIn, ym, za], n: [-g.nx, 0, 0], as: [0, 0, 1], maat: [140, 20, 4], label: 'luikuitzetter (stormhaak)', toelichting: 'binnen, haak aan de luikregel, oog op de bovendorpel' });
        b.eind();
      }
      kasdeur(b, { xBuiten, nx: g.nx, dl, deurBlad, z0: z0d, z1: z1d, bekleding: bek });
      // gevelbekleding (convexe stukken: links en rechts van de deur, boven de deur)
      const vlak = (pts) => b.bekleding({ naam: `${bek.naam} kopgevel`, poly: pts.map(([y, z]) => [xBuiten, y, z]), n: [g.nx, 0, 0], as: [0, 1, 0], t: bek.t, kleur: bek.kleur, doorzicht: bek.doorzicht, kg: 0 });
      const boogPunten = (ya, yb) => {                  // buitenkant van de boog tussen ya en yb (van links naar rechts)
        const uit = []; const n = 24;
        for (let q = 0; q <= n; q++) { const y = ya + ((yb - ya) * q) / n; uit.push([y, V.zBuiten(y)]); }
        return uit;
      };
      const pa = dl - 35, pb = dr + 35, y0g = ym - R, y1g = ym + R;
      vlak([[y0g, 0], [pa, 0], ...boogPunten(y0g, pa).reverse(), [y0g, ZC]].filter((q, i, l) => i === 0 || Math.hypot(q[0] - l[i - 1][0], q[1] - l[i - 1][1]) > 0.5));
      vlak([[pb, 0], [y1g, 0], [y1g, ZC], ...boogPunten(pb, y1g).reverse().slice(1)].filter((q, i, l) => i === 0 || Math.hypot(q[0] - l[i - 1][0], q[1] - l[i - 1][1]) > 0.5));
      vlak([[pa, luik ? zK0 + 22.5 : zo + 35], [pb, luik ? zK0 + 22.5 : zo + 35], ...boogPunten(pa, pb).reverse()]);
    }

    // ================= dakbekleding: folie of kanaalplaat over de bogen =================
    const Rb = R + 0.5;
    for (let s = 0; s < V.nS; s++) {
      if (rolRijen.includes(s)) continue;                 // daar ligt de klemregel
      const a = V.hoek(s), c = V.hoek(s + 1), P = (x, phi) => [x, ym - Rb * Math.cos(phi), ZC + Rb * Math.sin(phi)];
      b.bekleding({ naam: rol && (s < sR || s > V.nS - 1 - sR) ? 'Kasfolie zijwand (oprolbaar)' : `${bek.naam} dak`, poly: [P(0, a), P(L, a), P(L, c), P(0, c)], n: [0, -Math.cos((a + c) / 2), Math.sin((a + c) / 2)], as: [1, 0, 0], t: bek.t, kleur: bek.kleur, doorzicht: bek.doorzicht, kg: 0 });
    }
    const boogM = Math.PI * R;                             // booglengte buitenkant
    let m2;
    if (p.bekleding === 'folie') {
      // folie over de syll heen en aan de buitenkant van de syll in het klemprofiel; onderrand ingegraven
      for (const kant of [-1, 1]) if (!rol) {
        const yb = kant < 0 ? 0 : B;
        b.bekleding({ naam: 'Kasfolie over de syll', poly: [[0, kant < 0 ? 0 : B - 45, 145.5], [L, kant < 0 ? 0 : B - 45, 145.5], [L, kant < 0 ? 45 : B, 145.5], [0, kant < 0 ? 45 : B, 145.5]], n: [0, 0, 1], as: [1, 0, 0], t: 1, kleur: bek.kleur, doorzicht: bek.doorzicht, kg: 0 });
        b.bekleding({ naam: 'Kasfolie langs de syll', poly: [[0, yb, 0], [L, yb, 0], [L, yb, 146], [0, yb, 146]], n: [0, kant, 0], as: [1, 0, 0], t: 1, kleur: bek.kleur, doorzicht: bek.doorzicht, kg: 0 });
        b.bekleding({ naam: 'Klemprofiel syll', poly: [[0, yb + kant, 60], [L, yb + kant, 60], [L, yb + kant, 90], [0, yb + kant, 90]], n: [0, kant, 0], as: [1, 0, 0], t: 8, kleur: '#b9bdc1', kg: 0 });
      }
      if (rol) for (const kant of [-1, 1]) {
        // rolbuis op de syll (gesloten stand), slinger aan het achtereind, oogschroeven voor het koord (zigzag)
        const ys = kant < 0 ? 28 : B - 28, yb = kant < 0 ? 0 : B, { tan, Q } = buitenFacet(kant < 0 ? sR : V.nS - 1 - sR);
        b.beslag({ id: 'rolbuis', aantal: 0, pos: [L / 2, ys, 145], n: [0, 0, 1], as: [1, 0, 0], maat: [L, 32, 32], kleur: '#c9ccd0', label: 'rolbuis Ø 32', toelichting: 'onderrand van de rolfolie eromheen getaped; ligt dicht op de syll' });
        b.beslag({ id: 'rolslinger', pos: [L + 30, ys, 145], n: [0, 0, 1], as: [0, 1, 0], maat: [40, 40, 6], label: 'oprolslinger', toelichting: 'op het eind van de rolbuis, hoog en laag ophangen met de haak aan de eindboog' });
        for (const xc of cs) {
          b.beslag({ id: 'oogschroef', pos: [xc, yb, 100], n: [0, kant, 0], as: [0, 0, 1], maat: [20, 20, 3], label: 'oogschroef koord (syll)' });
          b.beslag({ id: 'oogschroef', pos: Q(xc, -35, 22.5), n: tan.map((v) => -v), as: [1, 0, 0], maat: [20, 20, 3], label: 'oogschroef koord (klemregel)' });
        }
      }
      const rolBoog = rol ? hRol + 300 : 0;                  // rolfolie: van de syll tot in het klemprofiel + 300 om op te rollen
      const gevelM2 = 2 * ((Math.PI * R * R) / 2 + 2 * R * ZC + 0.6 * 2 * R) / 1e6;
      // dakfolie uit één stuk van een koopbare rolbreedte, ± 0,5 m extra rondom (in de grond, om de eindbogen)
      const dakW = rol ? boogM - 2 * rolBoog + 2 * 150 : boogM + 2 * (145 + 150 + 45), dakB = dakW + 1000;
      const rolB = FOLIE_B.find((w) => w >= dakB) ?? Math.ceil(dakB / 1000) * 1000;
      const dakL = Math.ceil((L + 1000) / 500) * 500;
      const restM2 = rol ? (2 * (rolBoog + 150) * (L + 200)) / 1e6 : 0;      // rolfolie: twee stroken
      m2 = (rolB * dakL) / 1e6 + restM2 + gevelM2;
      const eindBoog = 2 * (boogM + 2 * ZC), deurKader = 2 * (2 * deurH + deurBlad + 200), syll = 2 * L, voet = 2 * 2 * rIn;
      const prof = (eindBoog + deurKader + syll + voet) / 1000;
      b.artikel('kasfolie', Math.ceil(m2), `dak uit één stuk ${nl(rolB / 1000, 1)} × ${nl(dakL / 1000, 1)} m (rolbreedte; ± 0,5 m extra rondom om in te graven en om de eindbogen te slaan)${restM2 > 0 ? `, rolfolie zijwanden ${nl(restM2, 1)} m²` : ''}, kopgevels ${nl(gevelM2, 1)} m²`);
      b.artikel('klemprofiel', Math.ceil(prof), 'op de buitenkant van de syll, rond de eindbogen, langs de voetregel en rond de deuropening; om de 300 mm geschroefd');
      b.artikel('zigzagveer', Math.ceil(prof + eindBoog / 1000 + (rol ? (2 * L) / 1000 : 0)), `één per profiel, twee op de eindbogen (dak- en gevelfolie)${rol ? ' en op de klemregels (dak- en rolfolie)' : ''}`);
      if (rol) {
        b.artikel('rolbuis', Math.ceil((2 * L) / 1000), 'twee zijwanden, insteekbuizen op lengte');
        const koord = 2 * nB * Math.hypot(hoh, hRol) * 1.2;
        b.artikel('rolkoord', Math.ceil(koord / 50000), `± ${Math.round(koord / 1000)} m: zigzag tussen de oogschroeven op syll en klemregel, over de rolfolie`);
      }
      b.artikel('hotspottape', Math.ceil(((nB + 1) * boogM) / 25000), 'op de buitenkant van elke boog onder de folie');
    } else {
      // dak: platen van PC_B breed, kanalen langs de boog; elke plaat over k vakken, naad (H-profiel) midden op een boog
      const k = Math.max(1, Math.floor((PC_B - BX / 2) / hoh)), naden = [];
      for (let i = k; i < nB; i += k) naden.push(cs[i]);
      const grenzen = [0, ...naden, L], breedtes = grenzen.slice(1).map((c, i) => c - grenzen[i]);
      // van syll tot syll; langer dan 7 m: twee lengtes (zo kort mogelijk samen, naad dicht bij de kruin) met een horizontale naad
      const Lb = boogM + 2 * ZC, plaatL = (l) => PC_L.find((x) => x >= l) ?? PC_L[PC_L.length - 1];
      const stukken = Lb <= PC_L[PC_L.length - 1] ? [plaatL(Lb)]
        : PC_L.flatMap((a) => PC_L.filter((c) => c >= a && a + c >= Lb).map((c) => [a, c])).sort((x, y) => x[0] + x[1] - y[0] - y[1] || x[1] - x[0] - (y[1] - y[0]))[0];
      const gezaagd = breedtes.filter((w) => w < PC_B - 30).length;
      const lTekst = stukken.length > 1 ? `(${PC_B} × ${stukken[0]} + ${PC_B} × ${stukken[1]})` : `${PC_B} × ${stukken[0]}`;
      // kopgevels: verticale stroken van PC_B, hoogte tot onder de boog
      const nStrook = Math.ceil((2 * R) / PC_B), gevelL = plaatL(ZC + R), nGevel = 2 * nStrook;
      const dakM2 = (breedtes.length * PC_B * stukken.reduce((x, y) => x + y, 0)) / 1e6, gevelM2 = (nGevel * PC_B * gevelL) / 1e6;
      m2 = dakM2 + gevelM2;
      const prof = (naden.length * Lb + (stukken.length > 1 ? breedtes.length * PC_B : 0) + 2 * (boogM + 2 * ZC) + 2 * L + 2 * (2 * deurH + deurBlad) + 2 * 2 * R + 2 * (nStrook - 1) * (ZC + R)) / 1000;
      b.artikel('kanaalplaat10', Math.ceil(m2), `dak ${breedtes.length} × ${lTekst} (${k} vakken per plaat${gezaagd ? `, ${gezaagd} in de breedte gezaagd` : ''}${stukken.length > 1 ? ', horizontale naad op een gording' : ''}), kopgevels ${nGevel} platen ${PC_B} × ${gevelL}; kanalen langs de boog, verticaal in de gevel`);
      b.artikel('pcprofiel', Math.ceil(prof), `H-profiel op de ${naden.length} plaatnaden (op een boog)${stukken.length > 1 ? ' en de horizontale naad' : ''} en in de gevel, U-profiel + anti-stoftape aan de randen`);
      b.artikel('plaatschroef', Math.ceil((m2 * 6) / 100), '± 6 schroeven per m², gat 2 mm groter voorboren (uitzetten)');
      b.infoRegel('Kanaalplaat', `${PC_B} breed over ${k} vakken van ${Math.round(hoh)} mm; naden met een H-profiel op ${naden.length} bogen, op de andere bogen door de plaat geschroefd`);
      if (Math.PI * R + 2 * ZC > 7000) b.melding('info', `Kanaalplaat: de boog is ${nl((Math.PI * R + 2 * ZC) / 1000, 1)} m lang (van syll tot syll); langer dan 7 m: twee platen met een horizontale naad (H-profiel) op een gording in de kruin.`);
    }

    // ================= windverband: kruislings in de eindvakken, tussen de gordingen, aan de binnenkant =================
    let stripM = 0, nStrip = 0;
    const strip = (pa, pc, label) => {
      const d = [pc[0] - pa[0], pc[1] - pa[1], pc[2] - pa[2]], Ls = Math.hypot(...d), m = pa.map((v, i) => (v + pc[i]) / 2);
      const nn = norm([0, ym - m[1], ZC - m[2]]);
      b.beslag({ id: 'windverband', aantal: 0, pos: m, n: nn, as: norm(d), maat: [Ls, 40, 2], label, toelichting: 'aan de binnenkant van de bogen, strak gespannen, ± 10 kamnagels per eind' });
      stripM += Ls / 1000; nStrip++;
    };
    const grensHoek = [0.12, ...rijen.map((s) => V.hoek(s + 0.5)), Math.PI - 0.12].sort((a2, c2) => a2 - c2);
    const marge = (40 + 10) / rIn;
    for (const [xa, xb] of [[xs[0] + 1, xs[1] + BX - 1], [xs[nB - 1] + 1, xs[nB] + BX - 1]]) {
      for (let k = 0; k + 1 < grensHoek.length; k++) {
        const a = grensHoek[k] + (k ? marge : 0), c = grensHoek[k + 1] - (k + 1 < grensHoek.length - 1 ? marge : 0);
        if (c - a < 0.15 || (a < Math.PI / 2 && c > Math.PI / 2)) continue;   // niet over de kruin (daar zit een gording)
        // van de binnenrand van de ene boog naar de rand van de volgende (vrij van het gevelstijlwerk)
        const xa2 = xa < xs[1] ? xs[0] + BX - 3 : xs[nB - 1] + BX - 3, xb2 = xa < xs[1] ? xs[1] + 3 : xs[nB] + 3;
        strip(V.opBinnen(xa2, a), V.opBinnen(xb2, c), 'windverbandstrip');
        strip(V.opBinnen(xa2, c), V.opBinnen(xb2, a), 'windverbandstrip');
      }
    }
    b.artikel('windverband', Math.ceil(stripM / 10), `${nStrip} strips, ${nl(stripM, 1)} m: kruislings in de eindvakken tussen syll, gordingen en kruin`);
    b.artikel('kamnagel', Math.ceil((nStrip * 2 * 10 + 50) / 250), '± 10 kamnagels per stripeind');

    // ================= sterkte, verankering =================
    const r = toets;
    (b.sterkte ??= []).push({ naam: `Ladderboog 2 × ${t} × 45 met klosjes ${hk} (${h} hoog) om de ${Math.round(hoh)} mm (${r.naam})`, L: 2 * R, soort: 'boog', P: Math.round((r.sk * 2 * R * hoh) / 1000), n: 1, doorbuiging: r.doorbuiging, max: r.max, sigma: Math.round(r.sigma * 10) / 10, fmd: Math.round(r.fmd * 10) / 10, ok: r.sigma <= r.fmd && r.doorbuiging <= r.max });
    if (r.doorbuiging > r.max) b.melding('let op', `Sterkte: de boog vervormt ${Math.round(r.doorbuiging)} mm onder asymmetrische sneeuw (grens ${Math.round(r.max)} mm). Hogere klosjes of bogen dichter bij elkaar helpt.`, 'sterkte.doorbuiging');
    b.buiging({ naam: `Gevelstijl ${diep ? '45 × 95 op zijn kant' : '45 × 70'} om de ${sp} mm op wind (qp ${nl(qp)} kN/m²)`, L: Hst, t: diep ? 95 : 45, w: diep ? 45 : 70, n: 1, P: stijlP(sp) });
    let G = 0;
    for (const d of b.delen) G += (volume(d) * 1e-9 * b.cat.dichtheid(d.groep) * 9.81) / 1000;
    G += (m2 * bek.kgM2 * 9.81) / 1000;
    const Up = Math.max(0, 1.5 * qp * 0.8 * ((L * B) / 1e6) - 0.9 * G), nAnker = 2 * poerX.size + 4, nPoer = 2 * poerX.size + 4;
    if (Up / nAnker > 2.0) b.melding('let op', `Opwaaien: ${kN(Up)} kN netto opwaarts op ${nAnker} ankers (${kN(Up / nAnker)} kN per stuk): gebruik zwaardere ankers en grotere poeren (≥ 0,1 m³), of een poer onder elke boogvoet.`);
    b.artikel('betongplint', nPoer, `${nPoer} poeren ø200: onder ${stPoer === 2 ? 'elke tweede boogvoet' : 'elke boogvoet'} (syll) en onder de deurposten (voetregel kopgevel), tot onder de vorstgrens`);

    // ================= maten, info, meldingen, stappen =================
    for (const d of b.delen) d.afwerkFactor = 1;
    const Ztop = ZC + R;
    b.maat('voor', [0, 0, 0], [0, B, 0], 'h', 'onder', 0);
    b.maat('voor', [0, ym, 0], [0, ym, Ztop], 'v', 'rechts', 0);
    b.maat('voor', [0, dl, z0d], [0, dr, z0d], 'h', 'onder', 1);
    b.maat('voor', [0, dl - 140, z0d], [0, dl - 140, z1d], 'v', 'links', 0);
    b.maat('zij', [0, 0, 0], [L, 0, 0], 'h', 'onder', 0);
    for (let k = 1; k < xs.length; k++) b.maat('boven', [cs[k - 1], -150, 0], [cs[k], -150, 0], 'h', 'onder', 0);
    b.tekst('voor', [0, ym, ZC + rIn / 2], `R ${Math.round(R)}`);

    const vloer = (L * B) / 1e6, deurM2 = (2 * deurBlad * deurH) / 1e6;
    b.infoRegel('Buitenmaat', `${Math.round(L)} × ${Math.round(B)} mm, hoogte ${Math.round(Ztop + bek.t)} mm (halve cirkel, R ${Math.round(R)} buiten)`);
    b.infoRegel('Bogen', `${nB + 1} ladderbogen om de ${Math.round(hoh)} mm: buiten- en binnenlat ${t} × 45, klosjes ${klosNaam} om de ± ${Math.round(elk * (R - h / 2) * V.dphi)} mm${elk > 1 ? `, onderaan${trek ? ' en bij de dwarslat' : ''} om de ± ${Math.round((R - h / 2) * V.dphi)} mm (grootste dwarskracht)` : ''}, ${h} mm hoog; binnenstraal ${Math.round(rIn)} mm`);
    b.infoRegel('Latten', `${t} mm dik (± r/120, koud te buigen), ${stroken} per ${LAT.replace('x', ' × ')} gerept op de tafelzaag; per lat ${boogInfo.stukken[0]} stuk(ken), naden midden op een klosje`);
    const sneeuwTekst = r.winter === 'staan' ? `sneeuw sk ${nl(r.sk, 1)} kN/m² blijft liggen (cilinderdak: μ1 0,8 gelijkmatig, μ3 ${nl(r.mu3, 1)} asymmetrisch)`
      : r.winter === 'vegen' ? `sneeuw ≤ ${nl(SVEGEN, 1)} kN/m² op het dak (vegen; volle sneeuwlast zou sk ${nl(r.sk, 1)} zijn)` : 'geen sneeuw (folie eraf in de winter)';
    b.infoRegel('Belasting', `${sneeuwTekst}; wind qp ${nl(r.qp)} kN/m²`);
    if (r.winter === 'vegen') b.melding('let op', `Sneeuw vegen: de ladderboog is gerekend op hooguit ± 10 cm natte of 20 cm verse sneeuw (${nl(SVEGEN, 1)} kN/m²), niet op de volle sneeuwlast (sk ${nl(r.sk, 1)} kN/m²). Veeg de tunnel na elke sneeuwbui schoon (zachte bezem${p.bekleding === 'folie' ? ', van binnen tegen de folie kloppen), of haal de folie er in de winter af.' : ').'}`, 'winter');
    else if (r.winter === 'folieEraf') b.melding('let op', 'Folie eraf: zonder folie draagt de tunnel geen sneeuw van betekenis; haal de folie eraf vóór de eerste sneeuw en span hem in het voorjaar opnieuw (nieuwe folie of voorzichtig opgerold).', 'winter');
    b.infoRegel('Boog', `maatgevend ${r.naam}: ${nl(r.sigma, 1)} / ${nl(r.fmd, 1)} N/mm², spatkracht ± ${kN(Math.abs(r.Hk) / 1000)} kN per boogvoet (karakteristiek)`);
    if (trekInfo) b.infoRegel('Dwarslat', `${trekInfo.TREK.replace('x', ' × ')} op zijn kant in elke tussenboog, ${Math.round(trekInfo.zt)} mm boven de grond (${nl(trekInfo.lengte / 1000, 2)} m): trekkracht ± ${kN(trekInfo.T / 1000)} kN (rekenwaarde), ${trekInfo.nS} schroeven per kant`);
    if (steunInfo) b.infoRegel('Steunrij', `2 rijen palen 95 × 95 op ± 1/3 van de breedte, per rij 2 ${steunInfo.inGevel ? 'in' : 'tegen'} de kopgevels${steunInfo.n > 2 ? ` en ${steunInfo.n - 2} ertussen` : ''} (ligger overspant ≤ ${nl(steunInfo.Lmax / 1000, 1)} m), dubbele ligger 2 × ${steunInfo.LIG.replace('x', ' × ')} op ${Math.round(steunInfo.zTop)} mm, zadelklos onder elke tussenboog; ± ${kN(steunInfo.Pd / 1000)} kN per boog, ± ${kN(steunInfo.rPaal / 1000)} kN per paal (rekenwaarde), ${steunInfo.nBout} slotbouten M12 per paal`);
    b.infoRegel('Gordingen', `${rijen.length} rijen 45 × 70 aan de binnenkant van de bogen`);
    const luikM2 = luik ? (2 * (deurBlad - 4 - 90) * (luikH - 90)) / 1e6 : 0, rolM2 = rol ? (2 * L * hRol) / 1e6 : 0, ventM2 = deurM2 + luikM2 + rolM2;
    b.infoRegel('Ventilatie', `${[`twee deuren ${nl(deurM2, 1)} m²`, luik ? `twee luiken ${nl(luikM2, 2)} m²` : '', rol ? `oprolbare zijwanden ${nl(rolM2, 1)} m² (tot ${Math.round(hRol + ZC)} mm hoog)` : ''].filter(Boolean).join(', ')}: samen ${Math.round((ventM2 / vloer) * 100)} % van de vloer`);
    b.infoRegel('Verankering', `${nPoer} poeren (${stPoer === 2 ? `om de twee bogen, ${Math.round(2 * hoh)} mm` : 'onder elke boog'} en onder de deurposten), ${nAnker} ankers; opwaaien ± ${kN(Up / nAnker)} kN per anker, eigen gewicht ± ${kN(G)} kN`);
    b.infoRegel('Mal', `straal ${Math.round(rIn)} mm (binnenkant boog): klossen om de 300 mm op een vlakke vloer of OSB; binnenlat ertegen, klosjes, buitenlat erover`);
    if (ventM2 / vloer < 0.15) b.melding('info', `Ventilatie: de openingen zijn samen ${Math.round((ventM2 / vloer) * 100)} % van het vloeroppervlak (gangbaar 15–25 %). ${p.bekleding === 'folie' && !rol ? 'Oprolbare zijwanden helpen het meest.' : 'Zet in de zomer de deuren open; een ventilator of schaduwdoek helpt tegen hitte.'}`);
    b.melding('info', 'Doorrekening vereenvoudigd (Eurocode-achtig, indicatief): tweescharnierboog met gelijkmatige en asymmetrische sneeuw (cilinderdak) en wind. Laat bij twijfel een constructeur meekijken.');
    b.melding('info', `Fundering: betonpoeren onder de syll (${stPoer === 2 ? 'onder elke tweede boogvoet' : 'onder elke boogvoet'}) en onder de deurposten, of een doorlopende betonband; waterpas en haaks (diagonalen gelijk). De syll en de boogvoet erboven zijn op elke poer verankerd; de andere boogvoeten zitten met twee slotbouten aan de syll, die de spatkracht en het opwaaien naar de poeren brengt.`);
    if (p.materiaal === 'gran') b.melding('info', 'Onbehandeld vuren: in de warme, vochtige kas rot het zonder behandeling in een paar jaar. Verf of olie alles vóór de montage (ook de kopse kanten), en neem de syll en de voetregels liever geïmpregneerd: die liggen op de grond.', 'hout');
    if (p.bekleding === 'folie') b.melding('info', 'Kasfolie: span de folie op een warme, windstille dag (krimpt in de kou), eerst langs de syll aan één kant, dan over de tunnel en in het profiel aan de andere kant, daarna de eindbogen. Anti-hotspottape op de bogen; folie gaat ± 4–5 jaar mee.');
    else b.melding('info', 'Kanaalplaat 10 mm: koud gebogen (min. straal ± 1750 mm), UV-zijde naar buiten, kanalen langs de boog; bovenkant dichtplakken met anti-stoftape, onderkant met geperforeerde tape.');

    b.stap(`Maak de mal: teken op een vlakke vloer (of OSB-platen) een halve cirkel met straal ${Math.round(rIn)} mm plus de rechte voeten (${ZC} mm), schroef om de 300 mm een klos op de lijn (aan de binnenkant).`);
    b.stap(`Rip de latten: ${stroken} stroken ${t} mm uit elke ${LAT.replace('x', ' × ')} (tafelzaag, blad 45 hoog) en zaag de klosjes (${klosNaam}) op lengte; onder een naad een lang klosje (150). Lat op lengte volgens de zaaglijst.`);
    b.stap(`Maak elke boog op de mal: buig de binnenlat tegen de klossen (stuik midden op een klosje), schroef de klosjes erop (2 schroeven; in de onderste ${VOET} segmenten${trekInfo ? ' en rond de dwarslat' : ''} op elk segment een klosje), buig de buitenlat erover en schroef hem van buiten in elk klosje. Na een paar dagen op de mal houdt de boog zijn vorm.${trekInfo ? ` Schroef bij de tussenbogen de dwarslat (${trekInfo.TREK.replace('x', ' × ')}) nog op de mal tegen de zijkant, ${trekInfo.nS} schroeven per kant in het klosje op ${Math.round(trekInfo.zt)} mm hoogte: dan houdt de boog ook bij het rechtzetten zijn vorm.` : ''}`);
    b.stap(`Stort de poeren (${stPoer === 2 ? 'onder elke tweede boogvoet' : 'onder elke boogvoet'} en onder de deurposten) en leg de syll aan beide zijden waterpas en haaks; naden met een lasplaat aan de binnenkant.`);
    b.stap('Zet de bogen overeind tegen de binnenkant van de syll (2 slotbouten M10 per voet), stel ze loodrecht en zet ze tijdelijk vast met latten. Veranker de boogvoeten.');
    if (steunInfo) b.stap(`Steunrijen: stort ${2 * steunInfo.n} poeren onder de palen (paalvoet met ankerstaaf), zet de palen 95 × 95 erop (de eerste en de laatste ${steunInfo.inGevel ? 'in de kopgevel, in plaats van een gevelstijl' : 'tegen de binnenkant van de kopgevel'}) en bout aan beide kanten de ligger (2 × ${steunInfo.LIG.replace('x', ' × ')}, bovenkant op ${Math.round(steunInfo.zTop)} mm) om de paal (${steunInfo.nBout} slotbouten M12); naden op ± 1/4 van een veld, verspringend, met een lasplaat. Zet de korbelen erin, schroef op de ligger onder elke tussenboog een zadelklos (van boven) en, als de boog erop staat, twee schuine schroeven door de binnenlat in het klosje.`);
    b.stap(`Schroef de gordingen plat tegen de binnenkant van de bogen (2 schroeven per boog) en span de windverbandstrips kruislings in de eindvakken.${rol ? ` Schroef aan beide zijden een klemregel 45 × 70 plat op de buitenkant van de bogen, onderkant op ${Math.round(hRol + ZC)} mm (2 schroeven per boog in het klosje).` : ''}`);
    b.stap('Maak de kopgevels: voetregel tussen de boogvoeten, dubbele deurposten, bovendorpel en gevelstijlen tot onder de boog of gording (bovenkant schuin, twee schuine schroeven).');
    b.stap(p.bekleding === 'folie'
      ? (rol
        ? 'Plak anti-hotspottape op de bogen. Schroef de klemprofielen op de klemregels, de eindbogen, de voetregels en rond de deuren. Span de dakfolie van klemregel tot klemregel en klem hem met de zigzagveer; daarna de gevelfolie. Klem de rolfolie met een tweede veer in hetzelfde profiel op de klemregel, tape de onderrand om de rolbuis, zet de slinger erop en span het koord zigzag tussen de oogschroeven.'
        : 'Plak anti-hotspottape op de bogen. Schroef de klemprofielen op de syll, de eindbogen, de voetregels en rond de deuren. Span de dakfolie en klem hem met de zigzagveer; daarna de gevelfolie.')
      : 'Buig de kanaalplaten over de bogen (kanalen langs de boog, platen van 2100 breed over een paar vakken, naden met een H-profiel midden op een boog), U-profiel aan de randen. Schroef om de ± 300 mm met EPDM-ring, gaten 2 mm groter.');
    b.stap(`Maak de twee deuren (raamwerk 45 × 70 met Z-schoren, ${bek.omschrijving}) en hang ze met paumelles aan de deurposten; greep en overvalsluiting erop.${luik ? ' Maak de luiken (kader 45 × 45, verlijmd) en hang ze met twee raamscharnieren aan de kopregel; uitzetter binnen.' : ''}`);
  },
};

/** De ontwerpen in dit bestand (voor het register in index.js). */
export const ontwerpen = [tunnelkas];
