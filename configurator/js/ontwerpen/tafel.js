// Generieke tafel / kruk / bank zonder rug: vier poten, zarge met hoekklossen,
// blad (plaat, losse planken of verlijmd), optioneel onderplank.
// maakTafel(preset) levert een volledig ontwerp-object op.
import { parseMaat } from '../kern/catalogus.js';
import { binnen } from '../kern/geo.js';
import { assen, hoekbalkje, hoekklos, HOEKBALKJE } from '../bouwstenen/basis.js';
import { bladParameters, bladDikte, bouwBlad } from '../bouwstenen/blad.js';
import { afwerkingParameter, bevMatParameter, houtsoortParameter, HOUT_BUITEN } from '../bouwstenen/parameters.js';

const MATERIAAL_BUITEN = HOUT_BUITEN;
const BLAD_BINNEN = [['21x118', 'geschaafd grenen'], ['21x95', 'geschaafd grenen'], ['21x69', 'geschaafd grenen'], ['45x95', 'constructiehout'], ['45x145', 'constructiehout'], ['22x145', 'baspanel (ruw)']];
const BLAD_BUITEN = [['28x145', 'trall'], ['28x120', 'trall'], ['34x145', 'trall'], ['22x95', 'trall'], ['45x95', 'regel'], ['45x145', 'regel']];
const opt = (lijst) => lijst.map((m) => ({ waarde: m, label: m.replace('x', ' × ') + ' mm' }));

/**
 * preset: { id, naam, sv, categorie, beschrijving, buiten, marktprijs,
 *   std: {lengte, breedte, hoogte, overstek, bladType, bladDoorsnede, poot, zarge, onderplank, afwerking, bladRichting},
 *   bereik: {lengte:[min,max], breedte:[..], hoogte:[..]}, last: {P, naam}, zitten: bool }
 */
