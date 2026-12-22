// Kas: constructieve controle (sterkte, spatkracht, wind, opwaaien), windverband, maten, info en bouwstappen.
import { norm, volume } from '../../kern/geo.js';
import { ballast, CP, footingSide } from '../../kern/loads.js';
import { PLAAT, plaatMag } from './maten.js';

const kN = (v) => v.toFixed(1).replace('.', ',');

/** Sterkte (spant, bovenregel, stijlen), spatkracht op de dwarsverbinding en grondankers tegen opwaaien. */
export function constructie(c) {
  const { p, b, g, L, B, H, S, SD, ca, sD, gD, qp, Lsp, Ztop, hoh, xs, tieEvery, m2, ovR, gevels, dl, dr } = c;
  // 1. dakspant op sneeuw (loodrecht op de spant), overspanning = lengte van de spant
  const qSp = ((sD * ca + gD) * ca * hoh) / 1000;
  b.buiging({ naam: `Dakspant ${S.replace('x', ' × ')} om de ${Math.round(hoh)} mm (sneeuw ${sD.toFixed(2).replace('.', ',')} kN/m² op het dak)`, L: Lsp, t: SD, w: 45, n: 1, P: 0.625 * qSp * Lsp, g, grade: 'C24', duration: 'medium', serviceClass: 2, consequence: 'high' });
  // 2. spatkracht: per spant H = q·B²/(8·f); spanten zonder dwarsverbinding duwen de bovenregel (plat) opzij
  const qH = ((sD + gD / ca) * hoh) / 1000, fH = Ztop - H;
  const Hsp = (qH * B * B) / (8 * fH);                   // N per spant
  b.buiging({ naam: `Bovenregel plat (spatkracht ${kN(Hsp / 1000)} kN van een spant tussen twee dwarsverbindingen)`, L: tieEvery * hoh, t: SD, w: 45, n: 1, P: g * Hsp, g, grade: 'C24', duration: 'medium', serviceClass: 2, consequence: 'high' });
  const boutKap = 2 * 3.0;                               // kN: 2 bouten M10 in enkelsnede, 45 mm hout (indicatief)
  if ((g * Hsp * tieEvery) / 1000 > boutKap) b.melding('fout', `Dwarsverbinding: spatkracht ${kN((g * Hsp * tieEvery) / 1000)} kN per eind, 2 bouten M10 houden ± ${boutKap} kN. Zet een dwarsverbinding op elk spant.`);
  // 3. stijlen op wind (wand), gevelstijlen op wind (gevel)
  b.buiging({ naam: `Stijl langswand ${S.replace('x', ' × ')} op wind (qp ${qp.toFixed(2).replace(".", ",")} kN/m²)`, L: H - 90, t: SD, w: 45, n: 1, P: 0.625 * ((g * qp * CP.wall * hoh) / 1000) * (H - 90), g, grade: 'C24', serviceClass: 2, consequence: 'high' });
  b.buiging({ naam: `Gevelstijl ${S.replace('x', ' × ')} op wind`, L: H - 90, t: SD, w: 45, n: 1, P: 0.625 * ((g * qp * CP.wall * 500) / 1000) * (H - 90), g, grade: 'C24', serviceClass: 2, consequence: 'high' });
  // 4. stabiliteit dwars: wind op de langswand → dakvlak → kopgevels (windverband)
  const Alang = (L * (H + (Ztop - H) / 2)) / 1e6;
  const Fdwars = (g * qp * CP.wall * Alang) / 2;          // kN per kopgevel
  // 5. fundering: poeren onder elke stijl van de langswanden (de platte voetregel overspant niets) en onder de
  // gevelstijlen om de ≤ 1200 mm (altijd de deurstijlen), of een doorlopende betonband rondom. De poer staat 50 mm
  // naar binnen, zodat het hoekanker aan de binnenkant van stijl + voetregel er ook op ligt.
  const band = p.fundering === 'band', opF = band ? 'band' : 'poer';
  const poeren = [], ankers = [];
  for (const kant of [-1, 1]) for (const x of xs) {
    const yv = kant < 0 ? SD : B - SD;
    poeren.push([x + 22.5, kant < 0 ? SD / 2 + 50 : B - SD / 2 - 50]);
    ankers.push({ pos: [x + 22.5, yv, 45], n: [0, -kant, 0], wat: 'stijl en voetregel langswand' });
  }
  for (const gv of gevels) {
    const xi = gv.nx < 0 ? gv.x0 + SD : gv.x0, xp = gv.x0 + SD / 2 - gv.nx * 50;
    const deur = (y) => [dl - 45, dr].some((yd) => Math.abs(y - 22.5 - yd) < 0.5);
    const kand = gv.stijlen.map((y) => y + 22.5);
    let laatst = SD / 2;
    kand.forEach((y, q) => {
      const volgende = q + 1 < kand.length ? kand[q + 1] : B - SD / 2;
      if (!deur(y) && volgende - laatst <= 1200) return;
      poeren.push([xp, y]); laatst = y;
      ankers.push({ pos: [xi, y, 45], n: [-gv.nx, 0, 0], wat: deur(y) ? 'deurstijl en voetregel kopgevel' : 'gevelstijl en voetregel kopgevel' });
    });
  }
  for (const a of ankers) b.beslag({ id: 'poeranker40', pos: a.pos, n: a.n, as: [0, 0, 1], maat: [90, 40, 2.5], label: `anker op ${opF}`, toelichting: `hoekanker aan de binnenkant van ${a.wat}: 4 ankerschroeven 5 × 35 in het hout, 1 betonschroef 10 × 80 in de ${opF}` });
  const BH = 400, bW = 300;
  let bandM3 = 0, bandL = 0;
  const vak = (naam, x0, x1, y0, y1, t) => {
    b.bekleding({ naam, poly: [[x0, y0, 0], [x1, y0, 0], [x1, y1, 0], [x0, y1, 0]], n: [0, 0, -1], as: [1, 0, 0], t, kleur: '#a7a9ab', kg: 0 });
    if (band) { bandM3 += ((x1 - x0) * (y1 - y0) * t) / 1e9; bandL += Math.max(x1 - x0, y1 - y0); }
  };
  if (band) {
    for (const kant of [-1, 1]) vak('Betonband langswand', -25, L + 25, kant < 0 ? -25 : B - bW + 25, kant < 0 ? bW - 25 : B + 25, BH);
    for (const x0 of [-25, L + 25 - bW]) vak('Betonband kopgevel', x0, x0 + bW, bW - 25, B - bW + 25, BH);
  } else for (const [px, py] of poeren) {
    const r = 100, poly = Array.from({ length: 8 }, (_, q) => [px + r * Math.cos((q + 0.5) * Math.PI / 4), py + r * Math.sin((q + 0.5) * Math.PI / 4), 0]);
    b.bekleding({ naam: 'Betonpoer (bovenkant, rest in de grond)', poly, n: [0, 0, -1], as: [1, 0, 0], t: 100, kleur: '#a7a9ab', kg: 0 });
  }
  // 6. opwaaien: zuiging op het dak tegen het eigen gewicht (en de band) → ankers
  let G = 0;
  for (const d of b.delen) G += (volume(d) * 1e-9 * b.cat.dichtheid(d.groep) * 9.81) / 1000;   // kN (dichtheid uit de catalogus)
  G += (m2 * 2.7 * 9.81) / 1000 + bandM3 * 24;
  const Aplan = ((L + 2 * PLAAT) * (B + 2 * ovR)) / 1e6;
  const Up = Math.max(0, g * qp * CP.roof * Aplan - 0.9 * G);   // kN netto opwaarts (cp,net 0,9)
  const ankerKap = 2.0;                                  // kN per hoekanker (indicatief, 1 betonschroef + 4 ankerschroeven)
  if (Up / ankers.length > ankerKap) b.melding('let op', `Opwaaien: ${kN(Up)} kN netto opwaarts op ${ankers.length} ankers (${kN(Up / ankers.length)} kN per stuk): gebruik versterkte hoekankers en ${band ? 'een zwaardere band' : 'grotere poeren (≥ 0,1 m³)'}.`);
  if (!band) b.artikel('betongplint', poeren.length, `${poeren.length} poeren ø200 onder de stijlen van de langswanden en onder de gevel- en deurstijlen, tot onder de vorstgrens`);
  else {
    b.artikel('betong', Math.ceil(bandM3 * 1.05 * 4) / 4, `betonband ${bW} × ${BH} rondom: ${bandM3.toFixed(2).replace('.', ',')} m³ + 5 %`);
    b.artikel('armering10', Math.ceil((4 * (bandL + 0.5 * (bandL / 6000) * 1000)) / 6000), '4 staven Ø10 (2 onder, 2 boven) rondom, overlap 500 mm, in de hoeken omgebogen');
    b.artikel('bekisting', Math.ceil((2 * (2 * (L + 50) + 2 * (B + 50))) / 1000), 'aan beide kanten van de band voor de bovenste ± 100 mm (boven de grond); de sleuf zelf is de bekisting');
    b.artikel('makadam', Math.ceil((((2 * (L + 50) * (bW + 100) + 2 * B * (bW + 100)) * 100) / 1e9) * 1.9 * 10) / 10, '100 mm steenslag 0–16 verdicht onder de band');
  }
  b.artikel('betongskruv', ankers.length, 'één per hoekanker in de fundering (gat Ø8 voorboren)');
  b.artikel('ankarskruv', Math.ceil((4 * ankers.length) / 100), `${4 * ankers.length} stuks: 4 per hoekanker 90 × 90 × 40`);
  const perWand = ankers.length / 2, nAnker = ankers.length, nPoer = band ? 0 : poeren.length;
  Object.assign(c, { Hsp, Fdwars, G, Aplan, ankerKap, perWand, nAnker, nPoer, band, bandM3, Up });
}

