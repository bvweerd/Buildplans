// Hoek-loungebank buiten (loungehörna) in steigerhout-stijl.
// - Twee zitdelen in L-vorm op zitframes: palen 70×70 (ook de pootjes) náást doorlopende langsregels met slotbouten,
//   kop- en dwarsregels 45×70 ertussen; de frames onderling en aan de armkasten met bouten door de palen.
// - Rugwand: rechte buitenwand (planken op hoeklatten 45×45) met daarvoor een schuin rugpaneel
//   (planken op schuine rugstijlen); afdekplank erover.
// - Armleuningkasten over de volle diepte (tot achter); zitting en rugwand zitten ertussen.
// - Hoek: doorlopend zitvlak, lage kussenopslag of een opslagkubus tot bovenaan de rugleuning.
// - Optioneel kussenopslag onder de zitdelen: vaste achterste plank + scharnierende deksels.
// Alle zichtvlakken worden van binnenuit vastgeschroefd, door hoekbalkjes/palen/regels heen.
// Assen: de hoek van de rugwanden ligt in de oorsprong; kant A loopt naar −x en zit naar voren (−y),
// kant B loopt naar −y en zit naar links (−x). Per kant wordt gebouwd in (u, v): u langs de kant,
// v = diepte vanaf de achterkant; voor B zijn u en v verwisseld.
import { parseSize } from '../core/catalogue.js';
import { inside, norm } from '../core/geo.js';
import { axes, cornerCleat, cornerBlock, componentAt, panel, fasten, distribution } from '../blocks/basis.js';
import { screwType } from '../blocks/parameters.js';
import { lid, gripHole, hinge } from '../blocks/lid.js';
import { slattedBase, rail } from '../blocks/frame.js';
import { cushionParameter, cushionRow } from '../blocks/cushions.js';
import { distributeBoards } from '../blocks/distribute.js';
import { finishParameter, fixMatParameter, number, speciesParameter, WOOD_OUTSIDE } from '../blocks/parameters.js';

/** Langere langsregels 45 × 70 krijgen een tussenpaal (mm). */
const MID_POST = 1170;

const MAT = { treated: WOOD_OUTSIDE.treated, spruce: { ...WOOD_OUTSIDE.spruce, label: 'Untreated spruce (stain/oil)' } };

export const cornerLoungeBench = {
  id: 'cornerLoungeBench',
  category: 'Garden & patio',
  name: 'Outdoor corner lounge sofa',
  sv: 'Loungehörna / hörnsoffa utomhus',
  outside: true,
  description: 'L-shaped corner bench in scaffold-board style: armrest boxes over the full depth, angled backrest in front of a straight back wall, closed front. In the corner a seat, a low cushion storage or a storage cube up to the top of the back; optional cushion storage under the seat. All boards screwed from inside.',
  parameters: [
    cushionParameter(),
    number('lengthA', 'Long side length', 1800, 3600, 2700, { hint: 'outside dimension, including corner and armrest' }),
    number('lengthB', 'Short side length', 1500, 3200, 2200, { hint: 'outside dimension, including corner and armrest' }),
    number('depth', 'Depth (incl. back wall)', 750, 1000, 880, { hint: 'seat depth = depth − back wall' }),
    number('seatHeight', 'Seat height (timber)', 300, 450, 350, { hint: '+ ± 10 cm cushion' }),
    number('backHeight', 'Back wall height', 600, 900, 740),
    { id: 'backAngle', label: 'Backrest angle', group: 'Dimensions', type: 'number', unit: '°', min: 5, max: 20, step: 1, defaultValue: 12, hint: 'from vertical' },
    { id: 'armrest', label: 'Armrest boxes at the ends', group: 'Dimensions', type: 'tick', defaultValue: true },
    number('armHeight', 'Armrest height', 450, 750, 560, { isVisible: (p) => p.armrest }),
    { id: 'corner', label: 'Angle', group: 'Storage', type: 'choice', defaultValue: 'seating', options: [{ value: 'seating', label: 'Continuous seat' }, { value: 'storage', label: 'Low cushion storage (lid = seat)' }, { value: 'cube', label: 'Storage cube up to the top of the back' }] },
    { id: 'storageSeat', label: 'Cushion storage under the seats', group: 'Storage', type: 'tick', defaultValue: false, hint: 'fixed rear board, hinge the lids' },
    speciesParameter(MAT),
    { id: 'board', label: 'Boards', group: 'Material', type: 'choice', defaultValue: '28x145', options: [{ value: '28x145', label: '28 × 145 (decking board, pressure-treated)' }, { value: '22x145', label: '22 × 145 (panelling, spruce)' }, { value: '45x145', label: '45 × 145 (sturdy, scaffold-board look)' }] },
    fixMatParameter('stainless_a2'),
    finishParameter('woodOil'),
  ],
  groups: (p) => MAT[p.material].groups,

  build(p, b) {
    const ok = (m) => !!b.cat.searchSection?.(m, b.groups);
    let board = p.board;
    if (!ok(board)) {
      const alt = ['28x145', '22x145', '45x145'].find(ok);
      if (alt) { b.adjusted(`Boards ${board.replace('x', '×')} do not exist in ${MAT[p.material].label.toLowerCase()}: ${alt.replace('x', '×')} used.`); board = alt; }
    }
    const { t: tc, w: wP } = parseSize(board);
    const P70 = '70x70', REG = '45x95', REG70 = '45x70', HL = '45x45';
    const La = p.lengthA, Lb = p.lengthB, D = p.depth, Hz = p.seatHeight, Hr = p.backHeight;
    const arm = p.armrest, corner = p.corner ?? 'seating', cube = corner === 'cube', cornerStorage = corner === 'storage', seatStorage = !!p.storageSeat;
    const al = (p.backAngle ?? 12) * Math.PI / 180, tA = Math.tan(al), cA = Math.cos(al), sA = Math.sin(al);
    const zr1 = Hz - tc;                                   // bovenkant zitframe
    // afdekplanken: kies de smalste doorsnede die breed genoeg is
    const chooseKap = (w) => { const m = [board, '45x170', '45x195', '45x220'].find((x) => ok(x) && parseSize(x).w >= w - 2) ?? '45x195'; const d = parseSize(m); const rip = d.w - w > 2 ? w : undefined; return { size: m, t: d.t, b: rip ?? d.w, rip }; };
    // rugwand: buitenplanken [0, tc], hoeklatten [tc, tc+45], schuine stijlen 70 + rugplanken tc
    const vTop = tc + 45 + (70 + tc) / cA;                 // voorkant rugplank bovenaan
    const kap = chooseKap(vTop + 20), ovC = (kap.b - vTop) / 2, hTop = Hr - kap.t;
    const vF = (z) => vTop + (hTop - z) * tA;              // voorkant rugplanken op hoogte z
    const vS = vF(zr1) - tc / cA;                          // begin zitting (onder de onderste rugplank)
    const v0 = vF(zr1) - (tc + 70) / cA;                   // achterkant zitframe (onder de rugstijlen)
    const v1 = D - tc;                                     // voorkant zitframe (achter de voorbekleding)
    const wA = 2 * tc + 95;                                // armkast: 2 planken + 2 × 45 hoeklat + 5
    const kapA = chooseKap(wA + 10);
    let Ha = arm ? Math.max(p.armHeight, Hz + 120) : 0;
    if (arm && p.armHeight < Hz + 120) b.adjusted(`Armrest raised to ${Ha} mm (at least 12 cm above the seat).`);
    if (arm && Ha > hTop - 60) { Ha = Math.floor(hTop - 60); b.adjusted(`Armrest lowered to ${Ha} mm: at least 6 cm below the top of the backrest.`); }
    const error = [];
    if (arm && Ha < Hz + 120) error.push('Back wall too low for armrests: make it higher or go without armrests.');
    if (v1 - vS < 450) error.push(`Seat depth too small (${Math.round(v1 - vS)} mm): larger depth or a less sloping back.`);
    if (zr1 - 95 < 150) error.push('Seat height too low for the seat frame.');
    if (hTop - Hz < 250) error.push('Back wall too low: at least 25 cm above the seat.');
    const endZ = (L) => (arm ? L - wA : L - tc);          // einde zitframe / zitting
    const uStart = cube ? D : D - tc;
    if (endZ(La) - uStart < 350 || endZ(Lb) - uStart < 350) error.push(`Too short for this depth${arm ? ' and armrests' : ''}: at least ${Math.ceil(uStart + 350 + (arm ? wA : tc))} mm per side.`);
    if (error.length) { for (const f of error) b.message('error', f); b.abort(); return; }

    // ---- lokale assen per kant: u langs de kant, v = diepte vanaf de achterkant (B: u en v verwisseld) ----
    const AX = [false, true].map((sw) => axes(b, { u: sw ? [0, -1, 0] : [-1, 0, 0], v: sw ? [-1, 0, 0] : [0, -1, 0] }));
    const AA = (sw) => AX[sw ? 1 : 0];
    const P = (sw, u, v, z) => AA(sw).p(u, v, z);           // punt
    const R = (sw, u, v, z) => AA(sw).d(u, v, z);           // richting
    const counter = { lids: 0 };
    const block = (sw, name, size, a, c, extra = {}) => AA(sw).block(name, size, a, c, extra);
    const screw = (sw, pos, dir, o) => AA(sw).screw(pos, dir, o);
    const ext = (sw, d, as) => AA(sw).extent(d, as);
    const support = (pt, except) => componentAt(b, pt, except);
        // liggende planken in het vlak v = vFace (plank aan de dv-kant), van binnenuit geschroefd door wat erachter zit
    const lying = (sw, name, u0, u1, vFace, dv, z0, z1, label) => panel(AA(sw), { name, size: board, s: [u0, u1], r: [z0, z1], surface: vFace, side: dv, label, extra: { ripCuts: 1 } });
    // staande planken in het vlak u = uFace (plank aan de du-kant), even breed (elke plank op een balkje), van binnenuit
    const standing = (sw, name, v0s, v1s, uFace, du, z0, z1, label) => panel(AA(sw).sub({ u: [0, 1, 0], v: [1, 0, 0] }), { name, size: board, s: [z0, z1], r: [v0s, v1s], surface: uFace, side: du, direction: 'standing', distribution: 'equal', label, extra: { ripCuts: 1 } });

    const k = { AA, D, HL, Ha, Hr, Hz, La, Lb, P, P70, R, REG, REG70, arm, block, cA, endZ, ext, hTop, cornerStorage, kap, kapA, cube, lying, ok, ovC, board, sA, screw, standing, support, tA, tc, counter, v0, v1, vF, vS, vTop, wA, wP, seatStorage, zr1 };
    Object.assign(k, makeSeatFrame(p, b, k));
    Object.assign(k, makeBase(p, b, k));
    Object.assign(k, makeSeating(p, b, k));
    Object.assign(k, makeBackPanel(p, b, k));
    Object.assign(k, makeArmBox(p, b, k));
    Object.assign(k, cornerBuildUp(p, b, k));
    Object.assign(k, flanksBuildUp(p, b, k));
    strengthAndInfo(p, b, k);
  },
};

