// Parts list, cutting plan (optimised for standard lengths), fastenings, finish and cost estimate.

import { area } from '../core/geo.js';
import { isSteel } from '../core/model.js';

const rnd = (x) => Math.round(x);
const r1 = (x) => Math.round(x * 10) / 10;

/** Fixed order of the material groups in the parts list: a change renumbers the positions on drawings people already printed. */
const GROUP_ORDER = ['worktop_oak', 'saunaRoom', 'birchPlywood', 'douglas', 'hardFibreboard', 'structural', 'batten', 'gluedPanel_pine', 'mdf', 'panel', 'planed', 'plywood', 'dowelRod', 'joinery', 'deckingBoards', 'deckingBoards_spruce', 'pressureTreated', 'steelBeam', 'steelTube', 'steelFlat', 'steelRod', 'steelCut'];
const groupRang = (id) => { const i = GROUP_ORDER.indexOf(id); return i < 0 ? GROUP_ORDER.length : i; };

// ---------- parts list ----------
export function makePartsList(parts) {
  const map = new Map();
  // a bent lamination consists of several straight shapes; only the first (with the developed length) counts as a piece
  for (const d of parts.filter((x) => !x.continuationFrom)) {
    const hk = [Math.abs(d.angleA), Math.abs(d.angleB)].map((h) => h.toFixed(1)).sort().join('/');
    const key = d.kind === 'sheet'
      ? `P|${d.group}|${d.t}|${rnd(d.sheet.b)}|${rnd(d.sheet.l)}|${d.name}`
      : `B|${d.group}|${d.section}|${rnd(d.length)}|${hk}|${d.name}|${d.rip ? rnd(d.rip) : ''}`;
    if (!map.has(key)) map.set(key, { key, name: d.name, kind: d.kind, group: d.group, section: d.section, t: d.t, w: d.w, length: d.length, angleA: d.angleA, angleB: d.angleB, sheet: d.sheet, rip: d.rip, ...(d.strips ? { strips: d.strips } : {}), remark: d.rip && !d.strips ? [`rip to ${rnd(d.rip)} mm wide`, d.remark].filter(Boolean).join(' · ') : d.remark, parts: [] });
    map.get(key).parts.push(d);
  }
  const list = [...map.values()].sort((a, b) =>
    (a.kind === b.kind ? 0 : a.kind === 'sheet' ? 1 : -1) ||
    groupRang(a.group) - groupRang(b.group) || b.t * b.w - a.t * a.w || b.length - a.length);
  list.forEach((r, i) => { r.pos = i + 1; r.count = r.parts.length; r.parts.forEach((d) => (d.pos = r.pos)); });
  for (const d of parts) if (d.continuationFrom) d.pos = /** @type {any} */ (d.continuationFrom).pos;
  return list;
}

// ---------- own stock ----------
/**
 * @typedef {{ size: string, length: number, group?: string }} StockBoard one board or offcut; without a group it goes for every wood
 * @typedef {{ sheet: string, thickness: number, width: number, length: number, count: number }} StockSheet
 */

/** A shorter length is a slip (metres instead of mm, or a number that is not finished yet), not a board. */
const MIN_LENGTH = 50;

/** The lines of a stock text that start with a section: [section, what stands behind it]. @param {any} text @returns {[string, string[]][]} */
const stockLines = (text) => String(text ?? '').split(/\n|;/).flatMap((line) => {
  const m = line.match(/(\d+)\s*[x×]\s*(\d+)(?:\s*[x×]\s*(\d+(?:\.\d+)?))?\s*:?\s*(.*)/i);
  return m ? [/** @type {[string, string[]]} */ ([`${m[1]}x${m[2]}${m[3] ? `x${m[3]}` : ''}`, m[4].split(/[,\s]+/).filter(Boolean)])] : [];
});

/** Stock text "45x95 1200, 800\n45x145: 2000" → [{size, length}], in whole mm */
export const parseStock = (/** @type {any} */ text) => stockLines(text).flatMap(([size, words]) => words.map((x) => Math.floor(Number(x))).filter((x) => x >= MIN_LENGTH).map((length) => ({ size, length })));

/** Lengths that are too short to be a board, as they were typed: probably metres. @param {string} text @returns {string[]} */
export const tooShort = (text) => stockLines(text).flatMap(([, words]) => words.filter((x) => Number(x) < MIN_LENGTH));

