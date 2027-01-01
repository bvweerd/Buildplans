// Cover for the outdoor unit of an air-source heat pump: slatted sides, open rear and front, sloping roof. It stands loose
// around the unit and hooks to the wall, so it lifts away for service.
import { bevelledSurface, axes } from '../blocks/basis.js';
import { carryInfo } from '../blocks/moving.js';
import { WOOD_OUTSIDE_PANEL, finishParameter, fixMatParameter, number, snowParameter, speciesParameter } from '../blocks/parameters.js';
import { lathWall, postFrame, smallRoof } from '../blocks/postBox.js';

// outside sizes (w × d × h) from the shops' data sheets, 2026-12
const UNITS = {
  low: { b: 800, d: 285, h: 550, label: '800 × 285 × 550 (e.g. Mitsubishi EF25)' },
  middle: { b: 824, d: 299, h: 622, label: '824 × 299 × 622 (e.g. Panasonic HZ25)' },
  high: { b: 800, d: 285, h: 714, label: '800 × 285 × 714 (e.g. Mitsubishi RZ35)' },
  own: { label: 'custom size (see below)' },
};
const own = (p) => p.unit === 'own';
const ROOM_ABOVE = 300;                                   // free height between the unit and the roof

/** The unit itself, for orientation: a box with a fan ring on two brackets (display only, not in the lists). */
function outdoorUnit(b, { w, d, h, y0, z0, yWall }) {
  const box = (name, x0, x1, ya, yc, za, zc, colour) => b.cladding({ name, poly: [[x0, ya, za], [x1, ya, za], [x1, ya, zc], [x0, ya, zc]], n: [0, 1, 0], as: [1, 0, 0], t: yc - ya, colour, kg: 0 });
  box('Outdoor unit (not included)', -w / 2, w / 2, y0, y0 + d, z0, z0 + h, '#e4e6e6');
  const r = Math.min(h, w) * 0.4, cx = -w / 2 + r + 50, cz = z0 + h / 2;
  const ring = (rr, y, colour) => b.cladding({ name: 'Outdoor unit (not included)', poly: Array.from({ length: 24 }, (_, i) => [cx + rr * Math.cos((i * Math.PI) / 12), y, cz + rr * Math.sin((i * Math.PI) / 12)]), n: [0, 1, 0], as: [1, 0, 0], t: 3, colour, kg: 0 });
  ring(r, y0 - 3, '#5a5f61'); ring(r * 0.25, y0 - 6, '#c9cccc');
  for (const s of [-1, 1]) box('Wall bracket (not included)', s * (w / 2 - 120) - 20, s * (w / 2 - 120) + 20, y0, yWall, z0 - 40, z0, '#8c9196');
}

