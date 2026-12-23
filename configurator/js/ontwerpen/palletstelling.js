// Open stelling voor opbergboxen in de stijl van een palletstelling:
//  - zijframes: twee staanders (voor/achter) met een zigzag van schoren op de buitenkant, zoals de staanderframes
//    van een palletstelling; tussen de vakken losse staanderparen;
//  - per niveau een ligger voor en achter, op de buitenkant van de staanders en met slotbouten vastgezet,
//    doorlopend over de hele breedte;
//  - legborden: per vak uitneembaar, dekplanken van voor naar achter van onderaf op twee klampen geschroefd die
//    net achter de liggers vallen; het bovenblad zit vast (van onderaf door hoekbalkjes tegen de liggers);
//  - achterschoren in een V (breed: W) over de achterste liggers tegen scheeftrekken in de breedte.
// Vakmaten volgen uit de gekozen box (bouwstenen/boxen.js).
import { parseMaat } from '../kern/catalogus.js';
import { assen, hoekbalkje, verdeling } from '../bouwstenen/basis.js';
import { past, blijvend, MAXL } from '../bouwstenen/balk.js';
import { afwerkingParameter } from '../bouwstenen/parameters.js';
import { boxParameters, boxVak, boxInfo } from '../bouwstenen/boxen.js';

const HMAX = 2400, BMAX = MAXL;                // breedte: liggers in één stuk (langste standaardlengte min zaagverlies)
const SY = 45;                                  // staanderdikte in de diepte (liggers en schoren erop)
const TL = 45;                                  // liggerdikte
const SCHOOR = '21x95';                         // schoren van de frames en de achterschoor
const VLOER = 60;                               // onderste ligger boven de vloer
const LIGGERS = ['45x95', '45x120', '45x145'];

/** @type {import('../typen').Ontwerp} */
export default {
  id: 'palletstelling', naam: 'Palletstelling voor boxen', sv: 'Pallställ i trä för förvaringslådor', categorie: 'Opbergen', buiten: false,
  beschrijving: 'Open stelling zoals een palletstelling: staanderframes met schoren, liggers voor en achter met slotbouten, legborden van dekplanken. Op maat van IKEA SAMLA-boxen.',
  parameters: [
    ...boxParameters(),
    { id: 'kolommen', label: 'Vakken naast elkaar', groep: 'Indeling', type: 'getal', min: 1, max: 6, stap: 1, standaard: 2 },
    { id: 'rijen', label: 'Rijen boxen boven elkaar', groep: 'Indeling', type: 'getal', min: 1, max: 8, stap: 1, standaard: 4 },
    { id: 'staander', label: 'Staanders', groep: 'Materiaal', type: 'keuze', standaard: '45x95', opties: [{ waarde: '45x95', label: '45 × 95 mm (95 breed aan de voorkant)' }, { waarde: '45x120', label: '45 × 120 mm (robuuster)' }] },
    { id: 'dek', label: 'Dekplanken', groep: 'Materiaal', type: 'keuze', standaard: '21x95', opties: [{ waarde: '21x95', label: '21 × 95 mm geschaafd' }, { waarde: '21x118', label: '21 × 118 mm geschaafd' }, { waarde: '45x95', label: '45 × 95 mm constructiehout (zware boxen, diep)' }] },
    afwerkingParameter('geen'),
  ],
  groepen: () => ['konstruktionsvirke', 'planhyvlat'],
  bevMat: () => 'forzinkad',
  bouw(p, b) { bouwPalletstelling(p, b); },
};

