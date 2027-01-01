// 2D working drawings (SVG, A3 landscape, sizes in mm, first-angle projection).
//  Sheet 1: front, side, top, isometric view, title block
//  Sheet 2+: parts with sizes, angles and holes + parts list + fastenings
//  Sheet n: cutting plan, shopping list, costs, assembly steps

import { dot, sub, add, mul, len, inside, insideStrict } from '../core/geo.js';
import { VIEWS, proj, drawOrder, hidden } from './elevation.js';
import { money, currentCurrency } from '../currency.js';
import { isSteel, isWood, everyShapes, inOrder } from '../core/model.js';
import { A3, f, nl, rnd, text, strokeLine as line, rectangle as rect, wrapText as wrap, asPages, svgPage, TOTAL, outputOptions } from './svg.js';
import { t as vt, once, mark } from '../language.js';

/** Translated text composed or cut off here: do not translate again. @param {string} s */
const done = (s) => mark([s])[0];

const { W, H } = A3;

const SCALES = [1, 2, 2.5, 5, 10, 15, 20, 25, 50];

/** Text on the working drawing (2.8 mm by default). */
const txt = (x, y, s, o = {}) => text(x, y, s, { size: 2.8, ...o });

function modelBBox(parts, V, extra = []) {
  let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
  for (const p of [...parts.flatMap((d) => [...d.lower, ...d.upper]), ...extra]) {
    const [a, b] = proj(p, V);
    a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b);
  }
  return { a0, a1, b0, b1, wa: a1 - a0, hb: b1 - b0 };
}

/** Legend of the welds: throat thickness and length together. */
const weldText = (welds) => done(vt('weld, throat a = {a} mm ({n} m in all)', { a: nl([...new Set(welds.map((w) => w.a))].sort((x, y) => x - y).join(' / ')), n: nl((welds.reduce((t, w) => t + len(sub(w.p2, w.p1)), 0) / 1000).toFixed(1)) }));

// ---------- elevation ----------
function elevation(res, V, s, ox, oy, { filling = true, fastening = true, parts = everyShapes(res.model), fix = res.model.fastening, chains = true, pick = false } = {}) {
  const map = (p) => { const [a, b] = proj(p, V); return [ox + a * s, oy - b * s]; };
  let out = '';
  const index = pick ? new Map(everyShapes(res.model).map((d, i) => [d, i])) : null;
  for (const d of drawOrder(parts, V)) for (const v of d.surfaces) {
    if (dot(v.n, V.d) > -1e-6) continue; // rear side
    const own = index && !d.hole ? ` data-part='${index.get(d)}'` : '';
    const pts = v.pts.map(map).map(([x, y]) => `${f(x)},${f(y)}`).join(' ');
    if (d.hardware) { out += `<polygon${own} points='${pts}' fill='#4a4a4a' stroke='#111' stroke-width='0.2' stroke-linejoin='round'/>`; continue; }
    if (d.hole) { out += `<polygon points='${pts}' fill='#2a2622' stroke='#111' stroke-width='0.2' stroke-linejoin='round'/>`; continue; }
    if (d.mesh) { out += `<polygon${own} points='${pts}' fill='none' stroke='#777' stroke-width='0.15' stroke-linejoin='round'/>`; continue; }   // a net hides nothing
    const shade = filling ? Math.round(255 - 18 * (1 - Math.abs(dot(v.n, V.d)))) : 255;
    out += `<polygon${own} points='${pts}' fill='rgb(${shade},${shade},${Math.max(shade - 4, 0)})' stroke='#111' stroke-width='0.3' stroke-linejoin='round'/>`;
  }
  // glue lines: only where the contact face shows as a line (edge on)
  const whole = parts === everyShapes(res.model);
  const set = whole ? null : new Set(parts);
  for (const n of res.model.glueSeams ?? []) {
    if (set && !(set.has(n.a) && set.has(n.b))) continue;
    const corners = [];
    for (const x of [n.min[0], n.max[0]]) for (const y of [n.min[1], n.max[1]]) for (const z of [n.min[2], n.max[2]]) corners.push(map([x, y, z]));
    const xs = corners.map((p) => p[0]), ys = corners.map((p) => p[1]);
    const w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys);
    if (Math.min(w, h) > 0.3 || Math.max(w, h) < 1) continue;
    // hidden? is there other timber between the seam and the viewer
    const mid = [0, 1, 2].map((i) => (n.min[i] + n.max[i]) / 2);
    if (hidden(n, mid, V, parts, { start: 3, step: 5, filter: (d) => d !== n.a && d !== n.b && isWood(d) })) continue;
    const [x1, y1, x2, y2] = w >= h ? [Math.min(...xs), (Math.min(...ys) + Math.max(...ys)) / 2, Math.max(...xs), (Math.min(...ys) + Math.max(...ys)) / 2] : [(Math.min(...xs) + Math.max(...xs)) / 2, Math.min(...ys), (Math.min(...xs) + Math.max(...xs)) / 2, Math.max(...ys)];
    out += line(x1, y1, x2, y2, 0.7, "stroke='#2e8b57' stroke-opacity='0.85'");
  }
  if (!set) for (const [p1, p2] of res.model.glueLineLines ?? []) { const [x1, y1] = map(p1), [x2, y2] = map(p2); if (Math.hypot(x2 - x1, y2 - y1) > 0.8) out += line(x1, y1, x2, y2, 0.7, "stroke='#2e8b57' stroke-opacity='0.85'"); }
  // welds: only what is not behind another part
  for (const w of res.model.welds ?? []) {
    const mid = mul(add(w.p1, w.p2), 0.5), [x1, y1] = map(w.p1), [x2, y2] = map(w.p2);
    if (Math.hypot(x2 - x1, y2 - y1) < 0.8 || (set && !parts.some((d) => isSteel(d) && inside(d, mid, 1.5)))) continue;
    if (hidden(w, mid, V, parts, { start: 3, step: 5, filter: isWood })) continue;
    out += line(x1, y1, x2, y2, 0.8, "stroke='#d35400' stroke-opacity='0.9'");
  }
  for (const k of chains ? res.model.chains ?? [] : []) {
    const pts = k.map(map).map(([x, y]) => `${f(x)},${f(y)}`).join(' ');
    out += `<polyline points='${pts}' fill='none' stroke='#555' stroke-width='0.35' stroke-dasharray='1.2 0.6'/>`;
  }
  if (fastening) {
    // hidden? look from the head towards the viewer for timber in between
    const isVisible = (b) => !hidden(b, b.pos, V, parts, { start: 2, step: 4, filter: (d) => !d.mesh });
    for (const g of whole ? res.model.holes ?? [] : (res.model.holes ?? []).filter((g) => parts.some((d) => insideStrict(d, add(g.pos, mul(g.dir, 2)), 0.6)))) {
      if (Math.abs(dot(g.dir, V.d)) < 0.98) continue;
      const [x, y] = map(g.pos), r = Math.max(0.8, (g.d * s) / 2);
      if (g.to) {
        // slot (hand hole): outline + the two drill points
        const [tx, ty] = map(g.to), L2 = Math.hypot(tx - x, ty - y) || 1, nx = (-(ty - y) / L2) * r, ny = ((tx - x) / L2) * r;
        out += `<path d='M${f(x + nx)},${f(y + ny)} L${f(tx + nx)},${f(ty + ny)} A${f(r)},${f(r)} 0 0 0 ${f(tx - nx)},${f(ty - ny)} L${f(x - nx)},${f(y - ny)} A${f(r)},${f(r)} 0 0 0 ${f(x + nx)},${f(y + ny)} Z' fill='#fff' stroke='#1d6b3a' stroke-width='0.3'/>`;
        for (const [cx, cy] of [[x, y], [tx, ty]]) out += line(cx - r * 0.5, cy, cx + r * 0.5, cy, 0.12, "stroke='#1d6b3a'") + line(cx, cy - r * 0.5, cx, cy + r * 0.5, 0.12, "stroke='#1d6b3a'");
        continue;
      }
      out += `<circle cx='${f(x)}' cy='${f(y)}' r='${f(r)}' fill='#fff' stroke='#1d6b3a' stroke-width='0.3'/>` + line(x - r * 0.7, y, x + r * 0.7, y, 0.12, "stroke='#1d6b3a'") + line(x, y - r * 0.7, x, y + r * 0.7, 0.12, "stroke='#1d6b3a'");
    }
    for (const b of fix) {
      const c = dot(b.dir, V.d);
      if (c < 0.98 || b.type === 'skewScrew') continue; // only heads facing the viewer; pocket holes are inside
      if (!isVisible(b)) continue;
      const [x, y] = map(b.pos);
      if (b.kind === 'bolt') {
        const r = Math.max(0.8, (b.hole * s) / 2);
        out += `<circle cx='${f(x)}' cy='${f(y)}' r='${f(r)}' fill='#fff' stroke='#c0392b' stroke-width='0.25'/>`;
        out += line(x - r * 1.6, y, x + r * 1.6, y, 0.15, "stroke='#c0392b'") + line(x, y - r * 1.6, x, y + r * 1.6, 0.15, "stroke='#c0392b'");
      } else {
        const r = 0.7;
        out += line(x - r, y - r, x + r, y + r, 0.2, "stroke='#1f5fa8'") + line(x - r, y + r, x + r, y - r, 0.2, "stroke='#1f5fa8'");
      }
    }
  }
  return out;
}

