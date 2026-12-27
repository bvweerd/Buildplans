// Sieve for soil and compost. Either a flat sieve that is shaken back and forth on the rim of a wheelbarrow, or a standing
// screen: a sloped frame on two legs with a chain, where the soil is thrown against the mesh and the stones roll off.
// The mesh lies between the frame and cover laths, so no cut wire ends stick out.
import { axes } from '../../blocks/basis.js';
import { WOOD_OUTSIDE, finishParameter, fixMatParameter, number, speciesParameter } from '../../blocks/parameters.js';
import { template } from '../../language.js';

const T = 45, H = 95, LT = 28, LW = 45, HANDLE = 130;
const MESH = {
  fine: { article: 'weldMesh6', label: 'fine, 6 × 6 mm (seed and top dressing)' },
  medium: { article: 'chickenWire', label: 'medium, 13 × 13 mm (compost and potting soil)' },
  coarse: { article: 'weldMesh25', label: 'coarse, 12.5 × 25 mm (stones and roots out of garden soil)' },
};
const barrow = (p) => p.kind !== 'legs';

export default {
  id: 'soilSieve', name: 'Soil sieve', sv: 'Jordsåll', category: 'Garden & patio', outside: true,
  description: 'Sieve for soil and compost: a flat sieve with handles that you shake on the wheelbarrow, or a standing screen on its own legs that you throw the soil against.',
  parameters: [
    { id: 'kind', label: 'Kind', group: 'Layout', type: 'choice', defaultValue: 'barrow', options: [{ value: 'barrow', label: 'on the wheelbarrow' }, { value: 'legs', label: 'standing screen on legs' }] },
    { id: 'mesh', label: 'Mesh', group: 'Layout', type: 'choice', defaultValue: 'medium', options: Object.entries(MESH).map(([value, m]) => ({ value, label: m.label })) },
    number('barrow', 'Wheelbarrow tray width (inside the rim)', 500, 750, 600, { hint: 'measure where the sieve will lie', isVisible: barrow }),
    number('length', 'Sieve length', 600, 1000, 800, { isVisible: barrow }),
    number('screenWidth', 'Screen width', 600, 900, 700, { isVisible: (p) => !barrow(p) }),
    number('screenLength', 'Screen length (along the slope)', 900, 1300, 1100, { isVisible: (p) => !barrow(p) }),
    speciesParameter(WOOD_OUTSIDE), fixMatParameter('hotDipGalvanised'), finishParameter('none'),
  ],
  groups: (p) => WOOD_OUTSIDE[p.material].groups,
  build(p, b) { (barrow(p) ? flat : standing)(b, p, MESH[p.mesh] ?? MESH.medium); },
};

function meshSheet(b, m, poly, n, as, m2, kg) {
  b.cladding({ name: 'Sieve mesh', poly, n, as, t: 1.5, colour: '#9a9ea3', seeThrough: 0.25, mesh: true, kg });
  b.article(m.article, Math.ceil(m2 * 10) / 10, 'sieve, cut to the outside of the cover laths minus 10 mm');
  b.article('meshStaples', 1, 'sieve: every ± 50 mm in the frame before the laths go on');
}