function bouwPalletstelling(p, b) {
  const { x, bw, cw, hr, d, q } = boxVak(p);
  const sX = parseMaat(p.staander).w;           // breedte van de staander aan de voorkant
  const { t: tp, w: wp } = parseMaat(p.dek);

  // ---- ligger: de lichtste die het vak overspant (halve last per ligger) ----
  const Lv = cw + sX;                            // hart–hart staanders
  const qL = q / 2;
  const ligger = LIGGERS.find((m) => past(parseMaat(m).w, TL, Lv, qL, 1.5, blijvend(parseMaat(m).w, TL))) ?? LIGGERS[LIGGERS.length - 1];
  const hL = parseMaat(ligger).w;

  // ---- maten: breedte, diepte, hoogte ----
  const breedteBij = (k) => (k + 1) * sX + k * cw;
  let K = p.kolommen;
  while (K > 1 && breedteBij(K) > BMAX) K--;
  if (breedteBij(K) > BMAX) { b.melding('fout', `Eén vak met ${p.perVak} × ${x.naam} wordt ${Math.round(breedteBij(1))} mm breed: minder boxen per vak.`); b.afbreken(); return; }
  if (K < p.kolommen) b.aangepast(`Vakken naast elkaar begrensd op ${K}: met ${p.kolommen} wordt de stelling breder dan 5,4 m (langste ligger).`);
  const B = breedteBij(K), X = B / 2;
  const D = Math.max(d, 2 * (TL + SY) + 120);    // buitenmaat over de liggers = diepte van het legbord
  const Y = D / 2;
  const zDek0 = VLOER + hL;                      // onderkant onderste legbord
  const steek = tp + hr + hL;                    // van legbord tot legbord
  // altijd een bovenblad op de bovenste liggers: anders steken de staanders als losse stompjes boven de boxen uit
  const nDek = (R) => R + 1;
  const hoogte = (R) => zDek0 + R * steek + tp;
  let R = p.rijen;
  while (R > 1 && hoogte(R) > HMAX) R--;
  if (R < p.rijen) b.aangepast(`Rijen begrensd op ${R}: met ${p.rijen} rijen ${x.naam} wordt de stelling hoger dan 2,4 m.`);
  const H = hoogte(R), N = nDek(R);
  const zDek = (i) => zDek0 + i * steek;          // onderkant legbord i (= bovenkant liggers)
  const frameX = Array.from({ length: K + 1 }, (_, j) => -X + j * (sX + cw));   // linkerkant staanderpaar j
  const yF = -Y + TL, yB = Y - TL - SY;           // voorkant voorste / achterste staander
  const Hs = zDek(N - 1);                          // staanders tot onder het bovenblad

  // ---- zijframes en tussenstaanders ----
  for (const [j, x0] of frameX.entries()) {
    const eind = j === 0 || j === K;
    if (eind) b.begin(`Zijframe ${j === 0 ? 'links' : 'rechts'}`, 'twee staanders met een zigzag van schoren op de buitenkant; plat op de vloer in elkaar zetten');
    for (const y0 of [yF, yB]) b.blok({ naam: 'Staander', doorsnede: p.staander, min: [x0, y0, 0], max: [x0 + sX, y0 + SY, Hs], opmerking: 'bovenkant haaks en vlak (afdekplank erop)' });
    if (eind) { schoren(b, { x: j === 0 ? x0 : x0 + sX, kant: j === 0 ? -1 : 1, y0: yF, y1: yB + SY, z0: VLOER, z1: H }); b.eind(); }
  }

  // ---- liggers voor en achter, met slotbouten aan elke staander ----
  b.begin('Liggers', `per niveau een ligger ${ligger.replace('x', ' × ')} voor en achter, met 2 slotbouten M8 aan elke staander`);
  const zBout = (zt) => [zt - 35, zt - hL + 25 + (hL - 95) / 2];   // 4d tot de belaste bovenrand, ≥ 3d tot de onderrand
  for (let i = 0; i < N; i++) {
    const zt = zDek(i);
    for (const [ya, sy, naam] of /** @type {[number, number, string][]} */ ([[-Y, 1, 'Ligger voor'], [Y - TL, -1, 'Ligger achter']])) {
      b.blok({ naam, doorsnede: ligger, min: [-X, ya, zt - hL], max: [X, ya + TL, zt], opmerking: 'kopse kanten licht afronden' });
      for (const x0 of frameX) for (const z of zBout(zt)) b.bout({ pos: [x0 + sX / 2, sy > 0 ? -Y : Y, z], dir: [0, sy, 0], klem: TL + SY, d: 8, label: 'ligger–staander' });
    }
  }
  b.eind();

  // ---- legborden: uitneembaar per vak (dekplanken op twee klampen die achter de liggers vallen); het bovenblad
  //      zit vast: dekplanken van onderaf door hoekbalkjes tegen de liggers ----
  const As = assen(b);
  const dekVerdeling = (a0, a1) => verdeling(a0, a1, wp, 4, 'gelijk');
  const KLAMP = '21x33', kh = 33, kb = 21, speel = 2;   // klamp rechtop; speling tot ligger en staander
  let dekW = wp;
  for (let i = 0; i < N; i++) for (let j = 0; j < K; j++) {
    const zt = zDek(i), xa = frameX[j] + sX, xb = frameX[j + 1];
    const boven = i === N - 1;
    if (boven) {
      b.begin('Bovenblad', 'dekplanken op de liggers, van onderaf door hoekbalkjes tegen de liggers geschroefd');
      const balkjes = [
        hoekbalkje(As, { u0: xa + 2, u1: xb - 2, v: -Y + TL, kant: 1, z: zt, buiten: false, ontvang: TL, label: 'hoekbalkje–ligger (+ lijm)' }),
        hoekbalkje(As, { u0: xa + 2, u1: xb - 2, v: Y - TL, kant: -1, z: zt, buiten: false, ontvang: TL, label: 'hoekbalkje–ligger (+ lijm)' }),
      ];
      for (const qd of dekVerdeling(xa + 2, xb - 2)) {   // 2 mm van de staanders, de afdekplank erover sluit aan
        b.blok({ naam: 'Bovenbladplank', doorsnede: p.dek, zicht: 'boven', min: [qd.a0, -Y, zt], max: [qd.a1, Y, zt + tp], rip: qd.rip, ripSneden: qd.rip ? 1 : 0, opmerking: 'kanten licht afronden' });
        const xm = (qd.a0 + qd.a1) / 2, bw2 = qd.a1 - qd.a0, dx = bw2 >= 70 ? [-bw2 / 4, bw2 / 4] : [0];
        for (const bk of balkjes) for (const ddx of dx) bk.onder(xm + ddx, { ontvang: tp, label: 'bovenbladplank–hoekbalkje (van onderaf)' });
      }
      b.eind();
      continue;
    }
    // uitneembaar legbord: ligt met de planken op de liggers, de klampen vallen er net achter (kan niet
    // verschuiven), opzij sluiten de staanders het in; optillen en schuin naar voren eruit
    b.begin('Legbord', 'uitneembaar: dekplanken van onderaf op twee klampen geschroefd; ligt los op de liggers');
    const xk0 = xa + speel + 10, xk1 = xb - speel - 10;
    const yk = [-Y + TL + speel, Y - TL - speel - kb];
    for (const y0 of yk) b.blok({ naam: 'Legbordklamp', doorsnede: KLAMP, min: [xk0, y0, zt - kh], max: [xk1, y0 + kb, zt], opmerking: 'valt 2 mm achter de ligger; kanten afronden' });
    for (const qd of dekVerdeling(xa + speel, xb - speel)) {
      b.blok({ naam: 'Dekplank', doorsnede: p.dek, zicht: 'boven', min: [qd.a0, -Y, zt], max: [qd.a1, Y, zt + tp], rip: qd.rip, ripSneden: qd.rip ? 1 : 0, opmerking: 'kanten licht afronden' });
      dekW = qd.a1 - qd.a0;
      const xm = (qd.a0 + qd.a1) / 2, dx = dekW >= 70 ? [-dekW / 4, dekW / 4] : [0];
      for (const y0 of yk) for (const ddx of dx) {
        const xs = Math.min(Math.max(xm + ddx, xk0 + 15), xk1 - 15);
        const ins = Math.max(9, Math.min(tp - 6, 25));
        b.schroef({ pos: [xs, y0 + kb / 2, zt - kh], dir: [0, 0, 1], door: kh, ontvang: tp, inslag: ins, type: 'traskruv', label: 'dekplank–klamp (van onderaf)' });
      }
    }
    b.eind();
  }

  // ---- bovenblad: afdekplank over elk staanderpaar (anders een gat tussen voor- en achterstaander) ----
  {
    const zt = zDek(N - 1), wa = sX - 4;
    const afdek = [95, 118, 120, 145].map((w) => `${tp}x${w}`).find((m) => parseMaat(m).w >= wa && b.cat.zoekDoorsnede(m, b.groepen)) ?? p.dek;
    let nDeuvel = 0;
    b.begin('Afdekplanken', 'over de staanders, op gelijmde deuvels in de kopse kant van de staanders en gelijmd op de liggers');
    for (const x0 of frameX) {
      const d = b.blok({ naam: 'Afdekplank', doorsnede: afdek, zicht: 'boven', min: [x0 + 2, -Y, zt], max: [x0 + sX - 2, Y, zt + tp], rip: parseMaat(afdek).w > wa + 0.01 ? wa : undefined, ripSneden: 1, opmerking: 'kanten licht afronden' });
      d.verlijmd = true;
      for (const ys of [yF + SY / 2, yB + SY / 2]) {
        for (const dx of [-22, 22]) b.gat({ pos: [x0 + sX / 2 + dx, ys, zt + Math.min(12, tp - 9)], dir: [0, 0, -1], d: 8, L: 40, label: 'deuvel Ø8 × 40 + lijm (afdekplank–staander)' });
        b.lijmLijn([x0 + 8, ys, zt], [x0 + sX - 8, ys, zt]);
        nDeuvel += 2;
      }
      for (const yl of [-Y + TL / 2, Y - TL / 2]) b.lijmLijn([x0 + 8, yl, zt], [x0 + sX - 8, yl, zt]);
      b.lijmen(1);
    }
    b.artikel('houtdeuvel', nDeuvel, 'deuvels Ø8 × 40 afdekplank–staander (geribbeld, met houtlijm)');
    b.eind();
  }

  // ---- achterschoren over de liggers: tegen scheeftrekken in de breedte ----
  const ankers = achterschoren(b, { X, Y, liggers: Array.from({ length: N }, (_, i) => [zDek(i) - hL, zDek(i)]) });

  // ---- sterkte ----
  const last = `${x.naam} gevuld (± ${x.kg} kg per box)`;
  b.buiging({ naam: `Ligger ${ligger.replace('x', ' × ')} (${last})`, L: Lv, t: hL, w: TL, n: 1, P: 0.625 * qL * Lv, duration: 'long' });
  const Ld = D - TL;                                // dekplank van ligger tot ligger (hart–hart)
  b.buiging({ naam: `Dekplank (${last})`, L: Ld, t: tp, w: dekW, n: 1, P: 0.625 * q * (dekW + 4), duration: 'long' });
  if (H > 1000) { b.melding('let op', `Hoge stelling: aan de muur verankeren met ${ankers.length} hoekijzers (kantelgevaar).`); b.muuranker({ kant: 1, xs: ankers, toelichting: 'stelling aan de muur, onder de bovenste ligger' }); }

  // ---- maten, info, stappen ----
  b.maat('voor', [-X, 0, H], [X, 0, H], 'h', 'boven', 0);
  b.maat('voor', [frameX[0] + sX, 0, zDek(0) + tp], [frameX[1], 0, zDek(0) + tp], 'h', 'onder', 0);
  b.maat('voor', [-X, 0, 0], [-X, 0, H], 'v', 'links', 0);
  if (N > 1) b.maat('voor', [-X, 0, zDek(0) + tp], [-X, 0, zDek(1) - hL], 'v', 'links', 1);
  b.maat('zij', [0, -Y, H], [0, Y, H], 'h', 'boven', 0);
  const nBox = K * R * p.perVak;
  b.infoRegel('Buitenmaat (B × D × H)', `${Math.round(B)} × ${Math.round(D + 21)} × ${Math.round(H)} mm (diepte met de achterschoren)`);
  b.infoRegel('Vakken', `${K} × ${R}, elk ${Math.round(cw)} breed, ${Math.round(hr)} vrij onder de ligger, ${Math.round(D)} diep`);
  b.infoRegel(...boxInfo(p, nBox, cw, hr));
  b.infoRegel('Liggers', `${ligger.replace('x', ' × ')} op zijn kant, ${N} niveaus voor en achter`);

  b.stap('Zaag staanders, liggers, schoren, klampen, hoekbalkjes en dekplanken op lengte (zaaglijst). Schuur en rond de zichtkanten licht af.');
  b.stap('Zijframes: leg twee staanders plat op de vloer op de juiste afstand, haaks, en schroef de schoren op de buitenkant (2 schroeven per kruising). De schoren maken het frame stijf.');
  b.stap('Zet de zijframes en de tussenstaanders rechtop. Klem de liggers voor en achter op de staanders, boor door ligger en staander (Ø9) en zet ze met slotbouten M8 vast; begin onderaan en controleer of alles waterpas en haaks staat.');
  b.stap('Legborden: leg per legbord de dekplanken omgekeerd op een vlakke ondergrond (4 mm spleet, een latje als mal), leg de twee klampen erop en schroef ze vast (2 schroeven per plank per klamp). Draai het legbord om en leg het op de liggers: de klampen vallen net achter de liggers.');
  b.stap('Bovenblad: lijm en schroef per vak de hoekbalkjes tegen de binnenkant van de bovenste liggers, bovenkant gelijk. Leg de dekplanken erop (4 mm spleet) en schroef ze van onderaf door de hoekbalkjes vast.');
  b.stap('Afdekplanken over de staanders: boor per staander 2 deuvelgaten Ø8 in de kopse kant en in de plank (deuvelpennen), lijm deuvels, staander- en liggerkoppen en klem de plank tot de lijm droog is.');
  b.stap('Schroef de achterschoren over de achterste liggers (2 schroeven per ligger); meet de diagonalen gelijk, dan staat de stelling haaks.');
  if (H > 1000) b.stap(`Veranker de stelling met ${ankers.length} hoekijzers aan de muur: onder de bovenste ligger, met een lange schroef door de achterschoor in de muur.`);
}

