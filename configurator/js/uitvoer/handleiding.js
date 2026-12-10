// Montagehandleiding in de stijl van een IKEA-handleiding (A4 staand, SVG).
//  - voorblad: totaalbeeld, gereedschap, aantal personen
//  - onderdelen: elke positie uit de stuklijst met een klein beeld, aantal en maat; bevestigingsmiddelen
//  - stappen: afgeleid uit de bouwvolgorde van het model (samenstellingen via b.begin/b.eind, losse
//    delen per soort); per stap een isometrie (eerdere delen grijs, nieuwe in houtkleur met
//    positienummer) en de bevestigingsmiddelen van die stap met aantallen.
import { dot, sub, add, mul, binnen as binnenGeo } from '../kern/geo.js';
import { VIEWS, tekenVolgorde } from './aanzicht.js';
import { isHout, houtDelen, beslagDelen, alleVormen } from '../kern/model.js';
import { A4, f, tekst, alsBladen, uitvoerOpties, idTeller } from './svg.js';
import { t as vt, eenmaal, markeer } from '../taal.js';

const { W, H } = A4, MAX_STAPPEN = 14;
/** Tekst in de handleiding (standaard 3 mm, nooit gedraaid). */
const txt = (x, y, s, { size = 3, anchor = 'start', weight = 'normal', fill = '#111' } = {}) => tekst(x, y, s, { size, anchor, weight, fill });
const V = VIEWS.iso;
const proj = (p) => [dot(p, V.r), dot(p, V.u)];
const draai = (a) => [-a[0], -a[1], a[2]];
const ACHTER = { ...V, r: draai(V.r), u: draai(V.u), d: draai(V.d) };   // zelfde isometrie, van achteren
const binnen = (d, p, tol = -0.3) => binnenGeo(d, p, tol);   // hier standaard echt ín het hout

// ---------- stappen ----------
const basis = (naam) => naam.replace(/\s*\(.*\)\s*$/, '').trim();   // "Deur (450 × 700)" → "Deur"

