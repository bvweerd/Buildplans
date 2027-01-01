// Steel parts of a house or deck: garden stairs, railing and veranda posts. Preliminary designs: they carry people or a roof, and
// nobody can see from a drawing how good a weld is. No sales price for these (steel that is sold for buildings: EN 1090).
import { footingSide } from '../../core/loads.js';
import { FROST } from '../../blocks/footings.js';
import { SNOW_ZONES, finishParameter, number } from '../../blocks/parameters.js';
import { reportPreliminary } from '../../blocks/permit.js';
import { bar, beamOf, choice, floorScrew, paintParameter, tubeSize, weldingDone, evenly, tubeStrength } from '../../blocks/steelFrame.js';
import { railingStrength, steelRailing } from '../../blocks/steelRailing.js';
import { FY, column } from '../../core/steel.js';

const base = { outside: true, welded: true, preliminary: true, fixMat: () => 'hotDipGalvanised' };
/** Everything that carries people: lighter tube bends too far under 1 kN on the handrail. */
const TUBE = '50x50x3';
const ce = (b) => b.message('warning', 'Welded steel that carries people or a roof: have the welds and the fixing checked by somebody qualified. If you sell it or make it for others, it falls under EN 1090 (CE marking).', 'preliminary');
const paint = (b) => b.step('Grind, degrease and prime on the same day, then two coats of metal paint, or have the bare frame hot-dip galvanised: drill vent holes first, a closed tube explodes in the zinc bath.');

// ---------- railing ----------
/** @type {import('../../types').Design} */
export const steelRailingDesign = {
  ...base, id: 'steelRailing', name: 'Steel railing for a deck or balcony', sv: 'Stålräcke till altan eller balkong', category: 'Decks, fences & paths',
  description: 'Slender railing with upright bars and a timber handrail, bolted to the outside of the deck. Preliminary design. You need to be able to weld.',
  parameters: [number('length', 'Length', 900, 5000, 2400), number('height', 'Height above the floor', 900, 1200, 1100, { hint: 'Sweden: at least 1100 mm beside a drop' }), number('edge', 'Height of the deck edge', 180, 300, 195, { step: 5 }), paintParameter(true), finishParameter('none')],
  groups: () => ['pressureTreated', 'steelTube', 'steelFlat', 'steelRod'],
  build(p, b) {
    const T = tubeSize(TUBE).t, X = p.length / 2, bays = Math.max(1, Math.ceil((p.length - T) / 1150)), x = X - T / 2, zp = -p.edge + 15;
    const r = steelRailing(b, { a: [-x, 0, 0], c: [x, 0, 0], h: p.height, tube: TUBE, bays, foot: () => zp });
    for (const [px] of r.posts) {
      // plate behind the post, against the edge of the deck; four bolts beside the post
      bar(b, { name: 'Fixing plate', section: '10x130', p: [px, T / 2 + 5, zp], q: [px, T / 2 + 5, -15], n: [0, 1, 0], remark: 'drill four holes Ø13 at 20 mm from the long edges' });
      for (const e of [-1, 1]) b.weld({ points: [[px + (e * T) / 2, T / 2, zp + 3], [px + (e * T) / 2, T / 2, -18]], a: 3, label: 'plate–post' });
      for (const e of [-1, 1]) for (const z of [zp + 25, -40]) {
        b.hole({ pos: [px + e * 45, T / 2, z], dir: [0, 1, 0], d: 13, L: 10, label: 'hole Ø13 for the bolt M12' });
        b.hardware({ id: 'galvBolt12x80', pos: [px + e * 45, T / 2, z], n: [0, -1, 0], as: [1, 0, 0], size: [19, 19, 8], label: 'bolt M12 × 80', explanation: 'right through the edge joist of 45 mm, with a wide washer inside; thicker joist: its thickness + 35 mm' });
      }
    }
    r.handrail();
    railingStrength(b, { tube: TUBE, span: r.span, free: p.height + 40 });
    const pull = (1.5 * Math.max(1000, 0.5 * r.span) * (p.height + 40)) / (p.edge - 80) / 1000;
    b.infoLine('Outside dimension', `${p.length} × ${p.height} mm above the floor`);
    b.infoLine('Pull on the two upper bolts of a post', `${pull.toFixed(1)} kN: the edge joist must be able to take that`);
    if (p.height < 1100) b.message('warning', 'Sweden (BBR): beside a drop of more than 0.5 m a railing on a deck or balcony is at least 1.1 m high; lower only along stairs (0.9 m).', 'permit.required');
    b.message('info', 'The bolts go right through an edge joist of at least 45 mm that is itself fixed to the joists with angle brackets: otherwise the joist twists and the railing hangs loose.');
    reportPreliminary(b); ce(b);
    b.size('front', [-X, 0, p.height], [X, 0, p.height], 'h', 'upper', 0); b.size('front', [-X, 0, 0], [-X, 0, p.height], 'v', 'left', 0); b.size('front', [-X, 0, zp], [-X, 0, 0], 'v', 'left', 1);
    b.size('front', [r.posts[0][0], 0, zp], [r.posts[1][0], 0, zp], 'h', 'lower', 0);
    weldingDone(b, { ...p, tube: TUBE }, { outside: true });
    b.step('Weld the railing flat on the floor: first the posts to the top rail, then the bottom rail, then the rods with a spacer of 96 mm. Weld the fixing plates on last, all in one plane.');
    paint(b);
    b.step('Hold the railing plumb against the edge of the deck, drill through and tighten the bolts. Screw the handrail from below through the top rail, and push hard against every post before anybody leans on it.');
  },
};

