// Keukenkasten in standaardmaten (EN 1116), luxe uitgevoerd – opgebouwd uit de bouwsteen keukenkast (corpus van MDF
// of berkenmultiplex met pocket holes of deuvels + lijm; opdekfronten vlak of kader; Blum-potscharnieren met demping,
// LEGRABOX-lades en AVENTOS-klep; stelpoten met plint of kastophangers):
//   onderkast, bovenkast (deur of klep), hoge kast (voorraad, oven of inbouwkoelkast), hoekkast (blind) en een
//   keukenblok: een rij onderkasten met een werkblad (massief eiken of verlijmd grenen) en zijpanelen of zijplinten.
import { finishParameter } from '../blocks/parameters.js';
import { translated } from '../blocks/moveTo.js';
import { CORPUS, KITCHEN, FRIDGE_NICHE, kitchenCabinet, cabinetHangers, levelFeetAndPlinth, plinthPiece, frontPanel } from '../blocks/kitchenCabinet.js';

const choices = (list, fmt = (v) => `${v} mm`) => list.map((v) => ({ value: v, label: fmt(v) }));
const FRONT = { id: 'front', label: 'Fronts', group: 'Fronts', type: 'choice', defaultValue: 'casing', options: [{ value: 'casing', label: 'framed front (shaker): MDF frame with recessed panel, painted' }, { value: 'surface', label: 'flat front MDF 19, painted' }] };
const CORPUSP = { id: 'corpus', label: 'Carcass', group: 'Material', type: 'choice', defaultValue: 'mdf19', options: Object.entries(CORPUS).map(([value, c]) => ({ value, label: c.label })) };
const CONNECTION = { id: 'connection', label: 'Carcass joint', group: 'Material', type: 'choice', defaultValue: 'pocket', options: [{ value: 'pocket', label: 'pocket holes + glue (Kreg jig; quick, easy to do at home)' }, { value: 'dowel', label: 'dowels Ø8 + glue (dowel jig; like a kitchen factory)' }] };
const HINGE = { id: 'hinge', label: 'Hinge side (single door)', group: 'Fronts', type: 'choice', defaultValue: 'left', options: [{ value: 'left', label: 'left' }, { value: 'right', label: 'right' }] };
const PLINTH = { id: 'plinth', label: 'Plinth height (adjustable legs)', group: 'Dimensions', type: 'number', unit: 'mm', min: 100, max: 170, step: 5, defaultValue: 150 };
const LOWER_HEIGHT = { id: 'height', label: 'Carcass height', group: 'Dimensions', type: 'choice', defaultValue: 720, options: choices(KITCHEN.lowerHeights), hint: '720 with a plinth of 150 and worktop 30: working height 900' };
const width = (std, list = KITCHEN.widths) => ({ id: 'width', label: 'Width', group: 'Dimensions', type: 'choice', defaultValue: std, options: choices(list), hint: 'standard widths (EN 1116): fits next to any other kitchen' });
const COMMON = [FRONT, CORPUSP, CONNECTION, finishParameter('lacquer')];

const LAYOUT = {
  door: { label: 'door(s) with a shelf', fronts: [{ kind: 'door', h: 1 }] },
  drawerDoor: { label: 'drawer at the top, door(s) below', fronts: [{ kind: 'door', h: 4 }, { kind: 'drawer', h: 1 }] },
  drawers2: { label: '2 drawers (pan drawers)', fronts: [{ kind: 'drawer', h: 1 }, { kind: 'drawer', h: 1 }] },
  drawers3: { label: '3 drawers (1 low, 2 pan drawers)', fronts: [{ kind: 'drawer', h: 2 }, { kind: 'drawer', h: 2 }, { kind: 'drawer', h: 1 }] },
  drawers4: { label: '4 drawers', fronts: [{ kind: 'drawer', h: 1 }, { kind: 'drawer', h: 1 }, { kind: 'drawer', h: 1 }, { kind: 'drawer', h: 1 }] },
  sink: { label: 'sink cabinet: doors, without shelf (drain, waste bin)', fronts: [{ kind: 'door', h: 1, shelves: 0 }] },
};
const DISHWASHER = { label: 'dishwasher (niche)', fronts: [] };

