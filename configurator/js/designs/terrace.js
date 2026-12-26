// Terrace (altan) on joists, and outdoor stairs with or without a platform: both from blocks/deck, stairs and railing.
import { axes } from '../blocks/basis.js';
import { axesOf, deck, deckLevels, deckPermit, joistLine } from '../blocks/deck.js';
import { deckRailing, moveClear, railingMessages, stairRailing } from '../blocks/railing.js';
import { finishParameter, fixMatParameter, number, sizeChoice } from '../blocks/parameters.js';
import { stairMessages, stairs, stairSizes, treadParameter } from '../blocks/stairs.js';

const GROUPS = ['pressureTreated', 'deckingBoards'];
const boardChoice = sizeChoice('board', 'Deck boards', '28x120', ['28x120', '28x145', '34x145']);
const joistChoice = (extra = {}) => ({ ...sizeChoice('joist', 'Joists and beams', '45x195', ['45x145', '45x195']), hint: 'a railing needs 45 × 195', ...extra });
/** Handrail above the nosings: 950, and always under the capping board of a railing of height h where they meet. */
const stairH = (h) => Math.min(950, h - 130);

/** Stairs hung on the front rim: the bearer screwed from behind, between the joists xj. x0 … x1: inside of the stringers. */
function hangStairs(b, { x0, x1, yRim, K, xj, zB }) {
  const n = Math.max(2, Math.ceil((x1 - x0 - 120) / 300) + 1), [za, zc] = [Math.max(K.zj, zB) + 22, K.zj + K.jh - 22];
  for (let i = 0; i < n; i++) for (const z of [za, zc]) b.screw({ pos: [moveClear(x0 + 60 + (i * (x1 - x0 - 120)) / (n - 1), xj, 34), yRim + 45, z], dir: [0, -1, 0], through: 45, receive: 45, insertion: 35, type: 'structuralScrew5', label: 'rim–stair bearer (from behind)' });
}

function footNotes(b, H) {
  b.message('info', 'Footings below the frost line (Värmland ± 1 m), on a base plate on firm ground. Free-standing: keep 20–50 mm between deck and house, so the wall stays dry and frost in one does not move the other.');
  if (H > 1500) b.message('warning', 'Deck higher than 1.5 m: have the footings and the bracing checked by a structural engineer.');
}

