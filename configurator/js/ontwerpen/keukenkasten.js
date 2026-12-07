// Keukenkasten in standaardmaten (EN 1116): onderkast, bovenkast en hoge kast, luxe uitgevoerd – opgebouwd uit de
// bouwsteen keukenkast (corpus van MDF of berkenmultiplex, gedeuveld en verlijmd; opdekfronten vlak of kader;
// Blum-potscharnieren met demping en LEGRABOX-lades; stelpoten met plint of kastophangers).
import { afwerkingParameter } from '../bouwstenen/parameters.js';
import { CORPUS, KEUKEN, keukenkast, kastophangers, stelpotenEnPlint } from '../bouwstenen/keukenkast.js';

const keuzes = (lijst, fmt = (v) => `${v} mm`) => lijst.map((v) => ({ waarde: v, label: fmt(v) }));
const FRONT = { id: 'front', label: 'Fronten', groep: 'Fronten', type: 'keuze', standaard: 'kader', opties: [{ waarde: 'kader', label: 'kaderfront (shaker): kader MDF met verdiept paneel, gelakt' }, { waarde: 'vlak', label: 'vlak front MDF 19, gelakt' }] };
const CORPUSP = { id: 'corpus', label: 'Corpus', groep: 'Materiaal', type: 'keuze', standaard: 'mdf19', opties: Object.entries(CORPUS).map(([waarde, c]) => ({ waarde, label: c.label })) };
const SCHARNIER = { id: 'scharnier', label: 'Scharnierkant (enkele deur)', groep: 'Fronten', type: 'keuze', standaard: 'links', opties: [{ waarde: 'links', label: 'links' }, { waarde: 'rechts', label: 'rechts' }] };
const breedte = (std, lijst = KEUKEN.breedtes) => ({ id: 'breedte', label: 'Breedte', groep: 'Afmetingen', type: 'keuze', standaard: std, opties: keuzes(lijst), hint: 'standaardbreedtes (EN 1116): past naast elke andere keuken' });

const INDELING = {
  deur: { label: 'deur(en) met een legplank', fronten: [{ soort: 'deur', h: 1 }] },
  ladeDeur: { label: 'lade boven, deur(en) eronder', fronten: [{ soort: 'deur', h: 4 }, { soort: 'lade', h: 1 }] },
  lades2: { label: '2 lades (pannenlades)', fronten: [{ soort: 'lade', h: 1 }, { soort: 'lade', h: 1 }] },
  lades3: { label: '3 lades (1 laag, 2 pannenlades)', fronten: [{ soort: 'lade', h: 2 }, { soort: 'lade', h: 2 }, { soort: 'lade', h: 1 }] },
  lades4: { label: '4 lades', fronten: [{ soort: 'lade', h: 1 }, { soort: 'lade', h: 1 }, { soort: 'lade', h: 1 }, { soort: 'lade', h: 1 }] },
};

const gemeen = (p, b, info) => {
  b.infoRegel('Corpus', `${CORPUS[p.corpus].label}; achterwand MDF 6 in een groef; deuvels Ø8 + lijm (geen pocket holes: kopse kanten blijven strak voor het lakwerk)`);
  b.infoRegel('Beslag', 'Blum CLIP top BLUMOTION 110° (zachtsluitend, 3D-verstelbaar)' + (info.lades ? ', LEGRABOX pure lades (volledig uittrekbaar, BLUMOTION, 40 kg)' : ''));
  b.melding('info', 'Lak: MDF eerst met een MDF-grondverf (de kanten twee keer, licht tussenschuren), daarna 2 lagen meubellak of 2K-lak (kan ook door een spuiterij). Boor de potgaten Ø35 met een potscharnierboor in een kolomboor of met een boormal.');
};

