// Bijzettafel: preset van de tafelfamilie (tafel.js).
import { makeTable } from './table.js';

export default makeTable({ // #41
  id: 'sideTable', name: 'Side table', sv: 'Sidobord', category: 'Living room',
  description: 'Simple side table with four legs and an apron, joined with corner blocks on the inside (glue and screws, nothing visible) or, as an option, with dowels and glue.',
  std: { length: 500, width: 500, height: 500, overhang: 20, leg: '45x45', apron: '21x69', lowerBoard: true, topSection: '21x118' },
  range: { length: [350, 1400], width: [300, 800], height: [300, 800] }, maxOverhang: 80,
});
