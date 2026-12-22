// Stuklijst, zaagplan (optimalisatie op standaardlengtes), bevestigingsmiddelen,
// afwerking en kostenraming.

import { oppervlak } from '../kern/geo.js';

const rnd = (x) => Math.round(x);
const r1 = (x) => Math.round(x * 10) / 10;

// ---------- stuklijst ----------
export function maakStuklijst(delen) {
  const map = new Map();
  // een gebogen lamel bestaat uit meerdere rechte vormen; alleen de eerste (met de ontwikkelde lengte) telt als stuk
  for (const d of delen.filter((x) => !x.vervolgVan)) {
    const hk = [Math.abs(d.hoekA), Math.abs(d.hoekB)].map((h) => h.toFixed(1)).sort().join('/');
    const key = d.soort === 'plaat'
      ? `P|${d.groep}|${d.t}|${rnd(d.plaat.b)}|${rnd(d.plaat.l)}|${d.naam}`
      : `B|${d.groep}|${d.doorsnede}|${rnd(d.lengte)}|${hk}|${d.naam}|${d.rip ? rnd(d.rip) : ''}`;
    if (!map.has(key)) map.set(key, { key, naam: d.naam, soort: d.soort, groep: d.groep, doorsnede: d.doorsnede, t: d.t, w: d.w, lengte: d.lengte, hoekA: d.hoekA, hoekB: d.hoekB, plaat: d.plaat, rip: d.rip, ...(d.stroken ? { stroken: d.stroken } : {}), opmerking: d.rip && !d.stroken ? [`rippen tot ${rnd(d.rip)} mm breed`, d.opmerking].filter(Boolean).join(' · ') : d.opmerking, delen: [] });
    map.get(key).delen.push(d);
  }
  const lijst = [...map.values()].sort((a, b) =>
    (a.soort === b.soort ? 0 : a.soort === 'plaat' ? 1 : -1) ||
    a.groep.localeCompare(b.groep) || b.t * b.w - a.t * a.w || b.lengte - a.lengte);
  lijst.forEach((r, i) => { r.pos = i + 1; r.aantal = r.delen.length; r.delen.forEach((d) => (d.pos = r.pos)); });
  for (const d of delen) if (d.vervolgVan) d.pos = /** @type {any} */ (d.vervolgVan).pos;
  return lijst;
}

// ---------- zaagplan ----------
/** Voorraad-tekst "45x95 1200, 800\n45x145: 2000" → [{maat, lengte}] */
export function parseVoorraad(tekst) {
  const uit = [];
  for (const regel of String(tekst ?? '').split(/\n|;/)) {
    const m = regel.match(/(\d+)\s*[x×]\s*(\d+)\s*:?\s*(.*)/i);
    if (!m) continue;
    for (const l of m[3].split(/[,\s]+/).map(Number).filter((x) => x > 0)) uit.push({ maat: `${m[1]}x${m[2]}`, lengte: l });
  }
  return uit;
}

/**
 * Per (groep, doorsnede): verdeel alle stukken over planken.
 *  - eerst eigen reststukken (voorraad, gratis), daarna koopbare lengtes
 *  - zaagsnede (3 mm) per snede, gemeten langs de plank (schuine snede: /cos α)
 *  - afkortverlies (10 mm) aan het begin van elke gekochte plank
 *  - stukken met parallelle verstekken (poten, schoren) worden in elkaar
 *    genest: de schuine snede wordt gedeeld (bespaart w·tan α per stuk)
 *  - first-fit-decreasing voor elke kandidaatlengte, daarna elke plank naar de
 *    goedkoopste passende lengte; de goedkoopste totaaloplossing wint
 */
