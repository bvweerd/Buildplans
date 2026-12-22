// Overkapping: fundering en staanders, ringbalken, balklaag met afschotlatten, en de korbelen.
import { korbeel } from '../../bouwstenen/schoor.js';
import { P, RB, RBT, RBH, KORBEEL, MAXL, kskr } from './maten.js';

/** Staanders op paalvoeten en betonpoeren. */
export function fundering(c) {
  const { b, hP, palen } = c;
  for (const [x0, y0] of palen.values()) {
    b.blok({ naam: 'Staander', doorsnede: '150x150', min: [x0, y0, 0], max: [x0 + P, y0 + P, hP], afschuin: { richting: [0, 0, -1], maat: 5 }, opmerking: 'voet vrij van de grond op een paalvoet; kopse kant onder verzegelen' });
    b.beslag({ id: 'stolpsko', pos: [x0 + 75, y0 + 75, 0], n: [0, 0, -1], as: [1, 0, 0], maat: [150, 150, 5], label: 'paalvoet', toelichting: 'staander op de betonpoer' });
  }
  b.artikel('betongplint', palen.size, `${palen.size} poeren tot onder de vorstgrens, met voetplaat en gewicht volgens de info (Poer per paal), paalvoet met ankerstaaf ingieten`);
}

/** Ringbalken voor/achter, kopbalken (ook de tussenwand van de berging) en de balken van de vleugel. */
export function ringbalken(c) {
  const { b, L, D, hP, ov, zR, schuur, wing, frontX, backX, wingX, wingY, jSchuif, palen } = c;
  const naarCentrum = (lijst) => lijst.map((x) => x + P / 2);
  const segmenten = (s0, s1, centra) => {
    const uit = []; let s = s0;
    while (s1 - s > MAXL) {
      const c2 = centra.filter((c3) => c3 > s + 500 && c3 - s <= MAXL).pop();
      if (c2 === undefined) break;
      uit.push([s, c2]); s = c2;
    }
    uit.push([s, s1]);
    return uit;
  };
  // ringbalk langs x: band y0..y0+70; palen (linkerkant) xs; op elke paal vastschroeven
  const ringX = (naam, y0, x0, x1, xs) => {
    const cs = naarCentrum(xs);
    const seg = segmenten(x0, x1, cs);
    for (const [a, c2] of seg) {
      b.blok({ naam, doorsnede: RB, min: [a, y0, hP], max: [c2, y0 + RBT, zR], afschuin: seg.length === 1 ? { richting: [0, 0, -1], maat: 40 } : undefined, opmerking: seg.length > 1 ? 'stuik op het hart van een staander; uiteinden aan de dakrand onder 45° afschuinen' : undefined });
      for (const cx of cs) {
        if (cx < a - 1 || cx > c2 + 1) continue;
        const x = Math.abs(cx - a) < 1 ? cx + 35 : Math.abs(cx - c2) < 1 ? cx - 35 : cx;
        b.schroef({ paar: true, pos: [x, y0 + RBT / 2, zR], dir: [0, 0, -1], door: RBH, ontvang: hP, inslag: 80, type: 'konstruktionsskruv8', label: 'ringbalk–staander' });
      }
    }
  };
  const ringY = (naam, x0, y0, y1, ys, schroefOp = true) => {
    b.blok({ naam, doorsnede: RB, min: [x0, y0, hP], max: [x0 + RBT, y1, zR] });
    if (schroefOp) for (const cy of ys) if (cy > y0 + 10 && cy < y1 - 10) b.schroef({ paar: true, pos: [x0 + RBT / 2, cy, zR], dir: [0, 0, -1], door: RBH, ontvang: hP, inslag: 80, type: 'konstruktionsskruv8', label: 'kopbalk–staander' });
  };
  ringX('Ringbalk voor', 0, -ov, L + ov, frontX);
  ringX('Ringbalk achter', D - RBT, -ov, L + ov, backX);
  ringY('Kopbalk links', 0, RBT, D - RBT, [110, D - 110]);
  ringY('Kopbalk rechts', L - RBT, RBT, D - RBT, [110, D - 110]);
  let xKop = null;
  if (schuur) {
    xKop = schuur.kant === 'links' ? schuur.xp + P - RBT : schuur.xp;   // gelijk met de kant van het open deel
    ringY('Kopbalk tussenwand', xKop, RBT, D - RBT, [110, D - 110]);
  }
  c.xKop = xKop;
  // hoekijzers aan de binnenkant van de ringbalk op de tussenpalen
  for (const [x0, y0] of palen.values()) {
    const hoek = x0 < 1 || x0 > L - P - 1;
    if (hoek) continue;
    if (y0 === 0) b.hoekijzer({ c: [x0 + 75, RBT, hP], nA: [0, 0, 1], nB: [0, 1, 0], toelichting: 'ringbalk op tussenpaal' });
    else if (Math.abs(y0 - (D - P)) < 1) b.hoekijzer({ c: [x0 + 75, D - RBT, hP], nA: [0, 0, 1], nB: [0, -1, 0], toelichting: 'ringbalk op tussenpaal' });
  }
  if (wing) {
    const { xa, xb, L2 } = wing;
    ringX('Ringbalk vleugel', -L2, xa - ov, xb + ov, wingX);
    const ysW = naarCentrum(wingY.filter((y) => y < -1));
    for (const [naam, x0] of [['Zijbalk vleugel links', xa], ['Zijbalk vleugel rechts', xb - RBT]]) {
      ringY(naam, x0, -L2 + RBT, 0, ysW.map((y) => (y < -L2 + P ? -L2 + 110 : y)));
      const opPaal = jSchuif < 0 && Math.abs((x0 === xa ? xa : xb - P) - wing.xj) < 1;
      if (opPaal) {
        // rust op de aansluitpaal: van bovenaf in de paal schroeven, en tegen de ringbalk voor
        b.schroef({ paar: true, pos: [x0 + RBT / 2, -40, zR], dir: [0, 0, -1], door: RBH, ontvang: hP, inslag: 80, type: 'konstruktionsskruv8', label: 'zijbalk vleugel–aansluitpaal' });
        b.schroef({ pos: [x0 + RBT / 2, RBT, hP + 100], dir: [0, -1, 0], door: RBT, ontvang: L2, inslag: 120, type: 'konstruktionsskruv8', label: 'ringbalk–zijbalk vleugel' });
        continue;
      }
      b.beslag({ id: 'balksko', pos: [x0 + RBT / 2, 0, hP + RBH / 2], n: [0, -1, 0], as: [0, 0, 1], maat: [RBH, RBT + 40, 2], label: 'balkdrager', toelichting: 'zijbalk vleugel tegen de ringbalk voor' });
      b.schroef({ pos: [x0 + RBT / 2, RBT, hP + 60], dir: [0, -1, 0], door: RBT, ontvang: L2, inslag: 120, type: 'konstruktionsskruv8', label: 'ringbalk–zijbalk vleugel (naast de balkdrager)' });
      b.schroef({ pos: [x0 + RBT / 2, RBT, hP + 140], dir: [0, -1, 0], door: RBT, ontvang: L2, inslag: 120, type: 'konstruktionsskruv8', label: 'ringbalk–zijbalk vleugel (naast de balkdrager)' });
    }
  }
}

