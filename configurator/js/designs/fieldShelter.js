// Field shelter (ligghall) for sheep or goats: three closed walls and an open long side, posts on post bases, horizontal boards
// outside and thick kick boards inside. Everything an animal can gnaw is untreated spruce.
// Areas: SJVFS 2019:21 (sheep, as in the reprint SJVFS 2023:34) chapter 4 table 2 and SJVFS 2019:22 (goats, SJVFS 2023:35)
// table 1; three walls with the open long side to the south: general advice to chapter 6 section 7 (jordbruksverket.se, read 2026-12-26).
import { footings } from '../blocks/footings.js';
import { axes } from '../blocks/basis.js';
import { distributeBoards } from '../blocks/distribute.js';
import { finishParameter, number, snowParameter, WIND_QP, windParameter } from '../blocks/parameters.js';
import { reportPermit } from '../blocks/permit.js';
import { BT, FRONT, PW, shelterFrame, shelterRafters, shelterRoof, SIDE, T } from '../blocks/shelterFrame.js';
import { CLAD, HB2, LOW, shelterSizes, STUD, wallBoards, wallFrame } from '../blocks/shelterWalls.js';
import { studs } from '../blocks/smallWall.js';
import { ballast, CP, uplift } from '../core/loads.js';

/** Smallest area per animal (m²): only to lie down, and with hay or silage fed inside. */
export const ANIMALS = {
  sheep: { label: 'adult sheep up to 65 kg', lie: 0.85, feed: 1.2 },
  sheepLarge: { label: 'adult sheep over 65 kg', lie: 1, feed: 1.4 },
  ewe: { label: 'ewes in the last two months before lambing', lie: 1.2, feed: 1.7 },
  eweLambs: { label: 'ewes over 65 kg with young lambs', lie: 1.35, feed: 1.9 },
  goat: { label: 'adult goats (on deep litter)', lie: 1.2, feed: 1.2 },
};
const KICK = 28;
const FRAME = { groups: ['structural'] };

