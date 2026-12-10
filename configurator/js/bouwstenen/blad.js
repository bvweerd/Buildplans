// Gedeeld onderdeel: tafelblad / zitting als plaat, losse planken of zelf
// verlijmde planken. Bruikbaar in elk ontwerp.
import { parseMaat } from '../kern/catalogus.js';

const r0 = (x) => Math.round(x);

/**
 * Parameters voor het blad. `binnen` bepaalt welke opties zinvol zijn.
 * Gebruik in ontwerp.parameters: ...bladParameters({...})
 */
export function bladParameters({ binnen = true, standaardType = 'verlijmd', doorsneden = undefined, standaardDoorsnede = undefined, richting = true, groep = 'Blad' }) {
  const types = binnen
    ? [{ waarde: 'verlijmd', label: 'Zelf verlijmde planken' }, { waarde: 'planken', label: 'Losse planken (met spleet)' }, { waarde: 'plaat', label: 'Plaatmateriaal (limfog / multiplex)' }]
    : [{ waarde: 'planken', label: 'Losse planken (met spleet)' }, { waarde: 'verlijmd', label: 'Zelf verlijmde planken (buitenlijm)' }];
  const ps = [
    { id: 'bladType', label: 'Soort blad', groep, type: 'keuze', standaard: standaardType, opties: types },
    { id: 'bladPlaat', label: 'Plaat', groep, type: 'keuze', standaard: 'limfog18', zichtbaar: (p) => p.bladType === 'plaat', opties: [
      { waarde: 'limfog18', label: 'Limfog grenen 18 mm' }, { waarde: 'limfog28', label: 'Limfog grenen 28 mm' }, { waarde: 'plywood15', label: 'Multiplex 15 mm (randen afwerken)' }] },
    { id: 'bladDoorsnede', label: 'Planken', groep, type: 'keuze', standaard: standaardDoorsnede, zichtbaar: (p) => p.bladType !== 'plaat',
      opties: doorsneden.map(([m, l]) => ({ waarde: m, label: `${m.replace('x', ' × ')} ${l}` })) },
    { id: 'bladSpleet', label: 'Spleet tussen planken', groep, type: 'getal', eenheid: 'mm', min: binnen ? 0 : 3, max: 10, stap: 1, standaard: binnen ? 2 : 6, zichtbaar: (p) => p.bladType === 'planken', hint: binnen ? '' : 'buiten ≥ 5 mm zodat water wegloopt' },
    { id: 'bladRippen', label: 'Randen recht rippen (3 mm/kant)', groep, type: 'vink', standaard: true, zichtbaar: (p) => p.bladType === 'verlijmd', hint: 'nodig bij constructiehout (afgeronde randen) voor dichte lijmnaden' },
    { id: 'bladDeuvels', label: 'Deuvels voor uitlijnen', groep, type: 'vink', standaard: false, zichtbaar: (p) => p.bladType === 'verlijmd', hint: 'houtdeuvel Ø8 elke 25 cm per naad' },
  ];
  if (richting) ps.splice(3, 0, { id: 'bladRichting', label: 'Richting planken', groep, type: 'keuze', standaard: 'breedte', zichtbaar: (p) => p.bladType !== 'plaat', opties: [
    { waarde: 'breedte', label: 'Dwars (over de breedte)' }, { waarde: 'lengte', label: 'In de lengte' }] });
  return ps;
}

const PLATEN = {
  limfog18: { soort: 'limfog_furu', dikte: 18 },
  limfog28: { soort: 'limfog_furu', dikte: 28 },
  plywood15: { soort: 'plywood', dikte: 15 },
};

/** Dikte van het blad vóór het bouwen (nodig om de rest te positioneren). */
export function bladDikte(p) {
  return p.bladType === 'plaat' ? PLATEN[p.bladPlaat].dikte : parseMaat(p.bladDoorsnede).t;
}

/**
 * Bouw het blad.
 *  x0..x1, y0..y1 : gewenste buitenmaat; z = onderkant blad
 *  aantal         : vast aantal planken (dan volgt de breedte daaruit)
 *  richting       : 'lengte' (planken langs X) of 'breedte' (planken langs Y)
 * Geeft terug: {t, x0, x1, y0, y1, planken:[{a0,a1}] (positie dwars op de planken), richting, type}
 */