// ---------- garden stairs ----------
const GO = 280, TT = 45, TD = 295;
/** @type {import('../../types').Design} */
export const steelStairs = {
  ...base, category: 'Decks, fences & paths', id: 'steelStairs', name: 'Garden stairs with steel stringers', sv: 'Utomhustrappa med vangstycken av stål',
  description: 'Open stairs to a deck or terrace: two steel stringers with treads of treated timber, and a railing with a timber handrail on both sides. Preliminary design. You need to be able to weld.',
  parameters: [number('height', 'Total height', 500, 1300, 700, { hint: 'from the ground to the floor above' }), number('width', 'Width', 700, 1200, 900), paintParameter(true), finishParameter('none')],
  groups: () => ['pressureTreated', 'steelTube', 'steelFlat', 'steelRod'],
  build(p, b) {
    const T = tubeSize(TUBE).t, n = Math.max(2, Math.round(p.height / 172)), R = p.height / n, m = n - 1, Y = p.width / 2, BT = 5, BEAR = 100, slope = R / GO;
    // the nose of tread i (1 … m) lies at x = (i − 1)·GO, its top at i·R; the stringer touches the back of every bearer
    const U = [GO, 0, R], L = Math.hypot(GO, R), up = [-R / L, 0, GO / L], line = (x) => R - TT - BT + slope * (x - TD), xb = (i) => (i - 1) * GO + TD;
    const FT = 10, ys = [-1, 1].map((s) => s * (Y - T / 2)), drop = T * L / GO, x0 = xb(1) - (line(xb(1)) - drop / 2 - FT) / slope, x1 = m * GO + 17, mid = (x) => line(x) - drop / 2;
    for (const y of ys) {
      b.begin('Stringer', 'tube with a foot plate, a head plate and a bearer for every tread');
      bar(b, { name: 'Stringer', section: TUBE, p: [x0, y, FT], q: [x1, y, mid(x1)], n: [0, 1, 0], cutP: [0, 0, 1], cutQ: [1, 0, 0], weld: 'pq', label: 'stringer–plate' });
      const fl = drop / slope / 2, fp = Math.min(10, x0 - fl - 45);   // also under the front of the first tread
      bar(b, { name: 'Foot plate', section: '10x100', p: [fp, y, 5], q: [x0 + fl + 45, y, 5], n: [0, 0, 1], remark: 'drill two holes Ø11, before and behind the stringer' });
      bar(b, { name: 'Head plate', section: '10x100', p: [x1 + 5, y, mid(x1) - drop / 2 - 15], q: [x1 + 5, y, p.height - 35], n: [1, 0, 0], remark: 'reaches up against the edge joist; drill holes Ø13 at 35 and 105 mm from the upper end' });
      for (let i = 1; i <= m; i++) {
        const z = i * R - TT - BT, xe = xb(i), xf = (i - 1) * GO + 20;
        const yb = Math.sign(y) * (Y - BEAR / 2);   // half of it beside the stringer: there you can reach the screws from below
        bar(b, { name: 'Bearer', section: '5x100', p: [xf, yb, z + BT / 2], q: [xe, yb, z + BT / 2], n: [0, 0, 1], remark: 'drill four holes Ø6 in the half beside the stringer before welding' });
        b.weld({ points: [[xe, y - 22, z], [xe, y + 22, z]], a: 3, label: 'bearer–stringer' });
        const xu = xf + 12, low = Math.max(FT, line(xu + 4)), onPlate = low === FT;
        bar(b, { name: 'Bearer support', section: '8x50', p: [xu, y, low], q: [xu, y, z], n: [1, 0, 0], weld: 'q', a: 3, label: 'support–bearer', ...(onPlate ? {} : { remark: `lower end cut at ${Math.round((Math.atan(slope) * 180) / Math.PI)}°` }) });
        b.weld({ points: [[xu + 4, y - 22, low], [xu + 4, y + 22, low]], a: 3, label: onPlate ? 'support–foot plate' : 'support–stringer' });
      }
      b.end();
      for (const x of [x0 - fl - 23, x0 + fl + 23]) floorScrew(b, { pos: [x, y, FT], through: 10 });
      for (const z of [p.height - 70, p.height - 140]) {
        b.hole({ pos: [x1, y, z], dir: [1, 0, 0], d: 13, L: 10, label: 'hole Ø13 for the bolt M12' });
        b.hardware({ id: 'galvBolt12x80', pos: [x1, y, z], n: [-1, 0, 0], as: [0, 1, 0], size: [19, 19, 8], label: 'bolt M12 × 80', explanation: 'right through the edge joist of 45 mm, with a wide washer behind it; thicker joist: its thickness + 35 mm' });
      }
    }
    /** @type {(() => void)[]} */ const handrails = [];
    // railing outside the treads: the posts stand against the side of the stringer
    const tr = TUBE, Tr = T;
    for (const s of [-1, 1]) {
      const y = s * (Y + Tr / 2), xa = Math.max(45, x0 + 90), xc = Math.max(xa + 240, m * GO - 60), nose = (x) => R + slope * x, foot = (x) => mid(x) - drop / 2 + 2;
      const r = steelRailing(b, { a: [xa, y, nose(xa)], c: [xc, y, nose(xc)], h: 900, tube: tr, bays: Math.max(1, Math.ceil((xc - xa) / 1150)), foot, name: 'Stair railing', nose: 60 });
      handrails.push(r.handrail);
      for (const [x] of r.posts) for (const e of [-1, 1]) { const xe = x + (e * Tr) / 2; b.weld({ points: [[xe, s * Y, Math.max(foot(x) + 3, mid(xe) - drop / 2 + 3)], [xe, s * Y, mid(xe) + drop / 2 - 3]], a: 3, label: 'railing post–stringer' }); }
      if (s > 0) railingStrength(b, { tube: tr, span: r.span, free: 900 + R });
    }
    for (let i = 1; i <= m; i++) for (const k of [0, 1]) {
      const a = (i - 1) * GO + k * 150, z = i * R - TT;
      b.block({ name: 'Tread', section: '45x145', min: [a, -Y, z], max: [a + 145, Y, z + TT], visible: 'upper' });
      for (const y of ys) for (const u of k ? [35, 95] : [50, 115]) b.screw({ pos: [a + u, Math.sign(y) * (Y - (T + BEAR) / 2), z - BT], dir: [0, 0, 1], through: BT, receive: TT, insertion: 32, type: 'deckScrew', label: 'bearer–tread (from below)' });
    }
    for (let i = 1; i <= m; i++) {
      // child safety: a lath under the tread makes the opening smaller than 100 mm
      const a = (i - 1) * GO + 50, z = i * R - 2 * TT, e = Y - BEAR - 6;
      b.block({ name: 'Safety lath', section: '28x45', min: [a, -e, z], max: [a + 28, e, z + TT], remark: 'upright under the tread: opening ≤ 100 mm' });
      for (const y of [-e + 40, 0, e - 40]) b.screw({ pos: [a + 14, y, z], dir: [0, 0, 1], through: TT, receive: TT, insertion: 35, type: 'structuralScrew5', label: 'safety lath–tread (from below)' });
    }
    for (const add of handrails) add();
    const span = x1 - x0, st = beamOf(b, TUBE);
    // 3 kN/m² over the whole flight, or 2 kN on one tread (EN 1991-1-1, stairs); the slope counts through the level span
    b.bending({ name: 'Stringer (stairs full of people)', L: span, P: Math.max(2000 / 2, (0.625 * 3e-3 * p.width * span) / 2), consequence: 'high', ...st });
    b.bending({ name: 'Tread (200 kg in the middle)', L: p.width - T, t: TT, w: 145, n: 2, P: 2000, consequence: 'high' });
    const incline = Math.round(2 * R + GO);
    b.infoLine('Steps', `${n} rises of ${R.toFixed(0)} mm, going ${GO} mm (2 × rise + going = ${incline} mm)`);
    b.infoLine('Outside dimension (L × W × H)', `${Math.round(x1 + 10 - x0 + 45)} × ${p.width + 2 * Tr} × ${p.height} mm`);
    b.message('info', 'Stairs in Sweden (BFS 2024:9): openings between the treads at most 100 mm, hence the lath under every tread.');
    b.message('info', 'The head plates need an edge joist or beam that reaches at least 180 mm down from the floor above. Lower: bolt a second joist under it first.');
    b.message('info', 'Put the foot plates on a footing of concrete below the frost line or on a slab that does not move. Screw a strip of anti-slip or fine wire mesh on every tread: wet timber is slippery.');
    reportPreliminary(b); ce(b);
    b.size('front', [x0, 0, 0], [x1 + 10, 0, 0], 'h', 'lower', 0); b.size('front', [x1 + 10, 0, 0], [x1 + 10, 0, p.height], 'v', 'right', 0); b.size('front', [0, 0, 0], [0, 0, R], 'v', 'left', 0);
    b.size('side', [0, -Y, 0], [0, Y, 0], 'h', 'lower', 0);
    weldingDone(b, { ...p, tube: TUBE }, { outside: true });
    b.step('Draw the stairs full size on the floor: floor line, noses and stringer. Weld the first stringer on the drawing and the second as its mirror image, so all treads lie level.');
    b.step('Weld the railing flat on the floor and then with its posts against the outside of the stringer.');
    paint(b);
    b.step('Set the stringers at the right width, bolt the head plates through the edge of the deck and the foot plates to the concrete. Screw the treads and the laths under them from below.');
  },
};

