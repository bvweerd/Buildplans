import { norm } from '../../core/geo.js';
import { BX, MAT, ZC } from './structure.js';
import { FILM_B, PC_L, RG, nl } from './helpers.js';

const OUT = 140;                                          // the roll tube projects this far for the motor

// Roll-up side: clamping rail between the arches (± 1 m high), film on a roll tube. Per bay a piece 45 × 70 between the arches, outside
// flush with the outside of the arch: the roof film stays in one plane over arch and rail (no raised rail that lifts the film and makes
// it flap). Each end with 2 screws at an angle from the inside through the rail into the block of the arch (the rail is on a segment
// with a block).
export function sideWall(b, p, k) {
  const { L, V, hk, cleatL, nB, role, sR, t, xs } = k;
  const outsideFacet = (s) => {
    const { p: o, nOut, tan } = V.outsideFacet(s, 0);
    const Q = (x, u, w = 0) => [x, o[1] + tan[1] * u + nOut[1] * w, o[2] + tan[2] * u + nOut[2] * w];
    return { nOut, tan, Q };
  };
  const roleRows = role ? [sR, V.nS - 1 - sR] : [];
  let hRole = 0;
  for (const s of roleRows) {
    const { nOut, Q } = outsideFacet(s);
    hRole = Math.min(Q(0, -35)[2], Q(0, 35)[2]) - ZC;
    // screw entry in the side face of the arch at ± 1/2 of the block (radial; with a thick glued lath in the lath itself), screws at ± 15
    // along the arch
    const dIn = t + 5 <= 40 ? Math.max(t + 5, Math.min(t + hk - 5, 33)) : Math.min(t - 8, 33), du = Math.min(15, cleatL[s] / 2 - 12), ax = 25;
    for (let i = 0; i < nB; i++) {
      const a = xs[i] + BX, c = xs[i + 1];
      b.part({ name: 'Side wall clamping rail', section: RG, poly: [Q(a, -35, -45), Q(c, -35, -45), Q(c, 35, -45), Q(a, 35, -45)], n: nOut, as: [1, 0, 0], length: c - a, remark: 'between the arches, outside flush with the outside of the arch; roof film and top edge of the roll film in the clamping profile' });
      for (const [xv, d] of [[a, -1], [c, 1]]) for (const u of [-du, du]) {
        const p0 = Q(xv - d * ax, u, -45), q = [d * ax, 0, 0].map((v, k) => v + nOut[k] * (45 - dIn)), l = Math.hypot(...q);
        b.screw({ pos: p0, dir: q.map((v) => v / l), through: l, receive: 45, insertion: 30, type: 'structuralScrew5', label: 'clamping rail–arch (angled)' });
      }
    }
    b.cladding({ name: 'Clamp profile side wall', poly: [Q(0, -15, 0.5), Q(L, -15, 0.5), Q(L, 15, 0.5), Q(0, 15, 0.5)], n: nOut, as: [1, 0, 0], t: 8, colour: '#b9bdc1', kg: 0 });
  }
  return { outsideFacet, hRole, roleRows };
}

// roll tubes, cranks and eye screws: with the clamping rails, before the film
export function rollTubes(b, p, k) {
  const { B, L, V, cs, nB, outsideFacet, role, sR, spacing } = k, motor = role && p.rollingUp === 'motor', MOT = { out: OUT };
  if (!role || p.cladding !== 'film') return;
  for (const side of [-1, 1]) {
    // roll tube on the sill (closed position), crank at the rear end, eye screws for the cord (zigzag)
    const ys = side < 0 ? 28 : B - 28, yb = side < 0 ? 0 : B, { tan, Q } = outsideFacet(side < 0 ? sR : V.nS - 1 - sR);
    const xEnd = motor ? L + MOT.out : L;
    b.hardware({ id: 'rollTube', count: 0, pos: [xEnd / 2, ys, 145], n: [0, 0, 1], as: [1, 0, 0], size: [xEnd, 32, 32], colour: '#c9ccd0', label: 'roller tube Ø 32', explanation: `lower edge of the roll film taped around it; closes tight on the sill plate${motor ? `; projects ${MOT.out} mm beyond the rear gable for the motor` : ''}` });
    if (!motor) b.hardware({ id: 'rollCrank', pos: [L - 25, ys, 145], n: [0, 0, 1], as: [0, 1, 0], size: [40, 40, 6], label: 'roll-up crank', explanation: 'on the end of the roller tube, hook up high and low with the hook on the end arch' });
    for (const xc of cs) {
      b.hardware({ id: 'eyeScrew', pos: [xc, yb, 100], n: [0, side, 0], as: [0, 0, 1], size: [20, 20, 3], label: 'cord eye screw (sill)' });
      if (xc < cs[nB]) b.hardware({ id: 'eyeScrew', pos: Q(xc + spacing / 2, -35, -22.5), n: tan.map((v) => -v), as: [1, 0, 0], size: [20, 20, 3], label: 'cord eye screw (clamping rail)' });
    }
  }
}

