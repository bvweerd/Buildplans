// Bouwstenen – basis: lokaal assenstelsel, vastzetten van planken op wat erachter zit,
// en panelen van planken. De guards uit CLAUDE.md zitten hierin ingebouwd:
//  - planken vullen een vlak exact (volle planken, rest gerept; of allemaal gelijk);
//  - elke plank zit vast op elk onderdeel erachter, met 2 schroeven per kruising waar dat kan;
//  - standaard van binnenuit geschroefd (door het hoekbalkje/de regel/paal heen), dus geen
//    schroefkoppen in het zichtvlak;
//  - schroeflengte zo dat de punt ≥ 6 mm onder het zichtvlak blijft.
import { binnen, norm, knip } from '../kern/geo.js';
import { parseMaat } from '../kern/catalogus.js';
import { verdeelPlanken } from './verdeel.js';
import { schroefType } from './parameters.js';

const dot = (a, c) => a[0] * c[0] + a[1] * c[1] + a[2] * c[2];

/**
 * Lokaal assenstelsel: u en v horizontaal (as-parallel), z omhoog.
 *   const A = assen(b, { o: [x, y, z], u: [1, 0, 0], v: [0, 1, 0] });
 *   A.blok('Regel', '45x70', [u0, v0, z0], [u1, v1, z1]);
 */
export function assen(b, { o = [0, 0, 0], u = [1, 0, 0], v = [0, 1, 0], w = null } = {}) {
  const Z = w ?? [0, 0, 1];                                // w: derde as (standaard omhoog; schuin voor een rugvlak)
  const p = (a, c, z) => [0, 1, 2].map((i) => o[i] + a * u[i] + c * v[i] + z * Z[i]);
  const d = (a, c, z) => [0, 1, 2].map((i) => a * u[i] + c * v[i] + z * Z[i]);
  const rel = (q) => [q[0] - o[0], q[1] - o[1], q[2] - o[2]];
  const A = {
    b, p, d,
    uOf: (q) => dot(rel(q), u), vOf: (q) => dot(rel(q), v), zOf: (q) => (w ? dot(rel(q), Z) : q[2] - o[2]),
    blok(naam, maat, a, c, extra = {}) {
      const P1 = p(...a), P2 = p(...c);
      return b.blok({ naam, doorsnede: maat, min: P1.map((x, i) => Math.min(x, P2[i])), max: P1.map((x, i) => Math.max(x, P2[i])), ...extra });
    },
    deel(naam, maat, poly, n, as, extra = {}) {
      return b.deel({ naam, doorsnede: maat, poly: poly.map((q) => p(...q)), n: d(...n), as: norm(d(...as)), ...extra });
    },
    schroef(pos, dir, o2) { return b.schroef({ pos: p(...pos), dir: norm(d(...dir)), ...o2 }); },
    gat(pos, dir, o2) { return b.gat({ pos: p(...pos), dir: norm(d(...dir)), ...o2 }); },
    /** omvang [min, max] van een onderdeel langs een lokale as ('u' | 'v' | 'z') */
    omvang(deel, as) { const f = A[as + 'Of']; const xs = [...deel.onder, ...deel.boven].map(f); return [Math.min(...xs), Math.max(...xs)]; },
    /** nieuw assenstelsel binnen dit (verschoven en/of met andere u/v-richting) */
    sub({ o: o2 = [0, 0, 0], u: u2 = [1, 0, 0], v: v2 = [0, 1, 0] } = {}) { return assen(b, { o: p(...o2), u: d(...u2), v: d(...v2) }); },
  };
  return A;
}

/**
 * Schuin vlak met de nok langs x (dakvlak, deksel op een schuin dak): Q(s, x, h) is het punt op afstand s langs de
 * helling d (in het yz-vlak, vanaf o), op x langs de nok en h langs de normaal n (bv. de dikte van het beschot).
 *   const Q = schuinVlak(P0, [0, cos, sin], [0, -sin, cos]);
 *   b.deel({ poly: [Q(s0, x0), Q(s0, x1), Q(s1, x1), Q(s1, x0)], n, … });
 */
