// Closed bicycle shed for 2 to 6 bikes: framed walls with upright tongue-and-groove boards, a mono-pitch roof falling to the
// rear, doors over almost the whole front and no floor or threshold, so the bikes roll straight in from paving. A floor anchor
// in its own concrete footing at the back takes the chain. Sizes follow the handlebars and the length of the bikes; neighbours
// stand a little forward and back, so the handlebars overlap (spacing at least 450 mm).
// Axes: x = width, y = depth (front −), z up; 0 = paving.
import { axes, distribution } from '../../blocks/basis.js';
import { fits } from '../../blocks/beam.js';
import { framedDoor } from '../../blocks/door.js';
import { footings } from '../../blocks/footings.js';
import { leanRoof } from '../../blocks/leanRoof.js';
import { finishParameter, fixMatParameter, snowParameter, speciesParameter, WIND_QP, WOOD_OUTSIDE_PANEL } from '../../blocks/parameters.js';
import { reportPermit } from '../../blocks/permit.js';
import { casingBoards, smallFrame, studs, uprightBoards } from '../../blocks/smallWall.js';
import { strapCrosses } from '../../blocks/strapBracing.js';
import { rafterLoad } from '../../core/loads.js';
import { rad } from '../../core/geo.js';
import { bendingStrength } from '../../core/strength.js';
import { template } from '../../language.js';

const S = 45, TB = 20, ZW = 45, PITCH = 14, DOOR = 1650, OVF = 200, OVR = 100;
/** Strength under snow, outdoors. */
const SNOW = (h) => ({ fmd: bendingStrength({ t: h, w: S, duration: 'medium', serviceClass: 3, outdoor: true }) });
const KV = { groups: ['structural'] }, TREATED = { groups: ['pressureTreated'] };

function sizes(p) {
  const bar = +p.handlebar, spacing = Math.max(450, bar - 200), inside = Math.ceil((bar + (p.bikes - 1) * spacing + 100) / 10) * 10, deep = +p.bikeLength + 150;
  const X = inside / 2 + S, Y = deep / 2 + S, a = rad(PITCH), ta = Math.tan(a), ca = Math.cos(a);
  // one pair of doors up to about two metres of opening, else two pairs with a post between them
  const one = 2 * X - 190 <= 2000;
  const openings = (one ? [[-X + 95, X - 95]] : [[-X + 95, -115], [115, X - 95]]).map(([u0, u1]) => ({ u0, u1, z0: ZW, z1: ZW + DOOR, door: true }));
  // rafters and the load on them (N/mm, characteristic): closer together in the high snow zones
  const xs = studs(-X, X, +p.snow > 3 ? 450 : 600), sp = xs[1] - xs[0], rafterL = (2 * Y - S) / ca;
  const q = rafterLoad({ sk: +p.snow, pitch: PITCH, g: 0.3, spacing: sp / 1000 }) / 1.5;
  const hs = [145, 170, 195].find((h) => fits(h, S, rafterL, q, 1.5, SNOW(h))) ?? 195;
  const qh = (q / sp) * (Y + OVF), span = openings[0].u1 - openings[0].u0;
  // header: one 45 × 145, else two, else two of 45 × 195
  const [hh, nh] = [[145, 1], [145, 2], [195, 2]].find(([h, n]) => fits(h, S, span, qh / n, 1.5, SNOW(h))) ?? [195, 2];
  const zF = ZW + DOOR + hh + S, zR = (y) => zF - (y + Y) * ta;          // top of the walls = underside of the rafters
  return { bar, spacing, inside, deep, X, Y, ta, ca, zF, zR, openings, xs, sp, q, hs, rafterL, qh, span, hh, nh };
}

/** The boards are cut a little larger than the opening of the frame: the doors close against the studs. */
const inBoards = (o) => ({ ...o, u0: o.u0 - 20, u1: o.u1 + 20, z1: o.z1 + 20 });

/** Treated sill under side and rear walls (and the post between two pairs of doors), flush with the frame: the doorway stays level. */
function sills(b, k) {
  const { X, Y, openings } = k, sill = (name, section, min, max) => b.block({ name, section, ...TREATED, min, max, remark: 'treated (NTR A), on footings clear of the soil' });
  b.begin('Sill', 'treated timber on footings; no sill in the doorway');
  for (const s of [-1, 1]) sill('Sill', '45x45', [s > 0 ? X - S : -X, -Y, 0], [s > 0 ? X : -X + S, Y, ZW]);
  sill('Sill', '45x45', [-X + S, Y - S, 0], [X - S, Y, ZW]);
  if (openings.length > 1) sill('Sill', '45x95', [-95, -Y, 0], [95, -Y + 95, ZW]);
  b.end();
}

