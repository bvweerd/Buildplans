// Montagehandleiding in de stijl van een IKEA-handleiding (A4 staand, SVG).
//  - voorblad: totaalbeeld, gereedschap, aantal personen
//  - onderdelen: elke positie uit de stuklijst met een klein beeld, aantal en maat; bevestigingsmiddelen
//  - stappen: afgeleid uit de bouwvolgorde van het model (samenstellingen via b.begin/b.eind, losse
//    delen per soort); per stap een isometrie (eerdere delen grijs, nieuwe in houtkleur met
//    positienummer) en de bevestigingsmiddelen van die stap met aantallen.
import { dot, sub, add, mul, inside as insideGeo } from '../core/geo.js';
import { VIEWS, drawOrder } from './elevation.js';
import { isWood, woodParts, hardwareParts, everyShapes } from '../core/model.js';
import { A4, f, text, asPages, outputOptions, idCounter } from './svg.js';
import { t as vt, once, mark } from '../language.js';

const { W, H } = A4, MAX_STEPS = 14;
/** Tekst in de handleiding (standaard 3 mm, nooit gedraaid). */
const txt = (x, y, s, { size = 3, anchor = 'start', weight = 'normal', fill = '#111' } = {}) => text(x, y, s, { size, anchor, weight, fill });
const V = VIEWS.iso;
const proj = (p) => [dot(p, V.r), dot(p, V.u)];
const runDesign = (a) => [-a[0], -a[1], a[2]];
const REAR = { ...V, r: runDesign(V.r), u: runDesign(V.u), d: runDesign(V.d) };   // zelfde isometrie, van achteren
const inside = (d, p, tol = -0.3) => insideGeo(d, p, tol);   // hier standaard echt ín het hout

// ---------- stappen ----------
const basis = (name) => name.replace(/\s*\(.*\)\s*$/, '').trim();   // "Deur (450 × 700)" → "Deur"

