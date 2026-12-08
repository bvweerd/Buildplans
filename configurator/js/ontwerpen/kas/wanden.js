// Kas: langswanden met windschoren, kopgevels met deur en de beplating van de gevels.
import { korbeel } from '../../bouwstenen/schoor.js';
import { kasdeur } from '../../bouwstenen/deur.js';
import { PLAAT } from './maten.js';

/** Langswanden: voet- en bovenregel, stijlen op elk spant, windschoren in de eindvakken. */
export function langswanden(c) {
  const { b, L, B, H, S, SD, xs, nV, delen, vakkenNodig } = c;
  for (const [y0, kant] of [[0, -1], [B - SD, 1]]) {
    const zijde = kant < 0 ? 'voor' : 'achter';
    b.begin(`Langswand ${zijde}`, 'voetregel en bovenregel plat, stijlen 45 × 145 op elk spant, windschoren in de eindvakken');
    const voet = delen(0, L), boven = delen(0, L, 1000);
    for (const [a2, c2] of voet) b.blok({ naam: 'Voetregel', zicht: 'boven', doorsnede: S, min: [a2, y0, 0], max: [c2, y0 + SD, 45], opmerking: voet.length > 1 ? 'stuik op het hart van een stijl' : undefined });
    for (const [a2, c2] of boven) b.blok({ naam: 'Bovenregel', doorsnede: S, min: [a2, y0, H - 45], max: [c2, y0 + SD, H], opmerking: boven.length > 1 ? 'stuik op het hart van een stijl' : undefined });
    for (const x of xs) {
      b.blok({ naam: 'Stijl', doorsnede: S, min: [x, y0, 45], max: [x + 45, y0 + SD, H - 45] });
      const naad = (lst) => lst.some(([a2, c2]) => Math.abs(a2 - (x + 22.5)) < 1 || Math.abs(c2 - (x + 22.5)) < 1);
      for (const [z, d, lst] of [[0, 1, voet], [H, -1, boven]]) {
        const xx = naad(lst) ? [x + 11, x + 34] : [x + 22.5];
        for (const xp of xx) b.schroef({ paar: xx.length === 1, pos: [xp, y0 + SD / 2, z], dir: [0, 0, d], door: 45, ontvang: 1000, inslag: 70, type: 'konstruktionsskruv6', label: d > 0 ? 'voetregel–stijl' : 'bovenregel–stijl' });
      }
    }
    // windschoren 45 × 95 in de eindvakken, onder en boven, tegen de binnenkant
    const yb = kant < 0 ? SD - 45 : B - SD;
    const vakken = [];
    for (let j = 0; vakken.length < Math.min(vakkenNodig, nV); j++) vakken.push(j % 2 === 0 ? Math.floor(j / 2) : nV - 1 - Math.floor(j / 2));
    if (vakkenNodig > nV && kant < 0) b.melding('let op', `Stabiliteit in de lengte: ${vakkenNodig} vakken met windschoren per langswand nodig, er zijn er ${nV}. Zet er windverbandstrips bij.`);
    for (const [xF, du, k] of [...new Set(vakken)].map((k) => (k < nV / 2 ? [xs[k] + 45, 1, k] : [xs[k + 1], -1, k]))) {
      const vrij = xs[k + 1] - xs[k] - 45, r = Math.min(750, vrij - 60), h45 = 95 * Math.SQRT2;
      if (r < 300) continue;
      for (const [zc, dz] of [[45, 1], [H - 45, -1]]) {
        const P2 = (dd, z) => [xF + du * dd, yb, z];
        korbeel(b, { naam: 'Windschoor', maat: '45x95', hoek: P2(0, zc), paal: [0, 0, dz], balk: [du, 0, 0], r, n: [0, 1, 0], opmerking: 'beide uiteinden 45°: vlak tegen stijl en regel' });
        b.schroef({ paar: true, pos: [xF - du * 45, yb + 22.5, zc + dz * (r - h45 + 30)], dir: [du, 0, 0], door: 45, ontvang: 95, inslag: 40, type: 'konstruktionsskruv5', label: 'stijl–windschoor' });
        b.schroef({ paar: true, pos: [xF + du * (r - h45 + 30), yb + 22.5, zc - dz * 45], dir: [0, 0, dz], door: 45, ontvang: 95, inslag: 40, type: 'konstruktionsskruv5', label: 'regel–windschoor' });
      }
    }
    b.eind();
  }
}

