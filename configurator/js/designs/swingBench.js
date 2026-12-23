// Swing bench: free-standing A-frame with a top beam, and a hanging bench with a back on chains (eye bolts + snap hooks).
import { axes, cornerBlock } from '../blocks/basis.js';
import { cushionParameter, cushionRow } from '../blocks/cushions.js';
import { parseSize } from '../core/catalogue.js';
import { rad, norm } from '../core/geo.js';
import { knee } from '../blocks/brace.js';
import { finishParameter, fixMatParameter, speciesParameter, WOOD_OUTSIDE } from '../blocks/parameters.js';

const MATERIAL = { treated: WOOD_OUTSIDE.treated, spruce: { ...WOOD_OUTSIDE.spruce, label: 'Untreated spruce (paint) – frame not in the ground' } };

export default {
  id: 'swingBench',
  category: 'Garden & patio',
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
    const post = '95x95', rail = '45x145', beam = '45x195', fr = '45x95', stile = '45x145', arm = '45x95';
    const { t: tz, w: wz } = parseSize(p.board);
    const Lb = p.benchLength, Hb = p.beamHeight, Hs = p.seatHeight, X = Lb / 2;
    const a = rad(p.legAngle), ta = Math.tan(a), ca = Math.cos(a);
    const pw = 95, d = pw / (2 * ca);                    // half the horizontal post width
    const free = 280;                                     // clearance between arm post and frame
    const Xp = X + 45 + free + 45 + pw;                   // outside of the posts
    const Xbalk = Xp + 150;                               // beam sticks out 150 mm
    const yT = d, yF = yT + Hb * ta;                      // centre of the post at the top / bottom
    const yc = (z) => yF + (yT - yF) * (z / Hb);
    const xKett = X - 22.5;                               // chains in the plane of the seat rails

    // ================= A-frames =================
    if (p.withFrame) for (const s of [1, -1]) {
      b.begin('A-frame', 'posts with cross rail, head rail and centre post; knee brace to the beam');
      const x0 = s > 0 ? Xp - pw : -Xp;                    // post
      const xr = s > 0 ? Xp - pw - 45 : -Xp + pw;          // rails on the inside of the posts
      const xk = s > 0 ? Xp - pw - 90 : -Xp + pw + 45;     // middle stile inside the rails
      for (const sy of [1, -1]) {
        const poly = [[x0, sy * (yF + d), 0], [x0, sy * (yF - d), 0], [x0, sy * (yT - d), Hb], [x0, sy * (yT + d), Hb]];
        b.part({ name: 'A-frame post', section: post, poly, n: [1, 0, 0], as: norm([0, sy * (yT - yF), Hb]), length: Hb / ca + pw * ta, angleA: p.legAngle, angleB: p.legAngle, remark: 'both ends parallel, horizontal when installed' });
      }
      // cross rail and head rail: ends sloping, flush with the outside of the posts
      for (const [name, z0] of /** @type {[string, number][]} */ ([['A-frame cross rail', Math.round(0.4 * Hb)], ['A-frame head rail', Hb - 145]])) {
        const z1 = z0 + 145, e0 = yc(z0) + d, e1 = yc(z1) + d;
        b.part({ name, section: rail, poly: [[xr, -e0, z0], [xr, e0, z0], [xr, e1, z1], [xr, -e1, z1]], n: [1, 0, 0], as: [0, 1, 0], length: 2 * e0, angleA: p.legAngle, angleB: p.legAngle, remark: 'ends angled, parallel to the posts' });
        for (const sy of [1, -1]) {
          const bz = name.startsWith('A-frame head') ? [z0 + 72.5] : [z0 + 40, z0 + 105];
          for (const z of bz) b.bolt({ pos: [s * Xp, sy * yc(z), z], dir: [-s, 0, 0], clamp: pw + 45, d: 10, label: name.startsWith('A-frame head') ? 'post–end rail' : 'post–cross rail' });
        }
        for (const z of [z0 + 40, z0 + 105]) b.bolt({ pos: [s > 0 ? xk : xk + 45, 0, z], dir: [s, 0, 0], clamp: 90, d: 10, label: 'centre post–rail' });
      }
      const zd = Math.round(0.4 * Hb);
      b.block({ name: 'A-frame centre post', section: stile, min: [xk, -72.5, zd], max: [xk + 45, 72.5, Hb] });
      // brace (45°) from the middle stile to the top beam: stiffness lengthwise
      const side = -s, xFace = s > 0 ? xk : xk + 45;
      const R = Math.min(400, Math.abs(xFace) - xKett - 40), h45 = 95 * Math.SQRT2;
      const P = (dx, z) => [xFace + side * dx, -22.5, z];
      // brace: screwed through the brace into middle stile and beam (one per half of the beam), no brackets
      knee(b, { size: fr, corner: P(0, Hb), post: [0, 0, -1], beam: [side, 0, 0], r: R, n: [0, 1, 0], remark: 'one end vertical, one horizontal',
        fastening: { a: 45, k: 45, spread: [-11, 11], post: { type: 'structuralScrew6', receive: 45, insertion: 35, label: 'knee brace–centre post (through the knee brace)' }, beam: { type: 'structuralScrew6', receive: 195, insertion: 70, label: 'knee brace–top beam (through the knee brace)' } } });
      void h45;
      b.end();
    }
    const k = { Hb, Hs, Lb, X, Xbalk, Xp, arm, beam, d, fr, pw, ta, tz, wz, xKett, yF };
    topBeam(p, b, k);
    Object.assign(k, hangingBench(p, b, k));
    suspension(p, b, k);
    strengthAndInfo(p, b, k);
  },
};

