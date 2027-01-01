// Cart for sheet material: plywood and plasterboard stand on edge on a low deck and lean against a braced rear frame. The stack
// stands over the middle of the wheelbase.
import { axes, distribution, layer } from '../../blocks/basis.js';
import { knee } from '../../blocks/brace.js';
import { CASTOR, castor100 } from '../../blocks/castor.js';
import { finishParameter, number } from '../../blocks/parameters.js';
import { ownWeight } from '../../blocks/wallHanging.js';

const T = 45, B = 145, Z1 = CASTOR + T, Z2 = Z1 + 70, KNEE = 230, FOOT = 95;   // base boards flat; top of the cross rails; brace; foot lath

export default {
  id: 'sheetCart', name: 'Cart for sheet material', sv: 'Skivvagn', category: 'Workshop', outside: false,
  description: 'Low cart on four castors to store sheets on edge and roll them to the saw: plywood, MDF and plasterboard lean safely against a braced frame, off-cuts stand in front.',
  parameters: [
    number('length', 'Length', 1000, 2000, 1400, { step: 50, hint: 'about 60 % of the longest sheet' }), number('width', 'Width', 700, 950, 800, { step: 10, hint: 'at most the width of your door − 50 mm' }),
    number('height', 'Height', 900, 1400, 1150, { step: 10, hint: 'about 100 mm lower than the sheets' }),
    { id: 'load', label: 'Load', group: 'Load', type: 'number', unit: 'kg', min: 100, max: 400, step: 25, defaultValue: 250, hint: 'plywood 18 mm of 1220 × 2440 weighs ± 32 kg' },
    finishParameter('none'),
  ],
  groups: () => ['structural', 'panel', 'planed'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const X = p.length / 2, Y = p.width / 2, H = p.height, yq = Y - 5 - KNEE, yf = yq - 95, ys = yf - 22;   // rear and front of the posts; face of the supports
    const xs = [-X, -T, X - 2 * T], c = { p, b, A: axes(b), X, Y, H, yq, yf, ys, xs };
    deck(c);                 // first: its screws go up through the cross rails, where the base boards come after
    base(c);
    frame(c);
    b.begin('Castors', 'under the ends of the base boards');
    for (const e of [-1, 1]) for (const s of [-1, 1]) castor100(b, e * (X - 130), s * (Y - B / 2), { under: 'under the base board' });
    b.end();
    const room = ys - FOOT - (-Y + T), thick = Math.min(150, room - 40), yc = ys - FOOT - thick / 2;
    // the stack stands against the foot lath and leans on the highest support board
    const lean = FOOT / (H - 10 - Z2 - 22), up = H + 100 - Z2 - 22, at = (y, h) => [-X - 150, y + h * lean, Z2 + 22 + h], y1 = ys - FOOT;
    b.cladding({ name: 'Sheets (example)', poly: [at(y1 - thick, 0), at(y1, 0), at(y1, up), at(y1 - thick, up)], n: [1, 0, 0], as: [0, lean, 1], t: 2 * X + 300, colour: '#d8c08c', kg: 0, seeThrough: 0.55 });
    const own = ownWeight(b) + 6, kg = own + p.load, line = Y - B / 2 - 35, zc = (Z2 + H + 100) / 2;       // a castor turned inwards stands 35 mm in
    b.tilt({ name: 'pushed sideways over a threshold, loaded', P: 0.1 * 9.81 * kg, armLoad: zc, armWeight: line - Math.abs(yc), kg, advice: 'Make the cart wider.' });
    b.tilt({ name: 'empty, somebody leans on the frame', P: 60, armLoad: H, armWeight: line, kg: own, advice: 'Make the cart wider.' });
    b.bending({ name: 'Cross rails under the sheets', L: p.width - B, t: 70, w: T, n: 2, P: p.load * 9.81, duration: 'long' });
    b.bending({ name: 'Base boards between the castors', L: 2 * X - 260, t: T, w: B, n: 2, P: p.load * 9.81 * 0.5, duration: 'long' });
    b.bending({ name: 'Posts above the brace', L: H - Z1 - KNEE, t: 95, w: T, n: 2, P: 0.1 * 9.81 * p.load + 200, kind: 'cantilever' });
    b.infoLine('Outside dimension (W × D × H)', `${p.length} × ${p.width} × ${H} mm`);
    b.infoLine('Room for', `a stack of ${Math.round(room)} mm thick, sheets on edge ${Math.round(Z2 + 22)} mm above the floor`);
    b.infoLine('Castors', `4 × Ø100 with brake, 200 kg each; ± ${Math.round(kg / 3)} kg per castor when only three touch the floor`);
    b.message('info', 'Sheets kill when they fall: load the cart from the frame outwards, never stand in front of a loose stack, and strap the sheets to the frame before you roll it.');
    b.message('info', 'Heaviest sheets at the back, brakes on when it stands still, and push along the length, not sideways over a threshold.');
    b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
    b.size('front', [-X, 0, 0], [-X, 0, H], 'v', 'left', 0);
    b.size('side', [0, -Y, 0], [0, Y, 0], 'h', 'lower', 0);
    b.size('side', [0, -Y + T, Z2 + 22], [0, ys - FOOT, Z2 + 22], 'h', 'upper', 0);
    b.step('Lay the deck boards face down with their gaps, set the three cross rails across them and screw them on from below; the heads go 6 mm deep into the rails. Check the diagonals.');
    b.step('Screw the foot lath and the front stop on the deck from below: the foot lath makes the sheets lean back by themselves.');
    b.step('Only now screw the two base boards under the cross rails: they cover the screws of the deck.');
    b.step('Bolt the posts beside the cross rails and fit the knee braces behind them, bearing on the rear base board.');
    b.step('Screw the support boards across the posts, screws countersunk.');
    b.step('Turn the cart on its back and screw the castors under the ends of the base boards.');
  },
};

