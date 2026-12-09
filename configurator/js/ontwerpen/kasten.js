// Presets van de kastfamilie (zie kast.js).
import { maakKast } from './kast.js';
import { parseMaat } from '../kern/catalogus.js';

export const boekenkast = maakKast({ // #49
  id: 'boekenkast', naam: 'Boekenkast', sv: 'Bokhylla', categorie: 'Woonkamer',
  beschrijving: 'Open boekenkast met vaste legplanken en achterwand.',
  std: { breedte: 800, hoogte: 1800, diepte: 300, kolommen: 1, rijen: 6, onderkant: 'plint' },
  bereik: { breedte: [400, 1400], hoogte: [600, 2400], diepte: [200, 400], kolommen: 3 },
  lastPerM: 0.25, lastNaam: 'boeken (25 kg/m)',
  info: (p, wc) => [['Boeken', `± ${Math.round((wc / 1000) * 35 * p.kolommen * p.rijen)} boeken (paperback)`]],
});

export const vakkenkast = maakKast({ // #50
  id: 'vakkenkast', naam: 'Vakkenkast / kubuskast', sv: 'Kubhylla', categorie: 'Opbergen',
  beschrijving: 'Kast met vierkante vakken, voor manden of boeken. Ook liggend te gebruiken als lage kast.',
  std: { breedte: 1120, hoogte: 1120, diepte: 350, kolommen: 3, rijen: 3, onderkant: 'geen' },
  bereik: { breedte: [400, 1800], hoogte: [400, 2000], diepte: [250, 400] },
  info: (p, wc, hr) => [['Mand', `past: ${Math.round(wc - 10)} × ${Math.round(hr - 10)} mm`]],
});

export const nachtkastje = maakKast({ // #70
  id: 'nachtkastje', naam: 'Nachtkastje', sv: 'Sängbord', categorie: 'Slaapkamer & kinderkamer',
  beschrijving: 'Klein open kastje naast het bed, op poten.',
  std: { breedte: 450, hoogte: 550, diepte: 350, kolommen: 1, rijen: 2, onderkant: 'poten', pootHoogte: 150 },
  bereik: { breedte: [300, 700], hoogte: [400, 750], diepte: [250, 450], kolommen: 2, rijen: 3 },
  lastPerM: 0.1, lastNaam: 'boeken en lamp',
});

export const platenkast = maakKast({ // #51
  id: 'platenkast', naam: 'Platenkast (LP\'s)', sv: 'Skivhylla', categorie: 'Woonkamer',
  beschrijving: 'Kast voor vinyl LP\'s (315 × 315 mm): vakken van minimaal 330 mm hoog en 320 mm diep.',
  std: { breedte: 900, hoogte: 820, diepte: 360, kolommen: 2, rijen: 2, onderkant: 'poten', pootHoogte: 100 },
  bereik: { breedte: [400, 1800], hoogte: [420, 1800], diepte: [340, 420] },
  lastPerM: 0.45, lastNaam: 'LP\'s (45 kg/m)',
  info: (p, wc, hr) => [['LP\'s', hr >= 330 ? `± ${Math.round((wc / 1000) * 80 * p.kolommen * p.rijen)} platen` : 'vakken te laag voor LP\'s (min. 330 mm)']],
});

export const schoenenkast = maakKast({ // #30 (binnen)
  id: 'schoenenkast', naam: 'Schoenenkast (open)', sv: 'Skohylla', categorie: 'Opbergen',
  beschrijving: 'Open schoenenkast voor de hal; ondiepe vakken, eventueel zonder achterwand voor ventilatie.',
  std: { breedte: 800, hoogte: 900, diepte: 320, kolommen: 2, rijen: 4, onderkant: 'plint', achterwand: false },
  bereik: { breedte: [400, 1400], hoogte: [400, 1400], diepte: [250, 380] },
  lastPerM: 0.1, lastNaam: 'schoenen',
  info: (p, wc) => [['Paar schoenen', `± ${Math.floor(wc / 170) * p.kolommen * p.rijen}`]],
});

export const dressoir = maakKast({ // #46
  id: 'dressoir', naam: 'Dressoir / lage kast met deuren', sv: 'Skänk', categorie: 'Woonkamer',
  beschrijving: 'Lage kast met klampdeuren per kolom, binnen een legplank. Ook als tv-meubel met dichte vakken.',
  std: { breedte: 1500, hoogte: 800, diepte: 400, kolommen: 3, rijen: 2, onderkant: 'poten', pootHoogte: 120, legplank: '21x118', deuren: true },
  bereik: { breedte: [800, 2400], hoogte: [500, 1000], diepte: [300, 550], kolommen: 5, rijen: 3 },
  lastPerM: 0.3, lastNaam: 'servies (30 kg/m)',
});

