// Kas: keuze van de uitzetramen, spanten met nok, hanenbalken en dwarsverbindingen, de uitzetramen zelf,
// de beplating (kanaalplaat), dakvoetregels en klemlatten.
import { norm } from '../../kern/geo.js';
import { PLAAT, kskr } from './maten.js';

/**
 * Dakvlak-helpers en de vakken met een uitzetraam. De onderste raveelregel van een raam hangt 95 mm onder het
 * dakvlak; bij een lage helling en een lang raam zakt hij tot in de dwarsverbinding naast het spant. Die komt dan
 * aan de kant van het spant zonder raam; hebben beide vakken een raam, dan vervalt het raam rechts van het spant.
 */
export function kiesRamen(c) {
  const { p, b, g, B, H, SD, ca, sa, yr, Ztop, ovR, nV, sD, gD, hoh } = c;
  // punt in een dakvlak: s = afstand langs de helling vanaf de nok omlaag, h = loodrecht naar buiten
  const P = (rechts, x, s, h) => { const y = yr - s * ca - h * sa, z = Ztop - s * sa + h * ca; return [x, rechts ? B - y : y, z]; };
  const dS = (rechts) => [0, rechts ? ca : -ca, -sa], nD = (rechts) => [0, rechts ? sa : -sa, ca];
  const sEave = (yr + ovR) / ca;                         // nok → onderrand dakplaat
  // dwarsverbinding (trekbalk) om het andere spant, of op elk spant als de bovenregel (plat) de spatkracht van het
  // spant ertussen niet haalt of de bouten te veel trek krijgen (zelfde toets als constructie() in afwerking.js)
  const Hsp = ((((sD + gD / ca) * hoh) / 1000) * B * B) / (8 * (Ztop - H));
  const regelOk = (n) => { const Lr = n * hoh, P2 = g * Hsp, W = (SD * 45 * 45) / 6, I = (SD * 45 ** 3) / 12; return (g * P2 * Lr) / 4 / W <= 12 && (P2 * Lr ** 3) / (48 * 9000 * I) <= Math.max(2, Lr / 200) && (g * Hsp * n) / 1000 <= 6; };
  const tieEvery = regelOk(2) ? 2 : 1;
  const Lv = p.raamLengte, sT = 160, sB = sT + Lv;
  const ramen = /** @type {Record<string, Set<number>>} */ ({ false: new Set(), true: new Set() });   // per dakvlak: indices van vakken met raam
  if (p.ramen > 0) {
    if (sB + 200 > yr / ca) b.aangepast(`Uitzetraam ${Lv} mm is te lang voor dit dakvlak: maak het korter.`);
    const binnen = Array.from({ length: nV - 2 }, (_, k) => k + 1);   // geen ramen in de eindvakken
    const kies = (n, offset) => { const uit = []; if (!binnen.length) return uit; for (let k = 0; k < n; k++) uit.push(binnen[Math.min(binnen.length - 1, Math.floor(((k + 0.5 + offset) * binnen.length) / n))]); return [...new Set(uit)]; };
    let n = p.ramen;
    if (n > binnen.length) { b.aangepast(`${n} uitzetramen per dakvlak passen niet (${binnen.length} vakken zonder eindvak): ${binnen.length} gebruikt.`); n = binnen.length; }
    if (p.ramenDak !== 'beide') for (const k of kies(n, 0)) ramen.false.add(k);
    else if (2 * n <= binnen.length) {
      // om en om over beide dakvlakken: 2n plekken gelijkmatig verdeeld, afwisselend links en rechts
      kies(2 * n, 0).forEach((k, i) => ramen[String(i % 2 === 1)].add(k));
    } else {
      // meer ramen dan vakken: eerst om en om (links de oneven, rechts de even vakken), de rest per dakvlak
      // gelijkmatig over de vakken die daar nog vrij zijn
      binnen.forEach((k, i) => ramen[String(i % 2 === 1)].add(k));
      for (const kant of [false, true]) {
        const vrij = binnen.filter((k) => !ramen[String(kant)].has(k)), extra = n - ramen[String(kant)].size;
        // één extra raam aan het eind (links achteraan, rechts vooraan): dan staan er per dakvlak maar twee naast elkaar
        const plek = (j) => (extra === 1 ? 0 : Math.floor(((j + 0.5) * vrij.length) / extra));
        for (let j = 0; j < extra; j++) ramen[String(kant)].add(vrij[kant ? plek(j) : vrij.length - 1 - plek(j)]);
      }
    }
  }
  const raveelInDwars = Ztop - sB * sa - 95 * ca < H + SD + 1;
  const raamIn = (k) => ramen.false.has(k) || ramen.true.has(k);
  const dwarsLinks = new Set();
  if (raveelInDwars) for (let i = tieEvery; i < nV; i += tieEvery) {
    if (!raamIn(i)) continue;
    if (!raamIn(i - 1)) { dwarsLinks.add(i); continue; }
    ramen.false.delete(i); ramen.true.delete(i);
    b.aangepast(`Uitzetraam in vak ${i + 1} vervalt: de onderste raveelregel zou in de dwarsverbinding zakken (lage dakhelling, lang raam).`);
  }
  Object.assign(c, { P, dS, nD, sEave, tieEvery, Lv, sT, sB, ramen, dwarsLinks });
}

