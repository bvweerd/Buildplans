// Saunabank (bastulave): bovenbank en optionele onderbank/opstap op spanten van
// regelwerk, zitlatten van harsvrij espen (asp) met spleet, schroeven van onderaf.
// Muur op y = 0, de bank steekt uit naar −y.
import { verdeelPlanken } from '../bouwstenen/verdeel.js';
import { afwerkingParameter, getal } from '../bouwstenen/parameters.js';


export const saunabank = { // #86
  id: 'saunabank', naam: 'Saunabank (bovenbank + opstap)', sv: 'Bastulave', categorie: 'Badkamer & sauna', buiten: false,
  beschrijving: 'Saunabanken in twee niveaus tegen de wand: spanten van regelwerk, zitlatten van espen (harsvrij, wordt niet heet) met spleten, schroeven van onderaf. Optioneel een rugleuning van latten.',
  parameters: [
    getal('lengte', 'Lengte', 800, 2700, 1800, { hint: 'langste saunalat 3 m' }),
    getal('hoogteBoven', 'Hoogte bovenbank', 850, 1150, 1000, { hint: 'hoog = warmer; ± 1 m onder het plafond' }),
    getal('diepteBoven', 'Diepte bovenbank', 450, 750, 600),
    { id: 'onderbank', label: 'Onderbank / opstap', groep: 'Afmetingen', type: 'vink', standaard: true },
    getal('hoogteOnder', 'Hoogte onderbank', 400, 550, 480, { zichtbaar: (p) => p.onderbank }),
    getal('diepteOnder', 'Diepte onderbank', 300, 550, 450, { zichtbaar: (p) => p.onderbank }),
    { id: 'rug', label: 'Rugleuning (latten op de wand)', groep: 'Afmetingen', type: 'vink', standaard: true },
    afwerkingParameter('geen'),
  ],
  groepen: () => ['bastu', 'konstruktionsvirke'],
  bevMat: () => 'rvs_a2',
  bouw(p, b) {
    const L = p.lengte, X = L / 2, lat = '28x90', tl = 28, reg = '45x70';
    const Hb = p.hoogteBoven, Db = p.diepteBoven, Ho = p.hoogteOnder, Do = p.diepteOnder, onder = p.onderbank;
    if (onder && Hb - Ho < 350) { b.melding('let op', 'Minder dan 35 cm hoogteverschil tussen de banken: je zit dan met de knieën hoog.'); }
    // spanten om de max. 600 mm
    const n = Math.max(2, Math.ceil((L - 45) / 600) + 1);
    const xs = Array.from({ length: n }, (_, i) => -X + 20 + (i * (L - 40 - 45)) / (n - 1));   // linkerkant spant
    const zLb = Hb - tl;                                    // bovenkant ligger boven
    const zLo = Ho - tl;
    for (const [ix, x0] of xs.entries()) {
      const xn = ix === xs.length - 1 ? x0 - 45 : x0 + 45;   // naastliggende laag (laatste spant: binnenkant)
      const xnb = ix === xs.length - 1 ? x0 - 45 : x0 + 90;  // buitenvlak van die laag (schroefkop)
      const dn = ix === xs.length - 1 ? 1 : -1;
      b.begin(ix === xs.length - 1 ? 'Spant (eind, gespiegeld)' : 'Spant', ix === xs.length - 1 ? 'zoals de andere spanten, maar spantregel en onderbank-ligger aan de andere kant van de poten' : 'achterpoot, voorpoot en ligger(s); onderbank-ligger ernaast geschroefd');
      // bovenbank
      b.blok({ naam: 'Achterpoot', doorsnede: reg, min: [x0, -70, 0], max: [x0 + 45, 0, zLb - 70] });
      b.blok({ naam: 'Voorpoot boven', doorsnede: reg, min: [x0, -Db + 40, 0], max: [x0 + 45, -Db + 110, zLb - 70] });
      b.blok({ naam: 'Ligger boven', doorsnede: reg, afschuin: { richting: [0, 0, -1], maat: 20 },  min: [x0, -Db + 20, zLb - 70], max: [x0 + 45, 0, zLb], opmerking: 'voorkant afronden' });
      for (const y of [-35, -Db + 75]) b.schroef({ pos: [x0 + 22.5, y, zLb], dir: [0, 0, -1], door: 70, ontvang: zLb - 70, inslag: 70, type: 'konstruktionsskruv6', label: 'ligger–poot (van boven, onder de latten)' });
      // verbindingslat tussen achter- en voorpoot, laag (stijfheid)
      b.blok({ naam: 'Spantregel', doorsnede: reg, min: [xn, -Db + 40, 150], max: [xn + 45, 0, 220] });
      for (const y of [-35, -Db + 75]) b.schroef({ paar: true, pos: [xnb, y, 185], dir: [dn, 0, 0], door: 45, ontvang: 45, inslag: 35, type: 'konstruktionsskruv5', label: 'spantregel–poot' });
      if (onder) {
        const yo0 = -Db - Do + 20;
        b.blok({ naam: 'Ligger onder', doorsnede: reg, min: [xn, yo0, zLo - 70], max: [xn + 45, -Db + 110, zLo] });
        b.schroef({ paar: true, pos: [xnb, -Db + 75, zLo - 35], dir: [dn, 0, 0], door: 45, ontvang: 45, inslag: 35, type: 'konstruktionsskruv5', label: 'ligger onder–voorpoot boven' });
        b.blok({ naam: 'Voorpoot onder', doorsnede: reg, min: [xn, yo0 + 20, 0], max: [xn + 45, yo0 + 90, zLo - 70] });
        b.schroef({ pos: [xn + 22.5, yo0 + 55, zLo], dir: [0, 0, -1], door: 70, ontvang: zLo - 70, inslag: 70, type: 'konstruktionsskruv6', label: 'ligger onder–voorpoot' });
      }
      b.eind();
      b.hoekijzer({ c: [x0 + 45, 0, zLb - 130], nA: [1, 0, 0], nB: [0, -1, 0], toelichting: 'achterpoot aan de wand (boven)' });
    }
    // zitlatten: van voor naar achter, 10 mm spleet, 10 mm van de wand; geschroefd van onderaf
    const latten = (y0, y1, z, naam, liggerX) => {
      for (const q of verdeelPlanken(y0, y1, 90, 10)) {
        b.blok({ naam, zicht: 'boven', doorsnede: lat, groepen: ['bastu'], rip: q.rip, ripSneden: 1, min: [-X, q.a0, z], max: [X, q.a1, z + tl], opmerking: 'randen en kopse kanten afronden' });
        for (const x of liggerX) b.schroef({ pos: [x, (q.a0 + q.a1) / 2, z - 70], dir: [0, 0, 1], door: 70, ontvang: tl, inslag: 20, type: 'konstruktionsskruv5', label: 'zitlat van onderaf (geen hete schroefkop)' });
      }
    };
    latten(-Db, p.rug ? -55 : -10, zLb, 'Zitlat boven', xs.map((x) => x + 22.5));
    if (onder) latten(-Db - Do, -Db + 35, zLo, 'Zitlat onder', xs.map((x, i) => (i === xs.length - 1 ? x - 22.5 : x + 67.5)));
    // rugleuning: twee of meer staande latten op de wand met horizontale rugleuninglatten
    if (p.rug) {
      const z0 = Hb + 80, z1 = Hb + 600;
      for (const x0 of xs) {
        // rugregel staat op de ligger (achter de zitlatten) en gaat tegen de wand
        b.blok({ naam: 'Rugregel (op de wand)', doorsnede: '45x45', min: [x0, -45, zLb], max: [x0 + 45, 0, z1] });
        // hoekijzer aan de binnenkant van de rugregel (bij de laatste regel aan de linkerkant: niet buiten de bank)
        const laatste = x0 === Math.max(...xs);
        b.hoekijzer({ c: [laatste ? x0 : x0 + 45, -22.5, zLb], nA: [0, 0, 1], nB: [laatste ? -1 : 1, 0, 0], been: [70, 70], breed: 30, toelichting: 'rugregel op de ligger' });
      }
      for (const q of verdeelPlanken(z0 + 40, z1, 90, 30)) {
        b.blok({ naam: 'Ruglat', zicht: 'voor', doorsnede: lat, groepen: ['bastu'], rip: q.rip, ripSneden: 1, min: [-X, -45 - tl, q.a0], max: [X, -45, q.a1], opmerking: 'randen afronden' });
        for (const x0 of xs) b.schroef({ pos: [x0 + 22.5, 0, (q.a0 + q.a1) / 2], dir: [0, -1, 0], door: 45, ontvang: tl, inslag: 18, type: 'konstruktionsskruv5', label: 'ruglat van achteren (vóór montage op de wand)' });
      }
    }
    b.buiging({ naam: 'Zitlat (persoon 100 kg op 2 latten)', L: (L - 85) / (n - 1), t: tl, w: 90, n: 2, P: 1000, consequence: 'high' });
    b.buiging({ naam: 'Ligger boven (persoon 100 kg)', L: Db - 110, t: 70, w: 45, n: 1, P: 1000, consequence: 'high' });
    b.melding('let op', 'Brand: houd rond het saunaverwarmingstoestel de veiligheidsafstanden aan die de fabrikant voorschrijft, ook naar banken, leuningen en het beschermrek.');
    b.melding('info', 'In de sauna: zitlatten van espen of els (geen vuren – hars en heet), RVS-schroeven en alleen van onderaf, onbehandeld laten of met saunaolie (paraffine). Houd 10 mm tussen latten en wand voor luchtcirculatie.');
    b.maat('zij', [0, -(onder ? Db + Do : Db), 0], [0, 0, 0], 'h', 'onder', 0);
    b.maat('zij', [0, 0, 0], [0, 0, Hb], 'v', 'rechts', 0);
    if (onder) b.maat('zij', [0, -Db - Do, 0], [0, -Db - Do, Ho], 'v', 'links', 0);
    b.maat('voor', [-X, 0, Hb], [X, 0, Hb], 'h', 'boven', 0);
    b.infoRegel('Banken', `boven ${Db} diep op ${Hb} mm${onder ? `, onder ${Do} diep op ${Ho} mm` : ''}, ${n} spanten`);
    b.stap('Zaag regelwerk (spanten) en zitlatten. Rond alle randen en kopse kanten van de latten af en schuur glad (K120).');
    b.stap('Maak de spanten: achterpoot en voorpoot onder de ligger, spantregel laag ertussen; de onderbank-ligger naast de voorpoot geschroefd.');
    b.stap('Zet de spanten om de max. 60 cm tegen de wand, waterpas, en zet ze bovenaan vast met een hoekijzer.');
    b.stap('Schroef de zitlatten van onderaf door de liggers vast (RVS), 10 mm spleet, 10 mm vrij van de wand.');
    if (p.rug) b.stap('Schroef de ruglatten van achteren op de rugregels en zet het geheel op de wand.');
  },
};

/** De ontwerpen in dit bestand (voor het register in index.js). */
export const ontwerpen = [saunabank];