export const onderkast = {
  id: 'keuken-onderkast', naam: 'Keuken: onderkast', sv: 'Köksskåp: bänkskåp', categorie: 'Keuken & eetkamer', buiten: false,
  beschrijving: 'Onderkast in standaardmaat (30–120 cm breed, 60 cm diep): corpus van MDF of berkenmultiplex, deuren of LEGRABOX-lades, kader- of vlakke fronten, op stelpoten met een plint.',
  parameters: [
    breedte(600),
    { id: 'hoogte', label: 'Corpushoogte', groep: 'Afmetingen', type: 'keuze', standaard: 720, opties: keuzes(KEUKEN.onderHoogtes), hint: '720 met een plint van 150 en werkblad 30: werkhoogte 900' },
    { id: 'plint', label: 'Plinthoogte (stelpoten)', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 100, max: 170, stap: 5, standaard: 150 },
    { id: 'indeling', label: 'Indeling', groep: 'Fronten', type: 'keuze', standaard: 'lades3', opties: Object.entries(INDELING).map(([waarde, x]) => ({ waarde, label: x.label })) },
    FRONT, SCHARNIER, CORPUSP, afwerkingParameter('lack'),
  ],
  groepen: () => ['planhyvlat'],
  bevMat: () => 'forzinkad',
  bouw(p, b) {
    const B = +p.breedte, H = +p.hoogte, D = KEUKEN.onderDiep, hP = p.plint, ind = INDELING[p.indeling];
    const r = keukenkast(b, { soort: 'onder', B, H, D, z0: hP, corpus: p.corpus, front: p.front, fronten: ind.fronten, scharnier: p.scharnier, legplanken: 1 });
    stelpotenEnPlint(b, { B, D, hP });
    const lades = ind.fronten.filter((f) => f.soort === 'lade').length;
    if (lades && B < 300) b.melding('fout', 'Lades onder 300 mm breed passen niet (LEGRABOX min. lichte breedte).', 'ontwerp');
    maten(b, { B, D, z0: hP, H, tF: KEUKEN.tF });
    b.infoRegel('Buitenmaat', `${B} breed × ${D + KEUKEN.tF} diep (met front) × ${H + hP} hoog`);
    b.infoRegel('Werkhoogte', `${H + hP + 30} mm met een werkblad van 30 mm`);
    b.infoRegel('Fronten', r.fronten.map((f) => `${f.soort} ${Math.round(f.z1 - f.z0)}`).join(', ') + ` mm hoog (onder → boven), ${p.front === 'kader' ? 'kaderfronten' : 'vlakke fronten'}, naden 3 mm`);
    gemeen(p, b, { lades });
    stappen(b, p, { lades, soort: 'onder' });
  },
};

export const bovenkast = {
  id: 'keuken-bovenkast', naam: 'Keuken: bovenkast', sv: 'Köksskåp: överskåp', categorie: 'Keuken & eetkamer', buiten: false,
  beschrijving: 'Bovenkast in standaardmaat (30–120 cm breed, 35 cm diep, 36–90 cm hoog) met kader- of vlakke deuren aan Blum-scharnieren, verdekt opgehangen aan een muurrail.',
  parameters: [
    breedte(600),
    { id: 'hoogte', label: 'Hoogte', groep: 'Afmetingen', type: 'keuze', standaard: 720, opties: keuzes(KEUKEN.bovenHoogtes) },
    FRONT, SCHARNIER, CORPUSP, afwerkingParameter('lack'),
  ],
  groepen: () => ['planhyvlat'],
  bevMat: () => 'forzinkad',
  bouw(p, b) {
    const B = +p.breedte, H = +p.hoogte, D = KEUKEN.bovenDiep, z0 = 0;
    const nL = H >= 900 ? 2 : H >= 600 ? 1 : 0;
    const r = keukenkast(b, { soort: 'boven', B, H, D, z0, corpus: p.corpus, front: p.front, fronten: [{ soort: 'deur', h: 1, legplanken: nL }], scharnier: p.scharnier });
    kastophangers(b, { B, D, z1: H, t: r.t });
    maten(b, { B, D, z0, H, tF: KEUKEN.tF });
    b.infoRegel('Buitenmaat', `${B} breed × ${D + KEUKEN.tF} diep (met front) × ${H} hoog`);
    b.infoRegel('Ophanghoogte', 'onderkant 500–550 mm boven het werkblad');
    b.infoRegel('Ophangen', '2 verdekte kastophangers (± 65 kg per paar) in een stalen rail op de muur; schroeven en pluggen passend bij de muur');
    gemeen(p, b, { lades: 0 });
    stappen(b, p, { lades: 0, soort: 'boven' });
  },
};

