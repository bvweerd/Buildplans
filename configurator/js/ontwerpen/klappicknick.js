// Klap-picknicktafel: twee banken tegenover elkaar; de rugleuning van elke bank klapt om tot de helft
// van het tafelblad (en terug).
//  - zijframe per kant: voorpoot, draaipost en achterpoot 45x95 (verticaal), zitregel 45x95 aan de binnenkant
//  - rug/blad: planken op klampen; aan beide kanten een klaparm 45x95 die met een slotbout om de draaipost
//    draait. Het draaipunt is zo gekozen dat één rotatie (105°) het blad van de tafelstand (horizontaal,
//    tot het midden) naar de bankstand brengt (rug 15° naar achter, achter de zitting)
//  - aanslagklossen op voor- en achterpoot: de arm rust er in beide standen op
import { parseMaat } from '../kern/catalogus.js';
import { assen, hoekklos } from '../bouwstenen/basis.js';
import { rad } from '../kern/geo.js';
import { HOUT_BUITEN, afwerkingParameter, bevMatParameter, houtsoortParameter } from '../bouwstenen/parameters.js';


export default {
  id: 'klappicknicktafel', naam: 'Klap-picknicktafel (2 banken ↔ tafel)', sv: 'Fällbart picknickbord / bänk', categorie: 'Tuin & terras', buiten: true,
  beschrijving: 'Twee tuinbanken met rugleuning; klap de ruggen om en je hebt een picknicktafel. Het blad draait op een slotbout in een draaipost en rust in beide standen op een aanslagklos.',
  parameters: [
    { id: 'lengte', label: 'Lengte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 1000, max: 1800, stap: 50, standaard: 1400 },
    { id: 'stand', label: 'Stand', groep: 'Afmetingen', type: 'keuze', standaard: 'tafel', opties: [{ waarde: 'tafel', label: 'picknicktafel' }, { waarde: 'bank', label: '2 banken' }] },
    houtsoortParameter(HOUT_BUITEN),
    bevMatParameter('rvs_a2'),
    afwerkingParameter('traolja'),
  ],
  groepen: (p) => HOUT_BUITEN[p.materiaal].groepen,
  bouw(p, b) {
    const X = p.lengte / 2, plank = p.materiaal === 'tryck' ? '34x145' : '45x145', { t: tz, w: wz } = parseMaat(plank), sp = 8;
    const Hs = 440, zT = 720, beta = rad(15);
    const Ds = 3 * wz + 2 * sp;                          // zitdiepte (3 planken)
    const Bp = 3 * wz + 2 * sp;                          // breedte half blad (3 planken)
    const Ty0 = -90;                                     // tafelstand: blad van y = Ty0 tot Ty0 + Bp (vanaf de voorkant zitting)
    const midden = Ty0 + Bp;                             // hart tafel (de twee halve bladen raken elkaar hier)
    // draaipunt: de rotatie die (Ty0, zT) met richting +y afbeeldt op (yb, zb) met richting 'omhoog, 15° naar achter'
    const th = Math.PI / 2 + beta, c = Math.cos(th), s = Math.sin(th);
    const T0 = [Ty0, zT], B0 = [-Ds - 40, Hs + 70];
    const RT = [c * T0[0] - s * T0[1], s * T0[0] + c * T0[1]], rhs = [B0[0] - RT[0], B0[1] - RT[1]];
    const a11 = 1 - c, a12 = s, a21 = -s, a22 = 1 - c, det = a11 * a22 - a12 * a21;
    const P = [(rhs[0] * a22 - a12 * rhs[1]) / det, (a11 * rhs[1] - a21 * rhs[0]) / det];
    const rot = (q, hoek) => { const cc = Math.cos(hoek), ss = Math.sin(hoek), d = [q[0] - P[0], q[1] - P[1]]; return [P[0] + cc * d[0] - ss * d[1], P[1] + ss * d[0] + cc * d[1]]; };
    const hoekNu = p.stand === 'bank' ? th : 0;
    const zr1 = Hs - tz, zr0 = zr1 - 95;

    for (const [kant, naamB] of /** @type {[number, string][]} */ ([[1, 'A'], [-1, 'B']])) {
      if (kant < 0 && p.stand === 'bank') b.nieuweEenheid();   // twee losse banken
      // bank B is bank A 180° gedraaid om het hart van de tafel
      const W = (x, y, z) => (kant > 0 ? [x, y, z] : [-x, 2 * midden - y, z]);
      const doos = (a, c2) => ({ min: W(...a).map((v, i) => Math.min(v, W(...c2)[i])), max: W(...a).map((v, i) => Math.max(v, W(...c2)[i])) });
      const blok = (naam, maat, a, c2, extra = {}) => b.blok({ naam, doorsnede: maat, ...doos(a, c2), ...extra });
      const dirW = (d) => (kant > 0 ? d : [-d[0], -d[1], d[2]]);
      // armlijn en aanslaghoogtes (in de lokale y/z van de bank)
      const Kp = [Ty0 + 110, zT - tz - 35];              // midden arm–klamp in tafelstand
      const armAs = (h) => { const k = rot(Kp, h); const L = Math.hypot(k[0] - P[0], k[1] - P[1]); return { u: [(k[0] - P[0]) / L, (k[1] - P[1]) / L], L }; };
      const onderkantArm = (h, y) => { const { u } = armAs(h); const t = (y - P[0]) / u[0]; return P[1] + t * u[1] - 47.5 / Math.abs(u[0]); };
      const yV = -50, yA = -Ds + 50, yD = P[0];
      const hV = Math.min(onderkantArm(0, yV - 22.5), onderkantArm(0, yV + 22.5)) - 1, hA = Math.min(onderkantArm(th, yA - 22.5), onderkantArm(th, yA + 22.5)) - 1;

      for (const sx of [1, -1]) {
        b.begin(`Zijframe bank ${naamB}`, 'voorpoot, draaipost, achterpoot en zitregel met slotbouten; aanslagklossen');
        const xp = sx > 0 ? X - 45 : -X, xr = sx > 0 ? X - 90 : -X + 45, xo = sx > 0 ? X : -X - 45;   // poten | zitregel | arm (buiten)
        blok('Voorpoot', '45x95', [xp, yV - 47.5, 0], [xp + 45, yV + 47.5, hV - 30], { opmerking: '30 mm onder de bovenkant van de aanslagklos' });
        blok('Achterpoot', '45x95', [xp, yA - 47.5, 0], [xp + 45, yA + 47.5, hA - 30]);
        blok('Draaipost', '45x95', [xp, yD - 47.5, 0], [xp + 45, yD + 47.5, P[1] + 70], { opmerking: 'gat Ø11 voor de draaibout' });
        blok('Zitregel', '45x95', [xr, -Ds, zr0], [xr + 45, 0, zr1]);
        for (const y of [yV, yD, yA]) b.bout({ pos: W(sx > 0 ? X : -X, y, (zr0 + zr1) / 2), dir: dirW([-sx, 0, 0]), klem: 90, d: 10, label: 'poot–zitregel' });
        // aanslagklossen aan de buitenkant van voor- en achterpoot (in het vlak van de arm)
        for (const [naam, y, h] of /** @type {[string, number, number][]} */ ([['Aanslag tafelstand', yV, hV], ['Aanslag bankstand', yA, hA]])) {
          blok(naam, '45x95', [xo, y - 22.5, h - 160], [xo + 45, y + 22.5, h], { rip: 45, ripSneden: 1, opmerking: 'bovenkant afschuinen evenwijdig aan de arm' });
          for (const dz of [-120, -40]) b.schroef({ pos: W(sx > 0 ? X + 45 : -X - 45, y, h + dz), dir: dirW([-sx, 0, 0]), door: 45, ontvang: 45, inslag: 35, type: 'konstruktionsskruv5', label: 'aanslagklos–poot (+ lijm)' });
          b.lijmen(1);
        }
        b.eind();
      }
      // langsregels tussen de zijframes (voor en achter), met hoekklossen
      for (const y of [yV, yA]) {
        blok('Langsregel', '45x95', [-(X - 90), y - 22.5, zr0], [X - 90, y + 22.5, zr1]);
        for (const sx of [1, -1]) {
          const xi = sx * (X - 90), e = y === yV ? -1 : 1;
          const A = assen(b, kant > 0 ? {} : { u: [-1, 0, 0], v: [0, -1, 0], o: [0, 2 * midden, 0] });
          hoekklos(A, { van: [xi - sx * 45, y + e * 22.5, zr0], tot: [xi, y + e * 67.5, zr1 - 30], doelen: [{ dir: [sx, 0, 0], dikte: 45, label: 'klos–zitregel' }, { dir: [0, -e, 0], dikte: 45, label: 'klos–langsregel' }] });
        }
      }
      // zitplanken, van onderaf door de zitregels
      for (let i = 0; i < 3; i++) {
        const y0 = -Ds + i * (wz + sp);
        blok('Zitplank', plank, [-(X - 45), y0, zr1], [X - 45, y0 + wz, Hs], { zicht: 'boven', opmerking: 'randen afronden' });
        for (const sx of [1, -1]) for (const f of [0.28, 0.72]) b.schroef({ pos: W(sx * (X - 67.5), y0 + f * wz, zr0), dir: [0, 0, 1], door: 95, ontvang: tz, inslag: 22, type: 'konstruktionsskruv5', label: 'zitregel–zitplank (van onderaf)' });
      }

      // ---- blad / rugleuning (draaiend deel) ----
      b.begin(`Blad / rugleuning bank ${naamB}`, 'planken op klampen, klaparmen met 2 slotbouten aan de klampen; draait om de draaibout');
      const h = hoekNu;
      const Q = (y, z) => rot([y, z], h);                // lokaal (tafelstand) → huidige stand
      const deel = (naam, maat, x0, x1, poly2, as2, lengte, extra = {}) => {
        const poly = poly2.map(([y, z]) => W(x0, ...Q(y, z)));
        const asW = (() => { const a2 = Q(as2[0] + P[0], as2[1] + P[1]); const o2 = Q(P[0], P[1]); return dirW([0, a2[0] - o2[0], a2[1] - o2[1]]); })();
        return b.deel({ naam, doorsnede: maat, poly, n: dirW([1, 0, 0]).map((v) => v * (x1 > x0 ? 1 : -1)), as: asW, lengte, ...extra });
      };
      // planken: in de tafelstand horizontaal, lang langs x – als deel met poly in het yz-vlak per plank kan niet
      // (lengte langs x): daarom als blok in tafelstand en in bankstand als deel met de juiste oriëntatie
      for (let i = 0; i < 3; i++) {
        const y0 = Ty0 + i * (wz + sp);
        const P4 = [[y0, zT - tz], [y0 + wz, zT - tz], [y0 + wz, zT], [y0, zT]].map(([y, z]) => Q(y, z));
        const nW = (() => { const a2 = Q(y0, zT), o2 = Q(y0, zT - tz); const L = Math.hypot(a2[0] - o2[0], a2[1] - o2[1]); return dirW([0, (a2[0] - o2[0]) / L, (a2[1] - o2[1]) / L]); })();
        const onder = [W(-X, ...P4[0]), W(X, ...P4[0]), W(X, ...P4[1]), W(-X, ...P4[1])];
        b.deel({ naam: 'Bladplank', zicht: 'boven', doorsnede: plank, poly: onder, n: nW, as: dirW([1, 0, 0]), lengte: 2 * X, opmerking: 'randen afronden; in bankstand de rugleuning' });
        for (const xk of [X - 22.5, -(X - 22.5), ...(X >= 600 ? [0] : [])]) for (const f of [0.28, 0.72]) {
          const q = Q(y0 + f * wz, zT - tz - 70), r2 = Q(y0 + f * wz, zT - tz);
          b.schroef({ pos: W(xk, ...q), dir: dirW([0, (r2[0] - q[0]) / 70, (r2[1] - q[1]) / 70]), door: 70, ontvang: tz, inslag: 22, type: 'konstruktionsskruv5', label: 'klamp–bladplank (van onderaf)' });
        }
      }
      for (const xk of [X - 45, -X, ...(X >= 600 ? [-22.5] : [])]) {
        deel('Bladklamp', '45x70', xk, xk + 45, [[Ty0 + 20, zT - tz - 70], [Ty0 + Bp - 20, zT - tz - 70], [Ty0 + Bp - 20, zT - tz], [Ty0 + 20, zT - tz]], [1, 0], Bp - 40, { zicht: 'boven' });
      }
      // klaparmen aan de buitenkant, van draaipunt tot de klamp
      const { u, L } = armAs(0);
      const nrm = [-u[1], u[0]];
      for (const sx of [1, -1]) {
        const xo = sx > 0 ? X : -X - 45;
        const A2 = (t, q) => [P[0] + u[0] * t + nrm[0] * q, P[1] + u[1] * t + nrm[1] * q];
        // afgeronde koppen (halve cirkel R 47,5 om het draaipunt en om het laatste boutgat): geen scherpe hoeken
        const R = 47.5, cB = L + 12.5, boog = (tc, a0) => Array.from({ length: 9 }, (_, i) => { const a = a0 + (i * Math.PI) / 8; return A2(tc + R * Math.cos(a), R * Math.sin(a)); });
        deel('Klaparm', '45x95', xo, xo + 45, [...boog(cB, -Math.PI / 2), ...boog(0, Math.PI / 2)], u, L + 12.5 + 2 * R, { opmerking: 'beide koppen rond (R 47,5, decoupeerzaag + schuren); gaten Ø11: draaipunt in het hart van de ene kop, 2 voor de klamp' });
        b.bout({ pos: W(sx > 0 ? X + 45 : -X - 45, P[0], P[1]), dir: dirW([-sx, 0, 0]), klem: 90, d: 10, label: 'draaibout (borgmoer, 2 sluitringen)' });
        for (const t of [L - 35, L + 15]) { const q = Q(...A2(t, 0)); b.bout({ pos: W(sx > 0 ? X + 45 : -X - 45, ...q), dir: dirW([-sx, 0, 0]), klem: 90, d: 10, label: 'klaparm–klamp' }); }
      }
      b.eind();
    }

    // ---- sterkte & stabiliteit ----
    b.buiging({ naam: 'Bladplank (tafel, 50 kg op het midden)', L: X >= 600 ? X - 22.5 : 2 * X - 45, t: tz, w: wz, n: 1, P: 500 });
    b.buiging({ naam: 'Zitplank (persoon 100 kg)', L: 2 * X - 90, t: tz, w: wz, n: 2, P: 1000 });
    b.buiging({ naam: 'Klaparm (leunen op de tafelrand)', L: 250, t: 95, w: 45, n: 1, P: 800, soort: 'uitkraging' });
    b.melding('info', 'Omklappen: blad aan de tafelrand optillen tot de arm op de aanslag achter de zitting rust (bankstand), of terug naar voren tot op de aanslag op de voorpoot (tafelstand). Klem geen vingers tussen arm en poot.');
    b.maat('zij', [0, -Ds, 0], [0, 2 * midden + Ds, 0], 'h', 'onder', 0);
    b.maat('zij', [0, -Ds, 0], [0, -Ds, Hs], 'v', 'links', 0);
    b.maat('voor', [-X - 45, 0, 0], [X + 45, 0, 0], 'h', 'onder', 0);
    b.infoRegel('Stand', p.stand === 'bank' ? '2 banken met rugleuning (15°)' : `picknicktafel: blad ${Math.round(2 * Bp)} × ${2 * X} mm op ${zT} mm`);
    b.infoRegel('Draaipunt', `${Math.round(-P[0])} mm achter de voorkant zitting, ${Math.round(P[1])} mm hoog; draaihoek 105°`);
    b.stap('Zaag alle delen (zaaglijst). Klaparmen: 2 gaten voor de klamp en het draaigat precies volgens de tekening (gebruik de eerste als mal).');
    b.stap('Maak per bank twee zijframes (voorpoot, draaipost, achterpoot, zitregel; slotbouten) en verbind ze met de langsregels en hoekklossen. Zitplanken van onderaf vastschroeven.');
    b.stap('Blad: planken van onderaf op de klampen schroeven. Arm met 2 slotbouten aan de buitenste klampen.');
    b.stap('Hang het blad met de draaibout (borgmoer, sluitringen aan beide kanten van de arm) aan de draaipost. Schroef de aanslagklossen zó dat de arm in de tafelstand horizontaal ligt en in de bankstand 15° achterover.');
  },
};
