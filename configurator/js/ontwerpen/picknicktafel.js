// Klassieke picknicktafel met vaste banken (A-frame poten, slotbouten).
import { parseMaat } from '../kern/catalogus.js';
import { rad, norm } from '../kern/geo.js';
import { bladParameters, bouwBlad } from '../bouwstenen/blad.js';
import { assen, hoekbalkje, HOEKBALKJE, knip } from '../bouwstenen/basis.js';
import { afwerkingParameter, bevMatParameter, houtsoortParameter, HOUT_BUITEN } from '../bouwstenen/parameters.js';

const MATERIAAL = {
  tryck: { label: 'Geïmpregneerd (tryckimpregnerat NTR/AB)', groepen: ['tryckimpregnerat', 'trall'] },
  gran: { label: 'Onbehandeld vuren C24 (verven/oliën)', groepen: HOUT_BUITEN.gran.groepen },
};

export default {
  id: 'picknicktafel',
  categorie: 'Tuin & terras',
  naam: 'Picknicktafel',
  sv: 'Picknickbord',
  buiten: true,
  marktprijs: { omschrijving: 'Picknickbord 177 cm tryckimpregnerat (Hortus, bouwpakket, dunner hout)', prijs: 2069, bron: 'Byggmax 2026-11-30' },
  beschrijving: 'Klassieke picknicktafel met vaste banken. A-frame poten met slotbouten, schoren voor stijfheid. Volledig uit standaard constructiehout.',
  parameters: [
    { id: 'lengte', label: 'Lengte blad', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 1200, max: 2700, stap: 100, standaard: 1800 },
    { id: 'bladPlanken', label: 'Aantal bladplanken', groep: 'Afmetingen', type: 'getal', min: 4, max: 7, stap: 1, standaard: 5, hint: 'bepaalt de breedte van het blad' },
    { id: 'tafelhoogte', label: 'Tafelhoogte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 600, max: 800, stap: 10, standaard: 740 },
    { id: 'zithoogte', label: 'Zithoogte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 320, max: 480, stap: 10, standaard: 440 },
    { id: 'overstek', label: 'Overstek blad buiten poten', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 150, max: 450, stap: 10, standaard: 260 },
    { id: 'pootHoek', label: 'Hoek poten', groep: 'Constructie', type: 'getal', eenheid: '°', min: 15, max: 30, stap: 1, standaard: 22 },
    { id: 'persoonKg', label: 'Gewicht zwaarste persoon', groep: 'Constructie', type: 'getal', eenheid: 'kg', min: 30, max: 150, stap: 5, standaard: 100, hint: 'voor de sterkte- en kantelberekening' },
    houtsoortParameter(MATERIAAL),
    { id: 'bladDoorsnede', label: 'Planken blad + zitting', groep: 'Materiaal', type: 'keuze', standaard: '45x145', opties: ['45x145', '45x120', '45x195', '34x145', '28x145', '28x120'].map((m) => ({ waarde: m, label: m.replace('x', ' × ') + ' mm' })) },
    ...bladParameters({ binnen: false, standaardType: 'planken', doorsneden: [], richting: false, groep: 'Blad' }).filter((x) => !['bladPlaat', 'bladDoorsnede'].includes(x.id)),
    { id: 'frameDoorsnede', label: 'Poten, regels, schoren', groep: 'Materiaal', type: 'keuze', standaard: '45x95', opties: ['45x95', '45x120', '45x145'].map((m) => ({ waarde: m, label: m.replace('x', ' × ') + ' mm' })) },
    bevMatParameter('rvs_a2', { a4: true }),
    afwerkingParameter('traolja'),
  ],

  groepen: (p) => MATERIAAL[p.materiaal].groepen,

  bouw(p, b) {
    const { t: tb, w: wb } = parseMaat(p.bladDoorsnede);
    const { t: tf, w: wf } = parseMaat(p.frameDoorsnede);
    const verlijmd = p.bladType === 'verlijmd';
    const gap = verlijmd ? 0 : p.bladSpleet, gapZit = Math.max(6, p.bladSpleet ?? 8);
    const n = p.bladPlanken;
    const wTop = verlijmd && p.bladRippen ? wb - 6 : wb;
    const L = p.lengte, H = p.tafelhoogte, Hs = p.zithoogte;
    const B = n * wTop + (n - 1) * gap;          // breedte blad
    const Hc = H - tb;                           // onderkant blad = bovenkant regel
    const supTop = Hs - tb, supBot = supTop - wf; // bankdrager
    const supMid = (supTop + supBot) / 2;
    const xf = L / 2 - p.overstek;               // buitenkant poten
    const a = rad(p.pootHoek);
    const d = wf / (2 * Math.cos(a));            // halve horizontale pootbreedte
    const Lc = B - 40;                           // lengte bladregel
    const yT = Lc / 2 - 55 - d;                  // hart poot bovenaan (bout ≥ 4·d van kopse kant regel)
    const yF = yT + Hc * Math.tan(a);            // hart poot onderaan
    const yc = (z) => yF + (yT - yF) * (z / Hc); // hart poot op hoogte z
    const yi = Math.max(B / 2 + 40, yc(Hs - tb) + d + 15); // binnenkant zitting (poot staat schuin: onderkant zitplank is maatgevend)
    const yo = yi + 2 * wb + gapZit;              // buitenkant zitting

    const geoFout = yT < d + 10 || supBot < 120 || supTop > Hc - wf - 20 || xf < 300;
    if (yT < d + 10) b.melding('fout', `Blad te smal (${Math.round(B)} mm) voor deze poten: de poten raken elkaar bovenin. Meer of bredere bladplanken, of een kleinere pootHoek.`);
    if (supBot < 120) b.melding('fout', 'Zithoogte te laag voor deze plankdikte/regelhoogte.');
    if (supTop > Hc - wf - 20) b.melding('fout', `Zithoogte te hoog t.o.v. tafelhoogte: bankdrager en bladregel botsen. Maximaal ${Math.floor(Hc - wf - 20 + tb)} mm zithoogte.`);
    if (H - Hs < 260 || H - Hs > 330) b.melding('let op', `Verschil tafel–zitting is ${H - Hs} mm; comfortabel is 270–310 mm.`);
    if (xf < 300) b.melding('fout', 'Overstek te groot voor deze lengte.');
    if (p.overstek > 0.22 * L + 60) b.melding('let op', 'Grote overstek: tafel kan kantelen als iemand op het uiteinde leunt.');
    if (yo - (yF + d) > 160) b.melding('let op', `Zitting steekt ${Math.round(yo - (yF + d))} mm buiten de voet uit – kantelgevaar. Vergroot de pootHoek.`);
    if (yi > B / 2 + 140) b.melding('let op', 'Zitting ligt ver van het blad; vergroot de pootHoek niet verder of verlaag de zithoogte.');
    if (geoFout) { b.afbreken(); return; }
    if (2 * (xf - 1.5 * tf) > 1600 && yT - d < tf / 2 + 5) { b.melding('fout', `Blad te smal (${Math.round(B)} mm) voor het middelste A-frame: de poten raken de langsbalk. Kies meer of bredere bladplanken.`); b.afbreken(); return; }   // geometrie klopt niet: niet verder opbouwen

    const frames = [1, -1];
    const xs = xf - 1.5 * tf;                      // hart bankdrager / bladregel
    const midden = 2 * xs > 1600;                  // lange tafel: derde A-frame in het midden
    const regelX = [], frameInfo = [];
    const k = { B, H, Hc, Hs, L, Lc, a, d, frameInfo, frames, gap, gapZit, midden, n, regelX, supBot, supMid, supTop, tb, tf, verlijmd, wb, wf, xf, xs, yF, yT, yc, yi, yo };
    aFrames(p, b, k);
    Object.assign(k, langsbalk(p, b, k));
    Object.assign(k, bladEnZittingen(p, b, k));
    const schorenUit = schoren(p, b, k);
    if (!schorenUit) return;
    Object.assign(k, schorenUit);
    sterkteEnInfo(p, b, k);
  },
};

/** A-frames: poten, bladregel en bankdrager. */
function aFrames(p, b, k) {
  const { Hc, Lc, a, d, frameInfo, frames, midden, regelX, supBot, supMid, supTop, tf, wf, xf, yF, yT, yc, yo } = k;
  for (const f of midden ? [1, -1, 0] : frames) {
    b.begin(f === 0 ? 'A-frame (midden)' : 'A-frame', 'twee poten met bladregel en bankdrager, slotbouten M10');
    const legX0 = f > 0 ? xf - tf : f < 0 ? -xf : -tf;          // poot
    const inX0 = f > 0 ? xf - 2 * tf : f < 0 ? -xf + tf : 0;   // regel + bankdrager (binnen poten)
    regelX.push(inX0 + tf / 2); frameInfo.push({ f, inX0 });
    b.blok({ naam: 'Bladregel', zicht: 'boven', doorsnede: p.frameDoorsnede, afschuin: { richting: [0, 0, -1], maat: wf >= 120 ? 20 : Math.round(wf * 0.35) },  min: [inX0, -Lc / 2, Hc - wf], max: [inX0 + tf, Lc / 2, Hc] });
    b.blok({ naam: 'Bankdrager', doorsnede: p.frameDoorsnede, afschuin: { richting: [0, 0, -1], maat: wf >= 120 ? 20 : Math.round(wf * 0.35) },  min: [inX0, -yo, supBot], max: [inX0 + tf, yo, supTop] });
    for (const s of [1, -1]) {
      const poly = [
        [legX0, s * (yF + d), 0], [legX0, s * (yF - d), 0],
        [legX0, s * (yT - d), Hc], [legX0, s * (yT + d), Hc],
      ];
      b.deel({
        naam: 'Poot', doorsnede: p.frameDoorsnede, poly, n: [1, 0, 0], as: norm([0, s * (yT - yF), Hc]),
        lengte: Hc / Math.cos(a) + wf * Math.tan(a), hoekA: p.pootHoek, hoekB: p.pootHoek,
        opmerking: 'beide uiteinden parallel afkorten',
      });
      // slotbouten: kop aan buitenkant poot
      const xKop = f > 0 ? xf : f < 0 ? -xf : -tf;
      // ≥ 4·d (40 mm) van de kopse kant van de poot en ≥ 2·d van de randen van de regel
      const boutZ = wf >= 120 ? [Hc - 45, Hc - wf + 25] : [Hc - wf / 2];
      for (const z of boutZ) b.bout({ pos: [xKop, s * yc(z), z], dir: [f > 0 ? -1 : 1, 0, 0], klem: 2 * tf, label: 'poot–bladregel' });
      for (const z of [supMid + wf * 0.23, supMid - wf * 0.23]) b.bout({ pos: [xKop, s * yc(z), z], dir: [f > 0 ? -1 : 1, 0, 0], klem: 2 * tf, label: 'poot–bankdrager' });
    }
    b.eind();
  }
}

/** Langsbalk op zijn kant in het midden, tussen de bladregels. */
function langsbalk(p, b, k) {
  const { Hc, frames, midden, tf, wf, xf } = k;
  const xb = xf - 2 * tf;                         // binnenkant bladregel / bankdrager
  if (!midden) b.blok({ naam: 'Langsbalk', doorsnede: p.frameDoorsnede, min: [-xb, -tf / 2, Hc - wf], max: [xb, tf / 2, Hc], opmerking: 'op z\'n kant onder het midden van het blad, tussen de bladregels' });
  else {
    // twee delen: van elke buitenste bladregel tot de middelste; schuin (toog) in de middelste regel geschroefd
    b.blok({ naam: 'Langsbalk', doorsnede: p.frameDoorsnede, min: [-xb, -tf / 2, Hc - wf], max: [0, tf / 2, Hc], opmerking: 'op z\'n kant, tussen buitenste en middelste bladregel' });
    b.blok({ naam: 'Langsbalk', doorsnede: p.frameDoorsnede, min: [tf, -tf / 2, Hc - wf], max: [xb, tf / 2, Hc], opmerking: 'op z\'n kant, tussen middelste en buitenste bladregel' });
    for (const [x, sy, dx] of [[-70, -1, 1], [tf + 70, 1, -1]]) for (const z of [Hc - wf * 0.3, Hc - wf * 0.7])
      b.schroef({ pos: [x, sy * tf / 2, z], dir: norm([dx, -sy * 0.6, 0]), door: 82, ontvang: 50, inslag: 50, type: 'konstruktionsskruv6', label: 'langsbalk–middelste regel (schuin)' });
  }
  for (const f of frames) for (const dz of [-0.25, 0.25]) b.schroef({ vanAchter: true, pos: [f * (xb + tf), 0, Hc - wf / 2 + dz * wf], dir: [-f, 0, 0], door: tf, ontvang: 2 * xb, inslag: 80, type: 'konstruktionsskruv6', label: 'bladregel–langsbalk' });
  return { xb };
}

/** Hoekbalkjes, bladplanken en zittingen. */
function bladEnZittingen(p, b, k) {
  const { B, Hc, Hs, L, Lc, d, frameInfo, gapZit, n, supTop, tb, tf, wb, yT, yc, yi, yo } = k;
  const AY = assen(b, { u: [0, 1, 0], v: [1, 0, 0] });      // u = y, v = x
  const HB = HOEKBALKJE.buiten;
  const yPoot = Math.min(yT, yc(Hc - HB.h)) - d - 3;       // binnenkant poot ter hoogte van het balkje
  const bladBalkjes = [], zitBalkjes = [];
  for (const { f, inX0 } of frameInfo) {
    // binnenkant (naar het midden): over de lengte, behalve rond de langsbalk en de schoren
    const [vI, kI] = f > 0 ? [inX0, -1] : [inX0 + tf, 1], yM = tf / 2 + tf + 5;
    const segI = [[-Lc / 2 + 3, -yM], [yM, Lc / 2 - 3]];
    // buitenkant (tegen de poten): een kort balkje in het midden, voor de planken boven de langsbalk
    const [vO, kO] = f > 0 ? [inX0 + tf, 1] : f < 0 ? [inX0, -1] : [0, -1], yO = Math.min(yPoot, yM + 60);
    const segO = f === 0 ? [] : [[-yO, yO]];
    for (const [u0, u1, v, kant] of [...segI.map(([a, c]) => [a, c, vI, kI]), ...segO.map(([a, c]) => [a, c, vO, kO])])
      if (u1 - u0 >= 60) bladBalkjes.push({ u0, u1, hb: hoekbalkje(AY, { naam: 'Hoekbalkje bladregel', u0, u1, v, kant, z: Hc, ontvang: tf, label: 'hoekbalkje–bladregel (+ lijm)' }) });
    const [vZ, kZ] = f > 0 ? [inX0, -1] : [inX0 + tf, 1];
    for (const [u0, u1] of [[yi - 10, yo - 3], [-(yo - 3), -(yi - 10)]]) zitBalkjes.push({ u0, u1, hb: hoekbalkje(AY, { naam: 'Hoekbalkje bankdrager', u0, u1, v: vZ, kant: kZ, z: supTop, ontvang: tf, label: 'hoekbalkje–bankdrager (+ lijm)' }) });
  }
  // twee schroeven per plank en balkje (binnen plank en balkje)
  const vastOp = (balkjes, a0, a1, label, tp) => {
    for (const { u0, u1, hb } of balkjes) {
      const lo = Math.max(a0 + 8, u0 + 10), hi = Math.min(a1 - 8, u1 - 10);
      if (hi < lo) continue;
      const w2 = a1 - a0, ys = [a0 + 0.27 * w2, a0 + 0.73 * w2].map((y) => Math.min(hi, Math.max(lo, y)));
      for (const y of Math.abs(ys[1] - ys[0]) >= 16 ? ys : [(lo + hi) / 2]) hb.onder(y, { ontvang: tp, label });
    }
  };

  // ---- blad ----
  const blad = bouwBlad(b, p, { x0: -L / 2, x1: L / 2, y0: -B / 2, y1: B / 2, z: Hc, aantal: n, richting: 'lengte', buiten: true });
  for (const pl of blad.planken) vastOp(bladBalkjes, pl.a0, pl.a1, 'blad–hoekbalkje (van onderaf)', tb);
  // ---- zittingen ----
  for (const s of [1, -1]) for (let j = 0; j < 2; j++) {
    const ya = yi + j * (wb + gapZit), yb = ya + wb;
    b.blok({ naam: 'Zitplank', zicht: 'boven', doorsnede: p.bladDoorsnede, min: [-L / 2, s > 0 ? ya : -yb, supTop], max: [L / 2, s > 0 ? yb : -ya, Hs] });
    vastOp(zitBalkjes, s > 0 ? ya : -yb, s > 0 ? yb : -ya, 'zitting–hoekbalkje (van onderaf)', tb);
  }
  return { blad };
}

/** Schoren van de bankdrager schuin naar de langsbalk; false als ze te steil worden. */
function schoren(p, b, k) {
  const { Hc, frames, supBot, supMid, supTop, tf, wf, xb } = k;
  const xt = Math.max(120, xb - (Hc - wf / 2 - supMid));   // ± 45°
  const U = xb - xt;
  let beta = rad(45), h = 0;
  for (let i = 0; i < 30; i++) { h = wf / Math.cos(beta); beta = Math.atan((Hc - wf - supTop + h) / U); }
  h = wf / Math.cos(beta);
  const zb = supMid;
  if (beta * 180 / Math.PI > 60) { b.melding('fout', `Schoor te steil (${Math.round(beta * 180 / Math.PI)}°): de tafel is te hoog t.o.v. de zitting of te kort. Lagere tafel, hogere zitting of kleinere overstek.`); b.afbreken(); return null; }
  // (u, z): u = afstand van de bankdrager naar binnen; onderrand z = supTop - h + u·tanβ, bovenrand + h
  const tb2 = Math.tan(beta), A0 = supTop - h, E = 3 * wf;
  let band = [[-E, A0 - E * tb2], [U + E, A0 + (U + E) * tb2], [U + E, A0 + h + (U + E) * tb2], [-E, A0 + h - E * tb2]];
  band = knip(band, [-1, 0], 0); band = knip(band, [1, 0], U); band = knip(band, [0, -1], -supBot); band = knip(band, [0, 1], Hc);
  for (const f of frames) {
    const y0 = f > 0 ? tf / 2 : -tf / 2 - tf;           // naast de langsbalk, om en om
    const poly = band.map(([u, z]) => [f * (xb - u), y0, z]);
    b.deel({
      naam: 'Schoor', doorsnede: p.frameDoorsnede, poly, n: [0, 1, 0], as: norm([-f * Math.cos(beta), 0, Math.sin(beta)]),
      lengte: Math.max(...band.map(([u, z]) => u * Math.cos(beta) + z * Math.sin(beta))) - Math.min(...band.map(([u, z]) => u * Math.cos(beta) + z * Math.sin(beta))),
      hoekA: +(beta * 180 / Math.PI).toFixed(1), hoekB: +(beta * 180 / Math.PI).toFixed(1),
      opmerking: 'elk eind twee zaagsneden: verticaal tegen bankdrager/langsbalk (volle hoogte), horizontaal gelijk met de onderkant van de drager en tegen de onderkant van het blad',
    });
    // onder: horizontaal door de bankdrager in de schoor; boven: door de schoor in de langsbalk
    const D = 55, sp = Math.min(0.18 * h, 0.3 * wf);
    const klem = (z, lo, hi) => Math.min(hi - 12, Math.max(lo + 12, z));
    for (const dz of [-sp, sp]) {
      const zOnder = klem(zb + (D * Math.tan(beta)) / 2 + dz, supBot, supTop);
      b.schroef({ pos: [f * (xb + tf), y0 + tf / 2, zOnder], dir: [-f, 0, 0], door: tf, ontvang: 80, type: 'konstruktionsskruv6', label: 'bankdrager–schoor' });
    }
    const yBuiten = f > 0 ? y0 + tf : y0;
    for (const z of [Hc - wf + 15, Hc - 38]) b.schroef({ pos: [f * (xt + 20), yBuiten, z], dir: [0, -Math.sign(yBuiten), 0], door: tf, ontvang: tf, inslag: 35, type: 'konstruktionsskruv5', label: 'schoor–langsbalk' });
  }
  if (beta * 180 / Math.PI > 50) b.melding('let op', 'Schoorhoek > 50°: lastig op een afkortzaag.');
  return { beta };
}

/** Sterkte, stabiliteit, maten, info en bouwstappen. */
function sterkteEnInfo(p, b, k) {
  const { B, H, Hc, Hs, L, beta, blad, d, gap, gapZit, midden, n, supTop, tb, verlijmd, wb, wf, xf, xs, yF, yi, yo } = k;
  const Pp = (p.persoonKg ?? 100) * 10;
  const Lv = midden ? xs : 2 * xs;       // overspanning tussen de A-frames
  const uitk = L / 2 - xs;
  b.buiging({ naam: 'Zitplanken (1 persoon midden)', L: Lv, t: tb, w: wb, n: 2, P: Pp });
  b.buiging({ naam: 'Zitplanken (iemand op het uiteinde)', L: uitk, t: tb, w: wb, n: 2, P: Pp, soort: 'uitkraging' });
  b.buiging({ naam: verlijmd ? 'Blad (leunen/zitten op blad)' : 'Bladplank (leunen/zitten op blad)', L: Lv, t: tb, w: blad.wSterkte, n: 1, P: Pp });
  b.buiging({ naam: verlijmd ? 'Blad uiteinde (leunen)' : 'Bladplank uiteinde (leunen)', L: uitk, t: tb, w: blad.wSterkte, n: 1, P: 0.6 * Pp, soort: 'uitkraging' });
  b.kantel({ naam: 'zitten op het uiteinde van de bank', P: Pp, armLast: L / 2 - xf, armGewicht: xf });
  b.kantel({ naam: 'zitten op de buitenrand van de bank (dwars)', P: Pp, armLast: Math.max(0, yo - (yF + d)), armGewicht: yF + d });

  // ---- maatvoering ----
  b.maat('voor', [-L / 2, 0, H], [L / 2, 0, H], 'h', 'boven', 0);
  b.maat('voor', [-L / 2, 0, H], [-xf, 0, H], 'h', 'boven', 1);
  b.maat('voor', [-xf, 0, 0], [xf, 0, 0], 'h', 'onder', 0);
  b.maat('voor', [-L / 2, 0, 0], [-L / 2, 0, H], 'v', 'links', 0);
  b.maat('voor', [-L / 2, 0, 0], [-L / 2, 0, Hs], 'v', 'links', 1);
  b.maat('zij', [0, -yo, 0], [0, yo, 0], 'h', 'onder', 1);
  b.maat('zij', [0, -(yF + d), 0], [0, yF + d, 0], 'h', 'onder', 0);
  b.maat('zij', [0, -B / 2, H], [0, B / 2, H], 'h', 'boven', 0);
  b.maat('zij', [0, -yo, Hs], [0, -yi, Hs], 'h', 'boven', 1);
  b.maat('zij', [0, yo, 0], [0, yo, supTop], 'v', 'rechts', 0);
  b.maat('zij', [0, yo, 0], [0, yo, Hc - wf], 'v', 'rechts', 1);
  b.maat('boven', [-L / 2, -yo, 0], [-L / 2, yo, 0], 'v', 'links', 0);
  b.tekst('zij', [0, -(yF + d) - 30, 120], `${p.pootHoek}°`, 0, 0);

  // ---- info ----
  b.infoRegel('Buitenmaat (L × B × H)', `${L} × ${Math.round(2 * yo)} × ${H} mm`);
  b.infoRegel('Breedte blad', `${Math.round(B)} mm (${n} planken${verlijmd ? ', verlijmd' : `, spleet ${gap} mm`})`);
  if (midden) b.infoRegel('A-frames', '3 (lange tafel: extra frame in het midden tegen doorbuigen)');
  b.infoRegel('Zitplaatsen', `${2 * Math.max(1, Math.floor(L / 550))} personen`);
  b.infoRegel('Hoek poten / schoren', `${p.pootHoek}° / ${(beta * 180 / Math.PI).toFixed(1)}° (t.o.v. haaks)`);

  // ---- montagestappen ----
  b.stap('Zaag alle delen volgens de zaaglijst. Poten: beide uiteinden parallel afkorten onder de aangegeven hoek. Schoren idem. Rond alle zichtbare randen af en schuur.');
  b.stap(`Leg per A-frame twee poten op een vlakke vloer. Leg de bladregel (boven) en bankdrager (onder) erop; controleer de maten ${Math.round(2 * (yF + d))} mm (voeten) en hoogtes met de tekening. Zet vast met 2 lijmklemmen of tijdelijke schroeven.`);
  b.stap(`Boor per kruising ${wf >= 120 ? 2 : '1 (regel) of 2 (bankdrager)'} gaten Ø${10 + 1} mm dwars door poot en regel. Monteer slotbouten M10 met de bolkop aan de buitenkant; ring + moer aan de binnenkant. Klop de bolkop in het hout voor je aandraait.`);
  b.stap('Zet beide A-frames rechtop op de juiste afstand. Schroef eerst de twee buitenste bladplanken vast (2 schroeven per regel); controleer haaksheid door de diagonalen te meten.');
  b.stap(`Schroef de overige bladplanken vast${verlijmd ? ' (het verlijmde blad als geheel)' : ` met ${gap} mm afstandhouders`}. Schroeven ±25 mm uit de rand, bij de kopse kant voorboren.`);
  if (midden) b.stap('Lange tafel: zet het derde A-frame precies in het midden; de langsbalk bestaat uit twee delen die schuin in de middelste bladregel worden geschroefd.');
  b.stap('Schroef de langsbalk (op z\'n kant) tussen de twee bladregels, in het midden onder het blad – zo blijft er onder het blad ruimte voor de knieën. Plaats de schoren naast de langsbalk, van de bankdrager schuin omhoog, en zet ze vast met constructieschroeven door de bankdrager en door de schoor in de langsbalk.');
  b.stap(`Schroef de zitplanken op de bankdragers (spleet ${gapZit} mm).`);
  b.stap('Controleer alle bouten na een paar weken (hout krimpt) en draai ze na. Afwerken volgens de afwerkingslijst.');
}
