// Varianten van bestaande ontwerpen met andere standaardwaarden/bereiken.
import picnicTable from './picnicTable.js';
import swingBench from './swingBench.js';
import { makeTable } from './table.js';

/** Kopie van een ontwerp met nieuwe id/naam en aangepaste parameters ({id: {standaard, min, max}}). */
function variant(basis, { id, name, sv = undefined, category = undefined, description = undefined, marketPrice = undefined }, modify) {
  return {
    ...basis, id, name, sv: sv ?? basis.sv, category: category ?? basis.category, description: description ?? basis.description, marketPrice,
    parameters: basis.parameters.map((p) => (modify[p.id] ? { ...p, ...modify[p.id] } : p)),
  };
}

export const kidsPicnicTable = variant(picnicTable, { // #2
  id: 'kidsPicnicTable', name: 'Children\'s picnic table', sv: 'Picknickbord för barn', category: 'Garden & patio',
  description: 'Smaller picnic table for children of 3–8 years.',
  marketPrice: { wording: 'Children\'s picnic table 91 cm (Nordic Play)', price: 771, source: 'Byggmax 2026-11-30' },
}, {
  length: { defaultValue: 1200, min: 900, max: 1600 }, topBoards: { defaultValue: 4 }, tableHeight: { defaultValue: 560, min: 450, max: 650 },
  seatHeight: { defaultValue: 300, min: 250, max: 380 }, overhang: { defaultValue: 150, min: 120, max: 250 }, topSection: { defaultValue: '28x120' }, legAngle: { defaultValue: 25 },
  personKg: { defaultValue: 40 },
});

export const crayfishTable = variant(picnicTable, { // #95
  id: 'crayfishParty', name: 'Crayfish party table (extra long)', sv: 'Långbord för kräftskiva', category: 'Seasonal & decoration',
  description: 'Extra-long picnic table for the crayfish party in August: 8–10 people.',
}, { length: { defaultValue: 2700 }, topBoards: { defaultValue: 5 } });

export const hangingSwing = variant(swingBench, { // #8
  id: 'hangingSwing', name: 'Hanging porch swing (no frame)', sv: 'Hängsoffa / verandagunga', category: 'Garden & patio',
  description: 'Just the swing bench, to hang from an existing beam of a veranda or pergola (beam must carry ± 400 kg).',
}, { withFrame: { defaultValue: false } });

export const loungeTable = makeTable({ // #12
  id: 'loungeTable', name: 'Outdoor lounge table', sv: 'Loungebord', category: 'Garden & patio', outside: true,
  description: 'Low table for the lounge sofa, with a lower shelf for cushions or magazines.',
  std: { length: 1100, width: 600, height: 380, overhang: 30, leg: '70x70', apron: '45x70', lowerBoard: true, topType: 'boards', topSection: '28x145', topDirection: 'length' },
  range: { length: [600, 1800], width: [400, 900], height: [300, 500] },
});

export const bathroomStool = makeTable({ // #87
  handHole: true, id: 'bathroomStool', name: 'Bathroom stool / shower bench', sv: 'Badrumspall', category: 'Bathroom & sauna', sitting: true,
  description: 'Slatted stool for bathroom or sauna; slats with gaps so water drains away. Finish with varnish or oil, stainless screws.',
  std: { length: 450, width: 330, height: 450, overhang: 10, leg: '45x45', apron: '21x69', topType: 'boards', topSection: '21x95', topDirection: 'width', finish: 'lacquer' },
  range: { length: [300, 900], width: [250, 450], height: [250, 550] }, load: { P: 1000, name: 'person of 100 kg' },
});

export const firePitBench = makeTable({ // #20
  id: 'firePitBench', name: 'Fire pit bench', sv: 'Bänk vid grillplatsen', category: 'Garden & patio', outside: true, sitting: true,
  description: 'Low, sturdy bench to set in a circle round the fire pit (make 3–6 of them).',
  std: { length: 1200, width: 340, height: 420, overhang: 25, leg: '70x70', apron: '45x95', topType: 'boards', topSection: '45x145', topDirection: 'length', finish: 'none' },
  range: { length: [600, 2000], width: [250, 400], height: [350, 460] }, load: { P: 1000, name: 'person of 100 kg' },
});

export const saunaVerandaTable = makeTable({ // #38
  id: 'saunaTable', name: 'Sauna porch table', sv: 'Bord för bastuverandan', category: 'Bathroom & sauna', outside: true,
  description: 'Small outdoor table for next to the sauna, made of decking boards.',
  std: { length: 800, width: 600, height: 720, overhang: 30, leg: '70x70', apron: '45x70', topType: 'boards', topSection: '28x120', topDirection: 'length' },
  range: { length: [500, 1400], width: [400, 800], height: [650, 760] },
});

/** De ontwerpen in dit bestand (voor het register in index.js). */
export const designs = [kidsPicnicTable, crayfishTable, hangingSwing, loungeTable, bathroomStool, firePitBench, saunaVerandaTable];