const cabinetOptions = (p) => ({ corpus: p.corpus, front: p.front, connection: p.connection });

const common = (p, b, info) => {
  b.infoLine('Carcass', `${CORPUS[p.corpus].label}; achterwand MDF 6 in een groef; ${p.connection === 'pocket' ? 'pocket holes + glue in the hidden side (underside of the bottom, top of rails/top panel)' : 'dowels Ø8 + glue'}`);
  b.infoLine('Hardware', 'Blum CLIP top BLUMOTION 110° (soft-close, 3D adjustable)' + (info.drawers ? ', LEGRABOX pure drawers (full extension, BLUMOTION, 40 kg)' : '') + (info.flap ? ', AVENTOS HK top flap (stays in any position)' : ''));
  b.message('info', 'Paint: MDF first with an MDF primer (edges twice, light sanding in between), then 2 coats of furniture lacquer or 2K lacquer (can also go to a spray shop). Drill the cup holes Ø35 with a hinge-cup bit in a drill press or with a drilling jig.');
};

export const baseCabinet = {
  id: 'kitchen-baseCabinet', name: 'Kitchen: base cabinet', sv: 'Köksskåp: bänkskåp', category: 'Kitchen & dining', outside: false,
  description: 'Base cabinet in standard size (30–120 cm wide, 60 cm deep): carcass of MDF or birch plywood, doors or LEGRABOX drawers, framed or flat fronts, on adjustable legs with a plinth.',
  parameters: [
    width(600), LOWER_HEIGHT, PLINTH,
    { id: 'layout', label: 'Layout', group: 'Fronts', type: 'choice', defaultValue: 'drawers3', options: Object.entries(LAYOUT).map(([value, x]) => ({ value, label: x.label })) },
    HINGE, ...COMMON,
  ],
  groups: () => ['planed'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const B = +p.width, H = +p.height, D = KITCHEN.lowerDeep, hP = p.plinth, ind = LAYOUT[p.layout];
    const r = kitchenCabinet(b, { kind: 'lower', B, H, D, z0: hP, ...cabinetOptions(p), fronts: ind.fronts, hinge: p.hinge, shelves: 1 });
    levelFeetAndPlinth(b, { B, D, hP });
    const drawers = ind.fronts.filter((f) => f.kind === 'drawer').length;
    sizes(b, { B, D, z0: hP, H, tF: KITCHEN.tF });
    b.infoLine('Outside dimension', `${B} wide × ${D + KITCHEN.tF} deep (with front) × ${H + hP} high`);
    b.infoLine('Working height', `${H + hP + 30} mm with a worktop of 30 mm`);
    b.infoLine('Fronts', r.fronts.map((f) => `${f.kind} ${Math.round(f.z1 - f.z0)}`).join(', ') + ` mm high (bottom → top), ${p.front === 'casing' ? 'framed fronts' : 'flat fronts'}, seams 3 mm`);
    common(p, b, { drawers });
    steps(b, p, { drawers, kind: 'lower' });
  },
};

export const wallCabinet = {
  id: 'kitchen-wallCabinet', name: 'Kitchen: wall cabinet', sv: 'Köksskåp: överskåp', category: 'Kitchen & dining', outside: false,
  description: 'Wall cabinet in standard size (30–120 cm wide, 35 cm deep, 36–90 cm high) with framed or flat doors on Blum hinges or a flap (AVENTOS), concealed hung on a wall rail.',
  parameters: [
    width(600),
    { id: 'height', label: 'Height', group: 'Dimensions', type: 'choice', defaultValue: 720, options: choices(KITCHEN.upperHeights) },
    { id: 'layout', label: 'Front', group: 'Fronts', type: 'choice', defaultValue: 'door', options: [{ value: 'door', label: 'door (and)' }, { value: 'flap', label: 'flap up (AVENTOS HK top, up to 600 high)' }] },
    HINGE, ...COMMON,
  ],
  groups: () => ['planed'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const B = +p.width, H = +p.height, D = KITCHEN.upperDeep, z0 = 0, flap = p.layout === 'flap';
    const nL = H >= 900 ? 2 : H >= 600 ? 1 : 0;
    if (flap && H > 600) b.message('error', 'A flap (AVENTOS HK top) works up to 600 mm front height: choose 360 or 600 high, or doors.', 'design');
    const r = kitchenCabinet(b, { kind: 'upper', B, H, D, z0, ...cabinetOptions(p), fronts: [{ kind: flap ? 'flap' : 'door', h: 1, shelves: nL }], hinge: p.hinge });
    cabinetHangers(b, { B, D, z1: H, t: r.t });
    sizes(b, { B, D, z0, H, tF: KITCHEN.tF });
    b.infoLine('Outside dimension', `${B} wide × ${D + KITCHEN.tF} deep (with front) × ${H} high`);
    b.infoLine('Hanging height', 'bottom 500–550 mm above the worktop');
    b.infoLine('Hanging', '2 concealed cabinet hangers (± 65 kg per pair) in a steel rail on the wall; screws and plugs suited to the wall');
    common(p, b, { drawers: 0, flap });
    steps(b, p, { drawers: 0, kind: 'upper', flap });
  },
};

