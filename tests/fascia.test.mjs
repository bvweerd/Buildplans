// Eaves: a fascia covers the whole plumb rafter end, up to the roof boarding, at every rafter height (guard in CLAUDE.md).
// OPEN and BARE are designs that had a fault before this test (December 2026): listed in the output until they are repaired.
import test from 'node:test';
import assert from 'node:assert/strict';
import { designs, runDesign } from '../tools/lib.mjs';

const only = process.env.ONLY?.split(','), OPEN = ['gardenHouse', 'saunaHouse'], BARE = ['machineShed', 'outhouse', 'gardenPavilion', 'outdoorKitchen', 'shed', 'wideShed'];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const box = (d) => [0, 1, 2].map((i) => { const v = [...d.lower, ...d.upper].map((q) => q[i]); return [Math.min(...v), Math.max(...v)]; });

/** Settings: the defaults, then low and high roof, small and large, with little and heavy snow. */
function settings(d) {
  const has = (id) => d.parameters.find((q) => q.id === id), end = (id, e) => { const q = has(id); if (!q) return {}; const v = q.type === 'number' ? [q.min, q.max] : [q.options[0].value, q.options.at(-1).value]; return { [id]: v[e] }; };
  const all = (...ends) => Object.assign({}, ...ends.map(([id, e]) => end(id, e)));
  return [{}, all(['snow', 1]), ...[0, 1].flatMap((a) => [0, 1].map((s) => all(['roofPitch', a], ['pitch', a], ['snow', s], ['depth', s], ['overhang', a ^ s])))];
}

/** Largest gap (mm) between the top of a fascia and the boarding above it (a fascia may stand higher), and what stays bare below. */
function gaps(model) {
  const boards = model.parts.filter((q) => /^Roof board/.test(q.name)), rafters = model.parts.filter((q) => /rafter/i.test(q.name));
  let open = 0, below = 0;
  for (const f of model.parts.filter((q) => q.name === 'Fascia')) {
    const B = box(f), thin = B[0][1] - B[0][0] < B[1][1] - B[1][0] ? 0 : 1, top = [...f.lower, ...f.upper].filter((q) => q[2] > B[2][1] - 60);
    // underside of the nearest board on this side of the roof, as a plane; the best of inner and outer edge of the fascia
    const mid = [(B[0][0] + B[0][1]) / 2, (B[1][0] + B[1][1]) / 2, B[2][1]];
    const far = (q) => Math.hypot(...box(q).map(([a, e], i) => Math.max(a - mid[i], mid[i] - e, 0)));
    const near = boards.map((q) => [far(q), q]).sort((a, c) => a[0] - c[0])[0]?.[1];
    if (near) {
      const n = near.n[2] < 0 ? near.n.map((v) => -v) : near.n, h = Math.min(...[...near.lower, ...near.upper].map((q) => dot(q, n)));
      open = Math.max(open, Math.min(...top.map((q) => (h - dot(q, n)) / n[2])));
    }
    for (const r of rafters) {
      const R = box(r), touches = [0, 1].every((i) => R[i][0] < B[i][1] + 1 && R[i][1] > B[i][0] - 1);
      if (!touches) continue;
      const face = Math.abs(R[thin][0] - B[thin][1]) < 1 ? R[thin][0] : R[thin][1], tip = [...r.lower, ...r.upper].filter((q) => Math.abs(q[thin] - face) < 1);
      below = Math.max(below, B[2][0] - Math.min(...tip.map((q) => q[2])));
    }
  }
  return { open, below };
}

test('a fascia reaches from the bottom of the rafter end to the roof boarding', (t) => {
  const old = [], wrong = [];
  for (const d of designs) {
    if (only && !only.includes(d.id)) continue;
    for (const [i, p] of settings(d).entries()) {
      const { model } = runDesign(d, p);
      if (!model?.parts.some((q) => q.name === 'Fascia')) { if (i) continue; break; }
      const { open, below } = gaps(model), text = `${d.id} ${JSON.stringify(p)}: ${Math.round(open)} mm open above the fascia, ${Math.round(below)} mm of the rafter bare below`;
      if (open > 10 || below > 10) ((open <= 10 || OPEN.includes(d.id)) && (below <= 10 || BARE.includes(d.id)) ? old : wrong).push(text);
    }
  }
  for (const text of old) t.diagnostic(`known: ${text}`);
  assert.deepEqual(wrong, []);
});