// roof cladding: film or multiwall sheet over the arches
export function roofCladding(b, p, k) {
  const { L, R, V, jaw, role, roleRows, sR, ym } = k;
  for (let s = 0; s < V.nS; s++) {
    if (roleRows.includes(s)) continue;                 // the clamping rail is there
    const [A0, C0] = V.edge(0, s, -0.5), [AL, CL] = V.edge(L, s, -0.5);
    b.cladding({ name: role && (s < sR || s > V.nS - 1 - sR) ? 'Greenhouse film side wall (roll-up)' : `${jaw.name} roof`, poly: [A0, AL, CL, C0], n: V.outsideFacet(s, 0).nOut, as: [1, 0, 0], t: jaw.t, colour: jaw.colour, seeThrough: jaw.seeThrough, kg: 0 });
  }
  const archM = V.length(0);                             // arc length of the outside (without the feet)
  // area of an end wall (outside of the arch, with the feet) and ± 0.6 m extra edge
  let facadeOpp = 2 * R * ZC;
  for (let i = 0; i < 200; i++) facadeOpp += (V.zOutside(ym - R + ((i + 0.5) * 2 * R) / 200) - ZC) * ((2 * R) / 200);
  return { archM, facadeOpp };
}

// roll-up motor (option): 24 V motor on the end of the roll tube, outside the rear end wall; it climbs along on a telescopic arm that turns
// around a post 95 × 95 on its own footing (within the curve of the side wall, clear of the door); control box with thermostat inside
// on the door post of the rear end wall
export function rollMotor(b, p, k) {
  const { B, L, R, V, jaw, archM, outsideFacet, cs, doorTop, doorH, dl, dr, facadeOpp, got, hRole, spacing, nB, seamStuds, sheet, role, sR } = k;
  const motor = role && p.rollingUp === 'motor';
  const MOT = { out: OUT, x: L + 80, off: Math.min(1000, dl - 140 - 250), hP: 700 };
  const motorSideWall = (side, ys) => {
    const yb = side < 0 ? 0 : B, yP = yb - side * MOT.off, xP = MOT.x, PW = 95;
    b.begin('Roller motor', 'roller motor on the end of the roller tube, climbing arm on the motor post on a post base');
    b.newUnit();                                  // the post stands free of the tunnel on its own footing
    b.block({ name: 'Motor post', section: '95x95', ...(b.cat.searchSection('95x95', MAT[p.material].groups) ? {} : { groups: ['pressureTreated'] }), min: [xP - PW / 2, yP - PW / 2, 0], max: [xP + PW / 2, yP + PW / 2, MOT.hP], chamfer: { direction: [0, 0, 1], size: 10 }, remark: 'on a post base on its own concrete footing, outside the rear gable; pivot point of the climbing arm at the top' });
    b.hardware({ id: 'postShoe96', pos: [xP, yP, 0], n: [0, 0, -1], as: [1, 0, 0], size: [100, 100, 5], label: 'motor post base', explanation: 'on the concrete footing (anchor rod cast in)' });
    b.hole({ pos: [xP - PW / 2, yP, 60], dir: [1, 0, 0], d: 11, L: PW, label: 'hole Ø11 carriage bolt M10 through post base and post (at the post base)' });
    // motor (closed position: roll tube on the sill), climbing arm from the motor to the pivot on the inside of the post
    const pm = [L + MOT.out - 50, ys, 145], pivot = [xP, yP + side * (PW / 2), MOT.hP - 60];
    b.hardware({ id: 'tubeMotor', pos: [pm[0], ys, 145 - 60], n: [0, 0, 1], as: [1, 0, 0], size: [90, 120, 120], colour: '#3a3d40', label: 'roller motor 24 V', explanation: 'on the end of the roller tube, outside the rear gable along the side wall; limit switches: closed = roller tube on the sill, open = just below the clamping rail' });
    const d = [0, pivot[1] - pm[1], pivot[2] - pm[2]], lA = Math.hypot(...d), ua = d.map((v) => v / lA);
    b.hardware({ id: 'climbingArm', count: 0, pos: pm.map((v, i) => v + d[i] / 2), n: [1, 0, 0], as: ua, size: [lA, 30, 8], colour: '#9aa0a6', label: 'climbing arm (telescopic)', explanation: `turns about the motor post; ${Math.round(lA)} mm in the closed position` });
    b.hole({ pos: [xP - PW / 2, pivot[1] - side * 40, pivot[2]], dir: [1, 0, 0], d: 11, L: PW, label: 'hole Ø11 climbing arm pivot (carriage bolt M10, at the motor)' });
    b.end();
  };
  if (motor) {
    // control box on the inside of the outer door post (rear end wall), at 1400
    const xK = L - BX;
    b.hardware({ id: 'motorControl', pos: [xK, dl - 105, 1400], n: [-1, 0, 0], as: [0, 0, 1], size: [200, 70, 90], colour: '#e6e6e6', label: 'roller motor control box', explanation: '230 V → 24 V, thermostat with sensor (at 1.5 m in the shade), manual/auto switch' });
    const cable = 2 * (1400 + Math.max(dl, B - dr) + MOT.out + 2000);
    b.article('motorCable', Math.ceil(cable / 1000), 'from the control box along the sole plate to the two motors, + 2 m reserve per motor');
  }

  let m2;
  if (p.cladding === 'film') {
    // film over the sill and into the clamping profile on the outside of the sill; lower edge buried
    for (const side of [-1, 1]) if (!role) {
      const yb = side < 0 ? 0 : B;
      b.cladding({ name: 'Greenhouse film over the sill plate', poly: [[0, side < 0 ? 0 : B - 45, 145.5], [L, side < 0 ? 0 : B - 45, 145.5], [L, side < 0 ? 45 : B, 145.5], [0, side < 0 ? 45 : B, 145.5]], n: [0, 0, 1], as: [1, 0, 0], t: 1, colour: jaw.colour, seeThrough: jaw.seeThrough, kg: 0 });
      b.cladding({ name: 'Greenhouse film along the sill plate', poly: [[0, yb, 0], [L, yb, 0], [L, yb, 146], [0, yb, 146]], n: [0, side, 0], as: [1, 0, 0], t: 1, colour: jaw.colour, seeThrough: jaw.seeThrough, kg: 0 });
      b.cladding({ name: 'Clamp profile sill plate', poly: [[0, yb + side, 60], [L, yb + side, 60], [L, yb + side, 90], [0, yb + side, 90]], n: [0, side, 0], as: [1, 0, 0], t: 8, colour: '#b9bdc1', kg: 0 });
    }
    if (motor) for (const side of [-1, 1]) motorSideWall(side, side < 0 ? 28 : B - 28);
    const roleArch = role ? hRole + 300 : 0;                  // roll film: from the sill into the clamping profile + 300 to roll up
    const facadeM2 = (2 * (facadeOpp + 0.6 * 2 * R)) / 1e6;
    // roof film in one piece of a width on sale, ± 0.5 m extra all round (in the ground, around the end arches)
    const roofW = role ? archM - 2 * roleArch + 2 * 150 : archM + 2 * (145 + 150 + 45), roofB = roofW + 1000;
    const roleB = FILM_B.find((w) => w >= roofB) ?? Math.ceil(roofB / 1000) * 1000;
    const roofL = Math.ceil((L + 1000) / 500) * 500;
    const restM2 = role ? (2 * (roleArch + 150) * (L + 200)) / 1e6 : 0;      // roll film: two strips
    m2 = (roleB * roofL) / 1e6 + restM2 + facadeM2;
    // clamping profile only along the sill (or on the clamping rails): the end wall film is under clamping laths
    const prof = (2 * L) / 1000;
    b.article('greenhouseFilm', Math.ceil(m2), `roof in one piece ${nl(roleB / 1000, 1)} × ${nl(roofL / 1000, 1)} m (roll width; ± 0.5 m extra all round to dig in and to fold around the end arches)${restM2 > 0 ? `, roll film side walls ${nl(restM2, 1)} m²` : ''}, end walls ${nl(facadeM2, 1)} m²`);
    b.article('clampProfile', Math.ceil(prof), `${role ? 'on the clamping rails' : 'on the outside of the sill plate'}; screwed every 300 mm (the gable film is under clamping battens)`);
    b.article('wiggleWire', Math.ceil(prof * (role ? 2 : 1)), role ? 'two per clamping profile (roof and roll film)' : 'one per clamp profile');
    if (role) {
      b.article('rollTube', Math.ceil((2 * L) / 1000), 'two side walls, plug-in tubes to length');
      const chord = 2 * nB * Math.hypot(spacing, hRole) * 1.2;
      b.article('rollCord', Math.ceil(chord / 50000), `± ${Math.round(chord / 1000)} m: zigzag between the eye screws on sill and clamping rail, over the roll film`);
    }
    b.article('hotspottape', Math.ceil(((nB + 1) * archM) / 25000), 'on the outside of each arch under the film');
  } else {
    // roof: sheets PB wide, channels along the arch; every sheet over k bays, seam (H-profile) on the centre of an arch
    const PB = sheet.b, k = sheet.k, seams = [];
    for (let i = k; i < nB; i += k) seams.push(cs[i]);
    const limits = [cs[0], ...seams, cs[nB]], widths = limits.slice(1).map((c, i) => c - limits[i]);
    // from sill to sill (gothic: from sill to ridge, two sheets per bay with a ridge profile; a sheet does not bend around the kink in the
    // ridge); longer than 7 m: two lengths (as short as possible together, seam close to the crown) with a horizontal seam
    const nH = got ? 2 : 1, Lb = archM / nH + ZC * (2 / nH), sheetL = (l) => PC_L.find((x) => x >= l) ?? PC_L[PC_L.length - 1];
    const pieces = Lb <= PC_L[PC_L.length - 1] ? [sheetL(Lb)]
      : PC_L.flatMap((a) => PC_L.filter((c) => c >= a && a + c >= Lb).map((c) => [a, c])).sort((x, y) => x[0] + x[1] - y[0] - y[1] || x[1] - x[0] - (y[1] - y[0]))[0];
    const sawn = widths.filter((w) => w < PB + 10 - 30).length;
    const lText = `${got ? '2 × ' : ''}${pieces.length > 1 ? `(${PB} × ${pieces[0]} + ${PB} × ${pieces[1]})` : `${PB} × ${pieces[0]}`}`;
    // end walls: vertical strips PB wide, up to below the arch; a sheet above the door, the strips next to it from a second sheet (together
    // ≤ PB) or each from its own sheet
    const sideB = R - (PB + 10) / 2, nStrip = seamStuds.length ? (2 * sideB + 10 <= PB ? 2 : 3) : Math.ceil((2 * R) / PB), facadeL = sheetL(V.top), nFacade = 2 * nStrip;
    const roofM2 = (nH * widths.length * PB * pieces.reduce((x, y) => x + y, 0)) / 1e6, facadeM2 = (nFacade * PB * facadeL) / 1e6;
    m2 = roofM2 + facadeM2;
    const prof = (nH * seams.length * Lb + (pieces.length > 1 ? nH * widths.length * PB : 0) + 2 * (archM + 2 * ZC) + 2 * L + 2 * (2 * doorH + doorTop) + 2 * 2 * R + 2 * seamStuds.length * V.top) / 1000;
    b.article('multiwall10', Math.ceil(m2), `roof ${widths.length} × ${lText} (${k} bays per sheet${sawn ? `, ${sawn} sawn in width` : ''}${pieces.length > 1 ? ', horizontal seam on a purlin' : ''}), end walls ${nFacade} sheets ${PB} × ${facadeL} (per end one above the door, the strips beside it ${nStrip === 2 ? 'from one sheet' : 'each from one sheet'}; seams on a facade stud); channels along the arch, vertical in the end wall`);
    b.article('pcProfile', Math.ceil(prof), `H-profile on the ${seams.length} sheet seams (on an arch)${pieces.length > 1 ? ' and the horizontal seam' : ''} and in the end wall, U-profile + anti-dust tape at the edges`);
    if (got) b.article('pcProfile', Math.ceil(L / 1000), 'ridge profile (hinged ridge profile or two U-profiles under a cover strip) over the ridge, screwed to the ridge purlin');
    b.article('sheetScrew', Math.ceil((m2 * 6) / 100), '± 6 screws per m², pre-drill hole 2 mm larger (set out)');
    b.infoLine('Polycarbonate sheet', `${sheet.b} wide over ${k} bays of ${Math.round(spacing)} mm; seams with an H-profile on ${seams.length} arches, screwed through the sheet on the other arches`);
    if (Lb > 7000) b.message('info', `Multiwall sheet: the arch is ${nl(Lb / 1000, 1)} m long (from sill plate to ${got ? 'ridge' : 'sill'}); longer than 7 m: two sheets with a horizontal seam (H-profile) on a purlin.`);
  }
  return { MOT, m2, motor };
}

