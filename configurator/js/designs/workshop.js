// Workshop: saw horse (a pair).
import { parseSize } from '../core/catalogue.js';
import { rad } from '../core/geo.js';
import { axes, cornerCleat } from '../blocks/basis.js';
import { finishParameter, number } from '../blocks/parameters.js';
import { splayFrame } from '../blocks/frame.js';
import { equalBoards, ripSize } from '../blocks/distribute.js';

export const sawhorse = { // #29 / #83
  id: 'sawhorse', name: 'Sawhorse / trestle', sv: 'Sågbock', category: 'Workshop', outside: false,
  description: 'Sturdy sawhorse: two A-frames with head rail and cross rail, beam on top. Make two for a worktop or for sawing boards.',
  parameters: [
    { id: 'height', label: 'Height', group: 'Dimensions', type: 'number', unit: 'mm', min: 500, max: 900, step: 10, defaultValue: 700 },
    { id: 'length', label: 'Beam length', group: 'Dimensions', type: 'number', unit: 'mm', min: 700, max: 1500, step: 50, defaultValue: 1000 },
    { id: 'spread', label: 'Leg splay', group: 'Dimensions', type: 'number', unit: '°', min: 10, max: 25, step: 1, defaultValue: 15 },
    { id: 'count', label: 'Number of sawhorses', group: 'Dimensions', type: 'number', min: 1, max: 2, step: 1, defaultValue: 1, hint: 'cut list and purchasing apply to 1 piece; ×2 when purchasing' },
    finishParameter('none'),
  ],
  groups: () => ['structural'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const beam = '45x95', leg = '45x70', rail = '45x95';
    const { w: wp } = parseSize(leg);
    const H = p.height, L = p.length, a = rad(p.spread), ta = Math.tan(a), ca = Math.cos(a);
    const Hk = H - 95;                                      // top of the legs / head rail
    const d = wp / (2 * ca), yT = d, yF = yT + Hk * ta;
    const xf = L / 2 - 120;
    for (const s of [1, -1]) {
      b.begin('A-frame', '2 legs with head rail and cross rail');
      splayFrame(b, { s, xf, H: Hk, splay: p.spread, leg, rails: [['End rail', Hk - 95, rail], ['Cross rail', 0.3 * Hk, rail]] });
      b.end();
    }
    b.block({ name: 'Beam', section: beam, chamfer: { direction: [0, 0, -1], size: 25 },  min: [-L / 2, -22.5, Hk], max: [L / 2, 22.5, H] });
    for (const s of [1, -1]) for (const dy of [-10, 10]) b.screw({ pos: [s * (xf - 67.5) + dy, dy, H], dir: [0, 0, -1], through: 95, receive: 95, insertion: 45, type: 'structuralScrew6', label: 'beam–end rail' });
    b.glue(8);
    b.bending({ name: 'Beam (100 kg in the middle)', L: 2 * (xf - 67.5), t: 95, w: 45, n: 1, P: 1000 });
    b.size('front', [-L / 2, 0, H], [L / 2, 0, H], 'h', 'upper', 0);
    b.size('front', [-L / 2, 0, 0], [-L / 2, 0, H], 'v', 'left', 0);
    b.size('side', [0, -(yF + d), 0], [0, yF + d, 0], 'h', 'lower', 0);
    b.text('side', [0, -(yF + d) - 30, 100], `${p.spread}°`);
    b.infoLine('Outside dimension', `${L} × ${Math.round(2 * (yF + d))} × ${H} mm`);
    if (p.count > 1) b.infoLine('Note', 'buy everything ×2 for 2 sawhorses');
    b.step('Cut the legs with both ends parallel at the splay angle (cut one, use that as a template).');
    b.step('Make an A-frame for each side: 2 legs + end rail + cross rail (glue + 2 screws per crossing).');
    b.step('Set the beam on the head rails and screw it on from above (two structural screws 6×140 per end, countersunk so the saw does not hit it).');
  },
};

