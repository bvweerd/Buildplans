import { kskr } from '../../blocks/beam.js';
import { arch } from '../../blocks/arch.js';
import { parseSize } from '../../core/catalogue.js';
import { BX, LAT, MAT, ZC } from './structure.js';
import { RG, parts, kN } from './helpers.js';

// bogen
// klosjes per segment volgens het klosjesschema (constructie.js): kort waar de dwarskracht klein is, lang bij de voeten,
// de steunpalen en de nok
export function arches(b, p, k) {
  const { B, R, got, h, hk, cleatWood, cleatL, layers, latText, nB, atF, footingX, strips, t, xs, yL, yR, ym } = k;
  let archInfo = null;
  for (const x of xs) {
    b.begin(got ? 'Gothic ladder arch' : 'Ladder arch', `outer lath and inner lath ${latText} bent over the jig, cleats ${cleatWood} between them by the cleat plan (long where the shear force is high); seams on a long cleat, staggered${got ? '; two halves, cut square at the ridge' : ''}`);
    archInfo = arch(b, { x0: x, ym, zc: ZC, R, shape: p.shape, t, hk, size: LAT, strips, cleatSize: `45x${hk}`, cleatL, layers });
    b.end();
    // boogvoet tegen de binnenkant van de syll: 2 slotbouten M10 per voet (niet bij de eindbogen: te dicht bij de
    // kopse kant van de syll; daar drukt de voet tegen de syll en houdt het anker hem op de poer)
    const end = x === xs[0] || x === xs[nB];
    if (!end) for (const side of [-1, 1]) for (const z of [45, 100]) b.bolt({ pos: [x + BX / 2, side < 0 ? 0 : B, z], dir: [0, -side, 0], clamp: 45 + h, d: 10, label: 'sill–arch foot' });
    // hoekanker 90 × 90 × 40 aan de binnenkant van de boogvoet op de poer (spatkracht en opwaaien naar de poer); bij een
    // eindboog op de zijkant van de voet (tegen de binnenkant zit de voetregel van de kopgevel), met ernaast een
    // versterkt hoekanker 90 × 90 × 65 voor het eind van de syll
    if (footingX.has(x)) for (const side of [-1, 1]) {
      const yv = side < 0 ? yL : yR;
      if (end) {
        const nx = x === 0 ? 1 : -1, xv = x === 0 ? BX : x;
        b.hardware({ id: 'footingAnchor40', pos: [xv, yv + side * h / 2, 45], n: [nx, 0, 0], as: [0, 0, 1], size: [90, 40, 2.5], label: `anchor arch foot on ${atF}`, explanation: `angle anchor on the side of the end arch foot: 4 anchor screws 5 × 35 in the foot, 1 concrete screw 10 × 80 in the ${atF}` });
        b.hardware({ id: 'footingAnchor65', pos: [xv + nx * 135, side < 0 ? 45 : B - 45, 45], n: [0, -side, 0], as: [0, 0, 1], size: [90, 65, 2.5], label: `anchor end of sill plate on ${atF}`, explanation: 'reinforced angle anchor on the inside of the sill, next to the end arch anchor: 6 anchor screws 5 × 35, 1 concrete screw 10 × 80' });
      } else b.hardware({ id: 'footingAnchor40', pos: [x + BX / 2, yv, 45], n: [0, -side, 0], as: [0, 0, 1], size: [90, 40, 2.5], label: `anchor arch foot on ${atF}`, explanation: `angle anchor on the inside of the arch foot: 4 anchor screws 5 × 35, 1 concrete screw 10 × 80 in the ${atF}` });
    }
  }

  if (layers > 1) b.glue(Math.ceil(((nB + 1) * 2 * (layers - 1) * (archInfo.Lt / 1000) * 0.045 * 250) / 5));   // lijmvlak per lat, ± 250 ml/m²
  return { archInfo };
}

// gordingen: 45 × 70 plat tegen de binnenkant van de bogen
// rijen om de ± 1 m op een segment met een klosje: de schroeven gaan door de binnenlat in het klosje
export function purlins(b, p, k) {
  const { L, V, cs, hk, rows, t } = k;
  const purlin = (s) => {
    const f = V.insideFacet(s, 0);
    const Q = (x, u, w = 0) => [x, f.p[1] + f.tan[1] * u + f.nIn[1] * w, f.p[2] + f.tan[2] * u + f.nIn[2] * w];
    return { f, Q };
  };
  for (const [j, s] of rows.entries()) {
    const { f, Q } = purlin(s);
    const pieces = parts(0, L, cs.slice(1, -1), (j % 2) * 1000);
    for (const [a, c] of pieces) b.part({ name: 'Purlin', role: 'purlin', section: RG, poly: [Q(a, -35), Q(c, -35), Q(c, 35), Q(a, 35)], n: f.nIn, as: [1, 0, 0], length: c - a, remark: pieces.length > 1 ? 'joint on the centre of an arch' : 'flat against the inside of the arches' });
    for (const xc of cs) {
      const seam = pieces.some(([a, c]) => Math.abs(a - xc) < 1 || Math.abs(c - xc) < 1);
      const dir = f.nIn.map((v) => -v);
      // twee schroeven per gordingstuk door de binnenlat in het klosje
      const spots = seam ? [[xc - 11.5, -15], [xc - 11.5, 15], [xc + 11.5, -15], [xc + 11.5, 15]] : [[xc - 12, 0], [xc + 12, 0]];
      for (const [x, u] of spots) b.screw({ pos: Q(x, u, 45), dir, through: 45, receive: t + hk, insertion: Math.min(t + 30, 2 * t + hk - 6), type: 'structuralScrew5', label: 'purlin–inner lath–small block' });
    }
  }
  return { purlin };
}

