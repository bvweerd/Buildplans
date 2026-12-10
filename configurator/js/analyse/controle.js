// Automatische controle van het model (de "review" die bij elke wijziging draait). Puur: leest het model en geeft
// meldingen terug; wat het model aanpast (tweede schroef, schroeven verbergen) staat in correcties.js.
//  1. onderdelen mogen elkaar niet doordringen
//  2. elke bout moet over zijn hele klemlengte door hout gaan
//  3. elke schroef moet met zijn punt in een ander onderdeel eindigen en mag
//     er niet uitsteken
//  4. boutgaten niet te dicht bij de rand
//  5. alle onderdelen vormen één geheel (raken elkaar of zijn verbonden)
//  6. een plank van ≥ 70 mm breed zit per kruising met minstens 2 schroeven vast
//  7. elk onderdeel zit ergens aan vast (schroef, bout, lijm of muurgat)
//  8. een schroef loopt niet deels door de lucht
//     (anders draait hij om de schroef en splijt hij); bouten tellen mee
//  9. wat open moet heeft een greep; 10. ijzerwaren steken niet buiten het meubel uit
// 11. een plank zit niet vast met een lange schroef dwars door een hoge regel (hoekbalkje gebruiken)

import { dot, sub, add, mul, len, binnen, omhullende, doordringing, ruimteIndex } from '../kern/geo.js';
import { delenVan, houtDelen, overigeVormen } from '../kern/model.js';
import { sjabloon } from '../taal.js';

function bboxOverlap(a, b, marge = 1) {
  const bb = omhullende;
  const A = a._bb ??= bb(a), B = b._bb ??= bb(b);
  return A.every(([lo, hi], i) => lo <= B[i][1] + marge && B[i][0] <= hi + marge);
}

export function controleer(res) {
  const delen = houtDelen(res.model);   // dakbedekking, haken, wielen: alleen 3D/tekening
  const idx = ruimteIndex(delen);       // zelfde uitkomst als zoeken over alle delen, maar sneller
  const fouten = [];
  const melding = (type, tekst, code) => { if (!fouten.some((f) => f.tekst === tekst)) fouten.push({ type, tekst, code }); };
  const naam = (d) => `${d.naam} (pos ${d.pos})`;

  const k = { delen, idx, melding, naam };
  samenhang(res, k);
  Object.assign(k, bevestigingen(res, k));
  kruisingenEnBeslag(res, k);
  vastEnLang(res, k);
  const { nB, nS } = k;
  return { meldingen: fouten, telling: { delen: delen.length, bouten: nB, schroeven: nS } };
}

/**
 * Schroeven die door een hoge regel heen een plank vastzetten: de schroef gaat ≥ minDoor mm door het deel waar de
 * kop in zit en de punt zit in een plank van ≤ maxPlank mm dik. CLAUDE.md: van onderaf hooguit door ± 70 mm.
 * @param {any} model
 * @returns {{ schroef: any, kop: any, punt: any, door: number }[]}
 */
export function langeSchroeven(model, { minDoor = 80, maxPlank = 28 } = {}) {
  const delen = houtDelen(model), idx = ruimteIndex(delen), uit = [];
  for (const s of model.bevestiging) {
    if (s.soort !== 'schroef' || !s.pos || !s.dir) continue;
    const op = (/** @type {number} */ k) => s.pos.map((/** @type {number} */ v, /** @type {number} */ i) => v + s.dir[i] * k);
    const kop = idx.op(op(2), 0.3);
    const punt = kop && idx.op(op(s.L - 3), 0.3, kop);
    if (!kop || !punt || punt.t > maxPlank) continue;
    let door = 2; while (door < s.L && binnen(kop, op(door + 1), 0.3)) door += 1;
    if (door >= minDoor) uit.push({ schroef: s, kop, punt, door });
  }
  return uit;
}

