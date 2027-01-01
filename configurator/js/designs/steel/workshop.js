// Welded things for the workshop: a welding table, a stand for a vice or grinder, a rack with arms and a cart for the welder.
import { CASTOR, castor100 } from '../../blocks/castor.js';
import { number } from '../../blocks/parameters.js';
import { FOOT, bar, beamOf as beam, choice, evenly, feet, flatBar, floorScrew, mitredFrame, paintParameter, tick, tubeParameter, tubeSize, TUBES, wallScrew, weldRound, weldingDone } from '../../blocks/steelFrame.js';
import { E_STEEL, sway } from '../../core/steel.js';

const STEEL = () => ['steelTube', 'steelFlat', 'steelRod'];
const base = { category: 'Workshop', outside: false, welded: true, groups: STEEL, fixMat: () => 'galvanised' };

const main = (b, p, text) => b.infoLine('Outside dimension (L × W × H)', text ?? `${p.length} × ${p.width} × ${p.height} mm`);

// ---------- welding table ----------
const GAP = 25;
/** @type {import('../../types').Design} */
export const weldingTable = {
  ...base, id: 'weldingTable', name: 'Welding table', sv: 'Svetsbord',
  description: 'Table of thick flat bars with gaps between them, so a clamp fits anywhere and sparks fall through, with a grid below for clamps and tools. The first thing to weld for yourself.',
  parameters: [
    number('length', 'Length', 800, 1600, 1200), number('width', 'Depth', 475, 850, 600, { step: 25 }), number('height', 'Height', 750, 950, 850),
    tick('grid', 'Grid for tools below', true), number('gridHeight', 'Height of the grid', 200, 450, 300, { isVisible: (p) => p.grid }),
    tubeParameter('50x50x3', TUBES.heavy), paintParameter(),
  ],
  build(p, b) {
    const T = tubeSize(p.tube).t, X = p.length / 2, zu = p.height - 10, n = Math.round((p.width + GAP) / (100 + GAP)), wide = n * (100 + GAP) - GAP, Y = wide / 2;
    if (Math.abs(wide - p.width) > 1) b.adjusted(`Depth ${wide} mm: ${n} whole bars of 100 mm with gaps of ${GAP} mm.`);
    const xo = X - 40, yo = Y - 30, xi = xo - T, yi = yo - T, stiff = beam(b, p.tube);
    for (const e of [-1, 1]) {
      const P = (y, z) => [e * xo, y, z];
      b.begin('Leg frame', 'two legs and a top rail, mitred and welded all round; check that the legs are parallel');
      mitredFrame(b, { pts: [P(-yo, FOOT), P(-yo, zu), P(yo, zu), P(yo, FOOT)], n: [-e, 0, 0], section: p.tube, closed: false, names: ['Leg', 'Top rail', 'Leg'], label: 'corner of the leg frame', flush: () => [2] });
      if (p.grid) bar(b, { name: 'Grid rail', section: '40x40x2', p: [e * (xo - T / 2), -yi, p.gridHeight - 20], q: [e * (xo - T / 2), yi, p.gridHeight - 20], n: [0, 0, 1], weld: 'pq', label: 'grid rail–leg' });
      b.end();
    }
    for (const y of [-1, 1]) bar(b, { name: 'Long rail', section: p.tube, p: [-xi, y * (yo - T / 2), zu - T / 2], q: [xi, y * (yo - T / 2), zu - T / 2], n: [0, 0, 1], weld: 'pq', label: 'long rail–leg frame', flush: [2] });
    const cross = evenly(-xi, xi, 450).slice(1, -1), rails = [-xo + T / 2, ...cross, xo - T / 2];
    for (const x of cross) bar(b, { name: 'Cross rail', section: p.tube, p: [x, -yi, zu - T / 2], q: [x, yi, zu - T / 2], n: [0, 0, 1], weld: 'pq', label: 'cross rail–long rail', flush: [2] });
    for (let i = 0; i < n; i++) {
      const y = -Y + 50 + i * (100 + GAP);
      bar(b, { name: 'Table bar', section: '10x100', p: [-X, y, zu + 5], q: [X, y, zu + 5], n: [0, 0, 1], remark: 'round the top edges; weld from below only' });
      // stitches in the gaps, along the edge of the bar over every rail
      for (const x of rails) for (const s of [-1, 1]) if (Math.abs(y + s * 50) < yo - 2) b.weld({ points: [[x - 15, y + s * 50, zu], [x + 15, y + s * 50, zu]], a: 3, label: 'table bar–rail (stitch in the gap)' });
    }
    if (p.grid) for (const y of evenly(-yi + 25, yi - 25, 70)) {
      bar(b, { name: 'Grid bar', section: '5x40', p: [-xo, y, p.gridHeight + 2.5], q: [xo, y, p.gridHeight + 2.5], n: [0, 0, 1] });
      for (const e of [-1, 1]) for (const s of [-1, 1]) b.weld({ points: [[e * (xo - 32), y + s * 20, p.gridHeight], [e * (xo - 8), y + s * 20, p.gridHeight]], a: 3, label: 'grid bar–rail' });
    }
    feet(b, [-1, 1].flatMap((a) => [-1, 1].map((c) => [a * (xo - T / 2), c * (yo - T / 2), FOOT])), { size: T, outside: true });
    b.bending({ name: 'Table bar (200 kg in one place)', L: rails[1] - rails[0], P: 2000, ...flatBar(10, 100) });
    b.bending({ name: 'Long rail (200 kg in one place)', L: 2 * xi, P: 2000, ...stiff });
    b.steelCase(sway({ name: 'Frame, pushed lengthwise', H: 600, h: zu - T, L: 2 * xi, tube: stiff.tube, fy: stiff.fmd }));
    b.steelCase(sway({ name: 'Frame, pushed across', H: 600, h: zu - T, L: 2 * yi, tube: stiff.tube, fy: stiff.fmd }));
    b.tilt({ name: '100 kg on the end', P: 1000, armLoad: 40, armWeight: xo, advice: 'Longer table.' });
    b.size('front', [-X, 0, p.height], [X, 0, p.height], 'h', 'upper', 0); b.size('front', [-X, 0, 0], [-X, 0, p.height], 'v', 'left', 0);
    b.size('side', [0, -Y, p.height], [0, Y, p.height], 'h', 'upper', 0); b.size('side', [0, -yo, 0], [0, yo, 0], 'h', 'lower', 0);
    if (p.grid) b.size('front', [-X, 0, 0], [-X, 0, p.gridHeight], 'v', 'left', 1);
    main(b, p, `${p.length} × ${wide} × ${p.height} mm`);
    weldingDone(b, p, { timber: false });
    b.step('Weld the two leg frames flat on the floor, join them upside down with the long rails and the cross rails, and check both diagonals before the last welds.');
    b.step('Turn the frame over and lay the table bars on it with a spacer of 25 mm. Clamp them down on the rails, check with a long straightedge, and weld short stitches in the gaps from the middle outwards: too much heat bends the top.');
    b.step('Leave the table bars bare and rub them with oil: paint would burn and stops the current of the earth clamp. Paint the rest.');
    b.message('info', 'Paint only the frame. The table bars stay bare steel, so the earth clamp makes contact anywhere.');
  },
};

