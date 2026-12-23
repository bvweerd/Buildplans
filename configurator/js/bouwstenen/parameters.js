// Parameters die in veel ontwerpen terugkomen: één definitie, zodat labels, volgorde en groepen overal gelijk zijn.
//   getal('hoogte', 'Hoogte', 400, 1200, 750)          → schuifje in mm (groep Afmetingen, stap 10)
//   houtsoortParameter(HOUT_BUITEN)                     → keuze 'materiaal' (tabel: waarde → {label, groepen})
//   bevMatParameter('varmforzinkad')                    → keuze 'bevMat' (RVS A2 / C4 thermisch verzinkt [/ RVS A4])
//   afwerkingParameter('traolja')                       → keuze 'afwerking' (opties uit de catalogus)

/** Getal in mm (schuifje), standaard in de groep Afmetingen met stap 10. */
export const getal = (id, label, min, max, standaard, extra = {}) => ({ id, label, groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min, max, stap: 10, standaard, ...extra });

/** Keuze uit doorsneden ('22x95' → label '22 × 95 mm'), standaard in de groep Materiaal. */
export const maatKeuze = (/** @type {string} */ id, /** @type {string} */ label, /** @type {string} */ standaard, /** @type {string[]} */ opties, groep = 'Materiaal') =>
  ({ id, label, groep, type: 'keuze', standaard, opties: opties.map((m) => ({ waarde: m, label: m.replace('x', ' × ') + ' mm' })) });

/** Houtsoorten voor buiten: geïmpregneerd of onbehandeld vuren (de groepen in volgorde van voorkeur). */
export const HOUT_BUITEN = {
  tryck: { label: 'Geïmpregneerd (tryckimpregnerat)', groepen: ['tryckimpregnerat', 'trall'] },
  gran: { label: 'Onbehandeld vuren (verven/oliën)', groepen: ['konstruktionsvirke', 'panel', 'trall_gran', 'lakt'] },
};

/** Buiten met bekleding (ytterpanel): geïmpregneerd of onbehandeld, panel in beide (zandbak, spaljé, insectenhotel, kanorek). */
export const HOUT_BUITEN_PANEL = {
  tryck: { label: 'Geïmpregneerd (tryckimpregnerat)', groepen: ['tryckimpregnerat', 'trall', 'panel'] },
  gran: { label: 'Onbehandeld vuren (verven)', groepen: ['konstruktionsvirke', 'panel', 'trall_gran', 'lakt'] },
};

/** Als HOUT_BUITEN_PANEL, maar onbehandeld ook met trall (palletbank, containerberging, kleine tafels, afkortzaagtafel). */
export const HOUT_BUITEN_TRALL = {
  tryck: { label: 'Geïmpregneerd (tryckimpregnerat)', groepen: ['tryckimpregnerat', 'trall', 'panel'] },
  gran: { label: 'Onbehandeld vuren (verven)', groepen: ['konstruktionsvirke', 'panel', 'trall', 'trall_gran', 'lakt'] },
};

/**
 * Keuze van de houtsoort uit een tabel {waarde: {label, groepen}}; het ontwerp leest de groepen met tabel[p.materiaal].
 * @param {Record<string, {label: string, groepen: string[]}>} [tabel]
 */
export function houtsoortParameter(tabel = HOUT_BUITEN, standaard = 'tryck', extra = {}) {
  return { id: 'materiaal', label: 'Houtsoort', groep: 'Materiaal', type: 'keuze', standaard, opties: Object.entries(tabel).map(([waarde, m]) => ({ waarde, label: m.label })), ...extra };
}

/**
 * Materiaal van schroeven en bouten. De standaard staat bovenaan; `a4`: ook RVS A4 (kust); `rvs`: eigen label voor
 * RVS A2 (bv. de reden waarom het aanbevolen is).
 */
export function bevMatParameter(standaard = 'rvs_a2', { a4 = false, rvs = 'RVS A2' } = {}) {
  const opties = [{ waarde: 'rvs_a2', label: rvs }, ...(a4 ? [{ waarde: 'rvs_a4', label: 'RVS A4 (kust)' }] : []), { waarde: 'varmforzinkad', label: 'C4 / thermisch verzinkt' }];
  const i = opties.findIndex((o) => o.waarde === standaard);
  return { id: 'bevMat', label: 'Bevestiging', groep: 'Materiaal', type: 'keuze', standaard, opties: [opties[i], ...opties.filter((_, j) => j !== i)] };
}

/** Afwerking (olie, lak, beits …; de opties komen uit catalogus/afwerking_se.yaml).
 * @returns {import('../typen').ParameterDef} */
export const afwerkingParameter = (standaard = 'mobelolja', extra = {}) => ({ id: 'afwerking', label: 'Afwerking', groep: 'Materiaal', type: 'afwerking', standaard, ...extra });

/** Schroefsoort bij een lengte: houtschroef (buiten: trallskruv) tot 60 mm, daarboven konstruktionsskruv 5 of 6. */
export const schroefType = (L, buiten = false) => (L <= 60 ? (buiten ? 'trallskruv' : 'traskruv') : L <= 120 ? 'konstruktionsskruv5' : 'konstruktionsskruv6');

