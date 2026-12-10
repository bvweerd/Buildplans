// 2D-werktekeningen (SVG, A3 liggend, maten in mm, Europese projectie).
//  Blad 1: vooraanzicht, zijaanzicht, bovenaanzicht, isometrie, titelblok
//  Blad 2+: onderdelen met maten, hoeken en boorgaten + stuklijst + bevestiging
//  Blad n: zaagplan, inkooplijst, kosten, montagestappen

import { dot, sub, add, mul, len, binnen, binnenStrikt } from '../kern/geo.js';
import { VIEWS, proj, tekenVolgorde, verborgen } from './aanzicht.js';
import { geld, huidigeValuta } from '../valuta.js';
import { isHout, alleVormen, inVolgorde } from '../kern/model.js';
import { A3, f, nl, rnd, tekst, lijn as line, rechthoek as rect, ombreek as wrap, alsBladen, svgBlad, TOTAAL, uitvoerOpties } from './svg.js';
import { t as vt, eenmaal, markeer } from '../taal.js';

/** Vertaalde tekst die hier is samengesteld of afgekapt: niet nog eens vertalen. @param {string} s */
const klaar = (s) => markeer([s])[0];

const { W, H } = A3;

const SCHALEN = [1, 2, 2.5, 5, 10, 15, 20, 25, 50];

/** Tekst op de werktekening (standaard 2,8 mm). */
const txt = (x, y, s, o = {}) => tekst(x, y, s, { size: 2.8, ...o });

function modelBBox(delen, V, extra = []) {
  let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
  for (const p of [...delen.flatMap((d) => [...d.onder, ...d.boven]), ...extra]) {
    const [a, b] = proj(p, V);
    a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b);
  }
  return { a0, a1, b0, b1, wa: a1 - a0, hb: b1 - b0 };
}