/** Spanten (twee dakspanten per spant), nokbalk, hanenbalken en dwarsverbindingen om het andere spant. */
export function spanten(c) {
  const { p, b, L, B, H, S, SD, ta, ca, sa, bS, yr, dV, Ztop, zt, zu, xs, delen, ramen, sB, tieEvery, dwarsLinks } = c;
  const spant = (x, rechts) => {
    const Y = (y) => (rechts ? B - y : y);
    const pts = [[0, H], [bS, H], [yr, zu(yr)], [yr, Ztop], [0, zt(0)]].map(([y, z]) => [x, Y(y), z]);
    b.deel({ naam: 'Dakspant', doorsnede: S, poly: rechts ? pts.reverse() : pts, n: [1, 0, 0], as: norm([0, rechts ? -ca : ca, sa]), lengte: yr / ca + 10, hoekA: p.dakhelling, hoekB: p.dakhelling, opmerking: `vogelbek ${bS} mm op de bovenregel, nokkant loodrecht (${p.dakhelling}°)` });
    // vogelbek: van bovenaf door de spant in bovenregel en stijl
    const yv = Y(bS / 2), dv = zt(bS / 2) - H;
    b.schroef({ pos: [x + 22.5, yv, zt(bS / 2)], dir: [0, 0, -1], door: dv, ontvang: 45 + 200, inslag: 60, type: kskr(dv + 60), label: 'spant–bovenregel' });
    // houtskeletbouw: twee schuine schroeven (van beide zijvlakken) door de vogelbek in de bovenregel, geen hoekijzers
    for (const sx of [-1, 1]) b.schroef({ pos: [sx < 0 ? x : x + 45, Y(bS - 15), H + 45], dir: norm([-sx * 0.45, 0, -0.9]), door: 50, ontvang: 45, inslag: 40, type: 'konstruktionsskruv5', label: 'spant–bovenregel (schuin)' });
    // schuin in de nokbalk
    const yn = Y(yr - 40), dn = norm([0, rechts ? -1 : 1, -1]);
    b.schroef({ paar: true, pos: [x + 22.5, yn, zt(yr - 40)], dir: dn, door: 57, ontvang: 45, inslag: 40, type: 'konstruktionsskruv5', label: 'spant–nokbalk (schuin)' });
  };
  const nok = delen(0, L, 500);
  for (const [a2, c2] of nok) b.blok({ naam: 'Nokbalk', doorsnede: S, min: [a2, yr, Ztop - SD], max: [c2, yr + 45, Ztop], opmerking: nok.length > 1 ? 'stuik op het hart van een spant' : undefined });
  // hanenbalk: naast de spant, uiteinden mee onder de dakhelling
  const zc1 = Ztop - dV - 60;
  const yt = (z) => yr - (Ztop - z) / ta;                 // bovenkant spant op hoogte z (links)
  const yuL = (z) => (z <= H ? bS : yr - (Ztop - dV - z) / ta);   // onderkant spant op hoogte z
  for (const [i, x] of xs.entries()) {
    const eind = i === 0 || i === xs.length - 1;
    b.begin(eind ? 'Eindspant' : 'Spant', 'twee dakspanten tegen de nokbalk' + (eind ? '' : ', hanenbalk ertussen'));
    spant(x, false); spant(x, true);
    // hanenbalk aan de kant zonder uitzetraam; zitten er aan beide kanten ramen, dan zakt hij tot onder de raveelregels
    const raamIn = (k) => ramen.false.has(k) || ramen.true.has(k);
    const kantH = !raamIn(i - 1) ? -1 : !raamIn(i) ? 1 : -1;
    const zLaag = Ztop - sB * sa - 95 * ca - 20;
    const hz1 = raamIn(i - 1) && raamIn(i) ? Math.min(zc1, zLaag) : zc1, hz0 = hz1 - SD;
    if (!eind && hz0 > H + 300) {
      const xh = kantH < 0 ? x - 45 : x + 45;
      const zc0 = hz0, zc1 = hz1;
      const poly = [[xh, yt(zc0), zc0], [xh, B - yt(zc0), zc0], [xh, B - yt(zc1), zc1], [xh, yt(zc1), zc1]];
      b.deel({ naam: 'Hanenbalk', doorsnede: S, poly, n: [1, 0, 0], as: [0, 1, 0], lengte: B - 2 * yt(zc0), hoekA: 90 - p.dakhelling, hoekB: 90 - p.dakhelling, opmerking: 'uiteinden evenwijdig aan de dakhelling' });
      for (const rechts of [false, true]) for (const dz of [-35, 35]) {
        const z = (zc0 + zc1) / 2 + dz, ym = (yt(z) + yuL(z)) / 2;
        b.bout({ pos: [kantH < 0 ? xh : xh + 45, rechts ? B - ym : ym, z], dir: [-kantH, 0, 0], klem: 90, d: 10, label: 'hanenbalk–spant' });
      }
    }
    b.eind();
    // dwarsverbinding (trekbalk) op de bovenregels, om het andere spant
    if (!eind && i % tieEvery === 0) {
      const links = dwarsLinks.has(i), xd = links ? x - 45 : x + 45, top = H + SD;
      let pts;
      if (zt(0) >= top) pts = [[0, H], [B, H], [B, top], [0, top]];
      else { const y1 = yt(top); pts = [[0, H], [B, H], [B, zt(0)], [B - y1, top], [y1, top], [0, zt(0)]]; }
      b.deel({ naam: 'Dwarsverbinding', doorsnede: S, poly: pts.map(([y, z]) => [xd, y, z]), n: [1, 0, 0], as: [0, 1, 0], lengte: B, opmerking: 'op de bovenregels, naast de spant; uiteinden gelijk met de buitenkant' });
      for (const rechts of [false, true]) {
        for (const [y, z] of [[60, H + 60], [110, H + 110]]) b.bout({ pos: [links ? xd : xd + 45, rechts ? B - y : y, z], dir: [links ? 1 : -1, 0, 0], klem: 90, d: 10, label: 'dwarsverbinding–spant' });
        const yy = rechts ? B - 72.5 : 72.5, ztop = Math.min(top, zt(72.5));
        b.schroef({ pos: [xd + 22.5, yy, ztop], dir: [0, 0, -1], door: ztop - H, ontvang: 45, inslag: 40, type: kskr(ztop - H + 40), label: 'dwarsverbinding–bovenregel' });
      }
    }
  }
}

