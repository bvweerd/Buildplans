// Hand extractor for honey: a square cage with four combs turns in a food-grade drum. The drum stands in a heavy frame that also
// carries the bearing above it, so the cage runs true.
import { axes, distribution } from '../../blocks/basis.js';
import { legFrame, RAIL } from '../../blocks/legFrame.js';
import { finishParameter } from '../../blocks/parameters.js';
import { roundShape } from '../../blocks/roundShape.js';
import { slattedShelf } from '../../blocks/workTable.js';

const DR = 260, DH = 600, SHELF = 350, S = 28;             // drum: radius and height; shelf (a pail fits under the tap); slat
const C = 150, CH = 385, STEEL = '#c3c8cc';              // half the cage plate; clear height for a comb on its end

export default {
  id: 'honeyExtractor', name: 'Honey extractor for four combs', sv: 'Honungsslunga för fyra ramar', category: 'Kitchen & dining', outside: false,
  description: 'Hand-turned extractor for a few hives: four combs lean against the mesh of a cage in a food-grade drum, on a stand high enough for a pail under the tap.',
  parameters: [
    { id: 'ballast', label: 'Ballast (paving slab)', group: 'Layout', type: 'tick', defaultValue: true, hint: 'a paving slab on the frame stops it from walking' },
    finishParameter('furnitureOil'),
  ],
  groups: () => ['structural', 'planed', 'batten'],
  fixMat: () => 'stainless_a2',
  build(p, b) {
    const Y = DR + 20 + RAIL, X = Y + 40, A = axes(b), zd = SHELF + S, zt = zd + DH + 40;
    b.begin('Stand', 'four legs with bolted rails; the drum stands between them on the shelf');
    legFrame(A, { X, Y, top: zt, rails: [{ name: 'Top', z: zt - 95, h: 95 }, { name: 'Shelf', z: SHELF - 70, h: 70 }] });
    b.end();
    slattedShelf({ b, A, X, Y, yi: Y - RAIL }, SHELF);
    bridge(b, A, { Y, zt });
    const zc = zd + 85;                                      // underside of the lower cage plate: above the honey
    cage(b, A, zc);
    roundShape(b, 'Drum (food-grade, with tap)', [0, 0, zd], 2, DR, DH, '#e8ebee', { seeThrough: 0.25 });
    roundShape(b, 'Honey tap', [0, -DR - 60, zd + 45], 1, 22, 62, '#c9a227');
    roundShape(b, 'Shaft Ø25', [0, 0, zd + 4], 2, 12.5, zt + 45 + 90 - zd, STEEL);
    b.article('honeyDrum', 1, 'stands on the shelf');
    b.article('shaft25Long', 1, 'through the cage; the lower end turns in a plastic cup on the bottom of the drum');
    b.article('crankDrive', 1, 'on the bridge, turns the shaft');
    if (p.ballast) b.article('pavingSlab', 1, 'on the end of the shelf or on the floor rails, as ballast');
    b.bending({ name: 'Bridge (leaning on the crank)', L: 2 * Y, t: 45, w: 95, P: 400 });
    b.tilt({ name: 'pulling on the crank', P: 80, armLoad: zt + 60, armWeight: Y - 60, extraKg: p.ballast ? 30 : 12 });
    b.infoLine('Outside dimension (W × D × H)', `${2 * X} × ${2 * Y} × ${Math.round(zt + 45)} mm`);
    b.infoLine('Combs', '4 × low normal (366 × 222 mm), standing on their ends');
    b.infoLine('Honey per round', '± 6 kg');
    b.message('info', 'Put four combs of the same weight in: an uneven load makes the stand walk. Turn slowly at first, until half of one side is out, turn the combs over, empty that side fully and finish the first one.');
    b.message('info', 'Keep hands, hair and sleeves out of the drum while the cage turns, and lay a lid over it. Let it run out by itself; do not brake it with your hand.');
    b.message('info', 'Everything that touches honey has to be food-grade: the drum, stainless mesh, shaft and screws. Leave the wood of the cage bare, or dip it in hot beeswax. Rinse with cold water first, then warm.');
    b.message('info', 'Strain the honey through a coarse and a fine sieve and let it stand for two days; skim off the foam before you fill the jars.');
    b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
    b.size('front', [-X, 0, 0], [-X, 0, zt], 'v', 'left', 0);
    b.size('front', [X, 0, 0], [X, 0, SHELF + S], 'v', 'right', 0);
    b.size('side', [0, -Y, 0], [0, Y, 0], 'h', 'lower', 0);
    b.step('Bolt the long rails to the legs, screw the end rails on and check the diagonals. Screw the slats of the shelf on from below.');
    b.step('Set the drum on the shelf. Mark the centre of the bottom on the bridge with a plumb line: the bearing goes exactly above it.');
    b.step('Glue the two cage plates. Screw the posts on the lower one, turn a hanger bolt in the top of each post and staple the stainless mesh round the posts. The upper plate goes over the bolts with four wing nuts.');
    b.step('Fix the lower plate to the shaft with the hub, lower the cage into the drum and bolt the bridge over it with wing nuts.');
    b.step('Turn the empty cage: it must run true, 30 mm clear of the drum all round, before the first comb goes in.');
    b.step('To load it: take off the bridge with the crank and the upper plate, slide the four combs along the mesh, put plate and bridge back and tighten the wing nuts.');
  },
};