// ---------- stand for a vice or a bench grinder ----------
/** @type {import('../../types').Design} */
export const machineStand = {
  ...base, id: 'weldedMachineStand', name: 'Stand for a vice or bench grinder', sv: 'Stativ för skruvstycke eller bänkslip',
  description: 'Heavy column on a cross foot with four braces and a steel plate on top, bolted to the floor so you can pull hard on it. You need to be able to weld.',
  parameters: [
    choice('machine', 'For', 'Layout', 'vice', [['vice', 'Vice (top of the jaws at elbow height)'], ['grinder', 'Bench grinder']]),
    number('height', 'Height of the plate', 750, 1100, 900), number('foot', 'Size of the foot', 400, 700, 550),
    tubeParameter('50x50x3', TUBES.heavy), paintParameter(),
  ],
  build(p, b) {
    const T = tubeSize(p.tube).t, F = p.foot / 2, z0 = 10, zt = z0 + T, zc = p.height - 10, long = p.machine === 'grinder' ? 260 : 200, zf = z0 + T / 2;
    b.begin('Cross foot', 'one tube right through, two halves against it, a plate under each end');
    bar(b, { name: 'Foot tube', section: p.tube, p: [-F, 0, zf], q: [F, 0, zf], n: [0, 0, 1] });
    for (const s of [-1, 1]) bar(b, { name: 'Half foot tube', section: p.tube, p: [0, s * T / 2, zf], q: [0, s * F, zf], n: [0, 0, 1], weld: 'p', label: 'cross of the foot', flush: [2] });
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      // foot plate: sticks out past the tube with room for the anchor
      const at = (u) => [dx * (F + u), dy * (F + u), 5];
      bar(b, { name: 'Foot plate', section: '10x100', p: at(-90), q: at(60), n: [0, 0, 1], remark: 'drill a hole Ø11 at 25 mm from the end' });
      const c = [dy, dx, 0], edge = (u, v) => [dx * (F + u) + c[0] * v, dy * (F + u) + c[1] * v, z0];
      for (const v of [-T / 2, T / 2]) b.weld({ points: [edge(-85, v), edge(-5, v)], a: 3, label: 'foot plate–tube' });
      b.weld({ points: [edge(0, -T / 2), edge(0, T / 2)], a: 3, label: 'foot plate–tube' });
    }
    b.end();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) floorScrew(b, { pos: [dx * (F + 35), dy * (F + 35), z0], through: 10 });
    bar(b, { name: 'Column', section: p.tube, p: [0, 0, zt], q: [0, 0, zc], n: [1, 0, 0], weld: 'pq', label: 'column', remark: 'saw the ends dead square: the weld closes the tube' });
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      // flat brace on edge from the foot to the column, both ends cut at 45°
      const r = Math.min(170, F - T / 2 - 40), h = [dx, dy, 0];
      bar(b, { name: 'Brace', section: '8x50', p: [dx * (T / 2 + r), dy * (T / 2 + r), zt], q: [dx * T / 2, dy * T / 2, zt + r], n: [dy, -dx, 0], cutP: [0, 0, 1], cutQ: h, weld: 'pq', a: 3, label: 'brace' });
    }
    b.begin('Head plate', 'two flat bars side by side, welded together underneath and ground flat on top');
    for (const s of [-1, 1]) bar(b, { name: 'Head plate half', section: '10x100', p: [-long / 2, s * 50, zc + 5], q: [long / 2, s * 50, zc + 5], n: [0, 0, 1] });
    for (const s of [-1, 1]) b.weld({ points: [[s * (T / 2 + 5), 0, zc], [s * (long / 2), 0, zc]], a: 3, label: 'seam of the head plate' });
    b.weld({ points: [[-long / 2, 0, zc + 10], [long / 2, 0, zc + 10]], a: 3, label: 'seam of the head plate', flush: [0] });
    b.end();
    for (const x of [-1, 1]) for (const y of [-1, 1]) b.hole({ pos: [x * (long / 2 - 25), y * 70, zc + 10], dir: [0, 0, -1], d: 11, L: 10, label: 'hole Ø11 for the machine: measure your own first' });
    const s = beam(b, p.tube), H = p.machine === 'vice' ? 1000 : 300, arm = p.height - zt - 170, d = (H * arm ** 3) / (3 * E_STEEL * s.tube.I), sigma = (1.5 * 0.83 * H * arm) / s.tube.W;
    b.steelCase({ name: p.machine === 'vice' ? 'Column (pulling hard on a spanner)' : 'Column (pressing on the grinder)', L: arm, kind: 'cantilever', P: H, n: 1, deflection: d, max: Math.max(4, arm / 100), sigma, fmd: s.fmd, ok: sigma <= s.fmd && d <= Math.max(4, arm / 100) });
    b.size('front', [-F - 60, 0, 0], [F + 60, 0, 0], 'h', 'lower', 0); b.size('front', [-F - 60, 0, 0], [-F - 60, 0, p.height], 'v', 'left', 0);
    b.size('front', [-long / 2, 0, p.height], [long / 2, 0, p.height], 'h', 'upper', 0);
    main(b, p, `${2 * F + 120} × ${2 * F + 120} × ${p.height} mm`);
    b.infoLine('Head plate', `${long} × 200 × 10 mm`);
    b.message('info', 'Screw the four foot plates to a concrete floor. Loose on the floor this stand falls over when you pull on the vice.');
    weldingDone(b, p, { timber: false });
    b.step('Weld the cross foot upside down on a flat floor, so all four plates touch at once.');
    b.step('Clamp the column square on the cross, tack it on four sides, check with a square in both directions, and weld round. Then the four braces.');
    b.step('Weld the two halves of the head plate together, grind the top flat, drill the holes for your own machine and weld the plate on the column.');
    b.step('Drill Ø8 through the foot plates into the concrete and drive in the concrete screws.');
  },
};