/** Uitzetramen: raveelregels, vaste kopregel, raamkader met kanaalplaat, scharnieren en opener of stormhaak. */
export function uitzetramen(c) {
  const { p, b, SD, ca, yr, xs, ramen, P, dS, nD, sT, sB, Lv } = c;
  let nRamen = 0;
  for (const rechts of [false, true]) for (const k of ramen[String(rechts)]) {
    if (sB + 200 > yr / ca) continue;
    nRamen++;
    const x0 = xs[k], x1 = xs[k + 1], xa = x0 + 22.5 + 2, xb = x1 + 22.5 - 2;
    // raveelregels tussen de spanten (bovenkant gelijk met de spanten)
    for (const [naam, s0] of /** @type {[string, number][]} */ ([['Raveelregel boven', sT - 24], ['Raveelregel onder', sB - 45]])) {
      b.deel({ naam, doorsnede: '45x95', poly: [P(rechts, x0 + 45, s0, 0), P(rechts, x1, s0, 0), P(rechts, x1, s0, -95), P(rechts, x0 + 45, s0, -95)], n: dS(rechts), as: [1, 0, 0], lengte: x1 - x0 - 45 });
      for (const [xf, d] of /** @type {[number, number][]} */ ([[x0, 1], [x1 + 45, -1]])) b.schroef({ paar: true, pos: P(rechts, xf, s0 + 22.5, -47.5), dir: [d, 0, 0], door: 45, ontvang: 95, inslag: 60, type: 'konstruktionsskruv5', label: 'spant–raveelregel' });
    }
    // vaste kopregel boven het raam (scharnierkant)
    b.deel({ naam: 'Kopregel uitzetraam', doorsnede: '45x45', poly: [P(rechts, xa, sT - 48, 0), P(rechts, xb, sT - 48, 0), P(rechts, xb, sT - 3, 0), P(rechts, xa, sT - 3, 0)], n: nD(rechts), as: [1, 0, 0], lengte: xb - xa });
    for (const xc of [x0 + 22.5, x1 + 22.5]) b.schroef({ pos: P(rechts, xc + (xc < (xa + xb) / 2 ? 8 : -8), sT - 25.5, 45), dir: nD(rechts).map((v) => -v), door: 45, ontvang: SD, inslag: 60, type: 'konstruktionsskruv5', label: 'kopregel–spant' });
    b.schroef({ pos: P(rechts, (xa + xb) / 2, sT - 14, 45), dir: nD(rechts).map((v) => -v), door: 45, ontvang: 95, inslag: 40, type: 'konstruktionsskruv5', label: 'kopregel–raveelregel' });
    // raam: kader 45 × 45, kanaalplaat erop
    b.begin(`Uitzetraam ${Math.round(xb - xa)} × ${Lv}`, 'kader 45 × 45 met kanaalplaat 16 mm, scharnieren aan de kopregel, opener aan de onderregel');
    b.deel({ naam: 'Raamstijl', doorsnede: '45x45', poly: [P(rechts, xa, sT, 0), P(rechts, xa + 45, sT, 0), P(rechts, xa + 45, sB, 0), P(rechts, xa, sB, 0)], n: nD(rechts), as: dS(rechts), lengte: Lv });
    b.deel({ naam: 'Raamstijl', doorsnede: '45x45', poly: [P(rechts, xb - 45, sT, 0), P(rechts, xb, sT, 0), P(rechts, xb, sB, 0), P(rechts, xb - 45, sB, 0)], n: nD(rechts), as: dS(rechts), lengte: Lv });
    for (const [naam, s0] of [['Raamregel boven', sT], ['Raamregel onder', sB - 45]]) {
      b.deel({ naam, doorsnede: '45x45', poly: [P(rechts, xa + 45, s0, 0), P(rechts, xb - 45, s0, 0), P(rechts, xb - 45, s0 + 45, 0), P(rechts, xa + 45, s0 + 45, 0)], n: nD(rechts), as: [1, 0, 0], lengte: xb - xa - 90 });
      for (const [xf, d] of [[xa, 1], [xb, -1]]) b.schroef({ pos: P(rechts, xf, s0 + 22.5, 22.5), dir: [d, 0, 0], door: 45, ontvang: 45, inslag: 35, type: 'konstruktionsskruv5', label: 'raamstijl–raamregel (+ lijm)' });
      b.lijmen(2);
    }
    b.bekleding({ naam: 'Kanaalplaat uitzetraam', poly: [P(rechts, xa, sT, 45), P(rechts, xb, sT, 45), P(rechts, xb, sB + 10, 45), P(rechts, xa, sB + 10, 45)], n: nD(rechts), as: [1, 0, 0], t: PLAAT, kleur: '#d9ecf2', doorzicht: 0.35, kg: 0 });
    for (const xh of [xa + 120, xb - 120]) b.beslag({ id: 'fonstergangjarn', pos: P(rechts, xh, sT + 25, 45), n: nD(rechts), as: dS(rechts), draaias: [1, 0, 0], pen: P(rechts, xh, sT - 1.5, 45), maat: [90, 30, 2], label: 'raamscharnier', toelichting: 'kort blad op de vaste kopregel' });
    {
      const xm = (xa + xb) / 2, gr = '#8d9196';
      if (p.opener === 'automatisch') b.bekleding({ naam: 'Opener: cilinder', poly: [P(rechts, xm - 160, sB - 45, -70), P(rechts, xm + 160, sB - 45, -70), P(rechts, xm + 160, sB - 45, -40), P(rechts, xm - 160, sB - 45, -40)], n: dS(rechts).map((v) => -v), as: [1, 0, 0], t: 30, kleur: gr, kg: 0 });
      b.bekleding({ naam: 'Uitzetstang', poly: [P(rechts, xm + 140, sB - 62, -58), P(rechts, xm + 140, sB - 68, -52), P(rechts, xm + 140, sB - 52, 24), P(rechts, xm + 140, sB - 46, 18)], n: [1, 0, 0], as: dS(rechts), t: 8, kleur: gr, kg: 0 });
    }
    if (p.opener === 'automatisch') b.beslag({ id: 'raamopener', pos: P(rechts, (xa + xb) / 2, sB - 45, 22.5), n: dS(rechts).map((v) => -v), as: [1, 0, 0], maat: [120, 40, 30], label: 'automatische raamuitzetter', toelichting: 'cilinder op de onderste raveelregel, arm aan de raamregel' });
    else b.beslag({ id: 'stormhake', pos: P(rechts, (xa + xb) / 2, sB - 45, 22.5), n: dS(rechts).map((v) => -v), as: [1, 0, 0], maat: [250, 20, 4], label: 'raamuitzetter (stormhaak)', toelichting: 'op de raamregel, oog op de onderste raveelregel' });
    b.eind();
  }
  c.nRamen = nRamen;
}

