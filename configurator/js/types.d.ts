// Types of the model (only for the editor and `npm run types`; the browser does not load this file).
// Use in JS: /** @typedef {import('./types').Part} Part */  or  /** @param {import('./types').Part} d */
// World axes: X = length of the design, Y = depth, Z = up. Unit mm.

/** Point or direction [x, y, z]. Not a tuple type: the vector helpers in geo.js return plain arrays. */
export type Vec3 = number[];
/** Point [u, v] in a plane. */
export type Vec2 = number[];

/** A part: convex outline (`lower`) extruded over thickness `t` along normal `n`. */
export interface Part {
  name: string;
  /** Function of the part (the name by default). */
  role: string;
  /** Visible face: 'upper' (top) or 'front' (front or outside); no screw heads in it (corrections.js). */
  visible?: 'upper' | 'front';
  /** 'cladding' = not timber: hardware, cushions, felt, glass (in hardwareShapes/otherShapes, not in parts). */
  kind: 'beam' | 'sheet' | 'cladding';
  section?: string;
  group?: string;
  t: number;
  w: number;
  length: number;
  angleA: number;
  angleB: number;
  sheet?: { kind: string; thickness: number; b: number; l: number };
  /** Only on steel: the rules for timber (two screws, splitting, sanding) do not apply. */
  material?: 'steel';
  /** Wall thickness of a tube (the shape itself is drawn solid). */
  wall?: number;
  remark?: string;
  /** Normal (thickness), length axis and width axis of the local axes; U × V = n. */
  n: Vec3;
  U: Vec3;
  V: Vec3;
  origin: Vec3;
  /** Outline in local (u, v) coordinates, bottom left at (0, 0). */
  profile: Vec2[];
  lower: Vec3[];
  upper: Vec3[];
  surfaces: { pts: Vec3[]; n: Vec3; c: Vec3 }[];
  middle: Vec3;
  rip?: number;
  ripCuts?: number;
  glued?: boolean;
  /** Removable part in a rebate or runner (deliberately not fixed); the text says in what. */
  loose?: string;
  /** Timber that moves (weatherboarding, lap boarding): deliberately 1 fastener per crossing. */
  works?: boolean;
  /** Bent lamination (block arch): this shape is the first of the piece; length = developed length. */
  bent?: boolean;
  /** Next shape of a bent lamination: not counted separately in the parts list, fixed when the piece is fixed. */
  continuationFrom?: Part;
  /** Plate cut to a free shape, built up from convex shapes: its true outline and openings (world coordinates) for the part drawing. */
  cut?: { outline: Vec3[]; openings: Vec3[][] };
  /** Number of strips ripped from one board (cutting plan: n strips per board). */
  strips?: number;
  /** Half laps (block halfLap): the notch in profile coordinates and the part that lies in it. */
  laps?: { u0: number; u1: number; v0: number; v1: number; other: Part }[];
  /** round timber (group rundstav): a cylinder along U in 3D */
  round?: boolean;
  finishing?: boolean;
  applyFinishFactor?: number;
  /** Only for kind 'cladding'. */
  hardware?: { id: string; label: string; shape?: boolean };
  colour?: string;
  /** opening of a hole (cladding, display only) */
  hole?: boolean;
  /** opening in an outer face: left out of the main sizes of the assembly drawing */
  outsideSize?: boolean;
  /** the part that opening is in (part drawings) */
  holeIn?: Part;
  kg?: number;
  seeThrough?: number;
  /** net: the drawings show only its outline, so the frame behind it stays visible */
  mesh?: boolean;
  /** Position number, set by makePartsList. */
  pos?: number;
  [extra: string]: unknown;
  /** Path of assembly ids (outer → inner) when made between b.begin and b.end. */
  assembly?: number[];
}

export interface Bolt {
  kind: 'bolt';
  /** A wing nut, star knob or eye nut from the hardware list goes on it: no hexagonal nut on the shopping list. */
  nut?: 'nutHex' | 'nutLock' | 'nutWing' | false;
  nuts?: number;
  d: number;
  L: number;
  clamp: number;
  pos: Vec3;
  dir: Vec3;
  mat: string;
  label: string;
  hole: number;
  /** With a lock nut. */
  lock?: boolean;
  doubled?: boolean;
  hidden?: boolean;
  moved?: boolean;
  /** Path of assembly ids (outer → inner) when made between b.begin and b.end. */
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
  moved?: boolean;
  /** Path of assembly ids (outer → inner) when made between b.begin and b.end. */
  assembly?: number[];
}

