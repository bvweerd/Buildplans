// Hide at ground level for hunting, photography or bird watching: a small framed box on treated skids with a seat, viewing
// slots in the front and the right side, each with a flap hinged at the top and held by a stay, a low door in the left side and
// a roof of boards with EPDM falling to the back. Not a tower: nothing to fall from. Screw anchors hold it in the wind.
// Axes: x = width, y = depth (front −, where the game or birds are), z up.
import { axes, bevelledSurface, distribution } from '../../blocks/basis.js';
import { fits, kskr } from '../../blocks/beam.js';
import { framedDoor } from '../../blocks/door.js';
import { hinge } from '../../blocks/lid.js';
import { balance } from '../../blocks/moving.js';
import { finishParameter, fixMatParameter, number, snowParameter, speciesParameter, windParameter, WIND_QP, WOOD_OUTSIDE_PANEL } from '../../blocks/parameters.js';
import { reportPermit } from '../../blocks/permit.js';
import { smallRoof } from '../../blocks/postBox.js';
import { raisedFloor } from '../../blocks/raisedFloor.js';
import { casingBoards, smallFrame, studs, uprightBoards } from '../../blocks/smallWall.js';
import { strapCrosses } from '../../blocks/strapBracing.js';
import { rafterLoad } from '../../core/loads.js';
import { bendingStrength } from '../../core/strength.js';
import { norm, rad } from '../../core/geo.js';
import { template } from '../../language.js';

const S = 45, TB = 20, PITCH = 8, OV = 120, SLOT = 250, SEAT = 450, BD = 370;
const KV = { groups: ['structural'] }, PANEL = { groups: ['panel'] };

function sizes(p) {
  const X = p.width / 2 - TB, Y = p.depth / 2 - TB, a = rad(PITCH), ta = Math.tan(a), ca = Math.cos(a), sa = Math.sin(a);
  // rafter height for the snow: rafters every 450 mm at most
  const xs = studs(-X, X, 450), sp = xs[1] - xs[0], L = (2 * Y - S) / ca, q = rafterLoad({ sk: +p.snow, pitch: PITCH, g: 0.25, spacing: sp / 1000 }) / 1.5;
  const RH = [70, 95, 120, 145].find((h) => fits(h, S, L, q, 1.5, { fmd: bendingStrength({ t: h, w: S, duration: 'medium', serviceClass: 3, outdoor: true }) })) ?? 145;
  return { X, Y, ta, ca, sa, xs, q, L, RH, hv: RH / ca };
}

/** Outside of the walls: openings in the frame, in the axes of each wall. */
function openings(p, k, b) {
  // the slot in the side wall needs its header under the sloping top of that wall
  const { X, Y, zF } = k, rear = k.zR(Y - S), slot = Math.min(p.slotHeight, Math.floor((rear - zF - S - 70 - SLOT - 10) / 10) * 10);
  if (slot < p.slotHeight) b.adjusted(`Slot ${p.slotHeight} → ${slot} mm above the floor: higher does not fit under the roof at the back. Choose a higher front wall.`);
  const z0 = zF + slot, z1 = z0 + SLOT;
  const dh = Math.floor(Math.min(1400, rear - zF - S - 70 - 20) / 10) * 10;
  return {
    front: [{ u0: -X + 150, u1: X - 150, z0, z1 }],
    right: [{ u0: -Y + 200, u1: Y - 200, z0, z1 }],
    left: [{ u0: -Y + 170, u1: -Y + 770, z0: zF, z1: zF + dh, door: true }],
    dh, z0, z1,
  };
}

/** The boards are cut a little larger than the door opening, so the door closes against the studs. */
const inBoards = (o) => (o.door ? { ...o, u0: o.u0 - 20, u1: o.u1 + 20, z1: o.z1 + 20 } : o);