// nok (gotisch): nokklampen aan beide kanten van de boog, staande nokgording eronder
// de twee boogdelen staan met hun loodrechte zaagsnede tegen elkaar; in beide noksegmenten een klosje tot tegen het
// nokvlak, de klampen (plank, boogvorm uitgezaagd) eroverheen met per kant 2 slotbouten door het klosje. In de eindbogen
// alleen een klamp aan de binnenkant (buiten zit de gevelbekleding), geschroefd.
export function ridge(b, p, k) {
  const { L, V, cs, got, h, hk, cleatL, nB, t, check, xs, ym } = k;
  let ridgeInfo = null;
  if (got) {
    const buyItK = (m) => b.cat.searchSection(m, MAT[p.material].groups) || b.cat.searchSection(m, ['pressureTreated']);
    const sL = V.ridgeS - 1, sRn = V.ridgeS, KH = 200;      // klamp: 200 mm langs de boog aan elke kant van de nok
    // u langs het koord van segment s op diepte d, KH vanaf het nokvlak
    const uK = (s, d, off) => (s === sL ? 1 : -1) * (V.chord(s, d) / 2 - off);
    // band van diepte dA tot h − dA (bij een hoge boog niet tot de buitenkant: de klamp past dan op een plank)
    const ledgeShape = (xk, dA = 0) => [sL, sRn].map((s) => {
      const [a0, c0] = V.edge(xk, s, dA), [ah, ch] = V.edge(xk, s, h - dA), v0 = V.atChord(xk, s, dA, uK(s, dA, KH)), vh = V.atChord(xk, s, h - dA, uK(s, h - dA, KH));
      return s === sL ? [v0, vh, ch, c0] : [a0, ah, vh, v0];
    });
    const neededAt = (dA) => { const [q0, qh, , qt] = ledgeShape(0, dA)[0]; return qt[2] - Math.min(q0[2], qh[2]) + 5; };
    const sizes = ['22x145', '28x145', '34x145', '45x145', '45x195', '45x220'].filter(buyItK);
    let dA = 0, LEDGE = null;
    for (; dA <= t && !LEDGE; dA += 2) LEDGE = sizes.find((m) => parseSize(m).w >= neededAt(dA)) ?? null;
    dA -= 2;
    if (!LEDGE) { LEDGE = sizes[sizes.length - 1]; dA = t; }
    const KT = parseSize(LEDGE).t;
    const [q0, qh] = ledgeShape(0, dA)[0];
    const grpK = b.cat.searchSection(LEDGE, MAT[p.material].groups) ? {} : { groups: ['pressureTreated'] };
    const dB = hk >= 45 ? 10 : 8, lengthK = Math.round(2 * (ym - Math.min(q0[1], qh[1])));
    for (const x of xs) {
      const endL = x === xs[0], endR = x === xs[nB];
      const sides = endL ? [x + BX] : endR ? [x - KT] : [x - KT, x + BX];
      b.begin('Ridge joint', `ridge ledges ${LEDGE.replace('x', ' × ')} ${sides.length === 2 ? 'on both sides' : 'on the inside'} over the ridge, ${sides.length === 2 ? `2 carriage bolts M${dB} per arch part` : '2 screws per arch part'} through the cleat`);
      for (const xk of sides) {
        let head = null;
        for (const poly of ledgeShape(xk, dA)) {
          const d = b.part({ name: 'Ridge cleat', section: LEDGE, ...grpK, poly, n: [1, 0, 0], as: [0, 1, 0], length: head ? 1 : lengthK, remark: head ? undefined : `arch shape cut out (bottom and top parallel to the arch), over the ridge` });
          if (head) d.continuationFrom = head; else head = d;
        }
      }
      for (const s of [sL, sRn]) {
        // 2 per boogdeel: 65 en 145 mm van het nokvlak (in het nokklosje, ≥ 4·d van de kopse kanten)
        for (const off of [65, Math.min(145, cleatL[s] - 50)]) {
          const q = V.atChord(0, s, h / 2, uK(s, h / 2, off));
          if (sides.length === 2) b.bolt({ pos: [x - KT, q[1], q[2]], dir: [1, 0, 0], clamp: 2 * KT + BX, d: dB, label: 'ridge cleat–small block–ridge cleat' });
          else b.screw({ pos: [endL ? x + BX + KT : x - KT, q[1], q[2]], dir: [endL ? -1 : 1, 0, 0], through: KT, receive: BX, insertion: 35, type: kskr(KT + 35), label: 'ridge cleat–small block' });
        }
      }
      b.end();
    }
    // staande nokgording 45 × 70 onder de nok: bovenkant tegen de binnenlatten, van onderaf geschroefd in het nokklosje
    const zN = Math.min(V.zInside(ym - 22.5), V.zInside(ym + 22.5)) - 1;
    const pieces = parts(0, L, cs.slice(1, -1), 500);
    for (const [a, c] of pieces) b.block({ name: 'Ridge purlin', role: 'purlin', section: RG, min: [a, ym - 22.5, zN - 70], max: [c, ym + 22.5, zN], remark: `upright under the ridge${pieces.length > 1 ? '; joint on the centre of an arch' : ''}` });
    for (const xc of cs) {
      const seam = pieces.some(([a, c]) => Math.abs(a - xc) < 1 || Math.abs(c - xc) < 1);
      for (const dx of seam ? [-11.5, 11.5] : [0]) for (const dy of [-11, 11]) {
        const z0 = zN - 70, insertion = Math.min(t + 30, 2 * t + hk - 6);
        b.screw({ pos: [xc + dx, ym + dy, z0], dir: [0, 0, 1], through: 70, receive: t + hk, insertion, type: kskr(70 + insertion), label: 'ridge purlin–inner lath–small block' });
      }
    }
    // nokkracht (rekenwaarde): normaal- en dwarskracht in de nok naar de klampen; afschuifsterkte per bout per snedevlak
    // (indicatief, EN 1995 8.5): M8 ± 2,2 kN, M10 ± 3,0 kN
    const cap = 2 * 2 * (dB === 10 ? 3000 : 2200);
    if (check.ridgeF > cap) b.message('error', `Ridge: the ridge force ${kN(check.ridgeF / 1000)} kN (design value) is more than 2 bolts M${dB} per arch part hold (± ${kN(cap / 1000)} kN). Put the arches closer together.`, 'strength.failure');
    ridgeInfo = { LEDGE, dB, F: check.ridgeF, cap, zN };
  }
  return { ridgeInfo };
}