/**
 * Lijmnaden bepalen: (1) planken van een verlijmd paneel die tegen elkaar liggen,
 * (2) verbindingen waarvan een schroef/label "lijm" noemt. Geeft [{a, b, min, max}]
 * met het contactvlak als (platte) doos in wereldcoördinaten.
 */
export function lijmnaden(model) {
  const delen = houtDelen(model);
  const bbC = new Map(), bb = (d) => { let r = bbC.get(d); if (!r) bbC.set(d, (r = omhullende(d))); return r; };
  const idx = new Map(delen.map((d, i) => [d, i]));
  const contact = (a, b2) => {
    const A = bb(a), B = bb(b2);
    for (let k = 0; k < 3; k++) {
      const vlak = Math.abs(A[k][1] - B[k][0]) < 0.8 ? A[k][1] : Math.abs(B[k][1] - A[k][0]) < 0.8 ? A[k][0] : null;
      if (vlak === null) continue;
      const lo = [0, 0, 0], hi = [0, 0, 0]; let ok = true;
      for (let i = 0; i < 3; i++) {
        if (i === k) { lo[i] = hi[i] = vlak; continue; }
        lo[i] = Math.max(A[i][0], B[i][0]); hi[i] = Math.min(A[i][1], B[i][1]);
        if (hi[i] - lo[i] < 5) ok = false;
      }
      if (ok) return { min: lo, max: hi };
    }
    return null;
  };
  const uit = [], gezien = new Set();
  const voeg = (a, b2) => {
    const k = [idx.get(a), idx.get(b2)].sort((x, y) => x - y).join('|');
    if (gezien.has(k)) return; const c2 = contact(a, b2); if (!c2) return;
    gezien.add(k); uit.push({ a, b: b2, ...c2 });
  };
  const vl = delen.filter((d) => d.verlijmd);
  // in de oorspronkelijke volgorde; paren waarvan de omhullenden elkaar niet raken meteen overslaan
  const vb = vl.map(bb), ver = (A, B) => [0, 1, 2].some((k) => A[k][0] > B[k][1] + 0.8 || B[k][0] > A[k][1] + 0.8);
  for (let i = 0; i < vl.length; i++) for (let j = i + 1; j < vl.length; j++) if (!ver(vb[i], vb[j])) voeg(vl[i], vl[j]);
  for (const f of model.bevestiging) {
    if (!/lijm/i.test(f.label ?? '')) continue;
    const kop = delen.find((x) => binnen(x, add(f.pos, mul(f.dir, 1))));
    const ontv = kop && delen.find((x) => x !== kop && binnen(x, add(f.pos, mul(f.dir, (f.L ?? 20) - 1))));
    if (kop && ontv) voeg(kop, ontv);
  }
  return uit;
}