function flat(b, p, m) {
  const L = p.length, W = p.barrow + 100, X = L / 2, Y = W / 2, z = LT + LW;   // underside of the frame: above guide strips and laths
  const zf = z;
  b.begin('Sieve frame', 'two long sides with handles, two end boards between them', { turned: true });
  for (const d of [-1, 1]) b.block({ name: 'Frame side', section: '45x95', min: [-X - HANDLE, d < 0 ? -Y : Y - T, zf], max: [X + HANDLE, d < 0 ? -Y + T : Y, zf + H], chamfer: { direction: [0, 0, 1], size: 20 }, remark: 'the ends are the handles: round them well' });
  for (const e of [-1, 1]) {
    b.block({ name: 'Frame end', section: '45x95', min: [e < 0 ? -X : X - T, -Y + T, zf], max: [e < 0 ? -X + T : X, Y - T, zf + H] });
    for (const d of [-1, 1]) for (const dz of [28, 68]) b.screw({ pos: [e * (X - T / 2), d * Y, zf + dz], dir: [0, -d, 0], through: T, receive: W - 2 * T, insertion: 55, type: 'structuralScrew5', label: 'frame side–frame end' });
  }
  b.end();
  // mesh between the underside of the frame and the cover laths
  b.begin('Mesh and cover laths', 'mesh stapled under the frame, laths over its edges');
  meshSheet(b, m, [[-X + 10, -Y + 10, zf], [X - 10, -Y + 10, zf], [X - 10, Y - 10, zf], [-X + 10, Y - 10, zf]], [0, 0, -1], [1, 0, 0], (L * W) / 1e6, (L * W * 1.6) / 1e6);
  const zl = zf - LT;
  for (const d of [-1, 1]) {
    const y0 = d < 0 ? -Y : Y - LW;
    b.block({ name: 'Long cover lath', section: '28x45', min: [-X, y0, zl], max: [X, y0 + LW, zf] });
    for (let i = 0, n = Math.ceil((L - 140) / 200); i <= n; i++) b.screw({ pos: [-X + 70 + (i * (L - 140)) / n, d * (Y - T / 2), zl], dir: [0, 0, 1], through: LT, receive: H, insertion: 30, type: 'deckScrew', label: 'cover lath–frame (through the mesh)' });
  }
  const cross = [-X, X - LW, ...(L > 650 ? [-LW / 2] : [])];
  for (const x of cross) {
    const mid = Math.abs(x + LW / 2) < 1;
    b.block({ name: mid ? 'Mesh support lath' : 'End cover lath', section: '28x45', min: [x, -Y + LW, zl], max: [x + LW, Y - LW, zf], remark: mid ? 'carries the mesh halfway' : undefined });
    if (!mid) for (const f of [-0.6, -0.2, 0.2, 0.6]) b.screw({ pos: [x + LW / 2, f * (Y - LW), zl], dir: [0, 0, 1], through: LT, receive: H, insertion: 30, type: 'deckScrew', label: 'cover lath–frame (through the mesh)' });
  }
  b.end();
  // guide strips inside the barrow rim: the sieve slides along the barrow, not off it
  b.begin('Guide strips', 'two strips under the laths that run inside the barrow rim');
  const yg = p.barrow / 2 - 30;
  for (const d of [-1, 1]) {
    const y0 = d < 0 ? -yg : yg - LW;
    b.block({ name: 'Guide strip', section: '28x45', min: [-X, y0, zl - LT], max: [X, y0 + LW, zl], chamfer: [{ direction: [1, 0, -1], size: 12 }, { direction: [-1, 0, -1], size: 12 }] });
    for (const x of cross) for (const dx of [12, 33]) b.screw({ pos: [x + dx, y0 + LW / 2, zl - LT], dir: [0, 0, 1], through: LT, receive: LT, insertion: 22, type: 'deckScrew', label: 'guide strip–cover lath' });
  }
  b.end();
  // the middle lath is held by the guide strips; its ends end against the long laths
  b.bending({ name: 'End cover lath (a shovelful of wet soil, 25 kg)', L: W - 2 * T, t: LT, w: LW, n: 2, P: 250, limit: 50 });
  b.size('front', [-X - HANDLE, 0, zf], [X + HANDLE, 0, zf], 'h', 'lower', 1);
  b.size('front', [-X, 0, zf], [X, 0, zf], 'h', 'lower', 0);
  b.size('side', [0, -Y, zf], [0, Y, zf], 'h', 'lower', 0);
  b.size('side', [0, Y, 0], [0, Y, zf + H], 'v', 'right', 0);
  b.infoLine('Outside dimension', `${L + 2 * HANDLE} × ${W} × ${zf + H} mm`);
  b.infoLine('Sieve opening', `${L - 2 * T} × ${W - 2 * T} mm`);
  b.message('info', template('The sieve lies across the barrow and sticks out 50 mm on both sides. The barrow rim must be at least {w} mm long inside, or the sieve cannot slide.', { w: Math.round(L * 0.8) }));
  b.message('info', 'Shovel on a little at a time and shake along the barrow. Tip the stones and roots out at the end, so the mesh does not carry them.');
  b.step('Cut the frame parts and round the handle ends. Screw the two end boards between the long sides and check the diagonals.');
  b.step('Turn the frame over. Cut the mesh, stretch it flat and staple it on, starting in the middle of a long side.');
  b.step('Screw the long and cross laths through the mesh into the frame, so every cut wire end is covered.');
  b.step('Screw on the two guide strips, turn the sieve over and try it on the barrow.');
}