/** Horizontal boards on the outside, thick kick boards on the inside of posts and studs. */
function boards(c) {
  const { b, p, X, D, zU, hv, xr } = c;
  const kick = (A, name, u0, u1, lines) => {
    b.begin(name, 'thick boards up to where the animals push and gnaw');
    for (const q of distributeBoards(LOW, p.kick, 120, 5, 60)) {
      A.block('Kick board', '28x120', [u0, PW, q.a0], [u1, PW + KICK, q.a1], { groups: ['deckingBoards_spruce'], rip: q.rip, ripCuts: q.rip ? 1 : 0, remark: 'untreated; round the edges, screw heads below the surface' });
      // the lowest board lies half on the sill: two screws side by side in the sill and two in the stud above it
      const low = q.a0 < LOW + 1, w = q.a1 - q.a0;
      for (const [u, post] of lines) for (const [du, z] of low && !post ? [[-14, 24], [14, 24], [-9, 68], [9, w - 18]] : [[-7, 0.22 * w], [7, 0.78 * w]]) A.screw([u + du, PW + KICK, q.a0 + z], [0, -1, 0], { through: KICK, receive: 95, insertion: 42, type: 'structuralScrew5', label: 'kick board–post or stud' });
    }
    b.end();
  };
  for (const s of [-1, 1]) {
    const A = axes(b, { o: [s * X, 0, 0], u: [0, 1, 0], v: [-s, 0, 0] });
    wallBoards(c, A, 'Side wall boards', 0, D + CLAD, (u) => zU(u) + hv - 4);
    kick(A, 'Side kick boards', 0, D - PW, [[PW / 2, true], ...c.side.map((u) => [u + T / 2, false])]);
  }
  const R = axes(b, { o: [0, D, 0], u: [1, 0, 0], v: [0, -1, 0] }), lines = [];
  xr.slice(1).forEach((x1, i) => {
    const a = xr[i] + PW / 2, e = x1 - PW / 2, first = i === 0, last = i === xr.length - 2;
    lines.push(...studs(a + (first ? KICK : 0), e - (last ? KICK : 0), STUD).slice(first ? 0 : 1, last ? undefined : -1).map((u) => [u + T / 2, false]), ...(last ? [] : [[x1, true]]));
  });
  wallBoards(c, R, 'Rear wall boards', -X, X, () => zU(D + CLAD) - 3);
  kick(R, 'Rear kick boards', -X + PW + KICK, X - PW - KICK, lines);
}
export default {
  id: 'fieldShelter', name: 'Field shelter for sheep or goats', sv: 'Ligghall för får och getter', category: 'Animals', outside: true,
  description: 'Open shelter for animals that stay outside: three closed walls, the open long side to the south, kick boards of thick untreated spruce and a roof calculated for snow and wind.',
  parameters: [
    { id: 'animal', label: 'Animals', group: 'Dimensions', type: 'choice', defaultValue: 'ewe', options: Object.entries(ANIMALS).map(([value, a]) => ({ value, label: a.label })) },
    { id: 'count', label: 'Number of animals', group: 'Dimensions', type: 'number', min: 2, max: 14, step: 1, defaultValue: 6 },
    { id: 'feed', label: 'Hay is fed inside', group: 'Dimensions', type: 'tick', defaultValue: false, hint: 'then every animal needs more room' },
    number('length', 'Length', 2400, 5100, 3900, { step: 100 }),
    number('depth', 'Depth', 2000, 3200, 2700, { step: 100 }),
    number('height', 'Clear height at the front', 1900, 2400, 2100, { hint: 'room to walk in with a wheelbarrow and to clean out' }),
    { id: 'pitch', label: 'Roof pitch', group: 'Dimensions', type: 'number', unit: '°', min: 5, max: 11, step: 1, defaultValue: 8 },
    number('kick', 'Height of the kick boards', 800, 1400, 1200, { hint: 'sheep: 1000 or more; goats stand up against the wall: 1400' }),
    snowParameter(), windParameter(), finishParameter('linseedPaint'),
  ],
  groups: () => ['structural', 'panel', 'deckingBoards_spruce'],
  fixMat: () => 'hotDipGalvanised',
  build(p, b) {
    const asked = p.pitch, wanted = p.length, deep = p.depth;
    let m = shelterSizes(p);
    while (!m.strong && p.depth > 2000) m = shelterSizes(p = { ...p, depth: p.depth - 100 });
    while (!m.strong && p.length > 2400) m = shelterSizes(p = { ...p, length: p.length - 100 });
    while (m.rear < 1450 && p.pitch > 5) m = shelterSizes(p = { ...p, pitch: p.pitch - 1 });
    if (p.depth < deep) b.adjusted(`Depth ${deep} → ${p.depth} mm: with this snow load the rafters cannot span more.`);
    if (p.length < wanted) b.adjusted(`Length ${wanted} → ${p.length} mm: with this snow load the front beam cannot span more.`);
    if (p.pitch < asked) b.adjusted(`Roof pitch ${asked}° → ${p.pitch}°: steeper leaves too little height at the rear.`);
    if (!m.strong || m.rear < 1400) { b.message('error', 'This does not fit: choose a higher front or less depth.'); b.abort(); return; }
    const c = { ...m, b, p };
    shelterFrame(c, { rearName: 'Rear frame', extra: FRAME, post: { remark: 'untreated: animals gnaw on it; seal the lower end with end-grain oil' } });
    wallFrame(c, { kick: KICK }); shelterRafters(c, CLAD + 60, FRAME); shelterRoof(c); boards(c); report(c);
  },
};