export function maakZaagplan(stuklijst, cat, voorraadLijst = []) {
  const kerf = cat.zaagsnede, kop = cat.afkortverlies, minRest = cat.reststukBruikbaar;
  const rad = (g) => (g * Math.PI) / 180;
  const perSectie = new Map();
  for (const r of stuklijst.filter((r) => r.soort !== 'plaat')) {
    const k = `${r.groep}|${r.doorsnede}`;
    if (!perSectie.has(k)) perSectie.set(k, { groep: r.groep, doorsnede: r.doorsnede, w: r.w, stukken: [] });
    const par = Math.abs(r.hoekA) > 0.05 && Math.abs(Math.abs(r.hoekA) - Math.abs(r.hoekB)) < 0.05;
    if (r.stroken > 1) { (perSectie.get(k).stroken ??= []).push(...Array.from({ length: r.aantal }, () => ({ pos: r.pos, lengte: r.lengte, naam: r.naam, n: r.stroken }))); continue; }
    for (let i = 0; i < r.aantal; i++) perSectie.get(k).stukken.push({ pos: r.pos, lengte: r.lengte, naam: r.naam, hoek: par ? Math.abs(r.hoekA) : 0, hoekA: Math.abs(r.hoekA), hoekB: Math.abs(r.hoekB), w: r.w });
  }
  // stroken (lamellen) die in de lengte uit één plank worden gezaagd: per n even lange stroken één stuk plank
  for (const sec of perSectie.values()) {
    if (!sec.stroken) continue;
    const st = sec.stroken.sort((a, b) => b.lengte - a.lengte);
    for (let i = 0; i < st.length; i += st[i].n) {
      const groep = st.slice(i, i + st[i].n);
      sec.stukken.push({ pos: groep[0].pos, lengte: groep[0].lengte, naam: `${groep[0].naam} (${groep.length} stroken)`, hoek: 0, hoekA: 0, hoekB: 0, w: sec.w, stroken: groep.length });
    }
    delete sec.stroken;
  }
  // benodigde lengte als `s` na `vorige` op dezelfde plank komt
  const nodig = (vorige, s) => {
    if (vorige && s.hoek > 0 && Math.abs(vorige.hoek - s.hoek) < 0.05) {
      const t = Math.tan(rad(s.hoek));
      return { extra: s.lengte - s.w * t + kerf / Math.cos(rad(s.hoek)), nest: s.w * t };
    }
    return { extra: s.lengte + kerf / Math.cos(rad(Math.max(s.hoekA, vorige?.hoekB ?? 0))), nest: 0 };
  };
  const plaats = (planken, s, magNieuw) => {
    for (const p of planken) {
      const n = nodig(p.stukken[p.stukken.length - 1], s);
      if (p.gebruikt + n.extra - kerf <= p.cap + 1e-6) {
        p.stukken.push({ ...s, offset: p.gebruikt - n.nest }); p.gebruikt += n.extra; return true;
      }
    }
    if (!magNieuw) return false;
    const p = magNieuw();
    const n = nodig(null, s);
    p.stukken.push({ ...s, offset: p.gebruikt }); p.gebruikt += n.extra;
    planken.push(p); return true;
  };

  const voorraadGebruikt = [];
  const resultaat = [];
  for (const sec of perSectie.values()) {
    const stukken = sec.stukken.slice().sort((a, b) => b.lengte - a.lengte);
    const opties = cat.lengteOpties(sec.groep, sec.doorsnede);
    const maxL = opties[opties.length - 1].lengte;
    // 1. eigen voorraad
    const vr = voorraadLijst.filter((v) => v.maat === sec.doorsnede).map((v) => ({ cap: v.lengte, lengte: v.lengte, gebruikt: 0, stukken: [], voorraad: true, prijsPerM: 0 }))
      .sort((a, b) => a.cap - b.cap);
    const rest = [];
    for (const s of stukken) if (!plaats(vr, s, null)) rest.push(s);
    const vrGebruikt = vr.filter((p) => p.stukken.length);
    // 2. kopen
    let beste = { planken: [], kosten: 0, totaal: 0 };
    if (rest.length) {
      beste = null;
      for (const cap of [...new Set(opties.map((o) => o.lengte))]) {
        if (rest[0].lengte + kop > cap && cap !== maxL) continue;
        const planken = [];
        for (const s of rest) plaats(planken, s, () => ({ cap, gebruikt: kop, stukken: [] }));
        let kosten = 0, totaal = 0;
        for (const p of planken) {
          const need = p.gebruikt - kerf;
          const o = opties.filter((x) => x.lengte >= need - 1e-6).sort((a, b) => a.lengte * a.prijsPerM - b.lengte * b.prijsPerM)[0];
          const keuze = o ?? opties[opties.length - 1];
          Object.assign(p, { lengte: keuze.lengte, prijsPerM: keuze.prijsPerM, kort: keuze.kort, te_lang: !o });
          kosten += (keuze.lengte / 1000) * keuze.prijsPerM; totaal += keuze.lengte;
        }
        if (!beste || kosten < beste.kosten - 0.01 || (Math.abs(kosten - beste.kosten) < 0.01 && planken.length < beste.planken.length)) beste = { planken, kosten, totaal };
      }
    }
    const alle = [...vrGebruikt, ...beste.planken];
    for (const p of alle) {
      p.rest = Math.max(0, p.lengte - p.gebruikt);
      p.restBruikbaar = p.rest >= minRest;
      if (p.voorraad) voorraadGebruikt.push({ maat: sec.doorsnede, lengte: p.lengte });
    }
    const inkoop = new Map();
    for (const p of beste.planken) {
      const k = `${p.lengte}|${p.kort ? 1 : 0}`;
      if (!inkoop.has(k)) inkoop.set(k, { lengte: p.lengte, kort: p.kort, prijsPerM: p.prijsPerM, aantal: 0 });
      inkoop.get(k).aantal++;
    }
    const netto = stukken.reduce((t, x) => t + x.lengte, 0);
    const gekocht = beste.totaal;
    const restB = beste.planken.filter((p) => p.restBruikbaar).reduce((t, p) => t + p.rest, 0);
    const restAfval = beste.planken.filter((p) => !p.restBruikbaar).reduce((t, p) => t + p.rest, 0);
    const nettoGekocht = beste.planken.reduce((t, p) => t + p.stukken.reduce((u, x) => u + x.lengte, 0), 0);
    const genest = beste.planken.reduce((t, p) => t + p.stukken.reduce((u, x, i) => u + (i && x.hoek > 0 && Math.abs(p.stukken[i - 1].hoek - x.hoek) < 0.05 ? x.w * Math.tan(rad(x.hoek)) : 0), 0), 0);
    const zaagverlies = Math.max(0, gekocht - nettoGekocht + genest - restB - restAfval);
    resultaat.push({
      ...sec, prijsPerM: cat.prijsPerM(sec.groep, sec.doorsnede), planken: alle.sort((a, b) => (a.voorraad ? 1 : 0) - (b.voorraad ? 1 : 0) || b.lengte - a.lengte),
      inkoop: [...inkoop.values()].sort((a, b) => b.lengte - a.lengte),
      totaalM: gekocht / 1000, nodigM: netto / 1000, prijs: Math.round(beste.kosten),
      verlies: { zaag: zaagverlies, restBruikbaar: restB, afval: restAfval, genest, uitVoorraad: netto - nettoGekocht },
      benutting: gekocht ? nettoGekocht / gekocht : 1,
    });
  }
  // platen: per stuk de smalste passende plaatbreedte (limfog) of stroken uit een
  // plaat (multiplex); daarna de lengtes FFD over de borden/stroken verdelen
  const platen = maakPlaatplan(stuklijst, cat);
  const som = (f) => resultaat.reduce((t, x) => t + f(x), 0);
  const totaal = {
    gekochtM: som((x) => x.totaalM), nodigM: som((x) => x.nodigM),
    zaagM: som((x) => x.verlies.zaag) / 1000, restBruikbaarM: som((x) => x.verlies.restBruikbaar) / 1000,
    afvalM: som((x) => x.verlies.afval) / 1000, genestM: som((x) => x.verlies.genest) / 1000,
    uitVoorraadM: som((x) => x.verlies.uitVoorraad) / 1000,
  };
  return { secties: resultaat, platen, totaal, voorraadGebruikt };
}

