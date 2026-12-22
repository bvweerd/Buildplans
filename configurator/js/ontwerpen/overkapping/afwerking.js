// Overkapping: sterktecontrole, afwerking per onderdeel, maten, info, meldingen en bouwstappen.
import { P, RBT, RBH } from './maten.js';
import { sjabloon } from '../../taal.js';
import { meldVergunning } from '../../bouwstenen/permit.js';
import { ballast, CP, footingSide, uplift } from '../../kern/loads.js';
import { WIND_QP } from '../../bouwstenen/parameters.js';

/** Grootste veld (hart op hart) tussen de palen van een lijn. */
const veld = (xs) => { const s = [...xs].sort((a, c) => a - c); let m = 0; for (let k = 1; k < s.length; k++) m = Math.max(m, s[k] - s[k - 1]); return m; };

export function sterkte(c) {
  const { b, p, qA, wing: W, spanMain, spanWing, balk, hoh, hR, bw, tribFront, tribMain, tribWing, frontX, backX, wingX } = c;
  b.buiging({ naam: `Balklaag ${balk.replace('x', ' × ')} om de ${Math.round(hoh)} mm (sneeuw ${String(p.sneeuw).replace('.', ',')} kN/m² + dak)`, L: Math.max(spanMain, spanWing), t: hR, w: bw, n: 1, P: 0.625 * qA * hoh * Math.max(spanMain, spanWing), grade: 'C24', duration: 'medium', serviceClass: 2, consequence: 'high' });
  b.buiging({ naam: 'Ringbalk voor 70 × 200', L: veld(frontX), t: RBH, w: RBT, n: 1, P: 0.625 * qA * tribFront * veld(frontX), grade: 'C24', duration: 'medium', serviceClass: 3, consequence: 'high' });
  b.buiging({ naam: 'Ringbalk achter 70 × 200', L: veld(backX), t: RBH, w: RBT, n: 1, P: 0.625 * qA * tribMain * veld(backX), grade: 'C24', duration: 'medium', serviceClass: 3, consequence: 'high' });
  if (W) b.buiging({ naam: 'Ringbalk vleugel 70 × 200', L: veld(wingX), t: RBH, w: RBT, n: 1, P: 0.625 * qA * tribWing * veld(wingX), grade: 'C24', duration: 'medium', serviceClass: 3, consequence: 'high' });
  b.buiging({ naam: 'Dakbeschot 18 mm (persoon 100 kg, messing en groef verdeelt over 3 planken)', L: hoh, t: 18, w: 150, n: 3, P: 1000, serviceClass: 2, consequence: 'high' });
}

/** Kracht op één paal: de zwaarst belaste paal op sneeuw (naar beneden) en op wind onder het dak (omhoog). */
export function paalkracht(c) {
  const { b, p, qA, wing: W, tribFront, tribMain, tribWing, frontX, backX, wingX } = c;
  const A = Math.max(tribFront * veld(frontX), tribMain * veld(backX), W ? tribWing * veld(wingX) : 0) / 1e6;   // m² dak per paal
  const N = qA * 1e3 * A + 1.5, U = uplift({ qp: WIND_QP[p.wind] ?? 0.55, cp: CP.canopy, area: A, g: 0.35 });   // 1,5 kN: paal, ringbalk en poer
  c.voet = { N, U, zijde: Math.max(300, footingSide(N)), kg: ballast(U) };
  const nl = (v) => v.toFixed(1).replace('.', ',');
  b.infoRegel('Kracht per paal', `sneeuw en dak ${nl(N)} kN omlaag, wind onder het dak ${nl(U)} kN omhoog (rekenwaarde)`);
  b.infoRegel('Poer per paal', `voetplaat minstens ${c.voet.zijde} × ${c.voet.zijde} mm (draagkracht grond 100 kN/m²), beton met grond erop samen minstens ${c.voet.kg} kg`);
  b.melding('let op', sjabloon('Opwaaien: wind onder een open dak trekt tot {U} kN aan een paal. Maak elke poer met voetplaat samen met de grond erop minstens {kg} kg, en kies paalvoeten, stormankers en schroeven die deze kracht naar de poer brengen. Een losse poer ø200 is te licht.', { U: nl(U), kg: c.voet.kg }), 'wind.uplift');
}

