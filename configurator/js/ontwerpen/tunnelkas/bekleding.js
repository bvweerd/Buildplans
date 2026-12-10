import { norm } from '../../kern/geo.js';
import { BX, MAT, ZC } from './constructie.js';
import { FOLIE_B, PC_L, RG, nl } from './hulp.js';

// oprolbare zijwand: klemregel tussen de bogen (± 1 m hoog), folie op een rolbuis
// per vak een stuk 45 × 70 tussen de bogen, buitenkant gelijk met de buitenkant van de boog: de dakfolie blijft in één
// vlak over boog en regel liggen (geen opstaande regel waar de folie los van komt en klappert). Elk eind met 2 schroeven
// schuin van binnenuit door de regel in het klosje van de boog (de regel ligt op een segment met een klosje).
export function zijwand(b, p, k) {
  const { L, V, hk, klosL, nB, rol, sR, t, xs } = k;
  const buitenFacet = (s) => {
    const { p: o, nOut, tan } = V.buitenFacet(s, 0);
    const Q = (x, u, w = 0) => [x, o[1] + tan[1] * u + nOut[1] * w, o[2] + tan[2] * u + nOut[2] * w];
    return { nOut, tan, Q };
  };
  const rolRijen = rol ? [sR, V.nS - 1 - sR] : [];
  let hRol = 0;
  for (const s of rolRijen) {
    const { nOut, Q } = buitenFacet(s);
    hRol = Math.min(Q(0, -35)[2], Q(0, 35)[2]) - ZC;
    // schroefinslag in de zijkant van de boog op ± 1/2 van het klosje (radiaal; bij een dikke verlijmde lat in de lat
    // zelf), schroeven op ± 15 langs de boog
    const dIn = t + 5 <= 40 ? Math.max(t + 5, Math.min(t + hk - 5, 33)) : Math.min(t - 8, 33), du = Math.min(15, klosL[s] / 2 - 12), ax = 25;
    for (let i = 0; i < nB; i++) {
      const a = xs[i] + BX, c = xs[i + 1];
      b.deel({ naam: 'Klemregel zijwand', doorsnede: RG, poly: [Q(a, -35, -45), Q(c, -35, -45), Q(c, 35, -45), Q(a, 35, -45)], n: nOut, as: [1, 0, 0], lengte: c - a, opmerking: 'tussen de bogen, buitenkant gelijk met de buitenkant van de boog; dakfolie en bovenrand van de rolfolie in het klemprofiel' });
      for (const [xv, d] of [[a, -1], [c, 1]]) for (const u of [-du, du]) {
        const p0 = Q(xv - d * ax, u, -45), q = [d * ax, 0, 0].map((v, k) => v + nOut[k] * (45 - dIn)), l = Math.hypot(...q);
        b.schroef({ pos: p0, dir: q.map((v) => v / l), door: l, ontvang: 45, inslag: 30, type: 'konstruktionsskruv5', label: 'klemregel–boog (schuin)' });
      }
    }
    b.bekleding({ naam: 'Klemprofiel zijwand', poly: [Q(0, -15, 0.5), Q(L, -15, 0.5), Q(L, 15, 0.5), Q(0, 15, 0.5)], n: nOut, as: [1, 0, 0], t: 8, kleur: '#b9bdc1', kg: 0 });
  }
  return { buitenFacet, hRol, rolRijen };
}

// dakbekleding: folie of kanaalplaat over de bogen
export function dakbekleding(b, p, k) {
  const { L, R, V, bek, rol, rolRijen, sR, ym } = k;
  for (let s = 0; s < V.nS; s++) {
    if (rolRijen.includes(s)) continue;                 // daar ligt de klemregel
    const [A0, C0] = V.rand(0, s, -0.5), [AL, CL] = V.rand(L, s, -0.5);
    b.bekleding({ naam: rol && (s < sR || s > V.nS - 1 - sR) ? 'Kasfolie zijwand (oprolbaar)' : `${bek.naam} dak`, poly: [A0, AL, CL, C0], n: V.buitenFacet(s, 0).nOut, as: [1, 0, 0], t: bek.t, kleur: bek.kleur, doorzicht: bek.doorzicht, kg: 0 });
  }
  const boogM = V.lengte(0);                             // booglengte buitenkant (zonder de voeten)
  // oppervlak van een kopgevel (buitenkant boog, met de voeten) en ± 0,6 m extra rand
  let gevelOpp = 2 * R * ZC;
  for (let i = 0; i < 200; i++) gevelOpp += (V.zBuiten(ym - R + ((i + 0.5) * 2 * R) / 200) - ZC) * ((2 * R) / 200);
  return { boogM, gevelOpp };
}

