// Automatic check of the model (the "review" that runs on every change). Pure: reads the model and returns messages; what
// changes the model (second screw, hiding screws) is in corrections.js.
//  1. parts must not run into each other
//  2. every bolt goes through timber over its whole clamp length
//  3. the point of every screw ends in another part and does not stick out
//  4. bolt holes not too close to the edge
//  5. all parts form one whole (touch or are connected)
//  6. a board ≥ 70 mm wide has at least 2 screws per crossing (otherwise it turns on the screw and splits); bolts count
//  7. every part is fixed to something (screw, bolt, glue or wall hole)
//  8. a screw does not run partly through air; hinges of one leaf share one axis
//  9. what opens has a handle; 10. hardware does not stick out of the furniture
// 11. no board is fixed with a long screw through a high rail (use a corner cleat)
// 14. the short leaf of a T-hinge lies flat on timber beside the door
// 12. a weld joins two steel parts and every steel part has one; 13. nothing runs into a bolt

import { dot, sub, add, mul, len, inside, bounds, lineDistance, protrusion, spaceIndex } from '../core/geo.js';
import { shortLeaf } from '../core/hardwareShape.js';
import { partsFrom, woodParts, otherShapes, isSteel } from '../core/model.js';
import { template } from '../language.js';

/** Pairs [i, j] (i < j, in order) of parts whose bounds touch or overlap, with 1 mm margin. @param {any[]} parts */
function* touchingPairs(parts, margin = 1) {
  if (parts.length < 2) return;
  const n = parts.length, B = new Float64Array(6 * n);
  parts.forEach((d, i) => { (d._bb ??= bounds(d)).forEach(([lo, hi], a) => { B[6 * i + 2 * a] = lo; B[6 * i + 2 * a + 1] = hi; }); });
  for (let i = 0; i < n; i++) {
    const a = 6 * i, x0 = B[a] - margin, x1 = B[a + 1] + margin, y0 = B[a + 2] - margin, y1 = B[a + 3] + margin, z0 = B[a + 4] - margin, z1 = B[a + 5] + margin;
    for (let j = i + 1, b = 6 * j; j < n; j++, b += 6) {
      if (B[b] <= x1 && x0 <= B[b + 1] && B[b + 2] <= y1 && y0 <= B[b + 3] && B[b + 4] <= z1 && z0 <= B[b + 5]) yield [i, j];
    }
  }
}

export function verify(res) {
  const parts = woodParts(res.model);   // roofing, hooks, wheels: 3D and drawing only
  const idx = spaceIndex(parts);       // same result as searching all parts, but faster
  const errors = [];
  const message = (type, text, code) => { if (!errors.some((f) => f.text === text)) errors.push({ type, text, code }); };
  const name = (d) => `${d.name} (pos ${d.pos})`;

  const k = { parts, idx, message, name };
  coherence(res, k);
  Object.assign(k, fastenings(res, k));
  crossingsAndHardware(res, k);
  fixedAndLong(res, k);
  welds(res, k);
  clashes(res, k);
  const { nB, nS } = k;
  return { messages: errors, tallyList: { parts: parts.length, bolts: nB, screws: nS } };
}

/**
 * Screws that fix a board through a high rail: the screw goes ≥ minThrough mm through the part that holds the head, and its
 * point is in a board ≤ maxBoard mm thick. CLAUDE.md: from below through at most ± 70 mm.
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

/** How deep the shafts of two fasteners (or a hole) run into each other, mm; negative: the room between them. @param {any} f @param {any} g */
export const runsInto = (f, g) => (f.d + g.d) / 2 - lineDistance(f.pos, f.dir, f.clamp ?? f.L, g.pos, g.dir, g.clamp ?? g.L);

/**
 * Bolts with another bolt or a screw running into them: the shafts overlap by more than `play` mm. Two screws that only just
 * meet are left out: a carpenter tilts one of them, a bolt hole cannot move.
 * @param {any} model @param {number} [play]
 * @returns {{ bolt: any, other: any, overlap: number }[]}
 */
export function boltClashes(model, play = 0.5) {
  /** @type {any[]} */ const all = model.fastening.filter((/** @type {any} */ f) => f.pos && f.dir), bolts = all.filter((f) => f.kind === 'bolt'), out = [];
  const middle = (/** @type {any} */ f, /** @type {number} */ i) => f.pos[i] + (f.dir[i] * (f.clamp ?? f.L)) / 2;
  bolts.forEach((bolt, i) => {
    const c = [0, 1, 2].map((k) => middle(bolt, k));
    for (const other of all) {
      const far = ((bolt.clamp ?? bolt.L) + (other.clamp ?? other.L)) / 2 + 20;   // quick rejection: the middles are too far apart
      if (Math.abs(middle(other, 0) - c[0]) > far || Math.abs(middle(other, 1) - c[1]) > far || Math.abs(middle(other, 2) - c[2]) > far) continue;
      if (other === bolt || (other.kind === 'bolt' && bolts.indexOf(other) < i)) continue;
      const overlap = runsInto(bolt, other);
      if (overlap > play) out.push({ bolt, other, overlap });
    }
  });
  return out;
}

