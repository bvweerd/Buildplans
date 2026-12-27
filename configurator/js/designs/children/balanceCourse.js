// Low balance course of loose modules: beams and stepping blocks of treated 95 × 95, 190 or 285 mm high. Far below the 600 mm
// from which EN 1176-1 asks for an impact-absorbing surface; EN 71-8 puts such toys in the group with a fall height of 600 mm or less.
import { WOOD_OUTSIDE, finishParameter, fixMatParameter, speciesParameter } from '../../blocks/parameters.js';

const S = 95, FOOT = 550, PIECES = 4, BLOCK = PIECES * S, STEP = 230;          // section; length of the cross pieces under a beam; top of a block; room between modules
const SEC = '95x95';

export default {
  id: 'balanceCourse', name: 'Balance course', sv: 'Balansbana', category: 'Garden & patio', outside: true,
  description: 'Low balance beams and stepping blocks as loose modules that children lay out themselves. No fixing, no impact surface: the fall is 19 or 29 cm.',
  parameters: [
    { id: 'beams', label: 'Balance beams', group: 'Layout', type: 'number', min: 1, max: 4, step: 1, defaultValue: 2 },
    { id: 'beamLength', label: 'Beam length', group: 'Dimensions', type: 'number', unit: 'mm', min: 1200, max: 2000, step: 100, defaultValue: 1500 },
    { id: 'blocks', label: 'Stepping blocks', group: 'Layout', type: 'number', min: 0, max: 8, step: 1, defaultValue: 4 },
    { id: 'high', label: 'Height', group: 'Dimensions', type: 'choice', defaultValue: '190', options: [{ value: '190', label: '190 mm (from 2 years)' }, { value: '285', label: '285 mm (from 3 years)' }] },
    speciesParameter(WOOD_OUTSIDE), fixMatParameter('hotDipGalvanised'), finishParameter('none'),
  ],
  groups: (p) => WOOD_OUTSIDE[p.material].groups,
  build(p, b) {
    const H = +p.high, layers = H / S - 1;
    // a path: beams one after the other, the stepping blocks shared over the places after each beam, stepping left and right
    const places = Array.from({ length: p.beams }, (_, i) => Math.ceil((p.blocks - i) / p.beams));
    let x = 0, n = 0, yMax = 0;
    for (let i = 0; i < p.beams; i++) {
      beam(b, { x, y: 0, L: p.beamLength, layers });
      x += p.beamLength + STEP;
      for (let j = 0; j < places[i]; j++, n++) {
        const y = n % 2 ? -150 : 150; yMax = Math.max(yMax, Math.abs(y));
        block(b, { x, y, layers });
        x += BLOCK + STEP;
      }
    }
    report(b, p, { H, len: x - STEP, layers, yMax });
  },
};

/** Screws from below, head countersunk: through the lower piece into the one above. */
function up(b, x, y, z, label) {
  b.screw({ pos: [x, y, z], dir: [0, 0, 1], through: S, receive: S, insertion: 65, type: 'structuralScrew8', label });
}

function beam(b, { x, y, L, layers }) {
  b.newUnit();
  b.begin('Beam module', 'beam on two feet of cross pieces; all screws from below, heads countersunk');
  const zb = layers * S, feet = [x, x + L - S];
  b.block({ name: 'Balance beam', section: SEC, visible: 'upper', min: [x, y - S / 2, zb], max: [x + L, y + S / 2, zb + S], remark: 'round the upper edges (radius 10 mm) and the ends' });
  for (const fx of feet) for (let i = 0; i < layers; i++) {
    b.block({ name: 'Beam foot', section: SEC, min: [fx, y - FOOT / 2, i * S], max: [fx + S, y + FOOT / 2, (i + 1) * S], remark: 'round the ends' });
  }
  for (const fx of feet) {
    for (const dx of [-22, 22]) up(b, fx + S / 2 + dx, y, (layers - 1) * S, 'foot–beam (from below)');
    if (layers > 1) for (const dy of [-160, 160]) for (const dx of [-22, 22]) up(b, fx + S / 2 + dx, y + dy, 0, 'lower foot–upper foot (from below)');
  }
  b.end();
}

