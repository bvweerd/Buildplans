// Generieke stelling: zijframes (2 staanders + dwarsregels per legbord), legborden
// van planken, langsregels achter tegen scheeftrekken, middenframe bij lange stellingen.
import { parseMaat } from '../kern/catalogus.js';
import { afwerkingParameter, bevMatParameter, houtsoortParameter, HOUT_BUITEN } from '../bouwstenen/parameters.js';

const MAT_BUITEN = HOUT_BUITEN;
const opt = (l) => l.map(([m, n]) => ({ waarde: m, label: `${m.replace('x', ' × ')}${n ? ' ' + n : ''}` }));

export function maakStelling(preset) {
  const s = preset.std, r = preset.bereik, buiten = !!preset.buiten;
  const planken = buiten ? [['28x120', 'trall'], ['28x145', 'trall'], ['28x70', 'staketribba'], ['22x95', 'trall'], ['45x95', '']] : [['22x145', 'baspanel'], ['22x120', 'baspanel'], ['20x120', 'råspont'], ['21x95', 'geschaafd'], ['45x95', '']];
  return {
    id: preset.id, naam: preset.naam, sv: preset.sv, categorie: preset.categorie, buiten, beschrijving: preset.beschrijving,
    parameters: [
      { id: 'breedte', label: 'Breedte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: r.breedte[0], max: r.breedte[1], stap: 10, standaard: s.breedte },
      { id: 'hoogte', label: 'Hoogte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: r.hoogte[0], max: r.hoogte[1], stap: 10, standaard: s.hoogte },
      { id: 'diepte', label: 'Diepte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: r.diepte[0], max: r.diepte[1], stap: 10, standaard: s.diepte },
      { id: 'legborden', label: 'Aantal legborden', groep: 'Afmetingen', type: 'getal', min: 1, max: r.legborden ?? 8, stap: 1, standaard: s.legborden },
      { id: 'onderste', label: 'Hoogte onderste legbord', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 40, max: 400, stap: 10, standaard: s.onderste ?? 100 },
      ...(buiten ? [houtsoortParameter(MAT_BUITEN)] : []),
      { id: 'staander', label: 'Staanders', groep: 'Materiaal', type: 'keuze', standaard: s.staander ?? '45x45', opties: opt([['45x45', ''], ['45x70', ''], ['45x95', '']]) },
      { id: 'plank', label: 'Legbordplanken', groep: 'Materiaal', type: 'keuze', standaard: s.plank, opties: opt(planken) },
      ...(buiten ? [bevMatParameter('rvs_a2')] : []),
      afwerkingParameter(s.afwerking ?? 'geen'),
    ],
    groepen: (p) => (buiten ? MAT_BUITEN[p.materiaal].groepen : ['konstruktionsvirke', 'panel', 'planhyvlat']),
    bevMat: () => 'forzinkad',
    bouw(p, b) { bouwStelling(p, b, preset); },
  };
}

function bouwStelling(p, b, preset) {
  const buiten = !!preset.buiten;
  const { t: st, w: sw } = parseMaat(p.staander);     // st langs X, sw langs Y
  const regel = buiten ? '45x45' : '45x45';
  const { t: tr, w: wr } = parseMaat(regel);
  const { t: tp, w: wp } = parseMaat(p.plank);
  const B = p.breedte, D = p.diepte, H = p.hoogte, n = p.legborden;
  const gap = 8;
  const schroef = buiten ? (tp <= 28 ? 'trallskruv' : 'konstruktionsskruv5') : 'konstruktionsskruv5';
  if (D < 2 * sw + 40) { b.melding('fout', 'Diepte te klein voor deze staanders.'); b.afbreken(); return; }
  const zTop = H - tp;                                   // bovenste legbord op de top
  const onderste = Math.min(p.onderste, n > 1 ? zTop - 150 * (n - 1) : zTop);
  if (onderste < p.onderste) b.aangepast(`Onderste legbord begrensd op ${Math.round(onderste)} mm: met ${n} legborden en 150 mm ertussen past het niet hoger.`);
  if (onderste < 50) { b.melding('fout', 'Te veel legborden voor deze hoogte.'); b.afbreken(); return; }
  const zs = n === 1 ? [onderste] : Array.from({ length: n }, (_, i) => onderste + (i * (zTop - onderste)) / (n - 1));
  // frames: x-posities (buitenkant staander links)
  const nVelden = Math.max(1, Math.ceil((B - 2 * st) / (preset.maxVeld ?? 1000)));
  const frameX = Array.from({ length: nVelden + 1 }, (_, i) => -B / 2 + (i * (B - st)) / nVelden);
  for (const [fi, x0] of frameX.entries()) {
    b.begin(fi > 0 && fi < frameX.length - 1 ? 'Middenframe' : 'Zijframe', 'staanders met dwarsregels, plat op de vloer in elkaar zetten');
    for (const sy of [1, -1]) {
      const y0 = sy > 0 ? D / 2 - sw : -D / 2;
      b.blok({ naam: 'Staander', doorsnede: p.staander, min: [x0, y0, 0], max: [x0 + st, y0 + sw, H] });
    }
    // dwarsregel onder elk legbord, aan de binnenkant van het frame (voor eind-frames) of erop gecentreerd
    const xr = fi === 0 ? x0 + st : fi === frameX.length - 1 ? x0 - tr : x0 + st / 2 - tr / 2;
    const midden = fi > 0 && fi < frameX.length - 1;
    for (const z of zs) {
      const za = z - wr;
      if (midden) {
        // middenframe: regel aan beide kanten van de staander
        for (const xx of [x0 - tr, x0 + st]) {
          b.blok({ naam: 'Dwarsregel', doorsnede: regel, min: [xx, -D / 2, za], max: [xx + tr, D / 2, z] });
          for (const sy of [1, -1]) b.schroef({ pos: [xx === x0 - tr ? xx : xx + tr, sy * (D / 2 - sw / 2), za + wr / 2], dir: [xx === x0 - tr ? 1 : -1, 0, 0], door: tr, ontvang: st, type: 'konstruktionsskruv5', label: 'dwarsregel–staander (+ lijm)' });
        }
      } else {
        b.blok({ naam: 'Dwarsregel', doorsnede: regel, min: [xr, -D / 2, za], max: [xr + tr, D / 2, z] });
        const kant = fi === 0 ? -1 : 1;                  // schroef vanaf de binnenkant door de regel
        for (const sy of [1, -1]) b.schroef({ pos: [fi === 0 ? xr + tr : xr, sy * (D / 2 - sw / 2), za + wr / 2], dir: [kant, 0, 0], door: tr, ontvang: st, type: 'konstruktionsskruv5', label: 'dwarsregel–staander (+ lijm)' });
      }
      b.lijmen(2);
    }
    // tussenregels in de zijkanten (bv. haardhout valt er niet uit)
    if (preset.zijRegels && !midden) {
      const niveaus = [0, ...zs];
      for (let i = 1; i < niveaus.length; i++) {
        const za = niveaus[i - 1] + (i === 1 ? 0 : tp), zb = niveaus[i] - wr;
        const nTus = Math.floor((zb - za) / 200);
        for (let q = 1; q <= nTus; q++) {
          const zq = za + (q * (zb - za)) / (nTus + 1) - wr / 2;
          b.blok({ naam: 'Zijregel', doorsnede: regel, min: [xr, -D / 2, zq], max: [xr + tr, D / 2, zq + wr] });
          const kant = fi === 0 ? -1 : 1;
          for (const sy of [1, -1]) b.schroef({ pos: [fi === 0 ? xr + tr : xr, sy * (D / 2 - sw / 2), zq + wr / 2], dir: [kant, 0, 0], door: tr, ontvang: st, type: 'konstruktionsskruv5', label: 'zijregel–staander' });
        }
      }
    }
    b.eind();
  }
  // legborden: planken tussen de buitenste frames (ze lopen door over middenframes)
  const nPl = Math.max(1, Math.ceil((D + gap) / (wp + gap) - 1e-6));   // legbord helemaal vol: planken op breedte rippen
  const wEcht = (D - (nPl - 1) * gap) / nPl;
  if (wEcht > wp + 0.5) b.melding('info', 'Legbordplanken iets smaller dan de diepte: er blijft een grotere spleet.');
  const breedte = Math.min(wp, wEcht);
  const sp = nPl > 1 ? (D - nPl * breedte) / (nPl - 1) : 0;
  // per veld: plank van binnenkant frame tot binnenkant volgend frame, rust op de dwarsregels aan beide uiteinden
  for (let v = 0; v < nVelden; v++) {
    const x0 = frameX[v] + st, x1 = frameX[v + 1];
    const rL = x0 + tr / 2, rR = x1 - tr / 2;            // hart dwarsregels in dit veld
    for (const z of zs) for (let i = 0; i < nPl; i++) {
      const y0 = -D / 2 + i * (breedte + sp);
      b.blok({ naam: 'Legbordplank', zicht: 'boven', doorsnede: p.plank, min: [x0, y0, z], max: [x1, y0 + breedte, z + tp], rip: Math.abs(breedte - wp) > 0.01 ? breedte : undefined, ripSneden: 1 });
      for (const x of [rL, rR]) b.schroef({ vanAchter: true, pos: [x, y0 + breedte / 2, z + tp], dir: [0, 0, -1], door: tp, ontvang: wr, type: schroef, label: 'legbord–regel' });
    }
  }
  // langsregels achter (stabiliteit in de lengte)
  const zl = [zs[0] - wr - 5 - wr, H - 120].filter((z, i, a) => z >= 0 && (i === 0 || Math.abs(z - a[0]) > wr + 10 || a[0] < 0));
  for (const z of zl) {
    b.blok({ naam: 'Langsregel achter', doorsnede: regel, min: [-B / 2, D / 2, z], max: [B / 2, D / 2 + tr, z + wr] });
    // van binnenuit door de achterste staander in de langsregel: geen schroefkoppen aan de achterkant
    for (const x0 of frameX) b.schroef({ paar: true, pos: [x0 + st / 2, D / 2 - sw, z + wr / 2], dir: [0, 1, 0], door: sw, ontvang: tr, inslag: Math.max(12, tr - 6), type: 'konstruktionsskruv5', label: 'staander–langsregel (van binnenuit)' });
  }
  // sterkte
  const veld = (B - st) / nVelden;
  const q = preset.lastPerM ?? 0.5;
  b.buiging({ naam: `Legbordplank (${preset.lastNaam ?? '50 kg/m'})`, L: veld, t: tp, w: breedte, n: 1, P: 0.625 * q * veld * (breedte / D) * 2, duration: 'long' });
  if (H > 1000) { b.melding('let op', 'Hoge stelling: aan de muur verankeren met 2 hoekijzers.'); b.muuranker({ kant: 1, toelichting: 'stelling aan de muur' }); }

  b.maat('voor', [-B / 2, 0, H], [B / 2, 0, H], 'h', 'boven', 0);
  b.maat('voor', [-B / 2, 0, 0], [-B / 2, 0, H], 'v', 'links', 0);
  if (n > 1) b.maat('voor', [-B / 2, 0, zs[0] + tp], [-B / 2, 0, zs[1] + tp], 'v', 'links', 1);
  b.maat('zij', [0, -D / 2, H], [0, D / 2, H], 'h', 'boven', 0);
  b.infoRegel('Buitenmaat (B × D × H)', `${B} × ${D + tr} × ${H} mm`);
  b.infoRegel('Legborden', `${n} × ${Math.round(B)} × ${D} mm, ${nPl} planken per legbord`);

  b.stap('Zaag staanders, dwarsregels, legbordplanken en langsregels op lengte (zaaglijst).');
  b.stap('Maak de zijframes plat op de vloer: 2 staanders + dwarsregels op de legbordhoogtes (2 schroeven per kruising, lijm).');
  b.stap('Zet de frames rechtop, schroef de langsregels achter vast en controleer haaksheid.');
  b.stap('Schroef de legbordplanken op de dwarsregels (planken aan de voor- en achterkant passen tussen de staanders).');
  if (H > 1000) b.stap('Veranker de stelling aan de muur.');
}
