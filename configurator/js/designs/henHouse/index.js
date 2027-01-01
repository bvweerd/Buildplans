// Hen house in the shape of a hay barn: four posts 95 × 95 on concrete footings with post bases, a raised night house between the
// posts and a pyramid roof (four hips, a rafter in the middle of each plane, råspont, shingles). Below it a run of aviary mesh
// with a mesh door and a buried strip of mesh against fox and marten.
// Sources: mini hay barn of Landleven / Van Viegen (corner posts, pyramid roof), Kippenvilla (nest 30 × 30, 1 nest per 3–4 hens,
// perch 20–25 cm per hen, ventilation high up with mesh), Jordbruksverket (perches 30 cm apart, ≤ 6 hens per m²; hobby: 3–4).
// Axes: x = width, y = depth (front −, rear +), z up; z = 0 is the top of the footings.
// Order: substructure.js (posts, floor with hatch, ramp, run) → walls.js (walls, door, nests, perches) → roof.js (wall plates,
// hips, rafters, boarding, shingles, ventilation mesh). Shared sizes in `c` (below).
import { finishParameter, fixMatParameter, snowParameter } from '../../blocks/parameters.js';
import { template } from '../../language.js';
import { posts, floor, hatchAndRamp, run } from './substructure.js';
import { walls, backDoor, nestBoxes, perches } from './walls.js';
import { roof } from './roof.js';

export const henHouse = {
  id: 'henHouse', name: 'Haystack chicken coop', sv: 'Hönshus som höstack (hooiberg)', category: 'Animals', outside: true,
  description: 'Chicken coop in the shape of a Dutch haystack barn (hooiberg): four posts with a pyramid roof, a raised coop with nest boxes, perches and a door for cleaning, a hatch in the floor with a ramp, and a run of aviary mesh underneath.',
  parameters: [
    { id: 'flank', label: 'Width = depth (outside of posts)', group: 'Dimensions', type: 'number', unit: 'mm', min: 1400, max: 2000, step: 10, defaultValue: 1800 },
    { id: 'floorHeight', label: 'Coop floor height', group: 'Dimensions', type: 'number', unit: 'mm', min: 600, max: 900, step: 10, defaultValue: 700, hint: 'the run below is as high as the underside of the floor beams' },
    { id: 'wallHeight', label: 'Coop wall height', group: 'Dimensions', type: 'number', unit: 'mm', min: 800, max: 1100, step: 10, defaultValue: 900, hint: 'plus the space under the roof' },
    { id: 'roofPitch', label: 'Roof pitch', group: 'Roof', type: 'number', unit: '°', min: 35, max: 50, step: 1, defaultValue: 45, hint: 'Dutch haystack barn (hooiberg): steep, ± 45°' },
    { id: 'overhang', label: 'Roof overhang', group: 'Roof', type: 'number', unit: 'mm', min: 150, max: 300, step: 10, defaultValue: 200 },
    { id: 'hens', label: 'Number of hens', group: 'Fittings', type: 'number', min: 2, max: 12, step: 1, defaultValue: 5 },
    { id: 'nestBoxes', label: 'Nest boxes', group: 'Fittings', type: 'number', min: 1, max: 3, step: 1, defaultValue: 2, hint: '1 nest per 3–4 hens' },
    { id: 'run', label: 'Mesh run under the coop', group: 'Fittings', type: 'tick', defaultValue: true },
    fixMatParameter('hotDipGalvanised'),
    snowParameter('3.0'),
    finishParameter('none'),
  ],
  groups: () => ['pressureTreated', 'deckingBoards', 'panel'],

  build(p, b) {
    const c = sizes(p, b);
    posts(c);
    floor(c);
    hatchAndRamp(c);
    walls(c);
    backDoor(c);
    nestBoxes(c);
    perches(c);
    roof(c);
    if (p.run) run(c);
    info(c);
  },
};

/** Sizes and derived values, shared by all parts. */
function sizes(p, b) {
  const Z = p.flank, h = Z / 2, P = 95, tw = 28;
  const zv = p.floorHeight, zb = zv - 28, He = zv + p.wallHeight;
  const a = (p.roofPitch * Math.PI) / 180;
  // inside of the night house: between the wall boards (on the inside of the posts)
  const xi = h - P - tw;
  return { p, b, Z, h, P, tw, zv, zb, He, a, ov: p.overhang, xi, vent: 100, outside: true };
}
/** @typedef {ReturnType<typeof sizes> & Record<string, any>} Hok */