export type Fastening = Bolt | Screw;

/** One straight run of a weld (b.weld). */
export interface Weld {
  p1: Vec3;
  p2: Vec3;
  /** Throat thickness in mm. */
  a: number;
  label: string;
  /** Grind flush: something lies against it. */
  flush?: boolean;
  assembly?: number[];
}

export interface Hole {
  kind: 'hole';
  pos: Vec3;
  dir: Vec3;
  d: number;
  L: number;
  hole: number;
  label?: string;
  /** second centre: a slot (hand hole: 2 holes Ø d, saw out between them) */
  to?: Vec3;
}

/** Hardware with a fixed place (hinge, handle, bracket, …). */
export interface Hardware {
  id: string;
  pos: Vec3;
  n: Vec3;
  as: Vec3;
  size: number[];
  label: string;
  explanation?: string;
  /** What a bracket leg is screwed to, when not timber. */
  base?: 'wall' | 'concrete' | 'own';
  /** The 'cladding' part that shows the hardware in 3D. */
  part: Part;
  /** Hinges only: all hinges of one group share one axis. */
  hingeAxis?: Vec3;
  group?: string;
  pin?: Vec3;
  /** T-hinge on a lid that is drawn open: direction and face of its short leaf */
  leaf?: { dir: Vec3, n: Vec3 };
  /** assembly id of the leaf (door/window) when the hinge was set outside that assembly */
  leafId?: number;
}

export interface Message {
  type: 'error' | 'warning' | 'info';
  text: string;
  /** Origin: 'design', 'adjusted', 'verify.handle', 'material.section', 'stability.tilt' … */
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
  /** Timber and sheets. */
  parts: Part[];
  /** Hardware and cladding (hinges, glass …). */
  shapes: Part[];
  fix: Fastening[];
  count: number;
}

/** Every copy of an assembly (b.begin/b.end); its parts carry the id in `assembly`. */
export interface BuildGroup {
  id: number;
  name: string;
  explanation: string;
  /** Number of open assemblies around it (0 = top level). */
  depth: number;
  /** The manual shows every kind of part in its own step, however many kinds there are (otherwise up to five). */
  perKind?: boolean;
  /** Glued in one go: all kinds of parts (true) or the named ones in one step of the manual. */
  together?: boolean | string[];
  turned?: boolean;
  /** Made on its own and placed in the rest at the end: the manual keeps it apart until then. */
  apart?: boolean;
}

/** A tipping case; analysis/stability.js checks G · armWeight ≥ need · P · armLoad. */
export interface Tilt {
  name: string;
  /** Tipping force in N. */
  P: number;
  armLoad: number;
  armWeight: number;
  /** Weight of a loose unit that stands on its own (default: the whole design). */
  kg?: number;
  extraKg?: number;
  /** Required safety (default 1.5); 1 when P is the test load of a standard. */
  need?: number;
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

/** A design as the register (designs/index.js) expects it. */
export interface Design {
  id: string;
  name: string;
  sv?: string;
  description?: string;
  category?: string;
  outside?: boolean;
  /** Waterproof glue although the design stands inside (it is washed). */
  wetGlue?: boolean;
  /** You have to be able to weld for it (shown and searchable). */
  welded?: boolean;
  /** The 3D view opens at eye level instead of from above: for what hangs on the wall with the important side under a shelf. */
  eyeLevel?: boolean;
  /** Carries people or a roof: a structural engineer has to look at it, and it gets no sales price. */
  preliminary?: boolean;
  /** The manual merges steps with loose parts up to this many kinds of parts (large buildings). */
  stepKinds?: number;
  marketPrice?: unknown;
  parameters: ParameterDef[];
  groups(p: Record<string, any>): string[];
  fixMat?(p: Record<string, any>): string;
  build(p: Record<string, any>, b: import('./core/model.js').Builder): void;
}