/** Regel 1 en 5: doordringing en samenhang (ook kettingen en losse eenheden). */
function samenhang(res, k) {
  const { delen, melding, naam } = k;
  const buren = delen.map(() => new Set());
  for (let i = 0; i < delen.length; i++) for (let j = i + 1; j < delen.length; j++) {
    const a = delen[i], b = delen[j];
    if (!bboxOverlap(a, b)) continue;
    const d = doordringing(a, b);
    if (d > 1) melding('fout', sjabloon('Controle: {a} en {b} overlappen {d} mm.', { a: naam(a), b: naam(b), d: Math.round(d) }), 'controle.doordringing');
    buren[i].add(j); buren[j].add(i); // raken of overlappen
  }
  // kettingen verbinden de onderdelen bij hun eindpunten (ketting-netwerk als één verbinding)
  const kettingen = res.model.kettingen ?? [];
  if (kettingen.length) {
    const sleutel = (q) => q.map((v) => Math.round(v)).join(',');
    const ouder = new Map();
    const zoek = (k) => { while (ouder.get(k) !== k) k = ouder.get(k); return k; };
    const voeg = (a, c) => { for (const k of [a, c]) if (!ouder.has(k)) ouder.set(k, k); ouder.set(zoek(a), zoek(c)); };
    for (const k of kettingen) for (let i = 1; i < k.length; i++) voeg(sleutel(k[i - 1]), sleutel(k[i]));
    const perNet = new Map();
    for (const k of kettingen) for (const q of k) {
      const net = zoek(sleutel(q));
      const i = delen.findIndex((d) => binnen(d, q, 25));
      if (i >= 0) { if (!perNet.has(net)) perNet.set(net, new Set()); perNet.get(net).add(i); }
    }
    for (const set of perNet.values()) { const lijst = [...set]; for (const i of lijst) for (const j of lijst) if (i !== j) buren[i].add(j); }
  }
  // meerdere losse eenheden (bv. twee banken): zoek vanaf het eerste deel van elke eenheid
  const starts = [0, ...(res.model.eenheden ?? []).map((d) => delen.indexOf(d)).filter((i) => i > 0)];
  const gezien = new Set(delen.length ? starts : []), stapel = delen.length ? [...starts] : [];
  while (stapel.length) for (const j of buren[stapel.pop()]) if (!gezien.has(j)) { gezien.add(j); stapel.push(j); }
  if (!res.model.afgebroken && delen.length && gezien.size < delen.length) {
    const los = delen.filter((_, i) => !gezien.has(i)).map(naam);
    melding('fout', `Controle: ${los.length} onderdeel/onderdelen raken de rest niet: ${[...new Set(los)].slice(0, 4).join(', ')}.`, 'controle.samenhang');
  }
}