/**
 * Maakt frame(): het zitframe van één kant. Palen 70 × 70 staan náást de regels en zitten er met slotbouten M10 aan
 * (rugleuning-les: geen lange schroef in de kopse kant). De achterste langsregel loopt over de volle lengte aan de
 * buitenkant (de schuine rugstijlen staan erop), de achterpalen erbinnen; de voorpalen staan in het vlak van de
 * voorbekleding, de voorste langsregel erachter. Kopregels binnen de eindpalen (kopBuiten: buiten, met de palen 45 naar
 * binnen – het begin van het hoekframe, waar de korte kant tegenaan komt). Kop- en dwarsregels sluiten met twee
 * schroeven 5 × 100 door de langsregel aan (T-verbinding, geen schroef door een paal).
 */
function makeSeatFrame(p, b, k) {
  const { AA, P, P70, R, REG, REG70, block, v0, v1, zr1 } = k;
  const zL = zr1 - 42.5;                                  // hoogte van de bouten langsregel–paal
  const zs70 = [zr1 - 52, zr1 - 18];
  const vA = [v0 + 45, v0 + 115], vV = [v1 - 70, v1];     // achterpaal binnen de achterste langsregel, voorpaal in het vlak van de voorkant
  const T = { through: 45, receive: 300, insertion: 55, type: 'structuralScrew5' };
  const frame = (sw, name, u0, u1, { cross = /** @type {'auto' | number[]} */ ('auto'), vSupport = null, headOutside = false } = {}) => {
    const A = AA(sw);
    // onder deksels ligt de voorkant 70 lager (de klamphoogte): de dekselklampen lopen over de voorste langsregel en de
    // voorregel door tot vóór, zodat ook de voorste dekselplank op een klamp geschroefd is; die langsregel is 45 × 95,
    // of 45 × 70 als hij anders op de bodemlatten komt (lage zitting)
    const dk = vSupport !== null, dz = dk ? 70 : 0, hL = dk && zr1 - dz - 95 >= 85 + (k.tl ?? 45) ? 95 : 70;
    b.begin(name, `posts 70×70 next to the rails with carriage bolts M10; long rails 45×70${hL === 95 ? '/95' : ''}, end and cross rails 45×70; seat boards screwed from below`);
    const pS = headOutside ? [u0 + 45, u0 + 115] : [u0, u0 + 70], kS = headOutside ? [u0, u0 + 45] : [u0 + 70, u0 + 115];
    const pE = [u1 - 70, u1], kE = [u1 - 115, u1 - 70];
    // kopBuiten: een dwarsregel direct binnen de palen, zodat de zitplanken daar niet vrij uitsteken
    const kc0 = headOutside ? pS[1] + 22.5 : (kS[0] + kS[1]) / 2, kc1 = (kE[0] + kE[1]) / 2;
    const betweenU = cross === 'auto' ? (() => { const n = Math.max(0, Math.ceil((kc1 - kc0) / 600) - 1); return Array.from({ length: n }, (_, i) => kc0 + ((i + 1) * (kc1 - kc0)) / (n + 1)); })() : cross;
    const ucs = cross === 'auto' && headOutside ? [kc0, ...betweenU] : betweenU;
    // tussenpalen (> 1170: verder haalt een C14-regel 45 × 70 de 100 kg niet): onder deksels midden onder de naad, anders naast de dwarsregel
    const between = u1 - u0 > MID_POST ? betweenU.map((uc) => (vSupport !== null ? [uc - 35, uc + 35] : [uc + 22.5, uc + 92.5])) : [];
    const posts = [pS, ...between, pE].sort((x, y) => x[0] - y[0]);
    for (const [a, c] of posts) for (const [va, vc] of [vA, vV]) block(sw, 'Leg', P70, [a, va, 0], [c, vc, zr1]);
    // langsregels over de volle lengte, met een slotbout door elke paal (achter: kop aan de achterkant; voor: kop binnen,
    // moer verzonken in de paal achter de voorbekleding)
    block(sw, 'Long rail', REG70, [u0, v0, zr1 - 70], [u1, v0 + 45, zr1]);
    block(sw, 'Long rail', hL === 95 ? REG : REG70, [u0, v1 - 115, zr1 - dz - hL], [u1, v1 - 70, zr1 - dz]);
    for (const [a, c] of posts) {
      const u = a === u0 ? a + 45 : c === u1 ? c - 45 : (a + c) / 2;   // ≥ 4·d van de kopse kant van de regel
      b.bolt({ pos: P(sw, u, v0, zL), dir: R(sw, 0, 1, 0), clamp: 115, d: 10, label: 'long rail–post' });
      b.bolt({ pos: P(sw, u, v1 - 115, zL - dz), dir: R(sw, 0, 1, 0), clamp: 115, d: 10, label: 'long rail–post (nut countersunk)' });
    }
    // voorregel 45 × 70 plat tussen de voorpalen, tegen de voorste langsregel: draagt de voorste zitplank en de bovenkant
    // van de voorbekleding; van achteren door de langsregel geschroefd (overlap, geen kopse kant)
    for (let i = 0; i + 1 < posts.length; i++) {
      const a = posts[i][1], c = posts[i + 1][0]; if (c - a < 30) continue;
      block(sw, 'Front rail', REG70, [a, v1 - 70, zr1 - dz - 45], [c, v1, zr1 - dz], { remark: 'flat, between the front posts' });
      const n = Math.max(2, Math.ceil((c - a) / 300) + 1);
      for (let j = 0; j < n; j++) b.screw({ pos: P(sw, a + 30 + (j * (c - a - 60)) / (n - 1), v1 - 115, zr1 - dz - 22.5), dir: R(sw, 0, 1, 0), through: 45, receive: 70, insertion: 45, type: 'structuralScrew5', label: 'long rail–front rail (from behind)' });
    }
    // kopregels: achter met twee schroeven door de achterste langsregel (T-verbinding), voor ook (onder deksels ligt hij
    // op de verlaagde voorkant en loopt hij door tot de voorbekleding); twee korte schroeven in elke paal ernaast
    for (const [[a, c], [pa]] of [[kS, pS], [kE, pE]]) {
      rail(A, { name: 'End rail', size: REG70, from: [a, v0 + 45, zr1 - 70], to: [c, dk ? v1 : v1 - 115, zr1], along: 'v', ends: dk ? [[v0, 1]] : [[v1 - 70, -1], [v0, 1]], zs: zs70, ...T, label: 'long rail–end rail' });
      const [u, du] = pa > a ? [a, 1] : [c, -1];
      for (const v of dk ? [v0 + 60, v0 + 100, v1 - 55, v1 - 15] : [v0 + 60, v0 + 100]) b.screw({ pos: P(sw, u, v, zr1 - 18), dir: R(sw, du, 0, 0), through: 45, receive: 70, insertion: 35, type: 'structuralScrew5', label: 'end rail–post' });
    }
    // steunregel onder de vaste achterste zitplank, tussen de kopregels
    if (vSupport !== null) rail(A, { name: 'Support rail', size: REG, from: [kS[1], vSupport, zr1 - 95], to: [kE[0], vSupport + 45, zr1], ends: [[kS[0], 1], [kE[1], -1]], zs: zs70, ...T, label: 'end rail–support rail' });
    const dv0 = vSupport !== null ? vSupport + 45 : v0 + 45;
    // onder deksels geen dwarsregels: elk deksel ligt met zijn klampen op de steunlat en de verlaagde voorkant
    if (!dk) for (const uc of ucs) rail(A, { name: 'Cross rail', size: REG70, from: [uc - 22.5, dv0, zr1 - 70], to: [uc + 22.5, v1 - 115, zr1], along: 'v', ends: [[v1 - 70, -1], [vSupport !== null ? vSupport : v0, 1]], zs: zs70, ...T, label: 'rail–cross rail' });
    if (vSupport !== null) {
      // doorlopend hoekbalkje achter de (hoge) steunregel, bovenkant gelijk: de vaste achterste zitplank wordt daar
      // van onderaf door geschroefd – geen lange schroef door de steunregel (na de dwarsregels monteren)
      cornerCleat(A, { name: 'Support rail corner cleat', u0: kS[1], u1: kE[0], v: vSupport, side: -1, z: zr1, receive: 45, label: 'corner cleat–support rail (+ glue)' });
    }
    b.end();
    return { sw, u0, u1, ud: ucs, posts, kS, kE, vSupport };
  };
  return { frame };
}

