// Ramen en kozijnen (kozijn-les in CLAUDE.md, Nordiska Fönster / Bauhaus / Hus AMA): karm met kilparen, karmskruv,
// bärklossar, drevremsa en foder; droppbleck en waterslag; beglazing tussen glaslatten; het raam met kozijn als
// geheel (bouwRaam) – los als ontwerp (kozijn.js) of ingebouwd in een groter ontwerp via verplaatst() (tuinhuis).
// Voorkant (buiten) = −y; de muur ligt in het xz-vlak.
import { uHout, uGewogen, meldU, PSI } from './isolatie.js';

export const MUUR = '#cfcfcf';

/** Karm in de opening; front = y < 0. Geeft binnenmaten terug. */
export function karm(b, { B, Hk, D, z0 = 0, onderdorpel = null, stopY, post = false, foder = true, spel = 10, bodemSpel = 0, schroefZ = null, onderFoder = false }) {
  const xi = B / 2 - 45, maat = `45x${D}`;
  b.begin('Karm', 'stijlen, dorpels en stoplat; achter de stoplat met karmskruv in de muur');
  for (const s of [1, -1]) b.blok({ naam: 'Karmstijl', doorsnede: maat, min: [s > 0 ? xi : -B / 2, -D / 2, z0], max: [s > 0 ? B / 2 : -xi, D / 2, z0 + Hk] });
  b.blok({ naam: 'Bovendorpel', doorsnede: maat, min: [-xi, -D / 2, z0 + Hk - 45], max: [xi, D / 2, z0 + Hk] });
  // stijl–dorpel: van buitenaf door de stijl (zit na montage tegen de muur)
  for (const s of [1, -1]) for (const dy of [-D / 4, D / 4]) b.schroef({ pos: [s * B / 2, dy, z0 + Hk - 22.5], dir: [-s, 0, 0], door: 45, ontvang: 400, inslag: 70, type: 'konstruktionsskruv6', label: 'karm–bovendorpel (buitenkant, tegen de muur) + lijm' });
  b.lijmen(2);
  let zBin = z0;
  if (onderdorpel) {
    const { h, afschot } = onderdorpel, ya = -D / 2 + 45;     // voorste deel loopt af naar buiten
    const P = (y, z) => [-xi, y, z0 + z];
    b.deel({ naam: onderdorpel.naam, doorsnede: maat, poly: [P(-D / 2, 0), P(D / 2, 0), P(D / 2, h), P(ya, h), P(-D / 2, h - afschot)], n: [1, 0, 0], as: [0, 1, 0], verschuif: Array(5).fill([2 * xi - 45, 0, 0]), lengte: 2 * xi, opmerking: `uit ${maat.replace('x', ' × ')} geschaafd tot ${h} mm hoog; bovenkant voor ${Math.round(afschot)} mm afschot naar buiten; waterhol (groef 6 × 6) aan de onderkant, 15 mm achter de voorkant` });
    // dorpel als langsdeel: lengte is de breedte – doorsnede en lengte via deel; schroeven door de stijlen
    for (const s of [1, -1]) for (const dy of [-D / 4, D / 4]) b.schroef({ pos: [s * B / 2, dy, z0 + h / 2], dir: [-s, 0, 0], door: 45, ontvang: 400, inslag: 70, type: 'konstruktionsskruv6', label: 'karm–onderdorpel (buitenkant, tegen de muur) + lijm' });
    b.lijmen(2);
    zBin = z0 + h;
  }
  const zTop = z0 + Hk - 45;
  // middenpost (raam met 2 vakken)
  if (post) {
    b.blok({ naam: 'Karmpost', doorsnede: maat, min: [-22.5, -D / 2, zBin], max: [22.5, D / 2, zTop] });
    for (const z of [zBin - 5, zTop + 5]) for (const dy of [-D / 4, D / 4]) b.gat({ pos: [0, dy, z < zTop ? z - 40 : z + 40], dir: [0, 0, z < zTop ? 1 : -1], d: 10, L: 80, label: 'deuvel Ø10 + lijm (karmpost)' });
    b.lijmen(2);
  }
  // stoplat 15 × 27 rondom (achter het blad / raam), met afwerknagels + lijm
  const stops = [];
  const lat = (min, max, gat) => { stops.push(b.blok({ naam: 'Stoplat', doorsnede: '15x27', groepen: ['planhyvlat'], min, max })); b.gat(gat); };
  for (const s of [1, -1]) {
    const x0 = s > 0 ? xi - 15 : -xi;
    lat([x0, stopY, zBin + (onderdorpel ? 0 : 0)], [x0 + 15, stopY + 27, zTop], { pos: [s * (xi - 15), stopY + 13.5, (zBin + zTop) / 2], dir: [s, 0, 0], d: 1.6, L: 40, label: 'afwerknagel + lijm (stoplat)' });
    if (post) {
      const xp = s > 0 ? 22.5 : -37.5;
      lat([xp, stopY, zBin], [xp + 15, stopY + 27, zTop], { pos: [s > 0 ? 37.5 : -37.5, stopY + 13.5, (zBin + zTop) / 2], dir: [-s, 0, 0], d: 1.6, L: 35, label: 'afwerknagel + lijm (stoplat)' });
    }
  }
  const xl = xi - 15;
  const tussen = post ? [[-xl, -37.5], [37.5, xl]] : [[-xl, xl]];
  for (const [xa, xc] of tussen) {
    lat([xa, stopY, zTop - 15], [xc, stopY + 27, zTop], { pos: [(xa + xc) / 2, stopY + 13.5, zTop - 15], dir: [0, 0, 1], d: 1.6, L: 40, label: 'afwerknagel + lijm (stoplat)' });
    if (onderdorpel) lat([xa, stopY, zBin], [xc, stopY + 27, zBin + 15], { pos: [(xa + xc) / 2, stopY + 13.5, zBin + 15], dir: [0, 0, -1], d: 1.6, L: 40, label: 'afwerknagel + lijm (stoplat)' });
  }
  b.lijmen(stops.length);
  // karmskruv achter de stoplat, telkens direct naast een kilpaar (een kil van binnen, een van buiten), zodat
  // de karm niet scheef getrokken wordt; posities per kant (schroefZ: {'-1': [z…], '1': [z…]}) of standaard
  const hoog = Hk > 1200 ? [0.12, 0.5, 0.88] : [0.2, 0.8];
  const zs = (s) => schroefZ?.[s] ?? hoog.map((f) => z0 + f * Hk);
  let nK = 0;
  // kilpaar in de voeg aan kant s op hoogte z: één wig van buiten en één van binnen
  const kilpaar = (s2, z) => { for (const yk of [-D / 2 + 8, D / 2 - 48]) { b.bekleding({ naam: 'Kilpaar (stelwiggen)', poly: [[s2 * B / 2, yk, z - 15], [s2 * B / 2, yk + 40, z - 15], [s2 * B / 2, yk + 40, z + 15], [s2 * B / 2, yk, z + 15]], n: [s2, 0, 0], as: [0, 1, 0], t: spel, kleur: '#c9a66b', kg: 0 }); nK += 2; } };
  for (const s of [1, -1]) for (const z of zs(s)) {
    b.gat({ pos: [s * (xi - 15), stopY + 13.5, z], dir: [s, 0, 0], d: 5, L: 15 + 45 + spel + 50, label: 'karmskruv 5 × 100 (achter de stoplat, direct naast een kilpaar)' });
    kilpaar(s, z + 30);
  }
  const boven = B > 1200 ? [0] : [];                    // breder dan 1,2 m: ook bovenin in het midden vastzetten
  for (const x of boven) b.gat({ pos: [x, stopY + 13.5, zTop - 15], dir: [0, 0, 1], d: 5, L: 15 + 45 + spel + 50, label: 'karmskruv 5 × 100 (bovendorpel, karm > 1200 breed)' });
  b.artikel('karmskruv', zs(1).length + zs(-1).length + boven.length, 'kozijn stellen en vastzetten');
  b.eind();
  // voeg rondom: drevremsa (mineraalwol) met diffusiedichte kit aan de binnenkant, kilparen en (raam) bärklossar
  const drev = (poly, n, as) => b.bekleding({ naam: 'Drevning (drevremsa)', poly, n, as, t: spel, kleur: '#ddd3b4', kg: 0 });
  for (const s of [1, -1]) drev([[s * B / 2, -D / 2 + 50, z0], [s * B / 2, D / 2 - 50, z0], [s * B / 2, D / 2 - 50, z0 + Hk + spel], [s * B / 2, -D / 2 + 50, z0 + Hk + spel]], [s, 0, 0], [0, 1, 0]);
  drev([[-B / 2, -D / 2 + 50, z0 + Hk], [B / 2, -D / 2 + 50, z0 + Hk], [B / 2, D / 2 - 50, z0 + Hk], [-B / 2, D / 2 - 50, z0 + Hk]], [0, 0, 1], [1, 0, 0]);
  if (bodemSpel) {
    const xsB = [-(B / 2 - 75), B / 2 - 75, ...(post ? [0] : [])];
    for (const x of xsB) b.bekleding({ naam: 'Bärkloss (stelblokje)', poly: [[x - 25, -30, z0 - bodemSpel], [x + 25, -30, z0 - bodemSpel], [x + 25, 30, z0 - bodemSpel], [x - 25, 30, z0 - bodemSpel]], n: [0, 0, 1], as: [1, 0, 0], t: bodemSpel, kleur: '#555555', kg: 0 });
    b.artikel('barkloss', 1, `${xsB.length} stelblokjes onder de karm, 75 mm van de hoeken${post ? ' en onder de middenpost' : ''}`);
  }
  const omtrek = 2 * Hk + B + (bodemSpel ? B : 0);
  b.artikel('drevremsa', Math.ceil((2 * omtrek) / 10000), 'voeg rondom, van binnen én van buiten');
  b.artikel('fogmassa', 1, 'binnenkant voeg dampdicht afkitten (buiten dampopen laten)');
  b.artikel('kilar', Math.ceil(nK / 20), `${nK / 2} kilparen`);

  // foderlijsten 12 × 70 aan beide kanten (dekken karm + voeg), verstek op de hoeken, 5 mm terug van de binnenkant karm
  if (foder) {
    for (const kant of [-1, 1]) {
      const y0 = kant < 0 ? -D / 2 - 12 : D / 2, xa = xi - 5, xb = xa + 70, zt = zTop + 5, zb = zt + 70;
      for (const s of [1, -1]) {
        const X = (x) => s * x;
        const zv = onderdorpel && kant < 0 ? z0 + onderdorpel.h : z0;   // buiten: foder staat op de dorpel
        const onder = onderFoder && kant > 0, zt2 = zBin - 5, zb2 = zt2 - 70;   // raam binnen: foder rondom (ook onder)
        b.deel({ naam: 'Foderlijst', doorsnede: '12x70', groepen: ['snickeri'], poly: onder ? [[X(xa), y0, zt2], [X(xb), y0, zb2], [X(xb), y0, zb], [X(xa), y0, zt]] : [[X(xa), y0, zv], [X(xb), y0, zv], [X(xb), y0, zb], [X(xa), y0, zt]], n: [0, 1, 0], as: [0, 0, 1], lengte: zb - (onder ? zb2 : zv), hoekA: onder ? 45 : 0, hoekB: 45, opmerking: onder ? 'boven en onder 45° verstek' : 'boven 45° verstek' });
        b.gat({ pos: [X(xa + 10), y0 + (kant < 0 ? 0 : 12), (zv + zt) / 2], dir: [0, -kant, 0], d: 1.6, L: 40, label: 'afwerknagel (dyckert) + lijm' });
      }
      b.deel({ naam: 'Foderlijst boven', doorsnede: '12x70', groepen: ['snickeri'], poly: [[-xa, y0, zt], [xa, y0, zt], [xb, y0, zb], [-xb, y0, zb]], n: [0, 1, 0], as: [1, 0, 0], lengte: 2 * xb, hoekA: 45, hoekB: 45, opmerking: 'beide uiteinden 45° verstek' });
      b.gat({ pos: [0, y0 + (kant < 0 ? 0 : 12), zt + 20], dir: [0, -kant, 0], d: 1.6, L: 40, label: 'afwerknagel (dyckert) + lijm' });
      b.lijmLijn([xa, y0, zt], [xb, y0, zb]); b.lijmLijn([-xa, y0, zt], [-xb, y0, zb]);
      if (onderFoder && kant > 0) {
        const zt2 = zBin - 5, zb2 = zt2 - 70;
        b.deel({ naam: 'Foderlijst onder', doorsnede: '12x70', groepen: ['snickeri'], poly: [[-xb, y0, zb2], [xb, y0, zb2], [xa, y0, zt2], [-xa, y0, zt2]], n: [0, 1, 0], as: [1, 0, 0], lengte: 2 * xb, hoekA: 45, hoekB: 45, opmerking: 'onder het raam (binnen), beide uiteinden 45° verstek' });
        b.gat({ pos: [0, y0 + 12, zb2 + 20], dir: [0, -1, 0], d: 1.6, L: 40, label: 'afwerknagel (dyckert) + lijm' });
        b.lijmLijn([xa, y0, zt2], [xb, y0, zb2]); b.lijmLijn([-xa, y0, zt2], [-xb, y0, zb2]);
      }
    }
    b.artikel('dyckert', 1, 'foderlijsten en stoplatten');
  }
  return { xi, zBin, zTop };
}

