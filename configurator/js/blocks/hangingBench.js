// Hanging bench with a sloping back and armrests (swing bench, swing pergola), and its chains. Centred on x = 0, the beam above y = 0.
// p: benchLength, seatDepth, backAngle, backHeight, board, cushions, withFrame; k: Hb (underside of the beam), Hs (seat height),
// X (half the bench), arm and fr (sections), tz and wz (board), xKett (chains).
import { axes, cornerBlock } from './basis.js';
import { cushionRow } from './cushions.js';
import { norm, rad } from '../core/geo.js';
import { screwsAcross } from './distribute.js';

/** Hanging bench: arm posts, seat rails, back supports, long rails, seat and back boards. */
export function hangingBench(p, b, k) {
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
    b.screw({ pair: true, pos: [s * (X - 90), frontFace(zArm + 22.5) + wh / 2, zArm + 22.5], dir: [s, 0, 0], through: 45, receive: 95, insertion: 35, type: 'structuralScrew5', label: 'back support–armrest (from inside)' });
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
      for (const sm of screwsAcross(Math.min(sa, se), Math.max(sa, se))) b.screw({ fromRear: true, pos: [s * (X - 67.5), frontFace(Hs) + sm * dR[1] + nV[1] * tz, Hs + sm * dR[2] + nV[2] * tz], dir: [0, -nV[1], -nV[2]], through: tz, receive: 95, type: tz <= 28 ? 'deckScrew' : 'structuralScrew5', label: 'back board–back support' });
    }
  }
  if (p.cushions && p.cushions !== 'none') cushionRow(b, { mark: p.cushions, length: 2 * xi, depth: frontFace(Hs) - tz - yV - 140, as: [1, 0, 0],
    seat: (u, v) => [-xi + u, yV + v, Hs], nBack: nV,
    back: (u, s2) => [-xi + u, frontFace(Hs) + s2 * dR[1] + nV[1] * tz, Hs + s2 * dR[2] + nV[2] * tz] });

  b.end();
  return { cb, middle, nr, nz, backTop, frontFace, wh, yA, yR0, yV, zArm, zRt };
}

/**
 * Suspension: eye bolts, chains through the armrest to the top beam (underside at k.Hb; without p.withFrame only upwards).
 * k.hook: another fitting on the beam than an eye bolt through it ({ id, as, size, label, explanation }).
 */
export function suspension(p, b, k) {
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
    if (p.withFrame) b.hardware({ id: 'eyeBolt240', pos: hook, n: [0, 0, -1], as: [1, 0, 0], size: [40, 40, 3], label: 'eye bolt M12 (top beam)', explanation: 'through the top beam, washer + nut', ...k.hook });
    else b.article('eyeBolt240', 1, 'through the existing beam: length = height of the beam + 45 mm', { withPlace: true });
    // without a frame: only a piece of chain upwards (to the beam of the veranda)
    b.chain([node, p.withFrame ? hook : [x, node[1] + (hook[1] - node[1]) * 0.3, node[2] + 300]]);
    // holes: eye bolt in front (vertically through the seat rail), eye bolt at the rear (through the back support), passage in the armrest exactly
    // where the chain goes through
    b.hole({ pos: [x, yFrontEye, zRt], dir: [0, 0, -1], d: 13, L: 95, label: 'eye bolt M12' });
    b.hole({ pos: [s * (X - 45), yRearEye, zRearEye], dir: [-s, 0, 0], d: 13, L: 45, label: 'eye bolt M12' });
    b.hardware({ id: 'eyeBolt140', pos: [x, yFrontEye, zRt], n: [0, 0, 1], as: [0, 1, 0], size: [40, 40, 3], label: 'eye bolt M12 (seat rail)', explanation: 'vertically through the seat rail in front of the seat, washer + nut' });
    b.hardware({ id: 'eyeBolt80', pos: [s * (X - 45), yRearEye, zRearEye], n: [s, 0, 0], as: [0, 0, 1], size: [40, 40, 3], label: 'eye bolt M12 (back support)', explanation: 'horizontal through the back support, washer + nut' });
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
