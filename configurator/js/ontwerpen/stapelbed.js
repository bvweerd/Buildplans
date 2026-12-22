// Stapelbed / hoogslaper (kinderen).
//  - vier staanders 70x70; balken 45x145 tussen de staanders, gelijk met de buitenkant;
//    hoekklossen aan de binnenkant (onder de latten) – geen schroefkop aan de buitenkant
//  - lattenbodem 34x70 op latregels; bovenbed met valbeveiliging volgens EN 747:
//    bovenkant ≥ 160 mm boven de matras, openingen ≤ 75 mm, kopschotten dicht
//  - ladder met sporten op klosjes, aan de buitenkant van de zijbalk(en)
//  - korbelen onder het bovenbed in de lengte; hoogslaper ook in de breedte
import { parseMaat } from '../kern/catalogus.js';
import { assen, hoekklos, verdeling } from '../bouwstenen/basis.js';
import { korbeel } from '../bouwstenen/schoor.js';
import { afwerkingParameter } from '../bouwstenen/parameters.js';

export default {
  id: 'stapelbed', naam: 'Stapelbed / hoogslaper', sv: 'Våningssäng / loftsäng', categorie: 'Slaapkamer & kinderkamer', buiten: false,
  beschrijving: 'Stapelbed of hoogslaper voor een matras van 80–90 × 190–200 cm: staanders met balken (verbonden met hoekklossen aan de binnenkant), dichte kopschotten, valbeveiliging en een ladder.',
  parameters: [
    { id: 'type', label: 'Uitvoering', groep: 'Afmetingen', type: 'keuze', standaard: 'stapelbed', opties: [{ waarde: 'stapelbed', label: 'Stapelbed (2 bedden)' }, { waarde: 'hoogslaper', label: 'Hoogslaper (1 bed boven)' }] },
    { id: 'matrasB', label: 'Matrasbreedte', groep: 'Afmetingen', type: 'keuze', standaard: '900', opties: ['800', '900'].map((m) => ({ waarde: m, label: `${Number(m) / 10} cm` })) },
    { id: 'matrasL', label: 'Matraslengte', groep: 'Afmetingen', type: 'keuze', standaard: '2000', opties: ['1900', '2000'].map((m) => ({ waarde: m, label: `${Number(m) / 10} cm` })) },
    { id: 'hoogte', label: 'Hoogte latten bovenbed', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 1150, max: 1600, stap: 10, standaard: 1300, hint: 'stapelbed: ± 1300; hoogslaper met bureau eronder: ± 1500' },
    { id: 'matras', label: 'Matrasdikte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 80, max: 160, stap: 10, standaard: 120, hint: 'max. dikte voor de valbeveiliging' },
    { id: 'ladderPlaats', label: 'Ladder', groep: 'Afmetingen', type: 'keuze', standaard: 'voeteneinde', opties: [{ waarde: 'voeteneinde', label: 'langs de zijkant, bij het voeteneinde' }, { waarde: 'midden', label: 'langs de zijkant, in het midden' }] },
    afwerkingParameter('lack'),
  ],
  groepen: () => ['planhyvlat', 'konstruktionsvirke', 'panel'],
  bevMat: () => 'forzinkad',
  bouw(p, b) {
    const A = assen(b, {});
    const ML = +p.matrasL, MB = +p.matrasB, zB = p.hoogte, stapel = p.type === 'stapelbed';
    const xm = ML / 2 + 10, ym = MB / 2 + 10;          // binnenkant staanders (10 mm speling rond de matras)
    const lat = '34x70', { t: tl, w: wl } = parseMaat(lat);
    const zRail = zB + Math.max(320, p.matras + 160 + 10);   // bovenkant valbeveiliging
    const H = zRail;                                     // staanders tot de bovenkant van de valbeveiliging
    const zOnder = 300;                                  // latten onderbed
    if (stapel && zB - 85 - (zOnder + p.matras) < 650) b.melding('let op', `Weinig zithoogte in het onderbed (${Math.round(zB - 85 - zOnder - p.matras)} mm tot de onderkant van het bovenbed); 750 mm of meer is prettiger.`);

    // ---- staanders ----
    for (const sx of [1, -1]) for (const sy of [1, -1]) b.blok({ naam: 'Staander', doorsnede: '70x70', min: [sx > 0 ? xm : -xm - 70, sy > 0 ? ym : -ym - 70, 0], max: [sx > 0 ? xm + 70 : -xm, sy > 0 ? ym + 70 : -ym, H] });

    // balk/regel tussen de staanders, gelijk met de buitenkant, met hoekklossen aan de binnenkant
    const klosZ = (z0, z1) => [z0, Math.min(z1, z0 + Math.max(60, z1 - z0))];
    const langs = (naam, maat, z0, z1, s, x0 = -xm, x1 = xm, eind = [1, -1]) => {
      const { t } = parseMaat(maat);
      const ya = s > 0 ? ym + 70 - t : -ym - 70, yb = ya + t;
      b.blok({ naam, doorsnede: maat, min: [x0, ya, z0], max: [x1, yb, z1] });
      const yi = s > 0 ? ya : yb, dk = 70 - t;
      for (const e of eind) {
        const xs = e > 0 ? x1 : x0;
        const [k0, k1] = klosZ(z0, z1);
        hoekklos(A, { van: [xs - e * 45, yi - s * dk, k0], tot: [xs, yi, k1], extra: dk < 45 ? { rip: dk, ripSneden: 1 } : {}, doelen: [{ dir: [0, s, 0], dikte: t, label: `klos–${naam.toLowerCase()}` }, { dir: [e, 0, 0], dikte: 70, label: 'klos–staander' }] });
      }
    };
    const kops = (naam, maat, z0, z1, e) => {
      const { t } = parseMaat(maat);
      const xa = e > 0 ? xm + 70 - t : -xm - 70, xb = xa + t;
      b.blok({ naam, doorsnede: maat, min: [xa, -ym, z0], max: [xb, ym, z1] });
      const xi = e > 0 ? xa : xb, dk = 70 - t;
      for (const s of [1, -1]) {
        const [k0, k1] = klosZ(z0, z1);
        hoekklos(A, { van: [xi - e * dk, s * (ym - 45), k0], tot: [xi, s * ym, k1], extra: dk < 45 ? { rip: dk, ripSneden: 1 } : {}, doelen: [{ dir: [e, 0, 0], dikte: t, label: `klos–${naam.toLowerCase()}` }, { dir: [0, s, 0], dikte: 70, label: 'klos–staander' }] });
      }
    };

    const ctx = { A, H, kops, langs, lat, stapel, tl, wl, xm, ym, zB, zOnder, zRail };
    Object.assign(ctx, bedden(p, b, ctx));
    kopschotten(p, b, ctx);
    ladder(p, b, ctx);
    korbelen(p, b, ctx);
    sterkteEnInfo(p, b, ctx);
  },
};

/** Bed onder en/of boven: zijbalken, kopbalken, latten; bij de hoogslaper een kopregel onder. */
function bedden(p, b, ctx) {
  const { A, kops, langs, lat, stapel, tl, wl, xm, ym, zB, zOnder, zRail } = ctx;
  const ladderX = p.ladderPlaats === 'midden' ? 0 : xm - 70 - 330;   // hart ladder
  const xa = ladderX - 200, xb = ladderX + 200;                       // opening tussen de ladderstijlen
  const bed = (zL, boven) => {
    b.begin(boven ? 'Bovenbed' : 'Onderbed', 'balken met hoekklossen tussen de staanders, latregels en lattenbodem');
    const z0 = zL + 60 - 145, z1 = zL + 60;          // balk steekt 60 mm boven de latten uit
    // hoekklossen onder de latten (bovenkant = onderkant lat), zodat de latten erop doorlopen
    const kz = zL - tl;
    for (const s of [1, -1]) {
      const { t } = parseMaat('45x145');
      const ya = s > 0 ? ym + 70 - t : -ym - 70, yb = ya + t, yi = s > 0 ? ya : yb;
      b.blok({ naam: 'Zijbalk', doorsnede: '45x145', min: [-xm, ya, z0], max: [xm, yb, z1] });
      for (const e of [1, -1]) hoekklos(A, { van: [e * (xm - 45), yi - s * 25, z0], tot: [e * xm, yi, kz], extra: { rip: 25, ripSneden: 1 }, doelen: [{ dir: [0, s, 0], dikte: 45, label: 'klos–zijbalk' }, { dir: [e, 0, 0], dikte: 70, label: 'klos–staander' }] });
      // latregel tussen de hoekklossen, van binnenuit tegen de zijbalk
      const yr0 = s > 0 ? yi - 45 : yi;
      b.blok({ naam: 'Latregel', doorsnede: '45x45', min: [-(xm - 45), yr0, kz - 45], max: [xm - 45, yr0 + 45, kz] });
      const n = Math.max(3, Math.round(2 * xm / 400));
      for (let i = 0; i < n; i++) b.schroef({ pos: [-(xm - 45) + 60 + (i * (2 * xm - 210)) / (n - 1), s > 0 ? yr0 : yr0 + 45, kz - 22.5], dir: [0, s, 0], door: 45, ontvang: 45, inslag: 35, type: 'konstruktionsskruv5', label: 'latregel–zijbalk (+ lijm)' });
    }
    for (const e of [1, -1]) kops('Kopbalk', '45x145', z0, z1, e);
    // lattenbodem: ± 50 mm tussenruimte, latten tot tegen de staanders
    const ylat = ym + 25;
    for (const q of verdeling(-xm, xm, wl, 50, 'gelijk')) {
      b.blok({ naam: 'Lat', doorsnede: lat, rip: q.rip, ripSneden: q.rip ? 1 : 0, min: [q.a0, -ylat, zL - tl], max: [q.a1, ylat, zL] });
      for (const s of [1, -1]) b.schroef({ vanAchter: true, pos: [(q.a0 + q.a1) / 2, s * (ym + 2.5), zL], dir: [0, 0, -1], door: tl, ontvang: 45, type: 'traskruv', label: 'lat–latregel (van onderaf)' });
    }
    if (boven) {
      // valbeveiliging: twee regels 45x95 (openingen ≤ 75 mm), aan de ladderkant onderbroken
      const hV = zRail - z1, nR = Math.max(1, Math.ceil((hV - 75) / (95 + 75))), g = (hV - nR * 95) / nR;
      const rr = Array.from({ length: nR }, (_, i) => [z1 + g + i * (95 + g), z1 + g + i * (95 + g) + 95]);
      for (const [za, zc] of rr) {
        langs('Valregel', '45x95', za, zc, -1);
        langs('Valregel', '45x95', za, zc, 1, -xm, xa, [-1]);
        langs('Valregel', '45x95', za, zc, 1, xb, xm, [1]);
      }
    }
    b.eind();
    return { z0, z1 };
  };
  const boven = bed(zB, true);
  const onder = stapel ? bed(zOnder, false) : null;
  // hoogslaper: onderaan een kopregel tussen de staanders (stijf in de breedte)
  if (!stapel) for (const e of [1, -1]) kops('Kopregel onder', '45x95', 150, 245, e);
  return { boven, ladderX, onder, xa, xb };
}

/** Kopschotten: liggende planken tussen de staanders, op latten aan de binnenkant. */
function kopschotten(p, b, ctx) {
  const { boven, onder, xm, ym, zRail } = ctx;
  const plank = '21x95';
  for (const e of [1, -1]) {
    b.begin('Kopschot', 'liggende planken op twee staande latten, van binnenuit geschroefd');
    const vlakken = [[boven.z1, zRail], ...(onder ? [[onder.z1, Math.min(onder.z1 + 450, boven.z0 - 10)]] : [])];
    for (const [za, zc] of vlakken) {
      if (zc - za < 60) continue;
      const xp = e > 0 ? xm + 70 - 21 : -xm - 70, xi = e > 0 ? xp : xp + 21;
      const pl = verdeling(za, zc, 95, 3, 'gelijk');
      for (const s of [1, -1]) {
        // staande lat 21x43 tegen de binnenkant van de staander, achter de planken
        const y0 = s > 0 ? ym - 43 : -ym;
        b.blok({ naam: 'Kopschotlat', doorsnede: '21x43', min: [xi - e * 21, y0, za], max: [xi, y0 + 43, zc] });
        for (const f of [0.25, 0.75]) b.schroef({ pos: [xi - e * 10.5, s > 0 ? y0 : y0 + 43, za + f * (zc - za)], dir: [0, s, 0], door: 43, ontvang: 70, inslag: 35, type: 'traskruv', label: 'kopschotlat–staander (+ lijm)' });
      }
      for (const q of pl) {
        b.blok({ naam: 'Kopschotplank', doorsnede: plank, rip: q.rip, ripSneden: q.rip ? 1 : 0, min: [xp, -ym, q.a0], max: [xp + 21, ym, q.a1] });
        for (const s of [1, -1]) b.schroef({ vanAchter: true, paar: true, pos: [xp + (e > 0 ? 21 : 0), s * (ym - 21.5), (q.a0 + q.a1) / 2], dir: [-e, 0, 0], door: 21, ontvang: 21, type: 'traskruv', label: 'kopschotplank–lat (van binnenuit)' });
      }
    }
    b.eind();
  }
}

/** Ladder: twee stijlen met sporten op klosjes. */
function ladder(p, b, ctx) {
  const { A, boven, onder, xa, xb, ym, zRail } = ctx;
  b.begin('Ladder', 'twee stijlen 45 × 70 met sporten op klosjes; van binnenuit door de zijbalk vastgeschroefd');
  const yL = ym + 70;                                  // buitenkant zijbalk
  const zT = boven.z1;                                 // bovenste sport gelijk met de zijbalk
  for (const [x0, e] of [[xa - 45, -1], [xb, 1]]) {
    b.blok({ naam: 'Ladderstijl', doorsnede: '45x70', min: [x0, yL, 0], max: [x0 + 45, yL + 70, zRail], afschuin: { richting: [0, 0, 1], maat: 10 } });
    const zs = [boven.z0 + 30, boven.z1 - 30, ...(onder ? [onder.z0 + 40, onder.z1 - 40] : [])];
    for (const z of zs) b.schroef({ pos: [x0 + 22.5, ym + 25, z], dir: [0, 1, 0], door: 45, ontvang: 70, inslag: 35, type: 'konstruktionsskruv5', label: 'zijbalk–ladderstijl (van binnenuit)' });
    // valregels aan de ladderkant eindigen op de stijl: van binnenuit door de regel in de stijl
    for (const d of b.delen.filter((q) => q.naam === 'Valregel')) {
      const pts = [...d.onder, ...d.boven], lo = [0, 1, 2].map((i) => Math.min(...pts.map((q) => q[i]))), hi = [0, 1, 2].map((i) => Math.max(...pts.map((q) => q[i])));
      if (lo[1] < ym || hi[0] < x0 || lo[0] > x0 + 45) continue;
      for (const dz of [0.3, 0.7]) b.schroef({ pos: [x0 + 22.5, lo[1], lo[2] + dz * (hi[2] - lo[2])], dir: [0, 1, 0], door: 45, ontvang: 70, inslag: 35, type: 'konstruktionsskruv5', label: 'valregel–ladderstijl (van binnenuit)' });
    }
    void e;
  }
  const nS = Math.max(3, Math.ceil((zT - 200) / 280));
  const stap = (zT - 200) / nS;
  for (let i = 0; i < nS; i++) {
    const zt = zT - i * stap;
    b.blok({ naam: 'Sport', doorsnede: '45x70', min: [xa, yL, zt - 45], max: [xb, yL + 70, zt], afschuin: { richting: [0, 1, 0], maat: 8 } });
    for (const e of [-1, 1]) {
      const xs = e < 0 ? xa : xb;
      hoekklos(A, { van: [xs - e * 21, yL + 5, zt - 45 - 43], tot: [xs, yL + 65, zt - 45], naam: 'Klosje sport', maat: '21x43', doelen: [{ dir: [e, 0, 0], dikte: 45, label: 'klosje–ladderstijl' }, { dir: [0, 0, 1], dikte: 45, label: 'klosje–sport' }] });
    }
  }
  b.eind();
}

/** Korbelen onder het bovenbed, in de lengte en (hoogslaper) in de breedte. */
function korbelen(p, b, ctx) {
  const { boven, ladderX, stapel, xm, ym } = ctx;
  const k = 300, zb = boven.z0;
  let nK = 0;
  for (const s of [1, -1]) for (const e of [1, -1]) {
    if (s > 0 && Math.abs(e * xm - ladderX) < k + 250) continue;   // niet in de weg van de ladder
    const y0 = s > 0 ? ym + 25 : -ym - 70;
    const X = (dx) => e * (xm - dx);
    korbeel(b, { maat: '45x70', hoek: [X(0), y0, zb], paal: [0, 0, -1], balk: [-e, 0, 0], r: k, n: [0, 1, 0],
      bevestiging: { a: 55, paal: { ontvang: 70, inslag: 35, type: 'konstruktionsskruv5', label: 'korbeel–staander' }, balk: { ontvang: 145, inslag: 40, type: 'konstruktionsskruv5', label: 'korbeel–zijbalk' } } });
    b.lijmen(1); nK++;
  }
  if (!stapel) for (const e of [1, -1]) for (const s of [1, -1]) {
    const x0 = e > 0 ? xm + 25 : -xm - 70;
    const Y = (dy) => s * (ym - dy);
    korbeel(b, { naam: 'Korbeel kopeinde', maat: '45x70', hoek: [x0, Y(0), zb], paal: [0, 0, -1], balk: [0, -s, 0], r: k, n: [1, 0, 0],
      bevestiging: { a: 55, paal: { ontvang: 70, inslag: 35, type: 'konstruktionsskruv5', label: 'korbeel–staander' }, balk: { ontvang: 145, inslag: 40, type: 'konstruktionsskruv5', label: 'korbeel–kopbalk' } } });
    b.lijmen(1); nK++;
  }
  b.infoRegel('Schoren', `${nK} korbelen onder het bovenbed${stapel ? ' (in de breedte maken de kopschotten van beide bedden het frame stijf)' : ' (in lengte én breedte)'}; bed met 2 hoekijzers aan de muur`);
}

/** Sterkte, veiligheid, maten, info en bouwstappen. */
function sterkteEnInfo(p, b, ctx) {
  const { H, boven, onder, tl, wl, xa, xb, xm, ym, zB, zOnder, zRail } = ctx;
  b.buiging({ naam: 'Lat (kind 80 kg, verdeeld over 2 latten)', L: 2 * ym, t: tl, w: wl, n: 2, P: 800, consequence: 'high' });
  b.buiging({ naam: 'Zijbalk (staand, volwassene op de rand)', L: 2 * xm, t: 145, w: 45, n: 1, P: 1000, consequence: 'high' });
  b.buiging({ naam: 'Sport (volwassene)', L: xb - xa, t: 45, w: 70, n: 1, P: 1000, consequence: 'high' });
  b.melding('let op', 'Het bovenbed is niet voor kinderen onder 6 jaar, en er mag niet op gesprongen worden. Openingen in de valbeveiliging ≤ 75 mm: controleer dat na het bouwen.');
  b.melding('info', 'Zet het bed met 2 hoekijzers aan de muur vast. Valbeveiliging rondom bovenbed ≥ 160 mm boven de matras; gebruik een matras van max. ' + p.matras + ' mm.');
  b.muuranker({ kant: -1, toelichting: 'bed aan de muur verankeren (kant zonder ladder)' });

  b.maat('voor', [-xm - 70, 0, H], [xm + 70, 0, H], 'h', 'boven', 0);
  b.maat('voor', [-xm - 70, 0, 0], [-xm - 70, 0, zB], 'v', 'links', 0);
  b.maat('voor', [-xm - 70, 0, 0], [-xm - 70, 0, H], 'v', 'links', 1);
  if (onder) b.maat('voor', [xm + 70, 0, 0], [xm + 70, 0, zOnder], 'v', 'rechts', 0);
  b.maat('zij', [0, -ym - 70, H], [0, ym + 140, H], 'h', 'boven', 0);
  b.infoRegel('Buitenmaat (L × B × H)', `${2 * xm + 140} × ${2 * ym + 210} × ${H} mm (incl. ladder)`);
  b.infoRegel('Valbeveiliging', `${Math.round(zRail - zB - p.matras)} mm boven een matras van ${p.matras} mm; ladderopening ${xb - xa} mm`);
  if (onder) b.infoRegel('Onderbed', `latten op ${zOnder} mm, ${Math.round(boven.z0 - zOnder - p.matras)} mm zithoogte tot de onderkant van het bovenbed`);

  b.stap('Zaag alle delen (zaaglijst), schuur en rond alle randen af (kinderhanden!). Lak of olie bij voorkeur vóór montage.');
  b.stap('Lijm en schroef de hoekklossen tegen de uiteinden van de balken en valregels (2 schroeven in de balk).');
  b.stap('Maak de twee kopeinden: 2 staanders + kopbalk(en) + kopschotlatten; schroef de klossen in de staanders en de kopschotplanken van binnenuit door de latten.');
  b.stap('Zet de kopeinden rechtop en verbind ze met de zijbalken (klossen in de staanders). Meet de diagonalen. Schroef de latregels tegen de zijbalken.');
  b.stap('Valregels plaatsen; aan de ladderkant eindigen ze op de ladderstijlen. Ladderstijlen van binnenuit door de zijbalk(en) vastschroeven, sporten op de klosjes.');
  b.stap('Latten van onderaf door de latregels vastzetten. Bed met hoekijzers aan de muur verankeren.');
}