function frontRear(b, k, open) {
  const { X, Y, ta, zF, zR, Zt } = k, at = studs(-X, X, 600);
  const F = axes(b, { o: [0, -Y, 0], u: [1, 0, 0], v: [0, 1, 0] }), R = axes(b, { o: [0, Y, 0], u: [-1, 0, 0], v: [0, -1, 0] });
  b.begin('Front wall', 'frame 45 × 45 with the viewing slot, boards screwed from the inside');
  smallFrame(F, { u0: -X, u1: X, z0: zF, z1: Zt, at, openings: open.front, floor: 90, bevel: -S * ta });
  uprightBoards(F, { size: '20x95', u0: -X - TB, u1: X + TB, z0: 82, top: () => Zt - 2, openings: open.front });
  b.end();
  b.begin('Rear wall', 'frame 45 × 45, boards screwed from the inside');
  smallFrame(R, { u0: -X, u1: X, z0: zF, z1: zR(Y - S), at, floor: 90, bevel: S * ta });
  uprightBoards(R, { size: '20x95', u0: -X - TB, u1: X + TB, z0: 82, top: () => zR(Y + TB) - 2 });
  b.end();
}

/** Side frames between front and rear: the door on the left, a slot on the right. The boards follow after the rafters. */
function sides(b, k, open) {
  const { X, Y, zF, zR } = k, yi = Y - S;
  for (const s of [-1, 1]) {
    b.begin('Side wall', 'frame between front and rear wall');
    const A = axes(b, { o: [s * X, 0, 0], u: [0, 1, 0], v: [-s, 0, 0] });
    smallFrame(A, { u0: -yi, u1: yi, z0: zF, z1: zR(Y - S), at: [-yi, -S / 2, yi - S], openings: s < 0 ? open.left : open.right, floor: 90 });
    for (const e of [1, -1]) for (let i = 0; i < 3; i++) b.screw({ pos: [s * (X - S / 2), e * (yi - S), zF + 130 + (i * (zR(Y - S) - zF - 260)) / 2], dir: [0, e, 0], through: S, receive: S, insertion: 40, type: 'structuralScrew5', label: 'corner: side wall–front/rear wall' });
    b.end();
  }
}

/** Crossed straps: the whole rear wall, under the slots in front and on the right, beside the door on the left; the boarded roof ties them. */
function straps(b, k, open) {
  const { X, Y, zF, zR } = k, z0 = zF + 22, e = 22, low = open.z0 - 22, xi = X - S, yi = Y - S;
  strapCrosses(b, [{ a: [-X + e, yi], c: [X - e, yi], z0, za: zR(yi) - 22, n: [0, -1, 0] }, { a: [-X + e, -yi], c: [X - e, -yi], z0, za: low, n: [0, 1, 0] },
    { a: [xi, -yi + e], c: [xi, yi - e], z0, za: low, n: [-1, 0, 0] }, { a: [-xi, open.left[0].u1 + e], c: [-xi, yi - e], z0, za: zR(yi) - 22, n: [1, 0, 0] }]);
}

/** Rafters falling to the back, blocking over front and rear wall, boards with EPDM. */
function roof(b, k) {
  const { X, Y, ta, ca, sa, zR, hv, xs, RH } = k, y0 = -Y - TB - OV, y1 = Y + TB + OV;
  b.begin('Rafters', 'on front and rear wall, blocking between them');
  for (const x of xs) {
    b.part({ name: 'Roof rafter', section: `45x${RH}`, ...KV, poly: [[x, y0, zR(y0)], [x, y1, zR(y1)], [x, y1, zR(y1) + hv], [x, y0, zR(y0) + hv]], n: [1, 0, 0], as: norm([0, ca, -sa]), length: (y1 - y0) / ca + RH * ta, angleA: PITCH, angleB: PITCH, remark: 'both ends plumb' });
    for (const y of [-Y + S / 2, Y - S / 2]) b.screw({ pos: [x + S / 2, y, zR(y) + hv], dir: [0, 0, -1], through: hv, receive: S, insertion: 40, type: kskr(hv + 40), label: 'rafter–top rail' });
  }
  for (let i = 0; i + 1 < xs.length; i++) for (const y of [-Y, Y - S]) {
    const a = xs[i] + S, c = xs[i + 1], drop = [0, 0, zR(y + S) - zR(y)], z = zR(y);
    b.part({ name: 'Eaves blocking', section: `45x${RH}`, ...KV, poly: [[a, y, z], [c, y, z], [c, y, z + RH], [a, y, z + RH]], n: [0, 1, 0], as: [1, 0, 0], translate: [drop, drop, drop, drop], remark: 'bevelled to the roof pitch, between the rafters' });
    for (const f of [0.2, 0.8]) b.screw({ pos: [a + f * (c - a), y + S / 2, zR(y + S / 2) + RH], dir: [0, 0, -1], through: RH, receive: S, insertion: 38, type: kskr(RH + 38), label: 'blocking–top rail' });
  }
  b.end();
  b.begin('Roof', 'tongue-and-groove boards, EPDM in one piece and a drip edge all round');
  const Ls = (y1 - y0) / ca, xv = X + TB + 100, Q = bevelledSurface([0, y0, zR(y0) + hv], [0, ca, -sa], [0, sa, ca]);
  smallRoof(b, Q, { Ls, x0: -xv, x1: xv, n: [0, sa, ca], dir: [0, ca, -sa], supports: xs.map((x) => x + S / 2), from: 0, to: Ls });
  b.end();
  return { xs, y0, y1, top: zR(y0) + hv + 30, xv };
}

