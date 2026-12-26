// Bathroom vanity: cabinet on legs with doors and a glued top for a countertop washbasin; holes for tap, waste and supply pipes.
import { buildSolid } from './cabinet.js';
import { finishParameter, number } from '../blocks/parameters.js';

const TRAP = 280;                                           // height for the trap under the top

export default {
  id: 'bathroomVanity', name: 'Bathroom vanity for a countertop basin', sv: 'Kommod för tvättställ', category: 'Bathroom & sauna', outside: false,
  description: 'Vanity cabinet on legs for a countertop washbasin: glued solid top, doors, a shelf that leaves room for the trap, and holes for the pipes.',
  parameters: [
    number('width', 'Width', 450, 1000, 800),
    number('height', 'Height of the top', 600, 900, 750, { hint: 'top + basin together 850–900' }),
    number('depth', 'Depth', 400, 550, 450),
    number('basinWidth', 'Basin width', 300, 700, 420, { group: 'Basin' }),
    number('basinDepth', 'Basin depth', 280, 460, 360, { group: 'Basin' }),
    number('basinHeight', 'Basin height', 80, 180, 120, { group: 'Basin' }),
    { id: 'tap', label: 'Tap', group: 'Basin', type: 'choice', defaultValue: 'basin', options: [{ value: 'basin', label: 'On the basin or on the wall' }, { value: 'top', label: 'On the wooden top, behind the basin' }] },
    { id: 'shelfInside', label: 'Shelf inside', group: 'Layout', type: 'tick', defaultValue: true },
    number('legHeight', 'Leg length', 80, 250, 150, { group: 'Material' }),
    finishParameter('lacquer'),
  ],
  groups: () => ['structural', 'planed'],
  fixMat: () => 'stainless_a2',
  build(p, b) {
    const tp = 21, zTop = p.height - tp, zIn = p.legHeight + 69 + tp;
    if (zTop - zIn < TRAP) { b.message('error', `Too low: under the top the trap needs ${TRAP} mm, and there is ${Math.round(zTop - zIn)} mm. Choose shorter legs or a higher top.`); b.abort(); return; }
    // shelf: halfway, but always below the trap
    const zs = Math.min(zIn + (zTop - zIn - tp) / 2, zTop - TRAP - tp), shelf = p.shelfInside && zs - zIn >= 100;
    if (p.shelfInside && !shelf) b.adjusted('No shelf inside: the trap needs the height. Choose shorter legs or a higher top.');
    buildSolid({ ...p, shelf: '21x118', upright: '45x45', columns: 1, rows: 1, underside: 'legs', doors: true, backWall: true, sidePanel: 'closed', glued: true, connection: 'cleats' }, b, {
      levels: () => (shelf ? [zs] : []),
      finish: (c) => finishVanity(p, c, shelf),
    });
  },
};

