// Uncapping table: honeycombs stand on a pin on the cross bar while you cut the wax caps off; caps and honey fall in a perforated
// pan, the honey drains into the closed one below it.
import { finishParameter, number } from '../../blocks/parameters.js';
import { END, PAN, panTable, PITCH, RH } from '../../blocks/panTable.js';
import { RAIL } from '../../blocks/legFrame.js';
import { roundShape } from '../../blocks/roundShape.js';

const TEXT = { deep: 'Honey pan', catches: 'catches the honey', stands: 'the wax caps stay in it' };

export default {
  id: 'uncappingTable', name: 'Uncapping table for honeycombs', sv: 'Avtäckningsbord för honung', category: 'Kitchen & dining', outside: false,
  description: 'Working table for the honey harvest: standard stainless pans catch wax caps and honey, a cross bar with a pin holds the comb, and the worktop takes the hive box with full frames.',
  parameters: [
    { id: 'pans', label: 'Uncapping places (pans GN 1/1)', group: 'Dimensions', type: 'number', min: 1, max: 3, step: 1, defaultValue: 1 },
    number('worktop', 'Worktop beside the pans', 400, 900, 600, { step: 50, hint: 'a hive box is ± 500 mm long' }),
    number('height', 'Working height', 750, 950, 850, { hint: 'the comb stands 370 mm above it' }),
    { id: 'shelf', label: 'Shelf underneath', group: 'Layout', type: 'tick', defaultValue: true },
    finishParameter('furnitureOil'),
  ],
  groups: () => ['structural', 'planed', 'deckingBoards_spruce', 'batten'],
  fixMat: () => 'stainless_a2',
  build(p, b) {
    const k = panTable(b, p, TEXT), { X, Y, H, L } = k;
    bar(b, k, Array.from({ length: p.pans }, (_, i) => k.u0 + i * PITCH + (PITCH - RAIL) / 2));
    b.bending({ name: 'Long rail (pans and a full hive box)', L: L - 2 * END, t: RH, w: RAIL, P: 0.5 * (p.pans * 15 + 30) * 9.81 });
    b.tilt({ name: 'leaning on the front edge', P: 400, armLoad: 1, armWeight: Y });
    b.infoLine('Outside dimension (W × D × H)', `${Math.round(L)} × ${Math.round(2 * Y)} × ${H} mm`);
    b.infoLine('Pans', `${p.pans} × GN 1/1 (530 × 325 mm): a perforated pan 65 mm deep in a closed one of ${PAN.deep} mm`);
    b.message('info', 'Take only combs that are capped for at least three quarters: thinner honey ferments. The refractometer should read below 18–20 % water.');
    b.message('info', 'Work in a closed room: one bee that finds the honey brings the whole hive. Warm combs (25–30 °C) cut and spin easily.');
    b.message('info', 'Let the caps drain overnight, melt them in a water bath (never over an open flame) and keep the wax for candles or new foundation.');
    b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
    b.size('front', [-X, 0, 0], [-X, 0, H], 'v', 'left', 0);
    b.size('side', [0, -Y, 0], [0, Y, 0], 'h', 'lower', 0);
    b.step('Cut the legs and rails; drill the bolt holes in the long rails and legs together.');
    b.step('Bolt the long rails to the legs, screw the end rails on and check the diagonals. Glue and screw the cross cleats on the end rails and on the two outer bearers now: later there is no room for the screwdriver.');
    b.step('Screw the bearers between the long rails with a pan as the gauge: 5 mm play in both directions.');
    b.step('Glue and screw the cleats on the long rails, tops flush, and screw the boards on from below.');
    b.step('Oil the timber, let it dry, hang the pans and lay the cross bar over the front pan.');
  },
};

/** Loose bar across the pans with a stainless pin per place: the comb turns on its frame bar. */
function bar(b, { u0, uR, H }, us) {
  const a = u0 - 74, c = uR + 74, y = -60;
  b.newUnit();
  b.begin('Cross bar', 'loose bar over the pans, lies on the boards on both sides');
  b.block({ name: 'Cross bar', section: '45x70', min: [a, y - 35, H], max: [c, y + 35, H + 45], loose: true, remark: 'untreated; round over the edges; a strip of rubber under both ends' });
  for (const u of us) b.hole({ pos: [u, y, H + 45], dir: [0, 0, -1], d: 5, L: 35, label: 'hole for the pin' });
  b.end();
  for (const u of us) roundShape(b, 'Pin (stainless screw, point up)', [u, y, H + 46], 2, 3, 22, '#8d9296');
  b.article('stemPin', us.length, 'sharpened to a point; the comb stands on it');
}
