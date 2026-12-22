// Carport: walls (storage and closed sides), framing with braces, Swedish weatherboarding and its door(s).
import { norm } from '../../core/geo.js';
import { axes } from '../../blocks/basis.js';
import { knee } from '../../blocks/brace.js';
import { stileFrameDoor } from '../../blocks/door.js';
import { P, RAIL, WEATHERBOARD, RAB_W, RAB_THICK, RAB_WEDGE } from './sizes.js';

/** Which walls there are (storage + closed sides), with their axes; messages about open/closed. */
export function wallLayout(c) {
  const { p, b, L, D, shed, wing: W, frontX, backX, wingX, wingYSide } = c;
  const walls = [];   // {name, A, u0, u1, door?}
  const strokeLinePanels = (xs) => { const s = [...xs].sort((a2, c2) => a2 - c2); return s.slice(0, -1).map((x, k) => [x + P, s[k + 1]]); };
  const YFront = axes(b, { o: [0, 0, 0], u: [1, 0, 0], v: [0, 1, 0] });
  const YBack = axes(b, { o: [0, D, 0], u: [1, 0, 0], v: [0, -1, 0] });
  const ALeft = axes(b, { o: [0, 0, 0], u: [0, 1, 0], v: [1, 0, 0] });
  const ARight = axes(b, { o: [L, 0, 0], u: [0, 1, 0], v: [-1, 0, 0] });
  if (shed) {
    const inS = ([u0, u1]) => u0 >= shed.x0 - 1 && u1 <= shed.x1 + 1;
    const front = strokeLinePanels(frontX).filter(inS);
    const widest = front.reduce((a2, c2) => (c2[1] - c2[0] > a2[1] - a2[0] ? c2 : a2), front[0]);
    front.forEach((pn, k) => walls.push({ name: `Front wall storage${front.length > 1 ? ` ${k + 1}` : ''}`, A: YFront, u0: pn[0], u1: pn[1], door: pn === widest }));
    strokeLinePanels(backX).filter(inS).forEach((pn, k, arr) => walls.push({ name: `Rear wall storage${arr.length > 1 ? ` ${k + 1}` : ''}`, A: YBack, u0: pn[0], u1: pn[1] }));
    walls.push({ name: 'Storage side wall', A: shed.side === 'left' ? ALeft : ARight, u0: P, u1: D - P });
    const Atus = shed.side === 'left' ? axes(b, { o: [shed.xp + P, 0, 0], u: [0, 1, 0], v: [-1, 0, 0] }) : axes(b, { o: [shed.xp, 0, 0], u: [0, 1, 0], v: [1, 0, 0] });
    walls.push({ name: 'Partition', A: Atus, u0: P, u1: D - P });
  }
  // open or closed per side (outside the storage); panels between two posts
  const outsideS = ([u0, u1]) => !shed || u1 <= shed.x0 + 1 || u0 >= shed.x1 - 1;
  const notWing = ([u0, u1]) => !W || u1 <= W.xa + 1 || u0 >= W.xb - 1;   // front line inside the wing = inside of the L
  const setWall = (name, A, panels) => panels.forEach((pn, k, arr) => walls.push({ name: `${name}${arr.length > 1 ? ` ${k + 1}` : ''}`, A, u0: pn[0], u1: pn[1] }));
  if (p.wallFront === 'closed') setWall('Front wall', YFront, strokeLinePanels(frontX).filter(outsideS).filter(notWing));
  if (p.wallRear === 'closed') setWall('Back panel', YBack, strokeLinePanels(backX).filter(outsideS));
  if (p.wallLeft === 'closed' && shed?.side !== 'left') setWall('Left side wall', ALeft, [[P, D - P]]);
  if (p.wallRight === 'closed' && shed?.side !== 'right') setWall('Right side wall', ARight, [[P, D - P]]);
  const Avv = W ? axes(b, { o: [0, -W.L2, 0], u: [1, 0, 0], v: [0, 1, 0] }) : null;
  const Avl = W ? axes(b, { o: [W.xa, 0, 0], u: [0, 1, 0], v: [1, 0, 0] }) : null;
  const Avr = W ? axes(b, { o: [W.xb, 0, 0], u: [0, 1, 0], v: [-1, 0, 0] }) : null;
  if (W) {
    if (p.wallWingFront === 'closed') setWall('Front wall L part', Avv, strokeLinePanels(wingX));
    if (p.wallWingLeft === 'closed') setWall('L-part left side wall', Avl, strokeLinePanels(wingYSide(W.xa)));
    if (p.wallWingRight === 'closed') setWall('L-part right side wall', Avr, strokeLinePanels(wingYSide(W.xb - P)));
  }
  {
    const sides = W ? [p.wallRear, p.wallLeft, p.wallRight, p.wallWingFront, p.wallWingLeft, p.wallWingRight, ...(W.xa > 1 && W.xb < L - 1 ? [p.wallFront] : [])] : [p.wallFront, p.wallRear, p.wallLeft, p.wallRight];
    if (sides.every((k) => k === 'closed')) b.message('warning', 'All walls of the open part are closed: there is no opening to drive or walk in (only the storage door). Leave at least one side open.');
  }
  if (!W && [p.wallWingFront, p.wallWingLeft, p.wallWingRight].includes('closed')) b.message('info', 'Wing walls only apply with an L-shape.');
  Object.assign(c, { double: p.cladding === 'double', walls, YFront, YBack, ALeft, ARight, Avv, Avl, Avr });
}

