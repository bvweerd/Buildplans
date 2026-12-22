// Storage boxes: sizes of IKEA SAMLA and the bay they need (box rack in cabinets.js, open rack in palletRack.js). Sizes
// length × width × height with lid (mm, ikea.com), with a generous filled weight per box.

export const BOXES = {
  samla5: { name: 'SAMLA 5 l', L: 280, W: 200, H: 140, kg: 3 },
  samla11: { name: 'SAMLA 11 l', L: 390, W: 280, H: 140, kg: 6 },
  samla22: { name: 'SAMLA 22 l', L: 390, W: 280, H: 280, kg: 12 },
  samla45: { name: 'SAMLA 45 l', L: 570, W: 390, H: 280, kg: 20 },
  samla65: { name: 'SAMLA 65 l', L: 570, W: 390, H: 430, kg: 25 },
  samla55: { name: 'SAMLA 55 l (flat)', L: 790, W: 570, H: 180, kg: 20 },
  samla130: { name: 'SAMLA 130 l', L: 790, W: 570, H: 430, kg: 35 },
};

/** Space between the boxes and the walls, above the lid (to tip it out) and behind the box. */
export const CLEARANCE = { side: 15, upper: 30, rear: 10 };

/** Parameters: which box, how it stands in the bay and how many side by side. */
/** @returns {import('../types').ParameterDef[]} */
export function boxParameters({ defaultValue = 'samla22', perBay = 2 } = {}) {
  return [
    { id: 'box', label: 'Box', group: 'Boxes', type: 'choice', defaultValue, options: Object.entries(BOXES).map(([value, x]) => ({ value, label: `${x.name} – ${x.L / 10} × ${x.W / 10} × ${x.H / 10} cm` })) },
    { id: 'direction', label: 'Box in the bay', group: 'Boxes', type: 'choice', defaultValue: 'narrow', options: [{ value: 'narrow', label: 'Narrow side to the front (deep)' }, { value: 'wide', label: 'Long side to the front (shallow)' }] },
    { id: 'perBay', label: 'Boxes side by side per bay', group: 'Boxes', type: 'number', min: 1, max: 4, step: 1, defaultValue: perBay },
  ];
}

/**
 * Bay for the chosen boxes: bw/bd = width/depth of one box as it stands in the bay, cw = clear width, hr = clear height,
 * d = depth needed; load(D) = line load (N/mm) on a shelf D deep, per 300 mm depth (as b.bending in cabinet.js does).
 */
export function boxBay(p) {
  const x = BOXES[p.box], wide = p.direction === 'wide';
  const bw = wide ? x.L : x.W, bd = wide ? x.W : x.L;
  return {
    x, bw, bd,
    cw: p.perBay * bw + (p.perBay + 1) * CLEARANCE.side,
    hr: x.H + CLEARANCE.upper,
    d: bd + CLEARANCE.rear,
    /** weight per mm of bay width (N/mm) when the bay is full */
    q: (x.kg * 9.81) / (bw + CLEARANCE.side),
  };
}

/** Info line: how many boxes, and how much space between and above them. */
export function boxInfo(p, n, cw, hr) {
  const { x, bw } = boxBay(p);
  return ['Boxes', `${n} × ${x.name} (${x.L / 10} × ${x.W / 10} × ${x.H / 10} cm), ${p.perBay} per bay, ${Math.round((cw - p.perBay * bw) / (p.perBay + 1))} mm in between, ${Math.round(hr - x.H)} mm above the lid`];
}
