// Leunende ladder tegen de muur: twee schuine stijlen (parallellogram), met
// horizontale legplanken op klosjes (ladderrek, plantentrap) of sporten van rondhout
// (handdoekenladder). Bovenregel achter voor stijfheid, bovenkant aan de muur zetten.
import { parseMaat } from '../kern/catalogus.js';
import { rad, norm } from '../kern/geo.js';
import { afwerkingParameter, houtsoortParameter, HOUT_BUITEN } from '../bouwstenen/parameters.js';

const MAT_BUITEN = HOUT_BUITEN;

/** preset: {id,naam,sv,categorie,beschrijving,buiten,soort:'legplank'|'sport',std,bereik} */
export function maakLadder(preset) {
  const s = preset.std, r = preset.bereik, buiten = !!preset.buiten;
  const sport = preset.soort === 'sport';
  return {
    id: preset.id, naam: preset.naam, sv: preset.sv, categorie: preset.categorie, buiten, beschrijving: preset.beschrijving,
    parameters: [
      { id: 'hoogte', label: 'Hoogte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: r.hoogte[0], max: r.hoogte[1], stap: 10, standaard: s.hoogte },
      { id: 'breedte', label: 'Breedte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: r.breedte[0], max: r.breedte[1], stap: 10, standaard: s.breedte },
      { id: 'hoek', label: 'Hoek t.o.v. de muur', groep: 'Afmetingen', type: 'getal', eenheid: '°', min: 8, max: 25, stap: 1, standaard: s.hoek },
      { id: 'treden', label: sport ? 'Aantal sporten' : 'Aantal legplanken', groep: 'Afmetingen', type: 'getal', min: 2, max: r.treden ?? 8, stap: 1, standaard: s.treden },
      ...(buiten ? [houtsoortParameter(MAT_BUITEN)] : []),
      { id: 'stijl', label: 'Stijlen', groep: 'Materiaal', type: 'keuze', standaard: s.stijl, opties: (buiten ? ['45x70', '45x95'] : ['45x45', '45x70', '21x69', '21x95']).map((m) => ({ waarde: m, label: m.replace('x', ' × ') + ' mm' })) },
      ...(sport ? [] : [{ id: 'plank', label: 'Legplanken', groep: 'Materiaal', type: 'keuze', standaard: s.plank, opties: (buiten ? ['28x120', '28x145', '22x95'] : ['21x95', '21x118', '22x145']).map((m) => ({ waarde: m, label: m.replace('x', ' × ') + ' mm' })) }]),
      afwerkingParameter(buiten ? 'traolja' : 'mobelolja'),
    ],
    groepen: (p) => (buiten ? MAT_BUITEN[p.materiaal].groepen : ['planhyvlat', 'konstruktionsvirke', 'panel', 'rundstav']),
    bevMat: () => (buiten ? 'rvs_a2' : 'forzinkad'),
    bouw(p, b) { bouwLadder(p, b, preset); },
  };
}

function bouwLadder(p, b, preset) {
  const buiten = !!preset.buiten, sport = preset.soort === 'sport';
  const { t: ts, w: ws } = parseMaat(p.stijl);              // ts langs X, ws in het schuine vlak
  const H = p.hoogte, Bw = p.breedte, a = rad(p.hoek), ta = Math.tan(a), ca = Math.cos(a);
  const wh = ws / ca;
  const yA = (z) => -(H - z) * ta;                           // achterkant stijl; muur op y = 0
  const yV = (z) => yA(z) - wh;                              // voorkant stijl
  const xi = Bw / 2 - ts;                                    // binnenkant stijl
  const schroef = buiten ? 'konstruktionsskruv5' : 'traskruv';

  for (const s of [1, -1]) {
    const x0 = s > 0 ? xi : -Bw / 2;
    const poly = [[x0, yV(0), 0], [x0, yA(0), 0], [x0, yA(H), H], [x0, yV(H), H]];
    b.deel({ naam: 'Stijl', doorsnede: p.stijl, poly, n: [1, 0, 0], as: norm([0, ta, 1]), lengte: H / ca + ws * ta, hoekA: p.hoek, hoekB: p.hoek, opmerking: 'beide uiteinden parallel, horizontaal in het werk' });
  }
  // bovenregel achter tegen de muur
  const zBR = H - 80;
  const br = sport ? '21x43' : '21x69';
  const { t: tbr, w: wbr } = parseMaat(br);
  // bovenregel binnen de stijl op zijn laagste punt (stijl helt naar achter)
  const yBR = yA(zBR) - 2;
  b.blok({ naam: 'Bovenregel', doorsnede: br, groepen: buiten ? ['tryckimpregnerat', 'trall', 'planhyvlat'] : ['planhyvlat'], min: [-xi, yBR - tbr, zBR], max: [xi, yBR, zBR + wbr] });
  // twee deuvels Ø8 per uiteinde + lijm (geen schroefkoppen in de zijkant van de stijlen)
  for (const s of [1, -1]) for (const dz of [-0.25, 0.25]) b.gat({ pos: [s * (xi - 25), yBR - tbr / 2, zBR + wbr / 2 + dz * wbr], dir: [s, 0, 0], d: 8, L: 25 + Math.min(25, ts - 8), label: 'deuvel Ø8 + lijm (bovenregel–stijl)' });
  b.lijmen(2);
  b.artikel('houtdeuvel', 4, 'bovenregel in de stijlen');

  const z0 = sport ? 300 : 250, zN = H - (sport ? 150 : 250);
  const minAfst = sport ? 180 : 200;                       // vrije ruimte voor potten / handdoeken
  const nMax = Math.max(1, Math.floor((zN - z0) / minAfst) + 1);
  let n = p.treden;
  if (n > nMax) { b.aangepast( `Bij ${H} mm hoogte passen maximaal ${nMax} ${sport ? 'sporten' : 'legplanken'} (minstens ${minAfst} mm ertussen): ${nMax} gebruikt.`); n = nMax; }
  // gelijkmatig verdeeld tussen onderste en bovenste positie; één legplank halverwege
  const zs = n === 1 ? [Math.round((z0 + zN) / 2)] : Array.from({ length: n }, (_, i) => Math.round(z0 + (i * (zN - z0)) / (n - 1)));

  if (sport) {
    const r = '27x27';
    for (const z of zs) {
      const yc = (yA(z) + yV(z)) / 2;
      const sportDeel = b.blok({ naam: 'Sport (rondhout ø27)', doorsnede: r, groepen: ['rundstav'], min: [-xi, yc - 13.5, z - 13.5], max: [xi, yc + 13.5, z + 13.5] });
      // sport 15 mm in een geboord gat in elke stijl (pen-in-gat) + lijm: niets zichtbaar aan de buitenkant
      sportDeel.lengte += 2 * Math.min(15, ts - 10); sportDeel.opmerking = `${2 * Math.min(15, ts - 10)} mm langer: ${Math.min(15, ts - 10)} mm in elke stijl (gat Ø27)`;
      for (const s of [1, -1]) b.gat({ pos: [s * (xi - 10), yc, z], dir: [s, 0, 0], d: 27, L: 10 + Math.min(15, ts - 10), label: 'gat Ø27 voor de sport (+ lijm)' });
      b.lijmen(2);
    }
    b.buiging({ naam: 'Sport (natte handdoeken, 5 kg)', L: 2 * xi, t: 27, w: 27, n: 1, P: 50 });
  } else {
    const { t: tp, w: wp } = parseMaat(p.plank);
    const kl = '21x43', { t: tk, w: wk } = parseMaat(kl);
    for (const [iz, z] of zs.entries()) {
      b.begin(`Legplank ${iz + 1} (van onder)`, 'planken op twee klosjes; klosjes tegen de stijlen');
      // klosje aan de binnenkant van elke stijl, binnen het stijl-bereik op die hoogte
      // klosje loopt van de voorkant van de stijl tot tegen de muur; vast in het deel dat tegen de stijl ligt
      const za = z - wk, ya0 = yV(z) + 3, ya1 = -5, yStijl = (yV(z) + yA(za)) / 2;
      for (const s of [1, -1]) {
        const x0 = s > 0 ? xi - tk : -xi;
        b.blok({ naam: 'Klosje', doorsnede: kl, groepen: buiten ? ['tryckimpregnerat', 'trall', 'planhyvlat'] : ['planhyvlat'], min: [x0, ya0, za], max: [x0 + tk, ya1, z] });
        b.schroef({ pos: [s > 0 ? x0 : x0 + tk, yStijl, za + wk / 2], dir: [s, 0, 0], door: tk, ontvang: ts, type: buiten ? 'konstruktionsskruv5' : 'traskruv', label: 'klosje–stijl (+ lijm)' });
        b.lijmen(1);
      }
      // legplanken van voorkant stijl tot tegen de muur
      const D = -5 - yV(z);
      // volle planken; de achterste plank in de lengte rippen zodat de legplank tot tegen de muur loopt
      let np = Math.max(1, Math.ceil((D + 5) / (wp + 5) - 1e-6)), gap = 5;
      let laatste = D - (np - 1) * (wp + gap);
      if (laatste < 25 && np > 1) { np -= 1; laatste = D - (np - 1) * (wp + gap); }
      if (laatste > wp) { gap = 5 + (laatste - wp) / Math.max(1, np - 1); laatste = wp; }
      const breedtes = Array.from({ length: np }, (_, i) => (i === np - 1 ? Math.min(wp, laatste) : wp));
      let y0 = yV(z);
      for (const wE of breedtes) {
        b.blok({ naam: 'Legplank', zicht: 'boven', doorsnede: p.plank, min: [-xi, y0, z], max: [xi, y0 + wE, z + tp], rip: Math.abs(wE - wp) > 0.01 ? wE : undefined, ripSneden: 1 });
        const ys = Math.min(ya1 - 8, Math.max(ya0 + 8, y0 + wE / 2));
        if (ys > y0 + 5 && ys < y0 + wE - 5) for (const s of [1, -1]) b.schroef({ vanAchter: true, pos: [s * (xi - tk / 2), ys, z + tp], dir: [0, 0, -1], door: tp, ontvang: wk, type: buiten ? 'trallskruv' : 'traskruv', label: 'legplank–klosje' });
        else b.melding('let op', 'Een legplank ligt voor/achter het klosje: lijm of een extra latje eronder.');
        y0 += wE + gap;
      }
      b.eind();
    }
    const Dmax = -5 - yV(zs[0]);
    b.buiging({ naam: 'Legplank (10 kg potten/boeken)', L: 2 * xi - tk, t: tp, w: Math.min(wp, Dmax), n: 1, P: 100, duration: 'long' });
    b.infoRegel('Diepte legplanken', `${Math.round(-5 - yV(zs[zs.length - 1]))}–${Math.round(Dmax)} mm (onder dieper)`);
  }
  b.melding('let op', 'Zet de ladder bovenaan vast aan de muur (hoekijzer of ophangoog), zeker met kinderen of katten in huis.');
  b.muuranker({ kant: 1, toelichting: 'bovenkant aan de muur' });

  b.maat('zij', [0, yV(0), 0], [0, 0, 0], 'h', 'onder', 0);
  b.maat('zij', [0, 0, 0], [0, 0, H], 'v', 'rechts', 0);
  b.maat('voor', [-Bw / 2, 0, H], [Bw / 2, 0, H], 'h', 'boven', 0);
  b.tekst('zij', [0, yV(0) + 30, 150], `${p.hoek}°`);
  b.infoRegel('Buitenmaat (B × D × H)', `${Bw} × ${Math.round(-yV(0))} × ${H} mm`);

  b.stap('Zaag de stijlen met beide uiteinden parallel onder de hoek (zaag één, gebruik die als mal).');
  b.stap(sport ? 'Boor in de stijlen gaten voor de sporten (Ø4, schroef van buiten in de kopse kant van het rondhout) en verlijm.' : 'Lijm en schroef de klosjes aan de binnenkant van de stijlen, waterpas gemeten (de stijlen staan schuin!).');
  b.stap('Verbind de stijlen met de bovenregel en controleer dat de ladder niet scheef staat.');
  if (!sport) b.stap('Leg de legplanken op de klosjes en schroef ze vast.');
  b.stap('Zet de ladder tegen de muur en zet de bovenkant vast.');
}
