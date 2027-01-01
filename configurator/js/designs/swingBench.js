// Swing bench: free-standing A-frame with a top beam, and a hanging bench with a back on chains (eye bolts + snap hooks).
import { cushionParameter } from '../blocks/cushions.js';
import { hangingBench, suspension } from '../blocks/hangingBench.js';
import { parseSize } from '../core/catalogue.js';
import { rad } from '../core/geo.js';
import { aFrame, aFrameShape, topBeam } from '../blocks/aFrame.js';
import { finishParameter, fixMatParameter, speciesParameter, WOOD_OUTSIDE } from '../blocks/parameters.js';

const MATERIAL = { treated: WOOD_OUTSIDE.treated, spruce: { ...WOOD_OUTSIDE.spruce, label: 'Untreated spruce (paint) – frame not in the ground' } };

export default {
  id: 'swingBench',
  category: 'Garden furniture',
  name: 'Swing bench with frame',
  sv: 'Hammock / gungställning med bänk',
  outside: true,
  marketPrice: { wording: 'Hammock Pelle without roof (Baltic Garden)', price: 4829, source: 'Byggmax 2026-11-30' },
  description: 'Free-standing A-frame of posts 95×95 with centre post, knee braces and a double top beam; the bench with back and armrests hangs from chains fixed to the seat frame and passing through the armrests. For 2–3 people.',
  parameters: [
    cushionParameter(),
    { id: 'benchLength', label: 'Bench length', group: 'Bench', type: 'number', unit: 'mm', min: 1000, max: 1800, step: 50, defaultValue: 1400 },
    { id: 'seatDepth', label: 'Seat depth', group: 'Bench', type: 'number', unit: 'mm', min: 400, max: 600, step: 10, defaultValue: 480 },
    { id: 'seatHeight', label: 'Seat height (hanging)', group: 'Bench', type: 'number', unit: 'mm', min: 380, max: 520, step: 10, defaultValue: 450 },
    { id: 'backAngle', label: 'Back angle', group: 'Bench', type: 'number', unit: '°', min: 100, max: 115, step: 1, defaultValue: 106 },
    { id: 'backHeight', label: 'Backrest height', group: 'Bench', type: 'number', unit: 'mm', min: 300, max: 600, step: 10, defaultValue: 450 },
    { id: 'withFrame', label: 'With A-frame', group: 'Frame', type: 'tick', defaultValue: true, hint: 'from: hang from veranda/pergola' },
    { id: 'beamHeight', label: 'Top beam height', group: 'Frame', type: 'number', unit: 'mm', min: 1900, max: 2500, step: 50, defaultValue: 2150 },
    { id: 'legAngle', label: 'Leg splay', group: 'Frame', type: 'number', unit: '°', min: 15, max: 28, step: 1, defaultValue: 20, hint: 'larger = more stable, but needs more space', isVisible: (p) => p.withFrame },
    speciesParameter(MATERIAL),
    { id: 'board', label: 'Seat and back boards', group: 'Material', type: 'choice', defaultValue: '28x120', options: ['28x120', '28x145', '34x145', '45x95'].map((m) => ({ value: m, label: m.replace('x', ' × ') + ' mm' })) },
    fixMatParameter('hotDipGalvanised'),
    finishParameter('woodOil'),
  ],
  groups: (p) => MATERIAL[p.material].groups,

  build(p, b) {
    const fr = '45x95', arm = '45x95';
    const { t: tz, w: wz } = parseSize(p.board);
    const Lb = p.benchLength, Hb = p.beamHeight, Hs = p.seatHeight, X = Lb / 2;
    const ta = Math.tan(rad(p.legAngle)), { d, yF } = aFrameShape({ Hb, legAngle: p.legAngle });
    const pw = 95;                                       // post
    const free = 280;                                     // clearance between arm post and frame
    const Xp = X + 45 + free + 45 + pw;                   // outside of the posts
    const Xbalk = Xp + 150;                               // beam sticks out 150 mm
    const xKett = X - 22.5;                               // chains in the plane of the seat rails

    // ================= A-frames =================
    if (p.withFrame) for (const s of [1, -1]) aFrame(b, { s, Xp, Hb, legAngle: p.legAngle, braceR: (x) => Math.min(400, x - xKett - 40) });
    const k = { Hb, Hs, Lb, X, Xbalk, Xp, arm, d, fr, pw, tz, wz, xKett, yF };
    if (p.withFrame) topBeam(b, { Hb, Xbalk, Xp, ta });
    Object.assign(k, hangingBench(p, b, k));
    suspension(p, b, k);
    strengthAndInfo(p, b, k);
  },
};

