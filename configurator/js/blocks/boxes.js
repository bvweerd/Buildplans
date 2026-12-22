// Opbergboxen: maten van IKEA SAMLA en de vakmaat die erbij hoort (boxenstelling in kasten.js, open stelling in
// palletstelling.js). Maten lengte × breedte × hoogte mét deksel (mm, ikea.com), met een ruime vulmassa per box.

export const BOXES = {
  samla5: { name: 'SAMLA 5 l', L: 280, W: 200, H: 140, kg: 3 },
  samla11: { name: 'SAMLA 11 l', L: 390, W: 280, H: 140, kg: 6 },
  samla22: { name: 'SAMLA 22 l', L: 390, W: 280, H: 280, kg: 12 },
  samla45: { name: 'SAMLA 45 l', L: 570, W: 390, H: 280, kg: 20 },
  samla65: { name: 'SAMLA 65 l', L: 570, W: 390, H: 430, kg: 25 },
  samla55: { name: 'SAMLA 55 l (flat)', L: 790, W: 570, H: 180, kg: 20 },
  samla130: { name: 'SAMLA 130 l', L: 790, W: 570, H: 430, kg: 35 },
};

/** Ruimte tussen de boxen en de wanden, boven het deksel (eruit kantelen) en achter de box. */
export const CLEARANCE = { side: 15, upper: 30, rear: 10 };

/** Parameters: welke box, hoe hij in het vak staat en hoeveel naast elkaar. */
/** @returns {import('../types').ParameterDef[]} */
export function boxParameters({ defaultValue = 'samla22', perBay = 2 } = {}) {
  return [
    { id: 'box', label: 'Box', group: 'Boxes', type: 'choice', defaultValue, options: Object.entries(BOXES).map(([value, x]) => ({ value, label: `${x.name} – ${x.L / 10} × ${x.W / 10} × ${x.H / 10} cm` })) },
    { id: 'direction', label: 'Box in the bay', group: 'Boxes', type: 'choice', defaultValue: 'narrow', options: [{ value: 'narrow', label: 'Narrow side to the front (deep)' }, { value: 'wide', label: 'Long side to the front (shallow)' }] },
    { id: 'perBay', label: 'Boxes side by side per bay', group: 'Boxes', type: 'number', min: 1, max: 4, step: 1, defaultValue: perBay },
  ];
}

/**
 * Vak voor de gekozen boxen: bw/bd = breedte/diepte van één box zoals hij in het vak staat, cw = vrije breedte van
 * het vak, hr = vrije hoogte, d = benodigde diepte; last(D) = lijnlast (N/mm) op een legplank van D diep, per 300 mm
 * diepte (zoals b.buiging in kast.js rekent).
 */
export function boxBay(p) {
  const x = BOXES[p.box], wide = p.direction === 'wide';
  const bw = wide ? x.L : x.W, bd = wide ? x.W : x.L;
  return {
    x, bw, bd,
    cw: p.perBay * bw + (p.perBay + 1) * CLEARANCE.side,
    hr: x.H + CLEARANCE.upper,
    d: bd + CLEARANCE.rear,
    /** gewicht per mm vakbreedte (N/mm) als het vak vol staat */
    q: (x.kg * 9.81) / (bw + CLEARANCE.side),
  };
}

/** Inforegel: hoeveel boxen, en hoeveel ruimte ertussen en erboven. */
export function boxInfo(p, n, cw, hr) {
  const { x, bw } = boxBay(p);
  return ['Boxes', `${n} × ${x.name} (${x.L / 10} × ${x.W / 10} × ${x.H / 10} cm), ${p.perBay} per bay, ${Math.round((cw - p.perBay * bw) / (p.perBay + 1))} mm in between, ${Math.round(hr - x.H)} mm above the lid`];
}