export function schuinVlak(o, d, n = [0, 0, 0]) {
  return (s, x, h = 0) => [x, o[1] + s * d[1] + h * n[1], o[2] + s * d[2] + h * n[2]];
}

/**
 * Hoekbalkje, gangbare maten rond 30 mm: buiten geïmpregneerde läkt 28 × 45 liggend (28 hoog, 45 tegen de regel),
 * binnen geschaafd grenen 21 × 33 rechtop (33 hoog, 21 tegen de regel). h = hoogte (de schroef van onderaf gaat
 * daardoor), b = maat dwars op de regel.
 */
export const HOEKBALKJE = {
  buiten: { maat: '28x45', h: 28, b: 45, groepen: ['tryckimpregnerat', 'lakt'] },
  binnen: { maat: '21x33', h: 33, b: 21, groepen: ['planhyvlat'] },
};

/**
 * Hoekbalkje (liggend) tegen een regel of wand, bovenkant gelijk met de bovenkant ervan: een plank erop wordt van
 * onderaf met een korte schroef door het balkje vastgezet – nooit een lange schroef dwars door een hoge regel
 * (hoekbalkje-les). Gelijmd en om de ≤ 250 mm opzij in de regel geschroefd. Werkt in elk assenstelsel (ook schuin).
 *   A: assen (u langs de regel, v dwars, z omhoog); u0/u1: lengte; v: vlak van de regelzijde; kant: ±1 (het balkje
 *   ligt aan die kant van het vlak); z: bovenkant; buiten: läkt 28 × 45, anders grenen 21 × 33;
 *   ontvang: hoeveel hout de regel achter het vlak heeft (voor de schroeflengte)
 * Geeft { deel, h, b, onder(u, {ontvang, label, dv}) }: onder() zet een schroef van onderaf door het balkje in de plank
 * (dv: verschuiving dwars vanaf het hart van het balkje).
 */
export function hoekbalkje(A, { naam = 'Hoekbalkje', u0, u1, v, kant = 1, z, buiten = true, ontvang = 45, label = 'hoekbalkje–regel (+ lijm)', opmerking = 'tegen de regel, bovenkant gelijk; lijmen en schroeven' }) {
  const m = buiten ? HOEKBALKJE.buiten : HOEKBALKJE.binnen, { h, b: bb } = m;
  const va = kant > 0 ? v : v - bb;
  // geëxtrudeerd over de dikte van de lat: liggend (h is de dikte) vanaf de onderkant omhoog, rechtop (b is de dikte)
  // vanaf het zijvlak tegen de regel
  const poly = h <= bb ? [[u0, va, z - h], [u1, va, z - h], [u1, va + bb, z - h], [u0, va + bb, z - h]] : [[u0, va, z - h], [u1, va, z - h], [u1, va, z], [u0, va, z]];
  const deel = A.deel(naam, m.maat, poly, h <= bb ? [0, 0, 1] : [0, 1, 0], [1, 0, 0], { groepen: m.groepen, lengte: u1 - u0, opmerking });
  const n = Math.max(2, Math.ceil((u1 - u0 - 40) / 250) + 1), ins = Math.min(30, ontvang - 6);
  for (let i = 0; i < n; i++) {
    const u = u0 + 20 + (i * (u1 - u0 - 40)) / (n - 1);
    A.b.schroef({ pos: A.p(u, v + kant * bb, z - h / 2), dir: A.d(0, -kant, 0), door: bb, ontvang, inslag: ins, type: schroefType(bb + ins, buiten), label });
  }
  A.b.lijmen(1);
  // dv: verschuiving dwars op het balkje vanaf het hart (bv. een smalle plank die maar half over het balkje ligt)
  const onder = (u, { ontvang: tp, label: lb = 'plank–hoekbalkje (van onderaf)', dv = 0 }) => {
    const ins2 = Math.max(9, Math.min(tp - 6, 25));
    A.b.schroef({ pos: A.p(u, v + kant * bb / 2 + dv, z - h), dir: A.d(0, 0, 1), door: h, ontvang: tp, inslag: ins2, type: schroefType(h + ins2, buiten), label: lb });
  };
  return { deel, h, b: bb, onder };
}