export function maakTafel(preset) {
  const b0 = preset.bereik, s = preset.std, buiten = !!preset.buiten;
  const zarges = buiten ? ['45x70', '45x95', '45x120'] : ['21x43', '21x69', '21x95', '45x70', '45x95', '45x120'];
  const parameters = [
    { id: 'lengte', label: 'Lengte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: b0.lengte[0], max: b0.lengte[1], stap: 10, standaard: s.lengte },
    { id: 'breedte', label: 'Breedte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: b0.breedte[0], max: b0.breedte[1], stap: 10, standaard: s.breedte },
    { id: 'hoogte', label: 'Hoogte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: b0.hoogte[0], max: b0.hoogte[1], stap: 10, standaard: s.hoogte, hint: preset.hoogteHint },
    ...(preset.extraParameters ?? []),
    ...(preset.handgat ? [{ id: 'handgat', label: 'Handgat in de zitting (om op te tillen)', groep: 'Opties', type: 'vink', standaard: true }] : []),
    { id: 'overstek', label: preset.overstekLabel ?? 'Overstek blad', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 0, max: preset.maxOverstek ?? 100, stap: 5, standaard: s.overstek ?? 20 },
    ...bladParameters({ binnen: !buiten, standaardType: s.bladType ?? (buiten ? 'planken' : 'verlijmd'), standaardDoorsnede: s.bladDoorsnede ?? (buiten ? '28x145' : '21x118'), doorsneden: buiten ? BLAD_BUITEN : BLAD_BINNEN, groep: preset.zitten ? 'Zitting' : 'Blad' })
      .map((x) => (x.id === 'bladRichting' ? { ...x, standaard: s.bladRichting ?? 'lengte' } : x)),
    ...(buiten ? [houtsoortParameter(MATERIAAL_BUITEN)] : []),
    { id: 'poot', label: 'Poten', groep: 'Materiaal', type: 'keuze', standaard: s.poot ?? (buiten ? '70x70' : '45x45'), opties: opt(buiten ? ['70x70', '95x95'] : ['45x45', '45x70', '70x70', '95x95']) },
    { id: 'zarge', label: 'Zarge (randregel)', groep: 'Materiaal', type: 'keuze', standaard: s.zarge ?? (buiten ? '45x95' : '21x69'), opties: opt(zarges) },
    ...(!buiten && !preset.geenDeuvels ? [{ id: 'verbinding', label: 'Zarge aan de poot', groep: 'Materiaal', type: 'keuze', standaard: 'klossen', opties: [{ waarde: 'klossen', label: 'hoekklossen (gelijmd en geschroefd)' }, { waarde: 'deuvels', label: 'deuvels + lijm (geen klossen; zarge ≥ 69 hoog)' }], hint: 'deuvels: strakker van binnen, maar de lijm moet het houden – alleen binnen' }] : []),
    { id: 'onderplank', label: preset.onderplankLabel ?? 'Onderplank', groep: 'Opties', type: 'vink', standaard: !!s.onderplank },
    ...(buiten ? [bevMatParameter('rvs_a2')] : []),
    afwerkingParameter(s.afwerking ?? (buiten ? 'traolja' : 'mobelolja')),
  ];
  return {
    id: preset.id, naam: preset.naam, sv: preset.sv, categorie: preset.categorie, buiten,
    marktprijs: preset.marktprijs, beschrijving: preset.beschrijving, parameters,
    groepen: (p) => (buiten ? MATERIAAL_BUITEN[p.materiaal].groepen : ['planhyvlat', 'konstruktionsvirke', 'panel']),
    bevMat: () => 'forzinkad',
    bouw(p, b) { bouwTafel(p, b, preset); },
  };
}

function bouwTafel(p, b, preset) {
  const buiten = !!preset.buiten;
  // deuvels i.p.v. hoekklossen (alleen binnen): 2 deuvels per zarge-eind, verspringend met die van de haakse zarge
  // zodat ze elkaar in de poot niet raken; de zarge moet hoog genoeg zijn voor de hefboom (zitmeubels > 1 m: ≥ 95)
  let deuvels = !buiten && p.verbinding === 'deuvels';
  const minW = preset.zitten && p.lengte > 1000 ? 95 : 69;
  if (deuvels && parseMaat(p.zarge).w < minW) { b.aangepast(`Zarge ${p.zarge} is te laag voor deuvels (≥ ${minW} mm nodig voor de stijfheid): hoekklossen gebruikt.`); deuvels = false; }
  // de hoekklossen moeten naast de zarge nog ≥ 19 mm op de poot vallen: zo nodig dikkere poot (niet bij deuvels)
  if (!deuvels || p.onderplank) {   // bij deuvels alleen nog klossen aan de onderregel
    const { t: t1, w: w1 } = parseMaat(p.poot), { t: tz1 } = parseMaat(p.zarge), m = Math.min(t1, w1);
    if (m - tz1 - Math.max(0, Math.min(5, m - tz1)) < 19) {
      const nieuw = tz1 + 24 <= 70 ? '70x70' : '95x95';
      b.aangepast(`Poot ${p.poot} → ${nieuw}: bij een zarge van ${tz1} mm dik moet de poot naar binnen uitsteken, zodat de hoekklossen erop vastgeschroefd kunnen worden.`);
      p = { ...p, poot: nieuw };
    }
  }
  const { t: tp, w: wp } = parseMaat(p.poot);
  const { t: tz, w: wz } = parseMaat(p.zarge);
  const ov = p.overstek, H = p.hoogte;
  const terug = 5;
  const tt = bladDikte(p);
  const zwaar = tz >= 40;

  const nBlad0 = b.delen.length;
  const k = { H, buiten, deuvels, nBlad0, ov, terug, tp, tt, tz, wp, wz, zwaar };
  const bladUit = bladMaken(p, b, preset, k);
  if (!bladUit) return;
  Object.assign(k, bladUit);
  Object.assign(k, verbindingen(p, b, preset, k));
  Object.assign(k, frames(p, b, preset, k));
  bladVastzetten(p, b, preset, k);
  onderplank(p, b, preset, k);
  sterkteEnInfo(p, b, preset, k);
}

/** Blad: losse of verlijmde planken of plaat; de buitenste plank reikt tot op het hoekbalkje. null als het niet past. */
function bladMaken(p, b, preset, k) {
  const { H, buiten, deuvels, ov, terug, tp, tt, tz, wp, wz } = k;
  const reik = tt <= 28 ? terug + tz + Math.min(24, (buiten ? HOEKBALKJE.buiten : HOEKBALKJE.binnen).b) : terug + tz / 2 + 15;
  const blad = bouwBlad(b, p, { x0: -p.lengte / 2, x1: p.lengte / 2, y0: -p.breedte / 2, y1: p.breedte / 2, z: H - tt, buiten, naam: preset.zitten ? 'Zitplank' : 'Bladplank', overstek: p.overstek + reik - 30 });
  const nBlad1 = b.delen.length;
  const L = blad.x1 - blad.x0, B = blad.y1 - blad.y0;
  let ovX = preset.zijOverstek0 ? 0 : ov, ovY = ov;
  if (blad.type === 'planken') {
    const pl = blad.planken, wpl = Math.min(pl[0].a1 - pl[0].a0, pl[pl.length - 1].a1 - pl[pl.length - 1].a0);   // buitenste planken
    // de buitenste plank moet ook op het hoekbalkje vallen (≥ 21 mm), zodat hij van onderaf met korte schroeven
    // vast kan – niet alleen op de zarge (dan zou de schroef 120 mm door de zarge gaan)
    const maxOv = Math.max(0, Math.floor(wpl - reik));
    if (blad.richting === 'breedte' && ovX > maxOv) { ovX = maxOv; b.aangepast(`Overstek aan de korte kanten begrensd op ${maxOv} mm, zodat de buitenste plank ${tt <= 28 ? 'op het hoekbalkje naast de zarge' : 'op de zarge'} rust.`); }
    if (blad.richting === 'lengte' && ov > maxOv) { ovY = maxOv; b.aangepast(`Overstek aan de lange kanten begrensd op ${maxOv} mm, zodat de buitenste plank ${tt <= 28 ? 'op het hoekbalkje naast de zarge' : 'op de zarge'} rust.`); }
  }
  const xo = L / 2 - ovX, yo = B / 2 - ovY;
  const [px, py] = tp === wp ? [tp, tp] : [wp, tp];
  if (xo * 2 < 2 * px + 100 || yo * 2 < 2 * py + 100) {
    b.melding('fout', 'Te klein voor deze poten en overstek: verklein de overstek of kies dunnere poten.');
    b.afbreken(); return null;
  }
  const hp = H - tt;
  if (hp - wz < 100) { b.melding('fout', 'Te laag voor deze zarge.'); b.afbreken(); return null; }

  const zW = preset.wielen ? 75 : 0;                   // zwenkwielen Ø50: ± 75 mm bouwhoogte
  const poten = (sx) => { for (const sy of [1, -1]) {
    const x0 = sx > 0 ? xo - px : -xo, y0 = sy > 0 ? yo - py : -yo;
    b.blok({ naam: 'Poot', doorsnede: p.poot, min: [x0, y0, zW], max: [x0 + px, y0 + py, hp] });
    if (zW) {
      const xc = x0 + px / 2, yc = y0 + py / 2, r = Math.min(px, py) / 2 - 2;
      b.beslag({ id: 'hjul', pos: [xc, yc, zW], n: [0, 0, -1], as: [1, 0, 0], maat: [2 * r, 2 * r, 6], kleur: '#2b2b2b', label: 'zwenkwiel Ø50', toelichting: '2 met rem; plaat met 4 schroeven onder de poot' });
    }
  } };
  if (zW) {
    b.infoRegel('Wielen', '4 zwenkwielen Ø50 (2 met rem)');
  }

  const lx = 2 * xo - 2 * px, ly = 2 * yo - 2 * py;
  const klosTekst = (metBlad) => (deuvels && metBlad ? `2 deuvels + lijm per uiteinde in de poot${metBlad ? ' + hoekbalkje onder het blad' : ''}` : `hoekklossen aan de binnenzijde${metBlad ? ' + hoekbalkje onder het blad' : ''} (lijmen en schroeven)`);
  return { B, L, blad, hp, klosTekst, lx, ly, nBlad1, poten, px, py, xo, yo };
}

/** Verbindingen zarge–poot (deuvels of hoekklossen) en het zijframe. */
function verbindingen(p, b, preset, k) {
  const { blad, buiten, deuvels, klosTekst, lx, ly, px, py, tt, xo, yo } = k;
  const deuvelTeller = { n: 0 };
  const deuvelVerbinding = (lang, e, vlak, mid, z0, w, t) => {
    const d = t <= 22 ? 8 : 10, Ld = t <= 22 ? 50 : 60, sprong = d + 8;
    const zs = [z0 + 15, z0 + w - 15 - sprong].map((z) => z + (lang ? 0 : sprong));
    for (const z of zs) {
      const pos = lang ? [e * (vlak - Ld / 2), mid, z] : [mid, e * (vlak - Ld / 2), z], dir = lang ? [e, 0, 0] : [0, e, 0];
      b.gat({ pos, dir, d, L: Ld, label: `deuvel Ø${d} × ${Ld} + lijm (zarge–poot, ${Ld / 2} mm in elk deel)` });
      deuvelTeller.n++;
    }
    const v = lang ? (z) => [e * vlak, mid, z] : (z) => [mid, e * vlak, z];
    b.lijmLijn(v(z0 + 3), v(z0 + w - 3));
    b.lijmen(1);
  };
  const A = assen(b, {});
  // wat = 1 of -1: de korte zarge van dat zijframe; 'lang': de twee lange zarges tussen de zijframes
  const zarge = (z0, maat, naam, metBlad, wat) => {
    const { t, w } = parseMaat(maat);
    // terugsprong: max 5 mm, maar de regel moet binnen de poot blijven (anders botsen de hoeken)
    const terug = Math.max(0, Math.min(5, Math.min(px, py) - t));
    if (t > Math.min(px, py)) { b.melding('fout', `${naam} (${maat}) is dikker dan de poot – kies een dikkere poot.`); return; }
    const dBlad = metBlad ? [{ dir: [0, 0, 1], dikte: tt, label: `klos–${preset.zitten ? 'zitting' : 'blad'} (van onderaf)` }] : [];
    // hoekklos per zarge-uiteinde: tegen de binnenkant van de zarge én tegen de poot (binnen de
    // schaduw van de poot, zodat de twee klossen in een hoek elkaar niet raken)
    const klos = (van, tot, doelen) => {
      const kd = Math.min(...[0, 1].map((i) => Math.abs(tot[i] - van[i])));
      return hoekklos(A, { van, tot, doelen, extra: kd < 44.99 ? { rip: kd, ripSneden: 1 } : {} });
    };
    // onder het blad lopen de hoekbalkjes van poot tot poot door; de hoekklossen eindigen eronder
    const HB = buiten ? HOEKBALKJE.buiten : HOEKBALKJE.binnen, zk = z0 + w - (metBlad ? HB.h : 0);
    for (const s of wat === 'lang' ? [1, -1] : [wat]) {
      const lang = wat === 'lang';
      const y0 = s > 0 ? yo - terug - t : -yo + terug;
      if (lang) b.blok({ naam, doorsnede: maat, min: [-lx / 2, y0, z0], max: [lx / 2, y0 + t, z0 + w], opmerking: klosTekst(metBlad) });
      const x0 = s > 0 ? xo - terug - t : -xo + terug;
      if (!lang) b.blok({ naam: naam + ' kort', doorsnede: maat, min: [x0, -ly / 2, z0], max: [x0 + t, ly / 2, z0 + w], opmerking: klosTekst(metBlad) });
      const yIn = s > 0 ? y0 : y0 + t, xIn = s > 0 ? x0 : x0 + t;
      const kdY = Math.min(45, py - t - terug), kdX = Math.min(45, px - t - terug);
      for (const e of [1, -1]) {
        if (deuvels && metBlad) { deuvelVerbinding(lang, e, lang ? lx / 2 : ly / 2, lang ? y0 + t / 2 : x0 + t / 2, z0, w, t); continue; }
        if (lang) {
          klos([e * (lx / 2 - 45), yIn - s * kdY, z0], [e * lx / 2, yIn, zk],
            [{ dir: [0, s, 0], dikte: t, label: `klos–${naam.toLowerCase()}` }, { dir: [e, 0, 0], dikte: px, label: 'klos–poot' }]);
        } else {
          klos([xIn - s * kdX, e * (ly / 2 - 45), z0], [xIn, e * ly / 2, zk],
            [{ dir: [s, 0, 0], dikte: t, label: `klos–${naam.toLowerCase()}` }, { dir: [0, e, 0], dikte: py, label: 'klos–poot' }]);
        }
      }
      if (metBlad) {
        zRects.push(lang ? [[-lx / 2, y0], [lx / 2, y0 + t]] : [[x0, -ly / 2], [x0 + t, ly / 2]]);
        // doorlopend hoekbalkje aan de binnenkant van elke zarge, bovenkant gelijk, van poot tot poot over de
        // hoekklossen heen (bouwsteen hoekbalkje): het blad wordt er van onderaf door geschroefd, 2 schroeven per
        // plank – geen losse klosjes, en ook de planken boven de hoeken liggen op een balkje
        const dS = 0.22 * 60;
        const raak = (x, y) => blad.type !== 'planken' || blad.planken.some((q) => { const v = blad.richting === 'lengte' ? y : x; return v >= q.a0 + 5 && v <= q.a1 - 5; });
        const reeks = (half, dwars) => {
          const m = half - 20;
          if (m < 0) return [];
          let c;
          // per plank die over het balkje loopt (ook bij een verlijmd blad: elke plank zijn eigen schroeven)
          if (blad.planken?.length && blad.richting === dwars) c = blad.planken.map((q) => [Math.max(q.a0 + 18, -m), Math.min(q.a1 - 18, m), (q.a0 + q.a1) / 2]).filter(([a0, a1]) => a0 <= a1).map(([a0, a1, mid]) => Math.min(a1, Math.max(a0, mid)));
          else { const n = Math.max(2, Math.ceil((2 * m) / 450) + 1); c = Array.from({ length: n }, (_, i) => -m + (2 * m * i) / (n - 1)); }
          const uit = [];
          for (const x of c.sort((p1, p2) => p1 - p2)) if (!uit.length || x - uit[uit.length - 1] >= 62) uit.push(x);
          return uit;
        };
        // de hoekbalkjes komen pas na de lange zarges: ze lopen van poot tot poot over de hoekklossen
        if (lang && lx >= 40) {
          const hb = hoekbalkje(A, { naam: 'Hoekbalkje zarge', u0: -lx / 2, u1: lx / 2, v: yIn, kant: -s, z: z0 + w, buiten, ontvang: t, label: 'hoekbalkje–zarge (+ lijm)' });
          const yk = yIn - s * HB.b / 2;
          bRects.push([[-lx / 2, Math.min(yIn, yIn - s * HB.b)], [lx / 2, Math.max(yIn, yIn - s * HB.b)]]);
          for (const x of reeks(lx / 2, 'breedte')) if (raak(x - dS, yk) && raak(x + dS, yk)) for (const dx of [-dS, dS]) hb.onder(x + dx, { ontvang: tt, label: `${preset.zitten ? 'zitting' : 'blad'}–hoekbalkje (van onderaf)` });
        }
        // het korte balkje stopt tegen de lange balkjes als die tot over de korte zarge reiken (dunne poot)
        const hy = px < terug + t + HB.b ? Math.min(ly / 2, yo - terug - t - HB.b) : ly / 2;
        if (lang && 2 * hy >= 40) {
          const hb = hoekbalkje(assen(b, { u: [0, 1, 0], v: [1, 0, 0] }), { naam: 'Hoekbalkje zarge kort', u0: -hy, u1: hy, v: xIn, kant: -s, z: z0 + w, buiten, ontvang: t, label: 'hoekbalkje–zarge (+ lijm)' });
          const xk = xIn - s * HB.b / 2;
          bRects.push([[Math.min(xIn, xIn - s * HB.b), -hy], [Math.max(xIn, xIn - s * HB.b), hy]]);
          for (const y of reeks(hy, 'lengte')) if (raak(xk, y - dS) && raak(xk, y + dS)) for (const dy of [-dS, dS]) hb.onder(y + dy, { ontvang: tt, label: `${preset.zitten ? 'zitting' : 'blad'}–hoekbalkje (van onderaf)` });
        }
      }
    }
  };
  const zRects = [], bRects = [];
  return { bRects, deuvelTeller, zRects, zarge };
}

/** Onderregel, de twee zijframes en de lange zarges. */
function frames(p, b, preset, k) {
  const { buiten, deuvelTeller, deuvels, hp, poten, tz, wz, zarge, zwaar } = k;
  const regelOnder = zwaar ? '45x45' : '21x43', latOnder = buiten ? '28x120' : zwaar ? '22x145' : '21x95';
  const zrOnder = Math.min(preset.onderplankHoogte ?? 120, hp * 0.25);
  const metOnder = p.onderplank && zrOnder + parseMaat(regelOnder).w + parseMaat(latOnder).t <= hp - wz - 40;
  if (p.onderplank && !metOnder) b.melding('let op', 'Geen ruimte voor een onderplank onder de zarge (te laag) – weggelaten.');
  // eerst de twee zijframes (2 poten + korte zarge [+ korte onderregel] met hoekklossen), dan de lange zarges
  for (const sx of [1, -1]) {
    b.begin('Zijframe', `2 poten + korte zarge${metOnder ? ' + korte onderregel' : ''}, ${deuvels ? 'zarge met deuvels + lijm' + (metOnder ? ', onderregel met hoekklossen' : '') : 'hoekklossen gelijmd en geschroefd'}`);
    poten(sx);
    zarge(hp - wz, p.zarge, 'Zarge', true, sx);
    if (metOnder) zarge(zrOnder, regelOnder, 'Onderregel', false, sx);
    b.eind();
  }
  zarge(hp - wz, p.zarge, 'Zarge', true, 'lang');
  if (deuvelTeller.n) b.artikel('houtdeuvel', deuvelTeller.n, `deuvels Ø${tz <= 22 ? 8 : 10} zarge–poot (geribbeld, met houtlijm)`);
  return { latOnder, metOnder, regelOnder, zrOnder };
}

/** Bladdelen tussen de vaste schroefposities: van onderaf door het hoekbalkje of de zarge. */
function bladVastzetten(p, b, preset, k) {
  const { H, bRects, blad, buiten, hp, nBlad0, nBlad1, tt, wz, zRects } = k;
  const HBb = buiten ? HOEKBALKJE.buiten : HOEKBALKJE.binnen;
  let nPootDeuvel = 0;
  for (const d of b.delen.slice(nBlad0, nBlad1)) {
    if (b.bevestiging.some((f) => f.pos && binnen(d, f.pos.map((v, i) => v + f.dir[i] * (f.L - 2))))) continue;
    const pts = [...d.onder, ...d.boven], lo = [0, 1].map((i) => Math.min(...pts.map((q) => q[i]))), hi = [0, 1].map((i) => Math.max(...pts.map((q) => q[i])));
    const vlakken = (rects, rand) => rects.map(([r0, r1]) => [[0, 1].map((i) => Math.max(lo[i], r0[i]) + rand), [0, 1].map((i) => Math.min(hi[i], r1[i]) - rand)]).filter(([a0, a1]) => a0[0] <= a1[0] && a0[1] <= a1[1]);
    const opBalkje = vlakken(bRects, 8);
    const [rects, ontvang, naar] = opBalkje.length ? [opBalkje, HBb.h, 'hoekbalkje'] : [vlakken(zRects, 7), wz, 'zarge'];
    // verlijmd blad: een plank buiten het balkje zit met lijmnaden aan de buren – geen lange schroef door de zarge
    if (!opBalkje.length && blad.type === 'verlijmd') continue;
    let n = 0;
    // ligt de plank alleen op de kopse kant van de poten (dikke poot, smalle plank): een deuvel + lijm in elke poot
    if (!rects.length) {
      const dd = tt >= 28 ? 10 : 8, inBlad = Math.min(25, tt - 6);
      for (const pt of b.delen.filter((q) => q.naam === 'Poot')) {
        const qs = [...pt.onder, ...pt.boven], plo = [0, 1].map((i) => Math.min(...qs.map((q) => q[i]))), phi = [0, 1].map((i) => Math.max(...qs.map((q) => q[i])));
        const o0 = [0, 1].map((i) => Math.max(lo[i], plo[i])), o1 = [0, 1].map((i) => Math.min(hi[i], phi[i]));
        if (o1[0] - o0[0] < 2 * dd || o1[1] - o0[1] < 2 * dd) continue;
        b.gat({ pos: [(o0[0] + o1[0]) / 2, (o0[1] + o1[1]) / 2, hp - 25], dir: [0, 0, 1], d: dd, L: 25 + inBlad, label: `deuvel Ø${dd} + lijm (${preset.zitten ? 'zitplank' : 'bladplank'} op de poot, ${inBlad} mm in de plank)` });
        nPootDeuvel++;
      }
      continue;
    }
    for (const [a0, a1] of rects) {
      // twee schroeven per plank: op één balkje uit elkaar langs het balkje, anders één per balkje/zarge
      const lang = a1[0] - a0[0] >= a1[1] - a0[1] ? 0 : 1, stuk = a1[lang] - a0[lang];
      const posities = rects.length === 1 && stuk >= 40 ? [a0[lang] + stuk * 0.25, a0[lang] + stuk * 0.75] : [(a0[lang] + a1[lang]) / 2];
      for (const q of posities) {
        const c = [0, 1].map((i) => (i === lang ? q : (a0[i] + a1[i]) / 2));
        b.schroef({ vanAchter: true, pos: [c[0], c[1], H], dir: [0, 0, -1], door: tt, ontvang, type: buiten ? 'trallskruv' : 'traskruv', label: `${preset.zitten ? 'zitting' : 'blad'}–${naar}` });
        n++;
      }
      if (n >= 2 && blad.type === 'planken') break;
    }
  }

  if (nPootDeuvel) { b.artikel('houtdeuvel', nPootDeuvel, 'deuvels bladplank–poot (met houtlijm)'); b.lijmen(nPootDeuvel); }
}

/** Onderplank. */
function onderplank(p, b, preset, k) {
  const { buiten, latOnder, ly, metOnder, px, regelOnder, terug, xo, yo, zarge, zrOnder } = k;
  if (metOnder) onderplank();
  function onderplank() {
    const regel = regelOnder, lat = latOnder, zr = zrOnder;
    const { w: wr } = parseMaat(regel);
    const { t: ts, w: ws } = parseMaat(lat);
    zarge(zr, regel, 'Onderregel', false, 'lang');
    const zTop = zr + wr;
    const binnenX = 2 * xo - 2 * px;
    const g = buiten ? 8 : 5;                                  // spleet tussen de latten
    const n = binnenX >= 60 ? Math.ceil((binnenX + g) / (ws + g) - 1e-6) : 0;   // onderplank helemaal vol
    if (n < 1) b.melding('let op', 'Geen ruimte voor een onderplank tussen de poten – weggelaten.');
    const wl = Math.min(ws, (binnenX - (n - 1) * g) / n);         // latten zo nodig op breedte rippen
    const sp = n > 1 ? (binnenX - n * wl) / (n - 1) : 0;
    const ly2 = 2 * yo - 2 * terug;
    const groepenLat = buiten ? ['trall', 'tryckimpregnerat', 'panel'] : undefined;
    for (let i = 0; i < n; i++) {
      const x0 = -binnenX / 2 + i * (wl + sp) + (n === 1 ? (binnenX - wl) / 2 : 0);
      b.blok({ naam: 'Onderplank lat', zicht: 'boven', doorsnede: lat, groepen: groepenLat, rip: wl < ws - 0.01 ? wl : undefined, ripSneden: 1, min: [x0, -ly2 / 2, zTop], max: [x0 + wl, ly2 / 2, zTop + ts] });
      for (const s2 of [1, -1]) b.schroef({ vanAchter: true, pos: [x0 + wl / 2, s2 * (ly2 / 2 - parseMaat(regel).t / 2), zTop + ts], dir: [0, 0, -1], door: ts, ontvang: wr, type: buiten ? 'trallskruv' : 'traskruv', label: 'onderplank–onderregel' });
    }
    if (n > 1 && sp > 40) b.melding('info', `Ruimte tussen onderplank-latten is ${Math.round(sp)} mm.`);
    if (n >= 1) b.buiging({ naam: 'Onderplank-lat', L: ly, t: ts, w: wl, n: 1, P: 300 });
  }
}

/** Sterkte, maten, info en bouwstappen. */
function sterkteEnInfo(p, b, preset, k) {
  const { B, H, L, blad, buiten, deuvels, hp, lx, px, py, terug, tt, tz, wz, xo, yo } = k;
  if (preset.handgat && p.handgat && blad.type !== 'plaat') {
    // handgat in de zitting: 2 gaten Ø30 (hart op hart 70), ertussen uitzagen, in één plank, met vrije
    // ruimte eronder voor de hand (niet boven een zarge of klos)
    const langsX = blad.richting === 'lengte';
    const kand = blad.type === 'planken' ? blad.planken.filter((q) => q.a1 - q.a0 >= 70).map((q) => (q.a0 + q.a1) / 2) : [0, -40, 40, -80, 80];
    kand.sort((q, r) => Math.abs(q) - Math.abs(r));
    const vrij = (P) => [0, 1, 2].every((t) => { const q = [P[0], P[1], H - tt - 5 - t * 15]; return !b.delen.some((d) => d.vlakken.every((v) => (q[0] - v.c[0]) * v.n[0] + (q[1] - v.c[1]) * v.n[1] + (q[2] - v.c[2]) * v.n[2] <= 0)); });
    const pos = (mid, d) => (langsX ? [d, mid, H] : [mid, d, H]);
    const mid = kand.find((m) => [-50, 0, 50].every((d) => vrij(pos(m, d))));
    if (mid === undefined) b.aangepast('Geen handgat: er is onder de zitting geen vrije plek (zarge of te smalle planken).');
    else b.gat({ pos: pos(mid, -35), tot: pos(mid, 35), dir: [0, 0, -1], d: 30, L: tt, label: 'handgat 30 × 100 (2× Ø30 hart op hart 70, ertussen uitzagen, randen afronden)' });
  }
  const last = preset.last ?? { P: 500, naam: 'zittend kind / zware pot' };
  // losse planken dragen in hun eigen richting; verlijmd blad/plaat rust op alle vier de zarges → kortste overspanning
  const spanBlad = blad.type === 'planken' ? (blad.richting === 'lengte' ? 2 * xo : 2 * yo) : Math.min(2 * xo, 2 * yo);
  b.buiging({ naam: `${blad.type === 'planken' ? (preset.zitten ? 'Zitplank' : 'Bladplank') : preset.zitten ? 'Zitting' : 'Blad'} (${last.naam})`, L: spanBlad, t: tt, w: blad.wSterkte ?? 300, n: blad.type === 'planken' ? 2 : 1, P: last.P });
  b.buiging({ naam: `Zarge lang (${last.naam})`, L: lx, t: wz, w: tz, n: 2, P: last.P });
  // zwaartepunt van iemand die op het uiteinde zit ligt ± 150 mm binnen de rand
  if (preset.zitten) b.kantel({ naam: 'op het uiteinde zitten', P: 1000, armLast: Math.max(0, L / 2 - 150 - xo), armGewicht: xo, advies: 'Kleinere overstek aan de korte kanten.' });

  preset.na?.(p, b, { xo, yo, px, py, hp, H, tt, L, B, buiten });

  // ---- maten ----
  b.maat('voor', [-L / 2, 0, H], [L / 2, 0, H], 'h', 'boven', 0);
  b.maat('voor', [-xo, 0, 0], [xo, 0, 0], 'h', 'onder', 0);
  b.maat('voor', [-L / 2, 0, 0], [-L / 2, 0, H], 'v', 'links', 0);
  b.maat('voor', [-L / 2, 0, hp - wz], [-L / 2, 0, hp], 'v', 'links', 1);
  b.maat('zij', [0, -B / 2, H], [0, B / 2, H], 'h', 'boven', 0);
  b.maat('zij', [0, -yo, 0], [0, yo, 0], 'h', 'onder', 0);
  b.maat('boven', [-L / 2, -B / 2, H], [-L / 2, B / 2, H], 'v', 'links', 0);

  b.infoRegel('Buitenmaat (L × B × H)', `${Math.round(L)} × ${Math.round(B)} × ${H} mm`);
  if (preset.info) for (const [k, v] of preset.info(p, L, B)) b.infoRegel(k, v);

  b.stap('Zaag poten, zarge en (indien gekozen) onderregels en latten volgens de zaaglijst. Schuur alles vóór montage (K120).');
  if (deuvels) {
    const dd = tz <= 22 ? 8 : 10, Ld = tz <= 22 ? 50 : 60;
    b.stap(`Zaag de hoekbalkjes (grenen 21 × 33, van poot tot poot)${p.onderplank ? ' en de hoekklossen voor de onderregels' : ''}. Boor de deuvelgaten Ø${dd} met een deuvelmal of centreerpennen, ${Ld / 2 + 2} mm diep in de kopse kant van de zarge en in de poot; die van de korte en de lange zarge verspringen ${dd + 8} mm in hoogte, zodat ze elkaar in de poot niet raken.`);
    b.stap(`Maak twee zijframes: 2 poten + korte zarge${p.onderplank ? ' (+ korte onderregel met hoekklossen)' : ''}, zarge ${terug} mm terug van de buitenkant poot (afstandsklosje). Lijm in de gaten én op de kopse kant, deuvels erin, klemmen tot de lijm droog is.`);
  } else {
    b.stap(`Zaag de hoekklossen (45 × 45, zo nodig op dikte geript) en de hoekbalkjes (${buiten ? 'läkt 28 × 45' : 'grenen 21 × 33'}, van poot tot poot; de hoekklossen eindigen eronder). Boor ze voor: dwars naar zarge en poot, en verticaal voor de schroeven naar het ${preset.zitten ? 'zitvlak' : 'blad'}.`);
    b.stap(`Maak twee zijframes: 2 poten + korte zarge (+ korte onderregel), zarge ${terug} mm terug van de buitenkant poot (afstandsklosje). Lijm en schroef in elke hoek een hoekklos aan de binnenkant: 2 schroeven in de zarge, 2 in de poot.`);
  }
  b.stap('Verbind beide zijframes met de lange zargen. Controleer haaksheid (diagonalen gelijk) voordat de lijm droogt.');
  if (p.onderplank) b.stap('Schroef de latten van de onderplank op de onderregels (voorboren).');
  b.stap(`Leg het ${preset.zitten ? 'zitvlak' : 'blad'} met de goede kant naar beneden op een deken, zet het onderstel ondersteboven erop, centreer en schroef het van onderaf vast door de hoekbalkjes (bij een verlijmd blad de gaten in de balkjes dwars ovaal maken, zodat het blad kan werken).`);
  b.stap('Afwerken volgens de afwerkingslijst.');
}
