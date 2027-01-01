// Slow sand filter for rainwater: food drums with gravel and sand on a heavy stand. The outlet rises to above the sand, so the sand
// never runs dry and the living layer on top of it, which does the cleaning, stays alive.
import { BH, BT, DT, barrelStand, legLoad, legSlabs } from '../../blocks/barrelStand.js';
import { WOOD_OUTSIDE, finishParameter, fixMatParameter, number, speciesParameter } from '../../blocks/parameters.js';
import { roundShape } from '../../blocks/roundShape.js';

const R = 290.5, RI = 280, HD = 940, GAP = 80;             // drum of 220 litres: radius outside and inside, height; between two drums
const BOTTOM = 8, COARSE = 100, FINE = 50, REST = 50;      // bottom of the drum, both gravel layers, water that always stays on the sand
const LEVEL = 870;                                         // water level in the drum at the float valve or the overflow
const AREA = Math.PI * (RI / 1000) ** 2;                   // m²
const PERMEABILITY = 1.44;                                 // m/h: Hazen, 0.01 · d10² m/s with d10 = 0.2 mm
const PIPE = '#8d9aa3', WATER = '#7db4d8';

export default {
  id: 'sandFilter', name: 'Slow sand filter for rainwater', sv: 'Långsamfilter för regnvatten', category: 'Kitchen garden', outside: true,
  description: 'Food drums filled with gravel and sand on a heavy stand, after the rain barrel or the water tower. Clean, clear water for the garden and the laundry, day and night, without chemicals. Not drinking water.',
  parameters: [
    { id: 'count', label: 'Filter drums', group: 'Dimensions', type: 'number', min: 1, max: 3, step: 1, defaultValue: 1, hint: 'with two, one keeps running while you clean the other' },
    number('height', 'Stand height', 350, 600, 400, { hint: 'the clean water has to run into the next barrel by itself' }),
    number('sand', 'Depth of the sand', 400, 550, 500, { step: 50, hint: 'at least 400 mm has to be left after years of scraping' }),
    { id: 'speed', label: 'Filter speed', group: 'Layout', type: 'choice', defaultValue: '0.1', hint: 'slower cleans better and runs longer', options: [{ value: '0.1', label: '0.1 m per hour (best water)' }, { value: '0.15', label: '0.15 m per hour' }, { value: '0.2', label: '0.2 m per hour (most water)' }] },
    { id: 'feed', label: 'Supply', group: 'Layout', type: 'choice', defaultValue: 'tank', options: [{ value: 'tank', label: 'from a high tank, with a float valve' }, { value: 'pump', label: 'from a rain barrel, with a small pump' }] },
    { id: 'drum', label: 'Drums', group: 'Material', type: 'choice', defaultValue: 'used', options: [{ value: 'used', label: 'used food drum' }, { value: 'new', label: 'new' }] },
    speciesParameter(WOOD_OUTSIDE), fixMatParameter('hotDipGalvanised'), finishParameter('none'),
  ],
  groups: (p) => WOOD_OUTSIDE[p.material].groups,
  build(p, b) {
    const n = p.count, H = p.height, D = 2 * R + 19, L = n * 2 * R + (n - 1) * GAP + 19, X = L / 2;
    const { field, gap, zb, nP } = barrelStand(b, { L, D, H, inset: 0 });
    const z1 = H + BOTTOM, zs = z1 + COARSE + FINE, crest = zs + p.sand + REST;
    const k = { n, H, D, X, zb, z1, zs, crest, sand: p.sand, xs: Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * (2 * R + GAP)) };
    for (const cx of k.xs) { pipePost(b, k, cx); drum(b, k, cx); }
    pipes(b, k, p.feed === 'pump');
    const litres = goods(b, p, k), kg = weight(p.sand);
    b.bending({ name: 'Deck board (filter full of wet sand)', L: D - BT, t: DT, w: 95, n: Math.max(1, Math.floor((2 * R * 0.8) / (95 + gap))), P: 0.625 * kg * 9.81, duration: 'permanent' });
    b.bending({ name: 'Beam (half a full filter)', L: field, t: BH, w: BT, P: ((0.625 * kg * 9.81) / 2) * Math.min(1, field / (2 * R)), duration: 'permanent' });
    b.tilt({ name: 'a push of 30 kg against the rim of a filter', P: 300, armLoad: H + HD, armWeight: D / 2 - BT, extraKg: n * kg });
    const { perLeg, slab } = legLoad(n * kg, nP);
    legSlabs(b, { slab, nP });
    b.infoLine('Clean water', `± ${Math.round(litres / 24)} litres per hour, ± ${Math.round(litres / 10) * 10} litres per day`);
    b.infoLine('Layers from the bottom', `${COARSE} mm gravel 8–16, ${FINE} mm gravel 2–6, ${p.sand} mm sand, always ${REST} mm water on it`);
    b.infoLine('Weight', `± ${Math.round(kg)} kg per filter, ± ${Math.round(perLeg)} kg per leg on a slab of ${slab} × ${slab} mm`);
    b.infoLine('Outlet', `± ${Math.round(crest)} mm above the ground: the lid of the clean water barrel has to stay below it`);
    b.infoLine('Outside dimension (W × D × H)', `${Math.round(L)} × ${Math.round(D + BT)} × ${H + HD} mm`);
    messages(b, p, { kg: n * kg, level: H + LEVEL });
    dimensions(b, k);
    steps(b);
  },
};