export function makeSteps(res) {
  const m = res.model, parts = woodParts(m);
  // samenstellingen op het hoogste niveau, met hun bereik in de volgorde van maken (eerste t/m laatste vorm)
  const every = everyShapes(m), idx = new Map(every.map((d, i) => [d, i]));
  const groups = new Map();
  for (const g of m.buildGroups ?? []) {
    if (g.depth !== 0) continue;
    const ii = every.filter((d) => d.assembly?.[0] === g.id).map((d) => idx.get(d));
    if (ii.length) groups.set(g.id, { ...g, start: Math.min(...ii), end: Math.max(...ii) + 1 });
  }
  const groupFrom = (d) => groups.get(d.assembly?.[0]);
  const steps = [];
  for (const d of parts) {
    const g = groupFrom(d), last = steps[steps.length - 1];
    if (g) {
      if (last?.group === g) last.parts.push(d);
      else if (last?.kind === 'group' && basis(last.name) === basis(g.name) && every.slice(last.group.end, g.start).every((x) => !isWood(x))) { last.group = g; last.count++; last.parts.push(d); if (last.name !== g.name) last.name = basis(g.name); }
      else steps.push({ kind: 'group', name: g.name, group: g, count: 1, parts: [d] });
    } else if (last?.kind === 'loose' && last.names.has(d.name) && last.names.size === 1) last.parts.push(d);
    else steps.push({ kind: 'loose', name: d.name, names: new Set([d.name]), parts: [d] });
  }
  // herhalende reeksen losse stappen (A, B, C, A, B, C) samenvoegen tot één stap per soort
  for (let i = 0; i < steps.length; i++) {
    if (steps[i].kind !== 'loose') continue;
    let j = i; while (j + 1 < steps.length && steps[j + 1].kind === 'loose') j++;
    const block = steps.slice(i, j + 1), tallyList = new Map();
    for (const x of block) for (const n of new Set(x.parts.map((d) => d.name))) tallyList.set(n, (tallyList.get(n) ?? 0) + 1);
    if ([...tallyList.values()].some((v) => v > 1)) {
      // per onderdeelsoort één stap (volgorde van eerste verschijnen)
      const per = new Map();
      for (const x of block) for (const d of x.parts) { const t = per.get(d.name); if (t) t.parts.push(d); else per.set(d.name, { kind: 'loose', name: d.name, names: new Set([d.name]), parts: [d] }); }
      steps.splice(i, block.length, ...per.values());
    }
  }
  // herhaling "losse delen – samenstelling – losse delen – zelfde samenstelling" (bv. draaglatten + legplank per
  // vak): de losse delen samen vóór de samenstelling, en de samenstellingen samen (n×)
  for (let k = 0; k < steps.length; k++) {
    const g = steps[k];
    if (g.kind !== 'group') continue;
    let k2 = k + 1;
    while (k2 < steps.length && steps[k2].kind === 'loose') k2++;
    if (k2 >= steps.length || k2 === k + 1 || steps[k2].kind !== 'group' || basis(steps[k2].name) !== basis(g.name)) continue;
    const between = steps.splice(k + 1, k2 - k - 1), g2 = steps.splice(k + 1, 1)[0];
    g.count += g2.count; g.parts.push(...g2.parts); g.name = basis(g.name);
    const front = steps[k - 1];
    if (front?.kind === 'loose') { for (const t of between) { front.parts.push(...t.parts); for (const n of t.names) front.names.add(n); } front.name = [...front.names].join(' + '); }
    else steps.splice(k, 0, ...between);
    k = -1;                                              // opnieuw beginnen (er kan meer samen)
  }
  // een blad/zitting dat eerst gemaakt is maar bovenop komt, gaat als laatste stap
  if (steps.length > 1 && steps[0].kind === 'loose') {
    const zMin = Math.min(...steps[0].parts.flatMap((d) => [...d.lower, ...d.upper].map((p) => p[2])));
    const rest = steps.slice(1).flatMap((x) => x.parts);
    if (rest.length && rest.every((d) => d.middle[2] < zMin)) steps.push(steps.shift());
  } else if (steps.length > 1 && steps[0].kind === 'group') {
    // samenstelling die eerst gemaakt wordt (bv. verlijmd blad: lijm laten drogen) maar bovenop komt:
    // apart houden en aan het eind plaatsen
    const zMin = Math.min(...steps[0].parts.flatMap((d) => [...d.lower, ...d.upper].map((p) => p[2])));
    const rest = steps.slice(1).flatMap((x) => x.parts);
    if (rest.length && rest.every((d) => d.middle[2] < zMin)) { steps[0].separate = true; steps.push({ kind: 'place', name: `${steps[0].name} places`, parts: steps[0].parts, names: new Set() }); }
  }
  // te veel stappen: het kleinste paar aangrenzende losse stappen samenvoegen
  while (steps.length > MAX_STEPS) {
    let best = -1, bestN = Infinity;
    for (let k = 0; k < steps.length - 1; k++) {
      const a = steps[k], c = steps[k + 1];
      if (a.kind !== 'loose' || c.kind !== 'loose') continue;
      if (a.parts.length + c.parts.length < bestN) { bestN = a.parts.length + c.parts.length; best = k; }
    }
    if (best < 0) break;
    const a = steps[best], c = steps.splice(best + 1, 1)[0];
    a.parts.push(...c.parts); for (const n of c.names) a.names.add(n); a.name = [...a.names].join(' + ');
  }
  // n× dezelfde samenstelling: in de tekening alleen het eerste exemplaar
  for (const g of steps) if (g.kind === 'group' && g.count > 1) { const g0 = groupFrom(g.parts[0]); g.example = new Set(g.parts.filter((d) => groupFrom(d) === g0)); }
  // samenstelling met meerdere soorten delen: deelstappen per soort (planken → klampen → schoren), zoals IKEA
  for (let k = 0; k < steps.length; k++) {
    const g = steps[k];
    if (g.kind !== 'group' || g.separate) continue;
    const names = [...new Set(g.parts.map((d) => basis(d.name)))];
    if (names.length < 2 || names.length > 5) continue;
    const sub = names.map((nm, i) => ({ ...g, name: `${basis(g.name)}: ${nm.toLowerCase()}`, parts: g.parts.filter((d) => basis(d.name) === nm), insideGroup: g.parts.filter((d) => names.indexOf(basis(d.name)) < i), part: i + 1, nParts: names.length }));
    steps.splice(k, 1, ...sub);
    k += sub.length - 1;
  }
  // ijzerwaren (scharnieren, grepen, sloten …) tekenen: in een samenstelling als aparte stap "ophangen/monteren"
  // direct erna (de samenstelling komt dan pas in het geheel), losse ijzerwaren bij de stap van het deel ervoor
  const perGroup = new Map();
  for (const d of hardwareParts(m)) {
    const i = idx.get(d), g = groupFrom(d);
    if (g) { (perGroup.get(g) ?? perGroup.set(g, []).get(g)).push(d); continue; }
    let j = i; while (j > 0 && !isWood(every[j])) j--;
    // direct na een samenstelling (scharnieren van een deksel na b.eind): hoort bij die samenstelling
    const gj = groupFrom(every[j]);
    if (gj && steps.some((x) => x.kind === 'group' && !x.separate && x.parts.includes(every[j]))) { (perGroup.get(gj) ?? perGroup.set(gj, []).get(gj)).push(d); continue; }
    const s2 = steps.find((x) => x.kind !== 'place' && x.parts.includes(every[j]));
    if (s2) (s2.hardware ??= []).push(d);
  }
  for (let k = steps.length - 1; k >= 0; k--) {
    const g = steps[k];
    if (g.kind !== 'group' || g.separate || (g.part && g.part !== g.nParts)) continue;
    const every = g.insideGroup ? [...g.insideGroup, ...g.parts] : g.parts;
    const gs = new Set(every.map((d) => groupFrom(d)));
    const bsl = [...gs].flatMap((x) => perGroup.get(x) ?? []);
    if (!bsl.length) continue;
    const main = bsl.filter((d) => !d.hardware.shape), kinds = [...new Set(main.map((d) => d.hardware.label))];
    const sch = kinds.some((x) => /hinge/i.test(x));
    for (let k2 = k; k2 >= 0 && steps[k2].group === g.group && steps[k2].kind === 'group'; k2--) steps[k2].deferred = true;
    const what = vt(basis(g.name).replace(/:.*$/, '')), list = kinds.map((x) => vt(x)).join(', ');
    steps.splice(k + 1, 0, { kind: 'hardware', name: mark([(sch ? vt('Hang {what}: {list}', { what, list }) : vt('{what}: fit {list}', { what, list })).slice(0, 80)])[0], parts: every, hardware: bsl, count: g.count, names: new Set() });
  }
  const stepFrom = new Map();
  steps.forEach((s, k) => { if (s.kind !== 'place' && s.kind !== 'hardware') s.parts.forEach((d) => stepFrom.set(d, k)); });
  // bevestiging toewijzen aan de stap van het laatst geplaatste onderdeel waar hij doorheen gaat
  for (const s of steps) { s.fix = new Map(); s.glueLine = false; s.items = []; }
  const key = (b) => b.kind === 'bolt' ? { k: `bolt M${b.d}×${b.L}`, kind: 'bolt', d: b.d, L: b.L }
    : b.kind === 'screw' ? { k: `screw ${String(b.d)}×${b.L}`, kind: 'screw', d: b.d, L: b.L }
      : /dowel/i.test(b.label ?? '') ? { k: `dowel Ø${b.d}`, kind: 'dowel', d: b.d, L: Math.min(120, b.L ?? 40) } : null;
  const items = [...m.fastening, ...(m.holes ?? []).map((g) => ({ ...g, kind: 'hole' }))];
  for (const b of items) {
    const sl = key(b);
    if (!sl || !b.pos || !b.dir) continue;
    const L = b.L ?? b.clamp ?? 0;
    let k = -1, separate = false;
    for (let t = 1; t < L; t += 4) { const p = add(b.pos, mul(b.dir, t)); for (const d of parts) if (stepFrom.has(d) && inside(d, p)) { const sk = stepFrom.get(d); k = Math.max(k, sk); if (steps[sk].separate) separate = true; } }
    if (k < 0) continue;
    // verbindt hij de apart gemaakte samenstelling met de rest, dan hoort hij bij het plaatsen
    if (separate && k !== steps.findIndex((x) => x.separate)) k = steps.findIndex((x) => x.kind === 'place');
    const s = steps[k], e = s.fix.get(sl.k) ?? { ...sl, n: 0 };
    e.n++; s.fix.set(sl.k, e); s.items.push({ ...sl, pos: b.pos, dir: b.dir, Lw: L });
    if (/glue/i.test(b.label ?? '')) s.glueLine = true;
  }
  for (const n of m.glueSeams ?? []) { const k = Math.max(stepFrom.get(n.a) ?? -1, stepFrom.get(n.b) ?? -1); if (k >= 0) steps[k].glueLine = true; }
  return steps;
}