/**
 * Rows of weatherboarding from bottom to top (working width 175); the top board may show up to 195, a strip that is too
 * narrow is spread over the top two rows.
 */
function weatherboardRows(hP) {
  const z = [];
  let a = 0;
  while (hP - a > RAB_W + 0.5) { z.push([a, a + RAB_W]); a += RAB_W; }
  const rest = hP - a;
  if (rest < 60 && z.length && RAB_W + rest <= 195) z[z.length - 1][1] = hP;
  else if (rest < 60 && z.length) { const m = (z[z.length - 1][0] + hP) / 2; z[z.length - 1][1] = m; z.push([m, hP]); }
  else z.push([a, hP]);
  return z;
}
/** Thickness of the weatherboarding (from the stud) at height z. */
const weatherboardT = (rowZ, z) => { const r = rowZ.find(([a, c]) => z >= a - 0.1 && z <= c + 0.1) ?? rowZ[0]; return 37 - RAB_THICK + (RAB_WEDGE * (z - r[0])) / Math.max(RAB_W, r[1] - r[0]); };

/** Tapered Swedish weatherboarding: thick (25) at the bottom, thin at the top. */
function weatherboardBoard(b, A, name, u0, u1, z0, z1, inside) {
  const h = z1 - z0, tB = inside ? 112 : 37, side = inside ? 1 : -1;
  const wedge = (RAB_WEDGE * h) / Math.max(RAB_W, h);
  const sch = A.d(0, -side * wedge, 0);
  const d = b.part({
    name, section: WEATHERBOARD, poly: [A.p(u0, tB, z0), A.p(u1, tB, z0), A.p(u1, tB, z1), A.p(u0, tB, z1)], n: A.d(0, side, 0), as: norm(A.d(u1 > u0 ? 1 : -1, 0, 0)), length: Math.abs(u1 - u0),
    rip: h < RAB_W - 1 ? Math.ceil(h + 20) : undefined, ripCuts: h < RAB_W - 1 ? 1 : 0, translate: [[0, 0, 0], [0, 0, 0], sch, sch], works: true,
    remark: 'Swedish weatherboarding 25/11 × 195, working width 175; rebate over the board below',
  });
  return d;
}
/**
 * One screw per stud in the thick bottom edge, ± 25 mm above the visible lower edge (above the rebate, so only through this
 * board): the board has to be able to move; two screws side by side would split it.
 */