/** Droppbleck: afdekprofiel boven het kozijn, onder de gevelbekleding geschoven, met druiprand 30 mm voor het foder. */
export function droppbleck(b, { B, D, z }) {
  const y0 = -D / 2 - 12 - 30, y1 = -D / 2 + 20, n = Math.hypot(y1 - y0, 8);
  b.bekleding({ naam: 'Droppbleck', poly: [[-B / 2 - 20, y0, z], [B / 2 + 20, y0, z], [B / 2 + 20, y1, z + 8], [-B / 2 - 20, y1, z + 8]], n: [0, -8 / n, (y1 - y0) / n], as: [1, 0, 0], t: 1, kleur: '#4d4d4d', kg: 0.5 });
  b.artikel('droppbleck', Math.ceil((B + 40) / 100) / 10, 'afdekprofiel boven het kozijn, achter de gevelbekleding');
}

/** Muur rond de opening (alleen zichtbaar, niet in de lijsten). */
export function muur(b, { D, z0 = 0, opening }) {
  const [ob, oz0, oz1] = opening, w = 350, hTot = Math.max(oz1 + 350, 2400);
  const blok = (x0, x1, za, zc) => b.bekleding({ naam: 'Muur (ter oriëntatie)', poly: [[x0, -D / 2, za], [x1, -D / 2, za], [x1, -D / 2, zc], [x0, -D / 2, zc]], n: [0, 1, 0], as: [1, 0, 0], t: D, kleur: MUUR, kg: 0 });
  blok(-ob / 2 - w, -ob / 2, z0, hTot); blok(ob / 2, ob / 2 + w, z0, hTot);
  blok(-ob / 2, ob / 2, oz1, hTot);
  if (oz0 > z0 + 1) blok(-ob / 2, ob / 2, z0, oz0);
}