/** Regels 2–4: elke schroef en bout grijpt in hout, met genoeg randafstand en inslag. */
function bevestigingen(res, k) {
  const { delen, idx, melding, naam } = k;
  let nB = 0, nS = 0;
  const paren = new Map();   // 'i|j' → aantal verbindingsmiddelen tussen kop-deel i en ontvangend deel j
  for (const f of res.model.bevestiging) {
    if (f.soort === 'bout') {
      nB++;
      const stappen = Math.max(4, Math.ceil(f.klem / 5));
      const delenOpPad = new Set();
      let lucht = 0;
      for (let k = 0; k <= stappen; k++) {
        const p = add(f.pos, mul(f.dir, (f.klem * (k + 0.5)) / (stappen + 1)));
        const d = idx.op(p);
        if (d) delenOpPad.add(d); else lucht++;
      }
      if (lucht > 1 || delenOpPad.size < 2) melding('fout', `Controle: bout (${f.label}) gaat niet volledig door hout.`, 'controle.bout');
      // regel 6: een bout telt als verbindingsmiddel tussen elk paar opeenvolgende delen op zijn pad
      const pad = [...delenOpPad];
      for (let i = 0; i + 1 < pad.length; i++) for (const [a, c] of [[pad[i], pad[i + 1]], [pad[i + 1], pad[i]]]) {
        const k = `${delen.indexOf(a)}|${delen.indexOf(c)}`;
        const e = paren.get(k);
        if (e) e.n++; else paren.set(k, { kop: a, ontvanger: c, n: 1, ruimte: false, bout: true });
      }
      for (const d of delenOpPad) {
        const q = sub(f.pos, d.oorsprong);
        if (Math.abs(dot(f.dir, d.n)) > 0.98) {
          // afstand tot elke rand van de contour: zijkant (∥ lengte) en kopse kant
          const P = [dot(q, d.U) - dot(sub(d.oorsprong, d.oorsprong), d.U), dot(q, d.V)];
          const pr = d.profiel;
          // afstanden langs de vezel (kopse kant) en haaks erop (zijkant): straal vanaf het boutgat tot de contour
          const straal = (dx, dy) => {
            let best = Infinity;
            for (let i = 0; i < pr.length; i++) {
              const a = pr[i], b2 = pr[(i + 1) % pr.length], ex = b2[0] - a[0], ey = b2[1] - a[1];
              const den = dx * ey - dy * ex;
              if (Math.abs(den) < 1e-9) continue;
              const t = ((a[0] - P[0]) * ey - (a[1] - P[1]) * ex) / den, u2 = ((a[0] - P[0]) * dy - (a[1] - P[1]) * dx) / den;
              if (t >= 0 && u2 >= -1e-6 && u2 <= 1 + 1e-6) best = Math.min(best, t);
            }
            return best;
          };
          const kop = Math.min(straal(1, 0), straal(-1, 0)), zij = Math.min(straal(0, 1), straal(0, -1));
          if (zij < 2 * f.d) melding('let op', sjabloon('Controle: boutgat in {deel} ligt {zij} mm van de zijkant (min. {min}).', { deel: naam(d), zij: Math.round(zij), min: 2 * f.d }), 'controle.randafstandZij');
          if (kop < 4 * f.d) melding('fout', sjabloon('Controle: boutgat in {deel} ligt {kop} mm van de kopse kant (min. {min}) – splijtgevaar.', { deel: naam(d), kop: Math.round(kop), min: 4 * f.d }), 'controle.randafstandKop');
        }
      }
    } else {
      nS++;
      const kop = idx.op(add(f.pos, mul(f.dir, 1)));
      const punt = add(f.pos, mul(f.dir, f.L - 1));
      const ontvanger = idx.op(punt, 0.6, kop);
      // regel 6: de plank kan het kop-deel zijn (schroef van boven) of het ontvangende deel (van onderaf, onzichtbaar)
      const isPlank = (x) => Math.abs(dot(f.dir, x.n)) > 0.9 && x.soort === 'balk' && x.t <= 45 && (x.rip ?? x.w) >= 70 && !x.verlijmd;
      const plank = kop && ontvanger && f.type !== 'snedskruv' && !/scharnier/i.test(f.label) ? (isPlank(kop) ? kop : f.verborgen && isPlank(ontvanger) ? ontvanger : null) : null;
      if (plank) {
        const ander = plank === kop ? ontvanger : kop;
        const k = `${delen.indexOf(plank)}|${delen.indexOf(ander)}`;
        // past er een tweede schroef in het contactvlak? (± 20 mm opzij, kop en punt nog in hout)
        const ruimte = [mul(plank.U, 20), mul(plank.U, -20), mul(plank.V, 20), mul(plank.V, -20)].some((o) => binnen(ontvanger, add(add(f.pos, o), mul(f.dir, f.L - 1))) && binnen(kop, add(add(f.pos, o), mul(f.dir, 1))));
        paren.set(k, { kop: plank, ontvanger: ander, n: (paren.get(k)?.n ?? 0) + 1, ruimte: (paren.get(k)?.ruimte ?? false) || ruimte });
      }
      // de schacht moet over de hele lengte in hout zitten (geen stuk door de lucht, langs een vlak of door een spleet)
      if (kop && ontvanger) { let lucht = 0; for (let k = 1; k < f.L - 1; k += 2) if (!idx.ergens(add(f.pos, mul(f.dir, k)))) lucht++; if (lucht >= 3) melding('fout', `Controle: schroef (${f.label}) loopt deels door de lucht (± ${lucht * 2} mm).`, 'controle.schroefLucht'); }
      if (!kop) melding('fout', `Controle: schroef (${f.label}) begint niet in hout.`, 'controle.schroefBegin');
      else if (!ontvanger) {
        const inKop = binnen(kop, punt);
        melding(inKop ? 'let op' : 'fout', inKop ? `Controle: schroef (${f.label}) komt niet in het tweede onderdeel.` : `Controle: schroef (${f.label}) steekt uit of mist het tweede onderdeel.`, 'controle.schroefPunt');
      }
    }
  }
  return { nB, nS, paren };
}