// ---------- rack with arms ----------
/** @type {import('../../types').Design} */
export const armRack = {
  ...base, id: 'weldedArmRack', name: 'Material rack with steel arms', sv: 'Materialställ med stålarmar',
  description: 'Rack against the wall for long timber, tube and sheet strips: arms that slope up slightly, so nothing rolls off, on uprights with a foot. You need to be able to weld.',
  parameters: [
    number('length', 'Length', 1000, 3000, 2000), number('height', 'Height', 1200, 2200, 1900), number('arm', 'Length of the arms', 250, 500, 400),
    { id: 'levels', label: 'Levels', group: 'Layout', type: 'number', min: 2, max: 6, step: 1, defaultValue: 4 },
    choice('armLoad', 'Load per arm', 'Load', '75', [['50', '50 kg'], ['75', '75 kg'], ['100', '100 kg']]),
    tubeParameter('50x50x3', TUBES.heavy), paintParameter(),
  ],
  build(p, b) {
    const T = tubeSize(p.tube).t, H = p.height, X = p.length / 2, posts = evenly(-X + T / 2, X - T / 2, 1000), foot = p.arm + 100, tan = Math.tan((5 * Math.PI) / 180), A = 40;
    const low = 260, rows = evenly(low, H - 150, (H - 150 - low) / (p.levels - 1) + 0.01, p.levels - 1);
    for (const x of posts) {
      b.begin('Upright with arms', 'upright on its foot, the arms welded on the front at 5° upwards');
      bar(b, { name: 'Foot', section: p.tube, p: [x, 0, FOOT + T / 2], q: [x, -foot - T, FOOT + T / 2], n: [0, 0, 1], remark: 'close both ends' });
      bar(b, { name: 'Upright', section: p.tube, p: [x, -T / 2, FOOT + T], q: [x, -T / 2, H], n: [1, 0, 0], weld: 'p', label: 'upright–foot' });
      for (const z of rows) {
        const y1 = -T - p.arm, end = [x, y1, z + p.arm * tan];
        bar(b, { name: 'Arm', section: '40x40x2', p: [x, -T, z], q: end, n: [1, 0, 0], cutP: [0, 1, 0], weld: 'p', label: 'arm–upright' });
        // stop at the end of the arm: a flat bar against the end of the tube, it closes the tube too
        const u = [0, -Math.cos((5 * Math.PI) / 180), Math.sin((5 * Math.PI) / 180)], v = [0, u[2], -u[1]], c = end.map((q, i) => q + u[i] * 2.5);
        bar(b, { name: 'Stop', section: '5x40', p: c.map((q, i) => q - v[i] * A / 2), q: c.map((q, i) => q + v[i] * (A / 2 + 50)), n: u, remark: 'round the top corners' });
        weldRound(b, end, v.map((q) => q * A / 2), [A / 2, 0, 0], { a: 2, label: 'stop–arm' });
      }
      b.end();
      for (const z of [rows[0] + 120, H - 60]) wallScrew(b, { pos: [x, -T, z], dir: [0, 1, 0], through: T });
    }
    for (let i = 0; i + 1 < posts.length; i++) for (const z of [FOOT + T + 80, H - 20]) bar(b, { name: 'Tie', section: '40x40x2', p: [posts[i] + T / 2, -T / 2, z], q: [posts[i + 1] - T / 2, -T / 2, z], n: [0, 0, 1], weld: 'pq', label: 'tie–upright' });
    feet(b, posts.flatMap((x) => [[x, -T / 2, FOOT], [x, -foot - T / 2, FOOT]]), { size: T, outside: true });
    const P = Number(p.armLoad) * 10, arm = beam(b, '40x40x2'), up = beam(b, p.tube);
    // the load lies spread over the arm: the same bending as half of it at the end
    b.bending({ name: `Arm (${p.armLoad} kg spread over it)`, L: p.arm, P: P / 2, kind: 'cantilever', ...arm });
    const M = P * p.levels * (p.arm / 2 + T / 2), sigma = (1.5 * 0.83 * M) / 2 / up.tube.W, d = (M / 2) * H ** 2 / (15 * E_STEEL * up.tube.I);
    b.steelCase({ name: 'Upright (all arms loaded)', L: H, kind: 'middle', P: P * p.levels, n: 1, deflection: d, max: H / 200, sigma, fmd: up.fmd, ok: sigma <= up.fmd && d <= H / 200 });
    b.size('front', [-X, 0, H], [X, 0, H], 'h', 'upper', 0); b.size('front', [-X, 0, 0], [-X, 0, H], 'v', 'left', 0);
    if (rows.length > 1) b.size('front', [-X, 0, rows[0]], [-X, 0, rows[1]], 'v', 'left', 1);
    b.size('side', [0, -foot - T, 0], [0, 0, 0], 'h', 'lower', 0);
    main(b, p, `${p.length} × ${foot + T} × ${H} mm`);
    b.infoLine('Between two uprights', `${Math.round(posts[1] - posts[0])} mm (timber shorter than this falls through)`);
    b.message('info', 'Screw every upright to the wall with two screws. The heaviest material goes on the lowest arms.');
    weldingDone(b, p, { timber: false });
    b.step('Make one upright with its arms and use it as a pattern: clamp the next one on top of it, so all arms come at the same height.');
    b.step('Join the uprights with the ties, lying on their backs on the floor, and check both diagonals.');
    b.step('Stand the rack against the wall, drill through the holes in the uprights and screw it to the studs or into plugs.');
  },
};