/** Two flat boards along the length, screwed under the cross rails. */
function base({ b, X, Y, xs }) {
  b.begin('Base', 'flat boards along the length, screwed under the cross rails');
  for (const s of [-1, 1]) {
    const y0 = s < 0 ? -Y : Y - B;
    b.block({ name: 'Base board', section: '45x145', min: [-X, y0, CASTOR], max: [X, y0 + B, Z1] });
    for (const x of xs) for (const dy of [35, B - 35]) b.screw({ pos: [x + T / 2, y0 + dy, CASTOR], dir: [0, 0, 1], through: T, receive: 70, insertion: 55, type: 'structuralScrew6', label: 'base board–cross rail (from below)' });
  }
  b.end();
}

/** Posts bolted beside the cross rails, a knee brace behind each and boards across the front. */
function frame({ b, X, H, yq, yf, xs }) {
  b.begin('Rear frame', 'posts with knee braces and boards across them');
  for (const x of xs) {
    const x0 = x + T;
    b.block({ name: 'Post', section: '45x95', min: [x0, yf, Z1], max: [x0 + T, yq, H], chamfer: { direction: [0, 1, 1], size: 30 } });
    for (const [dy, z] of [[24, Z1 + 42], [71, Z1 + 42]]) b.bolt({ pos: [x, yf + dy, z], dir: [1, 0, 0], clamp: 2 * T, d: 10, label: 'cross rail–post' });
    const fix = (receive, label) => ({ receive, insertion: 32, type: 'structuralScrew5', label });
    knee(b, { size: '45x70', corner: [x0, yq, Z1], post: [0, 0, 1], beam: [0, 1, 0], n: [1, 0, 0], r: KNEE, fastening: { a: 50, k: 40, spread: [-9, 9], post: fix(95, 'knee brace–post'), beam: fix(T, 'knee brace–base board') } });
  }
  const z0 = Z2 + 60, z1 = H - 95 - 10, n = 3;
  for (let i = 0; i < n; i++) {
    const z = z0 + (i * (z1 - z0)) / (n - 1);
    b.block({ name: 'Support board', section: '22x95', min: [-X, yf - 22, z], max: [X, yf, z + 95], remark: 'countersink the screws 3 mm, round over the edges' });
    for (const x of xs) for (const dz of [24, 71]) b.screw({ pos: [x + 1.5 * T, yf - 22, z + dz], dir: [0, 1, 0], through: 22, receive: 95, insertion: 33, type: 'woodScrew', label: 'support board–post' });
  }
  b.end();
}

/** Three cross rails with the deck, a foot lath that keeps the first sheet off the frame at the bottom, and a stop at the front. */
function deck({ b, A, X, Y, yf, ys, xs }) {
  b.begin('Deck', 'boards on three cross rails, foot lath and front stop, all screwed on from below');
  for (const x of xs) b.block({ name: 'Cross rail', section: '45x70', min: [x, -Y, Z1], max: [x + T, Y, Z2] });
  layer(A, { name: 'Deck board', size: '22x95', s: [-X, X], r: [-Y, yf], surface: Z2, gap: 4, distribution: 'equal', filter: /Cross rail/, visible: 'upper', label: 'deck board–cross rail' });
  const seams = distribution(-Y, yf, 95, 4, 'equal').map((q) => q.a1 + 2), clear = (y) => { const q = seams.find((v) => Math.abs(v - y) < 14); return q === undefined ? y : q + (y >= q ? 14 : -14); };
  const laths = [['Foot lath', '45x95', ys - FOOT, ys], ['Front stop', '45x45', -Y, -Y + T]];
  for (const [name, section, a, e] of laths) {
    b.block({ name, section, min: [-X, a, Z2 + 22], max: [X, e, Z2 + 22 + T], remark: 'round over the edges' });
    const n = Math.ceil((2 * X - 260) / 300) + 1;
    for (let i = 0; i < n; i++) {
      let x = -X + 130 + (i * (2 * X - 260)) / (n - 1);
      if (xs.some((q) => x > q - 15 && x < q + 2 * T + 15)) x += x > 0 ? -110 : 110;
      for (const f of name === 'Foot lath' ? [0.25, 0.75] : [0.5]) b.screw({ pos: [x, clear(a + f * (e - a)), Z2], dir: [0, 0, 1], through: 22, receive: T, insertion: 33, type: 'woodScrew', label: 'deck board–lath (from below)' });
    }
  }
  b.end();
}