/** Regelwerk van één kopgevel (samenstelling): regels, gevelstijlen, deurstijlen, korte stijlen tot onder de spant. */
function gevelRegelwerk(c, g, metDeur) {
  const { b, p, B, H, S, SD, xs, Ztop, zu, dl, dr } = c;
  const xg = g.x0;
  b.begin(g.naam, `voet- en bovenregel, stijlen 45 × 145 om de ≤ 500 mm${metDeur ? ', deurstijlen' : ''}, korte stijlen tot onder de spant`);
  b.blok({ naam: 'Voetregel kopgevel', zicht: 'boven', doorsnede: S, min: [xg, SD, 0], max: [xg + SD, B - SD, 45] });
  b.blok({ naam: 'Bovenregel kopgevel', doorsnede: S, min: [xg, SD, H - 45], max: [xg + SD, B - SD, H] });
  // stijlen (y = linkerkant)
  // deuropening: dubbele stijl aan elke kant (houtskeletbouw); de gevelplaat rust op de buitenste, de deurstijl blijft vrij hout
  const vast = [SD, B - SD - 45, ...(metDeur ? [dl - 90, dl - 45, dr, dr + 45] : [])].sort((a2, c2) => a2 - c2);
  const ys = [];
  for (let j = 0; j + 1 < vast.length; j++) {
    const a2 = vast[j], c2 = vast[j + 1];
    ys.push(a2);
    if (metDeur && Math.abs(a2 - (dl - 45)) < 0.5) continue;     // geen stijl in de deuropening
    const n = Math.ceil((c2 - a2) / 500 - 1e-9);
    for (let q = 1; q < n; q++) ys.push(a2 + (q * (c2 - a2)) / n);
  }
  ys.push(B - SD - 45);
  g.stijlen = ys;                                        // (voor de poeren onder de gevel)
  for (const y of ys) {
    const deurStijl = metDeur && (Math.abs(y - (dl - 45)) < 0.5 || Math.abs(y - dr) < 0.5);
    b.blok({ naam: deurStijl ? 'Deurstijl' : 'Gevelstijl', doorsnede: S, min: [xg, y, 45], max: [xg + SD, y + 45, H - 45] });
    for (const [z, d] of [[0, 1], [H, -1]]) b.schroef({ paar: true, pos: [xg + SD / 2, y + 22.5, z], dir: [0, 0, d], door: 45, ontvang: 1000, inslag: 70, type: 'konstruktionsskruv6', label: 'gevelregel–stijl' });
  }
  // hoekstijlen aan de eindstijl van de langswand
  const xe = g.nx < 0 ? xs[0] : xs[xs.length - 1];
  for (const [y, d] of [[0, 1], [B, -1]]) for (const z of [400, H / 2, H - 400]) b.schroef({ pos: [xe + 22.5, y, z], dir: [0, d, 0], door: SD, ontvang: 45, inslag: 35, type: 'konstruktionsskruv6', label: 'eindstijl–hoekstijl gevel' });
  // korte stijlen boven de bovenregel tot onder de eindspant, en een middenstijl onder de nok
  const yMid = B / 2 - 22.5;
  const boven = ys.filter((y) => Math.abs(y - yMid) >= 60 && Math.min(zu(y), zu(y + 45)) - H >= 120);
  for (const y of [...boven, yMid]) {
    const mid = Math.abs(y - yMid) < 0.5;
    const z0 = mid ? Ztop - SD : zu(y), z1 = mid ? Ztop - SD : zu(y + 45);
    const verschuif = [[0, 0, 0], [0, 0, 0], [0, 0, z1 - z0], [0, 0, z1 - z0]];
    b.deel({ naam: mid ? 'Gevelstijl onder de nok' : 'Gevelstijl boven', doorsnede: S, poly: [[xg, y, H], [xg + SD, y, H], [xg + SD, y, z0], [xg, y, z0]], n: [0, 1, 0], as: [0, 0, 1], lengte: Math.max(z0, z1) - H, hoekB: mid ? 0 : p.dakhelling, verschuif, opmerking: mid ? undefined : `bovenkant ${p.dakhelling}° schuin onder de spant` });
    b.schroef({ pos: [xg + SD / 2, y + 22.5, H - 45], dir: [0, 0, 1], door: 45, ontvang: 200, inslag: 70, type: 'konstruktionsskruv6', label: 'bovenregel–gevelstijl' });
    if (mid) b.schroef({ pos: [xg + SD / 2 + (g.nx < 0 ? 30 : -30), B / 2, Ztop], dir: [0, 0, -1], door: SD, ontvang: 300, inslag: 50, type: 'konstruktionsskruv6', label: 'nok–gevelstijl' });
  }
  b.eind();
}