export function maakStappen(res) {
  const m = res.model, delen = houtDelen(m);
  // samenstellingen op het hoogste niveau, met hun bereik in de volgorde van maken (eerste t/m laatste vorm)
  const alle = alleVormen(m), idx = new Map(alle.map((d, i) => [d, i]));
  const groepen = new Map();
  for (const g of m.bouwGroepen ?? []) {
    if (g.diepte !== 0) continue;
    const ii = alle.filter((d) => d.samenstelling?.[0] === g.id).map((d) => idx.get(d));
    if (ii.length) groepen.set(g.id, { ...g, start: Math.min(...ii), eind: Math.max(...ii) + 1 });
  }
  const groepVan = (d) => groepen.get(d.samenstelling?.[0]);
  const stappen = [];
  for (const d of delen) {
    const g = groepVan(d), laatst = stappen[stappen.length - 1];
    if (g) {
      if (laatst?.groep === g) laatst.delen.push(d);
      else if (laatst?.soort === 'groep' && basis(laatst.naam) === basis(g.naam) && alle.slice(laatst.groep.eind, g.start).every((x) => !isHout(x))) { laatst.groep = g; laatst.aantal++; laatst.delen.push(d); if (laatst.naam !== g.naam) laatst.naam = basis(g.naam); }
      else stappen.push({ soort: 'groep', naam: g.naam, groep: g, aantal: 1, delen: [d] });
    } else if (laatst?.soort === 'los' && laatst.namen.has(d.naam) && laatst.namen.size === 1) laatst.delen.push(d);
    else stappen.push({ soort: 'los', naam: d.naam, namen: new Set([d.naam]), delen: [d] });
  }
  // herhalende reeksen losse stappen (A, B, C, A, B, C) samenvoegen tot één stap per soort
  for (let i = 0; i < stappen.length; i++) {
    if (stappen[i].soort !== 'los') continue;
    let j = i; while (j + 1 < stappen.length && stappen[j + 1].soort === 'los') j++;
    const blok = stappen.slice(i, j + 1), telling = new Map();
    for (const x of blok) for (const n of new Set(x.delen.map((d) => d.naam))) telling.set(n, (telling.get(n) ?? 0) + 1);
    if ([...telling.values()].some((v) => v > 1)) {
      // per onderdeelsoort één stap (volgorde van eerste verschijnen)
      const per = new Map();
      for (const x of blok) for (const d of x.delen) { const t = per.get(d.naam); if (t) t.delen.push(d); else per.set(d.naam, { soort: 'los', naam: d.naam, namen: new Set([d.naam]), delen: [d] }); }
      stappen.splice(i, blok.length, ...per.values());
    }
  }
  // herhaling "losse delen – samenstelling – losse delen – zelfde samenstelling" (bv. draaglatten + legplank per
  // vak): de losse delen samen vóór de samenstelling, en de samenstellingen samen (n×)
  for (let k = 0; k < stappen.length; k++) {
    const g = stappen[k];
    if (g.soort !== 'groep') continue;
    let k2 = k + 1;
    while (k2 < stappen.length && stappen[k2].soort === 'los') k2++;
    if (k2 >= stappen.length || k2 === k + 1 || stappen[k2].soort !== 'groep' || basis(stappen[k2].naam) !== basis(g.naam)) continue;
    const tussen = stappen.splice(k + 1, k2 - k - 1), g2 = stappen.splice(k + 1, 1)[0];
    g.aantal += g2.aantal; g.delen.push(...g2.delen); g.naam = basis(g.naam);
    const voor = stappen[k - 1];
    if (voor?.soort === 'los') { for (const t of tussen) { voor.delen.push(...t.delen); for (const n of t.namen) voor.namen.add(n); } voor.naam = [...voor.namen].join(' + '); }
    else stappen.splice(k, 0, ...tussen);
    k = -1;                                              // opnieuw beginnen (er kan meer samen)
  }
  // een blad/zitting dat eerst gemaakt is maar bovenop komt, gaat als laatste stap
  if (stappen.length > 1 && stappen[0].soort === 'los') {
    const zMin = Math.min(...stappen[0].delen.flatMap((d) => [...d.onder, ...d.boven].map((p) => p[2])));
    const rest = stappen.slice(1).flatMap((x) => x.delen);
    if (rest.length && rest.every((d) => d.midden[2] < zMin)) stappen.push(stappen.shift());
  } else if (stappen.length > 1 && stappen[0].soort === 'groep') {
    // samenstelling die eerst gemaakt wordt (bv. verlijmd blad: lijm laten drogen) maar bovenop komt:
    // apart houden en aan het eind plaatsen
    const zMin = Math.min(...stappen[0].delen.flatMap((d) => [...d.onder, ...d.boven].map((p) => p[2])));
    const rest = stappen.slice(1).flatMap((x) => x.delen);
    if (rest.length && rest.every((d) => d.midden[2] < zMin)) { stappen[0].apart = true; stappen.push({ soort: 'plaats', naam: `${stappen[0].naam} plaatsen`, delen: stappen[0].delen, namen: new Set() }); }
  }
  // te veel stappen: het kleinste paar aangrenzende losse stappen samenvoegen
  while (stappen.length > MAX_STAPPEN) {
    let best = -1, bestN = Infinity;
    for (let k = 0; k < stappen.length - 1; k++) {
      const a = stappen[k], c = stappen[k + 1];
      if (a.soort !== 'los' || c.soort !== 'los') continue;
      if (a.delen.length + c.delen.length < bestN) { bestN = a.delen.length + c.delen.length; best = k; }
    }
    if (best < 0) break;
    const a = stappen[best], c = stappen.splice(best + 1, 1)[0];
    a.delen.push(...c.delen); for (const n of c.namen) a.namen.add(n); a.naam = [...a.namen].join(' + ');
  }
  // n× dezelfde samenstelling: in de tekening alleen het eerste exemplaar
  for (const g of stappen) if (g.soort === 'groep' && g.aantal > 1) { const g0 = groepVan(g.delen[0]); g.voorbeeld = new Set(g.delen.filter((d) => groepVan(d) === g0)); }
  // samenstelling met meerdere soorten delen: deelstappen per soort (planken → klampen → schoren), zoals IKEA
  for (let k = 0; k < stappen.length; k++) {
    const g = stappen[k];
    if (g.soort !== 'groep' || g.apart) continue;
    const namen = [...new Set(g.delen.map((d) => basis(d.naam)))];
    if (namen.length < 2 || namen.length > 5) continue;
    const sub = namen.map((nm, i) => ({ ...g, naam: `${basis(g.naam)}: ${nm.toLowerCase()}`, delen: g.delen.filter((d) => basis(d.naam) === nm), binnenGroep: g.delen.filter((d) => namen.indexOf(basis(d.naam)) < i), deel: i + 1, nDelen: namen.length }));
    stappen.splice(k, 1, ...sub);
    k += sub.length - 1;
  }
  // ijzerwaren (scharnieren, grepen, sloten …) tekenen: in een samenstelling als aparte stap "ophangen/monteren"
  // direct erna (de samenstelling komt dan pas in het geheel), losse ijzerwaren bij de stap van het deel ervoor
  const perGroep = new Map();
  for (const d of beslagDelen(m)) {
    const i = idx.get(d), g = groepVan(d);
    if (g) { (perGroep.get(g) ?? perGroep.set(g, []).get(g)).push(d); continue; }
    let j = i; while (j > 0 && !isHout(alle[j])) j--;
    // direct na een samenstelling (scharnieren van een deksel na b.eind): hoort bij die samenstelling
    const gj = groepVan(alle[j]);
    if (gj && stappen.some((x) => x.soort === 'groep' && !x.apart && x.delen.includes(alle[j]))) { (perGroep.get(gj) ?? perGroep.set(gj, []).get(gj)).push(d); continue; }
    const s2 = stappen.find((x) => x.soort !== 'plaats' && x.delen.includes(alle[j]));
    if (s2) (s2.beslag ??= []).push(d);
  }
  for (let k = stappen.length - 1; k >= 0; k--) {
    const g = stappen[k];
    if (g.soort !== 'groep' || g.apart || (g.deel && g.deel !== g.nDelen)) continue;
    const alle = g.binnenGroep ? [...g.binnenGroep, ...g.delen] : g.delen;
    const gs = new Set(alle.map((d) => groepVan(d)));
    const bsl = [...gs].flatMap((x) => perGroep.get(x) ?? []);
    if (!bsl.length) continue;
    const hoofd = bsl.filter((d) => !d.beslag.vorm), soorten = [...new Set(hoofd.map((d) => d.beslag.label))];
    const sch = soorten.some((x) => /scharnier/i.test(x));
    for (let k2 = k; k2 >= 0 && stappen[k2].groep === g.groep && stappen[k2].soort === 'groep'; k2--) stappen[k2].uitgesteld = true;
    const wat = vt(basis(g.naam).replace(/:.*$/, '')), lijst = soorten.map((x) => vt(x)).join(', ');
    stappen.splice(k + 1, 0, { soort: 'beslag', naam: markeer([(sch ? vt('{wat} ophangen: {lijst}', { wat, lijst }) : vt('{wat}: {lijst} monteren', { wat, lijst })).slice(0, 80)])[0], delen: alle, beslag: bsl, aantal: g.aantal, namen: new Set() });
  }
  const stapVan = new Map();
  stappen.forEach((s, k) => { if (s.soort !== 'plaats' && s.soort !== 'beslag') s.delen.forEach((d) => stapVan.set(d, k)); });
  // bevestiging toewijzen aan de stap van het laatst geplaatste onderdeel waar hij doorheen gaat
  for (const s of stappen) { s.bev = new Map(); s.lijm = false; s.items = []; }
  const sleutel = (b) => b.soort === 'bout' ? { k: `bout M${b.d}×${b.L}`, soort: 'bout', d: b.d, L: b.L }
    : b.soort === 'schroef' ? { k: `schroef ${String(b.d).replace('.', ',')}×${b.L}`, soort: 'schroef', d: b.d, L: b.L }
      : /deuvel/i.test(b.label ?? '') ? { k: `deuvel Ø${b.d}`, soort: 'deuvel', d: b.d, L: Math.min(120, b.L ?? 40) } : null;
  const items = [...m.bevestiging, ...(m.gaten ?? []).map((g) => ({ ...g, soort: 'gat' }))];
  for (const b of items) {
    const sl = sleutel(b);
    if (!sl || !b.pos || !b.dir) continue;
    const L = b.L ?? b.klem ?? 0;
    let k = -1, apart = false;
    for (let t = 1; t < L; t += 4) { const p = add(b.pos, mul(b.dir, t)); for (const d of delen) if (stapVan.has(d) && binnen(d, p)) { const sk = stapVan.get(d); k = Math.max(k, sk); if (stappen[sk].apart) apart = true; } }
    if (k < 0) continue;
    // verbindt hij de apart gemaakte samenstelling met de rest, dan hoort hij bij het plaatsen
    if (apart && k !== stappen.findIndex((x) => x.apart)) k = stappen.findIndex((x) => x.soort === 'plaats');
    const s = stappen[k], e = s.bev.get(sl.k) ?? { ...sl, n: 0 };
    e.n++; s.bev.set(sl.k, e); s.items.push({ ...sl, pos: b.pos, dir: b.dir, Lw: L });
    if (/lijm/i.test(b.label ?? '')) s.lijm = true;
  }
  for (const n of m.lijmnaden ?? []) { const k = Math.max(stapVan.get(n.a) ?? -1, stapVan.get(n.b) ?? -1); if (k >= 0) stappen[k].lijm = true; }
  return stappen;
}

