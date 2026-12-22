// Overkapping: indeling (berging, L-vleugel), sterkte van de balklaag en de posities van de staanders.
// Alles komt in één object `c` dat de andere bouwdelen lezen en aanvullen.
import { P, RBT, RBH, BEAMS, fits, maxField } from './sizes.js';

/** Berging: breedte begrensd zodat er een open deel overblijft. */
function storageShedShape(p, b, L) {
  if (p.shed === 'none') return null;
  let Bs = p.shedWidth;
  if (L - Bs < 1800) { Bs = L - 1800; b.adjusted(`Storage ${p.shedWidth} mm leaves too little open shelter: storage made ${Bs} mm wide (open part ≥ 1800 mm).`); }
  if (Bs < 1200) { b.adjusted('No storage: the carport is too short for a storage of at least 1200 mm plus an open part.'); return null; }
  return { side: p.shed, Bs, x0: p.shed === 'left' ? 0 : L - Bs, x1: p.shed === 'left' ? Bs : L, xp: p.shed === 'left' ? Bs - P : L - Bs };
}

/** L-vleugel: breedte begrensd, en de aansluitpaal op een bestaande paal geschoven als hij er vlak naast valt. */
function wingShape(p, b, L, shed) {
  if (p.lShape === 'none') return null;
  let B2 = Math.min(p.lWidth, L);
  if (B2 < p.lWidth) b.adjusted(`Wing ${p.lWidth} mm is wider than the canopy: ${B2} mm used.`);
  const L2 = p.lLength;
  // aansluitpaal van de vleugel op de voorlijn; ligt hij vlak naast een andere paal, schuif de vleugel erop
  const xa0 = p.lShape === 'right' ? L - B2 : 0;
  const xj0 = p.lShape === 'right' ? xa0 : B2 - P;
  const fixed = [0, L - P, ...(shed ? [shed.xp] : [])];
  const closed = fixed.find((x) => Math.abs(x - xj0) > 0.5 && Math.abs(x - xj0) < 300);
  if (closed !== undefined) {
    B2 = p.lShape === 'right' ? L - closed : closed + P;
    b.adjusted(`A wing of ${Math.round(Math.min(p.lWidth, L))} mm would put a post right beside another post: wing made ${B2} mm wide (joining at the same post).`);
  }
  const xa = p.lShape === 'right' ? L - B2 : 0, xb = xa + B2;
  return { xa, xb, L2, xj: p.lShape === 'right' ? xa : xb - P, side: p.lShape };
}

/** Balklaag: de lichtste balk bij de grootste h.o.h. die de overspanning haalt; ringbalk-lasten per lijn. */
function strengthJoistLayer(c) {
  const { p, b, D, ov, qA, wing, zR } = c;
  const spanMain = D - RBT, spanWing = wing ? wing.L2 : 0;
  let spacing = p.beamDistance, beam = null;
  for (; spacing >= 300 && !beam; spacing -= 25) beam = BEAMS.find((m) => { const [w, t] = m.split('x').map(Number); return fits(t, w, Math.max(spanMain, spanWing), qA * spacing); });
  spacing += 25;
  if (!beam) { beam = BEAMS[BEAMS.length - 1]; spacing = 300; b.message('error', 'Strength: the joists do not manage the span, not even with 50 × 225 every 300 mm. Make the canopy less deep or add a centre beam.'); }
  else if (spacing < p.beamDistance) b.adjusted(`Joists every ${spacing} mm (instead of ${p.beamDistance}) – with ${beam.replace('x', ' × ')} the joists do not reach the span at this snow load.`);
  const [bw, hR] = beam.split('x').map(Number);
  const zt = zR + hR;                                    // bovenkant balklaag
  // ringbalk: lijnlast = halve overspanning + overstek
  const tribMain = spanMain / 2 + ov, tribFront = tribMain + (wing ? spanWing / 2 : 0), tribWing = spanWing / 2 + ov;
  Object.assign(c, { spanMain, spanWing, spacing, beam, bw, hR, zt, tribMain, tribFront, tribWing });
}