/** Boards of the plan that would be bought, taken from own boards instead: null when one of them is not there.
 * Boards that go for this wood only come first when they are as long. @param {any[]} boards @param {StockBoard[]} own @param {number} kerf */
function exactlyBought(boards, own, kerf) {
  const left = own.slice().sort((a, b) => a.length - b.length || Number(!a.group) - Number(!b.group)), out = [];
  for (const p of boards) {
    const i = left.findIndex((v) => v.length >= p.used - kerf - 1e-6);
    if (i < 0) return null;
    const [v] = left.splice(i, 1);
    out.push({ ...p, cap: v.length, length: v.length, ownGroup: v.group, stock: true, pricePerM: 0, short: undefined, too_long: false });
  }
  return out;
}

/** Whole sheets that are in the stock do not have to be bought: `own` of the sheets of a line. @param {any[]} sheets @param {StockSheet[]} stock */
function takeOwnSheets(sheets, stock) {
  const left = stock.map((s) => ({ ...s, b: Math.min(s.width, s.length), l: Math.max(s.width, s.length) })).sort((a, b) => a.b * a.l - b.b * b.l);
  for (const p of sheets) {
    if (p.error) continue;
    const from = [];
    for (const s of left) {
      if (s.sheet !== p.kind || s.thickness !== p.thickness || s.b < p.format.b || s.l < p.format.l) continue;
      const n = Math.min(s.count, p.count - from.length);
      for (let i = 0; i < n; i++) from.push({ width: s.width, length: s.length });
      s.count -= n;
    }
    if (from.length) Object.assign(p, { own: from, price: p.price * (1 - from.length / p.count), count: p.count - from.length });
  }
}

// ---------- cutting plan ----------
/**
 * Per (group, section): divides all pieces over boards.
 * - first your own boards and offcuts (stock, free), then lengths for sale; what was bought for this very plan is used that way.
 *   A board is used once: what one section takes is gone for the next, so boards of a known wood go before those of any wood
 * - kerf (3 mm) per cut, measured along the board (angled cut: /cos α)
 * - trimming loss (10 mm) at the start of every bought board
 * - pieces with parallel mitres (legs, braces) are nested: they share the angled cut (saves w·tan α per piece)
 * - first-fit-decreasing for every candidate length, then every board to the cheapest length that fits; the cheapest
 * total wins
 */
