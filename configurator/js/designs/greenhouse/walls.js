// Greenhouse: long walls with wind braces, end gables with door and the sheets of the gables.
import { knee } from '../../blocks/brace.js';
import { greenhouseDoor } from '../../blocks/door.js';
import { SHEET } from './sizes.js';

/** Long walls: bottom and top rail, studs at every truss, wind braces in the end bays. */
export function longWalls(c) {
  const { b, L, B, H, S, SD, xs, nV, parts, baysNeeded } = c;
  for (const [y0, side] of [[0, -1], [B - SD, 1]]) {
    const flank = side < 0 ? 'front' : 'rear';
    b.begin(`Long wall ${flank}`, 'sole plate and top plate flat, studs 45 × 145 on every rafter, wind braces in the end bays');
    const foot = parts(0, L), upper = parts(0, L, 1000);
    for (const [a2, c2] of foot) b.block({ name: 'Sole plate', visible: 'upper', section: S, min: [a2, y0, 0], max: [c2, y0 + SD, 45], remark: foot.length > 1 ? 'butt joint on the centre of a stud' : undefined });
    for (const [a2, c2] of upper) b.block({ name: 'Top rail', section: S, min: [a2, y0, H - 45], max: [c2, y0 + SD, H], remark: upper.length > 1 ? 'butt joint on the centre of a stud' : undefined });
    for (const x of xs) {
      b.block({ name: 'Stud', section: S, min: [x, y0, 45], max: [x + 45, y0 + SD, H - 45] });
      const seam = (lst) => lst.some(([a2, c2]) => Math.abs(a2 - (x + 22.5)) < 1 || Math.abs(c2 - (x + 22.5)) < 1);
      for (const [z, d, lst] of [[0, 1, foot], [H, -1, upper]]) {
        const xx = seam(lst) ? [x + 11, x + 34] : [x + 22.5];
        // at a butt joint each rail end has its own two screws, across the depth of the stud
        const yy = xx.length === 1 ? [y0 + SD / 2] : [y0 + 0.28 * SD, y0 + 0.72 * SD];
        for (const xp of xx) for (const y of yy) b.screw({ pair: xx.length === 1, pos: [xp, y, z], dir: [0, 0, d], through: 45, receive: 1000, insertion: 70, type: 'structuralScrew6', label: d > 0 ? 'sole plate–stud' : 'top rail–stud' });
      }
    }
    // wind braces 45 × 95 in the end bays, bottom and top, on the inside
    const yb = side < 0 ? SD - 45 : B - SD;
    const bays = [];
    for (let j = 0; bays.length < Math.min(baysNeeded, nV); j++) bays.push(j % 2 === 0 ? Math.floor(j / 2) : nV - 1 - Math.floor(j / 2));
    if (baysNeeded > nV && side < 0) b.message('warning', `Lengthwise stability: ${baysNeeded} bays with wind braces per long wall needed, there are ${nV}. Add wind bracing straps.`);
    for (const [xF, du, k] of [...new Set(bays)].map((k) => (k < nV / 2 ? [xs[k] + 45, 1, k] : [xs[k + 1], -1, k]))) {
      const free = xs[k + 1] - xs[k] - 45, r = Math.min(750, free - 60), h45 = 95 * Math.SQRT2;
      if (r < 300) continue;
      for (const [zc, dz] of [[45, 1], [H - 45, -1]]) {
        const P2 = (dd, z) => [xF + du * dd, yb, z];
        knee(b, { name: 'Wind brace', size: '45x95', corner: P2(0, zc), post: [0, 0, dz], beam: [du, 0, 0], r, n: [0, 1, 0], remark: 'both ends 45°: flat against stud and rail' });
        b.screw({ pair: true, pos: [xF - du * 45, yb + 22.5, zc + dz * (r - h45 + 30)], dir: [du, 0, 0], through: 45, receive: 95, insertion: 40, type: 'structuralScrew5', label: 'stud–wind brace' });
        b.screw({ pair: true, pos: [xF + du * (r - h45 + 30), yb + 22.5, zc - dz * 45], dir: [0, 0, dz], through: 45, receive: 95, insertion: 40, type: 'structuralScrew5', label: 'rail–wind brace' });
      }
    }
    b.end();
  }
}

