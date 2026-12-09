// Typen van het model (alleen voor de editor en `npm run typen`; de browser laadt dit bestand niet).
// Gebruik in JS: /** @typedef {import('./typen').Deel} Deel */  of  /** @param {import('./typen').Deel} d */
//
// Wereldassen: X = lengte meubel, Y = diepte, Z = omhoog. Eenheid mm.

/** Punt of richting [x, y, z]. Geen tuple-type: de vectorhulpjes in model.js geven gewone arrays terug. */
export type Vec3 = number[];
/** Punt [u, v] in een vlak. */
export type Vec2 = number[];

/** Een onderdeel: convexe contour (`onder`) die over dikte `t` langs normaal `n` is geëxtrudeerd. */
export interface Deel {
  naam: string;
  /** Functie van het onderdeel (standaard gelijk aan de naam). */
  rol: string;
  /** Zichtvlak: 'boven' (bovenkant) of 'voor' (voor-/buitenkant); geen schroefkoppen daarin (correcties.js). */
  zicht?: 'boven' | 'voor';
  /** 'bekleding' = geen hout: beslag, kussens, dakleer, glas (staat in beslagVormen/overigeVormen, niet in delen). */
  soort: 'balk' | 'plaat' | 'bekleding';
  doorsnede?: string;
  groep?: string;
  t: number;
  w: number;
  lengte: number;
  hoekA: number;
  hoekB: number;
  plaat?: { soort: string; dikte: number; b: number; l: number };
  opmerking?: string;
  /** Normaal (diktericht), lengteas en breedteas van het lokale assenstelsel; U × V = n. */
  n: Vec3;
  U: Vec3;
  V: Vec3;
  oorsprong: Vec3;
  /** Contour in lokale (u, v)-coördinaten, linksonder op (0, 0). */
  profiel: Vec2[];
  onder: Vec3[];
  boven: Vec3[];
  vlakken: { pts: Vec3[]; n: Vec3; c: Vec3 }[];
  midden: Vec3;
  rip?: number;
  ripSneden?: number;
  verlijmd?: boolean;
  /** Uitneembaar deel dat in een sponning of geleider ligt (bewust zonder bevestiging); de tekst zegt waarin. */
  los?: string;
  /** Werkend hout (rabat, potdekselwerk): bewust 1 bevestiging per kruising. */
  werkt?: boolean;
  /** Gebogen lamel (bouwsteen boog): deze vorm is de eerste van het stuk; lengte = ontwikkelde lengte. */
  gebogen?: boolean;
  /** Volgende vorm van een gebogen lamel: telt niet apart in de stuklijst, zit vast als het stuk vastzit. */
  vervolgVan?: Deel;
  /** Aantal stroken dat in de lengte uit één plank wordt gezaagd (zaagplan: n stroken per plank). */
  stroken?: number;
  /** rondhout (groep rundstav): in 3D als cilinder langs U */
  rond?: boolean;
  afwerken?: boolean;
  afwerkFactor?: number;
  /** Alleen bij soort 'bekleding'. */
  beslag?: { id: string; label: string; vorm?: boolean };
  kleur?: string;
  /** opening van een gat (bekleding, alleen weergave) */
  gat?: boolean;
  /** het deel waar die opening in zit (deeltekeningen) */
  gatIn?: Deel;
  kg?: number;
  doorzicht?: number;
  /** Positienummer, gezet door maakStuklijst. */
  pos?: number;
  [extra: string]: unknown;
  /** Pad van samenstelling-id's (buiten → binnen) als het binnen b.begin/b.eind is gemaakt. */
  samenstelling?: number[];
}

export interface Bout {
  soort: 'bout';
  d: number;
  L: number;
  klem: number;
  pos: Vec3;
  dir: Vec3;
  mat: string;
  label: string;
  gat: number;
  verdubbeld?: boolean;
  verborgen?: boolean;
  /** Pad van samenstelling-id's (buiten → binnen) als het binnen b.begin/b.eind is gemaakt. */
  samenstelling?: number[];
}

