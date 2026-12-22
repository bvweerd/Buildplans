// Schommelbank: vrijstaand A-frame met bovenbalk, en een hangende bank met
// rugleuning aan kettingen (oogbouten + karabijnhaken).
import { assen, hoekklos } from '../bouwstenen/basis.js';
import { kussenParameter, kussenRij } from '../bouwstenen/kussens.js';
import { parseMaat } from '../kern/catalogus.js';
import { rad, norm } from '../kern/geo.js';
import { korbeel } from '../bouwstenen/schoor.js';
import { afwerkingParameter, bevMatParameter, houtsoortParameter, HOUT_BUITEN } from '../bouwstenen/parameters.js';

const MATERIAAL = { tryck: HOUT_BUITEN.tryck, gran: { ...HOUT_BUITEN.gran, label: 'Onbehandeld vuren (verven) – frame niet in de grond' } };

export default {
  id: 'schommelbank',
  categorie: 'Tuin & terras',
  naam: 'Schommelbank',
  sv: 'Hammock / gungställning med bänk',
  buiten: true,
  marktprijs: { omschrijving: 'Hammock Pelle utan tak (Baltic Garden)', prijs: 4829, bron: 'Byggmax 2026-11-30' },
  beschrijving: 'Vrijstaand A-frame van palen 95×95 met middenstijl, korbelen en een dubbele bovenbalk; de bank met rug- en armleuningen hangt aan kettingen die aan het zitframe vastzitten en door de armleuningen lopen. Voor 2–3 personen.',
  parameters: [
    kussenParameter(),
    { id: 'banklengte', label: 'Lengte bank', groep: 'Bank', type: 'getal', eenheid: 'mm', min: 1000, max: 1800, stap: 50, standaard: 1400 },
    { id: 'zitdiepte', label: 'Zitdiepte', groep: 'Bank', type: 'getal', eenheid: 'mm', min: 400, max: 600, stap: 10, standaard: 480 },
    { id: 'zithoogte', label: 'Zithoogte (hangend)', groep: 'Bank', type: 'getal', eenheid: 'mm', min: 380, max: 520, stap: 10, standaard: 450 },
    { id: 'rughoek', label: 'Rughoek', groep: 'Bank', type: 'getal', eenheid: '°', min: 100, max: 115, stap: 1, standaard: 106 },
    { id: 'rughoogte', label: 'Hoogte rugleuning', groep: 'Bank', type: 'getal', eenheid: 'mm', min: 300, max: 600, stap: 10, standaard: 450 },
    { id: 'metFrame', label: 'Met A-frame', groep: 'Frame', type: 'vink', standaard: true, hint: 'uit: ophangen aan veranda/pergola' },
    { id: 'balkhoogte', label: 'Hoogte bovenbalk', groep: 'Frame', type: 'getal', eenheid: 'mm', min: 1900, max: 2500, stap: 50, standaard: 2150 },
    { id: 'pootHoek', label: 'Spreiding poten', groep: 'Frame', type: 'getal', eenheid: '°', min: 15, max: 28, stap: 1, standaard: 20, hint: 'groter = stabieler, maar meer ruimte nodig', zichtbaar: (p) => p.metFrame },
    houtsoortParameter(MATERIAAL),
    { id: 'plank', label: 'Zit- en rugplanken', groep: 'Materiaal', type: 'keuze', standaard: '28x120', opties: ['28x120', '28x145', '34x145', '45x95'].map((m) => ({ waarde: m, label: m.replace('x', ' × ') + ' mm' })) },
    bevMatParameter('varmforzinkad'),
    afwerkingParameter('traolja'),
  ],
  groepen: (p) => MATERIAAL[p.materiaal].groepen,

  bouw(p, b) {
    const paal = '95x95', regel = '45x145', balk = '45x195', fr = '45x95', stijl = '45x145', arm = '45x95';
    const { t: tz, w: wz } = parseMaat(p.plank);
    const Lb = p.banklengte, Hb = p.balkhoogte, Hs = p.zithoogte, X = Lb / 2;
    const a = rad(p.pootHoek), ta = Math.tan(a), ca = Math.cos(a);
    const pw = 95, d = pw / (2 * ca);                    // halve horizontale paalbreedte
    const vrij = 280;                                     // zijdelingse ruimte armpost–frame
    const Xp = X + 45 + vrij + 45 + pw;                   // buitenkant palen
    const Xbalk = Xp + 150;                               // balk steekt 150 mm uit
    const yT = d, yF = yT + Hb * ta;                      // hart paal boven / onder
    const yc = (z) => yF + (yT - yF) * (z / Hb);
    const xKett = X - 22.5;                               // kettingen in het vlak van de zitregels

    // ================= A-frames =================
    if (p.metFrame) for (const s of [1, -1]) {
      b.begin('A-frame', 'palen met dwarsregel, kopregel en middenstijl; korbeel naar de balk');
      const x0 = s > 0 ? Xp - pw : -Xp;                    // paal
      const xr = s > 0 ? Xp - pw - 45 : -Xp + pw;          // regels aan de binnenkant van de palen
      const xk = s > 0 ? Xp - pw - 90 : -Xp + pw + 45;     // middenstijl binnen de regels
      for (const sy of [1, -1]) {
        const poly = [[x0, sy * (yF + d), 0], [x0, sy * (yF - d), 0], [x0, sy * (yT - d), Hb], [x0, sy * (yT + d), Hb]];
        b.deel({ naam: 'Paal A-frame', doorsnede: paal, poly, n: [1, 0, 0], as: norm([0, sy * (yT - yF), Hb]), lengte: Hb / ca + pw * ta, hoekA: p.pootHoek, hoekB: p.pootHoek, opmerking: 'beide uiteinden parallel, horizontaal in het werk' });
      }
      // dwarsregel en kopregel: uiteinden schuin, gelijk met de buitenkant van de palen
      for (const [naam, z0] of /** @type {[string, number][]} */ ([['Dwarsregel A-frame', Math.round(0.4 * Hb)], ['Kopregel A-frame', Hb - 145]])) {
        const z1 = z0 + 145, e0 = yc(z0) + d, e1 = yc(z1) + d;
        b.deel({ naam, doorsnede: regel, poly: [[xr, -e0, z0], [xr, e0, z0], [xr, e1, z1], [xr, -e1, z1]], n: [1, 0, 0], as: [0, 1, 0], lengte: 2 * e0, hoekA: p.pootHoek, hoekB: p.pootHoek, opmerking: 'uiteinden schuin, evenwijdig aan de palen' });
        for (const sy of [1, -1]) {
          const bz = naam.startsWith('Kop') ? [z0 + 72.5] : [z0 + 40, z0 + 105];
          for (const z of bz) b.bout({ pos: [s * Xp, sy * yc(z), z], dir: [-s, 0, 0], klem: pw + 45, d: 10, label: naam.startsWith('Kop') ? 'paal–kopregel' : 'paal–dwarsregel' });
        }
        for (const z of [z0 + 40, z0 + 105]) b.bout({ pos: [s > 0 ? xk : xk + 45, 0, z], dir: [s, 0, 0], klem: 90, d: 10, label: 'middenstijl–regel' });
      }
      const zd = Math.round(0.4 * Hb);
      b.blok({ naam: 'Middenstijl A-frame', doorsnede: stijl, min: [xk, -72.5, zd], max: [xk + 45, 72.5, Hb] });
      // korbeel (45°) van de middenstijl naar de bovenbalk: stijfheid in de lengte
      const kant = -s, xFace = s > 0 ? xk : xk + 45;
      const R = Math.min(400, Math.abs(xFace) - xKett - 40), h45 = 95 * Math.SQRT2;
      const P = (dx, z) => [xFace + kant * dx, -22.5, z];
      // korbeel: door het korbeel heen geschroefd in middenstijl en balk (elke balkhelft één), geen hoekijzers
      korbeel(b, { maat: fr, hoek: P(0, Hb), paal: [0, 0, -1], balk: [kant, 0, 0], r: R, n: [0, 1, 0], opmerking: 'één uiteinde verticaal, één horizontaal',
        bevestiging: { a: 45, k: 45, spreid: [-11, 11], paal: { type: 'konstruktionsskruv6', ontvang: 45, inslag: 35, label: 'korbeel–middenstijl (door het korbeel)' }, balk: { type: 'konstruktionsskruv6', ontvang: 195, inslag: 70, label: 'korbeel–bovenbalk (door het korbeel)' } } });
      void h45;
      b.eind();
    }
    const k = { Hb, Hs, Lb, X, Xbalk, Xp, arm, balk, d, fr, pw, ta, tz, wz, xKett, yF };
    bovenbalk(p, b, k);
    Object.assign(k, hangendeBank(p, b, k));
    ophanging(p, b, k);
    sterkteEnInfo(p, b, k);
  },
};

