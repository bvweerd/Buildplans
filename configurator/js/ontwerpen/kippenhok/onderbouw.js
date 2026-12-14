// Kippenhok hooiberg – onderbouw: palen op poeren, vloer van het nachthok (balken tegen de palen gebout, balkjes
// ertussen, raveling voor het luik), het luik in de vloer met de loopplank naar de ren, en de ren van volièregaas.
import { verdeelPlanken } from '../../bouwstenen/verdeel.js';
import { assen } from '../../bouwstenen/basis.js';
import { deksel, greepgat, scharnier } from '../../bouwstenen/deksel.js';
import { raamwerkdeur } from '../../bouwstenen/deur.js';

/** @typedef {import('./index.js').Hok} Hok */

/** Palen 95 × 95 in een paalvoet op een betonpoer, tot onder de muurplaten. @param {Hok} c */
export function palen(c) {
  const { b, h, P, He } = c;
  c.hoeken = [];
  for (const sy of [-1, 1]) for (const sx of [-1, 1]) {
    const cx = sx * (h - P / 2), cy = sy * (h - P / 2);
    c.hoeken.push({ sx, sy, cx, cy });
    b.blok({ naam: 'Paal', doorsnede: '95x95', min: [cx - P / 2, cy - P / 2, 0], max: [cx + P / 2, cy + P / 2, He], opmerking: 'in een paalvoet op de betonpoer; boven de muurplaat' });
    b.beslag({ id: 'stolpsko96', pos: [cx, cy, 0], n: [0, 0, -1], as: [1, 0, 0], maat: [95, 95, 6], kleur: '#555', label: 'paalvoet', toelichting: 'met de ankerstaaf in de natte betonpoer, paal 50 mm boven de grond' });
  }
  b.artikel('betongplint', 4, 'poeren onder de palen, vorstvrij (Värmland ± 1 m)');
}

/**
 * Vloer: vloerbalken 45 × 145 voor en achter tegen de binnenkant van de palen (2 slotbouten M10 per paal),
 * balkjes 45 × 145 ertussen (h.o.h. ≤ 600, T-verbinding met schroeven ≤ 100), een raveling (twee balkjes en een
 * raveelbalk) voor het luik, en vloerplanken 28 × 120 met 2 mm spleet, van boven geschroefd.
 * @param {Hok} c
 */
export function vloer(c) {
  const { b, h, P, zb, zv } = c;
  const yF = -h + P, yB = h - P, z0 = zb - 145, zm = zb - 72.5;
  b.begin('Vloer', 'vloerbalken tegen de palen gebout, balkjes ertussen, raveling voor het luik, vloerplanken');
  for (const [y0, sy] of /** @type {[number, number][]} */ ([[yF, -1], [yB - 45, 1]])) {
    b.blok({ naam: 'Vloerbalk', doorsnede: '45x145', min: [-h, y0, z0], max: [h, y0 + 45, zb], opmerking: 'tegen de binnenkant van de palen, 2 slotbouten per paal' });
    for (const k of c.hoeken.filter((q) => q.sy === sy)) for (const z of [zb - 40, z0 + 40]) b.bout({ pos: [k.cx, sy * h, z], dir: [0, -sy, 0], klem: P + 45, d: 10, label: 'paal–vloerbalk' });
  }
  // balkjes: tegen de zijkanten, twee trimmers naast het luik (links achter), de rest h.o.h. ≤ 600
  const xo0 = -h + P + 45 + 60, xo1 = xo0 + 300;
  const xs = [-h + P, xo0 - 45, xo1];
  const eind = h - P - 45, nTus = Math.max(0, Math.ceil((eind - xo1) / 600) - 1);
  for (let i = 1; i <= nTus; i++) xs.push(xo1 + (i * (eind - xo1)) / (nTus + 1));
  xs.push(eind);
  for (const x of xs) {
    b.blok({ naam: 'Vloerbalkje', doorsnede: '45x145', min: [x, yF + 45, z0], max: [x + 45, yB - 45, zb], opmerking: x === xo0 - 45 || x === xo1 ? 'trimmer naast het luik' : undefined });
    for (const [y, d] of [[yF, 1], [yB, -1]]) b.schroef({ paar: true, pos: [x + 22.5, y, zm], dir: [0, d, 0], door: 45, ontvang: 2 * h, inslag: 55, type: 'konstruktionsskruv5', label: 'vloerbalk–balkje' });
  }
  // luik: drie planken breed, zo ver naar achter als de scharnierlat toelaat (de loopplank loopt naar voren)
  const rijen = verdeelPlanken(yF, yB, 120, 2, 60);
  let i0 = rijen.length - 4;
  while (i0 > 1 && rijen[i0 + 2].a1 + 83 > yB - 28 - 70 - 5) i0--;   // scharnierlat vrij van achterwand en deurstijlen
  const yo0 = rijen[i0].a0, yo1 = rijen[i0 + 2].a1;
  b.blok({ naam: 'Raveelbalk', doorsnede: '45x145', min: [xo0, yo1, z0], max: [xo1, yo1 + 45, zb], opmerking: 'tussen de trimmers, achter het luik; draagt de loopplank' });
  for (const [x, d] of [[xo0 - 45, 1], [xo1 + 45, -1]]) b.schroef({ paar: true, pos: [x, yo1 + 22.5, zm], dir: [d, 0, 0], door: 45, ontvang: 300, inslag: 55, type: 'konstruktionsskruv5', label: 'trimmer–raveelbalk' });
  for (const [i, r] of rijen.entries()) {
    const stukken = i >= i0 && i <= i0 + 2 ? [[-h + P, xo0], [xo1, h - P]] : [[-h + P, h - P]];
    for (const [xa, xc] of stukken) {
      b.blok({ naam: 'Vloerplank', doorsnede: '28x120', rip: r.rip, ripSneden: 1, min: [xa, r.a0, zb], max: [xc, r.a1, zv], opmerking: '2 mm spleet' });
      const ym = (Math.max(r.a0, yF + 45) + Math.min(r.a1, yB - 45)) / 2;   // midden van het stuk boven de balkjes
      for (const x of xs) if (x >= xa - 1 && x + 45 <= xc + 1) b.schroef({ paar: true, pos: [x + 22.5, ym, zv], dir: [0, 0, -1], door: 28, ontvang: 145, inslag: 40, type: 'trallskruv', label: 'vloerplank–balk' });
    }
  }
  b.eind();
  c.luik = { xo0, xo1, yo0, yo1 };
  c.vloerX = xs;
}