/** Info, capacity and steps. @param {Hok} c */
function info(c) {
  const { p, b, Z, h, P, zv, zb, He, xi } = c;
  const opp = (2 * xi) ** 2 / 1e6, max = Math.floor(opp * 4), renOpp = ((Z - 2 * P) ** 2) / 1e6;
  const stick = (2 * c.perchL) / 1000, perStick = Math.floor((stick * 1000) / 220);
  b.infoLine('Outside dimension (W × D × H)', `${Z + 2 * c.ov} × ${Z + 2 * c.ov} × ${Math.round(c.zTop)} mm`);
  b.infoLine('Coop', template('{opp} m² floor, {h} mm wall + roof space', { opp: opp.toFixed(2), h: p.wallHeight }));
  b.infoLine('Capacity', template('{max} hens (4 per m²), perch {stick} m ({n} hens), {nest} nest boxes', { max, stick: stick.toFixed(1), n: perStick, nest: c.nNest }));
  if (p.run) b.infoLine('Run', template('{opp} m² under the coop, {h} mm high', { opp: renOpp.toFixed(1), h: Math.round(zb - 145) }));
  if (p.hens > max) b.message('warning', template('{n} hens is too many for {opp} m² of coop (± 4 per m²): choose a larger coop or fewer hens.', { n: p.hens, opp: opp.toFixed(2) }));
  if (p.hens > perStick) b.message('warning', template('Too little perch for {n} hens: allow 20–25 cm per hen.', { n: p.hens }));
  if (p.hens > 4 * c.nNest) b.message('warning', template('Too few nest boxes for {n} hens: allow 1 nest per 3–4 hens.', { n: p.hens }));
  b.message('info', 'A run of a few m² under the coop is small: let the hens roam during the day or add a larger run next to it (5–10 m² per hen). In Sweden every poultry keeping must be registered with Jordbruksverket, even a few hobby hens; a coop up to 15 m² usually needs no permit – ask the municipality.');
  b.size('front', [-h, 0, 0], [h, 0, 0], 'h', 'lower', 0);
  b.size('front', [-h - c.ov, 0, c.zEave], [h + c.ov, 0, c.zEave], 'h', 'upper', 0);
  b.size('front', [-h, 0, 0], [-h, 0, zv], 'v', 'left', 0);
  b.size('front', [-h, 0, 0], [-h, 0, He], 'v', 'left', 1);
  b.size('front', [h, 0, 0], [h, 0, c.zTop], 'v', 'right', 0);
  b.size('side', [0, -h, 0], [0, h, 0], 'h', 'lower', 0);
  b.step('Dig four footings below frost depth (Torsby ± 1 m), set the formwork tubes level and to size (equal diagonals), fill them and set the post bases in.');
  b.step('Set the posts in the post bases, bolt the floor beams front and back to the inside of the posts and screw the joists in between: first the two trimmers of the hatch with the header between them, then the others.');
  b.step('Screw the floor boards on (2 mm gap), the hatch with its battens in the opening and the hinges on the floor. Hang the ramp on the ledger under the hatch.');
  b.step('Screw the wall boards to the posts and corner blocks from inside; a strip of mesh at the top of the front and back walls for ventilation. Fit the door posts and hang the door.');
  b.step('Put the wall plates on the posts (long screws from above), then the king post and the hips against it, the rafters in the middle of each roof face, the sarking and the shingles with drip edge. Staple the mesh under the eaves.');
  b.step('Watertight at the apex and the hips: lay the underlay over the hips (150 mm overlap) and turn it 100 mm up against the king post. Lay the shingles up to the king post and cover the hips with hip strips (shingles cut in three, folded over the hip), from bottom to top with 125 mm overlap, nails only under the next strip. Then lay the zinc collar on each roof face over the shingles and the top hip strips, with a 125 mm upstand against the king post (nail only along the top). Finally fit the cap on the king post: it covers the end grain and laps over the upstand with a 60 mm skirt; nail the skirt into the king post above the upstand.');
  b.step('Fit the nest boxes and the perch supports; put litter (wood shavings, straw) on the floor and in the nests.');
  if (p.run) b.step('Run: bolt the ground rails to the posts and screw the two run posts between the ground rail and the floor beam, at an angle from the front. Staple the aviary mesh to posts, ground rails and floor beams, hang the mesh door and lay a 40 cm strip of mesh flat on the ground all round (or bury it) against digging.');
}

export const designs = [henHouse];
