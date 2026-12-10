import { kskr } from '../../bouwstenen/balk.js';
import { boog } from '../../bouwstenen/boog.js';
import { parseMaat } from '../../kern/catalogus.js';
import { BX, LAT, MAT, ZC } from './constructie.js';
import { RG, delen, kN } from './hulp.js';

// bogen
// klosjes per segment volgens het klosjesschema (constructie.js): kort waar de dwarskracht klein is, lang bij de voeten,
// de steunpalen en de nok
export function bogen(b, p, k) {
  const { B, R, got, h, hk, klosHout, klosL, lagen, latTekst, nB, opF, poerX, stroken, t, xs, yL, yR, ym } = k;
  let boogInfo = null;
  for (const x of xs) {
    b.begin(got ? 'Gotische ladderboog' : 'Ladderboog', `buitenlat en binnenlat ${latTekst} over de mal gebogen, klosjes ${klosHout} ertussen volgens het klosjesschema (lang waar de dwarskracht groot is); naden op een lang klosje, verspringend${got ? '; twee helften, in de nok loodrecht afgezaagd' : ''}`);
    boogInfo = boog(b, { x0: x, ym, zc: ZC, R, vorm: p.vorm, t, hk, maat: LAT, stroken, klosMaat: `45x${hk}`, klosL, lagen });
    b.eind();
    // boogvoet tegen de binnenkant van de syll: 2 slotbouten M10 per voet (niet bij de eindbogen: te dicht bij de
    // kopse kant van de syll; daar drukt de voet tegen de syll en houdt het anker hem op de poer)
    const eind = x === xs[0] || x === xs[nB];
    if (!eind) for (const kant of [-1, 1]) for (const z of [45, 100]) b.bout({ pos: [x + BX / 2, kant < 0 ? 0 : B, z], dir: [0, -kant, 0], klem: 45 + h, d: 10, label: 'syll–boogvoet' });
    // hoekanker 90 × 90 × 40 aan de binnenkant van de boogvoet op de poer (spatkracht en opwaaien naar de poer); bij een
    // eindboog op de zijkant van de voet (tegen de binnenkant zit de voetregel van de kopgevel), met ernaast een
    // versterkt hoekanker 90 × 90 × 65 voor het eind van de syll
    if (poerX.has(x)) for (const kant of [-1, 1]) {
      const yv = kant < 0 ? yL : yR;
      if (eind) {
        const nx = x === 0 ? 1 : -1, xv = x === 0 ? BX : x;
        b.beslag({ id: 'poeranker40', pos: [xv, yv + kant * h / 2, 45], n: [nx, 0, 0], as: [0, 0, 1], maat: [90, 40, 2.5], label: `anker boogvoet op ${opF}`, toelichting: `hoekanker op de zijkant van de eindboogvoet: 4 ankerschroeven 5 × 35 in de voet, 1 betonschroef 10 × 80 in de ${opF}` });
        b.beslag({ id: 'poeranker65', pos: [xv + nx * 135, kant < 0 ? 45 : B - 45, 45], n: [0, -kant, 0], as: [0, 0, 1], maat: [90, 65, 2.5], label: `anker eind syll op ${opF}`, toelichting: 'versterkt hoekanker aan de binnenkant van de syll, naast het anker van de eindboog: 6 ankerschroeven 5 × 35, 1 betonschroef 10 × 80' });
      } else b.beslag({ id: 'poeranker40', pos: [x + BX / 2, yv, 45], n: [0, -kant, 0], as: [0, 0, 1], maat: [90, 40, 2.5], label: `anker boogvoet op ${opF}`, toelichting: `hoekanker aan de binnenkant van de boogvoet: 4 ankerschroeven 5 × 35, 1 betonschroef 10 × 80 in de ${opF}` });
    }
  }

  if (lagen > 1) b.lijmen(Math.ceil(((nB + 1) * 2 * (lagen - 1) * (boogInfo.Lt / 1000) * 0.045 * 250) / 5));   // lijmvlak per lat, ± 250 ml/m²
  return { boogInfo };
}