export function bouwBlad(b, p, { x0, x1, y0, y1, z, aantal = undefined, richting = undefined, naam = 'Bladplank', buiten = false, overstek = 0 }) {
  const type = p.bladType;
  richting = richting ?? p.bladRichting ?? 'breedte';
  if (type === 'plaat') {
    const pl = PLATEN[p.bladPlaat];
    b.plaat({ naam: naam.replace('plank', '').trim() || 'Blad', soort: pl.soort, dikte: pl.dikte, min: [x0, y0, z], max: [x1, y1, z + pl.dikte], zicht: 'boven' });
    if (p.bladPlaat === 'plywood15') b.melding('info', 'Multiplex: zichtbare randen afwerken met een lijst (bv. 15×27 planhyvlad) of afronden en goed lakken.');
    return { t: pl.dikte, x0, x1, y0, y1, planken: [], richting, type, wSterkte: undefined };
  }
  const { t, w } = parseMaat(p.bladDoorsnede);
  const verlijmd = type === 'verlijmd';
  const rip = verlijmd && p.bladRippen ? 3 : 0;
  const wEff = w - 2 * rip;
  let gap = verlijmd ? 0 : p.bladSpleet ?? 2;
  // as dwars op de planken: 'a'; as langs de planken: 'l'
  const langsX = richting === 'lengte';
  let [a0, a1] = langsX ? [y0, y1] : [x0, x1];
  const [l0, l1] = langsX ? [x0, x1] : [y0, y1];
  let S = a1 - a0;
  const breedtes = [];
  if (aantal) {
    for (let i = 0; i < aantal; i++) breedtes.push(wEff);
  } else if (!verlijmd) {
    // losse planken: het vlak precies vullen (nooit afronden). Bij voorkeur de twee buitenste planken
    // gelijk rippen; valt een buitenplank dan te weinig op het onderstel (overstek), dan blijven de
    // buitenste planken vol en komt de gerepte plank in het midden.
    const n = Math.max(1, Math.ceil((S + gap) / (w + gap) - 1e-6));
    const buiten2 = n >= 2 ? (S - (n - 1) * gap - (n - 2) * w) / 2 : S;
    const rest = S - (n - 1) * (w + gap);
    // komt één plank minder net een paar mm tekort: die mm over de spleten verdelen (max. 3 mm per spleet)
    // in plaats van een extra smalle strook – zoals een timmerman dat doet
    const m = n - 1, tekort = S - m * w - (m - 1) * gap;
    if (m >= 2 && tekort > 0 && tekort <= 3 * (m - 1)) { gap += tekort / (m - 1); for (let i = 0; i < m; i++) breedtes.push(w); }
    else if (n === 1) breedtes.push(S);
    else if (rest >= w - 0.5) for (let i = 0; i < n; i++) breedtes.push(w);
    else if (buiten2 >= Math.max(0.5 * w, overstek + 30)) { for (let i = 0; i < n; i++) breedtes.push(i === 0 || i === n - 1 ? buiten2 : w); }
    else {
      const mid = Math.floor((n - 1) / 2);
      for (let i = 0; i < n; i++) breedtes.push(w);
      if (rest >= 0.5 * w) breedtes[mid] = rest;
      else if (n >= 3) { breedtes[mid] = (w + rest) / 2; breedtes[mid + 1] = (w + rest) / 2; }   // n planken: niets weglaten
      else breedtes.splice(0, 2, S / 2 - gap / 2, S / 2 - gap / 2);
    }
  } else {
    // verlijmd: exacte maat; buitenste planken op breedte rippen
    const n = Math.max(1, Math.ceil(S / wEff - 1e-6));
    const rest = S - (n - 2) * wEff;
    if (n === 1) breedtes.push(S);
    else if (rest / 2 >= 0.5 * wEff) { for (let i = 0; i < n; i++) breedtes.push(i === 0 || i === n - 1 ? rest / 2 : wEff); }
    else { // te smalle buitenplanken: één plank minder, alle planken iets smaller is niet mogelijk → laatste plank ripppen
      for (let i = 0; i < n - 1; i++) breedtes.push(wEff);
      breedtes.push(S - (n - 1) * wEff);
    }
  }
  const S2 = breedtes.reduce((s, x) => s + x, 0) + (breedtes.length - 1) * gap;
  if (Math.abs(S2 - S) > 1) {
    b.melding('info', `${langsX ? 'Breedte' : 'Lengte'} blad afgerond op ${breedtes.length} planken: ${r0(S2)} mm (ingesteld ${r0(S)} mm).`);
    const m = (a0 + a1) / 2; a0 = m - S2 / 2; a1 = m + S2 / 2; S = S2;
  }
  const planken = [];
  let a = a0;
  if (verlijmd && breedtes.length > 1) b.begin(`Verlijmd ${naam.toLowerCase().includes('zit') ? 'zitvlak' : 'blad'}`, `${breedtes.length} planken, ${breedtes.length - 1} lijmnaden; daarna vlak schuren en op maat zagen`);
  for (const bw of breedtes) {
    const lo = [0, 0, z], hi = [0, 0, z + t];
    if (langsX) { lo[0] = l0; hi[0] = l1; lo[1] = a; hi[1] = a + bw; } else { lo[1] = l0; hi[1] = l1; lo[0] = a; hi[0] = a + bw; }
    const ripB = Math.abs(bw - w) > 0.01 ? bw : undefined;
    const sneden = ripB ? (Math.abs(bw - wEff) < 0.5 ? 2 : (rip ? 2 : 1)) : 0;
    const dl = b.blok({ naam, doorsnede: p.bladDoorsnede, min: lo, max: hi, rip: ripB, ripSneden: sneden, zicht: 'boven' });
    if (verlijmd && breedtes.length > 1) dl.verlijmd = true;   // één paneel: 2-schroevenregel per plank geldt niet
    planken.push({ a0: a, a1: a + bw });
    a += bw + gap;
  }
  if (verlijmd && breedtes.length > 1) b.eind();
  const L = l1 - l0;
  if (verlijmd && breedtes.length > 1) {
    const naden = breedtes.length - 1;
    // lijm ± 200 g/m² lijmvlak, in eenheden van 5 ml
    b.lijmen(Math.ceil((naden * t * L * 1e-6 * 200) / 5));
    const klemmen = Math.max(2, Math.ceil(L / 300) + 1);
    b.infoRegel('Verlijmen', `${naden} naden · ${klemmen} lijmklemmen ≥ ${r0(S + 100)} mm`);
    b.extraTijd.push({ label: `Blad verlijmen (${naden} naden) + vlak schuren`, min: 15 + naden * 6 + (S * L * 1e-6) * 25 });
    if (p.bladDeuvels) {
      const n = naden * Math.max(2, Math.ceil(L / 250));
      b.artikel('houtdeuvel', n, 'Ø8, elke 25 cm per naad – deuvelmal of markeerpinnen', { verpakt: true });
      b.extraTijd.push({ label: `${n} deuvelgaten boren`, min: n * 1.5 });
    }
    if (!p.bladRippen && /konstruktionsvirke|tryck/.test(b.cat.zoekDoorsnede(p.bladDoorsnede, b.groepen)?.groep ?? '')) b.melding('let op', 'Constructiehout heeft afgeronde randen: zonder rippen krijg je zichtbare groeven in de lijmnaden.');
    if (buiten) b.melding('let op', 'Verlijmd blad buiten: gebruik D4- of PU-lijm, en reken op scheurtjes door krimpen en zwellen. Losse planken met een spleet zijn duurzamer.');
    else if (S > 400) b.melding('info', `Massief verlijmd blad werkt ± ${r0(S * 0.01)} mm in de breedte per seizoen: bevestig met wat ruimte (ovale gaten in de bladklosjes).`);
    b.stap(`Blad verlijmen: ${rip ? 'rip de randen recht (3 mm per kant), ' : ''}leg de planken met afwisselende jaarringen, ${p.bladDeuvels ? 'boor deuvelgaten, ' : ''}lijm de naden en zet ${Math.max(2, Math.ceil(L / 300) + 1)} lijmklemmen afwisselend boven/onder. Lijm na 30 min afsteken, na 24 uur vlak schuren (K80 → K120).`);
  }
  // sterkte: last op één plank (los) of op een strook van 300 mm (verlijmd/plaat)
  const bladUit = langsX ? { x0: l0, x1: l1, y0: a0, y1: a1 } : { x0: a0, x1: a1, y0: l0, y1: l1 };
  return { t, ...bladUit, planken, richting, type, wSterkte: verlijmd ? Math.min(300, S) : w };
}

/**
 * Geeft een punt [x, y] terug dat zeker op een plank ligt (niet in een spleet).
 */
export function opBlad(blad, x, y, marge = 15) {
  if (!blad.planken.length || blad.type !== 'planken') return [x, y];
  const langsX = blad.richting === 'lengte';
  const v = langsX ? y : x;
  const pl = blad.planken.reduce((best, q) => (Math.abs((q.a0 + q.a1) / 2 - v) < Math.abs((best.a0 + best.a1) / 2 - v) ? q : best));
  const r = Math.min(marge, (pl.a1 - pl.a0) / 2);       // standaard ≥ 15 mm van de rand van de plank
  const v2 = Math.min(pl.a1 - r, Math.max(pl.a0 + r, v));
  return langsX ? [x, v2] : [v2, y];
}

/** Middens van de planken (dwars-coördinaat), bv. om per plank te schroeven. */
export function plankMiddens(blad) {
  return blad.planken.map((q) => (q.a0 + q.a1) / 2);
}