// ---------- tekenen ----------
function iso(parts, fresh, { x, y, w, h }, { balloons = true, colour = '#e6c48c', na = null, scale = null, centreOf = null, dark = null, rear = false } = {}) {
  const VV = rear ? REAR : V, proj = (p) => [dot(p, VV.r), dot(p, VV.u)];
  const pts = parts.flatMap((d) => [...d.lower, ...d.upper]).map(proj);
  const a0 = Math.min(...pts.map((p) => p[0])), a1 = Math.max(...pts.map((p) => p[0])), b0 = Math.min(...pts.map((p) => p[1])), b1 = Math.max(...pts.map((p) => p[1]));
  const s = scale ?? Math.min((w - 16) / Math.max(1, a1 - a0), (h - 14) / Math.max(1, b1 - b0));
  const [ca, cb] = centreOf ? proj(centreOf) : [(a0 + a1) / 2, (b0 + b1) / 2];
  const ox = x + w / 2 - ca * s, oy = y + h / 2 + cb * s;
  const map = (p) => { const [a, b] = proj(p); return [ox + a * s, oy - b * s]; };
  const isFresh = new Set(fresh);
  let out = '';
  for (const d of drawOrder(parts, VV)) for (const v of d.surfaces) {
    if (dot(v.n, VV.d) > -1e-6) continue;
    const light = 1 - 0.22 * (1 - Math.abs(dot(v.n, VV.d)));
    const pp = v.pts.map(map).map(([px, py]) => `${f(px)},${f(py)}`).join(' ');
    if (dark?.has(d)) {
      const c = Math.round(70 * light);
      out += `<polygon points='${pp}' fill='rgb(${c},${c},${c})' stroke='#111' stroke-width='0.15' stroke-linejoin='round'/>`;
    } else if (isFresh.has(d)) {
      const [r, g, b] = [parseInt(colour.slice(1, 3), 16), parseInt(colour.slice(3, 5), 16), parseInt(colour.slice(5, 7), 16)].map((c) => Math.round(c * light));
      out += `<polygon points='${pp}' fill='rgb(${r},${g},${b})' stroke='#222' stroke-width='0.25' stroke-linejoin='round'/>`;
    } else {
      const c = Math.round(244 * light + 8);
      out += `<polygon points='${pp}' fill='rgb(${c},${c},${c})' stroke='#b5b5b5' stroke-width='0.18' stroke-linejoin='round'/>`;
    }
  }
  if (balloons) {
    const placed = [], cx = x + w / 2, cy = y + h / 2;
    const perPos = new Map();
    for (const d of fresh) if (d.pos && !perPos.has(d.pos)) perPos.set(d.pos, d);
    for (const [pos, d] of perPos) {
      const [px, py] = map(d.middle);
      let dx = px - cx, dy = py - cy; const n = Math.hypot(dx, dy) || 1; dx /= n; dy /= n;
      let bx = px + dx * 9, by = py + dy * 7;
      for (let k = 0; k < 14 && placed.some(([gx, gy]) => Math.hypot(gx - bx, gy - by) < 6.5); k++) { bx += Math.cos(k) * 3.5; by += Math.sin(k) * 3.5; }
      bx = Math.min(Math.max(bx, x + 4), x + w - 4); by = Math.min(Math.max(by, y + 4), y + h - 4);
      placed.push([bx, by]);
      out += `<line x1='${f(px)}' y1='${f(py)}' x2='${f(bx)}' y2='${f(by)}' stroke='#111' stroke-width='0.15'/><circle cx='${f(px)}' cy='${f(py)}' r='0.45' fill='#111'/>`;
      out += `<circle cx='${f(bx)}' cy='${f(by)}' r='2.6' fill='#fff' stroke='#111' stroke-width='0.3'/>` + txt(bx, by + 1, pos, { size: 2.6, anchor: 'middle', weight: 'bold' });
    }
  }
  if (na) out += na(map, s);
  return out;
}