/** Framing of one end gable (assembly): rails, gable studs, door studs, short studs up to the rafter. */
function facadeFraming(c, g, withDoor) {
  const { b, p, B, H, S, SD, xs, Ztop, zu, dl, dr } = c;
  const xg = g.x0;
  b.begin(g.name, `bottom and top rail, studs 45 × 145 every ≤ 500 mm${withDoor ? ', door studs' : ''}, short studs up to the truss`);
  b.block({ name: 'End gable sole plate', visible: 'upper', section: S, min: [xg, SD, 0], max: [xg + SD, B - SD, 45] });
  b.block({ name: 'End gable top plate', section: S, min: [xg, SD, H - 45], max: [xg + SD, B - SD, H] });
  // studs (y = left side); doorway: double stud on each side; the gable sheet rests on the outer one, the door stud stays bare timber
  const fixed = [SD, B - SD - 45, ...(withDoor ? [dl - 90, dl - 45, dr, dr + 45] : [])].sort((a2, c2) => a2 - c2);
  const ys = [];
  for (let j = 0; j + 1 < fixed.length; j++) {
    const a2 = fixed[j], c2 = fixed[j + 1];
    ys.push(a2);
    if (withDoor && Math.abs(a2 - (dl - 45)) < 0.5) continue;     // no stud in the doorway
    const n = Math.ceil((c2 - a2) / 500 - 1e-9);
    for (let q = 1; q < n; q++) ys.push(a2 + (q * (c2 - a2)) / n);
  }
  ys.push(B - SD - 45);
  g.studs = ys;                                        // (for the footings under the gable)
  for (const y of ys) {
    const doorStud = withDoor && (Math.abs(y - (dl - 45)) < 0.5 || Math.abs(y - dr) < 0.5);
    b.block({ name: doorStud ? 'Door stud' : 'Gable stud', section: S, min: [xg, y, 45], max: [xg + SD, y + 45, H - 45] });
    for (const [z, d] of [[0, 1], [H, -1]]) b.screw({ pair: true, pos: [xg + SD / 2, y + 22.5, z], dir: [0, 0, d], through: 45, receive: 1000, insertion: 70, type: 'structuralScrew6', label: 'gable rail–stud' });
  }
  // corner studs to the end stud of the long wall
  const xe = g.nx < 0 ? xs[0] : xs[xs.length - 1];
  for (const [y, d] of [[0, 1], [B, -1]]) for (const z of [400, H / 2, H - 400]) b.screw({ pos: [xe + 22.5, y, z], dir: [0, d, 0], through: SD, receive: 45, insertion: 35, type: 'structuralScrew6', label: 'end stud–gable corner stud' });
  // short studs above the top rail up to the end rafter, and a middle stud under the ridge
  const yMid = B / 2 - 22.5;
  const upper = ys.filter((y) => Math.abs(y - yMid) >= 60 && Math.min(zu(y), zu(y + 45)) - H >= 120);
  for (const y of [...upper, yMid]) {
    const mid = Math.abs(y - yMid) < 0.5;
    const z0 = mid ? Ztop - SD : zu(y), z1 = mid ? Ztop - SD : zu(y + 45);
    const translate = [[0, 0, 0], [0, 0, 0], [0, 0, z1 - z0], [0, 0, z1 - z0]];
    b.part({ name: mid ? 'Gable stud under the ridge' : 'Upper gable stud', section: S, poly: [[xg, y, H], [xg + SD, y, H], [xg + SD, y, z0], [xg, y, z0]], n: [0, 1, 0], as: [0, 0, 1], length: Math.max(z0, z1) - H, angleB: mid ? 0 : p.roofPitch, translate, remark: mid ? undefined : `top ${p.roofPitch}° angled under the rafter` });
    for (const f of [0.28, 0.72]) b.screw({ pos: [xg + f * SD, y + 22.5, H - 45], dir: [0, 0, 1], through: 45, receive: 200, insertion: 70, type: 'structuralScrew6', label: 'top rail–gable stud' });
    if (mid) b.screw({ pos: [xg + SD / 2 + (g.nx < 0 ? 30 : -30), B / 2, Ztop], dir: [0, 0, -1], through: SD, receive: 300, insertion: 50, type: 'structuralScrew6', label: 'ridge–gable stud' });
  }
  b.end();
}

/** Multiwall sheet on an end gable (with or without doorway). */
function facadeSheathing(c, g, withDoor, xOutside) {
  const { b, B, H, yr, Ztop, zt, dl, dr } = c;
  const surface = (pts) => b.cladding({ name: 'Multiwall sheet end wall', poly: pts.map(([y, z]) => [xOutside, y, z]), n: [g.nx, 0, 0], as: [0, 1, 0], t: SHEET, colour: '#d9ecf2', seeThrough: 0.35, kg: 0 });
  if (withDoor) {
    const pl = dl - 67.5, pr = dr + 67.5;                // sheet up to the centre of the second stud next to the door
    surface([[0, 0], [pl, 0], [pl, zt(pl)], [0, zt(0)]]);
    surface([[pr, 0], [B, 0], [B, zt(B)], [pr, zt(pr)]]);
    surface([[pl, H - 45], [pr, H - 45], [pr, zt(pr)], [B - yr, Ztop], [yr, Ztop], [pl, zt(pl)]]);
  } else {
    surface([[0, 0], [B / 2, 0], [B / 2, Ztop], [yr, Ztop], [0, zt(0)]]);
    surface([[B / 2, 0], [B, 0], [B, zt(B)], [B - yr, Ztop], [B / 2, Ztop]]);
  }
}

/** End gables: framing, door (one or both gables) and sheets. */
export function endWalls(c) {
  const { p, b, L, B, SD } = c;
  const doorTop = p.doorWidth, doorOpening = doorTop + 4;
  const doorIn = (k) => p.doors === 'both' || k === 0;
  const facades = [{ x0: 0, nx: -1, name: 'Front end gable' }, { x0: L - SD, nx: 1, name: 'Rear end gable' }];
  const dl = Math.round(B / 2 - doorOpening / 2), dr = dl + doorOpening;
  if (dl - SD - 45 < 150) b.adjusted(`Door ${doorTop} mm is wide for this greenhouse; keep at least 150 mm beside the door studs.`);
  Object.assign(c, { doorTop, doorIn, facades, dl, dr });
  for (const [k, g] of facades.entries()) {
    const withDoor = doorIn(k);
    const xOutside = g.nx < 0 ? 0 : L;
    facadeFraming(c, g, withDoor);
    if (withDoor) greenhouseDoor(b, { xOutside, nx: g.nx, dl, doorTop, z0: 55, z1: c.H - 48, cladding: { name: 'Multiwall sheet door', wording: 'polycarbonate sheet 16 mm', t: SHEET, colour: '#d9ecf2', seeThrough: 0.35 } });
    facadeSheathing(c, g, withDoor, xOutside);
  }
}
