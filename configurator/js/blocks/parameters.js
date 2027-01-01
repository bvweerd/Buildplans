// Parameters used in many designs: one definition, so labels, order and groups are the same everywhere.
//   number('height', 'Height', 400, 1200, 750)   → slider in mm (group Dimensions, step 10)
//   speciesParameter(WOOD_OUTSIDE)               → choice of timber (table: value → {label, groups})
//   fixMatParameter('hotDipGalvanised')          → choice of fastenings (stainless A2 / C4 hot-dip galvanised [/ stainless A4])
//   finishParameter(…)                           → choice of finish (options from the catalogue)

/** Number in mm (slider), by default in the group Dimensions with step 10. @returns {import('../types').ParameterDef} */
export const number = (id, label, min, max, defaultValue, extra = {}) => ({ id, label, group: 'Dimensions', type: 'number', unit: 'mm', min, max, step: 10, defaultValue, ...extra });

/** Free height under the apron of a table that adults sit at on a chair. */
export const KNEE = 600;

/** Choice of sections ('22x95' → label '22 × 95 mm'), by default in the group Material. */
export const sizeChoice = (/** @type {string} */ id, /** @type {string} */ label, /** @type {string} */ defaultValue, /** @type {string[]} */ options, group = 'Material') =>
  ({ id, label, group, type: 'choice', defaultValue, options: options.map((m) => ({ value: m, label: m.replace('x', ' × ') + ' mm' })) });

/** Outdoor timber: treated or untreated spruce (groups in order of preference). */
export const WOOD_OUTSIDE = {
  treated: { label: 'Pressure-treated (tryckimpregnerat)', groups: ['pressureTreated', 'deckingBoards'] },
  spruce: { label: 'Untreated spruce (paint/oil)', groups: ['structural', 'panel', 'deckingBoards_spruce', 'batten'] },
};

/** Outdoors with cladding (ytterpanel): treated or untreated, panel in both. */
export const WOOD_OUTSIDE_PANEL = {
  treated: { label: 'Pressure-treated (tryckimpregnerat)', groups: ['pressureTreated', 'deckingBoards', 'panel'] },
  spruce: { label: 'Untreated spruce (paint)', groups: ['structural', 'panel', 'deckingBoards_spruce', 'batten'] },
};

/** Like WOOD_OUTSIDE_PANEL, but untreated also with decking boards (trall). */
export const WOOD_OUTSIDE_DECKING_BOARDS = {
  treated: { label: 'Pressure-treated (tryckimpregnerat)', groups: ['pressureTreated', 'deckingBoards', 'panel'] },
  spruce: { label: 'Untreated spruce (paint)', groups: ['structural', 'panel', 'deckingBoards', 'deckingBoards_spruce', 'batten'] },
};

/**
 * Choice of timber from a table {value: {label, groups}}; the design reads the groups with table[p.material].
 * @param {Record<string, {label: string, groups: string[]}>} [tableData]
 */
export function speciesParameter(tableData = WOOD_OUTSIDE, defaultValue = 'treated', extra = {}) {
  return { id: 'material', label: 'Wood species', group: 'Material', type: 'choice', defaultValue, options: Object.entries(tableData).map(([value, m]) => ({ value, label: m.label })), ...extra };
}

/**
 * Material of screws and bolts. The default is on top; `a4`: also stainless A4 (coast); `stainless`: own label for stainless
 * A2 (e.g. why it is recommended).
 */
export function fixMatParameter(defaultValue = 'stainless_a2', { a4 = false, stainless = 'Stainless A2' } = {}) {
  const options = [{ value: 'stainless_a2', label: stainless }, ...(a4 ? [{ value: 'stainless_a4', label: 'Stainless A4 (coast)' }] : []), { value: 'hotDipGalvanised', label: 'C4 / hot-dip galvanised' }];
  const i = options.findIndex((o) => o.value === defaultValue);
  return { id: 'fixMat', label: 'Fasteners', group: 'Material', type: 'choice', defaultValue, options: [options[i], ...options.filter((_, j) => j !== i)] };
}

/**
 * Finish (oil, paint, stain …; the options come from catalogue/finish_se.yaml).
 * @returns {import('../types').ParameterDef}
 */
export const finishParameter = (defaultValue = 'furnitureOil', extra = {}) => ({ id: 'finish', label: 'Finish', group: 'Material', type: 'finish', defaultValue, ...extra });

/** Screw type for a length: wood screw (outdoors: trallskruv) up to 60 mm, structural screw 5 or 6 above. */
export const screwType = (L, outside = false) => (L <= 60 ? (outside ? 'deckScrew' : 'woodScrew') : L <= 120 ? 'structuralScrew5' : 'structuralScrew6');