/** Flat irons cast into footings, screwed to sill, bottom rail and stud on the inside: front, middle and back of the sides and the middle of the rear. */
function anchors(b, k) {
  const { X, Y, xs } = k, side = studs(-Y + S, Y - S, 600), spots = [];
  for (const s of [-1, 1]) for (const u of [side[0], side[Math.floor(side.length / 2)], side.at(-1)]) spots.push({ pos: [s * (X - S), u + S / 2, 105], n: [-s, 0, 0] });
  const mid = xs.reduce((best, u) => (Math.abs(u + S / 2) < Math.abs(best + S / 2) ? u : best), xs[0]);
  spots.push({ pos: [-(mid + S / 2), Y - S, 105], n: [0, -1, 0] });
  for (const { pos, n } of spots) b.hardware({ id: 'postIron', pos, n, as: [0, 0, 1], size: [210, 40, 8], colour: '#555', label: 'ground anchor', explanation: 'on the inside of sill, bottom rail and stud with 4 anchor screws; 290 mm down in the concrete' });
  b.anchorScrews(4 * spots.length);
  footings(b, spots.length, { N: 2 });
}

/** Crossed straps on the closed walls, above the ground anchors: with the boarded roof they keep the open front upright. */
function straps(b, k) {
  const { X, Y, ca, zR } = k, z0 = 240, xi = X - S, ya = -Y + S + 22, yc = Y - S - 22, top = (/** @type {number} */ y) => zR(y) - S / ca / 2;
  strapCrosses(b, [{ a: [-X + 22, Y - S], c: [X - 22, Y - S], z0, za: zR(Y - S) - 22, n: [0, -1, 0] },
    ...[-1, 1].map((s) => ({ a: [s * xi, ya], c: [s * xi, yc], z0, za: top(ya), zc: top(yc), n: [-s, 0, 0] }))]);
}

/** Front and rear frame with their boards; the top follows the roof slope. */
function frontRear(b, k) {
  const { X, Y, ta, zF, zR, openings, xs } = k;
  const F = axes(b, { o: [0, -Y, 0], u: [1, 0, 0], v: [0, 1, 0] }), R = axes(b, { o: [0, Y, 0], u: [-1, 0, 0], v: [0, -1, 0] });
  b.begin('Front wall', 'frame 45 × 45 with a header over the doorway, boards screwed from the inside');
  smallFrame(F, { u0: -X, u1: X, z0: ZW, z1: zF, at: xs, openings, headerH: k.hh, floor: ZW, bevel: -S * ta });
  uprightBoards(F, { size: '20x95', u0: -X - TB, u1: X + TB, z0: 15, top: () => zF - 2, openings: openings.map((o) => ({ ...inBoards(o), z0: 0 })) });
  for (const u of [-X, X - S]) {
    F.block('Stud', '45x45', [u, 0, ZW + S], [u + S, S, zF - S], KV);
    for (const du of [-10, 10]) F.screw([u + S / 2 + du, S / 2, ZW], [0, 0, 1], { through: S, receive: 200, insertion: 50, type: 'structuralScrew5', label: 'bottom rail–stud (from below)' });
    F.screw([u + S / 2, S / 2, zF - S / 2 * ta], [0, 0, -1], { through: S, receive: 200, insertion: 50, type: 'structuralScrew5', label: 'top rail–stud (from above)' });
  }
  for (const o of openings) casingBoards(F, inBoards(o), true);
  if (k.nh > 1) secondHeader(F, k);
  b.end();
  b.begin('Rear wall', 'frame 45 × 45, boards screwed from the inside');
  smallFrame(R, { u0: -X, u1: X, z0: ZW, z1: zR(Y - S), at: xs, floor: ZW, bevel: S * ta });
  uprightBoards(R, { size: '20x95', u0: -X - TB, u1: X + TB, z0: 15, top: () => zR(Y + TB) - 2 });
  b.end();
}