// ---------- veranda posts ----------
/** @type {import('../../types').Design} */
export const steelVerandaPosts = {
  ...base, category: 'Decks, fences & paths', id: 'steelVerandaPosts', name: 'Steel posts with a beam for a veranda', sv: 'Stålstolpar med bärlina till veranda',
  description: 'Row of slim steel posts that carry a double timber beam under a veranda roof: half the width of timber posts. Preliminary design. You need to be able to weld.',
  parameters: [number('length', 'Length of the beam', 2000, 5000, 3600), number('height', 'Height under the beam', 2000, 2800, 2200), number('depth', 'Depth of the roof', 1500, 3500, 2500, { hint: 'from the house wall to the beam' }),
    { id: 'snow', label: 'Snow zone', group: 'Load', type: 'choice', defaultValue: '2.5', options: SNOW_ZONES }, choice('beam', 'Beam', 'Material', '45x195', [['45x195', '2 × 45 × 195 mm'], ['45x170', '2 × 45 × 170 mm'], ['45x145', '2 × 45 × 145 mm']]), paintParameter(true), finishParameter('none')],
  groups: () => ['pressureTreated', 'steelTube', 'steelFlat'],
  build(p, b) {
    const section = '50x50x3', T = 50, H = p.height, X = p.length / 2, [bt, bh] = p.beam.split('x').map(Number), over = 250, fy = FY[tubeStrength(b, section).grade], st = tubeStrength(b, section);
    // snow on a flat roof (μ 0.8) and 0.5 kN/m² for the roof itself; the beam carries half of the depth and the eaves
    const q = (0.8 * Number(p.snow) + 0.5) * 1e-3 * (p.depth / 2 + 300), ok = (n) => { const s = (p.length - 2 * over) / (n - 1), M = (1.5 * q * s * s) / 8; return M / ((2 * bt * bh ** 2) / 6) <= 11 && (5 * q * s ** 4) / (384 * 8000 * ((2 * bt * bh ** 3) / 12)) <= s / 250; };
    let n = 2; while (n < 8 && !ok(n)) n++;
    const xs = evenly(-X + over, X - over, (p.length - 2 * over) / (n - 1) + 0.01, n - 1), s = xs[1] - xs[0];
    for (const x of xs) {
      b.begin('Post', 'tube with a foot plate and a head plate with two ears for the beam');
      bar(b, { name: 'Foot plate', section: '10x100', p: [x - 90, 0, 5], q: [x + 90, 0, 5], n: [0, 0, 1], remark: 'drill a hole Ø11 at 25 mm from both ends' });
      bar(b, { name: 'Post', section, p: [x, 0, 10], q: [x, 0, H - 10], n: [1, 0, 0], weld: 'pq', label: 'post–plate', remark: 'saw the ends dead square' });
      bar(b, { name: 'Head plate', section: '10x100', p: [x, -bt - 10, H - 5], q: [x, bt + 10, H - 5], n: [0, 0, 1] });
      for (const e of [-1, 1]) bar(b, { name: 'Ear', section: '8x50', p: [x, e * (bt + 4), H], q: [x, e * (bt + 4), H + 110], n: [0, 1, 0], weld: 'p', a: 3, label: 'ear–head plate', sides: e < 0 ? [0, 1, 3] : [1, 2, 3], remark: 'drill a hole Ø11 at 65 mm from the lower end' });
      b.end();
      for (const e of [-1, 1]) floorScrew(b, { pos: [x + e * 65, 0, 10], through: 10 });
      b.bolt({ pos: [x, -bt - 8, H + 65], dir: [0, 1, 0], clamp: 2 * bt + 16, d: 10, label: 'ear–beam' });
    }
    b.begin('Beam', 'two planks with their crowns up, screwed together');
    for (const e of [0, 1]) b.block({ name: 'Beam plank', section: p.beam, min: [-X, e ? 0 : -bt, H], max: [X, e ? bt : 0, H + bh] });
    for (const x of evenly(-X + 60, X - 60, 450)) for (const f of [0.25, 0.75]) b.screw({ pos: [x + (xs.some((v) => Math.abs(v - x) < 45) ? 60 : 0) * (x < 0 ? 1 : -1), f < 0.5 ? -bt : bt, H + bh * f], dir: [0, f < 0.5 ? 1 : -1, 0], through: bt, receive: bt, insertion: 35, type: 'structuralScrew5', label: 'beam plank–beam plank' });
    b.end();
    const N = q * s * (n > 2 ? 1.25 : (s / 2 + over) / s), side = Math.max(300, footingSide(N / 1000)), foot = side > 300 ? (side / 1000) ** 2 * 0.1 : 0;
    b.article('formTube300', Math.ceil(n * (FROST + 0.05) * 10) / 10, 'one per post, 1.1 m deep; Ø300, so the screws stay clear of the edge');
    b.article('concreteBag', Math.ceil(n * (Math.PI * 0.15 ** 2 * (FROST + 0.05) + foot) * 87), 'for the footings with their foot, 1.1 m deep; more where the frost goes deeper');
    b.infoLine('Footing per post', `a foot of at least ${side} × ${side} mm, cast in one with the tube (bearing capacity of the ground 100 kN/m²)`);
    b.bending({ name: 'Beam (snow and roof)', L: s, t: bh, w: bt, n: 2, P: 0.625 * q * s, consequence: 'high' });
    b.steelCase(column({ name: 'Post (snow and roof, buckling)', N, h: H, tube: st.tube, fy }));
    b.size('front', [-X, 0, H + bh], [X, 0, H + bh], 'h', 'upper', 0); b.size('front', [-X, 0, 0], [-X, 0, H], 'v', 'left', 0); b.size('front', [xs[0], 0, 0], [xs[1], 0, 0], 'h', 'lower', 0);
    b.infoLine('Outside dimension (L × W × H)', `${p.length} × ${2 * bt + 20} × ${H + bh} mm`);
    b.infoLine('Posts', `${n} posts, ${Math.round(s)} mm apart, ${(N / 1000).toFixed(1)} kN each with a full load of snow`);
    b.message('info', 'These posts only carry straight down. The roof itself has to be held sideways by the wall of the house, and tied down against wind lifting it. Keep the foot plates above the paving, so they can dry.');
    reportPreliminary(b); ce(b);
    weldingDone(b, { ...p, tube: TUBE }, { outside: true });
    b.step('Weld the plates on the posts with the post upright in a square, and the ears with an offcut of the beam between them.');
    paint(b);
    b.step('Stand the posts plumb on their footings, prop them both ways, lift the beam in the ears with two people and bolt it. Take the props away only when the roof is on and tied to the house.');
  },
};