// gordingen: 45 × 70 plat tegen de binnenkant van de bogen
// rijen om de ± 1 m op een segment met een klosje: de schroeven gaan door de binnenlat in het klosje
export function gordingen(b, p, k) {
  const { L, V, cs, hk, rijen, t } = k;
  const gording = (s) => {
    const f = V.binnenFacet(s, 0);
    const Q = (x, u, w = 0) => [x, f.p[1] + f.tan[1] * u + f.nIn[1] * w, f.p[2] + f.tan[2] * u + f.nIn[2] * w];
    return { f, Q };
  };
  for (const [j, s] of rijen.entries()) {
    const { f, Q } = gording(s);
    const stukken = delen(0, L, cs.slice(1, -1), (j % 2) * 1000);
    for (const [a, c] of stukken) b.deel({ naam: 'Gording', rol: 'gording', doorsnede: RG, poly: [Q(a, -35), Q(c, -35), Q(c, 35), Q(a, 35)], n: f.nIn, as: [1, 0, 0], lengte: c - a, opmerking: stukken.length > 1 ? 'naad op het hart van een boog' : 'plat tegen de binnenkant van de bogen' });
    for (const xc of cs) {
      const naad = stukken.some(([a, c]) => Math.abs(a - xc) < 1 || Math.abs(c - xc) < 1);
      const dir = f.nIn.map((v) => -v);
      // twee schroeven per gordingstuk door de binnenlat in het klosje
      const plekken = naad ? [[xc - 11.5, -15], [xc - 11.5, 15], [xc + 11.5, -15], [xc + 11.5, 15]] : [[xc - 12, 0], [xc + 12, 0]];
      for (const [x, u] of plekken) b.schroef({ pos: Q(x, u, 45), dir, door: 45, ontvang: t + hk, inslag: Math.min(t + 30, 2 * t + hk - 6), type: 'konstruktionsskruv5', label: 'gording–binnenlat–klosje' });
    }
  }
  return { gording };
}

// nok (gotisch): nokklampen aan beide kanten van de boog, staande nokgording eronder
// de twee boogdelen staan met hun loodrechte zaagsnede tegen elkaar; in beide noksegmenten een klosje tot tegen het
// nokvlak, de klampen (plank, boogvorm uitgezaagd) eroverheen met per kant 2 slotbouten door het klosje. In de eindbogen
// alleen een klamp aan de binnenkant (buiten zit de gevelbekleding), geschroefd.
export function nok(b, p, k) {
  const { L, V, cs, got, h, hk, klosL, nB, t, toets, xs, ym } = k;
  let nokInfo = null;
  if (got) {
    const koopK = (m) => b.cat.zoekDoorsnede(m, MAT[p.materiaal].groepen) || b.cat.zoekDoorsnede(m, ['tryckimpregnerat']);
    const sL = V.nokS - 1, sRn = V.nokS, KH = 200;      // klamp: 200 mm langs de boog aan elke kant van de nok
    // u langs het koord van segment s op diepte d, KH vanaf het nokvlak
    const uK = (s, d, af) => (s === sL ? 1 : -1) * (V.koord(s, d) / 2 - af);
    // band van diepte dA tot h − dA (bij een hoge boog niet tot de buitenkant: de klamp past dan op een plank)
    const klampVorm = (xk, dA = 0) => [sL, sRn].map((s) => {
      const [a0, c0] = V.rand(xk, s, dA), [ah, ch] = V.rand(xk, s, h - dA), v0 = V.opKoord(xk, s, dA, uK(s, dA, KH)), vh = V.opKoord(xk, s, h - dA, uK(s, h - dA, KH));
      return s === sL ? [v0, vh, ch, c0] : [a0, ah, vh, v0];
    });
    const nodigBij = (dA) => { const [q0, qh, , qt] = klampVorm(0, dA)[0]; return qt[2] - Math.min(q0[2], qh[2]) + 5; };
    const maten = ['22x145', '28x145', '34x145', '45x145', '45x195', '45x220'].filter(koopK);
    let dA = 0, KLAMP = null;
    for (; dA <= t && !KLAMP; dA += 2) KLAMP = maten.find((m) => parseMaat(m).w >= nodigBij(dA)) ?? null;
    dA -= 2;
    if (!KLAMP) { KLAMP = maten[maten.length - 1]; dA = t; }
    const KT = parseMaat(KLAMP).t;
    const [q0, qh] = klampVorm(0, dA)[0];
    const grpK = b.cat.zoekDoorsnede(KLAMP, MAT[p.materiaal].groepen) ? {} : { groepen: ['tryckimpregnerat'] };
    const dB = hk >= 45 ? 10 : 8, lengteK = Math.round(2 * (ym - Math.min(q0[1], qh[1])));
    for (const x of xs) {
      const eindL = x === xs[0], eindR = x === xs[nB];
      const kanten = eindL ? [x + BX] : eindR ? [x - KT] : [x - KT, x + BX];
      b.begin('Nokverbinding', `nokklampen ${KLAMP.replace('x', ' × ')} ${kanten.length === 2 ? 'aan beide kanten' : 'aan de binnenkant'} over de nok, ${kanten.length === 2 ? `2 slotbouten M${dB} per boogdeel` : '2 schroeven per boogdeel'} door het klosje`);
      for (const xk of kanten) {
        let kop = null;
        for (const poly of klampVorm(xk, dA)) {
          const d = b.deel({ naam: 'Nokklamp', doorsnede: KLAMP, ...grpK, poly, n: [1, 0, 0], as: [0, 1, 0], lengte: kop ? 1 : lengteK, opmerking: kop ? undefined : `boogvorm uitgezaagd (onder- en bovenkant evenwijdig aan de boog), over de nok` });
          if (kop) d.vervolgVan = kop; else kop = d;
        }
      }
      for (const s of [sL, sRn]) {
        // 2 per boogdeel: 65 en 145 mm van het nokvlak (in het nokklosje, ≥ 4·d van de kopse kanten)
        for (const af of [65, Math.min(145, klosL[s] - 50)]) {
          const q = V.opKoord(0, s, h / 2, uK(s, h / 2, af));
          if (kanten.length === 2) b.bout({ pos: [x - KT, q[1], q[2]], dir: [1, 0, 0], klem: 2 * KT + BX, d: dB, label: 'nokklamp–klosje–nokklamp' });
          else b.schroef({ pos: [eindL ? x + BX + KT : x - KT, q[1], q[2]], dir: [eindL ? -1 : 1, 0, 0], door: KT, ontvang: BX, inslag: 35, type: kskr(KT + 35), label: 'nokklamp–klosje' });
        }
      }
      b.eind();
    }
    // staande nokgording 45 × 70 onder de nok: bovenkant tegen de binnenlatten, van onderaf geschroefd in het nokklosje
    const zN = Math.min(V.zBinnen(ym - 22.5), V.zBinnen(ym + 22.5)) - 1;
    const stukken = delen(0, L, cs.slice(1, -1), 500);
    for (const [a, c] of stukken) b.blok({ naam: 'Nokgording', rol: 'gording', doorsnede: RG, min: [a, ym - 22.5, zN - 70], max: [c, ym + 22.5, zN], opmerking: `staand onder de nok${stukken.length > 1 ? '; naad op het hart van een boog' : ''}` });
    for (const xc of cs) {
      const naad = stukken.some(([a, c]) => Math.abs(a - xc) < 1 || Math.abs(c - xc) < 1);
      for (const dx of naad ? [-11.5, 11.5] : [0]) for (const dy of [-11, 11]) {
        const z0 = zN - 70, inslag = Math.min(t + 30, 2 * t + hk - 6);
        b.schroef({ pos: [xc + dx, ym + dy, z0], dir: [0, 0, 1], door: 70, ontvang: t + hk, inslag, type: kskr(70 + inslag), label: 'nokgording–binnenlat–klosje' });
      }
    }
    // nokkracht (rekenwaarde): normaal- en dwarskracht in de nok naar de klampen; afschuifsterkte per bout per snedevlak
    // (indicatief, EN 1995 8.5): M8 ± 2,2 kN, M10 ± 3,0 kN
    const cap = 2 * 2 * (dB === 10 ? 3000 : 2200);
    if (toets.nokF > cap) b.melding('fout', `Nok: de nokkracht ${kN(toets.nokF / 1000)} kN (rekenwaarde) is meer dan 2 bouten M${dB} per boogdeel houden (± ${kN(cap / 1000)} kN). Zet de bogen dichter.`, 'sterkte.breuk');
    nokInfo = { KLAMP, dB, F: toets.nokF, cap, zN };
  }
  return { nokInfo };
}

