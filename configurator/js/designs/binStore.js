// Bin store (soptunnegömma): slatted walls, framed doors and hinged lids for 1–3 bins.
import { norm, rad } from '../core/geo.js';
import { axes, bevelledSurface, componentAt, freeHeight } from '../blocks/basis.js';
import { WOOD_OUTSIDE_DECKING_BOARDS, finishParameter, fixMatParameter, number, speciesParameter, snowParameter } from '../blocks/parameters.js';
import { gripHole } from '../blocks/lid.js';
import { framedDoor } from '../blocks/door.js';
import { equalBoards, ripSize } from '../blocks/distribute.js';

// ===================================================================== bin store
// outside sizes (w × d × h, with handle and lid) of Swedish bins; they differ a few cm per municipality and make, so the
// largest is used (Danderyd måttguide, Stena Recycling, Bollebygd/Skurup/Okrab for fyrfack)
const BINS = {
  '140': { b: 480, d: 555, h: 1070, label: '140 litres (480 × 555 × 1070)' },
  '190': { b: 575, d: 710, h: 1075, label: '190 litres (575 × 710 × 1075)' },
  '240': { b: 580, d: 740, h: 1075, label: '240 litres (580 × 740 × 1075)' },
  '370': { b: 750, d: 860, h: 1100, label: '370 litres, 4 wheels (750 × 860 × 1100)' },
  fourBay: { b: 770, d: 910, h: 1110, label: 'four-compartment bin (fyrfackskärl) 370 litres (770 × 910 × 1110)' },
  own: { label: 'custom size (see below)' },
};
export const binStore = { // #26
  id: 'binStore', name: 'Bin store', sv: 'Soptunnegömma', category: 'Yard & outdoor living', outside: true,
  description: 'Enclosure for 1–3 wheelie bins: slatted walls with air gaps, a door per bin and a flap lid sloping forward.',
  parameters: [{ id: 'bins', label: 'Bins', group: 'Dimensions', type: 'number', min: 1, max: 3, step: 1, defaultValue: 2 }, { id: 'type', label: 'Bin size', group: 'Dimensions', type: 'choice', defaultValue: '240', options: Object.entries(BINS).map(([value, x]) => ({ value, label: x.label })), hint: 'measure your own bin: the sizes differ per municipality' },
    { id: 'ownB', label: 'Bin width', group: 'Dimensions', type: 'number', unit: 'mm', min: 400, max: 900, step: 5, defaultValue: 580, isVisible: (p) => p.type === 'own' },
    { id: 'ownD', label: 'Bin depth (with handle)', group: 'Dimensions', type: 'number', unit: 'mm', min: 450, max: 1000, step: 5, defaultValue: 740, isVisible: (p) => p.type === 'own' },
    { id: 'ownH', label: 'Bin height (with lid)', group: 'Dimensions', type: 'number', unit: 'mm', min: 800, max: 1250, step: 5, defaultValue: 1075, isVisible: (p) => p.type === 'own' }, speciesParameter(WOOD_OUTSIDE_DECKING_BOARDS), snowParameter(), fixMatParameter('hotDipGalvanised'), finishParameter('linseedPaint')],
  groups: (p) => WOOD_OUTSIDE_DECKING_BOARDS[p.material].groups,
  build(p, b) {
    const bin = p.type === 'own' ? { b: p.ownB, d: p.ownD, h: p.ownH } : BINS[p.type] ?? BINS['240'], n = p.bins;
    const bay = bin.b + 200, D = bin.d + 120, slope = rad(6);
    const Hf = bin.h + 200;                              // the bin rolls in under the front sill, 35 mm free
    const B = n * bay + 45, X = B / 2, yv = -D / 2, ya = D / 2;
    const zT = (y) => Hf + (y - yv) * Math.tan(slope);   // top of the side rails (rising to the rear)
    const zB = (y) => zT(y) - 70 / Math.cos(slope);
    const st = '45x70', lath = '22x95', g = 10;
    const xf = Array.from({ length: n + 1 }, (_, i) => -X + i * bay);   // left side of each frame
    for (const x0 of xf) {
      b.block({ name: 'Front post', section: st, min: [x0, yv, 0], max: [x0 + 45, yv + 70, zB(yv)] });
      b.block({ name: 'Rear post', section: st, min: [x0, ya - 70, 0], max: [x0 + 45, ya, zB(ya - 70)] });
      b.part({ name: 'Top side rail', section: st, poly: [[x0, yv, zB(yv)], [x0, ya, zB(ya)], [x0, ya, zT(ya)], [x0, yv, zT(yv)]], n: [1, 0, 0], as: norm([0, 1, Math.tan(slope)]), length: D / Math.cos(slope), angleA: 6, angleB: 6, remark: 'ends square' });
      for (const [y, d] of [[yv + 70, 1], [ya - 70, -1]]) b.angleBracket({ c: [x0 + 22.5, y, zB(y)], nA: norm([0, Math.tan(slope), -1]), nB: [0, d, 0], explanation: 'side rail on the posts, on the inside; bend it to the slope of 6°' });
      b.block({ name: 'Bottom side rail', section: st, min: [x0, yv + 70, 150], max: [x0 + 45, ya - 70, 220] });
      for (const [y, d] of [[yv + 70, 1], [ya - 70, -1]]) for (const [z, e] of [[150, -1], [220, 1]]) b.angleBracket({ c: [x0 + 22.5, y, z], nA: [0, 0, e], nB: [0, d, 0], explanation: 'bottom side rail between the posts: one above and one below at each end' });
      for (const y of [yv + 110, ya - 110]) b.hole({ pos: [x0 + 22.5, y, 220], dir: [0, 0, -1], d: 5, L: 30, label: 'anchor screws 5 × 35' });
    }
    // front sill per bay (the doors close against it)
    for (let k = 0; k < n; k++) {
      const a = xf[k] + 45, c = xf[k + 1];
      b.block({ name: 'Front sill', section: '45x95', min: [a, yv, zB(yv) - 95], max: [c, yv + 45, zB(yv)] });
      for (const [x, d] of [[a - 45, 1], [c + 45, -1]]) b.screw({ pair: true, pos: [x, yv + 22.5, zB(yv) - 47.5], dir: [d, 0, 0], through: 45, receive: 300, insertion: 55, type: 'structuralScrew5', label: 'post–front sill' });
    }
    // slatted walls: rear and both outer sides, 10 mm air gap. Closed up to the lid: at the sides a strip sawn at an angle
    // (parallel to the lid, 6°) comes above the lying slats, and the rear wall runs up to the rear bar
    const hBevelled = 35, zW = zT(yv) - hBevelled;              // underside of the sloping strip (35 mm high in front)
    const sideLaths = equalBoards(60, zW - g, 95, g), rearLaths = equalBoards(60, zT(ya), 95, g);
    for (const [z0, z1] of rearLaths) {
      b.block({ name: 'Rear batten', section: lath, min: [-X, ya, z0], max: [X, ya + 22, z1], rip: ripSize(z1 - z0, 95), ripCuts: 1 });
      // top slat: into the side rail (the rear post stops below it), there two screws one above the other
      const zm = (z0 + z1) / 2, zs = z1 - z0 >= 70 ? [zm + 19, zm - 19] : [zm];
      for (const x0 of xf) for (const zm of zs) { const z = freeHeight(b, (h) => [x0 + 22.5, ya - 5, h], [0, 1, 0], zm, { on: (h) => h > z0 + 14 && h < z1 - 14 }); b.screw({ fromRear: true, pos: [x0 + 22.5, ya + 22, z], dir: [0, -1, 0], through: 22, receive: 70, insertion: 30, type: 'deckScrew', label: z0 >= zB(ya) - 10 ? 'slat–side rail' : 'slat–post' }); }
    }
    for (const s of [1, -1]) {
      const xl = s > 0 ? X : -X - 22;
      for (const [z0, z1] of sideLaths) {
        b.block({ name: 'Side batten', section: lath, min: [xl, yv, z0], max: [xl + 22, ya + 22, z1], rip: ripSize(z1 - z0, 95), ripCuts: 1 });
        const zm = (z0 + z1) / 2, screw = (o) => b.screw({ fromRear: true, dir: [-s, 0, 0], through: 22, receive: 45, insertion: 16, type: 'deckScrew', label: 'side batten–post (from inside)', ...o });
        // where the front sill covers half of the post: beside it
        const sill = [-20, 20].some((d) => componentAt(b, [s * (X - 50), yv + 22, zm + d]));
        for (const y of [yv + 35, ya - 35]) if (y < 0 && sill) for (const z of [z0 + 16, Math.min(z1 - 16, zB(yv) - 14)]) screw({ pos: [s * (X + 22), yv + 57, z] }); else screw({ pair: true, pos: [s * (X + 22), y, zm] });
      }
      // sloping strip: sawn at an angle from a board 22 × 145, against the side rail
      const y1 = ya + 22, hRear = zT(y1) - zW;
      b.part({ name: 'Angled side slat', section: '22x145', groups: ['panel'], poly: [[xl, yv, zW], [xl, y1, zW], [xl, y1, zT(y1)], [xl, yv, zT(yv)]], n: [1, 0, 0], as: [0, 1, 0], length: y1 - yv, rip: Math.ceil(hRear), ripCuts: 1, remark: `top edge sawn at an angle (6°, parallel to the lid): front ${hBevelled}, rear ${Math.round(hRear)} mm` });
      for (const y of [yv + 60, ya - 95]) b.screw({ fromRear: true, pair: true, pos: [s * (X + 22), y, (Math.max(zW, zB(y)) + zT(y)) / 2], dir: [-s, 0, 0], through: 22, receive: 45, insertion: 16, type: 'deckScrew', label: 'side batten–side rail (from inside)' });
      // if the strip still overlaps the rear post at the bottom (high bin): 2 screws into the post there too
      const zPa = zB(ya - 70);
      if (zPa - zW >= 30) b.screw({ fromRear: true, pair: true, pos: [s * (X + 22), ya - 35, (zW + zPa) / 2], dir: [-s, 0, 0], through: 22, receive: 45, insertion: 16, type: 'deckScrew', label: 'side batten–rear post (from inside)' });
    }
    // stop stiles on the front posts (2 layers: in the plane of the door frame) for the short leaf of the T-hinges and the hasp;
    // behind the lock side of each door a narrow stop
    const AS = xf.map((x0, i) => (i === 0 ? [-X - 22, -X + 73] : i === n ? [X - 73, X + 22] : [x0 - 25, x0 + 70]));
    const zA1 = zB(yv) - 5;
    AS.forEach(([a0, a1], i) => {
      for (const [y0, name] of /** @type {[number, string][]} */ ([[yv - 22, 'Door stop stile'], [yv - 44, 'Front door stop stile']])) b.block({ name, section: lath, min: [a0, y0, 60], max: [a1, y0 + 22, zA1], remark: 'on the front post: short leaf of the T-hinges' });
      b.glueSeamLine([a0, yv - 22, 60], [a0, yv - 22, zA1]); b.glue(1);
      for (const z of [150, (60 + zA1) / 2, zA1 - 120]) b.screw({ pos: [xf[i] + 22.5, yv - 44, z], dir: [0, 1, 0], through: 44, receive: 70, insertion: 40, type: 'deckScrew', label: 'door stop stile–front post' });
      if (i > 0) {
        const l1 = a0 + 25;
        b.block({ name: 'Door stop', section: lath, rip: 50, ripCuts: 1, min: [a0 - 25, yv, 120], max: [l1, yv + 22, zB(yv) - 100], remark: '22 × 95 ripped to 50: the closed door rests against this' });
        for (const z of [200, zB(yv) - 180]) b.screw({ pos: [a0 + 12, yv + 22, z], dir: [0, -1, 0], through: 22, receive: 22, insertion: 13, type: 'woodScrew', label: 'door stop–door stop stile (from inside)' });
      }
    });
    // fixed rear bar on top over the full width: the lids hinge on it
    {
      const ca = Math.cos(slope), sa = Math.sin(slope), d = [0, ca, sa], nn = [0, -sa, ca];
      const ys0 = yv - 40, Ls = (ya + 22 - ys0) / ca, P0 = [0, ys0, zT(ys0)];
      const Q = bevelledSurface(P0, d, nn);
      b.part({ name: 'Rear trim (fixed)', section: lath, poly: [Q(Ls - 95, -X - 22), Q(Ls - 95, X + 22), Q(Ls, X + 22), Q(Ls, -X - 22)], n: nn, as: [1, 0, 0], length: B + 44, remark: 'fixed to the side rails; the lids hinge against this' });
      for (const x0 of xf) for (const dx of [12, 33]) b.screw({ pos: Q(Ls - 47.5, x0 + dx, 22), dir: nn.map((v) => -v), through: 22, receive: 70, insertion: 40, type: 'deckScrew', label: 'rear trim–side rail' });
    }
    // per bay: door (vertical slats with frame) and hinged lid
    for (let k = 0; k < n; k++) {
      b.begin('Door', 'slats with a frame (stiles, rails, brace) on the outside');
      const xa = AS[k][1] + 3, xb = AS[k + 1][0] - 3, zd0 = 60, zd1 = zB(yv) - 5;
      const { yF } = framedDoor(axes(b), { u0: xa, u1: xb, z0: zd0, z1: zd1, v: yv, size: lath, boards: equalBoards(xa, xb, 95, 8), boardName: 'Door slat', hingeExplanation: 'door on the front post, on the rails' });
      b.hardware({ id: 'hasp', pos: [xb, yF, (zd0 + zd1) / 2], n: [0, -1, 0], as: [1, 0, 0], size: [160, 35, 4], label: 'hasp', explanation: 'little doors closed (or a turn button)' });
      b.end();
      b.begin('Lid', 'slats on two ledges, hinges at the back');
      // lid: slats across in the sloping plane, on two ledges
      const ca = Math.cos(slope), sa = Math.sin(slope), d = [0, ca, sa], nn = [0, -sa, ca];
      const ys0 = yv - 40, Ls = (ya + 22 - ys0) / ca, P0 = [0, ys0, zT(ys0)];
      // the lid stops 3 mm before the fixed rear bar (95 wide); the hinges cross that seam
      const LsD = Ls - 95 - 3, yKl = P0[1] + LsD * ca - 15;
      const dx0 = xf[k] + 25, dx1 = xf[k + 1] + 20;
      const Q = bevelledSurface(P0, d, nn);
      for (const [s0, s1] of equalBoards(0, LsD, 95, 5)) {
        b.part({ name: 'Lid board', visible: 'upper', section: lath, poly: [Q(s0, dx0), Q(s0, dx1), Q(s1, dx1), Q(s1, dx0)], n: nn, as: [1, 0, 0], length: dx1 - dx0, rip: ripSize(s1 - s0, 95), ripCuts: 1, remark: 'round the front' });
      }
      for (const xk of [xf[k] + 45 + 10, xf[k + 1] - 10 - 22]) {
        const pk = [[xk, ys0 + 60, zT(ys0 + 60)], [xk, yKl, zT(yKl)], [xk, yKl, zT(yKl) - 70 / ca], [xk, ys0 + 60, zT(ys0 + 60) - 70 / ca]];
        const geschikt = xk > xf[k] + 45 && xk + 22 < xf[k + 1];
        if (geschikt) {
          b.part({ name: 'Lid ledge', section: '22x95', poly: pk, n: [1, 0, 0], as: norm([0, 1, Math.tan(slope)]), length: (yKl - ys0 - 60) / ca, angleA: 6, angleB: 6, rip: 70 / ca < 94.99 ? 70 : undefined, ripCuts: 1 });
          for (const [s0, s1] of equalBoards(0, LsD, 95, 5)) { const lo = Math.max(s0 + 10, (68 - (ys0 - P0[1])) / ca), hi = Math.min(s1 - 10, (yKl - 8 - P0[1]) / ca); if (hi - lo >= 0) for (const sm of hi - lo >= 16 ? [lo, hi] : [(lo + hi) / 2]) b.screw({ fromRear: true, pos: Q(sm, xk + 11, 22), dir: [0, sa, -ca], through: 22, receive: 60, insertion: 20, type: 'deckScrew', label: 'lid board–ledge' }); }
        }
      }
      gripHole(axes(b, { o: P0, u: [1, 0, 0], v: d, w: nn }), { pos: [(dx0 + dx1) / 2, 47.5, 22], L: 22 });
      // T-hinge: long leaf on the lid, short leaf on the fixed rear bar, pin in the seam
      for (const x of [dx0 + 80, dx1 - 80]) b.hardware({ id: 'teeHinge', pos: Q(LsD - 100, x, 22), n: nn, as: d.map((v) => -v), hingeAxis: [1, 0, 0], pin: Q(LsD + 1.5, x, 22), size: [200, 40, 3], label: 'T-hinge', explanation: 'long leaf on the lid, short leaf on the fixed rear strip' });
      b.end();
    }
    b.message('info', `Bins of ${bin.b} × ${bin.d} × ${bin.h} mm fit with ± 70 mm clearance at the sides. Put the posts on paving slabs; ground pins can anchor it against wind. A lid chain or stop keeps the lid from falling over backwards.`);
    b.bending({ name: 'Lid board (snow)', L: bay, t: 22, w: 95, n: 1, P: 0.625 * +p.snow * 1e-3 * 95 * bay * 1.5, duration: 'medium' });
    b.size('front', [-X - 22, 0, 0], [X + 22, 0, 0], 'h', 'lower', 0);
    b.size('front', [-X - 22, 0, 0], [-X - 22, 0, zT(yv)], 'v', 'left', 0);
    b.size('side', [0, yv - 44, 0], [0, ya + 22, 0], 'h', 'lower', 0);
    b.infoLine('Outside dimension', `${Math.round(B + 44)} × ${Math.round(D + 66)} × ${Math.round(zT(ya + 22) + 22)} mm`);
    b.infoLine('Bays', `${n} × ${bay - 45} mm wide, ${D - 70} mm deep`);
    b.article('pavingSlab', 2 * xf.length, 'one under every post, level on gravel');
    b.step('Cut posts, side rails (the top ones with both ends square at 6°), front sills and slats.');
    b.step('Make a frame for each divider: front and rear post with the lower side rail on angle brackets; stand the frames upright on slabs and join them with the front sills.');
    b.step('Lay the top side rails on the posts (angle brackets) and screw on the back and side slats with a 10 mm gap, from inside. Screw the fixed rear trim on the side rails.');
    b.step('Glue the door stop stiles in two layers, screw them on the front posts and the door stops behind them from inside. Make a door for each bay (slats with a frame and a brace) and a lid (slats across two ledges). Hang the doors on the stop stiles and the lids on the rear trim with T-hinges.');
  },
};

export default binStore;