/** Kanaalplaat op dak en langswanden, nokprofiel en de plaatartikelen. */
export function beplating(c) {
  const { b, L, B, H, ca, yr, Ztop, zt, nV, cs, ramen, P, nD, sEave, sT, sB } = c;
  let m2 = 0;
  const plaat = (naam, poly, n, as) => {
    b.bekleding({ naam, poly, n, as, t: PLAAT, kleur: '#d9ecf2', doorzicht: 0.35, kg: 0 });
    // oppervlak van een vlakke veelhoek
    let A2 = [0, 0, 0];
    for (let q = 0; q < poly.length; q++) { const u = poly[q], v = poly[(q + 1) % poly.length]; A2 = [A2[0] + u[1] * v[2] - u[2] * v[1], A2[1] + u[2] * v[0] - u[0] * v[2], A2[2] + u[0] * v[1] - u[1] * v[0]]; }
    m2 += Math.hypot(...A2) / 2 / 1e6;
  };
  for (const rechts of [false, true]) {
    for (let k = 0; k < nV; k++) {
      const xa = k === 0 ? -PLAAT : cs[k] + 10, xb = k === nV - 1 ? L + PLAAT : cs[k + 1] - 10;
      const stukken = ramen[String(rechts)].has(k) && sB + 200 <= yr / ca ? [[0, sT - 48], [sB + 2, sEave]] : [[0, sEave]];
      for (const [s0, s1] of stukken) plaat('Kanaalplaat dak', [P(rechts, xa, s0, 0), P(rechts, xb, s0, 0), P(rechts, xb, s1, 0), P(rechts, xa, s1, 0)], nD(rechts), [1, 0, 0]);
    }
    // langswand
    const yW = rechts ? B : 0;
    for (let k = 0; k < nV; k++) {
      const xa = k === 0 ? -PLAAT : cs[k] + 10, xb = k === nV - 1 ? L + PLAAT : cs[k + 1] - 10;
      plaat('Kanaalplaat wand', [[xa, yW, 0], [xb, yW, 0], [xb, yW, zt(0)], [xa, yW, zt(0)]], [0, rechts ? 1 : -1, 0], [1, 0, 0]);
    }
  }
  // kopgevels (oppervlak, de vlakken zelf staan hierboven)
  const gevelM2 = 2 * (B * H + (B / 2) * (Ztop - H)) / 1e6;
  m2 += gevelM2;
  const profiel = (2 * 2 * L + 4 * sEave + 2 * 2 * H) / 1000 + (2 * Math.max(0, Math.ceil(B / 1050) - 1) * H) / 1000;   // U-profielen randen + H-profielen gevels
  b.bekleding({ naam: 'Nokprofiel', poly: [[-PLAAT, yr - 60, Ztop + PLAAT], [L + PLAAT, yr - 60, Ztop + PLAAT], [L + PLAAT, B - yr + 60, Ztop + PLAAT], [-PLAAT, B - yr + 60, Ztop + PLAAT]], n: [0, 0, 1], as: [1, 0, 0], t: 6, kleur: '#b9bdc1', kg: 0 });
  b.artikel('kanaalplaat16', Math.ceil(m2 * 1.1), `${m2.toFixed(1).replace('.', ',')} m² dak, wanden en gevels + 10 % snijverlies (platen 1000/1050 breed)`);
  b.artikel('kanaalprofiel', Math.ceil(profiel), 'U-profielen + anti-stoftape aan de randen, H-profielen op de naden in de gevels (dak en langswanden: klemlatten)');
  b.artikel('nokprofiel', Math.ceil(L / 1000 + 0.2), 'over de hele nok');
  b.artikel('plaatschroef', Math.ceil((m2 * 6) / 100), '± 6 schroeven per m², gat 2 mm groter voorboren (uitzetten)');
  c.m2 = m2;
}

