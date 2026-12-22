// TV-meubel: lage kast uit de kastfamilie (kast.js), standaard massief vuren
// (staanders, draaglatten, legplanken van planken, achterwand van verticale planken).
// Plaatmateriaal (limfog/multiplex met pocket holes) blijft als optie beschikbaar.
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
