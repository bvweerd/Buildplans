// Tray across a bath: two or three boards on cleats that fall between the rims, so it cannot slide off.
import { axes, distribution } from '../../blocks/basis.js';
import { finishParameter, number } from '../../blocks/parameters.js';

const T = 21;

export default {
  id: 'bathTray', name: 'Bath tray', sv: 'Badkarsbricka', category: 'Bathroom & sauna', outside: false,
  description: 'Board across the bath for a book, a cup and a candle. Two cleats fall between the rims, so it stays where it is.',
  parameters: [
    number('outer', 'Width of the bath, outside', 650, 900, 750), number('inner', 'Width between the rims', 450, 780, 580, { hint: 'measure where the tray will lie; most baths are narrower at the foot end' }),
    number('depth', 'Depth of the tray', 180, 300, 240), finishParameter('lacquer'),
  ],
  groups: () => ['planed'],
  fixMat: () => 'stainless_a2',
  build(p, b) {
    const A = axes(b), X = p.outer / 2, Y = p.depth / 2, inner = Math.min(p.inner, p.outer - 80), z = T, u = inner / 2 - 6;
    if (inner < p.inner) b.adjusted(`Width between the rims ${p.inner} → ${inner}: the tray has to lie on at least 40 mm of rim on both sides.`);
    for (const s of [-1, 1]) A.block('Cleat', '21x43', [s * u, -Y + 15, 0], [s * (u - 43), Y - 15, z], { remark: 'falls inside the rim; round over the edges' });
    for (const q of distribution(-Y, Y, p.depth > 236 ? 95 : 118, 5, 'equal')) {
      A.block('Tray board', p.depth > 236 ? '21x95' : '21x118', [-X, q.a0, z], [X, q.a1, z + T], { rip: q.rip, ripCuts: q.rip ? 1 : 0, visible: 'upper', remark: 'round over all edges well' });
      const w = q.a1 - q.a0;
      for (const s of [-1, 1]) for (const [f, d] of [[0.25, -9], [0.75, 9]]) A.screw([s * (u - 21.5) + d, Math.max(-Y + 27, Math.min(Y - 27, q.a0 + f * w)), 0], [0, 0, 1], { through: T, receive: T, insertion: 14, type: 'woodScrew', label: 'cleat–board (from below)' });
    }
    b.bending({ name: 'Tray (someone pushing up from it with 30 kg)', L: inner, t: T, w: 95, n: 2, P: 300 });
    b.message('info', 'A candle goes on a saucer, never near the shower curtain. And no phone on a charger: a plugged-in device that falls in the water kills.');
    b.size('front', [-X, 0, z + T], [X, 0, z + T], 'h', 'upper', 0);
    b.size('front', [-u, 0, 0], [u, 0, 0], 'h', 'lower', 0);
    b.size('side', [0, -Y, 0], [0, Y, 0], 'h', 'lower', 0);
    b.infoLine('Outside dimension (W × D × H)', `${p.outer} × ${p.depth} × ${2 * T} mm`);
    b.step('Cut the boards and the cleats. Round over all edges and sand with grit 120 and 180; wet the wood once and sand again, then it stays smooth.');
    b.step('Lay the boards face down with 5 mm between them and screw the cleats on. Try it on the bath: 6 mm of play at each rim.');
    b.step('Lacquer all sides and the end grain three times. Stick felt or cork under the ends, so it does not scratch the bath.');
  },
};