// ===================================================================== mitre saw table
export const mitreSawTable = { // #81
  id: 'mitreSawTable', name: 'Mitre saw table with extensions', sv: 'Kapsågsbänk', category: 'Workshop', outside: false,
  description: 'Workbench with a lowered middle section for the mitre saw, so the saw table is level with the wings left and right (long boards supported). Lower shelf for storage.',
  parameters: [number('length', 'Length', 1800, 3000, 2400), number('depth', 'Depth', 500, 750, 600), number('height', 'Working height (wings)', 850, 950, 900), number('sawHeight', 'Saw table height above the base', 60, 150, 100, { hint: 'measure your saw: base → table' }), number('sawWidth', 'Saw bay width', 450, 800, 600), finishParameter('none')],
  groups: () => ['structural'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const L = p.length, D = p.depth, H = p.height, Wz = p.sawWidth, X = L / 2, xm = Wz / 2;
    const tb = 45, zp = H - p.sawHeight;                  // top of the platform
    if ((X - xm) < 400) { b.message('error', 'Wings too short: make the table longer or the saw bay narrower.'); b.abort(); return; }
    const leg = '45x70', reg = '45x95', pl = '45x145';
    const yv = -D / 2, ya = D / 2;
    const legsX = [-X, -xm - 45, xm, X - 45];             // left side of every leg
    const yl = D / 2 - 45, up = H - tb;                   // legs inside the long rails; top of the rails under the wings
    for (const x0 of legsX) for (const s of [-1, 1]) b.block({ name: 'Leg', section: leg, min: [x0, s > 0 ? yl - 70 : -yl, 0], max: [x0 + 45, s > 0 ? yl : 70 - yl, up] });
    // boards from below through a corner cleat against the cross rail: no long screws through the rail
    const C = axes(b, { u: [0, 1, 0], v: [1, 0, 0] });
    const cleat = (/** @type {number} */ v, /** @type {number} */ side, /** @type {number} */ z, /** @type {number} */ half, name = 'Corner cleat') => cornerCleat(C, { name, u0: -half, u1: half, v, side, z, outside: false, receive: 45 });
    const fix = (cl, y0, y1, half, label) => { for (const f of y1 - y0 >= 70 ? [0.25, 0.75] : [0.5]) cl.lower(Math.min(Math.max(y0 + f * (y1 - y0), 12 - half), half - 12), { receive: tb, label }); };
    /** Cross rails beside the legs, on the side of the wing (e: which way), with a carriage bolt per leg. */
    const cleats = { top: /** @type {any[]} */ ([]), low: /** @type {any[]} */ ([]), bay: /** @type {any[]} */ ([]) };
    for (const [i, x0] of legsX.entries()) {
      const e = i % 2 ? -1 : 1, xr = e > 0 ? x0 + 45 : x0 - 45, xo = e > 0 ? x0 : x0 + 45, xi = e > 0 ? xr + 45 : xr;
      b.block({ name: 'Wing cross rail', section: reg, min: [xr, -yl, up - 95], max: [xr + 45, yl, up] });
      b.block({ name: 'Lower cross rail', section: reg, min: [xr, -yl, 150], max: [xr + 45, yl, 245] });
      for (const s of [-1, 1]) {
        b.bolt({ pos: [xo, s * (yl - 35), up - 47.5], dir: [e, 0, 0], clamp: 90, d: 8, label: 'leg–cross rail' });
        for (const z of [180, 215]) b.bolt({ pos: [xo, s * (yl - 35), z], dir: [e, 0, 0], clamp: 90, d: 8, label: 'leg–cross rail' });
      }
      cleats.top.push(cleat(xi, e, up, yl - 5)); cleats.low.push(cleat(xi, e, 245, yl - 120));
      if (i === 1 || i === 2) {
        const xb = e > 0 ? x0 - 45 : x0 + 45, z = zp - tb - 95;
        b.block({ name: 'Saw bay cross rail', section: reg, min: [xb, yv, z], max: [xb + 45, ya, z + 95] });
        for (const s of [-1, 1]) for (const d of [-1, 1]) b.screw({ pos: [e > 0 ? xb : xb + 45, s * (yl - 35) + d * 22, z + 35 + d * 16], dir: [e, 0, 0], through: 45, receive: 45, insertion: 35, type: 'structuralScrew5', label: 'saw bay cross rail–leg' });
        cleats.bay.push(cleat(e > 0 ? xb : xb + 45, -e, zp - tb, D / 2 - 5, 'Platform corner cleat'));
      }
    }
    // long rails front and rear on the outside of the legs
    for (const [a, c] of [[-X, -xm], [xm, X]]) for (const s of [-1, 1]) {
      b.block({ name: 'Long rail', section: reg, min: [a, s > 0 ? yl : -yl - 45, up - 95], max: [c, s > 0 ? yl + 45 : -yl, up], remark: 'screwed on the outside of the legs' });
      for (const x of [a + 22.5, c - 22.5]) for (const z of [up - 24, up - 71]) b.screw({ pos: [x, s * (yl + 45), z], dir: [0, -s, 0], through: 45, receive: 70, insertion: 45, type: 'structuralScrew6', label: 'long rail–leg' });
    }
    // tops: wings and lowered platform, boards 45×145 lengthwise
    for (const [a, c, z, name, cl, half] of /** @type {[number, number, number, string, any[], number][]} */ ([[-X, -xm, up, 'Wing board', cleats.top.slice(0, 2), yl - 5], [xm, X, up, 'Wing board', cleats.top.slice(2), yl - 5], [-xm, xm, zp - tb, 'Platform board', cleats.bay, D / 2 - 5]])) {
      for (const [y0, y1] of equalBoards(yv, ya, 145, 3)) {
        b.block({ name, visible: 'upper', section: pl, min: [a, y0, z], max: [c, y1, z + tb], rip: ripSize(y1 - y0, 145), ripCuts: 1 });
        for (const q of cl) fix(q, Math.max(y0, -half), Math.min(y1, half), half, 'board–corner cleat (from below)');
      }
    }
    // bottom shelf between the legs, on the lower cross rails
    for (const [y0, y1] of equalBoards(-yl + 75, yl - 75, 145, 10)) for (const [a, c, cl] of /** @type {[number, number, any[]][]} */ ([[-X, -xm, cleats.low.slice(0, 2)], [xm, X, cleats.low.slice(2)]])) {
      b.block({ name: 'Lower shelf', visible: 'upper', section: pl, min: [a, y0, 245], max: [c, y1, 290], rip: ripSize(y1 - y0, 145), ripCuts: 1 });
      for (const q of cl) fix(q, y0, y1, yl - 120, 'lower shelf–corner cleat (from below)');
    }
    b.bending({ name: 'Wing board (board + leaning 40 kg)', L: X - xm - 45, t: tb, w: 145, n: 2, P: 400 });
    b.bending({ name: 'Platform board (saw 25 kg)', L: Wz, t: tb, w: 145, n: 2, P: 250 });
    b.message('info', `Fix the saw to the platform with 4 screws; the saw table then comes out exactly at ${H} mm, level with the wings. A fence with a measuring tape on one wing finishes it off.`);
    b.size('front', [-X, 0, H], [X, 0, H], 'h', 'upper', 0);
    b.size('front', [-xm, 0, zp], [xm, 0, zp], 'h', 'upper', 1);
    b.size('front', [-X, 0, 0], [-X, 0, H], 'v', 'left', 0);
    b.size('front', [xm, 0, zp], [xm, 0, H], 'v', 'right', 0);
    b.infoLine('Saw bay', `${Wz} mm wide, ${p.sawHeight} mm lowered`);
    b.step('Cut the legs, rails and boards (cut-list). Measure your mitre saw first: height from the base to the saw table.');
    b.step('Lay two legs parallel, bolt the cross rails on the side of the wing and screw the saw bay cross rail on the other side. Make four of these pairs, two of them mirrored.');
    b.step('Stand the pairs up and screw the long rails on the outside of the legs, tops flush. Measure the diagonals.');
    b.step('Glue and screw the corner cleats against the cross rails, tops flush, and screw the wing boards, platform boards and lower shelf boards on from below through them.');
    b.step('Fix the saw, check with a straightedge that saw table and wings are level (shim if necessary).');
  },
};


export const designs = [sawhorse, mitreSawTable];