// ---------- aanzicht ----------
function aanzicht(res, V, s, ox, oy, { vulling = true, bevestiging = true, delen = alleVormen(res.model), bev = res.model.bevestiging, kettingen = true } = {}) {
  const map = (p) => { const [a, b] = proj(p, V); return [ox + a * s, oy - b * s]; };
  let out = '';
  for (const d of tekenVolgorde(delen, V)) for (const v of d.vlakken) {
    if (dot(v.n, V.d) > -1e-6) continue; // achterkant
    const pts = v.pts.map(map).map(([x, y]) => `${f(x)},${f(y)}`).join(' ');
    if (d.beslag) { out += `<polygon points='${pts}' fill='#4a4a4a' stroke='#111' stroke-width='0.2' stroke-linejoin='round'/>`; continue; }
    if (d.gat) { out += `<polygon points='${pts}' fill='#2a2622' stroke='#111' stroke-width='0.2' stroke-linejoin='round'/>`; continue; }
    const shade = vulling ? Math.round(255 - 18 * (1 - Math.abs(dot(v.n, V.d)))) : 255;
    out += `<polygon points='${pts}' fill='rgb(${shade},${shade},${Math.max(shade - 4, 0)})' stroke='#111' stroke-width='0.3' stroke-linejoin='round'/>`;
  }
  // lijmnaden: alleen waar het contactvlak als lijn (op zijn kant) te zien is
  const geheel = delen === alleVormen(res.model);
  const set = geheel ? null : new Set(delen);
  for (const n of res.model.lijmnaden ?? []) {
    if (set && !(set.has(n.a) && set.has(n.b))) continue;
    const hoeken = [];
    for (const x of [n.min[0], n.max[0]]) for (const y of [n.min[1], n.max[1]]) for (const z of [n.min[2], n.max[2]]) hoeken.push(map([x, y, z]));
    const xs = hoeken.map((p) => p[0]), ys = hoeken.map((p) => p[1]);
    const w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys);
    if (Math.min(w, h) > 0.3 || Math.max(w, h) < 1) continue;
    // verborgen? zit er (ander) hout tussen de naad en de kijker
    const mid = [0, 1, 2].map((i) => (n.min[i] + n.max[i]) / 2);
    if (verborgen(n, mid, V, delen, { start: 3, stap: 5, filter: (d) => d !== n.a && d !== n.b && isHout(d) })) continue;
    const [x1, y1, x2, y2] = w >= h ? [Math.min(...xs), (Math.min(...ys) + Math.max(...ys)) / 2, Math.max(...xs), (Math.min(...ys) + Math.max(...ys)) / 2] : [(Math.min(...xs) + Math.max(...xs)) / 2, Math.min(...ys), (Math.min(...xs) + Math.max(...xs)) / 2, Math.max(...ys)];
    out += line(x1, y1, x2, y2, 0.7, "stroke='#2e8b57' stroke-opacity='0.85'");
  }
  if (!set) for (const [p1, p2] of res.model.lijmLijnen ?? []) { const [x1, y1] = map(p1), [x2, y2] = map(p2); if (Math.hypot(x2 - x1, y2 - y1) > 0.8) out += line(x1, y1, x2, y2, 0.7, "stroke='#2e8b57' stroke-opacity='0.85'"); }
  for (const k of kettingen ? res.model.kettingen ?? [] : []) {
    const pts = k.map(map).map(([x, y]) => `${f(x)},${f(y)}`).join(' ');
    out += `<polyline points='${pts}' fill='none' stroke='#555' stroke-width='0.35' stroke-dasharray='1.2 0.6'/>`;
  }
  if (bevestiging) {
    // verborgen? kijk vanaf de kop richting kijker of er hout tussen zit
    const zichtbaar = (b) => !verborgen(b, b.pos, V, delen, { start: 2, stap: 4 });
    for (const g of geheel ? res.model.gaten ?? [] : (res.model.gaten ?? []).filter((g) => delen.some((d) => binnenStrikt(d, add(g.pos, mul(g.dir, 2)), 0.6)))) {
      if (Math.abs(dot(g.dir, V.d)) < 0.98) continue;
      const [x, y] = map(g.pos), r = Math.max(0.8, (g.d * s) / 2);
      if (g.tot) {
        // sleuf (handgat): omtrek + de twee boorpunten
        const [tx, ty] = map(g.tot), L2 = Math.hypot(tx - x, ty - y) || 1, nx = (-(ty - y) / L2) * r, ny = ((tx - x) / L2) * r;
        out += `<path d='M${f(x + nx)},${f(y + ny)} L${f(tx + nx)},${f(ty + ny)} A${f(r)},${f(r)} 0 0 0 ${f(tx - nx)},${f(ty - ny)} L${f(x - nx)},${f(y - ny)} A${f(r)},${f(r)} 0 0 0 ${f(x + nx)},${f(y + ny)} Z' fill='#fff' stroke='#1d6b3a' stroke-width='0.3'/>`;
        for (const [cx, cy] of [[x, y], [tx, ty]]) out += line(cx - r * 0.5, cy, cx + r * 0.5, cy, 0.12, "stroke='#1d6b3a'") + line(cx, cy - r * 0.5, cx, cy + r * 0.5, 0.12, "stroke='#1d6b3a'");
        continue;
      }
      out += `<circle cx='${f(x)}' cy='${f(y)}' r='${f(r)}' fill='#fff' stroke='#1d6b3a' stroke-width='0.3'/>` + line(x - r * 0.7, y, x + r * 0.7, y, 0.12, "stroke='#1d6b3a'") + line(x, y - r * 0.7, x, y + r * 0.7, 0.12, "stroke='#1d6b3a'");
    }
    for (const b of bev) {
      const c = dot(b.dir, V.d);
      if (c < 0.98 || b.type === 'snedskruv') continue; // alleen kop naar kijker; pocket holes zitten binnen
      if (!zichtbaar(b)) continue;
      const [x, y] = map(b.pos);
      if (b.soort === 'bout') {
        const r = Math.max(0.8, (b.gat * s) / 2);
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

function pijl(x, y, dx, dy) {
  const L = 2.2, B = 0.55;
  const n = Math.hypot(dx, dy) || 1; const ux = dx / n, uy = dy / n;
  const p1 = [x + ux * L - uy * B, y + uy * L + ux * B], p2 = [x + ux * L + uy * B, y + uy * L - ux * B];
  return `<polygon points='${f(x)},${f(y)} ${f(p1[0])},${f(p1[1])} ${f(p2[0])},${f(p2[1])}' fill='#111'/>`;
}

/** Maatlijn tussen papierpunten A en B. */
function maatlijn(A, B, richting, zijde, niveau, bb, waarde, tekst) {
  const first = 7, step = 7, gap = 1.2, over = 1.5;
  let out = '';
  const label = tekst ?? `${rnd(waarde)}`;
  if (richting === 'h') {
    const y = zijde === 'boven' ? bb.y0 - first - niveau * step : bb.y1 + first + niveau * step;
    const sgn = y < A[1] ? -1 : 1;
    for (const P of [A, B]) out += line(P[0], P[1] + sgn * gap, P[0], y + sgn * over, 0.18);
    const [x1, x2] = [Math.min(A[0], B[0]), Math.max(A[0], B[0])];
    if (x2 - x1 < 0.5) return '';
    out += line(x1, y, x2, y, 0.18) + pijl(x1, y, 1, 0) + pijl(x2, y, -1, 0);
    out += txt((x1 + x2) / 2, y - 0.9, label, { anchor: 'middle', size: 2.6 });
  } else {
    const x = zijde === 'links' ? bb.x0 - first - niveau * step : bb.x1 + first + niveau * step;
    const sgn = x < A[0] ? -1 : 1;
    for (const P of [A, B]) out += line(P[0] + sgn * gap, P[1], x + sgn * over, P[1], 0.18);
    const [y1, y2] = [Math.min(A[1], B[1]), Math.max(A[1], B[1])];
    if (y2 - y1 < 0.5) return '';
    out += line(x, y1, x, y2, 0.18) + pijl(x, y1, 0, 1) + pijl(x, y2, 0, -1);
    out += txt(x - 0.9, (y1 + y2) / 2, label, { anchor: 'middle', size: 2.6, rot: -90 });
  }
  return out;
}

function kader() {
  const k = A3.kader;
  return rect(0, 0, W, H, "fill='#fff' stroke='none'") + rect(k, k, W - 2 * k, H - 2 * k, "fill='none' stroke='#111' stroke-width='0.5'");
}

function titelblok(res, { x, y, w, h }, { blad, totaal, schaal, titel }, { datum }) {
  const o = res.ontwerp;
  const info = res.model.info.find((i) => i.label.startsWith('Buitenmaat'))?.waarde ?? '';
  let s = rect(x, y, w, h, "fill='#fff' stroke='#111' stroke-width='0.4'");
  s += line(x, y + 12, x + w, y + 12, 0.3) + line(x, y + 20, x + w, y + 20, 0.2) + line(x, y + 28, x + w, y + 28, 0.2);
  s += line(x + w * 0.5, y + 12, x + w * 0.5, y + h, 0.2);
  s += txt(x + 2, y + 5.2, klaar(vt(o.naam).toUpperCase()), { size: 4.2, weight: 'bold' });
  s += txt(x + 2, y + 10, klaar(`${o.sv} – ${eenmaal(titel)}`), { size: 2.6 });
  s += txt(x + w - 2, y + 5.2, vt('Blad {blad}/{totaal}', { blad, totaal }), { size: 3, anchor: 'end', weight: 'bold' });
  const kv = (cx, cy, k, v) => txt(cx + 2, cy + 3, k, { size: 1.9, fill: '#555' }) + txt(cx + 2, cy + 6.8, v, { size: 2.6 });
  s += kv(x, y + 12, 'Buitenmaat', info);
  s += kv(x + w * 0.5, y + 12, 'Schaal', schaal ?? '—');
  s += kv(x, y + 20, 'Datum', datum);
  s += kv(x + w * 0.5, y + 20, 'Maten', 'mm – Europese projectie');
  s += kv(x, y + 28, 'Hout', klaar([...new Set(res.stuklijst.map((r) => r.groep))].map((g) => vt(res.cat.naamGroep(g)).split(/[,(/]/)[0].trim()).join(', ').slice(0, 48)));
  const pt = paramTekst(res);
  s += txt(x + w * 0.5 + 2, y + 31, 'Configuratie', { size: 1.9, fill: '#555' });
  wrap(pt, 50, { ruw: true }).slice(0, 4).forEach((r, i) => (s += txt(x + w * 0.5 + 2, y + 34.6 + i * 2.8, klaar(r.trim()), { size: 2.1 })));
  return s;
}

function paramTekst(res) {
  return res.ontwerp.parameters.filter((p) => p.type === 'getal' && (!p.zichtbaar || p.zichtbaar(res.params))).map((p) => `${p.id}=${res.params[p.id]}`).join(' ');
}

function kiesSchaal(maxS) { return SCHALEN.find((d) => 1 / d <= maxS + 1e-9) ?? 100; }

// ---------- blad 1: overzicht ----------
function bladOverzicht(res, blad, totaal, opties) {
  const delen = alleVormen(res.model);
  const kp = (res.model.kettingen ?? []).flat();          // kettingen moeten ook op het blad passen
  const bv = modelBBox(delen, VIEWS.voor, kp), bz = modelBBox(delen, VIEWS.zij, kp), bt = modelBBox(delen, VIEWS.boven, kp);
  const M = A3.maatruimte;
  const { x0, x1, y0, ymid, y1, gapX } = A3.veld;
  const totW = x1 - x0 - gapX;
  let voorW = Math.max(totW * 0.5, Math.min(totW - 150, (totW * bv.wa) / (bv.wa + bz.wa)));
  const zijW = totW - voorW;
  const maxS = Math.min(
    (voorW - 2 * M) / bv.wa, (ymid - y0 - 2 * M) / bv.hb,
    (zijW - 2 * M) / bz.wa, (ymid - y0 - 2 * M) / bz.hb,
    (voorW - 2 * M) / bt.wa, (y1 - ymid - 2 * M) / bt.hb,
  );
  const d = kiesSchaal(maxS), s = 1 / d;
  // posities: vooraanzicht gecentreerd in cel; zij uitgelijnd op hoogte; boven uitgelijnd op x
  const cxV = x0 + voorW / 2, cyV = (y0 + ymid) / 2;
  const oxV = cxV - ((bv.a0 + bv.a1) / 2) * s, oyV = cyV + ((bv.b0 + bv.b1) / 2) * s;
  const cxZ = x0 + voorW + gapX + zijW / 2;
  const oxZ = cxZ - ((bz.a0 + bz.a1) / 2) * s, oyZ = oyV;
  const cyT = (ymid + y1) / 2;
  const oxT = oxV, oyT = cyT + ((bt.b0 + bt.b1) / 2) * s;
  /** @type {Record<'voor'|'zij'|'boven', [number, number]>} */
  const pos = { voor: [oxV, oyV], zij: [oxZ, oyZ], boven: [oxT, oyT] };
  const bbP = (b, [ox, oy]) => ({ x0: ox + b.a0 * s, x1: ox + b.a1 * s, y0: oy - b.b1 * s, y1: oy - b.b0 * s });
  const bbs = { voor: bbP(bv, pos.voor), zij: bbP(bz, pos.zij), boven: bbP(bt, pos.boven) };

  let out = kader();
  for (const v of ['voor', 'zij', 'boven']) {
    out += aanzicht(res, VIEWS[v], s, ...pos[v]);
    const bb = bbs[v];
    out += txt((bb.x0 + bb.x1) / 2, v === 'boven' ? bb.y1 + 20 : bb.y1 + 20, VIEWS[v].titel, { anchor: 'middle', size: 2.6, weight: 'bold' });
  }
  // maatvoering
  for (const m of res.model.maten) {
    const V = VIEWS[m.view]; const [ox, oy] = pos[m.view];
    const map = (p) => { const [a, b] = proj(p, V); return [ox + a * s, oy - b * s]; };
    const waarde = Math.abs(dot(sub(m.p2, m.p1), m.richting === 'h' ? V.r : V.u));
    out += maatlijn(map(m.p1), map(m.p2), m.richting, m.zijde, m.niveau, bbs[m.view], waarde, m.tekst);
  }
  for (const t of res.model.teksten) {
    const V = VIEWS[t.view]; const [ox, oy] = pos[t.view];
    const [a, b] = proj(t.p, V);
    out += txt(ox + a * s + t.dx, oy - b * s + t.dy, t.tekst, { size: 2.8, anchor: 'middle', weight: 'bold' });
  }
  // scheidingslijnen
  out += line(x0 + voorW + gapX / 2, 12, x0 + voorW + gapX / 2, ymid, 0.15, "stroke-dasharray='1.5 1'");
  out += line(12, ymid, x0 + voorW + gapX / 2, ymid, 0.15, "stroke-dasharray='1.5 1'");

  // isometrie + positienummers
  const isoX0 = x0 + voorW + gapX, isoX1 = x1, isoY0 = ymid + 2, isoY1 = A3.veld.isoY1;
  const bi = modelBBox(delen, VIEWS.iso, kp);
  const si = Math.min((isoX1 - isoX0 - 20) / bi.wa, (isoY1 - isoY0 - 14) / bi.hb);
  const oxI = (isoX0 + isoX1) / 2 - ((bi.a0 + bi.a1) / 2) * si, oyI = (isoY0 + isoY1) / 2 + ((bi.b0 + bi.b1) / 2) * si + 2;
  out += aanzicht(res, VIEWS.iso, si, oxI, oyI, { bevestiging: false });
  out += txt(isoX0 + 2, isoY0 + 4, 'ISOMETRIE (niet op schaal)', { size: 2.4, weight: 'bold' });
  const cI = [(isoX0 + isoX1) / 2, (isoY0 + isoY1) / 2];
  const geplaatst = [];
  for (const r of res.stuklijst) {
    const best = r.delen.reduce((a, b) => (dot(b.midden, VIEWS.iso.d) < dot(a.midden, VIEWS.iso.d) ? b : a));
    const [a, b] = proj(best.midden, VIEWS.iso);
    const px = oxI + a * si, py = oyI - b * si;
    let dx = px - cI[0], dy = py - cI[1]; const n = Math.hypot(dx, dy) || 1; dx /= n; dy /= n;
    let bx = px + dx * 14, by = py + dy * 10;
    for (let k = 0; k < 16 && geplaatst.some(([gx, gy]) => Math.hypot(gx - bx, gy - by) < 7.5); k++) { const hoek = k * 0.9; bx += Math.cos(hoek) * 4 + dx * 1.5; by += Math.sin(hoek) * 4 + dy * 1.5; }
    bx = Math.min(Math.max(bx, isoX0 + 5), isoX1 - 5); by = Math.min(Math.max(by, isoY0 + 8), isoY1 - 3);
    geplaatst.push([bx, by]);
    out += line(px, py, bx, by, 0.15) + `<circle cx='${f(px)}' cy='${f(py)}' r='0.5' fill='#111'/>`;
    out += `<circle cx='${f(bx)}' cy='${f(by)}' r='3' fill='#fff' stroke='#111' stroke-width='0.3'/>` + txt(bx, by + 1, r.pos, { size: 2.8, anchor: 'middle', weight: 'bold' });
  }
  // legenda
  out += `<circle cx='16' cy='282.5' r='1' fill='#fff' stroke='#c0392b' stroke-width='0.25'/>` + txt(18.5, 283.4, 'slotbout (boorgat)', { size: 2.2 });
  out += line(42, 281.7, 43.6, 283.3, 0.2, "stroke='#1f5fa8'") + line(42, 283.3, 43.6, 281.7, 0.2, "stroke='#1f5fa8'") + txt(45.5, 283.4, 'schroefpositie', { size: 2.2 });
  if ((res.model.gaten ?? []).length) out += `<circle cx='70' cy='282.5' r='1' fill='#fff' stroke='#1d6b3a' stroke-width='0.3'/>` + txt(72.5, 283.4, 'boorgat (oogbout, doorvoer)', { size: 2.2 });
  const nLijm = (res.model.lijmnaden ?? []).length + (res.model.lijmLijnen ?? []).length;
  if (nLijm) out += line(112, 282.5, 118, 282.5, 0.7, "stroke='#2e8b57'") + txt(120, 283.4, `lijmnaad (${nLijm}×)`, { size: 2.2 });
  out += titelblok(res, A3.titelblok, { blad, totaal, schaal: `1:${nl(d)}`, titel: 'Overzicht' }, opties);
  return out;
}

// ---------- deeltekening per samenstelling ----------
function bladSamenstelling(res, sam, blad, opties) {
  // openingen van gaten (handgat, invlieggat) in deze samenstelling tekenen mee
  const openingen = alleVormen(res.model).filter((v) => v.gatIn && sam.delen.includes(v.gatIn) && !(sam.vormen ?? []).includes(v));
  const delen = inVolgorde(res.model, [...sam.delen, ...(sam.vormen ?? []), ...openingen]), opt = { delen, bev: sam.bev, kettingen: false };
  const bv = modelBBox(delen, VIEWS.voor), bz = modelBBox(delen, VIEWS.zij), bt = modelBBox(delen, VIEWS.boven);
  const M = A3.maatruimte, { x0, x1, y0, ymid, y1, gapX } = A3.veld, totW = x1 - x0 - gapX;
  const voorW = Math.max(totW * 0.5, Math.min(totW - 150, (totW * bv.wa) / (bv.wa + bz.wa))), zijW = totW - voorW;
  const maxS = Math.min((voorW - 2 * M) / bv.wa, (ymid - y0 - 2 * M) / bv.hb, (zijW - 2 * M) / bz.wa, (ymid - y0 - 2 * M) / bz.hb, (voorW - 2 * M) / bt.wa, (y1 - ymid - 2 * M) / bt.hb);
  const dS = kiesSchaal(maxS), s = 1 / dS;
  const oxV = x0 + voorW / 2 - ((bv.a0 + bv.a1) / 2) * s, oyV = (y0 + ymid) / 2 + ((bv.b0 + bv.b1) / 2) * s;
  const oxZ = x0 + voorW + gapX + zijW / 2 - ((bz.a0 + bz.a1) / 2) * s, oyZ = oyV;
  const oxT = oxV, oyT = (ymid + y1) / 2 + ((bt.b0 + bt.b1) / 2) * s;
  /** @type {Record<'voor'|'zij'|'boven', [number, number]>} */
  const pos = { voor: [oxV, oyV], zij: [oxZ, oyZ], boven: [oxT, oyT] };
  const bbP = (b, [ox, oy]) => ({ x0: ox + b.a0 * s, x1: ox + b.a1 * s, y0: oy - b.b1 * s, y1: oy - b.b0 * s });
  const bbs = { voor: bbP(bv, pos.voor), zij: bbP(bz, pos.zij), boven: bbP(bt, pos.boven) };
  let out = kader();
  // samenstelling met beplating (vlakke deur, geïsoleerde deur): vooraanzicht zonder beplating, zodat het
  // raamwerk (stijlen, regels, ribben, slotklos) te zien is
  const beplat = delen.filter((d) => d.rol === 'beplating');
  for (const v of ['voor', 'zij', 'boven']) {
    const zonder = v === 'voor' && beplat.length;
    out += aanzicht(res, VIEWS[v], s, ...pos[v], zonder ? { ...opt, delen: delen.filter((d) => !beplat.includes(d)) } : opt);
    out += txt((bbs[v].x0 + bbs[v].x1) / 2, bbs[v].y1 + 20, zonder ? `${VIEWS[v].titel} (ZONDER BEPLATING)` : VIEWS[v].titel, { anchor: 'middle', size: 2.6, weight: 'bold' });
  }
  // hoofdmaten van de samenstelling (omhullende in 3D)
  const pts = delen.flatMap((d) => d.vlakken.flatMap((v) => v.pts));
  const mn = [0, 1, 2].map((i) => Math.min(...pts.map((p) => p[i]))), mx = [0, 1, 2].map((i) => Math.max(...pts.map((p) => p[i])));
  const maat = (view, p1, p2, r, zijde) => {
    const V = VIEWS[view], [ox, oy] = pos[view];
    const map = (p) => { const [a, b] = proj(p, V); return [ox + a * s, oy - b * s]; };
    return maatlijn(map(p1), map(p2), r, zijde, 0, bbs[view], Math.abs(dot(sub(p2, p1), r === 'h' ? V.r : V.u)));
  };
  out += maat('voor', [mn[0], mn[1], mx[2]], [mx[0], mn[1], mx[2]], 'h', 'boven');
  out += maat('voor', [mn[0], mn[1], mn[2]], [mn[0], mn[1], mx[2]], 'v', 'links');
  out += maat('zij', [mn[0], mn[1], mx[2]], [mn[0], mx[1], mx[2]], 'h', 'boven');
  out += maat('boven', [mn[0], mn[1], mx[2]], [mn[0], mx[1], mx[2]], 'v', 'links');
  out += line(x0 + voorW + gapX / 2, 12, x0 + voorW + gapX / 2, ymid, 0.15, "stroke-dasharray='1.5 1'");
  out += line(12, ymid, x0 + voorW + gapX / 2, ymid, 0.15, "stroke-dasharray='1.5 1'");
  // isometrie met positienummers
  const isoX0 = x0 + voorW + gapX, isoX1 = x1, isoY0 = ymid + 2, isoY1 = A3.veld.isoY1;
  const bi = modelBBox(delen, VIEWS.iso);
  const si = Math.min((isoX1 - isoX0 - 60) / bi.wa, (isoY1 - isoY0 - 16) / bi.hb);
  const oxI = (isoX0 + isoX1 - 40) / 2 - ((bi.a0 + bi.a1) / 2) * si, oyI = (isoY0 + isoY1) / 2 + ((bi.b0 + bi.b1) / 2) * si + 2;
  out += aanzicht(res, VIEWS.iso, si, oxI, oyI, { ...opt, bevestiging: false });
  out += txt(isoX0 + 2, isoY0 + 4, 'ISOMETRIE (niet op schaal)', { size: 2.4, weight: 'bold' });
  const set = new Set(delen);
  const rijen = res.stuklijst.map((r) => ({ r, ds: r.delen.filter((d) => set.has(d)) })).filter((x) => x.ds.length);
  const cI = [(isoX0 + isoX1 - 40) / 2, (isoY0 + isoY1) / 2], geplaatst = [];
  for (const { r, ds } of rijen) {
    const best = ds.reduce((a, b) => (dot(b.midden, VIEWS.iso.d) < dot(a.midden, VIEWS.iso.d) ? b : a));
    const [a, b] = proj(best.midden, VIEWS.iso);
    const px = oxI + a * si, py = oyI - b * si;
    let dx = px - cI[0], dy = py - cI[1]; const n = Math.hypot(dx, dy) || 1; dx /= n; dy /= n;
    let bx = px + dx * 14, by = py + dy * 10;
    for (let k = 0; k < 16 && geplaatst.some(([gx, gy]) => Math.hypot(gx - bx, gy - by) < 7.5); k++) { const h = k * 0.9; bx += Math.cos(h) * 4 + dx * 1.5; by += Math.sin(h) * 4 + dy * 1.5; }
    bx = Math.min(Math.max(bx, isoX0 + 5), isoX1 - 45); by = Math.min(Math.max(by, isoY0 + 8), isoY1 - 3);
    geplaatst.push([bx, by]);
    out += line(px, py, bx, by, 0.15) + `<circle cx='${f(px)}' cy='${f(py)}' r='0.5' fill='#111'/>`;
    out += `<circle cx='${f(bx)}' cy='${f(by)}' r='3' fill='#fff' stroke='#111' stroke-width='0.3'/>` + txt(bx, by + 1, r.pos, { size: 2.8, anchor: 'middle', weight: 'bold' });
  }
  // onderdelen van deze samenstelling
  const tx = isoX1 - 40;
  out += txt(tx, isoY0 + 4, 'ONDERDELEN', { size: 2.4, weight: 'bold' });
  out += tabel(tx, isoY0 + 6, [{ t: 'Pos', w: 7 }, { t: 'St', w: 6, r: true }, { t: 'Onderdeel', w: 27 }], rijen.map(({ r, ds }) => [r.pos, ds.length, r.naam]), { size: 2, rijH: 3.6 }).svg;
  // ijzerwaren in deze samenstelling, met positie op het onderdeel
  const bsl = [];
  for (const { r, ds } of rijen) { const l = beslagOpDeel(res, ds[0]); if (l.length) { const per = new Map(); for (const e of l) (per.get(e.label) ?? per.set(e.label, []).get(e.label)).push(rnd(e.u)); for (const [lab, us] of per) bsl.push(`${us.length}× ${lab} op pos ${r.pos}: hart op ${us.sort((a, c) => a - c).join(' / ')} mm`); } }
  bsl.slice(0, 4).forEach((t, i) => (out += txt(16, 262 - i * 3.6, t, { size: 2.2, weight: 'bold', fill: '#333' })));
  const nS = sam.bev.filter((b) => b.soort === 'schroef').length, nB = sam.bev.filter((b) => b.soort === 'bout').length;
  const nL = (res.model.lijmnaden ?? []).filter((n) => set.has(n.a) && set.has(n.b)).length;
  if (nL) out += line(16, 276.5, 22, 276.5, 0.7, "stroke='#2e8b57'") + txt(24, 277.4, `lijmnaad (${nL}×): lijm op beide vlakken, klemmen, overtollige lijm na 30 min afsteken`, { size: 2.3 });
  out += txt(16, 282, klaar(`${vt('{n}× te maken', { n: sam.aantal })}${nS ? ` · ${vt('{n} schroeven', { n: nS })}` : ''}${nB ? ` · ${vt('{n} bouten', { n: nB })}` : ''} ${vt('per stuk')}${sam.toelichting ? ' · ' + vt(sam.toelichting) : ''}`.slice(0, 140)), { size: 2.4, weight: 'bold' });
  out += titelblok(res, A3.titelblok, { blad, totaal: TOTAAL, schaal: `1:${nl(dS)}`, titel: klaar(`${vt('Deeltekening')}: ${vt(sam.naam)}${sam.aantal > 1 ? ` (${sam.aantal}×)` : ''}`) }, opties);
  return out;
}

// ---------- detail per onderdeel ----------
function gatenInDeel(res, d) {
  const gaten = [];
  for (const b of [...res.model.bevestiging, ...(res.model.gaten ?? [])]) {
    const c = dot(b.dir, d.n);
    // schuin geboorde gaten (bv. halsgaten van een wijnrek, onder 15–30°) ook: op het intreepunt
    if (Math.abs(c) < (b.soort === 'gat' ? 0.5 : 0.98) || b.type === 'snedskruv') continue;
    const q = sub(b.pos, d.oorsprong);
    const sN = dot(q, d.n), eN = sN + c * b.L;
    const lo = Math.min(sN, eN), hi = Math.max(sN, eN);
    if (Math.min(hi, d.t) - Math.max(lo, 0) < 1) continue;
    const u = dot(q, d.U), v = dot(q, d.V);
    if (!inPoly([u, v], d.profiel)) continue;
    // alleen het deel waar de kop doorheen gaat krijgt een gat (bout: allemaal)
    const kopDeel = (c > 0 && sN <= 0.5) || (c < 0 && sN >= d.t - 0.5);
    if (b.soort === 'schroef' && !kopDeel) continue;
    if (b.soort === 'gat' && Math.min(hi, d.t) - Math.max(lo, 0) < 5) continue;
    gaten.push({ u, v, b });
  }
  return gaten;
}

/** IJzerwaren waarvan het contactvlak op dit onderdeel ligt (u/v in het profiel van het deel). */
function beslagOpDeel(res, d) {
  const uit = [];
  for (const e of res.model.beslagen ?? []) {
    const p = sub(e.pos, mul(e.n, 1));
    if (!binnen(d, p, 0.8)) continue;
    const B = [e.n[1] * e.as[2] - e.n[2] * e.as[1], e.n[2] * e.as[0] - e.n[0] * e.as[2], e.n[0] * e.as[1] - e.n[1] * e.as[0]];
    const [l, w] = e.maat;
    const hoeken = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, c]) => { const q = sub(add(e.pos, add(mul(e.as, (a * l) / 2), mul(B, (c * w) / 2))), d.oorsprong); return [dot(q, d.U), dot(q, d.V)]; });
    const q = sub(e.pos, d.oorsprong);
    uit.push({ u: dot(q, d.U), v: dot(q, d.V), hoeken, label: e.label });
  }
  return uit;
}

function inPoly([x, y], poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function detail(res, r, x, y, s, breedte) {
  const d = r.delen[0];
  // gebogen lamel: vóór het buigen een rechte strook van de ontwikkelde lengte (gaten komen pas na het lamineren)
  const prof = d.gebogen ? [[0, 0], [d.lengte, 0], [d.lengte, d.w], [0, d.w]] : d.profiel;
  const Lu = Math.max(...prof.map((p) => p[0])), Wv = Math.max(...prof.map((p) => p[1]));
  const hoogte = Wv * s;
  const top = r.opmerking ? 20 : 16;
  const ox = x + 10, oy = y + top + hoogte; // v omhoog
  const map = ([u, v]) => [ox + u * s, oy - v * s];
  let out = '';
  // kop
  out += `<circle cx='${f(x + 3.5)}' cy='${f(y + 3.2)}' r='3' fill='#fff' stroke='#111' stroke-width='0.3'/>` + txt(x + 3.5, y + 4.2, r.pos, { size: 2.8, anchor: 'middle', weight: 'bold' });
  const titel = klaar(r.soort === 'plaat' ? `${vt(r.naam)} – ${vt('plaat {t} mm', { t: r.t })}` : `${vt(r.naam)} – ${r.doorsnede.replace('x', '×')}`);
  out += txt(x + 8, y + 4.2, klaar(`${titel}   ${r.aantal}×`), { size: 3, weight: 'bold' });
  if (r.opmerking) out += txt(x + 8, y + 8, r.opmerking, { size: 2.3, fill: '#444' });
  out += `<polygon points='${prof.map(map).map(([a, b]) => `${f(a)},${f(b)}`).join(' ')}' fill='#faf5ea' stroke='#111' stroke-width='0.35'/>`;
  // hartlijn
  out += line(ox - 2, oy - (Wv / 2) * s, ox + Lu * s + 2, oy - (Wv / 2) * s, 0.12, "stroke-dasharray='4 1 0.6 1'");
  const bb = { x0: ox, x1: ox + Lu * s, y0: oy - Wv * s, y1: oy };
  out += maatlijn(map([0, Wv]), map([Lu, Wv]), 'h', 'boven', 0, { ...bb, y0: bb.y0 + 2 }, Lu);
  out += maatlijn(map([Lu, 0]), map([Lu, Wv]), 'v', 'rechts', 0, { ...bb, x1: bb.x1 - 2 }, Wv);
  // hoeken
  if (Math.abs(d.hoekA) > 0.05) out += txt(ox - 1, oy + 3.5, `∠${nl(Math.abs(d.hoekA))}°`, { size: 2.5, anchor: 'end', fill: '#a00' });
  if (Math.abs(d.hoekB) > 0.05) out += txt(ox + Lu * s + 1, oy + 3.5, `∠${nl(Math.abs(d.hoekB))}°`, { size: 2.5, fill: '#a00' });
  // gaten
  const gaten = d.gebogen ? [] : gatenInDeel(res, d);
  const bouten = gaten.filter((g) => g.b.soort === 'bout');
  const schroeven = gaten.filter((g) => g.b.soort === 'schroef');
  const boorgaten = gaten.filter((g) => g.b.soort === 'gat');
  for (const g of boorgaten) {
    const [gx, gy] = map([g.u, g.v]);
    const rr = Math.max(0.7, (g.b.d * s) / 2);
    if (g.b.tot) {
      // sleuf (handgat, greepgat): de hele uitsparing, met maten
      const q = sub(g.b.tot, d.oorsprong), [tx, ty] = map([dot(q, d.U), dot(q, d.V)]);
      const L2 = Math.hypot(tx - gx, ty - gy), ex = (tx - gx) / L2, ey = (ty - gy) / L2, nx = -ey * rr, ny = ex * rr;
      out += `<path d='M${f(gx + nx)},${f(gy + ny)} L${f(tx + nx)},${f(ty + ny)} A${f(rr)},${f(rr)} 0 0 0 ${f(tx - nx)},${f(ty - ny)} L${f(gx - nx)},${f(gy - ny)} A${f(rr)},${f(rr)} 0 0 0 ${f(gx + nx)},${f(gy + ny)} Z' fill='#e9f3ec' stroke='#1d6b3a' stroke-width='0.35'/>`;
      for (const [cx, cy] of [[gx, gy], [tx, ty]]) out += line(cx - 0.6, cy, cx + 0.6, cy, 0.12, "stroke='#1d6b3a'") + line(cx, cy - 0.6, cx, cy + 0.6, 0.12, "stroke='#1d6b3a'");
      const lang = Math.round(len(sub(g.b.tot, g.b.pos)) + g.b.d);
      out += txt((gx + tx) / 2 + ny * 1.6, (gy + ty) / 2 - Math.abs(nx) * 1.6 - 1.2, `${g.b.d} × ${lang}`, { size: 2, anchor: 'middle', fill: '#1d6b3a' });
      continue;
    }
    out += `<circle cx='${f(gx)}' cy='${f(gy)}' r='${f(rr)}' fill='#fff' stroke='#1d6b3a' stroke-width='0.3'/>`;
  }
  // boorgaten die in het vlak van de tekening lopen (bv. verticaal door een regel): gestippeld (verborgen)
  for (const g of d.gebogen ? [] : res.model.gaten ?? []) {
    if (Math.abs(dot(g.dir, d.n)) > 0.02) continue;
    const q = sub(g.pos, d.oorsprong), t0 = dot(q, d.n);
    if (t0 < -1 || t0 > d.t + 1) continue;
    const u0 = dot(q, d.U), v0 = dot(q, d.V), du = dot(g.dir, d.U), dv = dot(g.dir, d.V);
    const u1 = u0 + du * g.L, v1 = v0 + dv * g.L;
    if (!inPoly([(u0 + u1) / 2, (v0 + v1) / 2], d.profiel)) continue;
    const nu = -dv * g.d / 2, nv = du * g.d / 2;
    for (const k of [1, -1]) { const [a1, b1] = map([u0 + k * nu, v0 + k * nv]), [a2, b2] = map([u1 + k * nu, v1 + k * nv]); out += line(a1, b1, a2, b2, 0.25, "stroke='#1d6b3a' stroke-dasharray='1 0.6'"); }
    const [hx, hy] = map([(u0 + u1) / 2, (v0 + v1) / 2]);
    out += txt(hx + 1.5, hy - 1, `Ø${g.d}`, { size: 2, fill: '#1d6b3a' });
    boorgaten.push({ u: u0, v: v0, b: g });
  }
  // één regel per soort gat (label + diameter)
  const soorten = new Map();
  for (const g of boorgaten) { const k = `${g.b.d}|${g.b.label}`; if (!soorten.has(k)) soorten.set(k, []); soorten.get(k).push(g); }
  [...soorten.values()].forEach((lijst, i) => {
    const g = lijst[0];
    // het label (met eigen haakjes, ':' en '+') los vertalen: in de zin geplakt knipt t() het verkeerd op
    const regel = vt('{n}× gat Ø{d} ({label}) – hart {v} mm van de onderrand', { n: lijst.length, d: g.b.d, label: vt(g.b.label), v: rnd(g.v) });
    out += txt(ox + Lu * s + 12, oy - 7 + i * 3.2, klaar(regel), { size: 2.2, fill: '#1d6b3a' });
  });
  for (const g of bouten) {
    const [gx, gy] = map([g.u, g.v]);
    const rr = Math.max(0.7, (g.b.gat * s) / 2);
    out += `<circle cx='${f(gx)}' cy='${f(gy)}' r='${f(rr)}' fill='#fff' stroke='#c0392b' stroke-width='0.25'/>`;
  }
  for (const g of schroeven) {
    const [gx, gy] = map([g.u, g.v]);
    out += line(gx - 0.6, gy - 0.6, gx + 0.6, gy + 0.6, 0.18, "stroke='#1f5fa8'") + line(gx - 0.6, gy + 0.6, gx + 0.6, gy - 0.6, 0.18, "stroke='#1f5fa8'");
  }
  // maatvoering gaten (bouten): basismaat vanaf u=0 links onder
  let niveau = 0;
  // maatvoering bouten en boorgaten: elke positie op een eigen niveau (geen overlappende maatlijnen)
  const mg = [...bouten, ...boorgaten];
  const us = [...new Set(mg.map((g) => rnd(g.u)))].sort((a, b) => a - b);
  for (const u of us) {
    const g = mg.find((q) => rnd(q.u) === u);
    out += maatlijn(map([0, 0]), map([g.u, g.v]), 'h', 'onder', niveau++, bb, g.u);
  }
  if (bouten.length) {
    const vs = [...new Set(bouten.map((g) => rnd(g.v)))];
    const g = bouten.find((q) => rnd(q.v) === vs[0]);
    out += txt(ox + Lu * s + 12, oy - 1, `gaten Ø${g.b.gat}: v=${vs.join('/')} mm`, { size: 2.2, fill: '#c0392b' });
  }
  if (schroeven.length) {
    const sp = schroeven[0].b;
    out += txt(ox + Lu * s + 12, oy - (bouten.length ? 4 : 1), `${schroeven.length}× schroef ${nl(sp.d)}×${sp.L}`, { size: 2.2, fill: '#1f5fa8' });
  }
  // ijzerwaren op dit onderdeel: positie tekenen en maten vanaf het uiteinde (u = 0)
  // (van alle gelijke exemplaren: bv. scharnieren op de ene deurstijl, het slot op de andere)
  const beslag = [];
  if (!d.gebogen) r.delen.forEach((dd) => { for (const e of beslagOpDeel(res, dd)) beslag.push({ ...e, exemplaar: dd }); });
  for (const [k, e] of beslag.entries()) {
    const pts = e.hoeken.map(map);
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    out += rect(x0, y0, Math.max(0.8, x1 - x0), Math.max(0.8, y1 - y0), "fill='#4a4a4a' stroke='#111' stroke-width='0.15'");
    if (!beslag.slice(0, k).some((q) => Math.abs(q.u - e.u) < 1)) out += maatlijn(map([0, 0]), map([e.u, e.v]), 'h', 'onder', niveau++, bb, e.u);
  }
  if (beslag.length) {
    const per = new Map();
    for (const e of beslag) (per.get(e.label) ?? per.set(e.label, []).get(e.label)).push(e);
    let yy = oy - 1 - (bouten.length ? 6 : 0) - (schroeven.length ? 3 : 0) - (boorgaten.length ? 6 : 0) - 3;
    for (const [label, l] of per) {
      const nEx = new Set(l.map((e) => e.exemplaar)).size, deel = r.delen.length > 1 && nEx < r.delen.length ? ` (op ${nEx} van de ${r.delen.length})` : r.delen.length > 1 ? ' (per stuk)' : '';
      const us = [...new Set(l.map((e) => rnd(e.u)))].sort((a, c) => a - c);
      out += txt(ox + Lu * s + 12, yy, `${l.length / Math.max(1, nEx)}× ${label}${deel}: hart op ${us.join(' / ')} mm`, { size: 2.2, fill: '#333', weight: 'bold' });
      yy -= 3;
    }
  }
  const totH = top + hoogte + 6 + niveau * 7 + (niveau ? 3 : 0);
  return { svg: out, hoogte: totH };
}

function tabel(x, y, kolommen, rijen, { size = 2.3, rijH = 4.2, kop = true } = {}) {
  let out = '';
  const totW = kolommen.reduce((s, k) => s + k.w, 0);
  if (kop) {
    out += rect(x, y, totW, rijH, "fill='#eee' stroke='#111' stroke-width='0.25'");
    let cx = x; for (const k of kolommen) { out += txt(cx + 1, y + rijH - 1.3, k.t, { size, weight: 'bold' }); cx += k.w; }
    y += rijH;
  }
  for (const r of rijen) {
    out += rect(x, y, totW, rijH, "fill='none' stroke='#999' stroke-width='0.15'");
    let cx = x;
    kolommen.forEach((k, i) => {
      const v = eenmaal(String(r[i] ?? ''));
      const max = Math.floor(k.w / (size * 0.52));
      out += txt(k.r ? cx + k.w - 1 : cx + 1, y + rijH - 1.3, klaar(v.length > max ? v.slice(0, max - 1) + '…' : v), { size, anchor: k.r ? 'end' : 'start' });
      cx += k.w;
    });
    y += rijH;
  }
  return { svg: out, y };
}

function hoekTekst(r) {
  if (r.soort === 'plaat') return '';
  const a = Math.abs(r.hoekA), b = Math.abs(r.hoekB);
  if (!a && !b) return '90°';
  return `${nl(a)}° / ${nl(b)}°`;
}

function bladenOnderdelen(res, start, opties) {
  const rijen = res.stuklijst;
  const maxL = Math.max(...rijen.map((r) => r.lengte));
  const s = 1 / kiesSchaal(Math.min(200 / maxL, 0.2));
  const tweeKol = maxL * s <= 92;
  const kolX = tweeKol ? [16, 140] : [16];
  const bladen = [];
  let out = '', ys = kolX.map(() => 16);
  const flush = () => { bladen.push(out); out = ''; ys = kolX.map(() => 16); };
  for (const r of rijen) {
    const h = detail(res, r, 0, 0, s).hoogte;
    let k = ys.indexOf(Math.min(...ys));
    if (ys[k] + h > 280 && out) { flush(); k = 0; }
    out += detail(res, r, kolX[k], ys[k], s).svg; ys[k] += h + 3;
  }
  flush();
  // stuklijst rechts op eerste blad
  const kol = [{ t: 'Pos', w: 8 }, { t: 'St', w: 7, r: true }, { t: 'Onderdeel', w: 30 }, { t: 'Doorsnede', w: 20 }, { t: 'Lengte', w: 14, r: true }, { t: 'Hoek', w: 18 }, { t: 'Hout', w: 31 }];
  const rows = rijen.map((r) => [r.pos, r.aantal, r.naam, r.soort === 'plaat' ? `${r.t}×${rnd(r.plaat.b)}` : r.doorsnede.replace('x', '×') + (r.rip ? `→${rnd(r.rip)}` : ''), rnd(r.lengte), hoekTekst(r), res.cat.naamGroep(r.groep).split(/[,(]/)[0]]);
  // stuklijst en bevestiging rechts (naast de detailtekeningen, boven het titelblok); past het niet, dan verder op het
  // volgende blad (vervolg), zo nodig op een extra blad
  const tx = 270, yMax = A3.titelblok.y - 4, rijH = 4.2, extra = [''];
  let k = 0, y = 16;
  const verder = () => { k++; y = 16; extra[k] ??= ''; };
  const stroom = (titel, kolommen, rijen) => {
    let i = 0, eerst = true;
    do {
      if (y + 2 * rijH > yMax) verder();
      const n = Math.max(1, Math.floor((yMax - y - rijH) / rijH)), deel = rijen.slice(i, i + n);
      extra[k] += txt(tx, y - 2, eerst ? titel : `${titel} (vervolg)`, { size: 3, weight: 'bold' });
      const t = tabel(tx, y, kolommen, deel);
      extra[k] += t.svg; y = t.y + 8; i += deel.length; eerst = false;
    } while (i < rijen.length);
  };
  stroom('STUKLIJST', kol, rows);
  const kb = [{ t: 'Omschrijving', w: 52 }, { t: 'Aantal', w: 12, r: true }, { t: 'Kopen', w: 22 }, { t: 'Materiaal', w: 42 }];
  stroom('BEVESTIGING', kb, res.bevestiging.map((b) => [b.naam, b.aantal, b.kopen, klaar(vt(b.mat || '').split(' (')[0])]));
  y -= 4;
  const notities = [...new Set(res.bevestiging.map((b) => b.toelichting).filter(Boolean))];
  for (const n of notities.slice(0, 8)) { if (y > yMax) verder(); extra[k] += txt(tx, y, klaar('• ' + vt(n).slice(0, 80)), { size: 2 }); y += 3.2; }
  while (bladen.length < extra.length) bladen.push('');
  // detailtekeningen beperkt tot links (breedte 250)
  const res2 = bladen.map((b, j) => kader() + b + (extra[j] ?? '') +
    titelblok(res, A3.titelblok, { blad: start + j, totaal: TOTAAL, schaal: `1:${nl(1 / s)}`, titel: 'Onderdelen' }, opties));
  return res2;
}

function bladZaagplan(res, blad, opties) {
  const kr = (sek) => geld(sek, opties.valuta);
  let out = kader();
  let y = 18;
  out += txt(16, y, 'ZAAGPLAN', { size: 3.4, weight: 'bold' }) + txt(52, y, `zaagsnede ${res.cat.zaagsnede} mm, afkortverlies ${res.cat.afkortverlies} mm per plank – getallen = positienummer · lengte`, { size: 2.2, fill: '#444' });
  y += 5;
  const sx = 230 / 5400;
  for (const sec of res.zaagplan.secties) {
    if (y > 225) break;
    out += txt(16, y + 3, klaar(`${sec.doorsnede.replace('x', '×')} – ${vt(res.cat.naamGroep(sec.groep)).split(/[,(]/)[0]}: ${sec.inkoop.map((i) => `${i.aantal}× ${nl(i.lengte / 1000)} m`).join(' + ')}  (${vt('benutting {n}%', { n: Math.round(sec.benutting * 100) })})`), { size: 2.5, weight: 'bold' });
    y += 5;
    for (const p of sec.planken) {
      if (y > 228) break;
      const x0 = 16;
      out += rect(x0, y, p.lengte * sx, 5, `fill='#eee' stroke='#111' stroke-width='0.2'${p.voorraad ? " stroke-dasharray='1 0.6'" : ''}`);
      for (const st of p.stukken) {
        const w = st.lengte * sx, xs = x0 + st.offset * sx;
        const sch = st.hoek > 0 ? st.w * Math.tan((st.hoek * Math.PI) / 180) * sx : 0;
        out += `<polygon points='${f(xs + sch)},${f(y)} ${f(xs + w)},${f(y)} ${f(xs + w - sch)},${f(y + 5)} ${f(xs)},${f(y + 5)}' fill='#f6e7c8' stroke='#111' stroke-width='0.25'/>`;
        out += txt(xs + w / 2, y + 3.5, w > 14 ? `${st.pos} · ${rnd(st.lengte)}` : `${st.pos}`, { size: 2.2, anchor: 'middle' });
      }
      out += txt(x0 + p.lengte * sx + 2, y + 3.6, `${p.voorraad ? 'eigen rest ' : ''}${nl(p.lengte / 1000)} m  (rest ${rnd(Math.max(0, p.rest))}${p.rest >= 1 ? (p.restBruikbaar ? ' bewaren' : ' afval') : ''})`, { size: 2.2, fill: p.restBruikbaar ? '#1d6b3a' : '#111' });
      y += 6.5;
    }
    y += 2;
  }
  for (const p of res.zaagplan.platen.filter((x) => !x.fout)) {
    out += txt(16, y + 3, klaar(`${p.aantal}× ${vt('plaat')} ${p.dikte}×${p.formaat.b}×${p.formaat.l}: ${p.stroken.map((st) => st.stukken.map((x) => `${x.pos}:${rnd(x.b)}×${rnd(x.l)}`).join(' + ')).join(' | ')}`.slice(0, 150)), { size: 2.3 });
    y += 4.5;
  }
  // inkooplijst + kosten rechts
  const tx = 290; let ty = 18;
  out += txt(tx, ty, 'INKOOPLIJST HOUT', { size: 3, weight: 'bold' }); ty += 2;
  const rows = [];
  for (const s of res.zaagplan.secties) for (const i of s.inkoop) rows.push([klaar(`${s.doorsnede.replace('x', '×')} ${vt(res.cat.naamGroep(s.groep)).split(/[,(]/)[0]}`.slice(0, 40)), klaar(`${i.aantal}× ${nl(i.lengte / 1000)} m${i.kort ? ' ' + vt('kort') : ''}`), kr(i.aantal * i.lengte / 1000 * i.prijsPerM)]);
  for (const p of res.zaagplan.platen.filter((x) => !x.fout)) rows.push([`Plaat ${p.dikte}×${p.formaat.b}×${p.formaat.l}`, `${p.aantal}×`, kr(p.prijs)]);
  let t = tabel(tx, ty, [{ t: 'Artikel', w: 70 }, { t: 'Aantal', w: 22 }, { t: 'Prijs*', w: 20, r: true }], rows, { size: 2.2, rijH: 3.9 });
  out += t.svg; ty = t.y + 7;
  out += txt(tx, ty, 'KOSTENRAMING*', { size: 3, weight: 'bold' }); ty += 2;
  t = tabel(tx, ty, [{ t: 'Post', w: 70 }, { t: '', w: 22 }, { t: (opties.valuta ?? huidigeValuta()).valuta === 'EUR' ? 'EUR' : 'SEK', w: 20, r: true }], [
    ['Hout en plaatmateriaal', '', kr(res.kosten.hout)],
    ['Bevestigingsmiddelen', '', kr(res.kosten.bevestiging)],
    ['Afwerking + schuurpapier', '', kr(res.kosten.afwerking)],
    ['TOTAAL', '', kr(res.kosten.totaal)],
  ], { size: 2.4 });
  out += t.svg; ty = t.y + 4;
  out += txt(tx, ty, '* prijzen Byggmax/Bauhaus 2026-11 – controleer vóór aankoop', { size: 2, fill: '#555' });
  const tb = res.zaagplan.totaal; ty += 6;
  out += txt(tx, ty, 'MATERIAALBALANS', { size: 3, weight: 'bold' }); ty += 2;
  const pc = (x) => (tb.gekochtM > 0 ? `${((x / tb.gekochtM) * 100).toFixed(1).replace(".", ",")}%` : "—");
  out += tabel(tx, ty, [{ t: '', w: 70 }, { t: 'm', w: 22, r: true }, { t: '', w: 20, r: true }], [
    ['Gekocht', nl(tb.gekochtM.toFixed(2)), "100%"],
    ['Zaagsnede + afkorten', nl(tb.zaagM.toFixed(2)), pc(tb.zaagM)],
    ['Reststukken (bewaren)', nl(tb.restBruikbaarM.toFixed(2)), pc(tb.restBruikbaarM)],
    ['Afval', nl(tb.afvalM.toFixed(2)), pc(tb.afvalM)],
  ], { size: 2.2, rijH: 3.9, kop: false }).svg;
  ty += 18;
  const v = res.verkoop;
  if (v) out += txt(tx, ty, klaar(`${vt('Werktijd ± {n} u', { n: nl(v.uren.toFixed(1)) })} · ${vt('adviesprijs verkoop {prijs}', { prijs: kr(v.advies) })}`), { size: 2.4, weight: 'bold' });
  // montage
  let my = Math.max(y + 6, 236);
  if (my > 236) my = 236;
  out += txt(16, my - 1, 'MONTAGE', { size: 3, weight: 'bold' });
  let yy = my + 3;
  res.model.stappen.forEach((s, i) => {
    const regels = wrap(klaar(`${i + 1}. ${vt(s)}`), 150);
    for (const r of regels) { if (yy < 286) out += txt(16, yy, r, { size: 2.1 }); yy += 2.9; }
  });
  out += titelblok(res, A3.titelblok, { blad, totaal: TOTAAL, schaal: '—', titel: 'Zaagplan & inkoop' }, opties);
  return out;
}

/**
 * Geeft een lijst van SVG-strings (één per blad). Met vaste `opties` (valuta, datum) is de uitvoer reproduceerbaar;
 * zonder neemt hij de valuta uit de configurator en de datum van vandaag.
 * @param {any} res @param {import('./svg.js').UitvoerOpties} [opties]
 */
export function maakTekeningen(res, opties) {
  const o = uitvoerOpties(opties);
  if (!res.model.delen.length) {
    const fout = res.model.meldingen.filter((m) => m.type === 'fout').map((m) => m.tekst);
    let inner = kader() + txt(30, 60, 'Geen tekening: deze configuratie kan niet gebouwd worden.', { size: 6, weight: 'bold' });
    fout.forEach((f, i) => (inner += txt(30, 75 + i * 8, klaar('• ' + vt(f).slice(0, 120)), { size: 3.5 })));
    return [svgBlad(A3, inner)];
  }
  const b1 = bladOverzicht(res, 1, TOTAAL, o);
  const sams = (res.model.samenstellingen ?? []).map((sam, i) => bladSamenstelling(res, sam, 2 + i, o));
  const onder = bladenOnderdelen(res, 2 + sams.length, o);
  const zaag = bladZaagplan(res, 2 + sams.length + onder.length, o);
  const alle = [b1, ...sams, ...onder, zaag];
  return alsBladen(alle, A3, { vulTotaalIn: true });
}