/** Maakt bodem() voor een opslagvak en vanOnder() voor schroeven van onderaf in een plank. */
function makeBase(p, b, k) {
  const { AA, HL, block, ext, ok, screw, v0, v1 } = k;
  const lat = ['28x70', '22x95', '45x70'].find(ok) ?? '45x70', { t: tl, w: wl } = parseSize(lat);
  // bodem: twee doorlopende bodemregels náást de palen (achter tegen de achterpalen, voor achter de voorpalen), elk met
  // twee schroeven per paal; latten per vak tussen de palen
  const base = (sw, { u0, u1, posts }) => {
    for (const vv of [v0, v1 - 115]) {
      block(sw, 'Bottom rail', HL, [u0, vv, 40], [u1, vv + 45, 85]);
      for (const [a, c] of posts) for (const du of [-15, 15]) screw(sw, [(a + c) / 2 + du, vv, 62.5], [0, 1, 0], { through: 45, receive: 70, insertion: 35, type: 'structuralScrew5', label: 'bottom rail–post' });
    }
    const pl = [...posts].sort((x, y) => x[0] - y[0]);
    for (let i = 0; i + 1 < pl.length; i++) {
      const a0 = pl[i][1], a1 = pl[i + 1][0];
      if (a1 - a0 < 80) continue;
      slattedBase(AA(sw), { size: lat, u: [a0, a1], v: [v0, v1 - 70], z: 85, rails: [v0 + 22.5, v1 - 92.5], label: 'bottom slat–bottom rail' });
    }
  };

  // schroef van onderaf door de ondergrond (regel/klamp) omhoog in een plank met bovenkant zTop
  const fromLower = (sw, u, v, zTop, thickness, d, label) => {
    const [zl] = ext(sw, d, 'z'), through = zTop - thickness - zl, ins = Math.max(9, thickness - 6);
    if (through <= 0 || through > 75) return;                 // alleen door een regel/balkje van hooguit ± 70 (geen lange schroeven)
    screw(sw, [u, v, zl], [0, 0, 1], { through, receive: thickness, insertion: ins, type: screwType(through + ins), label: `${label} (from below)` });
  };
  return { base, lat, tl, fromLower };
}

