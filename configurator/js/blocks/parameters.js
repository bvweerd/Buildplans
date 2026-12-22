// Parameters die in veel ontwerpen terugkomen: één definitie, zodat labels, volgorde en groepen overal gelijk zijn.
//   getal('hoogte', 'Hoogte', 400, 1200, 750)          → schuifje in mm (groep Afmetingen, stap 10)
//   houtsoortParameter(HOUT_BUITEN)                     → keuze 'materiaal' (tabel: waarde → {label, groepen})
//   bevMatParameter('varmforzinkad')                    → keuze 'bevMat' (RVS A2 / C4 thermisch verzinkt [/ RVS A4])
//   afwerkingParameter('traolja')                       → keuze 'afwerking' (opties uit de catalogus)

/** Getal in mm (schuifje), standaard in de groep Afmetingen met stap 10. */
export const number = (id, label, min, max, defaultValue, extra = {}) => ({ id, label, group: 'Dimensions', type: 'number', unit: 'mm', min, max, step: 10, defaultValue, ...extra });

/** Keuze uit doorsneden ('22x95' → label '22 × 95 mm'), standaard in de groep Materiaal. */
export const sizeChoice = (/** @type {string} */ id, /** @type {string} */ label, /** @type {string} */ defaultValue, /** @type {string[]} */ options, group = 'Material') =>
  ({ id, label, group, type: 'choice', defaultValue, options: options.map((m) => ({ value: m, label: m.replace('x', ' × ') + ' mm' })) });

/** Houtsoorten voor buiten: geïmpregneerd of onbehandeld vuren (de groepen in volgorde van voorkeur). */
export const WOOD_OUTSIDE = {
  treated: { label: 'Pressure-treated (pressure-treated)', groups: ['pressureTreated', 'deckingBoards'] },
  spruce: { label: 'Untreated spruce (paint/oil)', groups: ['structural', 'panel', 'deckingBoards_spruce', 'batten'] },
};

/** Buiten met bekleding (ytterpanel): geïmpregneerd of onbehandeld, panel in beide (zandbak, spaljé, insectenhotel, kanorek). */
export const WOOD_OUTSIDE_PANEL = {
  treated: { label: 'Pressure-treated (pressure-treated)', groups: ['pressureTreated', 'deckingBoards', 'panel'] },
  spruce: { label: 'Untreated spruce (paint)', groups: ['structural', 'panel', 'deckingBoards_spruce', 'batten'] },
};

/** Als HOUT_BUITEN_PANEL, maar onbehandeld ook met trall (palletbank, containerberging, kleine tafels, afkortzaagtafel). */
export const WOOD_OUTSIDE_DECKING_BOARDS = {
  treated: { label: 'Pressure-treated (pressure-treated)', groups: ['pressureTreated', 'deckingBoards', 'panel'] },
  spruce: { label: 'Untreated spruce (paint)', groups: ['structural', 'panel', 'deckingBoards', 'deckingBoards_spruce', 'batten'] },
};

/**
 * Keuze van de houtsoort uit een tabel {waarde: {label, groepen}}; het ontwerp leest de groepen met tabel[p.materiaal].
 * @param {Record<string, {label: string, groups: string[]}>} [tableData]
 */
export function speciesParameter(tableData = WOOD_OUTSIDE, defaultValue = 'treated', extra = {}) {
  return { id: 'material', label: 'Wood species', group: 'Material', type: 'choice', defaultValue, options: Object.entries(tableData).map(([value, m]) => ({ value, label: m.label })), ...extra };
}

/**
 * Materiaal van schroeven en bouten. De standaard staat bovenaan; `a4`: ook RVS A4 (kust); `rvs`: eigen label voor
 * RVS A2 (bv. de reden waarom het aanbevolen is).
 */
export function fixMatParameter(defaultValue = 'stainless_a2', { a4 = false, stainless = 'Stainless A2' } = {}) {
  const options = [{ value: 'stainless_a2', label: stainless }, ...(a4 ? [{ value: 'stainless_a4', label: 'Stainless A4 (coast)' }] : []), { value: 'hotDipGalvanised', label: 'C4 / hot-dip galvanised' }];
  const i = options.findIndex((o) => o.value === defaultValue);
  return { id: 'fixMat', label: 'Fasteners', group: 'Material', type: 'choice', defaultValue, options: [options[i], ...options.filter((_, j) => j !== i)] };
}

/** Afwerking (olie, lak, beits …; de opties komen uit catalogus/afwerking_se.yaml).
 * @returns {import('../types').ParameterDef} */
export const finishParameter = (defaultValue = 'furnitureOil', extra = {}) => ({ id: 'finish', label: 'Finish', group: 'Material', type: 'finish', defaultValue, ...extra });

/** Schroefsoort bij een lengte: houtschroef (buiten: trallskruv) tot 60 mm, daarboven konstruktionsskruv 5 of 6. */
export const screwType = (L, outside = false) => (L <= 60 ? (outside ? 'deckScrew' : 'woodScrew') : L <= 120 ? 'structuralScrew5' : 'structuralScrew6');