/** Palen: vaste posities + tussenpalen zodat het veld (hart op hart) de ringbalk niet overbelast. */
const fillPosts = (fixed, vmax, x0, x1) => {
  const s = [...new Set(fixed.map((x) => Math.round(x)))].filter((x) => x >= x0 - 0.5 && x <= x1 + 0.5).sort((a, c) => a - c);
  const out = [s[0]];
  for (let k = 1; k < s.length; k++) {
    const a = s[k - 1], c = s[k], n = Math.ceil((c - a) / vmax - 1e-9);
    for (let j = 1; j < n; j++) out.push(Math.round(a + (j * (c - a)) / n));
    out.push(c);
  }
  return out;
};

function postPositions(c) {
  const { L, D, qA, shed, wing, tribFront, tribMain, tribWing } = c;
  const fieldMax = (trib) => maxField(RBH, RBT, qA * trib);
  const vFront = fieldMax(tribFront), vBack = fieldMax(tribMain), vWing = fieldMax(tribWing);
  const frontX = fillPosts([0, L - P, ...(shed ? [shed.xp] : []), ...(wing ? [wing.xj, wing.xa, wing.xb - P] : [])], vFront, 0, L - P);
  const backX = fillPosts([0, L - P, ...(shed ? [shed.xp] : [])], vBack, 0, L - P);
  const wingX = wing ? fillPosts([wing.xa, wing.xb - P], vWing, wing.xa, wing.xb - P) : [];
  // aansluitpaal in de binnenhoek van de L: 80 mm naar voren, zodat ringbalk voor (y 0…70) én zijbalk van de vleugel
  // (y −80…0) er allebei op rusten. Valt de aansluiting op een hoekpaal (vleugel over de volle breedte), dan niet.
  const jSlide = wing && wing.xj > 1 && wing.xj < L - P - 1 && !(shed && Math.abs(wing.xj - shed.xp) < 1) ? -80 : 0;
  const wingY = wing ? fillPosts([-wing.L2, 0], 3600, -wing.L2, 0) : [];   // zijlijnen vleugel (alleen koppeling + korbelen)
  const wingYSide = (xStrokeLine) => wingY.map((y) => (Math.abs(y) < 1 && Math.abs(xStrokeLine - wing.xj) < 1 ? jSlide : y));
  const posts = new Map();
  const post = (x0, y0) => posts.set(`${Math.round(x0)}|${Math.round(y0)}`, [x0, y0]);
  for (const x of frontX) post(x, wing && Math.abs(x - wing.xj) < 1 ? jSlide : 0);
  for (const x of backX) post(x, D - P);
  if (wing) {
    for (const x of wingX) post(x, -wing.L2);
    for (const y of wingY) if (y > -wing.L2 + 1 && y < -1) { post(wing.xa, y); post(wing.xb - P, y); }
  }
  Object.assign(c, { frontX, backX, wingX, jSlide, wingY, wingYSide, posts });
}

/** Maakt het gedeelde object `c` met de maten, de vorm, de balklaag en de palen. */
export function layout(p, b) {
  const L = p.length, D = p.depth, hP = p.height, ov = p.overhang;
  const zR = hP + RBH;                                   // bovenkant ringbalk = onderkant balklaag
  const gk = 0.35e-3, sk = +p.snow * 1e-3, qA = gk + sk; // N/mm²
  const i = p.fall / 1000, hMin = i > 0 ? 10 : 0;
  const shed = storageShedShape(p, b, L);
  const wing = wingShape(p, b, L, shed);
  const inWingX = (x0, x1) => wing && x0 >= wing.xa - ov - 1 && x1 <= wing.xb + ov + 1;
  const c = { p, b, L, D, hP, ov, zR, qA, i, hMin, shed, wing, inWingX };
  strengthJoistLayer(c);
  postPositions(c);
  return c;
}