export function makeCutPlan(partsList, cat, stockList = /** @type {(StockBoard | StockSheet)[]} */ ([])) {
  let kerf = cat.sawCut, head = cat.trimLoss;   // per section: steel is cut with a thin disc
  const minRest = cat.offcutUsable;
  const rad = (g) => (g * Math.PI) / 180;
  const perSegmentPart = new Map();
  for (const r of partsList.filter((r) => r.kind !== 'sheet')) {
    const k = `${r.group}|${r.section}`;
    if (!perSegmentPart.has(k)) perSegmentPart.set(k, { group: r.group, section: r.section, w: r.w, pieces: [] });
    const par = Math.abs(r.angleA) > 0.05 && Math.abs(Math.abs(r.angleA) - Math.abs(r.angleB)) < 0.05;
    if (r.strips > 1) { (perSegmentPart.get(k).strips ??= []).push(...Array.from({ length: r.count }, () => ({ pos: r.pos, length: r.length, name: r.name, n: r.strips }))); continue; }
    for (let i = 0; i < r.count; i++) perSegmentPart.get(k).pieces.push({ pos: r.pos, length: r.length, name: r.name, corner: par ? Math.abs(r.angleA) : 0, angleA: Math.abs(r.angleA), angleB: Math.abs(r.angleB), w: r.w });
  }
  // strips (laminations) ripped from one board: per n strips of the same length one piece of board
  for (const sec of perSegmentPart.values()) {
    if (!sec.strips) continue;
    const st = sec.strips.sort((a, b) => b.length - a.length);
    for (let i = 0; i < st.length; i += st[i].n) {
      const group = st.slice(i, i + st[i].n);
      sec.pieces.push({ pos: group[0].pos, length: group[0].length, name: `${group[0].name} (${group.length} strips)`, corner: 0, angleA: 0, angleB: 0, w: sec.w, strips: group.length });
    }
    delete sec.strips;
  }
  // length needed when `s` follows the previous piece on the same board
  const needed = (previous, s) => {
    if (previous && s.corner > 0 && Math.abs(previous.corner - s.corner) < 0.05) {
      const t = Math.tan(rad(s.corner));
      return { extra: s.length - s.w * t + kerf / Math.cos(rad(s.corner)), nest: s.w * t };
    }
    return { extra: s.length + kerf / Math.cos(rad(Math.max(s.angleA, previous?.angleB ?? 0))), nest: 0 };
  };
  const place = (boards, s, allowedFresh) => {
    for (const p of boards) {
      const n = needed(p.pieces[p.pieces.length - 1], s);
      if (p.used + n.extra - kerf <= p.cap + 1e-6) {
        p.pieces.push({ ...s, offset: p.used - n.nest }); p.used += n.extra; return true;
      }
    }
    if (!allowedFresh) return false;
    const p = allowedFresh();
    const n = needed(null, s);
    p.pieces.push({ ...s, offset: p.used }); p.used += n.extra;
    boards.push(p); return true;
  };

  const stockUsed = [];
  const result = [];
  /** own boards that no section has taken yet */ const left = /** @type {StockBoard[]} */ (stockList.filter((v) => 'size' in v));
  for (const sec of perSegmentPart.values()) {
    kerf = cat.sawCutOf(sec.group); head = cat.trimLossOf(sec.group);
    const pieces = sec.pieces.slice().sort((a, b) => b.length - a.length);
    const options = cat.lengthOptions(sec.group, sec.section);
    const maxL = options[options.length - 1].length;
    const buy = (/** @type {any[]} */ rest) => {
      if (!rest.length) return { boards: [], costs: 0, total: 0 };
      let best = null;
      for (const cap of [...new Set(options.map((o) => o.length))]) {
        if (rest[0].length + head > cap && cap !== maxL) continue;
        const boards = [];
        for (const s of rest) place(boards, s, () => ({ cap, used: head, pieces: [] }));
        let costs = 0, total = 0;
        for (const p of boards) {
          const need = p.used - kerf;
          const o = options.filter((x) => x.length >= need - 1e-6).sort((a, b) => a.length * a.pricePerM - b.length * b.pricePerM)[0];
          const choice = o ?? options[options.length - 1];
          Object.assign(p, { length: choice.length, pricePerM: choice.pricePerM, short: choice.short, too_long: !o });
          costs += (choice.length / 1000) * choice.pricePerM; total += choice.length;
        }
        if (!best || costs < best.costs - 0.01 || (Math.abs(costs - best.costs) < 0.01 && boards.length < best.boards.length)) best = { boards, costs, total };
      }
      return best;
    };
    // 1. own stock
    const own = left.filter((v) => v.size === sec.section && (!v.group || v.group === sec.group));
    const vr = own.map((v) => ({ cap: v.length, length: v.length, used: 0, pieces: [], stock: true, pricePerM: 0, ...(v.group ? { ownGroup: v.group } : {}) }))
      .sort((a, b) => Number(!a.ownGroup) - Number(!b.ownGroup) || a.cap - b.cap);
    const rest = [];
    for (const s of pieces) if (!place(vr, s, null)) rest.push(s);
    let vrUsed = vr.filter((p) => p.pieces.length);
    // 2. buy
    let best = buy(rest);
    if (own.length && rest.length) {
      const exact = exactlyBought(buy(pieces).boards, own, kerf);
      if (exact) { vrUsed = exact; best = buy([]); }
    }
    const every = [...vrUsed, ...best.boards];
    for (const p of every) {
      p.rest = Math.max(0, p.length - p.used);
      p.restUsable = p.rest >= minRest;
      if (!p.stock) continue;
      stockUsed.push({ size: sec.section, length: p.length });
      left.splice(left.findIndex((v) => v.size === sec.section && v.length === p.length && v.group === p.ownGroup), 1);
    }
    const purchase = new Map();
    for (const p of best.boards) {
      const k = `${p.length}|${p.short ? 1 : 0}`;
      if (!purchase.has(k)) purchase.set(k, { length: p.length, short: p.short, pricePerM: p.pricePerM, count: 0 });
      purchase.get(k).count++;
    }
    const net = pieces.reduce((t, x) => t + x.length, 0);
    const bought = best.total;
    const restB = best.boards.filter((p) => p.restUsable).reduce((t, p) => t + p.rest, 0);
    const restWaste = best.boards.filter((p) => !p.restUsable).reduce((t, p) => t + p.rest, 0);
    const netBought = best.boards.reduce((t, p) => t + p.pieces.reduce((u, x) => u + x.length, 0), 0);
    const nested = best.boards.reduce((t, p) => t + p.pieces.reduce((u, x, i) => u + (i && x.corner > 0 && Math.abs(p.pieces[i - 1].corner - x.corner) < 0.05 ? x.w * Math.tan(rad(x.corner)) : 0), 0), 0);
    const sawKerf = Math.max(0, bought - netBought + nested - restB - restWaste);
    result.push({
      ...sec, pricePerM: cat.pricePerM(sec.group, sec.section), boards: every.sort((a, b) => (a.stock ? 1 : 0) - (b.stock ? 1 : 0) || b.length - a.length),
      purchase: [...purchase.values()].sort((a, b) => b.length - a.length),
      totalM: bought / 1000, neededM: net / 1000, price: Math.round(best.costs),
      loss: { saw: sawKerf, restUsable: restB, waste: restWaste, nested, outStock: net - netBought },
      utilisation: bought ? netBought / bought : 1,
    });
  }
  // sheets: per piece the narrowest board width that fits (limfog) or strips from a sheet (plywood); then divide the lengths
  // over the boards or strips (FFD)
  const sheets = makeSheetPlan(partsList, cat);
  takeOwnSheets(sheets, /** @type {StockSheet[]} */ (stockList.filter((v) => 'sheet' in v)));
  const sum = (f) => result.reduce((t, x) => t + f(x), 0);
  const total = {
    boughtM: sum((x) => x.totalM), neededM: sum((x) => x.neededM),
    sawM: sum((x) => x.loss.saw) / 1000, restUsableM: sum((x) => x.loss.restUsable) / 1000,
    wasteM: sum((x) => x.loss.waste) / 1000, nestedM: sum((x) => x.loss.nested) / 1000,
    outStockM: sum((x) => x.loss.outStock) / 1000,
  };
  return { sections: result, sheets, total, stockUsed };
}