// ---------- plaatplan ----------
function maakPlaatplan(stuklijst, cat) {
  const kerf = cat.zaagsnede;
  const groepen = new Map();
  for (const r of stuklijst.filter((r) => r.soort === 'plaat')) {
    const k = `${r.plaat.soort}|${r.plaat.dikte}`;
    if (!groepen.has(k)) groepen.set(k, { soort: r.plaat.soort, dikte: r.plaat.dikte, stukken: [] });
    for (let i = 0; i < r.aantal; i++) groepen.get(k).stukken.push({ pos: r.pos, naam: r.naam, b: Math.min(r.plaat.b, r.plaat.l), l: Math.max(r.plaat.b, r.plaat.l) });
  }
  const uit = [];
  for (const g of groepen.values()) {
    // formaten [breedte, lengte]
    const formaten = cat.plaatFormaten(g.soort, g.dikte);
    const strokenModel = cat.plaatIsStroken(g.soort); // multiplex: stroken naast elkaar uit één plaat
    if (strokenModel) {
      // multiplex: per formaat stroken maken (per breedte, lengtes FFD), daarna
      // stroken van verschillende breedte naast elkaar op platen verdelen (FFD)
      let beste = null;
      for (const [fb, fl] of formaten) {
        const stukken = g.stukken.slice().sort((a, b) => b.b - a.b || b.l - a.l);
        if (stukken.some((s) => s.b > fb || s.l > fl)) continue;
        const perB = new Map();
        for (const s of stukken) { if (!perB.has(s.b)) perB.set(s.b, []); perB.get(s.b).push(s); }
        const stroken = [];
        for (const [sb, lijst] of perB) {
          const eigen = [];
          for (const s of lijst) {
            let st = eigen.find((x) => x.gebruikt + s.l <= fl + 1e-6);
            if (!st) { st = { b: sb, gebruikt: 0, stukken: [] }; eigen.push(st); }
            st.stukken.push({ ...s, offset: st.gebruikt }); st.gebruikt += s.l + kerf;
          }
          stroken.push(...eigen);
        }
        stroken.sort((a, b) => b.b - a.b);
        const platen = [];
        for (const st of stroken) {
          let pl = platen.find((x) => x.gebruikt + st.b <= fb + 1e-6);
          if (!pl) { pl = { gebruikt: 0, stroken: [] }; platen.push(pl); }
          pl.stroken.push({ ...st, offsetB: pl.gebruikt }); pl.gebruikt += st.b + kerf;
        }
        const prijs = platen.length * cat.plaatPrijs(g.soort, g.dikte, fb, fl);
        if (!beste || prijs < beste.prijs) beste = { b: fb, l: fl, aantal: platen.length, prijs, platen, stroken };
      }
      if (!beste) { for (const s of g.stukken) uit.push({ soort: g.soort, dikte: g.dikte, fout: true, stukken: [s], aantal: 0, prijs: 0, borden: [] }); continue; }
      const rest = (beste.aantal * beste.b * beste.l - g.stukken.reduce((t, s) => t + s.b * s.l, 0)) / 1e6;
      uit.push({
        soort: g.soort, dikte: g.dikte, formaat: { b: beste.b, l: beste.l }, aantal: beste.aantal, prijs: beste.prijs,
        strookBreedte: Math.max(...beste.stroken.map((x) => x.b)), perPlaat: Math.max(...beste.platen.map((x) => x.stroken.length)),
        stroken: beste.stroken, platenIndeling: beste.platen, restM2: rest, posities: [...new Set(g.stukken.map((s) => s.pos))], stukken: g.stukken,
      });
      continue;
    }
    // limfog (vaste breedtes): per stuk de smalste passende breedte, lengtes FFD
    const perB = new Map();
    for (const s of g.stukken.sort((a, b) => b.l - a.l)) {
      const kand = formaten.filter(([fb, fl]) => fb >= s.b && fl >= s.l);
      if (!kand.length) { uit.push({ soort: g.soort, dikte: g.dikte, fout: true, stukken: [s], aantal: 0, prijs: 0, borden: [] }); continue; }
      const sb = Math.min(...kand.map(([fb]) => fb));
      if (!perB.has(sb)) perB.set(sb, []);
      perB.get(sb).push(s);
    }
    for (const [sb, stukken] of perB) {
      const lengtes = formaten.filter(([fb]) => fb === sb).map(([, fl]) => fl).sort((a, c) => a - c);
      const maxL = lengtes[lengtes.length - 1];
      if (stukken.some((s) => s.l > maxL)) continue;
      // FFD in panelen van maximale lengte, daarna elk paneel naar de goedkoopste passende lengte
      const stroken = [];
      for (const s of stukken) {
        let st = stroken.find((x) => x.gebruikt + s.l <= maxL + 1e-6);
        if (!st) { st = { b: sb, gebruikt: 0, stukken: [] }; stroken.push(st); }
        st.stukken.push({ ...s, offset: st.gebruikt }); st.gebruikt += s.l + kerf;
      }
      const perL = new Map();
      for (const st of stroken) {
        const nodig = st.gebruikt - kerf;
        const fl = lengtes.filter((l) => l >= nodig - 1e-6).sort((a, c) => cat.plaatPrijs(g.soort, g.dikte, sb, a) - cat.plaatPrijs(g.soort, g.dikte, sb, c))[0];
        if (!perL.has(fl)) perL.set(fl, []);
        perL.get(fl).push(st);
      }
      for (const [fl, lijst] of perL) {
        const stukkenL = lijst.flatMap((x) => x.stukken);
        const rest = (lijst.length * sb * fl - stukkenL.reduce((t, s) => t + s.b * s.l, 0)) / 1e6;
        uit.push({ soort: g.soort, dikte: g.dikte, formaat: { b: sb, l: fl }, aantal: lijst.length, prijs: lijst.length * cat.plaatPrijs(g.soort, g.dikte, sb, fl), strookBreedte: sb, perPlaat: 1, stroken: lijst, restM2: rest, posities: [...new Set(stukkenL.map((x) => x.pos))], stukken: stukkenL });
      }
    }
  }
  return uit;
}