/**
 * Windverband: geperforeerde stalen strip, kruislings aan de binnenkant van de kopgevels (naast de deur) en op de
 * spanten van de eindvakken van het dak (onder de plaat). Daarna de info over belasting en stabiliteit.
 */
export function windverband(c) {
  const { p, b, N, g, L, B, H, SD, ca, mu, sD, qp, lastPlaat, yr, hoh, xs, nV, tieEvery, Fgevel, schoorKap, vakkenNodig, gevels, deurIn, dl, dr, P, nD, Hsp, Fdwars, G, Aplan, ankerKap, nAnker, nPoer, band, bandM3, Up } = c;
  const stripKap = 8.0;                                  // kN trek per strip (40 × 2 mm, ± 10 kamnagels per eind; indicatief)
  let stripM = 0, nStrip = 0, gevelKap = Infinity;
  const strip = (pa, pc, nrm, label) => {
    const d = [pc[0] - pa[0], pc[1] - pa[1], pc[2] - pa[2]], Ls = Math.hypot(...d);
    b.beslag({ id: 'windverband', aantal: 0, pos: pa.map((v, i) => (v + pc[i]) / 2), n: nrm, as: norm(d), maat: [Ls, 40, 2], label, toelichting: 'over stijlen en regels genageld met kamnagels' });
    stripM += Ls / 1000; nStrip++;
  };
  const zones = (metDeur) => (metDeur ? [[SD + 45, dl - 45], [dr + 45, B - SD - 45]] : [[SD + 45, B - SD - 45]]);
  for (const [k, g] of gevels.entries()) {
    const zs = zones(deurIn(k)).filter(([y0, y1]) => y1 - y0 >= 300);
    let kap = 0;
    for (const [y0, y1] of zs) {
      const hor = (y1 - y0) / Math.hypot(y1 - y0, H - 90);
      const nPer = Math.min(3, Math.max(1, Math.ceil(Fdwars / (zs.length * stripKap * hor) - 1e-9)));
      const xb = g.nx < 0 ? SD : L - SD, nrm = [-g.nx, 0, 0];
      for (let q = 0; q < nPer; q++) {
        strip([xb, y0 + 20, 60 + q * 70], [xb, y1 - 20, H - 60 - (nPer - 1 - q) * 70], nrm, 'windverbandstrip gevel');
        strip([xb, y1 - 20, 60 + q * 70], [xb, y0 + 20, H - 60 - (nPer - 1 - q) * 70], nrm, 'windverbandstrip gevel');
      }
      kap += nPer * hor * stripKap;
    }
    gevelKap = Math.min(gevelKap, kap);
  }
  if (gevelKap < Fdwars) b.melding('let op', `Stabiliteit dwars: de kopgevel moet ${kN(Fdwars)} kN opnemen, de windverbandstrips halen ± ${kN(gevelKap)} kN. Zet een multiplex windplaat (12 mm, rondom genageld) in de gevelvakken naast de deur.`);
  for (const rechts of [false, true]) for (const k of [0, nV - 1]) {
    const xa2 = xs[k] + 22.5, xb2 = xs[k + 1] + 22.5;
    strip(P(rechts, xa2, 80, 0), P(rechts, xb2, yr / ca - 80, 0), nD(rechts), 'windverbandstrip dak');
    strip(P(rechts, xb2, 80, 0), P(rechts, xa2, yr / ca - 80, 0), nD(rechts), 'windverbandstrip dak');
  }
  b.artikel('windverband', Math.ceil(stripM / 10), `${nStrip} strips, ${kN(stripM)} m: kruislings in de kopgevels en in de eindvakken van beide dakvlakken`);
  b.artikel('kamnagel', Math.ceil((nStrip * 2 * 10 + 50) / 250), '± 10 kamnagels per stripeind');
  const nl2 = (v) => v.toFixed(2).replace('.', ',');
  b.infoRegel('Belasting', `${N.naam}: sneeuw sk ${nl2(+p.sneeuw * N.s)} kN/m²${N.s < 1 ? ` (${String(p.sneeuw).replace('.', ',')} × ${nl2(N.s)})` : ''} × μ ${nl2(mu)} = ${nl2(sD)} kN/m² op het dak (sneeuw blijft liggen); wind qp ${nl2(qp)} kN/m²${N.kfi < 1 ? `; γ × KFI ${String(N.kfi).replace('.', ',')}` : ''}`);
  b.infoRegel('Kanaalplaat', `${Math.round(hoh - 45)} mm vrij tussen de spanten: draagt ± ${plaatMag(hoh - 45).toFixed(2).replace('.', ',')} kN/m², nodig ${lastPlaat.toFixed(2).replace('.', ',')} kN/m²`);
  b.infoRegel('Spatkracht', `${kN(Hsp / 1000)} kN per spant; dwarsverbinding om de ${tieEvery} spanten met 2 × 2 bouten M10`);
  b.infoRegel('Stabiliteit lengte', `wind op de kopgevel ${kN(Fgevel)} kN → ${Math.min(vakkenNodig, nV)} vak(ken) met windschoren per langswand (± ${kN(2 * schoorKap * Math.min(vakkenNodig, nV))} kN per wand)`);
  b.infoRegel('Stabiliteit dwars', `wind op de langswand ${kN(2 * Fdwars)} kN → ${kN(Fdwars)} kN per kopgevel via windverbandstrips (± ${kN(gevelKap)} kN) en het dakverband`);
  if (!band) b.infoRegel('Poeren', `elke poer minstens ${ballast(Up / nPoer)} kg tegen opwaaien en een voetplaat van ${footingSide(((sD + 0.15) * hoh * B) / 2e6)} × ${footingSide(((sD + 0.15) * hoh * B) / 2e6)} mm (draagkracht grond 100 kN/m²)`);
  b.infoRegel('Verankering', `${band ? `betonband ${300} × ${400} rondom (${nl2(bandM3)} m³)` : `${nPoer} betonpoeren ø200`}, ${nAnker} hoekankers 90 × 90 × 40; eigen gewicht ± ${kN(G)} kN, opwaartse wind ${kN(g * qp * CP.roof * Aplan)} kN (netto ${kN(Up)} kN, ± ${ankerKap} kN per anker)`);
  // sterkte als % van wat de norm vraagt (zwakste onderdeel; 100 % = precies genoeg)
  const zwak = (b.sterkte ?? []).map((r) => ({ r, pct: Math.min(r.fmd / r.sigma, r.max / r.doorbuiging) * 100 })).sort((a2, c2) => a2.pct - c2.pct)[0];
  if (zwak) b.infoRegel('Sterkte', `${zwak.pct > 300 ? 'ruim (> 300 %)' : `${Math.floor(zwak.pct)} %`} van wat de norm vraagt (100 % = precies genoeg); zwakste: ${zwak.r.naam.split(' (')[0].toLowerCase()}`);
  b.melding('info', `Doorrekening is vereenvoudigd (${N.kfi < 1 ? 'EN 13031-1' : 'Eurocode'}-achtig, indicatief) – laat bij een bygglov of bij twijfel een constructeur meekijken. Sneeuwzone: kaart van Boverket (BFS 2024:6). De kas draagt de volle sneeuwlast: vegen is niet nodig, maar een dak zonder sneeuw laat in de winter meer licht door.`);
  if (N.kfi < 1) b.melding('info', `Rekenbasis ${N.naam}: de kas is berekend op een ontwerplevensduur van 15 jaar (minder sneeuw en wind dan bij een gebouw). Klasse A: de doorbuiging blijft begrensd, zodat de kanaalplaat in de profielen blijft. Vraagt de gemeente een bouwvergunning, dan rekent zij meestal met de Eurocode (EKS).`);
}