/** Maakt zitting(), deksels() en de steunlatten onder de dekselklampen. */
function makeSeating(p, b, k) {
  const { AA, D, HL, Hz, P, R, block, board, screw, tc, counter, v1, vS, fromLower, wP, zr1 } = k;
  const vPl = distributeBoards(vS, D, wP, 5, 60);           // zelfde verdeling over de diepte overal
  const vStrip = vPl[0].a1;                               // vaste achterste plank (scharnierlijn)
  const vSupport = vStrip - 45;
  const fixedOnesSeat = (sw, u0, u1, boards = vPl) => {
    const every = boards.map((q) => block(sw, 'Seat board', board, [u0, q.a0, zr1], [u1, q.a1, Hz], { visible: 'upper', rip: q.rip, ripCuts: 1, remark: 'round the edges' }));
    for (const q of boards) fasten(b, { r0: q.a0, r1: q.a1, s0: u0, s1: u1, rear: (x, v) => P(sw, x, v, zr1 - 6), rOf: AA(sw).vOf, place: (x, v, d) => fromLower(sw, x, v, Hz, tc, d, 'seat board–frame'), except: every });
    return every;
  };
  // deksels tussen u0 en u1, achterrand vB (na de vaste plank); n = aantal (zelfde verdeling als de dwarsregels van het frame)
  const lids = (sw, u0, u1, vB, kMin = -Infinity, kMax = Infinity, n = Math.max(1, Math.ceil((u1 - u0) / 1000))) => {
    const w = (u1 - u0 - (n - 1) * 5) / n, lidSpans = [];
    for (let i = 0; i < n; i++) {
      const a = u0 + i * (w + 5), c = a + w;
      b.begin('Cushion storage lid', 'seat boards on ledges; hinges on the fixed rear board');
      const kl = [Math.max(a + 60, kMin), Math.min(c - 60, kMax) - 45]; if (c - a > 800) kl.splice(1, 0, (a + c) / 2 - 22.5);
      lid(AA(sw), { size: board, s: [a, c], boards: vPl.slice(1), surface: zr1, ledges: kl, kv: [vB + 5, v1 - 5] });
      gripHole(AA(sw), { pos: [(a + c) / 2, D - 40, Hz], L: tc, double: false });
      // twee scharnieren bovenop over de naad met de vaste achterste plank
      const vdir = R(sw, 0, 1, 0);
      for (const u of [a + 100, c - 100]) hinge(b, { pos: P(sw, u, vB + 2.5, Hz), n: [0, 0, 1], as: vdir, hingeAxis: R(sw, 1, 0, 0), explanation: 'cushion storage lids on the fixed rear seat board' });
      b.end();
      lidSpans.push([a, c]); counter.lids++;
    }
    return lidSpans;
  };
  // steunlatten waarop de dekselklampen rusten: op de voorste langsregel en de steunregel
  const supportLaths = (sw, a0, a1, vB) => {
    if (a1 - a0 < 60) return;
    for (const [vv, dv] of [[vB, -1]]) {                 // voor liggen de klampen op de verlaagde langsregel en voorregel
      block(sw, 'Support batten', HL, [a0, vv, zr1 - 115], [a1, vv + 45, zr1 - 70]);
      const n = Math.max(2, Math.ceil((a1 - a0) / 400) + 1);
      for (let i = 0; i < n; i++) screw(sw, [a0 + 20 + (i * (a1 - a0 - 40)) / (n - 1), dv > 0 ? vv : vv + 45, zr1 - 92.5], [0, dv, 0], { through: 45, receive: 45, insertion: 30, type: 'structuralScrew5', label: 'support batten–rail' });
    }
  };
  return { lids, supportLaths, vPl, vSupport, vStrip, fixedOnesSeat };
}

