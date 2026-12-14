// Kippenhok hooiberg – nachthok: wanden van liggende planken aan de binnenkant van de palen (voor- en achterwand over
// de palen, zijwanden ertussen op hoekklossen), een strook gaas boven in voor- en achterwand als ventilatie, de deur
// achter om schoon te maken en eieren te rapen, legnesten tegen de rechterwand en zitstokken op dragers.
import { verdeelPlanken } from '../../bouwstenen/verdeel.js';
import { assen } from '../../bouwstenen/basis.js';
import { kaderdeur } from '../../bouwstenen/deur.js';
import { knip } from '../../kern/geo.js';
import { gaas } from './onderbouw.js';

/** @typedef {import('./index.js').Hok} Hok */

const DEUR = 500, OPDEK = 30, NEST = 300, NEST_DIEP = 300, NEST_VOOR = 300, NEST_HELLING = 40;

/**
 * Wanden: planken 28 × 120 met 2 mm spleet. Voor- en achterwand liggen tegen de binnenkant van de palen en lopen tot de
 * buitenkant van de palen; de zijwanden liggen ertussen tegen de palen en zijn in de hoeken op een hoekklos 45 × 45
 * geschroefd (van binnenuit). Voor en achter blijft bovenin een strook van 100 mm voor gaas (ventilatie boven de
 * zitstokken, zonder tocht op de kippen).
 * @param {Hok} c
 */
export function wanden(c) {
  const { b, h, P, tw, zv, He, vent } = c;
  const yF = -h + P, yB = h - P, xw = h - P;                            // binnenkant palen
  // deur achter: zo ver naar links dat de legnesten (rechts achter) er vrij van blijven
  const xd1 = Math.min(DEUR / 2, xw - tw - NEST_DIEP - 125), xd0 = xd1 - DEUR;
  c.deur = { xd0, xd1 };
  const rijenVA = verdeelPlanken(zv, He - vent, 120, 2, 60), rijenZ = verdeelPlanken(zv, He, 120, 2, 60);
  const klossen = [];
  b.begin('Wanden', 'liggende planken van binnenuit op de palen en de hoekklossen');
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    const x0 = sx < 0 ? -xw + tw : xw - tw - 45, y0 = sy < 0 ? yF + tw : yB - tw - 45;
    klossen.push({ sx, sy, x0, y0 });
    b.blok({ naam: 'Hoekklos', doorsnede: '45x45', min: [x0, y0, zv], max: [x0 + 45, y0 + 45, He], opmerking: 'in de hoek: de zijwand wordt er van binnenuit op geschroefd' });
  }
  for (const sy of [-1, 1]) {
    const yw = sy < 0 ? yF : yB - tw, yBin = sy < 0 ? yF + tw : yB - tw;
    const stukken = sy < 0 ? [[-h, h]] : [[-h, xd0], [xd1, h]];
    for (const r of rijenVA) for (const [xa, xc] of stukken) {
      const zm = (r.a0 + r.a1) / 2;
      b.blok({ naam: sy < 0 ? 'Wandplank voor' : 'Wandplank achter', doorsnede: '28x120', rip: r.rip, ripSneden: 1, min: [xa, yw, r.a0], max: [xc, yw + tw, r.a1], opmerking: 'tot de buitenkant van de palen' });
      for (const k of c.hoeken.filter((q) => q.sy === sy && q.cx > xa && q.cx < xc)) b.schroef({ paar: true, pos: [k.cx, yBin, zm], dir: [0, sy, 0], door: tw, ontvang: P, inslag: 40, type: 'konstruktionsskruv5', label: 'wandplank–paal (van binnenuit)' });
      for (const k of klossen.filter((q) => q.sy === sy && q.x0 > xa && q.x0 + 45 < xc)) b.schroef({ pos: [k.x0 + 22.5, sy < 0 ? k.y0 + 45 : k.y0, zm], dir: [0, sy, 0], door: 45, ontvang: tw, inslag: 20, type: 'konstruktionsskruv5', label: 'hoekklos–wandplank (van binnenuit)' });
    }
  }
  for (const sx of [-1, 1]) {
    const xp0 = sx < 0 ? -xw : xw - tw;
    for (const r of rijenZ) {
      const zm = (r.a0 + r.a1) / 2;
      b.blok({ naam: 'Wandplank zijkant', doorsnede: '28x120', rip: r.rip, ripSneden: 1, min: [xp0, yF + tw, r.a0], max: [xp0 + tw, yB - tw, r.a1], opmerking: 'tussen voor- en achterwand' });
      for (const k of klossen.filter((q) => q.sx === sx)) b.schroef({ paar: true, pos: [sx < 0 ? k.x0 + 45 : k.x0, k.y0 + 22.5, zm], dir: [sx, 0, 0], door: 45, ontvang: tw, inslag: 20, type: 'konstruktionsskruv5', label: 'hoekklos–wandplank (van binnenuit)' });
    }
  }
  // deurstijlen naast de deur, achter de wandplanken (daar komen de scharnieren en de overval in)
  for (const x0 of [xd0 - 45, xd1]) {
    b.blok({ naam: 'Deurstijl wand', doorsnede: '45x70', min: [x0, yB - tw - 70, zv], max: [x0 + 45, yB - tw, He], opmerking: 'de wandplanken en de scharnieren zitten erop' });
    for (const r of rijenVA) b.schroef({ pos: [x0 + 22.5, yB - tw - 70, (r.a0 + r.a1) / 2], dir: [0, 1, 0], door: 70, ontvang: tw, inslag: 20, type: 'konstruktionsskruv5', label: 'deurstijl–wandplank (van binnenuit)' });
  }
  b.eind();
  // ventilatiegaas boven in voor- en achterwand (buitenkant), achter boven de deur door
  const zg = He - vent;
  gaas(b, 'Ventilatiegaas', [[-xw, yF - 1, zg], [xw, yF - 1, zg], [xw, yF - 1, He], [-xw, yF - 1, He]]);
  gaas(b, 'Ventilatiegaas', [[-xw, yB, zg], [xw, yB, zg], [xw, yB, He], [-xw, yB, He]]);
  b.artikel('kippengaas', Math.ceil((4 * xw * vent) / 1e5) / 10, 'ventilatiestrook boven in voor- en achterwand');
}

