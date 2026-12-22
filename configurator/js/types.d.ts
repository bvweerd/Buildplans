// Typen van het model (alleen voor de editor en `npm run typen`; de browser laadt dit bestand niet).
// Gebruik in JS: /** @typedef {import('./typen').Deel} Deel */  of  /** @param {import('./typen').Deel} d */
//
// Wereldassen: X = lengte meubel, Y = diepte, Z = omhoog. Eenheid mm.

/** Punt of richting [x, y, z]. Geen tuple-type: de vectorhulpjes in model.js geven gewone arrays terug. */
export type Vec3 = number[];
/** Punt [u, v] in een vlak. */
export type Vec2 = number[];

/** Een onderdeel: convexe contour (`onder`) die over dikte `t` langs normaal `n` is geëxtrudeerd. */
export interface Part {
  name: string;
  /** Functie van het onderdeel (standaard gelijk aan de naam). */
  role: string;
  /** Zichtvlak: 'boven' (bovenkant) of 'voor' (voor-/buitenkant); geen schroefkoppen daarin (correcties.js). */
  visible?: 'upper' | 'front';
  /** 'bekleding' = geen hout: beslag, kussens, dakleer, glas (staat in beslagVormen/overigeVormen, niet in delen). */
  kind: 'beam' | 'sheet' | 'cladding';
  section?: string;
  group?: string;
  t: number;
  w: number;
  length: number;
  angleA: number;
  angleB: number;
  sheet?: { kind: string; thickness: number; b: number; l: number };
  remark?: string;
  /** Normaal (diktericht), lengteas en breedteas van het lokale assenstelsel; U × V = n. */
  n: Vec3;
  U: Vec3;
  V: Vec3;
  origin: Vec3;
  /** Contour in lokale (u, v)-coördinaten, linksonder op (0, 0). */
  profile: Vec2[];
  lower: Vec3[];
  upper: Vec3[];
  surfaces: { pts: Vec3[]; n: Vec3; c: Vec3 }[];
  middle: Vec3;
  rip?: number;
  ripCuts?: number;
  glued?: boolean;
  /** Uitneembaar deel dat in een sponning of geleider ligt (bewust zonder bevestiging); de tekst zegt waarin. */
  loose?: string;
  /** Werkend hout (rabat, potdekselwerk): bewust 1 bevestiging per kruising. */
  works?: boolean;
  /** Gebogen lamel (bouwsteen boog): deze vorm is de eerste van het stuk; lengte = ontwikkelde lengte. */
  bent?: boolean;
  /** Volgende vorm van een gebogen lamel: telt niet apart in de stuklijst, zit vast als het stuk vastzit. */
  continuationFrom?: Part;
  /** Aantal stroken dat in de lengte uit één plank wordt gezaagd (zaagplan: n stroken per plank). */
  strips?: number;
  /** rondhout (groep rundstav): in 3D als cilinder langs U */
  round?: boolean;
  finishing?: boolean;
  applyFinishFactor?: number;
  /** Alleen bij soort 'bekleding'. */
  hardware?: { id: string; label: string; shape?: boolean };
  colour?: string;
  /** opening van een gat (bekleding, alleen weergave) */
  hole?: boolean;
  /** het deel waar die opening in zit (deeltekeningen) */
  holeIn?: Part;
  kg?: number;
  seeThrough?: number;
  /** Positienummer, gezet door maakStuklijst. */
  pos?: number;
  [extra: string]: unknown;
  /** Pad van samenstelling-id's (buiten → binnen) als het binnen b.begin/b.eind is gemaakt. */
  assembly?: number[];
}

export interface Bolt {
  kind: 'bolt';
  d: number;
  L: number;
  clamp: number;
  pos: Vec3;
  dir: Vec3;
  mat: string;
  label: string;
  hole: number;
  doubled?: boolean;
  hidden?: boolean;
  /** Pad van samenstelling-id's (buiten → binnen) als het binnen b.begin/b.eind is gemaakt. */
  assembly?: number[];
}