/** Maakt rugwand(): rechte buitenwand, schuin rugpaneel, kopschot en afdekplank. */
function makeBackPanel(p, b, k) {
  const { AA, HL, Hr, Hz, P, block, cA, ext, hTop, kap, lying, ovC, board, sA, screw, support, tA, tc, v0, vF, vTop, wP, zr1 } = k;
  const backPanel = (sw, { uOutside0, uLat0, uStile0, uBack0, uEnd, uKap0, uKap1 }) => {
    b.begin(`Back panel ${sw ? 'B' : 'A'}`, `outer wall on corner battens, back panel on angled stiles (${p.backAngle ?? 12}°), capping board`);
    const uLast = uEnd - tc - 45;
    const n = Math.max(2, Math.ceil((uLast - uStile0) / 600) + 1);
    const us = Array.from({ length: n }, (_, i) => uStile0 + (i * (uLast - uStile0)) / (n - 1));
    const lat = uLat0 < uStile0 - 45 ? [uLat0, ...us] : us;
    for (const u of lat) block(sw, 'Back wall corner batten', HL, [u, tc, 0], [u + 45, tc + 45, hTop], { role: 'backCarrier' });
    lying(sw, 'Rear back cladding', uOutside0, uEnd, tc, -1, 50, hTop, 'back board–corner batten');
    // schuine stijlen
    const zb = zr1, vFb = vF(zb) - tc / cA;
    for (const u of us) {
      const poly = [[u, vFb - 70 / cA, zb], [u, vFb, zb], [u, vF(hTop) - tc / cA, hTop], [u, tc + 45, hTop]];
      b.part({ name: 'Back stile (angled)', role: 'backCarrier', section: '45x70', poly: poly.map((q) => P(sw, ...q)), n: P(sw, 1, 0, 0), as: norm(P(sw, 0, -sA, cA)), length: (hTop - zb) / cA + 70 * tA, angleA: p.backAngle ?? 12, angleB: p.backAngle ?? 12, remark: 'both ends cut horizontally' });
      const rs = support(P(sw, u + 22.5, v0 + 22.5, zb - 10), []), zl = rs ? ext(sw, rs, 'z')[0] : 0;
      const ins = Math.min(45, 100 - (zb - zl));            // schroef hooguit 100 mm
      if (rs && ins >= 25) for (const dv of [-10, 10]) screw(sw, [u + 22.5, v0 + 22.5 + dv, zl], [0, 0, 1], { through: zb - zl, receive: 100, insertion: ins, type: screwType(zb - zl + ins), label: 'seat frame–back stile (from below)' });
      if (lat.includes(u)) {
        // vulklos (wig) tussen hoeklat en schuine stijl; schuin door stijl en klos in de hoeklat
        const h = 150;
        b.part({ name: 'Packing block', role: 'backCarrier', section: '45x45', poly: [[u, tc + 45, hTop], [u, tc + 45, hTop - h], [u, tc + 45 + h * tA, hTop - h]].map((q) => P(sw, ...q)), n: P(sw, 1, 0, 0), as: [0, 0, 1], length: h, remark: `wedge ${p.backAngle ?? 12}°, glue` });
        screw(sw, [u + 22.5, tc + 45 + 30, hTop], norm([0, -0.45, -0.89]), { through: 67, receive: 45, insertion: 33, type: 'structuralScrew5', label: 'back stile–packing block–corner batten (angled, + glue, under the capping board)' });
        b.glue(1);
      }
    }
    // rugplanken in het schuine vlak; onderkant net boven de zitting
    const s0 = tc * tA, s1 = (hTop - Hz) / cA;
    const F = (s) => [vF(Hz) - s * sA, Hz + s * cA];
    const nB = [0, -cA, -sA];                             // van de voorkant de plank in (naar achter-onder)
    for (const q of distributeBoards(s0, s1, wP, 3, 60)) {
      const [va, za] = F(q.a0), [vc, zc] = F(q.a1);
      const ua = typeof uBack0 === 'function' ? uBack0(za) : uBack0, uc = typeof uBack0 === 'function' ? uBack0(zc) : uBack0;
      const poly = [[ua, va, za], [uEnd - tc, va, za], [uEnd - tc, vc, zc], [uc, vc, zc]];
      b.part({ name: 'Back board', visible: 'front', section: board, poly: poly.map((x) => P(sw, ...x)), n: P(sw, ...nB), as: P(sw, 1, 0, 0), length: uEnd - tc - Math.min(ua, uc), rip: q.rip, ripCuts: q.rip ? 1 : 0, remark: 'round the edges' });
      const sm = (q.a0 + q.a1) / 2, ds = q.a1 - q.a0 >= 70 ? [-(q.a1 - q.a0) / 4, (q.a1 - q.a0) / 4] : [0];
      for (const u of us) for (const d of ds) {
        const [vm, zm] = F(sm + d);
        screw(sw, [u + 22.5, vm + nB[1] * (tc + 70), zm + nB[2] * (tc + 70)], [0, cA, sA], { through: 70, receive: tc, insertion: tc - 6, type: 'structuralScrew5', label: 'back board–stile (from behind, before assembly)' });
      }
    }
    // kopschot: sluit de rugwand af boven de zitting (staande planken, voorkant volgt de schuinte)
    const zK0 = Hz, topV = (v) => Math.max(zK0, Math.min(hTop, hTop + (vTop - v) / tA));
    const uK = uEnd - tc;
    for (const q of distribution(tc, vF(zK0), wP, 3, 'equal')) {
      const pts = [[q.a0, zK0], [q.a1, zK0]];
      if (q.a1 > vTop && q.a0 < vTop) pts.push([q.a1, topV(q.a1)], [vTop, hTop]); else pts.push([q.a1, topV(q.a1)]);
      pts.push([q.a0, topV(q.a0)]);
      for (let i = pts.length - 1; i > 0; i--) if (Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]) < 0.5) pts.splice(i, 1);   // ontaarde hoekpunten weg
      const kp = b.part({ name: 'Back wall end panel', section: board, poly: pts.map(([v, z]) => P(sw, uK, v, z)), n: P(sw, 1, 0, 0), as: [0, 0, 1], length: hTop - zK0, rip: q.a1 - q.a0 < wP - 0.01 ? q.a1 - q.a0 : undefined, ripCuts: 1, remark: 'top angled to follow the backrest' });
      const found = new Map();
      for (let vv = q.a0 + 10; vv <= q.a1 - 10; vv += 5) for (const zz of [zK0 + 40, zK0 + 120, Math.min(topV(vv), hTop) - 100, Math.min(topV(vv), hTop) - 35]) {
        if (zz < zK0 + 20) continue;
        const d = support(P(sw, uK - 6, vv, zz), [kp]); if (d?.role !== 'backCarrier') continue;   // hoeklat, schuine rugstijl of vulklos
        if (!inside(d, P(sw, uK - 20, vv, zz), -8)) continue;
        const l = found.get(d) ?? []; l.push([vv, zz]); found.set(d, l);
      }
      for (const [d, every] of found) {
        // de twee punten die het verst uit elkaar liggen
        let best = [every[0]], dist = 0;
        for (const a of every) for (const c of every) { const h = Math.hypot(a[0] - c[0], a[1] - c[1]); if (h > dist) { dist = h; best = [a, c]; } }
        for (const [vv, zz] of (dist >= 20 ? best : [every[0]])) { const [a] = ext(sw, d, 'u'); screw(sw, [a, vv, zz], [1, 0, 0], { through: uK - a, receive: tc, insertion: tc - 6, type: 'structuralScrew5', label: 'end panel–corner batten/stile (from inside)' }); } }
    }
    // afdekplank
    block(sw, 'Capping board', kap.size, [uKap0, -ovC, hTop], [uKap1, vTop + ovC, Hr], { visible: 'upper', rip: kap.rip, ripCuts: kap.rip ? 1 : 0, remark: 'round the edges, end angled' });
    // afdekplank van onderaf: een hoekklos naast elke hoeklat, in de hoeklat en omhoog in de afdekplank
    for (const u of lat) {
      const toward = u + 90 <= uEnd - tc - 2 && !lat.some((x) => x > u && x < u + 95) ? 1 : -1;
      const ku = toward > 0 ? u + 45 : u - 45;
      if (ku < uKap0 + 5 || ku + 45 > uKap1 - 5) continue;
      cornerBlock(AA(sw), { from: [ku, tc, hTop - 70], to: [ku + 45, tc + 45, hTop], size: '45x45', targets: [{ dir: [-toward, 0, 0], thickness: 45, label: 'block–corner batten' }, { dir: [0, 0, 1], thickness: kap.t, label: 'block–capping board' }] });
    }
    b.end();
    return { us, lat };
  };
  return { backPanel };
}

