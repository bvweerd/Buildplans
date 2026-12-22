// Presets van rekken, stellingen en ladders (zie stelling.js en ladder.js).
import { makeRack } from './rack.js';
import { makeLadder } from './ladder.js';

export const storageRack = makeRack({ // #80
  id: 'storageRack', name: 'Storage shelving (shed/cellar)', sv: 'Förrådshylla', category: 'Workshop',
  description: 'Sturdy shelving for boxes, paint and tools. Middle frame for wide shelving.',
  std: { width: 1200, height: 1800, depth: 500, shelfBoards: 5, board: '22x145', upright: '45x70', lowest: 100 },
  range: { width: [500, 3000], height: [600, 2400], depth: [300, 700] }, loadPerM: 0.5, loadName: '50 kg per metre',
});

export const shoeRackOutside = makeRack({ // #30
  id: 'bootRack', name: 'Outdoor boot/shoe rack', sv: 'Skohylla utomhus', category: 'Garden & patio', outside: true,
  description: 'Low rack by the front door for boots and shoes; slatted shelves so water drains away.',
  std: { width: 800, height: 500, depth: 300, shelfBoards: 2, board: '28x70', upright: '45x45', lowest: 60 },
  range: { width: [400, 1600], height: [300, 900], depth: [250, 400], shelfBoards: 4 }, loadPerM: 0.1, loadName: 'boots',
});

export const firewoodRack = makeRack({ // #28
  id: 'firewoodRack', name: 'Indoor firewood rack', sv: 'Vedställ', category: 'Living room',
  description: 'Firewood rack next to the stove: sides with rails so nothing falls out, top for kindling and matches.', sideRails: true,
  std: { width: 600, height: 900, depth: 350, shelfBoards: 2, board: '21x95', upright: '45x45', lowest: 60, finish: 'furnitureOil' },
  range: { width: [400, 1200], height: [500, 1400], depth: [250, 450], shelfBoards: 3 }, loadPerM: 1.0, loadName: 'firewood 100 kg/m',
});

export const woodRack = makeRack({ // #82
  id: 'offcutRack', name: 'Timber offcut rack', sv: 'Virkesställ', category: 'Workshop',
  description: 'Long shelving for boards and offcuts in the workshop.',
  std: { width: 2400, height: 1500, depth: 450, shelfBoards: 4, board: '45x95', upright: '45x95', lowest: 100 },
  range: { width: [1200, 3600], height: [800, 2400], depth: [300, 600] }, loadPerM: 1.0, loadName: 'wood 100 kg/m', maxField: 900,
});

export const ladderShelf = makeLadder({ // #48
  id: 'ladderShelf', name: 'Ladder shelf', sv: 'Stegehylla', category: 'Living room', kind: 'shelf',
  description: 'Leaning rack against the wall, with shelves getting shallower towards the top.',
  std: { height: 1800, width: 600, corner: 15, treads: 5, stile: '45x70', board: '21x118' },
  range: { height: [1000, 2200], width: [400, 900] },
});

export const towelLadder = makeLadder({ // #88
  id: 'towelLadder', name: 'Towel ladder', sv: 'Handdukssteg', category: 'Bathroom & sauna', kind: 'rung',
  description: 'Decorative ladder with round-rod rungs for towels or blankets. Finish with varnish (moisture).',
  std: { height: 1700, width: 450, corner: 10, treads: 5, stile: '21x69' },
  range: { height: [1000, 2000], width: [300, 700], treads: 8 },
});

export const plantSteps = makeLadder({ // #23
  id: 'plantSteps', name: 'Plant stand / étagère', sv: 'Blomtrappa', category: 'Garden & patio', kind: 'shelf', outside: true,
  description: 'Stepped rack against a wall or fence for pot plants; bottom shelf the deepest.',
  std: { height: 1200, width: 800, corner: 22, treads: 4, stile: '45x95', board: '28x120' },
  range: { height: [800, 1800], width: [500, 1400], treads: 6 },
});

/** De ontwerpen in dit bestand (voor het register in index.js). */
export const designs = [storageRack, shoeRackOutside, firewoodRack, woodRack, ladderShelf, towelLadder, plantSteps];