/** A second header behind the first where the snow asks for it, on its own jack studs. */
function secondHeader(F, k) {
  for (const o of k.openings) {
    F.block('Header', `45x${k.hh}`, [o.u0 - S, S, o.z1], [o.u1 + S, 2 * S, o.z1 + k.hh], { ...KV, remark: 'screwed against the first header, on two jack studs' });
    for (let i = 0; i < 5; i++) for (const z of [35, k.hh - 35]) F.screw([o.u0 + (i * (o.u1 - o.u0)) / 4, 2 * S, o.z1 + z], [0, -1, 0], { through: S, receive: S, insertion: 35, type: 'structuralScrew5', label: 'header–header' });
    for (const u of [o.u0 - S, o.u1]) {
      F.block('Jack stud', '45x45', [u, S, ZW], [u + S, 2 * S, o.z1], KV);
      for (const f of [0.15, 0.5, 0.85]) F.screw([u + S / 2, 2 * S, ZW + f * (o.z1 - ZW)], [0, -1, 0], { through: S, receive: S, insertion: 35, type: 'structuralScrew5', label: 'jack stud–stud' });
    }
  }
}

/** Side frame under the slope: bottom rail, studs, a sloping top rail and one row of noggings; corners screwed to front and rear. */
function sideFrame(b, k, s) {
  const { X, Y, ta, ca, zR } = k, A = axes(b, { o: [s * X, 0, 0], u: [0, 1, 0], v: [-s, 0, 0] }), u0 = -Y + S, u1 = Y - S, hr = S / ca, at = studs(u0, u1, 600);
  const under = (u) => zR(u) - hr, zn = ZW + (under(u1) - ZW) / 2;
  b.begin('Side wall', 'frame 45 × 45 under the roof slope');
  A.block('Bottom rail', '45x45', [u0, 0, ZW], [u1, S, ZW + S], KV);
  for (const f of [0.08, 0.36, 0.64, 0.92]) A.screw([u0 + f * (u1 - u0), S / 2, ZW + S], [0, 0, -1], { through: S, receive: ZW, insertion: 37, type: 'structuralScrew5', label: 'bottom rail–sill' });
  A.part('Sloping top rail', '45x45', [[u0, 0, under(u0)], [u1, 0, under(u1)], [u1, 0, zR(u1)], [u0, 0, zR(u0)]], [0, 1, 0], [1, 0, -ta], { ...KV, length: (u1 - u0) / ca + S * ta, angleA: PITCH, angleB: PITCH, remark: 'ends cut plumb' });
  for (const u of at) {
    A.part('Stud', '45x45', [[u, 0, ZW + S], [u + S, 0, ZW + S], [u + S, 0, under(u + S)], [u, 0, under(u)]], [0, 1, 0], [0, 0, 1], { ...KV, length: under(u) - ZW - S, angleB: PITCH, remark: 'top cut to the roof pitch' });
    for (const du of [-10, 10]) A.screw([u + S / 2 + du, S / 2, ZW], [0, 0, 1], { through: S, receive: 200, insertion: 50, type: 'structuralScrew5', label: 'bottom rail–stud (from below)' });
    A.screw([u + S / 2, S / 2, zR(u + S / 2)], [0, 0, -1], { through: hr, receive: 200, insertion: 50, type: 'structuralScrew5', label: 'sloping rail–stud (from above)' });
  }
  for (let i = 0; i + 1 < at.length; i++) {
    const p = at[i] + S, q = at[i + 1], z = zn + (i % 2 ? S : 0);
    A.block('Nogging', '45x45', [p, 0, z], [q, S, z + S], KV);
    for (const [u, d] of /** @type {[number, number][]} */ ([[p - S, 1], [q + S, -1]])) A.screw([u, S / 2, z + S / 2], [d, 0, 0], { through: S, receive: q - p, insertion: 50, type: 'structuralScrew5', label: 'stud–nogging' });
  }
  // corners: the end studs to the studs of front and rear wall
  for (const [u, e] of /** @type {[number, number][]} */ ([[u0 + S / 2, -1], [u1 - S / 2, 1]])) for (let i = 0; i < 3; i++) A.screw([u - e * S / 2, S / 2, ZW + 200 + (i * (under(u) - ZW - 400)) / 2], [e, 0, 0], { through: S, receive: S, insertion: 40, type: 'structuralScrew5', label: 'corner: side wall–front/rear wall' });
  b.end();
}