function arrow(x, y, dx, dy) {
  const L = 2.2, B = 0.55;
  const n = Math.hypot(dx, dy) || 1; const ux = dx / n, uy = dy / n;
  const p1 = [x + ux * L - uy * B, y + uy * L + ux * B], p2 = [x + ux * L + uy * B, y + uy * L - ux * B];
  return `<polygon points='${f(x)},${f(y)} ${f(p1[0])},${f(p1[1])} ${f(p2[0])},${f(p2[1])}' fill='#111'/>`;
}

/** Dimension line between paper points A and B. */
function dimLine(A, B, direction, flank, level, bb, value, text) {
  const first = 7, step = 7, gap = 1.2, over = 1.5;
  let out = '';
  const label = text ?? `${rnd(value)}`;
  if (direction === 'h') {
    const y = flank === 'upper' ? bb.y0 - first - level * step : bb.y1 + first + level * step;
    const sgn = y < A[1] ? -1 : 1;
    for (const P of [A, B]) out += line(P[0], P[1] + sgn * gap, P[0], y + sgn * over, 0.18);
    const [x1, x2] = [Math.min(A[0], B[0]), Math.max(A[0], B[0])];
    if (x2 - x1 < 0.5) return '';
    out += line(x1, y, x2, y, 0.18) + arrow(x1, y, 1, 0) + arrow(x2, y, -1, 0);
    out += txt((x1 + x2) / 2, y - 0.9, label, { anchor: 'middle', size: 2.6 });
  } else {
    const x = flank === 'left' ? bb.x0 - first - level * step : bb.x1 + first + level * step;
    const sgn = x < A[0] ? -1 : 1;
    for (const P of [A, B]) out += line(P[0] + sgn * gap, P[1], x + sgn * over, P[1], 0.18);
    const [y1, y2] = [Math.min(A[1], B[1]), Math.max(A[1], B[1])];
    if (y2 - y1 < 0.5) return '';
    out += line(x, y1, x, y2, 0.18) + arrow(x, y1, 0, 1) + arrow(x, y2, 0, -1);
    out += txt(x - 0.9, (y1 + y2) / 2, label, { anchor: 'middle', size: 2.6, rot: -90 });
  }
  return out;
}

function casing() {
  const k = A3.casing;
  return rect(0, 0, W, H, "fill='#fff' stroke='none'") + rect(k, k, W - 2 * k, H - 2 * k, "fill='none' stroke='#111' stroke-width='0.5'");
}

