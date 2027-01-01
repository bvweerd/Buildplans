// Rolling stand for a bench machine (planer, bandsaw, drill press, mitre saw): the working table on braked castors, made as wide
// as the machine needs to stay upright.
import { castorBolsters, ON_BOLSTERS } from '../../blocks/castor.js';
import { finishParameter, number } from '../../blocks/parameters.js';
import { boxShape } from '../../blocks/roundShape.js';
import { SLOTS, workTable } from '../../blocks/workTable.js';

export default {
  id: 'machineStand', name: 'Rolling stand for a machine', sv: 'Rullvagn för maskin', category: 'Workshop', outside: false,
  description: 'Heavy stand on four braked castors for a bench machine such as a planer, bandsaw or drill press: roll it out to work and back against the wall, with a shelf for its accessories.',
  parameters: [
    number('length', 'Length', 500, 1000, 700, { hint: 'foot of the machine + 100 mm' }), number('width', 'Width', 450, 750, 600, { hint: 'wider = steadier' }),
    number('height', 'Height', 500, 900, 600, { hint: 'bed of the machine at 900–1000 mm' }),
    { id: 'castors', label: 'On castors with brake', group: 'Options', type: 'tick', defaultValue: true },
    { id: 'load', label: 'Weight of the machine', group: 'Load', type: 'number', unit: 'kg', min: 20, max: 200, step: 5, defaultValue: 60 },
    number('machineHeight', 'Height of the machine', 300, 1000, 500, { group: 'Load', hint: 'for the check against tipping' }),
    finishParameter('furnitureOil'),
  ],
  groups: () => ['structural', 'planed', 'batten'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const OV = 20, X = p.length / 2 - OV, Y = p.width / 2 - OV, H = p.height, z0 = p.castors ? ON_BOLSTERS : 0, hm = p.machineHeight;
    const T = workTable(b, { X, Y, H, top: '45x95', over: OV, shelf: 110, z0, name: 'Top', remark: undefined });
    if (p.castors) castorBolsters(b, { X, Y, ...T.legs });
    boxShape(b, 'Machine (example)', [-X + 60, -Y + 60, H], [X - 60, Y - 60, H + hm], '#9aa5ad', { seeThrough: 0.35 });
    const own = 25, arm = T.legs.v - (p.castors ? 35 : -35), kg = own + p.load;      // a castor turned inwards stands 35 mm in
    b.tilt({ name: 'pushing a board through the machine (10 kg)', P: 100, armLoad: H + hm / 2, armWeight: arm, kg, advice: 'Make the stand wider or lower, or screw a wider foot under it.' });
    if (p.castors) b.tilt({ name: 'pushed sideways over a threshold', P: 0.1 * 9.81 * kg, armLoad: H + hm * 0.5, armWeight: arm, kg, advice: 'Make the stand wider or lower.' });
    b.bending({ name: 'Bearers under the machine', L: 2 * T.yi, t: 45, w: 70, n: 2, P: p.load * 9.81 * 1.3, duration: 'long' });
    b.infoLine('Outside dimension (W × D × H)', `${p.length} × ${p.width} × ${H} mm`);
    b.infoLine('Bed of the machine', `± ${H + hm / 2} mm above the floor when it is halfway up the machine`);
    if (p.castors) b.infoLine('Castors', `4 × Ø100 with brake; ± ${Math.round(kg / 3)} kg per castor when only three touch the floor`);
    b.message('info', 'Bolt the machine through the top with large washers underneath; never let it stand loose. Put a rubber mat of 5 mm between them against noise.');
    b.message('info', 'Put all brakes on before you switch the machine on. Roll it with the shelf loaded, never by pulling at the machine, and unplug it first.');
    b.size('front', [-X - OV, 0, 0], [X + OV, 0, 0], 'h', 'lower', 0);
    b.size('front', [-X - OV, 0, 0], [-X - OV, 0, H], 'v', 'left', 0);
    b.size('side', [0, -Y - OV, 0], [0, Y + OV, 0], 'h', 'lower', 0);
    b.step('Cut the legs and rails; drill the bolt holes in the long rails and legs together. Bolt them, screw the end rails on and check the diagonals.');
    b.step('Screw the bearers between the long rails, tops flush, and the shelf on its cleats.');
    b.step('Glue the top boards on edge-straight joints and plane the panel flat.');
    b.step(SLOTS);
    if (p.castors) b.step('Turn the stand over, screw a bolster flat under each pair of legs (pre-drill Ø4 into the end grain) and a castor under it, straight below every leg.');
    b.step('Mark the holes of the machine on the top, drill through and bolt it down.');
  },
};