// ---------- sheet plan ----------
/** Nuts of the carriage bolts: names on the shopping list. @type {Record<string, string>} */
export const NUTS = { nutHex: 'Nut', nutLock: 'Lock nut', nutWing: 'Wing nut' };

/** Puts piece s in the offcut at the end of strip x, side by side with others of at most the same length. */
function inOffcut(x, s, fl, kerf) {
  const c = x.column ?? { offset: x.used, l: s.l, b: 0 };
  if (c.offset + s.l > fl + 1e-6 || s.l > c.l + 1e-6 || c.b + s.b > x.b + 1e-6) return false;
  x.pieces.push({ ...s, offset: c.offset, offsetB: c.b });
  if (!x.column) x.used += s.l + kerf;
  x.column = { ...c, b: c.b + s.b + kerf };
  return true;
}

function makeSheetPlan(partsList, cat) {
  const kerf = cat.sawCut;
  const groups = new Map();
  for (const r of partsList.filter((r) => r.kind === 'sheet')) {
    const k = `${r.sheet.kind}|${r.sheet.thickness}`;
    if (!groups.has(k)) groups.set(k, { kind: r.sheet.kind, thickness: r.sheet.thickness, pieces: [] });
    for (let i = 0; i < r.count; i++) groups.get(k).pieces.push({ pos: r.pos, name: r.name, b: Math.min(r.sheet.b, r.sheet.l), l: Math.max(r.sheet.b, r.sheet.l) });
  }
  const out = [];
  for (const g of groups.values()) {
    // formats [width, length]
    const formats = cat.sheetFormats(g.kind, g.thickness);
    const stack = cat.sheet(g.kind)?.offcuts;    // dear sheet: narrow pieces also side by side in the offcut behind a wide one
    const stripsModel = cat.sheetIsStrips(g.kind); // plywood: strips side by side from one sheet
    if (stripsModel) {
      // plywood: make strips per format (per width, lengths FFD), then divide strips of different widths side by side over the
      // sheets (FFD)
      let best = null;
      for (const [fb, fl] of formats) {
        const pieces = g.pieces.slice().sort((a, b) => b.b - a.b || b.l - a.l);
        if (pieces.some((s) => s.b > fb || s.l > fl)) continue;
        const perB = new Map();
        for (const s of pieces) { if (!perB.has(s.b)) perB.set(s.b, []); perB.get(s.b).push(s); }
        const strips = [];
        for (const [sb, list] of perB) {
          const own = [];
          for (const s of list) {
            if (stack && strips.some((x) => inOffcut(x, s, fl, kerf))) continue;
            let st = own.find((x) => x.used + s.l <= fl + 1e-6);
            if (!st) { st = { b: sb, used: 0, pieces: [] }; own.push(st); }
            st.pieces.push({ ...s, offset: st.used }); st.used += s.l + kerf;
          }
          strips.push(...own);
        }
        strips.sort((a, b) => b.b - a.b);
        const sheets = [];
        for (const st of strips) {
          let pl = sheets.find((x) => x.used + st.b <= fb + 1e-6);
          if (!pl) { pl = { used: 0, strips: [] }; sheets.push(pl); }
          pl.strips.push({ ...st, offsetB: pl.used }); pl.used += st.b + kerf;
        }
        const price = sheets.length * cat.sheetPrice(g.kind, g.thickness, fb, fl);
        if (!best || price < best.price) best = { b: fb, l: fl, count: sheets.length, price, sheets, strips };
      }
      if (!best) { for (const s of g.pieces) out.push({ kind: g.kind, thickness: g.thickness, error: true, pieces: [s], count: 0, price: 0, plates: [] }); continue; }
      const rest = (best.count * best.b * best.l - g.pieces.reduce((t, s) => t + s.b * s.l, 0)) / 1e6;
      out.push({
        kind: g.kind, thickness: g.thickness, format: { b: best.b, l: best.l }, count: best.count, price: best.price,
        stripWidth: Math.max(...best.strips.map((x) => x.b)), perSheet: Math.max(...best.sheets.map((x) => x.strips.length)),
        strips: best.strips, sheetsLayout: best.sheets, restM2: rest, positions: [...new Set(g.pieces.map((s) => s.pos))], pieces: g.pieces,
      });
      continue;
    }
    // limfog (fixed widths): per piece the narrowest width that fits, lengths FFD
    const perB = new Map();
    for (const s of g.pieces.sort((a, b) => b.l - a.l)) {
      const candidate = formats.filter(([fb, fl]) => fb >= s.b && fl >= s.l);
      if (!candidate.length) { out.push({ kind: g.kind, thickness: g.thickness, error: true, pieces: [s], count: 0, price: 0, plates: [] }); continue; }
      const sb = Math.min(...candidate.map(([fb]) => fb));
      if (!perB.has(sb)) perB.set(sb, []);
      perB.get(sb).push(s);
    }
    for (const [sb, pieces] of perB) {
      const lengths = formats.filter(([fb]) => fb === sb).map(([, fl]) => fl).sort((a, c) => a - c);
      const maxL = lengths[lengths.length - 1];
      if (pieces.some((s) => s.l > maxL)) continue;
      // FFD in panels of the largest length, then every panel to the cheapest length that fits
      const strips = [];
      for (const s of pieces) {
        let st = strips.find((x) => x.used + s.l <= maxL + 1e-6);
        if (!st) { st = { b: sb, used: 0, pieces: [] }; strips.push(st); }
        st.pieces.push({ ...s, offset: st.used }); st.used += s.l + kerf;
      }
      const perL = new Map();
      for (const st of strips) {
        const needed = st.used - kerf;
        const fl = lengths.filter((l) => l >= needed - 1e-6).sort((a, c) => cat.sheetPrice(g.kind, g.thickness, sb, a) - cat.sheetPrice(g.kind, g.thickness, sb, c))[0];
        if (!perL.has(fl)) perL.set(fl, []);
        perL.get(fl).push(st);
      }
      for (const [fl, list] of perL) {
        const piecesL = list.flatMap((x) => x.pieces);
        const rest = (list.length * sb * fl - piecesL.reduce((t, s) => t + s.b * s.l, 0)) / 1e6;
        out.push({ kind: g.kind, thickness: g.thickness, format: { b: sb, l: fl }, count: list.length, price: list.length * cat.sheetPrice(g.kind, g.thickness, sb, fl), stripWidth: sb, perSheet: 1, strips: list, restM2: rest, positions: [...new Set(piecesL.map((x) => x.pos))], pieces: piecesL });
      }
    }
  }
  return out;
}