function titleBlock(res, { x, y, w, h }, { page, total, scale, title }, { date }) {
  const o = res.design;
  const info = res.model.info.find((i) => i.label.startsWith('Outside dimension'))?.value ?? '';
  let s = rect(x, y, w, h, "fill='#fff' stroke='#111' stroke-width='0.4'");
  s += line(x, y + 12, x + w, y + 12, 0.3) + line(x, y + 20, x + w, y + 20, 0.2) + line(x, y + 28, x + w, y + 28, 0.2);
  s += line(x + w * 0.5, y + 12, x + w * 0.5, y + h, 0.2);
  s += txt(x + 2, y + 5.2, done(vt(o.name).toUpperCase()), { size: 4.2, weight: 'bold' });
  s += txt(x + 2, y + 10, done(`${o.sv} – ${once(title)}`), { size: 2.6 });
  s += txt(x + w - 2, y + 5.2, vt('Sheet {page}/{total}', { page, total }), { size: 3, anchor: 'end', weight: 'bold' });
  const kv = (cx, cy, k, v) => txt(cx + 2, cy + 3, k, { size: 1.9, fill: '#555' }) + txt(cx + 2, cy + 6.8, v, { size: 2.6 });
  s += kv(x, y + 12, 'Outside dimension', info);
  s += kv(x + w * 0.5, y + 12, 'Scale', scale ?? '—');
  s += kv(x, y + 20, 'Date', date);
  s += kv(x + w * 0.5, y + 20, 'Dimensions', 'mm – European projection');
  const kinds = wrap([...new Set(res.partsList.map((r) => r.group))].map((g) => vt(res.cat.nameGroup(g)).split(/[,(/]/)[0].trim()).join(', '), 48, { rough: true });
  s += kv(x, y + 28, res.material ?? 'Timber', done(kinds[0].trim()));
  kinds.slice(1, 5).forEach((r, i) => (s += txt(x + 2, y + 38 + i * 3.2, done(r.trim()), { size: 2.6 })));
  const pt = paramText(res);
  s += txt(x + w * 0.5 + 2, y + 31, 'Configuration', { size: 1.9, fill: '#555' });
  wrap(pt, 50, { rough: true }).slice(0, 4).forEach((r, i) => (s += txt(x + w * 0.5 + 2, y + 34.6 + i * 2.8, done(r.trim()), { size: 2.1 })));
  return s;
}

function paramText(res) {
  return res.design.parameters.filter((p) => p.type === 'number' && (!p.isVisible || p.isVisible(res.params))).map((p) => `${p.id}=${res.params[p.id]}`).join(' ');
}

function chooseScale(maxS) { return SCALES.find((d) => 1 / d <= maxS + 1e-9) ?? 100; }

// ---------- sheet 1: overview ----------
function pageOverview(res, page, total, options) {
  const parts = everyShapes(res.model);
  const kp = (res.model.chains ?? []).flat();          // chains have to fit on the sheet too
  const bv = modelBBox(parts, VIEWS.front, kp), bz = modelBBox(parts, VIEWS.side, kp), bt = modelBBox(parts, VIEWS.upper, kp);
  const M = A3.dimSpace;
  const { x0, x1, y0, ymid, y1, gapX } = A3.field;
  const toW = x1 - x0 - gapX;
  let frontW = Math.max(toW * 0.5, Math.min(toW - 150, (toW * bv.wa) / (bv.wa + bz.wa)));
  const sideW = toW - frontW;
  const maxS = Math.min(
    (frontW - 2 * M) / bv.wa, (ymid - y0 - 2 * M) / bv.hb,
    (sideW - 2 * M) / bz.wa, (ymid - y0 - 2 * M) / bz.hb,
    (frontW - 2 * M) / bt.wa, (y1 - ymid - 2 * M) / bt.hb,
  );
  const d = chooseScale(maxS), s = 1 / d;
  // positions: front centred in its cell; side aligned on height; top aligned on x
  const cxV = x0 + frontW / 2, cyV = (y0 + ymid) / 2;
  const oxV = cxV - ((bv.a0 + bv.a1) / 2) * s, oyV = cyV + ((bv.b0 + bv.b1) / 2) * s;
  const cxZ = x0 + frontW + gapX + sideW / 2;
  const oxZ = cxZ - ((bz.a0 + bz.a1) / 2) * s, oyZ = oyV;
  const cyT = (ymid + y1) / 2;
  const oxT = oxV, oyT = cyT + ((bt.b0 + bt.b1) / 2) * s;
  /** @type {Record<'front'|'side'|'upper', [number, number]>} */
  const pos = { front: [oxV, oyV], side: [oxZ, oyZ], upper: [oxT, oyT] };
  const bbP = (b, [ox, oy]) => ({ x0: ox + b.a0 * s, x1: ox + b.a1 * s, y0: oy - b.b1 * s, y1: oy - b.b0 * s });
  const bbs = { front: bbP(bv, pos.front), side: bbP(bz, pos.side), upper: bbP(bt, pos.upper) };

  let out = casing();
  for (const v of ['front', 'side', 'upper']) {
    out += elevation(res, VIEWS[v], s, ...pos[v], { pick: options.pick });
    const bb = bbs[v];
    out += txt((bb.x0 + bb.x1) / 2, v === 'upper' ? bb.y1 + 20 : bb.y1 + 20, VIEWS[v].title, { anchor: 'middle', size: 2.6, weight: 'bold' });
  }
  // dimensions
  for (const m of res.model.sizes) {
    const V = VIEWS[m.view]; const [ox, oy] = pos[m.view];
    const map = (p) => { const [a, b] = proj(p, V); return [ox + a * s, oy - b * s]; };
    const value = Math.abs(dot(sub(m.p2, m.p1), m.direction === 'h' ? V.r : V.u));
    out += dimLine(map(m.p1), map(m.p2), m.direction, m.flank, m.level, bbs[m.view], value, m.text);
  }
  for (const t of res.model.texts) {
    const V = VIEWS[t.view]; const [ox, oy] = pos[t.view];
    const [a, b] = proj(t.p, V);
    out += txt(ox + a * s + t.dx, oy - b * s + t.dy, t.text, { size: 2.8, anchor: 'middle', weight: 'bold' });
  }
  // dividing lines
  out += line(x0 + frontW + gapX / 2, 12, x0 + frontW + gapX / 2, ymid, 0.15, "stroke-dasharray='1.5 1'");
  out += line(12, ymid, x0 + frontW + gapX / 2, ymid, 0.15, "stroke-dasharray='1.5 1'");

  // isometric view + position numbers
  const isoX0 = x0 + frontW + gapX, isoX1 = x1, isoY0 = ymid + 2, isoY1 = A3.field.isoY1;
  const bi = modelBBox(parts, VIEWS.iso, kp);
  const si = Math.min((isoX1 - isoX0 - 20) / bi.wa, (isoY1 - isoY0 - 14) / bi.hb);
  const oxI = (isoX0 + isoX1) / 2 - ((bi.a0 + bi.a1) / 2) * si, oyI = (isoY0 + isoY1) / 2 + ((bi.b0 + bi.b1) / 2) * si + 2;
  out += elevation(res, VIEWS.iso, si, oxI, oyI, { fastening: false, pick: options.pick });
  out += txt(isoX0 + 2, isoY0 + 4, 'ISOMETRIC (not to scale)', { size: 2.4, weight: 'bold' });
  const cI = [(isoX0 + isoX1) / 2, (isoY0 + isoY1) / 2];
  const placed = [];
  for (const r of res.partsList) {
    const best = r.parts.reduce((a, b) => (dot(b.middle, VIEWS.iso.d) < dot(a.middle, VIEWS.iso.d) ? b : a));
    const [a, b] = proj(best.middle, VIEWS.iso);
    const px = oxI + a * si, py = oyI - b * si;
    let dx = px - cI[0], dy = py - cI[1]; const n = Math.hypot(dx, dy) || 1; dx /= n; dy /= n;
    let bx = px + dx * 14, by = py + dy * 10;
    for (let k = 0; k < 16 && placed.some(([gx, gy]) => Math.hypot(gx - bx, gy - by) < 7.5); k++) { const corner = k * 0.9; bx += Math.cos(corner) * 4 + dx * 1.5; by += Math.sin(corner) * 4 + dy * 1.5; }
    bx = Math.min(Math.max(bx, isoX0 + 5), isoX1 - 5); by = Math.min(Math.max(by, isoY0 + 8), isoY1 - 3);
    placed.push([bx, by]);
    out += line(px, py, bx, by, 0.15) + `<circle cx='${f(px)}' cy='${f(py)}' r='0.5' fill='#111'/>`;
    out += `<circle cx='${f(bx)}' cy='${f(by)}' r='3' fill='#fff' stroke='#111' stroke-width='0.3'/>` + txt(bx, by + 1, r.pos, { size: 2.8, anchor: 'middle', weight: 'bold' });
  }
  // legend
  out += `<circle cx='16' cy='282.5' r='1' fill='#fff' stroke='#c0392b' stroke-width='0.25'/>` + txt(18.5, 283.4, 'carriage bolt (drill hole)', { size: 2.2 });
  out += line(42, 281.7, 43.6, 283.3, 0.2, "stroke='#1f5fa8'") + line(42, 283.3, 43.6, 281.7, 0.2, "stroke='#1f5fa8'") + txt(45.5, 283.4, 'screw position', { size: 2.2 });
  if ((res.model.holes ?? []).length) out += `<circle cx='70' cy='282.5' r='1' fill='#fff' stroke='#1d6b3a' stroke-width='0.3'/>` + txt(72.5, 283.4, 'drill hole (eye bolt, pass-through)', { size: 2.2 });
  const nGlueLine = (res.model.glueSeams ?? []).length + (res.model.glueLineLines ?? []).length;
  if (nGlueLine) out += line(112, 282.5, 118, 282.5, 0.7, "stroke='#2e8b57'") + txt(120, 283.4, `glue line (${nGlueLine}×)`, { size: 2.2 });
  if (res.model.welds) out += line(142, 282.5, 148, 282.5, 0.8, "stroke='#d35400'") + txt(150, 283.4, weldText(res.model.welds), { size: 2.2 });
  out += titleBlock(res, A3.titleBlock, { page, total, scale: `1:${nl(d)}`, title: 'Overview' }, options);
  return out;
}

// ---------- part drawing per assembly ----------
function pageAssembly(res, asm, page, options) {
  // openings of holes (hand hole, nest entrance) in this assembly are drawn too
  const openings = everyShapes(res.model).filter((v) => v.holeIn && asm.parts.includes(v.holeIn) && !(asm.shapes ?? []).includes(v));
  const parts = inOrder(res.model, [...asm.parts, ...(asm.shapes ?? []), ...openings]), opt = { parts, fix: asm.fix, chains: false, pick: options.pick };
  const bv = modelBBox(parts, VIEWS.front), bz = modelBBox(parts, VIEWS.side), bt = modelBBox(parts, VIEWS.upper);
  const M = A3.dimSpace, { x0, x1, y0, ymid, y1, gapX } = A3.field, toW = x1 - x0 - gapX;
  const frontW = Math.max(toW * 0.5, Math.min(toW - 150, (toW * bv.wa) / (bv.wa + bz.wa))), sideW = toW - frontW;
  const maxS = Math.min((frontW - 2 * M) / bv.wa, (ymid - y0 - 2 * M) / bv.hb, (sideW - 2 * M) / bz.wa, (ymid - y0 - 2 * M) / bz.hb, (frontW - 2 * M) / bt.wa, (y1 - ymid - 2 * M) / bt.hb);
  const dS = chooseScale(maxS), s = 1 / dS;
  const oxV = x0 + frontW / 2 - ((bv.a0 + bv.a1) / 2) * s, oyV = (y0 + ymid) / 2 + ((bv.b0 + bv.b1) / 2) * s;
  const oxZ = x0 + frontW + gapX + sideW / 2 - ((bz.a0 + bz.a1) / 2) * s, oyZ = oyV;
  const oxT = oxV, oyT = (ymid + y1) / 2 + ((bt.b0 + bt.b1) / 2) * s;
  /** @type {Record<'front'|'side'|'upper', [number, number]>} */
  const pos = { front: [oxV, oyV], side: [oxZ, oyZ], upper: [oxT, oyT] };
  const bbP = (b, [ox, oy]) => ({ x0: ox + b.a0 * s, x1: ox + b.a1 * s, y0: oy - b.b1 * s, y1: oy - b.b0 * s });
  const bbs = { front: bbP(bv, pos.front), side: bbP(bz, pos.side), upper: bbP(bt, pos.upper) };
  let out = casing();
  // assembly with sheets (flush door, insulated door): front without the sheets, so the frame (stiles, rails, ribs, lock block)
  // shows
  const sheathe = parts.filter((d) => d.role === 'sheathing');
  for (const v of ['front', 'side', 'upper']) {
    const without = v === 'front' && sheathe.length;
    out += elevation(res, VIEWS[v], s, ...pos[v], without ? { ...opt, parts: parts.filter((d) => !sheathe.includes(d)) } : opt);
    out += txt((bbs[v].x0 + bbs[v].x1) / 2, bbs[v].y1 + 20, without ? `${VIEWS[v].title} (WITHOUT SKIN)` : VIEWS[v].title, { anchor: 'middle', size: 2.6, weight: 'bold' });
  }
  // main sizes of the assembly (bounds in 3D)
  const pts = parts.filter((d) => !d.outsideSize).flatMap((d) => d.surfaces.flatMap((v) => v.pts));
  const mn = [0, 1, 2].map((i) => Math.min(...pts.map((p) => p[i]))), mx = [0, 1, 2].map((i) => Math.max(...pts.map((p) => p[i])));
  const size = (view, p1, p2, r, flank) => {
    const V = VIEWS[view], [ox, oy] = pos[view];
    const map = (p) => { const [a, b] = proj(p, V); return [ox + a * s, oy - b * s]; };
    return dimLine(map(p1), map(p2), r, flank, 0, bbs[view], Math.abs(dot(sub(p2, p1), r === 'h' ? V.r : V.u)));
  };
  out += size('front', [mn[0], mn[1], mx[2]], [mx[0], mn[1], mx[2]], 'h', 'upper');
  out += size('front', [mn[0], mn[1], mn[2]], [mn[0], mn[1], mx[2]], 'v', 'left');
  out += size('side', [mn[0], mn[1], mx[2]], [mn[0], mx[1], mx[2]], 'h', 'upper');
  out += size('upper', [mn[0], mn[1], mx[2]], [mn[0], mx[1], mx[2]], 'v', 'left');
  out += line(x0 + frontW + gapX / 2, 12, x0 + frontW + gapX / 2, ymid, 0.15, "stroke-dasharray='1.5 1'");
  out += line(12, ymid, x0 + frontW + gapX / 2, ymid, 0.15, "stroke-dasharray='1.5 1'");
  // isometric view with position numbers
  const isoX0 = x0 + frontW + gapX, isoX1 = x1, isoY0 = ymid + 2, isoY1 = A3.field.isoY1;
  const bi = modelBBox(parts, VIEWS.iso);
  const si = Math.min((isoX1 - isoX0 - 60) / bi.wa, (isoY1 - isoY0 - 16) / bi.hb);
  const oxI = (isoX0 + isoX1 - 40) / 2 - ((bi.a0 + bi.a1) / 2) * si, oyI = (isoY0 + isoY1) / 2 + ((bi.b0 + bi.b1) / 2) * si + 2;
  out += elevation(res, VIEWS.iso, si, oxI, oyI, { ...opt, fastening: false });
  out += txt(isoX0 + 2, isoY0 + 4, 'ISOMETRIC (not to scale)', { size: 2.4, weight: 'bold' });
  const set = new Set(parts);
  const rows = res.partsList.map((r) => ({ r, ds: r.parts.filter((d) => set.has(d)) })).filter((x) => x.ds.length);
  const cI = [(isoX0 + isoX1 - 40) / 2, (isoY0 + isoY1) / 2], placed = [];
  for (const { r, ds } of rows) {
    const best = ds.reduce((a, b) => (dot(b.middle, VIEWS.iso.d) < dot(a.middle, VIEWS.iso.d) ? b : a));
    const [a, b] = proj(best.middle, VIEWS.iso);
    const px = oxI + a * si, py = oyI - b * si;
    let dx = px - cI[0], dy = py - cI[1]; const n = Math.hypot(dx, dy) || 1; dx /= n; dy /= n;
    let bx = px + dx * 14, by = py + dy * 10;
    for (let k = 0; k < 16 && placed.some(([gx, gy]) => Math.hypot(gx - bx, gy - by) < 7.5); k++) { const h = k * 0.9; bx += Math.cos(h) * 4 + dx * 1.5; by += Math.sin(h) * 4 + dy * 1.5; }
    bx = Math.min(Math.max(bx, isoX0 + 5), isoX1 - 45); by = Math.min(Math.max(by, isoY0 + 8), isoY1 - 3);
    placed.push([bx, by]);
    out += line(px, py, bx, by, 0.15) + `<circle cx='${f(px)}' cy='${f(py)}' r='0.5' fill='#111'/>`;
    out += `<circle cx='${f(bx)}' cy='${f(by)}' r='3' fill='#fff' stroke='#111' stroke-width='0.3'/>` + txt(bx, by + 1, r.pos, { size: 2.8, anchor: 'middle', weight: 'bold' });
  }
  // parts of this assembly
  const tx = isoX1 - 40;
  out += txt(tx, isoY0 + 4, 'PARTS', { size: 2.4, weight: 'bold' });
  out += tableData(tx, isoY0 + 6, [{ t: 'Pos', w: 7 }, { t: 'Qty', w: 6, r: true }, { t: 'Part', w: 27 }], rows.map(({ r, ds }) => [r.pos, ds.length, r.name]), { size: 2, rowH: 3.6 }).svg;
  // hardware in this assembly, with its position on the part
  const bsl = [];
  for (const { r, ds } of rows) { const l = hardwareAtPart(res, ds[0]); if (l.length) { const per = new Map(); for (const e of l) (per.get(e.label) ?? per.set(e.label, []).get(e.label)).push(rnd(e.u)); for (const [lab, us] of per) bsl.push(`${us.length}× ${lab} on pos ${r.pos}: centre at ${us.sort((a, c) => a - c).join(' / ')} mm`); } }
  bsl.slice(0, 4).forEach((t, i) => (out += txt(16, 262 - i * 3.6, t, { size: 2.2, weight: 'bold', fill: '#333' })));
  const nS = asm.fix.filter((b) => b.kind === 'screw').length, nB = asm.fix.filter((b) => b.kind === 'bolt').length;
  const nL = (res.model.glueSeams ?? []).filter((n) => set.has(n.a) && set.has(n.b)).length;
  if (nL) out += line(16, 276.5, 22, 276.5, 0.7, "stroke='#2e8b57'") + txt(24, 277.4, `glue line (${nL}×): glue on both faces, clamps, scrape off excess glue after 30 min`, { size: 2.3 });
  const wl = (res.model.welds ?? []).filter((w) => asm.parts.filter((d) => inside(d, mul(add(w.p1, w.p2), 0.5), 1.5)).length > 1);
  if (wl.length) out += line(16, 276.5, 22, 276.5, 0.8, "stroke='#d35400'") + txt(24, 277.4, weldText(wl), { size: 2.3 });
  out += txt(16, 282, done(`${vt('{n}× to make', { n: asm.count })}${nS ? ` · ${vt('{n} screws', { n: nS })}` : ''}${nB ? ` · ${vt('{n} bolts', { n: nB })}` : ''} ${vt('each')}${asm.explanation ? ' · ' + vt(asm.explanation) : ''}`.slice(0, 140)), { size: 2.4, weight: 'bold' });
  out += titleBlock(res, A3.titleBlock, { page, total: TOTAL, scale: `1:${nl(dS)}`, title: done(`${vt('Part drawing')}: ${vt(asm.name)}${asm.count > 1 ? ` (${asm.count}×)` : ''}`) }, options);
  return out;
}

// ---------- detail per part ----------
function holesInPart(res, d) {
  const holes = [];
  for (const b of [...res.model.fastening, ...(res.model.holes ?? [])]) {
    const c = dot(b.dir, d.n);
    // holes drilled at an angle (e.g. neck holes of a wine rack, 15–30°) too: at the entry point
    if (Math.abs(c) < (b.kind === 'hole' ? 0.5 : 0.98) || b.type === 'skewScrew') continue;
    const q = sub(b.pos, d.origin);
    const sN = dot(q, d.n), eN = sN + c * b.L;
    const lo = Math.min(sN, eN), hi = Math.max(sN, eN);
    if (Math.min(hi, d.t) - Math.max(lo, 0) < 1) continue;
    const u = dot(q, d.U), v = dot(q, d.V);
    if (!inPoly([u, v], d.profile)) continue;
    // only the part the head goes through gets a hole (bolt: all of them)
    const headPart = (c > 0 && sN <= 0.5) || (c < 0 && sN >= d.t - 0.5);
    if (b.kind === 'screw' && !headPart) continue;
    if (b.kind === 'hole' && Math.min(hi, d.t) - Math.max(lo, 0) < 5) continue;
    holes.push({ u, v, b });
  }
  return holes;
}

/** Hardware whose contact face lies on this part (u/v in the profile of the part). */
function hardwareAtPart(res, d) {
  const out = [];
  for (const e of res.model.hardwareItems ?? []) {
    const p = sub(e.pos, mul(e.n, 1));
    if (!inside(d, p, 0.8)) continue;
    const B = [e.n[1] * e.as[2] - e.n[2] * e.as[1], e.n[2] * e.as[0] - e.n[0] * e.as[2], e.n[0] * e.as[1] - e.n[1] * e.as[0]];
    const [l, w] = e.size;
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, c]) => { const q = sub(add(e.pos, add(mul(e.as, (a * l) / 2), mul(B, (c * w) / 2))), d.origin); return [dot(q, d.U), dot(q, d.V)]; });
    const q = sub(e.pos, d.origin);
    out.push({ u: dot(q, d.U), v: dot(q, d.V), corners, label: e.label, crop: e.crop });
  }
  return out;
}