/** Bar over the drum with the bearing and the crank drive; two bolts, so it comes off to lift the cage out. */
function bridge(b, A, { Y, zt }) {
  b.begin('Bridge', 'board over the drum with the bearing; comes off to lift the cage out');
  A.block('Bridge', '45x95', [-47.5, -Y - 25, zt], [47.5, Y + 25, zt + 45], { remark: 'hole Ø28 in the middle' });
  A.hole([0, 0, zt + 45], [0, 0, -1], { d: 28, L: 45, label: 'shaft hole Ø28' });
  b.hardware({ id: 'flangeBearing25', pos: [0, 0, zt], n: [0, 0, -1], as: [0, 1, 0], size: [130, 60, 25], label: 'flange bearing', explanation: 'under the bridge, exactly above the centre of the drum; leave its set screw loose, so the bridge lifts off' });
  for (const d of [-1, 1]) b.bolt({ pos: [0, d * (Y - RAIL / 2), zt + 45], dir: [0, 0, -1], clamp: 45 + 95, d: 8, nut: 'nutWing', label: 'bridge–long rail' });
  b.end();
  roundShape(b, 'Crank drive', [0, 0, zt + 46], 2, 45, 60, '#5b646b');
  roundShape(b, 'Crank', [0, -190, zt + 75], 1, 9, 150, STEEL); roundShape(b, 'Crank', [0, -190, zt + 60], 2, 14, 120, '#8a5a35');
}

/** Cage: two glued plates with four posts; the mesh runs round the posts and the combs lean against it from the inside. */
function cage(b, A, z0) {
  const T = 21, B = 21;                                      // plate, cross batten
  b.newUnit();
  b.begin('Cage', 'two plates with four posts, mesh round it; the upper plate comes off to put the combs in');
  for (const [name, z, zb] of /** @type {[string, number, number][]} */ ([['Lower cage plate', z0, z0 - B], ['Upper cage plate', z0 + T + CH, z0 + 2 * T + CH]])) {
    for (const q of distribution(-C, C, 118, 0, 'equal')) A.block(name, '21x118', [q.a0, -C, z], [q.a1, C, z + T], { glued: true, rip: q.rip, ripCuts: q.rip ? 1 : 0, loose: true });
    // cross battens over the joints, screwed through the plate
    for (const d of [-1, 1]) {
      const v = d * 95;
      A.block('Cage batten', '21x43', [-C, v - 21.5, zb], [C, v + 21.5, zb + B], { loose: true });
      const up = zb < z;
      for (const u of [-105, 0, 105]) for (const du of [-12, 12]) A.screw([u + du, v + du / 2, up ? zb : zb + B], [0, 0, up ? 1 : -1], { through: B, receive: T, insertion: 14, type: 'woodScrew', label: 'batten–cage plate (+ glue)' });
    }
    b.glue(3);
    A.hole([0, 0, z + T], [0, 0, -1], { d: 26, L: T, label: 'shaft hole Ø26' });
    if (zb < z) b.hardware({ id: 'shaftHub25', pos: [0, 0, z0], n: [0, 0, -1], as: [1, 0, 0], size: [60, 60, 3], label: 'hub', explanation: 'fixes the lower plate to the shaft; the upper plate slides along it' });
  }
  for (const s of [-1, 1]) for (const d of [-1, 1]) {
    A.block('Cage post', '21x33', [s * C, d * C, z0 + T], [s * (C - 21), d * (C - 33), z0 + T + CH], { loose: true, remark: 'round over the edges' });
    const x = s * (C - 10.5), zt = z0 + 2 * T + CH;
    for (const v of [C - 9, C - 24]) A.screw([x, d * v, z0], [0, 0, 1], { through: T, receive: CH, insertion: 34, type: 'woodScrew', label: 'cage plate–post' });
    // the upper plate lies on the posts, over four hanger bolts
    A.hole([x, d * (C - 16.5), zt], [0, 0, -1], { d: 9, L: T, label: 'hole Ø9 for the hanger bolt' });
    A.hole([x, d * (C - 16.5), z0 + T + CH], [0, 0, -1], { d: 6, L: 45, label: 'hole Ø6 for the hanger bolt M8' });
    b.hardware({ id: 'wingNut8', pos: [x, d * (C - 16.5), zt], n: [0, 0, 1], as: [1, 0, 0], size: [30, 14, 14], label: 'wing nut M8', explanation: 'on a hanger bolt in the post: holds the upper plate' });
  }
  const c = C + 1;
  for (const [n, P, Q] of [[[1, 0, 0], [c, -C], [c, C]], [[-1, 0, 0], [-c, C], [-c, -C]], [[0, 1, 0], [C, c], [-C, c]], [[0, -1, 0], [-C, -c], [C, -c]]]) b.cladding({ name: 'Cage mesh', poly: [[P[0], P[1], z0], [Q[0], Q[1], z0], [Q[0], Q[1], z0 + T + CH], [P[0], P[1], z0 + T + CH]], n, as: [0, 0, 1], t: 1, colour: '#9a9ea3', mesh: true, seeThrough: 0.3, kg: 0.15 });
  b.article('hangerBolt80', 4, 'in the ends of the posts, for the upper plate');
  b.article('stainlessMesh', 0.6, 'round the cage; fold the cut ends over');
  b.article('meshStaples', 1, 'mesh to the posts and the lower plate');
  b.end();
}