/**
 * Luik in de vloer (op de vloer, klampen in de opening, scharnieren op een scharnierlat erachter) en de loopplank:
 * twee planken 28 × 145 met sporten 28 × 45, boven op een draaglat tegen de raveelbalk, onder op een tegel.
 * @param {Hok} c
 */
export function luikEnLoopplank(c) {
  const { b, h, P, zb, zv } = c, { xo0, xo1, yo0, yo1 } = c.luik;
  const A = assen(b);
  b.begin('Luik', 'planken op twee klampen die in de opening vallen, scharnieren achter op een lat');
  deksel(A, { naam: 'Luikplank', maat: '28x120', s: [xo0 - 20, xo1 + 20], planken: verdeelPlanken(yo0 - 20, yo1 + 10, 120, 2, 60), vlak: zv, klampen: [xo0 + 10, xo1 - 55], kv: [yo0 + 5, yo1 - 5], klampNaam: 'Luikklamp', klampMaat: '28x45', plat: true, buiten: true, extra: { opmerking: 'ligt 20 mm over de opening; randen afronden' } });
  b.blok({ naam: 'Scharnierlat luik', doorsnede: '28x70', min: [xo0 - 20, yo1 + 13, zv], max: [xo1 + 20, yo1 + 83, zv + 28], opmerking: 'even hoog als het luik: de scharnieren liggen vlak' });
  for (const x of [xo0 - 10, xo1 + 10]) b.schroef({ pos: [x, yo1 + 48, zv + 28], dir: [0, 0, -1], door: 28, ontvang: 28 + 145, inslag: 50, type: 'konstruktionsskruv5', label: 'scharnierlat–vloer (in het balkje)' });
  for (const x of [xo0 + 50, xo1 - 50]) scharnier(b, { soort: 'gangjarn75', pos: [x, yo1 + 11.5, zv + 28], n: [0, 0, 1], as: [0, 1, 0], draaias: [1, 0, 0], groep: 'luik', toelichting: 'luik in de vloer (opent naar boven)' });
  greepgat(A, { pos: [(xo0 + xo1) / 2, yo0 + 40, zv + 28], L: 28, dubbel: false });
  b.eind();

  // loopplank: onderkant rust op de voorste bovenrand C van de draaglat, helling ≥ 30°, voet binnen de ren
  const tp = 28, sTop = 30;
  let a = (30 * Math.PI) / 180;
  const zl0 = (q) => zb - 35 - sTop * Math.sin(q) - tp * Math.cos(q);         // bovenste punt 35 mm onder de vloerbalken
  const yC = yo1 - 45, ruimte = yC - (-h + P + 80);
  for (let k = 0; k < 3; k++) a = Math.max((30 * Math.PI) / 180, Math.atan(zl0(a) / ruimte));
  const zl = zl0(a), ca = Math.cos(a), sa = Math.sin(a), nn = [0, -sa, ca], as = [0, ca, sa];
  if (a > (45 * Math.PI) / 180) b.melding('let op', 'De loopplank wordt steiler dan 45°: kies een lagere vloer of een groter hok.');
  const Q = (s, x, hh = 0) => [x, yC + s * ca + hh * nn[1], zl + s * sa + hh * nn[2]];
  const sBot = -zl / sa, xa = xo0 + 5, xc = xo1 - 5, xm = (xa + xc) / 2;
  b.begin('Loopplank', 'twee planken met sporten, boven op een draaglat tegen de raveelbalk');
  b.blok({ naam: 'Draaglat loopplank', doorsnede: '45x45', min: [xa, yC, zl - 45], max: [xc, yo1, zl], opmerking: 'tegen de raveelbalk' });
  for (const x of [xa + 40, xm, xc - 40]) b.schroef({ pos: [x, yC, zl - 22.5], dir: [0, 1, 0], door: 45, ontvang: 45, inslag: 40, type: 'konstruktionsskruv5', label: 'draaglat–raveelbalk' });
  for (const [x0, x1] of [[xa, xm], [xm, xc]]) {
    b.deel({ naam: 'Loopplank', doorsnede: '28x145', rip: x1 - x0 < 144.99 ? x1 - x0 : undefined, ripSneden: 1, poly: [Q(sBot, x0), Q(sTop, x0), Q(sTop, x1), Q(sBot, x1)], n: nn, as, lengte: sTop - sBot, opmerking: 'onderkant op een tegel' });
    b.schroef({ paar: true, pos: Q(0, (x0 + x1) / 2, tp), dir: [0, sa, -ca], door: tp, ontvang: 45, inslag: 35, type: 'konstruktionsskruv5', label: 'loopplank–draaglat' });
  }
  for (let s = sBot + 120; s < sTop - 60; s += 150) {
    b.deel({ naam: 'Sport loopplank', doorsnede: '28x45', poly: [Q(s, xa, tp), Q(s + 45, xa, tp), Q(s + 45, xc, tp), Q(s, xc, tp)], n: nn, as: [1, 0, 0], lengte: xc - xa });
    for (const x of [(xa + xm) / 2, (xm + xc) / 2]) b.schroef({ pos: Q(s + 22.5, x, 2 * tp), dir: [0, sa, -ca], door: tp, ontvang: tp, inslag: 20, type: 'trallskruv', label: 'sport–loopplank' });
  }
  b.eind();
}