/** Bovenbalk (dubbel, onderhoeken schuin afgezaagd) op de A-frames. */
function bovenbalk(p, b, k) {
  const { Hb, Xbalk, Xp, balk, pw, ta } = k;
  if (p.metFrame) for (const sy of [1, -1]) {
    const y0 = sy > 0 ? 0 : -45, c = 100;
    const poly = [[-Xbalk + c, y0, Hb], [Xbalk - c, y0, Hb], [Xbalk, y0, Hb + 95], [Xbalk, y0, Hb + 195], [-Xbalk, y0, Hb + 195], [-Xbalk, y0, Hb + 95]];
    b.deel({ naam: 'Bovenbalk', doorsnede: balk, poly, n: [0, 1, 0], as: [1, 0, 0], lengte: 2 * Xbalk, opmerking: 'onderhoeken van de uiteinden schuin afzagen (100 × 95)' });
  }
  // bovenbalk op elk A-frame: tellerkopschroeven 8 × 280 van boven, per balkhelft één in de kopregel en één in de paalkop
  if (p.metFrame) for (const s of [1, -1]) {
    const xr = s > 0 ? Xp - pw - 45 : -Xp + pw, x0 = s > 0 ? Xp - pw : -Xp;
    // de paal loopt naar onder schuin naar buiten: die schroef zo ver naar buiten dat hij in de paal blijft
    const yP = Math.min(37, Math.ceil(45 * ta) + 8);
    for (const sy of [1, -1]) for (const [x, y, inslag] of [[xr + 22.5, 18, 70], [x0 + pw / 2, yP, 45]]) b.schroef({ pos: [x, sy * y, Hb + 195], dir: [0, 0, -1], door: 195, ontvang: 145, inslag, type: 'konstruktionsskruv8', label: 'bovenbalk–A-frame (tellerkop van boven)' });
  }
  const nb = p.metFrame ? Math.max(4, Math.round((2 * Xbalk) / 400)) : 0;
  for (let i = 0; i < nb; i++) {
    const x = -Xbalk + 150 + (i * (2 * Xbalk - 300)) / (nb - 1);
    for (const z of [Hb + 60, Hb + 145]) b.schroef({ pos: [x, -45, z], dir: [0, 1, 0], door: 45, ontvang: 45, inslag: 35, type: 'konstruktionsskruv6', label: 'balkdelen aan elkaar' });
  }
}