/** Kanaalplaat op een kopgevel (met of zonder deuropening). */
function gevelBeplating(c, g, metDeur, xBuiten) {
  const { b, B, H, yr, Ztop, zt, dl, dr } = c;
  const vlak = (pts) => b.bekleding({ naam: 'Kanaalplaat kopgevel', poly: pts.map(([y, z]) => [xBuiten, y, z]), n: [g.nx, 0, 0], as: [0, 1, 0], t: PLAAT, kleur: '#d9ecf2', doorzicht: 0.35, kg: 0 });
  if (metDeur) {
    const pl = dl - 67.5, pr = dr + 67.5;                // plaat tot het hart van de tweede stijl naast de deur
    vlak([[0, 0], [pl, 0], [pl, zt(pl)], [0, zt(0)]]);
    vlak([[pr, 0], [B, 0], [B, zt(B)], [pr, zt(pr)]]);
    vlak([[pl, H - 45], [pr, H - 45], [pr, zt(pr)], [B - yr, Ztop], [yr, Ztop], [pl, zt(pl)]]);
  } else {
    vlak([[0, 0], [B / 2, 0], [B / 2, Ztop], [yr, Ztop], [0, zt(0)]]);
    vlak([[B / 2, 0], [B, 0], [B, zt(B)], [B - yr, Ztop], [B / 2, Ztop]]);
  }
}

/** Kopgevels: regelwerk, deur (één of beide gevels) en beplating. */
export function kopgevels(c) {
  const { p, b, L, B, SD } = c;
  const deurBlad = p.deurBreedte, deurOpening = deurBlad + 4;
  const deurIn = (k) => p.deuren === 'beide' || k === 0;
  const gevels = [{ x0: 0, nx: -1, naam: 'Kopgevel voor' }, { x0: L - SD, nx: 1, naam: 'Kopgevel achter' }];
  const dl = Math.round(B / 2 - deurOpening / 2), dr = dl + deurOpening;
  if (dl - SD - 45 < 150) b.aangepast(`Deur ${deurBlad} mm is breed voor deze kas; houd minstens 150 mm naast de deurstijlen over.`);
  Object.assign(c, { deurBlad, deurIn, gevels, dl, dr });
  for (const [k, g] of gevels.entries()) {
    const metDeur = deurIn(k);
    const xBuiten = g.nx < 0 ? 0 : L;
    gevelRegelwerk(c, g, metDeur);
    if (metDeur) kasdeur(b, { xBuiten, nx: g.nx, dl, deurBlad, z0: 55, z1: c.H - 48, bekleding: { naam: 'Kanaalplaat deur', omschrijving: 'kanaalplaat 16 mm', t: PLAAT, kleur: '#d9ecf2', doorzicht: 0.35 } });
    gevelBeplating(c, g, metDeur, xBuiten);
  }
}