export default {
  id: 'heatPumpCover', name: 'Heat pump cover', sv: 'Värmepumpsskydd', category: 'Yard & outdoor living', outside: true,
  description: 'Cover for the outdoor unit of a heat pump: slatted sides, an open front for the fan and a roof that sheds rain and snow. Unhook it and lift it away for service.',
  parameters: [
    { id: 'unit', label: 'Outdoor unit', group: 'Dimensions', type: 'choice', defaultValue: 'middle', options: Object.entries(UNITS).map(([value, u]) => ({ value, label: u.label })), hint: 'width × depth × height, without pipes' },
    number('ownB', 'Unit width', 600, 1200, 850, { isVisible: own }), number('ownD', 'Unit depth', 220, 500, 320, { isVisible: own }), number('ownH', 'Unit height', 450, 1050, 700, { isVisible: own }),
    number('lift', 'Underside of the unit above the ground', 250, 800, 400, { hint: 'room for snow and ice from the defrost water' }),
    number('side', 'Free space beside the unit', 150, 400, 200), number('rear', 'Free space behind the unit', 100, 300, 150, { hint: 'the unit draws its air in here: see its installation manual' }),
    { id: 'front', label: 'Front', group: 'Dimensions', type: 'choice', defaultValue: 'open', options: [{ value: 'open', label: 'open in front of the fan (best for the heat pump)' }, { value: 'slats', label: 'open slats over the full height' }] },
    { ...number('gap', 'Gap between the slats', 20, 60, 45), step: 5, group: 'Material' },
    speciesParameter(WOOD_OUTSIDE_PANEL), snowParameter(), fixMatParameter('hotDipGalvanised'), finishParameter('linseedPaint'),
  ],
  groups: (p) => WOOD_OUTSIDE_PANEL[p.material].groups,
  build(p, b) {
    const u = own(p) ? { b: p.ownB, d: p.ownD, h: p.ownH } : UNITS[p.unit] ?? UNITS.middle;
    const slats = p.front === 'slats', roomFront = slats ? 300 : 100, wallGap = 20;
    const X = u.b / 2 + p.side + 45, D = roomFront + u.d + p.rear - wallGap, yv = -D / 2, ya = D / 2, yWall = ya + wallGap;
    const tan = Math.tan((8 * Math.PI) / 180), ca = Math.cos(Math.atan(tan)), sa = Math.sin(Math.atan(tan)), h = 70, lath = '28x45';
    const zUnit = p.lift + u.h, Hf = zUnit + ROOM_ABOVE + h, zT = (y) => Hf + (y - yv) * tan;   // falls to the front, away from the wall
    // low front: hides the brackets, ends 60 mm below the unit; stiffens the open front
    const zLow = 100, zLowTop = Math.max(p.lift - 60, zLow + 80), zMid = Math.round(Hf / 2);
    const lowRails = zLowTop - 80 - zLow >= 110 ? [zLow, zLowTop - 80] : [zLow];   // two rails with laths make a stiff panel
    postFrame(b, { X, yv, ya, zT, rail: '45x70', sides: [zLow, zMid], front: { top: true, z: slats ? [zLow, zMid] : lowRails }, rear: { top: true } });
    // rafters between the top rails, ≤ 600 mm apart
    const nBay = Math.ceil((2 * X - 45) / 600), bay = (2 * X - 45) / nBay, hv = h / ca, a = yv + 45, c = ya - 45;
    const xr = Array.from({ length: nBay + 1 }, (_, i) => -X + 22.5 + i * bay);
    for (const x of xr.slice(1, -1)) {
      b.part({ name: 'Rafter', section: '45x70', poly: [[x - 22.5, a, zT(a) - hv], [x - 22.5, c, zT(c) - hv], [x - 22.5, c, zT(c)], [x - 22.5, a, zT(a)]], n: [1, 0, 0], as: [0, ca, sa], length: (c - a) / ca, remark: 'ends cut plumb, top in the roof plane' });
      for (const [y, d, yr] of [[yv, 1, a], [ya, -1, c]]) for (const f of [0.35, 0.7]) b.screw({ pos: [x, y, zT(yr) - f * h], dir: [0, d, 0], through: 45, receive: c - a, insertion: 53, type: 'structuralScrew5', label: 'top rail–rafter' });
    }
    // laths: both sides, and the front low or over the full height
    let gapSide = 0;
    for (const s of [-1, 1]) {
      const A = axes(b, { o: [s * X, 0, 0], u: [0, 1, 0], v: [s, 0, 0] });
      gapSide = lathWall(A, { name: 'Side slat', size: lath, u0: yv, u1: ya, z0: 60, top: zT, rows: (y) => [zLow + 35, zMid + 35, zT(y) - 36], gap: p.gap, railH: h });
    }
    const F = axes(b, { o: [0, yv, 0], u: [1, 0, 0], v: [0, -1, 0] });
    const gapFront = slats
      ? lathWall(F, { name: 'Front slat', size: lath, u0: -X, u1: X, z0: 60, top: () => zT(yv - 28), rows: () => [zLow + 35, zMid + 35, zT(yv) - 36], gap: Math.max(60, p.gap), railH: h })
      : lathWall(F, { name: 'Front slat', size: lath, u0: -X, u1: X, z0: 60, top: () => zLowTop, rows: () => lowRails.map((z) => z + 35), gap: p.gap, railH: h });
    // roof: 60 mm over the front, 40 mm over the side slats, up to the wall
    const y0 = yv - 28 - 40, Ls = (ya + 10 - y0) / ca, n = [0, -sa, ca], dir = [0, ca, sa], xR = X + 28 + 40;
    b.begin('Roof', 'boarding, EPDM and drip edge; screwed on the frame');
    smallRoof(b, bevelledSurface([0, y0, zT(y0)], dir, n), { Ls, x0: -xR, x1: xR, n, dir, supports: xr, from: (yv - y0) / ca, to: (ya - y0) / ca });
    b.end();
    // hooks to the wall on the rear side slat: no tools needed
    for (const s of [-1, 1]) b.hardware({ id: 'cabinHook', pos: [s * (X + 28), ya - 22.5, zMid + 200], n: [s, 0, 0], as: [0, 0, 1], size: [140, 20, 4], label: 'hook to the wall', explanation: 'hook on the rear slat, eye in the house wall: holds the cover in the wind, loose without tools' });
    outdoorUnit(b, { w: u.b, d: u.d, h: u.h, y0: yv + roomFront, z0: p.lift, yWall });
    const q = +p.snow * 0.8e-3, field = D / 2;
    b.bending({ name: 'Roof boarding (snow, between rafters)', L: bay, t: 20, w: 95, n: 1, P: 0.625 * q * 95 * bay, duration: 'medium', consequence: 'high' });
    b.bending({ name: 'Top rail (half roof + snow)', L: 2 * X - 90, t: 70, w: 45, n: 1, P: 0.625 * q * (field + 70) * (2 * X - 90), duration: 'medium', consequence: 'high' });
    b.message('info', 'Check the free space in the installation manual of your unit. Fujitsu for example asks 150 mm behind it, 200 mm beside it and 1 m in front of the fan.');
    if (slats) b.message('warning', `Slats in front of the fan (${Math.round((100 * gapFront) / (gapFront + 45))} % open) send part of the cold air back into the unit: it uses more power and ices up sooner. The front stands 300 mm before the unit; ask the installer if the maker allows it.`);
    b.message('info', 'There is no floor: defrost water and snow fall through. Lay gravel under the unit and keep the space below it free of ice. Stand the posts on four paving slabs. Lift the cover away with two people.');
    b.size('front', [-X - 28, 0, 0], [X + 28, 0, 0], 'h', 'lower', 0);
    b.size('front', [-xR, 0, 0], [-xR, 0, zT(yv)], 'v', 'left', 0);
    b.size('side', [0, yv - 28, 0], [0, ya, 0], 'h', 'lower', 0);
    b.size('side', [0, ya, 0], [0, ya, zT(ya)], 'v', 'right', 0);
    b.infoLine('Outside dimension', `${Math.round(2 * xR)} × ${Math.round(ya + 10 - y0)} × ${Math.round(zT(ya) + 25)} mm`);
    carryInfo(b);
    b.infoLine('Free space around the unit', `${p.side} mm beside, ${p.rear} mm behind, ${ROOM_ABOVE} mm above`);
    b.infoLine('Open part of the side walls', `${Math.round((100 * gapSide) / (gapSide + 45))} % (gap ${gapSide.toFixed(0)} mm)`);
    b.article('pavingSlab', 4, 'one under every corner post, level');
    b.step('Cut posts, rails and slats. The tops of the posts and side slats and the ends of the sloping rails are cut at 8°.');
    b.step('Make the two side frames flat on the floor: front and rear post with the rails between them, screwed through the posts.');
    b.step('Join the side frames with the front rails and the rear top rail, and screw the rafters between the top rails. The rear stays open below, so the cover slides over the unit.');
    b.step('Screw on the slats from inside, with a spacer of the gap width.');
    b.step('Screw on the roof boarding, lay the EPDM in one piece, fold it over the edges and clamp it with the drip edge.');
    b.step('Paint all sides, stand the cover on four slabs around the unit and hook it to the wall on both sides.');
  },
};
