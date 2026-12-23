import { kskr } from '../../bouwstenen/balk.js';
import { korbeel } from '../../bouwstenen/schoor.js';
import { parseMaat } from '../../kern/catalogus.js';
import { norm } from '../../kern/geo.js';
import { BX, MAT, trekVerbinding } from './constructie.js';
import { delen, kN, nl } from './hulp.js';

// dwarslat (trekband) in elke tussenboog: tegen de zijkant, uiteinden evenwijdig aan de boog
// in de eindbogen niet: daar houden de kopgevel en de deurposten de boog in vorm
export function dwarslat(b, p, k) {
  const { B, V, h, klosL, t, toets, trek, xs } = k;
  let trekInfo = null;
  if (trek) {
    // dubbel (met bouten): 95 hoog, zodat de bouten ≥ 2·d van de randen blijven, en tot 3 mm onder de buitenkant van de
    // boog, voor genoeg hout voorbij de bout langs de vezel; enkel: 45 hoog, uiteinde op de binnenkant van de buitenlat
    const dubbel = trekVerbinding(toets.T).dubbel, HT = dubbel ? 95 : 45;
    const TREK = [22, 28, 45].map((d) => `${d}x${HT}`).find((m) => b.cat.zoekDoorsnede(m, MAT[p.materiaal].groepen)) ?? `45x${HT}`;
    const tT = parseMaat(TREK).t, pm = V.normaalHoek(trek.s);
    const zt = V.opKoord(0, trek.s, h / 2)[2], z1 = zt - HT / 2, z2 = zt + HT / 2;
    const [TA, TC] = V.rand(0, trek.s, dubbel ? 3 : t);
    const yOp = (z) => TA[1] + ((z - TA[2]) * (TC[1] - TA[1])) / (TC[2] - TA[2]);
    const y1 = yOp(z1), y2 = yOp(z2), lengte = Math.round(B - 2 * y1), hoekK = Math.round((90 - (pm * 180) / Math.PI) * 10) / 10;
    // trekverbinding: tot ± 2,2 kN één dwarslat geschroefd in het klosje, daarboven een dubbele (aan beide kanten van
    // de boog) met slotbouten M10 door het klosje
    const T = toets.T, { nB: nBout, cap } = trekVerbinding(T), nS = dubbel ? nBout : T > 1400 ? 3 : 2;
    // twee bouten langs de boog: hart op hart ≥ 4·d, ≥ 2·d van de boven- en onderkant van de dwarslat
    const dz = (u) => Math.abs(V.opKoord(0, trek.s, h / 2, u)[2] - zt);
    const a = dubbel ? Math.max(20, Math.min(35, klosL[trek.s] / 2 - 40, ...[35, 30, 25, 20].filter((u) => dz(u) <= HT / 2 - 20))) : Math.max(8, Math.min(klosL[trek.s] / 2 - 12, 14.5 / Math.cos(pm), 25));
    const us = dubbel ? (nBout === 2 ? [-a, a] : [0]) : nS === 3 ? [-a, 0, a] : [-a, a];
    const verb = dubbel ? `${nBout} slotbout${nBout > 1 ? 'en' : ''} M10 per kant door het klosje` : `${nS} schroeven per kant in het klosje`;
    for (const x of xs.slice(1, -1)) {
      if (dubbel) b.begin('Dwarslat', `dubbele dwarslat ${TREK.replace('x', ' × ')} aan beide kanten van de boog, ${verb}`);
      for (const xa of dubbel ? [x - tT, x + BX] : [x + BX]) {
        b.deel({ naam: 'Dwarslat boog', doorsnede: TREK, poly: [[xa, y1, z1], [xa, B - y1, z1], [xa, B - y2, z2], [xa, y2, z2]], n: [1, 0, 0], as: [0, 1, 0], lengte, hoekA: hoekK, hoekB: hoekK, opmerking: `trekband op zijn kant tegen de zijkant van de boog${dubbel ? ' (aan beide kanten één)' : ''}, uiteinden ${nl(hoekK, 1)}° schuin (evenwijdig aan de boog); ${verb}` });
      }
      for (const kant of [-1, 1]) for (const u of us) {
        const q = V.opKoord(x + BX, trek.s, h / 2, u), yq = kant < 0 ? q[1] : B - q[1];
        if (dubbel) b.bout({ pos: [x - tT, yq, q[2]], dir: [1, 0, 0], klem: 2 * tT + BX, d: 10, label: 'dwarslat–klosje–dwarslat' });
        else b.schroef({ pos: [x + BX + tT, yq, q[2]], dir: [-1, 0, 0], door: tT, ontvang: BX, inslag: 30, type: kskr(tT + 30), label: 'dwarslat–klosje' });
      }
      if (dubbel) b.eind();
    }
    trekInfo = { zt, TREK, T, nS, lengte, dubbel, verb, cap };
    if (z1 < 1900) b.melding('info', `Dwarslat: de onderkant zit op ${Math.round(z1)} mm – hoger past niet in deze boog (te steil of een gording). Wil je er rechtop onderdoor, kies dan "vrije ruimte tot de nok".`, 'dwarslat.hoogte');
    if (T > cap) b.melding('fout', `Dwarslat: trekkracht ${kN(T / 1000)} kN (rekenwaarde) is meer dan de verbinding houdt (± ${kN(cap / 1000)} kN). Zet de bogen dichter.`, 'dwarslat');
  }
  return { trekInfo };
}