/** Maakt armkast(): de armleuningkast over de volle diepte. */
function makeArmBox(p, b, k) {
  const { AA, D, HL, Ha, P, R, block, ext, kapA, board, screw, standing, support, tc, v0, wA, wP, zr1 } = k;
  const armBox = (sw, L) => {
    const u0 = L - wA, hA = Ha - kapA.t, ui = u0 + tc, uo = L - tc - 45;
    b.begin(`Armrest ${sw ? 'B' : 'A'}`, 'box with corner cleats 45×45 and rails; boards screwed from inside');
    for (const uu of [ui, uo]) for (const vv of [tc, D - tc - 45]) block(sw, 'Corner cleat', HL, [uu, vv, 0], [uu + 45, vv + 45, hA]);
    for (const uu of [ui, uo]) for (const z0 of [120, hA - 45]) {
      rail(AA(sw), { name: 'Arm rail', size: HL, from: [uu, tc + 45, z0], to: [uu + 45, D - tc - 45, z0 + 45], along: 'v', ends: [[tc, 1], [D - tc, -1]], through: 45, zs: [z0 + 22.5], insertion: 45, type: 'structuralScrew5', label: 'corner cleat–arm rail' });
    }
    standing(sw, 'Outer arm cladding', 0, D, L - tc, 1, 50, hA, 'outer arm board–corner cleat/rail');
    const insidePl = standing(sw, 'Inner arm cladding', tc, D - tc, u0 + tc, -1, 50, hA, 'inner arm board–corner cleat/rail');
    for (const [vv, dv, name] of /** @type {[number, number, string][]} */ ([[D - tc, 1, 'Front arm cladding'], [tc, -1, 'Rear arm cladding']])) {
      const pl = block(sw, name, board, [u0, dv > 0 ? vv : vv - tc, 50], [L - tc, dv > 0 ? vv + tc : vv, hA], { rip: wA - tc < wP - 0.01 ? wA - tc : undefined, ripCuts: 1 });
      for (const uu of [ui, uo]) for (const z of [140, hA - 100]) { const farOff = dv > 0 ? vv - 45 : vv + 45; void pl; screw(sw, [uu + 22.5, farOff, z], [0, dv, 0], { through: 45, receive: tc, insertion: tc - 6, type: 'woodScrew', label: `${name.toLowerCase()}–corner cleat (from inside)` }); }
    }
    block(sw, 'Armrest', kapA.size, [u0, -10, hA], [L + 10, D + 15, Ha], { visible: 'upper', rip: kapA.rip, ripCuts: kapA.rip ? 1 : 0, chamfer: { direction: R(sw, 0, 1, 0), size: 15 }, remark: 'round over the top; front chamfered 15 mm' });
    for (const uu of [ui, uo]) for (const f of [0.15, 0.5, 0.85]) screw(sw, [uu + 22.5, tc + 45 + f * (D - 2 * tc - 90), hA - 45], [0, 0, 1], { through: 45, receive: kapA.t, insertion: Math.max(9, kapA.t - 6), type: 'structuralScrew5', label: 'arm rail–armrest (from below)' });
    b.end();
    // zitframe aan de armkast: door de eindpaal en de binnenplank in hoekbalkje / armregel
    // v midden op een binnenplank (niet in een spleet)
    const atBoard = (v) => { const pl = insidePl.map((d) => ext(sw, d, 'v')).find(([a, c]) => v >= a + 8 && v <= c - 8); return pl ? v : (() => { const q = insidePl.map((d) => ext(sw, d, 'v')).sort((x, y) => Math.abs((x[0] + x[1]) / 2 - v) - Math.abs((y[0] + y[1]) / 2 - v))[0]; return Math.min(Math.max(v, q[0] + 10), q[1] - 10); })(); };
    // slotbout M10 door de eindpaal van het zitframe, de binnenplank en het hoekbalkje (voor) of de armregel (achter);
    // moer aan de binnenkant van de kast (vóór de afdekplank erop gaat)
    for (const [v, z] of [[atBoard(D - tc - 22.5), Math.min(200, zr1 - 85)], [atBoard(v0 + 80), 142.5]]) if (support(P(sw, ui + 22.5, v, z), []) && support(P(sw, u0 - 35, v, z), [])) b.bolt({ pos: P(sw, u0 - 70, v, z), dir: R(sw, 1, 0, 0), clamp: 70 + tc + 45, d: 10, label: 'seat frame–armrest box' });
  };
  return { armBox };
}

/** Opbouw van de hoek: hoekframe of opslagkubus. */
function cornerBuildUp(p, b, k) {
  const { AA, D, HL, Hr, La, Lb, P, R, REG70, block, base, frame, screw, cornerStorage, cube, lat, lying, ovC, board, supportLaths, tc, tl, v0, v1, vSupport, vStrip, wP, seatStorage, zr1 } = k;
  const flanks = [{ sw: false, L: La }, { sw: true, L: Lb }];
  let C = null;
  // ---- hoek ----
  if (cube) {
    const hK = Hr - tc;
    b.begin('Storage cube', 'cube up to the top of the back with corner cleats 45×45; boards from inside, lid on top');
    for (const x of [tc, D - tc - 45]) for (const y of [tc, D - tc - 45]) block(false, 'Cube corner cleat', HL, [x, y, 0], [x + 45, y + 45, hK]);
    for (const y of [tc, D - tc - 45]) for (const z0 of [40, hK - 45]) {
      rail(AA(false), { name: 'Cube rail', size: HL, from: [tc + 45, y, z0], to: [D - tc - 45, y + 45, z0 + 45], ends: [[tc, 1], [D - tc, -1]], through: 45, zs: [z0 + 22.5], insertion: 40, type: 'structuralScrew5', label: 'corner cleat–cube rail' });
    }
    lying(false, 'Cube wall', 0, D, tc, -1, 50, hK, 'cube board–corner cleat');
    lying(true, 'Cube wall', tc, D, tc, -1, 50, hK, 'cube board–corner cleat');
    lying(true, 'Cube wall', tc, D, D - tc, 1, 50, hK, 'cube board–corner cleat');
    lying(false, 'Cube wall', tc, D - tc, D - tc, 1, 50, hK, 'cube board–corner cleat');
    slattedBase(AA(false), { size: lat, u: [tc + 45, D - tc - 45], v: [tc, D - tc], z: 85, rails: [tc + 22.5, D - tc - 22.5], label: 'bottom slat–cube rail' });
    b.end();
    b.begin('Cube lid', 'boards on two ledges; hinges at the back on the outer wall');
    const kl = [tc + 60, D - tc - 60 - 45];
    const nL = Math.ceil((D + 2 * ovC + 5) / (wP + 5) - 1e-6), wL = (D + 2 * ovC - (nL - 1) * 5) / nL;   // gelijke planken: ook de buitenste liggen op de klampen
    const lidPl = Array.from({ length: nL }, (_, i) => ({ a0: -ovC + i * (wL + 5), a1: -ovC + i * (wL + 5) + wL, rip: wL < wP - 0.01 ? wL : undefined }));
    lid(AA(false), { size: board, s: [-ovC, D + ovC], boards: lidPl, surface: hK, ledges: kl, kv: [tc + 50, D - tc - 50] });
    b.end();
    gripHole(AA(false), { pos: [D / 2, D + ovC - 45, Hr], L: Hr - hK });
    for (const u of [D / 4, (3 * D) / 4]) hinge(b, { pos: P(false, u, -ovC + 40, Hr), n: [0, 0, 1], as: R(false, 0, 1, 0), hingeAxis: R(false, 1, 0, 0), explanation: 'cube lid, at the back' });
    b.infoLine('Storage cube', `${Math.round(D - 2 * tc)} × ${Math.round(D - 2 * tc)} × ${Math.round(hK - 85 - tl)} mm inside`);
  } else {
    // kopregel aan het begin buiten de palen: daar staan de schuine rugstijlen van de korte kant op, en de achterpalen
    // van de korte kant vallen precies tegen de palen van het hoekframe
    C = frame(false, cornerStorage ? 'Corner frame (storage)' : 'Corner frame', v0, v1, { cross: cornerStorage ? [] : 'auto', vSupport: cornerStorage ? vSupport : null, headOutside: true });
    if (cornerStorage) {
      // steunregel aan de B-kant (onder de vaste plank van B in de hoek)
      // ligt vóór op de verlaagde langsregel en voorregel, van onderaf door de voorregel geschroefd
      rail(AA(false), { name: 'Support rail', size: REG70, from: [vSupport, vStrip, zr1 - 70], to: [vStrip, v1, zr1], along: 'v', ends: [[vSupport, 1]], through: 45, insertion: 55, type: 'structuralScrew5', zs: [zr1 - 52, zr1 - 18], label: 'rail–support rail' });
      for (const du of [-12, 12]) screw(false, [(vSupport + vStrip) / 2 + du, v1 - 35, zr1 - 115], [0, 0, 1], { through: 45, receive: 70, insertion: 45, type: 'structuralScrew5', label: 'front rail–support rail (from below)' });
      supportLaths(false, vStrip, C.kE[0], vStrip);
      base(false, C);
      if (!seatStorage) {                                  // tussenwanden naar de zitframes
        lying(false, 'Storage partition', v0, v1, v1, 1, 50, zr1, 'partition–corner frame');
        lying(true, 'Storage partition', v0, v1, v1, 1, 50, zr1, 'partition–corner frame');
      }
    }
  }
  return { flanks, cornerFrame: C };
}