/** Top beam (double, lower corners cut off) on the A-frames. */
function topBeam(p, b, k) {
  const { Hb, Xbalk, Xp, beam, pw, ta } = k;
  if (p.withFrame) for (const sy of [1, -1]) {
    const y0 = sy > 0 ? 0 : -45, c = 100;
    const poly = [[-Xbalk + c, y0, Hb], [Xbalk - c, y0, Hb], [Xbalk, y0, Hb + 95], [Xbalk, y0, Hb + 195], [-Xbalk, y0, Hb + 195], [-Xbalk, y0, Hb + 95]];
    b.part({ name: 'Top beam', section: beam, poly, n: [0, 1, 0], as: [1, 0, 0], length: 2 * Xbalk, remark: 'cut the bottom corners of the ends at an angle (100 × 95)' });
  }
  // top beam on every A-frame: washer-head screws 8 × 280 from above, per half of the beam one into the head rail and one into the post end
  if (p.withFrame) for (const s of [1, -1]) {
    const xr = s > 0 ? Xp - pw - 45 : -Xp + pw, x0 = s > 0 ? Xp - pw : -Xp;
    // the post runs outwards at the bottom: that screw so far out that it stays in the post
    const yP = Math.min(37, Math.ceil(45 * ta) + 8);
    for (const sy of [1, -1]) for (const [x, y, insertion] of [[xr + 22.5, 18, 70], [x0 + pw / 2, yP, 45]]) b.screw({ pos: [x, sy * y, Hb + 195], dir: [0, 0, -1], through: 195, receive: 145, insertion, type: 'structuralScrew8', label: 'top beam–A-frame (countersunk head from above)' });
  }
  const nb = p.withFrame ? Math.max(4, Math.round((2 * Xbalk) / 400)) : 0;
  for (let i = 0; i < nb; i++) {
    const x = -Xbalk + 150 + (i * (2 * Xbalk - 300)) / (nb - 1);
    for (const z of [Hb + 60, Hb + 145]) b.screw({ pos: [x, -45, z], dir: [0, 1, 0], through: 45, receive: 45, insertion: 35, type: 'structuralScrew6', label: 'beam parts together' });
  }
}

