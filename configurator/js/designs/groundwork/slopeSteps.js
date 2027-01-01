// Steps in a slope: frames of boards on edge, filled with gravel. Every frame stands at the front on the back part of the one below, so
// the steps carry each other and nothing has to be cast.
import { axes } from '../../blocks/basis.js';
import { parseSize } from '../../core/catalogue.js';
import { finishParameter, fixMatParameter, number } from '../../blocks/parameters.js';

const T = 45, LAP = 150;                                       // board; the back of a frame runs this far under the next step
const BOARDS = ['45x120', '45x145', '45x170', '45x195'];

export default {
  id: 'slopeSteps', name: 'Garden steps in a slope', sv: 'Trädgårdstrappa i slänt', category: 'Decks, fences & paths', outside: true,
  description: 'Steps of treated boards filled with gravel, each frame standing on the one below. No concrete, and easy to follow a slope.',
  parameters: [
    number('rise', 'Height from bottom to top', 300, 2000, 900, { hint: 'measure with a straight board and a level' }),
    number('run', 'Length of the slope, measured level', 800, 7000, 2400, { step: 50 }),
    number('width', 'Width of the steps', 700, 1600, 1000, { step: 50 }),
    fixMatParameter('hotDipGalvanised'), finishParameter('none'),
  ],
  groups: () => ['pressureTreated'],
  fixMat: (p) => p.fixMat,
  build(p, b) {
    const A = axes(b);
    // the number of steps that comes closest to 2 × riser + tread = 640 mm, with risers of 110 to 180 mm
    let best = null;
    for (let m = 2; m <= 20; m++) { const r = p.rise / m, t = p.run / m, off = Math.abs(2 * r + Math.min(t, 900) - 640) + (r > 180 ? 50 * (r - 180) : r < 110 ? 50 * (110 - r) : 0); if (!best || off < best.off) best = { m, r, t, off }; }
    const { m: n, r: R, t: tread } = best, size = BOARDS.find((x) => parseSize(x).w >= R - 0.01) ?? '45x195', w = parseSize(size).w, X = p.width / 2;
    if (R > 195) { b.message('error', 'Too steep for these steps: make the slope longer, let the steps run along it or turn halfway.'); b.abort(); return; }
    if (tread < 260) b.message('error', `Only ${Math.round(tread)} mm of tread: too steep to walk down safely. Make the slope longer or turn the steps.`);
    else if (tread < 300 || R > 180) b.message('warning', `Steep: risers of ${Math.round(R)} mm and treads of ${Math.round(tread)} mm. In a garden 300 mm or more walks better; add a handrail.`);
    const rip = R < w - 0.5 ? { rip: R, ripCuts: 1 } : {};
    let stone = 0;
    for (let i = 0; i < n; i++) {
      const y0 = i * tread, y1 = y0 + tread + LAP, z0 = i * R, z1 = z0 + R, last = i === n - 1;
      b.newUnit();
      b.begin(`Step ${i + 1}`, 'riser in front, two cheeks and a back board; filled with gravel');
      A.block('Riser', size, [-X, y0, z0], [X, y0 + T, z1], { ...rip, remark: 'chamfer the top edge 5 mm' });
      for (const s of [-1, 1]) A.block('Cheek', size, [s * X, y0 + T, z0], [s * (X - T), y1, z1], { ...rip });
      A.block('Back board', size, [-X + T, y1 - T, z0], [X - T, y1, z1], { ...rip });
      for (const s of [-1, 1]) for (const f of [0.22, 0.78]) {
        A.screw([s * (X - T / 2), y0, z0 + f * R], [0, 1, 0], { through: T, receive: 400, insertion: 75, type: 'structuralScrew6', label: 'riser–cheek' });
        A.screw([s * X, y1 - T / 2, z0 + f * R], [-s, 0, 0], { through: T, receive: 400, insertion: 75, type: 'structuralScrew6', label: 'cheek–back board' });
      }
      // the front corners of the next frame stand on these cheeks
      if (i) for (const s of [-1, 1]) for (const d of [20, LAP - 60]) A.screw([s * (X - T / 2) + (d === 20 ? 0 : 9), y0 + T + d - 15, z1], [0, 0, -1], { through: R, receive: w, insertion: 50, type: 'structuralScrew8', label: 'cheek–cheek below (from above)' });
      if (i === 0 || last) for (const s of [-1, 1]) b.hardware({ id: 'groundPeg', pos: [s * (X - T), y0 + (i ? tread : tread * 0.6), z0 + R / 2], n: [-s, 0, 0], as: [0, 0, 1], size: [Math.min(R - 20, 120), 30, 5], label: 'ground peg', explanation: 'driven 400 mm into the ground inside the frame and screwed to the cheeks of the lowest and highest step' });
      b.end();
      const yi = last ? y1 - T : y0 + tread;
      b.cladding({ name: 'Gravel', poly: [[-X + T, y0 + T, z0], [X - T, y0 + T, z0], [X - T, yi, z0], [-X + T, yi, z0]], n: [0, 0, 1], as: [1, 0, 0], t: R - 6, colour: '#a8a196', kg: 0 });
      stone += ((p.width - 2 * T) * (tread + LAP) * (R + 50)) / 1e9;
    }
    b.article('geotextile', Math.ceil((n * (tread + LAP) * 2 * X) / 1e6), 'under the gravel of every frame');
    b.article('crushedRock', Math.ceil(stone * 1.8 * 10) / 10, 'bed of 50 mm under every frame and the filling; fine gravel 0–16 packs firm to walk on');
    b.bending({ name: 'Riser (adult of 100 kg stepping on its edge)', L: p.width - 2 * T, t: R, w: T, P: 1000 });
    b.infoLine('Steps', `${n}, riser ${Math.round(R)} mm, tread ${Math.round(tread)} mm (2 × riser + tread = ${Math.round(2 * R + tread)} mm)`);
    b.infoLine('Outside dimension (W × L × H)', `${p.width} × ${Math.round(n * tread + LAP)} × ${p.rise} mm`);
    b.infoLine('Filling', `± ${stone.toFixed(1)} m³ of gravel`);
    if (p.rise > 500) b.message('info', 'With more than three steps a handrail on one side helps in the dark and when it freezes. Keep it 900 mm above the front edges.');
    b.message('info', 'Every riser has to be the same height: people trip over the one that differs. Adjust the lowest step in the ground, not the ones above it.');
    b.message('info', 'Lay geotextile under the gravel, so it stays apart from the soil, and lead rainwater from above round the steps.');
    b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
    b.size('side', [0, 0, 0], [0, tread, 0], 'h', 'lower', 0);
    b.size('side', [0, 0, 0], [0, n * tread + LAP, 0], 'h', 'lower', 1);
    b.size('side', [0, 0, 0], [0, 0, R], 'v', 'left', 0);
    b.size('side', [0, 0, 0], [0, 0, p.rise], 'v', 'left', 1);
    b.step('Measure height and length of the slope, and stretch two strings along the sides of the steps.');
    b.step('Cut the boards and screw the frames together on a flat floor. Coat every sawn end with preservative.');
    b.step('Start at the bottom. Dig a level place for the first frame, lay geotextile and 50 mm of gravel, and set the frame level, with a fall of 5 mm to the front for the water.');
    b.step('Drive the two pegs, fill the frame with gravel and ram it. Dig out the bank for the next one, so its front corners stand on the cheeks below.');
    b.step('Screw every frame down on the cheeks of the one below, check the riser with a block of the right height, fill and ram, and go on upwards.');
    b.step('Fill the sides with soil and plant them at once: roots hold the slope.');
  },
};
