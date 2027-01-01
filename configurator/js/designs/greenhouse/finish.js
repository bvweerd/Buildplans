// Greenhouse: structural check (strength, thrust, wind, uplift), wind bracing, sizes, info and steps.
import { footings } from '../../blocks/footings.js';
import { norm, volume } from '../../core/geo.js';
import { CP, footing, footingSide } from '../../core/loads.js';
import { SHEET, sheetAllowed } from './sizes.js';
import { template } from '../../language.js';

const kN = (v) => v.toFixed(1);

/** Strength (rafter, top rail, studs), thrust on the tie and ground anchors against uplift. */
export function structure(c) {
  const { p, b, g, L, B, H, S, SD, ca, sD, gD, qp, Lsp, Ztop, spacing, xs, tieEvery, m2, ovR, facades, dl, dr } = c;
  // 1. rafter under snow (square to the rafter), span = length of the rafter
  const qSp = ((sD * ca + gD) * ca * spacing) / 1000;
  b.bending({ name: `Rafter ${S.replace('x', ' × ')} every ${Math.round(spacing)} mm (snow ${sD.toFixed(2)} kN/m² on the roof)`, L: Lsp, t: SD, w: 45, n: 1, P: 0.625 * qSp * Lsp, g, grade: 'C24', duration: 'medium', serviceClass: 2, consequence: 'high' });
  // 2. thrust: per truss H = q·B²/(8·f); trusses without a tie push the top rail (flat) sideways
  const qH = ((sD + gD / ca) * spacing) / 1000, fH = Ztop - H;
  const Hsp = (qH * B * B) / (8 * fH);                   // N per truss
  b.bending({ name: `Top plate flat (spreading force ${kN(Hsp / 1000)} kN from a rafter between two cross ties)`, L: tieEvery * spacing, t: SD, w: 45, n: 1, P: g * Hsp, g, grade: 'C24', duration: 'medium', serviceClass: 2, consequence: 'high' });
  const boltKap = 2 * 3.0;                               // kN: 2 bolts M10 in single shear, 45 mm timber (indicative)
  if ((g * Hsp * tieEvery) / 1000 > boltKap) b.message('error', `Cross tie: thrust ${kN((g * Hsp * tieEvery) / 1000)} kN per end, 2 bolts M10 hold ± ${boltKap} kN. Put a cross tie on every truss.`);
  // 3. wall studs under wind, gable studs under wind
  b.bending({ name: `Stud long wall ${S.replace('x', ' × ')} for wind (qp ${qp.toFixed(2)} kN/m²)`, L: H - 90, t: SD, w: 45, n: 1, P: 0.625 * ((g * qp * CP.wall * spacing) / 1000) * (H - 90), g, grade: 'C24', serviceClass: 2, consequence: 'high' });
  b.bending({ name: `Facade stud ${S.replace('x', ' × ')} for wind`, L: H - 90, t: SD, w: 45, n: 1, P: 0.625 * ((g * qp * CP.wall * 500) / 1000) * (H - 90), g, grade: 'C24', serviceClass: 2, consequence: 'high' });
  // 4. foundation: footings under every stud of the long walls (the flat bottom rail spans nothing) and under the gable studs every
  // ≤ 1200 mm (always the door studs), or a continuous concrete strip. The footing stands 50 mm further in, so the anchor on
  // the inside of stud + bottom rail lies on it too.
  const band = p.foundation === 'band', atF = band ? 'band' : 'footing';
  const spots = [], anchors = [];
  for (const side of [-1, 1]) for (const x of xs) {
    const yv = side < 0 ? SD : B - SD;
    spots.push([x + 22.5, side < 0 ? SD / 2 + 50 : B - SD / 2 - 50]);
    anchors.push({ pos: [x + 22.5, yv, 45], n: [0, -side, 0], what: 'stud and bottom rail of the long wall' });
  }
  for (const gv of facades) {
    const xi = gv.nx < 0 ? gv.x0 + SD : gv.x0, xp = gv.x0 + SD / 2 - gv.nx * 50;
    const door = (y) => [dl - 45, dr].some((yd) => Math.abs(y - 22.5 - yd) < 0.5);
    const candidate = gv.studs.map((y) => y + 22.5);
    let last = SD / 2;
    candidate.forEach((y, q) => {
      const next = q + 1 < candidate.length ? candidate[q + 1] : B - SD / 2;
      if (!door(y) && next - last <= 1200) return;
      spots.push([xp, y]); last = y;
      anchors.push({ pos: [xi, y, 45], n: [-gv.nx, 0, 0], what: door(y) ? 'door stud and bottom rail of the end wall' : 'facade stud and bottom rail of the end wall' });
    });
  }
  for (const a of anchors) b.hardware({ id: 'footingAnchor40', pos: a.pos, n: a.n, as: [0, 0, 1], size: [90, 40, 2.5], label: `anchor on ${atF}`, explanation: `angle anchor on the inside of ${a.what}: 4 anchor screws 5 × 35 in the wood, 1 concrete screw 10 × 80 in the ${atF}` });
  const BH = 400, bW = 300;
  let bandM3 = 0, bandL = 0;
  const bay = (name, x0, x1, y0, y1, t) => {
    b.cladding({ name, poly: [[x0, y0, 0], [x1, y0, 0], [x1, y1, 0], [x0, y1, 0]], n: [0, 0, -1], as: [1, 0, 0], t, colour: '#a7a9ab', kg: 0 });
    if (band) { bandM3 += ((x1 - x0) * (y1 - y0) * t) / 1e9; bandL += Math.max(x1 - x0, y1 - y0); }
  };
  if (band) {
    for (const side of [-1, 1]) bay('Concrete kerb long wall', -25, L + 25, side < 0 ? -25 : B - bW + 25, side < 0 ? bW - 25 : B + 25, BH);
    for (const x0 of [-25, L + 25 - bW]) bay('Concrete kerb end wall', x0, x0 + bW, bW - 25, B - bW + 25, BH);
  }
  // 5. uplift: suction on the roof against its own weight (and the strip) → anchors
  let G = 0;
  for (const d of b.parts) G += (volume(d) * 1e-9 * b.cat.density(d.group) * 9.81) / 1000;   // kN (density from the catalogue)
  G += (m2 * 2.7 * 9.81) / 1000 + bandM3 * 24;
  const Aplan = ((L + 2 * SHEET) * (B + 2 * ovR)) / 1e6;
  const Up = Math.max(0, g * qp * CP.roof * Aplan - 0.9 * G);   // kN net upwards (cp,net 0.9)
  const Up1 = (Up * (spacing / 1000) * ((B / 2 + ovR) / 1000)) / Aplan;   // kN per stud of the long walls: these carry the rafters, the gables hardly any
  const anchorKap = 2.0;                                  // kN per corner anchor (indicative, 1 concrete screw + 4 anchor screws)
  if (Up1 > anchorKap) b.message('warning', template(band ? 'Uplift: {up} kN net upward, {one} kN on each anchor of the long walls: use reinforced angle anchors and a heavier kerb.' : 'Uplift: {up} kN net upward, {one} kN on each anchor of the long walls: use reinforced angle anchors and larger footings (≥ 0.1 m³).', { up: kN(Up), one: kN(Up1) }));
  // the footings of the long walls hold it down in the wind: a cast foot under the form tube, with the soil on it as ballast
  const nWall = band ? 0 : 2 * xs.length, N1 = ((sD + 0.15) * spacing * B) / 2e6, pull = Math.max(0.1, Up1), foot = footing({ N: N1, U: pull });
  if (!band) for (const [px, py] of spots) {
    const r = 100, poly = Array.from({ length: 8 }, (_, q) => [px + r * Math.cos((q + 0.5) * Math.PI / 4), py + r * Math.sin((q + 0.5) * Math.PI / 4), 0]);
    b.cladding({ name: 'Concrete footing (top, rest in the ground)', poly, n: [0, 0, -1], as: [1, 0, 0], t: 100, colour: '#a7a9ab', kg: 0 });
  }
  if (!band) {
    footings(b, nWall, { N: N1, U: pull });
    footings(b, spots.length - nWall, { N: 1 });
  } else {
    b.article('concrete', Math.ceil(bandM3 * 1.05 * 4) / 4, `concrete strip footing ${bW} × ${BH} all round: ${bandM3.toFixed(2)} m³ + 5 %`);
    b.article('reinforcement10', Math.ceil((4 * (bandL + 0.5 * (bandL / 6000) * 1000)) / 6000), '4 bars Ø10 (2 bottom, 2 top) all round, overlap 500 mm, bent round at the corners');
    b.article('formwork', Math.ceil((2 * (2 * (L + 50) + 2 * (B + 50))) / 1000), 'on both sides of the strip for the top ± 100 mm (above the ground); the trench itself is the formwork');
    b.article('crushedRock', Math.ceil((((2 * (L + 50) * (bW + 100) + 2 * B * (bW + 100)) * 100) / 1e9) * 1.9 * 10) / 10, '100 mm crushed stone 0–16 compacted under the strip footing');
  }
  b.article('concreteScrew', anchors.length, 'one per angle anchor in the foundation (pre-drill hole Ø8)');
  const perWall = anchors.length / 2, nAnchor = anchors.length, nFooting = band ? 0 : spots.length;
  Object.assign(c, { Hsp, G, Aplan, anchorKap, perWall, nAnchor, nFooting, foot, N1, band, bandM3, Up });
}