/** Hangende bank: armposten, zitregels, rugsteunen, langsregels, zit- en rugplanken. */
function hangendeBank(p, b, k) {
  const { Hs, X, arm, fr, tz, wz, xKett } = k;
  b.begin('Bank', 'zitframe met rugsteunen, armposten en armleuningen');
  // per zijkant (van buiten naar binnen): armpost | zitregel | rugsteun
  const nz = Math.max(3, Math.round((p.zitdiepte + 8) / (wz + 8)));
  const Dz = nz * wz + (nz - 1) * 8;
  const yV = -Dz / 2, yA = yV + Dz;
  const zRt = Hs - tz, zRb = zRt - 95;
  const beta = rad(p.rughoek - 90), tb = Math.tan(beta), cb = Math.cos(beta), sbb = Math.sin(beta);
  const voorvlak = (z) => yA + 8 + (z - zRt) * tb;       // voorkant rugsteun
  const wh = 95 / cb;
  const nr = Math.max(1, Math.floor((p.rughoogte - 40 + 8) / (wz + 8)));
  const zArm = Hs + 230;                                 // onderkant armleuning
  // rugsteun gelijk met de bovenste rugplank, maar minstens tot boven de armleuning (daar zit die aan vast)
  const rugTop = Math.max(Hs + (40 / cb + nr * (wz + 8) - 8) * cb, zArm + 45 + 30);
  const yR0 = yV - 80, yEind = voorvlak(zRt) + wh;       // zitregel steekt voor uit (oogbout)
  const zOnder = zRb;                                   // rugsteun gelijk met de onderkant van de zitregel
  for (const s of [1, -1]) {
    const xz = s > 0 ? X - 45 : -X;                      // zitregel
    const xs = s > 0 ? X - 90 : -X + 45;                 // rugsteun
    const xa = s > 0 ? X : -X - 45;                      // armpost
    b.blok({ naam: 'Zitregel', doorsnede: fr, afschuin: { richting: [0, 0, -1], maat: 25 },  min: [xz, yR0, zRb], max: [xz + 45, yEind, zRt] });
    const poly = [[xs, voorvlak(zOnder), zOnder], [xs, voorvlak(zOnder) + wh, zOnder], [xs, voorvlak(rugTop) + 95 * cb, rugTop - 95 * sbb], [xs, voorvlak(rugTop), rugTop]];
    b.deel({ naam: 'Rugsteun', doorsnede: fr, poly, n: [1, 0, 0], as: norm([0, tb, 1]), lengte: (rugTop - zOnder) / cb, hoekA: +(p.rughoek - 90).toFixed(1), hoekB: 0, opmerking: 'onderkant schuin (horizontaal in het werk), bovenkant haaks' });
    b.bout({ pos: [s * X, voorvlak((zRb + zRt) / 2) + wh / 2, (zRb + zRt) / 2], dir: [-s, 0, 0], klem: 90, label: 'zitregel–rugsteun' });
    for (const [z, dy] of [[zRb + 22, -1], [zRt - 22, 1]]) b.schroef({ pos: [s * (X - 90), voorvlak(z) + wh / 2 + dy * wh * 0.2, z], dir: [s, 0, 0], door: 45, ontvang: 45, inslag: 35, type: 'konstruktionsskruv6', label: 'rugsteun–zitregel (van binnenuit)' });
    // armpost buiten de zitregel, voorin
    b.blok({ naam: 'Armpost', doorsnede: fr, min: [xa, yV + 10, zRb - 40], max: [xa + 45, yV + 105, zArm] });
    for (const z of [zRb + 28, zRt - 28]) b.bout({ pos: [s * (X + 45), yV + 57.5, z], dir: [-s, 0, 0], klem: 90, label: 'armpost–zitregel' });
    // armleuning: op de armpost, tegen de buitenkant van de rugsteun
    const xl = s > 0 ? X - 45 : -X - 50;
    const yL1 = voorvlak(zArm + 45) + wh;
    b.blok({ naam: 'Armleuning', zicht: 'boven', doorsnede: arm, afschuin: { richting: [0, -1, 0], maat: 20 }, min: [xl, yR0 - 10, zArm], max: [xl + 95, yL1, zArm + 45] });
    // armleuning op de armpost: hoekklos onder de armleuning, tegen de binnenkant van de armpost
    { const xk = s > 0 ? X - 45 : -X; hoekklos(assen(b), { van: [xk, yV + 10, zArm - 70], tot: [xk + 45, yV + 55, zArm], maat: '45x45', doelen: [{ dir: [s, 0, 0], dikte: 45, label: 'klos–armpost' }, { dir: [0, 0, 1], dikte: 45, label: 'klos–armleuning' }] }); }
    b.schroef({ paar: true, vanAchter: true, pos: [s * (X + 50), voorvlak(zArm + 22.5) + wh / 2, zArm + 22.5], dir: [-s, 0, 0], door: 95, ontvang: 45, inslag: 35, type: 'konstruktionsskruv6', label: 'armleuning–rugsteun' });
  }
  // langsregels onder de zitting (tussen de zitregels)
  const xi = X - 45;
  for (const [naam, y0] of /** @type {[string, number][]} */ ([['Langsregel voor', yV + 20], ['Langsregel achter', voorvlak(zRb) - 47]])) {
    b.blok({ naam, doorsnede: fr, min: [-xi, y0, zRb], max: [xi, y0 + 45, zRt] });
    for (const s of [1, -1]) for (const dz of [-20, 20]) b.schroef({ pos: [s * X, y0 + 22.5, (zRt + zRb) / 2 + dz], dir: [-s, 0, 0], door: 45, ontvang: 80, type: 'konstruktionsskruv6', label: 'zitregel–langsregel' });
  }
  const midden = 2 * xi > 800;
  const yMv = yV + 65, yMa = voorvlak(zRb) - 47;
  if (midden) {
    b.blok({ naam: 'Middenregel zitting', doorsnede: fr, min: [-22.5, yMv, zRb], max: [22.5, yMa, zRt] });
    for (const [y, dd] of [[yV + 20, 1], [yMa + 45, -1]]) for (const dz of [-20, 20]) b.schroef({ pos: [0, y, (zRt + zRb) / 2 + dz], dir: [0, dd, 0], door: 45, ontvang: 80, type: 'konstruktionsskruv6', label: 'langsregel–middenregel' });
  }
  // zitplanken over de volle breedte
  for (let i = 0; i < nz; i++) {
    const y0 = yV + i * (wz + 8);
    b.blok({ naam: 'Zitplank', zicht: 'boven', doorsnede: p.plank, min: [-X, y0, zRt], max: [X, y0 + wz, Hs] });
    for (const x of [xKett, -xKett]) for (const f of wz >= 95 ? [0.28, 0.72] : [0.5]) {
      b.schroef({ vanAchter: true, pos: [x, y0 + wz * f, Hs], dir: [0, 0, -1], door: tz, ontvang: 95, type: tz <= 28 ? 'trallskruv' : 'konstruktionsskruv5', label: 'zitplank–regel' });
    }
    if (midden) {                                   // middenregel: 2 schroeven naast elkaar, binnen de regel
      const y = Math.min(yMa - 12, Math.max(yMv + 12, y0 + wz / 2));
      for (const x of [-11, 11]) b.schroef({ vanAchter: true, pos: [x, y, Hs], dir: [0, 0, -1], door: tz, ontvang: 95, type: tz <= 28 ? 'trallskruv' : 'konstruktionsskruv5', label: 'zitplank–middenregel' });
    }
  }
  // rugplanken tussen de armleuningen
  const dR = [0, sbb, cb], nV = [0, -cb, sbb];
  for (let i = 0; i < nr; i++) {
    const sa = 40 / cb + i * (wz + 8), se = sa + wz;
    const P = (s2, x) => [x, voorvlak(Hs) + s2 * dR[1] + nV[1] * tz, Hs + s2 * dR[2] + nV[2] * tz];
    b.deel({ naam: 'Rugplank', zicht: 'voor', doorsnede: p.plank, poly: [P(sa, -xi), P(sa, xi), P(se, xi), P(se, -xi)], n: [0, -nV[1], -nV[2]], as: [1, 0, 0], lengte: 2 * xi });
    for (const s of [1, -1]) {
      const sm = (sa + se) / 2;
      b.schroef({ vanAchter: true, pos: [s * (X - 67.5), voorvlak(Hs) + sm * dR[1] + nV[1] * tz, Hs + sm * dR[2] + nV[2] * tz], dir: [0, -nV[1], -nV[2]], door: tz, ontvang: 95, type: tz <= 28 ? 'trallskruv' : 'konstruktionsskruv5', label: 'rugplank–rugsteun' });
    }
  }
  if (p.kussens && p.kussens !== 'geen') kussenRij(b, { merk: p.kussens, lengte: 2 * xi, diepte: voorvlak(Hs) - tz - yV - 140, as: [1, 0, 0],
    zit: (u, v) => [-xi + u, yV + v, Hs], nRug: nV,
    rug: (u, s2) => [-xi + u, voorvlak(Hs) + s2 * dR[1] + nV[1] * tz, Hs + s2 * dR[2] + nV[2] * tz] });

  b.eind();
  return { cb, midden, nr, nz, rugTop, voorvlak, wh, yA, yR0, yV, zArm, zRt };
}

