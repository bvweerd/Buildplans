// Overkapping: sterktecontrole, afwerking per onderdeel, maten, info, meldingen en bouwstappen.
import { P, RBT, RBH } from './sizes.js';
import { template } from '../../language.js';
import { reportPermit } from '../../blocks/permit.js';
import { ballast, CP, footingSide, uplift } from '../../core/loads.js';
import { WIND_QP } from '../../blocks/parameters.js';

/** Grootste veld (hart op hart) tussen de palen van een lijn. */
const field = (xs) => { const s = [...xs].sort((a, c) => a - c); let m = 0; for (let k = 1; k < s.length; k++) m = Math.max(m, s[k] - s[k - 1]); return m; };

export function strength(c) {
  const { b, p, qA, wing: W, spanMain, spanWing, beam, spacing, hR, bw, tribFront, tribMain, tribWing, frontX, backX, wingX } = c;
  b.bending({ name: `Joists ${beam.replace('x', ' × ')} every ${Math.round(spacing)} mm (snow ${String(p.snow)} kN/m² + roof)`, L: Math.max(spanMain, spanWing), t: hR, w: bw, n: 1, P: 0.625 * qA * spacing * Math.max(spanMain, spanWing), grade: 'C24', duration: 'medium', serviceClass: 2, consequence: 'high' });
  b.bending({ name: 'Front ring beam 70 × 200', L: field(frontX), t: RBH, w: RBT, n: 1, P: 0.625 * qA * tribFront * field(frontX), grade: 'C24', duration: 'medium', serviceClass: 3, consequence: 'high' });
  b.bending({ name: 'Rear ring beam 70 × 200', L: field(backX), t: RBH, w: RBT, n: 1, P: 0.625 * qA * tribMain * field(backX), grade: 'C24', duration: 'medium', serviceClass: 3, consequence: 'high' });
  if (W) b.bending({ name: 'Wing ring beam 70 × 200', L: field(wingX), t: RBH, w: RBT, n: 1, P: 0.625 * qA * tribWing * field(wingX), grade: 'C24', duration: 'medium', serviceClass: 3, consequence: 'high' });
  b.bending({ name: 'Roof boarding 18 mm (person 100 kg, tongue and groove spreads over 3 boards)', L: spacing, t: 18, w: 150, n: 3, P: 1000, serviceClass: 2, consequence: 'high' });
}

/** Kracht op één paal: de zwaarst belaste paal op sneeuw (naar beneden) en op wind onder het dak (omhoog). */
export function postForce(c) {
  const { b, p, qA, wing: W, tribFront, tribMain, tribWing, frontX, backX, wingX } = c;
  const A = Math.max(tribFront * field(frontX), tribMain * field(backX), W ? tribWing * field(wingX) : 0) / 1e6;   // m² dak per paal
  const N = qA * 1e3 * A + 1.5, U = uplift({ qp: WIND_QP[p.wind] ?? 0.55, cp: CP.canopy, area: A, g: 0.35 });   // 1,5 kN: paal, ringbalk en poer
  c.foot = { N, U, flank: Math.max(300, footingSide(N)), kg: ballast(U) };
  const nl = (v) => v.toFixed(1);
  b.infoLine('Force per post', `snow and roof ${nl(N)} kN down, wind under the roof ${nl(U)} kN up (design value)`);
  b.infoLine('Footing per post', `base plate at least ${c.foot.flank} × ${c.foot.flank} mm (bearing capacity of the ground 100 kN/m²), concrete with the soil on it together at least ${c.foot.kg} kg`);
  b.message('warning', template('Uplift: wind under an open roof pulls up to {U} kN on a post. Make each footing with base plate, together with the soil on it, at least {kg} kg, and choose post bases, storm anchors and screws that carry this force to the footing. A loose ø200 footing is too light.', { U: nl(U), kg: c.foot.kg }), 'wind.uplift');
}

export function finish(c) {
  const { b } = c;
  const visible = { Upright: 1, 'Front ring beam': 1, 'Rear ring beam': 1, 'Wing ring beam': 1, 'Left end beam': 1, 'Right end beam': 1, 'Knee brace': 1, Fascia: 1, Trim: 1, Weatherboarding: 0.6, 'Door weatherboarding': 0.6, 'Inside weatherboarding': 0.6, 'Bird block': 0.5 };
  // alleen wat in zicht is wordt geschilderd (de rest is regelwerk, beschot of balklaag): geen lijst van namen die het
  // níet zijn, want die raakt bij elk nieuw onderdeel (of een naam uit een bouwsteen) uit de pas
  for (const d of b.parts) { if (d.name in visible) d.applyFinishFactor = visible[d.name]; else d.finishing = false; }
}

