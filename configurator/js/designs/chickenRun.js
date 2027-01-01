// Walk-in chicken run beside a hen house: four frames of treated 45 × 70 with braces, rafters and purlins with a roof of
// profiled sheet or mesh, welded mesh all round, a strip of mesh flat on the ground against digging, a door for a person and a
// low mesh passage to the run under the haystack chicken coop (design henHouse).
// Axes: x = length, from the hen house (near end, x = 0) to the door (x = length); y = width, the roof falls to the rear (+y);
// z = 0 is the ground, the frames stand on footings that are 50 mm proud.
// Sources: Commission implementing regulation (EU) 2020/464 (organic laying hens: at least 4 m² outdoor run per hen) as a
// guide for room; welded mesh, a ground apron and latches a fox cannot lift are the usual advice against predators.
import { axes } from '../blocks/basis.js';
import { framedPanelDoor } from '../blocks/door.js';
import { DEEP, doorBatten, eavesMesh, endWall, longWall, mesh, PH, roof, S, SLOPE, Z0 } from '../blocks/meshRun.js';
import { finishParameter, fixMatParameter, number, snowParameter, windParameter, WIND_QP } from '../blocks/parameters.js';
import { studs } from '../blocks/smallWall.js';
import { rad } from '../core/geo.js';
import { bendingStrength } from '../core/strength.js';
import { template } from '../language.js';

const RAFTERS = [145, 170, 195], DOOR = 800, DOOR_TOP = 1800, PASS = 150, PASS_TOP = 405;
const WOOD = { groups: ['pressureTreated'] };

export default {
  id: 'chickenRun', name: 'Walk-in chicken run', sv: 'Hönsgård med tak', category: 'Animals', outside: true,
  description: 'Chicken run you can walk into, beside a hen house: braced frames with welded mesh, a roof of profiled sheet or mesh, a strip of mesh on the ground against foxes, a door with a latch and a low passage to the haystack chicken coop.',
  parameters: [
    number('length', 'Length (away from the hen house)', 2000, 4800, 3600, { step: 100 }),
    number('width', 'Width', 1500, 2400, 1800, { step: 50 }),
    number('height', 'Height under the roof at the low side', 1850, 2100, 1900),
    { id: 'roof', label: 'Roof', group: 'Roof', type: 'choice', defaultValue: 'sheet', options: [{ value: 'sheet', label: 'profiled sheet: dry run' }, { value: 'mesh', label: 'welded mesh: light and open' }] },
    { id: 'passage', label: 'Passage to the haystack chicken coop', group: 'Fittings', type: 'tick', defaultValue: true },
    number('overhang', 'Roof overhang of the hen house', 150, 300, 200, { group: 'Fittings', isVisible: (p) => p.passage, hint: 'the setting of the same name in the haystack chicken coop' }),
    fixMatParameter('hotDipGalvanised'),
    snowParameter('3.0'), windParameter(),
    finishParameter('none'),
  ],
  groups: () => ['pressureTreated'],
  build(p, b) {
    const L = p.length, h = p.width / 2, ta = Math.tan(rad(SLOPE)), ca = Math.cos(rad(SLOPE)), sa = Math.sin(rad(SLOPE));
    const zr = (y) => Z0 + p.height + (h - y) * ta;               // underside of the rafters = top of the wall rails
    const heavy = Number(p.snow) >= 4.5;                          // closer rafters and purlins in heavy snow
    const xs = studs(0, L, heavy ? (Number(p.snow) >= 5 ? 550 : 700) : 1000);
    const q = Number(p.snow) * 0.8 + 0.2;                         // snow on the roof (shape factor 0.8) + own weight, kN/m²
    // the lowest rafter that carries the roof
    const span = p.width - DEEP, bay = xs[1] - xs[0];
    const stress = (rh) => (1.5 * q * 1e-3 * bay * span * span * 6 * 1.25) / (8 * S * rh * rh);   // as b.bending does, from the same point load
    const RH = RAFTERS.find((rh) => stress(rh) <= bendingStrength({ t: rh, w: S, duration: 'medium', serviceClass: 3, outdoor: true })) ?? RAFTERS.at(-1);
    const k = { b, p, L, h, ta, ca, sa, zr, xs, q, RH, purlinMax: heavy ? 450 : 600, zn: Z0 + 950, hv: RH / ca };
    longWall(k, -1); longWall(k, 1); endWall(k, 0, { half: PASS, head: Z0 + PASS_TOP + S, opening: p.passage }); endWall(k, 1, { half: DOOR / 2, head: Z0 + DOOR_TOP, opening: true });
    door(k); if (p.passage) passage(k); roof(k, { near: p.passage ? 40 : 100 }); netting(k); report(k);
  },
};