const TALL = {
  stock: { label: 'pantry cabinet: two doors with shelves' },
  oven: { label: 'oven cabinet: 2 drawers, recess for a built-in oven (60 × 60), door above' },
  fridge: { label: 'fridge cabinet: built-in fridge (sliding-door fitting), door above' },
};

export const highCabinet = {
  id: 'kitchen-tallCabinet', name: 'Kitchen: tall cabinet', sv: 'Köksskåp: högskåp', category: 'Kitchen & dining', outside: false,
  description: 'Tall cabinet in standard size: pantry cabinet, oven cabinet (drawers + oven recess) or cabinet for a built-in fridge, on adjustable legs with a plinth, anchored to the wall.',
  parameters: [
    width(600, [300, 400, 450, 500, 600]),
    { id: 'height', label: 'Carcass height', group: 'Dimensions', type: 'choice', defaultValue: 2100, options: choices(KITCHEN.highHeights), hint: 'with plinth 150: 2100, 2250 or 2400 high' },
    PLINTH,
    { id: 'layout', label: 'Layout', group: 'Fronts', type: 'choice', defaultValue: 'stock', options: Object.entries(TALL).map(([value, x]) => ({ value, label: x.label })) },
    HINGE, ...COMMON,
  ],
  groups: () => ['planed'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const B = +p.width, H = +p.height, D = KITCHEN.lowerDeep, hP = p.plinth, ind = p.layout;
    if (ind !== 'stock' && B !== 600) b.message('error', 'Built-in appliances (oven, fridge) fit in a cabinet 600 wide: choose 600.', 'design');
    const fronts = ind === 'oven' ? [{ kind: 'drawer', h: 1 }, { kind: 'drawer', h: 1 }, { kind: 'niche', h: 600, fixed: true }, { kind: 'door', h: 2, shelves: 1 }]
      : ind === 'fridge' ? [{ kind: 'door', appliance: 'fridge', h: FRIDGE_NICHE[H] + 18, fixed: true }, { kind: 'door', h: 1, shelves: 0 }]
        : [{ kind: 'door', h: 1.3, shelves: 2 }, { kind: 'door', h: 1, shelves: 2 }];
    const r = kitchenCabinet(b, { kind: 'tall', B, H, D, z0: hP, ...cabinetOptions(p), fronts, hinge: p.hinge });
    levelFeetAndPlinth(b, { B, D, hP, ventGrille: ind === 'fridge' });
    b.wallAnchor({ side: 1, explanation: 'anchor the tall cabinet to the wall (tipping hazard)' });
    sizes(b, { B, D, z0: hP, H, tF: KITCHEN.tF });
    b.infoLine('Outside dimension', `${B} wide × ${D + KITCHEN.tF} deep (with front) × ${H + hP} high`);
    b.infoLine('Fronts', r.fronts.map((f) => `${f.kind === 'niche' ? 'oven recess' : f.appliance ? 'fridge front' : f.kind} ${Math.round(f.z1 - f.z0)}`).join(', ') + ' mm high (bottom → top)');
    if (ind === 'oven') {
      const niche = r.fronts.find((f) => f.kind === 'niche');
      b.infoLine('Oven recess', `${Math.round(2 * r.xi)} wide × ${Math.round(niche.z1 - niche.z0)} high, underside ${Math.round(niche.z0)} mm above the floor: for a built-in oven 60 × 60 (niche 560 × 590–600); back open for plug and air`);
    }
    if (ind === 'fridge') b.infoLine('Fridge recess', `${Math.round(2 * r.xi)} wide × ${FRIDGE_NICHE[H]} high: built-in fridge with recess size ${FRIDGE_NICHE[H]} and sliding-door fitting; air in through the grille in the plinth, out through the gap behind the fixed shelf`);
    common(p, b, { drawers: ind === 'oven' ? 2 : 0 });
    steps(b, p, { drawers: ind === 'oven' ? 2 : 0, kind: 'tall' });
  },
};

