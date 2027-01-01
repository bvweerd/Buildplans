// Dogs by the classes of the Swedish rules (SJVFS 2020:8): height at the withers and body from nose to tail base (mm) that a
// place to lie is built for, weight (kg), and the area of a run: m² for the first and for every other dog (chapter 10 section 4).
export const DOG_SIZES = {
  w25: { label: 'up to 25 cm at the withers (dachshund)', withers: 250, body: 480, kg: 12, first: 7, more: 4 },
  w35: { label: '25–35 cm (beagle, small terrier)', withers: 350, body: 620, kg: 16, first: 10, more: 6 },
  w45: { label: '36–45 cm (cocker spaniel)', withers: 450, body: 770, kg: 22, first: 15, more: 8 },
  w55: { label: '46–55 cm (border collie, spitz)', withers: 550, body: 930, kg: 32, first: 16, more: 10 },
  w65: { label: '56–65 cm (labrador, German shepherd)', withers: 650, body: 1100, kg: 45, first: 18, more: 12 },
  w80: { label: 'over 65 cm (Bernese mountain dog, great Dane)', withers: 780, body: 1300, kg: 70, first: 20, more: 14 },
};

/** Smallest place to lie of the rules (section 8, table 4): length × width × height in mm. */
export const lyingPlace = ({ withers, body }) => [1.1 * body, 1.1 * withers, 1.2 * withers];