/** Afwerking, maten, info, meldingen en bouwstappen. */
export function matenEnInfo(c) {
  const { p, b, k, L, B, H, S, Ztop, hoh, xs, cs, tieEvery, Lv, nRamen, m2 } = c;
  for (const d of b.delen) d.afwerkFactor = 1;
  b.maat('voor', [0, 0, 0], [0, B, 0], 'h', 'onder', 0);
  b.maat('voor', [0, 0, 0], [0, 0, H], 'v', 'links', 0);
  b.maat('voor', [0, B, 0], [0, B, Ztop], 'v', 'rechts', 0);
  b.maat('zij', [0, 0, 0], [L, 0, 0], 'h', 'onder', 0);
  for (let k = 1; k < xs.length; k++) b.maat('boven', [cs[k - 1], -150, 0], [cs[k], -150, 0], 'h', 'onder', 0);
  b.tekst('voor', [0, B * 0.25, (H + Ztop) / 2 + 150], `${p.dakhelling}°`);
  const vloer = (L * B) / 1e6, raamM2 = (nRamen * (Lv * (hoh - 4))) / 1e6;
  b.infoRegel('Buitenmaat', `${Math.round(L)} × ${Math.round(B)} mm, nok ${Math.round(Ztop + PLAAT)} mm, wand ${H} mm`);
  b.infoRegel('Spanten', `${xs.length} × om de ${Math.round(hoh)} mm (eindvakken ${Math.round(xs[1] - xs[0])}; ${k === 1 ? 'een hele' : 'een halve'} kanaalplaat van 1050 per vak), ${S.replace('x', ' × ')}, hanenbalken en ${xs.filter((_, i) => i > 0 && i < xs.length - 1 && i % tieEvery === 0).length} dwarsverbindingen`);
  b.infoRegel('Beplating', `kanaalplaat 16 mm, ± ${m2.toFixed(1).replace('.', ',')} m²`);
  b.infoRegel('Uitzetramen', nRamen ? `${nRamen} × ${Math.round(hoh - 4)} × ${Lv} mm (${raamM2.toFixed(1).replace('.', ',')} m² = ${Math.round((raamM2 / vloer) * 100)} % van de vloer), ${p.opener === 'automatisch' ? 'automatische openers' : 'stormhaken'}` : 'geen');
  if (nRamen && raamM2 / vloer < 0.1) b.melding('info', `Ventilatie: de uitzetramen zijn samen ${Math.round((raamM2 / vloer) * 100)} % van het vloeroppervlak. Voor een koele kas in de zomer is ± 15–20 % gangbaar (ramen + deuren open).`);
  b.melding('info', 'Kas op een open plek, nok bij voorkeur oost-west. Fundering waterpas en haaks (diagonalen gelijk); een vochtwerende strook (bitumen of EPDM) tussen beton en voetregel.');
  b.melding('info', 'Kanaalplaat: UV-zijde naar buiten, kanalen in de afloop (verticaal); bovenkant dichtplakken met anti-stoftape, onderkant met geperforeerde tape. Gaten 2 mm groter voorboren.');

  b.stap(p.fundering === 'band' ? 'Graaf een sleuf rondom tot onder de vorstgrens, 100 mm steenslag verdicht, wapening 4 × Ø10, bekisting voor de bovenste 100 mm en stort de betonband waterpas en haaks (diagonalen gelijk).' : 'Zet de betonpoeren (gietkoker ø200 tot onder de vorstgrens) onder elke stijl van de langswanden en onder de gevel- en deurstijlen, 50 mm naar binnen; bovenkanten waterpas, haaks uitgezet (diagonalen gelijk).');
  b.stap('Maak de langswanden plat op de grond: voet- en bovenregel, stijlen op elk spant, windschoren in de eindvakken. Zet ze overeind op de fundering (vochtwerende strook eronder) en zet elke stijl met een hoekanker 90 × 90 × 40 aan de binnenkant vast: 4 ankerschroeven in stijl en voetregel, een betonschroef 10 × 80 in het beton.');
  b.stap('Maak de kopgevels: voet- en bovenregel, gevelstijlen, deurstijlen. Zet ze tussen de langswanden, schroef de hoekstijlen aan de eindstijlen en veranker de deurstijlen en de gevelstijlen boven een poer met een hoekanker.');
  b.stap('Zet de nokbalk tijdelijk op twee stempels. Plaats per spant de twee dakspanten (vogelbek op de bovenregel, schuin in bovenregel en nok geschroefd – houtskeletbouw, geen hoekijzers) en bout de hanenbalken eraan.');
  b.stap('Bout de dwarsverbindingen op de bovenregels naast de spanten. Zet de korte gevelstijlen en de middenstijl onder de nok, en de dakvoetregels tussen de spanten op de bovenregels.');
  b.stap('Nagel de windverbandstrips kruislings aan de binnenkant van de kopgevels en op de spanten van de eindvakken (strak gespannen, ± 10 kamnagels per eind).');
  if (nRamen) b.stap('Uitzetramen: zet de raveelregels tussen de spanten, de vaste kopregel erboven, en maak het raamkader 45 × 45 met kanaalplaat. Hang het raam met twee raamscharnieren aan de kopregel en monteer de ' + (p.opener === 'automatisch' ? 'automatische opener.' : 'stormhaak.'));
  b.stap('Beplaat wanden, gevels en dak met kanaalplaat 16 mm (U-profiel en anti-stoftape aan de randen). Leg op elke naad boven een spant of stijl een tussenlat tussen de plaatranden en schroef er een klemlat op met EPDM-band eronder. Nokprofiel erover.');
  b.stap(`Maak de deur${p.deuren === 'beide' ? 'en' : ''}: raamwerk 45 × 70 met Z-schoren, kanaalplaat erop; hang met drie T-scharnieren en zet greep en overvalsluiting erop.`);
}