/**
 * Zigzag van schoren (plat op de buitenkant van een zijframe, x = vlak van de staanders, kant = ±1 naar buiten):
 * een regel onder en boven en daartussen diagonalen die beurtelings van voor naar achter lopen, met verticaal
 * afgezaagde uiteinden gelijk met de buitenkant van de staanders; twee schuine einden op dezelfde staander laten
 * 10 mm tussen elkaar (zoals bij een staanderframe van een palletstelling).
 */
function schoren(b, { x, kant, y0, y1, z0, z1 }) {
  const { t, w } = parseMaat(SCHOOR);
  const n = [kant, 0, 0];
  const regel = (za, naam) => {
    b.blok({ naam, doorsnede: SCHOOR, min: [kant > 0 ? x : x - t, y0, za], max: [kant > 0 ? x + t : x, y1, za + w] });
    for (const y of [y0 + 22.5, y1 - 22.5]) b.schroef({ paar: true, pos: [x + kant * t, y, za + w / 2], dir: [-kant, 0, 0], door: t, ontvang: 95, inslag: 35, type: 'traskruv', label: 'schoor–staander' });
  };
  regel(z0, 'Frameregel onder');
  regel(z1 - w, 'Frameregel boven');
  const za = z0 + w + 10, zb = z1 - w - 10, Ly = y1 - y0;
  const nS = Math.max(1, Math.round((zb - za) / (1.2 * Ly)));
  const hS = (zb - za) / nS;
  for (let s = 0; s < nS; s++) {
    // diagonaal van (yA, onderband) naar (yB, bovenband); verticale breedte van de schuine plank w' = w / cos α
    const lo = za + s * hS + (s > 0 ? 5 : 0), hi = za + (s + 1) * hS - (s < nS - 1 ? 5 : 0);
    const ga = Math.atan2(hi - lo, Ly);
    let wv = w / Math.cos(ga);
    if (wv > (hi - lo) / 2) wv = (hi - lo) / 2;
    const [ya, yb] = s % 2 === 0 ? [y0, y1] : [y1, y0];
    const poly = [[x, ya, lo], [x, ya, lo + wv], [x, yb, hi], [x, yb, hi - wv]];
    const L = Math.hypot(Ly, hi - lo - wv), hoek = +(90 - (Math.atan2(hi - lo - wv, Ly) * 180) / Math.PI).toFixed(1);
    b.deel({ naam: 'Frameschoor', doorsnede: SCHOOR, poly, n, as: [0, (yb - ya) / Ly, 0], lengte: L, hoekA: hoek, hoekB: hoek, opmerking: 'uiteinden verticaal afgezaagd, gelijk met de buitenkant van de staanders' });
    for (const [y, z] of [[ya + Math.sign(yb - ya) * 22.5, lo + wv / 2 + 4], [yb - Math.sign(yb - ya) * 22.5, hi - wv / 2 - 4]]) {
      b.schroef({ paar: true, pos: [x + kant * t, y, z], dir: [-kant, 0, 0], door: t, ontvang: 95, inslag: 35, type: 'traskruv', label: 'schoor–staander' });
    }
  }
}