function report(c) {
  const { b, p, X, D, hF, hv, zU, zR, xf, xr, y0, y1, m2, fields } = c, top = zU(y0) + hv + BT, a = ANIMALS[p.animal] ?? ANIMALS.ewe;
  const area = ((2 * X - 2 * PW - 2 * KICK) * (D - PW - KICK)) / 1e6, each = p.feed ? a.feed : a.lie, room = Math.floor(area / each + 1e-6);
  if (room < p.count) b.message('error', `Too small: ${p.count} animals need ${(p.count * each).toFixed(1)} m² and the shelter has ${area.toFixed(1)} m². Make it longer or deeper, or keep fewer animals.`);
  const share = (((2 * X + 2 * SIDE) / fields) * (D / 2 + FRONT)) / 1e6 / (fields === 1 ? 2 : 1), up = uplift({ qp: WIND_QP[p.wind], cp: CP.canopy, area: share, g: 0.25 });
  const N = (c.load * 2 * X) / 1000 / (fields === 1 ? 2 : fields);
  const rear = Math.max(2, xr.length - 1) / Math.max(2, fields), foot = footings(b, xf.length, { N, U: up }).text;
  footings(b, xr.length, { N: N / rear, U: up / rear });
  b.infoLine('Footing per post', `${foot} (bearing capacity of the ground 100 kN/m²)`);
  const Lk = Math.max(...studs(PW, D - PW, STUD).map((u, i, l) => (i ? u - l[i - 1] : 0)));
  b.bending({ name: 'Kick board (two sheep push, 100 kg)', L: Lk, t: KICK, w: 120, P: 1000 });
  b.infoLine('Outside dimension (L × D × H)', `${2 * X + 2 * SIDE} × ${Math.round(y1 - y0)} × ${Math.round(top)} mm (floor plan ${2 * X} × ${D} mm)`);
  b.infoLine('Room', `${area.toFixed(1)} m² between the kick boards: ${room} animals at ${each} m² each (needed for ${p.count}: ${(p.count * each).toFixed(1)} m²)`);
  b.infoLine('Clear height', `${hF} mm at the front, ${Math.round(zR - HB2)} mm at the rear`);
  b.infoLine('Snow', `${p.snow} kN/m² on the ground: ${m2.toFixed(1)} m² of roof, up to ${N.toFixed(1)} kN on a front footing`);
  b.infoLine('Uplift', `wind blows in at the front and lifts the roof: ${up.toFixed(1)} kN on a front post, so its footing with the soil on it weighs at least ${ballast(up)} kg`);
  b.message('info', 'Rules: animals that stay outside in the cold season need a shelter (ligghall) with a dry, clean place to lie, for sheep and goats advised as three walls and a roof with the open long side to the south. Areas per animal after SJVFS 2019:21 (sheep) and the rules for goats in SJVFS 2023:35, read 2026-12-26.');
  b.message('info', 'Height: the rules for sheep and goats that we read give no smallest height for a shelter. We chose one you can work in; deep litter takes 300 mm of it by spring.');
  b.message('info', 'No pressure-treated timber: goats and sheep gnaw on it. Untreated posts stay dry on their post bases; keep litter and manure away from them and check them every year. Paint only the outside, and not within reach of goats.');
  b.message('info', 'Place it on high, drained ground and lay gravel in front of the opening. Put hay and water outside or along the side wall, so no animal blocks the opening for the others.');
  b.message('info', 'On a farm in an area without a detailed plan other rules can apply to a building for agriculture (ekonomibyggnad): ask the municipality. Within shore protection (strandskydd) you may need an exemption.', 'permit.info');
  reportPermit(b, { m2: (2 * X * D) / 1e6, ridge: top + 50 });
  b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
  b.size('front', [X, 0, 0], [X, 0, hF], 'v', 'right', 0);
  b.size('front', [-X, 0, 0], [-X, 0, p.kick], 'v', 'left', 0);
  b.size('side', [0, 0, 0], [0, D, 0], 'h', 'lower', 0);
  b.size('side', [0, y0, 0], [0, y0, zU(y0) + hv + BT], 'v', 'left', 0);
  b.size('side', [0, D, 0], [0, D, zR], 'v', 'right', 0);
  b.text('side', [0, D / 2, zU(D / 2) + hv + 120], `${p.pitch}°`);
  b.step('Mark out the footings (equal diagonals), dig them to below the frost line and pour them with the post bases in the wet concrete, all at one level.');
  b.step('Screw the beam planks together. Set the posts plumb with temporary braces, lay the beams on top and fix them with the angle brackets, then the knee braces at the front.');
  b.step('Wall frames: lay each sill on trestles and screw its studs on from below. Set the frame between the posts as one piece, screw the sill to the posts and the studs of the rear wall to the beam.');
  b.step('Saw the wedges to the roof pitch. Set every rafter on its wedges, fix it with a bracket on one side and two screws at an angle on the other; then the closing boards above the rear beam. Screw the tops of the studs in the sides to the rafter above them.');
  b.step('Screw the råspont on the rafters from the low side, nail the drip edges on and lay the roofing felt over them.');
  b.step('Screw the wall boards on from the bottom up, tongue up: first the rear, then the sides over its ends. One screw per stud, 25 mm above the lower edge.');
  b.step('Screw the kick boards on the inside, first the sides, then the rear between them. Countersink every screw and round the edges.');
}