/** Full filter in kg: drum, wet gravel and sand, water above it. */
const weight = (sand) => 10 + AREA * (((COARSE + FINE + sand) / 1000) * 1950 + (LEVEL - BOTTOM - COARSE - FINE - sand));

/** Batten bolted to the front beam: carries the riser of the outlet and holds the drum with a strap. */
function pipePost(b, { D, zb, crest, z1 }, cx) {
  const x0 = cx + 60, y0 = -D / 2 - 45, top = crest - 40;
  b.block({ name: 'Pipe post', section: '45x45', min: [x0, y0, zb], max: [x0 + 45, y0 + 45, top], chamfer: { direction: [0, 0, 1], size: 12 }, remark: 'carries the riser; the strap round the drum runs round it' });
  for (const z of [zb + 30, zb + 85]) b.bolt({ pos: [x0 + 22.5, y0, z], dir: [0, 1, 0], clamp: 45 + BT, d: 8, label: 'pipe post–beam' });
  for (const z of [z1 + 140, top - 60]) b.hardware({ id: 'pipeClip25', pos: [x0, y0 + 22.5, z], n: [-1, 0, 0], as: [0, 1, 0], size: [36, 15, 6], label: 'pipe clip', explanation: 'riser on the post' });
}

/** The drum with its layers, see-through so the layers show (display only). */
function drum(b, { H, z1, zs, sand }, cx) {
  const layer = (name, z, h, colour, extra = {}) => roundShape(b, name, [cx, 0, z], 2, RI, h, colour, extra);
  layer('Gravel 8–16 mm', z1, COARSE, '#8b8b85');
  layer('Gravel 2–6 mm', z1 + COARSE, FINE, '#aaa697');
  layer('Sand 0–1 mm', zs, sand, '#dcc48c');
  layer('Water on the sand', zs + sand, H + LEVEL - zs - sand, WATER, { seeThrough: 0.5 });
  layer('Diffuser plate', H + LEVEL + 5, 5, '#e8ebee');
  roundShape(b, 'Filter drum', [cx, 0, H], 2, R, HD - 30, '#3f6f9e', { seeThrough: 0.35 });
  roundShape(b, 'Lid with clamp ring', [cx, 0, H + HD - 30], 2, R + 4, 30, '#2c4f73');
}

/** Outlet of every drum to above the sand, the pipe to the clean water barrel, and the supply (display only). */
function pipes(b, { n, H, D, X, z1, crest, xs }, pump) {
  const y = -D / 2 - 22, z0 = z1 + 45, tube = (name, q, axis, L, colour = PIPE, r = 12.5) => roundShape(b, name, q, axis, r, L, colour);
  const xb = X + 60 + R, yb = -100;                        // clean water barrel
  for (const cx of xs) {
    const x = cx + 40;
    tube('Slotted drain pipe in the gravel', [x, -230, z0], 1, 460);
    tube('Tank connector', [x, y, z0], 1, D / 2 + 22 - 230);
    tube('Riser', [x, y, H - 40], 2, crest + 90 - H + 40);
    tube('Drain valve', [x, y, H - 10], 2, 26, '#c0392b', 18);
    tube('Regulating valve', [x, y, crest - 130], 2, 30, '#c9a227', 18);
    tube('Supply pipe', [cx, 120, H + HD], 2, 60, WATER);
  }
  tube('Pipe to the clean water', [xs[0] + 40, y, crest], 0, xb - xs[0] - 40);
  tube('Pipe to the clean water', [xb, y, 900], 2, crest - 900 + 12);
  tube('Supply pipe', [-X - 150, 120, H + HD + 60], 0, xs[n - 1] + X + 150, WATER);
  if (pump) tube('Supply pipe', [-X - 150, 120, 60], 2, H + HD + 12, WATER);
  roundShape(b, 'Barrel for clean water (not included)', [xb, yb, 0], 2, R, 890, '#4d6b54');
  roundShape(b, 'Barrel for clean water (not included)', [xb, yb, 890], 2, R + 4, 10, '#3d5744');
}