/**
 * Achterschoren: plat over de achterkant van de achterste liggers, in een V (of bij een brede stelling een W):
 * de breedte in een even aantal stukken van hooguit 1,2 m, per stuk een schoor van de bovenste naar de onderste
 * ligger, beurtelings andersom, te beginnen in de buitenhoek boven. Per gekruiste ligger 2 schroeven; uiteinden
 * horizontaal, gelijk met de bovenkant van de bovenste en de onderkant van de onderste ligger. Zo gaat de stelling
 * niet scheef in de breedte, bij elke vakbreedte en vakhoogte.
 *   liggers: [[onderkant, bovenkant], …] van de achterste liggers; Y: achterkant liggers
 * Geeft per toppunt een x net onder de bovenste ligger (plek voor een muuranker, door de schoor).
 */
function achterschoren(b, { X, Y, liggers }) {
  if (liggers.length < 2) return [];                // één niveau: laag genoeg, de zijframes houden hem
  const { t, w } = parseMaat(SCHOOR);
  const lo = liggers[0][0], hi = liggers[liggers.length - 1][1], zAnker = liggers[liggers.length - 1][0] - 25;
  const n = 2 * Math.ceil((2 * X) / 2400), xk = Array.from({ length: n + 1 }, (_, k) => -X + (k * 2 * X) / n);
  const ankers = [];
  b.begin('Achterschoren', `${n === 2 ? 'V' : 'zigzag'} over de achterste liggers, per ligger 2 schroeven`);
  for (let k = 0; k < n; k++) {
    // schoor van boven (xb) naar onder (xo): onderkant [xo, xo + s·wh], bovenkant [xb − s·wh, xb]
    const [xb, xo] = k % 2 === 0 ? [xk[k], xk[k + 1]] : [xk[k + 1], xk[k]];
    const s = Math.sign(xb - xo), al = Math.atan2(hi - lo, Math.abs(xb - xo)), wh = w / Math.sin(al);
    const poly = [[xo, Y, lo], [xo + s * wh, Y, lo], [xb, Y, hi], [xb - s * wh, Y, hi]];
    const midden = (z) => xo + (s * wh) / 2 + ((z - lo) / (hi - lo)) * (xb - s * wh - xo);
    const graden = +((al * 180) / Math.PI).toFixed(1);
    b.deel({ naam: 'Achterschoor', doorsnede: SCHOOR, poly, n: [0, 1, 0], as: [s, 0, 0], lengte: Math.hypot(Math.abs(xb - xo), hi - lo) + wh / 2, hoekA: graden, hoekB: graden, opmerking: 'uiteinden horizontaal afgezaagd, gelijk met de onderste en bovenste ligger' });
    for (const [za, zb] of liggers) {
      // schroeven in het deel van de ligger dat de schoor bedekt (bij de uiteinden niet midden op de ligger)
      const zm = za === lo ? za + Math.min(30, (zb - za) / 2) : zb === hi ? zb - Math.min(30, (zb - za) / 2) : (za + zb) / 2;
      b.schroef({ paar: true, pos: [midden(zm), Y + t, zm], dir: [0, -1, 0], door: t, ontvang: TL, inslag: 30, type: 'traskruv', label: 'achterschoor–ligger' });
    }
    if (k % 2 === 0 || k === n - 1) ankers.push(midden(zAnker));   // één anker per toppunt
  }
  b.eind();
  return ankers;
}
