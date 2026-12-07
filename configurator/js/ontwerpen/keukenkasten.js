// Keukenkasten in standaardmaten (EN 1116), luxe uitgevoerd – opgebouwd uit de bouwsteen keukenkast (corpus van MDF
// of berkenmultiplex met pocket holes of deuvels + lijm; opdekfronten vlak of kader; Blum-potscharnieren met demping,
// LEGRABOX-lades en AVENTOS-klep; stelpoten met plint of kastophangers):
//   onderkast, bovenkast (deur of klep), hoge kast (voorraad, oven of inbouwkoelkast), hoekkast (blind) en een
//   keukenblok: een rij onderkasten met een werkblad (massief eiken of verlijmd grenen) en zijpanelen of zijplinten.
import { afwerkingParameter } from '../bouwstenen/parameters.js';
import { verplaatst } from '../bouwstenen/verplaats.js';
import { CORPUS, KEUKEN, KOELNIS, keukenkast, kastophangers, stelpotenEnPlint, plintStuk, frontPaneel } from '../bouwstenen/keukenkast.js';

const keuzes = (lijst, fmt = (v) => `${v} mm`) => lijst.map((v) => ({ waarde: v, label: fmt(v) }));
const FRONT = { id: 'front', label: 'Fronten', groep: 'Fronten', type: 'keuze', standaard: 'kader', opties: [{ waarde: 'kader', label: 'kaderfront (shaker): kader MDF met verdiept paneel, gelakt' }, { waarde: 'vlak', label: 'vlak front MDF 19, gelakt' }] };
const CORPUSP = { id: 'corpus', label: 'Corpus', groep: 'Materiaal', type: 'keuze', standaard: 'mdf19', opties: Object.entries(CORPUS).map(([waarde, c]) => ({ waarde, label: c.label })) };
const VERBINDING = { id: 'verbinding', label: 'Verbinding corpus', groep: 'Materiaal', type: 'keuze', standaard: 'pocket', opties: [{ waarde: 'pocket', label: 'pocket holes + lijm (Kreg-mal; snel, thuis goed te doen)' }, { waarde: 'deuvel', label: 'deuvels Ø8 + lijm (deuvelmal; zoals een keukenfabriek)' }] };
const SCHARNIER = { id: 'scharnier', label: 'Scharnierkant (enkele deur)', groep: 'Fronten', type: 'keuze', standaard: 'links', opties: [{ waarde: 'links', label: 'links' }, { waarde: 'rechts', label: 'rechts' }] };
const PLINT = { id: 'plint', label: 'Plinthoogte (stelpoten)', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 100, max: 170, stap: 5, standaard: 150 };
const ONDERHOOGTE = { id: 'hoogte', label: 'Corpushoogte', groep: 'Afmetingen', type: 'keuze', standaard: 720, opties: keuzes(KEUKEN.onderHoogtes), hint: '720 met een plint van 150 en werkblad 30: werkhoogte 900' };
const breedte = (std, lijst = KEUKEN.breedtes) => ({ id: 'breedte', label: 'Breedte', groep: 'Afmetingen', type: 'keuze', standaard: std, opties: keuzes(lijst), hint: 'standaardbreedtes (EN 1116): past naast elke andere keuken' });
const GEMEEN = [FRONT, CORPUSP, VERBINDING, afwerkingParameter('lack')];

const INDELING = {
  deur: { label: 'deur(en) met een legplank', fronten: [{ soort: 'deur', h: 1 }] },
  ladeDeur: { label: 'lade boven, deur(en) eronder', fronten: [{ soort: 'deur', h: 4 }, { soort: 'lade', h: 1 }] },
  lades2: { label: '2 lades (pannenlades)', fronten: [{ soort: 'lade', h: 1 }, { soort: 'lade', h: 1 }] },
  lades3: { label: '3 lades (1 laag, 2 pannenlades)', fronten: [{ soort: 'lade', h: 2 }, { soort: 'lade', h: 2 }, { soort: 'lade', h: 1 }] },
  lades4: { label: '4 lades', fronten: [{ soort: 'lade', h: 1 }, { soort: 'lade', h: 1 }, { soort: 'lade', h: 1 }, { soort: 'lade', h: 1 }] },
  spoel: { label: 'spoelkast: deuren, zonder legplank (afvoer, afvalbak)', fronten: [{ soort: 'deur', h: 1, legplanken: 0 }] },
};
const VAATWASSER = { label: 'vaatwasser (nis)', fronten: [] };

