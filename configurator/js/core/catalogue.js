// Catalogue: Swedish timber sizes, fastenings and finishes. Pure logic (no fetch/yaml), so Node can test it too.

export function parseSize(size) {
  const [t, w] = String(size).split('x').map(Number);
  return { t, w };
}

const r1 = (x) => Math.round(x * 10) / 10;

export class Catalogue {
  /** @param {any} timber @param {any} fastening @param {any} finish @param {any} [steel] groups of steel, beside those of timber */
  constructor(timber, fastening, finish, steel) {
    this.timber = steel ? { ...timber, groups: { ...timber.groups, ...steel.groups } } : timber;
    this.fix = fastening;
    this.fin = finish;
  }

  get standardLengths() { return [...this.timber.standardLengths_mm].sort((a, b) => a - b); }
  get sawCut() { return this.timber.sawCut_mm ?? 3; }
  get trimLoss() { return this.timber.trimLoss_mm ?? 0; }
  get offcutUsable() { return this.timber.offcut_usable_mm ?? 300; }

  /** Kerf and trimming loss of a group: a cutting disc takes less than a saw blade. */
  sawCutOf(group) { return this.timber.groups[group]?.sawCut_mm ?? this.sawCut; }
  trimLossOf(group) { return this.timber.groups[group]?.trimLoss_mm ?? this.trimLoss; }
  isSteel(group) { return this.timber.groups[group]?.material === 'steel'; }

  item(group, size) { return this.timber.groups[group]?.sectionList.find((d) => d.size === size); }

  /** Lengths for sale of a section: [{length, pricePerM, short}] */
  lengthOptions(group, size) {
    const gr = this.timber.groups[group];
    const it = this.item(group, size);
    const p = this.pricePerM(group, size);
    const lengths = it?.lengths ?? gr?.lengths ?? this.standardLengths;
    const options = lengths.map((l) => ({ length: l, pricePerM: p, short: false }));
    if (it?.short) options.push({ length: it.short.length ?? this.timber.shortRail_mm ?? 2500, pricePerM: it.short.price_per_m ?? p, short: true });
    return options.sort((a, b) => a.length - b.length);
  }

  source(group) { return this.timber.groups[group]?.source ?? this.timber.sheets?.[group]?.source ?? ''; }

  group(id) { return this.timber.groups[id]; }

  /** Looks up a section in (one of) the groups. Returns {group, item} or null. */
  searchSection(size, groups) {
    for (const g of groups) {
      const gr = this.timber.groups[g];
      if (!gr) continue;
      const item = gr.sectionList.find((d) => d.size === size);
      if (item) return { group: g, item };
    }
    return null;
  }

  /** All sections in the given groups (for select lists). */
  sectionList(groups) {
    const s = new Set();
    for (const g of groups) for (const d of this.timber.groups[g]?.sectionList ?? []) s.add(d.size);
    return [...s];
  }

  pricePerM(group, size) {
    const gr = this.timber.groups[group];
    const item = gr?.sectionList.find((d) => d.size === size);
    if (item?.price_per_m) return item.price_per_m;
    const { t, w } = parseSize(size);
    return r1(t * w * this.timber.priceIndication.kr_per_mm2_per_m * (gr?.priceFactor ?? 1));
  }

  colour(group) {
    return this.timber.groups[group]?.colour ?? this.timber.sheets?.[group]?.colour ?? '#e6c88f';
  }

  /** Density in kg/m³ of a timber group or kind of sheet (for weight and tipping). */
  density(group) {
    return this.timber.groups[group]?.density_kg_m3 ?? this.timber.sheets?.[group]?.density_kg_m3 ?? this.timber.density_kg_m3 ?? 480;
  }

  nameGroup(group) {
    return this.timber.groups[group]?.name ?? this.timber.sheets?.[group]?.name ?? this.timber.sheets?.[group]?.name_sv ?? group;
  }

  // ---------- sheets ----------
  sheet(kind) { return this.timber.sheets[kind]; }

  /** Standard formats [b, l] of a kind of sheet and thickness. */
  sheetFormats(kind, thickness) {
    const p = this.timber.sheets[kind];
    const f = p.formats_per_thickness?.[thickness] ?? p.formats ?? p.widths.flatMap((bb) => p.lengths.map((ll) => [bb, ll]));
    return f.map(([x, y]) => [Math.min(x, y), Math.max(x, y)]);
  }
  sheetIsStrips(kind) { const p = this.timber.sheets[kind]; return !!(p.formats || p.formats_per_thickness); }

  /** Chooses the cheapest standard format that b x l can be sawn from. */
  chooseSheetFormat(kind, thickness, b, l) {
    const p = this.timber.sheets[kind];
    if (!p) return null;
    let formats = p.formats_per_thickness?.[thickness] ?? p.formats;
    if (!formats) {
      formats = [];
      for (const bb of p.widths) for (const ll of p.lengths) formats.push([bb, ll]);
    }
    const [kb, kl] = [Math.min(b, l), Math.max(b, l)];
    const candidate = formats
      .map(([fb, fl]) => [Math.min(fb, fl), Math.max(fb, fl)])
      .filter(([fb, fl]) => fb >= kb && fl >= kl)
      .map(([fb, fl]) => ({ b: fb, l: fl, price: this.sheetPrice(kind, thickness, fb, fl) }))
      .sort((a, c) => a.price - c.price);
    return candidate[0] ?? null;
  }

  sheetPrice(kind, thickness, b, l) {
    const p = this.timber.sheets[kind];
    const ref = p.referencePrices_sek_2026?.[`${thickness}x${Math.min(b, l)}x${Math.max(b, l)}`];
    if (ref) return ref;
    return Math.round((b * l) / 1e6 * (p.price_per_m2?.[thickness] ?? 500));
  }

  // ---------- fastening ----------
  /** Shortest screw of a type that is at least minLength long. */
  chooseScrew(type, minLength) {
    const s = this.fix.screws[type];
    if (!s) throw new Error(`Unknown screw type ${type}`);
    const L = s.lengths.find((l) => l >= minLength - 0.5) ?? s.lengths[s.lengths.length - 1];
    return { type, d: s.diameter, L, too_short: L < minLength - 0.5 };
  }

  /** nuts: 2 for a joint that turns; ring and nut of M12 take 4 mm more than those of the smaller ones. */
  chooseBolt(d, clamp, nuts = 1) {
    const b = this.fix.bolts.carriageBolt;
    const needed = clamp + this.fix.bolts.height_nut_ring_mm + (d >= 12 ? 4 : 0) + (nuts - 1) * (d - 2);
    const L = b.lengths.find((l) => l >= needed) ?? b.lengths[b.lengths.length - 1];
    return { d, L, too_short: L < needed };
  }

  screwPrice(type, L, mat) {
    const s = this.fix.screws[type];
    return r1((s.price_per_100mm[mat] ?? 1) * L / 100);
  }

  boltPrice(d, L, mat) {
    const b = this.fix.bolts.carriageBolt;
    return r1((b.price_per_100mm[mat] ?? 7) * (b.diameterFactor[d] ?? 1) * L / 100);
  }

  // ---------- finish ----------
  finishes(outside) {
    return Object.entries(this.fin.finishes)
      .filter(([, a]) => (outside ? a.outside : a.inside))
      .map(([id, a]) => ({ value: id, label: a.name }));
  }
}
