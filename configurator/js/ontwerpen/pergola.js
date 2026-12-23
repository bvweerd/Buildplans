// Pergola en spaljé (latwerk met afdeklijst).
import { binnen as binnenDeel, knip, norm } from '../kern/geo.js';
import { korbeel } from '../bouwstenen/schoor.js';
import { HOUT_BUITEN, HOUT_BUITEN_PANEL, afwerkingParameter, bevMatParameter, getal, houtsoortParameter } from '../bouwstenen/parameters.js';

// ===================================================================== pergola
export const pergola = { // #35
  id: 'pergola', naam: 'Pergola', sv: 'Pergola', categorie: 'Tuin & terras', buiten: true,
  beschrijving: 'Vrijstaande pergola: palen 95×95, dubbele bovenbalken 45×195 aan weerszijden van de palen (slotbouten), liggers 45×145 erop, korbelen (schoren) van 45° tegen scheefstand.',
  parameters: [
    { id: 'lengte', label: 'Lengte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 2000, max: 5000, stap: 50, standaard: 3000 },
    { id: 'diepte', label: 'Diepte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 1800, max: 3600, stap: 50, standaard: 2800 },
    { id: 'hoogte', label: 'Vrije hoogte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 2100, max: 2700, stap: 10, standaard: 2300 },
    { id: 'liggerAfstand', label: 'Afstand liggers', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 300, max: 800, stap: 10, standaard: 500 },
    houtsoortParameter(HOUT_BUITEN), bevMatParameter('varmforzinkad'),
    afwerkingParameter('geen'),
  ],
  groepen: (p) => HOUT_BUITEN[p.materiaal].groepen,
  bouw(p, b) {
    const L = p.lengte, D = p.diepte, Hv = p.hoogte;
    const paal = '95x95', pw = 95, balk = '45x195', ligger = '45x145', schoor = '45x95';
    const zP = Hv;                                           // onderkant bovenbalken
    const hb = 195, zT = zP + hb;                            // palen lopen door tot de bovenkant van de balken
    const nVeld = Math.max(1, Math.ceil((L - 2 * pw) / 3200));
    const xs = Array.from({ length: nVeld + 1 }, (_, i) => -L / 2 + 300 + (i * (L - 600 - pw)) / nVeld);
    const ys = [-D / 2 + 300, D / 2 - 300 - pw];
    // dubbele bovenbalk: aan weerszijden van de palen, met 2 slotbouten M10 door balk–paal–balk (zoals een timmerman
    // een pergola bouwt; geen hoekijzers). Korbelen van paalhout tussen de twee balken, ook gebout.
    const bout = (pos, dir, label) => b.bout({ pos, dir, klem: 45 + pw + 45, d: 10, label });
    for (const y0 of ys) {
      b.begin('Lengteframe', `palen + 2 balken ${balk.replace('x', ' × ')} aan weerszijden, slotbouten M10; korbelen ertussen (op de grond in elkaar zetten, dan rechtop)`);
      for (const x0 of xs) b.blok({ naam: 'Paal', doorsnede: paal, min: [x0, y0, 0], max: [x0 + pw, y0 + pw, zT], opmerking: 'bovenkant gelijk met de balken; kopse kant iets afschuinen (water)' });
      for (const [yb, naam] of /** @type {[number, string][]} */ ([[y0 - 45, 'Bovenbalk'], [y0 + pw, 'Bovenbalk']])) b.blok({ naam, doorsnede: balk, afschuin: { richting: [0, 0, -1], maat: 60 }, min: [-L / 2, yb, zP], max: [L / 2, yb + 45, zT], opmerking: 'uiteinden schuin of rond afwerken' });
      for (const x0 of xs) for (const z of [zP + 45, zT - 70]) bout([x0 + pw / 2, y0 - 45, z], [0, 1, 0], 'balk–paal–balk');
      // korbelen in het XZ-vlak naar beide kanten van elke paal (waar de balk doorloopt), 95 × 95 tussen de balken
      for (const x0 of xs) for (const kant of [-1, 1]) {
        const xFace = kant > 0 ? x0 + pw : x0;
        // reikwijdte: tot 650, maar twee korbelen in één veld raken elkaar niet
        const reach = Math.min(650, ((L - 600 - pw) / nVeld - pw) / 2 - 40), h45 = pw * Math.SQRT2;
        if ((kant < 0 && xFace - reach - 100 < -L / 2) || (kant > 0 && xFace + reach + 100 > L / 2)) continue;
        const P = (dx, z) => [xFace + kant * dx, y0, z];
        korbeel(b, { naam: 'Korbeel (schoor)', maat: paal, hoek: P(0, zT), paal: [0, 0, -1], balk: [kant, 0, 0], r: reach, n: [0, 1, 0], opmerking: 'paalhout; één uiteinde verticaal, één horizontaal (gelijk met de bovenkant balk)' });
        b.schroef({ paar: true, pos: [kant > 0 ? x0 : x0 + pw, y0 + pw / 2, zT - reach + h45 / 2], dir: [kant, 0, 0], door: pw, ontvang: 80, inslag: 60, type: 'konstruktionsskruv6', label: 'paal–korbeel' });
        bout([xFace + kant * (reach - h45 / 2 - 80), y0 - 45, zT - 80], [0, 1, 0], 'balk–korbeel–balk');
      }
      b.eind();
    }
    // dwarsregel per palenrij (portaal) + korbelen in het dwarsvlak: stijfheid in de diepte
    const yi0 = ys[0] + pw + 45, yi1 = ys[1] - 45;
    for (const x0 of xs) {
      const xr = x0 + (pw - 45) / 2, zd = zP - 145;
      b.blok({ naam: 'Dwarsregel', doorsnede: ligger, min: [xr, ys[0] + pw, zd], max: [xr + 45, ys[1], zP] });
      for (const [yy, d] of [[ys[0], 1], [ys[1] + pw, -1]]) for (const dz of [-35, 35]) b.schroef({ pos: [x0 + pw / 2, yy, zd + 72.5 + dz], dir: [0, d, 0], door: pw, ontvang: 80, inslag: 45, type: 'konstruktionsskruv6', label: 'paal–dwarsregel' });
      for (const kant of [1, -1]) {
        const yFace = kant > 0 ? ys[0] + pw : ys[1];
        const reach = 450, bs = 95, h45 = bs * Math.SQRT2;
        const Q = (dy, z) => [xr, yFace + kant * dy, z];
        korbeel(b, { naam: 'Korbeel dwars', maat: schoor, hoek: Q(0, zd), paal: [0, 0, -1], balk: [0, kant, 0], r: reach, n: [1, 0, 0], opmerking: 'één uiteinde verticaal, één horizontaal' });
        b.schroef({ pos: [xr + 22.5, kant > 0 ? ys[0] : ys[1] + pw, zd - reach + h45 / 2], dir: [0, kant, 0], door: pw, ontvang: 80, inslag: 45, type: 'konstruktionsskruv6', label: 'paal–korbeel' });
        // bovenaan van boven door de dwarsregel in het korbeel (vóór de liggers erop gaan)
        b.schroef({ pos: [xr + 22.5, yFace + kant * (reach - h45 / 2), zP], dir: [0, 0, -1], door: 145, ontvang: 80, inslag: 50, type: 'konstruktionsskruv6', label: 'dwarsregel–korbeel (van boven)' });
      }
    }
    void yi0; void yi1;
    // liggers dwars op de balken
    const nL = Math.max(2, Math.floor((L - 45) / p.liggerAfstand) + 1);
    for (let i = 0; i < nL; i++) {
      const x0 = -L / 2 + (i * (L - 45)) / (nL - 1);
      b.blok({ naam: 'Ligger', doorsnede: ligger, afschuin: { richting: [0, 0, -1], maat: 45 },  min: [x0, -D / 2, zT], max: [x0 + 45, D / 2, zT + 145], opmerking: 'uiteinden schuin of rond afwerken' });
      for (const y0 of ys) for (const yb of [y0 - 22.5, y0 + pw + 22.5]) b.schroef({ pos: [x0 + 22.5, yb, zT + 145], dir: [0, 0, -1], door: 145, ontvang: 195, inslag: 50, type: 'konstruktionsskruv6', label: 'ligger–balk' });
    }
    const veld = (L - 600 - pw) / nVeld;
    b.buiging({ naam: 'Bovenbalk dubbel (liggers + 1 persoon onderhoud)', L: veld, t: 195, w: 45, n: 2, P: 1000, consequence: 'high' });
    b.buiging({ naam: 'Ligger (overspanning + uitkraging)', L: D - 600 - pw, t: 145, w: 45, n: 1, P: 1000, consequence: 'high' });
    b.melding('info', 'Palen op betonpoeren of grondschroeven met paalvoet (stolpsko). Een pergola vangt veel wind als er klimplanten of doek op komen – korbelen niet weglaten.');
    b.maat('voor', [-L / 2, 0, 0], [L / 2, 0, 0], 'h', 'onder', 0);
    b.maat('voor', [-L / 2, 0, 0], [-L / 2, 0, zT + 145], 'v', 'links', 0);
    b.maat('voor', [-L / 2, 0, 0], [-L / 2, 0, zP], 'v', 'links', 1);
    b.maat('zij', [0, -D / 2, 0], [0, D / 2, 0], 'h', 'onder', 0);
    b.infoRegel('Buitenmaat (L × D × H)', `${L} × ${D} × ${zT + 145} mm`);
    b.stap('Leg per rij de palen op de grond en klem de twee bovenbalken aan weerszijden (bovenkant gelijk met de palen); boor door balk–paal–balk en zet vast met 2 slotbouten M10 per paal.');
    b.stap('Zet de korbelen (paalhout, 45°) tussen de twee balken: onder tegen de paal geschroefd, boven met een slotbout door balk–korbeel–balk. Richt het frame op, op poeren of grondschroeven, waterpas en in lijn.');
    b.stap('Schroef de dwarsregels tussen de palen en de dwarse korbelen eronder (van boven door de dwarsregel).');
    b.stap('Leg de liggers op gelijke afstand en schroef ze van bovenaf op de balken.');
  },
};
// ===================================================================== spaljé
export const spalje = { // #36
  id: 'spalje', naam: 'Spaljé / plantenscherm', sv: 'Spaljé', categorie: 'Tuin & terras', buiten: true,
  beschrijving: 'Scherm met ruitvormig latwerk tussen twee palen, met afdekregel. Voor klimplanten of als zichtscherm.',
  parameters: [
    { id: 'breedte', label: 'Breedte (palen buitenkant)', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 600, max: 1800, stap: 10, standaard: 1200 },
    { id: 'hoogte', label: 'Hoogte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 1000, max: 2000, stap: 10, standaard: 1800 },
    { id: 'ruit', label: 'Afstand latten', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 100, max: 250, stap: 10, standaard: 150, hint: 'hart-op-hart, haaks op de latten' },
    houtsoortParameter(HOUT_BUITEN_PANEL), bevMatParameter('varmforzinkad'),
    afwerkingParameter('geen'),
  ],
  groepen: (p) => HOUT_BUITEN_PANEL[p.materiaal].groepen,
  bouw(p, b) {
    const X = p.breedte / 2, H = p.hoogte, paal = '95x95', pw = 95, regel = '45x70', lat = '28x45';
    const pf = -pw / 2;                                    // voorkant palen; regels en latwerk daar gelijk mee
    const hb = 100;                                        // onderregel vrij van de grond
    const zOnder = hb, zBoven = H - 45;                    // onderregel z [hb, hb+45], bovenregel z [H-45, H]
    for (const s of [1, -1]) {
      const x0 = s > 0 ? X - pw : -X;
      b.blok({ naam: 'Paal', doorsnede: paal, min: [x0, -pw / 2, 0], max: [x0 + pw, pw / 2, H] });
    }
    // regels (70 in de diepte, 45 hoog) tussen de palen, voorkant gelijk met de palen
    for (const [naam, z0] of /** @type {[string, number][]} */ ([['Onderregel', zOnder], ['Bovenregel', zBoven]])) {
      b.blok({ naam, doorsnede: regel, min: [-X + pw, pf, z0], max: [X - pw, pf + 70, z0 + 45] });
      for (const s of [1, -1]) for (const dy of [15, 55]) b.schroef({ pos: [s * X, pf + dy, z0 + 22.5], dir: [-s, 0, 0], door: pw, ontvang: 300, inslag: 80, type: 'konstruktionsskruv6', label: 'paal–regel' });
    }
    // afdekregel op de palen (dekt ook het latwerk af)
    const yAf0 = pf - 84 - 10, yAf1 = yAf0 + 145;                // steekt 10 mm voor de afdeklijst uit
    b.blok({ naam: 'Afdekregel', doorsnede: '45x145', min: [-X - 30, yAf0, H], max: [X + 30, yAf1, H + 45], opmerking: 'kopse kanten schuin afzagen, bovenkant afronden' });
    for (const s of [1, -1]) for (const dy of [-35, -8]) b.schroef({ pos: [s * (X - pw / 2), dy, H + 45], dir: [0, 0, -1], door: 45, ontvang: 200, inslag: 70, type: 'konstruktionsskruv6', label: 'afdekregel–paal' });
    // latwerk: twee lagen diagonale latten vóór het frame; latten lopen 25 mm over palen en regels door
    const xa = -X + pw - 25, xb = X - pw + 25, za = zOnder + 20, zb = zBoven + 25;
    const rechthoek = [[xa, za], [xb, za], [xb, zb], [xa, zb]];
    const d = p.ruit, half = 22.5;
    const lagen = [{ y0: pf - 28, richting: [1, 1] }, { y0: pf - 56, richting: [1, -1] }];
    const middens = [], laag2 = [];
    const binnen = (x, z) => x >= xa - 0.1 && x <= xb + 0.1 && z >= za - 0.1 && z <= zb + 0.1;
    for (const [li, laag] of lagen.entries()) {
      const r = norm([laag.richting[0], 0, laag.richting[1]]);
      const dir2 = [laag.richting[0] / Math.SQRT2, laag.richting[1] / Math.SQRT2];
      const nrm = [laag.richting[1] / Math.SQRT2, -laag.richting[0] / Math.SQRT2];   // haaks op de lat (2D: x, z)
      const proj = rechthoek.map((q) => nrm[0] * q[0] + nrm[1] * q[1]);
      const cMin = Math.min(...proj), cMax = Math.max(...proj);
      const lijst = [];
      for (let c = Math.ceil(cMin / d) * d; c <= cMax; c += d) {
        let poly = knip(rechthoek, nrm, c + half);
        poly = knip(poly, [-nrm[0], -nrm[1]], -(c - half));
        if (poly.length < 3) continue;
        const langs = poly.map((q) => q[0] * dir2[0] + q[1] * dir2[1]);
        const L = Math.max(...langs) - Math.min(...langs);
        if (L < 120) continue;
        const deel = b.deel({ naam: 'Lat latwerk', doorsnede: lat, poly: poly.map(([x, z]) => [x, laag.y0, z]), n: [0, 1, 0], as: r, lengte: L, hoekA: 45, hoekB: 45, opmerking: 'uiteinden 45°' });
        if (li === 1) laag2.push({ deel, poly });
        lijst.push({ c });
        if (li === 0) {
          // middellijn binnen de rechthoek: uiteinden op palen/regels vastzetten
          // hoekstukjes: de middellijn kan buiten de rechthoek vallen; neem dan het midden van het stukje zelf
          const cm = proj.length && poly.reduce((s2, q) => s2 + q[0] * nrm[0] + q[1] * nrm[1], 0) / poly.length;
          const cc = Math.abs(cm - c) > 1 ? cm : c;
          const P = (l) => [cc * nrm[0] + l * dir2[0], cc * nrm[1] + l * dir2[1]];
          const ls = [];
          for (let l = -5000; l <= 5000; l += 2) { const [x, z] = P(l); if (binnen(x, z)) ls.push(l); }
          if (!ls.length) continue;
          for (const l of [ls[0] + 14, ls[ls.length - 1] - 14]) {
            const [x, z] = P(l);
            const opFrame = x < -X + pw - 2 || x > X - pw + 2 || z < zOnder + 43 || z > zBoven + 2;
            if (opFrame) b.schroef({ vanAchter: true, pos: [x, laag.y0, z], dir: [0, 1, 0], door: 28, ontvang: 45, inslag: 20, type: 'trallskruv', label: 'lat–frame' });
          }
        }
      }
      middens.push(lijst);
    }
    // tweede laag op de kruispunten vastzetten
    let kruis = 0;
    const [A, B2] = middens;
    const n1 = [1 / Math.SQRT2, -1 / Math.SQRT2], n2 = [-1 / Math.SQRT2, -1 / Math.SQRT2];
    const det = n1[0] * n2[1] - n1[1] * n2[0];
    for (const a of A) for (const bb of B2) {
      const x = (a.c * n2[1] - n1[1] * bb.c) / det, z = (n1[0] * bb.c - a.c * n2[0]) / det;
      if (x > xa + 10 && x < xb - 10 && z > za + 10 && z < zb - 10) { b.schroef({ vanAchter: true, pos: [x, pf - 56, z], dir: [0, 1, 0], door: 28, ontvang: 28, inslag: 18, type: 'trallskruv', label: 'lat–lat (kruispunt)' }); kruis++; }
    }
    // hoekstukjes van de tweede laag zonder kruispunt: vastzetten waar ze over een lat van de eerste laag liggen
    for (const { deel, poly } of laag2) {
      const heeft = b.bevestiging.some((f) => f.pos && binnenDeel(deel, [f.pos[0], f.pos[1] + 1, f.pos[2]]));
      if (heeft) continue;
      const cx = poly.reduce((a, q) => a + q[0], 0) / poly.length, cz = poly.reduce((a, q) => a + q[1], 0) / poly.length;
      const kand = [[cx, cz]];
      const xs2 = poly.map((q) => q[0]), zs2 = poly.map((q) => q[1]);
      for (let x = Math.min(...xs2) + 8; x < Math.max(...xs2) - 8; x += 8) for (let z = Math.min(...zs2) + 8; z < Math.max(...zs2) - 8; z += 8) kand.push([x, z]);
      const p1 = kand.find(([x, z]) => binnenDeel(deel, [x, pf - 56 + 14, z], -6) && b.delen.some((e) => e !== deel && e.naam === 'Lat latwerk' && binnenDeel(e, [x, pf - 28 + 14, z], -6)));   // ≥ 6 mm van de randen
      if (p1) b.schroef({ vanAchter: true, pos: [p1[0], pf - 56, p1[1]], dir: [0, 1, 0], door: 28, ontvang: 28, inslag: 18, type: 'trallskruv', label: 'lat–lat (hoekstukje)' });
      else b.verwijder(deel);   // ligt nergens op: weglaten (klein hoekje blijft open)
    }
    // afdeklijst rondom over de latuiteinden (verstek op de hoeken): een strakke rand zoals bij een gekocht spalier
    {
      const yl = pf - 84, o0 = [xa - 10, za - 10, xb + 10, zb + 10], i0 = [xa + 35, za + 35, xb - 35, zb - 35];
      const stuk = (naam, pts, as, L) => b.deel({ naam, doorsnede: lat, poly: pts.map(([x, z]) => [x, yl, z]), n: [0, 1, 0], as, lengte: L, hoekA: 45, hoekB: 45, opmerking: 'verstek 45°, dekt de latuiteinden af' });
      stuk('Afdeklijst onder', [[o0[0], o0[1]], [o0[2], o0[1]], [i0[2], i0[1]], [i0[0], i0[1]]], [1, 0, 0], o0[2] - o0[0]);
      stuk('Afdeklijst boven', [[i0[0], i0[3]], [i0[2], i0[3]], [o0[2], o0[3]], [o0[0], o0[3]]], [1, 0, 0], o0[2] - o0[0]);
      stuk('Afdeklijst zijkant', [[o0[0], o0[1]], [i0[0], i0[1]], [i0[0], i0[3]], [o0[0], o0[3]]], [0, 0, 1], o0[3] - o0[1]);
      stuk('Afdeklijst zijkant', [[o0[2], o0[1]], [o0[2], o0[3]], [i0[2], i0[3]], [i0[2], i0[1]]], [0, 0, 1], o0[3] - o0[1]);
      // RVS-schroeven verzonken door lijst en beide latlagen in palen en regels (om de ± 400 mm)
      // schroefplek: waar beide latlagen onder de lijst liggen (niet in een ruitopening)
      const latten = b.delen.filter((e) => e.naam === 'Lat latwerk');
      const opLat = (x, z) => [pf - 42, pf - 14].every((y) => latten.some((e) => binnenDeel(e, [x, y, z], -4)));
      // zoek in de strook onder de lijst (2D) een plek boven een kruispunt van beide lagen, dicht bij het doel
      const zoekPlek = (x, z, as) => {
        const band = as === 'x' ? (z < (za + zb) / 2 ? [za - 2, za + 27, zOnder + 4, zOnder + 41] : [zb - 27, zb + 2, zBoven + 4, zBoven + 41]) : [0, 0, 0, 0];
        for (let k = 0; k < 260; k += 3) for (const sg of [1, -1]) for (let t = -10; t <= 10; t += 2) {
          const q = as === 'x' ? [x + sg * k, z + t] : [x + t, z + sg * k];
          if (as === 'x' && (q[1] < Math.max(band[0], band[2]) || q[1] > Math.min(band[1], band[3]))) continue;
          if (opLat(...q)) return q;
        }
        return null;
      };
      for (const s2 of [1, -1]) { const n = Math.max(2, Math.round((zb - za) / 400)); for (let i = 0; i <= n; i++) { const q = zoekPlek(s2 * (X - pw + 2), za + 40 + (i * (zb - za - 80)) / n, 'z'); if (q) b.schroef({ pos: [q[0], yl, q[1]], dir: [0, 1, 0], door: 84, ontvang: pw, inslag: 25, type: 'trallskruv', label: 'afdeklijst–paal (RVS, verzonken)' }); } }
      // plus RVS-nagels + buitenlijm op het latwerk, om de ± 250 mm (houdt de lijst ook tussen de schroeven strak)
      for (const [x0, z0, x1, z1] of [[xa + 12, za + 12, xb - 12, za + 12], [xa + 12, zb - 12, xb - 12, zb - 12], [xa + 12, za + 12, xa + 12, zb - 12], [xb - 12, za + 12, xb - 12, zb - 12]]) {
        const n = Math.max(2, Math.round(Math.hypot(x1 - x0, z1 - z0) / 250));
        for (let i = 0; i <= n; i++) b.gat({ pos: [x0 + (i * (x1 - x0)) / n, yl, z0 + (i * (z1 - z0)) / n], dir: [0, 1, 0], d: 2, L: 28 + 28, label: 'RVS-nagel + buitenlijm (afdeklijst op het latwerk)' });
        b.lijmLijn([x0, yl + 28, z0], [x1, yl + 28, z1]);
      }
      b.lijmen(1);
      for (const z of [zOnder + 22.5, zBoven + 22.5]) { const n = Math.max(2, Math.round((xb - xa) / 400)); for (let i = 0; i <= n; i++) { const q = zoekPlek(xa + 80 + (i * (xb - xa - 160)) / n, z, 'x'); if (q) b.schroef({ pos: [q[0], yl, q[1]], dir: [0, 1, 0], door: 84, ontvang: 70, inslag: 25, type: 'trallskruv', label: 'afdeklijst–regel (RVS, verzonken)' }); } }
    }
    for (const s2 of [1, -1]) b.beslag({ id: 'fotplatta', pos: [s2 * (X - pw / 2), 0, 0], n: [0, 0, -1], as: [1, 0, 0], maat: [120, 120, 6], kleur: '#555', label: 'voetplaat', toelichting: 'palen verankeren (of paalpunt/stolpsko, of 60 cm in de grond met grind)' });
    b.buiging({ naam: 'Paal (wind op het scherm)', L: H, t: pw, w: pw, n: 1, P: 0.5 * (2 * X) * H * 1e-6 * 300, soort: 'uitkraging', consequence: 'high' });
    b.maat('voor', [-X - 30, 0, H + 45], [X + 30, 0, H + 45], 'h', 'boven', 0);
    b.maat('voor', [-X, 0, 0], [-X, 0, H + 45], 'v', 'links', 0);
    b.maat('zij', [0, yAf0, H + 45], [0, pw / 2, H + 45], 'h', 'boven', 0);
    b.infoRegel('Buitenmaat', `${2 * X + 60} × ${Math.round(pw / 2 - yAf0)} × ${H + 45} mm`);
    b.infoRegel('Latwerk', `2 lagen 28 × 45 onder 45°, hart-op-hart ${d} mm, ${kruis} kruispunten`);
    b.stap('Zaag palen, regels en afdekregel. Maak het frame plat op de grond: regels tussen de palen (2 constructieschroeven per eind).');
    b.stap('Leg de eerste laag latten onder 45° over het frame (begin met een lat door een hoek, gebruik een afstandsklos), zaag de uiteinden af gelijk met de rand en schroef ze op het frame.');
    b.stap('Leg de tweede laag haaks op de eerste en zet elk kruispunt vast (schroefje of RVS-niet + buitenlijm).');
    b.stap('Afdeklijst: zaag vier latten met verstek en schroef ze rondom over de latuiteinden (RVS, verzonken). Schroef de afdekregel op de palen, zet het scherm overeind en veranker de palen.');
  },
};

/** De ontwerpen in dit bestand (voor het register in index.js). */
export const ontwerpen = [pergola, spalje];
