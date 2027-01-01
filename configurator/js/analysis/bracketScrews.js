// Screws for the angle brackets and footing anchors, which are sold without them: counted here from the brackets of the
// model, so no design has to add them up itself. Other ironmongery with anchor screws (post irons): b.anchorScrews(n).
import { inside } from '../core/geo.js';

/** Thinnest timber that hides an anchor screw 5 × 35 behind a fitting of 3 mm; thinner gets 4 × 16. */
const THIN = 34;
/** What goes through one leg that is not on timber. */
const OTHER = { wall: ['wallScrew5', 2], concrete: ['concreteScrew', 1] };

/** Thickness of the timber behind a leg (0: none found) – at three places along it, the thinnest counts. */
function timberBehind(parts, { pos, n, as, size }) {
  const near = parts.filter((d) => inside(d, pos, 60));
  const deep = [-0.25, 0, 0.25].map((f) => {
    const at = (k) => pos.map((v, i) => v + as[i] * size[0] * f - n[i] * k), hit = (k) => near.some((d) => inside(d, at(k), 0));
    let k = 2;
    if (!hit(k)) return 0;
    while (k < THIN + 2 && hit(k + 2)) k += 2;
    return k;
  }).filter((k) => k > 2);
  return deep.length ? Math.min(...deep) : 0;
}

/** Puts the screws of all brackets on the shopping list. @param {import('../core/model.js').Builder} b */
export function bracketScrews(b) {
  const count = { anchorBolt: b.looseAnchorScrews ?? 0, bracketScrew16: 0, wallScrew5: 0, concreteScrew: 0 };
  for (const h of b.hardwareItems ?? []) {
    const screws = b.cat.fix.hardware[h.id]?.screws;
    if (!screws || h.base === 'own') continue;
    if (h.base) { const [id, n] = OTHER[h.base]; count[id] += n; continue; }
    const t = timberBehind(b.parts, h);
    count[t && t < THIN ? 'bracketScrew16' : 'anchorBolt'] += screws;
  }
  const packs = (n, size) => Math.ceil((n * 1.05) / size);       // a few to spare
  const small = count.anchorBolt * 1.05 <= 50;
  if (count.anchorBolt) b.article(small ? 'anchorBolt25' : 'anchorBolt', packs(count.anchorBolt, small ? 25 : 100), `${count.anchorBolt} pieces, for the angle brackets and anchors`);
  if (count.bracketScrew16) b.article('bracketScrew16', packs(count.bracketScrew16, 25), `${count.bracketScrew16} pieces, for brackets on timber too thin for 5 × 35`);
  if (count.wallScrew5) b.article('wallScrew5', count.wallScrew5, 'two in the wall leg of every bracket');
  if (count.concreteScrew) b.article('concreteScrew', count.concreteScrew, 'one in every bracket on concrete');
}