// steunrijen: palen 95 × 95 met een dubbele langsligger en een zadelklos onder elke tussenboog
// de palen staan midden in een vak (niet in het vlak van een boog of dwarslat), de ligger klemt de paal (slotbouten),
// korbelen in de lengte; onder elke tussenboog een zadelklos, bovenkant evenwijdig aan de boog
export function steunrijen(b, p, k) {
  const { L, V, h, hk, hoh, klosL, midden, nB, steun, t, toets, xs, yL, ym } = k;
  let steunInfo = null, steunGevel = [];                 // y-midden van de palen in de kopgevel
  if (steun) {
    const Pd = toets.Pmax, q = Pd / hoh, PW = 95, fmdL = 12;
    // eindpalen in de kopgevel (vervangen daar een gevelstijl; de ligger loopt tot in de gevel), daartussen zo weinig
    // mogelijk palen midden in een vak, symmetrisch; ligger 2 × 45 × hL op sterkte en doorbuiging (L/300).
    // Past de paal niet naast de deurposten of de boogvoet, dan net binnen de gevel (ligger-eind 100 mm vrij van de
    // gevelstijlen, eindpaal 30 mm van het schuine eind).
    const dlE = Math.round(ym - (p.deurBreedte + 4) / 2) - 140, yc0 = ym - Math.abs(steun.y);
    const inGevel = yc0 + 92.5 + 70 < dlE && yc0 - 92.5 - 70 > yL + h;
    const xA = inGevel ? 0 : BX + 100, xB = L - xA;
    const x0 = inGevel ? PW / 2 : xA + 30 + PW / 2, x1 = L - x0, MAXV = 4000, E0 = 11000;
    const liggerOk = (Lv, hh) => {
      const I = (2 * 45 * hh ** 3) / 12, W = (2 * 45 * hh * hh) / 6;
      return (q * Lv * Lv) / 8 / W <= fmdL && (5 * (q / 1.4) * Lv ** 4) / (384 * E0 * I) <= Lv / 300;
    };
    const koop = (m) => b.cat.zoekDoorsnede(m, MAT[p.materiaal].groepen) || b.cat.zoekDoorsnede(m, ['tryckimpregnerat']);
    let keus = null;
    for (let n = 0; n <= nB && !keus; n++) {
      const js = [];
      for (let i = 1; i <= n; i++) {
        const ideaal = x0 + (i * (x1 - x0)) / (n + 1);
        js.push(i <= n / 2 ? Math.round((ideaal - BX) / hoh - 0.5) : null);
      }
      if (n % 2 === 1 && nB % 2 === 0) continue;                   // geen vak precies in het midden
      for (let i = 0; i < n; i++) if (js[i] === null) js[i] = i === (n - 1) / 2 ? (nB - 1) / 2 : nB - 1 - js[n - 1 - i];
      if (new Set(js).size < n || js.some((jj) => jj < 1 || jj > nB - 2)) continue;
      const xs2 = [x0, ...js.map((jj) => midden[jj]), x1], Lv = Math.max(...xs2.slice(1).map((x2, i) => x2 - xs2[i]));
      if (Lv > MAXV) continue;
      const hL = [145, 195, 220].filter((hh) => koop(`45x${hh}`)).find((hh) => liggerOk(Lv, hh));
      if (hL) keus = { xP: xs2, hL, Lmax: Lv };
    }
    if (!keus) { const xs2 = [x0, ...midden.slice(1, -1), x1]; keus = { xP: xs2, hL: 220, Lmax: Math.max(...xs2.slice(1).map((x2, i) => x2 - xs2[i])) }; b.melding('fout', `Steunrij: de ligger 2 × 45 × 220 houdt ${kN(Pd / 1000)} kN per boog niet, ook niet met een paal in elk vak.`, 'sterkte.breuk'); }
    const { xP, hL, Lmax } = keus, LIG = `45x${hL}`, k = Lmax / hoh;
    // palen en korbelen 95 × 95: in de gekozen houtsoort, anders geïmpregneerd (staan op de poer)
    const grp = (m) => (b.cat.zoekDoorsnede(m, MAT[p.materiaal].groepen) ? {} : { groepen: ['tryckimpregnerat'] });
    const rPaal = q * Lmax;                                 // rekenwaarde per tussenpaal (N, ± twee halve velden)
    const nBout = Math.max(2, Math.min(3, Math.ceil(rPaal / 7000)));
    const reach = Math.min(450, (hoh - BX) / 2 - PW / 2 - 5), h45 = PW * Math.SQRT2;
    for (const kant of [-1, 1]) {
      const yc = ym + kant * Math.abs(steun.y), y0 = yc - PW / 2;
      const zTop = Math.min(V.zBinnen(yc - 92.5), V.zBinnen(yc + 92.5)) - 40, zOnder = zTop - hL;
      b.begin(kant < 0 ? 'Steunrij links' : 'Steunrij rechts', `palen 95 × 95 tussen een dubbele ligger 2 × ${LIG.replace('x', ' × ')} (slotbouten M12), korbelen in de lengte; zadelklos onder elke tussenboog`);
      // ligger: twee balken; naden midden tussen twee palen met een lasplaat aan de buitenkant (verspringend)
      for (const [i, yb] of [[0, yc - 92.5], [1, yc + PW / 2]]) {
        const off = (a, c) => Math.max(reach + 350, (c - a) / 4);   // lasplaat vrij van de korbelen
        const naden = xP.slice(1).map((x2, i2) => [xP[i2], x2]).filter(([a, c]) => c - a - off(a, c) >= 400).map(([a, c]) => (i === 0 ? a + off(a, c) : c - off(a, c)));
        const stukken = delen(xA, xB, naden);
        for (const [a, c] of stukken) b.blok({ naam: 'Ligger steunrij', doorsnede: LIG, ...grp(LIG), ...(inGevel ? {} : { afschuin: { richting: [0, 0, -1], maat: 60 } }), min: [a, yb, zOnder], max: [c, yb + 45, zTop], opmerking: `op zijn kant, ${inGevel ? 'tot in de kopgevels (klemt de paal in de gevel)' : 'van kopgevel tot kopgevel'}${stukken.length > 1 ? '; naad op ± 1/4 van een veld (verspringend), lasplaat aan de buitenkant' : ''}` });
        for (const [, c] of stukken.slice(0, -1)) {
          const yl = i === 0 ? yb - 45 : yb + 45;
          // bovenkant onder de boog (buiten de ligger zakt het binnenvlak van de boog)
          // (anders iets lager dan de ligger: de bouten blijven erin)
          const zL = Math.min(zTop, Math.floor(Math.min(V.zBinnen(yl), V.zBinnen(yl + 45)) - 5));
          b.blok({ naam: 'Lasplaat ligger', doorsnede: LIG, ...grp(LIG), min: [c - 300, yl, zL - hL], max: [c + 300, yl + 45, zL], opmerking: 'over de naad, buiten tegen de ligger' });
          const zb0 = Math.max(zOnder, zL - hL), zb1 = Math.min(zTop, zL);
          for (const dx of [-220, -120, 120, 220]) for (const zz of [zb0 + (zb1 - zb0) / 3, zb0 + (2 * (zb1 - zb0)) / 3]) b.bout({ pos: [c + dx, i === 0 ? yl : yl + 45, zz], dir: [0, i === 0 ? 1 : -1, 0], klem: 90, d: 12, label: 'lasplaat–ligger' });
        }
      }
      if (inGevel) steunGevel.push(yc);
      for (const xc of xP) {
        const eindP = xc === xP[0] || xc === xP[xP.length - 1];
        b.blok({ naam: 'Paal steunrij', doorsnede: '95x95', ...grp('95x95'), min: [xc - PW / 2, y0, 0], max: [xc + PW / 2, y0 + PW, zTop], opmerking: !eindP ? 'op een paalvoet op een betonpoer, bovenkant gelijk met de ligger' : inGevel ? 'in de kopgevel (in plaats van een gevelstijl), buitenkant gelijk met de gevel; op een paalvoet op een betonpoer, de voetregel sluit er aan beide kanten op aan' : 'tegen de binnenkant van de kopgevel, op een paalvoet op een betonpoer' });
        b.beslag({ id: 'stolpsko96', pos: [xc, yc, 0], n: [0, 0, -1], as: [1, 0, 0], maat: [100, 100, 5], label: 'paalvoet', toelichting: 'op de betonpoer (ankerstaaf ingegoten)' });
        const xBout = inGevel && eindP ? xc + (xc < L / 2 ? 5 : -5) : xc;   // ≥ 4·d van het ligger-eind in de gevel
        for (let n2 = 0; n2 < nBout; n2++) b.bout({ pos: [xBout, y0 - 45, zOnder + ((n2 + 1) * hL) / (nBout + 1)], dir: [0, 1, 0], klem: 45 + PW + 45, d: 12, label: 'ligger–paal–ligger' });
        // korbelen naar beide kanten (in het vlak van de paal, tussen de liggers)
        if (reach >= 200) for (const kk of [-1, 1]) {
          const xFace = kk > 0 ? xc + PW / 2 : xc - PW / 2;
          if ((kk < 0 && xFace - reach < xA + 20) || (kk > 0 && xFace + reach > xB - 20)) continue;
          korbeel(b, { naam: 'Korbeel steunrij', maat: '95x95', extra: grp('95x95'), hoek: [xFace, y0, zTop], paal: [0, 0, -1], balk: [kk, 0, 0], r: reach, n: [0, 1, 0], opmerking: 'paalhout; één uiteinde verticaal, één horizontaal (gelijk met de bovenkant ligger)' });
          b.schroef({ paar: true, pos: [kk > 0 ? xc - PW / 2 : xc + PW / 2, yc, zTop - reach + h45 / 2], dir: [kk, 0, 0], door: PW, ontvang: 80, inslag: 60, type: 'konstruktionsskruv6', label: 'paal–korbeel' });
          b.bout({ pos: [xFace + kk * (reach - h45 / 2 - 40), y0 - 45, zTop - Math.min(70, hL / 2)], dir: [0, 1, 0], klem: 45 + PW + 45, d: 10, label: 'ligger–korbeel–ligger' });
        }
      }
      // zadelklos onder elke tussenboog: onderkant op de ligger, bovenkant langs het binnenvlak van de boog
      const sS = kant < 0 ? steun.s : V.nS - 1 - steun.s, f = V.binnenFacet(sS, 0), du = Math.max(10, Math.min(25, klosL[sS] / 2 - 10));
      const ya = yc - 92.5, yb2 = yc + 92.5;
      const knik = V.binnenPunten.filter((q2) => q2[0] > ya + 1 && q2[0] < yb2 - 1);
      const boven = [[ya, V.zBinnen(ya)], ...knik, [yb2, V.zBinnen(yb2)]].sort((a, c) => c[0] - a[0]);
      for (const x of xs.slice(1, -1)) {
        b.deel({ naam: 'Zadelklos', doorsnede: '45x195', poly: [[x, ya, zTop], [x, yb2, zTop], ...boven.map(([yy, zz]) => [x, yy, zz])], n: [1, 0, 0], as: [0, 1, 0], lengte: 185, opmerking: 'uit 45 × 195, bovenkant evenwijdig aan de boog; op de ligger geschroefd, schuin in de boog' });
        for (const yy of [yc - 70, yc + 70]) { const zz = V.zBinnen(yy) - 1; b.schroef({ pos: [x + BX / 2, yy, zz], dir: [0, 0, -1], door: zz - zTop, ontvang: 45, inslag: 60, type: kskr(zz - zTop + 60), label: 'zadelklos–ligger (van boven, vóór de boog erop)' }); }
        // twee schuine schroeven vanaf de zijkanten door de binnenlat in het klosje
        const dIn = f.nIn.map((v) => -v), c3 = Math.sqrt(1 - 0.3 ** 2);
        for (const [sx, u] of [[1, -du], [-1, du]]) {
          const F = [x, f.p[1] + f.tan[1] * u, f.p[2] + f.tan[2] * u];
          const start = [sx > 0 ? x + 3 : x + BX - 3, F[1] + f.nIn[1] * 30, F[2] + f.nIn[2] * 30];
          const dir = norm([sx * 0.3, dIn[1] * c3, dIn[2] * c3]);
          const door = 30 / c3 + t / c3, inslag = 20 / c3;
          b.schroef({ pos: start, dir, door, ontvang: hk, inslag, type: kskr(door + inslag), label: 'zadelklos–binnenlat–klosje (schuin)' });
        }
      }
      b.eind();
      steunInfo = { inGevel, k, hL, LIG, n: xP.length, Lmax, zTop, Pd, rPaal, nBout, reach };
    }
    b.artikel('betongplint', 2 * xP.length, `${2 * xP.length} poeren ø200 onder de palen van de steunrijen, tot onder de vorstgrens; paalvoet met ankerstaaf ingieten`);
    b.buiging({ naam: `Ligger steunrij 2 × ${LIG.replace('x', ' × ')}`, L: Lmax, t: hL, w: 45, n: 2, P: (q * Lmax) / 2 / 1.5, fmd: fmdL, consequence: 'high' });
  }
  return { steunGevel, steunInfo };
}
