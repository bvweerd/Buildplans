// Presets of the table family (see table.js). Numbers (#n) are the old list of ideas (in the git history).
import { makeTable } from './table.js';

const seat = { P: 1000, name: 'person of 100 kg' };

export const coffeeTable = makeTable({ // #43
  id: 'coffeeTable', name: 'Coffee table', sv: 'Soffbord', category: 'Living room',
  description: 'Low table for the sofa, with a lower shelf for magazines and games.',
  std: { length: 1100, width: 600, height: 420, overhang: 25, leg: '70x70', apron: '21x95', lowerBoard: true },
  range: { length: [700, 1600], width: [400, 900], height: [300, 550] },
});

export const diningTable = makeTable({ // #61
  id: 'diningTable', name: 'Dining table', sv: 'Matbord', category: 'Kitchen & dining',
  description: 'Sturdy dining table with a glued top of 45 mm structural timber and a heavy apron.',
  std: { length: 1800, width: 900, height: 750, overhang: 60, leg: '95x95', apron: '45x95', connection: 'brackets', topType: 'glued', topSection: '45x145', topDirection: 'length' },
  range: { length: [1000, 2700], width: [700, 1100], height: [700, 780] },
  maxOverhang: 150, load: { P: 1000, name: 'leaning / sitting on the edge' },
  info: (p, L) => [['Seats', `${2 * Math.max(1, Math.floor((L - 200) / 600)) + (p.width >= 850 ? 2 : 0)} people`]],
});

export const kidsTable = makeTable({ // #76
  id: 'kidsTable', name: 'Children\'s table', sv: 'Barnbord', category: 'Bedroom & kids\' room',
  description: 'Low table for children (3–8 years). Use a child-friendly finish (e.g. hardwax oil EN 71-3).',
  std: { length: 800, width: 550, height: 500, overhang: 20, leg: '45x45', apron: '21x69' },
  range: { length: [500, 1200], width: [400, 800], height: [400, 600] },
  heightHint: '3–5 years ± 460, 6–8 years ± 550', load: { P: 500, name: 'child of 50 kg' },
});

export const barTable = makeTable({ // #17
  id: 'barTable', name: 'Outdoor bar table', sv: 'Barbord utomhus', category: 'Garden furniture', outside: true,
  description: 'Tall bar table for the patio, with a lower shelf as footrest or for bottles.',
  std: { length: 1200, width: 600, height: 1050, overhang: 40, topSection: '34x145', leg: '70x70', apron: '45x95', lowerBoard: true },
  range: { length: [600, 2000], width: [400, 800], height: [900, 1150] },
  lowerBoardLabel: 'Lower shelf (footrest)', lowerBoardHeight: 300, load: { P: 800, name: 'leaning with 80 kg' },
});

export const gardenTable = makeTable({ // #4
  id: 'gardenTable', name: 'Garden table', sv: 'Trädgårdsbord', category: 'Garden furniture', outside: true,
  description: 'Free-standing garden table for chairs or benches, with a top of decking boards with gaps.',
  std: { length: 1600, width: 800, height: 740, overhang: 40, leg: '70x70', apron: '45x95', topType: 'boards', topSection: '28x145', topDirection: 'width' },
  range: { length: [900, 2600], width: [600, 1000], height: [700, 780] },
  load: { P: 1000, name: 'leaning / sitting on the top' },
});

export const stoolInside = makeTable({ // #53
  handHole: true, id: 'stool', name: 'Stool / step', sv: 'Pall', category: 'Living room',
  description: 'Sturdy stool to sit on; up to 45 cm high also a step to stand on (kitchen, bathroom).', sitting: true,
  std: { length: 400, width: 300, height: 450, overhang: 15, leg: '45x45', apron: '21x69', topSection: '21x95' },
  range: { length: [300, 600], width: [250, 450], height: [200, 650] }, load: seat,
  na: (p, b) => { if (p.height > 450) b.message('info', 'This stool is for sitting only. To stand on it, make it at most 450 mm high.'); },
});