/** Onderdeel op een punt (wereldcoördinaten), behalve de genoemde. */
export function onderdeelOp(b, pt, behalve = [], filter = null) {
  return b.delen.find((x) => !behalve.includes(x) && (!filter || filter.test(x.naam)) && binnen(x, pt, -2));
}

/** Aaneengesloten stukken langs s waar hetzelfde onderdeel achter het punt f(s) zit. */
function stukken(b, f, s0, s1, behalve, filter) {
  const uit = []; let cur = null;
  for (let s = s0 + 5; s <= s1 - 5; s += 2) {
    const d = onderdeelOp(b, f(s), behalve, filter);
    if (d && cur && cur.d === d) cur.c = s;
    else { if (cur) uit.push(cur); cur = d ? { d, a: s, c: s } : null; }
  }
  if (cur) uit.push(cur);
  return uit.filter((r) => r.c - r.a >= 8);
}
const posities = (a, c) => { const L = c - a; if (L < 260) return [(a + c) / 2]; const n = Math.max(2, Math.ceil(L / 500) + 1); return Array.from({ length: n }, (_, i) => a + 40 + (i * (L - 80)) / (n - 1)); };

/**
 * Plank vastzetten op alles wat erachter zit. De plank beslaat [r0, r1] dwars en [s0, s1] in de lengte;
 * achter(s, r) geeft het wereldpunt net achter de plank, rOf(wereldpunt) de r-coördinaat.
 * plaats(s, r, onderdeel) zet de schroef. Per onderdeel 2 schroeven binnen de overlap
 * (boven elkaar als het past, anders naast elkaar), lange overlappen om de ± 50 cm.
 */
export function vastzetten(b, { r0, r1, s0, s1, achter, rOf, plaats, behalve = [], filter = null }) {
  const hw = r1 - r0, mid = (r0 + r1) / 2, per = new Map();
  for (const t of [r0 + 10, mid - hw / 4, mid, mid + hw / 4, r1 - 10]) for (const r of stukken(b, (x) => achter(x, t), s0, s1, behalve, filter)) {
    const e = per.get(r.d) ?? { a: r.a, c: r.c }; e.a = Math.min(e.a, r.a); e.c = Math.max(e.c, r.c); per.set(r.d, e);
  }
  let n = 0;
  for (const [d, r] of per) {
    const ts = [...d.onder, ...d.boven].map(rOf);
    const lo = Math.max(r0, Math.min(...ts)) + 8, hi = Math.min(r1, Math.max(...ts)) - 8;
    if (hi < lo) continue;
    const rijen = hw < 70 ? [(lo + hi) / 2] : hi - lo >= 30 ? [lo + 4, hi - 4] : [(lo + hi) / 2];
    for (const sm of posities(r.a, r.c)) {
      const ss = rijen.length === 1 && hw >= 70 && r.c - r.a >= 40 ? [sm - 12, sm + 12].map((x) => Math.min(Math.max(x, r.a + 8), r.c - 8)) : [sm];
      for (const t of rijen) for (const x of ss) if (binnen(d, achter(x, t), -3)) { plaats(x, t, d); n++; }
    }
  }
  return n;
}

/** Schroeftype bij een totale lengte (houtschroef binnen, terras-/constructieschroef langer). */
export { schroefType };   // staat in parameters.js

/** Verdeling van planken over [a0, a1]: 'vol' = volle planken + laatste gerept, 'gelijk' = allemaal even breed. */
export function verdeling(a0, a1, w, gap, soort = 'vol') {
  if (soort === 'vol') return verdeelPlanken(a0, a1, w, gap, 60);
  let n = Math.max(1, Math.ceil((a1 - a0 + gap) / (w + gap) - 1e-9));
  let bw = (a1 - a0 - (n - 1) * gap) / n;
  if (bw > w + 1e-6) { n++; bw = (a1 - a0 - (n - 1) * gap) / n; }
  return Array.from({ length: n }, (_, i) => ({ a0: a0 + i * (bw + gap), a1: a0 + i * (bw + gap) + bw, rip: bw < w - 0.01 ? bw : undefined }));
}

