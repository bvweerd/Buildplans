// Dakafwerking: druiprand / dakrandprofiel (droppkantsplåt) langs de randen van een dakvlak.
// Q(s, x, h) geeft een punt in het dakvlak: s langs de helling (0 = hoge kant), x dwars, h loodrecht op het vlak.
// Het profiel is een L: een lip over de dakrand en een flap die over de kopse kant van het dakbeschot valt,
// zodat het water vrij van de boeiboord/windveer afdruppelt.
import { norm } from '../core/geo.js';

/**
 * @param {any} b      Bouwer
 * @param {any} Q      (s, x, h) → punt
 * @param {any} opt    { s0, s1, x0, x1, hTop, flap, randen: ['begin','eind','links','rechts'], dir, artikel }
 *                begin = rand bij s0, eind = rand bij s1 (welke de lage kant is hangt van het ontwerp af)
 *                dir: richting langs de helling (eenheidsvector, van s0 naar s1), voor de normaal van de lage rand
 */
export function dripEdge(b, Q, { s0, s1, x0, x1, hTop, flap = 45, edges = ['end', 'left', 'right'], dir, article = true, label = 'Drip edge (droppkantsplåt)' }) {
  const colour = '#1f2022', t = 1.5;
  const strip = (pts, n) => b.cladding({ name: label, poly: pts, n, as: norm(pts[1].map((v, i) => v - pts[0][i])), t, colour, kg: 0.5 });
  let length = 0;
  for (const r of edges) {
    if (r === 'begin' || r === 'end') {
      const s = r === 'end' ? s1 : s0, sgn = r === 'end' ? 1 : -1;
      strip([Q(s, x0, hTop), Q(s, x1, hTop), Q(s, x1, hTop - flap), Q(s, x0, hTop - flap)], dir.map((v) => sgn * v));
      length += Math.abs(x1 - x0);
    } else {
      const x = r === 'left' ? x0 : x1, sgn = r === 'left' ? -1 : 1;
      strip([Q(s0, x, hTop), Q(s1, x, hTop), Q(s1, x, hTop - flap), Q(s0, x, hTop - flap)], [sgn, 0, 0]);
      length += Math.abs(s1 - s0);
    }
  }
  if (article) b.article('droppkant', Math.ceil(length / 1900), `${edges.map((r) => ({ begin: 'front', end: 'back', left: 'left side', right: 'right side' })[r]).join(', ')} of the roof (${(length / 1000).toFixed(1)} m, 2 m pieces with 100 mm overlap)`);
  return length;
}

/**
 * Dakbeschot (råspont, dakplanken): rijen dwars op de helling, elk een deel langs x van x0 tot x1 in het vlak Q.
 * `rijen` komen uit `verdeling` of zijn per ontwerp opgebouwd ({a0, a1, rip}); `bevestig(sm, q)` wordt per rij
 * direct na het deel aangeroepen (sm = midden van de rij langs de helling), zodat de volgorde gelijk blijft.
 * @param {any} b
 * @param {(s: number, x: number, h?: number) => number[]} Q
 * @param {{ rows: {a0: number, a1: number, rip?: number}[], x0: number, x1: number, n: number[], part: any,
 *           attach?: (sm: number, q: {a0: number, a1: number, rip?: number}) => void }} o
 * @returns {any[]} de gemaakte delen
 */
export function roofBoarding(b, Q, { rows, x0, x1, n, part, attach }) {
  const parts = [];
  for (const q of rows) {
    parts.push(b.part({ ...part, poly: [Q(q.a0, x0), Q(q.a0, x1), Q(q.a1, x1), Q(q.a1, x0)], n, as: [1, 0, 0], length: x1 - x0, rip: q.rip, ripCuts: q.rip ? 1 : 0 }));
    if (attach) attach((q.a0 + q.a1) / 2, q);
  }
  return parts;
}

