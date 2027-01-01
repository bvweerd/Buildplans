// Stand for one to three rain barrels: decking on two beams that are bolted to heavy legs. A full barrel weighs as much as four people.
import { BH, BT, DT, barrelStand, legLoad, legSlabs } from '../../blocks/barrelStand.js';
import { WOOD_OUTSIDE, finishParameter, fixMatParameter, number, speciesParameter } from '../../blocks/parameters.js';

// largest width, height and content (Hornbach 2026-12-26: Greenline 200 l 680 × 680 × 900, Garantia Ibiza 300 l 790 × 790 × 940; round
// ones differ: Jula 200 l Ø 700 at the top, Garantia 210 l Ø 770)
const BARRELS = {
  l200: { d: 680, h: 900, litres: 200, label: '200 litres (680 wide, 900 high)' },
  l300: { d: 790, h: 940, litres: 300, label: '300 litres (790 wide, 940 high)' },
  own: { label: 'custom size (see below)' },
};
const own = (p) => p.barrel === 'own';
const IN = 20;                                             // setback of the beams

export default {
  id: 'rainBarrelStand', name: 'Rain barrel stand', sv: 'Ställning för regntunna', category: 'Kitchen garden', outside: true,
  description: 'Heavy stand for one to three rain barrels under the downpipe, high enough for a watering can under the tap. Calculated for full barrels.',
  parameters: [
    { id: 'count', label: 'Barrels', group: 'Dimensions', type: 'number', min: 1, max: 3, step: 1, defaultValue: 1 },
    { id: 'barrel', label: 'Barrel', group: 'Dimensions', type: 'choice', defaultValue: 'l200', options: Object.entries(BARRELS).map(([value, x]) => ({ value, label: x.label })) },
    number('ownD', 'Barrel width or diameter', 450, 900, 600, { hint: 'measure the barrel at its widest point', isVisible: own }), number('ownH', 'Barrel height', 600, 1300, 900, { isVisible: own }),
    number('height', 'Stand height', 350, 600, 400, { hint: 'a watering can of 10 litres needs ± 350 mm under the tap' }),
    speciesParameter(WOOD_OUTSIDE), fixMatParameter('hotDipGalvanised'), finishParameter('none'),
  ],
  groups: (p) => WOOD_OUTSIDE[p.material].groups,
  build(p, b) {
    const x = own(p) ? { d: p.ownD, h: p.ownH, litres: Math.round((Math.PI * (p.ownD / 2000) ** 2 * p.ownH * 0.8) / 10) * 10 } : BARRELS[p.barrel] ?? BARRELS.l200;
    const kg = x.litres + 12, D = x.d + 20, L = p.count * x.d + (p.count - 1) * 40 + 20, X = L / 2, H = p.height;
    const { field, gap, nP } = barrelStand(b, { L, D, H });
    barrels(b, { n: p.count, x, H });
    // strength: a full barrel stands there all summer
    const N = kg * 9.81, across = Math.max(1, Math.floor((x.d * 0.8) / (95 + gap)));
    b.bending({ name: 'Deck board (full barrel)', L: D - 2 * IN - BT, t: DT, w: 95, n: across, P: 0.625 * N, duration: 'long' });
    b.bending({ name: 'Beam (half a full barrel)', L: field, t: BH, w: BT, n: 1, P: ((0.625 * N) / 2) * Math.min(1, field / x.d), duration: 'long' });
    b.tilt({ name: 'a push of 30 kg against the rim of a full barrel', P: 300, armLoad: H + x.h, armWeight: D / 2 - IN - BT, extraKg: p.count * kg });
    const { perLeg, slab } = legLoad(p.count * kg, nP);
    legSlabs(b, { slab, nP });
    b.infoLine('Weight of a full barrel', `± ${kg} kg`);
    b.infoLine('Load per leg', `± ${Math.round(perLeg)} kg, on a slab of ${slab} × ${slab} mm`);
    b.message('info', `Water weighs 1 kg per litre: ${p.count > 1 ? `${p.count} full barrels weigh` : 'a full barrel weighs'} ± ${p.count * kg} kg. Take away the topsoil, lay 100 mm of compacted gravel and put a concrete slab under every leg, level in both directions. A stand that sinks on one side tips over.`);
    b.article('hiveStrap', p.count, 'round every barrel, against the wall');
    b.article('eyeScrew', 2 * p.count, 'in the wall on both sides of a barrel, for the strap');
    b.message('info', 'Tie the barrel to the wall with a strap: an empty barrel blows away, and children climb on it. Keep the lid closed and locked when children play in the garden.');
    b.message('info', 'Lead the overflow away from the house wall. Empty the barrels before the frost and turn them over: ice bursts them.');
    b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
    b.size('front', [-X, 0, 0], [-X, 0, H], 'v', 'left', 0);
    b.size('side', [0, -D / 2, 0], [0, D / 2, 0], 'h', 'lower', 0);
    b.infoLine('Outside dimension', `${L} × ${D} × ${H} mm`);
    b.step('Prepare the ground first: gravel and one concrete slab per leg, level with each other.');
    b.step('Cut the legs to exactly the same length and treat the sawn ends with end-grain preservative.');
    b.step('Bolt the cross rail on every pair of legs, then the beams on the outside of the legs. Tighten the nuts when everything stands level.');
    b.step('Screw the deck boards on the beams with equal gaps.');
    b.step('Place the barrel in the middle over the beams, tie it to the wall and connect the downpipe. Look after the first rain whether the stand is still level.');
  },
};

/** The barrels, for orientation: narrower at the bottom, with a rim and a tap (display only). */
function barrels(b, { n, x, H }) {
  const ring = (cx, r, z, t, colour) => b.cladding({ name: 'Rain barrel (not included)', poly: Array.from({ length: 24 }, (_, i) => [cx + r * Math.cos((i * Math.PI) / 12), r * Math.sin((i * Math.PI) / 12), z]), n: [0, 0, 1], as: [1, 0, 0], t, colour, kg: 0 });
  for (let i = 0; i < n; i++) {
    const cx = (i - (n - 1) / 2) * (x.d + 40), r = x.d / 2;
    ring(cx, r - 35, H, x.h * 0.5, '#4d6b54'); ring(cx, r - 15, H + x.h * 0.5, x.h * 0.5 - 40, '#4d6b54'); ring(cx, r, H + x.h - 40, 40, '#3d5744');
    b.cladding({ name: 'Tap (not included)', poly: [[cx - 12, -r - 15, H + 60], [cx + 12, -r - 15, H + 60], [cx + 12, -r - 15, H + 84], [cx - 12, -r - 15, H + 84]], n: [0, 1, 0], as: [1, 0, 0], t: 55, colour: '#c9a227', kg: 0 });
  }
}
