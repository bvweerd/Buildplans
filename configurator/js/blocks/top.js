// Gedeeld onderdeel: tafelblad / zitting als plaat, losse planken of zelf
// verlijmde planken. Bruikbaar in elk ontwerp.
import { parseSize } from '../core/catalogue.js';

const r0 = (x) => Math.round(x);

/**
 * Parameters voor het blad. `binnen` bepaalt welke opties zinvol zijn.
 * Gebruik in ontwerp.parameters: ...bladParameters({...})
 */
export function topParameters({ inside = true, defaultValueType = 'glued', sectionList = undefined, defaultValueSection = undefined, direction = true, group = 'Leaf' }) {
  const types = inside
    ? [{ value: 'glued', label: 'Self-glued boards' }, { value: 'boards', label: 'Loose boards (with gap)' }, { value: 'sheet', label: 'Sheet material (glued laminated panel / plywood)' }]
    : [{ value: 'boards', label: 'Loose boards (with gap)' }, { value: 'glued', label: 'Self-glued boards (exterior glue)' }];
  const ps = [
    { id: 'topType', label: 'Top type', group, type: 'choice', defaultValue: defaultValueType, options: types },
    { id: 'topSheet', label: 'Sheet', group, type: 'choice', defaultValue: 'gluedPanel18', isVisible: (p) => p.topType === 'sheet', options: [
      { value: 'gluedPanel18', label: 'Pine glued panel 18 mm' }, { value: 'gluedPanel28', label: 'Pine glued panel 28 mm' }, { value: 'plywood15', label: 'Plywood 15 mm (finish the edges)' }] },
    { id: 'topSection', label: 'Boards', group, type: 'choice', defaultValue: defaultValueSection, isVisible: (p) => p.topType !== 'sheet',
      options: sectionList.map(([m, l]) => ({ value: m, label: `${m.replace('x', ' × ')} ${l}` })) },
    { id: 'topGap', label: 'Gap between boards', group, type: 'number', unit: 'mm', min: inside ? 0 : 3, max: 10, step: 1, defaultValue: inside ? 2 : 6, isVisible: (p) => p.topType === 'boards', hint: inside ? '' : 'outdoors ≥ 5 mm so water drains away' },
    { id: 'topRipping', label: 'Rip the edges straight (3 mm/side)', group, type: 'tick', defaultValue: true, isVisible: (p) => p.topType === 'glued', hint: 'needed with structural timber (rounded edges) for tight glue lines' },
    { id: 'topDowels', label: 'Dowels for alignment', group, type: 'tick', defaultValue: false, isVisible: (p) => p.topType === 'glued', hint: 'wood dowel Ø8 every 25 cm per joint' },
  ];
  if (direction) ps.splice(3, 0, { id: 'topDirection', label: 'Board direction', group, type: 'choice', defaultValue: 'width', isVisible: (p) => p.topType !== 'sheet', options: [
    { value: 'width', label: 'Across (across the width)' }, { value: 'length', label: 'Lengthwise' }] });
  return ps;
}

const SHEETS = {
  gluedPanel18: { kind: 'gluedPanel_pine', thickness: 18 },
  gluedPanel28: { kind: 'gluedPanel_pine', thickness: 28 },
  plywood15: { kind: 'plywood', thickness: 15 },
};

/** Dikte van het blad vóór het bouwen (nodig om de rest te positioneren). */
export function topThickness(p) {
  return p.topType === 'sheet' ? SHEETS[p.topSheet].thickness : parseSize(p.topSection).t;
}

/**
 * Bouw het blad.
 *  x0..x1, y0..y1 : gewenste buitenmaat; z = onderkant blad
 *  aantal         : vast aantal planken (dan volgt de breedte daaruit)
 *  richting       : 'lengte' (planken langs X) of 'breedte' (planken langs Y)
 * Geeft terug: {t, x0, x1, y0, y1, planken:[{a0,a1}] (positie dwars op de planken), richting, type}
 */