// y-bereik van de gordingen in het gevelvlak (stijlen eronder of ernaast)
// (zOnder(y): onderkant van de gording – bij een steile gording een knik op de laagste hoek; bij gotisch ook de
// staande nokgording)
export function purlinSurfaces(b, p, k) {
  const { purlin, ridgeInfo, rows, ym } = k;
  const purlinY = rows.map((s) => {
    const { Q } = purlin(s), hk4 = [[-35, 0], [35, 0], [35, 45], [-35, 45]].map(([u, w]) => { const q = Q(0, u, w); return [q[1], q[2]]; });
    const ys = hk4.map((q) => q[0]), kink = hk4.reduce((m, q) => (q[1] < m[1] ? q : m));
    const zLower = (y) => {
      let z = Infinity;
      for (let i = 0; i < 4; i++) { const [a, c] = [hk4[i], hk4[(i + 1) % 4]]; if (y >= Math.min(a[0], c[0]) - 1e-6 && y <= Math.max(a[0], c[0]) + 1e-6 && Math.abs(c[0] - a[0]) > 1e-6) z = Math.min(z, a[1] + ((y - a[0]) * (c[1] - a[1])) / (c[0] - a[0])); }
      return Number.isFinite(z) ? z : kink[1];
    };
    // de twee onderkanten naast de knik als rechte lijnen (een stijl eronder volgt er één; de andere ligt dan hoger)
    const ik = hk4.indexOf(kink), surfaces = [hk4[(ik + 3) % 4], hk4[(ik + 1) % 4]].sort((q1, q2) => q1[0] - q2[0]).map((q) => (y) => kink[1] + ((y - kink[0]) * (q[1] - kink[1])) / (q[0] - kink[0] || 1e-9));   // [links, rechts]
    return { s, y0: Math.min(...ys), y1: Math.max(...ys), zLower, kink, surfaces };
  });
  if (ridgeInfo) purlinY.push({ s: null, y0: ym - 22.5, y1: ym + 22.5, zLower: () => ridgeInfo.zN - 70, kink: [ym, ridgeInfo.zN - 70], surfaces: [() => ridgeInfo.zN - 70, () => ridgeInfo.zN - 70] });
  return { purlinY };
}
