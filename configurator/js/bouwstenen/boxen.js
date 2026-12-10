// Opbergboxen: maten van IKEA SAMLA en de vakmaat die erbij hoort (boxenstelling in kasten.js, open stelling in
// palletstelling.js). Maten lengte × breedte × hoogte mét deksel (mm, ikea.com), met een ruime vulmassa per box.

export const BOXEN = {
  samla5: { naam: 'SAMLA 5 l', L: 280, W: 200, H: 140, kg: 3 },
  samla11: { naam: 'SAMLA 11 l', L: 390, W: 280, H: 140, kg: 6 },
  samla22: { naam: 'SAMLA 22 l', L: 390, W: 280, H: 280, kg: 12 },
  samla45: { naam: 'SAMLA 45 l', L: 570, W: 390, H: 280, kg: 20 },
  samla65: { naam: 'SAMLA 65 l', L: 570, W: 390, H: 430, kg: 25 },
  samla55: { naam: 'SAMLA 55 l (plat)', L: 790, W: 570, H: 180, kg: 20 },
  samla130: { naam: 'SAMLA 130 l', L: 790, W: 570, H: 430, kg: 35 },
};

/** Ruimte tussen de boxen en de wanden, boven het deksel (eruit kantelen) en achter de box. */
export const SPELING = { zij: 15, boven: 30, achter: 10 };

/** Parameters: welke box, hoe hij in het vak staat en hoeveel naast elkaar. */
/** @returns {import('../typen').ParameterDef[]} */
export function boxParameters({ standaard = 'samla22', perVak = 2 } = {}) {
  return [
    { id: 'box', label: 'Box', groep: 'Boxen', type: 'keuze', standaard, opties: Object.entries(BOXEN).map(([waarde, x]) => ({ waarde, label: `${x.naam} – ${x.L / 10} × ${x.W / 10} × ${x.H / 10} cm` })) },
    { id: 'richting', label: 'Box in het vak', groep: 'Boxen', type: 'keuze', standaard: 'smal', opties: [{ waarde: 'smal', label: 'Smalle kant naar voren (diep)' }, { waarde: 'breed', label: 'Lange kant naar voren (ondiep)' }] },
    { id: 'perVak', label: 'Boxen naast elkaar per vak', groep: 'Boxen', type: 'getal', min: 1, max: 4, stap: 1, standaard: perVak },
  ];
}

/**
 * Vak voor de gekozen boxen: bw/bd = breedte/diepte van één box zoals hij in het vak staat, cw = vrije breedte van
 * het vak, hr = vrije hoogte, d = benodigde diepte; last(D) = lijnlast (N/mm) op een legplank van D diep, per 300 mm
 * diepte (zoals b.buiging in kast.js rekent).
 */
export function boxVak(p) {
  const x = BOXEN[p.box], breed = p.richting === 'breed';
  const bw = breed ? x.L : x.W, bd = breed ? x.W : x.L;
  return {
    x, bw, bd,
    cw: p.perVak * bw + (p.perVak + 1) * SPELING.zij,
    hr: x.H + SPELING.boven,
    d: bd + SPELING.achter,
    /** gewicht per mm vakbreedte (N/mm) als het vak vol staat */
    q: (x.kg * 9.81) / (bw + SPELING.zij),
  };
}

/** Inforegel: hoeveel boxen, en hoeveel ruimte ertussen en erboven. */
export function boxInfo(p, n, cw, hr) {
  const { x, bw } = boxVak(p);
  return ['Boxen', `${n} × ${x.naam} (${x.L / 10} × ${x.W / 10} × ${x.H / 10} cm), ${p.perVak} per vak, ${Math.round((cw - p.perVak * bw) / (p.perVak + 1))} mm ertussen, ${Math.round(hr - x.H)} mm boven het deksel`];
}
