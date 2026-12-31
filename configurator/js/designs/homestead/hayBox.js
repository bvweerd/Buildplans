// Hay box: a pan of food that boils goes into an insulated box and cooks on without energy. The box follows from the pan, and the
// cooling from the insulation.
import { parseSize } from '../../core/catalogue.js';
import { axes } from '../../blocks/basis.js';
import { boardBox, boxBoards, liftLid } from '../../blocks/boardBox.js';
import { finishParameter, number } from '../../blocks/parameters.js';
import { roundShape, boxShape } from '../../blocks/roundShape.js';

const FILL = {
  hay: { label: 'hay or straw, pressed (100 mm)', d: 100, lambda: 0.055, colour: '#c9b45a' },
  wool: { label: 'sheep\'s wool (80 mm)', d: 80, lambda: 0.038, colour: '#e9e2d0' },
};

export default {
  id: 'hayBox', name: 'Hay box (cooks on without energy)', sv: 'Kokkista / hölada', category: 'Kitchen & dining', outside: false,
  description: 'Bring the pan to the boil, set it in the box and close the lid: rice, beans, stew and soup cook on for hours without gas or electricity and cannot burn.',
  parameters: [
    number('panDiameter', 'Pan diameter with handles', 200, 400, 300, { hint: 'measure over the handles' }), number('panHeight', 'Pan height with lid', 100, 300, 180),
    { id: 'fill', label: 'Insulation', group: 'Material', type: 'choice', defaultValue: 'hay', options: Object.entries(FILL).map(([value, f]) => ({ value, label: f.label })) },
    boxBoards('turn the planed side outwards and sand it'), finishParameter('furnitureOil'),
  ],
  groups: () => ['planed', 'panel', 'structural'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const f = FILL[p.fill] ?? FILL.hay, T = parseSize(p.board).t, half = p.panDiameter / 2 + f.d + T, X = Math.max(half, 180), Y = X, H = p.panHeight + 2 * f.d + T, A = axes(b);
    b.begin('Box', 'boards screwed from the inside through the corner posts, bottom from below');
    const B = boardBox(A, { X, Y, z0: 0, H, low: 45, size: p.board });
    b.end();
    const L = liftLid(A, { X, Y, xi: B.xi, yi: B.yi, z: B.top, size: p.board });
    const r = p.panDiameter / 2 - 25, zp = B.zb + f.d;
    boxShape(b, 'Insulation under the pan', [-B.xi + 46, -B.yi + 46, B.zb], [B.xi - 46, B.yi - 46, zp - 2], f.colour);
    roundShape(b, 'Pan (not included)', [0, 0, zp], 2, r, p.panHeight, '#8d9296');
    // heat: litres of water, the wall as a layer round the pan (surface halfway the insulation)
    const litres = (Math.PI * (r / 100) ** 2 * p.panHeight * 0.75) / 100, area = 2 * Math.PI * ((r + f.d / 2) / 1000) ** 2 + 2 * Math.PI * ((r + f.d / 2) / 1000) * ((p.panHeight + f.d) / 1000);
    const G = (area * f.lambda) / (f.d / 1000), after = (h) => 20 + 78 * Math.exp((-G * 1.4 * h * 3600) / (litres * 4180));
    b.bending({ name: 'Lid board (someone sits on it)', L: 2 * B.xi - 120, t: T, w: 100, n: 2, P: 800 });
    b.infoLine('Outside dimension (W × D × H)', `${Math.round(2 * X + 30)} × ${Math.round(2 * Y + 30)} × ${Math.round(L.top)} mm`);
    b.infoLine('Pan', `± ${litres.toFixed(1)} litres when three quarters full`);
    b.infoLine('Temperature of the food', `± ${Math.round(after(2))} °C after 2 hours, ± ${Math.round(after(5))} °C after 5 hours`);
    b.message('info', 'Fill the pan at least two thirds: a small portion cools quickly. Boil beans hard for 10 minutes first, rice and vegetables 2 minutes, a stew with meat 15 minutes; then straight into the box with the lid on the pan.');
    b.message(after(4) < 60 ? 'warning' : 'info', 'Food safety: food that has dropped below 60 °C has to be eaten soon or boiled again. Keep a thermometer in the kitchen and do not leave a pan with meat in the box overnight.');
    b.message('info', 'Sew the insulation into cotton bags: one flat cushion for the bottom, one long roll round the pan and one cushion on top that the lid presses down. Dry them in the air after use and replace hay every year.');
    b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
    b.size('front', [-X, 0, 0], [-X, 0, L.top], 'v', 'left', 0);
    b.size('side', [0, -Y, 0], [0, Y, 0], 'h', 'lower', 0);
    b.step('Screw the long boards on two corner posts each, flat on the table, from the inside.');
    b.step('Screw the ends between them and the bottom boards on from below.');
    b.step('Screw the lid boards on the two ledges; try whether the lid drops in with a little play all round.');
    b.step('Sew the cushions, stuff them firmly and shape the nest round your own pan.');
  },
};
