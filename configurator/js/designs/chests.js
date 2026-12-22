// Presets van de kistfamilie (zie kist.js).
import { makeChest } from './chest.js';

export const cushionChest = makeChest({ // #25
  id: 'cushionChest', name: 'Cushion box / garden chest', sv: 'Dynbox', category: 'Garden & patio', outside: true, sitting: true,
  description: 'Storage chest for garden cushions; the lid is strong enough to sit on. Slatted bottom for ventilation.',
  std: { length: 1200, width: 600, height: 600, board: '28x120', handles: 'handle' },
  range: { length: [600, 2000], width: [400, 800], height: [300, 800] },
});

export const toyChest = makeChest({ // #75
  id: 'toyChest', name: 'Toy chest', sv: 'Leksakslåda', category: 'Bedroom & kids\' room',
  description: 'Toy chest with lid, also usable as a small bench.', sitting: true,
  std: { length: 800, width: 450, height: 450, board: '21x118', handles: 'handHole' },
  range: { length: [500, 1200], width: [300, 600], height: [250, 600] },
  safety: 'Children: the lid stays are soft-close (lid support), so the lid does not fall on fingers; leave a gap or drill ventilation holes.',
});

export const woodChest = makeChest({ // #27-klein / #84
  id: 'storageChest', name: 'Storage chest (shed/patio)', sv: 'Förvaringslåda', category: 'Storage', outside: true,
  description: 'Simple chest for firewood, outdoor toys or tools.',
  std: { length: 900, width: 500, height: 500, board: '22x95', handles: 'handle' },
  range: { length: [400, 1600], width: [300, 800], height: [200, 800] },
});

export const storageBench = makeChest({ // #16
  id: 'storageBench', name: 'Storage bench', sv: 'Förvaringsbänk', category: 'Garden & patio', outside: true, sitting: true,
  description: 'Bench at seat height with a hinged lid: cushions and garden things underneath. Set against a wall with cushions on top as a backrest.',
  std: { length: 1400, width: 450, height: 450, board: '28x120', handles: 'none' },
  range: { length: [800, 2000], width: [380, 550], height: [400, 480] },
});

export const storageBox = makeChest({ // #68
  id: 'storageBox', name: 'Small storage box / bread bin', sv: 'Förvaringslåda / brödlåda', category: 'Kitchen & dining',
  description: 'Small box with a hinged lid for bread, scarves or toys. Planed pine.',
  std: { length: 450, width: 320, height: 240, board: '21x118', handles: 'handHole' },
  range: { length: [360, 700], width: [300, 450], height: [200, 400] },
});

/** De ontwerpen in dit bestand (voor het register in index.js). */
export const designs = [cushionChest, toyChest, woodChest, storageBench, storageBox];