function weatherboardScrews(b, A, u0, u1, z0, inside, stiles) {
  const dz = 25, zc = z0 + dz, thick = RAB_THICK - (RAB_WEDGE * dz) / RAB_W, tS = inside ? 112 + thick : 37 - thick;
  for (const s of stiles) {
    const lo = Math.max(u0, s), hi = Math.min(u1, s + 45);
    if (hi - lo < 30) continue;
    b.screw({ pos: A.p((lo + hi) / 2, tS, zc), dir: A.d(0, inside ? -1 : 1, 0), through: thick, receive: 75, insertion: 30, type: 'deckScrew', label: 'weatherboarding–stile (1 per stile, thick edge)' });
  }
}
function cornerBrace(b, A, name, uc, zc, du, dz, r) {
  const h45 = 75 * Math.SQRT2;
  knee(b, { name, size: RAIL, corner: A.p(uc, 37, zc), post: A.d(0, 0, dz), beam: A.d(du, 0, 0), r, n: A.d(0, 1, 0), remark: 'both ends 45°: flat against stile and rail' });
  b.screw({ pair: true, pos: A.p(uc - du * 45, 59.5, zc + dz * (r - h45 + 30)), dir: A.d(du, 0, 0), through: 45, receive: 75, insertion: 40, type: 'structuralScrew5', label: 'stile–brace' });
  b.screw({ pair: true, pos: A.p(uc + du * (r - h45 + 30), 59.5, zc - dz * 45), dir: A.d(0, 0, dz), through: 45, receive: 75, insertion: 40, type: 'structuralScrew5', label: 'rail–brace' });
}

/** Doorway in the widest front wall of the storage: number of leaves and width limited. */
function doorOpening(c, w) {
  const { p, b, hP } = c;
  const { u0, u1 } = w;
  const Wc = u1 - u0;
  let nTop = p.door === 'double' ? 2 : 1, db = p.doorWidth;
  const free = Wc - 2 * 45 - 2 * 100;
  if (nTop === 2 && 2 * 600 + 9 > free) { nTop = 1; b.adjusted(`Double door does not fit in the front wall (${Math.round(Wc)} mm between the posts): single door.`); }
  if (nTop * db + (nTop + 1) * 3 > free) { const fresh = Math.floor((free - (nTop + 1) * 3) / nTop / 10) * 10; b.adjusted(`Door leaf ${db} mm does not fit: ${fresh} mm wide instead.`); db = fresh; }
  if (db < 600) { b.adjusted('No door: the front wall of the storage is too narrow.'); return null; }
  const Wo = nTop * db + (nTop === 2 ? 5 : 4), mid = (u0 + u1) / 2;
  const nRows = Math.min(12, Math.floor((hP - 90) / RAB_W));
  const opening = { dl: Math.round(mid - Wo / 2), dr: Math.round(mid + Wo / 2), zO: nRows * RAB_W, nTop, db };
  if (opening.zO < 1900) b.message('warning', `Doorway is only ${opening.zO} mm high: choose a larger clear height.`);
  return opening;
}

/**
 * Framing of one wall (assembly): bottom/top rail, studs, lintel with cripple studs, corner braces. Returns the stud
 * positions (rounded, sorted) for the screws of the weatherboarding.
 */
