// Parcel box by the front door: a small cabinet with one door, its floor at a height you need not stoop for, and a sloping roof. The
// courier opens it, puts the parcel in and pushes it shut: a night latch locks it. You open it with a key, and whoever is inside with the knob.
import { finishParameter, fixMatParameter, number, speciesParameter, WOOD_OUTSIDE_PANEL } from '../../blocks/parameters.js';
import { boxShape } from '../../blocks/roundShape.js';
import { cabinetBase, cabinetFront, cabinetGeometry, cabinetRoof } from '../../blocks/yardCabinet.js';

const T = 22;

export default {
  id: 'parcelBox', name: 'Parcel box with a lock', sv: 'Paketlåda med lås', category: 'Yard & outdoor living', outside: true,
  description: 'Lockable box beside the front door for parcels when nobody is at home: dry, off the ground, and the lock snaps shut behind the courier.',
  parameters: [
    number('width', 'Width', 600, 900, 700), number('depth', 'Depth', 450, 600, 500),
    number('height', 'Clear height of the door opening', 450, 800, 600, { hint: 'measure the largest parcel you usually get' }),
    number('floor', 'Floor above the ground', 250, 600, 400, { step: 50 }),
    speciesParameter(WOOD_OUTSIDE_PANEL), fixMatParameter('hotDipGalvanised'), finishParameter('linseedPaint'),
  ],
  groups: (p) => WOOD_OUTSIDE_PANEL[p.material].groups,
  fixMat: (p) => p.fixMat,
  build(p, b) {
    const k = { b, p, ...cabinetGeometry({ width: p.width, depth: p.depth, height: p.height, floor: p.floor - 45 - T }) }, { X, yv, ya, zT, DECK } = k;
    cabinetBase(k, { legs: 80 });
    const { xi } = cabinetFront(k, { lock: 'latch' });
    cabinetRoof(k);
    boxShape(b, 'Parcel (for scale)', [-170, yv + 60, DECK + 1], [170, ya - 40, DECK + 200], '#c49a62');
    b.wallAnchor({ side: 1, xs: [-X + 100, X - 100], explanation: 'fixes the box to the house wall: it cannot be carried off or blown over' });
    b.infoLine('Outside dimension (W × D × H)', `${p.width} × ${p.depth} × ${Math.round(zT(ya + T) + 25)} mm`);
    b.infoLine('Door opening', `${Math.round(2 * xi)} × ${p.height} mm`);
    b.infoLine('Inside (W × D)', `${2 * X} × ${Math.round(ya - yv)} mm`);
    b.message('info', 'Leave the door resting against the latch, with a note: put the parcel in and push the door until it clicks. Tell the carriers as well, in the delivery instructions of your order.');
    b.message('info', 'The box keeps a passer-by out, not a burglar: no medicine, no jewellery, nothing that freezes.');
    b.message('info', 'A small child fits in this box, so the latch opens from inside with its knob, without a key. Do not block the knob and do not add a padlock. Stick luminous tape on the knob, show the children how it works and try it twice a year.', 'parcelBox.child');
    b.message('info', 'Write the house number on the door, and keep the path to it free of snow.');
    b.size('front', [-X - T, 0, 0], [X + T, 0, 0], 'h', 'lower', 0);
    b.size('front', [-X - T, 0, 0], [-X - T, 0, Math.round(zT(yv))], 'v', 'left', 0);
    b.size('front', [X - 73, 0, DECK], [X - 73, 0, DECK + p.height], 'v', 'right', 0);
    b.size('side', [0, yv - 2 * T, 0], [0, ya + T, 0], 'h', 'lower', 0);
    b.step('Cut the posts and the rails; saw the tops of the posts and the sloping side rails at 8°. Make two side frames and join them with the front and rear rails.');
    b.step('Screw the boards on from inside and lay the floor boards with 3 mm between them, so water from a wet parcel runs out.');
    b.step('Glue up the door stiles and the head board in two layers, the front layer 20 mm back from the opening: the door frame closes against the back one. Screw them on from inside. Make the door flat on the floor and hang it with 3 mm play.');
    b.step('Screw on the roof boards, glue the EPDM and fit the drip edge. Paint everything, the end grain twice.');
    b.step('Stand the box on two paving slabs against the wall, level it and fix both brackets to the wall. Fit the night latch: the cylinder through the door, the case with the knob on the inside and the keeper on the back of the stile. Try it from inside.');
  },
};