/** Soorten dakbedekking: naam, dikte en gewicht per m² (als het ontwerp geen kg opgeeft). */
const COVERING = {
  shingles: { name: 'Shingles on underlay', t: 5, kgM2: 11 },
  capSheet: { name: 'Roofing felt (ytpapp)', t: 3, kgM2: 4 },
  roofingFelt: { name: 'Roofing felt', t: 2, kgM2: 0 },
};

/**
 * Dakbedekking als bekleding op hoogte h boven het vlak Q, van s0 tot s1 langs de helling en x0 tot x1 dwars.
 * Met `artikelen` komen de bestelartikelen mee (`dakArtikelen`), op basis van `m2` (standaard het oppervlak van het
 * vlak). Een dak met twee vlakken roept `dakArtikelen` één keer aan met het totaal.
 * @param {any} b
 * @param {(s: number, x: number, h?: number) => number[]} Q
 * @param {{ kind: 'shingles'|'capSheet'|'roofingFelt', s0: number, s1: number, x0: number, x1: number, h: number,
 *           n: number[], kg?: number, m2?: number, articles?: boolean }} o
 * @returns {number} het oppervlak in m² (zoals voor de artikelen gebruikt)
 */
export function roofCovering(b, Q, { kind, s0, s1, x0, x1, h, n, kg, m2, articles = false }) {
  const s = COVERING[kind];
  const opp = m2 ?? ((x1 - x0) * (s1 - s0)) / 1e6;
  b.cladding({ name: s.name, poly: [Q(s0, x0, h), Q(s0, x1, h), Q(s1, x1, h), Q(s1, x0, h)], n, as: [1, 0, 0], t: s.t, colour: '#2f3033', kg: kg ?? opp * s.kgM2 });
  if (articles) roofArticles(b, kind, opp);
  return opp;
}

/**
 * Bestelartikelen voor de dakbedekking over `m2` m² dak: shingles → onderlaag, shingles, nagels; ytpapp → rollen
 * dakleer en nagels. Dakleer op kleine daken (stroken) zit in het ontwerp zelf.
 * @param {any} b @param {'shingles'|'capSheet'|'roofingFelt'} kind @param {number} m2
 */
export function roofArticles(b, kind, m2) {
  const text = m2.toFixed(1);
  if (kind === 'shingles') {
    b.article('underlayFelt', Math.ceil((m2 * 1.15) / 10), `${text} m² roof + overlap; strips parallel to the roof edge, 10 cm overlap`);
    b.article('shingle', Math.ceil((m2 * 1.1) / 2), `${text} m² + 10 % cutting waste, starter row and ridge strips`);
    b.article('roofingNail', Math.max(1, Math.ceil(m2 / 15)), '± 4 nails per shingle strip + underlay');
  } else if (kind === 'capSheet') {
    b.article('capSheet', Math.ceil((m2 * 1.15) / 8), `${text} m² + overlap, strips parallel to the low edge`);
    b.article('roofingNail', 1, 'nail down roofing felt and drip edge');
  }
}

/**
 * Windveer langs de schuine dakrand van een gevel: een plank in het vlak x (dikte langs n), van y0 tot y1, met de
 * bovenkant op zTop(y) (onder het beschot) en h verticaal hoog. De richting volgt de helling.
 *   windveer(b, { x, y0, y1, zTop, h: 145 / cos, doorsnede: '22x145', lengte, hoekA, hoekB, opmerking })
 */
export function bargeboard(b, { name = 'Bargeboard', x, y0, y1, zTop, h, n = [1, 0, 0], section, extra = {}, length, angleA, angleB, remark }) {
  const P = (y, z) => [x, y, z];
  const as = norm([0, y1 - y0, zTop(y1) - zTop(y0)]);
  return b.part({ name, section, ...extra, poly: [P(y0, zTop(y0) - h), P(y1, zTop(y1) - h), P(y1, zTop(y1)), P(y0, zTop(y0))], n, as, length, angleA, angleB, remark });
}