function framing(c, w, opening) {
  const { b, hP } = c;
  const { A, u0, u1 } = w;
  b.begin(w.name, `framing ${RAIL.replace('x', ' × ')} between the posts, braces in the corners${opening ? ', doorway with lintel' : ''}`);
  c.wallNames.push(w.name);
  // studs
  const fixedS = opening ? [u0, opening.dl - 45, opening.dr, u1 - 45] : [u0, u1 - 45];
  const stiles = [];
  for (let k = 0; k + 1 < fixedS.length; k++) {
    const a = fixedS[k], c2 = fixedS[k + 1];
    stiles.push(a);
    if (opening && a === opening.dl - 45) continue;      // no studs in the doorway
    const n = Math.ceil((c2 - a) / 600 - 1e-9);
    for (let j = 1; j < n; j++) stiles.push(a + (j * (c2 - a)) / n);
  }
  stiles.push(u1 - 45);
  // bottom rail (interrupted at the door) and top rail
  const lower = opening ? [[u0, opening.dl - 45], [opening.dr + 45, u1]] : [[u0, u1]];
  for (const [a, c2] of lower) if (c2 - a > 50) A.block('Bottom rail', RAIL, [a, 37, 0], [c2, 112, 45], { remark: 'on a concrete strip footing / kerb edging, not on the ground' });
  A.block('Top rail', RAIL, [u0, 37, hP - 45], [u1, 112, hP]);
  for (const s of stiles) {
    const doorStile = opening && (Math.abs(s - (opening.dl - 45)) < 0.5 || Math.abs(s - opening.dr) < 0.5);
    const z0 = doorStile ? 0 : 45;
    A.block(doorStile ? 'Door stile (outer frame)' : 'Stile', RAIL, [s, 37, z0], [s + 45, 112, hP - 45]);
    if (!doorStile) b.screw({ pair: true, pos: A.p(s + 22.5, 74.5, 0), dir: A.d(0, 0, 1), through: 45, receive: 2000, insertion: 60, type: 'structuralScrew6', label: 'bottom rail–stile' });
    b.screw({ pair: true, pos: A.p(s + 22.5, 74.5, hP), dir: A.d(0, 0, -1), through: 45, receive: 2000, insertion: 60, type: 'structuralScrew6', label: 'top rail–stile' });
    // studs against a post: screw into the post
    for (const [edge, d] of [[u0, -1], [u1 - 45, 1]]) if (Math.abs(s - edge) < 0.5) for (const z of [300, hP / 2, hP - 300]) for (const dz of [0, 40]) b.screw({ pos: A.p(d < 0 ? s + 45 : s, 52, z + dz), dir: A.d(d, 0, 0), through: 45, receive: P, insertion: 70, type: 'structuralScrew6', label: 'stile–upright' });
    if (doorStile) for (const [a, c2] of lower) { const e = Math.abs(c2 - s) < 0.5 ? c2 : Math.abs(a - (s + 45)) < 0.5 ? a : null; if (e !== null) b.screw({ pair: true, pos: A.p(e === c2 ? s + 45 : s, 74.5, 22.5), dir: A.d(e === c2 ? -1 : 1, 0, 0), through: 45, receive: 300, insertion: 60, type: 'structuralScrew6', label: 'door stile–bottom rail' }); }
  }
  if (opening) {
    const { dl, dr, zO } = opening;
    A.block('Lintel', RAIL, [dl, 37, zO], [dr, 112, zO + 45]);
    for (const [s, d] of [[dl - 45, 1], [dr + 45, -1]]) b.screw({ pair: true, pos: A.p(s, 74.5, zO + 22.5), dir: A.d(d, 0, 0), through: 45, receive: dr - dl, insertion: 60, type: 'structuralScrew6', label: 'door stile–lintel' });
    const hk = hP - 45 - (zO + 45), nk = hk >= 100 ? Math.ceil((dr - dl) / 600) - 1 : 0;
    for (let j = 1; j <= nk; j++) {
      const s = dl + (j * (dr - dl)) / (nk + 1) - 22.5;
      A.block('Cripple stud', RAIL, [s, 37, zO + 45], [s + 45, 112, hP - 45]);
      b.screw({ pair: true, pos: A.p(s + 22.5, 74.5, zO), dir: A.d(0, 0, 1), through: 45, receive: hk, insertion: 60, type: 'structuralScrew6', label: 'lintel–cripple stud' });
      b.screw({ pair: true, pos: A.p(s + 22.5, 74.5, hP), dir: A.d(0, 0, -1), through: 45, receive: hk, insertion: 60, type: 'structuralScrew6', label: 'top rail–cripple stud' });
      stiles.push(s);
    }
  }
  // braces in the first and last bay (bottom and top)
  const ss = [...new Set(stiles.map((s) => Math.round(s * 10) / 10))].sort((a2, c2) => a2 - c2);
  const bay1 = ss[1] - (ss[0] + 45), bayN = ss[ss.length - 1] - (ss[ss.length - 2] + 45);
  const same = ss.length === 2;
  const r1 = Math.min(450, (same ? bay1 / 2 : bay1) - 10), rN = Math.min(450, (same ? bayN / 2 : bayN) - 10);
  const doorBay = (a) => opening && Math.abs(a - (opening.dl - 45)) < 0.5;
  if (r1 >= 250 && !doorBay(ss[0])) for (const [zc, dz] of [[45, 1], [hP - 45, -1]]) cornerBrace(b, A, 'Wall brace', ss[0] + 45, zc, 1, dz, r1);
  if (rN >= 250 && !(opening && Math.abs(ss[ss.length - 2] - (opening.dl - 45)) < 0.5)) for (const [zc, dz] of [[45, 1], [hP - 45, -1]]) cornerBrace(b, A, 'Wall brace', ss[ss.length - 1], zc, -1, dz, rN);
  b.end();
  return ss;
}

