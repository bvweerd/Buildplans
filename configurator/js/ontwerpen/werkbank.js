// Werkbank: poten met regels die aan de buitenkant op de poten geschroefd
// worden (sterk, eenvoudig), tussenregels onder het blad, optionele onderplank.
import { verdeelPlanken } from '../bouwstenen/verdeel.js';
import { parseMaat } from '../kern/catalogus.js';
import { binnen } from '../kern/geo.js';
import { bladParameters, bladDikte, bouwBlad, opBlad, plankMiddens } from '../bouwstenen/blad.js';
import { afwerkingParameter } from '../bouwstenen/parameters.js';
import { assen, hoekbalkje, HOEKBALKJE } from '../bouwstenen/basis.js';

export default {
  id: 'werkbank',
  categorie: 'Werkplaats',
  naam: 'Werkbank',
  sv: 'Arbetsbänk',
  buiten: false,
  beschrijving: 'Stevige werkbank van constructiehout: regels op de poten geschroefd, blad van verlijmde balken, losse planken of plaat, met onderplank. Het eerste project – daarop bouw je de rest.',
  parameters: [
    { id: 'lengte', label: 'Lengte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 900, max: 2700, stap: 50, standaard: 1600 },
    { id: 'diepte', label: 'Diepte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 450, max: 900, stap: 10, standaard: 650 },
    { id: 'hoogte', label: 'Werkhoogte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 750, max: 1050, stap: 10, standaard: 900, hint: 'vuistregel: polshoogte bij hangende armen' },
    { id: 'overstek', label: 'Overstek blad', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 0, max: 100, stap: 5, standaard: 40, hint: 'handig om klemmen aan het blad te zetten' },
    ...bladParameters({ binnen: true, standaardType: 'verlijmd', standaardDoorsnede: '45x145', doorsneden: [
      ['45x145', 'constructiehout'], ['45x120', 'constructiehout'], ['45x95', 'constructiehout'], ['21x118', 'geschaafd grenen'], ['22x145', 'baspanel (ruw)']] }).map((x) => (x.id === 'bladRichting' ? { ...x, standaard: 'lengte' } : x)),
    { id: 'poot', label: 'Poten', groep: 'Onderstel', type: 'keuze', standaard: '45x95', opties: [{ waarde: '45x95', label: '45 × 95 mm' }, { waarde: '70x70', label: '70 × 70 mm' }, { waarde: '95x95', label: '95 × 95 mm' }] },
    { id: 'regel', label: 'Regels', groep: 'Onderstel', type: 'keuze', standaard: '45x95', opties: [{ waarde: '45x95', label: '45 × 95 mm' }, { waarde: '45x120', label: '45 × 120 mm' }, { waarde: '45x145', label: '45 × 145 mm' }] },
    { id: 'onderplank', label: 'Onderplank', groep: 'Onderstel', type: 'vink', standaard: true },
    afwerkingParameter('geen', { groep: 'Afwerking' }),
  ],
  groepen: () => ['konstruktionsvirke', 'planhyvlat', 'panel'],
  bevMat: () => 'forzinkad',

  bouw(p, b) {
    const H = p.hoogte, ov = p.overstek;
    const { t: tl, w: wl } = parseMaat(p.poot);           // poot: wl langs X, tl langs Y
    const { t: tr, w: wr } = parseMaat(p.regel);           // regel: tr dik, wr hoog
    const tt = bladDikte(p);
    const hp = H - tt;

    // ---- blad ----
    // dunne losse planken: de buitenste plank moet tot op het hoekbalkje reiken (aan de korte kant over de poot
    // heen, aan de lange kant over de regel) – dan blijven de buitenste planken vol en komt de gerepte in het midden
    const reik = tt <= 28 ? (p.bladRichting === 'breedte' ? wl - HOEKBALKJE.binnen.b : tr) + 22 : 0;
    const nBlad0 = b.delen.length;
    const blad = bouwBlad(b, p, { x0: -p.lengte / 2, x1: p.lengte / 2, y0: -p.diepte / 2, y1: p.diepte / 2, z: hp, overstek: p.overstek + Math.max(0, reik - 30) });
    const nBlad1 = b.delen.length;
    const L = blad.x1 - blad.x0, B = blad.y1 - blad.y0;
    let ovX = ov, ovY = ov;
    if (blad.type === 'planken') { // buitenste plank moet op een regel rusten
      const pl = blad.planken, wpl = Math.min(pl[0].a1 - pl[0].a0, pl[pl.length - 1].a1 - pl[pl.length - 1].a0);   // buitenste planken
      // ≥ 35 mm van de buitenste plank op de regel; dunne planken ook ≥ 22 mm op het hoekbalkje (zie onder)
      const dunP = tt <= 28, hbB = HOEKBALKJE.binnen.b;
      const maxY = Math.max(0, Math.floor(Math.min(wpl - 35, dunP ? wpl - tr - 22 : Infinity)));
      const maxX = Math.max(0, Math.floor(Math.min(wpl - 35, dunP ? wpl - wl + hbB - 22 : Infinity)));
      if (blad.richting === 'lengte' && ov > maxY) { ovY = maxY; b.aangepast(`Overstek aan de lange kanten begrensd op ${maxY} mm (buitenste plank moet op de regel${dunP ? ' en het hoekbalkje' : ''} rusten).`); }
      if (blad.richting === 'breedte' && ov > maxX) { ovX = maxX; b.aangepast(`Overstek aan de korte kanten begrensd op ${maxX} mm (buitenste plank moet op de regel${dunP ? ' en het hoekbalkje' : ''} rusten).`); }
    }
    const X = L / 2 - ovX, Y = B / 2 - ovY;                // buitenkant regels
    if (X - wl - tr < 150 || Y - tr - tl < 40) { b.melding('fout', 'Werkbank te klein voor deze poten en regels.'); b.afbreken(); return; }

    // ---- poten ----
    const poten = (sx) => { for (const sy of [1, -1]) {
      const x0 = sx > 0 ? X - wl : -X, y0 = sy > 0 ? Y - tr - tl : -(Y - tr);
      b.blok({ naam: 'Poot', doorsnede: p.poot, min: [x0, y0, 0], max: [x0 + wl, y0 + tl, hp] });
    } };

    // ---- regels (boven en onder) ----
    const zb = 150;
    const xInner = X - wl - tr;                             // hart korte regel = xInner + tr/2
    const span = 2 * xInner;
    const nMid = Math.max(0, Math.ceil(span / 800) - 1);
    const midX = Array.from({ length: nMid }, (_, i) => -xInner + ((i + 1) * span) / (nMid + 1) - tr / 2);
    const bovenRegels = []; // [x0,x1,y0,y1] voetafdruk voor bladschroeven
    // korte regel van zijframe s: tegen de binnenkant van de poten, door de poot heen geschroefd
    const kort = (s, z0, naamK, metMidden) => {
      const x0 = s > 0 ? xInner : -xInner - tr;
      b.blok({ naam: naamK, doorsnede: p.regel, min: [x0, -(Y - tr), z0], max: [x0 + tr, Y - tr, z0 + wr] });
      if (metMidden) bovenRegels.push([x0, x0 + tr, -(Y - tr), Y - tr]);
      for (const sy of [1, -1]) for (const dz of [-0.25, 0.25])
        b.schroef({ pos: [s * X, sy * (Y - tr - tl / 2), z0 + wr / 2 + dz * wr], dir: [-s, 0, 0], door: wl, ontvang: tr, inslag: 40, type: 'konstruktionsskruv6', label: 'poot–korte regel' });
    };
    // lange regels aan de buitenkant op de poten, ook in de kopse kant van de korte regels geschroefd
    const lang = (z0, naamL, metMidden) => {
      for (const s of [1, -1]) {
        const y0 = s > 0 ? Y - tr : -Y;
        b.blok({ naam: naamL, doorsnede: p.regel, min: [-X, y0, z0], max: [X, y0 + tr, z0 + wr], opmerking: 'op de poten geschroefd (buitenkant)' });
        if (metMidden) bovenRegels.push([-X, X, y0, y0 + tr]);
        // lange regel → poot: 2 schroeven per kruising
        for (const sx of [1, -1]) for (const dz of [-0.25, 0.25])
          b.schroef({ pos: [sx * (X - wl / 2), s * Y, z0 + wr / 2 + dz * wr], dir: [0, -s, 0], door: tr, ontvang: tl, type: 'konstruktionsskruv6', label: 'lange regel–poot' });
        for (const sx of [1, -1]) for (const dz of [-0.25, 0.25]) {
          const x0 = sx > 0 ? xInner : -xInner - tr;
          b.schroef({ pos: [x0 + tr / 2, s * Y, z0 + wr / 2 + dz * wr], dir: [0, -s, 0], door: tr, ontvang: 80, type: 'konstruktionsskruv6', label: 'lange regel–korte regel' });
        }
      }
      if (metMidden) for (const x0 of midX) {
        b.blok({ naam: 'Tussenregel', doorsnede: p.regel, min: [x0, -(Y - tr), z0], max: [x0 + tr, Y - tr, z0 + wr] });
        bovenRegels.push([x0, x0 + tr, -(Y - tr), Y - tr]);
        for (const sy of [1, -1]) for (const dz of [-0.25, 0.25])
          b.schroef({ pos: [x0 + tr / 2, sy * Y, z0 + wr / 2 + dz * wr], dir: [0, -sy, 0], door: tr, ontvang: 80, type: 'konstruktionsskruv6', label: 'lange regel–tussenregel' });
      }
    };
    // eerst de twee zijframes (2 poten + korte regel boven [+ onder]), dan de lange regels
    for (const sx of [1, -1]) {
      b.begin('Zijframe', `2 poten + korte regel boven${p.onderplank ? ' en onder' : ''}, door de poot geschroefd`);
      poten(sx);
      kort(sx, hp - wr, 'Korte regel boven', true);
      if (p.onderplank) kort(sx, zb, 'Korte regel onder', false);
      b.eind();
    }
    lang(hp - wr, 'Lange regel boven', true);
    if (p.onderplank) lang(zb, 'Lange regel onder', false);

    const k = { B, H, L, X, Y, blad, bovenRegels, hp, midX, nBlad0, nBlad1, nMid, tl, tr, tt, wl, wr, xInner, zb };
    Object.assign(k, bladVastzetten(p, b, k));
    onderplank(p, b, k);
    sterkteEnInfo(p, b, k);
  },
};

/** Blad op de regels: dun blad van onderaf door hoekbalkjes, dik blad met een lange schroef door de regel. */
function bladVastzetten(p, b, k) {
  const { H, X, Y, blad, bovenRegels, hp, midX, nBlad0, nBlad1, tl, tr, tt, wr, xInner } = k;
  const dun = tt <= 28, hb = HOEKBALKJE.binnen;
  const dragers = dun ? [] : bovenRegels;
  if (dun) {
    const yB = Y - tr - hb.b - 2;
    // korte regels: balkje aan de buitenkant, tussen de poten – daar ligt de buitenste plank (boven poot en regel)
    const yP = Y - tr - tl - 2;
    const dw = [[xInner + tr, 1, yP], [-xInner - tr, -1, yP], ...midX.map((x0) => [x0 + tr, 1, yB])];
    for (const [v, kant, half] of dw) {
      hoekbalkje(assen(b, { u: [0, 1, 0], v: [1, 0, 0] }), { naam: 'Hoekbalkje bovenregel kort', u0: -half, u1: half, v, kant, z: hp, buiten: false, ontvang: tr, label: 'hoekbalkje–bovenregel (+ lijm)' });
      dragers.push([Math.min(v, v + kant * hb.b), Math.max(v, v + kant * hb.b), -half, half]);
    }
    // lange balkjes in stukken tussen de tussenregels (+ hun balkje)
    const cuts = midX.map((x0) => [x0, x0 + tr + hb.b]).sort((a, c) => a[0] - c[0]);
    let x = -xInner;
    for (const [c0, c1] of [...cuts, [xInner, xInner]]) {
      if (c0 - x >= 60) for (const sy of [1, -1]) {
        hoekbalkje(assen(b), { naam: 'Hoekbalkje bovenregel', u0: x, u1: c0, v: sy * (Y - tr), kant: -sy, z: hp, buiten: false, ontvang: tr, label: 'hoekbalkje–bovenregel (+ lijm)' });
        dragers.push([x, c0, ...(sy > 0 ? [Y - tr - hb.b, Y - tr] : [-(Y - tr), -(Y - tr) + hb.b])]);
      }
      x = c1;
    }
  }
  const opRegel = (x, y) => dragers.some(([a0, a1, c0, c1]) => x >= a0 + 8 && x <= a1 - 8 && y >= c0 + 8 && y <= c1 - 8);
  const schroefBlad = (x, y) => {
    let [x2, y2] = opBlad(blad, x, y);
    // verlijmd blad: niet precies op een lijmnaad schroeven
    if (blad.type === 'verlijmd') for (const q of blad.planken) {
      const langs = blad.richting === 'lengte', v = langs ? y2 : x2;
      for (const naad of [q.a0, q.a1]) if (Math.abs(v - naad) < 12) { const v2 = naad + (v >= naad ? 12 : -12); if (langs) y2 = v2; else x2 = v2; }
    }
    if (!opRegel(x2, y2)) return;
    b.schroef({ vanAchter: true, pos: [x2, y2, H], dir: [0, 0, -1], door: tt, ontvang: dun ? hb.h : wr, type: dun ? 'traskruv' : 'konstruktionsskruv5', label: dun ? 'blad–hoekbalkje' : 'blad–regel' });
  };
  const perPlankX = blad.type === 'planken' && blad.richting === 'breedte';
  const perPlankY = blad.type === 'planken' && blad.richting === 'lengte';
  const xs = perPlankX ? plankMiddens(blad).map((x) => Math.min(Math.max(x, -X + 12), X - 12)) : Array.from({ length: Math.max(2, Math.round((2 * X) / 300)) }, (_, i) => -X + 60 + (i * (2 * X - 120)) / Math.max(1, Math.round((2 * X) / 300) - 1));
  for (const x of xs) for (const s of [1, -1]) schroefBlad(x, s * (dun ? Y - tr - hb.b / 2 : Y - tr / 2));
  const dwars = dun ? [-xInner - tr - hb.b / 2, xInner + tr + hb.b / 2, ...midX.map((x) => x + tr + hb.b / 2)] : [-xInner - tr / 2, xInner + tr / 2, ...midX.map((x) => x + tr / 2)];
  const ys = perPlankY ? plankMiddens(blad).map((y) => Math.min(Math.max(y, -Y + 12), Y - 12)) : [-(Y - tr) / 2, (Y - tr) / 2];
  for (const x of dwars) for (const y of ys) schroefBlad(x, y);
  // planken die tussen deze posities vallen: 2 schroeven door de drager (balkje of regel) eronder
  for (const d of b.delen.slice(nBlad0, nBlad1)) {
    if (b.bevestiging.some((f) => f.pos && binnen(d, f.pos.map((v, i) => v + f.dir[i] * (f.L - 2))))) continue;
    const pts = [...d.onder, ...d.boven], lo = [0, 1].map((i) => Math.min(...pts.map((q) => q[i]))), hi = [0, 1].map((i) => Math.max(...pts.map((q) => q[i])));
    const vl = dragers.map(([a0, a1, c0, c1]) => [[Math.max(lo[0], a0) + 9, Math.max(lo[1], c0) + 9], [Math.min(hi[0], a1) - 9, Math.min(hi[1], c1) - 9]]).filter(([q0, q1]) => q0[0] <= q1[0] && q0[1] <= q1[1]);
    let n = 0;
    for (const [q0, q1] of vl) {
      const lang = q1[0] - q0[0] >= q1[1] - q0[1] ? 0 : 1, stuk = q1[lang] - q0[lang];
      for (const t of vl.length === 1 && stuk >= 40 ? [0.25, 0.75] : [0.5]) {
        const c = [0, 1].map((i) => (i === lang ? q0[i] + t * stuk : (q0[i] + q1[i]) / 2));
        b.schroef({ vanAchter: true, pos: [c[0], c[1], H], dir: [0, 0, -1], door: tt, ontvang: dun ? hb.h : wr, type: dun ? 'traskruv' : 'konstruktionsskruv5', label: dun ? 'blad–hoekbalkje' : 'blad–regel' });
        n++;
      }
      if (n >= 2) break;
    }
  }
  return { dun };
}

/** Onderplank op hoekbalkjes tegen de onderregels. */
function onderplank(p, b, k) {
  const { X, Y, tr, wl, wr, xInner, zb } = k;
  if (p.onderplank) {
    const zTop = zb + wr, tsP = 22, wsP = 145;
    // hoekbalkje (grenen 21 × 33) tegen de binnenkant van elke lange onderregel, tussen de korte regels: de
    // onderplanken van onderaf door het balkje – geen 100 mm door de regel
    // ook tegen de binnenkant van de korte onderregels, tussen de balkjes van de lange regels
    const yK = Y - tr - HOEKBALKJE.binnen.b - 2;
    const hbK = [1, -1].map((sx) => /** @type {[number, ReturnType<typeof hoekbalkje>]} */ ([sx, hoekbalkje(assen(b, { u: [0, 1, 0], v: [1, 0, 0] }), { naam: 'Hoekbalkje onderregel kort', u0: -yK, u1: yK, v: sx * xInner, kant: -sx, z: zTop, buiten: false, ontvang: tr, label: 'hoekbalkje–onderregel (+ lijm)' })]));
    const hbs = [1, -1].map((sy) => hoekbalkje(assen(b), { naam: 'Hoekbalkje onderregel', u0: -xInner, u1: xInner, v: sy * (Y - tr), kant: -sy, z: zTop, buiten: false, ontvang: tr, label: 'hoekbalkje–onderregel (+ lijm)' }));
    for (const q of verdeelPlanken(-(X - wl), X - wl, wsP, 5, 80)) {   // geen strook < 80 mm: de buitenste plank ligt dan over het balkje
      const x0 = q.a0, wq = q.a1 - q.a0;
      b.blok({ naam: 'Onderplank', zicht: 'boven', doorsnede: '22x145', rip: q.rip, ripSneden: 1, min: [x0, -Y, zTop], max: [x0 + wq, Y, zTop + tsP] });
      const a0 = Math.max(x0 + 10, -xInner + 15), a1 = Math.min(x0 + wq - 10, xInner - 15);
      if (a1 >= a0) for (const hb of hbs) for (const x of a1 - a0 >= 30 ? [a0 + 0.15 * (a1 - a0), a1 - 0.15 * (a1 - a0)] : [(a0 + a1) / 2]) hb.onder(x, { ontvang: tsP, label: 'onderplank–hoekbalkje (van onderaf)' });
      // buitenste planken (boven de korte onderregel): door het balkje tegen de korte regel
      for (const [sx, hk] of hbK) {
        const lo = Math.max(x0 + 4, sx > 0 ? xInner - hk.b + 3 : -xInner + 3), hi = Math.min(x0 + wq - 4, sx > 0 ? xInner - 3 : -xInner + hk.b - 3);
        if (hi >= lo) for (const y of [-yK / 2, yK / 2]) hk.onder(y, { ontvang: tsP, label: 'onderplank–hoekbalkje (van onderaf)', dv: (lo + hi) / 2 - sx * (xInner - hk.b / 2) });
      }
    }
    b.buiging({ naam: 'Onderplank (zware machine 50 kg)', L: 2 * Y - tr, t: tsP, w: wsP, n: 1, P: 500, duration: 'long' });
  }
}

/** Sterkte, maten, info en bouwstappen. */
function sterkteEnInfo(p, b, k) {
  const { B, H, L, X, Y, blad, dun, midX, nMid, tr, tt, wl, wr, xInner, zb } = k;
  const stappen = [-xInner, ...midX.map((x) => x + tr / 2), xInner].sort((a, c) => a - c);
  let maxVeld = 0; for (let i = 1; i < stappen.length; i++) maxVeld = Math.max(maxVeld, stappen[i] - stappen[i - 1]);
  const spanBlad = blad.type === 'planken' ? (blad.richting === 'breedte' ? 2 * Y - tr : maxVeld) : Math.min(maxVeld, 2 * Y - tr);
  b.buiging({ naam: 'Blad (100 kg / hameren midden in een veld)', L: spanBlad, t: tt, w: blad.wSterkte ?? 300, n: blad.type === 'planken' ? 2 : 1, P: 1000 });
  b.buiging({ naam: 'Lange regel boven', L: 2 * (X - wl), t: wr, w: tr, n: 2, P: 2000 });

  // ---- maten ----
  b.maat('voor', [-L / 2, 0, H], [L / 2, 0, H], 'h', 'boven', 0);
  b.maat('voor', [-X, 0, 0], [X, 0, 0], 'h', 'onder', 0);
  b.maat('voor', [-L / 2, 0, 0], [-L / 2, 0, H], 'v', 'links', 0);
  if (p.onderplank) b.maat('voor', [-L / 2, 0, 0], [-L / 2, 0, zb + wr + 22], 'v', 'links', 1);
  b.maat('zij', [0, -B / 2, H], [0, B / 2, H], 'h', 'boven', 0);
  b.maat('zij', [0, -Y, 0], [0, Y, 0], 'h', 'onder', 0);
  b.maat('boven', [-L / 2, -B / 2, H], [-L / 2, B / 2, H], 'v', 'links', 0);

  b.infoRegel('Buitenmaat (L × B × H)', `${Math.round(L)} × ${Math.round(B)} × ${H} mm`);
  b.infoRegel('Tussenregels', `${nMid}`);

  b.stap('Zaag poten en regels op lengte volgens de zaaglijst. Controleer of de uiteinden haaks zijn – daar hangt de hele bank van af.');
  b.stap('Maak twee zijframes: twee poten + korte regel boven (en onder). Zet de korte regel tegen de binnenkant van de poten en schroef door de poot heen (constructieschroef 6 mm, voorboren Ø4).');
  b.stap('Zet de zijframes rechtop en schroef de lange regels aan de buitenkant op de poten, 2 schroeven per kruising. Meet de diagonalen: gelijk = haaks.');
  if (nMid) b.stap(`Plaats ${nMid} tussenregel(s) tussen de lange regels en schroef ze vast door de lange regels heen.`);
  if (dun) b.stap('Lijm en schroef de hoekbalkjes (grenen 21 × 33) tegen de binnenkant van de bovenregels, bovenkant gelijk.');
  b.stap(`Leg het blad met de goede kant naar beneden, zet het onderstel ondersteboven erop met gelijke overstek rondom en schroef het van onderaf vast ${dun ? 'door de hoekbalkjes' : 'door de bovenregels (gat verzinken)'}.`);
  if (p.onderplank) b.stap('Lijm en schroef de hoekbalkjes tegen de binnenkant van de onderregels en schroef de onderplanken er van onderaf op.');
}