/** Ophanging: oogbouten, kettingen door de armleuning naar de bovenbalk. */
function ophanging(p, b, k) {
  const { Hb, Hs, X, voorvlak, wh, xKett, yR0, yV, zArm, zRt } = k;
  let totaal = 0;
  const zKnoop = zArm + 520;
  const yVoorOog = yV - 40, zAchterOog = Hs + 110, yAchterOog = voorvlak(zAchterOog) + wh / 2;   // achteroog hoger (kiept niet naar voren)
  const yKnoop = (yVoorOog + yAchterOog) / 2 + 20;
  let gaten = 0;
  for (const s of [1, -1]) {
    const x = s * xKett;
    const voor = [x, yVoorOog, zRt], achter = [x, yAchterOog, zAchterOog], knoop = [x, yKnoop, zKnoop], haak = [x, 0, Hb];
    b.ketting([voor, knoop, achter]);
    if (p.metFrame) b.beslag({ id: 'lyftogla', pos: haak, n: [0, 0, -1], as: [1, 0, 0], maat: [40, 40, 3], label: 'oogbout M12 (bovenbalk)', toelichting: 'dóór de bovenbalk, ring + moer' });
    // zonder frame: alleen een stukje ketting naar boven (naar de balk van de veranda)
    b.ketting([knoop, p.metFrame ? haak : [x, knoop[1] + (haak[1] - knoop[1]) * 0.3, knoop[2] + 300]]);
    // boorgaten: oogbout voor (verticaal door de zitregel), oogbout achter (door de rugsteun),
    // doorvoer in de armleuning precies waar de ketting erdoor gaat
    b.gat({ pos: [x, yVoorOog, zRt], dir: [0, 0, -1], d: 13, L: 95, label: 'oogbout M12' });
    b.gat({ pos: [s * (X - 45), yAchterOog, zAchterOog], dir: [-s, 0, 0], d: 13, L: 45, label: 'oogbout M12' });
    b.beslag({ id: 'lyftogla', pos: [x, yVoorOog, zRt], n: [0, 0, 1], as: [0, 1, 0], maat: [40, 40, 3], label: 'oogbout M12', toelichting: 'verticaal door de zitregel vóór de zitting, ring + moer' });
    b.beslag({ id: 'lyftogla', pos: [s * (X - 45), yAchterOog, zAchterOog], n: [s, 0, 0], as: [0, 0, 1], maat: [40, 40, 3], label: 'oogbout M12', toelichting: 'horizontaal door de rugsteun, ring + moer' });
    for (const o of [voor, achter]) {
      const t = (zArm + 45 - o[2]) / (zKnoop - o[2]);
      const yA = o[1] + (yKnoop - o[1]) * t;
      if (yA > yR0 - 10 + 10 && yA < voorvlak(zArm + 45) + wh - 10) b.gat({ pos: [x, yA, zArm + 45], dir: [0, 0, -1], d: 16, L: 45, label: 'kettingdoorvoer' });
    }
    totaal += Math.hypot(voor[1] - knoop[1], voor[2] - knoop[2]) + Math.hypot(achter[1] - knoop[1], achter[2] - knoop[2]) + (Hb - zKnoop);
    // gaten in de armleuning waar de kettingen erdoor gaan
    for (const o of [voor, achter]) {
      const yArm = o[1] + (yKnoop - o[1]) * ((zArm + 22.5 - o[2]) / (zKnoop - o[2]));
      if (yArm > yR0 - 10 && yArm < voorvlak(zArm + 45) + wh) gaten++;
    }
  }
  const nKetting = Math.ceil((totaal * 1.1) / 2000);
  b.artikel('karbinhake', 4, 'bij de bovenbalk en bij de knoop (V-splitsing)');
  b.artikel('katting8', nKetting, `± ${(totaal / 1000).toFixed(1).replace('.', ',')} m nodig, 8 mm, max 320 kg per ketting`);
  b.infoRegel('Ophanging', `kettingen aan oogbouten in zitregel (voor) en rugsteun (achter), ${gaten} doorvoeren (gat Ø16) in de armleuningen`);
}

