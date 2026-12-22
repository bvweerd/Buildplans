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

import { dot, sub, add, mul, len, inside, bounds, protrusion, spaceIndex } from '../core/geo.js';
import { partsFrom, woodParts, otherShapes } from '../core/model.js';
import { template } from '../language.js';

function bboxOverlap(a, b, margin = 1) {
  const bb = bounds;
  const A = a._bb ??= bb(a), B = b._bb ??= bb(b);
  return A.every(([lo, hi], i) => lo <= B[i][1] + margin && B[i][0] <= hi + margin);
}

export function checkUp(res) {
  const parts = woodParts(res.model);   // dakbedekking, haken, wielen: alleen 3D/tekening
  const idx = spaceIndex(parts);       // zelfde uitkomst als zoeken over alle delen, maar sneller
  const errors = [];
  const message = (type, text, code) => { if (!errors.some((f) => f.text === text)) errors.push({ type, text, code }); };
  const name = (d) => `${d.name} (pos ${d.pos})`;

  const k = { parts, idx, message, name };
  coherence(res, k);
  Object.assign(k, fastenings(res, k));
  crossingsAndHardware(res, k);
  fixedAndLong(res, k);
  const { nB, nS } = k;
  return { messages: errors, tallyList: { parts: parts.length, bolts: nB, screws: nS } };
}

/**
 * Schroeven die door een hoge regel heen een plank vastzetten: de schroef gaat ≥ minDoor mm door het deel waar de
 * kop in zit en de punt zit in een plank van ≤ maxPlank mm dik. CLAUDE.md: van onderaf hooguit door ± 70 mm.
 * @param {any} model
 * @returns {{ screw: any, head: any, point: any, through: number }[]}
 */
export function longScrews(model, { minThrough = 80, maxBoard = 28 } = {}) {
  const parts = woodParts(model), idx = spaceIndex(parts), out = [];
  for (const s of model.fastening) {
    if (s.kind !== 'screw' || !s.pos || !s.dir) continue;
    const at = (/** @type {number} */ k) => s.pos.map((/** @type {number} */ v, /** @type {number} */ i) => v + s.dir[i] * k);
    const head = idx.at(at(2), 0.3);
    const point = head && idx.at(at(s.L - 3), 0.3, head);
    if (!head || !point || point.t > maxBoard) continue;
    let through = 2; while (through < s.L && inside(head, at(through + 1), 0.3)) through += 1;
    if (through >= minThrough) out.push({ screw: s, head, point, through });
  }
  return out;
}

/**
 * Lijmnaden bepalen: (1) planken van een verlijmd paneel die tegen elkaar liggen,
 * (2) verbindingen waarvan een schroef/label "lijm" noemt. Geeft [{a, b, min, max}]
 * met het contactvlak als (platte) doos in wereldcoördinaten.
 */
export function glueSeams(model) {
  const parts = woodParts(model);
  const bbC = new Map(), bb = (d) => { let r = bbC.get(d); if (!r) bbC.set(d, (r = bounds(d))); return r; };
  const idx = new Map(parts.map((d, i) => [d, i]));
  const contact = (a, b2) => {
    const A = bb(a), B = bb(b2);
    for (let k = 0; k < 3; k++) {
      const surface = Math.abs(A[k][1] - B[k][0]) < 0.8 ? A[k][1] : Math.abs(B[k][1] - A[k][0]) < 0.8 ? A[k][0] : null;
      if (surface === null) continue;
      const lo = [0, 0, 0], hi = [0, 0, 0]; let ok = true;
      for (let i = 0; i < 3; i++) {
        if (i === k) { lo[i] = hi[i] = surface; continue; }
        lo[i] = Math.max(A[i][0], B[i][0]); hi[i] = Math.min(A[i][1], B[i][1]);
        if (hi[i] - lo[i] < 5) ok = false;
      }
      if (ok) return { min: lo, max: hi };
    }
    return null;
  };
  const out = [], seen = new Set();
  const addTo = (a, b2) => {
    const k = [idx.get(a), idx.get(b2)].sort((x, y) => x - y).join('|');
    if (seen.has(k)) return; const c2 = contact(a, b2); if (!c2) return;
    seen.add(k); out.push({ a, b: b2, ...c2 });
  };
  const vl = parts.filter((d) => d.glued);
  // in de oorspronkelijke volgorde; paren waarvan de omhullenden elkaar niet raken meteen overslaan
  const vb = vl.map(bb), farOff = (A, B) => [0, 1, 2].some((k) => A[k][0] > B[k][1] + 0.8 || B[k][0] > A[k][1] + 0.8);
  for (let i = 0; i < vl.length; i++) for (let j = i + 1; j < vl.length; j++) if (!farOff(vb[i], vb[j])) addTo(vl[i], vl[j]);
  for (const f of model.fastening) {
    if (!/glue/i.test(f.label ?? '')) continue;
    const head = parts.find((x) => inside(x, add(f.pos, mul(f.dir, 1))));
    const recv = head && parts.find((x) => x !== head && inside(x, add(f.pos, mul(f.dir, (f.L ?? 20) - 1))));
    if (head && recv) addTo(head, recv);
  }
  return out;
}