export function sizesAndInfo(c) {
  const { b, p, L, D, hP, ov, i, hMin, shed, wing: W, frontX, backX, wingX, posts, beam, spacing, pieces, fTop, fMain, zS, roofM2, tPir, fascia, layer, double, walls, wallNames, doorInfo } = c;
  const zTop = zS(fMain, -ov);
  b.size('front', [0, 0, 0], [L, 0, 0], 'h', 'lower', 0);
  b.size('front', [-ov - 50, 0, 0], [L + ov + 50, 0, 0], 'h', 'lower', 1);
  b.size('front', [-ov - 50, 0, 0], [-ov - 50, 0, zTop], 'v', 'left', 1);
  b.size('front', [0, 0, 0], [0, 0, hP], 'v', 'left', 0);
  b.size('side', [0, 0, 0], [0, D, 0], 'h', 'lower', 0);
  if (W) b.size('side', [0, -W.L2, 0], [0, D, 0], 'h', 'lower', 1);
  b.size('side', [0, D + ov + 50, 0], [0, D + ov + 50, zS(fMain, D + ov)], 'v', 'right', 0);
  const fx = [...frontX].sort((a, c2) => a - c2);
  for (let k = 1; k < fx.length; k++) b.size('upper', [fx[k - 1] + 75, -ov - 60, 0], [fx[k] + 75, -ov - 60, 0], 'h', 'lower', 0);
  if (shed) b.size('upper', [shed.x0, D + ov + 60, 0], [shed.x1, D + ov + 60, 0], 'h', 'upper', 0);
  if (i > 0) b.text('side', [0, D / 2, zTop + 150], `fall ${p.fall} mm/m →`);

  b.infoLine('Roof outside dimension', `${Math.round(L + 2 * ov + 100)} × ${Math.round(D + 2 * ov + 100 + (W ? W.L2 : 0))} mm (incl. fascia and trim)${W ? `, wing ${W.xb - W.xa} × ${W.L2} mm towards the front` : ''}`);
  b.infoLine('Height', `${hP} mm clear under the ring beam; roof ${Math.round(zTop)} mm at the high side, ${Math.round(zS(fMain, D + ov))} mm on the low side`);
  b.infoLine('Uprights', `${posts.size} × 150 × 150 × ${hP} on concrete footings (bays max. ${Math.round(Math.max(field(frontX), field(backX), W ? field(wingX) : 0))} mm c/c)`);
  b.infoLine('Joists', `${beam.replace('x', ' × ')} every ± ${Math.round(spacing)} mm, ${pieces.length} pieces${i > 0 ? `, firring strips ${Math.round(fTop)} → ${hMin} mm` : ', flush (no fall)'}`);
  b.infoLine('Roof', `${roofM2.toFixed(1)} m²: roof boarding 18 mm${tPir ? ' + PIR 30' : ''} + EPDM, roof trim all round, fascia ${fascia.replace('x', ' × ')}`);
  if (shed) b.infoLine('Storage', `${shed.Bs} × ${D} mm (inside ± ${shed.Bs - 2 * P} × ${D - 2 * P}), walls clad ${double ? 'double' : 'single'}`);
  if (doorInfo) b.infoLine('Door', doorInfo);
  b.infoLine('Walls', wallNames.length ? wallNames.join(', ') : 'none (fully open)');

  b.message('info', 'Foundation: for each post a concrete footing to below the frost line (Netherlands ± 0.8 m; Sweden 1.1 m in the south to more than 2 m in the north) with an adjustable post base; the wood thus stays ≥ 3 cm clear of the ground. Walls on a concrete strip footing or kerb edging, bottom of the weatherboarding ± 5 cm above the paving.');
  reportPermit(b, { m2: (L * D + (W ? (W.xb - W.xa) * W.L2 : 0)) / 1e6, ridge: zTop });
  b.message('warning', 'Against or close to a higher building, drifted or sliding snow piles up: allow at least twice the snow load there (choose a higher snow zone) or ask a structural engineer.');
  if (i === 0) b.message('warning', 'Without fall water stays on the EPDM. Choose ≥ 16 mm/m (firring strips on the joists).');
  if (+p.snow < 1 && b.cat) b.message('warning', 'Snow load 0.7 kN/m² applies to the Netherlands/Belgium. In Sweden the snow load is higher: choose the zone of your municipality, then the joists and posts become heavier.');

  b.step(`Set out the posts (equal diagonals), dig ${posts.size} holes to below the frost line, cast the footings (with base plate, see Footing per post) with the post bases in them, level and in line.`);
  b.step('Set the posts 150 × 150 on the post bases and brace them temporarily. Cut them to one height (laser).');
  b.step('Lay the ring beams 70 × 200 on the posts (front and back continuous to the roof edge, end beams between them) and screw them from above into the posts with structural screws 8 mm; angle brackets on the intermediate posts.' + (W ? ' Hang the side beams of the wing from the front ring beam with joist hangers.' : ''));
  b.step('Fit the knee braces 50 × 150 (45°) between post and ring beam in the open bays, in both directions.');
  b.step(`Lay the joists ${beam.replace('x', ' × ')} on the ring beams (± ${Math.round(spacing)} centres, edge joists on the roof edge) and fix every joist with a screw and a storm anchor.` + (i > 0 ? ` Screw the firring strips on top (${Math.round(fTop)} → ${hMin} mm, low at the outer edge${W ? 'and' : ''}).` : ''));
  b.step('Cut the bird blocks to size (top following the fall) and set them between the joists on the ring beams.');
  b.step('Screw the roof boarding 18 × 150 (tongue and groove) across the joists, joints staggered on the centre of a joist.');
  b.step('Fit the fascia against the joist ends and the edge beams, then the trim (mitred corners).');
  b.step(`Roof: ${tPir ? 'PIR 30 mm glued on the boarding, seams taped; ' : ''}roof trim all round on the edge, glue the EPDM in one piece (primer + contact adhesive at the edges), turn it over the roof trim and finish; downpipe outlet${layer > 1 ? 's' : ''} on the low side.`);
  if (walls.length) b.step(`Walls: framing 45 × 75 between the posts (bottom and top rail, studs ≤ 600 centres, braces in the corners), then Swedish weatherboard from bottom to top, thick edge down, ${double ? 'outside and inside' : 'outdoor'}.`);
  if (doorInfo) b.step('Make the door: frame 45 × 75 (stiles, three rails, Z-braces from bottom on the hinge side upwards), weatherboarding on it in line with the wall. Hang it with three T-hinges on the door rails and fit handle and hasp (padlock).');
}