/** Balklaag op de ringbalken, met stormankers, en afschotlatten erop (hoog bij de voorlijn). */
export function balklaag(c) {
  const { b, L, D, ov, zR, i, hMin, wing, inWingX, hoh, balk, bw, hR, zt, xKop } = c;
  const vastB = [-ov, L + ov - bw, RBT / 2 - bw / 2, L - RBT / 2 - bw / 2];
  if (xKop !== null) vastB.push(xKop + RBT / 2 - bw / 2);
  if (wing) vastB.push(wing.xa + RBT / 2 - bw / 2, wing.xb - RBT / 2 - bw / 2, wing.xa - ov, wing.xb + ov - bw);
  const vs = [...new Set(vastB.map((x) => Math.round(x * 10) / 10))].sort((a, c2) => a - c2);
  for (let k = 1; k < vs.length; k++) if (vs[k] - vs[k - 1] < bw + 10) b.melding('let op', `Twee balken liggen dicht naast elkaar (x = ${Math.round(vs[k - 1])} en ${Math.round(vs[k])}): verschuif de vleugel of de berging iets.`);
  const balkX = [vs[0]];
  for (let k = 1; k < vs.length; k++) {
    const a = vs[k - 1], c2 = vs[k], n = Math.ceil((c2 - a) / hoh - 1e-9);
    for (let j = 1; j < n; j++) balkX.push(a + (j * (c2 - a)) / n);
    balkX.push(c2);
  }
  // afschot: hoog bij de voorlijn (y = 0 … 35), laag aan de buitenranden
  const yK = wing ? RBT / 2 : -ov;
  const fTop = hMin + (wing ? Math.max(D + ov - yK, wing.L2 + ov + yK) : D + ov - yK) * i;
  const fMain = (y) => fTop - Math.max(0, y - yK) * i;
  const fWing = (y) => fTop - Math.max(0, yK - y) * i;
  if (fTop > 140) b.aangepast(`Afschotlatten worden ${Math.round(fTop)} mm hoog – kies minder afschot of een kleinere diepte.`);
  const stukken = [];   // {x, y0, y1, f}
  for (const x of balkX) {
    const vl = inWingX(x, x + bw);
    stukken.push({ x, y0: vl ? yK : -ov, y1: D + ov, f: fMain, naam: 'Balklaag' });
    if (vl) stukken.push({ x, y0: -wing.L2 - ov, y1: yK, f: fWing, naam: 'Balklaag vleugel' });
  }
  const steunY = [RBT / 2, D - RBT / 2, ...(wing ? [-wing.L2 + RBT / 2] : [])];
  for (const s of stukken) {
    const d = b.blok({ naam: s.naam, doorsnede: balk, min: [s.x, s.y0, zR], max: [s.x + bw, s.y1, zt], afschuin: { richting: [0, 0, -1], maat: 0.01 } });
    d.opmerking = 'uiteinden haaks; voor- en achterkant worden door het boeideel afgedekt';
    for (const yc of steunY) {
      if (yc < s.y0 - 1 || yc > s.y1 + 1) continue;
      const y = Math.abs(yc - s.y0) < 1 ? yc + 17 : Math.abs(yc - s.y1) < 1 ? yc - 17 : yc;
      b.schroef({ pos: [s.x + bw / 2, y, zt], dir: [0, 0, -1], door: hR, ontvang: RBH, inslag: 70, type: kskr(hR + 70), label: 'balk–ringbalk' });
      const kant = s.x + bw / 2 < L / 2 ? 1 : -1;
      b.hoekijzer({ c: [kant > 0 ? s.x + bw : s.x, y, zR], nA: [0, 0, 1], nB: [kant, 0, 0], toelichting: 'stormanker: balk op ringbalk' });
    }
    // balken op een kopbalk (zelfde lijn): om de ± 600 vastzetten
    const opKop = [[RBT / 2, 0], [L - RBT / 2, L - RBT], ...(xKop !== null ? [[xKop + RBT / 2, xKop]] : []), ...(wing ? [[wing.xa + RBT / 2, wing.xa], [wing.xb - RBT / 2, wing.xb - RBT]] : [])];
    for (const [cx, kx] of opKop) {
      if (Math.abs(s.x + bw / 2 - cx) > 1) continue;
      const ky0 = Math.max(s.y0, kx === wing?.xa || kx === wing?.xb - RBT ? (s.naam === 'Balklaag vleugel' ? -wing.L2 + RBT : 1e9) : RBT), ky1 = Math.min(s.y1, s.naam === 'Balklaag vleugel' ? 0 : D - RBT);
      if (ky1 - ky0 < 400) continue;
      const n = Math.ceil((ky1 - ky0) / 700);
      for (let j = 1; j < n; j++) b.schroef({ pos: [cx, ky0 + (j * (ky1 - ky0)) / n, zt], dir: [0, 0, -1], door: hR, ontvang: RBH, inslag: 70, type: kskr(hR + 70), label: 'balk–kopbalk' });
    }
    // afschotlat
    if (i > 0) {
      const ys = [s.y0, ...(yK > s.y0 + 1 && yK < s.y1 - 1 ? [yK] : []), s.y1];
      const top = ys.map((y) => [s.x, y, zt + s.f(y)]).reverse();
      const poly = [[s.x, s.y0, zt], [s.x, s.y1, zt], ...top];
      const fmax = Math.max(...ys.map(s.f)), fmin = Math.min(...ys.map(s.f));
      b.deel({ naam: 'Afschotlat', doorsnede: '50x150', poly, n: [1, 0, 0], as: [0, 1, 0], lengte: s.y1 - s.y0, rip: Math.ceil(fmax), ripSneden: 1, opmerking: `wig ${Math.round(fmax)} → ${Math.round(fmin)} mm (uit één plank 50 × 150 gaan er twee)` });
      const n = Math.max(2, Math.ceil((s.y1 - s.y0) / 800));
      for (let j = 0; j < n; j++) {
        const y = s.y0 + 150 + (j * (s.y1 - s.y0 - 300)) / (n - 1), f = s.f(y);
        b.schroef({ pos: [s.x + bw / 2, y, zt + f], dir: [0, 0, -1], door: f, ontvang: hR, inslag: 50, type: kskr(f + 50), label: 'afschotlat–balk' });
      }
    }
  }
  const zTopF = (f) => zt + f;                        // bovenkant afschotlat / balk
  Object.assign(c, { balkX, yK, fTop, fMain, fWing, stukken, zTopF });
}

