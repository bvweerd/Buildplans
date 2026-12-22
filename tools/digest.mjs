// Numeric digest of a calculated design: geometry, fastenings, weight, price, checks. No texts, so it stays the same when
// names or languages change. Used by tests/links.test.mjs to prove that old share links give the same result.
import crypto from 'node:crypto';

const num = (x) => { const r = Math.round(x * 1e4) / 1e4; return Object.is(r, -0) ? 0 : r; };
const flat = (v) => (Array.isArray(v) ? v.flatMap(flat) : [num(v)]);
const hash = (rows) => crypto.createHash('sha1').update(JSON.stringify(rows)).digest('hex').slice(0, 12);

/** @param {any} r result of bereken() */
export function digest(r) {
  const m = r.model;
  return {
    parts: m.delen.length,
    geometry: hash(m.delen.map((d) => [num(d.t), num(d.w), num(d.lengte), num(d.hoekA), num(d.hoekB), ...flat(d.onder), ...flat(d.boven)])),
    fastenings: hash(m.bevestiging.map((s) => [num(s.d), num(s.L), ...flat(s.pos), ...flat(s.dir)])),
    strength: hash((m.sterkte ?? []).map((s) => [num(s.L), num(s.P), num(s.doorbuiging), num(s.max), num(s.sigma), num(s.fmd)])),
    messages: ['fout', 'let op', 'info'].map((x) => m.meldingen.filter((q) => q.type === x).length),
    cutLengths: hash(r.zaagplan.secties.map((s) => s.stukken.map((p) => num(p.lengte)).sort((a, b) => a - b)).sort((a, b) => String(a).localeCompare(String(b)))),
    weight: Math.round(r.gewicht * 100) / 100,
    price: r.kosten.totaal,
  };
}
