// Varianten van bestaande ontwerpen met andere standaardwaarden/bereiken.
import picknicktafel from './picknicktafel.js';
import schommelbank from './schommelbank.js';
import { maakTafel } from './tafel.js';

/** Kopie van een ontwerp met nieuwe id/naam en aangepaste parameters ({id: {standaard, min, max}}). */
function variant(basis, { id, naam, sv = undefined, categorie = undefined, beschrijving = undefined, marktprijs = undefined }, wijzig) {
  return {
    ...basis, id, naam, sv: sv ?? basis.sv, categorie: categorie ?? basis.categorie, beschrijving: beschrijving ?? basis.beschrijving, marktprijs,
    parameters: basis.parameters.map((p) => (wijzig[p.id] ? { ...p, ...wijzig[p.id] } : p)),
  };
}

export const kinderpicknicktafel = variant(picknicktafel, { // #2
  id: 'kinderpicknicktafel', naam: 'Picknicktafel voor kinderen', sv: 'Picknickbord för barn', categorie: 'Tuin & terras',
  beschrijving: 'Kleinere picknicktafel voor kinderen van 3–8 jaar.',
  marktprijs: { omschrijving: 'Picknickbord för barn 91 cm (Nordic Play)', prijs: 771, bron: 'Byggmax 2026-11-30' },
}, {
  lengte: { standaard: 1200, min: 900, max: 1600 }, bladPlanken: { standaard: 4 }, tafelhoogte: { standaard: 560, min: 450, max: 650 },
  zithoogte: { standaard: 300, min: 250, max: 380 }, overstek: { standaard: 150, min: 120, max: 250 }, bladDoorsnede: { standaard: '28x120' }, pootHoek: { standaard: 25 },
  persoonKg: { standaard: 40 },
});

export const kraftskivatafel = variant(picknicktafel, { // #95
  id: 'kraftskiva', naam: 'Kräftskiva-tafel (extra lang)', sv: 'Långbord för kräftskiva', categorie: 'Seizoen & decoratie',
  beschrijving: 'Extra lange picknicktafel voor het kreeftenfeest in augustus: 8–10 personen.',
}, { lengte: { standaard: 2700 }, bladPlanken: { standaard: 5 } });

export const hangschommel = variant(schommelbank, { // #8
  id: 'hangschommel', naam: 'Hangende schommelbank (zonder frame)', sv: 'Hängsoffa / verandagunga', categorie: 'Tuin & terras',
  beschrijving: 'Alleen de schommelbank, om op te hangen aan een bestaande balk van een veranda of pergola (balk moet ± 400 kg dragen).',
}, { metFrame: { standaard: false } });

export const loungetafel = maakTafel({ // #12
  id: 'loungetafel', naam: 'Loungetafel buiten', sv: 'Loungebord', categorie: 'Tuin & terras', buiten: true,
  beschrijving: 'Lage tafel voor bij de loungebank, met onderplank voor kussens of tijdschriften.',
  std: { lengte: 1100, breedte: 600, hoogte: 380, overstek: 30, poot: '70x70', zarge: '45x70', onderplank: true, bladType: 'planken', bladDoorsnede: '28x145', bladRichting: 'lengte' },
  bereik: { lengte: [600, 1800], breedte: [400, 900], hoogte: [300, 500] },
});

export const badkamerkrukje = maakTafel({ // #87
  handgat: true, id: 'badkamerkrukje', naam: 'Badkamerkrukje / douchebank', sv: 'Badrumspall', categorie: 'Badkamer & sauna', zitten: true,
  beschrijving: 'Krukje van latten voor badkamer of sauna; latten met spleet zodat water wegloopt. Afwerken met lak of olie, RVS-schroeven.',
  std: { lengte: 450, breedte: 330, hoogte: 450, overstek: 10, poot: '45x45', zarge: '21x69', bladType: 'planken', bladDoorsnede: '21x95', bladRichting: 'breedte', afwerking: 'lack' },
  bereik: { lengte: [300, 900], breedte: [250, 450], hoogte: [250, 550] }, last: { P: 1000, naam: 'persoon van 100 kg' },
});

export const vuurplaatsbank = maakTafel({ // #20
  id: 'vuurplaatsbank', naam: 'Bankje voor de vuurplaats', sv: 'Bänk vid grillplatsen', categorie: 'Tuin & terras', buiten: true, zitten: true,
  beschrijving: 'Lage, stevige bank om in een kring rond de vuurplaats te zetten (maak er 3–6).',
  std: { lengte: 1200, breedte: 340, hoogte: 420, overstek: 25, poot: '70x70', zarge: '45x95', bladType: 'planken', bladDoorsnede: '45x145', bladRichting: 'lengte', afwerking: 'geen' },
  bereik: { lengte: [600, 2000], breedte: [250, 400], hoogte: [350, 460] }, last: { P: 1000, naam: 'persoon van 100 kg' },
});

export const saunaverandatafel = maakTafel({ // #38
  id: 'saunatafel', naam: 'Tafel voor de sauna-veranda', sv: 'Bord för bastuverandan', categorie: 'Badkamer & sauna', buiten: true,
  beschrijving: 'Kleine buitentafel voor naast de sauna, van terrasplanken.',
  std: { lengte: 800, breedte: 600, hoogte: 720, overstek: 30, poot: '70x70', zarge: '45x70', bladType: 'planken', bladDoorsnede: '28x120', bladRichting: 'lengte' },
  bereik: { lengte: [500, 1400], breedte: [400, 800], hoogte: [650, 760] },
});

/** De ontwerpen in dit bestand (voor het register in index.js). */
export const ontwerpen = [kinderpicknicktafel, kraftskivatafel, hangschommel, loungetafel, badkamerkrukje, vuurplaatsbank, saunaverandatafel];