function inPoly([x, y], poly) {
  let within = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) within = !within;
  }
  return within;
}

/** A plate cut to a free shape: its true outline instead of the first of the shapes it is built up from. */
function flatPlate(d) {
  if (!d.cut) return d;
  const uv = (/** @type {any} */ p) => { const q = sub(p, d.origin); return [dot(q, d.U), dot(q, d.V)]; }, out = d.cut.outline.map(uv);
  const u0 = Math.min(...out.map((p) => p[0])), v0 = Math.min(...out.map((p) => p[1])), shift = (l) => l.map(([u, v]) => [u - u0, v - v0]);
  return { ...d, origin: add(d.origin, add(mul(d.U, u0), mul(d.V, v0))), profile: shift(out), openings: d.cut.openings.map((l) => shift(l.map(uv))) };
}

function detail(res, r, x, y, s, width) {
  const d = flatPlate(r.parts[0]);
  // bent lamination: before bending a straight strip of the developed length (holes come after laminating)
  const prof = d.bent ? [[0, 0], [d.length, 0], [d.length, d.w], [0, d.w]] : d.profile;
  const Lu = Math.max(...prof.map((p) => p[0])), Wv = Math.max(...prof.map((p) => p[1]));
  const height = Wv * s;
  // the column of the detail is `width` wide: a longer remark is wrapped, a longer text beside the part goes under it
  const fits = (/** @type {string} */ t, room, k = 0.46) => once(t).length * 2.2 * k <= room;
  const wrapped = (t, size) => wrap(t, Math.floor((width - 8) / (size * 0.48)));
  const remark = r.remark ? (fits(r.remark, width - 8, 0.48) ? [r.remark] : wrapped(r.remark, 2.3)) : [];
  const top = r.remark ? 20 + (remark.length - 1) * 3 : 16;
  const ox = x + 10, oy = y + top + height; // v up
  const map = ([u, v]) => [ox + u * s, oy - v * s];
  let out = '';
  // heading
  out += `<circle cx='${f(x + 3.5)}' cy='${f(y + 3.2)}' r='3' fill='#fff' stroke='#111' stroke-width='0.3'/>` + txt(x + 3.5, y + 4.2, r.pos, { size: 2.8, anchor: 'middle', weight: 'bold' });
  const title = done(r.kind === 'sheet' ? `${vt(r.name)} – ${vt('sheet {t} mm', { t: r.t })}` : `${vt(r.name)} – ${r.section.replaceAll('x', '×')}`);
  out += txt(x + 8, y + 4.2, done(`${title}   ${r.count}×`), { size: 3, weight: 'bold' });
  remark.forEach((t, i) => (out += txt(x + 8, y + 8 + i * 3, t, { size: 2.3, fill: '#444' })));
  out += `<polygon points='${prof.map(map).map(([a, b]) => `${f(a)},${f(b)}`).join(' ')}' fill='#faf5ea' stroke='#111' stroke-width='0.35'/>`;
  for (const l of d.openings ?? []) out += `<polygon points='${l.map(map).map(([a, b]) => `${f(a)},${f(b)}`).join(' ')}' fill='#fff' stroke='#111' stroke-width='0.25'/>`;
  for (const l of d.laps ?? []) {
    const [[x0, y1], [x1, y0]] = [map([l.u0, l.v0]), map([l.u1, l.v1])];
    out += rect(x0, y0, x1 - x0, y1 - y0, "fill='#e9f3ec' stroke='#1d6b3a' stroke-width='0.3'");
    out += txt((x0 + x1) / 2, y0 - 1, `${rnd(l.u1 - l.u0)} × ${rnd(l.v1 - l.v0)}`, { size: 2, anchor: 'middle', fill: '#1d6b3a' });
  }
  // centre line
  out += line(ox - 2, oy - (Wv / 2) * s, ox + Lu * s + 2, oy - (Wv / 2) * s, 0.12, "stroke-dasharray='4 1 0.6 1'");
  const bb = { x0: ox, x1: ox + Lu * s, y0: oy - Wv * s, y1: oy };
  out += dimLine(map([0, Wv]), map([Lu, Wv]), 'h', 'upper', 0, { ...bb, y0: bb.y0 + 2 }, Lu);
  out += dimLine(map([Lu, 0]), map([Lu, Wv]), 'v', 'right', 0, { ...bb, x1: bb.x1 - 2 }, Wv);
  // angles
  if (Math.abs(d.angleA) > 0.05) out += txt(ox - 1, oy + 3.5, `∠${nl(Math.abs(d.angleA))}°`, { size: 2.5, anchor: 'end', fill: '#a00' });
  if (Math.abs(d.angleB) > 0.05) out += txt(ox + Lu * s + 1, oy + 3.5, `∠${nl(Math.abs(d.angleB))}°`, { size: 2.5, fill: '#a00' });
  const under = [];
  const beside = (ty, t, o, k) => {
    if (fits(t, x + width - (ox + Lu * s + 12), k)) out += txt(ox + Lu * s + 12, ty, t, { size: 2.2, ...o });
    else under.push([t, o]);
    return fits(t, x + width - (ox + Lu * s + 12), k);
  };
  // holes
  const holes = d.bent ? [] : holesInPart(res, d);
  const bolts = holes.filter((g) => g.b.kind === 'bolt');
  const screws = holes.filter((g) => g.b.kind === 'screw');
  const drillHoles = holes.filter((g) => g.b.kind === 'hole');
  for (const g of drillHoles) {
    const [gx, gy] = map([g.u, g.v]);
    const rr = Math.max(0.7, (g.b.d * s) / 2);
    if (g.b.to) {
      // slot (hand hole, grip hole): the whole cut-out, with sizes
      const q = sub(g.b.to, d.origin), [tx, ty] = map([dot(q, d.U), dot(q, d.V)]);
      const L2 = Math.hypot(tx - gx, ty - gy), ex = (tx - gx) / L2, ey = (ty - gy) / L2, nx = -ey * rr, ny = ex * rr;
      out += `<path d='M${f(gx + nx)},${f(gy + ny)} L${f(tx + nx)},${f(ty + ny)} A${f(rr)},${f(rr)} 0 0 0 ${f(tx - nx)},${f(ty - ny)} L${f(gx - nx)},${f(gy - ny)} A${f(rr)},${f(rr)} 0 0 0 ${f(gx + nx)},${f(gy + ny)} Z' fill='#e9f3ec' stroke='#1d6b3a' stroke-width='0.35'/>`;
      for (const [cx, cy] of [[gx, gy], [tx, ty]]) out += line(cx - 0.6, cy, cx + 0.6, cy, 0.12, "stroke='#1d6b3a'") + line(cx, cy - 0.6, cx, cy + 0.6, 0.12, "stroke='#1d6b3a'");
      const lang = Math.round(len(sub(g.b.to, g.b.pos)) + g.b.d);
      out += txt((gx + tx) / 2 + ny * 1.6, (gy + ty) / 2 - Math.abs(nx) * 1.6 - 1.2, `${g.b.d} × ${lang}`, { size: 2, anchor: 'middle', fill: '#1d6b3a' });
      continue;
    }
    out += `<circle cx='${f(gx)}' cy='${f(gy)}' r='${f(rr)}' fill='#fff' stroke='#1d6b3a' stroke-width='0.3'/>`;
  }
  // holes that run in the plane of the drawing (e.g. vertically through a rail): dashed (hidden)
  for (const g of d.bent ? [] : res.model.holes ?? []) {
    if (Math.abs(dot(g.dir, d.n)) > 0.02) continue;
    const q = sub(g.pos, d.origin), t0 = dot(q, d.n);
    if (t0 < -1 || t0 > d.t + 1) continue;
    const u0 = dot(q, d.U), v0 = dot(q, d.V), du = dot(g.dir, d.U), dv = dot(g.dir, d.V);
    const u1 = u0 + du * g.L, v1 = v0 + dv * g.L;
    if (!inPoly([(u0 + u1) / 2, (v0 + v1) / 2], d.profile)) continue;
    const now = -dv * g.d / 2, nv = du * g.d / 2;
    for (const k of [1, -1]) { const [a1, b1] = map([u0 + k * now, v0 + k * nv]), [a2, b2] = map([u1 + k * now, v1 + k * nv]); out += line(a1, b1, a2, b2, 0.25, "stroke='#1d6b3a' stroke-dasharray='1 0.6'"); }
    const [hx, hy] = map([(u0 + u1) / 2, (v0 + v1) / 2]);
    out += txt(hx + 1.5, hy - 1, `Ø${g.d}`, { size: 2, fill: '#1d6b3a' });
    drillHoles.push({ u: u0, v: v0, b: g });
  }
  // one line per kind of hole (label + diameter)
  const kinds = new Map();
  for (const g of drillHoles) { const k = `${g.b.d}|${g.b.label}`; if (!kinds.has(k)) kinds.set(k, []); kinds.get(k).push(g); }
  [...kinds.values()].forEach((list, i) => {
    const g = list[0];
    // translate the label (with its own parentheses, ':' and '+') separately: inside the sentence t() would split it wrongly
    const line = vt('{n}× hole Ø{d} ({label}) – centre {v} mm from the bottom edge', { n: list.length, d: g.b.d, label: vt(g.b.label), v: rnd(g.v) });
    beside(oy - 7 + i * 3.2, done(line), { fill: '#1d6b3a' });
  });
  const below = Math.max(0, kinds.size - 1) * 3.2;         // texts about screws and bolts come under those about holes
  for (const g of bolts) {
    const [gx, gy] = map([g.u, g.v]);
    const rr = Math.max(0.7, (g.b.hole * s) / 2);
    out += `<circle cx='${f(gx)}' cy='${f(gy)}' r='${f(rr)}' fill='#fff' stroke='#c0392b' stroke-width='0.25'/>`;
  }
  for (const g of screws) {
    const [gx, gy] = map([g.u, g.v]);
    out += line(gx - 0.6, gy - 0.6, gx + 0.6, gy + 0.6, 0.18, "stroke='#1f5fa8'") + line(gx - 0.6, gy + 0.6, gx + 0.6, gy - 0.6, 0.18, "stroke='#1f5fa8'");
  }
  // dimensions of holes (bolts): from u=0 at the bottom left
  let level = 0;
  // dimensions of bolts and drilled holes: every position on its own level (no overlapping dimension lines)
  const mg = [...bolts, ...drillHoles];
  const us = [...new Set(mg.map((g) => rnd(g.u)))].sort((a, b) => a - b);
  for (const u of us) {
    const g = mg.find((q) => rnd(q.u) === u);
    out += dimLine(map([0, 0]), map([g.u, g.v]), 'h', 'lower', level++, bb, g.u);
  }
  if (bolts.length) {
    const vs = [...new Set(bolts.map((g) => rnd(g.v)))];
    const g = bolts.find((q) => rnd(q.v) === vs[0]);
    beside(oy - 1 + below, `holes Ø${g.b.hole}: v=${vs.join('/')} mm`, { fill: '#c0392b' });
  }
  if (screws.length) {
    const sp = screws[0].b;
    beside(oy - (bolts.length ? 4 : 1) + below, `${screws.length}× screw ${nl(sp.d)}×${sp.L}`, { fill: '#1f5fa8' });
  }
  // hardware on this part: draw its position and measure from the end (u = 0) (of all equal copies: e.g. hinges on one door
  // stile, the lock on the other)
  const hardware = [];
  if (!d.bent) r.parts.forEach((dd) => { for (const e of hardwareAtPart(res, flatPlate(dd))) hardware.push({ ...e, copyItem: dd }); });
  for (const [k, e] of hardware.entries()) {
    const pts = e.corners.map(map);
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    let x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    // a long hinge over several boards: only the piece on this part, clear of the title and the dimensions
    if (e.crop) { x0 = Math.max(x0, bb.x0); x1 = Math.min(x1, bb.x1); y0 = Math.max(y0, bb.y0); y1 = Math.min(y1, bb.y1); }
    out += rect(x0, y0, Math.max(0.8, x1 - x0), Math.max(0.8, y1 - y0), "fill='#4a4a4a' stroke='#111' stroke-width='0.15'");
    if (!hardware.slice(0, k).some((q) => Math.abs(q.u - e.u) < 1)) out += dimLine(map([0, 0]), map([e.u, e.v]), 'h', 'lower', level++, bb, e.u);
  }
  if (hardware.length) {
    const per = new Map();
    for (const e of hardware) (per.get(e.label) ?? per.set(e.label, []).get(e.label)).push(e);
    let yy = oy - 1 - (bolts.length ? 6 : 0) - (screws.length ? 3 : 0) - (drillHoles.length ? 6 : 0) - 3;
    for (const [label, l] of per) {
      const nEx = new Set(l.map((e) => e.copyItem)).size, part = r.parts.length > 1 && nEx < r.parts.length ? ` (at ${nEx} of the ${r.parts.length})` : r.parts.length > 1 ? ' (each)' : '';
      const us = [...new Set(l.map((e) => rnd(e.u)))].sort((a, c) => a - c);
      const each = l.length % Math.max(1, nEx) === 0;           // identical pieces may carry different numbers
      if (beside(yy, `${each ? l.length / Math.max(1, nEx) : l.length}× ${label}${each ? part : ` (together, on ${nEx} of the ${r.parts.length})`}: centre at ${us.join(' / ')} mm`, { fill: '#333', weight: 'bold' }, 0.5)) yy -= 3;
    }
  }
  let toH = top + height + 6 + level * 7 + (level ? 3 : 0);
  for (const [t, o] of under) for (const part of wrapped(t, o.weight ? 2.4 : 2.2)) { out += txt(x + 8, y + toH + 1, part, { size: 2.2, ...o }); toH += 3; }
  return { svg: out, height: toH };
}