// ---------- cart for the welding machine ----------
/** @type {import('../../types').Design} */
export const welderCart = {
  ...base, id: 'welderCart', name: 'Cart for a welding machine and gas bottle', sv: 'Svetsvagn för svets och gasflaska',
  description: 'Rolling cart with the machine on top at working height, a shelf for wire and helmet, and a low platform for a gas bottle with a chain. You need to be able to weld.',
  parameters: [
    number('length', 'Length', 800, 1100, 900), number('width', 'Width', 400, 600, 450), number('height', 'Height of the top', 550, 850, 700),
    number('bottle', 'Room for the gas bottle', 180, 300, 240, { hint: '10 l: Ø 175, 20 l: Ø 205–230' }),
    tubeParameter('30x30x1.5', ['30x30x1.5', '40x40x1.5', '40x40x2']), paintParameter(),
  ],
  build(p, b) {
    const T = tubeSize(p.tube).t, X = p.length / 2, Y = p.width / 2, zb = CASTOR + 10, zt = p.height, xm = -X + T + p.bottle, st = beam(b, p.tube);
    // base frame lying flat, on two flat bars that the castors are bolted to
    b.begin('Base', 'mitred frame, flat bars under both ends for the castors, bars for the floor');
    mitredFrame(b, { pts: [[-X, -Y, zb], [X, -Y, zb], [X, Y, zb], [-X, Y, zb]], n: [0, 0, 1], section: p.tube, names: ['Long base tube', 'Short base tube', 'Long base tube', 'Short base tube'], label: 'corner of the base' });
    for (const e of [-1, 1]) {
      bar(b, { name: 'Castor plate', section: '10x100', p: [e * (X - 50), -Y, zb - 5], q: [e * (X - 50), Y, zb - 5], n: [0, 0, 1], remark: 'first drill and tap four holes M8 for each castor (80 × 60 mm): the tubes above leave no room for nuts' });
      for (const y of [-1, 1]) b.weld({ points: [[e * (X - 98), y * (Y - T), zb], [e * (X - T - 5), y * (Y - T), zb]], a: 3, label: 'castor plate–base' });
    }
    const floor = (z, a, c, name) => { for (const y of evenly(-Y + T + 20, Y - T - 20, 75)) bar(b, { name, section: '5x40', p: [a, y, z - 2.5], q: [c, y, z - 2.5], n: [0, 0, 1], weld: 'pq', a: 3, label: 'shelf bar–frame', sides: [0, 2] }); };
    floor(zb + T, -X + T, X - T, 'Floor bar');
    b.end();
    // the four uprights and the frame at the top
    const zf = zb + T, zu = zt - T;
    for (const x of [xm + T / 2, X - T / 2]) for (const y of [-1, 1]) bar(b, { name: 'Upright', section: p.tube, p: [x, y * (Y - T / 2), zf], q: [x, y * (Y - T / 2), zu], n: [1, 0, 0], weld: 'pq', label: 'upright–frame' });
    b.begin('Top', 'mitred frame with bars for the machine');
    mitredFrame(b, { pts: [[xm, -Y, zu], [X, -Y, zu], [X, Y, zu], [xm, Y, zu]], n: [0, 0, 1], section: p.tube, names: ['Long top tube', 'Short top tube', 'Long top tube', 'Short top tube'], label: 'corner of the top' });
    floor(zt, xm + T, X - T, 'Top bar');
    b.end();
    // rest for the bottle: a round bar bent is out of reach for most, so two short bars and a chain
    for (const y of [-1, 1]) bar(b, { name: 'Bottle guide', section: '5x40', p: [xm, y * (Math.min(Y - T, p.bottle / 2) - 2.5), zu + T / 2], q: [xm - 90, y * (Math.min(Y - T, p.bottle / 2) - 2.5), zu + T / 2], n: [0, 1, 0], weld: 'p', a: 2, label: 'bottle guide–top', sides: [0, 2] });
    const yg = Math.min(Y - T, p.bottle / 2);
    for (const y of [-1, 1]) b.hole({ pos: [xm - 75, y * yg, zu + T / 2], dir: [0, -y, 0], d: 9, L: 5, label: 'hole Ø9 for the chain' });
    b.chain([[xm - 75, -yg, zu + T / 2], [xm - p.bottle + 10, -yg * 0.6, zu + T / 2], [xm - p.bottle + 10, yg * 0.6, zu + T / 2], [xm - 75, yg, zu + T / 2]]);
    b.article('chainRoll8', 1, 'round the bottle, with a snap hook');
    // handle at the front end
    const hx = X + 90;
    for (const y of [-1, 1]) bar(b, { name: 'Handle arm', section: '5x40', p: [X, y * (Y - 45), zu + T / 2], q: [hx, y * (Y - 45), zu + T / 2], n: [0, 1, 0], weld: 'p', a: 2, label: 'handle–top', sides: [0, 2] });
    bar(b, { name: 'Handle', section: '16x16', p: [hx - 12, -(Y - 47.5), zu + T / 2], q: [hx - 12, Y - 47.5, zu + T / 2], n: [0, 0, 1], weld: 'pq', a: 3, label: 'handle' });
    for (const e of [-1, 1]) for (const y of [-1, 1]) castor100(b, e * (X - 50), y * (Y - 55), { under: 'under the castor plate', bolts: true, across: true });
    b.bending({ name: 'Long top tube (machine of 60 kg)', L: X - xm - 2 * T, P: 600, ...st });
    b.bending({ name: 'Long base tube (100 kg in one place)', L: 2 * X - 200, P: 1000, ...st });
    b.tilt({ name: 'pushing the machine sideways at the top with 10 kg', P: 100, armLoad: zt, armWeight: Y - 55, extraKg: 40, advice: 'Wider or lower cart.' });
    b.size('front', [-X, 0, zt], [X, 0, zt], 'h', 'upper', 0); b.size('front', [-X, 0, 0], [-X, 0, zt], 'v', 'left', 0); b.size('front', [-X, 0, 0], [xm, 0, 0], 'h', 'lower', 0);
    b.size('side', [0, -Y, zt], [0, Y, zt], 'h', 'upper', 0);
    main(b, p);
    b.message('info', 'Never move the cart with the gas bottle loose: the chain is always closed, and the valve has its cap on during transport.');
    weldingDone(b, p, { timber: false });
    b.step('Weld the base and the top flat on the floor, then the uprights between them; check square on all sides.');
    b.step('Bolt the castors into the tapped holes of the castor plates, with thread locker, and hang the chain in the holes of the bottle guides.');
  },
};