// ---------- tekenen ----------
function iso(delen, nieuw, { x, y, w, h }, { ballonnen = true, kleur = '#e6c48c', na = null, schaal = null, centrum = null, donker = null, achter = false } = {}) {
  const VV = achter ? ACHTER : V, proj = (p) => [dot(p, VV.r), dot(p, VV.u)];
  const pts = delen.flatMap((d) => [...d.onder, ...d.boven]).map(proj);
  const a0 = Math.min(...pts.map((p) => p[0])), a1 = Math.max(...pts.map((p) => p[0])), b0 = Math.min(...pts.map((p) => p[1])), b1 = Math.max(...pts.map((p) => p[1]));
  const s = schaal ?? Math.min((w - 16) / Math.max(1, a1 - a0), (h - 14) / Math.max(1, b1 - b0));
  const [ca, cb] = centrum ? proj(centrum) : [(a0 + a1) / 2, (b0 + b1) / 2];
  const ox = x + w / 2 - ca * s, oy = y + h / 2 + cb * s;
  const map = (p) => { const [a, b] = proj(p); return [ox + a * s, oy - b * s]; };
  const isNieuw = new Set(nieuw);
  let out = '';
  for (const d of tekenVolgorde(delen, VV)) for (const v of d.vlakken) {
    if (dot(v.n, VV.d) > -1e-6) continue;
    const licht = 1 - 0.22 * (1 - Math.abs(dot(v.n, VV.d)));
    const pp = v.pts.map(map).map(([px, py]) => `${f(px)},${f(py)}`).join(' ');
    if (donker?.has(d)) {
      const c = Math.round(70 * licht);
      out += `<polygon points='${pp}' fill='rgb(${c},${c},${c})' stroke='#111' stroke-width='0.15' stroke-linejoin='round'/>`;
    } else if (isNieuw.has(d)) {
      const [r, g, b] = [parseInt(kleur.slice(1, 3), 16), parseInt(kleur.slice(3, 5), 16), parseInt(kleur.slice(5, 7), 16)].map((c) => Math.round(c * licht));
      out += `<polygon points='${pp}' fill='rgb(${r},${g},${b})' stroke='#222' stroke-width='0.25' stroke-linejoin='round'/>`;
    } else {
      const c = Math.round(244 * licht + 8);
      out += `<polygon points='${pp}' fill='rgb(${c},${c},${c})' stroke='#b5b5b5' stroke-width='0.18' stroke-linejoin='round'/>`;
    }
  }
  if (ballonnen) {
    const geplaatst = [], cx = x + w / 2, cy = y + h / 2;
    const perPos = new Map();
    for (const d of nieuw) if (d.pos && !perPos.has(d.pos)) perPos.set(d.pos, d);
    for (const [pos, d] of perPos) {
      const [px, py] = map(d.midden);
      let dx = px - cx, dy = py - cy; const n = Math.hypot(dx, dy) || 1; dx /= n; dy /= n;
      let bx = px + dx * 9, by = py + dy * 7;
      for (let k = 0; k < 14 && geplaatst.some(([gx, gy]) => Math.hypot(gx - bx, gy - by) < 6.5); k++) { bx += Math.cos(k) * 3.5; by += Math.sin(k) * 3.5; }
      bx = Math.min(Math.max(bx, x + 4), x + w - 4); by = Math.min(Math.max(by, y + 4), y + h - 4);
      geplaatst.push([bx, by]);
      out += `<line x1='${f(px)}' y1='${f(py)}' x2='${f(bx)}' y2='${f(by)}' stroke='#111' stroke-width='0.15'/><circle cx='${f(px)}' cy='${f(py)}' r='0.45' fill='#111'/>`;
      out += `<circle cx='${f(bx)}' cy='${f(by)}' r='2.6' fill='#fff' stroke='#111' stroke-width='0.3'/>` + txt(bx, by + 1, pos, { size: 2.6, anchor: 'middle', weight: 'bold' });
    }
  }
  if (na) out += na(map, s);
  return out;
}