const middle = (ds) => { const p = ds.flatMap((d) => [...d.lower, ...d.upper]); return [0, 1, 2].map((i) => (Math.min(...p.map((q) => q[i])) + Math.max(...p.map((q) => q[i]))) / 2); };

/** Pijlen: de nieuwe delen komen van buitenaf (langs de hoofdas van "weg van wat er al staat") op hun plek. */
function arrows(map, old, fresh, casing = null) {
  if (!old.length || !fresh.length) return '';
  const mo = middle(old), out = [], perName = new Map();
  for (const d of fresh) if (!perName.has(d.pos ?? d.name)) perName.set(d.pos ?? d.name, d);
  for (const d of [...perName.values()].slice(0, 4)) {
    // langs de dikte van het deel (plank van boven, rugplank van achteren), weg van wat er al staat
    const r = sub(d.middle, mo);
    let as = d.n ? [...d.n] : null;
    if (!as) { const i = [0, 1, 2].reduce((a, c) => (Math.abs(r[c]) > Math.abs(r[a]) ? c : a), 2); as = [0, 0, 0]; as[i] = 1; }
    if (dot(as, r) < 0 || (Math.abs(as[2]) > 0.7 && as[2] < 0)) as = mul(as, -1);
    const [px, py] = map(d.middle), [qx, qy] = map(add(d.middle, mul(as, 400)));
    let dx = qx - px, dy = qy - py; const n = Math.hypot(dx, dy); if (n < 1) continue; dx /= n; dy /= n;
    // de staart mag niet buiten het kader van de stap vallen: korter maken, of weglaten als hij te kort wordt
    let L = 17;
    if (casing) for (const [c, v, lo, hi] of [[px, dx, casing[0] + 1, casing[0] + casing[2] - 1], [py, dy, casing[1] + 1, casing[1] + casing[3] - 1]]) {
      if (c < lo || c > hi) { L = 0; break; }
      if (v > 1e-6) L = Math.min(L, (hi - c) / v); else if (v < -1e-6) L = Math.min(L, (lo - c) / v);
    }
    if (L < 12) continue;
    const a = [px + dx * (L - 10), py + dy * (L - 10)], b = [px + dx * L, py + dy * L];
    out.push(`<line x1='${f(b[0])}' y1='${f(b[1])}' x2='${f(a[0] + dx * 2)}' y2='${f(a[1] + dy * 2)}' stroke='#111' stroke-width='0.6'/>`
      + `<polygon points='${f(a[0])},${f(a[1])} ${f(a[0] + dx * 3.2 - dy * 1.5)},${f(a[1] + dy * 3.2 + dx * 1.5)} ${f(a[0] + dx * 3.2 + dy * 1.5)},${f(a[1] + dy * 3.2 - dx * 1.5)}' fill='#111'/>`);
  }
  return out.join('');
}

