// Containerberging (soptunnegömma): lattenwanden, kaderdeuren en klepdeksels voor 1–3 containers.
import { norm, rad } from '../kern/geo.js';
import { assen, schuinVlak } from '../bouwstenen/basis.js';
import { HOUT_BUITEN_TRALL, afwerkingParameter, bevMatParameter, getal, houtsoortParameter, sneeuwParameter } from '../bouwstenen/parameters.js';
import { greepgat } from '../bouwstenen/deksel.js';
import { kaderdeur } from '../bouwstenen/deur.js';
import { gelijkePlanken, ripMaat } from '../bouwstenen/verdeel.js';

// ===================================================================== containerberging
// buitenmaten (b × d × h, incl. handgreep en deksel) van Zweedse kärl; per kommun en fabrikant verschillen ze een paar
// cm, dus hier de ruimste maat (Danderyd måttguide, Stena Recycling, Bollebygd/Skurup/Okrab voor fyrfack)
const BAKKEN = {
  '140': { b: 480, d: 555, h: 1070, label: '140 liter (480 × 555 × 1070)' },
  '190': { b: 575, d: 710, h: 1075, label: '190 liter (575 × 710 × 1075)' },
  '240': { b: 580, d: 740, h: 1075, label: '240 liter (580 × 740 × 1075)' },
  '370': { b: 750, d: 860, h: 1100, label: '370 liter, 4 wielen (750 × 860 × 1100)' },
  fyrfack: { b: 770, d: 910, h: 1110, label: 'fyrfackskärl 370 liter (770 × 910 × 1110)' },
  eigen: { label: 'eigen maat (zie hieronder)' },
};
export const containerberging = { // #26
  id: 'containerberging', naam: 'Containerberging', sv: 'Soptunnegömma', categorie: 'Tuin & terras', buiten: true,
  beschrijving: 'Ombouw voor 1–3 afvalcontainers: lattenwanden met luchtspleten, per container een deur en een klepdeksel dat schuin naar voren afloopt.',
  parameters: [{ id: 'bakken', label: 'Containers', groep: 'Afmetingen', type: 'getal', min: 1, max: 3, stap: 1, standaard: 2 }, { id: 'type', label: 'Containermaat', groep: 'Afmetingen', type: 'keuze', standaard: '240', opties: Object.entries(BAKKEN).map(([waarde, x]) => ({ waarde, label: x.label })), hint: 'meet je eigen kärl na: de maten verschillen per kommun' },
    { id: 'eigenB', label: 'Breedte container', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 400, max: 900, stap: 5, standaard: 580, zichtbaar: (p) => p.type === 'eigen' },
    { id: 'eigenD', label: 'Diepte container (met handgreep)', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 450, max: 1000, stap: 5, standaard: 740, zichtbaar: (p) => p.type === 'eigen' },
    { id: 'eigenH', label: 'Hoogte container (met deksel)', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 800, max: 1250, stap: 5, standaard: 1075, zichtbaar: (p) => p.type === 'eigen' }, houtsoortParameter(HOUT_BUITEN_TRALL), sneeuwParameter(), bevMatParameter('varmforzinkad'), afwerkingParameter('linoljefarg')],
  groepen: (p) => HOUT_BUITEN_TRALL[p.materiaal].groepen,
  bouw(p, b) {
    const bak = p.type === 'eigen' ? { b: p.eigenB, d: p.eigenD, h: p.eigenH } : BAKKEN[p.type] ?? BAKKEN['240'], n = p.bakken;
    const vak = bak.b + 200, D = bak.d + 120, Hf = bak.h + 150, helling = rad(6);
    const B = n * vak + 45, X = B / 2, yv = -D / 2, ya = D / 2;
    const zT = (y) => Hf + (y - yv) * Math.tan(helling);   // bovenkant zijregels (oplopend naar achter)
    const zB = (y) => zT(y) - 70 / Math.cos(helling);
    const st = '45x70', lat = '22x95', g = 10;
    const xf = Array.from({ length: n + 1 }, (_, i) => -X + i * vak);   // linkerkant van elk frame
    for (const x0 of xf) {
      b.blok({ naam: 'Voorpaal', doorsnede: st, min: [x0, yv, 0], max: [x0 + 45, yv + 70, zB(yv)] });
      b.blok({ naam: 'Achterpaal', doorsnede: st, min: [x0, ya - 70, 0], max: [x0 + 45, ya, zB(ya - 70)] });
      b.deel({ naam: 'Zijregel boven', doorsnede: st, poly: [[x0, yv, zB(yv)], [x0, ya, zB(ya)], [x0, ya, zT(ya)], [x0, yv, zT(yv)]], n: [1, 0, 0], as: norm([0, 1, Math.tan(helling)]), lengte: D / Math.cos(helling), hoekA: 6, hoekB: 6, opmerking: 'uiteinden loodrecht' });
      for (const y of [yv + 35, ya - 35]) b.schroef({ pos: [x0 + 22.5, y, zT(y)], dir: [0, 0, -1], door: 70, ontvang: 300, inslag: 70, type: 'konstruktionsskruv6', label: 'zijregel–paal (van boven, onder het deksel)' });
      b.blok({ naam: 'Zijregel onder', doorsnede: st, min: [x0, yv + 70, 150], max: [x0 + 45, ya - 70, 220] });
      for (const [y, d] of [[yv, 1], [ya, -1]]) b.schroef({ pos: [x0 + 22.5, y, 185], dir: [0, d, 0], door: 70, ontvang: D - 140, inslag: 80, type: 'konstruktionsskruv6', label: 'paal–zijregel' });
    }
    // voordorpel per vak (deuren slaan ertegen)
    for (let k = 0; k < n; k++) {
      const a = xf[k] + 45, c = xf[k + 1];
      b.blok({ naam: 'Voordorpel', doorsnede: '45x95', min: [a, yv, zB(yv) - 95], max: [c, yv + 45, zB(yv)] });
      for (const [x, d] of [[a - 45, 1], [c + 45, -1]]) b.schroef({ paar: true, pos: [x, yv + 22.5, zB(yv) - 47.5], dir: [d, 0, 0], door: 45, ontvang: 300, inslag: 80, type: 'konstruktionsskruv6', label: 'paal–voordorpel' });
    }
    // lattenwanden: achter en de twee buitenzijden, 10 mm luchtspleet. Ze zijn dicht tot onder het deksel: opzij
    // komt boven de liggende latten een schuin gezaagde strook (evenwijdig aan het deksel, 6°), de achterwand loopt
    // door tot onder de achterlijst (containerberging-les: geen open driehoek of strook onder het deksel)
    const hSchuin = 35, zW = zT(yv) - hSchuin;              // onderkant van de schuine strook (voor 35 mm hoog)
    const zijLatten = gelijkePlanken(60, zW - g, 95, g), achterLatten = gelijkePlanken(60, zT(ya), 95, g);
    for (const [z0, z1] of achterLatten) {
      b.blok({ naam: 'Achterlat', doorsnede: lat, min: [-X, ya, z0], max: [X, ya + 22, z1], rip: ripMaat(z1 - z0, 95), ripSneden: 1 });
      // bovenste lat: in de zijregel (de achterpaal stopt eronder)
      for (const x0 of xf) b.schroef({ vanAchter: true, pos: [x0 + 22.5, ya + 22, (z0 + z1) / 2], dir: [0, -1, 0], door: 22, ontvang: 70, inslag: 30, type: 'trallskruv', label: z0 >= zB(ya) - 10 ? 'lat–zijregel' : 'lat–paal' });
    }
    for (const s of [1, -1]) {
      const xl = s > 0 ? X : -X - 22;
      for (const [z0, z1] of zijLatten) {
        b.blok({ naam: 'Zijlat', doorsnede: lat, min: [xl, yv, z0], max: [xl + 22, ya + 22, z1], rip: ripMaat(z1 - z0, 95), ripSneden: 1 });
        for (const y of [yv + 35, ya - 35]) b.schroef({ vanAchter: true, paar: true, pos: [s * (X + 22), y, (z0 + z1) / 2], dir: [-s, 0, 0], door: 22, ontvang: 45, inslag: 16, type: 'trallskruv', label: 'zijlat–paal (van binnenuit)' });
      }
      // schuine strook: uit een plank 22 × 145 in de lengte schuin gezaagd, tegen de zijregel
      const y1 = ya + 22, hAchter = zT(y1) - zW;
      b.deel({ naam: 'Zijlat schuin', doorsnede: '22x145', groepen: ['panel'], poly: [[xl, yv, zW], [xl, y1, zW], [xl, y1, zT(y1)], [xl, yv, zT(yv)]], n: [1, 0, 0], as: [0, 1, 0], lengte: y1 - yv, rip: Math.ceil(hAchter), ripSneden: 1, opmerking: `bovenkant schuin gezaagd (6°, evenwijdig aan het deksel): voor ${hSchuin}, achter ${Math.round(hAchter)} mm` });
      for (const y of [yv + 60, ya - 95]) b.schroef({ vanAchter: true, paar: true, pos: [s * (X + 22), y, (Math.max(zW, zB(y)) + zT(y)) / 2], dir: [-s, 0, 0], door: 22, ontvang: 45, inslag: 16, type: 'trallskruv', label: 'zijlat–zijregel (van binnenuit)' });
      // valt de strook onderaan nog over de achterpaal (hoge container): daar ook 2 schroeven in de paal
      const zPa = zB(ya - 70);
      if (zPa - zW >= 30) b.schroef({ vanAchter: true, paar: true, pos: [s * (X + 22), ya - 35, (zW + zPa) / 2], dir: [-s, 0, 0], door: 22, ontvang: 45, inslag: 16, type: 'trallskruv', label: 'zijlat–achterpaal (van binnenuit)' });
    }
    // aanslagstijlen op de voorpalen (2 lagen: in het vlak van het deurkader) voor het korte blad van de
    // T-scharnieren en de overvalsluiting; achter de slotkant van elke deur een smalle deuraanslag
    const AS = xf.map((x0, i) => (i === 0 ? [-X - 22, -X + 73] : i === n ? [X - 73, X + 22] : [x0 - 25, x0 + 70]));
    const zA1 = zB(yv) - 5;
    AS.forEach(([a0, a1], i) => {
      for (const [y0, naam] of /** @type {[number, string][]} */ ([[yv - 22, 'Aanslagstijl'], [yv - 44, 'Aanslagstijl voor']])) b.blok({ naam, doorsnede: lat, min: [a0, y0, 60], max: [a1, y0 + 22, zA1], opmerking: 'op de voorpaal: kort blad van de T-scharnieren' });
      b.lijmLijn([a0, yv - 22, 60], [a0, yv - 22, zA1]); b.lijmen(1);
      for (const z of [150, (60 + zA1) / 2, zA1 - 120]) b.schroef({ pos: [xf[i] + 22.5, yv - 44, z], dir: [0, 1, 0], door: 44, ontvang: 70, inslag: 40, type: 'trallskruv', label: 'aanslagstijl–voorpaal' });
      if (i > 0) {
        const l1 = a0 + 25;
        b.blok({ naam: 'Deuraanslag', doorsnede: lat, rip: 50, ripSneden: 1, min: [a0 - 25, yv, 120], max: [l1, yv + 22, zB(yv) - 100], opmerking: '22 × 95 op 50 gerept: de gesloten deur valt hiertegen' });
        for (const z of [200, zB(yv) - 180]) b.schroef({ pos: [a0 + 12, yv + 22, z], dir: [0, -1, 0], door: 22, ontvang: 22, inslag: 13, type: 'traskruv', label: 'deuraanslag–aanslagstijl (van binnen)' });
      }
    });
    // per vak: deur (verticale latten met kader) en klepdeksel
    for (let k = 0; k < n; k++) {
      b.begin('Deur', 'latten met een kader (stijlen, regels, schoor) aan de buitenkant');
      const xa = AS[k][1] + 3, xb = AS[k + 1][0] - 3, zd0 = 60, zd1 = zB(yv) - 5;
      const { yF } = kaderdeur(assen(b), { u0: xa, u1: xb, z0: zd0, z1: zd1, v: yv, maat: lat, planken: gelijkePlanken(xa, xb, 95, 8), plankNaam: 'Deurlat', scharnierToelichting: 'deur aan de voorpaal, op de regels' });
      b.beslag({ id: 'overfallshake', pos: [xb, yF, (zd0 + zd1) / 2], n: [0, -1, 0], as: [1, 0, 0], maat: [160, 35, 4], label: 'overvalsluiting', toelichting: 'deurtjes dicht (of een knevel)' });
      b.eind();
      b.begin('Deksel', 'latten op twee klampen, scharnieren achter');
      // deksel: latten dwars in het hellende vlak, op twee klampen
      const ca = Math.cos(helling), sa = Math.sin(helling), d = [0, ca, sa], nn = [0, -sa, ca];
      const ys0 = yv - 40, Ls = (ya + 22 - ys0) / ca, P0 = [0, ys0, zT(ys0)];
      // deksel stopt 3 mm vóór de vaste achterlijst (95 breed); de scharnieren lopen over die naad
      const LsD = Ls - 95 - 3, yKl = P0[1] + LsD * ca - 15;
      const dx0 = xf[k] + 25, dx1 = xf[k + 1] + 20;
      const Q = schuinVlak(P0, d, nn);
      for (const [s0, s1] of gelijkePlanken(0, LsD, 95, 5)) {
        b.deel({ naam: 'Dekselplank', zicht: 'boven', doorsnede: lat, poly: [Q(s0, dx0), Q(s0, dx1), Q(s1, dx1), Q(s1, dx0)], n: nn, as: [1, 0, 0], lengte: dx1 - dx0, rip: ripMaat(s1 - s0, 95), ripSneden: 1, opmerking: 'voorkant afronden' });
      }
      for (const xk of [xf[k] + 45 + 10, xf[k + 1] - 10 - 22]) {
        const pk = [[xk, ys0 + 60, zT(ys0 + 60)], [xk, yKl, zT(yKl)], [xk, yKl, zT(yKl) - 70 / ca], [xk, ys0 + 60, zT(ys0 + 60) - 70 / ca]];
        const geschikt = xk > xf[k] + 45 && xk + 22 < xf[k + 1];
        if (geschikt) {
          b.deel({ naam: 'Dekselklamp', doorsnede: '22x95', poly: pk, n: [1, 0, 0], as: norm([0, 1, Math.tan(helling)]), lengte: (yKl - ys0 - 60) / ca, hoekA: 6, hoekB: 6, rip: 70 / ca < 94.99 ? 70 : undefined, ripSneden: 1 });
          for (const [s0, s1] of gelijkePlanken(0, LsD, 95, 5)) { const lo = Math.max(s0 + 10, (68 - (ys0 - P0[1])) / ca), hi = Math.min(s1 - 10, (yKl - 8 - P0[1]) / ca); if (hi - lo >= 0) for (const sm of hi - lo >= 16 ? [lo, hi] : [(lo + hi) / 2]) b.schroef({ vanAchter: true, pos: Q(sm, xk + 11, 22), dir: [0, sa, -ca], door: 22, ontvang: 60, inslag: 20, type: 'trallskruv', label: 'dekselplank–klamp' }); }
        }
      }
      greepgat(assen(b, { o: P0, u: [1, 0, 0], v: d, w: nn }), { pos: [(dx0 + dx1) / 2, 47.5, 22], L: 22 });
      // T-scharnier: lang blad op het deksel, kort blad op de vaste achterlijst, pen in de naad
      for (const x of [dx0 + 80, dx1 - 80]) b.beslag({ id: 'tgangjarn', pos: Q(LsD - 100, x, 22), n: nn, as: d.map((v) => -v), draaias: [1, 0, 0], pen: Q(LsD + 1.5, x, 22), maat: [200, 40, 3], label: 'T-scharnier', toelichting: 'lang blad op het deksel, kort blad op de vaste achterlijst' });
      b.eind();
    }
    // vaste achterlijst bovenop over de volle breedte: hier scharnieren de deksels tegen
    {
      const ca = Math.cos(helling), sa = Math.sin(helling), d = [0, ca, sa], nn = [0, -sa, ca];
      const ys0 = yv - 40, Ls = (ya + 22 - ys0) / ca, P0 = [0, ys0, zT(ys0)];
      const Q = schuinVlak(P0, d, nn);
      b.deel({ naam: 'Achterlijst (vast)', doorsnede: lat, poly: [Q(Ls - 95, -X - 22), Q(Ls - 95, X + 22), Q(Ls, X + 22), Q(Ls, -X - 22)], n: nn, as: [1, 0, 0], lengte: B + 44, opmerking: 'vast op de zijregels; de deksels scharnieren hiertegen' });
      for (const x0 of xf) for (const dx of [12, 33]) b.schroef({ pos: Q(Ls - 47.5, x0 + dx, 22), dir: nn.map((v) => -v), door: 22, ontvang: 70, inslag: 40, type: 'trallskruv', label: 'achterlijst–zijregel' });
    }
    b.melding('info', `Containers ${bak.label} (${bak.b} × ${bak.d} × ${bak.h} mm) passen met ± 70 mm speling opzij. Zet de palen op tegels; verankeren tegen wind kan met grondpennen. Een dekselketting of -stop voorkomt dat het deksel doorslaat.`);
    b.buiging({ naam: 'Dekselplank (sneeuw)', L: vak, t: 22, w: 95, n: 1, P: 0.625 * +p.sneeuw * 1e-3 * 95 * vak * 1.5, duration: 'medium' });
    b.maat('voor', [-X - 22, 0, 0], [X + 22, 0, 0], 'h', 'onder', 0);
    b.maat('voor', [-X - 22, 0, 0], [-X - 22, 0, zT(yv)], 'v', 'links', 0);
    b.maat('zij', [0, yv - 44, 0], [0, ya + 22, 0], 'h', 'onder', 0);
    b.infoRegel('Buitenmaat', `${Math.round(B + 44)} × ${Math.round(D + 66)} × ${Math.round(zT(ya + 22) + 22)} mm`);
    b.infoRegel('Vakken', `${n} × ${vak - 45} mm breed, ${D - 70} mm diep`);
    b.stap('Zaag palen, zijregels (bovenste met beide uiteinden 6° loodrecht), voordorpels en latten.');
    b.stap('Maak per scheiding een frame: voor- en achterpaal met de onderste zijregel; zet de frames rechtop op tegels en verbind ze met de voordorpels.');
    b.stap('Leg de bovenste zijregels op de palen (hoekijzers) en schroef de achter- en zijlatten met 10 mm spleet.');
    b.stap('Maak per vak een deur (latten op Z-klampen) en een deksel (latten dwars op twee klampen); hang ze op met T-scharnieren.');
  },
};

export default containerberging;