// glas: dikte, gewicht, Ug (W/m²K; isolatieglas als energieglas: low-E + argon, zoals in Zweden gangbaar) en
// raamhout: lamellen 45 × 70, bij 2- en 3-glas twee verlijmd tot 90 diep (gelamineerd raamhout: dieper = beter
// isolerend en vormvaster)
export const GLAS = {
  enkel: { naam: 'enkel glas 4 mm', t: 4, kg: 10, artikel: 'enkelglas', ram: '45x70', lam: 1, diep: 45, ug: 5.8 },
  dubbel: { naam: '2-glas 4-16-4 (24 mm)', t: 24, kg: 20, artikel: 'isolerglas', ram: '45x70', lam: 2, diep: 90, ug: 1.1 },
  triple: { naam: '3-glas 4-12-4-12-4 (36 mm)', t: 36, kg: 30, artikel: 'isolerglas3', ram: '45x70', lam: 2, diep: 90, ug: 0.6 },
};
export const glasParameter = (standaard = 'dubbel', opties = ['enkel', 'dubbel', 'triple']) => ({
  id: 'glas', label: 'Glas', groep: 'Uitvoering', type: 'keuze', standaard, opties: opties.map((k) => ({ waarde: k, label: GLAS[k].naam })),
});

/**
 * Klotsning: glasblokjes (80 lang) in de 3 mm speling rond het glas (glasranden gx0..gx1 × gz0..gz1, vlak yg..yg+t)
 * houden de vleugel haaks: het glas werkt als schoor. sh = scharnierkant (−1 links, 1 rechts): draagblokjes onder aan
 * de scharnierkant en boven aan de slotkant, afstandsblokjes in de andere twee hoeken; sh = 0 (vast, uitzet, deur):
 * twee draagblokjes onderaan.
 */