// oprolmotor (optie): 24 V-motor op het eind van de rolbuis, buiten de achtergevel; hij klimt mee
// op een telescopische klimarm die draait om een paaltje 95 × 95 op een eigen poer (binnen de bocht van de zijwand,
// los van de deur); besturingskast met thermostaat binnen aan de deurpost van de achtergevel
export function oprolmotor(b, p, k) {
  const { B, L, R, V, bek, boogM, buitenFacet, cs, deurBlad, deurH, dl, dr, gevelOpp, got, hRol, hoh, nB, naadStijlen, plaat, rol, sR } = k;
  const motor = rol && p.oprollen === 'motor';
  const MOT = { uit: 140, x: L + 80, af: Math.min(1000, dl - 140 - 250), hP: 700 };
  const motorZijwand = (kant, ys) => {
    const yb = kant < 0 ? 0 : B, yP = yb - kant * MOT.af, xP = MOT.x, PW = 95;
    b.begin('Oprolmotor', 'oprolmotor op het eind van de rolbuis, klimarm aan het motorpaaltje op een paalvoet');
    b.nieuweEenheid();                                  // het paaltje staat los van de kas op een eigen poer
    b.blok({ naam: 'Motorpaal', doorsnede: '95x95', ...(b.cat.zoekDoorsnede('95x95', MAT[p.materiaal].groepen) ? {} : { groepen: ['tryckimpregnerat'] }), min: [xP - PW / 2, yP - PW / 2, 0], max: [xP + PW / 2, yP + PW / 2, MOT.hP], afschuin: { richting: [0, 0, 1], maat: 10 }, opmerking: 'op een paalvoet op een eigen betonpoer, buiten de achtergevel; draaipunt van de klimarm bovenin' });
    b.beslag({ id: 'stolpsko96', pos: [xP, yP, 0], n: [0, 0, -1], as: [1, 0, 0], maat: [100, 100, 5], label: 'paalvoet motorpaal', toelichting: 'op de betonpoer (ankerstaaf ingegoten)' });
    b.gat({ pos: [xP - PW / 2, yP, 60], dir: [1, 0, 0], d: 11, L: PW, label: 'gat Ø11 slotbout M10 door paalvoet en paal (bij de paalvoet)' });
    // motor (gesloten stand: rolbuis op de syll), klimarm van de motor naar het draaipunt aan de binnenkant van de paal
    const pm = [L + MOT.uit - 50, ys, 145], draai = [xP, yP + kant * (PW / 2), MOT.hP - 60];
    b.beslag({ id: 'rolmotor', pos: [pm[0], ys, 145 - 60], n: [0, 0, 1], as: [1, 0, 0], maat: [90, 120, 120], kleur: '#3a3d40', label: 'oprolmotor 24 V', toelichting: 'op het eind van de rolbuis, buiten de achtergevel langs de zijwand; eindschakelaars: dicht = rolbuis op de syll, open = net onder de klemregel' });
    const d = [0, draai[1] - pm[1], draai[2] - pm[2]], lA = Math.hypot(...d), ua = d.map((v) => v / lA);
    b.beslag({ id: 'klimarm', aantal: 0, pos: pm.map((v, i) => v + d[i] / 2), n: [1, 0, 0], as: ua, maat: [lA, 30, 8], kleur: '#9aa0a6', label: 'klimarm (telescopisch)', toelichting: `draait om de motorpaal; ${Math.round(lA)} mm in de gesloten stand` });
    b.gat({ pos: [xP - PW / 2, draai[1] - kant * 40, draai[2]], dir: [1, 0, 0], d: 11, L: PW, label: 'gat Ø11 draaipunt klimarm (slotbout M10, bij de motor)' });
    b.eind();
  };
  if (motor) {
    // besturingskast aan de binnenkant van de buitenste deurpost (achtergevel), op 1400
    const xK = L - BX;
    b.beslag({ id: 'motorsturing', pos: [xK, dl - 105, 1400], n: [-1, 0, 0], as: [0, 0, 1], maat: [200, 70, 90], kleur: '#e6e6e6', label: 'besturingskast oprolmotoren', toelichting: '230 V → 24 V, thermostaat met voeler (op 1,5 m in de schaduw), schakelaar hand/auto' });
    const kabel = 2 * (1400 + Math.max(dl, B - dr) + MOT.uit + 2000);
    b.artikel('motorkabel', Math.ceil(kabel / 1000), 'van de besturingskast langs de voetregel naar de twee motoren, + 2 m reserve per motor');
  }

  let m2;
  if (p.bekleding === 'folie') {
    // folie over de syll heen en aan de buitenkant van de syll in het klemprofiel; onderrand ingegraven
    for (const kant of [-1, 1]) if (!rol) {
      const yb = kant < 0 ? 0 : B;
      b.bekleding({ naam: 'Kasfolie over de syll', poly: [[0, kant < 0 ? 0 : B - 45, 145.5], [L, kant < 0 ? 0 : B - 45, 145.5], [L, kant < 0 ? 45 : B, 145.5], [0, kant < 0 ? 45 : B, 145.5]], n: [0, 0, 1], as: [1, 0, 0], t: 1, kleur: bek.kleur, doorzicht: bek.doorzicht, kg: 0 });
      b.bekleding({ naam: 'Kasfolie langs de syll', poly: [[0, yb, 0], [L, yb, 0], [L, yb, 146], [0, yb, 146]], n: [0, kant, 0], as: [1, 0, 0], t: 1, kleur: bek.kleur, doorzicht: bek.doorzicht, kg: 0 });
      b.bekleding({ naam: 'Klemprofiel syll', poly: [[0, yb + kant, 60], [L, yb + kant, 60], [L, yb + kant, 90], [0, yb + kant, 90]], n: [0, kant, 0], as: [1, 0, 0], t: 8, kleur: '#b9bdc1', kg: 0 });
    }
    if (rol) for (const kant of [-1, 1]) {
      // rolbuis op de syll (gesloten stand), slinger aan het achtereind, oogschroeven voor het koord (zigzag)
      const ys = kant < 0 ? 28 : B - 28, yb = kant < 0 ? 0 : B, { tan, Q } = buitenFacet(kant < 0 ? sR : V.nS - 1 - sR);
      const xEind = motor ? L + MOT.uit : L;
      b.beslag({ id: 'rolbuis', aantal: 0, pos: [xEind / 2, ys, 145], n: [0, 0, 1], as: [1, 0, 0], maat: [xEind, 32, 32], kleur: '#c9ccd0', label: 'rolbuis Ø 32', toelichting: `onderrand van de rolfolie eromheen getaped; ligt dicht op de syll${motor ? `; steekt ${MOT.uit} mm buiten de achtergevel uit voor de motor` : ''}` });
      if (motor) motorZijwand(kant, ys);
      else b.beslag({ id: 'rolslinger', pos: [L - 25, ys, 145], n: [0, 0, 1], as: [0, 1, 0], maat: [40, 40, 6], label: 'oprolslinger', toelichting: 'op het eind van de rolbuis, hoog en laag ophangen met de haak aan de eindboog' });
      for (const xc of cs) {
        b.beslag({ id: 'oogschroef', pos: [xc, yb, 100], n: [0, kant, 0], as: [0, 0, 1], maat: [20, 20, 3], label: 'oogschroef koord (syll)' });
        if (xc < cs[nB]) b.beslag({ id: 'oogschroef', pos: Q(xc + hoh / 2, -35, -22.5), n: tan.map((v) => -v), as: [1, 0, 0], maat: [20, 20, 3], label: 'oogschroef koord (klemregel)' });
      }
    }
    const rolBoog = rol ? hRol + 300 : 0;                  // rolfolie: van de syll tot in het klemprofiel + 300 om op te rollen
    const gevelM2 = (2 * (gevelOpp + 0.6 * 2 * R)) / 1e6;
    // dakfolie uit één stuk van een koopbare rolbreedte, ± 0,5 m extra rondom (in de grond, om de eindbogen)
    const dakW = rol ? boogM - 2 * rolBoog + 2 * 150 : boogM + 2 * (145 + 150 + 45), dakB = dakW + 1000;
    const rolB = FOLIE_B.find((w) => w >= dakB) ?? Math.ceil(dakB / 1000) * 1000;
    const dakL = Math.ceil((L + 1000) / 500) * 500;
    const restM2 = rol ? (2 * (rolBoog + 150) * (L + 200)) / 1e6 : 0;      // rolfolie: twee stroken
    m2 = (rolB * dakL) / 1e6 + restM2 + gevelM2;
    // klemprofiel alleen langs de syll (of op de klemregels): de gevelfolie zit onder klemlatten
    const prof = (2 * L) / 1000;
    b.artikel('kasfolie', Math.ceil(m2), `dak uit één stuk ${nl(rolB / 1000, 1)} × ${nl(dakL / 1000, 1)} m (rolbreedte; ± 0,5 m extra rondom om in te graven en om de eindbogen te slaan)${restM2 > 0 ? `, rolfolie zijwanden ${nl(restM2, 1)} m²` : ''}, kopgevels ${nl(gevelM2, 1)} m²`);
    b.artikel('klemprofiel', Math.ceil(prof), `${rol ? 'op de klemregels' : 'op de buitenkant van de syll'}; om de 300 mm geschroefd (de gevelfolie zit onder klemlatten)`);
    b.artikel('zigzagveer', Math.ceil(prof * (rol ? 2 : 1)), rol ? 'twee per klemprofiel (dak- en rolfolie)' : 'één per klemprofiel');
    if (rol) {
      b.artikel('rolbuis', Math.ceil((2 * L) / 1000), 'twee zijwanden, insteekbuizen op lengte');
      const koord = 2 * nB * Math.hypot(hoh, hRol) * 1.2;
      b.artikel('rolkoord', Math.ceil(koord / 50000), `± ${Math.round(koord / 1000)} m: zigzag tussen de oogschroeven op syll en klemregel, over de rolfolie`);
    }
    b.artikel('hotspottape', Math.ceil(((nB + 1) * boogM) / 25000), 'op de buitenkant van elke boog onder de folie');
  } else {
    // dak: platen van PB breed, kanalen langs de boog; elke plaat over k vakken, naad (H-profiel) midden op een boog
    const PB = plaat.b, k = plaat.k, naden = [];
    for (let i = k; i < nB; i += k) naden.push(cs[i]);
    const grenzen = [cs[0], ...naden, cs[nB]], breedtes = grenzen.slice(1).map((c, i) => c - grenzen[i]);
    // van syll tot syll (gotisch: van syll tot nok, twee platen per vak met een nokprofiel; de knik in de nok buigt een
    // plaat niet); langer dan 7 m: twee lengtes (zo kort mogelijk samen, naad dicht bij de kruin) met een horizontale naad
    const nH = got ? 2 : 1, Lb = boogM / nH + ZC * (2 / nH), plaatL = (l) => PC_L.find((x) => x >= l) ?? PC_L[PC_L.length - 1];
    const stukken = Lb <= PC_L[PC_L.length - 1] ? [plaatL(Lb)]
      : PC_L.flatMap((a) => PC_L.filter((c) => c >= a && a + c >= Lb).map((c) => [a, c])).sort((x, y) => x[0] + x[1] - y[0] - y[1] || x[1] - x[0] - (y[1] - y[0]))[0];
    const gezaagd = breedtes.filter((w) => w < PB + 10 - 30).length;
    const lTekst = `${got ? '2 × ' : ''}${stukken.length > 1 ? `(${PB} × ${stukken[0]} + ${PB} × ${stukken[1]})` : `${PB} × ${stukken[0]}`}`;
    // kopgevels: verticale stroken van PB, hoogte tot onder de boog
    // kopgevels: een plaat boven de deur, de stroken ernaast uit een tweede plaat (samen ≤ PB) of elk uit een eigen plaat
    const zijB = R - (PB + 10) / 2, nStrook = naadStijlen.length ? (2 * zijB + 10 <= PB ? 2 : 3) : Math.ceil((2 * R) / PB), gevelL = plaatL(V.top), nGevel = 2 * nStrook;
    const dakM2 = (nH * breedtes.length * PB * stukken.reduce((x, y) => x + y, 0)) / 1e6, gevelM2 = (nGevel * PB * gevelL) / 1e6;
    m2 = dakM2 + gevelM2;
    const prof = (nH * naden.length * Lb + (stukken.length > 1 ? nH * breedtes.length * PB : 0) + 2 * (boogM + 2 * ZC) + 2 * L + 2 * (2 * deurH + deurBlad) + 2 * 2 * R + 2 * naadStijlen.length * V.top) / 1000;
    b.artikel('kanaalplaat10', Math.ceil(m2), `dak ${breedtes.length} × ${lTekst} (${k} vakken per plaat${gezaagd ? `, ${gezaagd} in de breedte gezaagd` : ''}${stukken.length > 1 ? ', horizontale naad op een gording' : ''}), kopgevels ${nGevel} platen ${PB} × ${gevelL} (per gevel één boven de deur, de stroken ernaast ${nStrook === 2 ? 'uit één plaat' : 'elk uit een plaat'}; naden op een gevelstijl); kanalen langs de boog, verticaal in de gevel`);
    b.artikel('pcprofiel', Math.ceil(prof), `H-profiel op de ${naden.length} plaatnaden (op een boog)${stukken.length > 1 ? ' en de horizontale naad' : ''} en in de gevel, U-profiel + anti-stoftape aan de randen`);
    if (got) b.artikel('pcprofiel', Math.ceil(L / 1000), 'nokprofiel (scharnierend nokprofiel of twee U-profielen onder een afdekstrip) over de nok, op de nokgording geschroefd');
    b.artikel('plaatschroef', Math.ceil((m2 * 6) / 100), '± 6 schroeven per m², gat 2 mm groter voorboren (uitzetten)');
    b.infoRegel('Kanaalplaat', `${plaat.b} breed over ${k} vakken van ${Math.round(hoh)} mm; naden met een H-profiel op ${naden.length} bogen, op de andere bogen door de plaat geschroefd`);
    if (Lb > 7000) b.melding('info', `Kanaalplaat: de boog is ${nl(Lb / 1000, 1)} m lang (van syll tot ${got ? 'nok' : 'syll'}); langer dan 7 m: twee platen met een horizontale naad (H-profiel) op een gording.`);
  }
  return { MOT, m2, motor };
}