function sideBoards(b, k, open) {
  const { X, Y, zR, hv, ca, RH } = k;
  for (const s of [-1, 1]) {
    b.begin('Side cladding', 'boards cut along the roof slope, screwed from the inside');
    const A = axes(b, { o: [s * X, 0, 0], u: [0, 1, 0], v: [-s, 0, 0] }), list = s < 0 ? open.left : open.right;
    uprightBoards(A, { size: '20x95', u0: -Y, u1: Y, z0: 82, top: (y) => zR(y) + hv - 2, under: (RH + S) / ca, openings: list.map(inBoards) });
    if (s < 0) casingBoards(A, inBoards(list[0]), true);
    b.end();
  }
}

/** A flap over a slot: boards on two battens, hinged on a head lath, held by a casement stay; a ledge to rest on inside. */
function flap(b, A, o, name) {
  const u0 = o.u0 - 20, u1 = o.u1 + 20, z0 = o.z0 - 30, z1 = o.z1 + 30, um = (u0 + u1) / 2;
  b.begin(name, 'boards on two battens, hinged at the top, with a casement stay');
  const boards = distribution(z0, z1, 95, 0, 'equal');
  for (const q of boards) A.block('Flap board', '20x95', [u0, -2 * TB, q.a0], [u1, -TB, q.a1], { ...PANEL, rip: q.rip, ripCuts: q.rip ? 1 : 0, remark: 'tongue and groove' });
  for (const u of [u0 + 20, u1 - 115]) {
    A.block('Flap batten', '20x95', [u, -3 * TB, z0], [u + 95, -2 * TB, z1], { ...PANEL, remark: 'on the outside, screwed from the inside of the flap' });
    for (const q of boards) for (const du of [25, 70]) A.screw([u + du, -TB, (q.a0 + q.a1) / 2], [0, -1, 0], { through: TB, receive: TB, insertion: 15, type: 'woodScrew', label: 'flap board–batten' });
  }
  for (const u of [u0 + 175, u1 - 175]) hinge(b, { pos: A.p(u, -2 * TB, z1), n: A.d(0, -1, 0), as: A.d(0, 0, 1), hingeAxis: A.d(1, 0, 0), group: name + A.p(0, 0, 0).join(), explanation: 'short leaves on flap and head lath' });
  b.hardware({ id: 'cabinHook', pos: A.p(um, -TB, z0 + 90), n: A.d(0, 1, 0), as: A.d(0, 0, 1), size: [120, 20, 4], label: 'casement stay', explanation: 'reached through the slot: holds the flap open or shut' });
  b.end();
  A.block('Flap head lath', '20x95', [u0, -2 * TB, z1], [u1, -TB, z1 + 95], { ...PANEL, remark: 'over the flap: carries the hinges' });
  for (const u of [u0 + 40, um, u1 - 40]) A.screw([u, -2 * TB, z1 + 40], [0, 1, 0], { through: 2 * TB, receive: S, insertion: 35, type: 'structuralScrew5', label: 'head lath–header (through the wall board)' });
  A.block('Ledge', '20x95', [o.u0, 0, o.z0], [o.u1, 95, o.z0 + TB], { ...PANEL, remark: 'rest for elbows or a lens; glue a strip of felt on it' });
  for (const u of [o.u0 + 30, um, o.u1 - 30]) b.screw({ pos: A.p(u, S / 2, o.z0 - S + 9), dir: [0, 0, 1], through: S - 9, receive: TB, insertion: 14, type: 'structuralScrew5', label: 'sill rail–ledge (from below, head countersunk 9 mm)' });
}