/**
 * Finds the glue lines: (1) boards of a glued panel that lie against each other, (2) joints whose screw or label mentions
 * glue. Returns [{a, b, min, max}] with the contact face as a (flat) box in world coordinates.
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
  // in the original order; skip pairs whose bounds do not touch
  const vb = vl.map(bb), farOff = (A, B) => { for (let k = 0; k < 3; k++) if (A[k][0] > B[k][1] + 0.8 || B[k][0] > A[k][1] + 0.8) return true; return false; };
  for (let i = 0; i < vl.length; i++) for (let j = i + 1; j < vl.length; j++) if (!farOff(vb[i], vb[j])) addTo(vl[i], vl[j]);
  for (const f of model.fastening) {
    if (!/glue/i.test(f.label ?? '')) continue;
    const head = parts.find((x) => inside(x, add(f.pos, mul(f.dir, 1))));
    const recv = head && parts.find((x) => x !== head && inside(x, add(f.pos, mul(f.dir, (f.L ?? 20) - 1))));
    if (head && recv) addTo(head, recv);
  }
  return out;
}

/** Rules 1 and 5: overlap and coherence (chains and separate units too). */
function coherence(res, k) {
  const { parts, message, name } = k;
  const neighbours = parts.map(() => new Set());
  for (const [i, j] of touchingPairs(parts)) {
    const a = parts[i], b = parts[j], d = a.laps?.some((l) => l.other === b) ? 0 : protrusion(a, b);   // half lap: each has a notch for the other
    if (d > 1) message('error', template('Check: {a} and {b} overlap by {d} mm.', { a: name(a), b: name(b), d: Math.round(d) }), 'verify.protrusion');
    neighbours[i].add(j); neighbours[j].add(i); // touch or overlap
  }
  // chains connect the parts at their ends (a chain network counts as one connection)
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
  // several separate units (e.g. two benches): search from the first part of each unit
  const starts = [0, ...(res.model.units ?? []).map((d) => parts.indexOf(d)).filter((i) => i > 0)];
  const seen = new Set(parts.length ? starts : []), stack = parts.length ? [...starts] : [];
  while (stack.length) for (const j of neighbours[stack.pop()]) if (!seen.has(j)) { seen.add(j); stack.push(j); }
  if (!res.model.aborted && parts.length && seen.size < parts.length) {
    const loose = parts.filter((_, i) => !seen.has(i)).map(name);
    message('error', `Check: ${loose.length} part(s) do not touch the rest: ${[...new Set(loose)].slice(0, 4).join(', ')}.`, 'verify.coherence');
  }
}