/** Rafters on the front and rear frame, roof, then the side boards (they are screwed into the end rafters too). */
function roof(b, p, k) {
  const { X, Y, zR, xs, hs, ca } = k, hv = hs / ca, y0 = -Y - TB - OVF, y1 = Y + TB + OVR;
  const r = leanRoof(b, { xs, X: X + TB, tc: TB, hS: hs, y0, y1, Y: Y + TB, zR, pitch: PITCH, cover: p.roofing });
  for (const x of xs) for (const y of [-Y + S / 2, Y - S / 2]) b.screw({ pos: [x + S / 2, y, zR(y) + hv], dir: [0, 0, -1], through: hv, receive: S, insertion: 30, type: 'structuralScrew6', label: 'rafter–top rail' });
  blocking(b, k, hv);
  for (const s of [-1, 1]) {
    b.begin('Side cladding', 'boards cut along the roof slope, screwed from the inside');
    uprightBoards(axes(b, { o: [s * X, 0, 0], u: [0, 1, 0], v: [-s, 0, 0] }), { size: '20x95', u0: -Y, u1: Y, z0: 15, top: (u) => zR(u) + hv - 2, under: (hs + S) / ca });
    b.end();
  }
  return r;
}

/** Between the rafters on front and rear wall: blocking, and insect mesh over the slit above it. */
function blocking(b, k, hv) {
  const { Y, zR, xs } = k, H = 70;
  b.begin('Eaves blocking', 'between the rafters on front and rear wall, insect mesh over the slit above');
  for (let i = 0; i + 1 < xs.length; i++) for (const [y, inward] of /** @type {[number, number][]} */ ([[-Y, 1], [Y - S, -1]])) {
    const a = xs[i] + S, c = xs[i + 1], za = zR(y), zb = zR(y + S), drop = [0, 0, zb - za];
    b.part({ name: 'Eaves blocking', section: '45x70', ...KV, poly: [[a, y, za], [c, y, za], [c, y, za + H], [a, y, za + H]], n: [0, 1, 0], as: [1, 0, 0], translate: [drop, drop, drop, drop], remark: 'bevelled to the roof pitch, between the rafters' });
    for (const f of [0.2, 0.8]) b.screw({ pos: [a + f * (c - a), y + S / 2, zR(y + S / 2) + H], dir: [0, 0, -1], through: H, receive: S, insertion: 38, type: 'structuralScrew5', label: 'blocking–top rail' });
    const yo = inward > 0 ? y : y + S, z = zR(yo);
    b.cladding({ name: 'Insect mesh', poly: [[a, yo, z + H - 10], [c, yo, z + H - 10], [c, yo, z + hv], [a, yo, z + hv]], n: [0, 1, 0], as: [1, 0, 0], t: 1, colour: '#8b8f92', kg: 0 });
  }
  b.article('insectMesh', Math.ceil((4 * k.X * 2 * 0.08) / 100 + 1) / 10, 'stapled over the slits above the blocking');
  b.article('meshStaples', 1, 'insect mesh to blocking');
  b.end();
}