export interface Schroef {
  soort: 'schroef';
  type: string;
  d: number;
  L: number;
  pos: Vec3;
  dir: Vec3;
  mat: string;
  label: string;
  voorboor?: number;
  verdubbeld?: boolean;
  verborgen?: boolean;
  /** Pad van samenstelling-id's (buiten → binnen) als het binnen b.begin/b.eind is gemaakt. */
  samenstelling?: number[];
}

export type Bevestiging = Bout | Schroef;

export interface Gat {
  soort: 'gat';
  pos: Vec3;
  dir: Vec3;
  d: number;
  L: number;
  gat: number;
  label?: string;
  /** tweede middelpunt: een sleuf (handgat: 2 gaten Ø d, ertussen uitzagen) */
  tot?: Vec3;
}

/** IJzerwaar met een vaste plaats (scharnier, greep, hoekijzer, …). */
export interface Beslag {
  id: string;
  pos: Vec3;
  n: Vec3;
  as: Vec3;
  maat: number[];
  label: string;
  toelichting?: string;
  /** Het 'bekleding'-deel dat het beslag in 3D voorstelt. */
  deel: Deel;
  /** Alleen bij scharnieren: alle scharnieren van één groep liggen op één draaias. */
  draaias?: Vec3;
  groep?: string;
  pen?: Vec3;
  /** samenstelling-id van het blad (deur/raam) als het scharnier buiten die samenstelling gezet is */
  blad?: number;
}

export interface Melding {
  type: 'fout' | 'let op' | 'info';
  tekst: string;
  /** Herkomst: 'ontwerp', 'aangepast', 'controle.greep', 'materiaal.doorsnede', 'stabiliteit.kantelen' … */
  code?: string;
}

export type Aanzicht = 'voor' | 'zij' | 'boven';

export interface Maat {
  view: Aanzicht;
  p1: Vec3;
  p2: Vec3;
  richting: 'h' | 'v';
  zijde: number | string;
  niveau: number;
  tekst?: string;
}

export interface Tekst {
  view: Aanzicht;
  p: Vec3;
  tekst: string;
  dx: number;
  dy: number;
}

export interface Samenstelling {
  naam: string;
  toelichting: string;
  /** Hout en plaat. */
  delen: Deel[];
  /** IJzerwaren en bekleding (scharnieren, glas …). */
  vormen: Deel[];
  bev: Bevestiging[];
  aantal: number;
}

/** Elk exemplaar van een samenstelling (b.begin/b.eind); de delen dragen de id in `samenstelling`. */
export interface BouwGroep {
  id: number;
  naam: string;
  toelichting: string;
  /** Aantal open samenstellingen eromheen (0 = hoogste niveau). */
  diepte: number;
}

/** Een kantelgeval; bereken.js toetst G · armGewicht ≥ 1,5 · P · armLast. */
export interface Kantel {
  naam: string;
  /** Kantelende kracht in N. */
  P: number;
  armLast: number;
  armGewicht: number;
  extraKg?: number;
  advies?: string;
}

export interface Sterkte {
  naam: string;
  L: number;
  soort: 'midden' | 'uitkraging' | string;
  P: number;
  n: number;
  doorbuiging: number;
  max: number;
  sigma: number;
  fmd: number;
  ok: boolean;
}

export interface Artikel {
  naam: string;
  aantal: number;
  prijsSt?: number;
  verpakkingen?: unknown;
  toelichting?: string;
  [extra: string]: unknown;
}

export interface ParameterDef {
  id: string;
  label: string;
  groep?: string;
  type: 'getal' | 'keuze' | 'afwerking' | 'vink';
  min?: number;
  max?: number;
  stap?: number;
  standaard: unknown;
  opties?: (string | { waarde: unknown; label?: string })[];
  zichtbaar?: (p: Record<string, any>) => boolean;
  hint?: string;
  eenheid?: string;
}

/** Een ontwerp zoals het register (ontwerpen/index.js) het verwacht. */
export interface Ontwerp {
  id: string;
  naam: string;
  sv?: string;
  beschrijving?: string;
  categorie?: string;
  buiten?: boolean;
  marktprijs?: unknown;
  parameters: ParameterDef[];
  groepen(p: Record<string, any>): string[];
  bevMat?(p: Record<string, any>): string;
  bouw(p: Record<string, any>, b: import('./kern/model.js').Bouwer): void;
}