// ---------- bevestiging ----------
function verpakking(aantal, opties) {
  if (!opties?.length) return { tekst: `${aantal} st`, stuks: aantal };
  const o = [...opties].sort((a, b) => a - b);
  const p = o.find((x) => x >= aantal);
  if (p) return { tekst: `1 × fp ${p}`, stuks: p };
  const g = o[o.length - 1];
  const n = Math.ceil(aantal / g);
  return { tekst: `${n} × fp ${g}`, stuks: n * g };
}

export function maakBevestigingslijst(bev, cat, { lijm = 0, buiten = true, overig = [] } = {}) {
  const map = new Map();
  const matNaam = (m) => cat.bev.materialen[m]?.naam ?? m;
  for (const f of bev) {
    const key = f.soort === 'bout' ? `bout|${f.d}|${f.L}|${f.mat}` : `schroef|${f.type}|${f.L}|${f.mat}`;
    if (!map.has(key)) map.set(key, { ...f, aantal: 0, labels: new Set() });
    const e = map.get(key); e.aantal++; if (f.label) e.labels.add(f.label);
  }
  const regels = [];
  for (const e of map.values()) {
    if (e.soort === 'bout') {
      const prijs = cat.boutPrijs(e.d, e.L, e.mat);
      regels.push({ naam: `Slotbout M${e.d}×${e.L}`, sv: 'Slottbult', mat: matNaam(e.mat), aantal: e.aantal, kopen: `${e.aantal} st`, prijsSt: prijs, prijs: r1(prijs * e.aantal), toelichting: `boorgat Ø${e.gat} mm – ${[...e.labels].join(', ')}` });
      const b = cat.bev.bouten;
      regels.push({ naam: `Ring M${e.d} (groot)`, sv: 'Bricka', mat: matNaam(e.mat), aantal: e.aantal, kopen: `${e.aantal} st`, prijsSt: b.bricka.prijs_st[e.mat], prijs: r1(b.bricka.prijs_st[e.mat] * e.aantal), toelichting: 'onder de moer' });
      regels.push({ naam: `Moer M${e.d}`, sv: 'Mutter', mat: matNaam(e.mat), aantal: e.aantal, kopen: `${e.aantal} st`, prijsSt: b.mutter.prijs_st[e.mat], prijs: r1(b.mutter.prijs_st[e.mat] * e.aantal), toelichting: '' });
    } else {
      const s = cat.bev.schroeven[e.type];
      const reserve = Math.ceil(e.aantal * 1.1);
      const v = verpakking(reserve, s.verpakkingen);
      const prijsSt = cat.schroefPrijs(e.type, e.L, e.mat);
      regels.push({ naam: `${s.naam_nl} ${String(s.diameter).replace('.', ',')}×${e.L}`, sv: s.naam_sv, mat: matNaam(e.mat), aantal: e.aantal, kopen: v.tekst, prijsSt, prijs: r1(prijsSt * v.stuks), toelichting: `${s.voorboren_mm ? `voorboren Ø${String(s.voorboren_mm).replace('.', ',')} bij kopse kant – ` : ''}${[...e.labels].join(', ')}` });
    }
  }
  for (const o of overig) {
    const v = verpakking(o.aantal, o.verpakkingen);
    regels.push({ naam: o.naam, sv: o.sv ?? '', mat: '', aantal: o.aantal, kopen: v.tekst, prijsSt: o.prijsSt, prijs: r1(o.prijsSt * v.stuks), toelichting: o.toelichting ?? '' });
  }
  if (lijm > 0) {
    const l = buiten ? cat.bev.overig.lijm_buiten : cat.bev.overig.lijm_binnen;
    const ml = lijm * l.ml_per_verbinding;
    const n = Math.max(1, Math.ceil(ml / l.inhoud_ml));
    regels.push({ naam: l.naam_nl, sv: '', mat: '', aantal: `${Math.round(ml)} ml`, kopen: `${n} × ${l.inhoud_ml} ml`, prijsSt: l.prijs, prijs: r1(n * l.prijs), toelichting: `± ${Math.round(ml)} ml` });
  }
  return regels;
}