export const stoolOutside = makeTable({ // #19
  handHole: true, id: 'outdoorStool', name: 'Outdoor stool / footstool', sv: 'Pall utomhus', category: 'Garden furniture', outside: true, sitting: true,
  description: 'Stool or footrest for the terrace, made of decking boards.',
  std: { length: 500, width: 400, height: 400, overhang: 20, leg: '70x70', apron: '45x70', topType: 'boards', topSection: '28x120', topDirection: 'length' },
  range: { length: [350, 800], width: [300, 600], height: [250, 480] }, load: seat,
});

export const footstool = makeTable({ // #54
  id: 'footstool', name: 'Footstool', visible: 'upper', sv: 'Fotpall', category: 'Living room', sitting: true,
  description: 'Low footstool; optionally with a loose seat cushion on top.',
  std: { length: 550, width: 380, height: 380, overhang: 15, leg: '45x45', apron: '21x69', topType: 'glued', topSection: '21x118', topDirection: 'length' },
  range: { length: [350, 900], width: [300, 600], height: [250, 450] }, load: seat,
});

export const benchWithoutBack = makeTable({ // #5
  id: 'backlessGardenBench', name: 'Garden bench without backrest', sv: 'Bänk utan ryggstöd', category: 'Garden furniture', outside: true, sitting: true,
  description: 'Simple bench without backrest, e.g. at a garden table or along a wall.',
  std: { length: 1500, width: 445, height: 440, overhang: 30, leg: '70x70', apron: '45x95', topType: 'boards', topSection: '45x145', topDirection: 'length' },
  range: { length: [800, 2400], width: [280, 450], height: [400, 480] }, load: seat,
});

export const diningBench = makeTable({ // #62
  id: 'diningBench', name: 'Dining bench', sv: 'Matbänk', category: 'Kitchen & dining', sitting: true,
  description: 'Bench without backrest for the dining table: length ± table length − 200 mm.',
  std: { length: 1600, width: 340, height: 450, overhang: 25, leg: '45x70', apron: '21x95', topType: 'glued', topSection: '21x118', topDirection: 'length' },
  range: { length: [800, 2500], width: [280, 420], height: [420, 480] }, load: seat,
});

export const hallBench = makeTable({ // #56
  id: 'hallBench', name: 'Hall bench with shoe rack', sv: 'Hallbänk med skohylla', category: 'Storage',
  description: 'Hall bench to sit on while putting on shoes, with a shoe rack underneath.', sitting: true,
  std: { length: 900, width: 350, height: 460, overhang: 15, leg: '45x45', apron: '21x69', lowerBoard: true, topSection: '21x118' },
  range: { length: [600, 1600], width: [280, 420], height: [420, 500] }, lowerBoardLabel: 'Shoe rack underneath', lowerBoardHeight: 60, load: seat,
});

export const plantTable = makeTable({ // #52
  id: 'plantTable', name: 'Indoor plant table', sv: 'Blombord', category: 'Living room',
  description: 'Tall narrow plant table for in front of the window. Finish with varnish against water rings.',
  std: { length: 700, width: 350, height: 700, overhang: 15, leg: '45x45', apron: '21x69', lowerBoard: true, finish: 'lacquer' },
  range: { length: [400, 1400], width: [250, 500], height: [500, 900] },
});

export const pottingBench = makeTable({ // #24
  id: 'pottingBench', name: 'Potting table', sv: 'Planteringsbord', category: 'Kitchen garden', outside: true,
  description: 'Work table for potting plants, at working height, with a lower shelf for pots and bags of soil.',
  std: { length: 1200, width: 600, height: 900, overhang: 30, leg: '70x70', apron: '45x95', lowerBoard: true, topType: 'boards', topSection: '28x120', topDirection: 'width' },
  range: { length: [800, 2000], width: [450, 800], height: [800, 1000] }, load: { P: 800, name: 'bag of soil 40 kg ×2' },
});