// ---------- fastening ----------
function packaging(count, options) {
  if (!options?.length) return { text: `${count} pcs`, pcs: count };
  const o = [...options].sort((a, b) => a - b);
  const p = o.find((x) => x >= count);
  if (p) return { text: `1 × fp ${p}`, pcs: p };
  const g = o[o.length - 1];
  const n = Math.ceil(count / g);
  return { text: `${n} × fp ${g}`, pcs: n * g };
}

export function makeFasteningList(fix, cat, { glueLine = 0, glueName = undefined, outside = true, other = [] } = {}) {
  const map = new Map();
  const matName = (m) => cat.fix.materials[m]?.name ?? m;
  for (const f of fix) {
    const key = f.kind === 'bolt' ? `bolt|${f.d}|${f.L}|${f.mat}` : `screw|${f.type}|${f.L}|${f.mat}`;
    if (!map.has(key)) map.set(key, { ...f, count: 0, labels: new Set(), nutCount: /** @type {Record<string, number>} */ ({}) });
    const e = map.get(key); e.count++; if (f.label) e.labels.add(f.label);
    if (f.kind === 'bolt' && f.nut !== false) { const id = f.nut ?? 'nutHex'; e.nutCount[id] = (e.nutCount[id] ?? 0) + (f.nuts ?? 1); }
  }
  const lines = [];
  for (const e of map.values()) {
    if (e.kind === 'bolt') {
      const price = cat.boltPrice(e.d, e.L, e.mat);
      lines.push({ name: `Carriage bolt M${e.d}×${e.L}`, sv: 'Slottbult', mat: matName(e.mat), count: e.count, buying: `${e.count} pcs`, priceSt: price, price: r1(price * e.count), explanation: `drill hole Ø${e.hole} mm – ${[...e.labels].join(', ')}` });
      const b = cat.fix.bolts;
      lines.push({ name: `Washer M${e.d} (large)`, sv: 'Bricka', mat: matName(e.mat), count: e.count, buying: `${e.count} pcs`, priceSt: b.washer.price_st[e.mat], price: r1(b.washer.price_st[e.mat] * e.count), explanation: 'under the nut' });
      for (const [id, n] of Object.entries(e.nutCount)) lines.push({ name: `${NUTS[id]} M${e.d}`, sv: b[id].name_sv, mat: matName(e.mat), count: n, buying: `${n} pcs`, priceSt: b[id].price_st[e.mat], price: r1(b[id].price_st[e.mat] * n), explanation: '' });
    } else {
      const s = cat.fix.screws[e.type];
      const spare = Math.ceil(e.count * 1.1);
      const v = packaging(spare, s.packs);
      const priceSt = cat.screwPrice(e.type, e.L, e.mat);
      const name = cat.fix.materials[e.mat]?.outside ? s.name.replace(' (indoors)', '') : s.name;   // stainless or hot-dip galvanised: for outside too
      lines.push({ name: `${name} ${String(s.diameter)}×${e.L}`, sv: s.name_sv, mat: matName(e.mat), count: e.count, buying: v.text, priceSt, price: r1(priceSt * v.pcs), explanation: `${s.predrill_mm ? `pre-drill Ø${String(s.predrill_mm)} in end grain – ` : ''}${[...e.labels].join(', ')}` });
    }
  }
  for (const o of other) {
    const v = packaging(o.count, o.packs);
    lines.push({ name: o.name, sv: o.sv ?? '', mat: '', count: o.count, buying: v.text, priceSt: o.priceSt, price: r1(o.priceSt * v.pcs), explanation: o.explanation ?? '' });
  }
  if (glueLine > 0) {
    const l = cat.fix.other[glueName ?? (outside ? 'glueLine_outside' : 'glueLine_inside')];
    const ml = glueLine * l.ml_per_connection;
    // a small bottle when that is enough
    const small = l.small && ml <= l.small.content_ml, pack = small ? l.small : l, n = Math.max(1, Math.ceil(ml / pack.content_ml));
    lines.push({ name: l.name, sv: '', mat: '', count: `${Math.round(ml)} ml`, buying: `${n} × ${pack.content_ml} ml`, priceSt: pack.price, price: r1(n * pack.price), explanation: `± ${Math.round(ml)} ml` });
  }
  return lines;
}

