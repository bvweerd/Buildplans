// Derived data for the output (pure, no DOM): value of offcuts, CSV lines, file name.
import { dec, short, t } from './markup.js';

/** Value of the usable offcuts from bought boards (not from own stock), in SEK. */
export function residualValue(res) {
  return res.cutPlan.sections.reduce((t, s) => t + s.boards
    .filter((p) => p.restUsable && !p.stock)
    .reduce((u, p) => u + (p.rest / 1000) * (p.pricePerM ?? s.pricePerM), 0), 0);
}

/** Usable offcuts as lines "45x95 820" (to enter in a next project). */
export function offcuts(res) {
  return res.cutPlan.sections.flatMap((s) => s.boards.filter((p) => p.restUsable).map((p) => `${s.section} ${Math.round(p.rest)}`));
}

/** File name with design and outside sizes: "sideboard-1200x450x800.png". */
export const fileName = (design, res, ext) =>
  `${design.id}-${res.limits.size.map((x) => Math.round(x)).join('x')}.${ext}`;

/** Rows → CSV text (semicolon, quotes, BOM for Excel). @param {any[][]} rows */
export const csvText = (rows) => '﻿' + rows.map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(';')).join('\r\n');

/** Cut list + cutting plan as CSV lines. */
export function sawRows(res, cat) {
  const r = [['Pos', 'Qty', 'Part', 'Section', 'Length (mm)', 'Angle A', 'Angle B', res.material === 'Timber' ? 'Timber' : 'Material', 'Note'].map((k) => t(k))];
  for (const s of res.partsList) r.push([s.pos, s.count, t(s.name), s.kind === 'sheet' ? t('sheet {t} mm', { t: s.t }) : s.section, s.kind === 'sheet' ? `${Math.round(s.sheet.b)}x${Math.round(s.sheet.l)}` : Math.round(s.length), dec(Math.abs(s.angleA)), dec(Math.abs(s.angleB)), short(t(cat.nameGroup(s.group))), t(s.remark)]);
  r.push([]); r.push([t('Cutting plan')]);
  for (const s of res.cutPlan.sections) s.boards.forEach((p, i) => r.push([`${s.section} ${t('board {n}', { n: i + 1 })}`, p.length, p.pieces.map((st) => `${st.pos}:${Math.round(st.length)}`).join(' | '), t('offcut {n} mm', { n: Math.round(p.rest) })]));
  return r;
}

/** Shopping list (timber, sheets, fastenings, finish) as CSV lines, prices in SEK. */
export function purchaseRows(res, cat) {
  const r = [['Category', 'Item', 'Swedish', 'Qty', 'Buy', 'Price (SEK)'].map((k) => t(k))];
  for (const s of res.cutPlan.sections) for (const i of s.purchase) r.push([t(cat.isSteel(s.group) ? 'Steel' : 'Timber'), `${s.section} ${short(t(cat.nameGroup(s.group)))} ${i.length} mm${i.short ? ` (${t('short length')})` : ''}`, cat.group(s.group)?.name_sv, i.count, `${i.count} x ${i.length}`, Math.round(i.count * i.length / 1000 * i.pricePerM)]);
  for (const p of res.cutPlan.sheets.filter((x) => !x.error && x.count)) r.push([t('Sheet'), `${p.thickness}x${p.format?.b}x${p.format?.l}`, cat.sheet(p.kind)?.name_sv, p.count, p.count, p.price]);
  for (const b of res.fastening) r.push([t('Fasteners'), `${t(b.name)} ${t(b.mat)}`, b.sv, b.count, t(b.buying), b.price]);
  for (const a of res.finish.lines) r.push([t('Finish'), t(a.name), '', a.count, t(a.buying), a.price]);
  r.push([t('Total'), '', '', '', '', res.costs.total]);
  return r;
}