/** Regel 1 en 5: doordringing en samenhang (ook kettingen en losse eenheden). */
function coherence(res, k) {
  const { parts, message, name } = k;
  const neighbours = parts.map(() => new Set());
  for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) {
    const a = parts[i], b = parts[j];
    if (!bboxOverlap(a, b)) continue;
    const d = protrusion(a, b);
    if (d > 1) message('error', template('Check: {a} and {b} overlap by {d} mm.', { a: name(a), b: name(b), d: Math.round(d) }), 'verify.protrusion');
    neighbours[i].add(j); neighbours[j].add(i); // raken of overlappen
  }
  // kettingen verbinden de onderdelen bij hun eindpunten (ketting-netwerk als één verbinding)
  const chains = res.model.chains ?? [];
  if (chains.length) {
    const key = (q) => q.map((v) => Math.round(v)).join(',');
    const parent = new Map();
    const search = (k) => { while (parent.get(k) !== k) k = parent.get(k); return k; };
    const addTo = (a, c) => { for (const k of [a, c]) if (!parent.has(k)) parent.set(k, k); parent.set(search(a), search(c)); };
    for (const k of chains) for (let i = 1; i < k.length; i++) addTo(key(k[i - 1]), key(k[i]));
    const perNet = new Map();
    for (const k of chains) for (const q of k) {
      const net = search(key(q));
      const i = parts.findIndex((d) => inside(d, q, 25));
      if (i >= 0) { if (!perNet.has(net)) perNet.set(net, new Set()); perNet.get(net).add(i); }
    }
    for (const set of perNet.values()) { const list = [...set]; for (const i of list) for (const j of list) if (i !== j) neighbours[i].add(j); }
  }
  // meerdere losse eenheden (bv. twee banken): zoek vanaf het eerste deel van elke eenheid
  const starts = [0, ...(res.model.units ?? []).map((d) => parts.indexOf(d)).filter((i) => i > 0)];
  const seen = new Set(parts.length ? starts : []), stack = parts.length ? [...starts] : [];
  while (stack.length) for (const j of neighbours[stack.pop()]) if (!seen.has(j)) { seen.add(j); stack.push(j); }
  if (!res.model.aborted && parts.length && seen.size < parts.length) {
    const loose = parts.filter((_, i) => !seen.has(i)).map(name);
    message('error', `Check: ${loose.length} part(s) do not touch the rest: ${[...new Set(loose)].slice(0, 4).join(', ')}.`, 'verify.coherence');
  }
}