/**
 * Deur achter (Z-deur met kader binnen, planken 22 × 95 staand): om schoon te maken en eieren te rapen. Scharnieren
 * links op de wandplanken met de deurstijl erachter, rechts een overval met hangslotoog.
 * @param {Hok} c
 */
export function achterdeur(c) {
  const { b, h, P, zv, He } = c, { xd0, xd1 } = c.deur, yB = h - P;
  const A = assen(b, { o: [0, yB, 0], u: [1, 0, 0], v: [0, -1, 0] });
  const z0 = zv + 10, z1 = He - c.vent - 10, u0 = xd0 - OPDEK, u1 = xd1 + OPDEK;
  b.begin('Deur', 'opdekdeur met kader aan de binnenkant (in de opening), T-scharnieren links, overval rechts');
  const planken = verdeelPlanken(u0, u1, 95, 2, 40).map((r) => /** @type {[number, number]} */ ([r.a0, r.a1]));
  kaderdeur(A, { u0, u1, z0, z1, v: 0, maat: '22x95', planken, kader: 'binnen', kaderU: [xd0 + 3, xd1 - 3], kaderZ: [z0 + 10, z1 - 10], scharnierLinks: true, scharnierToelichting: 'op de regels; kort blad op de wandplank met de deurstijl erachter' });
  b.beslag({ id: 'overfallshake', pos: [u1 - 20, yB + 22, (z0 + z1) / 2], n: [0, 1, 0], as: [1, 0, 0], maat: [120, 40, 4], label: 'overval', toelichting: 'met hangslot of karabijnhaak (marter, vos)' });
  b.eind();
}

/**
 * Legnesten tegen de rechterwand, achterin (bereikbaar door de deur): schotten van liggende planken 22 × 120 met een
 * schuine bovenkant (40°, zodat er geen kip op gaat zitten), een voorplank 22 × 95 die het nestmateriaal tegenhoudt
 * en een schuin dakje van planken. Binnenmaat per nest 300 × 300.
 * @param {Hok} c
 */
