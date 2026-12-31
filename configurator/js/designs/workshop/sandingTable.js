// Downdraft sanding table: a tight box with a slatted grid on top and a port for the shop vacuum, to stand on a bench or stand.
import { axes, distribution } from '../../blocks/basis.js';
import { boardBox, boxBoards } from '../../blocks/boardBox.js';
import { finishParameter, number } from '../../blocks/parameters.js';

const GAP = 6, SLAT = 43, S = 21;                          // slot between the slats; slat 21 × 43 flat
const PORTS = { 58: { label: 'Shop vacuum (hose 58 mm)', d: 58, m3h: 220 }, 100: { label: 'Dust extractor (hose 100 mm)', d: 100, m3h: 900 } };

export default {
  id: 'sandingTable', name: 'Downdraft sanding table', sv: 'Slipbord med utsug', category: 'Workshop', outside: false,
  description: 'Box with a slatted top that sucks the dust down while you sand: connect the shop vacuum or dust extractor, lay the work on the slats and the fine dust goes away from your face.',
  parameters: [
    number('length', 'Length', 500, 1200, 800, { step: 10 }), number('depth', 'Depth', 400, 700, 500, { step: 10 }),
    { id: 'port', label: 'Dust port', group: 'Options', type: 'choice', defaultValue: '58', options: Object.entries(PORTS).map(([value, o]) => ({ value, label: o.label })) },
    boxBoards(undefined, 95), finishParameter('furnitureOil'),
  ],
  groups: () => ['planed', 'panel', 'structural'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const X = p.length / 2, Y = p.depth / 2, A = axes(b), port = PORTS[p.port] ?? PORTS[58], low = S + SLAT, mid = p.length > 700 ? 1 : 0;
    b.begin('Box', 'boards screwed from inside through the posts, bottom boards under the walls; seal all seams');
    const k = boardBox(A, { X, Y, z0: 0, H: 190, size: p.board, mid, low, name: 'Box' });
    b.hole({ pos: [X, 0, k.zb + 30 + port.d / 2], dir: [-1, 0, 0], d: port.d, L: k.t, outsideSize: true, label: `hole Ø${port.d} for the hose` });
    b.end();
    const n = grid(A, k), slots = ((n - 1) * GAP * (2 * k.yi - 4)) / 1e6, speed = port.m3h / 3600 / slots;
    const cover = Math.round((100 * Math.max(0, 1 - speed / 1.5)) / 10) * 10;
    b.bending({ name: 'Slats (leaning on the work, 40 kg)', L: 2 * k.yi - 45, t: S, w: SLAT, n: 3, P: 400 });
    b.infoLine('Outside dimension (W × D × H)', `${p.length} × ${p.depth} × ${Math.round(k.top)} mm`);
    b.infoLine('Air through the slots', `± ${speed.toFixed(1)} m/s with ${port.m3h} m³ per hour; 1.5 m/s or more takes the dust along`);
    if (cover) b.message('info', `Cover about ${cover} % of the slots beside the work with a mat or a piece of sheet: then the suction is where you sand.`);
    b.message('info', 'Wear a P2 mask too: the finest dust, above all of oak, beech and MDF, harms the lungs. Use a vacuum of dust class M and connect the sander to it as well.');
    b.message('info', 'Never let sparks from metal in here: wood dust in the box and the vacuum burns. Empty the vacuum after sanding oil or varnish; that dust can heat up by itself.');
    b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
    b.size('front', [-X, 0, 0], [-X, 0, k.top], 'v', 'left', 0);
    b.size('side', [0, -Y, 0], [0, Y, 0], 'h', 'lower', 0);
    b.step('Saw the hole for the hose in one end. Screw the walls on the posts from inside, then the bottom boards from below.');
    b.step('Seal every inside seam with acrylic sealant: each leak costs suction.');
    b.step('Screw the slats on the rails from below with a 6 mm spacer. The grid lies loose on the posts, so you can lift it out to clean the box.');
    b.step('Glue strips of anti-slip mat on some of the slats, and push the hose in the hole with a turn of tape so it seals.');
  },
};

/** Loose grid: slats from front to rear on two rails that rest on the posts. */
function grid(A, { xi, yi, top }) {
  const { b } = A, u = xi - 2, v = yi - 2, o = { loose: 'loose on the posts, lifts out', groups: ['planed'] };
  b.newUnit();
  b.begin('Grid', 'slats screwed on two rails from below; lifts out for cleaning');
  const rails = [-1, 1].map((d) => { A.block('Grid rail', '21x43', [-u, d * v, top - S - SLAT], [u, d * (v - S), top - S], o); return d * (v - S / 2); });
  const rows = distribution(-u, u, SLAT, GAP, 'equal');
  for (const q of rows) {
    A.block('Grid slat', '21x43', [q.a0, -v, top - S], [q.a1, v, top], { ...o, rip: q.rip, ripCuts: q.rip ? 1 : 0, visible: 'upper', remark: 'round over the top edges' });
    for (const r of rails) for (const f of [0.28, 0.72]) A.screw([q.a0 + f * (q.a1 - q.a0), r, top - S - SLAT], [0, 0, 1], { through: SLAT, receive: S, insertion: 14, type: 'woodScrew', label: 'grid rail–slat (from below)' });
  }
  b.end();
  return rows.length;
}