/** Snow zones: characteristic snow load on the ground sk (kN/m²). Sweden: map in BFS 2024:6, figure 4:2 (1.0–5.5). */
export const SNOW_ZONES = [
  { value: '0.7', label: 'Netherlands / Belgium (0.7 kN/m²)' },
  { value: '1.5', label: 'Sweden south and coast: zone 1–1.5 (1.5 kN/m²)' },
  { value: '2.0', label: 'Sweden: zone 2 (2.0 kN/m²)' },
  { value: '2.5', label: 'Sweden: zone 2.5, e.g. Karlstad, Hagfors (2.5 kN/m²)' },
  { value: '3.0', label: 'Sweden: zone 3 (3.0 kN/m²)' },
  { value: '3.5', label: 'Sweden: zone 3.5 (3.5 kN/m²)' },
  { value: '4.5', label: 'Sweden: zone 4–4.5, mountains and north (4.5 kN/m²)' },
  { value: '5.5', label: 'Sweden: zone 5.5, northern inland (5.5 kN/m²)' },
];
/** Snow load on the ground sk in kN/m²: value as text ('2.5'). */
export const snowParameter = (defaultValue = '2.5', extra = {}) => ({ id: 'snow', label: 'Ground snow load (sk)', group: 'Load', type: 'choice', defaultValue, options: SNOW_ZONES, hint: 'find your place on Boverket\'s snow map (BFS 2024:6) or ask your municipality', ...extra });

/**
 * Basis of calculation for greenhouses. Eurocode (BFS 2024:6): building, reference period 50 years, γ 1.5 on snow and wind.
 * EN 13031-1 (greenhouses) uses a shorter design life: smaller characteristic snow (Gumbel, V 0.5) and wind (cprob,
 * EN 1991-1-4 (4.2), K 0.2 and n 0.5: 15 years 0.86, 5 years 0.73) and a factor KFI on γ. Class A: cladding that does not
 * tolerate deformation of the frame (glass, stiff sheets): also check serviceability (deflection); class B: cladding that
 * does (film): strength only. A15/B15: 15 years, CC1 (KFI 0.9); B5: 5 years, CC0 (KFI 0.8), only for tunnels with a limited
 * life. Factors for snow variation and KFI from the German NA (DIN EN 13031-1:2021); Swedish NA unknown.
 */
export const GREENHOUSE_NORM = {
  ec: { name: 'Eurocode (50 years)', label: 'Eurocode, like a building (50 years)', s: 1, w: 1, kfi: 1 },
  a15: { name: 'EN 13031-1 class A15 (15 years)', label: 'EN 13031-1 greenhouse class A15 (15 years, rigid cladding)', s: 0.79, w: 0.86, kfi: 0.9 },
  b15: { name: 'EN 13031-1 class B15 (15 years)', label: 'EN 13031-1 greenhouse class B15 (15 years)', s: 0.79, w: 0.86, kfi: 0.9 },
  b5: { name: 'EN 13031-1 class B5 (5 years)', label: 'EN 13031-1 class B5 (5 years, temporary tunnel)', s: 0.59, w: 0.73, kfi: 0.8 },
};
/** Basis of calculation of a greenhouse (Eurocode by default). */
export const greenhouseNorm = (p) => GREENHOUSE_NORM[p.norm] ?? GREENHOUSE_NORM.ec;
/** Choice of basis: Eurocode plus the given EN 13031-1 classes. */
export const normParameter = (classes, hint) => ({ id: 'norm', label: 'Design basis', group: 'Load', type: 'choice', defaultValue: 'ec', hint, options: ['ec', ...classes].map((k) => ({ value: k, label: GREENHOUSE_NORM[k].label })) });

/** Peak velocity pressure qp (kN/m²) per site, up to ± 5 m high: terrain III (sheltered, garden), II (open) and 0 (coast), vb up to 26–27 m/s. */
export const WIND_QP = { sheltered: 0.4, garden: 0.55, open: 0.75, coast: 1 };
/** Site (wind); optionally with 'sheltered' (wood or dense buildings all round). */
export const windParameter = ({ sheltered = false, defaultValue = 'garden' } = {}) => ({ id: 'wind', label: 'Location (wind)', group: 'Load', type: 'choice', defaultValue, options: [...(sheltered ? [{ value: 'sheltered', label: 'sheltered: in the woods or surrounded by buildings, not near the coast (qp 0.40 kN/m²)' }] : []), { value: 'garden', label: 'garden, between buildings/trees (qp 0.55 kN/m²)' }, { value: 'open', label: 'open field or by a lake (qp 0.75 kN/m²)' }, { value: 'coast', label: 'by the sea or on a bare mountain (qp 1.00 kN/m²)' }] });