// y-bereik van de gordingen in het gevelvlak (stijlen eronder of ernaast)
// (zOnder(y): onderkant van de gording – bij een steile gording een knik op de laagste hoek; bij gotisch ook de
// staande nokgording)
export function gordingVlakken(b, p, k) {
  const { gording, nokInfo, rijen, ym } = k;
  const gordingY = rijen.map((s) => {
    const { Q } = gording(s), hk4 = [[-35, 0], [35, 0], [35, 45], [-35, 45]].map(([u, w]) => { const q = Q(0, u, w); return [q[1], q[2]]; });
    const ys = hk4.map((q) => q[0]), knik = hk4.reduce((m, q) => (q[1] < m[1] ? q : m));
    const zOnder = (y) => {
      let z = Infinity;
      for (let i = 0; i < 4; i++) { const [a, c] = [hk4[i], hk4[(i + 1) % 4]]; if (y >= Math.min(a[0], c[0]) - 1e-6 && y <= Math.max(a[0], c[0]) + 1e-6 && Math.abs(c[0] - a[0]) > 1e-6) z = Math.min(z, a[1] + ((y - a[0]) * (c[1] - a[1])) / (c[0] - a[0])); }
      return Number.isFinite(z) ? z : knik[1];
    };
    // de twee onderkanten naast de knik als rechte lijnen (een stijl eronder volgt er één; de andere ligt dan hoger)
    const ik = hk4.indexOf(knik), vlakken = [hk4[(ik + 3) % 4], hk4[(ik + 1) % 4]].sort((q1, q2) => q1[0] - q2[0]).map((q) => (y) => knik[1] + ((y - knik[0]) * (q[1] - knik[1])) / (q[0] - knik[0] || 1e-9));   // [links, rechts]
    return { s, y0: Math.min(...ys), y1: Math.max(...ys), zOnder, knik, vlakken };
  });
  if (nokInfo) gordingY.push({ s: null, y0: ym - 22.5, y1: ym + 22.5, zOnder: () => nokInfo.zN - 70, knik: [ym, nokInfo.zN - 70], vlakken: [() => nokInfo.zN - 70, () => nokInfo.zN - 70] });
  return { gordingY };
}