/** Korbelen tussen staander en ringbalk in elk open vak, in beide richtingen. */
export function korbelen(c) {
  const { b, L, D, hP, wing: W, frontX, backX, wingX, wingYzijde, wanden, Avoor, Aachter, Alinks, Arechts, Avv, Avl, Avr } = c;
  const reach = 600;
  // lijnen met ringbalk: as 'x' of 'y', band (vlak van de korbeel), palen langs de lijn, open vakken
  const dicht = (lijnA, a, c2) => wanden.some((w) => w.A === lijnA && w.u0 <= a + 1 && w.u1 >= c2 - 1);
  const korbeelLijn = ({ langs, vlak, posities, lijnA }) => {
    const s = [...posities].sort((a, c2) => a - c2);
    for (let k = 0; k + 1 < s.length; k++) {
      const a = s[k] + P, c2 = s[k + 1];                  // vrije ruimte tussen twee palen
      if (lijnA && dicht(lijnA, a, c2)) continue;
      const r = Math.min(reach, (c2 - a) / 2 - 50);
      if (r < 350) continue;
      for (const [face, kant] of [[a, 1], [c2, -1]]) {
        const zt2 = hP;
        const Q = (dd, z) => (langs === 'x' ? [face + kant * dd, vlak, z] : [vlak, face + kant * dd, z]);
        const nrm = langs === 'x' ? [0, 1, 0] : [1, 0, 0];
        // door de korbeel heen (haaks op paal en balk), niet in de kopse kant: twee schroeven per eind
        korbeel(b, { maat: KORBEEL, hoek: Q(0, zt2), paal: [0, 0, -1], balk: langs === 'x' ? [kant, 0, 0] : [0, kant, 0], r, n: nrm, opmerking: 'haaks op staander en ringbalk afgezaagd (45°), onderkant afgeschuind',
          bevestiging: { spreid: [-12, 12], paal: { ontvang: P, inslag: 70, type: 'konstruktionsskruv5', label: 'korbeel–staander (door de korbeel)' }, balk: { ontvang: RBH, inslag: 80, type: 'konstruktionsskruv6', label: 'korbeel–ringbalk (door de korbeel)' } } });
      }
    }
  };
  korbeelLijn({ langs: 'x', vlak: 10, posities: frontX, lijnA: Avoor });
  korbeelLijn({ langs: 'x', vlak: D - 60, posities: backX, lijnA: Aachter });
  korbeelLijn({ langs: 'y', vlak: 10, posities: [0, D - P], lijnA: Alinks });
  korbeelLijn({ langs: 'y', vlak: L - 60, posities: [0, D - P], lijnA: Arechts });
  if (W) {
    korbeelLijn({ langs: 'x', vlak: -W.L2 + 10, posities: wingX, lijnA: Avv });
    korbeelLijn({ langs: 'y', vlak: W.xa + 10, posities: wingYzijde(W.xa), lijnA: Avl });
    korbeelLijn({ langs: 'y', vlak: W.xb - 60, posities: wingYzijde(W.xb - P), lijnA: Avr });
  }
}