/** Low door in the left side: boards with a frame outside, a hasp outside and a bolt inside. */
function door(b, k, open) {
  const o = inBoards(open.left[0]), A = axes(b, { o: [-k.X, 0, 0], u: [0, 1, 0], v: [1, 0, 0] });
  const u0 = o.u0 + 4, u1 = o.u1 - 6, z0 = o.z0 + 12, z1 = o.z1 - 6;
  b.begin(template('Door {w} × {h}', { w: Math.round(u1 - u0), h: Math.round(z1 - z0) }), 'boards with a frame and braces outside');
  const { yF, zK, ks } = framedDoor(A, { u0, u1, z0, z1, v: 0, size: '20x95', boards: distribution(u0, u1, 95, 3, 'equal').map((q) => [q.a0, q.a1]), hingeExplanation: 'door on the casing' });
  b.hardware({ id: 'pullHandle', pos: A.p(u1 - 47, yF, Math.min(zK[0] + 850, zK[1] - 100)), n: A.d(0, -1, 0), as: A.d(0, 0, 1), size: [140, 30, 30], label: 'door handle', explanation: 'one outside and one inside', count: 2 });
  b.hardware({ id: 'towerBolt', pos: A.p(u1 - 70, 0, (z0 + z1) / 2), n: A.d(0, 1, 0), as: A.d(1, 0, 0), size: [100, 30, 12], label: 'sliding bolt', explanation: 'inside, keeps the door shut and quiet' });
  b.end();
}

/** Bench along the rear wall: rails on the wall studs and on two legs. */
function bench(b, k) {
  const { X, Y, zF } = k, zs = zF + SEAT, zr = zs - TB - 70, yr = Y - S, x0 = -X + S, x1 = X - S, at = studs(-X, X, 600);
  b.begin('Bench', 'seat boards on a rail against the rear wall and a rail on two legs');
  b.block({ name: 'Seat rail', section: '45x70', ...KV, min: [x0, yr - S, zr], max: [x1, yr, zr + 70] });
  for (const x of at.slice(1, -1)) for (const z of [20, 50]) b.screw({ pos: [x + S / 2, yr - S, zr + z], dir: [0, 1, 0], through: S, receive: S, insertion: 40, type: 'structuralScrew5', label: 'seat rail–wall stud' });
  b.block({ name: 'Front seat rail', section: '45x70', ...KV, min: [x0, yr - BD, zr], max: [x1, yr - BD + S, zr + 70] });
  // two legs under each rail: the front ones screwed through the rail, the rear ones through the leg into the rail
  for (const x of [x0 + 20, x1 - 20 - S]) for (const rear of [false, true]) {
    const ya = rear ? yr - 2 * S : yr - BD + S;
    b.block({ name: 'Bench leg', section: '45x45', ...KV, min: [x, ya, zF], max: [x + S, ya + S, zr + 70] });
    for (const z of [zr + 20, zr + 50]) b.screw({ pos: [x + S / 2, rear ? ya : yr - BD, z], dir: [0, 1, 0], through: S, receive: S, insertion: 40, type: 'structuralScrew5', label: rear ? 'bench leg–seat rail' : 'front seat rail–bench leg' });
    b.screw({ pos: [x + S / 2, ya + (rear ? 0 : S), zF + 37], dir: norm([0, rear ? 0.5 : -0.5, -0.866]), through: 43, receive: TB + 3, insertion: 17, type: 'structuralScrew5', label: 'bench leg–floor (at a slant)' });
  }
  // boards across, so every one lies on both rails
  for (const q of distribution(x0, x1, 120, 5, 'equal')) {
    b.block({ name: 'Seat board', section: '20x120', ...PANEL, rip: q.rip, ripCuts: q.rip ? 1 : 0, min: [q.a0, yr - BD - 10, zr + 70], max: [q.a1, yr, zs], remark: 'round the front edge, sand it smooth' });
    for (const y of [yr - S / 2, yr - BD + S / 2]) for (const f of [0.25, 0.75]) b.screw({ pos: [q.a0 + f * (q.a1 - q.a0), y + (f - 0.5) * 12, zs], dir: [0, 0, -1], through: TB, receive: 70, insertion: 35, type: 'deckScrew', label: 'seat board–rail' });
  }
  b.end();
  b.bending({ name: 'Seat rail (a person of 100 kg)', L: x1 - x0 - 130, t: 70, w: S, n: 2, P: 1000 });
}

