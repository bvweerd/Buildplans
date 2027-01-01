// Draining table: stainless gastronorm pans hang by their rims between the rails. A perforated pan drains the curd into a
// deep one below it, so all the whey is caught and everything that touches cheese goes in the dishwasher.
import { END, PAN, panTable, PITCH, RH } from '../../blocks/panTable.js';
import { RAIL } from '../../blocks/legFrame.js';
import { finishParameter, number } from '../../blocks/parameters.js';

export default {
  id: 'cheeseDrainTable', name: 'Cheese draining table with whey pans', sv: 'Avrinningsbord för ost', category: 'Kitchen & dining', outside: false,
  description: 'Working table for moulding and draining curd: standard stainless pans hang in the frame and catch the whey, with a worktop beside them and a shelf for moulds and pails.',
  parameters: [
    { id: 'pans', label: 'Draining places (pans GN 1/1)', group: 'Dimensions', type: 'number', min: 1, max: 4, step: 1, defaultValue: 2, hint: 'one place holds two moulds of Ø200 mm' },
    number('worktop', 'Worktop beside the pans', 200, 900, 500, { step: 50 }),
    number('height', 'Working height', 800, 950, 900, { hint: 'about 100 mm below your elbow' }),
    { id: 'shelf', label: 'Shelf underneath', group: 'Layout', type: 'tick', defaultValue: true },
    finishParameter('furnitureOil'),
  ],
  groups: () => ['structural', 'planed', 'deckingBoards_spruce', 'batten'],
  fixMat: () => 'stainless_a2',
  build(p, b) {
    const k = panTable(b, p), { X, Y, H, L } = k;
    b.bending({ name: 'Long rail (pans full of whey)', L: L - 2 * END, t: RH, w: RAIL, P: 0.5 * p.pans * 22 * 9.81 });
    b.tilt({ name: 'leaning on the front edge', P: 400, armLoad: 1, armWeight: Y });
    b.infoLine('Outside dimension (W × D × H)', `${Math.round(L)} × ${Math.round(2 * Y)} × ${H} mm`);
    b.infoLine('Pans', `${p.pans} × GN 1/1 (530 × 325 mm): a perforated pan 65 mm deep in a closed one of ${PAN.deep} mm`);
    b.infoLine('Whey', `± ${p.pans * 12} l below the perforated pans`);
    b.message('info', 'Buy the pans first and hang one between two offcuts: the body has to drop in freely and the rim has to rest on the timber on all four sides.');
    b.message('info', 'Whey is acid and stains timber: wipe the rails with water after each batch and oil them twice a year. The curd only touches the steel.');
    b.message('info', 'Whey is still good for ricotta, bread or animal feed. Do not pour many litres down a drain with a septic tank.');
    b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
    b.size('front', [-X, 0, 0], [-X, 0, H], 'v', 'left', 0);
    b.size('upper', [k.u0, -Y, H], [k.u0 + PITCH - RAIL, -Y, H], 'h', 'lower', 0);
    b.size('side', [0, -Y, 0], [0, Y, 0], 'h', 'lower', 0);
    b.step('Cut the legs and rails; drill the bolt holes in the long rails and legs together.');
    b.step('Bolt the long rails to the legs, screw the end rails on and check the diagonals. Glue and screw the cross cleats on the end rails and on the two outer bearers now: later there is no room for the screwdriver.');
    b.step('Screw the bearers between the long rails with a pan as the gauge: 5 mm play in both directions.');
    b.step('Glue and screw the cleats on the long rails, tops flush, and screw the boards on from below.');
    b.step('Oil the timber, let it dry and hang the pans.');
  },
};