/**
 * Wind bracing: perforated steel strap, crossed on the inside of the end gables (next to the door) and on the trusses of the end
 * bays of the roof (under the sheet, so made before the cladding).
 */
export function windBracing(c) {
  const { b, g, L, B, H, SD, ca, qp, Ztop, yr, xs, nV, facades, doorIn, dl, dr, P, nD } = c;
  // stability across: wind on the long wall → roof plane → end gables (wind bracing)
  const Alang = (L * (H + (Ztop - H) / 2)) / 1e6;
  const FCross = (g * qp * CP.wall * Alang) / 2;          // kN per end gable
  const stripKap = 8.0;                                  // kN tension per strap (40 × 2 mm, ± 10 anchor nails per end; indicative)
  let stripM = 0, nStrip = 0, facadeKap = Infinity;
  const strip = (pa, pc, nrm, label) => {
    const d = [pc[0] - pa[0], pc[1] - pa[1], pc[2] - pa[2]], Ls = Math.hypot(...d);
    b.hardware({ id: 'bracing', count: 0, pos: pa.map((v, i) => (v + pc[i]) / 2), n: nrm, as: norm(d), size: [Ls, 40, 2], label, explanation: 'nailed over studs and rails with ring-shank nails' });
    stripM += Ls / 1000; nStrip++;
  };
  b.begin('Wind bracing', 'perforated steel strips crosswise, nailed on before the windows and the cladding');
  const zones = (withDoor) => (withDoor ? [[SD + 45, dl - 45], [dr + 45, B - SD - 45]] : [[SD + 45, B - SD - 45]]);
  for (const [k, g] of facades.entries()) {
    const zs = zones(doorIn(k)).filter(([y0, y1]) => y1 - y0 >= 300);
    let kap = 0;
    for (const [y0, y1] of zs) {
      const screenDoor = (y1 - y0) / Math.hypot(y1 - y0, H - 90);
      const nPer = Math.min(3, Math.max(1, Math.ceil(FCross / (zs.length * stripKap * screenDoor) - 1e-9)));
      const xb = g.nx < 0 ? SD : L - SD, nrm = [-g.nx, 0, 0];
      for (let q = 0; q < nPer; q++) {
        strip([xb, y0 + 20, 60 + q * 70], [xb, y1 - 20, H - 60 - (nPer - 1 - q) * 70], nrm, 'gable wind bracing strip');
        strip([xb, y1 - 20, 60 + q * 70], [xb, y0 + 20, H - 60 - (nPer - 1 - q) * 70], nrm, 'gable wind bracing strip');
      }
      kap += nPer * screenDoor * stripKap;
    }
    facadeKap = Math.min(facadeKap, kap);
  }
  if (facadeKap < FCross) b.message('warning', `Transverse stability: the end wall must take ${kN(FCross)} kN, the bracing straps hold ± ${kN(facadeKap)} kN. Put a plywood bracing sheet (12 mm, nailed along all edges) in the bays beside the door.`);
  for (const right of [false, true]) for (const k of [0, nV - 1]) {
    const xa2 = xs[k] + 22.5, xb2 = xs[k + 1] + 22.5;
    strip(P(right, xa2, 80, 0), P(right, xb2, yr / ca - 80, 0), nD(right), 'roof wind bracing strip');
    strip(P(right, xb2, 80, 0), P(right, xa2, yr / ca - 80, 0), nD(right), 'roof wind bracing strip');
  }
  b.end();
  b.article('bracing', Math.ceil(stripM / 10), `${nStrip} straps, ${kN(stripM)} m: crosswise in the end walls and in the end bays of both roof faces`);
  b.article('anchorNail', Math.ceil((nStrip * 2 * 10 + 50) / 250), '± 10 ring-shank nails per strip end');
  Object.assign(c, { FCross, facadeKap });
}