/**
 * Paneel van planken in het vlak v = vlak; de planken liggen aan de kant `kant` (+1/−1) van dat vlak,
 * de ondergrond (regels, hoekbalkjes, palen) aan de andere kant.
 *   richting 'liggend': planken lang langs u (s = u), gestapeld langs z (r = z)
 *   richting 'staand' : planken lang langs z (s = z), naast elkaar langs u (r = u)
 * bevestiging 'binnen' (standaard): van achteren door de ondergrond in de plank; 'buiten': door de plank.
 */
export function paneel(A, { naam, maat, s: [s0, s1], r: [r0, r1], vlak, kant = 1, richting = 'liggend', verdeling: soort = 'vol', spleet = 3, bevestiging = 'binnen', label = undefined, filter = null, extra = {}, buiten = false, zicht = undefined }) {
  if (zicht !== undefined) extra = { ...extra, zicht };
  const { t, w } = parseMaat(maat);
  const [va, vc] = kant > 0 ? [vlak, vlak + t] : [vlak - t, vlak];
  const pl = verdeling(r0, r1, w, spleet, soort).map((q) => ({
    q,
    d: richting === 'liggend'
      ? A.blok(naam, maat, [s0, va, q.a0], [s1, vc, q.a1], { rip: q.rip, ripSneden: q.rip ? 1 : 0, ...extra })
      : A.blok(naam, maat, [q.a0, va, s0], [q.a1, vc, s1], { rip: q.rip, ripSneden: q.rip ? 1 : 0, ...extra }),
  }));
  const alle = pl.map((x) => x.d);
  if (!bevestiging) return alle;
  const vAchter = vlak - kant * 6;
  const pt = (s, r) => (richting === 'liggend' ? A.p(s, vAchter, r) : A.p(r, vAchter, s));
  const rOf = richting === 'liggend' ? A.zOf : A.uOf;
  for (const { q } of pl) vastzetten(A.b, {
    r0: q.a0, r1: q.a1, s0, s1, achter: pt, rOf, behalve: alle, filter,
    plaats: (s, r, d) => {
      const loc = (vv) => (richting === 'liggend' ? [s, vv, r] : [r, vv, s]);
      if (bevestiging === 'binnen') {
        const [a, c] = A.omvang(d, 'v'), ver = kant > 0 ? a : c, door = Math.abs(vlak - ver), ins = Math.max(9, t - 6);
        if (door + ins > 160) return;
        A.schroef(loc(ver), [0, kant, 0], { door, ontvang: t, inslag: ins, type: schroefType(door + ins, buiten), label: `${label ?? naam.toLowerCase()} (van binnenuit)` });
      } else if (bevestiging === 'achter') {
        // van de buitenkant door de plank in de steun (achterwand tegen de muur): korte schroef, punt binnen de steun
        const [a, c] = A.omvang(d, 'v'), diep = Math.abs((kant > 0 ? a : c) - vlak), ins = Math.max(9, Math.min(30, diep - 5));
        A.schroef(loc(vlak + kant * t), [0, -kant, 0], { door: t, ontvang: diep, inslag: ins, type: schroefType(t + ins, buiten), label: `${label ?? naam.toLowerCase()} (van achteren)` });
      } else {
        A.schroef(loc(vlak + kant * t), [0, -kant, 0], { door: t, ontvang: 45, inslag: 30, type: schroefType(t + 30, buiten), label: label ?? naam.toLowerCase() });
      }
    },
  });
  return alle;
}

/**
 * Horizontale laag planken (bodem, legplank, bovenblad, zitting) in het vlak z = vlak; planken lang
 * langs u, naast elkaar langs v; kant +1 = de planken liggen bovenop het vlak.
 * bevestiging 'binnen': van onderaf door de ondergrond (regel, lat, balkje) omhoog in de plank.
 */