/**
 * Ren onder het hok: grondregels 45 × 95 op hun kant tegen de palen, volièregaas 13 × 13 aan de buitenkant van
 * grondregels en vloerbalken, een gaasdeur (raamwerkdeur 45 × 70) tussen twee renstijlen voor, en een strook gaas van
 * 400 mm plat op de grond rondom tegen graven.
 * @param {Hok} c
 */
export function ren(c) {
  const { b, h, P, zb } = c;
  const yF = -h + P, yB = h - P, zr = zb - 145, hr = 95;
  b.begin('Ren', 'grondregels, renstijlen en volièregaas onder het hok');
  for (const [y0, sy] of /** @type {[number, number][]} */ ([[yF, -1], [yB - 45, 1]])) {
    b.blok({ naam: 'Grondregel', doorsnede: '45x95', min: [-h, y0, 0], max: [h, y0 + 45, hr], opmerking: 'op zijn kant, tegen de binnenkant van de palen' });
    for (const k of c.hoeken.filter((q) => q.sy === sy)) b.bout({ pos: [k.cx, sy * h, hr / 2], dir: [0, -sy, 0], klem: P + 45, d: 10, label: 'paal–grondregel' });
  }
  for (const x0 of [-h + P, h - P - 45]) {
    b.blok({ naam: 'Grondregel zijkant', doorsnede: '45x95', min: [x0, yF + 45, 0], max: [x0 + 45, yB - 45, hr], opmerking: 'tussen de grondregels voor en achter' });
    for (const [y, d] of [[yF, 1], [yB, -1]]) b.schroef({ paar: true, pos: [x0 + 22.5, y, hr / 2], dir: [0, d, 0], door: 45, ontvang: 2 * h, inslag: 55, type: 'konstruktionsskruv5', label: 'grondregel–grondregel' });
  }
  const xd0 = -300, xd1 = 300;
  for (const x0 of [xd0 - 70, xd1]) {
    b.blok({ naam: 'Renstijl', doorsnede: '45x70', min: [x0, yF, hr], max: [x0 + 70, yF + 45, zr], opmerking: 'tussen grondregel en vloerbalk' });
    b.schroef({ pos: [x0 + 35, yF + 22.5, 0], dir: [0, 0, 1], door: hr, ontvang: zr - hr, inslag: 60, type: 'konstruktionsskruv6', label: 'grondregel–renstijl (van onderaf)' });
    b.schroef({ pos: [x0 + 35, yF + 22.5, zb], dir: [0, 0, -1], door: 145, ontvang: zr - hr, inslag: 50, type: 'konstruktionsskruv6', label: 'vloerbalk–renstijl (van boven, vóór de vloer)' });
  }
  b.eind();
  // gaasdeur: opdekdeur aan de buitenkant, 40 mm over de renstijlen; aanslag = de renstijl zelf
  const A = assen(b), zd0 = hr + 5, zd1 = zr - 5, u0 = xd0 - 40, u1 = xd1 + 40, yd = yF - 45;
  b.begin('Gaasdeur', 'raamwerk 45 × 70 met schoren, volièregaas aan de buitenkant, 40 mm over de renstijlen');
  const { regels } = raamwerkdeur(A, { u0, u1, z0: zd0, z1: zd1, v: yd, maat: '45x70' });
  for (const [r0, r1] of regels) b.beslag({ id: 'tgangjarn', pos: [u0 + 150, yd, (r0 + r1) / 2], n: [0, -1, 0], as: [1, 0, 0], draaias: [0, 0, 1], pen: [u0, yd, (r0 + r1) / 2], maat: [300, 40, 3], label: 'T-scharnier', toelichting: 'gaasdeur: kort blad om de hoek op de renstijl' });
  b.beslag({ id: 'overfallshake', pos: [u1 - 20, yd, (zd0 + zd1) / 2], n: [0, -1, 0], as: [1, 0, 0], maat: [120, 40, 4], label: 'overval', toelichting: 'gaasdeur dicht (met een karabijnhaak: vossen en wasberen openen een losse grendel)' });
  gaas(b, 'Gaas gaasdeur', [[u0, yd - 1, zd0], [u1, yd - 1, zd0], [u1, yd - 1, zd1], [u0, yd - 1, zd1]]);
  b.eind();
  // gaas rondom (buitenkant van grondregels en vloerbalken) en de graafrand
  const vl = [[-h + P, xd0 - 70], [xd1 + 70, h - P]];
  for (const [x0, x1] of vl) gaas(b, 'Gaas ren', [[x0, yF - 1, 0], [x1, yF - 1, 0], [x1, yF - 1, zb], [x0, yF - 1, zb]]);
  gaas(b, 'Gaas ren', [[-h + P, yB, 0], [h - P, yB, 0], [h - P, yB, zb], [-h + P, yB, zb]]);
  for (const x of [-h + P - 1, h - P]) gaas(b, 'Gaas ren', [[x, yF, 0], [x, yB, 0], [x, yB, zb], [x, yF, zb]]);
  const R = h + 400;
  gaas(b, 'Graafrand (gaas plat op de grond)', [[-R, -R, -2], [R, -R, -2], [R, R, -2], [-R, R, -2]]);
  const m2 = (4 * (2 * h - 2 * P) * zb + (xd1 - xd0 + 80) * (zd1 - zd0) + 4 * (2 * h + 400) * 400) / 1e6;
  b.artikel('kippengaas', Math.ceil(m2 * 1.1 * 10) / 10, 'ren, gaasdeur en graafrand (10 % overlap)');
  b.artikel('gaasnietjes', 2, 'gaas om de 100 mm op het hout nieten');
}

/** Gaas als bekleding (alleen in 3D en op de tekening; het materiaal komt via b.artikel). @param {any} b @param {string} naam @param {number[][]} poly */
export function gaas(b, naam, poly) {
  const e1 = poly[1].map((v, i) => v - poly[0][i]), e2 = poly[2].map((v, i) => v - poly[1][i]);
  const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], l = Math.hypot(...n);
  const le = Math.hypot(...e1);
  b.bekleding({ naam, poly, n: n.map((v) => v / l), as: e1.map((v) => v / le), t: 1, kleur: '#8c9196', kg: 0.5, doorzicht: 0.6 });
}