// ---------- finish ----------
/** Sanding discs: the cheapest combination of packs that covers the surface, at least one pack. */
function sandingDiscs(sp, m2) {
  const need = Math.max(1, Math.ceil(m2 * sp.discs_per_m2 - 1e-9)), [large, small] = [...sp.packs].sort((x, y) => y.discs - x.discs);
  let best = null;
  for (let nL = 0; nL <= Math.ceil(need / large.discs); nL++) {
    const nS = Math.max(0, Math.ceil((need - nL * large.discs) / small.discs)), price = nL * large.price + nS * small.price;
    if (!best || price < best.price) best = { price, buying: [[nL, large], [nS, small]].filter(([n]) => n).map(([n, p]) => `${n} × ${p.discs} discs`).join(' + ') };
  }
  return { name: sp.name, count: `${r1(m2)} m²`, buying: best.buying, price: Math.round(best.price * 100) / 100, explanation: 'round the edges, remove splinters' };
}

/** @param {any[]} parts @param {any} cat @param {string} finishId for the timber @param {string} [steelId] for the steel */
export function makeFinish(parts, cat, finishId, steelId) {
  // d.finishing === false: do not paint (framing); d.applyFinishFactor: share of the surface (e.g. only the outside)
  parts = parts.filter((d) => d.finishing !== false);
  const steel = parts.filter(isSteel);
  parts = parts.filter((d) => !isSteel(d));
  const surface = (list) => list.reduce((s, d) => s + area(d) * (d.applyFinishFactor ?? 1), 0) / 1e6;
  const m2 = surface(parts), lines = [];
  const coat = (a, m2) => {
    const liter = (m2 * a.layers) / a.coverage_m2_per_l * 1.1;
    const vp = a.packs ?? [];
    // cheapest combination (small knapsack, accurate to 0.05 l)
    const step = 0.05, N = Math.ceil(liter / step);
    const best = new Array(N + 1).fill(Infinity), choice = new Array(N + 1).fill(null);
    best[0] = 0;
    for (let i = 1; i <= N; i++) for (const v of vp) {
      const j = Math.max(0, i - Math.round(v.l / step));
      if (best[j] + v.price < best[i]) { best[i] = best[j] + v.price; choice[i] = { v, j }; }
    }
    const tallyList = new Map();
    for (let i = N; i > 0 && choice[i]; i = choice[i].j) tallyList.set(choice[i].v.l, (tallyList.get(choice[i].v.l) ?? 0) + 1);
    lines.push({ name: a.name, count: `${r1(liter)} l`, buying: [...tallyList].map(([l, n]) => `${n} × ${String(l)} l`).join(' + '), price: Math.round(best[N]), explanation: `${r1(m2)} m² × ${a.layers} coats, ${a.coverage_m2_per_l} m²/l${a.remark ? ' – ' + a.remark : ''}` });
  };
  if (finishId !== 'none' && Object.hasOwn(cat.fin.finishes, finishId)) coat(cat.fin.finishes[finishId], m2);
  if (parts.length || !steel.length) lines.push(sandingDiscs(cat.fin.sandpaper, m2));
  for (const a of (steel.length && cat.fin.steel?.[steelId]) || []) coat(a, surface(steel));
  return { m2, lines };
}

export function makeCosts({ cutPlan, fastening, finish }) {
  const wood = cutPlan.sections.reduce((s, x) => s + x.price, 0) + cutPlan.sheets.reduce((s, x) => s + x.price, 0);
  const fix = fastening.reduce((s, x) => s + x.price, 0);
  const fin = finish.lines.reduce((s, x) => s + x.price, 0);
  return { wood: Math.round(wood), fastening: Math.round(fix), finish: Math.round(fin), total: Math.round(wood + fix + fin) };
}