const midden = (ds) => { const p = ds.flatMap((d) => [...d.onder, ...d.boven]); return [0, 1, 2].map((i) => (Math.min(...p.map((q) => q[i])) + Math.max(...p.map((q) => q[i]))) / 2); };

/** Pijlen: de nieuwe delen komen van buitenaf (langs de hoofdas van "weg van wat er al staat") op hun plek. */
function pijlen(map, oud, nieuw, kader = null) {
  if (!oud.length || !nieuw.length) return '';
  const mo = midden(oud), uit = [], perNaam = new Map();
  for (const d of nieuw) if (!perNaam.has(d.pos ?? d.naam)) perNaam.set(d.pos ?? d.naam, d);
  for (const d of [...perNaam.values()].slice(0, 4)) {
    // langs de dikte van het deel (plank van boven, rugplank van achteren), weg van wat er al staat
    const r = sub(d.midden, mo);
    let as = d.n ? [...d.n] : null;
    if (!as) { const i = [0, 1, 2].reduce((a, c) => (Math.abs(r[c]) > Math.abs(r[a]) ? c : a), 2); as = [0, 0, 0]; as[i] = 1; }
    if (dot(as, r) < 0 || (Math.abs(as[2]) > 0.7 && as[2] < 0)) as = mul(as, -1);
    const [px, py] = map(d.midden), [qx, qy] = map(add(d.midden, mul(as, 400)));
    let dx = qx - px, dy = qy - py; const n = Math.hypot(dx, dy); if (n < 1) continue; dx /= n; dy /= n;
    // de staart mag niet buiten het kader van de stap vallen: korter maken, of weglaten als hij te kort wordt
    let L = 17;
    if (kader) for (const [c, v, lo, hi] of [[px, dx, kader[0] + 1, kader[0] + kader[2] - 1], [py, dy, kader[1] + 1, kader[1] + kader[3] - 1]]) {
      if (c < lo || c > hi) { L = 0; break; }
      if (v > 1e-6) L = Math.min(L, (hi - c) / v); else if (v < -1e-6) L = Math.min(L, (lo - c) / v);
    }
    if (L < 12) continue;
    const a = [px + dx * (L - 10), py + dy * (L - 10)], b = [px + dx * L, py + dy * L];
    uit.push(`<line x1='${f(b[0])}' y1='${f(b[1])}' x2='${f(a[0] + dx * 2)}' y2='${f(a[1] + dy * 2)}' stroke='#111' stroke-width='0.6'/>`
      + `<polygon points='${f(a[0])},${f(a[1])} ${f(a[0] + dx * 3.2 - dy * 1.5)},${f(a[1] + dy * 3.2 + dx * 1.5)} ${f(a[0] + dx * 3.2 + dy * 1.5)},${f(a[1] + dy * 3.2 - dx * 1.5)}' fill='#111'/>`);
  }
  return uit.join('');
}