// IKEA SAMLA-boxen: lengte × breedte × hoogte mét deksel (mm, ikea.com), en een ruime vulmassa per box.
const BOXEN = {
  samla5: { naam: 'SAMLA 5 l', L: 280, W: 200, H: 140, kg: 3 },
  samla11: { naam: 'SAMLA 11 l', L: 390, W: 280, H: 140, kg: 6 },
  samla22: { naam: 'SAMLA 22 l', L: 390, W: 280, H: 280, kg: 12 },
  samla45: { naam: 'SAMLA 45 l', L: 570, W: 390, H: 280, kg: 20 },
  samla65: { naam: 'SAMLA 65 l', L: 570, W: 390, H: 430, kg: 25 },
  samla55: { naam: 'SAMLA 55 l (plat)', L: 790, W: 570, H: 180, kg: 20 },
  samla130: { naam: 'SAMLA 130 l', L: 790, W: 570, H: 430, kg: 35 },
};
const ZIJSPELING = 15, BOVENSPELING = 30, ACHTERSPELING = 10;   // tussen de boxen, boven het deksel (eruit kantelen), achter
const VOORREGEL = 69;                                            // voorregel onder het bovenblad hangt in het bovenste vak

export const boxenstelling = maakKast({
  id: 'boxenstelling', naam: 'Stellingkast voor opbergboxen (IKEA SAMLA)', sv: 'Hylla för förvaringslådor', categorie: 'Opbergen',
  beschrijving: 'Open stellingkast met legplanken op maat van IKEA SAMLA-boxen: kies de box en hoeveel er naast elkaar en boven elkaar staan, de kast volgt.',
  std: { kolommen: 2, rijen: 4, onderkant: 'plint', achterwand: true, zijkant: 'dicht', legplank: '21x118' },
  bereik: { breedte: [400, 2400], hoogte: [400, 2400], diepte: [200, 820], kolommen: 4, rijen: 8 },
  afgeleid: {
    parameters: [
      { id: 'box', label: 'Box', groep: 'Boxen', type: 'keuze', standaard: 'samla22', opties: Object.entries(BOXEN).map(([waarde, x]) => ({ waarde, label: `${x.naam} – ${x.L / 10} × ${x.W / 10} × ${x.H / 10} cm` })) },
      { id: 'richting', label: 'Box in het vak', groep: 'Boxen', type: 'keuze', standaard: 'smal', opties: [{ waarde: 'smal', label: 'Smalle kant naar voren (diep)' }, { waarde: 'breed', label: 'Lange kant naar voren (ondiep)' }] },
      { id: 'perVak', label: 'Boxen naast elkaar per vak', groep: 'Boxen', type: 'getal', min: 1, max: 4, stap: 1, standaard: 2 },
    ],
    maten(p, b) {
      const x = BOXEN[p.box], breed = p.richting === 'breed';
      const bw = breed ? x.L : x.W, bd = breed ? x.W : x.L;
      const { t: ps, w: pd } = parseMaat(p.staander), tp = parseMaat(p.legplank).t;
      const cw = p.perVak * bw + (p.perVak + 1) * ZIJSPELING, hr = x.H + BOVENSPELING;
      const zbot = (p.onderkant === 'poten' ? Math.max(60, p.pootHoogte) : p.onderkant === 'plint' ? 70 : 0) + 69;
      let R = p.rijen;
      const hoogte = (n) => zbot + n * (tp + hr) + VOORREGEL + tp;
      while (R > 1 && hoogte(R) > 2400) R--;
      if (R < p.rijen) b.aangepast(`Rijen begrensd op ${R}: met ${p.rijen} rijen ${x.naam} wordt de kast hoger dan 2,4 m.`);
      const breedteBij = (k) => 2 * ps + k * cw + (k - 1) * 45;
      let K = p.kolommen;
      while (K > 1 && breedteBij(K) > 2400) K--;
      if (breedteBij(K) > 2400) { b.melding('fout', `Eén vak met ${p.perVak} × ${x.naam} wordt ${Math.round(breedteBij(1))} mm breed: minder boxen per vak.`); return {}; }
      if (K < p.kolommen) b.aangepast(`Kolommen begrensd op ${K}: met ${p.kolommen} kolommen wordt de kast breder dan 2,4 m.`);
      const breedte = breedteBij(K);
      const diepte = Math.max(bd + ACHTERSPELING, 2 * pd + 60);
      const n = K * R * p.perVak;
      return {
        breedte, hoogte: hoogte(R), diepte, rijen: R, kolommen: K, extraBoven: VOORREGEL,
        lastPerM: (x.kg * 9.81 / (bw + ZIJSPELING)) * (300 / diepte), lastNaam: `${x.naam} gevuld (± ${x.kg} kg per box)`,
        info: (_p, wc, hrr) => [['Boxen', `${n} × ${x.naam} (${x.L / 10} × ${x.W / 10} × ${x.H / 10} cm), ${p.perVak} per vak, ${Math.round((wc - p.perVak * bw) / (p.perVak + 1))} mm ertussen, ${Math.round(hrr - x.H)} mm boven het deksel`]],
      };
    },
  },
});

/** De ontwerpen in dit bestand (voor het register in index.js). */
export const ontwerpen = [boekenkast, vakkenkast, nachtkastje, platenkast, schoenenkast, dressoir, boxenstelling];