/** Hanging bench: arm posts, seat rails, back supports, long rails, seat and back boards. */
function hangingBench(p, b, k) {
  const { Hs, X, arm, fr, tz, wz, xKett } = k;
  b.begin('Bench', 'seat frame with back supports, arm posts and armrests');
  // per side (from outside to inside): arm post | seat rail | back support
  const nz = Math.max(3, Math.round((p.seatDepth + 8) / (wz + 8)));
  const Dz = nz * wz + (nz - 1) * 8;
  const yV = -Dz / 2, yA = yV + Dz;
  const zRt = Hs - tz, zRb = zRt - 95;
  const beta = rad(p.backAngle - 90), tb = Math.tan(beta), cb = Math.cos(beta), sbb = Math.sin(beta);
  const frontFace = (z) => yA + 8 + (z - zRt) * tb;       // front of the back support
  const wh = 95 / cb;
  const nr = Math.max(1, Math.floor((p.backHeight - 40 + 8) / (wz + 8)));
  const zArm = Hs + 230;                                 // underside of the armrest
  // back support flush with the top back board, but at least above the armrest (which is fixed to it)
  const backTop = Math.max(Hs + (40 / cb + nr * (wz + 8) - 8) * cb, zArm + 45 + 30);
  const yR0 = yV - 80, yEnd = frontFace(zRt) + wh;       // seat rail sticks out in front (eye bolt)
  const zLower = zRb;                                   // back support flush with the underside of the seat rail
  for (const s of [1, -1]) {
    const xz = s > 0 ? X - 45 : -X;                      // seat rail
    const xs = s > 0 ? X - 90 : -X + 45;                 // back support
    const xa = s > 0 ? X : -X - 45;                      // arm post
    b.block({ name: 'Seat rail', section: fr, chamfer: { direction: [0, 0, -1], size: 25 },  min: [xz, yR0, zRb], max: [xz + 45, yEnd, zRt] });
    const poly = [[xs, frontFace(zLower), zLower], [xs, frontFace(zLower) + wh, zLower], [xs, frontFace(backTop) + 95 * cb, backTop - 95 * sbb], [xs, frontFace(backTop), backTop]];
    b.part({ name: 'Back support', section: fr, poly, n: [1, 0, 0], as: norm([0, tb, 1]), length: (backTop - zLower) / cb, angleA: +(p.backAngle - 90).toFixed(1), angleB: 0, remark: 'bottom angled (horizontal when installed), top square' });
    b.bolt({ pos: [s * X, frontFace((zRb + zRt) / 2) + wh / 2, (zRb + zRt) / 2], dir: [-s, 0, 0], clamp: 90, label: 'seat rail–back support' });
    for (const [z, dy] of [[zRb + 22, -1], [zRt - 22, 1]]) b.screw({ pos: [s * (X - 90), frontFace(z) + wh / 2 + dy * wh * 0.2, z], dir: [s, 0, 0], through: 45, receive: 45, insertion: 35, type: 'structuralScrew6', label: 'back support–seat rail (from inside)' });
    // arm post outside the seat rail, in front
    b.block({ name: 'Arm post', section: fr, min: [xa, yV + 10, zRb - 40], max: [xa + 45, yV + 105, zArm] });
    for (const z of [zRb + 28, zRt - 28]) b.bolt({ pos: [s * (X + 45), yV + 57.5, z], dir: [-s, 0, 0], clamp: 90, label: 'arm post–seat rail' });
    // armrest: on the arm post, against the outside of the back support
    const xl = s > 0 ? X - 45 : -X - 50;
    const yL1 = frontFace(zArm + 45) + wh;
    b.block({ name: 'Armrest', visible: 'upper', section: arm, chamfer: { direction: [0, -1, 0], size: 20 }, min: [xl, yR0 - 10, zArm], max: [xl + 95, yL1, zArm + 45] });
    // armrest on the arm post: corner block under the armrest, against the inside of the arm post
    { const xk = s > 0 ? X - 45 : -X; cornerBlock(axes(b), { from: [xk, yV + 10, zArm - 70], to: [xk + 45, yV + 55, zArm], size: '45x45', targets: [{ dir: [s, 0, 0], thickness: 45, label: 'block–arm post' }, { dir: [0, 0, 1], thickness: 45, label: 'block–armrest' }] }); }
    b.screw({ pair: true, fromRear: true, pos: [s * (X + 50), frontFace(zArm + 22.5) + wh / 2, zArm + 22.5], dir: [-s, 0, 0], through: 95, receive: 45, insertion: 35, type: 'structuralScrew6', label: 'armrest–back support' });
  }
  // long rails under the seat (between the seat rails)
  const xi = X - 45;
  for (const [name, y0] of /** @type {[string, number][]} */ ([['Front long rail', yV + 20], ['Rear long rail', frontFace(zRb) - 47]])) {
    b.block({ name, section: fr, min: [-xi, y0, zRb], max: [xi, y0 + 45, zRt] });
    for (const s of [1, -1]) for (const dz of [-20, 20]) b.screw({ pos: [s * X, y0 + 22.5, (zRt + zRb) / 2 + dz], dir: [-s, 0, 0], through: 45, receive: 80, type: 'structuralScrew6', label: 'seat rail–long rail' });
  }
  const middle = 2 * xi > 800;
  const yMv = yV + 65, yMa = frontFace(zRb) - 47;
  if (middle) {
    b.block({ name: 'Seat middle rail', section: fr, min: [-22.5, yMv, zRb], max: [22.5, yMa, zRt] });
    for (const [y, dd] of [[yV + 20, 1], [yMa + 45, -1]]) for (const dz of [-20, 20]) b.screw({ pos: [0, y, (zRt + zRb) / 2 + dz], dir: [0, dd, 0], through: 45, receive: 80, type: 'structuralScrew6', label: 'long rail–middle rail' });
  }
  // seat boards over the full width
  for (let i = 0; i < nz; i++) {
    const y0 = yV + i * (wz + 8);
    b.block({ name: 'Seat board', visible: 'upper', section: p.board, min: [-X, y0, zRt], max: [X, y0 + wz, Hs] });
    for (const x of [xKett, -xKett]) for (const f of wz >= 95 ? [0.28, 0.72] : [0.5]) {
      b.screw({ fromRear: true, pos: [x, y0 + wz * f, Hs], dir: [0, 0, -1], through: tz, receive: 95, type: tz <= 28 ? 'deckScrew' : 'structuralScrew5', label: 'seat board–rail' });
    }
    if (middle) {                                   // middle rail: 2 screws side by side, within the rail
      const y = Math.min(yMa - 12, Math.max(yMv + 12, y0 + wz / 2));
      for (const x of [-11, 11]) b.screw({ fromRear: true, pos: [x, y, Hs], dir: [0, 0, -1], through: tz, receive: 95, type: tz <= 28 ? 'deckScrew' : 'structuralScrew5', label: 'seat board–middle rail' });
    }
  }
  // back boards between the armrests
  const dR = [0, sbb, cb], nV = [0, -cb, sbb];
  for (let i = 0; i < nr; i++) {
    const sa = 40 / cb + i * (wz + 8), se = sa + wz;
    const P = (s2, x) => [x, frontFace(Hs) + s2 * dR[1] + nV[1] * tz, Hs + s2 * dR[2] + nV[2] * tz];
    b.part({ name: 'Back board', visible: 'front', section: p.board, poly: [P(sa, -xi), P(sa, xi), P(se, xi), P(se, -xi)], n: [0, -nV[1], -nV[2]], as: [1, 0, 0], length: 2 * xi });
    for (const s of [1, -1]) {
      const sm = (sa + se) / 2;
      b.screw({ fromRear: true, pos: [s * (X - 67.5), frontFace(Hs) + sm * dR[1] + nV[1] * tz, Hs + sm * dR[2] + nV[2] * tz], dir: [0, -nV[1], -nV[2]], through: tz, receive: 95, type: tz <= 28 ? 'deckScrew' : 'structuralScrew5', label: 'back board–back support' });
    }
  }
  if (p.cushions && p.cushions !== 'none') cushionRow(b, { mark: p.cushions, length: 2 * xi, depth: frontFace(Hs) - tz - yV - 140, as: [1, 0, 0],
    seat: (u, v) => [-xi + u, yV + v, Hs], nBack: nV,
    back: (u, s2) => [-xi + u, frontFace(Hs) + s2 * dR[1] + nV[1] * tz, Hs + s2 * dR[2] + nV[2] * tz] });

  b.end();
  return { cb, middle, nr, nz, backTop, frontFace, wh, yA, yR0, yV, zArm, zRt };
}