/** Detailcirkel: één verbinding van deze stap uitvergroot (delen rond de schroef/bout, middel als lijn). */
function detailCirkel(delen, e, map, { cx, cy, R = 15, nieuwId }) {
  const [px, py] = map(e.pos);
  const dicht = delen.filter((d) => [...d.onder, ...d.boven].some((q) => Math.hypot(...sub(q, e.pos)) < 400) || Math.hypot(...sub(d.midden, e.pos)) < 300);
  if (!dicht.length) return '';
  const id = nieuwId(), s = (2 * R) / 140;          // 140 mm in de cirkel
  let o = `<line x1='${f(px)}' y1='${f(py)}' x2='${f(cx)}' y2='${f(cy)}' stroke='#111' stroke-width='0.2' stroke-dasharray='0.8 0.6'/><circle cx='${f(px)}' cy='${f(py)}' r='2.2' fill='none' stroke='#111' stroke-width='0.35'/>`;
  o += `<defs><clipPath id='${id}'><circle cx='${f(cx)}' cy='${f(cy)}' r='${f(R)}'/></clipPath></defs><circle cx='${f(cx)}' cy='${f(cy)}' r='${f(R)}' fill='#fff'/>`;
  o += `<g clip-path='url(#${id})'>` + iso(dicht, dicht, { x: cx - R, y: cy - R, w: 2 * R, h: 2 * R }, { ballonnen: false, schaal: s, centrum: e.pos, kleur: '#ead2a6',
    na: (m) => { const a = m(e.pos), b = m(add(e.pos, mul(e.dir, Math.min(e.Lw || e.L || 40, 120)))); return `<line x1='${f(a[0])}' y1='${f(a[1])}' x2='${f(b[0])}' y2='${f(b[1])}' stroke='#c0392b' stroke-width='0.9' stroke-linecap='round'/><circle cx='${f(a[0])}' cy='${f(a[1])}' r='0.9' fill='#c0392b'/>`; } }) + '</g>';
  o += `<circle cx='${f(cx)}' cy='${f(cy)}' r='${f(R)}' fill='none' stroke='#111' stroke-width='0.5'/>`;
  return o;
}

/** Detailcirkel bij een ijzerwaar (eerste scharnier of greep): uitvergroot, ijzerwaren donker. */
function beslagDetail(delen, bsl, map, donker, { cx, cy, R = 15, achter = false, nieuwId }) {
  const e = bsl.find((d) => /scharnier/i.test(d.beslag.label) && !d.beslag.vorm) ?? bsl.find((d) => !d.beslag.vorm);
  if (!e) return '';
  const c = e.midden, [px, py] = map(c);
  const dicht = delen.filter((d) => Math.hypot(...sub(d.midden, c)) < 600 || [...d.onder, ...d.boven].some((q) => Math.hypot(...sub(q, c)) < 250));
  const id = nieuwId(), s = (2 * R) / 260;
  let o = `<line x1='${f(px)}' y1='${f(py)}' x2='${f(cx)}' y2='${f(cy)}' stroke='#111' stroke-width='0.2' stroke-dasharray='0.8 0.6'/><circle cx='${f(px)}' cy='${f(py)}' r='2.2' fill='none' stroke='#111' stroke-width='0.35'/>`;
  o += `<defs><clipPath id='${id}'><circle cx='${f(cx)}' cy='${f(cy)}' r='${f(R)}'/></clipPath></defs><circle cx='${f(cx)}' cy='${f(cy)}' r='${f(R)}' fill='#fff'/>`;
  o += `<g clip-path='url(#${id})'>` + iso(dicht, dicht.filter((d) => !donker.has(d)), { x: cx - R, y: cy - R, w: 2 * R, h: 2 * R }, { ballonnen: false, schaal: s, centrum: c, kleur: '#ead2a6', donker, achter }) + '</g>';
  return o + `<circle cx='${f(cx)}' cy='${f(cy)}' r='${f(R)}' fill='none' stroke='#111' stroke-width='0.5'/>`;
}

/** "Omdraaien"-icoon: blokje met een gebogen pijl eromheen. */
function omdraaien(x, y) {
  return `<rect x='${f(x - 4)}' y='${f(y - 2.5)}' width='8' height='5' fill='#eee' stroke='#111' stroke-width='0.3'/>`
    + `<path d='M${f(x - 6)} ${f(y + 3)} A 7 6 0 1 1 ${f(x + 6.5)} ${f(y + 2)}' fill='none' stroke='#111' stroke-width='0.6'/>`
    + `<polygon points='${f(x + 6.5)},${f(y + 4.6)} ${f(x + 4.4)},${f(y + 1.2)} ${f(x + 8.4)},${f(y + 1.4)}' fill='#111'/>`;
}

/** Icoon van een bevestigingsmiddel op halve ware grootte, linksboven op (x, y). */
function icoon(e, x, y) {
  const L = Math.min(70, e.L / 2), r = Math.max(0.6, e.d / 4);
  if (e.soort === 'schroef') {
    return `<rect x='${f(x)}' y='${f(y - r * 1.4)}' width='1.2' height='${f(r * 2.8)}' fill='#555'/>`
      + `<polygon points='${f(x + 1.2)},${f(y - r)} ${f(x + L - 2)},${f(y - r)} ${f(x + L)},${f(y)} ${f(x + L - 2)},${f(y + r)} ${f(x + 1.2)},${f(y + r)}' fill='#888' stroke='#333' stroke-width='0.15'/>`
      + Array.from({ length: Math.floor((L - 6) / 1.6) }, (_, i) => `<line x1='${f(x + 4 + i * 1.6)}' y1='${f(y - r)}' x2='${f(x + 4.8 + i * 1.6)}' y2='${f(y + r)}' stroke='#333' stroke-width='0.12'/>`).join('');
  }
  if (e.soort === 'bout') {
    return `<path d='M${f(x)} ${f(y - r * 1.8)} A ${f(r * 1.8)} ${f(r * 1.8)} 0 0 0 ${f(x)} ${f(y + r * 1.8)} Z' fill='#777'/>`
      + `<rect x='${f(x)}' y='${f(y - r)}' width='${f(L)}' height='${f(2 * r)}' fill='#999' stroke='#333' stroke-width='0.15'/>`
      + `<rect x='${f(x + L - 3)}' y='${f(y - r * 1.6)}' width='2' height='${f(r * 3.2)}' fill='#666'/>`;
  }
  return `<rect x='${f(x)}' y='${f(y - r)}' width='${f(Math.min(25, L))}' height='${f(2 * r)}' rx='${f(r)}' fill='#d9b77e' stroke='#333' stroke-width='0.15'/>`;
}