export const terrace = {
  id: 'terrace', name: 'Terrace (deck on joists)', sv: 'Altan / trädäck', category: 'Garden & patio', outside: true,
  description: 'Free-standing wooden terrace: decking boards on joists, double beams and concrete footings. Optional steps and a child-safe railing with upright balusters and a wide capping board.',
  parameters: [
    number('length', 'Length (along the house)', 1500, 5150, 3600, { step: 50 }),
    number('depth', 'Depth', 1200, 4800, 2400, { step: 50 }),
    number('height', 'Height above ground', 230, 1800, 600),
    { id: 'steps', label: 'Steps', group: 'Steps', type: 'choice', defaultValue: 'centre', options: [{ value: 'none', label: 'no steps' }, { value: 'left', label: 'at the left' }, { value: 'centre', label: 'in the middle' }, { value: 'right', label: 'at the right' }] },
    { ...number('stairWidth', 'Width of the steps', 900, 1500, 1200, { group: 'Steps' }), isVisible: (p) => p.steps !== 'none' },
    treadParameter({ isVisible: (p) => p.steps !== 'none' }),
    { id: 'railing', label: 'Railing (front and sides)', group: 'Railing', type: 'tick', defaultValue: true },
    { ...number('railingHeight', 'Railing height', 1000, 1200, 1100, { group: 'Railing' }), isVisible: (p) => p.railing },
    boardChoice, joistChoice(), fixMatParameter('hotDipGalvanised'), finishParameter('none'),
  ],
  groups: () => GROUPS,
  build(p, b) {
    const X = p.length / 2, Y = p.depth / 2, H = p.height, y0 = -Y;
    let joist = p.joist;
    if (p.railing && joist === '45x145' && H - 28 - 195 >= 50) { joist = '45x195'; b.adjusted('Joists 45 × 145 → 45 × 195 mm: the bolts of the railing posts need the height.'); }
    const K = deckLevels(b, { H, board: p.board, joist }), xj = joistLine(-X, X);
    const railing = p.railing && K.jh > 150;
    if (p.railing && !railing) b.adjusted(`Railing left out: at a height of ${H} mm there is no room for joists of 45 × 195 mm, and the fall is small.`);
    // steps: the posts beside the opening clear the joists, so their bolts go through the rim
    let opening = null, S = null;
    if (p.steps !== 'none') {
      let W = p.stairWidth;
      const max = Math.floor((p.length - (p.steps === 'centre' && railing ? 2 * 260 : railing ? 260 : 0)) / 10) * 10;
      if (W > max) { b.adjusted(`Width of the steps ${W} → ${max} mm: otherwise there is no room for the railing beside them.`); W = max; }
      let xa = p.steps === 'left' ? -X : p.steps === 'right' ? X - W : -W / 2;
      if (p.steps === 'centre') xa = moveClear(xa, railing ? xj.flatMap((x) => [x + 47.5, x - W - 47.5]) : [], 38);
      else {
        // flush with one side: the post at the other side clears the joists by making the steps a little narrower
        const s = p.steps === 'left' ? 1 : -1, free = (w) => xj.every((x) => !railing || Math.abs((s > 0 ? -X + w + 47.5 : X - w - 47.5) - x) >= 38);
        while (!free(W)) W -= 5;
        xa = s > 0 ? -X : X - W;
      }
      opening = [xa, xa + W];
      S = stairSizes(H, p.going);
    }
    const sides = { left: railing, right: railing, front: railing };
    const R = railing ? deckRailing(b, axesOf(b), { x0: -X, x1: X, y0, y1: Y, H, h: p.railingHeight, zj: K.zj, jh: K.jh, opening, sides, joists: xj }) : null;
    deck(b, { x0: -X, x1: X, y0, y1: Y, H, board: p.board, K, xj, noggings: R?.noggings });
    if (S) {
      const W = opening[1] - opening[0], A = axes(b, { o: [opening[0], y0 - S.end, 0], u: [0, 1, 0], v: [1, 0, 0] });
      const { zB } = stairs(A, S, { width: W });
      hangStairs(b, { x0: opening[0] + 45, x1: opening[1] - 45, yRim: y0, K, xj, zB });
      if (railing) for (const [i, side] of [-1, 1].entries()) stairRailing(A, S, { v: side < 0 ? 0 : W, side, h: stairH(p.railingHeight), top: R.flush[i] ? { u: S.end + 105, post: S.end + 105 } : { u: S.end, post: S.end - 47.5 } });
      stairMessages(b);
      b.size('side', [0, y0 - S.end, 0], [0, y0, 0], 'h', 'lower', 0);
    }
    if (railing) railingMessages(b, { h: p.railingHeight, drop: H });
    else if (H > 500) b.message('warning', 'Fall of more than 0.5 m without a railing: choose a railing, or a planted edge that keeps people away.');
    footNotes(b, H); deckPermit(b, H);
    b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
    b.size('front', [-X, 0, 0], [-X, 0, H], 'v', 'left', 0);
    b.size('side', [0, -Y, 0], [0, Y, 0], 'h', 'lower', S ? 1 : 0);
    if (railing) b.size('front', [X, 0, H], [X, 0, H + p.railingHeight], 'v', 'right', 0);
    b.infoLine('Outside dimension (L × D × H)', `${p.length} × ${p.depth} × ${H} mm, ${((p.length * p.depth) / 1e6).toFixed(1)} m²`);
    terraceSteps(b, K, { stairs: !!S, railing });
  },
};

function terraceSteps(b, K, { stairs: withStairs, railing }) {
  b.step('Mark out the footings (equal diagonals), dig them to below the frost line on a base plate and pour them level. Lay weed cloth and 50 mm of gravel under the deck.');
  if (K.low) b.step('Set the joists on the footings with a piece of roofing felt between them and fix them with the angle anchors.');
  else b.step(K.posts ? 'Saw the posts to one level, set them in the post bases, screw the beam planks together and lay the beams on the posts with the splice boards on the outside.' : 'Screw the beam planks together, lay the beams level on the footings with a piece of roofing felt between them and fix them with the angle anchors.');
  b.step('Screw the joists between the rims, crown upwards, and check the diagonals; fix every joist on every beam with two screws at an angle.');
  if (railing) b.step('Bolt the railing posts plumb against the rim before the boards go on (large washers), with the noggings beside the posts at the sides.');
  b.step('Lay the boards from the front with 5 mm spacers, 2 deck screws per joist in a straight line; rip the last board. Saw the ends off in one line.');
  if (withStairs) b.step('Screw the cleats to the stringers, screw the bearer between their upper ends, set the stairs on level slabs, screw the bearer from behind to the rim and lay the treads from the bottom upwards, screwed from below.');
  if (railing) b.step('Screw the rails to the inside of the posts, then the balusters from inside with a spacer (openings ≤ 100 mm), and the capping board from below through the top rail.');
}