/** Door for a person: braced frame of 45 × 70 with mesh, hung outside the door studs. */
function door(k) {
  const { b, L } = k;
  const A = axes(b, { o: [L + S, 0, 0], u: [0, 1, 0], v: [-1, 0, 0] });
  const u0 = -DOOR / 2 - 15, u1 = DOOR / 2 + 15, z0 = Z0 + 5, z1 = Z0 + DOOR_TOP + 30;
  b.begin('Battens beside the opening', 'beside the door, as thick as the door: for the hinges and the hasp');
  for (const s of [-1, 1]) doorBatten(k, { x: L, out: 1, s, edge: s * u1, z1, half: DOOR / 2 });
  b.end();
  b.begin('Door', 'braced frame with mesh on the outside, over the door studs, which are its stop');
  const { rails } = framedPanelDoor(A, { u0, u1, z0, z1, v: 0, size: '45x70' });
  for (const [r0, r1] of rails) b.hardware({ id: 'teeHinge', pos: A.p(u0 + 150, 0, (r0 + r1) / 2), n: [1, 0, 0], as: [0, 1, 0], hingeAxis: [0, 0, 1], pin: A.p(u0, 0, (r0 + r1) / 2), size: [300, 40, 3], label: 'T-hinge', explanation: 'door: short leaf on the batten beside it' });
  b.hardware({ id: 'hasp', pos: A.p(u1 - 15, 0, 1100), n: [1, 0, 0], as: [0, 1, 0], size: [100, 40, 4], label: 'hasp', explanation: 'eye on the batten; door closed with a carabiner' });
  b.hardware({ id: 'towerBolt', pos: A.p(DOOR / 2 - 40, S, 1100), n: [-1, 0, 0], as: [0, 1, 0], size: [70, 30, 8], label: 'sliding bolt', explanation: 'on the inside, into a hole Ø12 in the door stud: the door stays shut while you are in the run' });
  b.hardware({ id: 'pullHandle', pos: A.p(u1 - 35, 0, 1000), n: [1, 0, 0], as: [0, 0, 1], size: [150, 25, 4], label: 'handle' });
  b.article('carabiner', 1, 'through the eye of the hasp: a fox or a marten does not lift it');
  b.end();
  k.door = { u0, u1, z0, z1 };
}

/** Low passage of battens with mesh, from the hen house's mesh to the end wall of the run. */
function passage(k) {
  const { b, p } = k;
  const len = p.overhang + 100 + 95;                             // past the roof overhang, to the mesh inside the posts
  b.begin('Passage', 'two side frames of battens with mesh, screwed to the end studs of the run');
  for (const s of [-1, 1]) {
    const y0 = s < 0 ? -PASS - S : PASS, ym = y0 + S / 2;
    b.block({ name: 'Passage rail', section: '45x45', ...WOOD, min: [-len, y0, Z0], max: [0, y0 + S, Z0 + S] });
    b.block({ name: 'Passage rail', section: '45x45', ...WOOD, min: [-len, y0, PASS_TOP], max: [0, y0 + S, PASS_TOP + S] });
    for (const x of [-len, -S]) {
      b.block({ name: 'Passage post', section: '45x45', ...WOOD, min: [x, y0, Z0 + S], max: [x + S, y0 + S, PASS_TOP] });
      for (const d of [-9, 9]) {
        b.screw({ pos: [x + S / 2 + d, ym, Z0], dir: [0, 0, 1], through: S, receive: 200, insertion: 50, type: 'structuralScrew5', label: 'passage rail–post' });
        b.screw({ pos: [x + S / 2 + d, ym, PASS_TOP + S], dir: [0, 0, -1], through: S, receive: 200, insertion: 50, type: 'structuralScrew5', label: 'passage rail–post' });
      }
    }
    for (const z of [Z0 + S / 2, PASS_TOP + S / 2]) for (const d of [-9, 9]) b.screw({ pos: [DEEP, ym + d, z], dir: [-1, 0, 0], through: DEEP, receive: len, insertion: 50, type: 'structuralScrew5', label: 'end stud–passage rail (from inside the run)' });
  }
  b.block({ name: 'Passage cross batten', section: '45x45', ...WOOD, min: [-len, -PASS, PASS_TOP], max: [-len + S, PASS, PASS_TOP + S] });
  for (const s of [-1, 1]) for (const d of [-9, 9]) b.screw({ pos: [-len + S / 2 + d, s * (PASS + S), PASS_TOP + S / 2], dir: [0, -s, 0], through: S, receive: 2 * PASS, insertion: 50, type: 'structuralScrew5', label: 'passage rail–cross batten' });
  for (const s of [-1, 1]) mesh(k, 'Passage mesh', [[-len, s * (PASS + S), Z0], [0, s * (PASS + S), Z0], [0, s * (PASS + S), PASS_TOP + S], [-len, s * (PASS + S), PASS_TOP + S]], [0, s, 0]);
  mesh(k, 'Passage mesh', [[-len, -PASS - S, PASS_TOP + S], [0, -PASS - S, PASS_TOP + S], [0, PASS + S, PASS_TOP + S], [-len, PASS + S, PASS_TOP + S]], [0, 0, 1]);
  b.end();
  k.len = len;
}