/** Bought goods; returns the litres per day. */
function goods(b, p, { n }) {
  const bags = (h, kgm3) => Math.ceil((n * AREA * (h / 1000) * kgm3 * 1.08) / 20);
  b.article(p.drum === 'new' ? 'filterDrumNew' : 'filterDrumUsed', n, p.drum === 'new' ? 'rinse before use' : 'only one that held food: olives, juice, syrup');
  b.article('filterGravel', bags(COARSE, 1500), 'round the drain pipe on the bottom, washed until the water stays clear');
  b.article('filterGravelFine', bags(FINE, 1500), 'keeps the sand out of the coarse gravel');
  b.article('filterSand', bags(p.sand, 1600), 'washed; a trailer of washed sand 0–2 mm from a gravel pit costs less');
  b.article('filterPipes', n, 'the overflow just above the water level');
  if (p.feed === 'pump') b.article('barrelPump', 1, 'in the rain barrel; what is too much runs back through the overflow');
  else b.article('floatValve15', n, 'under the lid, keeps the water level');
  b.article('hiveStrap', n, 'round the drum and the pipe post');
  return n * AREA * Number(p.speed) * 24 * 1000;
}

function messages(b, p, { kg, level }) {
  const loss = Math.round((p.sand * Number(p.speed)) / PERMEABILITY), head = LEVEL - BOTTOM - COARSE - FINE - REST - p.sand;
  b.infoLine('Head over the sand', `${head} mm, of which clean sand takes ± ${loss} mm`);
  b.message('warning', 'This is not drinking water. Rain from a roof carries bird droppings, moss and dirt with bacteria. Use the filtered water for the garden, cleaning and laundry, and for animals only after a laboratory test. To drink it you need disinfection behind the filter (UV lamp or boiling) and an approved laboratory test. Mark the tap: not drinking water.');
  if (loss > head / 2) b.message('warning', 'At this speed and sand depth little head is left: the filter clogs quickly and has to be scraped often. Choose less speed or less sand.');
  b.message('info', `Everything full weighs ± ${Math.round(kg / 10) * 10} kg and stays full all summer. Take away the topsoil, lay 100 mm of compacted gravel and a concrete slab under every leg, level in both directions. Look after the first week whether it has settled.`);
  if (p.feed === 'pump') b.message('info', 'Plug the pump into an outdoor socket with a 30 mA residual current device. Let it run day and night: a filter that stands still for more than a day loses its living layer.');
  else b.message('info', `The outlet of the tank has to be at least ${Math.round((level + 200) / 50) * 50} mm above the ground, or the water does not run in by itself. A water tower with a 1000-litre tank does that; a rain barrel on a low stand needs a pump.`);
  b.message('info', 'New sand only holds back coarse dirt. The living layer on top needs 3 to 6 weeks of running water to ripen: use the water for the garden until then. It works best above 10 °C.');
  b.message('info', 'Clean it when the regulating valve is fully open and too little water comes. Close the supply, let the water sink to just below the sand, scrape off 10–20 mm and refill from below through the drain valve. Top the sand up before less than 400 mm is left. Never stir the sand.');
  b.message('info', 'Before the frost: close the supply, open the drain valve and let everything run out, or ice bursts the drum and the pipes. In spring you scrape the top off and let the filter ripen again.');
  b.message('info', 'Keep leaves and the first dirty rain out with a leaf trap and a first-flush diverter before the rain barrel: clear water makes the filter run for months. Lids on, holes with insect mesh: light gives algae and open water gives mosquitoes.');
}

function dimensions(b, { H, D, X, zs, sand, crest }) {
  b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
  let z = 0;
  for (const top of [H, zs, zs + sand, crest]) { b.size('front', [-X, 0, z], [-X, 0, top], 'v', 'left', 0); z = top; }
  b.size('front', [-X, 0, 0], [-X, 0, H + HD], 'v', 'left', 1);
  b.size('side', [0, -D / 2, 0], [0, D / 2, 0], 'h', 'lower', 0);
}

function steps(b) {
  b.step('Prepare the ground first: gravel and one concrete slab per leg, level with each other.');
  b.step('Bolt the cross rail on every pair of legs, then the beams on the outside of the legs. Screw the deck boards on and bolt the pipe posts against the front beam.');
  b.step('Drill the hole for the tank connector just above the bottom of the drum. Saw slots of 1 mm in the lower side of the drain pipe, every 10 mm, close its end and fix it inside the drum.');
  b.step('Set the drums on the stand and strap them to the pipe posts. Fit the riser with its open top 90 mm above the outlet: air gets in there, so the drum cannot siphon empty.');
  b.step('Test with water only: everything tight, and the water stops above where the sand will be.');
  b.step('Wash the gravel and the sand in small batches until the water stays clear. This is most of the work.');
  b.step('Fill the drum a third with water and lay in the coarse gravel, the fine gravel and the sand, always under water so no air is trapped. Level the sand.');
  b.step('Hang the diffuser plate, a plastic lid full of 3 mm holes, just above the water, so the supply does not dig a hole in the sand. Connect the supply and the overflow.');
  b.step('Hold a measuring jug under the outlet and set the regulating valve to the litres per hour of this drawing. Check it every week.');
}