/** A pair of doors in every opening: the first leaf is bolted inside, the second locks to it with a hasp and padlock. */
function doors(b, k) {
  const { Y, openings } = k, A = axes(b, { o: [0, -Y, 0], u: [1, 0, 0], v: [0, 1, 0] });
  let width = 0;
  for (const opening of openings) {
    const o = inBoards(opening), u0 = o.u0 + 4, u1 = o.u1 - 4, um = (u0 + u1) / 2, z0 = o.z0 + 10, z1 = o.z1 - 6;
    for (const [i, [a, c]] of [[u0, um - 2], [um + 2, u1]].entries()) {
      width = c - a;
      b.begin(template(i ? 'Door leaf right {w} × {h}' : 'Door leaf left {w} × {h}', { w: Math.round(c - a), h: Math.round(z1 - z0) }), 'boards with a frame and braces outside');
      const { yF, zK, ks } = framedDoor(A, { u0: a, u1: c, z0, z1, v: 0, size: '20x95', boards: distribution(a, c, 95, 3, 'equal').map((q) => [q.a0, q.a1]), ks: 95, hingeLeft: i === 0, hingeExplanation: 'on the casing; one carriage bolt per leaf through the door, so the hinge cannot be unscrewed' });
      const zm = zK[1] + ks / 2;
      for (const z of zK) b.bolt({ pos: A.p(i ? c - 47 : a + 47, yF, z + ks / 2), dir: A.d(0, 1, 0), clamp: 2 * TB, d: 8, label: 'hinge–door leaf (nut inside)' });
      if (i === 0) for (const z of [z0 + 90, z1 - 90]) b.hardware({ id: 'towerBolt', pos: A.p(c - 40, 0, z), n: A.d(0, 1, 0), as: A.d(0, 0, 1), size: [100, 30, 12], label: 'sliding bolt', explanation: 'inside the fixed leaf: top into the header, bottom into a hole in the paving' });
      else {
        b.hardware({ id: 'hasp', pos: A.p(a, yF, zm), n: A.d(0, -1, 0), as: A.d(1, 0, 0), size: [110, 35, 4], label: 'hasp', explanation: 'across the two leaves, screws covered when shut' });
        b.hardware({ id: 'pullHandle', pos: A.p(a + 48, yF, zm + 130), n: A.d(0, -1, 0), as: A.d(0, 0, 1), size: [140, 30, 30], label: 'door handle' });
        b.article('padlock', 1, 'for the hasp');
      }
      b.end();
    }
  }
  return width;
}

/** Concrete footing with the floor anchor at the back, in the middle. */
function floorAnchor(b, k) {
  const y = k.Y - 350, poly = Array.from({ length: 16 }, (_, i) => [125 * Math.cos((i * Math.PI) / 8), y + 125 * Math.sin((i * Math.PI) / 8), -100]);
  b.cladding({ name: 'Concrete footing (top, rest in the ground)', poly, n: [0, 0, 1], as: [1, 0, 0], t: 100, colour: '#b9b6ae' });
  b.cladding({ name: 'Floor anchor', poly: [[-70, y - 15, 0], [70, y - 15, 0], [45, y - 15, 70], [-45, y - 15, 70]], n: [0, 1, 0], as: [1, 0, 0], t: 30, colour: '#5a5e63', kg: 1 });
  b.article('floorAnchor', 1, 'screwed with its security screws or cast into its own footing');
  b.article('concreteBag', 4, 'footing of the floor anchor: a hole Ø 300, 500 mm deep');
}