export interface Screw {
  kind: 'screw';
  type: string;
  d: number;
  L: number;
  pos: Vec3;
  dir: Vec3;
  mat: string;
  label: string;
  pilot?: number;
  doubled?: boolean;
  hidden?: boolean;
  /** Pad van samenstelling-id's (buiten → binnen) als het binnen b.begin/b.eind is gemaakt. */
  assembly?: number[];
}

export type Fastening = Bolt | Screw;

export interface Hole {
  kind: 'hole';
  pos: Vec3;
  dir: Vec3;
  d: number;
  L: number;
  hole: number;
  label?: string;
  /** tweede middelpunt: een sleuf (handgat: 2 gaten Ø d, ertussen uitzagen) */
  to?: Vec3;
}

/** IJzerwaar met een vaste plaats (scharnier, greep, hoekijzer, …). */
export interface Hardware {
  id: string;
  pos: Vec3;
  n: Vec3;
  as: Vec3;
  size: number[];
  label: string;
  explanation?: string;
  /** Het 'bekleding'-deel dat het beslag in 3D voorstelt. */
  part: Part;
  /** Alleen bij scharnieren: alle scharnieren van één groep liggen op één draaias. */
  hingeAxis?: Vec3;
  group?: string;
  pin?: Vec3;
  /** samenstelling-id van het blad (deur/raam) als het scharnier buiten die samenstelling gezet is */
  leafId?: number;
}

export interface Message {
  type: 'error' | 'warning' | 'info';
  text: string;
  /** Herkomst: 'ontwerp', 'aangepast', 'controle.greep', 'materiaal.doorsnede', 'stabiliteit.kantelen' … */
  code?: string;
}

export type Elevation = 'front' | 'side' | 'upper';

export interface Size {
  view: Elevation;
  p1: Vec3;
  p2: Vec3;
  direction: 'h' | 'v';
  flank: number | string;
  level: number;
  text?: string;
}

export interface Text {
  view: Elevation;
  p: Vec3;
  text: string;
  dx: number;
  dy: number;
}

export interface Assembly {
  name: string;
  explanation: string;
  /** Hout en plaat. */
  parts: Part[];
  /** IJzerwaren en bekleding (scharnieren, glas …). */
  shapes: Part[];
  fix: Fastening[];
  count: number;
}

/** Elk exemplaar van een samenstelling (b.begin/b.eind); de delen dragen de id in `samenstelling`. */
export interface BuildGroup {
  id: number;
  name: string;
  explanation: string;
  /** Aantal open samenstellingen eromheen (0 = hoogste niveau). */
  depth: number;
}

/** Een kantelgeval; bereken.js toetst G · armGewicht ≥ 1,5 · P · armLast. */
export interface Tilt {
  name: string;
  /** Kantelende kracht in N. */
  P: number;
  armLoad: number;
  armWeight: number;
  extraKg?: number;
  advice?: string;
}

export interface Strength {
  name: string;
  L: number;
  kind: 'middle' | 'cantilever' | string;
  P: number;
  n: number;
  deflection: number;
  max: number;
  sigma: number;
  fmd: number;
  ok: boolean;
}

export interface Article {
  name: string;
  count: number;
  priceSt?: number;
  packs?: unknown;
  explanation?: string;
  [extra: string]: unknown;
}

export interface ParameterDef {
  id: string;
  label: string;
  group?: string;
  type: 'number' | 'choice' | 'finish' | 'tick';
  min?: number;
  max?: number;
  step?: number;
  defaultValue: unknown;
  options?: (string | { value: unknown; label?: string })[];
  isVisible?: (p: Record<string, any>) => boolean;
  hint?: string;
  unit?: string;
}

/** Een ontwerp zoals het register (ontwerpen/index.js) het verwacht. */
export interface Design {
  id: string;
  name: string;
  sv?: string;
  description?: string;
  category?: string;
  outside?: boolean;
  marketPrice?: unknown;
  parameters: ParameterDef[];
  groups(p: Record<string, any>): string[];
  fixMat?(p: Record<string, any>): string;
  build(p: Record<string, any>, b: import('./core/model.js').Builder): void;
}