export function klotsning(b, { gx0, gx1, gz0, gz1, yg, t, sh = 0 }) {
  const blokje = (xc, zb, soort) => b.bekleding({ naam: `Glasblokje (${soort})`, poly: [[xc - 40, yg, zb], [xc + 40, yg, zb], [xc + 40, yg, zb + 3], [xc - 40, yg, zb + 3]], n: [0, 1, 0], as: [1, 0, 0], t, kleur: '#3a3a3a', kg: 0 });
  const xs = { [-1]: gx0 + Math.min(80, (gx1 - gx0) / 4), [1]: gx1 - Math.min(80, (gx1 - gx0) / 4) };
  if (sh) {
    blokje(xs[sh], gz0 - 3, 'draagblokje'); blokje(xs[-sh], gz1, 'draagblokje');
    blokje(xs[-sh], gz0 - 3, 'afstandsblokje'); blokje(xs[sh], gz1, 'afstandsblokje');
  } else { blokje(xs[-1], gz0 - 3, 'draagblokje'); blokje(xs[1], gz0 - 3, 'draagblokje'); }
}

/** Glas tussen glaslatten 12 × 44 aan beide kanten, in een opening gx0..gx1 × gz0..gz1 (vlak y0..y0+diep);
 *  3 mm speling rondom met glasblokjes (klotsning, sh = scharnierkant, zie klotsning). */
export function glazing(b, { gx0, gx1, gz0, gz1, y0, diep, glas, sh = 0 }) {
  // glas tegen de vaste buitenlat (3 mm kit), binnenlat er direct achter (in een diep raamhout dus niet gelijk met de achterkant)
  const g = GLAS[glas], yg = y0 + 15, ylB = Math.min(y0 + diep - 12, yg + g.t + 3);
  const [hx0, hx1, hz0, hz1] = [gx0 + 3, gx1 - 3, gz0 + 3, gz1 - 3];
  b.bekleding({ naam: `Glas (${g.naam})`, rol: 'glas', poly: [[hx0, yg, hz0], [hx1, yg, hz0], [hx1, yg, hz1], [hx0, yg, hz1]], n: [0, 1, 0], as: [1, 0, 0], t: g.t, kleur: '#a9cfe0', kg: ((hx1 - hx0) * (hz1 - hz0) * g.kg) / 1e6 });
  klotsning(b, { gx0: hx0, gx1: hx1, gz0: hz0, gz1: hz1, yg, t: g.t, sh });
  // buitenste lat vast gelijmd en genageld: vormt de sponning (glasfals); binnenste lat met RVS-schroefjes,
  // uitneembaar om het glas te vervangen. Glas op glasblokjes (klotsning), kit tussen glas en latten.
  for (const yl of [y0, ylB]) {
    const vast = yl === y0;
    // glaslatten in verstek (45° op de hoeken), zoals een sponning rondom
    const L = (naam, pts, as, lengte, gat) => {
      b.deel({ naam: vast ? 'Glaslat buiten (vast)' : 'Glaslat binnen', doorsnede: '12x44', groepen: ['snickeri'], poly: pts.map(([x, z]) => [x, yl, z]), n: [0, 1, 0], as, lengte, hoekA: 45, hoekB: 45, opmerking: `${naam}, beide uiteinden 45° verstek` });
      b.gat({ ...gat, label: vast ? 'glaslat buiten: lijm + RVS-nagel (vaste sponning)' : 'glaslat binnen: RVS-schroefje 3 × 30, uitneembaar' });
    };
    const a = 44;
    L('links', [[gx0, gz0], [gx0 + a, gz0 + a], [gx0 + a, gz1 - a], [gx0, gz1]], [0, 0, 1], gz1 - gz0, { pos: [gx0 + a, yl + 6, (gz0 + gz1) / 2], dir: [-1, 0, 0], d: 1.6, L: 60 });
    L('rechts', [[gx1 - a, gz0 + a], [gx1, gz0], [gx1, gz1], [gx1 - a, gz1 - a]], [0, 0, 1], gz1 - gz0, { pos: [gx1 - a, yl + 6, (gz0 + gz1) / 2], dir: [1, 0, 0], d: 1.6, L: 60 });
    L('onder', [[gx0, gz0], [gx1, gz0], [gx1 - a, gz0 + a], [gx0 + a, gz0 + a]], [1, 0, 0], gx1 - gx0, { pos: [(gx0 + gx1) / 2, yl + 6, gz0 + a], dir: [0, 0, -1], d: 1.6, L: 60 });
    L('boven', [[gx0 + a, gz1 - a], [gx1 - a, gz1 - a], [gx1, gz1], [gx0, gz1]], [1, 0, 0], gx1 - gx0, { pos: [(gx0 + gx1) / 2, yl + 6, gz1 - a], dir: [0, 0, 1], d: 1.6, L: 60 });
  }
  return ((gx1 - gx0) * (gz1 - gz0)) / 1e6;
}

export const sponningParameter = (standaard = 'gefreesd') => ({
  id: 'sponning', label: 'Sponning voor het glas', groep: 'Uitvoering', type: 'keuze', standaard,
  opties: [{ waarde: 'gefreesd', label: 'gefreesd in het raamhout (bovenfrees of tafelzaag), glaslat binnen' }, { waarde: 'opgezet', label: 'opgezet: vaste glaslat buiten + glaslat binnen (zonder frees)' }],
  hint: 'gefreesd is het gangbare raamprofiel; opgezet kan zonder bovenfrees',
});

