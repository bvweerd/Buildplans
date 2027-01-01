// Does everything that hinges really open? Turns every leaf (door, window, lid, hatch) about its hinge axis, both ways, and reports
// what it runs into first. Used by tests/swing.test.mjs.
//   node tools/swing.mjs [<id> …] [--variant "a=1&b=2"] [--all]      --all: also the leaves that turn freely, with their angle
import { pathToFileURL } from 'node:url';
import { everyShapes } from '../configurator/js/core/model.js';
import { add, sub, mul, dot, cross, norm, len } from '../configurator/js/core/geo.js';
import { designs, runDesign, search } from './lib.mjs';

/** Overlap in mm that still counts as touching, and the angle every leaf has to reach. */
export const PLAY = 0.8, OPEN = 80;
const ANGLES = [1, 2, 3, 4, 6, 8, 10, 13, 16, 20, 25, 30, 36, 43, 50, 58, 66, 73, 80, 90];
const MOVES = /door|\blid\b|flap|wing|sash|window|hatch|gate|leaf|shutter|panel|seat|mouth|roof/i;
/** Soft or only there to look at: a leaf may push against it. */
const SOFT = /orientation|already there|felt|cushion|mattress|film|mesh|net\b|strip of|drevning|insulation|draught|gasket|tarpaulin|masonry|wedge|opener|locking stay|gas spring/i;

/** Corners and the directions of faces and edges of a part (a convex polygon with a thickness). */
function body(d) {
  const dirs = [], put = (list, v) => { const l = len(v); if (l < 1e-6) return; const u = mul(v, 1 / l); if (!list.some((q) => Math.abs(dot(q, u)) > 0.9999)) list.push(u); };
  const pts = [...d.lower, ...d.upper], faces = [], n = d.lower.length;
  for (const s of d.surfaces) put(faces, s.n);
  for (let i = 0; i < n; i++) { put(dirs, sub(d.lower[(i + 1) % n], d.lower[i])); put(dirs, sub(d.upper[i], d.lower[i])); }
  return { d, pts, faces, dirs, box: boxOf(pts) };
}
const boxOf = (pts) => [0, 1, 2].map((i) => [Math.min(...pts.map((p) => p[i])), Math.max(...pts.map((p) => p[i]))]);
const apart = (a, c) => a.some(([lo, hi], i) => hi < c[i][0] || c[i][1] < lo);

/** How deep two bodies are in each other (0 = they touch or are apart). */
function depth(a, c) {
  let least = Infinity;
  const along = (v) => {
    let a0 = Infinity, a1 = -Infinity, c0 = Infinity, c1 = -Infinity;
    for (const p of a.pts) { const x = dot(p, v); a0 = Math.min(a0, x); a1 = Math.max(a1, x); }
    for (const p of c.pts) { const x = dot(p, v); c0 = Math.min(c0, x); c1 = Math.max(c1, x); }
    least = Math.min(least, Math.min(a1 - c0, c1 - a0));
    return least > 0;
  };
  for (const v of a.faces) if (!along(v)) return 0;
  for (const v of c.faces) if (!along(v)) return 0;
  for (const u of a.dirs) for (const w of c.dirs) { const v = cross(u, w); if (len(v) > 1e-3 && !along(norm(v))) return 0; }
  return least;
}

/** Turns vector v about the axis a by angle w (radians). */
const turn = (v, a, w) => { const c = Math.cos(w), s = Math.sin(w), k = dot(a, v) * (1 - c), x = cross(a, v); return [0, 1, 2].map((i) => v[i] * c + x[i] * s + a[i] * k); };
const turned = (q, p, a, w) => {
  const at = (x) => add(p, turn(sub(x, p), a, w)), pts = q.pts.map(at);
  return { d: q.d, pts, faces: q.faces.map((v) => turn(v, a, w)), dirs: q.dirs.map((v) => turn(v, a, w)), box: boxOf(pts) };
};