function report(b, p, k, r, leaf) {
  const { X, Y, zF, zR, openings, spacing, hs, rafterL, q, qh, span, hh, nh } = k, area = (4 * (X + TB) * (Y + TB)) / 1e6, top = r.zMax;
  b.bending({ name: 'Rafter (snow)', L: rafterL, t: hs, w: S, P: 0.625 * q * rafterL, duration: 'medium', consequence: 'high' });
  b.bending({ name: 'Header over the doors (snow)', L: span, t: hh, w: S, n: nh, P: 0.625 * qh * span, duration: 'medium', consequence: 'high' });
  const wind = Math.round(WIND_QP.garden * 1000 * 1.1 * ((2 * (X + TB) * top) / 1e6));
  b.tilt({ name: 'wind on the doors (garden)', P: wind, armLoad: top / 2, armWeight: Y, extraKg: 4 * 60, advice: 'Heavier footings.' });
  b.infoLine('Wind bracing', `crossed straps 40 × 2 on the rear wall and both side walls; the roof boards carry the wind on a side (${((1.5 * WIND_QP.garden * 1.1 * 2 * (Y + TB) * top) / 2e6).toFixed(1)} kN at the top) from the open front to them`);
  reportPermit(b, { m2: area, ridge: top });
  b.infoLine('Outside dimension (W × D × H)', `${Math.round(r.width)} × ${Math.round(r.depth)} × ${Math.round(top)} mm`);
  b.infoLine('Inside (W × D)', `${k.inside} × ${k.deep} mm, ${Math.round(zF - S - ZW)} mm high at the doors, ${Math.round(zR(Y - S))} mm at the back`);
  b.infoLine('Places', `${p.bikes} bikes with handlebars up to ${k.bar} mm and ${p.bikeLength} mm long, ${spacing} mm apart`);
  b.infoLine('Doorway (W × H)', `${openings.length} × ${Math.round(span)} × ${DOOR} mm, ${2 * openings.length} leaves of ${Math.round(leaf)} mm, no threshold`);
  b.message('info', 'Keep about 2 m free in front of the doors to turn a bike in. Put neighbouring bikes a little forward and back, or head to tail, so the handlebars do not clash. A cargo bike or a bike with a child seat needs more: measure it.');
  b.message('info', 'Theft: a wooden shed is opened with simple tools. Always chain the frame of the bike to the floor anchor with a lock approved by your insurer, and fit a light with a movement sensor outside.');
  b.message('info', 'Ground: level paving slabs or compacted gravel inside and in front, 1 % fall away from the doors; the sills lie on their footings, clear of standing water. E-bikes: charge batteries indoors, not in the closed shed.');
  b.size('front', [-X - TB, 0, 0], [X + TB, 0, 0], 'h', 'lower', 0);
  b.size('front', [openings[0].u0, -Y, ZW], [openings[0].u1, -Y, ZW], 'h', 'lower', 1);
  b.size('front', [-X - TB, -Y, 0], [-X - TB, -Y, ZW + DOOR], 'v', 'left', 0);
  b.size('side', [0, -Y - TB, 0], [0, Y + TB, 0], 'h', 'lower', 0);
  b.size('side', [0, Y + TB, 0], [0, Y + TB, zR(Y)], 'v', 'right', 0);
  b.size('side', [0, -Y - TB, 0], [0, -Y - TB, zF], 'v', 'left', 0);
  b.text('side', [0, 0, zR(0) + 220], `${PITCH}°`);
  b.step('Set out the shed, cast the footings with the ground anchors set where the studs will stand, and the footing of the floor anchor, and lay paving or gravel.');
  b.step('Lay the sills level on the footings and check the diagonals.');
  b.step('Build the four frames flat. Stand them on the sills, screw the corners together, the bottom rails to the sills and the ground anchors to sill, rail and stud. Check the diagonals, then nail the straps crosswise on the inside of rear and side walls and pull them tight.');
  b.step('Lay the rafters on front and rear wall, screw them down, fit the blocking and the mesh. Board the walls from the inside, sides last: they are also screwed into the end rafters.');
  b.step('Screw the roof boards with two screws on every rafter (they keep the front square), nail on the covering and drip edges and fit fascias and bargeboards.');
  b.step('Build the doors flat, hang them on the casing, fit bolts, hasp and handle and mount the floor anchor. Paint before the bikes move in.');
}

export default {
  id: 'bikeShed', name: 'Closed bike shed', sv: 'Cykelförråd', category: 'Outbuildings', outside: true,
  description: 'Lockable shed for two to six bikes: doors over almost the whole front, no threshold, a floor anchor for the chain, boarded walls and a roof falling to the back.',
  parameters: [
    { id: 'bikes', label: 'Number of bikes', group: 'Dimensions', type: 'number', min: 2, max: 6, step: 1, defaultValue: 3 },
    { id: 'handlebar', label: 'Widest handlebars', group: 'Dimensions', type: 'choice', defaultValue: '700', options: [{ value: '600', label: '600 mm: road and children\'s bikes' }, { value: '700', label: '700 mm: city and trekking bikes' }, { value: '800', label: '800 mm: mountain bikes' }] },
    { id: 'bikeLength', label: 'Longest bike', group: 'Dimensions', type: 'choice', defaultValue: '1850', options: [{ value: '1750', label: '1750 mm' }, { value: '1850', label: '1850 mm: most adult bikes' }, { value: '1950', label: '1950 mm: large frame or e-bike with rack' }] },
    { id: 'roofing', label: 'Roof covering', group: 'Layout', type: 'choice', defaultValue: 'shingles', options: [{ value: 'shingles', label: 'shingles on underlay' }, { value: 'capSheet', label: 'roofing felt (ytpapp)' }] },
    snowParameter(), speciesParameter(WOOD_OUTSIDE_PANEL, 'spruce'), fixMatParameter('hotDipGalvanised'), finishParameter('linseedPaint'),
  ],
  groups: (p) => WOOD_OUTSIDE_PANEL[p.material].groups,
  build(p, b) {
    const k = sizes(p);
    sills(b, k);
    frontRear(b, k);
    for (const s of [-1, 1]) sideFrame(b, k, s);
    anchors(b, k);
    straps(b, k);
    const r = roof(b, p, k);
    const leaf = doors(b, k);
    floorAnchor(b, k);
    report(b, p, k, r, leaf);
  },
};