export const outdoorStairs = {
  id: 'outdoorStairs', name: 'Outdoor stairs with platform', sv: 'Utomhustrappa / entrétrappa', category: 'Garden & patio', outside: true,
  description: 'Stairs to the front door or a deck: sturdy treads of two planks on hidden cleats between two stringers, with or without a platform in front of the door and with a child-safe railing.',
  parameters: [
    number('height', 'Height (ground to door sill or deck)', 230, 1800, 600),
    number('width', 'Width', 900, 1500, 1200),
    { id: 'platform', label: 'Platform', group: 'Layout', type: 'choice', defaultValue: 'yes', options: [{ value: 'yes', label: 'platform in front of the door' }, { value: 'none', label: 'straight against wall or deck' }] },
    { ...number('platformDepth', 'Platform depth', 900, 2400, 1200), isVisible: (p) => p.platform === 'yes' },
    treadParameter(),
    { id: 'railing', label: 'Railing', group: 'Railing', type: 'choice', defaultValue: 'both', options: [{ value: 'none', label: 'no railing' }, { value: 'left', label: 'left' }, { value: 'right', label: 'right' }, { value: 'both', label: 'on both sides' }] },
    { ...boardChoice, isVisible: (p) => p.platform === 'yes' }, fixMatParameter('hotDipGalvanised'), finishParameter('none'),
  ],
  groups: () => GROUPS,
  build(p, b) {
    const H = p.height, W = p.width, X = W / 2, S = stairSizes(H, p.going), platform = p.platform === 'yes', D = platform ? p.platformDepth : 0;
    const y0 = (S.end - D) / 2;                              // front of the platform (or the wall)
    const want = [p.railing === 'left' || p.railing === 'both', p.railing === 'right' || p.railing === 'both'];
    const A = axes(b, { o: [-X, y0 - S.end, 0], u: [0, 1, 0], v: [1, 0, 0] });
    let K = null, rails = want[0] || want[1];
    if (platform) {
      K = deckLevels(b, { H, board: p.board, joist: H < 28 + 195 + 60 ? '45x145' : '45x195' });
      if (rails && K.jh < 150) { rails = false; b.adjusted(`Railing left out: at a height of ${H} mm there is no room for joists of 45 × 195 mm, and the fall is small.`); }
      const xj = joistLine(-X, X), y1 = y0 + D;
      const R = rails ? deckRailing(b, axesOf(b), { x0: -X, x1: X, y0, y1, H, h: 1100, zj: K.zj, jh: K.jh, opening: [-X, X], sides: { left: want[0], right: want[1], front: true }, joists: xj }) : null;
      deck(b, { x0: -X, x1: X, y0, y1, H, board: p.board, K, xj, noggings: R?.noggings });
    }
    const { zB } = stairs(A, S, { width: W, support: platform ? 'rim' : 'wall' });
    if (platform) hangStairs(b, { x0: -X + 45, x1: X - 45, yRim: y0, K, xj: joistLine(-X, X), zB });
    if (rails) for (const [i, side] of [-1, 1].entries()) if (want[i]) stairRailing(A, S, { v: side < 0 ? 0 : W, side, h: stairH(1100), top: platform ? { u: S.end + 105, post: S.end + 105 } : { u: S.end } });
    stairMessages(b);
    if (rails) railingMessages(b, { h: 1100, drop: H });
    else if (H > 500) b.message('warning', 'Fall of more than 0.5 m without a railing: choose a railing on at least one side.');
    if (platform) { footNotes(b, H); deckPermit(b, H); }
    else b.message('info', 'Upper end: screw the stair bearer into studs or masonry, not only into the cladding; against a deck into its rim.');
    b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
    b.size('front', [-X, 0, 0], [-X, 0, H], 'v', 'left', 0);
    b.size('side', [0, y0 - S.end, 0], [0, y0, 0], 'h', 'lower', 0);
    if (platform) b.size('side', [0, y0, 0], [0, y0 + D, 0], 'h', 'lower', 0);
    b.infoLine('Outside dimension (W × D × H)', `${W} × ${S.end + D} × ${H} mm`);
    if (platform) terraceSteps(b, K, { stairs: true, railing: rails });
    else {
      b.step('Saw the stringers, screw the cleats level to the inside (the first tread one rise above the ground) and screw the stair bearer between the upper ends.');
      b.step('Set the stringers on level slabs, screw the bearer to the wall and fix the angle anchors.');
      b.step('Lay the treads from the bottom upwards and screw them from below through the cleats.');
      if (rails) b.step('Bolt the posts to the stringers, screw the sloping rails to the inside of the posts and the balusters from inside (openings ≤ 100 mm).');
    }
  },
};

export const designs = [terrace, outdoorStairs];
