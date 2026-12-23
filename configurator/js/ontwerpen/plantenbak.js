// Plantenbak / moestuinbak (odlingslåda): liggende planken rond hoekpalen,
// tussenpalen bij lange zijden, optioneel verhoogd op poten met latten-bodem.
import { assen, hoekklos, hoeklatten } from '../bouwstenen/basis.js';
import { verdeelPlanken } from '../bouwstenen/verdeel.js';
import { parseMaat } from '../kern/catalogus.js';
import { afwerkingParameter, bevMatParameter, houtsoortParameter, HOUT_BUITEN } from '../bouwstenen/parameters.js';

const MATERIAAL = { tryck: HOUT_BUITEN.tryck, gran: { ...HOUT_BUITEN.gran, label: 'Onbehandeld vuren (gaat ± 5–8 jaar mee)' } };

export default {
  id: 'plantenbak',
  categorie: 'Tuin & terras',
  naam: 'Plantenbak / moestuinbak',
  sv: 'Odlingslåda / pallkrage-stil',
  buiten: true,
  beschrijving: 'Moestuinbak van liggende planken rond hoekpalen. Op de grond (open bodem) of verhoogd op poten op werkhoogte, met een bodem van latten.',
  parameters: [
    { id: 'lengte', label: 'Lengte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 500, max: 3000, stap: 50, standaard: 1200 },
    { id: 'breedte', label: 'Breedte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 300, max: 1200, stap: 10, standaard: 800, hint: 'max ± 1200: anders kun je het midden niet bereiken' },
    { id: 'rijen', label: 'Aantal plankrijen', groep: 'Afmetingen', type: 'getal', min: 1, max: 8, stap: 1, standaard: 3, hint: 'bepaalt de hoogte van de bak' },
    { id: 'verhoogd', label: 'Verhoogd op poten', groep: 'Afmetingen', type: 'vink', standaard: false },
    { id: 'werkhoogte', label: 'Hoogte bovenkant', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 600, max: 1000, stap: 10, standaard: 800, zichtbaar: (p) => p.verhoogd, hint: 'rugvriendelijk: 750–850' },
    { id: 'afdekrand', label: 'Afdekrand (verstek)', groep: 'Afmetingen', type: 'vink', standaard: true, hint: 'brede rand bovenop: netter, beschermt de kopse kanten, handig om op te zitten' },
    { id: 'voering', label: 'Voering (EPDM)', groep: 'Afmetingen', type: 'keuze', standaard: 'auto', opties: [{ waarde: 'auto', label: 'automatisch (verhoogd: bak, op de grond: wanden)' }, { waarde: 'bak', label: 'bodem + wanden uit 1 stuk (gaatjes in de bodem)' }, { waarde: 'wanden', label: 'alleen de wanden (bodem open)' }, { waarde: 'geen', label: 'geen' }], hint: 'EPDM-folie uit één stuk, hoeken gevouwen, onder de rand vastgezet: het hout blijft droog' },
    houtsoortParameter(MATERIAAL),
    { id: 'plank', label: 'Planken', groep: 'Materiaal', type: 'keuze', standaard: '28x145', opties: [
      ['28x145', 'trall'], ['28x120', 'trall'], ['34x145', 'trall'], ['22x95', 'trall'], ['45x145', 'regel (zwaar)'], ['22x145', 'baspanel (onbehandeld)'], ['22x120', 'baspanel (onbehandeld)']].map(([m, l]) => ({ waarde: m, label: `${m.replace('x', ' × ')} ${l}` })) },
    { id: 'paal', label: 'Hoekpalen / poten', groep: 'Materiaal', type: 'keuze', standaard: '45x45', opties: [{ waarde: '45x45', label: '45 × 45 mm' }, { waarde: '70x70', label: '70 × 70 mm' }, { waarde: '95x95', label: '95 × 95 mm' }] },
    bevMatParameter('rvs_a2'),
    afwerkingParameter('geen'),
  ],
  groepen: (p) => MATERIAAL[p.materiaal].groepen,

  bouw(p, b) {
    if (p.materiaal === 'tryck' && /^22x1[24]/.test(p.plank)) {
      const nieuw = p.plank === '22x145' ? '28x145' : '28x120';
      b.aangepast(`Baspanel ${p.plank.replace('x', ' × ')} bestaat niet geïmpregneerd: trall ${nieuw.replace('x', ' × ')} gebruikt.`);
      p = { ...p, plank: nieuw };
    }
    const { t, w } = parseMaat(p.plank);
    const { t: pp } = parseMaat(p.paal);
    const L = p.lengte, B = p.breedte;
    const hb = p.rijen * w;                          // hoogte bak
    const H = p.verhoogd ? Math.max(p.werkhoogte, hb + 250) : hb;
    if (p.verhoogd && p.werkhoogte < hb + 250) b.aangepast(`Hoogte verhoogd naar ${H} mm (bak ${hb} mm + minimaal 250 mm poot).`);
    const z0 = H - hb;                                // onderkant bak
    const xi = L / 2 - t, yi = B / 2 - t;             // binnenkant planken
    if (xi - pp < 60 || yi - pp < 60) { b.melding('fout', 'Bak te klein voor deze palen.'); b.afbreken(); return; }
    const schroefType = t <= 28 ? 'trallskruv' : 'konstruktionsskruv5';

    // ---- palen: hoeken + tussenpalen ----
    const nLang = Math.max(0, Math.ceil((2 * (xi - pp)) / 900) - 1);
    const nKort = Math.max(0, Math.ceil((2 * (yi - pp)) / 900) - 1);
    const xsMid = Array.from({ length: nLang }, (_, i) => -xi + pp + ((i + 1) * (2 * (xi - pp))) / (nLang + 1) - pp / 2);
    const ysMid = Array.from({ length: nKort }, (_, i) => -yi + pp + ((i + 1) * (2 * (yi - pp))) / (nKort + 1) - pp / 2);
    const paalH = H;
    const palen = []; // voor bodemregels: x-bereiken langs de lange zijden
    const paalXlang = [xi - pp / 2, -(xi - pp / 2), ...xsMid.map((x) => x + pp / 2)];
    const paalYkort = [yi - pp / 2, -(yi - pp / 2), ...ysMid.map((y) => y + pp / 2)];
    const nSchroef = w >= 95 ? [0.27, 0.73] : [0.5];
    const naamMidden = p.verhoogd ? 'Poot (midden)' : 'Tussenpaal';
    const k = { B, H, L, hb, nKort, nLang, nSchroef, naamMidden, paalH, paalXlang, paalYkort, palen, pp, schroefType, t, w, xi, xsMid, yi, ysMid, z0 };
    korteZijden(p, b, k);
    langeZijden(p, b, k);
    hoeklattenEnRand(p, b, k);
    bodem(p, b, k);
    Object.assign(k, voeringLeggen(p, b, k));
    sterkteEnInfo(p, b, k);
  },
};

/** Korte zijden: hoekpalen (+ tussenpalen) met de korte zijplanken. */
function korteZijden(p, b, k) {
  const { L, nKort, nSchroef, naamMidden, paalH, paalYkort, pp, schroefType, t, w, xi, yi, ysMid, z0 } = k;
  for (const s of [1, -1]) {
    b.begin('Korte zijde', `2 ${p.verhoogd ? 'poten' : 'hoekpalen'}${nKort ? ' + tussenpaal' : ''} met ${p.rijen} korte zijplanken, van binnenuit geschroefd`);
    for (const sy of [1, -1]) {
      const x0 = s > 0 ? xi - pp : -xi, y0 = sy > 0 ? yi - pp : -yi;
      b.blok({ naam: p.verhoogd ? 'Poot (hoek)' : 'Hoekpaal', doorsnede: p.paal, min: [x0, y0, 0], max: [x0 + pp, y0 + pp, paalH] });
    }
    for (const y0 of ysMid) {
      const x0 = s > 0 ? xi - pp : -xi;
      b.blok({ naam: naamMidden, doorsnede: p.paal, min: [x0, y0, 0], max: [x0 + pp, y0 + pp, paalH] });
    }
    for (let r = 0; r < p.rijen; r++) {
      const z = z0 + r * w, x0 = s > 0 ? xi : -L / 2;
      b.blok({ naam: 'Zijplank kort', zicht: 'voor', doorsnede: p.plank, min: [x0, -yi, z], max: [x0 + t, yi, z + w] });
      for (const y of paalYkort) for (const f of nSchroef) b.schroef({ vanAchter: true, pos: [s * L / 2, y, z + f * w], dir: [-s, 0, 0], door: t, ontvang: pp, type: schroefType, label: 'zijplank–paal' });
    }
    b.eind();
  }
}

/** Tussenpalen in de lange zijden en de lange zijplanken. */
function langeZijden(p, b, k) {
  const { B, L, nSchroef, naamMidden, paalH, paalXlang, palen, pp, schroefType, t, w, xsMid, yi, z0 } = k;
  for (const x0 of xsMid) for (const sy of [1, -1]) {
    const y0 = sy > 0 ? yi - pp : -yi;
    b.blok({ naam: naamMidden, doorsnede: p.paal, min: [x0, y0, 0], max: [x0 + pp, y0 + pp, paalH] });
    palen.push(x0);
  }
  for (let r = 0; r < p.rijen; r++) {
    const z = z0 + r * w;
    for (const s of [1, -1]) {
      const y0 = s > 0 ? yi : -B / 2;
      b.blok({ naam: 'Zijplank lang', zicht: 'voor', doorsnede: p.plank, min: [-L / 2, y0, z], max: [L / 2, y0 + t, z + w] });
      for (const x of paalXlang) for (const f of nSchroef) b.schroef({ vanAchter: true, pos: [x, s * B / 2, z + f * w], dir: [0, -s, 0], door: t, ontvang: pp, type: schroefType, label: 'zijplank–paal' });
    }
  }
}

/** Hoeklatten over de kopse kanten en de afdekrand met verstekhoeken. */
function hoeklattenEnRand(p, b, k) {
  const { B, H, L, pp, t, xi, xsMid, yi, ysMid, z0 } = k;
  const tl = hoeklatten(b, { L, B, t, pp, z0, z1: H, maat: '28x45', extra: { groepen: ['tryckimpregnerat', 'lakt'] }, type: 'konstruktionsskruv5' });
  b.lijmen(2);

  // ---- afdekrand met verstekhoeken (20 mm overstek voorbij de hoeklatten) ----
  if (p.afdekrand) {
    const [ra, wr] = t > 28 ? ['28x145', 145] : ['28x120', 120], ov = 20, Xo = L / 2 + tl + ov, Yo = B / 2 + ov, Xi = Xo - wr, Yi = Yo - wr;
    const rand = (naam, pts, as, Lr) => b.deel({ naam, zicht: 'boven', doorsnede: ra, groepen: ['trall', 'tryckimpregnerat', 'konstruktionsvirke'], poly: pts.map(([x, y]) => [x, y, H]), n: [0, 0, 1], as, lengte: Lr, hoekA: 45, hoekB: 45, opmerking: 'verstek 45°, randen afronden' });
    rand('Afdekrand lang', [[-Xo, -Yo], [Xo, -Yo], [Xi, -Yi], [-Xi, -Yi]], [1, 0, 0], 2 * Xo);
    rand('Afdekrand lang', [[-Xi, Yi], [Xi, Yi], [Xo, Yo], [-Xo, Yo]], [1, 0, 0], 2 * Xo);
    rand('Afdekrand kort', [[-Xo, -Yo], [-Xi, -Yi], [-Xi, Yi], [-Xo, Yo]], [0, 1, 0], 2 * Yo);
    rand('Afdekrand kort', [[Xo, -Yo], [Xo, Yo], [Xi, Yi], [Xi, -Yi]], [0, 1, 0], 2 * Yo);
    // vastzetten van binnenuit: per paal een hoekklos naast de paal, tegen de wand en onder de afdekrand
    // (in de paal en omhoog in de rand geschroefd; geen schroeven in de bovenkant van de rand)
    const A = assen(b);
    const hK = Math.max(30, Math.min(70, H - z0 - 45 - 28 - 5));   // lage bak: klos boven de bodemlatten houden
    const klos = (van, tot, dirPaal) => hoekklos(A, { van: [van[0], van[1], H - hK], tot, maat: '45x45', doelen: [{ dir: dirPaal, dikte: pp, label: 'klos–paal' }, { dir: [0, 0, 1], dikte: 28, label: 'klos–afdekrand' }] });
    for (const sy of [1, -1]) for (const x0 of [-xi, xi - pp, ...xsMid]) {              // lange wanden
      const naar = x0 + pp + 45 <= xi - pp - 2 ? 1 : -1, xk = naar > 0 ? x0 + pp : x0 - 45;
      const yk = sy > 0 ? yi - 45 : -yi;
      klos([xk, yk, H - 70], [xk + 45, yk + 45, H], [-naar, 0, 0]);
    }
    for (const sx of [1, -1]) for (const y0 of [-yi, yi - pp, ...ysMid]) {              // korte wanden
      const naar = y0 + pp + 45 <= yi - pp - 2 ? 1 : -1, yk = naar > 0 ? y0 + pp : y0 - 45;
      const xk = sx > 0 ? xi - 45 : -xi;
      klos([xk, yk, H - 70], [xk + 45, yk + 45, H], [0, -naar, 0]);
    }
    b.lijmen(4);
  }
}

/** Bodem van de verhoogde bak. */
function bodem(p, b, k) {
  const { B, hb, pp, t, w, xi, xsMid, yi, z0 } = k;
  if (p.verhoogd) {
    const rs = 45; // bodemregel 45x45
    const grenzen = [-xi + pp, ...xsMid.flatMap((x) => [x, x + pp]), xi - pp].sort((a, c) => a - c);
    for (const s of [1, -1]) for (let i = 0; i < grenzen.length; i += 2) {
      const a0 = grenzen[i], a1 = grenzen[i + 1];
      if (a1 - a0 < 60) continue;
      const y0 = s > 0 ? yi - rs : -yi;
      b.blok({ naam: 'Bodemregel', doorsnede: '45x45', min: [a0, y0, z0], max: [a1, y0 + rs, z0 + rs] });
      const n = Math.max(2, Math.round((a1 - a0) / 250));
      for (let k = 0; k < n; k++) b.schroef({ vanAchter: true, pos: [a0 + 30 + (k * (a1 - a0 - 60)) / (n - 1), s * B / 2, z0 + rs / 2], dir: [0, -s, 0], door: t, ontvang: rs, type: 'konstruktionsskruv5', label: 'zijplank–bodemregel' });
    }
    // latten dwars, niet ter plaatse van palen
    const { t: tlat, w: wlat } = parseMaat('28x120');
    const latGroep = ['trall', 'tryckimpregnerat', 'panel', 'konstruktionsvirke'];
    const spleet = 10;
    const vrij = [];
    for (let i = 0; i < grenzen.length; i += 2) vrij.push([grenzen[i], grenzen[i + 1]]);
    let nLat = 0;
    for (const [a0, a1] of vrij) {
      if (a1 - a0 < 60) continue;
      for (const q of verdeelPlanken(a0, a1, wlat, spleet)) {
        const x0 = q.a0, wq = q.a1 - q.a0;
        b.blok({ naam: 'Bodemlat', doorsnede: '28x120', groepen: latGroep, rip: q.rip, ripSneden: 1, min: [x0, -yi, z0 + rs], max: [x0 + wq, yi, z0 + rs + tlat] });
        for (const s of [1, -1]) b.schroef({ pos: [x0 + wq / 2, s * (yi - rs / 2), z0 + rs + tlat], dir: [0, 0, -1], door: tlat, ontvang: rs, type: 'trallskruv', label: 'bodemlat–bodemregel' });
        nLat++;
      }
    }
    // sterkte bodemlat onder natte aarde (gelijkmatige last → equivalente puntlast 0,625·q·L)
    const spanLat = 2 * yi - rs;
    const q = 1800 * 9.81 * (hb / 1000) * (wlat / 1e6); // N/mm
    b.buiging({ naam: 'Bodemlat onder natte aarde', L: spanLat, t: tlat, w: wlat, n: 1, P: 0.625 * q * spanLat, duration: 'long' });
    // de bodemregel is elke 25 cm aan de zijplank geschroefd: de onderste zijplank
    // (op zijn kant) draagt de halve aardlast over het veld tussen twee palen
    const veldB = Math.max(...vrij.map(([a0, a1]) => a1 - a0)) + pp;
    const qLang = (1800 * 9.81 * (hb / 1000) * (yi / 1000)) / 1000; // N/mm langs de zijde
    b.buiging({ naam: 'Onderste zijplank op zijn kant (gewicht aarde)', L: veldB, t: w, w: t, n: 1, P: 0.625 * qLang * veldB, duration: 'long' });
    b.infoRegel('Bodem', `${nLat} latten met ${spleet} mm spleet (afwatering); leg worteldoek erop`);
  }
}

/** Voering: EPDM uit één stuk, hoeken gevouwen, over de bovenkant van de wand. */
function voeringLeggen(p, b, k) {
  const { H, pp, t, xi, xsMid, yi, ysMid, z0 } = k;
  const voering = p.voering === 'auto' || !p.voering ? (p.verhoogd ? 'bak' : 'wanden') : p.voering;
  if (voering !== 'geen') {
    const te = 1.2, zb = p.verhoogd ? z0 + 45 + 28 : z0, kl = '#2a2a2a';
    const vel = (naam, pts, n, as) => b.bekleding({ naam, poly: pts, n, as, t: te, kleur: kl, kg: 0 });
    // per wand: stukken tussen de palen tegen de wand, en om elke paal heen (binnenvlak + zijvlakken)
    const wand = (asU, posU, s, palenU) => {
      // asU: 'x' of 'y' (richting langs de wand); vlak op ± (as loodrecht) = s * binnen
      const vlak = asU === 'x' ? yi : xi, P = (u, v, z) => (asU === 'x' ? [u, s * v, z] : [s * v, u, z]);
      const nIn = asU === 'x' ? [0, -s, 0] : [-s, 0, 0], asV = asU === 'x' ? [1, 0, 0] : [0, 1, 0];
      const pal = [...palenU].sort((a, c) => a[0] - c[0]);
      for (let i = 0; i + 1 < pal.length; i++) {
        const u0 = pal[i][1], u1 = pal[i + 1][0];
        if (u1 - u0 > 2) vel('EPDM-voering', [P(u0, vlak, zb), P(u1, vlak, zb), P(u1, vlak, H), P(u0, vlak, H)], nIn, asV);
      }
      for (const [u0, u1] of pal) {
        vel('EPDM-voering', [P(u0, vlak - pp, zb), P(u1, vlak - pp, zb), P(u1, vlak - pp, H), P(u0, vlak - pp, H)], nIn, asV);
      }
      // overlengte over de bovenkant van de wandplanken (onder de afdekrand)
      vel('EPDM-voering (over de rand)', [P(posU[0], vlak, H), P(posU[1], vlak, H), P(posU[1], vlak + t - 3, H), P(posU[0], vlak + t - 3, H)], [0, 0, 1], asV);
    };
    const palenX = [[-xi, -xi + pp], [xi - pp, xi], ...xsMid.map((x) => [x, x + pp])];
    const palenY = [[-yi, -yi + pp], [yi - pp, yi], ...ysMid.map((y) => [y, y + pp])];
    for (const s2 of [1, -1]) { wand('x', [-xi, xi], s2, palenX); wand('y', [-yi, yi], s2, palenY); }
    const over = t - 3 + 20;                                       // over de bovenkant + 20 mm reserve
    let m2;
    if (voering === 'bak') {
      vel('EPDM-voering (bodem)', [[-xi, -yi, zb], [xi, -yi, zb], [xi, yi, zb], [-xi, yi, zb]], [0, 0, 1], [1, 0, 0]);
      const vL = 2 * xi + 2 * (H - zb + over), vB = 2 * yi + 2 * (H - zb + over);
      m2 = (vL * vB) / 1e6;
      for (let x = -xi + 100; x < xi - 50; x += 200) for (let y = -yi + 100; y < yi - 50; y += 200) b.gat({ pos: [x, y, zb + te], dir: [0, 0, -1], d: 10, L: te + 28, label: 'afwateringsgat Ø10 in de EPDM-bodem (tussen de latten)' });
      b.infoRegel('Voering', `EPDM 1,14 mm uit 1 stuk ${Math.round(vL)} × ${Math.round(vB)} mm: bodem + wanden, hoeken gevouwen (niet knippen), ${Math.round(over)} mm over de bovenkant van de wand; gaatjes Ø10 in de bodem`);
    } else {
      const omtrek = 4 * xi + 4 * yi + 150;                         // 150 mm overlap op één hoek
      m2 = (omtrek * (H - zb + over + 100)) / 1e6;                  // + 100 mm onderaan naar binnen omgevouwen
      b.infoRegel('Voering', `EPDM 1,14 mm uit 1 strook ${Math.round(omtrek)} × ${Math.round(H - zb + over + 100)} mm rondom de wanden (overlap 150 mm op een hoek), bodem open`);
    }
    b.artikel('epdm', Math.ceil(m2 * 10) / 10, 'voering plantenbak, 1 stuk op maat');
    // pappspik (dakleerspijker, verzinkt, brede kop) om de 150 mm op de bovenkant van de wand, onder de afdekrand;
    // zonder afdekrand aan de binnenkant 25 mm onder de bovenrand (folie daar strak afsnijden)
    const omtrekB = 4 * xi + 4 * yi, nSp = Math.ceil(omtrekB / 150);
    for (const s2 of [1, -1]) {
      for (const x of [-xi + 75, 0, xi - 75]) b.gat(p.afdekrand ? { pos: [x, s2 * (yi + t / 2), H + te], dir: [0, 0, -1], d: 3, L: 20, label: 'pappspik 2,8 × 20 om de 150 mm (EPDM op de wand, onder de afdekrand)' } : { pos: [x, s2 * (yi - te), H - 25], dir: [0, s2, 0], d: 3, L: 20, label: 'pappspik 2,8 × 20 om de 150 mm (EPDM binnen, 25 onder de rand)' });
      for (const y of [-yi + 75, yi - 75]) b.gat(p.afdekrand ? { pos: [s2 * (xi + t / 2), y, H + te], dir: [0, 0, -1], d: 3, L: 20, label: 'pappspik 2,8 × 20 om de 150 mm (EPDM op de wand, onder de afdekrand)' } : { pos: [s2 * (xi - te), y, H - 25], dir: [s2, 0, 0], d: 3, L: 20, label: 'pappspik 2,8 × 20 om de 150 mm (EPDM binnen, 25 onder de rand)' });
    }
    b.artikel('takpappspik', 1, `± ${nSp} dakleernagels om de 150 mm (EPDM vastzetten)`);
  }
  return { voering };
}

/** Gronddruk op de zijplanken, maten, info en bouwstappen. */
function sterkteEnInfo(p, b, k) {
  const { B, H, L, hb, nKort, nLang, pp, t, voering, w, xi, xsMid, yi, z0 } = k;
  const veld = Math.max(...[-xi + pp, ...xsMid.flatMap((x) => [x, x + pp]), xi - pp].sort((a, c) => a - c).map((x, i, a) => (i ? x - a[i - 1] : 0)));
  const pOnder = 0.5 * 1800 * 9.81 * (hb / 1000) / 1e6; // N/mm² (actieve gronddruk, natte aarde)
  b.buiging({ naam: 'Onderste zijplank (gronddruk)', L: veld + pp, t, w, n: 1, P: 0.625 * pOnder * w * (veld + pp), duration: 'long' });

  const liter = Math.round(((2 * xi) * (2 * yi) * hb) / 1e6);
  b.infoRegel('Buitenmaat (L × B × H)', p.afdekrand ? `${L + 40} × ${B + 40} × ${H + 28} mm (incl. afdekrand)` : `${L} × ${B} × ${H} mm`);
  b.infoRegel('Inhoud', `± ${liter} liter aarde (${(liter / 50).toFixed(0)} zakken van 50 l)`);
  if (voering === 'geen') b.melding('info', 'Tip: kies een EPDM-voering: het hout blijft droger en gaat veel langer mee.');
  if (p.verhoogd && pp < 70) b.melding('let op', 'Verhoogde bak met 45×45 poten: met natte aarde wordt het zwaar – 70×70 of 95×95 is steviger.');

  // ---- maten ----
  b.maat('voor', [-L / 2, 0, H], [L / 2, 0, H], 'h', 'boven', 0);
  b.maat('voor', [-L / 2, 0, 0], [-L / 2, 0, H], 'v', 'links', 0);
  if (p.verhoogd) b.maat('voor', [-L / 2, 0, z0], [-L / 2, 0, H], 'v', 'links', 1);
  b.maat('zij', [0, -B / 2, H], [0, B / 2, H], 'h', 'boven', 0);
  b.maat('boven', [-L / 2, -B / 2, 0], [-L / 2, B / 2, 0], 'v', 'links', 0);

  b.stap('Zaag de zijplanken en palen op lengte. Korte zijplanken zijn 2 × plankdikte korter dan de breedte.');
  b.stap('Schroef per korte zijde de planken op twee hoekpalen (2 schroeven per plank per paal, voorboren bij de kopse kant).');
  b.stap('Zet de twee korte zijden rechtop en schroef de lange zijplanken eraan. Controleer haaksheid met de diagonalen.');
  b.stap('Lijm en schroef op elke hoek een hoeklat 28 × 45 op de korte zijde, gelijk met de lange wand: hij dekt de kopse kanten van de lange planken. Van binnenuit door de hoekpaal (bij palen 95 × 95 van buiten, verzonken en gestopt).');
  if (nLang || nKort) b.stap('Schroef de tussenpalen vast aan de binnenkant van de lange (en brede) zijden.');
  if (voering !== 'geen') b.stap(voering === 'bak'
    ? 'Voering: leg de EPDM uit één stuk in de bak, duw hem in de hoeken en vouw de overtollige folie per hoek als een driehoek plat tegen de korte wand (niet knippen). Vouw de overlengte over de bovenkant van de wand en zet hem daar vast met pappspik om de 150 mm. Prik gaatjes Ø10 in de bodem tussen de latten.'
    : 'Voering: leg de EPDM-strook rondom tegen de wanden (150 mm overlap op een hoek, onderaan 100 mm naar binnen omgevouwen), vouw de overlengte over de bovenkant van de wand en zet hem vast met pappspik om de 150 mm.');
  if (p.afdekrand) b.stap('Zaag de afdekrand met verstekhoeken van 45° (proefhoek eerst), en schroef hem van onderaf via de klossen vast, met 20 mm overstek voorbij wanden en hoeklatten. Rond de randen af.');
  if (p.verhoogd) b.stap('Schroef de bodemregels aan de binnenkant tegen de onderste plank, leg de bodemlatten erop met 10 mm spleet en schroef ze vast. Leg worteldoek op de bodem.');
  else b.stap('Zet de bak op een vlakke ondergrond; tegen woelmuizen eventueel gaas onder de bak.');
}
