// Catalogus: Zweedse houtmaten, bevestigingsmiddelen en afwerkingen.
// Pure logica (geen fetch/yaml) zodat het ook in Node getest kan worden.

export function parseSize(size) {
  const [t, w] = String(size).split('x').map(Number);
  return { t, w };
}

const r1 = (x) => Math.round(x * 10) / 10;

export class Catalogue {
  constructor(timber, fastening, finish) {
    this.timber = timber;
    this.fix = fastening;
    this.fin = finish;
  }

  get standardLengths() { return [...this.timber.standardLengths_mm].sort((a, b) => a - b); }
  get sawCut() { return this.timber.sawCut_mm ?? 3; }
  get trimLoss() { return this.timber.trimLoss_mm ?? 0; }
  get offcutUsable() { return this.timber.offcut_usable_mm ?? 300; }

  item(group, size) { return this.timber.groups[group]?.sectionList.find((d) => d.size === size); }

  /** Koopbare lengtes voor een doorsnede: [{lengte, prijsPerM, kort}] */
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

  /** Zoek doorsnede in (een van) de groepen. Geeft {groep, item} of null. */
  searchSection(size, groups) {
    for (const g of groups) {
      const gr = this.timber.groups[g];
      if (!gr) continue;
      const item = gr.sectionList.find((d) => d.size === size);
      if (item) return { group: g, item };
    }
    return null;
  }

  /** Alle doorsneden die in de gegeven groepen bestaan (voor keuzelijsten). */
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

  /** Dichtheid in kg/m³ van een houtgroep of plaatsoort (voor gewicht en kantelen). */
  density(group) {
    return this.timber.groups[group]?.density_kg_m3 ?? this.timber.sheets?.[group]?.density_kg_m3 ?? this.timber.density_kg_m3 ?? 480;
  }

  nameGroup(group) {
    return this.timber.groups[group]?.name ?? this.timber.sheets?.[group]?.name ?? this.timber.sheets?.[group]?.name_sv ?? group;
  }

  // ---------- platen ----------
  sheet(kind) { return this.timber.sheets[kind]; }

  /** Standaardformaten [b, l] voor een plaatsoort en dikte. */
  sheetFormats(kind, thickness) {
    const p = this.timber.sheets[kind];
    const f = p.formats_per_thickness?.[thickness] ?? p.formats ?? p.widths.flatMap((bb) => p.lengths.map((ll) => [bb, ll]));
    return f.map(([x, y]) => [Math.min(x, y), Math.max(x, y)]);
  }
  sheetIsStrips(kind) { const p = this.timber.sheets[kind]; return !!(p.formats || p.formats_per_thickness); }

  /** Kies het goedkoopste standaardformaat waar b x l uit gezaagd kan worden. */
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

  // ---------- bevestiging ----------
  /** Kortste schroef van type die minstens minLengte is. */
  chooseScrew(type, minLength) {
    const s = this.fix.screws[type];
    if (!s) throw new Error(`Unknown screw type ${type}`);
    const L = s.lengths.find((l) => l >= minLength - 0.5) ?? s.lengths[s.lengths.length - 1];
    return { type, d: s.diameter, L, too_short: L < minLength - 0.5 };
  }

  chooseBolt(d, clamp) {
    const b = this.fix.bolts.carriageBolt;
    const needed = clamp + this.fix.bolts.height_nut_ring_mm;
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

  // ---------- afwerking ----------
  finishes(outside) {
    return Object.entries(this.fin.finishes)
      .filter(([, a]) => (outside ? a.outside : a.inside))
      .map(([id, a]) => ({ value: id, label: a.name }));
  }
}
