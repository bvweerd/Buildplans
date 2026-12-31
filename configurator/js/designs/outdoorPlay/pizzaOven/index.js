// Stand for a pizza oven outdoors: a light one with loose concrete slabs in the top for a portable oven, or a heavy one with a
// cast concrete slab on joists and double beams for a dome oven of refractory concrete.
import { number, finishParameter, fixMatParameter } from '../../../blocks/parameters.js';
import { portableStand } from './portable.js';
import { heavyStand } from './heavy.js';

const heavy = (p) => p.oven === 'masonry', light = (p) => p.oven !== 'masonry';

export default {
  id: 'pizzaOvenStand', name: 'Stand for a pizza oven', sv: 'Pizzaugnsbord', category: 'Yard & outdoor living', outside: true,
  description: 'Sturdy table for a pizza oven in the garden: the oven stands on concrete, the dough and the peel on a wooden shelf beside it and the firewood below. For a portable gas or pellet oven, or for a heavy dome oven.',
  parameters: [
    { id: 'oven', label: 'Kind of oven', group: 'Layout', type: 'choice', defaultValue: 'portable', options: [{ value: 'portable', label: 'portable oven on gas, pellets or wood, up to 80 kg' }, { value: 'masonry', label: 'dome oven of refractory concrete, 400–900 kg' }] },
    number('ovenWidth', 'Width of the oven', 400, 900, 600, { isVisible: light, hint: 'most portable ovens 400–700 mm' }),
    number('height', 'Working height', 800, 1000, 900, { isVisible: light }),
    number('slabWidth', 'Width of the concrete slab', 1000, 1400, 1200, { step: 50, isVisible: heavy, hint: 'outside of the oven with insulation and render + 2 × 50 mm' }),
    number('slabDepth', 'Depth of the concrete slab', 1000, 1400, 1200, { step: 50, isVisible: heavy }),
    number('hearth', 'Top of the concrete slab', 900, 1100, 1000, { isVisible: heavy, hint: 'the oven floor comes ± 100 mm higher' }),
    { id: 'ovenKg', label: 'Weight of the finished oven', group: 'Load', type: 'number', unit: 'kg', min: 400, max: 900, step: 50, defaultValue: 700, isVisible: heavy },
    number('shelfWidth', 'Width of the side shelf', 400, 700, 500, { step: 50 }),
    { id: 'sides', label: 'Side shelf', group: 'Layout', type: 'choice', defaultValue: 'right', options: [{ value: 'right', label: 'on the right' }, { value: 'both', label: 'on both sides' }], isVisible: light },
    { id: 'base', label: 'Stands on', group: 'Layout', type: 'choice', defaultValue: 'legs', options: [{ value: 'legs', label: 'legs' }, { value: 'castors', label: 'castors with brakes' }], isVisible: light },
    fixMatParameter('hotDipGalvanised'), finishParameter('none'),
  ],
  groups: (p) => (heavy(p) ? ['pressureTreated', 'deckingBoards'] : ['pressureTreated']),
  build(p, b) { if (heavy(p)) heavyStand(p, b); else portableStand(p, b); },
};
