// TV unit: low cabinet from the cabinet family (cabinet.js), solid pine by default (posts, support laths, shelves of boards, back of vertical
// boards). Sheet material (limfog/plywood with pocket holes) stays available as an option.
import { makeCabinet } from './cabinet.js';

export default makeCabinet({ // #45
  id: 'tvUnit', name: 'TV bench', sv: 'TV-bänk', category: 'Living room',
  description: 'Low, wide cabinet for TV and equipment: open compartments, back panel with cable hole, on short legs. Standard solid spruce; sheet material also works.',
  std: { width: 1600, height: 520, depth: 400, columns: 3, rows: 2, underside: 'legs', legHeight: 120, shelf: '21x118' },
  range: { width: [800, 2400], height: [300, 750], depth: [250, 600], columns: 6, rows: 3 },
  cableHole: true,
  loadPerM: 0.3, loadName: 'equipment (30 kg/m)',
  info: (p) => [['Cables', p.backWall ? 'drill a cable hole Ø60 in the back panel behind every compartment with equipment' : 'open back: cables can pass straight through']],
});
