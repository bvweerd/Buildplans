// Clothes rack (open wardrobe): two T-shaped side frames (post + foot beam), round rail at the top, shelf for shoes or baskets
// on two long rails.
import { parseSize } from '../core/catalogue.js';
import { fits, lasting } from '../blocks/beam.js';
import { knee } from '../blocks/brace.js';
import { finishParameter } from '../blocks/parameters.js';
import { screwsAcross } from '../blocks/distribute.js';

export default {
  id: 'clothesRack', name: 'Clothes rack (open wardrobe)', sv: 'Klädställning', category: 'Bedroom & kids\' room', outside: false,
  description: 'Free-standing clothes rack with a round rod and a bottom shelf for shoes or baskets.',
  parameters: [
    { id: 'width', label: 'Width', group: 'Dimensions', type: 'number', unit: 'mm', min: 600, max: 1600, step: 10, defaultValue: 1000 },
    { id: 'height', label: 'Height', group: 'Dimensions', type: 'number', unit: 'mm', min: 1200, max: 1900, step: 10, defaultValue: 1600, hint: 'long coats: ± 1700' },
    { id: 'depth', label: 'Foot depth', group: 'Dimensions', type: 'number', unit: 'mm', min: 350, max: 600, step: 10, defaultValue: 450 },
    { id: 'lowerBoard', label: 'Lower shelf', group: 'Dimensions', type: 'tick', defaultValue: true },
    { id: 'upright', label: 'Uprights', group: 'Material', type: 'choice', defaultValue: '45x70', options: [{ value: '45x45', label: '45 × 45' }, { value: '45x70', label: '45 × 70' }] },
    finishParameter('furnitureOil'),
  ],
  groups: () => ['structural', 'planed', 'dowelRod', 'panel'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const { t: st, w: sw } = parseSize(p.upright);   // st along X, sw along Y
    const B = p.width, H = p.height, D = p.depth;
    const foot = '45x70', { t: tv, w: wv } = parseSize(foot);
    const y0s = Math.max(3, sw / 2 - 30), R = Math.min(300, D / 2 - y0s - 10), h45 = 69 * Math.SQRT2;   // braces at the foot (top overlaps the post 50 mm)
    for (const s of [1, -1]) {
      b.begin('Side frame', 'foot beam, upright with screws from below + dowels and glue, braces at the foot');
      const x0 = s > 0 ? B / 2 - st : -B / 2;
      // foot beam (on edge, 70 high) under the post
      b.block({ name: 'Foot beam', visible: 'upper', section: foot, chamfer: { direction: [0, 0, 1], size: 25 },  min: [x0 + (st - tv) / 2, -D / 2, 0], max: [x0 + (st + tv) / 2, D / 2, wv] });
      b.block({ name: 'Upright', section: p.upright, min: [x0, -sw / 2, wv], max: [x0 + st, sw / 2, H] });
      for (const dy of [-sw / 4, sw / 4]) b.screw({ pos: [x0 + st / 2, dy, 0], dir: [0, 0, 1], through: wv, receive: 200, insertion: 70, type: 'structuralScrew6', label: 'foot beam–upright (from below)' });
      // dowel + glue between the screws (no visible brackets); the braces take the twisting
      b.hole({ pos: [x0 + st / 2, 0, wv - 30], dir: [0, 0, 1], d: 10, L: 60, label: 'dowel Ø10 × 60 + glue (foot beam–upright, between the two screws)' });
      b.glueSeamLine([x0 + st / 2, -sw / 2 + 3, wv], [x0 + st / 2, sw / 2 - 3, wv]);
      b.glue(1);
      // braces (45°) on the outside of post and foot beam, front and rear
      const xb = s > 0 ? B / 2 : -B / 2 - 21;
      for (const sy of [1, -1]) {
        const P = (dy, z) => [xb, sy * (y0s + dy), z];
        knee(b, { name: 'Foot brace', size: '21x69', corner: P(0, 0), post: [0, 0, 1], beam: [0, sy, 0], r: R, n: [1, 0, 0], remark: 'one end vertical, one horizontal' });
        b.screw({ fromRear: true, pair: true, pos: [s * (B / 2 + 21), sy * (y0s + 12), R - h45 / 2 - 12], dir: [-s, 0, 0], through: 21, receive: st, type: 'woodScrew', label: 'brace–upright (from inside)' });
        b.screw({ fromRear: true, pair: true, pos: [s * (B / 2 + 21), sy * (y0s + R - wv / 2 - h45 / 2), wv / 2], dir: [-s, 0, 0], through: 21, receive: tv, type: 'woodScrew', label: 'brace–foot beam (from inside)' });
      }
      b.end();
    }
    // rail: round timber between the posts, with a screw from outside; ø33 when ø27 sags too much under the clothes. When ø33 sags too (wide
    // rack), a rail between the tops of the uprights with a hanging lath carries the rod in the middle; the rod lies flush with its back
    const Lr = B - 2 * st, qr = 150 / Lr, holds = (d, L) => fits(d, d, L, qr, 1.5, { ...lasting(d, d), round: true });
    const held = !holds(33, Lr), Ls = held ? Lr / 2 : Lr, dr = holds(27, Ls) ? 27 : 33;
    const zr = H - (held ? 115 : 60), yr = held ? 22.5 - dr / 2 : 0;
    b.block({ name: `Rod (round rod ø${dr})`, section: `${dr}x${dr}`, groups: ['dowelRod'], min: [-(B / 2 - st), yr - dr / 2, zr - dr / 2], max: [B / 2 - st, yr + dr / 2, zr + dr / 2] });
    for (const s of [1, -1]) b.screw({ pair: true, pos: [s * B / 2, yr, zr], dir: [-s, 0, 0], through: st, receive: 80, insertion: 45, type: 'structuralScrew5', label: 'upright–rod (+ glue)' });
    if (held) {
      b.block({ name: 'Top rail', section: '45x45', min: [-(B / 2 - st), -22.5, H - 50], max: [B / 2 - st, 22.5, H - 5] });
      for (const s of [1, -1]) b.screw({ pair: true, pos: [s * B / 2, 0, H - 27.5], dir: [-s, 0, 0], through: st, receive: 80, type: 'structuralScrew5', label: 'upright–top rail' });
      b.block({ name: 'Rod hanger', section: '21x69', min: [-34.5, 22.5, zr - 20], max: [34.5, 43.5, H - 5] });
      for (const x of [-18, 18]) b.screw({ pos: [x, 43.5, H - 27.5], dir: [0, -1, 0], through: 21, receive: 45, type: 'woodScrew', label: 'rod hanger–top rail' });
      b.screw({ pos: [0, 43.5, zr], dir: [0, -1, 0], through: 21, receive: dr, type: 'woodScrew', label: 'rod hanger–rod' });
    }
    b.glue(2);
    // long rail between the posts (stiffness) + shelf on the foot beams
    const zl = wv + 150;
    b.block({ name: 'Long rail', section: '45x45', min: [-(B / 2 - st), -22.5, zl], max: [B / 2 - st, 22.5, zl + 45] });
    for (const s of [1, -1]) b.screw({ pair: true, pos: [s * B / 2, 0, zl + 22.5], dir: [-s, 0, 0], through: st, receive: 80, type: 'structuralScrew5', label: 'upright–long rail' });
    if (p.lowerBoard) {
      const pl = '22x145', wpl = 145;
      const xa = -B / 2 + (st - tv) / 2, xb = B / 2 - (st - tv) / 2;
      for (const sy of [1, -1]) {
        const y0 = sy > 0 ? sw / 2 + 5 : -sw / 2 - 5 - wpl;
        if (Math.max(Math.abs(y0), Math.abs(y0 + wpl)) > D / 2 - 10) { b.message('warning', 'Foot too shallow for the lower board.'); break; }
        b.block({ name: 'Lower shelf', visible: 'upper', section: pl, min: [xa, y0, wv], max: [xb, y0 + wpl, wv + 22] });
        for (const s of [1, -1]) for (const y of screwsAcross(y0, y0 + wpl)) b.screw({ fromRear: true, pos: [s * (B / 2 - st / 2), y, wv + 22], dir: [0, 0, -1], through: 22, receive: wv, type: 'woodScrew', label: 'lower shelf–foot beam' });
      }
    }
    b.article('woodDowel', 2, 'dowels Ø10 foot beam–upright (with wood glue)');
    b.bending({ name: 'Rod (clothes 15 kg)', L: Ls, t: dr, w: dr, round: true, n: 1, P: 0.625 * qr * Ls, duration: 'long' });
    if (held) b.bending({ name: 'Top rail (carries the rod in the middle)', L: Lr, t: 45, w: 45, n: 1, P: 0.625 * qr * Lr, duration: 'long' });
    b.bending({ name: 'Upright (push front/back 10 kg at the top)', L: H - R, t: sw, w: st, n: 1, P: 100, kind: 'cantilever' });
    b.size('front', [-B / 2, 0, H], [B / 2, 0, H], 'h', 'upper', 0);
    b.size('front', [-B / 2, 0, 0], [-B / 2, 0, H], 'v', 'left', 0);
    b.size('side', [0, -D / 2, 0], [0, D / 2, 0], 'h', 'lower', 0);
    b.infoLine('Outside dimension (W × D × H)', `${B} × ${D} × ${H} mm`);
    b.infoLine('Hanging space', `± ${Math.round((B - 2 * st) / 45)} clothes hangers`);
    b.step('Cut foot beams, uprights, rod and (lower) rails to length.');
    b.step('Screw each upright from below through the foot beam (structural screw 6 mm, pre-drill), with a dowel Ø10 and glue in between, and screw the braces (45°) on the outside against upright and foot beam.');
    b.step('Fix the rod with screws: screw from outside through the upright into the end of the round rod (pre-drill, with glue).');
    if (held) b.step('Screw the top rail between the uprights and the rod hanger against the middle of it, and screw the hanger from behind into the rod (pre-drill), so the rod does not sag.');
    b.step('Screw the long rail between the uprights.' + (p.lowerBoard ? ' Lay the boards of the lower shelf on the foot beams, on both sides of the uprights, and screw them on.' : ''));
  },
};