/** Basin, holes, strength, tipping, sizes, info and steps. */
function finishVanity(p, c, shelf) {
  const { b, X, D, H, tb, tp, cw, xT, yTa, yv, ya, ov, zTop } = c;
  const yTv = yv - ov - 21, onTop = p.tap === 'top', deep = yTa - yTv;
  // basin: 40 mm behind the front edge or, without a tap behind it, in the middle; clear of the wall
  const room = onTop ? 110 : 20, dB = Math.min(p.basinDepth, deep - room - 20), wB = Math.min(p.basinWidth, 2 * xT - 40);
  if (dB < p.basinDepth) b.adjusted(`Basin depth ${p.basinDepth} → ${Math.round(dB)} mm: ${onTop ? 'the tap behind it needs 110 mm' : 'the basin has to stay on the top'}.`);
  if (wB < p.basinWidth) b.adjusted(`Basin width ${p.basinWidth} → ${Math.round(wB)} mm: the basin has to stay on the top.`);
  const yb = onTop ? yTa - room - dB / 2 : (yTa + yTv) / 2;
  const oval = Array.from({ length: 24 }, (_, i) => { const a = (i * Math.PI) / 12; return [(wB / 2) * Math.cos(a), yb + (dB / 2) * Math.sin(a), H]; });
  b.cladding({ name: 'Washbasin (not included)', poly: oval, n: [0, 0, 1], as: [1, 0, 0], t: p.basinHeight, colour: '#f3f4f4', kg: 9 });
  const rim = oval.map(([x, y]) => [x * 0.86, yb + (y - yb) * 0.86, H + p.basinHeight]);
  b.cladding({ name: 'Inside of the basin', poly: rim, n: [0, 0, 1], as: [1, 0, 0], t: 0.6, colour: '#c9cfd2', kg: 0 });
  // holes: waste and tap in the top, pipes in the back panel
  b.hole({ pos: [0, yb, H], dir: [0, 0, -1], d: 45, L: tp, label: 'waste of the basin Ø45' });
  if (onTop) b.hole({ pos: [0, yTa - 55, H], dir: [0, 0, -1], d: 35, L: tp, label: 'tap Ø35' });
  for (const [x, z, d, label] of /** @type {[number, number, number, string][]} */ ([[0, zTop - 200, 60, 'waste pipe Ø60'], [-75, zTop - 140, 30, 'water supply Ø30'], [75, zTop - 140, 30, 'water supply Ø30']])) b.hole({ pos: [x, ya + tb, z], dir: [0, -1, 0], d, L: tb, label });

  if (shelf) b.bending({ name: 'Shelf (towels and bottles, 15 kg/m)', L: cw, t: tp, w: D, P: 0.625 * 0.15 * cw, duration: 'long' });
  b.bending({ name: 'Top (full basin and someone leaning on it)', L: cw, t: tp, w: 300, P: 600 });
  const doorW = 2 * X > 650 ? X : 2 * X;
  b.tilt({ name: 'doors open and 10 kg on a handle', P: 98 + 6 * 9.81, armLoad: doorW, armWeight: D / 2, extraKg: 9, advice: 'Deeper cabinet or narrower doors.' });
  b.wallAnchor({ side: 1, explanation: 'anchor the cabinet to the wall' });
  b.message('warning', 'Fix the vanity to the wall: pipes and basin must not carry a cabinet that moves. In a wet room screw only into studs, noggings or solid wall, and seal every screw hole behind the waterproof layer.');
  b.message('info', 'Solid wood in a bathroom: keep it outside the shower zone, varnish all sides (end grain, holes and underside of the legs too), and seal between basin and top with sanitary sealant.');

  b.size('front', [-xT, 0, H], [xT, 0, H], 'h', 'upper', 0);
  b.size('front', [-X - tb, 0, 0], [-X - tb, 0, H], 'v', 'left', 0);
  b.size('front', [-X - tb, 0, 0], [-X - tb, 0, H + p.basinHeight], 'v', 'left', 1);
  b.size('side', [0, yTv, H], [0, yTa, H], 'h', 'upper', 0);
  b.size('upper', [0, yb, H], [0, yTa, H], 'v', 'right', 0);
  b.infoLine('Outside dimension (W × D × H)', `${Math.round(2 * xT)} × ${Math.round(deep)} × ${H} mm`);
  b.infoLine('Rim of the basin', `${H + p.basinHeight} mm above the floor`);
  b.infoLine('Holes', `waste Ø45 at ${Math.round(yTa - yb)} mm from the wall; check the template of your basin before you drill`);

  b.step('Glue the bottom, shelves and top each into a panel (rip the edges straight), let dry 24 hours and sand flat.');
  b.step('Carcass: set the bottom rails (front/back) with corner blocks between the corner uprights, and the cross rails under the bottom with corner blocks against the bottom rails.');
  b.step(`Lay the bottom on the rails and screw it on from below.${shelf ? ' Screw the support battens (+ glue) and fix the shelf from below; it stays below the trap.' : ''}`);
  b.step('Back panel: fix vertical boards (3 mm gap) from behind onto the back rails and uprights; check first that the diagonals are equal. Then fix the sides from inside, and the top from below.');
  b.step('Mark the pipes on the back panel and saw the holes with a hole saw; move them when your pipes come out of the wall somewhere else.');
  b.step('Doors: screw the boards from inside onto the ledges, hinges on the upright or divider.');
  b.step('Drill the holes in the top with the template of the basin. Varnish everything at least three times, also inside the holes and the end grain of the legs.');
  b.step('Fix the cabinet to the wall, set the basin in sanitary sealant and let a plumber connect waste and tap.');
}
