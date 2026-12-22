// Kas: vaste maten, doorsneden en de sterkteregels voor spant en kanaalplaat.
export const CLAMP = { douglas: { lat: '22x45', between: '18x150', tt: 18 }, treated: { lat: '28x45', between: '17x95', tt: 17 } };
export const TRUSS = ['45x145', '45x170', '45x195'];
export { MAXL, kskr, fits } from '../../blocks/beam.js';
// kanaalplaat 16 mm: toelaatbare gelijkmatige last (kN/m²) bij een vrije overspanning (indicatief, tabel fabrikant)
const SHEET_TABLE = [[500, 3.5], [600, 3.0], [800, 2.2], [1000, 1.5], [1200, 1.0]];
export const sheetAllowed = (L) => { for (let k = 1; k < SHEET_TABLE.length; k++) { const [a1, q1] = SHEET_TABLE[k - 1], [a2, q2] = SHEET_TABLE[k]; if (L <= a2) return q1 + ((Math.max(L, a1) - a1) * (q2 - q1)) / (a2 - a1); } return 0.8; };
export const SHEET = 16;                      // kanaalplaat
// kanaalplaat 16 mm wordt 1050 breed verkocht (HALLE Isolux, Hornbach/Bauhaus); de naad boven een spant is 20 mm
// (tussenlat onder de klemlat). Spanten om de 1070 (een hele plaat per vak) of 535 (plaat in de lengte gehalveerd);
// in de eindvakken loopt de plaat 16 mm over de gevelplaat door: daar staat het tweede spant op plaatbreedte − 28,5.
export const PB = 1050, SEAM = 20;
export const trussSpacing = (k) => (PB + SEAM) / k;
export const endBay = (k) => (PB + SEAM) / k - SEAM - 28.5;
/** Lengte van de kas bij n hele platen per langszijde. */
export const greenhouseLength = (n) => n * (PB + SEAM) - 52;