/** Info about loads and stability. */
export function loadInfo(c) {
  const { p, b, N, g, mu, sD, qp, loadSheet, spacing, nV, tieEvery, FGable, braceKap, baysNeeded, Hsp, FCross, facadeKap, G, Aplan, anchorKap, nAnchor, nFooting, foot, N1, band, bandM3, Up } = c;
  const nl2 = (v) => v.toFixed(2);
  b.infoLine('Load', `${N.name}: snow sk ${nl2(+p.snow * N.s)} kN/m²${N.s < 1 ? ` (${String(p.snow)} × ${nl2(N.s)})` : ''} × μ ${nl2(mu)} = ${nl2(sD)} kN/m² on the roof (snow stays); wind qp ${nl2(qp)} kN/m²${N.kfi < 1 ? `; γ × KFI ${String(N.kfi)}` : ''}`);
  b.infoLine('Polycarbonate sheet', `${Math.round(spacing - 45)} mm clear between the rafters: carries ± ${sheetAllowed(spacing - 45).toFixed(2)} kN/m², required ${loadSheet.toFixed(2)} kN/m²`);
  b.infoLine('Spreading force', `${kN(Hsp / 1000)} kN per rafter; cross tie every ${tieEvery} rafters with 2 × 2 bolts M10`);
  b.infoLine('Longitudinal stability', `wind on the end gable ${kN(FGable)} kN → ${Math.min(baysNeeded, nV)} bay(s) with wind braces per long wall (± ${kN(2 * braceKap * Math.min(baysNeeded, nV))} kN per wall)`);
  b.infoLine('Transverse stability', `wind on the long wall ${kN(2 * FCross)} kN → ${kN(FCross)} kN per end gable via wind bracing strips (± ${kN(facadeKap)} kN) and the roof bracing`);
  if (!band) b.infoLine('Footings', `under the long-wall studs a cast foot of ${foot.side} × ${foot.side} × 100 mm: with the soil on it at least ${foot.kg} kg against uplift; the load of the roof asks for ${footingSide(N1)} × ${footingSide(N1)} mm (bearing capacity of the ground 100 kN/m²)`);
  b.infoLine('Anchoring', `${band ? `concrete strip footing ${300} × ${400} all round (${nl2(bandM3)} m³)` : `${nFooting} concrete footings ø200`}, ${nAnchor} angle anchors 90 × 90 × 40; self-weight ± ${kN(G)} kN, upward wind ${kN(g * qp * CP.roof * Aplan)} kN (net ${kN(Up)} kN, ± ${anchorKap} kN per anchor)`);
  // strength as % of what the standard asks (weakest part; 100 % = exactly enough)
  const weakPart = (b.strength ?? []).map((r) => ({ r, pct: Math.min(r.fmd / r.sigma, r.max / r.deflection) * 100 })).sort((a2, c2) => a2.pct - c2.pct)[0];
  if (weakPart) b.infoLine('Strength', `${weakPart.pct > 300 ? 'ample (> 300 %)' : `${Math.floor(weakPart.pct)} %`} of what the standard asks (100 % = exactly enough); weakest: ${weakPart.r.name.split(' (')[0].toLowerCase()}`);
  b.message('info', `The calculation is simplified (${N.kfi < 1 ? 'EN 13031-1' : 'Eurocode'}-like, indicative) – have a structural engineer check it for a building permit (bygglov) or in case of doubt. Snow zone: map of Boverket (BFS 2024:6). The greenhouse carries the full snow load: sweeping is not needed, but a roof without snow lets in more light in winter.`);
  if (N.kfi < 1) b.message('info', `Design basis ${N.name}: the greenhouse is calculated for a design life of 15 years (less snow and wind than a building). Class A: the deflection stays limited, so that the multiwall sheet stays in its profiles. If the municipality asks for a building permit, it usually calculates with the Eurocode.`);
}