export const skiWaxBench = makeTable({ // #94
  feet: 500, id: 'skiWaxBench', name: 'Ski waxing bench', sv: 'Vallabänk', category: 'Workshop', lowerBoard: true,
  description: 'Narrow, sturdy workbench for waxing and sharpening skis: at working height, with a lower shelf for iron and wax. Screw a ski vice (vallabock) onto it.',
  std: { length: 1300, width: 300, height: 850, overhang: 30, leg: '70x70', apron: '45x95', topType: 'boards', topSection: '45x145', topDirection: 'length', lowerBoard: true, finish: 'none' },
  range: { length: [900, 2000], width: [250, 450], height: [750, 950] },
  info: () => [['Tip', 'ski vice (vallabock) with 2 screws on the top; rubber mat against slipping']],
});

export const grillTable = makeTable({ // #31
  id: 'grillTable', name: 'Grill table / outdoor kitchen worktop', sv: 'Grillbord', category: 'Yard & outdoor living', outside: true,
  description: 'Work table next to the barbecue: worktop height, lower shelf for charcoal and dishes. Hooks on the short side for the grill tools.',
  std: { length: 1200, width: 600, height: 900, overhang: 30, leg: '70x70', apron: '45x95', topType: 'boards', topSection: '28x145', topDirection: 'length', lowerBoard: true },
  range: { length: [600, 2000], width: [400, 800], height: [800, 950] },
  na: (p, b, { xo, yo, py, hp }) => {
    const n = Math.max(2, Math.min(4, Math.floor((2 * (yo - py)) / 90))), w = yo - py - 45;
    for (let i = 0; i < n; i++) b.hardware({ id: 'hookSmall', pos: [xo - 5, -w + (i * 2 * w) / (n - 1), hp - 50], n: [1, 0, 0], as: [0, 0, 1], size: [60, 20, 3], label: 'hook for the grill tools' });
  },
  lastStep: 'Screw the hooks for the grill tools on the short apron.',
  info: () => [['Note', 'do not place directly next to the grill (± 50 cm distance); hot pans on a trivet']],
});

export const scaffoldBench = makeTable({ // #39
  id: 'scaffoldBench', name: 'Jetty bench', sv: 'Bryggbänk', category: 'Garden furniture', outside: true, sitting: true,
  description: 'Heavy bench for the jetty or the beach: thick boards, posts of 95 × 95. On a jetty, fix with angle brackets against wind and ice.',
  std: { length: 1500, width: 445, height: 450, overhang: 30, leg: '95x95', apron: '45x120', topType: 'boards', topSection: '45x145', topDirection: 'length', finish: 'none' },
  range: { length: [800, 2400], width: [300, 600], height: [400, 480] }, load: { P: 1000, name: 'person of 100 kg' },
  na: (p, b) => b.article('bracket70', 4, 'to screw the legs to the jetty boards; stainless ones with salt water', { withPlace: true }),
  info: () => [['Fixing', '4 angle brackets on the jetty boards (stainless with salt water)']],
});

export const kitchenTrolley = makeTable({ // #64
  id: 'kitchenTrolley', name: 'Kitchen trolley / island on wheels', sv: 'Köksvagn', category: 'Kitchen & dining', wheels: true, lowerBoardHeight: 220,
  description: 'Mobile worktop of glued spruce (chopping-block thick), with a lower shelf for pans. Two wheels with brake.',
  std: { length: 800, width: 500, height: 900, overhang: 40, leg: '45x70', apron: '21x95', topType: 'glued', topSection: '45x95', topDirection: 'length', lowerBoard: true },
  range: { length: [500, 1400], width: [400, 700], height: [800, 950] },
  info: () => [['Board', 'finish with cooking oil (food-safe); do not varnish if you cut on it']],
});

export const designs = [coffeeTable, diningTable, kidsTable, barTable, gardenTable, stoolInside, stoolOutside, footstool, benchWithoutBack, diningBench, hallBench, plantTable, pottingBench, skiWaxBench, grillTable, scaffoldBench, kitchenTrolley];
