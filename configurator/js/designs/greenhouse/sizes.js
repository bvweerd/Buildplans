// Greenhouse: fixed sizes, sections and the strength rules for rafter and multiwall sheet.
export const CLAMP = { douglas: { lath: '22x45', between: '18x150', tt: 18 }, treated: { lath: '28x45', between: '17x95', tt: 17 } };
export const TRUSS = ['45x145', '45x170', '45x195'];
export { MAXL, kskr, fits } from '../../blocks/beam.js';
// multiwall sheet 16 mm: allowed uniform load (kN/m²) for a clear span (indicative, manufacturer's table)
const SHEET_TABLE = [[500, 3.5], [600, 3.0], [800, 2.2], [1000, 1.5], [1200, 1.0]];
export const sheetAllowed = (L) => { for (let k = 1; k < SHEET_TABLE.length; k++) { const [a1, q1] = SHEET_TABLE[k - 1], [a2, q2] = SHEET_TABLE[k]; if (L <= a2) return q1 + ((Math.max(L, a1) - a1) * (q2 - q1)) / (a2 - a1); } return 0.8; };
export const SHEET = 16;                      // multiwall sheet
// 16 mm multiwall sheet is sold 1050 wide (HALLE Isolux, Hornbach/Bauhaus); the seam above a truss is 20 mm (spacer under the
// clamping lath). Trusses every 1070 (a whole sheet per bay) or 535 (sheet cut in two lengthwise); in the end bays the sheet
// runs 16 mm over the gable sheet: the second truss stands at sheet width − 28.5 there.
export const PB = 1050, SEAM = 20;
export const trussSpacing = (k) => (PB + SEAM) / k;
export const endBay = (k) => (PB + SEAM) / k - SEAM - 28.5;
/** Length of the greenhouse with n whole sheets per long side. */
export const greenhouseLength = (n) => n * (PB + SEAM) - 52;