function standing(b, p, m) {
  const W = p.screenWidth, L = p.screenLength, X = W / 2, th = (45 * Math.PI) / 180, c = Math.cos(th), s = Math.sin(th);
  // local axes of the screen: s along the slope (from the foot), h square to it (towards the thrower)
  const Q = (u, h, x) => [x, u * c - h * s, u * s + h * c], dir = [0, c, s], nor = [0, -s, c];
  const side = (e) => (e < 0 ? -X : X - T);
  const phi = (68 * Math.PI) / 180, cp = Math.cos(phi), sp = Math.sin(phi);
  const bolt = Q(L - 80, H / 2, 0), [, by, bz] = bolt, footY = by + bz / Math.tan(phi);
  b.begin('Screen frame', 'two sloped sides with a top and a bottom rail');
  for (const e of [-1, 1]) {
    const x = side(e);
    b.part({ name: 'Screen side', section: '45x95', poly: [Q(0, 0, x), Q(L, 0, x), Q(L, H, x), Q(-H, H, x)], n: [1, 0, 0], as: dir, length: L + H, angleA: 45, angleB: 0, remark: 'foot sawn level (45°), top square' });
  }
  const rail = (name, u0, w, h0, h1, section) => {
    const onEdge = h1 - h0 > w, x0 = -X + T, x1 = X - T;       // on edge: the thickness runs along the slope
    b.part({ name, section, poly: onEdge ? [Q(u0, h0, x0), Q(u0, h0, x1), Q(u0, h1, x1), Q(u0, h1, x0)] : [Q(u0, h0, x0), Q(u0, h0, x1), Q(u0 + w, h0, x1), Q(u0 + w, h0, x0)], n: onEdge ? dir : nor, as: [1, 0, 0], length: W - 2 * T });
    for (const e of [-1, 1]) for (const f of w > 60 || h1 - h0 > 60 ? [0.3, 0.7] : [0.5]) {
      const u = u0 + w * (h1 - h0 > w ? 0.5 : f), h = h0 + (h1 - h0) * (h1 - h0 > w ? f : 0.5);
      b.screw({ pos: Q(u, h, e * X), dir: [-e, 0, 0], through: T, receive: W - 2 * T, insertion: 55, type: 'structuralScrew5', label: 'screen side–screen rail' });
    }
  };
  rail('Bottom screen rail', 60, T, 0, H, '45x95');
  rail('Top screen rail', L - T, T, 0, H, '45x95');
  const midU = (60 + T + L - T) / 2;
  rail('Mesh support lath', midU - LW / 2, LW, H - LT, H, '28x45');
  b.end();
  b.begin('Mesh and cover laths', 'mesh on the face, laths over its edges, folded round the bottom rail');
  meshSheet(b, m, [Q(60, H, -X + 10), Q(60, H, X - 10), Q(L - 5, H, X - 10), Q(L - 5, H, -X + 10)], nor, dir, (W * L) / 1e6, (W * L * 1.6) / 1e6);
  for (const e of [-1, 1]) {
    const x0 = e < 0 ? -X : X - LW;
    b.part({ name: 'Long cover lath', section: '28x45', poly: [Q(30, H, x0), Q(30, H, x0 + LW), Q(L, H, x0 + LW), Q(L, H, x0)], n: nor, as: dir, length: L - 30 });
    for (let i = 0, n = Math.ceil((L - 200) / 200); i <= n; i++) b.screw({ pos: Q(80 + (i * (L - 140)) / n, H + LT, e * (X - T / 2)), dir: nor.map((v) => -v), through: LT, receive: H, insertion: 30, type: 'deckScrew', label: 'cover lath–frame (through the mesh)' });
  }
  b.part({ name: 'Top cover lath', section: '28x45', poly: [Q(L - LW, H, -X + LW), Q(L - LW, H, X - LW), Q(L, H, X - LW), Q(L, H, -X + LW)], n: nor, as: [1, 0, 0], length: W - 2 * LW });
  for (const f of [-0.6, -0.2, 0.2, 0.6]) b.screw({ pos: Q(L - T / 2, H + LT, f * (X - LW)), dir: nor.map((v) => -v), through: LT, receive: H, insertion: 30, type: 'deckScrew', label: 'cover lath–frame (through the mesh)' });
  // the lower edge of the mesh is folded over the end face of the bottom rail and clamped there
  b.part({ name: 'Bottom cover lath', section: '28x45', poly: [Q(32, H - LW, -X + T), Q(32, H - LW, X - T), Q(32, H, X - T), Q(32, H, -X + T)], n: dir, as: [1, 0, 0], length: W - 2 * T, remark: 'under the lower edge of the mesh: stones roll off over it' });
  for (const f of [-0.7, -0.25, 0.25, 0.7]) b.screw({ pos: Q(32, H - LW / 2, f * (X - T)), dir, through: LT, receive: T, insertion: 30, type: 'deckScrew', label: 'bottom cover lath–bottom rail' });
  b.end();
  b.begin('Legs', 'two legs bolted to the screen sides, with a rail between them and a chain to the screen');
  const legW = 70;
  for (const e of [-1, 1]) {
    const x = e < 0 ? -X - T : X;
    const at = (z, o) => [x, footY - z / Math.tan(phi) + o / sp, z];   // o: offset square to the leg centre line
    const zTop = bz + 60 * sp;
    b.part({ name: 'Screen leg', section: '45x70', poly: [at(0, -legW / 2), at(0, legW / 2), at(zTop, legW / 2), at(zTop, -legW / 2)], n: [1, 0, 0], as: [0, -cp, sp], length: zTop / sp + legW / Math.tan(phi), angleA: 22, angleB: 22, remark: 'both ends sawn level' });
    b.bolt({ pos: [e * (X + T), by, bz], dir: [-e, 0, 0], clamp: 2 * T, d: 10, label: 'leg–screen side' });
  }
  const zr = 250, yr = footY - zr / Math.tan(phi);
  b.block({ name: 'Leg rail', section: '45x70', min: [-X, yr - T / 2, zr - 35], max: [X, yr + T / 2, zr + 35] });
  for (const e of [-1, 1]) for (const dz of [-18, 18]) b.screw({ pos: [e * (X + T), yr - dz / Math.tan(phi), zr + dz], dir: [-e, 0, 0], through: T, receive: W, insertion: 55, type: 'structuralScrew5', label: 'leg–leg rail' });
  b.end();
  const chainU = 320, [, cy, cz] = Q(chainU, H / 2, 0);
  for (const e of [-1, 1]) {
    const x = e * (X + 3), lz = cz, ly = footY - lz / Math.tan(phi);
    b.chain([[e * (X - 3), cy, cz], [x, cy, cz], [x, ly, lz], [e * (X + 3), ly, lz]]);
    b.hardware({ id: 'eyeScrew', pos: [e * X, cy, cz], n: [e, 0, 0], as: [0, 1, 0], size: [16, 16, 4], label: 'eye screw for the chain' });
    b.hardware({ id: 'eyeScrew', pos: [e * (X + T), ly, lz], n: [e, 0, 0], as: [0, 1, 0], size: [16, 16, 4], label: 'eye screw for the chain' });
  }
  const chainLen = footY - cz / Math.tan(phi) - cy;
  b.article('lightChain', Math.ceil((2 * chainLen + 200) / 100) / 10, 'two chains that hold the screen at 45°');
  b.bending({ name: 'Mesh support lath (two shovelfuls, 30 kg)', L: W - 2 * T, t: LT, w: LW, n: 1, P: 150, limit: 50 });
  const yBack = footY + legW / 2 / sp, yFront = -H * c - H * s;
  b.tilt({ name: 'a shovelful thrown hard against the screen (10 kg)', P: 100, armLoad: (L / 2) * s, armWeight: (yBack - yFront) / 2, extraKg: 8 });
  b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
  b.size('front', [-X - T, 0, 0], [X + T, 0, 0], 'h', 'lower', 1);
  b.size('side', [0, yFront, 0], [0, yBack, 0], 'h', 'lower', 0);
  b.size('side', [0, yBack, 0], [0, yBack, L * s + H * c], 'v', 'right', 0);
  b.text('side', [0, 120, 40], '45°');
  b.infoLine('Outside dimension', `${W + 2 * T} × ${Math.round(yBack - yFront)} × ${Math.round(Math.max(L * s + (H + LT) * c, bz + 60 * sp))} mm`);
  b.infoLine('Sieve opening', `${W - 2 * T} × ${L - 105} mm`);
  b.message('info', 'Stand the screen on flat ground with both chains tight and throw the soil against the upper half. What rolls off the front is stones and roots. Fold the legs in against the frame for the winter and store it dry.');
  b.step('Saw the two screen sides with the foot at 45°. Screw the bottom, top and middle rails between them and check the diagonals.');
  b.step('Staple the mesh on the face, from the top downwards and stretched tight; fold it over the lower face of the bottom rail.');
  b.step('Screw the cover laths over every edge of the mesh.');
  b.step('Screw the leg rail between the legs. Bolt the legs to the sides, not tighter than that they still turn.');
  b.step('Turn in the eye screws, hang the chains and set the screen at 45°.');
}