export function laag(A, { naam, maat, s: [s0, s1], r: [r0, r1], vlak, kant = 1, verdeling: soort = 'vol', spleet = 3, bevestiging = 'binnen', label, filter = null, extra = {}, verlijmd = false, buiten = false, zicht = undefined }) {
  if (zicht !== undefined) extra = { ...extra, zicht };
  const { t, w } = parseMaat(maat);
  const [za, zc] = kant > 0 ? [vlak, vlak + t] : [vlak - t, vlak];
  const pl = verdeling(r0, r1, w, verlijmd ? 0 : spleet, soort).map((q) => {
    const d = A.blok(naam, maat, [s0, q.a0, za], [s1, q.a1, zc], { rip: q.rip, ripSneden: q.rip ? 1 : 0, ...extra });
    if (verlijmd) d.verlijmd = true;
    return { q, d };
  });
  const alle = pl.map((x) => x.d);
  if (bevestiging) for (const { q } of pl) vastzetten(A.b, {
    r0: q.a0, r1: q.a1, s0, s1, achter: (s, r) => A.p(s, r, vlak - kant * 6), rOf: A.vOf, behalve: alle, filter,
    plaats: (s, r, d) => {
      if (bevestiging === 'binnen') {
        const [a, c] = A.omvang(d, 'z'), ver = kant > 0 ? a : c, door = Math.abs(vlak - ver), ins = Math.max(9, t - 6);
        if (door + ins > 160) return;                   // ondergrond te hoog (bv. een paal tot de vloer): daar niet
        A.schroef([s, r, ver], [0, 0, kant], { door, ontvang: t, inslag: ins, type: schroefType(door + ins, buiten), label: `${label ?? naam.toLowerCase()} (van onderaf)` });
      } else A.schroef([s, r, vlak + kant * t], [0, 0, -kant], { door: t, ontvang: 45, inslag: 30, type: schroefType(t + 30, buiten), label: label ?? naam.toLowerCase() });
    },
  });
  return { planken: alle, verdeling: pl.map((x) => x.q) };
}

/** Pocket-hole schroeven aan het eind van een regel, in het naastliggende onderdeel (onzichtbaar aan de binnenkant). */
export function pocket(A, { pos, dir, n = 2, dz = 20, label, door = 12, ontvangDikte = 45 }) {
  const inslag = Math.max(10, Math.min(25, ontvangDikte - 7));   // punt blijft binnen het ontvangende deel
  for (let i = 0; i < n; i++) A.schroef([pos[0], pos[1], pos[2] + (n > 1 ? (i - (n - 1) / 2) * dz : 0)], dir, { door, ontvang: ontvangDikte, inslag, type: 'snedskruv', label: `${label} (pocket hole, binnenkant)` });
}

/**
 * Hoekklos (hoekbalkje): een balkje in de binnenhoek van twee (of meer) onderdelen, van binnenuit
 * in elk onderdeel geschroefd – in plaats van pocket holes of schroeven door een zichtvlak.
 *   hoekklos(A, { van: [u0, v0, z0], tot: [u1, v1, z1], doelen: [{ dir: [-1, 0, 0], dikte: 45, label }] })
 * dir = richting van de klos naar het onderdeel; dikte = dikte van dat onderdeel in die richting.
 * Per doel twee schroeven (verdeeld over de langste zijde van het contactvlak), + lijm.
 */