/** Suspension: eye bolts, chains through the armrest to the top beam. */
function suspension(p, b, k) {
  const { Hb, Hs, X, frontFace, wh, xKett, yR0, yV, zArm, zRt } = k;
  let total = 0;
  const zNode = zArm + 520;
  const yFrontEye = yV - 40, zRearEye = Hs + 110, yRearEye = frontFace(zRearEye) + wh / 2;   // rear eye higher (does not tip forwards)
  const yNode = (yFrontEye + yRearEye) / 2 + 20;
  let holes = 0;
  for (const s of [1, -1]) {
    const x = s * xKett;
    const front = [x, yFrontEye, zRt], rear = [x, yRearEye, zRearEye], node = [x, yNode, zNode], hook = [x, 0, Hb];
    b.chain([front, node, rear]);
    if (p.withFrame) b.hardware({ id: 'liftingEye', pos: hook, n: [0, 0, -1], as: [1, 0, 0], size: [40, 40, 3], label: 'eye bolt M12 (top beam)', explanation: 'through the top beam, washer + nut' });
    // without a frame: only a piece of chain upwards (to the beam of the veranda)
    b.chain([node, p.withFrame ? hook : [x, node[1] + (hook[1] - node[1]) * 0.3, node[2] + 300]]);
    // holes: eye bolt in front (vertically through the seat rail), eye bolt at the rear (through the back support), passage in the armrest exactly
    // where the chain goes through
    b.hole({ pos: [x, yFrontEye, zRt], dir: [0, 0, -1], d: 13, L: 95, label: 'eye bolt M12' });
    b.hole({ pos: [s * (X - 45), yRearEye, zRearEye], dir: [-s, 0, 0], d: 13, L: 45, label: 'eye bolt M12' });
    b.hardware({ id: 'liftingEye', pos: [x, yFrontEye, zRt], n: [0, 0, 1], as: [0, 1, 0], size: [40, 40, 3], label: 'eye bolt M12', explanation: 'vertically through the seat rail in front of the seat, washer + nut' });
    b.hardware({ id: 'liftingEye', pos: [s * (X - 45), yRearEye, zRearEye], n: [s, 0, 0], as: [0, 0, 1], size: [40, 40, 3], label: 'eye bolt M12', explanation: 'horizontal through the back support, washer + nut' });
    for (const o of [front, rear]) {
      const t = (zArm + 45 - o[2]) / (zNode - o[2]);
      const yA = o[1] + (yNode - o[1]) * t;
      if (yA > yR0 - 10 + 10 && yA < frontFace(zArm + 45) + wh - 10) b.hole({ pos: [x, yA, zArm + 45], dir: [0, 0, -1], d: 16, L: 45, label: 'chain pass-through' });
    }
    total += Math.hypot(front[1] - node[1], front[2] - node[2]) + Math.hypot(rear[1] - node[1], rear[2] - node[2]) + (Hb - zNode);
    // holes in the armrest where the chains go through
    for (const o of [front, rear]) {
      const yArm = o[1] + (yNode - o[1]) * ((zArm + 22.5 - o[2]) / (zNode - o[2]));
      if (yArm > yR0 - 10 && yArm < frontFace(zArm + 45) + wh) holes++;
    }
  }
  const nChain = Math.ceil((total * 1.1) / 2000);
  b.article('carabiner', 4, 'at the top beam and at the knot (V-split)');
  b.article('chainRoll8', nChain, `± ${(total / 1000).toFixed(1)} m needed, 8 mm, max 320 kg per chain`);
  b.infoLine('Suspension', `chains on eye bolts in seat rail (front) and back support (rear), ${holes} pass-throughs (hole Ø16) in the armrests`);
}