/** Regels 2–4: elke schroef en bout grijpt in hout, met genoeg randafstand en inslag. */
function fastenings(res, k) {
  const { parts, idx, message, name } = k;
  let nB = 0, nS = 0;
  const pairs = new Map();   // 'i|j' → aantal verbindingsmiddelen tussen kop-deel i en ontvangend deel j
  for (const f of res.model.fastening) {
    if (f.kind === 'bolt') {
      nB++;
      const steps = Math.max(4, Math.ceil(f.clamp / 5));
      const partsAtPad = new Set();
      let air = 0;
      for (let k = 0; k <= steps; k++) {
        const p = add(f.pos, mul(f.dir, (f.clamp * (k + 0.5)) / (steps + 1)));
        const d = idx.at(p);
        if (d) partsAtPad.add(d); else air++;
      }
      if (air > 1 || partsAtPad.size < 2) message('error', `Check: bolt (${f.label}) does not go fully through wood.`, 'verify.bolt');
      // regel 6: een bout telt als verbindingsmiddel tussen elk paar opeenvolgende delen op zijn pad
      const pad = [...partsAtPad];
      for (let i = 0; i + 1 < pad.length; i++) for (const [a, c] of [[pad[i], pad[i + 1]], [pad[i + 1], pad[i]]]) {
        const k = `${parts.indexOf(a)}|${parts.indexOf(c)}`;
        const e = pairs.get(k);
        if (e) e.n++; else pairs.set(k, { head: a, receiver: c, n: 1, space: false, bolt: true });
      }
      for (const d of partsAtPad) {
        const q = sub(f.pos, d.origin);
        if (Math.abs(dot(f.dir, d.n)) > 0.98) {
          // afstand tot elke rand van de contour: zijkant (∥ lengte) en kopse kant
          const P = [dot(q, d.U) - dot(sub(d.origin, d.origin), d.U), dot(q, d.V)];
          const pr = d.profile;
          // afstanden langs de vezel (kopse kant) en haaks erop (zijkant): straal vanaf het boutgat tot de contour
          const radius = (dx, dy) => {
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
          const head = Math.min(radius(1, 0), radius(-1, 0)), side = Math.min(radius(0, 1), radius(0, -1));
          if (side < 2 * f.d) message('warning', template('Check: bolt hole in {part} is {side} mm from the side (min. {min}).', { part: name(d), side: Math.round(side), min: 2 * f.d }), 'verify.edgeDistanceSide');
          if (head < 4 * f.d) message('error', template('Check: bolt hole in {part} is {head} mm from the end grain (min. {min}) – risk of splitting.', { part: name(d), head: Math.round(head), min: 4 * f.d }), 'verify.edgeDistanceHead');
        }
      }
    } else {
      nS++;
      const head = idx.at(add(f.pos, mul(f.dir, 1)));
      const point = add(f.pos, mul(f.dir, f.L - 1));
      const receiver = idx.at(point, 0.6, head);
      // regel 6: de plank kan het kop-deel zijn (schroef van boven) of het ontvangende deel (van onderaf, onzichtbaar)
      const isBoard = (x) => Math.abs(dot(f.dir, x.n)) > 0.9 && x.kind === 'beam' && x.t <= 45 && (x.rip ?? x.w) >= 70 && !x.glued;
      const board = head && receiver && f.type !== 'skewScrew' && !/hinge/i.test(f.label) ? (isBoard(head) ? head : f.hidden && isBoard(receiver) ? receiver : null) : null;
      if (board) {
        const otherOne = board === head ? receiver : head;
        const k = `${parts.indexOf(board)}|${parts.indexOf(otherOne)}`;
        // past er een tweede schroef in het contactvlak? (± 20 mm opzij, kop en punt nog in hout)
        const space = [mul(board.U, 20), mul(board.U, -20), mul(board.V, 20), mul(board.V, -20)].some((o) => inside(receiver, add(add(f.pos, o), mul(f.dir, f.L - 1))) && inside(head, add(add(f.pos, o), mul(f.dir, 1))));
        pairs.set(k, { head: board, receiver: otherOne, n: (pairs.get(k)?.n ?? 0) + 1, space: (pairs.get(k)?.space ?? false) || space });
      }
      // de schacht moet over de hele lengte in hout zitten (geen stuk door de lucht, langs een vlak of door een spleet)
      if (head && receiver) { let air = 0; for (let k = 1; k < f.L - 1; k += 2) if (!idx.somewhere(add(f.pos, mul(f.dir, k)))) air++; if (air >= 3) message('error', `Check: screw (${f.label}) runs partly through air (± ${air * 2} mm).`, 'verify.screwAir'); }
      if (!head) message('error', `Check: screw (${f.label}) does not start in wood.`, 'verify.screwBegin');
      else if (!receiver) {
        const inHead = inside(head, point);
        message(inHead ? 'warning' : 'error', inHead ? `Check: screw (${f.label}) does not reach the second part.` : `Check: screw (${f.label}) sticks out or misses the second part.`, 'verify.screwPoint');
      }
    }
  }
  return { nB, nS, pairs };
}

/** Regels 6, 8, 9 en 10: twee schroeven per kruising, scharnieren op één as, grepen, ijzerwaren op hout. */
function crossingsAndHardware(res, k) {
  const { parts, message, name, pairs } = k;
  const single = [...pairs.values()].filter(({ head, n, space }) => n < 2 && space && !head.glued && !head.works && head.kind === 'beam' && head.t <= 45 && (head.rip ?? head.w) >= 70);
  if (single.length) {
    const examples = [...new Set(single.map(({ head, receiver }) => `${name(head)} on ${name(receiver)}`))];
    message('error', `Check: ${single.length} crossing(s) with only 1 screw in a board ≥ 70 mm wide (min. 2, otherwise the board turns or splits): ${examples.slice(0, 3).join(', ')}${examples.length > 3 ? ' …' : ''}.`, 'verify.twoScrews');
  }
  // 8. scharnieren van één deur/deksel/raam: zelfde vlak en op één draaias (anders draait het niet)
  {
    const groups = new Map();
    for (const e of res.model.hardwareItems ?? []) if (e.hingeAxis) (groups.get(e.group) ?? groups.set(e.group, []).get(e.group)).push(e);
    for (const [g, l] of groups) {
      if (l.length < 2) continue;
      const a = l[0].hingeAxis, p0 = l[0].pin, n0 = l[0].n;
      const error = l.some((e) => {
        const d = sub(e.pin, p0), dl = dot(d, a), perpendicular = len(sub(d, mul(a, dl)));
        return Math.abs(dot(e.n, n0)) < 0.999 || perpendicular > 2;
      });
      if (error) message('error', `Check: hinges (${l[0].label}, ${l.length}×, ${g}) are not on one hinge axis – same face and line needed (packer under the hinge that is off).`, 'verify.hingeAxis');
    }
  }
  // 9. wat open moet (deur, deksel, klep, la, raam) heeft een greep, kruk, knop of handgat
  {
    const MOTION = /door|\blid\b|flap|drawer|wing|sash|opening window|casement window|double casement/i, HANDLE = /handle|knob|catch|lock|hasp|hand hole|opener|\bstay\b|bolt/i;
    const seenName = new Set();
    for (const g of res.model.buildGroups ?? []) {
      if (!MOTION.test(g.name) || /frame|fixed/i.test(g.name) || seenName.has(g.name)) continue;
      const partsG = partsFrom(res.model, g.id);
      if (!partsG.length) continue;
      const at = (p) => partsG.some((d) => inside(d, p, 6));
      const ok = (res.model.hardwareItems ?? []).some((e) => HANDLE.test(e.label) && at(e.pos)) || (res.model.holes ?? []).some((q) => HANDLE.test(q.label ?? '') && at(q.pos));
      if (!ok) { seenName.add(g.name); message('error', `Check: ${g.name} has no handle, knob or hand hole (what must open, you must be able to grip).`, 'verify.handle'); }
    }
  }
  // 10. ijzerwaren steken niet buiten het meubel uit (een hoekijzer of scharnierblad in de lucht naast het
  //     meubel is fout); uitgezonderd: wat tegen een muur/gevel komt, voetplaten en klapconsoles
  if (!res.model.aborted && parts.length) {
    // omhulling: hout én bekleding (plaat, dakleer, glas) – geen ijzerwaren zelf
    const P = [...woodParts(res.model), ...otherShapes(res.model)].flatMap((d) => [...d.lower, ...d.upper]);
    const lo = [0, 1, 2].map((i) => Math.min(...P.map((p) => p[i]))), hi = [0, 1, 2].map((i) => Math.max(...P.map((p) => p[i])));
    const out = new Set();
    for (const e of res.model.hardwareItems ?? []) {
      if (/wall|gable|house/i.test(`${e.explanation ?? ''} ${e.label}`) || ['footPad', 'footingAnchor40', 'footingAnchor65', 'foldingConsole', 'castor'].includes(e.id)) continue;
      const W = [e.n[1] * e.as[2] - e.n[2] * e.as[1], e.n[2] * e.as[0] - e.n[0] * e.as[2], e.n[0] * e.as[1] - e.n[1] * e.as[0]], [l, w] = e.size;
      const farOff = Math.max(...[[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].flatMap(([a, c]) => { const p = add(add(e.pos, mul(e.as, a * l)), mul(W, c * w)); return [0, 1, 2].map((i) => Math.max(lo[i] - p[i], p[i] - hi[i])); }));
      if (farOff > 3) out.add(e.label);
    }
    if (out.size) message('error', `Check: ironmongery sticks out of the furniture (${[...out].slice(0, 3).join(', ')}): move it to the inside or to a part where it fits.`, 'verify.protrude');
  }
}

/** Regel 7 en 11: elk onderdeel zit vast; geen lange schroef dwars door een hoge regel. */
function fixedAndLong(res, k) {
  const { parts, idx, message, name } = k;
  if (!res.model.aborted && parts.length > 1) {
    // los: uitneembaar deel dat in een sponning/geleider ligt (voorplanken compostbak) – bewust zonder bevestiging
    const fixed = new Set(parts.filter((d) => d.glued || d.loose));
    const mark = (p, tol) => { for (const d of idx.candidates(p, tol)) if (!fixed.has(d) && inside(d, p, tol)) fixed.add(d); };
    const pad = (p0, dir, L, tol = 0) => { for (let k = 0.5; k <= L; k += 3) mark(add(p0, mul(dir, k)), tol); };
    for (const f of res.model.fastening) if (f.pos && f.dir) pad(f.pos, f.dir, f.L ?? f.clamp ?? 0);
    for (const g of res.model.holes ?? []) pad(g.pos, g.dir, g.L ?? 0);
    for (const [p1, p2] of res.model.glueLineLines ?? []) { const d = sub(p2, p1), L = len(d); for (let k = 0; k <= L; k += 3) mark(add(p1, mul(d, k / (L || 1))), 3); }
    // een gebogen lamel (vervolgVan: vormen van één stuk) zit vast als één van zijn vormen vastzit
    for (const d of parts) if (d.continuationFrom && fixed.has(d)) fixed.add(/** @type {any} */ (d.continuationFrom));
    for (const d of parts) if (d.continuationFrom && fixed.has(/** @type {any} */ (d.continuationFrom))) fixed.add(d);
    const loose = parts.filter((d) => !fixed.has(d));
    if (loose.length) message('error', `Check: ${loose.length} part(s) are not fixed to anything (no screw, bolt, glue or hole): ${[...new Set(loose.map(name))].slice(0, 4).join(', ')}${loose.length > 4 ? ' …' : ''}.`, 'verify.fixed');
  }
  // 11. geen lange schroef dwars door een hoge regel om een plank vast te zetten (hoekbalkje-les in CLAUDE.md)
  const lang = longScrews(res.model);
  if (lang.length) {
    const kinds = [...new Set(lang.map((x) => `${x.head.name} → ${x.point.name} (${x.screw.L} mm)`))];
    message('error', `Check: ${lang.length} screw(s) go ${Math.round(Math.min(...lang.map((x) => x.through)))} mm or more through a rail to fix a board: ${kinds.slice(0, 3).join(', ')}${kinds.length > 3 ? ' …' : ''}. Use a corner cleat (outdoors 28 × 45, indoors 21 × 33) against the rail and short screws.`, 'verify.longScrew');
  }
}