export const cornerCabinet = {
  id: 'kitchen-cornerCabinet', name: 'Kitchen: blind corner cabinet', sv: 'Köksskåp: hörnskåp', category: 'Kitchen & dining', outside: false,
  description: 'Blind corner cabinet for an L-shaped kitchen: one door next to a blind front; the cabinet in the other leg butts against the blind front, with a filler strip so doors and handles swing clear.',
  parameters: [
    width(1100, [1000, 1100, 1200]), LOWER_HEIGHT, PLINTH,
    { id: 'corner', label: 'Blind side (in the corner)', group: 'Fronts', type: 'choice', defaultValue: 'left', options: [{ value: 'left', label: 'left (door on the right)' }, { value: 'right', label: 'right (door on the left)' }] },
    { id: 'fillerStrip', label: 'Filler strip (free space in the corner)', group: 'Fronts', type: 'number', unit: 'mm', min: 50, max: 100, step: 10, defaultValue: 50, hint: '50 mm: the handles of both cabinets do not touch' },
    ...COMMON,
  ],
  groups: () => ['planed'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const B = +p.width, H = +p.height, D = KITCHEN.lowerDeep, hP = p.plinth, X = B / 2, N = KITCHEN.seam, s = p.corner === 'left' ? -1 : 1;
    const blindB = D + KITCHEN.tF + p.fillerStrip;                // tot de deur: diepte van de kast in het andere been + paslat
    const xd = s * (X - blindB);                            // grens blind / deur
    const door = s < 0 ? { x0: xd + N / 2, x1: X - N / 2, side: 'right' } : { x0: -X + N / 2, x1: xd - N / 2, side: 'left' };
    const blind = s < 0 ? { x0: -X + N / 2, x1: xd - N / 2 } : { x0: xd + N / 2, x1: X - N / 2 };
    const r = kitchenCabinet(b, { kind: 'lower', B, H, D, z0: hP, ...cabinetOptions(p), fronts: [{ kind: 'door', h: 1 }], door, blind, shelves: 1 });
    levelFeetAndPlinth(b, { B, D, hP });
    sizes(b, { B, D, z0: hP, H, tF: KITCHEN.tF });
    b.infoLine('Outside dimension', `${B} wide × ${D + KITCHEN.tF} deep (with front) × ${H + hP} high`);
    b.infoLine('Door', `${Math.round(door.x1 - door.x0)} wide, hinges ${door.side} (opens away from the corner); blank front ${Math.round(blind.x1 - blind.x0)} wide, of which ${p.fillerStrip - N / 2} visible as filler strip`);
    b.infoLine('Places', `the cabinet in the other leg (${D + KITCHEN.tF} deep with front) comes with its side against the blind front, ${p.fillerStrip} mm from the door; that cabinet also gets a filler strip so the fronts meet at right angles`);
    if (r.shelves) b.message('info', 'Tip: a carousel or LeMans swing-out unit makes the blind corner accessible; which then replaces the shelf.');
    common(p, b, { drawers: 0 });
    steps(b, p, { drawers: 0, kind: 'lower' });
  },
};

// ================= keukenblok: een rij onderkasten met werkblad =================
const WORKTOP = {
  oak27: { label: 'solid oak 27 mm, oiled (635 wide, up to 3620 long)', kind: 'worktop_oak', t: 27, deep: 620, maxL: 3620 },
  gluedPanel28: { label: 'glued pine 28 mm (glued laminated panel, 600 wide, up to 2400 long)', kind: 'gluedPanel_pine', t: 28, deep: 600, maxL: 2400 },
};
const END = [{ value: 'masonry', label: 'against the wall' }, { value: 'sideCheek', label: 'side panel to the floor' }, { value: 'sidePlinth', label: 'cabinet side + side plinth' }];
const FILL_WIDTHS = [600, 500, 450, 400, 300];