/** Screw anchors and straps at the skid ends, against the wind. */
function anchors(b, p, k, r) {
  const { X, Y } = k, qp = WIND_QP[p.wind] ?? 0.55, area = (2 * (X + TB) * r.top) / 1e6, F = Math.round(qp * 1000 * 1.2 * area);
  // anchors on the windward side hold about 1 kN each, at the far side of the base
  const n = qp > 0.8 ? 6 : 4;
  b.tilt({ name: template('wind from the side ({qp} kN/m²)', { qp: qp.toFixed(2) }), P: F, armLoad: r.top / 2, armWeight: Y, extraKg: (n / 2) * 2 * 100, advice: 'A smaller or lower hide, or two more anchors.' });
  for (const sx of [-1, 1]) for (const sy of n > 4 ? [-1, 0, 1] : [-1, 1]) b.cladding({ name: 'Screw anchor', poly: [[sx * (X + 110), sy * (Y - 20) - 10, 0], [sx * (X + 130), sy * (Y - 20) - 10, 0], [sx * (X + 130), sy * (Y - 20) + 10, 0], [sx * (X + 110), sy * (Y - 20) + 10, 0]], n: [0, 0, 1], as: [1, 0, 0], t: 90, colour: '#7d8288', kg: 0.8 });
  // a strap from every anchor to the floor frame beside it
  for (const sx of [-1, 1]) for (const sy of n > 4 ? [-1, 0, 1] : [-1, 1]) {
    const y = sy * (Y - 20), xa = sx * X, xc = sx * (X + 112);
    b.cladding({ name: 'Anchor strap', poly: [[xa, y - 12, 90], [xc, y - 12, 80], [xc, y + 12, 80], [xa, y + 12, 90]], n: [0, 0, 1], as: [1, 0, 0], t: 3, colour: '#8a6a3a', kg: 0 });
  }
  b.article('screwAnchor', n, n > 4 ? 'corners and middle of the sides, tied to the floor frame' : 'one at each corner, tied to the floor frame');
  b.article('hiveStrap', n / 2, 'from the anchors round the ends of the skids');
  return { F, n };
}