export function afwerking(c) {
  const { b } = c;
  const zicht = { Staander: 1, 'Ringbalk voor': 1, 'Ringbalk achter': 1, 'Ringbalk vleugel': 1, 'Kopbalk links': 1, 'Kopbalk rechts': 1, Korbeel: 1, Boeideel: 1, Sierlijst: 1, Rabat: 0.6, Deurrabat: 0.6, 'Rabat binnen': 0.6, Vogelschroot: 0.5 };
  // alleen wat in zicht is wordt geschilderd (de rest is regelwerk, beschot of balklaag): geen lijst van namen die het
  // níet zijn, want die raakt bij elk nieuw onderdeel (of een naam uit een bouwsteen) uit de pas
  for (const d of b.delen) { if (d.naam in zicht) d.afwerkFactor = zicht[d.naam]; else d.afwerken = false; }
}

export function matenEnInfo(c) {
  const { b, p, L, D, hP, ov, i, hMin, schuur, wing: W, frontX, backX, wingX, palen, balk, hoh, stukken, fTop, fMain, zS, dakM2, tPir, boei, laag, dubbel, wanden, wandNamen, deurInfo } = c;
  const zTop = zS(fMain, -ov);
  b.maat('voor', [0, 0, 0], [L, 0, 0], 'h', 'onder', 0);
  b.maat('voor', [-ov - 50, 0, 0], [L + ov + 50, 0, 0], 'h', 'onder', 1);
  b.maat('voor', [-ov - 50, 0, 0], [-ov - 50, 0, zTop], 'v', 'links', 1);
  b.maat('voor', [0, 0, 0], [0, 0, hP], 'v', 'links', 0);
  b.maat('zij', [0, 0, 0], [0, D, 0], 'h', 'onder', 0);
  if (W) b.maat('zij', [0, -W.L2, 0], [0, D, 0], 'h', 'onder', 1);
  b.maat('zij', [0, D + ov + 50, 0], [0, D + ov + 50, zS(fMain, D + ov)], 'v', 'rechts', 0);
  const fx = [...frontX].sort((a, c2) => a - c2);
  for (let k = 1; k < fx.length; k++) b.maat('boven', [fx[k - 1] + 75, -ov - 60, 0], [fx[k] + 75, -ov - 60, 0], 'h', 'onder', 0);
  if (schuur) b.maat('boven', [schuur.x0, D + ov + 60, 0], [schuur.x1, D + ov + 60, 0], 'h', 'boven', 0);
  if (i > 0) b.tekst('zij', [0, D / 2, zTop + 150], `afschot ${p.afschot} mm/m →`);

  b.infoRegel('Buitenmaat dak', `${Math.round(L + 2 * ov + 100)} × ${Math.round(D + 2 * ov + 100 + (W ? W.L2 : 0))} mm (incl. boeideel en sierlijst)${W ? `, vleugel ${W.xb - W.xa} × ${W.L2} mm naar voren` : ''}`);
  b.infoRegel('Hoogte', `vrij ${hP} mm onder de ringbalk; dak ${Math.round(zTop)} mm aan de hoge kant, ${Math.round(zS(fMain, D + ov))} mm aan de lage kant`);
  b.infoRegel('Staanders', `${palen.size} × 150 × 150 × ${hP} op betonpoeren (velden max. ${Math.round(Math.max(veld(frontX), veld(backX), W ? veld(wingX) : 0))} mm h.o.h.)`);
  b.infoRegel('Balklaag', `${balk.replace('x', ' × ')} om de ± ${Math.round(hoh)} mm, ${stukken.length} stuks${i > 0 ? `, afschotlatten ${Math.round(fTop)} → ${hMin} mm` : ', vlak (geen afschot)'}`);
  b.infoRegel('Dak', `${dakM2.toFixed(1).replace('.', ',')} m²: dakbeschot 18 mm${tPir ? ' + PIR 30' : ''} + EPDM, daktrim rondom, boeideel ${boei.replace('x', ' × ')}`);
  if (schuur) b.infoRegel('Berging', `${schuur.Bs} × ${D} mm (binnen ± ${schuur.Bs - 2 * P} × ${D - 2 * P}), wanden ${dubbel ? 'dubbel' : 'enkel'} bekleed`);
  if (deurInfo) b.infoRegel('Deur', deurInfo);
  b.infoRegel('Wanden', wandNamen.length ? wandNamen.join(', ') : 'geen (volledig open)');

  b.melding('info', 'Fundering: per staander een betonpoer tot onder de vorstgrens (Nederland ± 0,8 m; Zweden 1,1 m in het zuiden tot meer dan 2 m in het noorden) met een verstelbare paalvoet; het hout blijft zo ≥ 3 cm vrij van de grond. Wanden op een betonband of opsluitband, onderkant rabat ± 5 cm boven de bestrating.');
  meldVergunning(b, { m2: (L * D + (W ? (W.xb - W.xa) * W.L2 : 0)) / 1e6, ridge: zTop });
  b.melding('let op', 'Tegen of vlak naast een hoger gebouw hoopt opgewaaide of afgeschoven sneeuw zich op: reken daar op minstens twee keer de sneeuwlast (kies een hogere sneeuwzone) of laat een constructeur meekijken.');
  if (i === 0) b.melding('let op', 'Zonder afschot blijft er water op het EPDM staan. Kies ≥ 16 mm/m (afschotlatten op de balklaag).');
  if (+p.sneeuw < 1 && b.cat) b.melding('let op', 'Sneeuwlast 0,7 kN/m² geldt voor Nederland/België. In Zweden is de sneeuwlast hoger: kies de zone van je kommun, dan worden balklaag en palen zwaarder.');

  b.stap(`Zet de palen uit (diagonalen gelijk), graaf ${palen.size} gaten tot onder de vorstgrens, giet de poeren (met voetplaat, zie Poer per paal) met de paalvoeten erin, waterpas en in lijn.`);
  b.stap('Zet de staanders 150 × 150 op de paalvoeten en zet ze tijdelijk schoor. Zaag ze op één hoogte (laser).');
  b.stap('Leg de ringbalken 70 × 200 op de staanders (voor en achter doorlopend tot de dakrand, kopbalken ertussen) en schroef ze met constructieschroeven 8 mm van bovenaf in de staanders; hoekijzers op de tussenpalen.' + (W ? ' Hang de zijbalken van de vleugel met balkdragers aan de ringbalk voor.' : ''));
  b.stap('Monteer de korbelen 50 × 150 (45°) tussen staander en ringbalk in de open vakken, in beide richtingen.');
  b.stap(`Leg de balklaag ${balk.replace('x', ' × ')} op de ringbalken (± ${Math.round(hoh)} h.o.h., randbalken op de dakrand) en zet elke balk vast met een schroef en een stormanker.` + (i > 0 ? ` Schroef de afschotlatten erop (${Math.round(fTop)} → ${hMin} mm, laag aan de buitenrand${W ? 'en' : ''}).` : ''));
  b.stap('Zaag de vogelschroten op maat (bovenkant mee onder het afschot) en zet ze tussen de balken op de ringbalken.');
  b.stap('Schroef het dakbeschot 18 × 150 (messing en groef) dwars op de balklaag, naden verspringend op het hart van een balk.');
  b.stap('Monteer het boeideel tegen de balkkoppen en de randbalken, daarna de sierlijst (hoeken in verstek).');
  b.stap(`Dak: ${tPir ? 'PIR 30 mm verlijmd op het beschot, naden afgeplakt; ' : ''}daktrim rondom op de rand, EPDM uit één stuk verlijmen (primer + contactlijm aan de randen), over de daktrim omzetten en afwerken; stadsuitloop${laag > 1 ? 'en' : ''} aan de lage kant.`);
  if (wanden.length) b.stap(`Wanden: regelwerk 45 × 75 tussen de staanders (onder- en bovenregel, stijlen ≤ 600 h.o.h., schoren in de hoeken), daarna Zweeds rabat van onder naar boven, dikke kant onder, ${dubbel ? 'buiten en binnen' : 'buiten'}.`);
  if (deurInfo) b.stap('Maak de deur: raamwerk 45 × 75 (stijlen, drie regels, Z-schoren van onder aan de scharnierkant naar boven), rabat erop in lijn met de wand. Hang hem met drie T-scharnieren op de deurregels en zet greep en overvalsluiting (hangslot) erop.');
}
