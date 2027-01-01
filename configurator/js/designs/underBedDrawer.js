// Drawers on castors under a bed, made to fit under the side beam of the bed frame of this site or any other bed.
import { axes } from '../blocks/basis.js';
import { insideHeight, rollDrawer } from '../blocks/rollDrawer.js';
import { finishParameter, number } from '../blocks/parameters.js';

const AIR = 10, MIN_H = 150, MAX_H = 300, LOAD = 25;

export default {
  id: 'underBedDrawer', name: 'Under-bed drawer on castors', sv: 'Sänglåda på hjul', category: 'Bedroom & kids\' room', outside: false,
  description: 'Shallow drawer on low castors for under the bed, with a grip hole and an optional loose lid against dust. The height follows from the bed.',
  parameters: [
    { id: 'bed', label: 'Under which bed', group: 'Layout', type: 'choice', defaultValue: 'bedFrame', options: [{ value: 'bedFrame', label: 'The bed frame with slatted base of this site' }, { value: 'other', label: 'Another bed: I measure the clear height' }] },
    number('bedHeight', 'Height of top of slats of that bed', 250, 450, 350, { isVisible: (p) => p.bed === 'bedFrame', hint: 'the same figure as in the settings of the bed' }),
    number('clearance', 'Clear height under the bed', 160, 400, 250, { isVisible: (p) => p.bed === 'other', hint: 'floor to the underside of the lowest rail' }),
    number('length', 'Length of one drawer', 500, 1200, 900),
    number('depth', 'Depth', 400, 800, 550),
    { id: 'count', label: 'Drawers', group: 'Layout', type: 'number', min: 1, max: 3, step: 1, defaultValue: 2 },
    { id: 'lid', label: 'Loose lid', group: 'Options', type: 'tick', defaultValue: true },
    finishParameter('furnitureOil'),
  ],
  groups: () => ['planed', 'structural'],
  fixMat: () => 'galvanised',
  build(p, b) {
    // the side beams of the bed frame are 145 high and stick out 40 above the slats
    const clear = p.bed === 'bedFrame' ? p.bedHeight + 40 - 145 : p.clearance;
    let Ht = Math.floor((clear - AIR) / 5) * 5;
    if (Ht < MIN_H) { b.message('error', `Only ${clear} mm under the bed: a drawer on castors needs at least ${MIN_H + AIR} mm. Raise the slats of the bed or use flat boxes.`); b.abort(); return; }
    Ht = Math.min(Ht, MAX_H);
    let inside;
    const W = p.count * p.length + (p.count - 1) * 20;
    for (let i = 0; i < p.count; i++) {
      if (i) b.newUnit();
      ({ inside } = rollDrawer(b, axes(b, { o: [-W / 2 + i * (p.length + 20), -p.depth / 2, 0] }), { L: p.length, D: p.depth, Ht, lid: p.lid }));
    }
    b.bending({ name: `Drawer bottom (${LOAD} kg)`, L: Math.min(inside[0], inside[1]), t: 9, w: Math.max(inside[0], inside[1]), P: 0.625 * LOAD * 9.81, E: 6000, fmd: 12, duration: 'long' });
    if (p.bed === 'bedFrame' && W > 1860) b.message('warning', `${p.count} drawers of ${p.length} mm are longer than the free side of a 200 cm bed (± 1860 mm between the legs): make them shorter or fewer.`);
    if (p.bed === 'bedFrame' && p.depth > 560) b.message('info', 'A bed of 120 cm or wider has legs under the middle: there the drawer can be at most 560 mm deep.');
    b.size('front', [-W / 2, 0, Ht], [-W / 2 + p.length, 0, Ht], 'h', 'upper', 0);
    if (p.count > 1) b.size('front', [-W / 2, 0, Ht], [W / 2, 0, Ht], 'h', 'upper', 1);
    b.size('front', [-W / 2, 0, 0], [-W / 2, 0, Ht], 'v', 'left', 0);
    b.size('side', [0, -p.depth / 2, Ht], [0, p.depth / 2, Ht], 'h', 'upper', 0);
    b.infoLine('Outside dimension (L × D × H)', `${p.length} × ${p.depth} × ${Ht} mm`);
    b.infoLine('Fits under the bed', `${clear} mm clear, ${clear - Ht} mm to spare`);
    b.infoLine('Inside, each drawer', `${Math.round(inside[0])} × ${Math.round(inside[1])} × ${Math.round(inside[2])} mm`);
    if (inside[2] < 100) b.message('info', `Only ${Math.round(insideHeight(Ht, p.lid))} mm inside: a higher bed gives more room.`);
    b.step('Measure the clear height under your bed at several places before you cut: floors are rarely level.');
    b.step('Cut the boards, cleats and posts. Glue the boards of the walls edge to edge and saw the grip hole in the front.');
    b.step('Screw the cleats flat inside the four walls, flush with each other. Stand the walls up, lay the bottom on the cleats (check for square) and screw and glue it from above: it holds the walls together.');
    b.step('Then glue the four corner posts in the corners on top of the bottom and screw them to the walls from inside: with the posts in, the bottom no longer fits. Screw the four castors under the end cleats.');
  },
};