// wind bracing: crossed in the end bays, between the purlins, on the inside
export function bracing(b, p, k) {
  const { V, got, h, nB, rows, xs, ym } = k;
  let stripM = 0, nStrip = 0;
  const strip = (pa, pc, label) => {
    const d = [pc[0] - pa[0], pc[1] - pa[1], pc[2] - pa[2]], Ls = Math.hypot(...d), m = pa.map((v, i) => (v + pc[i]) / 2);
    const nn = norm([0, ym - m[1], ZC - m[2]]);
    b.hardware({ id: 'bracing', count: 0, pos: m, n: nn, as: norm(d), size: [Ls, 40, 2], label, explanation: 'on the inside of the arches, pulled taut, ± 10 ring-shank nails per end' });
    stripM += Ls / 1000; nStrip++;
  };
  // limits as segment position (0 … nS): feet, purlins and (gothic) the ridge cleats
  const limitCorner = [0.12 / V.dphi, ...rows.map((s) => s + 0.5), ...(got ? [V.ridgeS - 1, V.ridgeS + 1] : []), V.nS - 0.12 / V.dphi].sort((a2, c2) => a2 - c2);
  const margin = (40 + 10) / V.chord(0, h);
  for (const [xa] of [[xs[0] + 1, xs[1] + BX - 1], [xs[nB - 1] + 1, xs[nB] + BX - 1]]) {
    for (let k = 0; k + 1 < limitCorner.length; k++) {
      const a = limitCorner[k] + (k ? margin : 0), c = limitCorner[k + 1] - (k + 1 < limitCorner.length - 1 ? margin : 0);
      if (c - a < 0.15 / V.dphi || (a < V.nS / 2 && c > V.nS / 2)) continue;   // not over the crown or the ridge
      // from the inner edge of one arch to the edge of the next (clear of the end wall framing)
      const xa2 = xa < xs[1] ? xs[0] + BX - 3 : xs[nB - 1] + BX - 3, xb2 = xa < xs[1] ? xs[1] + 3 : xs[nB] + 3;
      strip(V.atInside(xa2, a), V.atInside(xb2, c), 'wind bracing strip');
      strip(V.atInside(xa2, c), V.atInside(xb2, a), 'wind bracing strip');
    }
  }
  b.article('bracing', Math.ceil(stripM / 10), `${nStrip} straps, ${nl(stripM, 1)} m: crosswise in the end bays between sill plate, purlins and crown`);
  b.article('anchorNail', Math.ceil((nStrip * 2 * 10 + 50) / 250), '± 10 ring-shank nails per strip end');
}
