// Desk: a table (table.js) with a cable hole and an optional pedestal with drawers (chestOfDrawers.js) that stands under it.
import { makeTable } from './table.js';
import { buildDrawerCabinet } from './chestOfDrawers.js';
import { number } from '../blocks/parameters.js';
import { parseSize } from '../core/catalogue.js';
import { volume } from '../core/geo.js';

const GAP = 20;                                             // between pedestal and legs, and under the apron
const DRAWER_KG = 12;                                       // full drawer with paper, itself included
const KNEES = 600;                                          // clear width for the knees
const MIN_WIDTH = 370;                                      // narrower: the corner blocks under the bottom touch

const table = makeTable({
  id: 'desk', name: 'Desk with drawer unit', sv: 'Skrivbord med hurts', category: 'Living room',
  description: 'Desk with a glued solid top, a cable hole and an optional pedestal with drawers on the left or right.',
  std: { length: 1400, width: 700, height: 740, overhang: 20, leg: '70x70', apron: '21x69', connection: 'brackets', topType: 'glued', topSection: '21x118', topDirection: 'length' },
  range: { length: [900, 2000], width: [550, 900], height: [680, 780] },
  heightHint: '720–750 for most people; the elbows level with the top', load: { P: 750, name: 'leaning with 75 kg' },
  na: deskExtras,
});

export default {
  ...table,
  parameters: [
    // no loose boards: a pen drops through the gaps, and 21 mm boards lengthwise are too weak on their own
    ...table.parameters.filter((x) => !['lowerBoard', 'finish', 'topGap'].includes(x.id)).map((x) => (x.id === 'topType' ? { ...x, options: x.options.filter((o) => o.value !== 'boards') } : x)),
    { id: 'pedestal', label: 'Drawer unit', group: 'Options', type: 'choice', defaultValue: 'right', options: [{ value: 'none', label: 'None' }, { value: 'left', label: 'Left' }, { value: 'right', label: 'Right' }] },
    number('pedestalWidth', 'Width of the drawer unit', MIN_WIDTH, 500, 400, { group: 'Options', isVisible: (p) => p.pedestal !== 'none' }),
    { id: 'drawers', label: 'Drawers above each other', group: 'Options', type: 'number', min: 2, max: 4, step: 1, defaultValue: 3, isVisible: (p) => p.pedestal !== 'none' },
    { id: 'cableHole', label: 'Cable hole in the top', group: 'Options', type: 'tick', defaultValue: true },
    ...table.parameters.filter((x) => x.id === 'finish'),
  ],
  build: (p, b) => table.build({ ...p, lowerBoard: false }, b),
};

/** Called by the table when legs, aprons and top stand: pedestal, cable hole and knee room. */
function deskExtras(p, b, { xo, yo, px, hp, H, tt, B }) {
  const wz = parseSize(p.apron).w, xi = xo - px, knee = hp - wz;
  const s = p.pedestal === 'left' ? -1 : 1, on = p.pedestal !== 'none';
  let free = 2 * xi;
  if (on) {
    // outside width: carcass + side boards (15) + overhang of the top (15)
    const side = 30, w = Math.min(p.pedestalWidth, 2 * xi - KNEES - 2 * GAP), height = Math.floor((hp - wz - GAP) / 10) * 10;
    if (w < MIN_WIDTH) b.adjusted(`No drawer unit: a desk of ${p.length} mm leaves less than ${KNEES} mm for the knees beside it.`);
    else {
      if (w < p.pedestalWidth) b.adjusted(`Drawer unit ${p.pedestalWidth} → ${Math.round(w)} mm wide: ${KNEES} mm stays free for the knees.`);
      // depth: as deep as the desk allows; front of the unit 40 mm behind the front of the legs
      const depth = Math.min(550, Math.floor((2 * yo - 40 - 51) / 10) * 10);
      b.newUnit();
      const n0 = b.parts.length;
      buildDrawerCabinet({ width: w - 2 * side, height, depth, columns: 1, drawers: p.drawers, graduated: true, frontSize: '21x118', underside: 'plinth', legHeight: 0 }, b, (c, d) => {
        b.infoLine('Drawer unit', `${Math.round(w)} × ${Math.round(depth + 51)} × ${height} mm, ${d.heights.length} drawers with runners ${d.NL} mm`);
        const kg = b.parts.slice(n0).reduce((t, q) => t + volume(q) * 1e-9 * b.cat.density(q.group), 0);
        b.tilt({ name: 'one full drawer of the drawer unit pulled out', P: DRAWER_KG * 9.81, armLoad: d.NL / 2 + 21, armWeight: depth / 2, kg, advice: 'Deeper desk, or fewer drawers.' });
        b.message('info', 'The drawer unit stands loose under the desk: open one full drawer at a time. With small children in the house, screw it to the apron of the desk with an angle bracket.');
      }, [s * (xi - GAP - w / 2), yo - 15 - depth / 2, 0]);
      free = 2 * xi - w - GAP;
    }
  }
  if (p.cableHole) {
    // in the middle of a board when the top is made of boards, near the back and clear of apron and corner cleat
    const y = yo - 110, near = b.parts.filter((d) => d.name === 'Top board' && d.U[0] ** 2 > 0.9).map((d) => (Math.min(...d.lower.map((q) => q[1])) + Math.max(...d.lower.map((q) => q[1]))) / 2).sort((a, c) => Math.abs(a - y) - Math.abs(c - y))[0];
    const yh = near !== undefined && Math.abs(near) < B / 2 - 90 ? near : y;
    b.hole({ pos: [on ? -s * xi / 3 : 0, yh, H], dir: [0, 0, -1], d: 60, L: tt, label: 'cable hole Ø60 (with a cable grommet)' });
  }
  b.infoLine('Knee room', `${Math.round(free)} mm wide, ${Math.round(knee)} mm high`);
  if (knee < 620) b.message('warning', `Only ${Math.round(knee)} mm high for the knees (620–650 needed): choose a lower apron, a thinner top or a higher desk.`);
  b.step('Drill the cable hole with a hole saw from both sides, so the wood does not splinter, and round over the edge.');
  if (on) b.step('Drawer unit: build carcass, runner bearers and drawers as in the manual, and slide it under the desk against the legs.');
}