function tableData(x, y, columns, rows, { size = 2.3, rowH = 4.2, head = true } = {}) {
  let out = '';
  const toW = columns.reduce((s, k) => s + k.w, 0);
  if (head) {
    out += rect(x, y, toW, rowH, "fill='#eee' stroke='#111' stroke-width='0.25'");
    let cx = x; for (const k of columns) { out += txt(cx + 1, y + rowH - 1.3, k.t, { size, weight: 'bold' }); cx += k.w; }
    y += rowH;
  }
  for (const r of rows) {
    out += rect(x, y, toW, rowH, "fill='none' stroke='#999' stroke-width='0.15'");
    let cx = x;
    columns.forEach((k, i) => {
      const v = once(String(r[i] ?? ''));
      const max = Math.floor(k.w / (size * 0.52));
      out += txt(k.r ? cx + k.w - 1 : cx + 1, y + rowH - 1.3, done(v.length > max ? v.slice(0, max - 1) + '…' : v), { size, anchor: k.r ? 'end' : 'start' });
      cx += k.w;
    });
    y += rowH;
  }
  return { svg: out, y };
}

function cornerText(r) {
  if (r.kind === 'sheet') return '';
  const a = Math.abs(r.angleA), b = Math.abs(r.angleB);
  if (!a && !b) return '90°';
  return `${nl(a)}° / ${nl(b)}°`;
}