/** Assembly that turns on these hinges: the one they were set in, else a door, lid … that the hinge lies against. */
function leafOf(model, list, shapes) {
  const h = list[0], own = h.leafId ?? h.part.assembly?.at(-1), groups = model.buildGroups ?? [];
  if (own != null && (h.leafId != null || MOVES.test(groups.find((g) => g.id === own)?.name ?? ''))) return own;
  const near = groups.filter((g) => MOVES.test(g.name) && !/frame|fixed/i.test(g.name)).map((g) => ({ g, dist: Math.min(...shapes.filter((d) => d.assembly?.includes(g.id)).map((d) => distance(boxOf([...d.lower, ...d.upper]), h.pos)), 1e9) })).filter((x) => x.dist < 40);
  near.sort((x, y) => x.dist - y.dist || y.g.depth - x.g.depth);
  return near[0]?.g.id ?? own;
}
const distance = (b, p) => Math.hypot(...b.map(([lo, hi], i) => Math.max(lo - p[i], 0, p[i] - hi)));

/**
 * Every hinged leaf of a model: how far it turns freely in its best direction, and what stops it there.
 * @returns {{ name: string, hinge: string, angle: number, hit?: string, leaf?: string, mm?: number }[]}
 */
export function swing(model) {
  const shapes = everyShapes(model).filter((d) => !d.hardware && !d.hole && d.lower && d.surfaces), groups = new Map(), out = [];
  for (const e of model.hardwareItems ?? []) if (e.hingeAxis) (groups.get(e.group) ?? groups.set(e.group, []).get(e.group)).push(e);
  const ids = new Map([...groups].map(([g, list]) => [g, leafOf(model, list, shapes)])), leaves = new Set(ids.values());
  for (const [name, list] of groups) {
    const id = ids.get(name), a = list[0].hingeAxis, pin = list[0].pin, label = model.buildGroups?.find((g) => g.id === id)?.name ?? String(name);
    const mine = id == null ? [] : shapes.filter((d) => d.assembly?.includes(id) && !SOFT.test(d.name)).map(body);
    if (!mine.length) { out.push({ name: String(name), hinge: list[0].label, angle: 0, hit: 'no leaf found' }); continue; }
    // another leaf is no obstacle: it opens first
    const rest = shapes.filter((d) => !d.assembly?.some((i) => leaves.has(i)) && !SOFT.test(d.name)).map(body);
    const start = new Map();                                            // parts let into each other stay as deep as they were
    const before = (m, r) => { const k = `${mine.indexOf(m)}|${rest.indexOf(r)}`; if (!start.has(k)) start.set(k, apart(m.box, r.box) ? 0 : depth(m, r)); return start.get(k); };
    let best = null;
    for (const s of [1, -1]) {
      let free = 0, worst = null;
      for (const g of ANGLES) {
        for (const m of mine) {
          const q = turned(m, pin, a, (s * g * Math.PI) / 180);
          for (const r of rest) { if (apart(q.box, r.box)) continue; const mm = depth(q, r); if (mm > PLAY && mm > (worst?.mm ?? 0) && mm > before(m, r) + PLAY) worst = { mm, hit: r.d.name, leaf: m.d.name }; }
        }
        if (worst) break;
        free = g;
      }
      if (!best || free > best.angle || (free === best.angle && worst && worst.mm < best.mm)) best = { angle: free, ...worst };
      if (!worst) break;
    }
    out.push({ name: label, hinge: list[0].label, ...best });
  }
  return out;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2), v = args.indexOf('--variant'), raw = new URLSearchParams(v < 0 ? '' : args.splice(v, 2)[1]);
  const all = args.includes('--all'), ids = args.filter((x) => !x.startsWith('--'));
  const params = Object.fromEntries([...raw].map(([k, x]) => [k, x === 'true' ? true : x === 'false' ? false : x]));
  let n = 0;
  for (const o of ids.length ? ids.map(search) : designs) {
    const { model, exception } = runDesign(o, params);
    if (exception) continue;   // reported by tools/check.mjs
    const list = swing(model).filter((x) => all || x.angle < OPEN);
    if (!list.length) continue;
    n++;
    console.log(`${o.id}:`);
    for (const x of list) console.log(`  ${x.name} (${x.hinge}): free to ${x.angle}°${x.hit ? `, then ${x.leaf ?? ''} runs ${x.mm?.toFixed(1) ?? '–'} mm into ${x.hit}` : ''}`);
  }
  console.log(`${n} design(s) listed.`);
}