/** Detailcirkel: één verbinding van deze stap uitvergroot (delen rond de schroef/bout, middel als lijn). */
function detailCircle(parts, e, map, { cx, cy, R = 15, freshId }) {
  const [px, py] = map(e.pos);
  const closed = parts.filter((d) => [...d.lower, ...d.upper].some((q) => Math.hypot(...sub(q, e.pos)) < 400) || Math.hypot(...sub(d.middle, e.pos)) < 300);
  if (!closed.length) return '';
  const id = freshId(), s = (2 * R) / 140;          // 140 mm in de cirkel
  let o = `<line x1='${f(px)}' y1='${f(py)}' x2='${f(cx)}' y2='${f(cy)}' stroke='#111' stroke-width='0.2' stroke-dasharray='0.8 0.6'/><circle cx='${f(px)}' cy='${f(py)}' r='2.2' fill='none' stroke='#111' stroke-width='0.35'/>`;
  o += `<defs><clipPath id='${id}'><circle cx='${f(cx)}' cy='${f(cy)}' r='${f(R)}'/></clipPath></defs><circle cx='${f(cx)}' cy='${f(cy)}' r='${f(R)}' fill='#fff'/>`;
  o += `<g clip-path='url(#${id})'>` + iso(closed, closed, { x: cx - R, y: cy - R, w: 2 * R, h: 2 * R }, { balloons: false, scale: s, centreOf: e.pos, colour: '#ead2a6',
    na: (m) => { const a = m(e.pos), b = m(add(e.pos, mul(e.dir, Math.min(e.Lw || e.L || 40, 120)))); return `<line x1='${f(a[0])}' y1='${f(a[1])}' x2='${f(b[0])}' y2='${f(b[1])}' stroke='#c0392b' stroke-width='0.9' stroke-linecap='round'/><circle cx='${f(a[0])}' cy='${f(a[1])}' r='0.9' fill='#c0392b'/>`; } }) + '</g>';
  o += `<circle cx='${f(cx)}' cy='${f(cy)}' r='${f(R)}' fill='none' stroke='#111' stroke-width='0.5'/>`;
  return o;
}

/** Detailcirkel bij een ijzerwaar (eerste scharnier of greep): uitvergroot, ijzerwaren donker. */
function hardwareDetail(parts, bsl, map, dark, { cx, cy, R = 15, rear = false, freshId }) {
  const e = bsl.find((d) => /hinge/i.test(d.hardware.label) && !d.hardware.shape) ?? bsl.find((d) => !d.hardware.shape);
  if (!e) return '';
  const c = e.middle, [px, py] = map(c);
  const closed = parts.filter((d) => Math.hypot(...sub(d.middle, c)) < 600 || [...d.lower, ...d.upper].some((q) => Math.hypot(...sub(q, c)) < 250));
  const id = freshId(), s = (2 * R) / 260;
  let o = `<line x1='${f(px)}' y1='${f(py)}' x2='${f(cx)}' y2='${f(cy)}' stroke='#111' stroke-width='0.2' stroke-dasharray='0.8 0.6'/><circle cx='${f(px)}' cy='${f(py)}' r='2.2' fill='none' stroke='#111' stroke-width='0.35'/>`;
  o += `<defs><clipPath id='${id}'><circle cx='${f(cx)}' cy='${f(cy)}' r='${f(R)}'/></clipPath></defs><circle cx='${f(cx)}' cy='${f(cy)}' r='${f(R)}' fill='#fff'/>`;
  o += `<g clip-path='url(#${id})'>` + iso(closed, closed.filter((d) => !dark.has(d)), { x: cx - R, y: cy - R, w: 2 * R, h: 2 * R }, { balloons: false, scale: s, centreOf: c, colour: '#ead2a6', dark, rear }) + '</g>';
  return o + `<circle cx='${f(cx)}' cy='${f(cy)}' r='${f(R)}' fill='none' stroke='#111' stroke-width='0.5'/>`;
}

/** "Omdraaien"-icoon: blokje met een gebogen pijl eromheen. */
function turnOver(x, y) {
  return `<rect x='${f(x - 4)}' y='${f(y - 2.5)}' width='8' height='5' fill='#eee' stroke='#111' stroke-width='0.3'/>`
    + `<path d='M${f(x - 6)} ${f(y + 3)} A 7 6 0 1 1 ${f(x + 6.5)} ${f(y + 2)}' fill='none' stroke='#111' stroke-width='0.6'/>`
    + `<polygon points='${f(x + 6.5)},${f(y + 4.6)} ${f(x + 4.4)},${f(y + 1.2)} ${f(x + 8.4)},${f(y + 1.4)}' fill='#111'/>`;
}

/** Icoon van een bevestigingsmiddel op halve ware grootte, linksboven op (x, y). */
function icon(e, x, y) {
  const L = Math.min(70, e.L / 2), r = Math.max(0.6, e.d / 4);
  if (e.kind === 'screw') {
    return `<rect x='${f(x)}' y='${f(y - r * 1.4)}' width='1.2' height='${f(r * 2.8)}' fill='#555'/>`
      + `<polygon points='${f(x + 1.2)},${f(y - r)} ${f(x + L - 2)},${f(y - r)} ${f(x + L)},${f(y)} ${f(x + L - 2)},${f(y + r)} ${f(x + 1.2)},${f(y + r)}' fill='#888' stroke='#333' stroke-width='0.15'/>`
      + Array.from({ length: Math.floor((L - 6) / 1.6) }, (_, i) => `<line x1='${f(x + 4 + i * 1.6)}' y1='${f(y - r)}' x2='${f(x + 4.8 + i * 1.6)}' y2='${f(y + r)}' stroke='#333' stroke-width='0.12'/>`).join('');
  }
  if (e.kind === 'bolt') {
    return `<path d='M${f(x)} ${f(y - r * 1.8)} A ${f(r * 1.8)} ${f(r * 1.8)} 0 0 0 ${f(x)} ${f(y + r * 1.8)} Z' fill='#777'/>`
      + `<rect x='${f(x)}' y='${f(y - r)}' width='${f(L)}' height='${f(2 * r)}' fill='#999' stroke='#333' stroke-width='0.15'/>`
      + `<rect x='${f(x + L - 3)}' y='${f(y - r * 1.6)}' width='2' height='${f(r * 3.2)}' fill='#666'/>`;
  }
  return `<rect x='${f(x)}' y='${f(y - r)}' width='${f(Math.min(25, L))}' height='${f(2 * r)}' rx='${f(r)}' fill='#d9b77e' stroke='#333' stroke-width='0.15'/>`;
}