/** Strength, sizes, info and steps. */
function strengthAndInfo(p, b, k) {
  const { Hb, Hs, Lb, X, Xbalk, Xp, cb, d, middle, nr, nz, pw, backTop, tz, frontFace, wz, xKett, yA, yF, yR0, yV, zArm } = k;
  if (p.withFrame) b.bending({ name: 'Top beam (2 people + bench, swinging ×1.5)', L: 2 * (Xp - pw / 2), t: 195, w: 45, n: 2, P: 1.5 * (1600 + 400) * 0.75, consequence: 'high' });
  b.bending({ name: 'Seat boards (1 person in the middle)', L: middle ? xKett : 2 * xKett, t: tz, w: wz, n: 2, P: 1000 });
  b.bending({ name: 'Back board (leaning back)', L: 2 * (X - 67.5), t: tz, w: wz, n: 2, P: 400 });
  const perChain = ((1600 + 400) * 2) / 4 / 10;
  b.infoLine('Load per chain', `± ${Math.round(perChain)} kg (2 people, dynamic ×2) – chain max 320 kg`);
  if (!p.withFrame) b.message('warning', `Hang from an existing beam: it must be able to carry ± ${Math.round(perChain * 4)} kg (dynamic). Two eye bolts M12 through the beam (not screwed into it), ${Math.round(2 * xKett)} mm apart.`);
  if (p.withFrame) b.article('groundPeg', 4, 'one beside the foot of every post, driven in and screwed on');
  if (p.withFrame) b.message('warning', 'Safety: anchor the posts (ground pegs or on footings), check chains and eye bolts every spring, and keep 2 m clear space in front of and behind the swing.');

  // ================= sizes =================
  if (p.withFrame) b.size('front', [-Xbalk, 0, Hb + 195], [Xbalk, 0, Hb + 195], 'h', 'upper', 0);
  if (p.withFrame) b.size('front', [-Xp, 0, 0], [Xp, 0, 0], 'h', 'lower', 0);
  b.size('front', [-X, 0, Hs], [X, 0, Hs], 'h', 'lower', 1);
  if (p.withFrame) {
    b.size('front', [-Xbalk, 0, 0], [-Xbalk, 0, Hb + 195], 'v', 'left', 0);
    b.size('front', [-Xbalk, 0, 0], [-Xbalk, 0, Hs], 'v', 'left', 1);
    b.size('side', [0, -(yF + d), 0], [0, yF + d, 0], 'h', 'lower', 0);
    b.text('side', [0, -(yF + d) - 60, 150], `${p.legAngle}°`);
    b.infoLine('Outside dimension (L × D × H)', `${Math.round(2 * Xbalk)} × ${Math.round(2 * (yF + d))} × ${Hb + 195} mm`);
  } else {
    b.size('front', [-X, 0, 0], [-X, 0, Hs], 'v', 'left', 0);
    b.infoLine('Outside dimension (L × D × H)', `${Lb + 90} × ${Math.round(frontFace(backTop) + 95 * cb - yR0 + 10)} × ${Math.round(Math.max(backTop, zArm + 45))} mm (without chains)`);
  }
  b.infoLine('Bench', `${Lb} × ${Math.round(yA - yV)} mm, ${nz} seat boards, ${nr} back boards, armrests`);

  if (p.withFrame) {
    b.step('Cut the posts: both ends parallel at the splay angle. Cut one, check it, and use it as a template. Also cut the ends of the cross rail and head rail at the same angle.');
    b.step('For each A-frame lay two posts on the ground, lay the cross rail and head rail on them (dimensions from the drawing) and drill Ø11 for the carriage bolts. Bolt the centre post on the inside against both rails.');
    b.step('Cut the bottom corners of the top beam ends at an angle and screw the two beam parts together (structural screws, staggered). Stand the A-frames up (with help!), lay the beam on them and fix it on each A-frame with 4 countersunk screws 8 mm from above (in head rail and post tops). Place the knee braces between centre post and beam and screw them through the knee brace into centre post and beam.');
    b.step('Drive a ground peg in beside the foot of every post and screw it on. Drill Ø13 through the top beam for the eye bolts, directly above the seat rails.');
  }
  b.step('Build the bench: seat rails with back supports and arm posts (carriage bolts), long rails, then seat and back boards. Screw the armrests onto the arm posts and against the back supports.');
  b.step('Drill Ø13 vertically through the seat rails in front of the seat and horizontally through the back supports (± 110 mm above the seat) and Ø16 through the armrests where the chains pass through (position: see armrest part drawing). Eye bolts with washer and nut; chains in a V to a carabiner, one chain to the beam. Adjust seat height and angle with the chain length.');
  b.step('Round over all edges (especially armrests and front of the seat), sand and finish.');
}
