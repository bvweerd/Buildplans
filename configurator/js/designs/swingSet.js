// Swing set for the garden: two A-frames with a double top beam (block aFrame) and one or two swings on ropes.
// Sizes after EN 71-8 (activity toys for home use), read in the 2011 edition: 350 mm under the seat (4.6.6), 450 mm between two seats
// and 300 mm to the frame (table 2), suspension points A = 0.04·h + B apart (4.6.5), 200 kg per swing (6.3.2.1) and 500 N per child
// in the swinging direction without tipping (6.2.4.1).
import { aFrame, aFrameShape, topBeam } from '../blocks/aFrame.js';
import { rad } from '../core/geo.js';
import { finishParameter, fixMatParameter, number } from '../blocks/parameters.js';

const SEAT = 450, ROPE = 400, SEAT_T = 28;                  // seat length, distance of the ropes at the seat, thickness

export default {
  id: 'swingSet', name: 'Swing set', sv: 'Gungställning', category: 'Garden & patio', outside: true,
  description: 'Two A-frames of posts 95 × 95 with cross rail and knee braces, a double top beam and one or two swings. Anchored in concrete, with room around the seats after the European standard for play equipment at home.',
  parameters: [
    { id: 'swings', label: 'Number of swings', group: 'Dimensions', type: 'number', min: 1, max: 2, step: 1, defaultValue: 2 },
    number('beamHeight', 'Top beam height', 1900, 2500, 2200, { step: 50, hint: 'higher = longer, calmer swing, but a higher fall' }),
    number('seatHeight', 'Seat height (hanging)', 380, 500, 440, { hint: 'at least 350 mm free under the seat' }),
    number('sideRoom', 'Free space between seat and frame', 350, 800, 500, { hint: 'at least 300 mm' }),
    { id: 'legAngle', label: 'Leg splay', group: 'Dimensions', type: 'number', unit: '°', min: 18, max: 28, step: 1, defaultValue: 22, hint: 'larger = more stable, but needs more space' },
    fixMatParameter('hotDipGalvanised'),
    finishParameter('woodOil'),
  ],
  groups: () => ['pressureTreated', 'deckingBoards'],
  build(p, b) {
    const n = p.swings, Hb = p.beamHeight, Hs = p.seatHeight, ta = Math.tan(rad(p.legAngle));
    const { d, yF } = aFrameShape({ Hb, legAngle: p.legAngle });
    const between = Math.max(450, p.sideRoom);                       // two seats side by side
    const Xi = (n * SEAT + (n - 1) * between) / 2 + p.sideRoom, Xp = Xi + 90 + 95, Xb = Xp + 150;
    const A = Math.ceil((0.04 * Hb + ROPE) / 10) * 10;             // distance of the suspension points
    const centres = n === 1 ? [0] : [-(SEAT + between) / 2, (SEAT + between) / 2];
    const xOut = centres[n - 1] + A / 2;                            // outermost rope at the beam
    for (const s of [1, -1]) aFrame(b, { s, Xp, Hb, legAngle: p.legAngle, braceR: (x) => Math.min(400, x - xOut - 60) });
    topBeam(b, { Hb, Xbalk: Xb, Xp, ta });

    // swings: seat with rounded edges, ropes with a steel eye on brackets with a bearing
    for (const xc of centres) {
      b.begin('Seat and ropes', 'seat with a rope through each end, on a swing bracket under the beam');
      b.block({ name: 'Swing seat', visible: 'upper', section: '28x145', min: [xc - SEAT / 2, -72.5, Hs - SEAT_T], max: [xc + SEAT / 2, 72.5, Hs], remark: 'round all edges and corners generously (radius ≥ 15 mm at the ends) and sand smooth' });
      for (const s of [1, -1]) {
        const xs = xc + (s * ROPE) / 2, xb = xc + (s * A) / 2;
        for (const y of [-45, 45]) {
          b.hole({ pos: [xs, y, Hs], dir: [0, 0, -1], d: 14, L: SEAT_T, label: 'rope hole Ø14' });
          b.chain([[xs, y, Hs - SEAT_T], [xs, y, Hs], [xs + (xb - xs) * 0.2, 0, Hs + (Hb - Hs) * 0.2]]);
        }
        b.chain([[xs + (xb - xs) * 0.2, 0, Hs + (Hb - Hs) * 0.2], [xb, 0, Hb]]);
        b.hardware({ id: 'swingBracket', pos: [xb, 0, Hb], n: [0, 0, -1], as: [0, 1, 0], size: [80, 40, 4], label: 'swing bracket', explanation: 'under the top beam; a type with a plate across the beam: one bolt in each half, never in the seam' });
      }
      b.article('swingRopes', 1, 'two ropes with a Y at the seat; eyes with a thimble at the top, no knots');
      b.end();
    }
    // anchors: the posts stand in concrete
    for (const sx of [1, -1]) for (const sy of [1, -1]) {
      const up = [0, -sy * Math.sin(rad(p.legAngle)), Math.cos(rad(p.legAngle))], at = (/** @type {number} */ h) => [sx * Xp, sy * yF + up[1] * h, up[2] * h];
      b.hardware({ id: 'postIron', pos: at(85), n: [sx, 0, 0], as: up, size: [170, 40, 8], colour: '#555', label: 'ground anchor', explanation: 'on the outside of every post with two bolts, 330 mm below it; a bolt through the lowest hole holds it in the concrete' });
      for (const h of [70, 140]) b.hole({ pos: at(h), dir: [-sx, 0, 0], d: 10, L: 95, label: 'bolt M10 × 120 through ground anchor and post' });
    }
    b.article('ironBolt', 12, 'two per post through the ground anchor, and one through the lowest hole of every anchor, in the concrete');
    b.article('concreteFooting', 4, 'one footing per post, with the ground anchor cast in; top of the concrete 200 mm below the lawn');

    // strength: 200 kg on every swing at once is heavier than the test of the standard; the biggest moment as a point load in the middle
    const span = 2 * (Xp - 47.5), pts = centres.flatMap((c) => [c - A / 2, c + A / 2]).map((x) => x + span / 2);
    const moment = Math.max(...pts.map((x) => pts.reduce((m, q) => m + (1000 * (q < x ? q * (span - x) : x * (span - q))) / span, 0)));
    b.bending({ name: 'Top beam (200 kg on every swing)', L: span, t: 195, w: 45, n: 2, P: (4 * moment) / span, consequence: 'high' });
    b.bending({ name: 'Swing seat (adult of 100 kg)', L: ROPE, t: SEAT_T, w: 145, P: 1000 });
    // 500 N per child against two footings of ± 60 kg on the lifting side (lever: twice the half base)
    b.tilt({ name: `${n === 1 ? 'one child' : 'two children'} swinging hard (500 N each)`, P: 500 * n, armLoad: Hb, armWeight: yF + d, extraKg: 2 * 60 * 2, advice: 'Larger leg splay or lower beam.' });

    const swing = Hb - Hs, rise = Hs + swing / 2, room = Math.round((0.87 * swing + 1750) / 100) * 100;   // seat at 60°
    b.infoLine('Outside dimension (L × D × H)', `${2 * Xb} × ${Math.round(2 * (yF + d))} × ${Hb + 195} mm`);
    b.infoLine('Free under the seat', `${Hs - SEAT_T} mm (at least 350)`);
    b.infoLine('Seat to frame', `${p.sideRoom} mm (at least 300)`);
    if (n === 2) b.infoLine('Between the seats', `${between} mm (at least 450)`);
    b.infoLine('Ropes at the beam', `${A} mm apart, at the seat ${ROPE} mm: the seat does not drift sideways`);
    b.message('info', `Space: keep ${(room / 1000).toFixed(1)} m free in front of and behind the beam, and 2 m beside the frame (fence, wall, branches, washing line).`);
    b.message('info', `Ground: at 60° the seat hangs ± ${Math.round(rise / 10) * 10} mm high. Lay 300 mm of loose bark or sand under and around the swings; short grass is only enough for falls up to ± 1 m. Never tiles, gravel or concrete.`);
    b.message('info', 'For children from 3 years, with an adult nearby; no helmet with a strap, scarf or cords on the swing. For smaller children hang a baby seat with back rest and crotch strap.');
    b.message('info', 'Sizes follow EN 71-8 (swings at home); this drawing is not a certified product. A bought soft rubber seat is kinder than wood when it hits a child.');
    b.message('warning', 'Safety: cast the anchors in concrete before the first swing. Check brackets, ropes, bolts and posts at the ground every spring; replace worn ropes at once.');

    b.size('front', [-Xb, 0, Hb + 195], [Xb, 0, Hb + 195], 'h', 'upper', 0);
    b.size('front', [-Xp, 0, 0], [Xp, 0, 0], 'h', 'lower', 0);
    b.size('front', [centres[n - 1] - SEAT / 2, 0, Hs], [centres[n - 1] + SEAT / 2, 0, Hs], 'h', 'lower', 1);
    b.size('front', [centres[n - 1] + SEAT / 2, 0, Hs], [Xi, 0, Hs], 'h', 'lower', 1);
    b.size('front', [-Xb, 0, 0], [-Xb, 0, Hb], 'v', 'left', 0);
    b.size('front', [-Xb, 0, 0], [-Xb, 0, Hs], 'v', 'left', 1);
    b.size('side', [0, -(yF + d), 0], [0, yF + d, 0], 'h', 'lower', 0);
    b.text('side', [0, -(yF + d) - 60, 150], `${p.legAngle}°`);

    b.step('Cut the posts: both ends parallel at the splay angle. Cut one, check it, and use it as a template. Also cut the ends of the cross rail and head rail at the same angle.');
    b.step('For each A-frame lay two posts on the ground, lay the cross rail and head rail on them (dimensions from the drawing) and drill Ø11 for the carriage bolts. Bolt the centre post on the inside against both rails.');
    b.step('Screw the two beam parts together (structural screws, staggered). Stand the A-frames up with two people, lay the beam on them and fix it on each A-frame with 4 countersunk screws 8 mm from above. Screw the knee braces to centre post and beam.');
    b.step('Dig four holes, put the frame level, bolt the ground anchors to the outside of the posts and fill the holes with concrete to 200 mm below the lawn. Let it harden for a week, then fill up with soil and bark or sand.');
    b.step('Bolt the swing brackets under the beam at the drawn distances. Make the seats: drill four holes Ø14, round all edges and sand smooth. Hang the ropes and set both seats level, at least 350 mm above the ground.');
    b.step('Cap or recess all bolt ends within reach, and hang a test load of an adult on every swing before the children use it.');
  },
};