function block(b, { x, y, layers }) {
  b.newUnit();
  b.begin('Stepping block', 'four pieces side by side on two cross pieces; all screws from below, heads countersunk');
  const zb = layers * S, y0 = y - BLOCK / 2, feet = [x, x + BLOCK - S];
  for (let i = 0; i < PIECES; i++) b.block({ name: 'Block top', section: SEC, visible: 'upper', min: [x, y0 + i * S, zb], max: [x + BLOCK, y0 + (i + 1) * S, zb + S], remark: 'round the upper edges (radius 10 mm)' });
  for (const fx of feet) for (let i = 0; i < layers; i++) b.block({ name: 'Block foot', section: SEC, min: [fx, y0, i * S], max: [fx + S, y0 + BLOCK, (i + 1) * S] });
  for (const fx of feet) for (let i = 0; i < PIECES; i++) for (const dx of [-22, 22]) up(b, fx + S / 2 + dx, y0 + S / 2 + i * S, (layers - 1) * S, 'foot–block top (from below)');
  if (layers > 1) for (const fx of feet) for (const dy of [-95, 95]) up(b, fx + S / 2, y + dy, 0, 'lower foot–upper foot (from below)');
  b.end();
}

function report(b, p, { H, len, layers, yMax }) {
  const rho = 600e-9 * S * S, kg = Math.round(rho * (p.beamLength + 2 * layers * FOOT));
  b.bending({ name: 'Balance beam (adult of 100 kg in the middle)', L: p.beamLength - 2 * S, t: S, w: S, P: 1000 });
  b.tilt({ name: 'child stepping on the side of a beam and pushing off (100 N sideways)', P: 100, armLoad: H, armWeight: FOOT / 2, kg, advice: 'Make the feet longer.' });
  // nobody pushes off a block without standing on it: the lightest child (12 kg) holds it down
  if (p.blocks) b.tilt({ name: 'child of 12 kg on a stepping block pushing off (100 N sideways)', P: 100, armLoad: H, armWeight: BLOCK / 2, kg: Math.round(rho * BLOCK * (PIECES + 2 * layers)), extraKg: 12, advice: 'Make the block wider.' });
  b.infoLine('Outside dimension (L × W × H)', `${Math.round(len)} × ${Math.round(Math.max(FOOT, 2 * yMax + BLOCK))} × ${H} mm`);
  b.infoLine('Fall height', `${H} mm`);
  b.infoLine('Modules', `${p.beams} beam(s) of ${p.beamLength} mm, ${p.blocks} stepping block(s) of ${BLOCK} × ${BLOCK} mm`);
  b.infoLine('Length of the path as drawn', `${Math.round(len)} mm`);
  b.message('info', `For children from ${H > 200 ? 3 : 2} years. The fall height is ${H} mm: no impact-absorbing surface is needed (EN 1176-1 asks for one above 600 mm). Lay the course on grass, bark or sand, not on paving or concrete.`);
  b.message('info', 'Keep about 1.5 m round the course free of walls, edges, pots and stones, and lay it out level. Keep modules either touching or at least 230 mm apart, so no foot gets wedged in a narrow slot.');
  b.message('info', 'Wet wood is slippery: leave the tops rough-sawn or fit anti-slip strips flush. Checked for edges, screw heads and stability against EN 71-8 and EN 1176-1; this drawing is not a certified product and is meant for private use.');
  b.size('front', [0, 0, 0], [len, 0, 0], 'h', 'lower', 0);
  b.size('front', [0, 0, H], [p.beamLength, 0, H], 'h', 'upper', 0);
  b.size('front', [0, 0, 0], [0, 0, H], 'v', 'left', 0);
  b.size('side', [0, -FOOT / 2, 0], [0, FOOT / 2, 0], 'h', 'lower', 0);
  b.size('upper', [0, -yMax - BLOCK / 2, H], [0, yMax + BLOCK / 2, H], 'v', 'left', 0);
  b.step('Cut all pieces from the 95 × 95 posts and round every upper edge and end with a router; sand well. Treat cut ends of treated timber with end-grain protection.');
  b.step('Turn each module upside down: screw the feet to the beam or the block tops from below, with the heads sunk 20 mm so nothing scratches or stands proud.');
  b.step('Turn them over, check that they stand without wobbling and lay out the path. Let the children move the blocks, but check the gaps afterwards.');
}