// windverband: kruislings in de eindvakken, tussen de gordingen, aan de binnenkant
export function windverband(b, p, k) {
  const { V, got, h, nB, rijen, xs, ym } = k;
  let stripM = 0, nStrip = 0;
  const strip = (pa, pc, label) => {
    const d = [pc[0] - pa[0], pc[1] - pa[1], pc[2] - pa[2]], Ls = Math.hypot(...d), m = pa.map((v, i) => (v + pc[i]) / 2);
    const nn = norm([0, ym - m[1], ZC - m[2]]);
    b.beslag({ id: 'windverband', aantal: 0, pos: m, n: nn, as: norm(d), maat: [Ls, 40, 2], label, toelichting: 'aan de binnenkant van de bogen, strak gespannen, ± 10 kamnagels per eind' });
    stripM += Ls / 1000; nStrip++;
  };
  // grenzen als segmentpositie (0 … nS): voeten, gordingen en (gotisch) de nokklampen
  const grensHoek = [0.12 / V.dphi, ...rijen.map((s) => s + 0.5), ...(got ? [V.nokS - 1, V.nokS + 1] : []), V.nS - 0.12 / V.dphi].sort((a2, c2) => a2 - c2);
  const marge = (40 + 10) / V.koord(0, h);
  for (const [xa] of [[xs[0] + 1, xs[1] + BX - 1], [xs[nB - 1] + 1, xs[nB] + BX - 1]]) {
    for (let k = 0; k + 1 < grensHoek.length; k++) {
      const a = grensHoek[k] + (k ? marge : 0), c = grensHoek[k + 1] - (k + 1 < grensHoek.length - 1 ? marge : 0);
      if (c - a < 0.15 / V.dphi || (a < V.nS / 2 && c > V.nS / 2)) continue;   // niet over de kruin of de nok
      // van de binnenrand van de ene boog naar de rand van de volgende (vrij van het gevelstijlwerk)
      const xa2 = xa < xs[1] ? xs[0] + BX - 3 : xs[nB - 1] + BX - 3, xb2 = xa < xs[1] ? xs[1] + 3 : xs[nB] + 3;
      strip(V.opBinnen(xa2, a), V.opBinnen(xb2, c), 'windverbandstrip');
      strip(V.opBinnen(xa2, c), V.opBinnen(xb2, a), 'windverbandstrip');
    }
  }
  b.artikel('windverband', Math.ceil(stripM / 10), `${nStrip} strips, ${nl(stripM, 1)} m: kruislings in de eindvakken tussen syll, gordingen en kruin`);
  b.artikel('kamnagel', Math.ceil((nStrip * 2 * 10 + 50) / 250), '± 10 kamnagels per stripeind');
}