/** Finish, sizes, info, messages and steps. */
export function sizesAndInfo(c) {
  const { p, b, k, L, B, H, S, Ztop, spacing, xs, cs, tieEvery, Lv, nWindows, m2, foot } = c;
  for (const d of b.parts) d.applyFinishFactor = 1;
  b.size('front', [0, 0, 0], [0, B, 0], 'h', 'lower', 0);
  b.size('front', [0, 0, 0], [0, 0, H], 'v', 'left', 0);
  b.size('front', [0, B, 0], [0, B, Ztop], 'v', 'right', 0);
  b.size('side', [0, 0, 0], [L, 0, 0], 'h', 'lower', 0);
  for (let k = 1; k < xs.length; k++) b.size('upper', [cs[k - 1], -150, 0], [cs[k], -150, 0], 'h', 'lower', 0);
  b.text('front', [0, B * 0.25, (H + Ztop) / 2 + 150], `${p.roofPitch}°`);
  const floor = (L * B) / 1e6, windowM2 = (nWindows * (Lv * (spacing - 4))) / 1e6;
  b.infoLine('Outside dimension', `${Math.round(L)} × ${Math.round(B)} mm, ridge ${Math.round(Ztop + SHEET)} mm, wall ${H} mm`);
  b.infoLine('Rafters', `${xs.length} × every ${Math.round(spacing)} mm (end bays ${Math.round(xs[1] - xs[0])}; ${k === 1 ? 'a whole' : 'a half'} multiwall sheet of 1050 per bay), ${S.replace('x', ' × ')}, collar beams and ${xs.filter((_, i) => i > 0 && i < xs.length - 1 && i % tieEvery === 0).length} cross ties`);
  b.infoLine('Cladding', `polycarbonate sheet 16 mm, ± ${m2.toFixed(1)} m²`);
  b.infoLine('Opening windows', nWindows ? `${nWindows} × ${Math.round(spacing - 4)} × ${Lv} mm (${windowM2.toFixed(1)} m² = ${Math.round((windowM2 / floor) * 100)} % of the floor), ${p.opener === 'automatic' ? 'automatic openers' : 'casement stays'}` : 'none');
  if (nWindows && windowM2 / floor < 0.1) b.message('info', `Ventilation: the opening windows together are ${Math.round((windowM2 / floor) * 100)} % of the floor area. For a cool greenhouse in summer ± 15–20 % is common (windows + doors open).`);
  b.message('info', 'Greenhouse in an open spot, ridge preferably east-west. Foundation level and square (diagonals equal); a damp-proof strip (bitumen or EPDM) between concrete and sole plate.');
  b.message('info', 'Polycarbonate sheet: UV side facing out, channels in the direction of fall (vertical); seal the top with anti-dust tape, the bottom with perforated tape. Pre-drill holes 2 mm larger.');

  b.step(p.foundation === 'band' ? 'Dig a trench all round to below frost depth, 100 mm compacted crushed stone, reinforcement 4 × Ø10, formwork for the top 100 mm and pour the strip footing level and square (diagonals equal).' : `Dig the holes to below frost depth, 50 mm inwards: ${foot.side} × ${foot.side} under every long-wall stud, ø200 under the gable and door studs. Under the long walls pour a foot 100 mm thick over the whole bottom, set the form tube ø200 in the wet concrete and fill it in the same go; then tamp the soil back in layers on the foot: this weight holds the greenhouse down in a storm. Set the other form tubes and fill them. Tops level, set out square (diagonals equal).`);
  b.step('Make the long walls flat on the ground: sole and top plate, studs on every rafter, wind braces in the end bays. Stand them up on the foundation (damp-proof strip underneath) and fix every stud with an angle anchor 90 × 90 × 40 on the inside: 4 anchor screws into stud and sole plate, one concrete screw 10 × 80 into the concrete.');
  b.step('Make the end gables: sole and top plate, gable studs, door studs, and on the top plate the short gable studs and the centre stud under the ridge. Set them between the long walls, screw the corner studs to the end studs and anchor the door studs and the gable studs above a footing with an angle anchor.');
  b.step('Temporarily set the ridge beam on two props. For each rafter position place the two rafters (birdsmouth on the top plate, skew-screwed into top plate and ridge – timber framing, no angle brackets) and bolt the collar ties to them.');
  b.step('Bolt the cross ties onto the top plates next to the rafters. Set the eaves rails between the rafters on the top plates.');
  b.step('Nail the wind bracing strips crosswise on the inside of the end gables and on the rafters of the end bays (pulled taut, ± 10 ring-shank nails per end).');
  if (nWindows) b.step('Awning windows: put the trimmer rails between the trusses, the fixed head rail above them, and make the window frame 45 × 45 with multiwall sheet. Hang the window with two window hinges on the head rail and fit the ' + (p.opener === 'automatic' ? 'automatic opener.' : 'casement stay.'));
  b.step('Clad the walls, gables and roof with polycarbonate sheet 16 mm (U-profile and anti-dust tape on the edges). On every joint above a rafter or stud lay a spacer batten between the sheet edges and screw a clamping batten on with an EPDM strip underneath. Ridge profile over it.');
  b.step(`Make the door${p.doors === 'both' ? 's' : ''}: frame 45 × 70 with Z-braces, multiwall sheet on it; hang it with three lift-off hinges and fit the handle and hasp.`);
}