/** Mesh on the outside of the frames and the door, and the apron flat on the ground. */
function netting(k) {
  const { b, p, L, h, zr, door: dr } = k;
  for (const s of [-1, 1]) mesh(k, 'Wall mesh', [[0, s * h, Z0], [L, s * h, Z0], [L, s * h, zr(s * h)], [0, s * h, zr(s * h)]], [0, s, 0]);
  for (const [x, far] of [[0, 0], [L, 1]]) {
    const n = [far ? 1 : -1, 0, 0], half = far ? DOOR / 2 : p.passage ? PASS + S : 0, top = far ? dr.z1 - 30 : PASS_TOP + S;
    const piece = (ya, yc, za, zc = null) => mesh(k, 'End mesh', [[x, ya, za], [x, yc, za], [x, yc, zc ?? zr(yc)], [x, ya, zc ?? zr(ya)]], n);
    if (!half) { piece(-h, h, Z0); continue; }
    piece(-h, -half, Z0); piece(half, h, Z0); piece(-half, half, top);
  }
  mesh(k, 'Door mesh', [[L + S, dr.u0, dr.z0], [L + S, dr.u1, dr.z0], [L + S, dr.u1, dr.z1], [L + S, dr.u0, dr.z1]], [1, 0, 0]);
  eavesMesh(k);
  b.message('info', 'Under the roof: close the space between the rafters over the long walls, and between the purlins over the end walls, with strips of the same mesh stapled all round: a marten gets through a gap of a few centimetres.');
  const R = 500;
  for (const [a, c] of [[[0, -h - R], [L + R, -h]], [[0, h], [L + R, h + R]], [[L, -h], [L + R, h]]]) mesh(k, 'Ground apron (mesh flat on the ground)', [[a[0], a[1], 1], [c[0], a[1], 1], [c[0], c[1], 1], [a[0], c[1], 1]], [0, 0, 1]);
  b.article('weldedMesh', Math.ceil(k.meshM2 * 10) / 10, 'frames, door, apron and passage, with overlaps');
  b.article('meshStaples', Math.ceil(k.meshM2 / 12), 'every 5 cm along the edges of each frame');
  b.article('meshPin', Math.ceil((2 * L + 2 * h) / 500), 'hold the apron on the ground until grass grows through it');
}