/** Sneeuwzones: karakteristieke sneeuwlast op de grond sk (kN/m²). Zweden: kaart in BFS 2024:6, figuur 4:2 (1,0–5,5). */
export const SNOW_ZONES = [
  { value: '0.7', label: 'Netherlands / Belgium (0,7 kN/m²)' },
  { value: '1.5', label: 'Sweden south and coast: zone 1–1.5 (1,5 kN/m²)' },
  { value: '2.0', label: 'Sweden: zone 2 (2,0 kN/m²)' },
  { value: '2.5', label: 'Sweden: zone 2.5, e.g. Karlstad, Hagfors (2,5 kN/m²)' },
  { value: '3.0', label: 'Sweden: zone 3 (3,0 kN/m²)' },
  { value: '3.5', label: 'Sweden: zone 3.5 (3,5 kN/m²)' },
  { value: '4.5', label: 'Sweden: zone 4–4.5, mountains and north (4,5 kN/m²)' },
  { value: '5.5', label: 'Sweden: zone 5.5, northern inland (5,5 kN/m²)' },
];
/** Sneeuwlast op de grond sk in kN/m²: waarde als tekst ('2.5'). */
export const snowParameter = (defaultValue = '2.5', extra = {}) => ({ id: 'snow', label: 'Ground snow load (sk)', group: 'Load', type: 'choice', defaultValue, options: SNOW_ZONES, hint: 'find your place on Boverket\'s snow map (BFS 2024:6) or ask your municipality', ...extra });

/**
 * Rekenbasis voor kassen. Eurocode (BFS 2024:6): gebouw, referentieperiode 50 jaar, γ 1,5 op sneeuw en wind. EN 13031-1 (kassen)
 * rekent met een kortere ontwerplevensduur: kleinere karakteristieke sneeuw (Gumbel, V 0,5) en wind (cprob, EN 1991-1-4
 * (4.2), K 0,2 en n 0,5: 15 jaar 0,86, 5 jaar 0,73) en een factor KFI op γ. Klasse A: bekleding die vervorming van het frame niet verdraagt (glas, stijve platen):
 * ook bruikbaarheid (doorbuiging) toetsen; klasse B: bekleding die het wel verdraagt (folie), alleen sterkte. A15/B15:
 * 15 jaar, CC1 (KFI 0,9); B5: 5 jaar, CC0 (KFI 0,8), alleen voor tunnels met een beperkte levensduur. Factoren voor
 * sneeuwvariatie en KFI uit de Duitse NA (DIN EN 13031-1:2021), Zweedse NA onbekend.
 */
export const GREENHOUSE_NORM = {
  ec: { name: 'Eurocode (50 years)', label: 'Eurocode, like a building (50 years)', s: 1, w: 1, kfi: 1 },
  a15: { name: 'EN 13031-1 class A15 (15 years)', label: 'EN 13031-1 greenhouse class A15 (15 years, rigid cladding)', s: 0.79, w: 0.86, kfi: 0.9 },
  b15: { name: 'EN 13031-1 class B15 (15 years)', label: 'EN 13031-1 greenhouse class B15 (15 years)', s: 0.79, w: 0.86, kfi: 0.9 },
  b5: { name: 'EN 13031-1 class B5 (5 years)', label: 'EN 13031-1 class B5 (5 years, temporary tunnel)', s: 0.59, w: 0.73, kfi: 0.8 },
};
/** Rekenbasis van een kas (standaard Eurocode). */
export const greenhouseNorm = (p) => GREENHOUSE_NORM[p.norm] ?? GREENHOUSE_NORM.ec;
/** Keuze rekenbasis: Eurocode plus de gegeven EN 13031-1-klassen. */
export const normParameter = (classes, hint) => ({ id: 'norm', label: 'Design basis', group: 'Load', type: 'choice', defaultValue: 'ec', hint, options: ['ec', ...classes].map((k) => ({ value: k, label: GREENHOUSE_NORM[k].label })) });

/** Stuwdruk qp (kN/m²) per ligging, tot ± 5 m hoog: terreintype III (beschut, tuin), II (open) en 0 (zeekust), vb tot 26–27 m/s. */
export const WIND_QP = { sheltered: 0.4, garden: 0.55, open: 0.75, coast: 1 };
/** Ligging (wind); met beschut ook 'beschut' (bos, dicht bebouwd rondom). */
export const windParameter = ({ sheltered = false, defaultValue = 'garden' } = {}) => ({ id: 'wind', label: 'Location (wind)', group: 'Load', type: 'choice', defaultValue, options: [...(sheltered ? [{ value: 'sheltered', label: 'sheltered: in the woods or surrounded by buildings, not near the coast (qp 0.40 kN/m²)' }] : []), { value: 'garden', label: 'garden, between buildings/trees (qp 0.55 kN/m²)' }, { value: 'open', label: 'open field or by a lake (qp 0.75 kN/m²)' }, { value: 'coast', label: 'by the sea or on a bare mountain (qp 1.00 kN/m²)' }] });