const glueLineIcon = (x, y) => `<rect x='${f(x)}' y='${f(y - 5)}' width='5' height='8' rx='1' fill='#f3f3f3' stroke='#333' stroke-width='0.25'/><polygon points='${f(x + 1.5)},${f(y - 5)} ${f(x + 2.5)},${f(y - 8)} ${f(x + 3.5)},${f(y - 5)}' fill='#333'/>` + txt(x + 2.5, y + 1.5, 'D3', { size: 1.8, anchor: 'middle' });

function head(nr, total) {
  return `<rect x='0' y='0' width='${W}' height='${H}' fill='#fff'/>` + txt(A4.numberOf.x, A4.numberOf.y, `${nr}/${total}`, { size: 3, anchor: 'end', fill: '#666' });
}

// ---------- bladen ----------
/**
 * Montagehandleiding als lijst van SVG-strings (A4, één per blad). `opties.idPrefix` geeft de clip-paden een eigen
 * voorvoegsel; de nummering begint bij elke aanroep opnieuw, dus de uitvoer is reproduceerbaar.
 * @param {any} res @param {import('./svg.js').OutputOptions} [options]
 */
export function makeManual(res, options) {
  const m = res.model, parts = woodParts(m);
  if (!parts.length) return [];
  const freshId = idCounter(outputOptions(options).idPrefix);
  const steps = makeSteps(res);
  const pages = [];
  const totalFix = new Map();
  for (const s of steps) for (const [k, e] of s.fix) { const t = totalFix.get(k) ?? { ...e, n: 0 }; t.n += e.n; totalFix.set(k, t); }

  // voorblad
  {
    let o = txt(14, 26, res.design.name, { size: 9, weight: 'bold' }) + txt(14, 34, mark([res.design.sv ?? ''])[0], { size: 4.5, fill: '#666' });
    o += iso(parts, parts, { x: 10, y: 45, w: 190, h: 150 }, { balloons: false });
    // gereedschap
    /** @type {[string, (x: number, y: number) => string][]} */
    const gs = [['saw', (x, y) => `<polygon points='${x},${y + 10} ${x + 22},${y + 3} ${x + 22},${y + 8} ${x},${y + 14}' fill='#ddd' stroke='#333' stroke-width='0.3'/><rect x='${x + 20}' y='${y}' width='7' height='11' rx='2' fill='#c0392b'/>`],
      ['boor/schroefmachine', (x, y) => `<rect x='${x}' y='${y}' width='18' height='8' rx='2' fill='#2c6fbb'/><rect x='${x + 5}' y='${y + 8}' width='6' height='9' rx='1' fill='#2c6fbb'/><rect x='${x + 18}' y='${y + 3}' width='8' height='2' fill='#888'/>`],
      ['trySquare', (x, y) => `<path d='M${x} ${y} h4 v14 h16 v4 h-20 z' fill='#bbb' stroke='#333' stroke-width='0.3'/>`],
      ['tapeMeasure', (x, y) => `<rect x='${x}' y='${y}' width='14' height='14' rx='3' fill='#f1c40f' stroke='#333' stroke-width='0.3'/><rect x='${x + 14}' y='${y + 10}' width='10' height='3' fill='#f7dc6f' stroke='#333' stroke-width='0.2'/>`],
      ['clamps', (x, y) => `<path d='M${x} ${y} h16 v4 h-12 v10 h12 v4 h-16 z' fill='#555'/><rect x='${x + 10}' y='${y + 4}' width='2' height='10' fill='#999'/>`],
      ['sandpaper', (x, y) => `<rect x='${x}' y='${y + 3}' width='20' height='12' fill='#e8d3a5' stroke='#333' stroke-width='0.3'/>`],
    ];
    gs.forEach(([name, draw], i) => {
      const x = 16 + (i % 3) * 62, y = 210 + Math.floor(i / 3) * 30;
      o += draw(x, y) + txt(x, y + 24, name, { size: 2.6, fill: '#444' });
    });
    if (steps.some((s) => s.glueLine)) o += glueLineIcon(16 + 3 * 62 - 50, 270);
    // 2 personen
    const person = (x, y) => `<circle cx='${x}' cy='${y}' r='3' fill='#333'/><path d='M${x - 5} ${y + 16} q0 -11 5 -11 q5 0 5 11 z' fill='#333'/>`;
    const heavy = (res.weight ?? 0) > 25 || parts.some((d) => d.length > 1800);
    o += person(170, 266) + (heavy ? person(184, 266) : '') + txt(177, 289, heavy ? '2×' : '1×', { size: 3.2, anchor: 'middle', weight: 'bold' });
    pages.push(o);
  }

  // onderdelen (posities uit de stuklijst)
  {
    const rows = res.partsList;   // alleen hout en plaat
    const perPage = 24, col = 4, cw = (W - 20) / col, ch = 44;
    for (let b0 = 0; b0 < rows.length; b0 += perPage) {
      let o = txt(10, 14, `Parts${rows.length > perPage ? ` (${b0 / perPage + 1})` : ''}`, { size: 5, weight: 'bold' });
      rows.slice(b0, b0 + perPage).forEach((r, i) => {
        const x = 10 + (i % col) * cw, y = 20 + Math.floor(i / col) * ch;
        o += `<rect x='${f(x + 1)}' y='${f(y)}' width='${f(cw - 2)}' height='${f(ch - 2)}' rx='2' fill='#fafafa' stroke='#ddd' stroke-width='0.3'/>`;
        o += iso([r.parts[0]], [r.parts[0]], { x: x + 2, y: y + 6, w: cw - 4, h: ch - 18 }, { balloons: false });
        o += `<circle cx='${f(x + 6)}' cy='${f(y + 6)}' r='3.2' fill='#fff' stroke='#111' stroke-width='0.3'/>` + txt(x + 6, y + 7.1, r.pos, { size: 3, anchor: 'middle', weight: 'bold' });
        o += txt(x + cw - 4, y + 7, `${r.count}×`, { size: 4, anchor: 'end', weight: 'bold' });
        const size = r.sheet ? `${r.sheet.thickness} × ${Math.round(r.sheet.b)} × ${Math.round(r.sheet.l)}` : `${r.section.replace('x', ' × ')} × ${Math.round(r.length)}${r.rip ? ` (${Math.round(r.rip)})` : ''}`;
        o += txt(x + cw / 2, y + ch - 5, size, { size: 2.6, anchor: 'middle' });
      });
      pages.push(o);
    }
    // bevestigingsmiddelen
    if (totalFix.size) {
      const headB = (n) => txt(10, 14, `Fasteners${n > 1 ? ` (${n})` : ''}`, { size: 5, weight: 'bold' });
      let o = headB(1), y = 30, nB = 1;
      for (const e of [...totalFix.values()].sort((a, c) => a.kind.localeCompare(c.kind) || a.L - c.L)) {
        if (y > H - 30) { pages.push(o); o = headB(++nB); y = 30; }
        o += icon(e, 30, y) + txt(14, y + 1.2, `${e.n}×`, { size: 4, weight: 'bold' }) + txt(30 + Math.min(70, e.L / 2) + 6, y + 1.2, e.k, { size: 3, fill: '#444' });
        y += 14;
      }
      o += txt(10, H - 14, 'Screws and bolts shown at half scale. Always pre-drill in hardwood and close to an end.', { size: 2.4, fill: '#666' });
      pages.push(o);
    }
  }

  // stappen: 4 per blad
  const cell = A4.cells, cw = A4.cell.w, chh = A4.cell.h;
  let placed = [], hardwareTo = [];
  for (let k = 0; k < steps.length; k += 4) {
    let o = '';
    steps.slice(k, k + 4).forEach((s, j) => {
      const [x, y] = cell[j], nr = k + j + 1, o0 = o.length;
      const now = [...new Set([...placed, ...s.parts])];
      const bslNow = [...hardwareTo, ...(s.hardware ?? [])], dark = new Set(bslNow);
      o += `<rect x='${x}' y='${y}' width='${cw}' height='${chh}' fill='none' stroke='#ddd' stroke-width='0.3'/>`;
      o += txt(x + 3, y + 11, nr, { size: 10, weight: 'bold' });
      if ((s.kind === 'group' || s.kind === 'hardware') && s.count > 1) o += txt(x + cw - 3, y + 10, `${s.count}×`, { size: 6, anchor: 'end', weight: 'bold' });
      o += txt(x + 3, y + 16, mark([once(s.name).slice(0, 52)])[0], { size: 2.3, fill: '#888' });
      const rep = s.items.find((e) => e.kind === 'bolt') ?? s.items[0];
      // onderste blok: bevestiging (2 per rij, 9 hoog) en ijzerwaren (5,5 per regel); niets weglaten
      const everyFix = [...s.fix.values()].sort((a, c) => c.n - a.n), list = everyFix.slice(0, 8);
      const tally = new Map();
      for (const d of s.hardware ?? []) if (!d.hardware.shape) tally.set(d.hardware.label, (tally.get(d.hardware.label) ?? 0) + 1);
      const tallyL = [...tally].slice(0, 6);
      const lowerPart = Math.max(30, Math.ceil(list.length / 2) * 9 + tallyL.length * 5.5 + (everyFix.length > 8 || tally.size > 6 ? 5 : 0) + 12);
      const yo = y + chh - (lowerPart - 30);          // onderkant van de tekening (bij het standaardblok: y + chh)
      const loose = s.kind === 'group' && (placed.length || s.insideGroup);
      if (loose) {
        // samenstelling los opbouwen (eerdere delen van deze samenstelling grijs); bij de laatste deelstap
        // zonder ophangstap klein erbij waar hij in het geheel komt
        const vb = (l) => (s.example ? l.filter((d) => s.example.has(d)) : l);
        const parts = vb([...(s.insideGroup ?? []), ...s.parts]), sParts = vb(s.parts), insideG = vb(s.insideGroup ?? []);
        const hit = (e) => parts.some((d) => inside(d, add(e.pos, mul(e.dir, 3)), 0.5));
        const rep2 = s.items.find((e) => e.kind === 'bolt' && hit(e)) ?? s.items.find(hit);
        const small = !s.deferred && (!s.part || s.part === s.nParts) && placed.length;
        o += iso(parts, sParts, { x: x + 2, y: y + 18, w: cw - 4, h: chh - (small ? 48 : 18) - lowerPart }, {
          na: (map) => (insideG.length ? arrows(map, insideG, sParts, [x, y, cw, chh]) : '') + (rep2 ? detailCircle(parts, rep2, map, { cx: x + cw - 18, cy: y + 33, freshId }) : ''),
        });
        if (small) {
          o += `<rect x='${f(x + cw * 0.45)}' y='${f(yo - 60)}' width='${f(cw * 0.53)}' height='32' rx='1.5' fill='#fafafa' stroke='#ccc' stroke-width='0.25'/>`;
          o += iso(now, s.parts, { x: x + cw * 0.45, y: yo - 60, w: cw * 0.53, h: 32 }, { balloons: false });
          o += `<path d='M${f(x + cw * 0.3)} ${f(yo - 62)} q 4 10 ${f(cw * 0.13)} 14' fill='none' stroke='#111' stroke-width='0.5'/><polygon points='${f(x + cw * 0.43)},${f(yo - 48)} ${f(x + cw * 0.43 - 2.6)},${f(yo - 50.2)} ${f(x + cw * 0.43 - 1.2)},${f(yo - 46.6)}' fill='#111'/>`;
        }
      } else {
        // in het geheel: nieuwe delen in houtkleur, ijzerwaren donker (met de ijzerwaren van eerdere stappen)
        const fresh = s.kind === 'hardware' ? [...s.parts, ...s.hardware] : s.parts;
        const main = (s.hardware ?? []).filter((d) => !d.hardware.shape);
        const rear = s.kind === 'hardware' && main.filter((d) => dot(d.n, V.d) > 0.2).length > main.length / 2;
        o += iso([...now, ...bslNow], fresh, { x: x + 2, y: y + 18, w: cw - 4, h: chh - 18 - lowerPart }, {
          dark, rear,
          balloons: s.kind !== 'hardware',
          na: (map) => arrows(map, placed, s.parts, [x, y, cw, chh]) + (rep ? detailCircle(now, rep, map, { cx: x + cw - 18, cy: y + 33, freshId }) : '')
            + (s.kind === 'hardware' ? hardwareDetail([...now, ...bslNow], s.hardware, map, dark, { cx: x + cw - 18, cy: y + 33, rear, freshId }) : ''),
        });
      }
      // van onderaf schroeven: eerst omdraaien
      const upward = s.items.filter((e) => e.dir?.[2] > 0.7).length;
      if (s.items.length && upward > s.items.length / 2) o += turnOver(x + 30, y + 8);
      // bevestiging van deze stap
      const by = y + chh - lowerPart + 4;
      list.forEach((e, i) => {
        const bx = x + 4 + (i % 2) * 46, yy = by + Math.floor(i / 2) * 9;
        o += txt(bx, yy + 1.2, `${e.n}×`, { size: 3.2, weight: 'bold' }) + icon({ ...e, L: Math.min(e.L, 64) }, bx + 9, yy);
      });
      // ijzerwaren van deze stap (aantal per soort, per stuk als het een n× stap is)
      const per = s.kind === 'hardware' && s.count > 1 ? s.count : 1;
      tallyL.forEach(([lab, n], i) => {
        const yy = by + Math.ceil(list.length / 2) * 9 + i * 5.5 + (list.length ? 0 : 2);
        const l = vt(lab), tk = n % per === 0 ? vt('{n}× {lab} each', { n: n / per, lab: l }) : vt('{n}× {lab} (total)', { n, lab: l });
        o += `<rect x='${f(x + 4)}' y='${f(yy - 2.6)}' width='7' height='3' rx='0.6' fill='#3a3a3a'/>` + txt(x + 13, yy, mark([per > 1 ? tk : `${n}× ${l}`])[0], { size: 2.8, weight: 'bold' });
      });
      const rest = everyFix.length - list.length + tally.size - tallyL.length;
      if (rest > 0) o += txt(x + 4, y + chh - 3, vt('+ {n} more type(s): see the fastener list', { n: rest }), { size: 2.2, fill: '#666' });
      if (s.glueLine) o += glueLineIcon(x + cw - 9, y + chh - 8);
      if (!s.separate && !s.deferred) { placed = now; hardwareTo = bslNow; }
      o = o.slice(0, o0) + `<g data-cel='${x},${y},${cw},${chh}'>` + o.slice(o0) + '</g>';   // data-cel: voor tools/handleiding.mjs --check
    });
    pages.push(o);
  }
  return asPages(pages, A4, { head });
}