/** Rules 2–4: every screw and bolt grips in timber, with enough edge distance and depth. */
function fastenings(res, k) {
  const { parts, idx, message, name } = k;
  let nB = 0, nS = 0;
  const pairs = new Map();   // 'i|j' → number of fasteners between head part i and receiving part j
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
      // rule 6: a bolt counts as a fastener between every pair of successive parts on its path
      const pad = [...partsAtPad];
      for (let i = 0; i + 1 < pad.length; i++) for (const [a, c] of [[pad[i], pad[i + 1]], [pad[i + 1], pad[i]]]) {
        const k = `${parts.indexOf(a)}|${parts.indexOf(c)}`;
        const e = pairs.get(k);
        if (e) e.n++; else pairs.set(k, { head: a, receiver: c, n: 1, space: false, bolt: true });
      }
      for (const d of partsAtPad) {
        const q = sub(f.pos, d.origin);
        if (Math.abs(dot(f.dir, d.n)) > 0.98) {
          // distance to every edge of the outline: side (∥ length) and end grain
          const P = [dot(q, d.U) - dot(sub(d.origin, d.origin), d.U), dot(q, d.V)];
          const pr = d.profile;
          // distances along the grain (end) and across it (side): a ray from the bolt hole to the outline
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
      // rule 6: the board can be the head part (screw from above) or the receiving part (from below, invisible)
      const isBoard = (x) => Math.abs(dot(f.dir, x.n)) > 0.9 && x.kind === 'beam' && x.t <= 45 && (x.rip ?? x.w) >= 70 && !x.glued && !isSteel(x);
      const board = head && receiver && f.type !== 'skewScrew' && !/hinge/i.test(f.label) ? (isBoard(head) ? head : f.hidden && isBoard(receiver) ? receiver : null) : null;
      if (board) {
        const otherOne = board === head ? receiver : head;
        const k = `${parts.indexOf(board)}|${parts.indexOf(otherOne)}`;
        // does a second screw fit in the contact face? (± 20 mm sideways, head and point still in timber)
        const space = [mul(board.U, 20), mul(board.U, -20), mul(board.V, 20), mul(board.V, -20)].some((o) => inside(receiver, add(add(f.pos, o), mul(f.dir, f.L - 1))) && inside(head, add(add(f.pos, o), mul(f.dir, 1))));
        pairs.set(k, { head: board, receiver: otherOne, n: (pairs.get(k)?.n ?? 0) + 1, space: (pairs.get(k)?.space ?? false) || space });
      }
      // the shank has to be in timber over its whole length (not through air, along a face or through a gap)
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

/** Rules 6, 8, 9 and 10: two screws per crossing, hinges on one axis, handles, hardware on timber. */
function crossingsAndHardware(res, k) {
  const { parts, message, name, pairs } = k;
  const single = [...pairs.values()].filter(({ head, n, space }) => n < 2 && space && !head.glued && !head.works && head.kind === 'beam' && head.t <= 45 && (head.rip ?? head.w) >= 70);
  if (single.length) {
    const examples = [...new Set(single.map(({ head, receiver }) => `${name(head)} on ${name(receiver)}`))];
    message('error', `Check: ${single.length} crossing(s) with only 1 screw in a board ≥ 70 mm wide (min. 2, otherwise the board turns or splits): ${examples.slice(0, 3).join(', ')}${examples.length > 3 ? ' …' : ''}.`, 'verify.twoScrews');
  }
  // 8. hinges of one door/lid/window: same face and one hinge axis (otherwise it does not turn)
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
  // 14. a door that lies on its frame has nothing beside it at its own thickness: the short leaf then hangs in the air and the
  // hinge has to be bent. Nine points of the leaf, 4 mm behind its face; more than half have to lie in timber
  {
    const off = new Map();
    for (const e of res.model.hardwareItems ?? []) {
      if (e.id !== 'teeHinge') continue;
      const { dir, n, off: beside } = shortLeaf(e), a = e.hingeAxis, p = add(e.pin, mul(n, (e.leaf ? beside ?? 0 : dot(sub(e.pos, e.pin), n)) - 4));   // the pin of a lid hinge lies a knuckle outside the wall
      const on = [12, 35, 58].flatMap((u) => [-30, 0, 30].map((v) => add(add(p, mul(dir, u)), mul(a, v)))).filter((q) => parts.some((d) => inside(d, q, 0.5)));
      if (on.length < 5) off.set(e.group, (off.get(e.group) ?? 0) + 1);
    }
    for (const [group, n] of off) message('error', template('Check: the short leaf of {n} T-hinge(s) ({group}) does not lie on timber: put a trim or batten as thick as the door beside it.', { n, group }), 'verify.hingeLeaf');
  }
  // 9. what opens (door, lid, flap, drawer, window) has a handle, lever, knob or hand hole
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
  // 10. hardware does not stick out of the furniture (a bracket or hinge leaf in the air is wrong); except what goes against a
  // wall, foot plates and folding brackets
  if (!res.model.aborted && parts.length) {
    // envelope: timber and cladding (sheet, felt, glass) – not the hardware itself
    const P = [...woodParts(res.model), ...otherShapes(res.model)].flatMap((d) => [...d.lower, ...d.upper]);
    const lo = [0, 1, 2].map((i) => Math.min(...P.map((p) => p[i]))), hi = [0, 1, 2].map((i) => Math.max(...P.map((p) => p[i])));
    const out = new Set();
    for (const e of res.model.hardwareItems ?? []) {
      if (/wall|gable|house/i.test(`${e.explanation ?? ''} ${e.label}`) || ['postIron', 'footingAnchor40', 'footingAnchor65', 'foldingConsole', 'castor', 'castor100'].includes(e.id)) continue;
      const W = [e.n[1] * e.as[2] - e.n[2] * e.as[1], e.n[2] * e.as[0] - e.n[0] * e.as[2], e.n[0] * e.as[1] - e.n[1] * e.as[0]], [l, w] = e.size;
      const farOff = Math.max(...[[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].flatMap(([a, c]) => { const p = add(add(e.pos, mul(e.as, a * l)), mul(W, c * w)); return [0, 1, 2].map((i) => Math.max(lo[i] - p[i], p[i] - hi[i])); }));
      if (farOff > 3) out.add(e.label);
    }
    if (out.size) message('error', `Check: ironmongery sticks out of the furniture (${[...out].slice(0, 3).join(', ')}): move it to the inside or to a part where it fits.`, 'verify.protrude');
  }
}

/** Rule 12: a weld joins two steel parts over its whole run and every steel part has one. */
function welds(res, k) {
  const { idx, message, name } = k, off = new Set();
  for (const w of res.model.welds ?? []) for (const t of [0.1, 0.5, 0.9]) {
    const p = add(w.p1, mul(sub(w.p2, w.p1), t));
    if ([...idx.candidates(p, 1.5)].filter((d) => isSteel(d) && inside(d, p, 1.5)).length < 2) off.add(w.label);
  }
  if (off.size) message('error', `Check: weld (${[...off].slice(0, 3).join(', ')}) does not lie on two steel parts.`, 'verify.weld');
  // a plate of several shapes (continuationFrom) is one piece
  const has = (/** @type {any} */ d) => res.model.welds.some((w) => inside(d, w.p1, 1.5) || inside(d, w.p2, 1.5) || inside(d, mul(add(w.p1, w.p2), 0.5), 1.5));
  const steel = res.model.welds?.length ? k.parts.filter(isSteel) : [], welded = new Set(steel.filter(has).map((/** @type {any} */ d) => d.continuationFrom ?? d));
  const thin = steel.filter((/** @type {any} */ d) => !d.continuationFrom && !welded.has(d));
  if (thin.length) message('error', `Check: ${thin.length} steel part(s) without a weld: ${[...new Set(thin.map(name))].slice(0, 3).join(', ')}.`, 'verify.weld');
}

/** Rule 13: no screw or second bolt runs into a bolt. */
function clashes(res, { message }) {
  const kinds = [...new Set(boltClashes(res.model).map(({ bolt, other }) => `${bolt.label} × ${other.label}`))];
  if (kinds.length) message('error', template('Check: screws or bolts run into a bolt ({joints}): keep at least 10 mm between them.', { joints: `${kinds.slice(0, 3).join(', ')}${kinds.length > 3 ? ' …' : ''}` }), 'verify.clash');
}

/** Rules 7 and 11: every part is fixed; no long screw through a high rail. */
function fixedAndLong(res, k) {
  const { parts, idx, message, name } = k;
  if (!res.model.aborted && parts.length > 1) {
    // loose: removable part in a rebate or runner (front boards of a compost bin) – deliberately not fixed
    const fixed = new Set(parts.filter((d) => d.glued || d.loose));
    const mark = (p, tol) => { for (const d of idx.candidates(p, tol)) if (!fixed.has(d) && inside(d, p, tol)) fixed.add(d); };
    const pad = (p0, dir, L, tol = 0) => { for (let k = 0.5; k <= L; k += 3) mark(add(p0, mul(dir, k)), tol); };
    for (const f of res.model.fastening) if (f.pos && f.dir) pad(f.pos, f.dir, f.L ?? f.clamp ?? 0);
    for (const g of res.model.holes ?? []) pad(g.pos, g.dir, g.L ?? 0);
    for (const [p1, p2] of res.model.glueLineLines ?? []) { const d = sub(p2, p1), L = len(d); for (let k = 0; k <= L; k += 3) mark(add(p1, mul(d, k / (L || 1))), 3); }
    for (const w of res.model.welds ?? []) for (const t of [0.1, 0.5, 0.9]) mark(add(w.p1, mul(sub(w.p2, w.p1), t)), 1.5);
    // a leg bracket is screwed with both ends to the aprons, and its bolts are holes in the leg
    for (const h of res.model.hardwareItems ?? []) if (h.id === 'legBracket') for (const s of [1, -1]) pad(h.pos, mul(h.as, s), h.size[0] / 2 + 6);
    // a bent lamination (continuationFrom: shapes of one piece) is fixed when one of its shapes is
    for (const d of parts) if (d.continuationFrom && fixed.has(d)) fixed.add(/** @type {any} */ (d.continuationFrom));
    for (const d of parts) if (d.continuationFrom && fixed.has(/** @type {any} */ (d.continuationFrom))) fixed.add(d);
    const loose = parts.filter((d) => !fixed.has(d));
    if (loose.length) message('error', `Check: ${loose.length} part(s) are not fixed to anything (no screw, bolt, glue or hole): ${[...new Set(loose.map(name))].slice(0, 4).join(', ')}${loose.length > 4 ? ' …' : ''}.`, 'verify.fixed');
  }
  // 11. no long screw through a high rail to fix a board (corner cleat, see CLAUDE.md)
  const lang = longScrews(res.model);
  if (lang.length) {
    const kinds = [...new Set(lang.map((x) => `${x.head.name} → ${x.point.name} (${x.screw.L} mm)`))];
    message('error', `Check: ${lang.length} screw(s) go ${Math.round(Math.min(...lang.map((x) => x.through)))} mm or more through a rail to fix a board: ${kinds.slice(0, 3).join(', ')}${kinds.length > 3 ? ' …' : ''}. Use a corner cleat (outdoors 28 × 45, indoors 21 × 33) against the rail and short screws.`, 'verify.longScrew');
  }
}
