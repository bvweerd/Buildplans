// Coffee table with storage: four legs with a deep apron (two boards glued), a bottom of boards on laths and the top as a flap
// on ledges, hinged at the rear with two lid stays (gas spring). Solid spruce, no sheets.
//  - side frames: 2 legs + short apron with corner blocks, then the long aprons;
//  - bottom: laths 21 × 33 against the lower edge of the aprons, boards across; between the legs a ripped end strip, so the
//    bottom is completely closed;
//  - flap: block lid (boards from below through the ledges), grip hole, hinge.
import { parseSize } from '../core/catalogue.js';
import { axes, cornerBlock, distribution } from '../blocks/basis.js';
import { lid, gripHole, hinge, ledgeReach, KNUCKLE } from '../blocks/lid.js';
import { finishParameter } from '../blocks/parameters.js';

const APRON = { '2x95': { boards: [95, 95], label: '2 × 21 × 95 glued (190 mm, compartment ± 135 mm high)' }, '95+69': { boards: [95, 69], label: '21 × 95 + 21 × 69 glued (164 mm, compartment ± 110 mm high)' } };

export default {
  id: 'coffeeTableFlap',
  category: 'Living room',
  name: 'Coffee table with storage (lift-up lid)',
  sv: 'Soffbord med förvaring',
  outside: false,
  description: 'Coffee table with a storage compartment under the top: the top is a flap that hinges at the back and stays open with two gas struts. For throws, games and remote controls; solid spruce, legs 70 × 70.',
  parameters: [
    { id: 'length', label: 'Length', group: 'Dimensions', type: 'number', unit: 'mm', min: 800, max: 1400, step: 10, defaultValue: 1100 },
    { id: 'width', label: 'Width', group: 'Dimensions', type: 'number', unit: 'mm', min: 500, max: 800, step: 10, defaultValue: 600 },
    { id: 'height', label: 'Height', group: 'Dimensions', type: 'number', unit: 'mm', min: 380, max: 500, step: 10, defaultValue: 430, hint: 'bench ± 420–450: top the same height or slightly lower' },
    { id: 'overhang', label: 'Flap overhang', group: 'Dimensions', type: 'number', unit: 'mm', min: 10, max: 40, step: 5, defaultValue: 25 },
    { id: 'apron', label: 'Apron (compartment depth)', group: 'Material', type: 'choice', defaultValue: '2x95', options: Object.entries(APRON).map(([value, z]) => ({ value, label: z.label })) },
    { id: 'board', label: 'Flap boards', group: 'Material', type: 'choice', defaultValue: '21x118', options: [{ value: '21x118', label: '21 × 118 planed pine' }, { value: '21x95', label: '21 × 95 planed pine' }] },
    { id: 'leg', label: 'Legs', group: 'Material', type: 'choice', defaultValue: '70x70', options: [{ value: '70x70', label: '70 × 70 mm' }, { value: '95x95', label: '95 × 95 mm' }] },
    finishParameter('furnitureOil'),
  ],
  groups: () => ['planed', 'structural'],
  fixMat: () => 'galvanised',

  build(p, b) {
    const A = axes(b);
    const { t, w } = parseSize(p.board);              // flap board
    const { t: pp } = parseSize(p.leg);
    const tz = 21, recess = 5;                         // apron 21 thick, 5 mm back from the outside of the leg (shadow gap)
    const zp = APRON[p.apron].boards, hz = zp[0] + zp[1];
    const hl = 33, tb = 21;                           // bottom lath 21 × 33 upright, bottom board 21 thick
    // overhang: the outer flap board needs ≥ 32 mm on the ledge (8 mm inside the apron); the boards are divided equally over the
    // width, so the real board width counts
    const L = p.length, B = p.width;
    const boards = distribution(-B / 2, B / 2, w, 2, 'equal'), bw = boards[0].a1 - boards[0].a0;
    let ov = p.overhang;
    const maxOv = Math.floor((bw - recess - tz - 8 - 32) / 5) * 5;
    if (ov > maxOv) { ov = Math.max(10, maxOv); b.adjusted(`Flap overhang limited to ${ov} mm: the front and rear boards (${Math.round(bw)} mm wide) must still rest ≥ 32 mm on the ledges.`); }
    const X = L / 2 - ov, Y = B / 2 - ov;
    const hp = p.height - t;                          // top of legs and apron = underside of the flap
    const z0 = hp - hz;                               // underside of the apron
    if (z0 < 120) { b.message('error', `Too low for this apron: ${Math.round(z0)} mm is left under the apron (at least 120).`); b.abort(); return; }
    const xIn = X - recess - tz, yIn = Y - recess - tz; // inside of the aprons
    const yBk = Y - tz;                               // rear apron flush with the legs: the flap turns on its outside, clear of them
    const lx = 2 * (X - pp), ly = 2 * (Y - pp);       // between the legs
    const kd = pp - tz - recess;                       // depth of the corner block (within the shadow of the leg)
    const zb = z0 + hl + tb;                          // top of the bottom: the corner blocks start there
    const cleatExtra = kd < 44.99 ? { rip: Math.min(45, kd), ripCuts: 1 } : {};
    const kdk = Math.min(45, kd);

    // ---- apron: two boards glued on top of each other, with corner blocks on the legs ----
    const apron = (name, min, max) => {
      let z = min[2];
      zp.forEach((hw, i) => {
        b.block({ name, section: `21x${hw}`, glued: true, min: [min[0], min[1], z], max: [max[0], max[1], z + hw], remark: i === 0 ? 'bottom board of the apron; glued to the top one' : 'top board of the apron, top flush with the legs' });
        z += hw;
      });
      b.glueSeamLine([min[0], (min[1] + max[1]) / 2, min[2] + zp[0]], [max[0], (min[1] + max[1]) / 2, min[2] + zp[0]]);
    };
    const legs = (sx) => {
      for (const sy of [1, -1]) {
        const x0 = sx > 0 ? X - pp : -X, y0 = sy > 0 ? Y - pp : -Y;
        b.block({ name: 'Leg', section: p.leg, min: [x0, y0, 0], max: [x0 + pp, y0 + pp, hp], chamfer: { direction: [0, 0, -1], size: 3 }, remark: 'bottom chamfered 3 mm all round, edges lightly rounded' });
      }
    };
    for (const sx of [1, -1]) {
      b.begin('Side frame', '2 legs + short apron (2 boards glued), corner blocks glued and screwed');
      legs(sx);
      const x0 = sx > 0 ? xIn : -xIn - tz;
      apron('Short apron', [x0, -ly / 2, z0], [x0 + tz, ly / 2, hp]);
      for (const e of [1, -1]) {
        const xa = sx > 0 ? xIn - kdk : -xIn, ya = e > 0 ? ly / 2 - 45 : -ly / 2;
        cornerBlock(A, { from: [xa, ya, zb], to: [xa + kdk, ya + 45, hp], extra: cleatExtra, targets: [{ dir: [sx, 0, 0], thickness: tz, label: 'block–apron', at: [0.2, 0.6] }, { dir: [0, e, 0], thickness: pp, label: 'block–leg', at: [0.4, 0.8] }] });
      }
      b.end();
    }
    for (const sy of [1, -1]) {
      const y0 = sy > 0 ? yBk : -yIn - tz;
      apron('Long apron', [-lx / 2, y0, z0], [lx / 2, y0 + tz, hp]);
      for (const e of [1, -1]) {
        const xa = e > 0 ? lx / 2 - 45 : -lx / 2, ya = sy > 0 ? yBk - kdk : -yIn;
        cornerBlock(A, { from: [xa, ya, zb], to: [xa + 45, ya + kdk, hp], extra: cleatExtra, targets: [{ dir: [0, sy, 0], thickness: tz, label: 'block–apron', at: [0.4, 0.8] }, { dir: [e, 0, 0], thickness: pp, label: 'block–leg', at: [0.2, 0.6] }] });
      }
    }

    // ---- bottom: laths against the aprons, boards across; end strips between the legs ----
    b.begin('Bottom', 'bottom slats against the aprons, boards across them, screwed from below');
    const lath = (min, max, dir, n, lang) => {
      b.block({ name: 'Bottom slat', section: '21x33', min, max, remark: 'bottom flush with the apron; glue and screw' });
      for (let i = 0; i < n; i++) {
        const f = (i + 0.5) / n;
        const pos = lang ? [min[0] + f * (max[0] - min[0]), dir[1] > 0 ? min[1] : max[1], z0 + hl / 2] : [dir[0] > 0 ? min[0] : max[0], min[1] + f * (max[1] - min[1]), z0 + hl / 2];
        b.screw({ pos, dir, through: 21, insertion: 14, type: 'woodScrew', label: 'bottom slat–apron (+ glue)' });
      }
    };
    for (const sy of [1, -1]) {
      const y0 = sy > 0 ? yBk - 21 : -yIn;
      lath([-lx / 2, y0, z0], [lx / 2, y0 + 21, z0 + hl], [0, sy, 0], Math.max(2, Math.ceil(lx / 250)), true);
    }
    for (const sx of [1, -1]) {
      const x0 = sx > 0 ? xIn - 21 : -xIn;
      lath([x0, -ly / 2, z0], [x0 + 21, ly / 2, z0 + hl], [sx, 0, 0], Math.max(2, Math.ceil(ly / 250)), false);
    }
    const zBo = z0 + hl;
    const base = distribution(-lx / 2, lx / 2, 95, 2, 'full');
    for (const q of base) {
      b.block({ name: 'Bottom board', section: '21x95', rip: q.rip, ripCuts: q.rip ? 1 : 0, min: [q.a0, -yIn, zBo], max: [q.a1, yBk, zBo + tb] });
      const xm = (q.a0 + q.a1) / 2, dx = (q.a1 - q.a0) >= 70 ? [-(q.a1 - q.a0) / 4, (q.a1 - q.a0) / 4] : [0];
      for (const sy of [1, -1]) for (const d of dx) b.screw({ pos: [xm + d, sy > 0 ? yBk - 10.5 : 10.5 - yIn, z0], dir: [0, 0, 1], through: hl, insertion: 12, type: 'woodScrew', label: 'bottom slat–bottom board (from below)' });
    }
    for (const sx of [1, -1]) {
      const x0 = sx > 0 ? lx / 2 : -xIn;
      b.block({ name: 'Bottom strip', section: '21x95', rip: kd, ripCuts: 1, min: [x0, -ly / 2, zBo], max: [x0 + kd, ly / 2, zBo + tb], remark: `ripped to ${kd} mm: fills the bottom between the legs` });
      const n = Math.max(2, Math.ceil(ly / 250));
      for (let i = 0; i < n; i++) b.screw({ pos: [sx * (xIn - 10.5), -ly / 2 + ((i + 0.5) * ly) / n, z0], dir: [0, 0, 1], through: hl, insertion: 12, type: 'woodScrew', label: 'bottom slat–bottom strip (from below)' });
    }
    b.glue(2);
    b.end();

    // ---- flap: boards on ledges, hinges at the rear, lid stays, grip hole ----
    // ledges clear of the corner blocks; with two ledges at most 700 apart, otherwise the boards feel springy
    const three = L > 1150, kx = Math.min(X - pp - 45 - 40, three ? Infinity : 350);
    const lathX = three ? [-kx, 0, kx] : [-kx, kx];
    const { t: tk, w: hk } = parseSize('21x69');
    if (hp - hk < zb + 20) { b.message('error', 'Bay too shallow for the ledges of the flap.'); b.abort(); return; }
    b.begin('Flap', 'boards on ledges (screwed from below); hinges at the back');
    lid(A, { name: 'Flap board', size: p.board, s: [-L / 2, L / 2], boards, surface: hp, ledges: lathX.map((x) => x - tk / 2), kv: [Y + KNUCKLE - ledgeReach(Y + KNUCKLE + yIn, hk - KNUCKLE), yBk - 8], ledgeName: 'Flap ledge', ledgeSize: '21x69', label: 'flap board–ledge (from below)', extra: { remark: 'round the edges; front of the front board rounded' } });
    gripHole(A, { pos: [0, (boards[0].a0 + boards[0].a1) / 2, hp + t], L: t });
    b.end();
    const xsch = L > 1000 ? [-(lx / 2 - 100), 0, lx / 2 - 100] : [-(lx / 2 - 100), lx / 2 - 100];
    for (const x of xsch) hinge(b, { kind: 'hinge75', pos: [x, Y, hp - 40], pin: [x, Y + KNUCKLE, hp - KNUCKLE], n: [0, 1, 0], as: [0, 0, 1], hingeAxis: [1, 0, 0], group: 'flap', explanation: 'flap on the rear apron: top on the apron, the other leaf under the flap' });
    for (const sx of [1, -1]) b.hardware({ id: 'lidStay', count: sx > 0 ? 1 : 0, pos: [sx * xIn, yIn - kdk - 120, hp - 30], n: [-sx, 0, 0], as: [0, 1, 0], size: [140, 25, 4], label: 'flap stay (gas strut)', explanation: 'holds the flap open and slows its closing (soft-close)' });
    b.bending({ name: 'Flap board (leaning, feet on it)', L: lathX.length === 3 ? kx : 2 * kx, t, w: bw, n: 2, P: 500 });

    // ---- sizes and info ----
    const liter = Math.round((2 * xIn * 2 * yIn * (hp - hk - zb)) / 1e6);
    b.infoLine('Outside dimension (L × W × H)', `${L} × ${B} × ${p.height} mm`);
    b.infoLine('Storage compartment', `± ${liter} litres, ${Math.round(hp - zb)} mm high (under the ledges ${Math.round(hp - hk - zb)} mm)`);
    b.size('front', [-L / 2, 0, p.height], [L / 2, 0, p.height], 'h', 'upper', 0);
    b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
    b.size('front', [-L / 2, 0, 0], [-L / 2, 0, p.height], 'v', 'left', 0);
    b.size('front', [X, 0, z0], [X, 0, hp], 'v', 'right', 0);
    b.size('side', [0, -B / 2, 0], [0, B / 2, 0], 'h', 'lower', 0);
    b.message('info', 'Do not open the flap with cups on it; the gas struts hold it in any position. Children: choose soft-close stays, so the flap does not fall on fingers.');

    b.step(`Cut legs, apron boards, corner blocks (45 × 45${kd < 45 ? `, ripped to ${kd}` : ''}), bottom slats and boards and the flap parts to length. For each apron glue the two boards together (clamps, leave to dry overnight) and plane the joint flat.`);
    b.step(`Make two side frames: 2 legs + short apron, ${recess} mm back from the outside of the leg (spacer block), top flush. Glue and screw a corner block on the inside in every corner (2 screws into the apron, 2 in the leg).`);
    b.step('Set the long aprons between the side frames, also with corner blocks: the rear one flush with the outside of the legs, so the flap turns clear of them. Check the diagonals.');
    b.step('Glue and screw the bottom slats against the underside of the aprons; lay the bottom boards across them (the last one ripped) and the ripped bottom strips between the legs, and screw them on from below through the slats.');
    b.step('Flap: screw the boards from below through the ledges (that fall exactly inside the aprons). Drill the hand hole (2 × Ø30, cut out in between, round the edges). Fit the hinges at the back and the two gas struts between short apron and ledge.');
  },
};
