// The picture manual shows an order in which the piece can be glued: a part with dowels at both ends cannot be slid between two
// parts that are already fixed to each other, and a part cannot go onto dowels in two directions at once.
import test from 'node:test';
import assert from 'node:assert/strict';
import { designs, random, rng, runDesign } from '../tools/lib.mjs';
import { add, dot, inside, mul } from '../configurator/js/core/geo.js';
import { makeSteps } from '../configurator/js/output/manual.js';

/** Settings that once went wrong, or that build the piece in another way than the defaults. */
const CHECKED = { extendingTable: [{ length: 2000 }], displayCabinet: [{ width: 450 }], chessTable: [{ cover: true }], window: [{ bays: '2' }], broomCabinet: [{ width: 550, column: 'none' }],
  'kitchen-wallCabinet': [{ connection: 'dowel' }], 'kitchen-baseCabinet': [{ width: 1200, layout: 'door' }, { width: 1200, layout: 'door', connection: 'dowel' }], sewingTable: [{ width: 1200, depth: 530 }] };

/** Groups of parts that are fixed to each other. */
function joined() {
  const up = new Map(), root = (d) => { while (up.has(d)) d = up.get(d); return d; };
  return { root, join: (a, c) => { const x = root(a), y = root(c); if (x !== y) up.set(x, y); } };
}

/** Steps with parts that cannot be put in place, as "step: part". */
export function trapped(res) {
  const old = joined(), placed = new Set(), wrong = new Set(), later = [], steps = makeSteps(res);
  // made apart on the bench (a top with its cleats): loose from the rest until the step that puts it in place
  const apart = new Map(steps.flatMap((s, i) => (s.kind === 'place' ? s.parts.map((d) => [d, i]) : [])));
  for (const s of steps) {
    if (s.kind === 'place') {
      const set = new Set(s.parts), on = later.filter((l) => set.has(l.a) !== set.has(l.d)).map((l) => (set.has(l.a) ? l : { a: l.d, d: l.a, dir: mul(l.dir, -1), kind: l.kind }));
      const first = on.find((l) => l.kind === 'dowel');
      for (const l of on) if (l.kind === 'dowel' && dot(first.dir, l.dir) < 0.9) wrong.add(`${s.name}: ${l.a.name}`);
      for (const d of s.parts) apart.delete(d);
      for (const l of on) old.join(l.a, l.d);
    }
    if (s.kind === 'hardware' || s.kind === 'place') continue;
    const fresh = new Set(s.parts), now = joined(), near = [...placed, ...fresh], links = [];
    for (const g of res.model.glueSeams ?? []) if (fresh.has(g.a) && fresh.has(g.b)) now.join(g.a, g.b);
    for (const e of s.items) {
      const on = [...new Set(Array.from({ length: Math.ceil(e.Lw / 4) }, (_, i) => add(e.pos, mul(e.dir, 1 + 4 * i))).flatMap((p) => near.filter((d) => inside(d, p, -0.3))))];
      for (const d of on.slice(1)) {
        if (apart.get(on[0]) !== apart.get(d)) { later.push({ a: on[0], d, dir: e.dir, kind: e.kind }); continue; }
        const a = on[0], news = [a, d].filter((q) => fresh.has(q));
        if (news.length === 2) now.join(a, d);
        else if (news.length === 1 && e.kind === 'dowel') links.push({ part: news[0], to: news[0] === a ? d : a, dir: news[0] === a ? e.dir : mul(e.dir, -1) });
        links.push({ a, d });
      }
    }
    const towards = new Map();
    for (const l of links) {
      if (!l.part) continue;
      const k = now.root(l.part), t = old.root(l.to), per = towards.get(k) ?? towards.set(k, new Map()).get(k), first = per.get(t) ?? per.set(t, l.dir).get(t);
      if (dot(first, l.dir) < 0.9) wrong.add(`${s.name}: ${l.part.name}`);
    }
    for (const l of links) if (l.a) old.join(l.a, l.d);
    for (const d of fresh) { placed.add(d); if (now.root(d) !== d) old.join(d, now.root(d)); }
    for (const g of res.model.glueSeams ?? []) if (placed.has(g.a) && placed.has(g.b) && apart.get(g.a) === apart.get(g.b)) old.join(g.a, g.b);
  }
  return [...wrong];
}

const dowelled = (res) => !!res.model && (res.model.fastening.some((f) => f.kind === 'dowel') || res.model.holes.some((h) => /dowel/.test(h.label ?? '')));
const extreme = (o, side) => Object.fromEntries(o.parameters.filter((q) => q.type === 'number').map((q) => [q.id, q[side]]));
const choosesDowels = (o) => o.parameters.some((q) => q.options?.some((x) => /^dowels?$/.test(x.value ?? x)));

// glue alone does not trap a part, dowels do: every design with dowels, at the defaults, the extreme sizes and a few random settings
test('every dowelled part can be put in place', () => {
  const wrong = [];
  let n = 0;
  for (const o of designs) {
    const first = runDesign(o);
    if (!dowelled(first) && !choosesDowels(o) && !CHECKED[o.id]) continue;
    n++;
    const r = rng(7), settings = [extreme(o, 'min'), extreme(o, 'max'), ...Array.from({ length: 2 }, () => random(o, r)), ...(CHECKED[o.id] ?? [])];
    for (const [p, res] of [[{}, first], ...settings.map((q) => [q, runDesign(o, q)])]) {
      const parts = dowelled(res) ? trapped(res) : [];
      if (parts.length) wrong.push(`${o.id} ${JSON.stringify(p)}: ${parts.join(', ')}`);
    }
  }
  assert.ok(n > 80, `only ${n} designs with dowels found`);
  assert.deepEqual(wrong, []);
});

// a small top on thick legs: the overhang gives way instead of the design stopping
test('tables can be built at their smallest sizes', () => {
  const wrong = [];
  for (const o of designs.filter((x) => x.parameters.some((q) => q.id === 'overhang') && x.parameters.some((q) => q.id === 'leg'))) {
    const small = Object.fromEntries(['length', 'width'].flatMap((id) => o.parameters.filter((q) => q.id === id).map((q) => [id, q.min])));
    for (const p of [small, { width: small.width }]) for (const m of runDesign(o, p).messages.filter((x) => x.type === 'error')) wrong.push(`${o.id} ${JSON.stringify(p)}: ${m.text}`);
  }
  assert.deepEqual(wrong, []);
});
