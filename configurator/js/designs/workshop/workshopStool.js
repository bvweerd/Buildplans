// Workshop stool: the stool of the table family, as high as a workbench asks, with a shelf low between the legs.
import { makeTable } from '../table.js';

export default makeTable({
  handHole: true, id: 'workshopStool', name: 'Workshop stool', sv: 'Verkstadspall', category: 'Workshop', sitting: true, maxOverhang: 25,
  description: 'Sturdy stool for the workbench: high enough for fine work, with a shelf between the legs for your feet or a tray of tools, and a hand hole to move it.',
  std: { length: 400, width: 380, height: 600, overhang: 10, leg: '45x45', apron: '21x95', topType: 'glued', topSection: '21x118', topDirection: 'length', lowerBoard: true },
  range: { length: [360, 500], width: [360, 500], height: [450, 700] },
  heightHint: 'workbench of 900 mm: 600–650; low assembly table: 450', lowerBoardLabel: 'Shelf for feet or tools', lowerBoardHeight: 170, load: { P: 1000, name: 'person 100 kg' },
});