/** Sterkte, maten, info en bouwstappen. */
function sterkteEnInfo(p, b, k) {
  const { Hb, Hs, Lb, X, Xbalk, Xp, cb, d, midden, nr, nz, pw, rugTop, tz, voorvlak, wz, xKett, yA, yF, yR0, yV, zArm } = k;
  if (p.metFrame) b.buiging({ naam: 'Bovenbalk (2 personen + bank, schommelen ×1,5)', L: 2 * (Xp - pw / 2), t: 195, w: 45, n: 2, P: 1.5 * (1600 + 400) * 0.75, consequence: 'high' });
  b.buiging({ naam: 'Zitplanken (1 persoon midden)', L: midden ? xKett : 2 * xKett, t: tz, w: wz, n: 2, P: 1000 });
  b.buiging({ naam: 'Rugplank (achterover leunen)', L: 2 * (X - 67.5), t: tz, w: wz, n: 2, P: 400 });
  const perKetting = ((1600 + 400) * 2) / 4 / 10;
  b.infoRegel('Belasting per ketting', `± ${Math.round(perKetting)} kg (2 personen, dynamisch ×2) – ketting max 320 kg`);
  if (!p.metFrame) b.melding('let op', `Ophangen aan een bestaande balk: die moet ± ${Math.round(perKetting * 4)} kg (dynamisch) kunnen dragen. Twee oogbouten M12 dóór de balk (niet erin geschroefd), ${Math.round(2 * xKett)} mm uit elkaar.`);
  if (p.metFrame) b.melding('let op', 'Veiligheid: veranker de palen (grondpennen of op poeren), controleer kettingen en oogbouten elk voorjaar, en houd 2 m vrije ruimte voor en achter de schommel.');

  // ================= maten =================
  if (p.metFrame) b.maat('voor', [-Xbalk, 0, Hb + 195], [Xbalk, 0, Hb + 195], 'h', 'boven', 0);
  if (p.metFrame) b.maat('voor', [-Xp, 0, 0], [Xp, 0, 0], 'h', 'onder', 0);
  b.maat('voor', [-X, 0, Hs], [X, 0, Hs], 'h', 'onder', 1);
  if (p.metFrame) {
    b.maat('voor', [-Xbalk, 0, 0], [-Xbalk, 0, Hb + 195], 'v', 'links', 0);
    b.maat('voor', [-Xbalk, 0, 0], [-Xbalk, 0, Hs], 'v', 'links', 1);
    b.maat('zij', [0, -(yF + d), 0], [0, yF + d, 0], 'h', 'onder', 0);
    b.tekst('zij', [0, -(yF + d) - 60, 150], `${p.pootHoek}°`);
    b.infoRegel('Buitenmaat (L × D × H)', `${Math.round(2 * Xbalk)} × ${Math.round(2 * (yF + d))} × ${Hb + 195} mm`);
  } else {
    b.maat('voor', [-X, 0, 0], [-X, 0, Hs], 'v', 'links', 0);
    b.infoRegel('Buitenmaat (L × D × H)', `${Lb + 90} × ${Math.round(voorvlak(rugTop) + 95 * cb - yR0 + 10)} × ${Math.round(Math.max(rugTop, zArm + 45))} mm (zonder kettingen)`);
  }
  b.infoRegel('Bank', `${Lb} × ${Math.round(yA - yV)} mm, ${nz} zitplanken, ${nr} rugplanken, armleuningen`);

  if (p.metFrame) {
    b.stap('Zaag de palen: beide uiteinden parallel onder de spreidingshoek. Zaag er één, controleer die, en gebruik hem als mal. Zaag ook de uiteinden van dwars- en kopregel onder dezelfde hoek.');
    b.stap('Leg per A-frame twee palen op de grond, zet dwarsregel en kopregel erop (maten uit de tekening) en boor Ø11 voor de slotbouten. Bout de middenstijl aan de binnenkant tegen beide regels.');
    b.stap('Zaag de onderhoeken van de bovenbalk-uiteinden schuin af en schroef de twee balkdelen tegen elkaar (constructieschroeven, versprongen). Zet de A-frames rechtop (met hulp!), leg de balk erop en zet hem per A-frame vast met 4 tellerkopschroeven 8 mm van boven (in kopregel en paalkoppen). Plaats de korbelen tussen middenstijl en balk en schroef ze door het korbeel heen in middenstijl en balk.');
    b.stap('Veranker de palen. Boor Ø13 door de bovenbalk voor de oogbouten, recht boven de zitregels.');
  }
  b.stap('Bouw de bank: zitregels met rugsteunen en armposten (slotbouten), langsregels, dan zit- en rugplanken. Schroef de armleuningen op de armposten en tegen de rugsteunen.');
  b.stap('Boor Ø13 verticaal door de zitregels vóór de zitting en horizontaal door de rugsteunen (± 110 mm boven de zitting) en Ø16 door de armleuningen waar de kettingen erdoor lopen (positie: zie onderdeeltekening armleuning). Oogbouten met ring en moer; kettingen in V-vorm naar een karabijn, één ketting naar de balk. Stel zithoogte en hoek af met de kettinglengte.');
  b.stap('Rond alle randen af (vooral armleuningen en voorkant zitting), schuur en werk af.');
}