/**
 * Dakvoetregels: afsluiting tussen wand en dak. Tussen de spanten op de bovenregel, buitenkant gelijk met de wand,
 * bovenkant onder de dakhelling: de dakplaat rust erop en de wandplaat wordt eraan vastgezet (geen open spleet).
 */
export function dakvoetregels(c) {
  const { p, b, B, H, S, SD, ta, zt, xs, nV, tieEvery, dwarsLinks } = c;
  const tieOp = (i) => i > 0 && i < xs.length - 1 && i % tieEvery === 0;
  for (const rechts of [false, true]) for (let k = 0; k < nV; k++) {
    const xa = xs[k] + 45 + (tieOp(k) && !dwarsLinks.has(k) ? 45 : 0), xb = xs[k + 1] - (dwarsLinks.has(k + 1) ? 45 : 0);
    if (xb - xa < 50) continue;
    const yv = rechts ? B : 0, nn = [0, rechts ? -1 : 1, 0];
    const zb = Math.max(H, zt(0) + 45 * ta - SD), h0 = zt(0) - zb, h1 = h0 + 45 * ta;
    b.deel({ naam: 'Dakvoetregel', doorsnede: S, poly: [[xa, yv, zb], [xb, yv, zb], [xb, yv, zb + h0], [xa, yv, zb + h0]], n: nn, as: [1, 0, 0], lengte: xb - xa, rip: h1 < SD - 0.5 ? Math.ceil(h1) : undefined, ripSneden: h1 < SD - 0.5 ? 1 : 0, verschuif: [[0, 0, 0], [0, 0, 0], [0, 0, 45 * ta], [0, 0, 45 * ta]], opmerking: `bovenkant ${p.dakhelling}° schuin (onder de dakplaat)` });
    const ym = rechts ? B - 22.5 : 22.5, zm = zb + h0 / 2;
    for (const dz of [-h0 / 4, h0 / 4]) {
      b.schroef({ pos: [xs[k], ym, zm + dz], dir: [1, 0, 0], door: xa - xs[k], ontvang: xb - xa, inslag: 50, type: kskr(xa - xs[k] + 50), label: 'spant–dakvoetregel' });
      b.schroef({ pos: [xs[k + 1] + 45, ym, zm + dz], dir: [-1, 0, 0], door: 45, ontvang: xb - xa, inslag: 50, type: 'konstruktionsskruv5', label: 'spant–dakvoetregel' });
    }
  }
}