/** Per kant: zitframe, rugwand, voorkant, zitting en armleuning. */
function flanksBuildUp(p, b, k) {
  const { AA, D, Hz, P, R, arm, armBox, base, lids, endZ, ext, frame, cornerStorage, cornerFrame, cube, lying, ovC, board, backPanel, sA, screw, support, supportLaths, tA, tc, v0, v1, vF, vPl, vS, vSupport, vStrip, vTop, fixedOnesSeat, wA, flanks, seatStorage, zr1 } = k;
  const fStart = cube || (cornerStorage && !seatStorage) ? D : D - tc;
  // eerste paal [a, c] (u) × [va, vc] (v) aan wat er vóór zit (u < a): zoek de onderdelen op de lijn; eindigt die in een
  // regel of paal, dan een slotbout M10 door alles (kop in de paal, moer verzonken); zit er alleen een wand voor, dan van
  // de andere kant (binnen de opslag) twee schroeven door de wand in de paal
  const couple = (sw, [a, c], va, vc) => {
    for (let v = (va + vc) / 2, n = 0; n < 9; n++, v = (va + vc) / 2 + (n % 2 ? 1 : -1) * Math.ceil(n / 2) * 5) {
      const z0 = 150, stack = [];
      let t = 0;
      while (t < 160) {
        const d = support(P(sw, a - t - 5, v, z0), []); if (!d) break;
        const [lo] = ext(sw, d, 'u'); if (a - lo <= t) break;
        stack.push({ d, thickness: a - lo - t }); t = a - lo;
      }
      if (!stack.length) continue;
      // boutgat in elk onderdeel ≥ 20 mm van een zijkant en ≥ 40 mm van een kopse kant (een lang deel langs v)
      let o0 = va + 20, o1 = vc - 20;
      for (const { d } of stack) { const [la, lc] = ext(sw, d, 'v'), m = lc - la > 100 ? 40 : 20; o0 = Math.max(o0, la + m); o1 = Math.min(o1, lc - m); }
      if (stack[stack.length - 1].thickness >= 40 && o1 >= o0 && t <= 140) {
        const vb = (o0 + o1) / 2, zs = zr1 - 140 >= 210 ? [z0, zr1 - 140] : [z0];
        for (const z of zs) if (support(P(sw, a - t + 10, vb, z), [])) b.bolt({ pos: P(sw, c, vb, z), dir: R(sw, -1, 0, 0), clamp: c - a + t, d: 10, label: 'seat frame–corner (nut countersunk)' });
        return;
      }
      if (stack.length === 1 && t <= 45) {
        for (const z of [z0, zr1 - 100]) screw(sw, [a - t, v, z], [1, 0, 0], { through: t, receive: c - a, insertion: 45, type: screwType(t + 45, true), label: 'wall–seat frame (from inside)' });
        return;
      }
    }
  };
  for (const { sw, L } of flanks) {
    const u1 = endZ(L);
    let ucs = /** @type {'auto' | number[]} */ ('auto'), lidSpans = null;
    if (seatStorage) {
      const a = D, n = Math.max(1, Math.ceil((u1 - a) / 1000)), w = (u1 - a - (n - 1) * 5) / n;
      ucs = Array.from({ length: n - 1 }, (_, i) => a + (i + 1) * (w + 5) - 2.5);
      lidSpans = [a, u1];
    }
    const fr = frame(sw, `Seat frame ${sw ? 'B' : 'A'}`, fStart, u1, { cross: ucs, vSupport: seatStorage ? vSupport : null });
    // zitframe aan de hoek (hoekframe, tussenwand of kubus): door de eerste palen
    for (const [va, vc] of [[v0 + 45, v0 + 115], [v1 - 70, v1]]) couple(sw, fr.posts[0], va, vc);
    // rugwand
    const uEnd = arm ? L - wA : L;
    backPanel(sw, {
      uOutside0: cube ? D : sw ? tc : 0,
      uLat0: cube ? D : sw ? tc + 45 : tc,
      uStile0: cube ? D : vF(zr1) + 10,
      uBack0: cube ? D : sw ? (z) => vF(z) + 3 + tc * sA * tA : tc + 45,   // speling zodat de schuine planken in de hoek niet overlappen
      uEnd,
      uKap0: cube ? D + ovC : sw ? vTop + ovC : -ovC,
      uKap1: arm ? uEnd + 10 : L + ovC,
    });
    // voorkant
    b.begin(`Front ${sw ? 'B' : 'A'}`, 'horizontal boards, screwed from inside through the posts');
    lying(sw, 'Front cladding', cube ? D : sw ? D : D - tc, u1 + (arm ? 0 : tc), v1, 1, 50, zr1, 'front board–post');
    b.end();
    // zitting
    const uZ0 = cube ? D : sw ? (cornerStorage ? vStrip + 3 : D) : vS;
    if (!seatStorage && !cornerStorage) fixedOnesSeat(sw, uZ0, u1);
    else {
      // vaste achterste plank over de hele lengte, rest vast of deksels
      fixedOnesSeat(sw, uZ0, u1, [vPl[0]]);
      const parts = [];
      if (!sw && cornerStorage) parts.push({ a: vStrip + 3, c: D - 2.5, lid: true, cornerBay: true });
      else if (!sw && !cube) parts.push({ a: vS, c: D, lid: false });
      if (seatStorage) parts.push({ a: lidSpans[0] + (parts.length ? 2.5 : 0), c: lidSpans[1], lid: true });
      else parts.push({ a: D, c: u1, lid: false });
      for (const dl of parts) {
        if (!dl.lid) { fixedOnesSeat(sw, dl.a, dl.c, vPl.slice(1)); continue; }
        if (dl.cornerBay) { lids(false, dl.a, dl.c, vStrip, vStrip + 5, cornerFrame.kE[0] - 5); continue; }
        lids(sw, dl.a, dl.c, vStrip, fr.kS[1] + 5, fr.kE[0] - 5, fr.ud.length + 1);
        supportLaths(sw, fr.kS[1], fr.kE[0], vStrip);
        base(sw, fr);
      }
    }
    if (arm) armBox(sw, L);
  }
  if (!arm) for (const { sw, L } of flanks) {
    panel(AA(sw).sub({ u: [0, 1, 0], v: [1, 0, 0] }), { name: 'End cladding', size: board, s: [tc, v1], r: [50, Hz], surface: L - tc, side: 1, label: 'end board–post/corner batten', extra: { ripCuts: 1 } });
  }
  return { fStart };
}