export function hoekklos(A, { van, tot, doelen, naam = 'Hoekklos', maat = '45x45', opmerking = 'lijmen en schroeven', extra = {} }) {
  const k = A.blok(naam, maat, van, tot, { opmerking, ...extra });
  const lo = van.map((x, i) => Math.min(x, tot[i])), hi = van.map((x, i) => Math.max(x, tot[i]));
  for (const { dir, dikte = 45, label } of doelen) {
    const as = dir.findIndex((x) => x !== 0), sgn = Math.sign(dir[as]);
    const door = hi[as] - lo[as], inslag = Math.max(10, Math.min(30, dikte - 7));
    const vrij = [0, 1, 2].filter((i) => i !== as), lang = hi[vrij[0]] - lo[vrij[0]] >= hi[vrij[1]] - lo[vrij[1]] ? vrij[0] : vrij[1];
    for (const f of [0.28, 0.72]) {
      const pos = [0, 1, 2].map((i) => (i === as ? (sgn > 0 ? lo[i] : hi[i]) : i === lang ? lo[i] + f * (hi[i] - lo[i]) : (lo[i] + hi[i]) / 2));
      A.schroef(pos, dir, { door, ontvang: dikte, inslag, type: door + inslag <= 60 ? 'traskruv' : 'konstruktionsskruv5', label: `${label} (hoekklos + lijm)` });
    }
  }
  A.b.lijmen(1);
  return k;
}

export { knip };   // knip staat in kern/geo.js; ontwerpen importeren hem ook via de bouwstenen


/**
 * Hoeklatten over de vier verticale hoeken van een rechthoekige bak/kist (romp L × B, wanden t dik, de lange wanden
 * over de volle lengte): een lat op de kopse kant (x = ±L/2), gelijk met de lange wand, dekt de kopse kanten van de
 * lange wandplanken (kist-les). Van binnenuit vastgeschroefd door de hoekpaal (pp × pp, in de hoek binnen de wanden)
 * en de kopse wandplank; de punt blijft ≥ 5 mm onder het zichtvlak. Bij een paal ≥ 80 van buiten met houtplugjes.
 * @param {any} b
 * @param {{ L: number, B: number, t: number, pp: number, z0: number, z1: number, maat: string, extra?: any,
 *           type?: string, label?: string }} o
 * @returns {number} de dikte van de lat (zoveel steekt hij buiten de romp)
 */
export function hoeklatten(b, { L, B, t, pp, z0, z1, maat, extra = {}, type = 'konstruktionsskruv5', label = 'hoekpaal–hoeklat (van binnenuit, + lijm)' }) {
  const { t: tl, w: wl } = parseMaat(maat);
  const xi = L / 2 - t, yi = B / 2 - t;
  // langste constructieschroef (50–100 per 10, dan 120) waarvan de punt ≥ 5 mm onder het zichtvlak blijft
  const door = pp + t, inslag = Math.max(...[50, 60, 70, 80, 90, 100, 120].filter((l) => l <= door + tl - 5)) - door;
  const zs = z1 - z0 > 260 ? [z0 + 50, (z0 + z1) / 2, z1 - 50] : [z0 + 40, z1 - 40];
  for (const sx of [1, -1]) for (const sy of [1, -1]) {
    const y0 = sy > 0 ? B / 2 - wl : -B / 2;
    b.blok({ naam: 'Hoeklat', doorsnede: maat, ...extra, min: [sx > 0 ? L / 2 : -L / 2 - tl, y0, z0], max: [sx > 0 ? L / 2 + tl : -L / 2, y0 + wl, z1], opmerking: 'randen licht afgerond; dekt de kopse kant van de lange wand' });
    const yS = sy * ((B / 2 - wl + yi) / 2);                 // in de hoekpaal én de lat
    // een dikke paal (≥ 80) kun je niet van binnenuit door: dan van buiten, verzonken en gestopt met een houtplugje
    if (pp >= 80) for (const z of zs) b.schroef({ pos: [sx * (L / 2 + tl), yS, z], dir: [-sx, 0, 0], door: tl, inslag: 50, type, label: 'hoeklat–hoekpaal (van buiten, verzonken + houtplugje, + lijm)' });
    else for (const z of zs) b.schroef({ pos: [sx * (xi - pp), yS, z], dir: [sx, 0, 0], door, inslag, type, label });
  }
  if (pp >= 80) b.artikel('houtdeuvel', 4 * zs.length, 'houtplugjes Ø10 over de verzonken schroeven in de hoeklatten');
  return tl;
}
