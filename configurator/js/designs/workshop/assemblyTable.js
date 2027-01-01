// Assembly table: a low, large table you can walk round, with a thick flat top, holes for hold-downs and an edge for clamps.
import { castorBolsters, ON_BOLSTERS } from '../../blocks/castor.js';
import { finishParameter, number, sizeChoice } from '../../blocks/parameters.js';
import { SLOTS, workTable } from '../../blocks/workTable.js';

const DOG = 20;                                            // holes for bench dogs and hold-downs

export default {
  id: 'assemblyTable', name: 'Assembly table', sv: 'Monteringsbord', category: 'Workshop', outside: false,
  description: 'Low, flat table to glue and assemble cabinets and doors on: free on all sides, an overhang for clamps, holes for bench dogs and hold-downs, and a shelf for clamps and glue.',
  parameters: [
    number('length', 'Length', 1200, 2000, 1600, { step: 50 }), number('width', 'Width', 700, 1000, 900, { step: 50 }),
    number('height', 'Height', 500, 900, 650, { hint: '600–700 for cabinets; as high as your table saw to carry long boards' }),
    sizeChoice('top', 'Top', '45x95', ['45x95', '45x145']),
    { id: 'holes', label: 'Holes for bench dogs', group: 'Options', type: 'tick', defaultValue: true },
    { id: 'castors', label: 'On castors with brake', group: 'Options', type: 'tick', defaultValue: true },
    { id: 'load', label: 'Load on the top', group: 'Load', type: 'number', unit: 'kg', min: 50, max: 250, step: 10, defaultValue: 150 },
    finishParameter('furnitureOil'),
  ],
  groups: () => ['structural', 'planed', 'batten'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const OV = 70, X = p.length / 2 - OV, Y = p.width / 2 - OV, H = p.height, z0 = p.castors ? ON_BOLSTERS : 0;
    const T = workTable(b, { X, Y, H, top: p.top, over: OV, shelf: H - z0 > 500 ? 170 : 110, z0, name: 'Table top', remark: p.castors ? undefined : 'round over the foot' });
    if (p.castors) castorBolsters(b, { X, Y, ...T.legs });
    const n = p.holes ? dogHoles(b, { X, Y, H, us: T.us }) : 0;
    const clear = 2 * T.yi;
    b.bending({ name: 'Bearers under the top (load in the middle)', L: clear, t: 45, w: 70, n: 2, P: p.load * 9.81, duration: 'medium' });
    b.bending({ name: 'Top between the bearers', L: T.us[1] - T.us[0], t: 45, w: 285, P: p.load * 9.81, duration: 'medium' });
    b.tilt({ name: 'leaning on the long edge of the top', P: 500, armLoad: Y + OV - T.legs.v + 35, armWeight: T.legs.v - 35 });
    b.infoLine('Outside dimension (W × D × H)', `${p.length} × ${p.width} × ${H} mm`);
    if (n) b.infoLine('Holes for bench dogs', `${n} × Ø${DOG} mm`);
    b.message('info', 'Plane and sand the top flat after gluing and check it with a long straightedge: what you assemble on it gets as square as the table is flat. Wax it, so glue drops come off.');
    if (p.castors) b.message('info', 'Put the brakes on before you work, and set the table level with a wedge when the floor slopes.');
    b.size('front', [-X - OV, 0, 0], [X + OV, 0, 0], 'h', 'lower', 0);
    b.size('front', [-X - OV, 0, 0], [-X - OV, 0, H], 'v', 'left', 0);
    b.size('side', [0, -Y - OV, 0], [0, Y + OV, 0], 'h', 'lower', 0);
    b.step('Cut the legs and rails; drill the bolt holes in the long rails and legs together. Bolt them, screw the end rails on and check the diagonals.');
    b.step('Screw the bearers between the long rails, tops flush, and the shelf on its cleats.');
    b.step('Glue the top boards on edge-straight joints and plane the panel flat.');
    b.step(SLOTS);
    if (p.holes) b.step('Mark the holes on a grid and drill them square to the top with a drill stand or a guide block; put a scrap under the top against splitting.');
    if (p.castors) b.step('Turn the table over with two people, screw a bolster flat under each pair of legs (pre-drill Ø4 into the end grain) and a castor under it, straight below every leg.');
  },
};

/** Holes in rows along the length, clear of the bearers and rails. */
function dogHoles(b, { X, Y, H, us }) {
  const rows = 4, cols = Math.floor((2 * X - 200) / 200) + 1, dy = (2 * Y - 240) / (rows - 1);
  let n = 0;
  for (let i = 0; i < cols; i++) {
    let x = -((cols - 1) * 200) / 2 + i * 200;
    const near = us.find((u) => Math.abs(u - x) < 55);
    if (near !== undefined) x = near + (x >= near ? 55 : -55);
    for (let j = 0; j < rows; j++) { b.hole({ pos: [x, -Y + 120 + j * dy, H], dir: [0, 0, -1], d: DOG, L: 45, label: 'hole for a bench dog Ø20' }); n++; }
  }
  return n;
}