function report(k) {
  const { b, p, L, h, zr, xs, q, m2, purlinGap, x1, RH } = k;
  const span = 2 * h - DEEP, bay = xs[1] - xs[0], sheet = p.roof === 'sheet';
  const strength = { duration: 'medium', serviceClass: 3, consequence: 'high' };
  b.bending({ name: 'Rafter (snow on the roof)', L: span, t: RH, w: S, P: 0.625 * q * 1e-3 * bay * span, ...strength });
  b.bending({ name: 'Purlin (snow on the roof)', L: bay - S, t: PH, w: S, P: 0.625 * q * 1e-3 * purlinGap * bay, ...strength });
  // wind under an open roof: net uplift coefficient 1.3 for sheet, a mesh roof catches a quarter of it
  const up = Math.max(0, WIND_QP[p.wind] * 1.3 * (sheet ? 1 : 0.25) * m2 * 1.5 - 0.9 * 1.2), each = Math.round((up * 100) / (2 * xs.length));
  if (each > 180) b.message('error', 'The wind lifts this roof more than the footings hold: choose a smaller run, a more sheltered place or a mesh roof.');
  // one footing Ø200 × 600 with the soil on it holds about 90 kg; more: a wider one with twice the concrete
  const wide = each > 90;
  if (wide) b.article('concreteBag', 4 * 2 * xs.length, 'holes Ø300 under the studs, no form tube; top 50 mm above the ground');
  else b.article('concreteFooting', 2 * xs.length, 'under every stud of the long walls, top 50 mm above the ground');
  const area = (L * 2 * h) / 1e6, snow = Math.round((Number(p.snow) * 0.8 * m2 * 100) / 10) * 10;
  b.infoLine('Outside dimension (L × W × H)', `${x1 - k.x0} × ${Math.round(k.y1 - k.y0)} × ${Math.round(zr(k.y0) + k.hv + PH + 20)} mm (frames ${L} × ${2 * h} mm)`);
  b.infoLine('Run', template('{m2} m², {h} mm high at the low side', { m2: area.toFixed(1), h: p.height }));
  b.infoLine('Room', template('hens at 4 m² each: {n}, or {m} with the run under the hen house', { n: Math.floor(area / 4), m: Math.floor((area + 2.6) / 4) }));
  b.infoLine('Snow on the roof', template('{sk} kN/m² on the ground, shape factor 0.8: about {kg} kg on {m2} m²', { sk: p.snow, kg: snow, m2: m2.toFixed(1) }));
  b.infoLine('Wind', template('up to {kg} kg of lift per footing: make footings of Ø{d} mm, 600 mm deep', { kg: each, d: wide ? 300 : 200 }));
  b.message('info', 'Snow: rafters and purlins are calculated for the chosen snow load, also under a mesh roof, where wet snow sticks and freezes. Brush heavy snow off in a hard winter.');
  b.message('info', 'Against fox, marten and hawk: welded mesh, never thin hexagonal chicken netting, stapled all round; lay the ground strip flat outside and pin it; close door and hatch every evening.');
  b.message('info', 'Room: EU rules for organic eggs ask 4 m² of outdoor run per hen; that is a guide, not a rule for a hobby flock. Every keeping of poultry must be registered with Jordbruksverket, and hens may have to stay under a tight roof during bird flu: choose the sheet roof for that.');
  if (p.passage) b.message('info', 'Passage: cut the mesh of the run under the haystack chicken coop, between its posts, to the inside of the passage, fold the edges back and staple them to the battens. The coop floor must be at least 650 mm high; set the end of the run so far from the posts that the passage reaches the mesh.');
  b.size('front', [0, 0, 0], [L, 0, 0], 'h', 'lower', 0);
  b.size('front', [L, 0, 0], [L, 0, zr(0)], 'v', 'right', 0);
  b.size('side', [0, -h, 0], [0, h, 0], 'h', 'lower', 0);
  b.size('side', [0, -h, 0], [0, -h, zr(-h)], 'v', 'left', 0);
  b.size('side', [0, h, 0], [0, h, zr(h)], 'v', 'right', 0);
  b.text('side', [0, 0, zr(0) + 300], `${SLOPE}°`);
  b.step('Mark out the run beside the hen house (equal diagonals) and dig the holes for the footings below the frost line.');
  b.step('Make the two long walls flat on the ground: rails, studs, halfway rails and braces. Screw a ground anchor with a bolt through its lowest hole to the outside of every stud, staple the mesh on and stand the walls over the holes on temporary struts.');
  b.step('Fit the two end walls between them, check for square and level, then fill the holes with concrete round the ground anchors and let it harden for a week.');
  b.step('Lay the rafters over the studs, the purlins across them, then the roof sheet or mesh.');
  b.step('Staple the mesh on the end walls, lay the ground strip flat outside and pin it. Screw the battens beside the door opening over the mesh, hang the door between them and fit hasp, bolt and handle.');
  if (p.passage) b.step('Build the passage, push it between the posts of the hen house to its mesh and screw it to the end studs of the run.');
}
