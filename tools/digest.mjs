// Numeric digest of a calculated design: geometry, fastenings, weight, price, checks. No texts, so it stays the same when
// names or languages change. Used by tests/links.test.mjs to prove that old share links give the same result.
import crypto from 'node:crypto';

const num = (x) => { const r = Math.round(x * 1e4) / 1e4; return Object.is(r, -0) ? 0 : r; };
const flat = (v) => (Array.isArray(v) ? v.flatMap(flat) : [num(v)]);
const hash = (rows) => crypto.createHash('sha1').update(JSON.stringify(rows)).digest('hex').slice(0, 12);

/** @param {any} r result of calculate() */
export function digest(r) {
  const m = r.model;
  return {
    parts: m.parts.length,
    geometry: hash(m.parts.map((d) => [num(d.t), num(d.w), num(d.length), num(d.angleA), num(d.angleB), ...flat(d.lower), ...flat(d.upper)])),
    fastenings: hash(m.fastening.map((s) => [num(s.d), num(s.L), ...flat(s.pos), ...flat(s.dir)])),
    strength: hash((m.strength ?? []).map((s) => [num(s.L), num(s.P), num(s.deflection), num(s.max), num(s.sigma), num(s.fmd)])),
    messages: ['error', 'warning', 'info'].map((x) => m.messages.filter((q) => q.type === x).length),
    cutLengths: hash(r.cutPlan.sections.map((s) => s.pieces.map((p) => num(p.length)).sort((a, b) => a - b)).sort((a, b) => String(a).localeCompare(String(b)))),
    weight: Math.round(r.weight * 100) / 100,
    price: r.costs.total,
  };
}