const lijmIcoon = (x, y) => `<rect x='${f(x)}' y='${f(y - 5)}' width='5' height='8' rx='1' fill='#f3f3f3' stroke='#333' stroke-width='0.25'/><polygon points='${f(x + 1.5)},${f(y - 5)} ${f(x + 2.5)},${f(y - 8)} ${f(x + 3.5)},${f(y - 5)}' fill='#333'/>` + txt(x + 2.5, y + 1.5, 'D3', { size: 1.8, anchor: 'middle' });

function kop(nr, totaal) {
  return `<rect x='0' y='0' width='${W}' height='${H}' fill='#fff'/>` + txt(A4.nummer.x, A4.nummer.y, `${nr}/${totaal}`, { size: 3, anchor: 'end', fill: '#666' });
}

// ---------- bladen ----------
/**
 * Montagehandleiding als lijst van SVG-strings (A4, één per blad). `opties.idPrefix` geeft de clip-paden een eigen
 * voorvoegsel; de nummering begint bij elke aanroep opnieuw, dus de uitvoer is reproduceerbaar.
 * @param {any} res @param {import('./svg.js').UitvoerOpties} [opties]
 */
export function maakHandleiding(res, opties) {
  const m = res.model, delen = houtDelen(m);
  if (!delen.length) return [];
  const nieuwId = idTeller(uitvoerOpties(opties).idPrefix);
  const stappen = maakStappen(res);
  const bladen = [];
  const totaalBev = new Map();
  for (const s of stappen) for (const [k, e] of s.bev) { const t = totaalBev.get(k) ?? { ...e, n: 0 }; t.n += e.n; totaalBev.set(k, t); }

  // voorblad
  {
    let o = txt(14, 26, res.ontwerp.naam, { size: 9, weight: 'bold' }) + txt(14, 34, markeer([res.ontwerp.sv ?? ''])[0], { size: 4.5, fill: '#666' });
    o += iso(delen, delen, { x: 10, y: 45, w: 190, h: 150 }, { ballonnen: false });
    // gereedschap
    /** @type {[string, (x: number, y: number) => string][]} */
    const gs = [['zaag', (x, y) => `<polygon points='${x},${y + 10} ${x + 22},${y + 3} ${x + 22},${y + 8} ${x},${y + 14}' fill='#ddd' stroke='#333' stroke-width='0.3'/><rect x='${x + 20}' y='${y}' width='7' height='11' rx='2' fill='#c0392b'/>`],
      ['boor/schroefmachine', (x, y) => `<rect x='${x}' y='${y}' width='18' height='8' rx='2' fill='#2c6fbb'/><rect x='${x + 5}' y='${y + 8}' width='6' height='9' rx='1' fill='#2c6fbb'/><rect x='${x + 18}' y='${y + 3}' width='8' height='2' fill='#888'/>`],
      ['winkelhaak', (x, y) => `<path d='M${x} ${y} h4 v14 h16 v4 h-20 z' fill='#bbb' stroke='#333' stroke-width='0.3'/>`],
      ['meetlint', (x, y) => `<rect x='${x}' y='${y}' width='14' height='14' rx='3' fill='#f1c40f' stroke='#333' stroke-width='0.3'/><rect x='${x + 14}' y='${y + 10}' width='10' height='3' fill='#f7dc6f' stroke='#333' stroke-width='0.2'/>`],
      ['klemmen', (x, y) => `<path d='M${x} ${y} h16 v4 h-12 v10 h12 v4 h-16 z' fill='#555'/><rect x='${x + 10}' y='${y + 4}' width='2' height='10' fill='#999'/>`],
      ['schuurpapier', (x, y) => `<rect x='${x}' y='${y + 3}' width='20' height='12' fill='#e8d3a5' stroke='#333' stroke-width='0.3'/>`],
    ];
    gs.forEach(([naam, teken], i) => {
      const x = 16 + (i % 3) * 62, y = 210 + Math.floor(i / 3) * 30;
      o += teken(x, y) + txt(x, y + 24, naam, { size: 2.6, fill: '#444' });
    });
    if (stappen.some((s) => s.lijm)) o += lijmIcoon(16 + 3 * 62 - 50, 270);
    // 2 personen
    const persoon = (x, y) => `<circle cx='${x}' cy='${y}' r='3' fill='#333'/><path d='M${x - 5} ${y + 16} q0 -11 5 -11 q5 0 5 11 z' fill='#333'/>`;
    const zwaar = (res.gewicht ?? 0) > 25 || delen.some((d) => d.lengte > 1800);
    o += persoon(170, 266) + (zwaar ? persoon(184, 266) : '') + txt(177, 289, zwaar ? '2×' : '1×', { size: 3.2, anchor: 'middle', weight: 'bold' });
    bladen.push(o);
  }

  // onderdelen (posities uit de stuklijst)
  {
    const rijen = res.stuklijst;   // alleen hout en plaat
    const perBlad = 24, kol = 4, cw = (W - 20) / kol, ch = 44;
    for (let b0 = 0; b0 < rijen.length; b0 += perBlad) {
      let o = txt(10, 14, `Onderdelen${rijen.length > perBlad ? ` (${b0 / perBlad + 1})` : ''}`, { size: 5, weight: 'bold' });
      rijen.slice(b0, b0 + perBlad).forEach((r, i) => {
        const x = 10 + (i % kol) * cw, y = 20 + Math.floor(i / kol) * ch;
        o += `<rect x='${f(x + 1)}' y='${f(y)}' width='${f(cw - 2)}' height='${f(ch - 2)}' rx='2' fill='#fafafa' stroke='#ddd' stroke-width='0.3'/>`;
        o += iso([r.delen[0]], [r.delen[0]], { x: x + 2, y: y + 6, w: cw - 4, h: ch - 18 }, { ballonnen: false });
        o += `<circle cx='${f(x + 6)}' cy='${f(y + 6)}' r='3.2' fill='#fff' stroke='#111' stroke-width='0.3'/>` + txt(x + 6, y + 7.1, r.pos, { size: 3, anchor: 'middle', weight: 'bold' });
        o += txt(x + cw - 4, y + 7, `${r.aantal}×`, { size: 4, anchor: 'end', weight: 'bold' });
        const maat = r.plaat ? `${r.plaat.dikte} × ${Math.round(r.plaat.b)} × ${Math.round(r.plaat.l)}` : `${r.doorsnede.replace('x', ' × ')} × ${Math.round(r.lengte)}${r.rip ? ` (${Math.round(r.rip)})` : ''}`;
        o += txt(x + cw / 2, y + ch - 5, maat, { size: 2.6, anchor: 'middle' });
      });
      bladen.push(o);
    }
    // bevestigingsmiddelen
    if (totaalBev.size) {
      const kopB = (n) => txt(10, 14, `Bevestigingsmiddelen${n > 1 ? ` (${n})` : ''}`, { size: 5, weight: 'bold' });
      let o = kopB(1), y = 30, nB = 1;
      for (const e of [...totaalBev.values()].sort((a, c) => a.soort.localeCompare(c.soort) || a.L - c.L)) {
        if (y > H - 30) { bladen.push(o); o = kopB(++nB); y = 30; }
        o += icoon(e, 30, y) + txt(14, y + 1.2, `${e.n}×`, { size: 4, weight: 'bold' }) + txt(30 + Math.min(70, e.L / 2) + 6, y + 1.2, e.k, { size: 3, fill: '#444' });
        y += 14;
      }
      o += txt(10, H - 14, 'Schroeven en bouten op halve ware grootte. Altijd voorboren in hardhout en dicht bij een kopse kant.', { size: 2.4, fill: '#666' });
      bladen.push(o);
    }
  }

  // stappen: 4 per blad
  const cel = A4.cellen, cw = A4.cel.w, chh = A4.cel.h;
  let geplaatst = [], beslagTot = [];
  for (let k = 0; k < stappen.length; k += 4) {
    let o = '';
    stappen.slice(k, k + 4).forEach((s, j) => {
      const [x, y] = cel[j], nr = k + j + 1, o0 = o.length;
      const nu = [...new Set([...geplaatst, ...s.delen])];
      const bslNu = [...beslagTot, ...(s.beslag ?? [])], donker = new Set(bslNu);
      o += `<rect x='${x}' y='${y}' width='${cw}' height='${chh}' fill='none' stroke='#ddd' stroke-width='0.3'/>`;
      o += txt(x + 3, y + 11, nr, { size: 10, weight: 'bold' });
      if ((s.soort === 'groep' || s.soort === 'beslag') && s.aantal > 1) o += txt(x + cw - 3, y + 10, `${s.aantal}×`, { size: 6, anchor: 'end', weight: 'bold' });
      o += txt(x + 3, y + 16, markeer([eenmaal(s.naam).slice(0, 52)])[0], { size: 2.3, fill: '#888' });
      const rep = s.items.find((e) => e.soort === 'bout') ?? s.items[0];
      // onderste blok: bevestiging (2 per rij, 9 hoog) en ijzerwaren (5,5 per regel); niets weglaten
      const alleBev = [...s.bev.values()].sort((a, c) => c.n - a.n), lijst = alleBev.slice(0, 8);
      const tel = new Map();
      for (const d of s.beslag ?? []) if (!d.beslag.vorm) tel.set(d.beslag.label, (tel.get(d.beslag.label) ?? 0) + 1);
      const telL = [...tel].slice(0, 6);
      const ond = Math.max(30, Math.ceil(lijst.length / 2) * 9 + telL.length * 5.5 + (alleBev.length > 8 || tel.size > 6 ? 5 : 0) + 12);
      const yo = y + chh - (ond - 30);          // onderkant van de tekening (bij het standaardblok: y + chh)
      const los = s.soort === 'groep' && (geplaatst.length || s.binnenGroep);
      if (los) {
        // samenstelling los opbouwen (eerdere delen van deze samenstelling grijs); bij de laatste deelstap
        // zonder ophangstap klein erbij waar hij in het geheel komt
        const vb = (l) => (s.voorbeeld ? l.filter((d) => s.voorbeeld.has(d)) : l);
        const delen = vb([...(s.binnenGroep ?? []), ...s.delen]), sDelen = vb(s.delen), binnenG = vb(s.binnenGroep ?? []);
        const raak = (e) => delen.some((d) => binnen(d, add(e.pos, mul(e.dir, 3)), 0.5));
        const rep2 = s.items.find((e) => e.soort === 'bout' && raak(e)) ?? s.items.find(raak);
        const klein = !s.uitgesteld && (!s.deel || s.deel === s.nDelen) && geplaatst.length;
        o += iso(delen, sDelen, { x: x + 2, y: y + 18, w: cw - 4, h: chh - (klein ? 48 : 18) - ond }, {
          na: (map) => (binnenG.length ? pijlen(map, binnenG, sDelen, [x, y, cw, chh]) : '') + (rep2 ? detailCirkel(delen, rep2, map, { cx: x + cw - 18, cy: y + 33, nieuwId }) : ''),
        });
        if (klein) {
          o += `<rect x='${f(x + cw * 0.45)}' y='${f(yo - 60)}' width='${f(cw * 0.53)}' height='32' rx='1.5' fill='#fafafa' stroke='#ccc' stroke-width='0.25'/>`;
          o += iso(nu, s.delen, { x: x + cw * 0.45, y: yo - 60, w: cw * 0.53, h: 32 }, { ballonnen: false });
          o += `<path d='M${f(x + cw * 0.3)} ${f(yo - 62)} q 4 10 ${f(cw * 0.13)} 14' fill='none' stroke='#111' stroke-width='0.5'/><polygon points='${f(x + cw * 0.43)},${f(yo - 48)} ${f(x + cw * 0.43 - 2.6)},${f(yo - 50.2)} ${f(x + cw * 0.43 - 1.2)},${f(yo - 46.6)}' fill='#111'/>`;
        }
      } else {
        // in het geheel: nieuwe delen in houtkleur, ijzerwaren donker (met de ijzerwaren van eerdere stappen)
        const nieuw = s.soort === 'beslag' ? [...s.delen, ...s.beslag] : s.delen;
        const hoofd = (s.beslag ?? []).filter((d) => !d.beslag.vorm);
        const achter = s.soort === 'beslag' && hoofd.filter((d) => dot(d.n, V.d) > 0.2).length > hoofd.length / 2;
        o += iso([...nu, ...bslNu], nieuw, { x: x + 2, y: y + 18, w: cw - 4, h: chh - 18 - ond }, {
          donker, achter,
          ballonnen: s.soort !== 'beslag',
          na: (map) => pijlen(map, geplaatst, s.delen, [x, y, cw, chh]) + (rep ? detailCirkel(nu, rep, map, { cx: x + cw - 18, cy: y + 33, nieuwId }) : '')
            + (s.soort === 'beslag' ? beslagDetail([...nu, ...bslNu], s.beslag, map, donker, { cx: x + cw - 18, cy: y + 33, achter, nieuwId }) : ''),
        });
      }
      // van onderaf schroeven: eerst omdraaien
      const omhoog = s.items.filter((e) => e.dir?.[2] > 0.7).length;
      if (s.items.length && omhoog > s.items.length / 2) o += omdraaien(x + 30, y + 8);
      // bevestiging van deze stap
      const by = y + chh - ond + 4;
      lijst.forEach((e, i) => {
        const bx = x + 4 + (i % 2) * 46, yy = by + Math.floor(i / 2) * 9;
        o += txt(bx, yy + 1.2, `${e.n}×`, { size: 3.2, weight: 'bold' }) + icoon({ ...e, L: Math.min(e.L, 64) }, bx + 9, yy);
      });
      // ijzerwaren van deze stap (aantal per soort, per stuk als het een n× stap is)
      const per = s.soort === 'beslag' && s.aantal > 1 ? s.aantal : 1;
      telL.forEach(([lab, n], i) => {
        const yy = by + Math.ceil(lijst.length / 2) * 9 + i * 5.5 + (lijst.length ? 0 : 2);
        const l = vt(lab), tk = n % per === 0 ? vt('{n}× {lab} per stuk', { n: n / per, lab: l }) : vt('{n}× {lab} (totaal)', { n, lab: l });
        o += `<rect x='${f(x + 4)}' y='${f(yy - 2.6)}' width='7' height='3' rx='0.6' fill='#3a3a3a'/>` + txt(x + 13, yy, markeer([per > 1 ? tk : `${n}× ${l}`])[0], { size: 2.8, weight: 'bold' });
      });
      const rest = alleBev.length - lijst.length + tel.size - telL.length;
      if (rest > 0) o += txt(x + 4, y + chh - 3, vt('+ {n} soort(en) meer: zie de lijst met bevestigingsmiddelen', { n: rest }), { size: 2.2, fill: '#666' });
      if (s.lijm) o += lijmIcoon(x + cw - 9, y + chh - 8);
      if (!s.apart && !s.uitgesteld) { geplaatst = nu; beslagTot = bslNu; }
      o = o.slice(0, o0) + `<g data-cel='${x},${y},${cw},${chh}'>` + o.slice(o0) + '</g>';   // data-cel: voor tools/handleiding.mjs --check
    });
    bladen.push(o);
  }
  return alsBladen(bladen, A4, { kop });
}
