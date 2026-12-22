// Klap-picknicktafel: twee banken tegenover elkaar; de rugleuning van elke bank klapt om tot de helft
// van het tafelblad (en terug).
//  - zijframe per kant: voorpoot, draaipost en achterpoot 45x95 (verticaal), zitregel 45x95 aan de binnenkant
//  - rug/blad: planken op klampen; aan beide kanten een klaparm 45x95 die met een slotbout om de draaipost
//    draait. Het draaipunt is zo gekozen dat één rotatie (105°) het blad van de tafelstand (horizontaal,
//    tot het midden) naar de bankstand brengt (rug 15° naar achter, achter de zitting)
//  - aanslagklossen op voor- en achterpoot: de arm rust er in beide standen op
import { parseSize } from '../core/catalogue.js';
import { axes, cornerBlock } from '../blocks/basis.js';
import { rad } from '../core/geo.js';
import { WOOD_OUTSIDE, finishParameter, fixMatParameter, speciesParameter } from '../blocks/parameters.js';


export default {
  id: 'foldingPicnicTable', name: 'Convertible picnic table (2 benches ↔ table)', sv: 'Fällbart picknickbord / bänk', category: 'Garden & patio', outside: true,
  description: 'Two garden benches with backrest; fold the backs over and you have a picnic table. The top pivots on a carriage bolt in a pivot post and rests on a stop block in both positions.',
  parameters: [
    { id: 'length', label: 'Length', group: 'Dimensions', type: 'number', unit: 'mm', min: 1000, max: 1800, step: 50, defaultValue: 1400 },
    { id: 'stand', label: 'Position', group: 'Dimensions', type: 'choice', defaultValue: 'table', options: [{ value: 'table', label: 'picnic table' }, { value: 'bench', label: '2 benches' }] },
    speciesParameter(WOOD_OUTSIDE),
    fixMatParameter('stainless_a2'),
    finishParameter('woodOil'),
  ],
  groups: (p) => WOOD_OUTSIDE[p.material].groups,
  build(p, b) {
    const X = p.length / 2, board = p.material === 'treated' ? '34x145' : '45x145', { t: tz, w: wz } = parseSize(board), sp = 8;
    const Hs = 440, zT = 720, beta = rad(15);
    const Ds = 3 * wz + 2 * sp;                          // zitdiepte (3 planken)
    const Bp = 3 * wz + 2 * sp;                          // breedte half blad (3 planken)
    const Ty0 = -90;                                     // tafelstand: blad van y = Ty0 tot Ty0 + Bp (vanaf de voorkant zitting)
    const middle = Ty0 + Bp;                             // hart tafel (de twee halve bladen raken elkaar hier)
    // draaipunt: de rotatie die (Ty0, zT) met richting +y afbeeldt op (yb, zb) met richting 'omhoog, 15° naar achter'
    const th = Math.PI / 2 + beta, c = Math.cos(th), s = Math.sin(th);
    const T0 = [Ty0, zT], B0 = [-Ds - 40, Hs + 70];
    const RT = [c * T0[0] - s * T0[1], s * T0[0] + c * T0[1]], rhs = [B0[0] - RT[0], B0[1] - RT[1]];
    const a11 = 1 - c, a12 = s, a21 = -s, a22 = 1 - c, det = a11 * a22 - a12 * a21;
    const P = [(rhs[0] * a22 - a12 * rhs[1]) / det, (a11 * rhs[1] - a21 * rhs[0]) / det];
    const rot = (q, corner) => { const cc = Math.cos(corner), ss = Math.sin(corner), d = [q[0] - P[0], q[1] - P[1]]; return [P[0] + cc * d[0] - ss * d[1], P[1] + ss * d[0] + cc * d[1]]; };
    const cornerNow = p.stand === 'bench' ? th : 0;
    const zr1 = Hs - tz, zr0 = zr1 - 95;

    for (const [side, nameB] of /** @type {[number, string][]} */ ([[1, 'A'], [-1, 'B']])) {
      if (side < 0 && p.stand === 'bench') b.newOnesUnit();   // twee losse banken
      // bank B is bank A 180° gedraaid om het hart van de tafel
      const W = (x, y, z) => (side > 0 ? [x, y, z] : [-x, 2 * middle - y, z]);
      const box = (a, c2) => ({ min: W(...a).map((v, i) => Math.min(v, W(...c2)[i])), max: W(...a).map((v, i) => Math.max(v, W(...c2)[i])) });
      const block = (name, size, a, c2, extra = {}) => b.block({ name, section: size, ...box(a, c2), ...extra });
      const dirW = (d) => (side > 0 ? d : [-d[0], -d[1], d[2]]);
      // armlijn en aanslaghoogtes (in de lokale y/z van de bank)
      const Kp = [Ty0 + 110, zT - tz - 35];              // midden arm–klamp in tafelstand
      const armAs = (h) => { const k = rot(Kp, h); const L = Math.hypot(k[0] - P[0], k[1] - P[1]); return { u: [(k[0] - P[0]) / L, (k[1] - P[1]) / L], L }; };
      const undersideArm = (h, y) => { const { u } = armAs(h); const t = (y - P[0]) / u[0]; return P[1] + t * u[1] - 47.5 / Math.abs(u[0]); };
      const yV = -50, yA = -Ds + 50, yD = P[0];
      const hV = Math.min(undersideArm(0, yV - 22.5), undersideArm(0, yV + 22.5)) - 1, hA = Math.min(undersideArm(th, yA - 22.5), undersideArm(th, yA + 22.5)) - 1;

      for (const sx of [1, -1]) {
        b.begin(`Side frame bench ${nameB}`, 'front leg, pivot post, rear leg and seat rail with carriage bolts; stop blocks');
        const xp = sx > 0 ? X - 45 : -X, xr = sx > 0 ? X - 90 : -X + 45, xo = sx > 0 ? X : -X - 45;   // poten | zitregel | arm (buiten)
        block('Front leg', '45x95', [xp, yV - 47.5, 0], [xp + 45, yV + 47.5, hV - 30], { remark: '30 mm below the top of the stop block' });
        block('Rear leg', '45x95', [xp, yA - 47.5, 0], [xp + 45, yA + 47.5, hA - 30]);
        block('Pivot post', '45x95', [xp, yD - 47.5, 0], [xp + 45, yD + 47.5, P[1] + 70], { remark: 'hole Ø11 for the pivot bolt' });
        block('Seat rail', '45x95', [xr, -Ds, zr0], [xr + 45, 0, zr1]);
        for (const y of [yV, yD, yA]) b.bolt({ pos: W(sx > 0 ? X : -X, y, (zr0 + zr1) / 2), dir: dirW([-sx, 0, 0]), clamp: 90, d: 10, label: 'leg–seat rail' });
        // aanslagklossen aan de buitenkant van voor- en achterpoot (in het vlak van de arm)
        for (const [name, y, h] of /** @type {[string, number, number][]} */ ([['Table position stop', yV, hV], ['Bench position stop', yA, hA]])) {
          block(name, '45x95', [xo, y - 22.5, h - 160], [xo + 45, y + 22.5, h], { rip: 45, ripCuts: 1, remark: 'chamfer the top parallel to the arm' });
          for (const dz of [-120, -40]) b.screw({ pos: W(sx > 0 ? X + 45 : -X - 45, y, h + dz), dir: dirW([-sx, 0, 0]), through: 45, receive: 45, insertion: 35, type: 'structuralScrew5', label: 'stop block–leg (+ glue)' });
          b.glue(1);
        }
        b.end();
      }
      // langsregels tussen de zijframes (voor en achter), met hoekklossen
      for (const y of [yV, yA]) {
        block('Long rail', '45x95', [-(X - 90), y - 22.5, zr0], [X - 90, y + 22.5, zr1]);
        for (const sx of [1, -1]) {
          const xi = sx * (X - 90), e = y === yV ? -1 : 1;
          const A = axes(b, side > 0 ? {} : { u: [-1, 0, 0], v: [0, -1, 0], o: [0, 2 * middle, 0] });
          cornerBlock(A, { from: [xi - sx * 45, y + e * 22.5, zr0], to: [xi, y + e * 67.5, zr1 - 30], targets: [{ dir: [sx, 0, 0], thickness: 45, label: 'block–seat rail' }, { dir: [0, -e, 0], thickness: 45, label: 'block–long rail' }] });
        }
      }
      // zitplanken, van onderaf door de zitregels
      for (let i = 0; i < 3; i++) {
        const y0 = -Ds + i * (wz + sp);
        block('Seat board', board, [-(X - 45), y0, zr1], [X - 45, y0 + wz, Hs], { visible: 'upper', remark: 'round the edges' });
        for (const sx of [1, -1]) for (const f of [0.28, 0.72]) b.screw({ pos: W(sx * (X - 67.5), y0 + f * wz, zr0), dir: [0, 0, 1], through: 95, receive: tz, insertion: 22, type: 'structuralScrew5', label: 'seat rail–seat board (from below)' });
      }

      // ---- blad / rugleuning (draaiend deel) ----
      b.begin(`Top / backrest bench ${nameB}`, 'boards on ledges, folding arms with 2 carriage bolts to the ledges; turns about the pivot bolt');
      const h = cornerNow;
      const Q = (y, z) => rot([y, z], h);                // lokaal (tafelstand) → huidige stand
      const part = (name, size, x0, x1, poly2, as2, length, extra = {}) => {
        const poly = poly2.map(([y, z]) => W(x0, ...Q(y, z)));
        const asW = (() => { const a2 = Q(as2[0] + P[0], as2[1] + P[1]); const o2 = Q(P[0], P[1]); return dirW([0, a2[0] - o2[0], a2[1] - o2[1]]); })();
        return b.part({ name, section: size, poly, n: dirW([1, 0, 0]).map((v) => v * (x1 > x0 ? 1 : -1)), as: asW, length, ...extra });
      };
      // planken: in de tafelstand horizontaal, lang langs x – als deel met poly in het yz-vlak per plank kan niet
      // (lengte langs x): daarom als blok in tafelstand en in bankstand als deel met de juiste oriëntatie
      for (let i = 0; i < 3; i++) {
        const y0 = Ty0 + i * (wz + sp);
        const P4 = [[y0, zT - tz], [y0 + wz, zT - tz], [y0 + wz, zT], [y0, zT]].map(([y, z]) => Q(y, z));
        const nW = (() => { const a2 = Q(y0, zT), o2 = Q(y0, zT - tz); const L = Math.hypot(a2[0] - o2[0], a2[1] - o2[1]); return dirW([0, (a2[0] - o2[0]) / L, (a2[1] - o2[1]) / L]); })();
        const lower = [W(-X, ...P4[0]), W(X, ...P4[0]), W(X, ...P4[1]), W(-X, ...P4[1])];
        b.part({ name: 'Top board', visible: 'upper', section: board, poly: lower, n: nW, as: dirW([1, 0, 0]), length: 2 * X, remark: 'round the edges; in bench position the backrest' });
        for (const xk of [X - 22.5, -(X - 22.5), ...(X >= 600 ? [0] : [])]) for (const f of [0.28, 0.72]) {
          const q = Q(y0 + f * wz, zT - tz - 70), r2 = Q(y0 + f * wz, zT - tz);
          b.screw({ pos: W(xk, ...q), dir: dirW([0, (r2[0] - q[0]) / 70, (r2[1] - q[1]) / 70]), through: 70, receive: tz, insertion: 22, type: 'structuralScrew5', label: 'ledge–top board (from below)' });
        }
      }
      for (const xk of [X - 45, -X, ...(X >= 600 ? [-22.5] : [])]) {
        part('Top ledge', '45x70', xk, xk + 45, [[Ty0 + 20, zT - tz - 70], [Ty0 + Bp - 20, zT - tz - 70], [Ty0 + Bp - 20, zT - tz], [Ty0 + 20, zT - tz]], [1, 0], Bp - 40, { visible: 'upper' });
      }
      // klaparmen aan de buitenkant, van draaipunt tot de klamp
      const { u, L } = armAs(0);
      const nrm = [-u[1], u[0]];
      for (const sx of [1, -1]) {
        const xo = sx > 0 ? X : -X - 45;
        const A2 = (t, q) => [P[0] + u[0] * t + nrm[0] * q, P[1] + u[1] * t + nrm[1] * q];
        // afgeronde koppen (halve cirkel R 47,5 om het draaipunt en om het laatste boutgat): geen scherpe hoeken
        const R = 47.5, cB = L + 12.5, arch = (tc, a0) => Array.from({ length: 9 }, (_, i) => { const a = a0 + (i * Math.PI) / 8; return A2(tc + R * Math.cos(a), R * Math.sin(a)); });
        part('Folding arm', '45x95', xo, xo + 45, [...arch(cB, -Math.PI / 2), ...arch(0, Math.PI / 2)], u, L + 12.5 + 2 * R, { remark: 'both ends round (R 47.5, jigsaw + sanding); holes Ø11: pivot point in the centre of one end, 2 for the ledge' });
        b.bolt({ pos: W(sx > 0 ? X + 45 : -X - 45, P[0], P[1]), dir: dirW([-sx, 0, 0]), clamp: 90, d: 10, label: 'pivot bolt (lock nut, 2 washers)' });
        for (const t of [L - 35, L + 15]) { const q = Q(...A2(t, 0)); b.bolt({ pos: W(sx > 0 ? X + 45 : -X - 45, ...q), dir: dirW([-sx, 0, 0]), clamp: 90, d: 10, label: 'folding arm–ledge' }); }
      }
      b.end();
    }

    // ---- sterkte & stabiliteit ----
    b.bending({ name: 'Top board (table, 50 kg in the middle)', L: X >= 600 ? X - 22.5 : 2 * X - 45, t: tz, w: wz, n: 1, P: 500 });
    b.bending({ name: 'Seat board (person 100 kg)', L: 2 * X - 90, t: tz, w: wz, n: 2, P: 1000 });
    b.bending({ name: 'Folding arm (leaning on the table edge)', L: 250, t: 95, w: 45, n: 1, P: 800, kind: 'cantilever' });
    b.message('info', 'Folding over: lift the top at the table edge until the arm rests on the stop behind the seat (bench position), or back forward onto the stop on the front leg (table position). Do not trap fingers between arm and leg.');
    b.size('side', [0, -Ds, 0], [0, 2 * middle + Ds, 0], 'h', 'lower', 0);
    b.size('side', [0, -Ds, 0], [0, -Ds, Hs], 'v', 'left', 0);
    b.size('front', [-X - 45, 0, 0], [X + 45, 0, 0], 'h', 'lower', 0);
    b.infoLine('Position', p.stand === 'bench' ? '2 benches with backrest (15°)' : `picnic table: top ${Math.round(2 * Bp)} × ${2 * X} mm at ${zT} mm`);
    b.infoLine('Pivot point', `${Math.round(-P[0])} mm behind the front of the seat, ${Math.round(P[1])} mm high; rotation angle 105°`);
    b.step('Cut all parts (cut-list). Folding arms: 2 holes for the ledge and the pivot hole exactly as in the drawing (use the first as a template).');
    b.step('For each bench make two side frames (front leg, pivot post, rear leg, seat rail; carriage bolts) and join them with the long rails and corner blocks. Screw the seat boards on from below.');
    b.step('Leaf: screw boards from below onto the ledges. Arm with 2 carriage bolts to the outer ledges.');
    b.step('Hang the top on the pivot post with the pivot bolt (lock nut, washers on both sides of the arm). Screw the stop blocks so that the arm is horizontal in the table position and leans back 15° in the bench position.');
  },
};