export function legnesten(c) {
  const { b, p, h, P, tw, zv } = c;
  const xw = h - P, xn1 = xw - tw, xn0 = xn1 - NEST_DIEP, ts = 22;
  const yTop = xw - tw - 45, yMin = -xw + tw + 45 + 5;
  const ruimte = Math.floor((yTop - yMin - ts) / (NEST + ts));
  let n = p.legnesten;
  if (n > ruimte) { b.aangepast(`Er passen ${ruimte} legnesten tegen de zijwand: ${ruimte} gebruikt.`); n = ruimte; }
  c.nNest = n;
  const tan = Math.tan((NEST_HELLING * Math.PI) / 180), zf = zv + NEST_VOOR;
  const dakZ = (x) => zf + (x - xn0) * tan;                             // onderkant dakje
  const zMax = dakZ(xn1);
  b.begin('Legnesten', `${n} nesten van 300 × 300, schuin dakje, voorplank`);
  const ySchot = Array.from({ length: n + 1 }, (_, k) => yTop - k * (NEST + ts));      // achterkant (+y) van schot k
  const rijen = verdeelPlanken(zv, zMax, 120, 0, 40);
  for (const y1 of ySchot) {
    for (const r of rijen) {
      const poly = knip([[xn0, r.a0], [xn1, r.a0], [xn1, r.a1], [xn0, r.a1]], [-tan, 1], zf - xn0 * tan);
      if (poly.length < 3) continue;
      const zs = poly.map((q) => q[1]), hoog = Math.max(...zs) - r.a0;
      if (hoog < 15) continue;
      b.deel({ naam: 'Schot legnest', doorsnede: '22x120', rip: hoog < 119.99 ? hoog : undefined, ripSneden: 1, poly: poly.map(([x, z]) => [x, y1 - ts, z]), n: [0, 1, 0], as: [1, 0, 0], lengte: NEST_DIEP, opmerking: poly.length > 4 || Math.max(...zs) > r.a1 - 0.5 ? undefined : 'bovenkant schuin 40°' });
      const zm = r.a0 + Math.min(hoog, 120) / 2;
      b.schroef({ paar: true, pos: [xw, y1 - ts / 2, zm], dir: [-1, 0, 0], door: tw, ontvang: NEST_DIEP, inslag: 40, type: 'konstruktionsskruv5', label: 'zijwand–schot (van buiten)' });
    }
  }
  const yBot = ySchot[n] - ts;
  b.blok({ naam: 'Voorplank legnest', doorsnede: '22x95', min: [xn0 - ts, yBot, zv], max: [xn0, yTop, zv + 95], opmerking: 'houdt het nestmateriaal tegen; bovenkant afronden' });
  for (const y1 of ySchot) b.schroef({ pos: [xn0 - ts, y1 - ts / 2, zv + 47], dir: [1, 0, 0], door: ts, ontvang: NEST_DIEP, inslag: 35, type: 'trallskruv', label: 'voorplank–schot' });
  // dakje: planken langs y op de schuine bovenkant van de schotten, 50 mm overstek voor
  const a = Math.atan(tan), ca = Math.cos(a), sa = Math.sin(a), nn = [-sa, 0, ca];
  const xs = xn0 - ts - 30, L = (xn1 - xs) / ca;
  const R = (s, y, hh = 0) => [xs + s * ca + hh * nn[0], y, dakZ(xs) + s * sa + hh * nn[2]];
  for (const r of verdeelPlanken(0, L, 120, 2, 40)) {
    b.deel({ naam: 'Dakje legnest', doorsnede: '22x120', rip: r.rip, ripSneden: 1, poly: [R(r.a0, yBot), R(r.a0, yTop), R(r.a1, yTop), R(r.a1, yBot)], n: nn, as: [0, 1, 0], lengte: yTop - yBot, opmerking: 'schuin 40°: geen zitplaats' });
    // over de schotten: van xn0 tot xn1 (langs de helling); twee schroeven per kruising als het past
    const o0 = Math.max(r.a0, (xn0 - xs) / ca) + 6, o1 = Math.min(r.a1, (xn1 - xs) / ca) - 6;
    const ss = o1 - o0 >= 30 ? [o0 + (o1 - o0) / 4, o1 - (o1 - o0) / 4] : o1 > o0 ? [(o0 + o1) / 2] : [];
    for (const sm of ss) for (const y1 of ySchot) b.schroef({ pos: R(sm, y1 - ts / 2, ts), dir: [sa, 0, -ca], door: ts, ontvang: 120, inslag: 30, type: 'trallskruv', label: 'dakje–schot' });
  }
  b.eind();
  c.nest = { xn0, xn1, yBot, yTop, zMax };
}

/**
 * Twee zitstokken 45 × 45 (afgerond, uitneembaar om schoon te maken), 300 mm uit elkaar, hoger dan de legnesten, op
 * dragers 28 × 70 tegen de zijwanden.
 * @param {Hok} c
 */
export function zitstokken(c) {
  const { b, h, P, tw, zv } = c;
  const xw = h - P - tw, zp = Math.max(zv + 660, c.nest.zMax + 22 / Math.cos((NEST_HELLING * Math.PI) / 180) + 80);
  const ys = [-h + P + tw + 250, -h + P + tw + 550];
  b.begin('Zitstokken', 'twee zitstokken op dragers tegen de zijwanden');
  for (const sx of [-1, 1]) {
    const x0 = sx < 0 ? -xw : xw - tw;
    b.blok({ naam: 'Drager zitstok', doorsnede: '28x70', min: [x0, ys[0] - 80, zp - 70], max: [x0 + tw, ys[1] + 125, zp], opmerking: 'tegen de zijwand' });
    for (const y of [ys[0] - 40, (ys[0] + ys[1]) / 2 + 22, ys[1] + 85]) b.schroef({ pos: [sx * (h - P), y, zp - 35], dir: [-sx, 0, 0], door: tw, ontvang: tw, inslag: 22, type: 'trallskruv', label: 'zijwand–drager (van buiten)' });
  }
  for (const y of ys) b.blok({ naam: 'Zitstok', doorsnede: '45x45', min: [-xw + 2, y, zp], max: [xw - 2, y + 45, zp + 45], los: 'ligt op de dragers, uitneembaar om schoon te maken', opmerking: 'randen afronden (r 10)' });
  b.eind();
  c.zitstokL = 2 * xw - 4;
}