function pagesComponents(res, start, options) {
  const rows = res.partsList;
  const maxL = Math.max(...rows.map((r) => r.length));
  const s = 1 / chooseScale(Math.min(200 / maxL, 0.2));
  const twoCol = maxL * s <= 92;
  const colX = twoCol ? [16, 140] : [16];
  const widths = twoCol ? [124, 128] : [252];             // up to the next column or the parts list
  const pages = [];
  let out = '', ys = colX.map(() => 16);
  const flush = () => { pages.push(out); out = ''; ys = colX.map(() => 16); };
  for (const r of rows) {
    let k = ys.indexOf(Math.min(...ys));
    let h = detail(res, r, 0, 0, s, widths[k]).height;
    if (ys[k] + h > 280 && out) { flush(); k = 0; h = detail(res, r, 0, 0, s, widths[k]).height; }
    out += detail(res, r, colX[k], ys[k], s, widths[k]).svg; ys[k] += h + 3;
  }
  flush();
  // parts list at the right of the first sheet
  const col = [{ t: 'Pos', w: 8 }, { t: 'Qty', w: 7, r: true }, { t: 'Part', w: 30 }, { t: 'Section', w: 20 }, { t: 'Length', w: 14, r: true }, { t: 'Angle', w: 18 }, { t: res.material === 'Timber' ? 'Timber' : 'Material', w: 31 }];
  const tableRows = rows.map((r) => [r.pos, r.count, r.name, r.kind === 'sheet' ? `${r.t}×${rnd(r.sheet.b)}` : r.section.replaceAll('x', '×') + (r.rip ? `→${rnd(r.rip)}` : ''), rnd(r.length), cornerText(r), res.cat.nameGroup(r.group).split(/[,(]/)[0]]);
  // parts list and fastenings at the right (next to the details, above the title block); if they do not fit, on the next sheet,
  // if needed on an extra one
  const tx = 270, yMax = A3.titleBlock.y - 4, rowH = 4.2, extra = [''];
  let k = 0, y = 16;
  const further = () => { k++; y = 16; extra[k] ??= ''; };
  const flow = (title, columns, rows) => {
    let i = 0, first = true;
    do {
      if (y + 2 * rowH > yMax) further();
      const n = Math.max(1, Math.floor((yMax - y - rowH) / rowH)), part = rows.slice(i, i + n);
      extra[k] += txt(tx, y - 2, first ? title : `${title} (continued)`, { size: 3, weight: 'bold' });
      const t = tableData(tx, y, columns, part);
      extra[k] += t.svg; y = t.y + 8; i += part.length; first = false;
    } while (i < rows.length);
  };
  flow('PARTS LIST', col, tableRows);
  const kb = [{ t: 'Description', w: 52 }, { t: 'Qty', w: 12, r: true }, { t: 'Buy', w: 22 }, { t: 'Material', w: 42 }];
  flow('FASTENING', kb, res.fastening.map((b) => [b.name, b.count, b.buying, done(vt(b.mat || '').split(' (')[0])]));
  y -= 4;
  const notes = [...new Set(res.fastening.map((b) => b.explanation).filter(Boolean))];
  for (const n of notes.slice(0, 8)) { if (y > yMax) further(); extra[k] += txt(tx, y, done('• ' + vt(n).slice(0, 80)), { size: 2 }); y += 3.2; }
  while (pages.length < extra.length) pages.push('');
  // details limited to the left (width 250)
  const res2 = pages.map((b, j) => casing() + b + (extra[j] ?? '') +
    titleBlock(res, A3.titleBlock, { page: start + j, total: TOTAL, scale: `1:${nl(1 / s)}`, title: 'Parts' }, options));
  return res2;
}

/** Cutting plan, shopping list, costs and assembly steps: one sheet, or more when they do not fit. */
function pagesCutPlan(res, start, options) {
  const kr = (sek) => money(sek, options.currency);
  const bodies = [], LAST = 235, frame = casing();       // LAST: here the steps begin, beside the title block
  let out = '';
  let y = 18;
  const further = (/** @type {string} */ title) => { bodies.push(out); out = txt(16, 18, title, { size: 3.4, weight: 'bold' }); y = 23; };
  out += txt(16, y, 'CUTTING PLAN', { size: 3.4, weight: 'bold' }) + txt(52, y, `saw cut ${res.cat.sawCut} mm, cross-cut waste ${res.cat.trimLoss} mm per board – numbers = position number · length`, { size: 2.2, fill: '#444' });
  y += 5;
  const sx = 230 / 5400;
  for (const sec of res.cutPlan.sections) {
    if (y > 223) further('CUTTING PLAN (continued)');
    out += txt(16, y + 3, done(`${sec.section.replaceAll('x', '×')} – ${vt(res.cat.nameGroup(sec.group)).split(/[,(]/)[0]}: ${sec.purchase.map((i) => `${i.count}× ${nl(i.length / 1000)} m`).join(' + ')}  (${vt('utilisation {n}%', { n: Math.round(sec.utilisation * 100) })})`), { size: 2.5, weight: 'bold' });
    y += 5;
    for (const p of sec.boards) {
      if (y > 228) further('CUTTING PLAN (continued)');
      const x0 = 16;
      out += rect(x0, y, p.length * sx, 5, `fill='#eee' stroke='#111' stroke-width='0.2'${p.stock ? " stroke-dasharray='1 0.6'" : ''}`);
      for (const st of p.pieces) {
        const w = st.length * sx, xs = x0 + st.offset * sx;
        const sch = st.corner > 0 ? st.w * Math.tan((st.corner * Math.PI) / 180) * sx : 0;
        out += `<polygon points='${f(xs + sch)},${f(y)} ${f(xs + w)},${f(y)} ${f(xs + w - sch)},${f(y + 5)} ${f(xs)},${f(y + 5)}' fill='${res.cat.isSteel(sec.group) ? '#d5dade' : '#f6e7c8'}' stroke='#111' stroke-width='0.25'/>`;
        out += txt(xs + w / 2, y + 3.5, w > 14 ? `${st.pos} · ${rnd(st.length)}` : `${st.pos}`, { size: 2.2, anchor: 'middle' });
      }
      out += txt(x0 + p.length * sx + 2, y + 3.6, `${p.stock ? 'own offcut ' : ''}${nl(p.length / 1000)} m  (remainder ${rnd(Math.max(0, p.rest))}${p.rest >= 1 ? (p.restUsable ? ' keep' : ' waste') : ''})`, { size: 2.2, fill: p.restUsable ? '#1d6b3a' : '#111' });
      y += 6.5;
    }
    y += 2;
  }
  for (const p of res.cutPlan.sheets.filter((x) => !x.error)) {
    if (y > LAST) further('CUTTING PLAN (continued)');
    out += txt(16, y + 3, done(`${p.count + (p.own?.length ?? 0)}× ${vt('sheet')} ${p.thickness}×${p.format.b}×${p.format.l}: ${p.strips.map((st) => st.pieces.map((x) => `${x.pos}:${rnd(x.b)}×${rnd(x.l)}`).join(' + ')).join(' | ')}`.slice(0, 150)), { size: 2.3 });
    y += 4.5;
  }
  // shopping list + costs at the right of the first sheet
  bodies.push(out); out = '';
  const tx = 290; let ty = 18;
  out += txt(tx, ty, res.material === 'Timber' ? 'TIMBER SHOPPING LIST' : 'MATERIAL SHOPPING LIST', { size: 3, weight: 'bold' }); ty += 2;
  const tableRows = [];
  for (const s of res.cutPlan.sections) for (const i of s.purchase) tableRows.push([done(`${s.section.replaceAll('x', '×')} ${vt(res.cat.nameGroup(s.group)).split(/[,(]/)[0]}`.slice(0, 40)), done(`${i.count}× ${nl(i.length / 1000)} m${i.short ? ' ' + vt('short') : ''}`), kr(i.count * i.length / 1000 * i.pricePerM)]);
  for (const p of res.cutPlan.sheets.filter((x) => !x.error && x.count)) tableRows.push([`Sheet ${p.thickness}×${p.format.b}×${p.format.l}`, `${p.count}×`, kr(p.price)]);
  let t = tableData(tx, ty, [{ t: 'Item', w: 70 }, { t: 'Qty', w: 22 }, { t: 'Price*', w: 20, r: true }], tableRows, { size: 2.2, rowH: 3.9 });
  out += t.svg; ty = t.y + 7;
  out += txt(tx, ty, 'COST ESTIMATE*', { size: 3, weight: 'bold' }); ty += 2;
  t = tableData(tx, ty, [{ t: 'Item', w: 70 }, { t: '', w: 22 }, { t: (options.currency ?? currentCurrency()).currency === 'EUR' ? 'EUR' : 'SEK', w: 20, r: true }], [
    [res.material === 'Timber' ? 'Timber and sheet material' : res.material, '', kr(res.costs.wood)],
    ['Fasteners', '', kr(res.costs.fastening)],
    ['Finish + sandpaper', '', kr(res.costs.finish)],
    ['TOTAL', '', kr(res.costs.total)],
  ], { size: 2.4 });
  out += t.svg; ty = t.y + 4;
  out += txt(tx, ty, '* prices Byggmax/Bauhaus 2026-11 – check before buying', { size: 2, fill: '#555' });
  const tb = res.cutPlan.total; ty += 6;
  out += txt(tx, ty, 'MATERIAL BALANCE', { size: 3, weight: 'bold' }); ty += 2;
  const pc = (x) => (tb.boughtM > 0 ? `${nl(((x / tb.boughtM) * 100).toFixed(1))}%` : "—");
  out += tableData(tx, ty, [{ t: '', w: 70 }, { t: 'm', w: 22, r: true }, { t: '', w: 20, r: true }], [
    ['Bought', nl(tb.boughtM.toFixed(2)), "100%"],
    ['Saw cut + cross-cut', nl(tb.sawM.toFixed(2)), pc(tb.sawM)],
    ['Offcuts (keep)', nl(tb.restUsableM.toFixed(2)), pc(tb.restUsableM)],
    ['Waste', nl(tb.wasteM.toFixed(2)), pc(tb.wasteM)],
  ], { size: 2.2, rowH: 3.9, head: false }).svg;
  ty += 18;
  const v = res.sales;
  if (v) out += txt(tx, ty, done(`${vt('Working time ± {n} h', { n: nl(v.hours.toFixed(1)) })} · ${vt('suggested sales price {price}', { price: kr(v.advice) })}`), { size: 2.4, weight: 'bold' });
  bodies[0] += out;
  // steps: under the cutting plan when everything fits there, else on a sheet of their own
  const lines = res.model.steps.flatMap((s, i) => wrap(done(`${i + 1}. ${vt(s)}`), 150)), under = y <= LAST && lines.length * 2.9 <= 49;
  out = '';
  if (under) out += txt(16, 235, 'ASSEMBLY', { size: 3, weight: 'bold' }) + lines.map((r, i) => txt(16, 239 + i * 2.9, r, { size: 2.1 })).join('');
  else {
    const fit = 62;                                        // lines on a sheet, above the title block
    for (let i = 0; i < lines.length; i += fit) bodies.push(txt(16, 18, i ? 'ASSEMBLY (continued)' : 'ASSEMBLY', { size: 3.4, weight: 'bold' }) + lines.slice(i, i + fit).map((r, j) => txt(16, 25 + j * 4, r, { size: 2.6 })).join(''));
  }
  bodies[under ? bodies.length - 1 : 0] += out;
  return bodies.map((body, i) => frame + body + titleBlock(res, A3.titleBlock, { page: start + i, total: TOTAL, scale: '—', title: 'Cutting plan & purchasing' }, options));
}

/**
 * Returns a list of SVG strings (one per sheet). With fixed `options` (currency, date) the output is reproducible; without
 * them it takes the currency from the configurator and today's date.
 * @param {any} res @param {import('./svg.js').OutputOptions} [options]
 */
export function makeDrawings(res, options) {
  const o = outputOptions(options);
  if (!res.model.parts.length) {
    const error = res.model.messages.filter((m) => m.type === 'error').map((m) => m.text);
    let inner = casing() + txt(30, 60, 'No drawing: this configuration cannot be built.', { size: 6, weight: 'bold' });
    error.forEach((f, i) => (inner += txt(30, 75 + i * 8, done('• ' + vt(f).slice(0, 120)), { size: 3.5 })));
    return [svgPage(A3, inner)];
  }
  const b1 = pageOverview(res, 1, TOTAL, o);
  const sams = (res.model.assemblies ?? []).map((asm, i) => pageAssembly(res, asm, 2 + i, o));
  const lower = pagesComponents(res, 2 + sams.length, o);
  const saw = pagesCutPlan(res, 2 + sams.length + lower.length, o);
  const every = [b1, ...sams, ...lower, ...saw];
  return asPages(every, A3, { fillTotalIn: true });
}