/**
 * Raamhout met een gefreesde sponning (glasfals) aan de binnenkant: stijlen en regels houden over de buitenste
 * lipD mm hun volle 70 mm, daarbinnen 55 mm. Onderdelen zijn convex, dus het raamhout is opgedeeld: de stijl en de
 * regel als hout (zaaglijst, de regel loopt 15 mm de sponning van de stijl in), de lip als vlak in houtkleur
 * (alleen 3D en tekening). Glas in de sponning, één glaslat 12 × 21 binnen in verstek.
 */
function raamhoutGefreesd(b, { x0, x1, za, zc, y0, G, glas, sh = 0 }) {
  const diep = G.diep, g = GLAS[glas], sB = 15, sD = g.t + 16, lipD = diep - sD, kleur = '#efd6a4';
  const ops = `sponning ${sB} × ${sD} binnen gefreesd`;
  const balk = (naam, [a0, c0], [a1, c1], as, opmerking) => { for (let i = 0; i < G.lam; i++) b.deel({ naam, doorsnede: G.ram, groepen: ['snickeri'], poly: [[a0, y0 + 45 * i, c0], [a1, y0 + 45 * i, c0], [a1, y0 + 45 * i, c1], [a0, y0 + 45 * i, c1]], n: [0, 1, 0], as, ...(G.lam > 1 ? { verlijmd: true } : {}), opmerking: G.lam > 1 ? `${opmerking}; ${G.lam} lamellen verlijmd (${G.lam * 45} diep)` : opmerking }); };
  const lip = (a0, a1, c0, c1) => b.bekleding({ naam: 'Sponninglip (raamhout)', poly: [[a0, y0, c0], [a1, y0, c0], [a1, y0, c1], [a0, y0, c1]], n: [0, 1, 0], as: [1, 0, 0], t: lipD, kleur, kg: ((a1 - a0) * (c1 - c0) * lipD * 4.5e-7) });
  for (const [a, c] of [[x0, x0 + 55], [x1 - 55, x1]]) balk('Raamstijl', [a, za], [c, zc], [0, 0, 1], `${ops} (70 breed, 55 tot de sponning)`);
  balk('Raamregel onder', [x0 + 55, za], [x1 - 55, za + 55], [1, 0, 0], `${ops}; loopt 15 mm in de sponning van de stijlen`);
  balk('Raamregel boven', [x0 + 55, zc - 55], [x1 - 55, zc], [1, 0, 0], `${ops}; loopt 15 mm in de sponning van de stijlen`);
  lip(x0 + 55, x0 + 70, za + 70, zc - 70); lip(x1 - 70, x1 - 55, za + 70, zc - 70);
  lip(x0 + 55, x1 - 55, za + 55, za + 70); lip(x0 + 55, x1 - 55, zc - 70, zc - 55);
  // glas in de sponning (3 mm speling rondom, kit buiten), glaslat binnen tegen de sponningwand
  const gx0 = x0 + 58, gx1 = x1 - 58, gz0 = za + 58, gz1 = zc - 58, yg = y0 + lipD + 3;
  b.bekleding({ naam: `Glas (${g.naam})`, rol: 'glas', poly: [[gx0, yg, gz0], [gx1, yg, gz0], [gx1, yg, gz1], [gx0, yg, gz1]], n: [0, 1, 0], as: [1, 0, 0], t: g.t, kleur: '#a9cfe0', kg: ((gx1 - gx0) * (gz1 - gz0) * g.kg) / 1e6 });
  klotsning(b, { gx0, gx1, gz0, gz1, yg, t: g.t, sh });
  const yl = y0 + diep - 12, a = 21, sx0 = x0 + 55, sx1 = x1 - 55, sz0 = za + 55, sz1 = zc - 55;
  const L = (naam, pts, as, lengte, gat) => {
    b.deel({ naam: 'Glaslat binnen', doorsnede: '12x21', groepen: ['snickeri'], poly: pts.map(([x, z]) => [x, yl, z]), n: [0, 1, 0], as, lengte, hoekA: 45, hoekB: 45, opmerking: `${naam}, beide uiteinden 45° verstek` });
    b.gat({ ...gat, label: 'glaslat binnen: RVS-stift 1,6 × 30, uitneembaar' });
  };
  L('links', [[sx0, sz0], [sx0 + a, sz0 + a], [sx0 + a, sz1 - a], [sx0, sz1]], [0, 0, 1], sz1 - sz0, { pos: [sx0 + a, yl + 6, (sz0 + sz1) / 2], dir: [-1, 0, 0], d: 1.6, L: 30 });
  L('rechts', [[sx1 - a, sz0 + a], [sx1, sz0], [sx1, sz1], [sx1 - a, sz1 - a]], [0, 0, 1], sz1 - sz0, { pos: [sx1 - a, yl + 6, (sz0 + sz1) / 2], dir: [1, 0, 0], d: 1.6, L: 30 });
  L('onder', [[sx0, sz0], [sx1, sz0], [sx1 - a, sz0 + a], [sx0 + a, sz0 + a]], [1, 0, 0], sx1 - sx0, { pos: [(sx0 + sx1) / 2, yl + 6, sz0 + a], dir: [0, 0, -1], d: 1.6, L: 30 });
  L('boven', [[sx0 + a, sz1 - a], [sx1 - a, sz1 - a], [sx1, sz1], [sx0, sz1]], [1, 0, 0], sx1 - sx0, { pos: [(sx0 + sx1) / 2, yl + 6, sz1 - a], dir: [0, 0, 1], d: 1.6, L: 30 });
  return ((gx1 - gx0) * (gz1 - gz0)) / 1e6;
}