/** Strength, sizes, info and steps. */
function strengthAndInfo(p, b, k) {
  const { Hb, Hs, Lb, X, Xbalk, Xp, cb, d, middle, nr, nz, pw, backTop, tz, frontFace, wz, xKett, yA, yF, yR0, yV, zArm } = k;
  if (p.withFrame) b.bending({ name: 'Top beam (2 people + bench, swinging ×1.5)', L: 2 * (Xp - pw / 2), t: 195, w: 45, n: 2, P: 1.5 * (1600 + 400) * 0.75, consequence: 'high' });
  b.bending({ name: 'Seat boards (1 person in the middle)', L: middle ? xKett : 2 * xKett, t: tz, w: wz, n: 2, P: 1000 });
  b.bending({ name: 'Back board (leaning back)', L: 2 * (X - 67.5), t: tz, w: wz, n: 2, P: 400 });
  const perChain = ((1600 + 400) * 2) / 4 / 10;
  b.infoLine('Load per chain', `± ${Math.round(perChain)} kg (2 people, dynamic ×2) – chain max 320 kg`);
  if (!p.withFrame) b.message('warning', `Hang from an existing beam: it must be able to carry ± ${Math.round(perChain * 4)} kg (dynamic). Two eye bolts M12 through the beam (not screwed into it), ${Math.round(2 * xKett)} mm apart.`);
  if (p.withFrame) b.message('warning', 'Safety: anchor the posts (ground spikes or on footings), check chains and eye bolts every spring, and keep 2 m clear space in front of and behind the swing.');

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
    b.step('Anchor the posts. Drill Ø13 through the top beam for the eye bolts, directly above the seat rails.');
  }
  b.step('Build the bench: seat rails with back supports and arm posts (carriage bolts), long rails, then seat and back boards. Screw the armrests onto the arm posts and against the back supports.');
  b.step('Drill Ø13 vertically through the seat rails in front of the seat and horizontally through the back supports (± 110 mm above the seat) and Ø16 through the armrests where the chains pass through (position: see armrest part drawing). Eye bolts with washer and nut; chains in a V to a carabiner, one chain to the beam. Adjust seat height and angle with the chain length.');
  b.step('Round over all edges (especially armrests and front of the seat), sand and finish.');
}
