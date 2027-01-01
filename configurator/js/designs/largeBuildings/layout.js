// Sizes of the large timber-framed buildings (garage, workshop, guest house): walls and roof from the house blocks, longer,
// deeper and optionally insulated. Everything that carries load is chosen from the snow, wind and floor load here.
import { fits } from '../../blocks/beam.js';
import { G_ROOF } from '../../blocks/house/common.js';
import { rad } from '../../core/geo.js';
import { GAMMA, rafterLoad, snowShape } from '../../core/loads.js';

const TS = 45, TP = 22, KERB = 100, SLAB = 100;

/** Smallest header [height, planks] that carries q (N/mm) over an opening; at most `room` high and `deep` in the wall. */
function header(width, q, room, deep) {
  const most = Math.max(2, Math.min(4, Math.floor(deep / TS)));
  for (const h of [95, 145, 170, 195, 220]) for (let n = 2; n <= most && h <= room; n++) if ((room - h < 3 || room - h >= 20) && fits(h, n * TS, width + 2 * TS, q, 1.5, { deflLimit: 300 })) return { hO: h, plies: n };
  return null;
}

/** Joists of a timber floor: height, spacing and footings for the floor load (kN/m²). */
function floorSizes(D, q, qWall, least = 145) {
  const midBeam = D > 3600, span = midBeam ? D / 2 - TP - 1.5 * TS : D - 2 * TP - 2 * TS;
  let hV = 195, joistSpacing = 300;
  find: for (const s of [600, 450, 400, 300]) for (const h of [145, 170, 195]) if (h >= least && fits(h, TS, span, (q + 0.4) * 1e-3 * s)) { hV = h; joistSpacing = s; break find; }
  const edge = Math.max((q + 0.4) * 1e-3 * (span / 2) + qWall, midBeam ? (q + 0.4) * 1e-3 * span * 1.25 : 0);
  const footStep = [1500, 1200, 1000, 800, 600].find((s) => fits(hV, TS, s, edge)) ?? 600;
  return { midBeam, span, hV, joistSpacing, footStep, qEdge: edge };
}

/** Adds windows of width w with `studs` mm for the framing between them, spread over the free parts of a wall; returns those that fit. */
function spread(free, count, w, studs) {
  const parts = free.map(([a, e]) => ({ a, e, n: 0 }));
  let placed = 0;
  for (let i = 0; i < count; i++) {
    const best = parts.filter((q) => q.e - q.a >= (q.n + 1) * (w + studs) + 100).sort((x, y) => (y.e - y.a) / (y.n + 1) - (x.e - x.a) / (x.n + 1))[0];
    if (!best) break;
    best.n++; placed++;
  }
  return { placed, mids: parts.flatMap((q) => Array.from({ length: q.n }, (_, i) => q.a + ((i + 0.5) * (q.e - q.a)) / q.n)) };
}

/** Overhang at which a door or gate leaf in the front wall still opens under the eaves. */
function clearEaves(p, b, o) {
  const high = Math.max(o.door?.wall === 'front' ? o.doorH ?? 2100 : 0, o.gate?.wall === 'front' && o.gate.kind === 'leaves' ? o.gate.height : 0) - (o.slab ? KERB : 0);
  if (high < 1000) return p.overhang;
  const most = Math.floor(((p.wallHeight - high - 15) / Math.tan(rad(p.roofPitch)) - TP - (o.gap ?? 0) - 22) / 10) * 10;
  if (p.overhang <= most) return p.overhang;
  b.adjusted(`Roof overhang ${p.overhang} → ${most} mm: otherwise the door in the front wall opens against the eaves.`);
  return most;
}

/**
 * The object `c` of the house blocks. `o`: { slab, ws, gap, qFloor, gate: { wall, width, height, kind } | null,
 * door: { wall, place } | null, windows: { front, rear, left, right } (numbers), lining }. Fixed instead of worked out: floor (as
 * floorSizes), zB0 (underside of the floor frame), nTop (top rails), hS (rafters), doorH (height of the door).
 */
export function layout(p0, b, o) {
  const p = { ...p0, overhang: clearEaves(p0, b, o) };
  const L = p.length, D = p.depth, X = L / 2, Y = D / 2, { ws, gap = 0, slab = false } = o, tF = TP + gap;
  const a = rad(p.roofPitch), ta = Math.tan(a), ca = Math.cos(a), sa = Math.sin(a), nTop = o.nTop ?? 2;
  const snow = snowShape(p.roofPitch) * +p.snow, qRoof = snow + G_ROOF / ca;             // on plan, kN/m²
  const qWall = qRoof * 1e-3 * (Y + p.overhang) + 0.9e-3 * (p.wallHeight / 1000);        // roof and wall on an edge beam, N/mm
  const F = o.floor ?? floorSizes(D, o.qFloor ?? 2, qWall, o.minJoist), zB0 = o.zB0 ?? 100;
  const zV = slab ? SLAB + KERB : zB0 + F.hV + 28, zTop = zV + p.wallHeight, yw = Y - tF;
  const qRafter = rafterLoad({ sk: +p.snow, pitch: p.roofPitch, g: G_ROOF, spacing: 0.6 });
  const hS = o.hS ?? [145, 170, 195, 220].find((h) => h >= (Y / ca > 1700 ? 195 : 170) && fits(h, TS, Y / ca, (qRafter * ca * ca) / GAMMA.q)) ?? 220;
  const zU = (y) => zTop + (yw - Math.abs(y)) * ta, zR = (y) => zU(y) + hS / ca;
  const group = (...g) => ({ groups: g });
  const c = {
    p, b, L, D, X, Y, ta, ca, sa, ov: p.overhang, tP: TP, gap, tF, ts: TS, ws, nTop, notch: true, eaves: true, zB0, zSlab: SLAB, slab, zV, zTop, hS, yw, zU, zR, zRidge: zR(0) + 25,
    zC0: slab ? zV - 40 : zB0 + 20, ...F, qRafter, qRoof, snow, qFloor: o.qFloor ?? 2, lining: o.lining !== false, twinTies: true, hanger: D > 3800,
    TREATED: group('pressureTreated', 'structural'), KV: group('structural'), PANEL: group('panel'),
    hOv: () => 145, openings: { front: [], rear: [], left: [], right: [] }, jamb: ws + tF <= 125 ? 120 : ws + tF <= 150 ? 145 : 120, thick: ws + tF > 150,
  };
  openings(c, o);
  return c;
}