export const RAAMTYPES = {
  openslaand: 'openslaand (scharnieren opzij, draait naar buiten)',
  uitzet: 'uitzetraam (scharnieren boven, onderkant naar buiten)',
  stolp: 'stolpraam (2 vleugels zonder middenpost)',
  vast: 'vast raam',
};

/** Raam met kozijn; los = false: ingebouwd in een groter ontwerp (via verplaatst()). */
export function bouwRaam(p, b, { los = true } = {}) {
    // modul = gat in de muur; karm 20 kleiner (10 mm voeg rondom), op bärklossar 10 mm boven de onderkant van het gat
    const B = +p.modulB * 100 - 20, Hk = +p.modulH * 100 - 20, D = +p.muur, z0 = p.borstwering + 10, type = p.type ?? 'openslaand';
    const G = GLAS[p.glas ?? 'dubbel'], diep = G.diep, gefreesd = (p.sponning ?? 'gefreesd') === 'gefreesd';
    let n = type === 'stolp' ? 2 : p.vakken === 'auto' ? (B >= 1190 ? 2 : 1) : +p.vakken;
    if (n === 2 && B < 990) { b.aangepast(`Bij M${p.modulB} is een raam met twee ${type === 'stolp' ? 'vleugels' : 'vakken'} te smal (vleugels < 400 mm): 1 ${type === 'stolp' ? 'openslaand raam' : 'vak'} gebruikt.`); n = 1; }
    const stolp = type === 'stolp' && n === 2, post = n === 2 && !stolp;
    const stopY = -D / 2 + diep;
    if (los) muur(b, { D, opening: [+p.modulB * 100, p.borstwering, p.borstwering + +p.modulH * 100] });
    const { xi, zBin, zTop } = karm(b, { B, Hk, D, z0, onderdorpel: { naam: 'Onderdorpel', h: 45, afschot: 20 }, stopY, post, bodemSpel: 10, onderFoder: true });
    // waterslag: ± 17° afschot, 40 mm voorbij het foder (Hus AMA), opstaande kanten aan de zijkant
    const ns = Math.hypot(82, 25);
    b.bekleding({ naam: 'Waterslag (fönsterbleck)', poly: [[-B / 2 - 30, -D / 2 - 52, z0 - 12], [B / 2 + 30, -D / 2 - 52, z0 - 12], [B / 2 + 30, -D / 2 + 30, z0 + 13], [-B / 2 - 30, -D / 2 + 30, z0 + 13]], n: [0, -25 / ns, 82 / ns], as: [1, 0, 0], t: 1, kleur: '#4d4d4d', kg: 1 });
    b.artikel('fonsterbleck', Math.ceil((B + 60) / 100) / 10, 'waterslag op maat gezet, ± 17° afschot, 40 mm voorbij het foder, met druipkant');
    if (p.droppbleck !== false) droppbleck(b, { B: 2 * xi + 140, D, z: zTop + 5 + 70 });
    const vakken = post ? [[-xi, -22.5], [22.5, xi]] : stolp ? [[-xi, -1.5], [1.5, xi]] : [[-xi, xi]];
    let glasM2 = 0, vlA = 0, vlL = 0, zichtA = 0, zichtL = 0;   // vleugels, zichtbaar glas (m², m) voor de U-waarde
    for (const [k, [xa, xc]] of vakken.entries()) {
      const naamR = type === 'vast' ? 'Vast raam' : type === 'uitzet' ? 'Uitzetraam' : stolp ? `Stolpvleugel ${k === 0 ? 'links (vast)' : 'rechts (loopt)'}` : 'Openslaand raam';
      b.begin(naamR, `stijlen en regels ${G.lam > 1 ? `${G.lam} × 45 × 70 verlijmd` : G.ram.replace('x', ' × ')} met deuvels + lijm, ${G.naam} ${gefreesd ? 'in de gefreesde sponning, glaslat 12 × 21 binnen' : 'tussen glaslatten 12 × 44'}`);
      const x0 = xa + (stolp && k === 1 ? 0 : 3), x1 = xc - (stolp && k === 0 ? 0 : 3), za = zBin + 3, zc = zTop - 3, y0 = -D / 2;
      if (x1 - x0 < 300 || zc - za < 300) { b.melding('fout', 'Raamvak te klein.'); b.afbreken(); b.eind(); return; }
      const lamOpm = G.lam > 1 ? { verlijmd: true, opmerking: `${G.lam} lamellen 45 × 70 verlijmd (${diep} diep)` } : {};
      if (!gefreesd) for (const [a, c] of [[x0, x0 + 70], [x1 - 70, x1]]) for (let i = 0; i < G.lam; i++) b.blok({ naam: 'Raamstijl', doorsnede: G.ram, groepen: ['snickeri'], min: [a, y0 + 45 * i, za], max: [c, y0 + 45 * (i + 1), zc], ...lamOpm });
      else glasM2 += raamhoutGefreesd(b, { x0, x1, za, zc, y0, G, glas: p.glas ?? 'dubbel', sh: type === 'openslaand' || type === 'stolp' ? (xa < -1 ? -1 : 1) : 0 });
      for (const [naam, zr0] of /** @type {[string, number][]} */ ([['Raamregel onder', za], ['Raamregel boven', zc - 70]])) {
        if (!gefreesd) for (let i = 0; i < G.lam; i++) b.blok({ naam, doorsnede: G.ram, groepen: ['snickeri'], min: [x0 + 70, y0 + 45 * i, zr0], max: [x1 - 70, y0 + 45 * (i + 1), zr0 + 70], ...lamOpm });
        // één deuvel per lamel aan elk uiteinde
        for (const [xe, dir] of [[x0 + 70 + 40, -1], [x1 - 70 - 40, 1]]) for (let i = 0; i < G.lam; i++) b.gat({ pos: [xe, y0 + 22.5 + 45 * i, zr0 + 35], dir: [dir, 0, 0], d: 10, L: 80, label: 'deuvel Ø10 × 80 + lijm' });
        b.lijmen(2);
      }
      if (!gefreesd) glasM2 += glazing(b, { gx0: x0 + 70, gx1: x1 - 70, gz0: za + 70, gz1: zc - 70, y0, diep, glas: p.glas ?? 'dubbel', sh: type === 'openslaand' || type === 'stolp' ? (xa < -1 ? -1 : 1) : 0 });
      { const r = gefreesd ? 70 : 70 + 44, w = (x1 - x0 - 2 * r) / 1000, h = (zc - za - 2 * r) / 1000;
        vlA += ((x1 - x0) * (zc - za)) / 1e6; vlL += (2 * (x1 - x0 + zc - za)) / 1000; zichtA += w * h; zichtL += 2 * (w + h); }
      const xm = (x0 + x1) / 2, grp = `raam ${k + 1}`;
      if (type === 'vast') {
        for (const [x, z, d] of /** @type {[number, number, number[]][]} */ ([[x0, (za + zc) / 2, [-1, 0, 0]], [x1, (za + zc) / 2, [1, 0, 0]], [xm, za, [0, 0, -1]], [xm, zc, [0, 0, 1]]])) b.gat({ pos: [x - d[0] * 20, y0 + 22.5, z - d[2] * 20], dir: d, d: 4, L: 20 + 45 + 30, label: 'schroef raam–karm (vast raam), verzonken' });
      } else if (type === 'uitzet') {
        // scharnieren boven (draaias langs x), uitzetter en sluiting onderaan in het midden
        for (const x of [x0 + 150, x1 - 150]) b.beslag({ id: 'fonstergangjarn', aantal: 0.5, pos: [x, y0 + diep / 2, zc], n: [0, 0, 1], as: [1, 0, 0], draaias: [1, 0, 0], pen: [x, y0, zc], groep: grp, maat: [80, 25, 3], label: 'raamscharnier (boven)', toelichting: '1 paar per raam' });
        b.beslag({ id: 'stormhake', pos: [x0 + 200, y0 + diep, za + 35], n: [0, 1, 0], as: [1, 0, 0], maat: [250, 15, 3], label: 'uitzetter', toelichting: 'uitzetter (stormhaak) per raam: ligt dicht langs de onderregel, haakt in een oog op de karm' });
        b.beslag({ id: 'spanjolett', pos: [xm, y0 + diep, za + 35], n: [0, 1, 0], as: [1, 0, 0], maat: [140, 30, 6], label: 'raamsluiting', toelichting: 'per raam' });
      } else {
        // openslaand: scharnieren aan de buitenkant van het vak; stolp: links vast vleugel met kantschuiven, rechts loopt met sluiting
        const sh = xa < -1 ? -1 : 1, xe = sh < 0 ? x0 : x1, xo = sh < 0 ? x1 - 35 : x0 + 35;
        for (const z of [za + 150, zc - 150]) b.beslag({ id: 'fonstergangjarn', aantal: 0.5, pos: [xe, y0 + diep / 2, z], n: [sh, 0, 0], as: [0, 0, 1], draaias: [0, 0, 1], groep: grp, maat: [80, 25, 3], label: 'raamscharnier', toelichting: '1 paar per raam' });
        if (stolp && k === 0) for (const z of [za + 40, zc - 40]) b.beslag({ id: 'kantregel', pos: [x1 - 10, y0 + diep, z], n: [0, 1, 0], as: [0, 0, 1], maat: [120, 20, 3], label: 'kantschuif', toelichting: 'vaste stolpvleugel boven en onder' });
        else b.beslag({ id: 'spanjolett', pos: [xo, y0 + diep, (za + zc) / 2], n: [0, 1, 0], as: [0, 0, 1], maat: [140, 30, 6], label: 'raamsluiting', toelichting: 'per raam' });
        b.beslag({ id: 'stormhake', pos: [xm, y0 + diep, za + 35], n: [0, 1, 0], as: [1, 0, 0], maat: [200, 15, 3], label: 'stormhaak', toelichting: 'per raam' });
        if (stolp && k === 1) {
          // stolplat: buiten op de lopende vleugel, dekt de naad af
          b.blok({ naam: 'Stolplat', doorsnede: '12x44', groepen: ['snickeri'], min: [-22, y0 - 12, za], max: [22, y0, zc], opmerking: 'alleen aan de rechter vleugel vastzetten' });
          b.gat({ pos: [10, y0 - 12, (za + zc) / 2], dir: [0, 1, 0], d: 1.6, L: 40, label: 'stolplat: RVS-schroef + lijm (rechter vleugel)' });
        }
      }
      b.eind();
      b.buiging({ naam: 'Raamregel', L: x1 - x0 - 140, t: 70, w: diep, n: 1, P: 200 });
    }
    b.artikel(G.artikel, Math.ceil(glasM2 * 10) / 10, `${n} ruit(en) op maat`);
    // isolatiewaarde: kozijn (warmte door de muurdikte D), raamhout (door de diepte), glas en glasrand
    { const Aw = (B * Hk) / 1e6, Ufk = uHout(D, 1.1), Ufv = uHout(diep);
      const { U } = uGewogen([{ naam: 'kozijn', A: Aw - vlA, U: Ufk }, { naam: 'raamhout', A: vlA - zichtA, U: Ufv }, { naam: 'glas', A: zichtA, U: G.ug }], [{ l: zichtL, psi: G.t > 4 ? PSI.glasrand : 0 }, { l: vlL, psi: type === 'vast' ? 0 : PSI.kier }]);
      meldU(b, { wat: 'raam', U, delen: [['kozijn Uf', Ufk], ['raamhout Uf', Ufv], [`glas Ug (${G.t > 4 ? 'energieglas, aangenomen' : 'enkel'})`, G.ug]] }); }
    b.artikel('houtdeuvel', 4 * n * G.lam + (post ? 4 : 0), 'ramen en middenpost');
    if (G.lam > 1) b.lijmen(4 * n);
    b.artikel('tatningslist', Math.ceil((n * 2 * ((xi * 2) / n + (zTop - zBin))) / 6000), 'tochtstrip tussen raam en stoplat');
    b.artikel('glasklossar', 1, 'glas op blokjes zetten (klotsning)');
    if (los) b.melding('info', 'Ramen draaien in Zweden naar buiten. Voeg rondom vullen met drevremsa (geen fogskum: dan kun je niet meer bijstellen), binnen dampdicht afkitten, buiten dampopen.');
    if (los) b.maat('voor', [-B / 2, 0, z0], [B / 2, 0, z0], 'h', 'onder', 0);
    if (los) b.maat('voor', [-B / 2, 0, z0], [-B / 2, 0, z0 + Hk], 'v', 'links', 0);
    if (los) b.maat('voor', [B / 2, 0, 0], [B / 2, 0, z0], 'v', 'rechts', 0);
    if (los) b.maat('zij', [0, -D / 2, z0 + Hk], [0, D / 2, z0 + Hk], 'h', 'boven', 0);
    if (los) b.infoRegel('Muuropening (modul)', `M${p.modulB} × ${p.modulH}: ${+p.modulB * 100} × ${+p.modulH * 100} mm, onderkant op ${z0} mm`);
    if (los) b.infoRegel('Kozijn buitenmaat', `${B} × ${Hk} mm, ${D} mm diep`);
    if (los) b.infoRegel('Raam', `${RAAMTYPES[type]}, ${n} ${stolp ? 'vleugels' : n > 1 ? 'vakken' : 'vak'}; raamhout ${G.lam > 1 ? `${G.lam} × 45 × 70 verlijmd (${diep} diep)` : G.ram.replace('x', ' × ')}`);
    if (los) b.infoRegel('Glas', `${G.naam}, samen ${glasM2.toFixed(2).replace('.', ',')} m² (± ${Math.round(glasM2 * G.kg)} kg)`);
    if (los) b.stap('Zaag karm en raamhout (zaaglijst). Onderdorpel: bovenkant voor afschuinen (afschot naar buiten) en een waterhol in de onderkant frezen.');
    if (los && G.lam > 1) b.stap(`Verlijm voor elk stuk raamhout twee lamellen 45 × 70 op elkaar (watervaste lijm D3/D4, klemmen om de 20 cm), 24 uur laten drogen en vlak schaven: ${diep} mm diep. Dat raamhout isoleert beter en trekt minder krom dan één dun stuk.`);
    if (los && gefreesd) b.stap(`Frees in stijlen en regels de sponning (glasfals) ${15} × ${GLAS[p.glas ?? 'dubbel'].t + 16} mm aan de binnenkant (bovenfrees met sponningfrees, of twee zaagsneden op de tafelzaag). De regels zijn 2 × 15 mm langer dan de dagmaat: ze lopen de sponning van de stijlen in.`);
    if (los) b.stap('Lijm en deuvel de ramen; laat de lijm drogen en controleer haaksheid. Schilder alles vóór het glas (ook de sponningen).');
    if (los) b.stap('Leg de bärklossar waterpas in de opening (75 mm van de hoeken' + (post ? ', en onder de middenpost' : '') + '), zet het kozijn erop (± 10 mm voeg rondom), stel met kilparen te lood, diagonalen gelijk, en schroef de karmskruv achter de stoplatten direct naast de kilen. Voeg vullen met drevremsa, binnen dampdicht afkitten.');
    if (los) b.stap('Waterslag onder de onderdorpel schuiven en vastzetten (40 mm voorbij het foder, druipkant). Droppbleck boven het kozijn. Foderlijsten 12 × 70 binnen en buiten, binnen ook onder het raam.');
    if (los) b.stap(type === 'vast' ? (gefreesd ? 'Glas van binnen in de sponning plaatsen op glasblokjes, kit tussen glas en sponning; glaslat binnen nagelen.' : 'Glas plaatsen op glasblokjes, met kit; glaslatten nagelen.') + ' Raam met 4 verzonken schroeven in de karm vastzetten.' : (gefreesd ? 'Glas van binnen in de sponning plaatsen op glasblokjes (draagblokjes onder aan de scharnierkant en boven aan de slotkant: zo houdt het glas de vleugel haaks), kit tussen glas en sponning; glaslat binnen nagelen. ' : 'Glas plaatsen op glasblokjes (draagblokjes onder aan de scharnierkant en boven aan de slotkant: zo houdt het glas de vleugel haaks), met kit tussen glas en glaslatten; latten nagelen. ') + 'Ramen hangen, sluiting en ' + (type === 'uitzet' ? 'uitzetter' : 'stormhaak') + ' monteren' + (stolp ? '; stolplat op de rechter vleugel, kantschuiven op de linker.' : '.'));
}