/**
 * Klemlatten op de naden: op elke tussenspant en tussenstijl een tussenlat (even dik als de plaat) tussen de
 * plaatranden, klemlat erover met EPDM-band eronder; geschroefd door klemlat en tussenlat in de spant/stijl.
 * Randen: U-profiel.
 */
export function klemlatten(c) {
  const { b, B, SD, ca, yr, zt, nV, cs, KL, KLT, ramen, P, dS, nD, sEave, sT, sB } = c;
  let klemM = 0;
  const raamS = [sT - 48, sB + 2];
  for (const rechts of [false, true]) for (let i = 1; i < nV; i++) {
    const c2 = cs[i];
    const links = ramen[String(rechts)].has(i - 1), rechtsR = ramen[String(rechts)].has(i);
    const grenzen = (links || rechtsR) && sB + 200 <= yr / ca ? [[60, raamS[1], true], [raamS[1], sEave, false]] : [[60, sEave, false]];
    for (const [s0, s1, inRaam] of grenzen) {
      const lo = inRaam && links ? c2 - 2.5 : null, hi = inRaam && rechtsR ? c2 + 2.5 : null;
      const tl0 = Math.max(c2 - 10, lo ?? -Infinity), tl1 = Math.min(c2 + 10, hi ?? Infinity);
      const kl0 = Math.max(c2 - 22.5, lo ?? -Infinity), kl1 = Math.min(c2 + 22.5, hi ?? Infinity);
      if (kl1 - kl0 < 12) continue;
      if (tl1 - tl0 >= 8) b.deel({ naam: 'Tussenlat', doorsnede: KL.tussen, poly: [P(rechts, tl0, s0, 0), P(rechts, tl1, s0, 0), P(rechts, tl1, s1, 0), P(rechts, tl0, s1, 0)], n: nD(rechts), as: dS(rechts), lengte: s1 - s0, rip: Math.round(tl1 - tl0), ripSneden: 1 });
      b.deel({ naam: 'Klemlat', doorsnede: KL.lat, poly: [P(rechts, kl0, s0, KL.tt), P(rechts, kl1, s0, KL.tt), P(rechts, kl1, s1, KL.tt), P(rechts, kl0, s1, KL.tt)], n: nD(rechts), as: dS(rechts), lengte: s1 - s0, rip: kl1 - kl0 < 44.5 ? Math.round(kl1 - kl0) : undefined, ripSneden: kl1 - kl0 < 44.5 ? 1 : 0, opmerking: 'EPDM-band eronder; bovenkant afgerond' });
      klemM += (s1 - s0) / 1000;
      const sMax = Math.min(s1 - 25, yr / ca - 40), sMin = s0 + 25;
      if (sMax <= sMin) continue;
      const n = Math.max(1, Math.ceil((sMax - sMin) / 450));
      const xm = (Math.max(tl0, kl0) + Math.min(tl1, kl1)) / 2;
      for (let j = 0; j <= n; j++) b.schroef({ pos: P(rechts, xm, sMin + (j * (sMax - sMin)) / n, KL.tt + KLT), dir: nD(rechts).map((v) => -v), door: KLT + KL.tt, ontvang: SD, inslag: 45, type: kskr(KLT + KL.tt + 45), label: 'klemlat + tussenlat–spant' });
    }
  }
  for (const rechts of [false, true]) for (let i = 1; i < nV; i++) {
    const c2 = cs[i], sg = rechts ? 1 : -1, y0 = rechts ? B : 0, top = zt(-(KL.tt + KLT)) - 2;   // tot onder de dakplaat
    b.blok({ naam: 'Tussenlat', doorsnede: KL.tussen, rip: 20, ripSneden: 1, min: [c2 - 10, y0, 0], max: [c2 + 10, y0 + sg * KL.tt, top] });
    b.blok({ naam: 'Klemlat', doorsnede: KL.lat, min: [c2 - 22.5, y0 + sg * KL.tt, 0], max: [c2 + 22.5, y0 + sg * (KL.tt + KLT), top], opmerking: 'EPDM-band eronder' });
    klemM += top / 1000;
    for (let z = 150; z < top - 100; z += 450) b.schroef({ pos: [c2, y0 + sg * (KL.tt + KLT), z], dir: [0, -sg, 0], door: KLT + KL.tt, ontvang: SD, inslag: 45, type: kskr(KLT + KL.tt + 45), label: 'klemlat + tussenlat–stijl' });
  }
  b.artikel('tatningslist', Math.ceil((klemM * 2) / 6), `EPDM-band onder de klemlatten (2 stroken, ${klemM.toFixed(1).replace('.', ',')} m lat)`);
}