function report(b, p, k, r, open, wind) {
  const { X, Y, zF, zR, q, L, RH } = k;
  b.bending({ name: 'Rafter (snow)', L, t: RH, w: S, P: 0.625 * q * L, duration: 'medium' });
  reportPermit(b, { m2: (4 * (X + TB) * (Y + TB)) / 1e6, ridge: r.top });
  b.infoLine('Outside dimension (W × D × H)', `${Math.round(2 * r.xv)} × ${Math.round(r.y1 - r.y0)} × ${Math.round(r.top)} mm`);
  b.infoLine('Inside (W × D)', `${Math.round(2 * (X - S))} × ${Math.round(2 * (Y - S))} mm, ${Math.round(zR(Y - S) - zF)} mm high at the back`);
  b.infoLine('Seat and slots', `seat ${SEAT} mm; slots from ${open.z0 - zF} to ${open.z1 - zF} mm above the floor, ${Math.round(2 * X - 300)} mm wide in front, ${Math.round(2 * Y - 400)} mm in the right side`);
  b.infoLine('Door (W × H)', `${open.left[0].u1 - open.left[0].u0} × ${open.dh} mm in the left side`);
  b.infoLine('Weight', `± ${Math.round(balance(b).kg)} kg finished: assemble it where it will stand`);
  b.infoLine('Wind', `${(wind.F / 1000).toFixed(1)} kN on a side wall: held by the weight and ${wind.n} screw anchors (about 1 kN each in firm ground; pull to test)`);
  b.message('info', 'Stand it on flat stones or slabs under the skids, door away from where you watch. Screw the anchors in and strap the floor frame down, also when it only stands for a weekend.');
  b.message('info', 'Hunting: you need the hunting right or the landowner\'s permission where the hide stands, and every rule for a safe shot applies as outside it: know what is behind the target. Near houses, paths or water birds, ask first (nature reserves and bird protection areas have their own rules).');
  b.message('info', 'Outdoors and unheated: never use a gas heater inside. Paint or stain it in dull colours and leave the inside dark, so you are not seen against the slot.');
  b.size('front', [-X - TB, 0, 0], [X + TB, 0, 0], 'h', 'lower', 0);
  b.size('front', [open.front[0].u0, -Y, open.z0], [open.front[0].u1, -Y, open.z0], 'h', 'lower', 1);
  b.size('front', [-X - TB, -Y, zF], [-X - TB, -Y, open.z0], 'v', 'left', 0);
  b.size('front', [-X - TB, -Y, 0], [-X - TB, -Y, r.top], 'v', 'left', 1);
  b.size('side', [0, -Y - TB, 0], [0, Y + TB, 0], 'h', 'lower', 0);
  b.size('side', [0, Y + TB, 0], [0, Y + TB, zR(Y)], 'v', 'right', 0);
  b.text('side', [0, 0, zR(0) + 250], `${PITCH}°`);
  b.step('Choose the place first: finished, the hide is too heavy to carry. Make the floor frame on its skids and the four frames flat at home, with their openings, and carry them there one by one.');
  b.step('Set the skids level on flat stones or slabs, lay the floor and screw in the anchors.');
  b.step('Stand the frames on the floor, screw the corners and the bottom rails and strap the floor to the anchors. Check the diagonals, nail the straps crosswise on the inside and pull them tight. Board front and rear from the inside.');
  b.step('Lay the rafters, screw them to the top rails, fit the blocking, then the roof boards, the EPDM in one piece and the drip edges over it.');
  b.step('Board the sides from the inside: they are screwed into the end rafters as well.');
  b.step('Make the flaps on their battens, hang them on the head laths and fit the stays and ledges. Make and hang the door, then the bench.');
}

export default {
  id: 'huntingHide', name: 'Ground hide for hunting and wildlife watching', sv: 'Gömsle för jakt och naturfoto', category: 'Outbuildings', outside: true,
  description: 'Hide on skids at ground level: a seat, viewing slots with flaps in the front and one side, a low door, and a roof with EPDM. For hunting, photography or bird watching.',
  parameters: [
    number('width', 'Width (outside of the walls)', 1300, 2000, 1500, { step: 50 }),
    number('depth', 'Depth (outside of the walls)', 1300, 1800, 1500, { step: 50 }),
    number('wallHeight', 'Front wall height inside', 1600, 1900, 1700, { step: 10 }),
    number('slotHeight', 'Slot above the floor', 850, 1100, 1000, { step: 10, hint: 'eye height on the seat is about 1200 mm; sit on a chair of 450 mm and measure' }),
    snowParameter(), windParameter(), speciesParameter(WOOD_OUTSIDE_PANEL, 'spruce'), fixMatParameter('hotDipGalvanised'), finishParameter('none'),
  ],
  groups: (p) => WOOD_OUTSIDE_PANEL[p.material].groups,
  build(p, b) {
    const k = sizes(p);
    k.zF = raisedFloor(b, { X: k.X, Y: k.Y, joist: 70, skidAt: () => true });
    k.Zt = k.zF + p.wallHeight;
    k.zR = (y) => k.Zt - (y + k.Y) * k.ta;
    const open = openings(p, k, b);
    frontRear(b, k, open);
    sides(b, k, open);
    straps(b, k, open);
    const r = roof(b, k);
    sideBoards(b, k, open);
    flap(b, axes(b, { o: [0, -k.Y, 0], u: [1, 0, 0], v: [0, 1, 0] }), open.front[0], 'Flap front');
    flap(b, axes(b, { o: [k.X, 0, 0], u: [0, 1, 0], v: [-1, 0, 0] }), open.right[0], 'Flap right side');
    door(b, k, open);
    bench(b, k);
    const wind = anchors(b, p, k, r);
    report(b, p, k, r, open, wind);
  },
};