/** Regels 6, 8, 9 en 10: twee schroeven per kruising, scharnieren op één as, grepen, ijzerwaren op hout. */
function kruisingenEnBeslag(res, k) {
  const { delen, melding, naam, paren } = k;
  const enkel = [...paren.values()].filter(({ kop, n, ruimte }) => n < 2 && ruimte && !kop.verlijmd && !kop.werkt && kop.soort === 'balk' && kop.t <= 45 && (kop.rip ?? kop.w) >= 70);
  if (enkel.length) {
    const voorbeelden = [...new Set(enkel.map(({ kop, ontvanger }) => `${naam(kop)} op ${naam(ontvanger)}`))];
    melding('fout', `Controle: ${enkel.length} kruising(en) met maar 1 schroef bij een plank ≥ 70 mm breed (min. 2, anders draait/splijt de plank): ${voorbeelden.slice(0, 3).join(', ')}${voorbeelden.length > 3 ? ' …' : ''}.`, 'controle.tweeSchroeven');
  }
  // 8. scharnieren van één deur/deksel/raam: zelfde vlak en op één draaias (anders draait het niet)
  {
    const groepen = new Map();
    for (const e of res.model.beslagen ?? []) if (e.draaias) (groepen.get(e.groep) ?? groepen.set(e.groep, []).get(e.groep)).push(e);
    for (const [g, l] of groepen) {
      if (l.length < 2) continue;
      const a = l[0].draaias, p0 = l[0].pen, n0 = l[0].n;
      const fout = l.some((e) => {
        const d = sub(e.pen, p0), dl = dot(d, a), loodrecht = len(sub(d, mul(a, dl)));
        return Math.abs(dot(e.n, n0)) < 0.999 || loodrecht > 2;
      });
      if (fout) melding('fout', `Controle: scharnieren (${l[0].label}, ${l.length}×, ${g}) liggen niet op één draaias – zelfde vlak en lijn nodig (opvulklos onder het afwijkende scharnier).`, 'controle.draaias');
    }
  }
  // 9. wat open moet (deur, deksel, klep, la, raam) heeft een greep, kruk, knop of handgat
  {
    const BEWEEG = /deur|deksel|klep|\bla\b|lade|vleugel|uitzetraam|openslaand raam|stolp/i, GREEP = /greep|kruk|knop|sluiting|slot|overval|handgat|uitzetter|schuif|grendel/i;
    const gezienNaam = new Set();
    for (const g of res.model.bouwGroepen ?? []) {
      if (!BEWEEG.test(g.naam) || /karm|vast raam|vaste/i.test(g.naam) || gezienNaam.has(g.naam)) continue;
      const delenG = delenVan(res.model, g.id);
      if (!delenG.length) continue;
      const bij = (p) => delenG.some((d) => binnen(d, p, 6));
      const ok = (res.model.beslagen ?? []).some((e) => GREEP.test(e.label) && bij(e.pos)) || (res.model.gaten ?? []).some((q) => GREEP.test(q.label ?? '') && bij(q.pos));
      if (!ok) { gezienNaam.add(g.naam); melding('fout', `Controle: ${g.naam} heeft geen greep, knop of handgat (wat open moet, moet je kunnen vastpakken).`, 'controle.greep'); }
    }
  }
  // 10. ijzerwaren steken niet buiten het meubel uit (een hoekijzer of scharnierblad in de lucht naast het
  //     meubel is fout); uitgezonderd: wat tegen een muur/gevel komt, voetplaten en klapconsoles
  if (!res.model.afgebroken && delen.length) {
    // omhulling: hout én bekleding (plaat, dakleer, glas) – geen ijzerwaren zelf
    const P = [...houtDelen(res.model), ...overigeVormen(res.model)].flatMap((d) => [...d.onder, ...d.boven]);
    const lo = [0, 1, 2].map((i) => Math.min(...P.map((p) => p[i]))), hi = [0, 1, 2].map((i) => Math.max(...P.map((p) => p[i])));
    const uit = new Set();
    for (const e of res.model.beslagen ?? []) {
      if (/muur|gevel|wand/i.test(`${e.toelichting ?? ''} ${e.label}`) || ['fotplatta', 'poeranker40', 'poeranker65', 'klapkonsol', 'hjul'].includes(e.id)) continue;
      const W = [e.n[1] * e.as[2] - e.n[2] * e.as[1], e.n[2] * e.as[0] - e.n[0] * e.as[2], e.n[0] * e.as[1] - e.n[1] * e.as[0]], [l, w] = e.maat;
      const ver = Math.max(...[[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].flatMap(([a, c]) => { const p = add(add(e.pos, mul(e.as, a * l)), mul(W, c * w)); return [0, 1, 2].map((i) => Math.max(lo[i] - p[i], p[i] - hi[i])); }));
      if (ver > 3) uit.add(e.label);
    }
    if (uit.size) melding('fout', `Controle: ijzerwaren steken buiten het meubel uit (${[...uit].slice(0, 3).join(', ')}): verplaats ze naar de binnenkant of naar een onderdeel waar ze op passen.`, 'controle.uitsteken');
  }
}

/** Regel 7 en 11: elk onderdeel zit vast; geen lange schroef dwars door een hoge regel. */
function vastEnLang(res, k) {
  const { delen, idx, melding, naam } = k;
  if (!res.model.afgebroken && delen.length > 1) {
    // los: uitneembaar deel dat in een sponning/geleider ligt (voorplanken compostbak) – bewust zonder bevestiging
    const vast = new Set(delen.filter((d) => d.verlijmd || d.los));
    const markeer = (p, tol) => { for (const d of idx.kandidaten(p, tol)) if (!vast.has(d) && binnen(d, p, tol)) vast.add(d); };
    const pad = (p0, dir, L, tol = 0) => { for (let k = 0.5; k <= L; k += 3) markeer(add(p0, mul(dir, k)), tol); };
    for (const f of res.model.bevestiging) if (f.pos && f.dir) pad(f.pos, f.dir, f.L ?? f.klem ?? 0);
    for (const g of res.model.gaten ?? []) pad(g.pos, g.dir, g.L ?? 0);
    for (const [p1, p2] of res.model.lijmLijnen ?? []) { const d = sub(p2, p1), L = len(d); for (let k = 0; k <= L; k += 3) markeer(add(p1, mul(d, k / (L || 1))), 3); }
    // een gebogen lamel (vervolgVan: vormen van één stuk) zit vast als één van zijn vormen vastzit
    for (const d of delen) if (d.vervolgVan && vast.has(d)) vast.add(/** @type {any} */ (d.vervolgVan));
    for (const d of delen) if (d.vervolgVan && vast.has(/** @type {any} */ (d.vervolgVan))) vast.add(d);
    const los = delen.filter((d) => !vast.has(d));
    if (los.length) melding('fout', `Controle: ${los.length} onderdeel/onderdelen zitten nergens aan vast (geen schroef, bout, lijm of gat): ${[...new Set(los.map(naam))].slice(0, 4).join(', ')}${los.length > 4 ? ' …' : ''}.`, 'controle.vast');
  }
  // 11. geen lange schroef dwars door een hoge regel om een plank vast te zetten (hoekbalkje-les in CLAUDE.md)
  const lang = langeSchroeven(res.model);
  if (lang.length) {
    const soorten = [...new Set(lang.map((x) => `${x.kop.naam} → ${x.punt.naam} (${x.schroef.L} mm)`))];
    melding('fout', `Controle: ${lang.length} schroef/schroeven gaan ${Math.round(Math.min(...lang.map((x) => x.door)))} mm of meer door een regel om een plank vast te zetten: ${soorten.slice(0, 3).join(', ')}${soorten.length > 3 ? ' …' : ''}. Gebruik een hoekbalkje (buiten 28 × 45, binnen 21 × 33) tegen de regel en korte schroeven.`, 'controle.langeSchroef');
  }
}