/** Sneeuwzones: karakteristieke sneeuwlast op de grond sk (kN/m²). Zweden: kaart in BFS 2024:6, figuur 4:2 (1,0–5,5). */
export const SNEEUWZONES = [
  { waarde: '0.7', label: 'Nederland / België (0,7 kN/m²)' },
  { waarde: '1.5', label: 'Zweden zuid en kust: zone 1–1,5 (1,5 kN/m²)' },
  { waarde: '2.0', label: 'Zweden: zone 2 (2,0 kN/m²)' },
  { waarde: '2.5', label: 'Zweden: zone 2,5, bv. Karlstad, Hagfors (2,5 kN/m²)' },
  { waarde: '3.0', label: 'Zweden: zone 3 (3,0 kN/m²)' },
  { waarde: '3.5', label: 'Zweden: zone 3,5 (3,5 kN/m²)' },
  { waarde: '4.5', label: 'Zweden: zone 4–4,5, bergen en noorden (4,5 kN/m²)' },
  { waarde: '5.5', label: 'Zweden: zone 5,5, noordelijk binnenland (5,5 kN/m²)' },
];
/** Sneeuwlast op de grond sk in kN/m²: waarde als tekst ('2.5'). */
export const sneeuwParameter = (standaard = '2.5', extra = {}) => ({ id: 'sneeuw', label: 'Sneeuwlast op de grond (sk)', groep: 'Belasting', type: 'keuze', standaard, opties: SNEEUWZONES, hint: 'zoek je plaats op de sneeuwkaart van Boverket (BFS 2024:6) of vraag je kommun', ...extra });

/**
 * Rekenbasis voor kassen. Eurocode (BFS 2024:6): gebouw, referentieperiode 50 jaar, γ 1,5 op sneeuw en wind. EN 13031-1 (kassen)
 * rekent met een kortere ontwerplevensduur: kleinere karakteristieke sneeuw (Gumbel, V 0,5) en wind (cprob, EN 1991-1-4
 * (4.2), K 0,2 en n 0,5: 15 jaar 0,86, 5 jaar 0,73) en een factor KFI op γ. Klasse A: bekleding die vervorming van het frame niet verdraagt (glas, stijve platen):
 * ook bruikbaarheid (doorbuiging) toetsen; klasse B: bekleding die het wel verdraagt (folie), alleen sterkte. A15/B15:
 * 15 jaar, CC1 (KFI 0,9); B5: 5 jaar, CC0 (KFI 0,8), alleen voor tunnels met een beperkte levensduur. Factoren voor
 * sneeuwvariatie en KFI uit de Duitse NA (DIN EN 13031-1:2021), Zweedse NA onbekend.
 */
export const KASNORM = {
  ec: { naam: 'Eurocode (50 jaar)', label: 'Eurocode, zoals een gebouw (50 jaar)', s: 1, w: 1, kfi: 1 },
  a15: { naam: 'EN 13031-1 klasse A15 (15 jaar)', label: 'EN 13031-1 kas klasse A15 (15 jaar, stijve bekleding)', s: 0.79, w: 0.86, kfi: 0.9 },
  b15: { naam: 'EN 13031-1 klasse B15 (15 jaar)', label: 'EN 13031-1 kas klasse B15 (15 jaar)', s: 0.79, w: 0.86, kfi: 0.9 },
  b5: { naam: 'EN 13031-1 klasse B5 (5 jaar)', label: 'EN 13031-1 klasse B5 (5 jaar, tijdelijke tunnel)', s: 0.59, w: 0.73, kfi: 0.8 },
};
/** Rekenbasis van een kas (standaard Eurocode). */
export const kasNorm = (p) => KASNORM[p.norm] ?? KASNORM.ec;
/** Keuze rekenbasis: Eurocode plus de gegeven EN 13031-1-klassen. */
export const normParameter = (klassen, hint) => ({ id: 'norm', label: 'Rekenbasis', groep: 'Belasting', type: 'keuze', standaard: 'ec', hint, opties: ['ec', ...klassen].map((k) => ({ waarde: k, label: KASNORM[k].label })) });

/** Stuwdruk qp (kN/m²) per ligging, tot ± 5 m hoog: terreintype III (beschut, tuin), II (open) en 0 (zeekust), vb tot 26–27 m/s. */
export const WIND_QP = { beschut: 0.4, tuin: 0.55, open: 0.75, kust: 1 };
/** Ligging (wind); met beschut ook 'beschut' (bos, dicht bebouwd rondom). */
export const windParameter = ({ beschut = false, standaard = 'tuin' } = {}) => ({ id: 'wind', label: 'Ligging (wind)', groep: 'Belasting', type: 'keuze', standaard, opties: [...(beschut ? [{ waarde: 'beschut', label: 'beschut: in het bos of rondom bebouwd, niet bij de kust (qp 0,40 kN/m²)' }] : []), { waarde: 'tuin', label: 'tuin, tussen bebouwing/bomen (qp 0,55 kN/m²)' }, { waarde: 'open', label: 'open veld of aan een meer (qp 0,75 kN/m²)' }, { waarde: 'kust', label: 'aan zee of op de kale berg (qp 1,00 kN/m²)' }] });