/** Sterkte, maten, info en bouwstappen. */
function strengthAndInfo(p, b, k) {
  const { D, Ha, Hr, Hz, La, Lb, P, arm, cA, endZ, fStart, hTop, cornerStorage, cube, sA, tc, counter, v0, v1, vF, vS, vStrip, wP, flanks, seatStorage } = k;
  const span = Math.min(600, Math.max(...flanks.map(({ L }) => (endZ(L) - fStart - 185) / Math.max(1, Math.ceil((endZ(L) - fStart - 185) / 600)))));
  b.bending({ name: 'Seat board (person 100 kg on 2 boards)', L: span, t: tc, w: wP, n: 2, P: 1000 });
  b.bending({ name: 'Cross rail 45×70 (person 100 kg)', L: v1 - v0 - 160, t: 70, w: 45, n: 1, P: 1000 });   // tussen de langsregels
  if (!seatStorage) {                                      // langsregels 45×70 tussen de poten (tussenpoten vanaf TUSSENPAAL)
    const Ll = Math.max(...flanks.map(({ L }) => { const l = endZ(L) - fStart; return l > MID_POST ? 600 : l - 140; }));
    b.bending({ name: 'Long rail 45×70 (person 100 kg)', L: Ll, t: 70, w: 45, n: 1, P: 1000 });
  }
  if (seatStorage || cornerStorage) {
    b.bending({ name: 'Lid board between the ledges (person 100 kg)', L: 1000 / 2 - 60, t: tc, w: wP, n: 2, P: 1000 });
    b.bending({ name: 'Lid ledge (person 100 kg)', L: v1 - 115 - vStrip, t: 70, w: 45, n: 1, P: 1000 });
  }

  // ---- maten, info, stappen ----
  b.size('front', P(false, 0, 0, 0), P(false, La, 0, 0), 'h', 'lower', 0);
  b.size('front', P(false, 0, 0, 0), P(false, 0, 0, Hr), 'v', 'left', 0);
  b.size('front', P(false, La, 0, 0), P(false, La, 0, Hz), 'v', 'right', 0);
  if (arm) b.size('front', P(false, La, 0, 0), P(false, La, 0, Ha), 'v', 'right', 1);
  b.size('side', P(false, 0, 0, 0), P(false, 0, Lb, 0), 'h', 'lower', 0);
  b.size('upper', P(false, 0, 0, 0), P(false, La, 0, 0), 'h', 'upper', 0);
  b.size('upper', P(false, 0, 0, 0), P(false, 0, Lb, 0), 'v', 'left', 0);
  b.size('upper', P(false, La, 0, 0), P(false, La, D, 0), 'v', 'right', 0);
  const zd = Math.round(D - vS);
  b.infoLine('Outside dimension', `${La} × ${Lb} mm, depth ${D}, back ${Hr} mm`);
  b.infoLine('Seat', `${Hz} mm timber (+ cushion ± 100 mm), seat depth ${zd} mm, backrest ${p.backAngle ?? 12}° angled`);
  if (p.cushions && p.cushions !== 'none') for (const [sw, ua, ub] of [[false, cube ? D : vS, endZ(La)], [true, D, endZ(Lb)]]) {
    cushionRow(b, { mark: p.cushions, length: ub - ua, depth: D - vF(Hz + 100) - 5, as: P(sw, 1, 0, 0), label: sw ? 'short side' : 'long side',
      seat: (u, v) => P(sw, ua + u, D - v, Hz), nBack: P(sw, 0, cA, sA),
      back: (u, s2) => { const z = Hz + s2 * cA; return P(sw, ua + u, vF(z), z); } });
  }
  b.infoLine('Cushions', `seat long side ${Math.round(endZ(La) - (cube ? D : vS))} × ${zd}, short side ${Math.round(endZ(Lb) - D)} × ${zd} mm; back cushions ± ${Math.round((hTop - Hz) / cA)} mm high`);
  if (counter.lids) b.infoLine('Cushion storage', `${counter.lids} lid(s) with hand hole; bottom of slats with gaps (water drains away)`);
  b.message('info', 'Set the bench on tiles or rubber feet. All boards are screwed from inside through corner cleats, posts and rails: no screw heads on the outside. Bring the cushions inside or into the storage when it rains.');
  b.step('Cut posts, rails, corner cleats, angled back stiles (both ends horizontal) and boards; round over visible edges and sand.');
  b.step('Make the seat frames: long rails over the full length, the posts next to them with a carriage bolt M10 (at the front and the end the nut countersunk: pre-drill Ø 30), end rails inside the end posts (carriage bolt through the rear post), cross rails every max. 60 cm with two screws 5 × 100 through the long rail' + (seatStorage || cornerStorage ? '; for the storage a support rail under the fixed rear board and support battens for the lids.' : '.'));
  if (cube) b.step('Build the storage cube: four corner cleats with rails, screw the walls from inside through the cleats, slats as the bottom, lid with two ledges and hinges at the back.');
  b.step('Set the frames in an L, level, and bolt them together and to the corner through the posts.');
  b.step('Back wall: screw the rear boards from inside onto the corner battens. Make the back panel flat on the workbench: back boards from behind onto the angled stiles. Set the panel on the seat frame (screw from below) and skew-screw it into the corner battens; end panel on, capping board from below via blocks.');
  if (arm) b.step('Armrest boxes (full depth): corner cleats with rails, boards from inside; box with carriage bolts through the end post to the seat frame (nut inside the box), capping board on top.');
  b.step('Screw the front cladding from inside through the posts (bottom board 5 cm clear of the ground).');
  b.step('Screw the seat boards from below through the rails' + (counter.lids ? '; lids: boards on ledges, with two hinges on the fixed rear board.' : '.'));
}