/** Kleinste aantal standaardkasten (300–600) dat precies R vult, de breedste eerst; null als dat niet kan. */
function fill(R) {
  if (R === 0) return [];
  const search = (rest, k, max) => {
    if (k === 0) return rest === 0 ? [] : null;
    for (const w of FILL_WIDTHS) if (w <= max && w <= rest) { const r = search(rest - w, k - 1, w); if (r) return [w, ...r]; }
    return null;
  };
  for (let n = 1; n <= 8; n++) { const r = search(R, n, 600); if (r) return r; }
  return null;
}

export const kitchenBlock = {
  id: 'kitchen-block', name: 'Kitchen: run of cabinets with worktop', sv: 'Köksskåp: köksrad med bänkskiva', category: 'Kitchen & dining', outside: false,
  description: 'A row of base cabinets in standard widths (sink cabinet, hob cabinet with pan drawers, the rest filled up) under one worktop of solid oak or glued pine, with side panels or side plinths at the open ends.',
  parameters: [
    { id: 'length', label: 'Cabinet run length (without side panels)', group: 'Dimensions', type: 'number', unit: 'mm', min: 1400, max: 3600, step: 50, defaultValue: 2400 },
    LOWER_HEIGHT, PLINTH,
    { id: 'sink', label: 'Sink cabinet 800 (sink in the worktop)', group: 'Layout', type: 'tick', defaultValue: true },
    { id: 'hob', label: 'Hob cabinet 600 with pan drawers', group: 'Layout', type: 'tick', defaultValue: true },
    { id: 'dishwasher', label: 'Dishwasher (next to the sink cabinet)', group: 'Layout', type: 'choice', defaultValue: 600, options: [{ value: 0, label: 'none' }, { value: 600, label: 'fully integrated 60 cm' }, { value: 450, label: 'fully integrated 45 cm (narrow)' }] },
    { id: 'worktop', label: 'Worktop', group: 'Material', type: 'choice', defaultValue: 'oak27', options: Object.entries(WORKTOP).map(([value, w]) => ({ value, label: w.label })) },
    { id: 'left', label: 'Left side', group: 'Finish', type: 'choice', defaultValue: 'masonry', options: END },
    { id: 'right', label: 'Right side', group: 'Finish', type: 'choice', defaultValue: 'sideCheek', options: END },
    ...COMMON,
  ],
  groups: () => ['planed'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const H = +p.height, D = KITCHEN.lowerDeep, hP = p.plinth, tF = KITCHEN.tF, wb = WORKTOP[p.worktop];
    // ---- indeling: spoelkast, vaatwasser, vulkast, kookplaatkast, overige vulkasten ----
    const vw = +p.dishwasher;
    const fixed = [...(p.sink ? [800] : []), ...(vw ? [vw] : []), ...(p.hob ? [600] : [])], sum = fixed.reduce((s, w) => s + w, 0);
    let L = p.length, rest = fill(L - sum);
    if (!rest) {
      let L2 = L; while (L2 > sum && !fill(L2 - sum)) L2 -= 50;
      if (!fill(L2 - sum)) { b.message('error', `Too short: sink cabinet, dishwasher and hob cabinet together are ${sum} mm.`, 'design'); L2 = sum; }
      if (L2 !== L) b.adjusted(`Length ${L2} mm (instead of ${L}): the row must consist of standard cabinets (300–600).`);
      L = L2; rest = fill(L - sum) ?? [];
    }
    const cabinets = [];
    if (p.sink) cabinets.push({ B: 800, ind: 'sink' });
    if (rest.length) cabinets.push({ B: rest[0], ind: rest[0] >= 400 ? 'drawerDoor' : 'door' });
    if (p.hob) cabinets.push({ B: 600, ind: 'drawers3' });
    for (const w of rest.slice(1)) cabinets.push({ B: w, ind: w >= 400 && cabinets.length % 2 === 0 ? 'drawerDoor' : 'door' });
    // vaatwasser tussen twee kasten (na de spoelkast): werkblad en montagebeugels hebben aan beide kanten een kast nodig
    if (vw && cabinets.length >= 2) cabinets.splice(1, 0, { B: vw, ind: 'dishwasher' });
    else if (vw) {
      b.adjusted(`No dishwasher: it must stand between two cabinets; in its place a cabinet ${vw} wide.`);
      cabinets.push({ B: vw, ind: 'door' });
    }
    // ---- kasten ----
    let x = -L / 2;
    const seams = [], legsX = [], zTop = hP + H, yv = -D / 2, ya = D / 2;
    let drawers = 0;
    const N = KITCHEN.seam;
    for (const [i, k] of cabinets.entries()) {
      const xc = x + k.B / 2, Bd = translated(b, { o: [xc, 0, 0] }), ind = LAYOUT[k.ind] ?? DISHWASHER;
      if (k.ind === 'dishwasher') {
        // nis zonder kast: het front zit op de deur van de vaatwasser, die met beugels onder het werkblad vastzit
        b.newOnesUnit();                                  // het front hangt aan het apparaat, niet aan de kasten
        b.begin(`Dishwasher front ${k.B - N} × ${H - N}`, 'front on the door of the fully integrated dishwasher, with the supplied screws');
        const fr = frontPanel(Bd, { x0: -k.B / 2 + N / 2, x1: k.B / 2 - N / 2, z0: hP, z1: zTop - N, y0: yv - tF, front: p.front, rail: 70, extra: { loose: 'on the dishwasher door (screws supplied)' } });
        Bd.hardware({ id: 'barHandle', pos: [0, yv - tF, fr.casing ? zTop - N - fr.rail / 2 : zTop - N - 50], n: [0, -1, 0], as: [1, 0, 0], size: [180, 12, 30], label: 'handle 160' });
        b.end();
        k.x0 = x; x += k.B;
        continue;
      }
      kitchenCabinet(Bd, { kind: 'lower', B: k.B, H, D, z0: hP, ...cabinetOptions(p), fronts: ind.fronts, hinge: i % 2 ? 'right' : 'left', shelves: 1 });
      const { xs } = levelFeetAndPlinth(Bd, { B: k.B, D, hP, plinth: false });
      legsX.push(...xs.map((v) => v + xc));
      drawers += ind.fronts.filter((f) => f.kind === 'drawer').length;
      k.x0 = x; x += k.B;
      if (i < cabinets.length - 1 && cabinets[i + 1].ind !== 'dishwasher') seams.push(x);
    }
    // kastverbinders: 2 per naad, door beide zijwanden
    for (const xn of seams) for (const z of [hP + 120, zTop - 120]) b.hardware({ id: 'cabinetConnector', pos: [xn, yv + 40, z], n: [1, 0, 0], as: [0, 0, 1], size: [20, 20, 38], label: 'cabinet connector', explanation: 'through both side panels (pre-drill Ø5), cabinets tight against each other' });
    const midSeam = seams.length ? seams.reduce((a, c) => (Math.abs(c) < Math.abs(a) ? c : a), seams[0]) : 0;
    // ---- plint (MDF 16, stukken ≤ 2400, naad bij een kastnaad) en eindafwerking ----
    const yPlinth = yv - tF + 60, end = { [-1]: p.left, [1]: p.right };
    const plinths = L > 2400 ? [[-L / 2, midSeam], [midSeam, L / 2]] : [[-L / 2, L / 2]];
    for (const [a, c] of plinths) plinthPiece(b, { x0: a, x1: c, y0: yPlinth, hP, clips: legsX.filter((v) => v > a + 20 && v < c - 20) });
    let xW0 = -L / 2, xW1 = L / 2;
    for (const s of [-1, 1]) {
      const xe = (s * L) / 2;
      if (end[s] === 'sideCheek') {
        b.begin(s < 0 ? 'Left side panel' : 'Right side panel', 'MDF 19 painted, from the floor to under the worktop, flush with the fronts; screwed from inside through the side panel');
        b.sheet({ name: 'Side panel', kind: 'mdf', thickness: 19, min: [s < 0 ? xe - 19 : xe, yv - tF, 2], max: [s < 0 ? xe : xe + 19, ya, zTop], remark: 'stands on the floor (2 mm felt), covers the adjustable legs and the plinth; edges R2' });
        for (const y of [yv + 60, ya - 80]) for (const z of [hP + 80, zTop - 80]) b.screw({ pos: [xe - s * 19, y, z], dir: [s, 0, 0], through: 19, receive: 19, insertion: 11, type: 'woodScrew', label: 'side panel–side panel (from inside)' });
        if (s < 0) xW0 -= 19; else xW1 += 19;
        b.end();
      } else if (end[s] === 'sidePlinth') {
        plinthPiece(b, { x0: yPlinth + 16, x1: ya - 2, y0: s < 0 ? xe : xe - 16, hP, clips: [], name: 'Side plinth', as: 'y' });
        b.glueLineStrokeLine([s < 0 ? xe + 8 : xe - 8, yPlinth + 16, 10], [s < 0 ? xe + 8 : xe - 8, yPlinth + 16, hP - 10]); b.glue(1);
        if (s < 0) xW0 -= 20; else xW1 += 20;
      }
    }
    // ---- werkblad (uit één stuk, of twee met werkbladverbinders boven een kastnaad) ----
    const LW = xW1 - xW0, yW0 = ya - wb.deep, seamsW = LW > wb.maxL ? [midSeam] : [];
    const limits = [xW0, ...seamsW, xW1], pieces = limits.slice(0, -1).map((a, i) => [a, limits[i + 1]]);
    const cutout = [];
    for (const k of cabinets) if (k.ind === 'sink' || (k.ind === 'drawers3' && p.hob)) cutout.push(`${k.ind === 'sink' ? 'sink bowl' : 'hob'} centred at ${Math.round(k.x0 + k.B / 2 - xW0)} mm from the left`);
    b.begin('Worktop', `${wb.label.replace(/ \(.*/, '')}; ${pieces.length > 1 ? 'two pieces with worktop connectors, ' : ''}screwed from below through the ties (slotted holes: the wood moves)`);
    for (const [a, c] of pieces) b.sheet({ name: 'Worktop', kind: wb.kind, thickness: wb.t, min: [a, yW0, zTop], max: [c, ya, zTop + wb.t], visible: 'upper', remark: `${wb.deep} deep (${Math.round(ya - yW0 - D - tF)} mm for the fronts); ${cutout.join('; ') || 'no cutouts'} (manufacturer's template); oil all round, also the underside and the cut-outs` });
    for (const k of cabinets.filter((k2) => k2.ind !== 'dishwasher')) for (const xx of [k.x0 + 60, k.x0 + k.B - 60]) for (const y of [yv + 50, ya - 50]) b.screw({ pos: [xx, y, zTop - 19], dir: [0, 0, 1], through: 19, receive: wb.t, insertion: wb.t - 8, type: 'woodScrew', label: 'rail–worktop (from below, slotted hole)' });
    for (const xn of seamsW) {
      for (const y of [yW0 + 100, (yW0 + ya) / 2, ya - 100]) b.hardware({ id: 'worktopConnector', pos: [xn, y, zTop], n: [0, 0, -1], as: [1, 0, 0], size: [150, 30, 20], label: 'worktop connector', explanation: 'in a routed recess on the underside, pulls the joint tight' });
      b.glueLineStrokeLine([xn, yW0 + 20, zTop + wb.t / 2], [xn, ya - 20, zTop + wb.t / 2]); b.glue(1);
    }
    b.end();
    // ---- maten en info ----
    b.size('front', [xW0, 0, zTop + wb.t], [xW1, 0, zTop + wb.t], 'h', 'upper', 0);
    b.size('front', [xW0, 0, 0], [xW0, 0, zTop + wb.t], 'v', 'left', 0);
    b.size('side', [0, yW0, zTop + wb.t], [0, ya, zTop + wb.t], 'h', 'upper', 0);
    b.infoLine('Cabinets', cabinets.map((k) => `${k.B} ${(LAYOUT[k.ind] ?? DISHWASHER).label.replace(/ \(.*|:.*/, '')}`).join(' | ') + ' (left → right)');
    b.infoLine('Worktop', `${Math.round(LW)} × ${wb.deep} × ${wb.t} mm; working height ${zTop + wb.t} mm${pieces.length > 1 ? `; joint above the cabinet joint at ${Math.round(seamsW[0] - xW0)} mm` : ''}`);
    if (vw) b.infoLine('Dishwasher', `recess ${vw} wide × ${H + hP} high (under the worktop), next to the sink cabinet: fully integrated model with recess height ${H + hP - 20}–${H + hP + 5}; vapour barrier strip under the worktop, brackets on the side walls of the neighbouring cabinets; make the plinth ${Math.max(0, hP - 20)} mm high at that point or use a model with a sliding hinge (door slides along the plinth)`);
    if (cutout.length) b.infoLine('Cut-outs', cutout.join('; ') + ': saw them with a jigsaw along the template of the hob/sink, edge ≥ 50 mm from the front, and oil the sawn edges (water!)');
    b.message('info', 'Worktop: solid wood moves with the seasons – screw it in slotted holes in the rails, leave 5 mm at the wall and oil it all round (also underneath and in the cut-outs) before installation.');
    common(p, b, { drawers });
    steps(b, p, { drawers, kind: 'lower', block: true });
  },
};