/** Weatherboarded door(s) in the opening: door frame with cladding in line with the wall, lift-off hinges, handle, latch. */
function doorPages(c, A, opening, rowZ) {
  const { b } = c;
  const { dl, zO, nTop, db } = opening;
  const z0 = 15, z1 = zO - 3;
  for (let k = 0; k < nTop; k++) {
    // gap: 1 mm on the hinge side (T-hinge outside), 3 mm on the lock side and between the leaves
    const ua = k === 0 ? dl + 1 : dl + 1 + db + 3, ub = ua + db;
    const hingeLeft = k === 0, lock = !(nTop === 2 && k === 0);
    b.begin(`Door ${db} × ${Math.round(z1 - z0)}`, 'boarded door: frame 45 × 75 with Z-braces, Swedish weatherboarding outside in line with the wall');
    const { rails } = stileFrameDoor(A, { u0: ua, u1: ub, z0, z1, v: 37, size: RAIL, hingeLeft });
    for (const [r0, r1] of rowZ) {
      const ra = Math.max(r0, z0), rb = Math.min(r1, z1);
      if (rb - ra < 20) continue;
      weatherboardBoard(b, A, 'Door weatherboarding', ua, ub, ra, rb, false);
      weatherboardScrews(b, A, ua, ub, ra, false, [ua, ua + 15, ub - 75, ub - 60].filter((_, j2) => j2 % 2 === 0));
    }
    // hinges on every door rail, handle and latch on the lock side
    const xe = hingeLeft ? ua : ub, sg = hingeLeft ? 1 : -1;
    // lift-off hinges on the edge: leaf on the edge of door stile + cladding, counter leaf on the door stud of the wall – both flat
    // timber; hinge axis on the outside, so the door opens outwards freely
    for (const [a, c2] of rails) b.hardware({ id: 'exteriorHinge', pos: A.p(xe, 37, (a + c2) / 2), n: A.d(-sg, 0, 0), as: A.d(0, 0, 1), hingeAxis: [0, 0, 1], pin: A.p(xe, 12, (a + c2) / 2), size: [100, 50, 3], label: 'lift-off hinge (door hinge)', explanation: 'on the edge of the door, at the height of the door rails; striking leaf on the wall door stile' });
    b.hardware({ id: 'pullHandle', pos: A.p(hingeLeft ? ub - 70 : ua + 70, weatherboardT(rowZ, 1000), 1000), n: A.d(0, -1, 0), as: A.d(0, 0, 1), size: [150, 25, 4], label: 'door handle' });
    if (lock) b.hardware({ id: 'overfallshake', pos: A.p(hingeLeft ? ub : ua, weatherboardT(rowZ, 1150), 1150), n: A.d(0, -1, 0), as: A.d(1, 0, 0), size: [180, 40, 4], label: 'hasp', explanation: 'with padlock' });
    else for (const z of [z0 + 120, z1 - 120]) b.hardware({ id: 'towerBolt', pos: A.p(ub - 40, 82, z), n: A.d(0, 1, 0), as: A.d(0, 0, 1), size: [100, 30, 3], label: 'sliding bolt', explanation: 'fix the inactive door at top and bottom' });
    b.end();
  }
  return `${nTop} × ${db} × ${Math.round(z1 - z0)} mm (opening ${opening.dr - opening.dl} × ${zO} mm)`;
}

/** Every wall: framing, weatherboarding outside (and inside when clad on both sides), and the door(s) in the storage front. */
export function buildWalls(c) {
  const { hP, double, walls } = c;
  const rowZ = weatherboardRows(hP);
  c.doorInfo = null;
  c.wallNames = [];
  for (const w of walls) {
    const { A, u0, u1 } = w;
    const opening = w.door ? doorOpening(c, w) : null;
    const ss = framing(c, w, opening);
    // weatherboarding outside (and inside when clad on both sides)
    for (const inside of double ? [false, true] : [false]) {
      for (const [z0, z1] of rowZ) {
        const parts = opening && z0 < opening.zO - 1 ? [[u0, opening.dl], [opening.dr, u1]] : [[u0, u1]];
        for (const [a, c2] of parts) {
          weatherboardBoard(c.b, A, inside ? 'Inside weatherboarding' : 'Weatherboarding', a, c2, z0, z1, inside);
          weatherboardScrews(c.b, A, a, c2, z0, inside, ss.filter((s) => !(opening && s > opening.dl - 1 && s < opening.dr - 1 && z0 < opening.zO)));
        }
      }
    }
    if (opening) c.doorInfo = doorPages(c, A, opening, rowZ);
    w.opening = opening;
  }
}