const kastOpties = (p) => ({ corpus: p.corpus, front: p.front, verbinding: p.verbinding });

const gemeen = (p, b, info) => {
  b.infoRegel('Corpus', `${CORPUS[p.corpus].label}; achterwand MDF 6 in een groef; ${p.verbinding === 'pocket' ? 'pocket holes + lijm in de verborgen kant (onderkant bodem, bovenkant binders/bovenblad)' : 'deuvels Ø8 + lijm'}`);
  b.infoRegel('Beslag', 'Blum CLIP top BLUMOTION 110° (zachtsluitend, 3D-verstelbaar)' + (info.lades ? ', LEGRABOX pure lades (volledig uittrekbaar, BLUMOTION, 40 kg)' : '') + (info.klep ? ', AVENTOS HK top klep (blijft in elke stand staan)' : ''));
  b.melding('info', 'Lak: MDF eerst met een MDF-grondverf (de kanten twee keer, licht tussenschuren), daarna 2 lagen meubellak of 2K-lak (kan ook door een spuiterij). Boor de potgaten Ø35 met een potscharnierboor in een kolomboor of met een boormal.');
};

export const onderkast = {
  id: 'keuken-onderkast', naam: 'Keuken: onderkast', sv: 'Köksskåp: bänkskåp', categorie: 'Keuken & eetkamer', buiten: false,
  beschrijving: 'Onderkast in standaardmaat (30–120 cm breed, 60 cm diep): corpus van MDF of berkenmultiplex, deuren of LEGRABOX-lades, kader- of vlakke fronten, op stelpoten met een plint.',
  parameters: [
    breedte(600), ONDERHOOGTE, PLINT,
    { id: 'indeling', label: 'Indeling', groep: 'Fronten', type: 'keuze', standaard: 'lades3', opties: Object.entries(INDELING).map(([waarde, x]) => ({ waarde, label: x.label })) },
    SCHARNIER, ...GEMEEN,
  ],
  groepen: () => ['planhyvlat'],
  bevMat: () => 'forzinkad',
  bouw(p, b) {
    const B = +p.breedte, H = +p.hoogte, D = KEUKEN.onderDiep, hP = p.plint, ind = INDELING[p.indeling];
    const r = keukenkast(b, { soort: 'onder', B, H, D, z0: hP, ...kastOpties(p), fronten: ind.fronten, scharnier: p.scharnier, legplanken: 1 });
    stelpotenEnPlint(b, { B, D, hP });
    const lades = ind.fronten.filter((f) => f.soort === 'lade').length;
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
  beschrijving: 'Bovenkast in standaardmaat (30–120 cm breed, 35 cm diep, 36–90 cm hoog) met kader- of vlakke deuren aan Blum-scharnieren of een klep (AVENTOS), verdekt opgehangen aan een muurrail.',
  parameters: [
    breedte(600),
    { id: 'hoogte', label: 'Hoogte', groep: 'Afmetingen', type: 'keuze', standaard: 720, opties: keuzes(KEUKEN.bovenHoogtes) },
    { id: 'indeling', label: 'Front', groep: 'Fronten', type: 'keuze', standaard: 'deur', opties: [{ waarde: 'deur', label: 'deur(en)' }, { waarde: 'klep', label: 'klep omhoog (AVENTOS HK top, tot 600 hoog)' }] },
    SCHARNIER, ...GEMEEN,
  ],
  groepen: () => ['planhyvlat'],
  bevMat: () => 'forzinkad',
  bouw(p, b) {
    const B = +p.breedte, H = +p.hoogte, D = KEUKEN.bovenDiep, z0 = 0, klep = p.indeling === 'klep';
    const nL = H >= 900 ? 2 : H >= 600 ? 1 : 0;
    if (klep && H > 600) b.melding('fout', 'Een klep (AVENTOS HK top) kan tot 600 mm fronthoogte: kies 360 of 600 hoog, of deuren.', 'ontwerp');
    const r = keukenkast(b, { soort: 'boven', B, H, D, z0, ...kastOpties(p), fronten: [{ soort: klep ? 'klep' : 'deur', h: 1, legplanken: nL }], scharnier: p.scharnier });
    kastophangers(b, { B, D, z1: H, t: r.t });
    maten(b, { B, D, z0, H, tF: KEUKEN.tF });
    b.infoRegel('Buitenmaat', `${B} breed × ${D + KEUKEN.tF} diep (met front) × ${H} hoog`);
    b.infoRegel('Ophanghoogte', 'onderkant 500–550 mm boven het werkblad');
    b.infoRegel('Ophangen', '2 verdekte kastophangers (± 65 kg per paar) in een stalen rail op de muur; schroeven en pluggen passend bij de muur');
    gemeen(p, b, { lades: 0, klep });
    stappen(b, p, { lades: 0, soort: 'boven', klep });
  },
};

const HOOG = {
  voorraad: { label: 'voorraadkast: twee deuren met legplanken' },
  oven: { label: 'ovenkast: 2 lades, nis voor een inbouwoven (60 × 60), deur erboven' },
  koelkast: { label: 'koelkastkast: inbouwkoelkast (sleepdeur), deur erboven' },
};

export const hogeKast = {
  id: 'keuken-hogekast', naam: 'Keuken: hoge kast', sv: 'Köksskåp: högskåp', categorie: 'Keuken & eetkamer', buiten: false,
  beschrijving: 'Hoge kast in standaardmaat: voorraadkast, ovenkast (lades + ovennis) of kast voor een inbouwkoelkast, op stelpoten met een plint, aan de muur verankerd.',
  parameters: [
    breedte(600, [300, 400, 450, 500, 600]),
    { id: 'hoogte', label: 'Corpushoogte', groep: 'Afmetingen', type: 'keuze', standaard: 2100, opties: keuzes(KEUKEN.hogeHoogtes), hint: 'met plint 150: 2100, 2250 of 2400 hoog' },
    PLINT,
    { id: 'indeling', label: 'Indeling', groep: 'Fronten', type: 'keuze', standaard: 'voorraad', opties: Object.entries(HOOG).map(([waarde, x]) => ({ waarde, label: x.label })) },
    SCHARNIER, ...GEMEEN,
  ],
  groepen: () => ['planhyvlat'],
  bevMat: () => 'forzinkad',
  bouw(p, b) {
    const B = +p.breedte, H = +p.hoogte, D = KEUKEN.onderDiep, hP = p.plint, ind = p.indeling;
    if (ind !== 'voorraad' && B !== 600) b.melding('fout', 'Inbouwapparaten (oven, koelkast) passen in een kast van 600 breed: kies 600.', 'ontwerp');
    const fronten = ind === 'oven' ? [{ soort: 'lade', h: 1 }, { soort: 'lade', h: 1 }, { soort: 'nis', h: 600, vast: true }, { soort: 'deur', h: 2, legplanken: 1 }]
      : ind === 'koelkast' ? [{ soort: 'deur', apparaat: 'koelkast', h: KOELNIS[H] + 18, vast: true }, { soort: 'deur', h: 1, legplanken: 0 }]
        : [{ soort: 'deur', h: 1.3, legplanken: 2 }, { soort: 'deur', h: 1, legplanken: 2 }];
    const r = keukenkast(b, { soort: 'hoog', B, H, D, z0: hP, ...kastOpties(p), fronten, scharnier: p.scharnier });
    stelpotenEnPlint(b, { B, D, hP, rooster: ind === 'koelkast' });
    b.muuranker({ kant: 1, toelichting: 'hoge kast aan de muur verankeren (kantelgevaar)' });
    maten(b, { B, D, z0: hP, H, tF: KEUKEN.tF });
    b.infoRegel('Buitenmaat', `${B} breed × ${D + KEUKEN.tF} diep (met front) × ${H + hP} hoog`);
    b.infoRegel('Fronten', r.fronten.map((f) => `${f.soort === 'nis' ? 'ovennis' : f.apparaat ? 'koelkastfront' : f.soort} ${Math.round(f.z1 - f.z0)}`).join(', ') + ' mm hoog (onder → boven)');
    if (ind === 'oven') {
      const nis = r.fronten.find((f) => f.soort === 'nis');
      b.infoRegel('Ovennis', `${Math.round(2 * r.xi)} breed × ${Math.round(nis.z1 - nis.z0)} hoog, onderkant ${Math.round(nis.z0)} mm boven de vloer: voor een inbouwoven 60 × 60 (inbouwmaat 560 × 590–600); achterwand open voor stekker en lucht`);
    }
    if (ind === 'koelkast') b.infoRegel('Koelkastnis', `${Math.round(2 * r.xi)} breed × ${KOELNIS[H]} hoog: inbouwkoelkast met nismaat ${KOELNIS[H]} en sleepdeur; lucht in via het rooster in de plint, uit via de spleet achter de vaste plank`);
    gemeen(p, b, { lades: ind === 'oven' ? 2 : 0 });
    stappen(b, p, { lades: ind === 'oven' ? 2 : 0, soort: 'hoog' });
  },
};

export const hoekkast = {
  id: 'keuken-hoekkast', naam: 'Keuken: hoekkast (blind)', sv: 'Köksskåp: hörnskåp', categorie: 'Keuken & eetkamer', buiten: false,
  beschrijving: 'Blinde hoekkast voor een L-keuken: één deur naast een blindfront; de kast in het andere been komt tegen het blindfront, met een paslat zodat deuren en grepen vrij draaien.',
  parameters: [
    breedte(1100, [1000, 1100, 1200]), ONDERHOOGTE, PLINT,
    { id: 'hoek', label: 'Blinde kant (in de hoek)', groep: 'Fronten', type: 'keuze', standaard: 'links', opties: [{ waarde: 'links', label: 'links (deur rechts)' }, { waarde: 'rechts', label: 'rechts (deur links)' }] },
    { id: 'paslat', label: 'Paslat (vrije ruimte in de hoek)', groep: 'Fronten', type: 'getal', eenheid: 'mm', min: 50, max: 100, stap: 10, standaard: 50, hint: '50 mm: grepen van beide kasten raken elkaar niet' },
    ...GEMEEN,
  ],
  groepen: () => ['planhyvlat'],
  bevMat: () => 'forzinkad',
  bouw(p, b) {
    const B = +p.breedte, H = +p.hoogte, D = KEUKEN.onderDiep, hP = p.plint, X = B / 2, N = KEUKEN.naad, s = p.hoek === 'links' ? -1 : 1;
    const blindB = D + KEUKEN.tF + p.paslat;                // tot de deur: diepte van de kast in het andere been + paslat
    const xd = s * (X - blindB);                            // grens blind / deur
    const deur = s < 0 ? { x0: xd + N / 2, x1: X - N / 2, kant: 'rechts' } : { x0: -X + N / 2, x1: xd - N / 2, kant: 'links' };
    const blind = s < 0 ? { x0: -X + N / 2, x1: xd - N / 2 } : { x0: xd + N / 2, x1: X - N / 2 };
    const r = keukenkast(b, { soort: 'onder', B, H, D, z0: hP, ...kastOpties(p), fronten: [{ soort: 'deur', h: 1 }], deur, blind, legplanken: 1 });
    stelpotenEnPlint(b, { B, D, hP });
    maten(b, { B, D, z0: hP, H, tF: KEUKEN.tF });
    b.infoRegel('Buitenmaat', `${B} breed × ${D + KEUKEN.tF} diep (met front) × ${H + hP} hoog`);
    b.infoRegel('Deur', `${Math.round(deur.x1 - deur.x0)} breed, scharnieren ${deur.kant} (draait van de hoek weg); blindfront ${Math.round(blind.x1 - blind.x0)} breed, waarvan ${p.paslat - N / 2} zichtbaar als paslat`);
    b.infoRegel('Plaatsen', `de kast in het andere been (${D + KEUKEN.tF} diep met front) komt met zijn zijkant tegen het blindfront, ${p.paslat} mm van de deur; ook die kast krijgt een paslat zodat de fronten haaks op elkaar aansluiten`);
    if (r.legplanken) b.melding('info', 'Tip: een draaiplateau of LeMans-uitzwenkkorf maakt de blinde hoek bereikbaar; die vervangt dan de legplank.');
    gemeen(p, b, { lades: 0 });
    stappen(b, p, { lades: 0, soort: 'onder' });
  },
};

// ================= keukenblok: een rij onderkasten met werkblad =================
const WERKBLAD = {
  ek27: { label: 'massief eiken 27 mm, geolied (635 breed, tot 3620 lang)', soort: 'bankskiva_ek', t: 27, diep: 620, maxL: 3620 },
  limfog28: { label: 'verlijmd grenen 28 mm (limfog, 600 breed, tot 2400 lang)', soort: 'limfog_furu', t: 28, diep: 600, maxL: 2400 },
};
const EIND = [{ waarde: 'muur', label: 'tegen de muur' }, { waarde: 'zijpaneel', label: 'zijpaneel tot de vloer' }, { waarde: 'zijplint', label: 'zijkant kast + zijplint' }];
const VULBREEDTES = [600, 500, 450, 400, 300];

/** Kleinste aantal standaardkasten (300–600) dat precies R vult, de breedste eerst; null als dat niet kan. */
function vul(R) {
  if (R === 0) return [];
  const zoek = (rest, k, max) => {
    if (k === 0) return rest === 0 ? [] : null;
    for (const w of VULBREEDTES) if (w <= max && w <= rest) { const r = zoek(rest - w, k - 1, w); if (r) return [w, ...r]; }
    return null;
  };
  for (let n = 1; n <= 8; n++) { const r = zoek(R, n, 600); if (r) return r; }
  return null;
}

export const keukenblok = {
  id: 'keuken-blok', naam: 'Keuken: keukenblok met werkblad', sv: 'Köksskåp: köksrad med bänkskiva', categorie: 'Keuken & eetkamer', buiten: false,
  beschrijving: 'Een rij onderkasten in standaardbreedtes (spoelkast, kookplaatkast met pannenlades, de rest aangevuld) onder één werkblad van massief eiken of verlijmd grenen, met zijpanelen of zijplinten aan de open kanten.',
  parameters: [
    { id: 'lengte', label: 'Lengte kasten (zonder zijpanelen)', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 1400, max: 3600, stap: 50, standaard: 2400 },
    ONDERHOOGTE, PLINT,
    { id: 'spoel', label: 'Spoelkast 800 (spoelbak in het werkblad)', groep: 'Indeling', type: 'vink', standaard: true },
    { id: 'kook', label: 'Kookplaatkast 600 met pannenlades', groep: 'Indeling', type: 'vink', standaard: true },
    { id: 'vaatwasser', label: 'Vaatwasser (naast de spoelkast)', groep: 'Indeling', type: 'keuze', standaard: 600, opties: [{ waarde: 0, label: 'geen' }, { waarde: 600, label: 'volledig integreerbaar 60 cm' }, { waarde: 450, label: 'volledig integreerbaar 45 cm (smal)' }] },
    { id: 'werkblad', label: 'Werkblad', groep: 'Materiaal', type: 'keuze', standaard: 'ek27', opties: Object.entries(WERKBLAD).map(([waarde, w]) => ({ waarde, label: w.label })) },
    { id: 'links', label: 'Linkerkant', groep: 'Afwerking', type: 'keuze', standaard: 'muur', opties: EIND },
    { id: 'rechts', label: 'Rechterkant', groep: 'Afwerking', type: 'keuze', standaard: 'zijpaneel', opties: EIND },
    ...GEMEEN,
  ],
  groepen: () => ['planhyvlat'],
  bevMat: () => 'forzinkad',
  bouw(p, b) {
    const H = +p.hoogte, D = KEUKEN.onderDiep, hP = p.plint, tF = KEUKEN.tF, wb = WERKBLAD[p.werkblad];
    // ---- indeling: spoelkast, vaatwasser, vulkast, kookplaatkast, overige vulkasten ----
    const vw = +p.vaatwasser;
    const vast = [...(p.spoel ? [800] : []), ...(vw ? [vw] : []), ...(p.kook ? [600] : [])], som = vast.reduce((s, w) => s + w, 0);
    let L = p.lengte, rest = vul(L - som);
    if (!rest) {
      let L2 = L; while (L2 > som && !vul(L2 - som)) L2 -= 50;
      if (!vul(L2 - som)) { b.melding('fout', `Te kort: spoelkast, vaatwasser en kookplaatkast samen zijn ${som} mm.`, 'ontwerp'); L2 = som; }
      if (L2 !== L) b.aangepast(`Lengte ${L2} mm (i.p.v. ${L}): de rij moet uit standaardkasten (300–600) bestaan.`);
      L = L2; rest = vul(L - som) ?? [];
    }
    const kasten = [];
    if (p.spoel) kasten.push({ B: 800, ind: 'spoel' });
    if (rest.length) kasten.push({ B: rest[0], ind: rest[0] >= 400 ? 'ladeDeur' : 'deur' });
    if (p.kook) kasten.push({ B: 600, ind: 'lades3' });
    for (const w of rest.slice(1)) kasten.push({ B: w, ind: w >= 400 && kasten.length % 2 === 0 ? 'ladeDeur' : 'deur' });
    // vaatwasser tussen twee kasten (na de spoelkast): werkblad en montagebeugels hebben aan beide kanten een kast nodig
    if (vw && kasten.length >= 2) kasten.splice(1, 0, { B: vw, ind: 'vaatwasser' });
    else if (vw) {
      b.aangepast(`Geen vaatwasser: hij moet tussen twee kasten staan; op zijn plek een kast van ${vw} breed.`);
      kasten.push({ B: vw, ind: 'deur' });
    }
    // ---- kasten ----
    let x = -L / 2;
    const naden = [], potenX = [], zTop = hP + H, yv = -D / 2, ya = D / 2;
    let lades = 0;
    const N = KEUKEN.naad;
    for (const [i, k] of kasten.entries()) {
      const xc = x + k.B / 2, Bd = verplaatst(b, { o: [xc, 0, 0] }), ind = INDELING[k.ind] ?? VAATWASSER;
      if (k.ind === 'vaatwasser') {
        // nis zonder kast: het front zit op de deur van de vaatwasser, die met beugels onder het werkblad vastzit
        b.nieuweEenheid();                                  // het front hangt aan het apparaat, niet aan de kasten
        b.begin(`Vaatwasserfront ${k.B - N} × ${H - N}`, 'front op de deur van de volledig integreerbare vaatwasser, met de meegeleverde schroeven');
        const fr = frontPaneel(Bd, { x0: -k.B / 2 + N / 2, x1: k.B / 2 - N / 2, z0: hP, z1: zTop - N, y0: yv - tF, front: p.front, regel: 70, extra: { los: 'op de vaatwasserdeur (meegeleverde schroeven)' } });
        Bd.beslag({ id: 'greepstang', pos: [0, yv - tF, fr.kader ? zTop - N - fr.regel / 2 : zTop - N - 50], n: [0, -1, 0], as: [1, 0, 0], maat: [180, 12, 30], label: 'greep 160' });
        b.eind();
        k.x0 = x; x += k.B;
        continue;
      }
      keukenkast(Bd, { soort: 'onder', B: k.B, H, D, z0: hP, ...kastOpties(p), fronten: ind.fronten, scharnier: i % 2 ? 'rechts' : 'links', legplanken: 1 });
      const { xs } = stelpotenEnPlint(Bd, { B: k.B, D, hP, plint: false });
      potenX.push(...xs.map((v) => v + xc));
      lades += ind.fronten.filter((f) => f.soort === 'lade').length;
      k.x0 = x; x += k.B;
      if (i < kasten.length - 1 && kasten[i + 1].ind !== 'vaatwasser') naden.push(x);
    }
    // kastverbinders: 2 per naad, door beide zijwanden
    for (const xn of naden) for (const z of [hP + 120, zTop - 120]) b.beslag({ id: 'kastverbinder', pos: [xn, yv + 40, z], n: [1, 0, 0], as: [0, 0, 1], maat: [20, 20, 38], label: 'kastverbinder', toelichting: 'door beide zijwanden (Ø5 voorboren), kasten strak tegen elkaar' });
    const midNaad = naden.length ? naden.reduce((a, c) => (Math.abs(c) < Math.abs(a) ? c : a), naden[0]) : 0;
    // ---- plint (MDF 16, stukken ≤ 2400, naad bij een kastnaad) en eindafwerking ----
    const yPlint = yv - tF + 60, eind = { [-1]: p.links, [1]: p.rechts };
    const plinten = L > 2400 ? [[-L / 2, midNaad], [midNaad, L / 2]] : [[-L / 2, L / 2]];
    for (const [a, c] of plinten) plintStuk(b, { x0: a, x1: c, y0: yPlint, hP, clips: potenX.filter((v) => v > a + 20 && v < c - 20) });
    let xW0 = -L / 2, xW1 = L / 2;
    for (const s of [-1, 1]) {
      const xe = (s * L) / 2;
      if (eind[s] === 'zijpaneel') {
        b.begin(s < 0 ? 'Zijpaneel links' : 'Zijpaneel rechts', 'MDF 19 gelakt, van de vloer tot onder het werkblad, gelijk met de fronten; van binnenuit door de zijwand geschroefd');
        b.plaat({ naam: 'Zijpaneel', soort: 'mdf', dikte: 19, min: [s < 0 ? xe - 19 : xe, yv - tF, 2], max: [s < 0 ? xe : xe + 19, ya, zTop], opmerking: 'staat op de vloer (2 mm vilt), dekt de stelpoten en de plint af; kanten R2' });
        for (const y of [yv + 60, ya - 80]) for (const z of [hP + 80, zTop - 80]) b.schroef({ pos: [xe - s * 19, y, z], dir: [s, 0, 0], door: 19, ontvang: 19, inslag: 11, type: 'traskruv', label: 'zijwand–zijpaneel (van binnenuit)' });
        if (s < 0) xW0 -= 19; else xW1 += 19;
        b.eind();
      } else if (eind[s] === 'zijplint') {
        plintStuk(b, { x0: yPlint + 16, x1: ya - 2, y0: s < 0 ? xe : xe - 16, hP, clips: [], naam: 'Zijplint', as: 'y' });
        b.lijmLijn([s < 0 ? xe + 8 : xe - 8, yPlint + 16, 10], [s < 0 ? xe + 8 : xe - 8, yPlint + 16, hP - 10]); b.lijmen(1);
        if (s < 0) xW0 -= 20; else xW1 += 20;
      }
    }
    // ---- werkblad (uit één stuk, of twee met werkbladverbinders boven een kastnaad) ----
    const LW = xW1 - xW0, yW0 = ya - wb.diep, nadenW = LW > wb.maxL ? [midNaad] : [];
    const grenzen = [xW0, ...nadenW, xW1], stukken = grenzen.slice(0, -1).map((a, i) => [a, grenzen[i + 1]]);
    const uitsp = [];
    for (const k of kasten) if (k.ind === 'spoel' || (k.ind === 'lades3' && p.kook)) uitsp.push(`${k.ind === 'spoel' ? 'spoelbak' : 'kookplaat'} midden op ${Math.round(k.x0 + k.B / 2 - xW0)} mm van links`);
    b.begin('Werkblad', `${wb.label.replace(/ \(.*/, '')}; ${stukken.length > 1 ? 'twee stukken met werkbladverbinders, ' : ''}van onderaf door de binders geschroefd (sleufgaten: het hout werkt)`);
    for (const [a, c] of stukken) b.plaat({ naam: 'Werkblad', soort: wb.soort, dikte: wb.t, min: [a, yW0, zTop], max: [c, ya, zTop + wb.t], zicht: 'boven', opmerking: `${wb.diep} diep (${Math.round(ya - yW0 - D - tF)} mm voor de fronten); ${uitsp.join('; ') || 'geen uitsparingen'} (sjabloon van de fabrikant); rondom oliën, ook de onderkant en de uitsparingen` });
    for (const k of kasten.filter((k2) => k2.ind !== 'vaatwasser')) for (const xx of [k.x0 + 60, k.x0 + k.B - 60]) for (const y of [yv + 50, ya - 50]) b.schroef({ pos: [xx, y, zTop - 19], dir: [0, 0, 1], door: 19, ontvang: wb.t, inslag: wb.t - 8, type: 'traskruv', label: 'binder–werkblad (van onderaf, sleufgat)' });
    for (const xn of nadenW) {
      for (const y of [yW0 + 100, (yW0 + ya) / 2, ya - 100]) b.beslag({ id: 'werkbladverbinder', pos: [xn, y, zTop], n: [0, 0, -1], as: [1, 0, 0], maat: [150, 30, 20], label: 'werkbladverbinder', toelichting: 'in een uitfrezing aan de onderkant, trekt de naad dicht' });
      b.lijmLijn([xn, yW0 + 20, zTop + wb.t / 2], [xn, ya - 20, zTop + wb.t / 2]); b.lijmen(1);
    }
    b.eind();
    // ---- maten en info ----
    b.maat('voor', [xW0, 0, zTop + wb.t], [xW1, 0, zTop + wb.t], 'h', 'boven', 0);
    b.maat('voor', [xW0, 0, 0], [xW0, 0, zTop + wb.t], 'v', 'links', 0);
    b.maat('zij', [0, yW0, zTop + wb.t], [0, ya, zTop + wb.t], 'h', 'boven', 0);
    b.infoRegel('Kasten', kasten.map((k) => `${k.B} ${(INDELING[k.ind] ?? VAATWASSER).label.replace(/ \(.*|:.*/, '')}`).join(' | ') + ' (links → rechts)');
    b.infoRegel('Werkblad', `${Math.round(LW)} × ${wb.diep} × ${wb.t} mm; werkhoogte ${zTop + wb.t} mm${stukken.length > 1 ? `; naad boven de kastnaad op ${Math.round(nadenW[0] - xW0)} mm` : ''}`);
    if (vw) b.infoRegel('Vaatwasser', `nis ${vw} breed × ${H + hP} hoog (onder het werkblad), naast de spoelkast: volledig integreerbaar model met nishoogte ${H + hP - 20}–${H + hP + 5}; dampschermstrip onder het werkblad, beugels aan de zijwanden van de buurkasten; plint ter plaatse ${Math.max(0, hP - 20)} mm hoog maken of een model met glijscharnier (deur schuift langs de plint)`);
    if (uitsp.length) b.infoRegel('Uitsparingen', uitsp.join('; ') + ': zaag ze met een decoupeerzaag na het sjabloon van de kookplaat/spoelbak, rand ≥ 50 mm van de voorkant, en olie de zaagkanten (water!)');
    b.melding('info', 'Werkblad: massief hout werkt met het seizoen – schroef het in sleufgaten in de binders, laat 5 mm bij de muur en olie het rondom (ook onder en in de uitsparingen) vóór de montage.');
    gemeen(p, b, { lades });
    stappen(b, p, { lades, soort: 'onder', blok: true });
  },
};

function maten(b, { B, D, z0, H, tF }) {
  b.maat('voor', [-B / 2, 0, z0 + H], [B / 2, 0, z0 + H], 'h', 'boven', 0);
  b.maat('voor', [-B / 2, 0, 0], [-B / 2, 0, z0 + H], 'v', 'links', 0);
  if (z0) b.maat('voor', [B / 2, 0, 0], [B / 2, 0, z0], 'v', 'rechts', 0);
  b.maat('zij', [0, -D / 2 - tF, z0 + H], [0, D / 2, z0 + H], 'h', 'boven', 0);
}

function stappen(b, p, { lades, soort, klep = false, blok = false }) {
  const pocket = p.verbinding === 'pocket';
  b.stap('Laat de platen op maat zagen (zaaglijst; de plaathandel zaagt haaks en splintervrij) of zaag ze met een invalzaag en geleiderail. Frees de groef 6 × 8 voor de achterwand in zijwanden, bodem en bovenblad.');
  b.stap(pocket
    ? 'Boor met de pocket-hole-mal (ingesteld op 19 mm) de schuine gaten in de verborgen kant: onderkant van de bodem (en de vaste planken), bovenkant van binders en bovenblad. Boor met een gatenmal de gatenrijen Ø5 voor de planksteuntjes en de geleiders (32-systeem, 37 mm uit de voorkant).'
    : 'Boor met een deuvelmal de deuvelgaten Ø8 (12 diep in het vlak, 23 in de kopse kant) en met een gatenmal de gatenrijen Ø5 voor de planksteuntjes en de geleiders (32-systeem, 37 mm uit de voorkant).');
  b.stap(`${pocket ? 'Lijm en schroef' : 'Lijm en deuvel'} ${soort === 'onder' ? 'de bodem en de binders' : 'bodem en bovenblad'} tussen de zijwanden (lijmklemmen, haakse hoek), schuif de achterwand met lijm in de groef en controleer de diagonalen. Laat een nacht drogen.`);
  if (p.front === 'kader') b.stap('Kaderfronten: zaag stijlen en regels uit MDF 19, frees de groef 6 × 10 en het profiel aan de binnenrand, deuvel en lijm het kader om het paneel MDF 6 (deuvels: geen schroefgaten in de achterkant van een front). Schuur, gronden en lak (zie de melding).');
  else b.stap('Fronten: zaag ze op maat, rond de randen af (R2), schuur, gronden en lak (zie de melding).');
  if (soort !== 'boven') b.stap(`Schroef de stelpoten onder de bodem, zet de kast${blok ? 'ten' : ''} waterpas${blok ? ', schroef ze met kastverbinders aan elkaar' : ''} en klik de plint op de clips.`);
  else b.stap('Schroef de ophangrail waterpas op de muur, haak de kast met de kastophangers in en stel hoogte en diepte bij.');
  b.stap(`Boor de potgaten Ø35 in de ${klep ? 'klep' : 'deuren'}, druk de scharnieren erin, klik ze op de montageplaten en stel de naden af op 3 mm.${klep ? ' Schroef de AVENTOS-kracht-units op de zijwanden, klik de armen aan de klep en stel de kracht in tot de klep in elke stand blijft staan.' : ''}${lades ? ' Schroef de LEGRABOX-geleiders op de zijwanden, schroef bodem en achterwand in de zijkanten, klik de lades erin en zet de fronten op de frontbevestiging (in hoogte en zijwaarts verstelbaar).' : ''} Schroef de grepen erop (boormal).`);
  if (blok) b.stap('Olie het werkblad rondom, zaag de uitsparingen, leg het op de kasten (5 mm van de muur) en schroef het van onderaf door de binders vast; zet de zijpanelen van binnenuit vast.');
}

export const ontwerpen = [onderkast, bovenkast, hogeKast, hoekkast, keukenblok];