function sizes(b, { B, D, z0, H, tF }) {
  b.size('front', [-B / 2, 0, z0 + H], [B / 2, 0, z0 + H], 'h', 'upper', 0);
  b.size('front', [-B / 2, 0, 0], [-B / 2, 0, z0 + H], 'v', 'left', 0);
  if (z0) b.size('front', [B / 2, 0, 0], [B / 2, 0, z0], 'v', 'right', 0);
  b.size('side', [0, -D / 2 - tF, z0 + H], [0, D / 2, z0 + H], 'h', 'upper', 0);
}

function steps(b, p, { drawers, kind, flap = false, block = false }) {
  const pocket = p.connection === 'pocket';
  b.step('Have the sheets cut to size (cut list; the timber merchant cuts square and splinter-free) or cut them with a plunge saw and guide rail. Rout the groove 6 × 8 for the back panel in the sides, bottom and top.');
  b.step(pocket
    ? 'With the pocket-hole jig (set to 19 mm) drill the angled holes in the hidden side: underside of the bottom (and the fixed shelves), top of the rails and top panel. With a drilling jig drill the hole rows Ø5 for the shelf supports and the runners (32 system, 37 mm from the front).'
    : 'With a dowel jig drill the dowel holes Ø8 (12 deep in the face, 23 in the end grain) and with a drilling jig the hole rows Ø5 for the shelf supports and the runners (32 system, 37 mm from the front).');
  b.step(`${pocket ? 'Glue and screw' : 'Glue and dowel'} ${kind === 'lower' ? 'the base and the ties' : 'base and top'} between the side panels (clamps, right angle), slide the back with glue in the groove and check the diagonals. Let it dry overnight.`);
  if (p.front === 'casing') b.step('Framed fronts: cut stiles and rails from MDF 19, rout the groove 6 × 10 and the profile on the inner edge, dowel and glue the frame round the MDF 6 panel (dowels: no screw holes in the back of a front). Sand, primer and paint (see the message).');
  else b.step('Fronts: cut them to size, round over the edges (R2), shed, primer and paint (see the message).');
  if (kind !== 'upper') b.step(`Screw the levelling feet under the base, set the cabinet${block ? 's' : ''} level${block ? ', screw them together with cabinet connectors' : ''} and click the plinth on the clips.`);
  else b.step('Screw the hanging rail level onto the wall, hook the cabinet on with the cabinet hangers and adjust height and depth.');
  b.step(`Drill the cup holes Ø35 in the ${flap ? 'flap' : 'doors'}, press in the hinges, click them on the mounting plates and set the seams to 3 mm.${flap ? ' Screw the AVENTOS power units onto the side panels, clip the arms onto the flap and adjust the force until the flap stays in any position.' : ''}${drawers ? ' Screw the LEGRABOX runners onto the side panels, screw bottom and back into the sides, clip the drawers in and set the fronts on the front fixings (adjustable in height and sideways).' : ''} Screw on the handles (drilling jig).`);
  if (block) b.step('Oil the worktop all round, cut the cut-outs, lay it on the cabinets (5 mm from the wall) and screw it from below through the rails; fix the side panels from inside.');
}

export const designs = [baseCabinet, wallCabinet, highCabinet, cornerCabinet, kitchenBlock];