export function buildTop(b, p, { x0, x1, y0, y1, z, count = undefined, direction = undefined, name = 'Top board', outside = false, overhang = 0 }) {
  const type = p.topType;
  direction = direction ?? p.topDirection ?? 'width';
  if (type === 'sheet') {
    const pl = SHEETS[p.topSheet];
    b.sheet({ name: name.replace('board', '').trim() || 'Leaf', kind: pl.kind, thickness: pl.thickness, min: [x0, y0, z], max: [x1, y1, z + pl.thickness], visible: 'upper' });
    if (p.topSheet === 'plywood15') b.message('info', 'Plywood: finish visible edges with a moulding (e.g. 15×27 planed) or round them over and varnish well.');
    return { t: pl.thickness, x0, x1, y0, y1, boards: [], direction, type, wStrength: undefined };
  }
  const { t, w } = parseSize(p.topSection);
  const glued = type === 'glued';
  const rip = glued && p.topRipping ? 3 : 0;
  const wEff = w - 2 * rip;
  let gap = glued ? 0 : p.topGap ?? 2;
  // as dwars op de planken: 'a'; as langs de planken: 'l'
  const alongX = direction === 'length';
  let [a0, a1] = alongX ? [y0, y1] : [x0, x1];
  const [l0, l1] = alongX ? [x0, x1] : [y0, y1];
  let S = a1 - a0;
  const widths = [];
  if (count) {
    for (let i = 0; i < count; i++) widths.push(wEff);
  } else if (!glued) {
    // losse planken: het vlak precies vullen (nooit afronden). Bij voorkeur de twee buitenste planken
    // gelijk rippen; valt een buitenplank dan te weinig op het onderstel (overstek), dan blijven de
    // buitenste planken vol en komt de gerepte plank in het midden.
    const n = Math.max(1, Math.ceil((S + gap) / (w + gap) - 1e-6));
    const outside2 = n >= 2 ? (S - (n - 1) * gap - (n - 2) * w) / 2 : S;
    const rest = S - (n - 1) * (w + gap);
    // komt één plank minder net een paar mm tekort: die mm over de spleten verdelen (max. 3 mm per spleet)
    // in plaats van een extra smalle strook – zoals een timmerman dat doet
    const m = n - 1, shortfall = S - m * w - (m - 1) * gap;
    if (m >= 2 && shortfall > 0 && shortfall <= 3 * (m - 1)) { gap += shortfall / (m - 1); for (let i = 0; i < m; i++) widths.push(w); }
    else if (n === 1) widths.push(S);
    else if (rest >= w - 0.5) for (let i = 0; i < n; i++) widths.push(w);
    else if (outside2 >= Math.max(0.5 * w, overhang + 30)) { for (let i = 0; i < n; i++) widths.push(i === 0 || i === n - 1 ? outside2 : w); }
    else {
      const mid = Math.floor((n - 1) / 2);
      for (let i = 0; i < n; i++) widths.push(w);
      if (rest >= 0.5 * w) widths[mid] = rest;
      else if (n >= 3) { widths[mid] = (w + rest) / 2; widths[mid + 1] = (w + rest) / 2; }   // n planken: niets weglaten
      else widths.splice(0, 2, S / 2 - gap / 2, S / 2 - gap / 2);
    }
  } else {
    // verlijmd: exacte maat; buitenste planken op breedte rippen
    const n = Math.max(1, Math.ceil(S / wEff - 1e-6));
    const rest = S - (n - 2) * wEff;
    if (n === 1) widths.push(S);
    else if (rest / 2 >= 0.5 * wEff) { for (let i = 0; i < n; i++) widths.push(i === 0 || i === n - 1 ? rest / 2 : wEff); }
    else { // te smalle buitenplanken: één plank minder, alle planken iets smaller is niet mogelijk → laatste plank ripppen
      for (let i = 0; i < n - 1; i++) widths.push(wEff);
      widths.push(S - (n - 1) * wEff);
    }
  }
  const S2 = widths.reduce((s, x) => s + x, 0) + (widths.length - 1) * gap;
  if (Math.abs(S2 - S) > 1) {
    b.message('info', `${alongX ? 'Width' : 'Length'} top rounded to ${widths.length} boards: ${r0(S2)} mm (set ${r0(S)} mm).`);
    const m = (a0 + a1) / 2; a0 = m - S2 / 2; a1 = m + S2 / 2; S = S2;
  }
  const boards = [];
  let a = a0;
  if (glued && widths.length > 1) b.begin(`Glued ${name.toLowerCase().includes('seat') ? 'seat surface' : 'sheet'}`, `${widths.length} boards, ${widths.length - 1} glue lines; then sand flat and cut to size`);
  for (const bw of widths) {
    const lo = [0, 0, z], hi = [0, 0, z + t];
    if (alongX) { lo[0] = l0; hi[0] = l1; lo[1] = a; hi[1] = a + bw; } else { lo[1] = l0; hi[1] = l1; lo[0] = a; hi[0] = a + bw; }
    const ripB = Math.abs(bw - w) > 0.01 ? bw : undefined;
    const cuts = ripB ? (Math.abs(bw - wEff) < 0.5 ? 2 : (rip ? 2 : 1)) : 0;
    const dl = b.block({ name, section: p.topSection, min: lo, max: hi, rip: ripB, ripCuts: cuts, visible: 'upper' });
    if (glued && widths.length > 1) dl.glued = true;   // één paneel: 2-schroevenregel per plank geldt niet
    boards.push({ a0: a, a1: a + bw });
    a += bw + gap;
  }
  if (glued && widths.length > 1) b.end();
  const L = l1 - l0;
  if (glued && widths.length > 1) {
    const seams = widths.length - 1;
    // lijm ± 200 g/m² lijmvlak, in eenheden van 5 ml
    b.glue(Math.ceil((seams * t * L * 1e-6 * 200) / 5));
    const clamps = Math.max(2, Math.ceil(L / 300) + 1);
    b.infoLine('Gluing', `${seams} joints · ${clamps} clamps ≥ ${r0(S + 100)} mm`);
    b.extraTime.push({ label: `Glue the top (${seams} joints) + sand flat`, min: 15 + seams * 6 + (S * L * 1e-6) * 25 });
    if (p.topDowels) {
      const n = seams * Math.max(2, Math.ceil(L / 250));
      b.article('woodDowel', n, 'Ø8, every 25 cm per joint – dowel jig or marking pins', { packed: true });
      b.extraTime.push({ label: `${n} drill dowel holes`, min: n * 1.5 });
    }
    if (!p.topRipping && /structural|[tT]reated/.test(b.cat.searchSection(p.topSection, b.groups)?.group ?? '')) b.message('warning', 'Structural timber has rounded edges: without ripping you get visible grooves in the glue lines.');
    if (outside) b.message('warning', 'Glued top outdoors: use D4 or PU glue, and expect small cracks due to shrinking and swelling. Loose boards with a gap are more durable.');
    else if (S > 400) b.message('info', `A solid glued top moves ± ${r0(S * 0.01)} mm in width per season: fix it with some play (oval holes in the top blocks).`);
    b.step(`Glue up the top: ${rip ? 'rip the edges straight (3 mm per side), ' : ''}lay the boards with alternating growth rings, ${p.topDowels ? 'drill dowel holes, ' : ''}glue the seams and place ${Math.max(2, Math.ceil(L / 300) + 1)} clamps alternately above/below. Scrape off the glue after 30 min, sand flat after 24 hours (K80 → K120).`);
  }
  // sterkte: last op één plank (los) of op een strook van 300 mm (verlijmd/plaat)
  const topOut = alongX ? { x0: l0, x1: l1, y0: a0, y1: a1 } : { x0: a0, x1: a1, y0: l0, y1: l1 };
  return { t, ...topOut, boards, direction, type, wStrength: glued ? Math.min(300, S) : w };
}

/**
 * Geeft een punt [x, y] terug dat zeker op een plank ligt (niet in een spleet).
 */
export function atTop(top, x, y, margin = 15) {
  if (!top.boards.length || top.type !== 'boards') return [x, y];
  const alongX = top.direction === 'length';
  const v = alongX ? y : x;
  const pl = top.boards.reduce((best, q) => (Math.abs((q.a0 + q.a1) / 2 - v) < Math.abs((best.a0 + best.a1) / 2 - v) ? q : best));
  const r = Math.min(margin, (pl.a1 - pl.a0) / 2);       // standaard ≥ 15 mm van de rand van de plank
  const v2 = Math.min(pl.a1 - r, Math.max(pl.a0 + r, v));
  return alongX ? [x, v2] : [v2, y];
}

/** Middens van de planken (dwars-coördinaat), bv. om per plank te schroeven. */
export function boardCentres(top) {
  return top.boards.map((q) => (q.a0 + q.a1) / 2);
}