// ---------- afwerking ----------
export function maakAfwerking(delen, cat, afwerkingId) {
  // d.afwerken === false: niet schilderen (regelwerk); d.afwerkFactor: deel van het oppervlak (bv. alleen buitenkant)
  delen = delen.filter((d) => d.afwerken !== false);
  const m2 = delen.reduce((s, d) => s + oppervlak(d) * (d.afwerkFactor ?? 1), 0) / 1e6;
  const regels = [];
  const a = Object.hasOwn(cat.afw.afwerkingen, afwerkingId) ? cat.afw.afwerkingen[afwerkingId] : null;
  if (a && afwerkingId !== 'geen') {
    const liter = (m2 * a.lagen) / a.dekking_m2_per_l * 1.1;
    const vp = a.verpakkingen ?? [];
    // goedkoopste combinatie (kleine knapzak op 0,05 l nauwkeurig)
    const stap = 0.05, N = Math.ceil(liter / stap);
    const best = new Array(N + 1).fill(Infinity), keuze = new Array(N + 1).fill(null);
    best[0] = 0;
    for (let i = 1; i <= N; i++) for (const v of vp) {
      const j = Math.max(0, i - Math.round(v.l / stap));
      if (best[j] + v.prijs < best[i]) { best[i] = best[j] + v.prijs; keuze[i] = { v, j }; }
    }
    const telling = new Map();
    for (let i = N; i > 0 && keuze[i]; i = keuze[i].j) telling.set(keuze[i].v.l, (telling.get(keuze[i].v.l) ?? 0) + 1);
    regels.push({ naam: a.naam_nl, aantal: `${r1(liter)} l`, kopen: [...telling].map(([l, n]) => `${n} × ${String(l).replace('.', ',')} l`).join(' + '), prijs: Math.round(best[N]), toelichting: `${r1(m2)} m² × ${a.lagen} lagen, ${a.dekking_m2_per_l} m²/l${a.opmerking ? ' – ' + a.opmerking : ''}` });
  }
  const sp = cat.afw.schuurpapier;
  const pakken = Math.max(1, Math.ceil(m2 / sp.m2_per_pak));
  regels.push({ naam: sp.naam_nl, aantal: `${r1(m2)} m²`, kopen: `${pakken} pak`, prijs: pakken * sp.prijs_per_pak, toelichting: 'randen afronden, splinters weg' });
  return { m2, regels };
}

export function maakKosten({ zaagplan, bevestiging, afwerking }) {
  const hout = zaagplan.secties.reduce((s, x) => s + x.prijs, 0) + zaagplan.platen.reduce((s, x) => s + x.prijs, 0);
  const bev = bevestiging.reduce((s, x) => s + x.prijs, 0);
  const afw = afwerking.regels.reduce((s, x) => s + x.prijs, 0);
  return { hout: Math.round(hout), bevestiging: Math.round(bev), afwerking: Math.round(afw), totaal: Math.round(hout + bev + afw) };
}
