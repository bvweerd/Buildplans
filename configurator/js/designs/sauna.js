// Saunabank (bastulave): bovenbank en optionele onderbank/opstap op spanten van
// regelwerk, zitlatten van harsvrij espen (asp) met spleet, schroeven van onderaf.
// Muur op y = 0, de bank steekt uit naar −y.
import { distributeBoards } from '../blocks/distribute.js';
import { finishParameter, number } from '../blocks/parameters.js';


export const saunaBench = { // #86
  id: 'saunaBench', name: 'Sauna bench (upper bench + step)', sv: 'Bastulave', category: 'Bathroom & sauna', outside: false,
  description: 'Sauna benches on two levels against the wall: frames of studwork, seat slats of aspen (resin-free, does not get hot) with gaps, screws from below. Optionally a backrest of slats.',
  parameters: [
    number('length', 'Length', 800, 2700, 1800, { hint: 'longest sauna slat 3 m' }),
    number('heightUpper', 'Upper bench height', 850, 1150, 1000, { hint: 'high = warmer; ± 1 m below the ceiling' }),
    number('depthUpper', 'Upper bench depth', 450, 750, 600),
    { id: 'lowerBench', label: 'Lower bench / step', group: 'Dimensions', type: 'tick', defaultValue: true },
    number('heightLower', 'Lower bench height', 400, 550, 480, { isVisible: (p) => p.lowerBench }),
    number('depthLower', 'Lower bench depth', 300, 550, 450, { isVisible: (p) => p.lowerBench }),
    { id: 'back', label: 'Backrest (slats on the wall)', group: 'Dimensions', type: 'tick', defaultValue: true },
    finishParameter('none'),
  ],
  groups: () => ['saunaRoom', 'structural'],
  fixMat: () => 'stainless_a2',
  build(p, b) {
    const L = p.length, X = L / 2, lat = '28x90', tl = 28, reg = '45x70';
    const Hb = p.heightUpper, Db = p.depthUpper, Ho = p.heightLower, Do = p.depthLower, lower = p.lowerBench;
    if (lower && Hb - Ho < 350) { b.message('warning', 'Less than 35 cm height difference between the benches: you sit with your knees high.'); }
    // spanten om de max. 600 mm
    const n = Math.max(2, Math.ceil((L - 45) / 600) + 1);
    const xs = Array.from({ length: n }, (_, i) => -X + 20 + (i * (L - 40 - 45)) / (n - 1));   // linkerkant spant
    const zLb = Hb - tl;                                    // bovenkant ligger boven
    const zLo = Ho - tl;
    for (const [ix, x0] of xs.entries()) {
      const xn = ix === xs.length - 1 ? x0 - 45 : x0 + 45;   // naastliggende laag (laatste spant: binnenkant)
      const xnb = ix === xs.length - 1 ? x0 - 45 : x0 + 90;  // buitenvlak van die laag (schroefkop)
      const dn = ix === xs.length - 1 ? 1 : -1;
      b.begin(ix === xs.length - 1 ? 'Rafter (end, mirrored)' : 'Rafter', ix === xs.length - 1 ? 'like the other frames, but frame rail and lower-bench joist on the other side of the legs' : 'rear leg, front leg and joist (s); lower-bench joist screwed next to it');
      // bovenbank
      b.block({ name: 'Rear leg', section: reg, min: [x0, -70, 0], max: [x0 + 45, 0, zLb - 70] });
      b.block({ name: 'Upper front leg', section: reg, min: [x0, -Db + 40, 0], max: [x0 + 45, -Db + 110, zLb - 70] });
      b.block({ name: 'Upper joist', section: reg, chamfer: { direction: [0, 0, -1], size: 20 },  min: [x0, -Db + 20, zLb - 70], max: [x0 + 45, 0, zLb], remark: 'round the front' });
      for (const y of [-35, -Db + 75]) b.screw({ pos: [x0 + 22.5, y, zLb], dir: [0, 0, -1], through: 70, receive: zLb - 70, insertion: 70, type: 'structuralScrew6', label: 'bearer–leg (from above, under the slats)' });
      // verbindingslat tussen achter- en voorpoot, laag (stijfheid)
      b.block({ name: 'Frame rail', section: reg, min: [xn, -Db + 40, 150], max: [xn + 45, 0, 220] });
      for (const y of [-35, -Db + 75]) b.screw({ pair: true, pos: [xnb, y, 185], dir: [dn, 0, 0], through: 45, receive: 45, insertion: 35, type: 'structuralScrew5', label: 'frame rail–leg' });
      if (lower) {
        const yo0 = -Db - Do + 20;
        b.block({ name: 'Lower joist', section: reg, min: [xn, yo0, zLo - 70], max: [xn + 45, -Db + 110, zLo] });
        b.screw({ pair: true, pos: [xnb, -Db + 75, zLo - 35], dir: [dn, 0, 0], through: 45, receive: 45, insertion: 35, type: 'structuralScrew5', label: 'lower joist–upper front leg' });
        b.block({ name: 'Lower front leg', section: reg, min: [xn, yo0 + 20, 0], max: [xn + 45, yo0 + 90, zLo - 70] });
        b.screw({ pos: [xn + 22.5, yo0 + 55, zLo], dir: [0, 0, -1], through: 70, receive: zLo - 70, insertion: 70, type: 'structuralScrew6', label: 'lower joist–front leg' });
      }
      b.end();
      b.angleBracket({ c: [x0 + 45, 0, zLb - 130], nA: [1, 0, 0], nB: [0, -1, 0], explanation: 'rear leg against the wall (top)' });
    }
    // zitlatten: van voor naar achter, 10 mm spleet, 10 mm van de wand; geschroefd van onderaf
    const laths = (y0, y1, z, name, joistX) => {
      for (const q of distributeBoards(y0, y1, 90, 10)) {
        b.block({ name, visible: 'upper', section: lat, groups: ['saunaRoom'], rip: q.rip, ripCuts: 1, min: [-X, q.a0, z], max: [X, q.a1, z + tl], remark: 'round over edges and end grain' });
        for (const x of joistX) b.screw({ pos: [x, (q.a0 + q.a1) / 2, z - 70], dir: [0, 0, 1], through: 70, receive: tl, insertion: 20, type: 'structuralScrew5', label: 'seat slat from below (no hot screw head)' });
      }
    };
    laths(-Db, p.back ? -55 : -10, zLb, 'Upper seat slat', xs.map((x) => x + 22.5));
    if (lower) laths(-Db - Do, -Db + 35, zLo, 'Lower seat slat', xs.map((x, i) => (i === xs.length - 1 ? x - 22.5 : x + 67.5)));
    // rugleuning: twee of meer staande latten op de wand met horizontale rugleuninglatten
    if (p.back) {
      const z0 = Hb + 80, z1 = Hb + 600;
      for (const x0 of xs) {
        // rugregel staat op de ligger (achter de zitlatten) en gaat tegen de wand
        b.block({ name: 'Back rail (on the wall)', section: '45x45', min: [x0, -45, zLb], max: [x0 + 45, 0, z1] });
        // hoekijzer aan de binnenkant van de rugregel (bij de laatste regel aan de linkerkant: niet buiten de bank)
        const final = x0 === Math.max(...xs);
        b.angleBracket({ c: [final ? x0 : x0 + 45, -22.5, zLb], nA: [0, 0, 1], nB: [final ? -1 : 1, 0, 0], been: [70, 70], wide: 30, explanation: 'back rail on the joist' });
      }
      for (const q of distributeBoards(z0 + 40, z1, 90, 30)) {
        b.block({ name: 'Back slat', visible: 'front', section: lat, groups: ['saunaRoom'], rip: q.rip, ripCuts: 1, min: [-X, -45 - tl, q.a0], max: [X, -45, q.a1], remark: 'round the edges' });
        for (const x0 of xs) b.screw({ pos: [x0 + 22.5, 0, (q.a0 + q.a1) / 2], dir: [0, -1, 0], through: 45, receive: tl, insertion: 18, type: 'structuralScrew5', label: 'back slat from behind (before mounting on the wall)' });
      }
    }
    b.bending({ name: 'Seat slat (person 100 kg on 2 slats)', L: (L - 85) / (n - 1), t: tl, w: 90, n: 2, P: 1000, consequence: 'high' });
    b.bending({ name: 'Upper joist (person 100 kg)', L: Db - 110, t: 70, w: 45, n: 1, P: 1000, consequence: 'high' });
    b.message('warning', 'Fire: keep the safety distances around the sauna heater that the manufacturer prescribes, also to benches, backrests and the guard.');
    b.message('info', 'In the sauna: seat slats of aspen or alder (no spruce – resin and hot), stainless screws and only from below, leave untreated or use sauna oil (paraffin). Keep 10 mm between slats and wall for air circulation.');
    b.size('side', [0, -(lower ? Db + Do : Db), 0], [0, 0, 0], 'h', 'lower', 0);
    b.size('side', [0, 0, 0], [0, 0, Hb], 'v', 'right', 0);
    if (lower) b.size('side', [0, -Db - Do, 0], [0, -Db - Do, Ho], 'v', 'left', 0);
    b.size('front', [-X, 0, Hb], [X, 0, Hb], 'h', 'upper', 0);
    b.infoLine('Benches', `upper ${Db} deep at ${Hb} mm${lower ? `, lower ${Do} deep at ${Ho} mm` : ''}, ${n} trusses`);
    b.step('Cut studwork (frames) and seat slats. Round over all edges and end grain of the slats and sand smooth (K120).');
    b.step('Make the frames: rear leg and front leg under the joist, low frame rail between them; the lower-bench joist screwed next to the front leg.');
    b.step('Set the frames every max. 60 cm against the wall, level, and fix them at the top with an angle bracket.');
    b.step('Screw the seat slats from below through the joists (stainless), 10 mm gap, 10 mm clear of the wall.');
    if (p.back) b.step('Screw the back slats from behind onto the back rails and fix the whole to the wall.');
  },
};

/** De ontwerpen in dit bestand (voor het register in index.js). */
export const designs = [saunaBench];