export const hogeKast = {
  id: 'keuken-hogekast', naam: 'Keuken: hoge kast', sv: 'Köksskåp: högskåp', categorie: 'Keuken & eetkamer', buiten: false,
  beschrijving: 'Hoge kast (voorraadkast) in standaardmaat: twee deuren boven elkaar met legplanken, op stelpoten met een plint, aan de muur verankerd.',
  parameters: [
    breedte(600, [300, 400, 450, 500, 600]),
    { id: 'hoogte', label: 'Corpushoogte', groep: 'Afmetingen', type: 'keuze', standaard: 2100, opties: keuzes(KEUKEN.hogeHoogtes), hint: 'met plint 150: 2100, 2250 of 2400 hoog' },
    { id: 'plint', label: 'Plinthoogte (stelpoten)', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 100, max: 170, stap: 5, standaard: 150 },
    FRONT, SCHARNIER, CORPUSP, afwerkingParameter('lack'),
  ],
  groepen: () => ['planhyvlat'],
  bevMat: () => 'forzinkad',
  bouw(p, b) {
    const B = +p.breedte, H = +p.hoogte, D = KEUKEN.onderDiep, hP = p.plint;
    const r = keukenkast(b, { soort: 'hoog', B, H, D, z0: hP, corpus: p.corpus, front: p.front, fronten: [{ soort: 'deur', h: 1.3, legplanken: 2 }, { soort: 'deur', h: 1, legplanken: 2 }], scharnier: p.scharnier });
    stelpotenEnPlint(b, { B, D, hP });
    b.muuranker({ kant: 1, toelichting: 'hoge kast aan de muur verankeren (kantelgevaar)' });
    maten(b, { B, D, z0: hP, H, tF: KEUKEN.tF });
    b.infoRegel('Buitenmaat', `${B} breed × ${D + KEUKEN.tF} diep (met front) × ${H + hP} hoog`);
    b.infoRegel('Fronten', r.fronten.map((f) => `deur ${Math.round(f.z1 - f.z0)}`).join(', ') + ' mm hoog (onder → boven)');
    gemeen(p, b, { lades: 0 });
    stappen(b, p, { lades: 0, soort: 'hoog' });
  },
};

function maten(b, { B, D, z0, H, tF }) {
  b.maat('voor', [-B / 2, 0, z0 + H], [B / 2, 0, z0 + H], 'h', 'boven', 0);
  b.maat('voor', [-B / 2, 0, 0], [-B / 2, 0, z0 + H], 'v', 'links', 0);
  if (z0) b.maat('voor', [B / 2, 0, 0], [B / 2, 0, z0], 'v', 'rechts', 0);
  b.maat('zij', [0, -D / 2 - tF, z0 + H], [0, D / 2, z0 + H], 'h', 'boven', 0);
}

function stappen(b, p, { lades, soort }) {
  b.stap('Laat de platen op maat zagen (zaaglijst; de plaathandel zaagt haaks en splintervrij) of zaag ze met een invalzaag en geleiderail. Frees de groef 6 × 8 voor de achterwand in zijwanden, bodem en bovenblad.');
  b.stap('Boor met een deuvelmal de deuvelgaten Ø8 (12 diep in het vlak, 23 in de kopse kant) en met een gatenmal de gatenrijen Ø5 voor de planksteuntjes en de geleiders (32-systeem, 37 mm uit de voorkant).');
  b.stap(`Lijm en deuvel ${soort === 'onder' ? 'de bodem en de binders' : 'bodem en bovenblad'} tussen de zijwanden, schuif de achterwand met lijm in de groef en span alles haaks op (lijmklemmen, diagonalen gelijk). Laat een nacht drogen.`);
  if (p.front === 'kader') b.stap('Kaderfronten: zaag stijlen en regels uit MDF 19, frees de groef 6 × 10 en het profiel aan de binnenrand, deuvel en lijm het kader om het paneel MDF 6. Schuur, gronden en lak (zie de melding).');
  else b.stap('Fronten: zaag ze op maat, rond de randen af (R2), schuur, gronden en lak (zie de melding).');
  if (soort !== 'boven') b.stap('Schroef de stelpoten onder de bodem, zet de kast waterpas en klik de plint op de clips.');
  else b.stap('Schroef de ophangrail waterpas op de muur, haak de kast met de kastophangers in en stel hoogte en diepte bij.');
  b.stap(`Boor de potgaten Ø35 in de deuren, druk de scharnieren erin, klik ze op de montageplaten en stel de naden af op 3 mm.${lades ? ' Schroef de LEGRABOX-geleiders op de zijwanden, schroef bodem en achterwand in de zijkanten, klik de lades erin en zet de fronten op de frontbevestiging (in hoogte en zijwaarts verstelbaar).' : ''} Schroef de grepen erop (boormal).`);
}

export const ontwerpen = [onderkast, bovenkast, hogeKast];