/** Gate, door and windows with their headers. */
function openings(c, o) {
  const { p, b, X, D, tF, ws, zV, zTop, nTop, yw, qRoof, zRidge, slab } = c, low = slab ? -KERB : 0;
  const room = (z1) => p.wallHeight - nTop * TS - z1;
  const load = (wall) => (wall === 'front' || wall === 'rear' ? qRoof * 1e-3 * (c.Y + p.overhang) : qRoof * 0.35e-3 + 0.35e-3 * ((zRidge - zTop) / 1000));
  const ends = { front: [-X + tF + ws, X - tF - ws], rear: [-X + tF + ws, X - tF - ws], left: [-(yw - ws) + TS, yw - ws - TS], right: [-(yw - ws) + TS, yw - ws - TS] };
  const add = (wall, kind, mid, width, z0, z1, extra = {}) => {
    const q = load(wall), h = header(width, q, room(z1), ws) ?? { hO: [220, 195, 170, 145, 95].find((v) => v <= room(z1) - 20) ?? 95, plies: Math.min(4, Math.floor(ws / TS)), weak: true };
    const jacks = (q * width) / 2 > 6000 ? 2 : 1;
    c.openings[wall].push({ kind, u0: mid - width / 2, u1: mid + width / 2, z0, z1, ...h, jacks, q, wall, ...extra });
    if (h.weak) b.message('error', `The header over the opening of ${width} mm in the ${wall} wall is too weak for this snow load, or there is no room for it. Choose a narrower opening, a higher wall or the gable for the wide door.`, 'strength.failure');
  };
  const { gate, door } = o, tops = (h) => h + low;
  if (gate) {
    const [a, e] = ends[gate.wall], most = Math.floor((e - a - 2 * 200) / 100) * 100;
    let w = gate.width;
    if (w > most) { w = gate.kind === 'sectional' ? 2500 : most; b.adjusted(`A door of ${gate.width} mm leaves too little wall beside it: ${w} mm used.`); }
    add(gate.wall, 'gate', gate.wall === 'front' ? e - 250 - w / 2 : 0, w, low, tops(gate.height), { gate: gate.kind });
  }
  let dH = o.doorH ?? 2100;
  if (!o.doorH && room(tops(dH)) < 145) { dH = 2000; b.adjusted('Wall too low for a door of 2.1 m with its header: door height M20 used.'); }
  c.dH = dH;
  if (door) {
    const [a, e] = ends[door.wall], dB = +p.doorB * 100, k = dB / 2 + 2 * TS + 120, taken = c.openings[door.wall];
    const mid = { left: a + k, right: e - k, middle: (a + e) / 2 }[door.place];
    const free = taken.every((q) => mid + k < q.u0 - 100 || mid - k > q.u1 + 100);
    if (free) add(door.wall, 'door', mid, dB, low, tops(dH));
    else b.adjusted('No room for the side door beside the wide door: side door left out.');
  }
  windows(c, o, { ends, add, load, top: tops(dH) });
}

/** Windows: spread over what is left of each wall, their top level with the door. */
function windows(c, o, { ends, add, load, top }) {
  const { p, b } = c, rB = +p.windowB * 100;
  let rH = +p.windowH * 100;
  if (top - rH < 600) { rH = Math.floor((top - 600) / 100) * 100; b.adjusted(`Window too high for this wall (sill min. 600 + header): window height M${rH / 100} used.`); }
  c.rH = rH; c.apronRail = top - rH; c.lost = 0;
  for (const [wall, count] of Object.entries(o.windows ?? {})) {
    if (!count) continue;
    const studs = (load(wall) * rB) / 2 > 6000 ? 290 : 200;       // two jack studs under each header end, or one
    let free = [ends[wall]];
    for (const q of c.openings[wall]) free = free.flatMap(([a, e]) => [[a, Math.min(e, q.u0 - 150)], [Math.max(a, q.u1 + 150), e]]).filter(([a, e]) => e > a);
    const { placed, mids } = spread(free, count, rB, studs);
    for (const m of mids) add(wall, 'window', m, rB, top - rH, top);
    c.lost += count - placed;
  }
  if (c.lost) b.adjusted(`Too little wall for all windows: ${c.lost} of them left out.`);
}
