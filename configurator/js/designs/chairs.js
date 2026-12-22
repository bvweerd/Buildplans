// Stoelen: eenvoudige stoel (onderstel als een kruk met zarge en hoekklossen + schuine rug) en een
// loungestoel in Adirondack-stijl (zelfde constructie als de tuinbank, één zitplaats, brede armen).
import { makeTable } from './table.js';
import { benchParameters, benchGroups, buildBench } from './bench.js';
import { rad, norm } from '../core/geo.js';
import { parseSize } from '../core/catalogue.js';

const seat = { P: 1000, name: 'person 100 kg' };

/** Schuine rug op een kruk-onderstel: rugstijlen aan de buitenkant van de achterpoten (van binnenuit
 *  vastgeschroefd), rugplanken van achteren door de rugstijlen. */
function chairBack(p, b, { xo, yo, py, px, hp, H, outside }) {
  const beta = rad(p.backAngle - 90), tb = Math.tan(beta), cb = Math.cos(beta), sb = Math.sin(beta);
  const stile = '45x70', ts = 45, ws = 70, wh = ws / cb;
  const rp = outside ? '22x95' : '21x95', { t: tr, w: wr } = parseSize(rp), sp = 10;
  // rugstijl eindigt gelijk met de onderkant van de zarge (geen stomp onder de zitting)
  const wzS = parseSize(p.apron ?? '21x69').w, zStile = Math.max(60, hp - wzS), zc = (zStile + hp) / 2;
  const yC = yo - py / 2;
  const frontFace = (z) => yC - wh / 2 + (z - zc) * tb;       // y van het voorvlak van de rugstijl
  const nr = Math.max(2, Math.floor((p.backHeight - 60 + sp) / (wr + sp)));
  const sStart = 60 / cb;
  const backTop = H + (sStart + nr * (wr + sp) - sp) * cb;
  const XR = xo + ts;                                          // buitenkant rugstijlen
  for (const s of [1, -1]) {
    b.begin('Side with back stile', 'rear leg + angled back stile, screwed and glued from inside');
    const xs = s > 0 ? xo : -xo - ts;
    const poly = [[xs, frontFace(zStile), zStile], [xs, frontFace(zStile) + wh, zStile], [xs, frontFace(backTop) + ws * cb, backTop - ws * sb], [xs, frontFace(backTop), backTop]];
    b.part({ name: 'Back stile', section: stile, poly, n: [1, 0, 0], as: norm([0, tb, 1]), length: (backTop - zStile) / cb, angleA: +(p.backAngle - 90).toFixed(1), angleB: 0, remark: 'bottom angled (horizontal when installed), top square; on the outside of the rear leg' });
    // 2 schroeven van binnenuit door de achterpoot in de rugstijl (+ lijm)
    for (const z of [zStile + 18, hp - 18]) {
      const y0 = Math.max(frontFace(z), yo - py) + 10, y1 = Math.min(frontFace(z) + wh, yo) - 10;
      b.screw({ pos: [s * (xo - px), (y0 + y1) / 2, z], dir: [s, 0, 0], through: px, receive: ts, insertion: 35, type: 'structuralScrew5', label: 'rear leg–back stile (from inside + glue)' });
    }
    b.glue(1);
    b.end();
  }
  const d = [0, sb, cb], nV = [0, -cb, sb];
  for (let i = 0; i < nr; i++) {
    const sa = sStart + i * (wr + sp), se = sa + wr;
    const P = (s2, x) => [x, frontFace(H) + s2 * d[1] + nV[1] * tr, H + s2 * d[2] + nV[2] * tr];
    b.part({ name: 'Back board', visible: 'front', section: rp, poly: [P(sa, -XR), P(sa, XR), P(se, XR), P(se, -XR)], n: [0, -nV[1], -nV[2]], as: [1, 0, 0], length: 2 * XR });
    const sm = (sa + se) / 2;
    for (const s of [1, -1]) for (const f of [-0.22, 0.22]) {
      const ss = sm + f * wr;
      const front = [s * (xo + ts / 2), frontFace(H) + ss * d[1] + nV[1] * tr, H + ss * d[2] + nV[2] * tr];
      b.screw({ pos: front.map((v, k) => v - nV[k] * (tr + ws)), dir: nV, through: ws, receive: tr, insertion: Math.max(9, tr - 6), type: 'structuralScrew5', label: 'back stile–back board (from behind)' });
    }
  }
  b.bending({ name: 'Back board (leaning back)', L: 2 * (xo + ts / 2), t: tr, w: wr, n: 2, P: 400 });
  b.tilt({ name: 'leaning back (20 kg horizontally against the back, with a person of 80 kg)', P: 200, armLoad: backTop, armWeight: Math.max(1, yo), extraKg: 80, advice: 'Smaller back angle or lower back.' });
  b.size('side', [0, yo + 200, 0], [0, yo + 200, backTop], 'v', 'right', 0);
  b.text('side', [0, frontFace(H) + 60, H + 90], `${p.backAngle}°`);
  b.infoLine('Back', `${nr} boards ${rp.replace('x', ' × ')}, ${p.backAngle}° to the seat, top at ${Math.round(backTop)} mm`);
  b.step('Cut the back stiles: bottom at the back angle (becomes horizontal), top square. Glue and screw them from inside against the outside of the rear legs (3 screws, pre-drill).');
  b.step('Screw the back boards from behind through the back stiles, from bottom to top, with 10 mm spacers.');
}

export const chair = makeTable({ // #63
  id: 'chair', name: 'Chair', sv: 'Stol', category: 'Kitchen & dining', sitting: true, noneDowels: true, sideOverhang0: true, maxOverhang: 40,
  overhangLabel: 'Seat overhang (front/back)',
  description: 'Simple dining chair: base like a stool (apron with corner blocks, nothing visible), glued seat and an angled back on separate back stiles.',
  std: { length: 440, width: 420, height: 450, overhang: 15, leg: '45x45', apron: '21x69', topType: 'glued', topSection: '21x95', topDirection: 'length' },
  range: { length: [380, 560], width: [360, 500], height: [400, 480] }, load: seat,
  extraParameters: [
    { id: 'backAngle', label: 'Back angle', group: 'Dimensions', type: 'number', unit: '°', min: 95, max: 115, step: 1, defaultValue: 103, hint: 'angle between seat and back' },
    { id: 'backHeight', label: 'Backrest height', group: 'Dimensions', type: 'number', unit: 'mm', min: 250, max: 500, step: 10, defaultValue: 380, hint: 'along the back, from the seat' },
  ],
  na: chairBack,
});

const lounge = benchParameters({ length: 720, seatHeight: 340, seatDepth: 540, backAngle: 112, backHeight: 560, armrest: true, seatBoard: '28x120', armBoard: '28x145' })
  .map((x) => (x.id === 'length' ? { ...x, label: 'Width', min: 620, max: 900, step: 10 } : x));
export const loungeChair = { // #11
  id: 'loungeChair', name: 'Lounge chair (Adirondack style)', sv: 'Loungestol / Adirondackstol', category: 'Garden & patio', outside: true,
  description: 'Low lounge chair for one person with wide armrests for a glass and an angled back. Same proven construction as the garden bench (vertical legs, separate angled back stile, carriage bolts).',
  parameters: lounge, groups: benchGroups,
  build(p, b) { buildBench(b, p); b.infoLine('Stile', 'Adirondack-like: low seat, angled back, wide arms; seat horizontal instead of sloping back (more stable and easier to build)'); },
};

/** De ontwerpen in dit bestand (voor het register in index.js). */
export const designs = [chair, loungeChair];
