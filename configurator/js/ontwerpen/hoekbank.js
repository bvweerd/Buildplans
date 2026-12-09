// Hoek-loungebank buiten (loungehörna) in steigerhout-stijl.
// - Twee zitdelen in L-vorm op zitframes (palen 70×70 + regels 45×95); de palen zijn de pootjes.
// - Rugwand: rechte buitenwand (planken op hoeklatten 45×45) met daarvoor een schuin rugpaneel
//   (planken op schuine rugstijlen); afdekplank erover.
// - Armleuningkasten over de volle diepte (tot achter); zitting en rugwand zitten ertussen.
// - Hoek: doorlopend zitvlak, lage kussenopslag of een opslagkubus tot bovenaan de rugleuning.
// - Optioneel kussenopslag onder de zitdelen: vaste achterste plank + scharnierende deksels.
// Alle zichtvlakken worden van binnenuit vastgeschroefd, door hoekbalkjes/palen/regels heen.
// Assen: de hoek van de rugwanden ligt in de oorsprong; kant A loopt naar −x en zit naar voren (−y),
// kant B loopt naar −y en zit naar links (−x). Per kant wordt gebouwd in (u, v): u langs de kant,
// v = diepte vanaf de achterkant; voor B zijn u en v verwisseld.
import { parseMaat } from '../kern/catalogus.js';
import { binnen, norm } from '../kern/geo.js';
import { assen, hoekbalkje, hoekklos, onderdeelOp, paneel, vastzetten, verdeling } from '../bouwstenen/basis.js';
import { schroefType } from '../bouwstenen/parameters.js';
import { deksel, greepgat, scharnier } from '../bouwstenen/deksel.js';
import { lattenbodem, regel } from '../bouwstenen/frame.js';
import { kussenParameter, kussenRij } from '../bouwstenen/kussens.js';
import { verdeelPlanken } from '../bouwstenen/verdeel.js';
import { afwerkingParameter, bevMatParameter, getal, houtsoortParameter, HOUT_BUITEN } from '../bouwstenen/parameters.js';

const MAT = { tryck: HOUT_BUITEN.tryck, gran: { ...HOUT_BUITEN.gran, label: 'Onbehandeld vuren (beitsen/oliën)' } };

export const hoekloungebank = {
  id: 'hoekloungebank',
  categorie: 'Tuin & terras',
  naam: 'Hoek-loungebank buiten',
  sv: 'Loungehörna / hörnsoffa utomhus',
  buiten: true,
  beschrijving: 'Hoekbank in L-vorm in steigerhout-stijl: armleuningkasten over de volle diepte, schuine rugleuning voor een rechte achterwand, dichte voorkant. In de hoek een zitvlak, een lage kussenopslag of een opslagkubus tot bovenaan de rug; optioneel kussenopslag onder de zitting. Alle planken van binnenuit geschroefd.',
  parameters: [
    kussenParameter(),
    getal('lengteA', 'Lengte lange kant', 1800, 3600, 2700, { hint: 'buitenmaat, inclusief hoek en armleuning' }),
    getal('lengteB', 'Lengte korte kant', 1500, 3200, 2200, { hint: 'buitenmaat, inclusief hoek en armleuning' }),
    getal('diepte', 'Diepte (incl. rugwand)', 750, 1000, 880, { hint: 'zitdiepte = diepte − rugwand' }),
    getal('zithoogte', 'Zithoogte (hout)', 300, 450, 350, { hint: '+ ± 10 cm kussen' }),
    getal('rughoogte', 'Hoogte rugwand', 600, 900, 740),
    { id: 'rughoek', label: 'Schuinte rugleuning', groep: 'Afmetingen', type: 'getal', eenheid: '°', min: 5, max: 20, stap: 1, standaard: 12, hint: 't.o.v. verticaal' },
    { id: 'armleuning', label: 'Armleuningkasten aan de uiteinden', groep: 'Afmetingen', type: 'vink', standaard: true },
    getal('armhoogte', 'Hoogte armleuning', 450, 750, 560, { zichtbaar: (p) => p.armleuning }),
    { id: 'hoek', label: 'Hoek', groep: 'Opslag', type: 'keuze', standaard: 'zitting', opties: [{ waarde: 'zitting', label: 'Doorlopend zitvlak' }, { waarde: 'opslag', label: 'Lage kussenopslag (deksel = zitting)' }, { waarde: 'kubus', label: 'Opslagkubus tot bovenaan de rug' }] },
    { id: 'opslagZit', label: 'Kussenopslag onder de zitdelen', groep: 'Opslag', type: 'vink', standaard: false, hint: 'vaste achterste plank, deksels scharnieren' },
    houtsoortParameter(MAT),
    { id: 'plank', label: 'Planken', groep: 'Materiaal', type: 'keuze', standaard: '28x145', opties: [{ waarde: '28x145', label: '28 × 145 (terrasplank, geïmpregneerd)' }, { waarde: '22x145', label: '22 × 145 (panel, vuren)' }, { waarde: '45x145', label: '45 × 145 (stevig, steigerhout-look)' }] },
    bevMatParameter('rvs_a2'),
    afwerkingParameter('traolja'),
  ],
  groepen: (p) => MAT[p.materiaal].groepen,

  bouw(p, b) {
    const ok = (m) => !!b.cat.zoekDoorsnede?.(m, b.groepen);
    let plank = p.plank;
    if (!ok(plank)) {
      const alt = ['28x145', '22x145', '45x145'].find(ok);
      if (alt) { b.aangepast(`Planken ${plank.replace('x', '×')} zijn er niet in ${MAT[p.materiaal].label.toLowerCase()}: ${alt.replace('x', '×')} gebruikt.`); plank = alt; }
    }
    const { t: tc, w: wP } = parseMaat(plank);
    const P70 = '70x70', REG = '45x95', REG70 = '45x70', HL = '45x45';
    const La = p.lengteA, Lb = p.lengteB, D = p.diepte, Hz = p.zithoogte, Hr = p.rughoogte;
    const arm = p.armleuning, hoek = p.hoek ?? 'zitting', kubus = hoek === 'kubus', hoekOpslag = hoek === 'opslag', zitOpslag = !!p.opslagZit;
    const al = (p.rughoek ?? 12) * Math.PI / 180, tA = Math.tan(al), cA = Math.cos(al), sA = Math.sin(al);
    const zr1 = Hz - tc;                                   // bovenkant zitframe
    // afdekplanken: kies de smalste doorsnede die breed genoeg is
    const kiesKap = (w) => { const m = [plank, '45x170', '45x195', '45x220'].find((x) => ok(x) && parseMaat(x).w >= w - 2) ?? '45x195'; const d = parseMaat(m); const rip = d.w - w > 2 ? w : undefined; return { maat: m, t: d.t, b: rip ?? d.w, rip }; };
    // rugwand: buitenplanken [0, tc], hoeklatten [tc, tc+45], schuine stijlen 70 + rugplanken tc
    const vTop = tc + 45 + (70 + tc) / cA;                 // voorkant rugplank bovenaan
    const kap = kiesKap(vTop + 20), ovC = (kap.b - vTop) / 2, hTop = Hr - kap.t;
    const vF = (z) => vTop + (hTop - z) * tA;              // voorkant rugplanken op hoogte z
    const vS = vF(zr1) - tc / cA;                          // begin zitting (onder de onderste rugplank)
    const v0 = vF(zr1) - (tc + 70) / cA;                   // achterkant zitframe (onder de rugstijlen)
    const v1 = D - tc;                                     // voorkant zitframe (achter de voorbekleding)
    const wA = 2 * tc + 95;                                // armkast: 2 planken + 2 × 45 hoeklat + 5
    const kapA = kiesKap(wA + 10);
    let Ha = arm ? Math.max(p.armhoogte, Hz + 120) : 0;
    if (arm && p.armhoogte < Hz + 120) b.aangepast(`Armleuning verhoogd naar ${Ha} mm (minstens 12 cm boven de zitting).`);
    if (arm && Ha > hTop - 60) { Ha = Math.floor(hTop - 60); b.aangepast(`Armleuning verlaagd naar ${Ha} mm: minstens 6 cm onder de bovenkant van de rugleuning.`); }
    const fout = [];
    if (arm && Ha < Hz + 120) fout.push('Rugwand te laag voor armleuningen: hoger maken of zonder armleuningen.');
    if (v1 - vS < 450) fout.push(`Zitdiepte te klein (${Math.round(v1 - vS)} mm): grotere diepte of minder schuine rug.`);
    if (zr1 - 95 < 150) fout.push('Zithoogte te laag voor het zitframe.');
    if (hTop - Hz < 250) fout.push('Rugwand te laag: minstens 25 cm boven de zitting.');
    const eindZ = (L) => (arm ? L - wA : L - tc);          // einde zitframe / zitting
    const uStart = kubus ? D : D - tc;
    if (eindZ(La) - uStart < 350 || eindZ(Lb) - uStart < 350) fout.push(`Te kort voor deze diepte${arm ? ' en armleuningen' : ''}: minstens ${Math.ceil(uStart + 350 + (arm ? wA : tc))} mm per kant.`);
    if (fout.length) { for (const f of fout) b.melding('fout', f); b.afbreken(); return; }

    // ---- lokale assen per kant: u langs de kant, v = diepte vanaf de achterkant (B: u en v verwisseld) ----
    const AX = [false, true].map((sw) => assen(b, { u: sw ? [0, -1, 0] : [-1, 0, 0], v: sw ? [-1, 0, 0] : [0, -1, 0] }));
    const AA = (sw) => AX[sw ? 1 : 0];
    const P = (sw, u, v, z) => AA(sw).p(u, v, z);           // punt
    const R = (sw, u, v, z) => AA(sw).d(u, v, z);           // richting
    const teller = { tussenDeuvels: 0, deksels: 0 };
    const blok = (sw, naam, maat, a, c, extra = {}) => AA(sw).blok(naam, maat, a, c, extra);
    const schroef = (sw, pos, dir, o) => AA(sw).schroef(pos, dir, o);
    const ext = (sw, d, as) => AA(sw).omvang(d, as);
    const steun = (pt, behalve) => onderdeelOp(b, pt, behalve);
        // liggende planken in het vlak v = vFace (plank aan de dv-kant), van binnenuit geschroefd door wat erachter zit
    const liggend = (sw, naam, u0, u1, vFace, dv, z0, z1, label) => paneel(AA(sw), { naam, maat: plank, s: [u0, u1], r: [z0, z1], vlak: vFace, kant: dv, label, extra: { ripSneden: 1 } });
    // staande planken in het vlak u = uFace (plank aan de du-kant), even breed (elke plank op een balkje), van binnenuit
    const staand = (sw, naam, v0s, v1s, uFace, du, z0, z1, label) => paneel(AA(sw).sub({ u: [0, 1, 0], v: [1, 0, 0] }), { naam, maat: plank, s: [z0, z1], r: [v0s, v1s], vlak: uFace, kant: du, richting: 'staand', verdeling: 'gelijk', label, extra: { ripSneden: 1 } });

    const k = { AA, D, HL, Ha, Hr, Hz, La, Lb, P, P70, R, REG, REG70, arm, blok, cA, eindZ, ext, hTop, hoekOpslag, kap, kapA, kubus, liggend, ok, ovC, plank, sA, schroef, staand, steun, tA, tc, teller, v0, v1, vF, vS, vTop, wA, wP, zitOpslag, zr1 };
    Object.assign(k, maakZitframe(p, b, k));
    Object.assign(k, maakBodem(p, b, k));
    Object.assign(k, maakZitting(p, b, k));
    Object.assign(k, maakRugwand(p, b, k));
    Object.assign(k, maakArmkast(p, b, k));
    Object.assign(k, hoekOpbouw(p, b, k));
    Object.assign(k, zijdenOpbouw(p, b, k));
    sterkteEnInfo(p, b, k);
  },
};

/** Maakt frame(): het zitframe van één kant (palen, regels, dwarsregels, hoekbalkjes). */
function maakZitframe(p, b, k) {
  const { AA, P, P70, R, REG, REG70, blok, schroef, teller, v0, v1, zr1 } = k;
  const frame = (sw, naam, u0, u1, { dwars = /** @type {'auto' | number[]} */ ('auto'), vSteun = null } = {}) => {
    // regels 45×70: de zitplanken worden er van onderaf door geschroefd (schroef ± 100 mm). Onder deksels blijven de
    // langsregels 45×95 (de steunlatten voor de dekselklampen hangen eraan) en krijgt de vaste plank een hoekbalkje.
    const hL = vSteun !== null ? 95 : 70;
    b.begin(naam, `palen 70×70 (ook de pootjes), langsregels 45×${hL}, kop- en dwarsregels 45×70; zitplanken van onderaf geschroefd`);
    const ud = [];
    for (const uu of [u0, u1 - 70]) for (const vv of [v0, v1 - 70]) blok(sw, 'Poot', P70, [uu, vv, 0], [uu + 70, vv + 70, zr1]);
    const zs = [zr1 - 72, zr1 - 24], zs70 = [zr1 - 52, zr1 - 18];   // 2 constructieschroeven per eind (regel 95 / 70 hoog)
    for (const vv of [v0, v1 - 45]) regel(AA(sw), { naam: 'Langsregel', maat: hL === 95 ? REG : REG70, van: [u0 + 70, vv, zr1 - hL], tot: [u1 - 70, vv + 45, zr1], eindes: [[u0, 1], [u1, -1]], door: 70, zs: hL === 95 ? zs : zs70, label: 'poot–langsregel' });
    for (const uu of [u0, u1 - 45]) regel(AA(sw), { naam: 'Kopregel', maat: REG70, van: [uu, v0 + 70, zr1 - 70], tot: [uu + 45, v1 - 70, zr1], langs: 'v', eindes: [[v0, 1], [v1, -1]], door: 70, zs: zs70, label: 'poot–kopregel' });
    // steunregel onder de vaste achterste zitplank
    if (vSteun !== null) regel(AA(sw), { naam: 'Steunregel', maat: REG, van: [u0 + 45, vSteun, zr1 - 95], tot: [u1 - 45, vSteun + 45, zr1], eindes: [[u0, 1], [u1, -1]], door: 45, zs: zs70, label: 'kopregel–steunregel' });
    const ucs = dwars === 'auto' ? (() => { const n = Math.max(0, Math.ceil((u1 - u0 - 45) / 600) - 1); return Array.from({ length: n }, (_, i) => u0 + 22.5 + ((i + 1) * (u1 - u0 - 45)) / (n + 1)); })() : dwars;
    const dv0 = vSteun !== null ? vSteun + 45 : v0 + 45;
    for (const uc of ucs) {
      ud.push(uc);
      regel(AA(sw), { naam: 'Dwarsregel', maat: REG70, van: [uc - 22.5, dv0, zr1 - 70], tot: [uc + 22.5, v1 - 45, zr1], langs: 'v', eindes: [[v1, -1], [vSteun !== null ? vSteun : v0, 1]], door: 45, zs: zs70, inslag: 70, label: 'regel–dwarsregel' });
      // tussenpoot náást de langsregel (binnenkant, naast de dwarsregel) tot onder de zitting, dwars geschroefd in de
      // zijkant van langsregel en dwarsregel – geen lange schroef in de kopse kant van de poot (rugleuning-les)
      // met opslag eronder (steunlatten, deksels) is binnen geen plek: dan onder de langsregel, met 2 deuvels (geen hoekijzers)
      if (u1 - u0 > 1300 && vSteun !== null) for (const vv of [v0, v1 - 70]) {
        blok(sw, 'Poot', P70, [uc - 35, vv, 0], [uc + 35, vv + 70, zr1 - hL]);
        const vr = vv === v0 ? v0 + 22.5 : v1 - 22.5;
        // pen-en-gat met 2 deuvels Ø12 (40 mm in poot en regel): de poot draagt alleen druk, de deuvels houden hem op zijn plek
        for (const du of [-1, 1]) b.gat({ pos: P(sw, uc + du * 15, vr, zr1 - hL - 40), dir: R(sw, 0, 0, 1), d: 12, L: 80, label: 'deuvel Ø12 × 80 (tussenpoot–langsregel, hardhout)' });
        teller.tussenDeuvels += 2;
      }
      else if (u1 - u0 > 1300) for (const voor of [true, false]) {
        const va = voor ? v0 + 45 : v1 - 115, vb = va + 70, vIn = voor ? vb : va, dv = voor ? -1 : 1;
        blok(sw, 'Poot', P70, [uc + 22.5, va, 0], [uc + 92.5, vb, zr1]);
        for (const z of [zr1 - hL / 2 - 15, zr1 - hL / 2 + 15]) schroef(sw, [uc + 57.5, vIn, z], [0, dv, 0], { door: 70, ontvang: 45, inslag: 35, type: 'konstruktionsskruv5', label: 'tussenpoot–langsregel' });
        for (const z of [zr1 - 50, zr1 - 20]) schroef(sw, [uc + 92.5, (va + vb) / 2, z], [-1, 0, 0], { door: 70, ontvang: 45, inslag: 35, type: 'konstruktionsskruv5', label: 'tussenpoot–dwarsregel' });
      }
    }
    if (vSteun !== null) {
      // doorlopend hoekbalkje achter de (hoge) steunregel, bovenkant gelijk: de vaste achterste zitplank wordt daar
      // van onderaf door geschroefd – geen lange schroef door de steunregel (na de dwarsregels monteren)
      hoekbalkje(AA(sw), { naam: 'Hoekbalkje steunregel', u0: u0 + 45, u1: u1 - 45, v: vSteun, kant: -1, z: zr1, ontvang: 45, label: 'hoekbalkje–steunregel (+ lijm)' });
    }
    b.eind();
    return { sw, u0, u1, ud, vSteun };
  };
  return { frame };
}

/** Maakt bodem() voor een opslagvak en vanOnder() voor schroeven van onderaf in een plank. */
function maakBodem(p, b, k) {
  const { AA, HL, ext, ok, schroef, v0, v1 } = k;
  const lat = ['28x70', '22x95', '45x70'].find(ok) ?? '45x70', { t: tl, w: wl } = parseMaat(lat);
  const bodem = (sw, u0, u1, palen) => {
    const vakken = []; let a = u0 + 70;
    for (const uc of [...palen].sort((x, y) => x - y)) { vakken.push([a, uc - 35]); a = uc + 35; }
    vakken.push([a, u1 - 70]);
    for (const [a0, a1] of vakken) {
      if (a1 - a0 < 80) continue;
      for (const vv of [v0, v1 - 45]) regel(AA(sw), { naam: 'Bodemregel', maat: HL, van: [a0, vv, 40], tot: [a1, vv + 45, 85], eindes: [[a0 - 70, 1], [a1 + 70, -1]], door: 70, zs: [62.5], inslag: 40, label: 'poot–bodemregel' });
      lattenbodem(AA(sw), { maat: lat, u: [a0, a1], v: [v0, v1], z: 85, regels: [v0 + 22.5, v1 - 22.5], label: 'bodemlat–bodemregel' });
    }
  };

  // schroef van onderaf door de ondergrond (regel/klamp) omhoog in een plank met bovenkant zTop
  const vanOnder = (sw, u, v, zTop, dikte, d, label) => {
    const [zl] = ext(sw, d, 'z'), door = zTop - dikte - zl, ins = Math.max(9, dikte - 6);
    if (door <= 0 || door > 75) return;                 // alleen door een regel/balkje van hooguit ± 70 (geen lange schroeven)
    schroef(sw, [u, v, zl], [0, 0, 1], { door, ontvang: dikte, inslag: ins, type: schroefType(door + ins), label: `${label} (van onderaf)` });
  };
  return { bodem, lat, tl, vanOnder };
}

/** Maakt zitting(), deksels() en de steunlatten onder de dekselklampen. */
function maakZitting(p, b, k) {
  const { AA, D, HL, Hz, P, R, blok, plank, schroef, tc, teller, v1, vS, vanOnder, wP, zr1 } = k;
  const vPl = verdeelPlanken(vS, D, wP, 5, 60);           // zelfde verdeling over de diepte overal
  const vStrip = vPl[0].a1;                               // vaste achterste plank (scharnierlijn)
  const vSteun = vStrip - 45;
  const vasteZit = (sw, u0, u1, planken = vPl) => {
    const alle = planken.map((q) => blok(sw, 'Zitplank', plank, [u0, q.a0, zr1], [u1, q.a1, Hz], { zicht: 'boven', rip: q.rip, ripSneden: 1, opmerking: 'randen afronden' }));
    for (const q of planken) vastzetten(b, { r0: q.a0, r1: q.a1, s0: u0, s1: u1, achter: (x, v) => P(sw, x, v, zr1 - 6), rOf: AA(sw).vOf, plaats: (x, v, d) => vanOnder(sw, x, v, Hz, tc, d, 'zitplank–frame'), behalve: alle });
    return alle;
  };
  // deksels tussen u0 en u1, achterrand vB (na de vaste plank); n = aantal (zelfde verdeling als de dwarsregels van het frame)
  const deksels = (sw, u0, u1, vB, kMin = -Infinity, kMax = Infinity, n = Math.max(1, Math.ceil((u1 - u0) / 1000))) => {
    const w = (u1 - u0 - (n - 1) * 5) / n, lids = [];
    for (let i = 0; i < n; i++) {
      const a = u0 + i * (w + 5), c = a + w;
      b.begin('Deksel kussenopslag', 'zitplanken op klampen; scharnieren aan de vaste achterste plank');
      const kl = [Math.max(a + 60, kMin), Math.min(c - 60, kMax) - 45]; if (c - a > 800) kl.splice(1, 0, (a + c) / 2 - 22.5);
      deksel(AA(sw), { maat: plank, s: [a, c], planken: vPl.slice(1), vlak: zr1, klampen: kl, kv: [vB + 5, v1 - 50] });
      greepgat(AA(sw), { pos: [(a + c) / 2, D - 40, Hz], L: tc, dubbel: false });
      // twee scharnieren bovenop over de naad met de vaste achterste plank
      const vdir = R(sw, 0, 1, 0);
      for (const u of [a + 100, c - 100]) scharnier(b, { pos: P(sw, u, vB + 2.5, Hz), n: [0, 0, 1], as: vdir, draaias: R(sw, 1, 0, 0), toelichting: 'deksels kussenopslag aan de vaste achterste zitplank' });
      b.eind();
      lids.push([a, c]); teller.deksels++;
    }
    return lids;
  };
  // steunlatten waarop de dekselklampen rusten: op de voorste langsregel en de steunregel
  const steunlatten = (sw, a0, a1, vB) => {
    if (a1 - a0 < 60) return;
    for (const [vv, dv] of [[v1 - 90, 1], [vB, -1]]) {
      blok(sw, 'Steunlat', HL, [a0, vv, zr1 - 115], [a1, vv + 45, zr1 - 70]);
      const n = Math.max(2, Math.ceil((a1 - a0) / 400) + 1);
      for (let i = 0; i < n; i++) schroef(sw, [a0 + 20 + (i * (a1 - a0 - 40)) / (n - 1), dv > 0 ? vv : vv + 45, zr1 - 92.5], [0, dv, 0], { door: 45, ontvang: 45, inslag: 30, type: 'konstruktionsskruv5', label: 'steunlat–regel' });
    }
  };
  return { deksels, steunlatten, vPl, vSteun, vStrip, vasteZit };
}

/** Maakt rugwand(): rechte buitenwand, schuin rugpaneel, kopschot en afdekplank. */
function maakRugwand(p, b, k) {
  const { AA, HL, Hr, Hz, P, blok, cA, ext, hTop, kap, liggend, ovC, plank, sA, schroef, steun, tA, tc, v0, vF, vTop, wP, zr1 } = k;
  const rugwand = (sw, { uBuiten0, uLat0, uStijl0, uRug0, uEind, uKap0, uKap1 }) => {
    b.begin(`Rugwand ${sw ? 'B' : 'A'}`, `buitenwand op hoeklatten, rugpaneel op schuine stijlen (${p.rughoek ?? 12}°), afdekplank`);
    const uLaatst = uEind - tc - 45;
    const n = Math.max(2, Math.ceil((uLaatst - uStijl0) / 600) + 1);
    const us = Array.from({ length: n }, (_, i) => uStijl0 + (i * (uLaatst - uStijl0)) / (n - 1));
    const lat = uLat0 < uStijl0 - 45 ? [uLat0, ...us] : us;
    for (const u of lat) blok(sw, 'Hoeklat rugwand', HL, [u, tc, 0], [u + 45, tc + 45, hTop], { rol: 'rugdrager' });
    liggend(sw, 'Rugbekleding achter', uBuiten0, uEind, tc, -1, 50, hTop, 'achterplank–hoeklat');
    // schuine stijlen
    const zb = zr1, vFb = vF(zb) - tc / cA;
    for (const u of us) {
      const poly = [[u, vFb - 70 / cA, zb], [u, vFb, zb], [u, vF(hTop) - tc / cA, hTop], [u, tc + 45, hTop]];
      b.deel({ naam: 'Rugstijl (schuin)', rol: 'rugdrager', doorsnede: '45x70', poly: poly.map((q) => P(sw, ...q)), n: P(sw, 1, 0, 0), as: norm(P(sw, 0, -sA, cA)), lengte: (hTop - zb) / cA + 70 * tA, hoekA: p.rughoek ?? 12, hoekB: p.rughoek ?? 12, opmerking: 'beide uiteinden horizontaal afgezaagd' });
      const rs = steun(P(sw, u + 22.5, v0 + 22.5, zb - 10), []), zl = rs ? ext(sw, rs, 'z')[0] : 0;
      if (rs && zb - zl <= 95) for (const dv of [-10, 10]) schroef(sw, [u + 22.5, v0 + 22.5 + dv, zl], [0, 0, 1], { door: zb - zl, ontvang: 100, inslag: 45, type: schroefType(zb - zl + 45), label: 'zitframe–rugstijl (van onderaf)' });
      if (lat.includes(u)) {
        // vulklos (wig) tussen hoeklat en schuine stijl; schuin door stijl en klos in de hoeklat
        const h = 150;
        b.deel({ naam: 'Vulklos', rol: 'rugdrager', doorsnede: '45x45', poly: [[u, tc + 45, hTop], [u, tc + 45, hTop - h], [u, tc + 45 + h * tA, hTop - h]].map((q) => P(sw, ...q)), n: P(sw, 1, 0, 0), as: [0, 0, 1], lengte: h, opmerking: `wig ${p.rughoek ?? 12}°, lijmen` });
        schroef(sw, [u + 22.5, tc + 45 + 30, hTop], norm([0, -0.45, -0.89]), { door: 67, ontvang: 45, inslag: 33, type: 'konstruktionsskruv5', label: 'rugstijl–vulklos–hoeklat (schuin, + lijm, onder de afdekplank)' });
        b.lijmen(1);
      }
    }
    // rugplanken in het schuine vlak; onderkant net boven de zitting
    const s0 = tc * tA, s1 = (hTop - Hz) / cA;
    const F = (s) => [vF(Hz) - s * sA, Hz + s * cA];
    const nB = [0, -cA, -sA];                             // van de voorkant de plank in (naar achter-onder)
    for (const q of verdeelPlanken(s0, s1, wP, 3, 60)) {
      const [va, za] = F(q.a0), [vc, zc] = F(q.a1);
      const ua = typeof uRug0 === 'function' ? uRug0(za) : uRug0, uc = typeof uRug0 === 'function' ? uRug0(zc) : uRug0;
      const poly = [[ua, va, za], [uEind - tc, va, za], [uEind - tc, vc, zc], [uc, vc, zc]];
      b.deel({ naam: 'Rugplank', zicht: 'voor', doorsnede: plank, poly: poly.map((x) => P(sw, ...x)), n: P(sw, ...nB), as: P(sw, 1, 0, 0), lengte: uEind - tc - Math.min(ua, uc), rip: q.rip, ripSneden: q.rip ? 1 : 0, opmerking: 'randen afronden' });
      const sm = (q.a0 + q.a1) / 2, ds = q.a1 - q.a0 >= 70 ? [-(q.a1 - q.a0) / 4, (q.a1 - q.a0) / 4] : [0];
      for (const u of us) for (const d of ds) {
        const [vm, zm] = F(sm + d);
        schroef(sw, [u + 22.5, vm + nB[1] * (tc + 70), zm + nB[2] * (tc + 70)], [0, cA, sA], { door: 70, ontvang: tc, inslag: tc - 6, type: 'konstruktionsskruv5', label: 'rugplank–stijl (van achteren, vóór montage)' });
      }
    }
    // kopschot: sluit de rugwand af boven de zitting (staande planken, voorkant volgt de schuinte)
    const zK0 = Hz, topV = (v) => Math.max(zK0, Math.min(hTop, hTop + (vTop - v) / tA));
    const uK = uEind - tc;
    for (const q of verdeling(tc, vF(zK0), wP, 3, 'gelijk')) {
      const pts = [[q.a0, zK0], [q.a1, zK0]];
      if (q.a1 > vTop && q.a0 < vTop) pts.push([q.a1, topV(q.a1)], [vTop, hTop]); else pts.push([q.a1, topV(q.a1)]);
      pts.push([q.a0, topV(q.a0)]);
      for (let i = pts.length - 1; i > 0; i--) if (Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]) < 0.5) pts.splice(i, 1);   // ontaarde hoekpunten weg
      const kp = b.deel({ naam: 'Kopschot rugwand', doorsnede: plank, poly: pts.map(([v, z]) => P(sw, uK, v, z)), n: P(sw, 1, 0, 0), as: [0, 0, 1], lengte: hTop - zK0, rip: q.a1 - q.a0 < wP - 0.01 ? q.a1 - q.a0 : undefined, ripSneden: 1, opmerking: 'bovenkant schuin volgens de rugleuning' });
      const gevonden = new Map();
      for (let vv = q.a0 + 10; vv <= q.a1 - 10; vv += 5) for (const zz of [zK0 + 40, zK0 + 120, Math.min(topV(vv), hTop) - 100, Math.min(topV(vv), hTop) - 35]) {
        if (zz < zK0 + 20) continue;
        const d = steun(P(sw, uK - 6, vv, zz), [kp]); if (d?.rol !== 'rugdrager') continue;   // hoeklat, schuine rugstijl of vulklos
        if (!binnen(d, P(sw, uK - 20, vv, zz), -8)) continue;
        const l = gevonden.get(d) ?? []; l.push([vv, zz]); gevonden.set(d, l);
      }
      for (const [d, alle] of gevonden) {
        // de twee punten die het verst uit elkaar liggen
        let best = [alle[0]], afst = 0;
        for (const a of alle) for (const c of alle) { const h = Math.hypot(a[0] - c[0], a[1] - c[1]); if (h > afst) { afst = h; best = [a, c]; } }
        for (const [vv, zz] of (afst >= 20 ? best : [alle[0]])) { const [a] = ext(sw, d, 'u'); schroef(sw, [a, vv, zz], [1, 0, 0], { door: uK - a, ontvang: tc, inslag: tc - 6, type: 'konstruktionsskruv5', label: 'kopschot–hoeklat/stijl (van binnenuit)' }); } }
    }
    // afdekplank
    blok(sw, 'Afdekplank', kap.maat, [uKap0, -ovC, hTop], [uKap1, vTop + ovC, Hr], { zicht: 'boven', rip: kap.rip, ripSneden: kap.rip ? 1 : 0, opmerking: 'randen afronden, kopse kant schuin' });
    // afdekplank van onderaf: een hoekklos naast elke hoeklat, in de hoeklat en omhoog in de afdekplank
    for (const u of lat) {
      const naar = u + 90 <= uEind - tc - 2 && !lat.some((x) => x > u && x < u + 95) ? 1 : -1;
      const ku = naar > 0 ? u + 45 : u - 45;
      if (ku < uKap0 + 5 || ku + 45 > uKap1 - 5) continue;
      hoekklos(AA(sw), { van: [ku, tc, hTop - 70], tot: [ku + 45, tc + 45, hTop], maat: '45x45', doelen: [{ dir: [-naar, 0, 0], dikte: 45, label: 'klos–hoeklat' }, { dir: [0, 0, 1], dikte: kap.t, label: 'klos–afdekplank' }] });
    }
    b.eind();
    return { us, lat };
  };
  return { rugwand };
}

/** Maakt armkast(): de armleuningkast over de volle diepte. */
function maakArmkast(p, b, k) {
  const { AA, D, HL, Ha, P, R, blok, ext, kapA, plank, schroef, staand, steun, tc, v0, wA, wP } = k;
  const armkast = (sw, L) => {
    const u0 = L - wA, hA = Ha - kapA.t, ui = u0 + tc, uo = L - tc - 45;
    b.begin(`Armleuning ${sw ? 'B' : 'A'}`, 'kast met hoekbalkjes 45×45 en regels; planken van binnenuit geschroefd');
    for (const uu of [ui, uo]) for (const vv of [tc, D - tc - 45]) blok(sw, 'Hoekbalkje', HL, [uu, vv, 0], [uu + 45, vv + 45, hA]);
    for (const uu of [ui, uo]) for (const z0 of [120, hA - 45]) {
      regel(AA(sw), { naam: 'Armregel', maat: HL, van: [uu, tc + 45, z0], tot: [uu + 45, D - tc - 45, z0 + 45], langs: 'v', eindes: [[tc, 1], [D - tc, -1]], door: 45, zs: [z0 + 22.5], inslag: 45, type: 'konstruktionsskruv5', label: 'hoekbalkje–armregel' });
    }
    staand(sw, 'Armbekleding buiten', 0, D, L - tc, 1, 50, hA, 'armplank buiten–hoekbalkje/regel');
    const binnenPl = staand(sw, 'Armbekleding binnen', tc, D - tc, u0 + tc, -1, 50, hA, 'armplank binnen–hoekbalkje/regel');
    for (const [vv, dv, naam] of /** @type {[number, number, string][]} */ ([[D - tc, 1, 'Armbekleding voor'], [tc, -1, 'Armbekleding achter']])) {
      const pl = blok(sw, naam, plank, [u0, dv > 0 ? vv : vv - tc, 50], [L - tc, dv > 0 ? vv + tc : vv, hA], { rip: wA - tc < wP - 0.01 ? wA - tc : undefined, ripSneden: 1 });
      for (const uu of [ui, uo]) for (const z of [140, hA - 100]) { const ver = dv > 0 ? vv - 45 : vv + 45; void pl; schroef(sw, [uu + 22.5, ver, z], [0, dv, 0], { door: 45, ontvang: tc, inslag: tc - 6, type: 'traskruv', label: `${naam.toLowerCase()}–hoekbalkje (van binnenuit)` }); }
    }
    blok(sw, 'Armleuning', kapA.maat, [u0, -10, hA], [L + 10, D + 15, Ha], { zicht: 'boven', rip: kapA.rip, ripSneden: kapA.rip ? 1 : 0, afschuin: { richting: R(sw, 0, 1, 0), maat: 15 }, opmerking: 'bovenkant afronden; voorkant 15 mm afgeschuind' });
    for (const uu of [ui, uo]) for (const f of [0.15, 0.5, 0.85]) schroef(sw, [uu + 22.5, tc + 45 + f * (D - 2 * tc - 90), hA - 45], [0, 0, 1], { door: 45, ontvang: kapA.t, inslag: Math.max(9, kapA.t - 6), type: 'konstruktionsskruv5', label: 'armregel–armleuning (van onderaf)' });
    b.eind();
    // zitframe aan de armkast: door de eindpaal en de binnenplank in hoekbalkje / armregel
    // v midden op een binnenplank (niet in een spleet)
    const opPlank = (v) => { const pl = binnenPl.map((d) => ext(sw, d, 'v')).find(([a, c]) => v >= a + 8 && v <= c - 8); return pl ? v : (() => { const q = binnenPl.map((d) => ext(sw, d, 'v')).sort((x, y) => Math.abs((x[0] + x[1]) / 2 - v) - Math.abs((y[0] + y[1]) / 2 - v))[0]; return Math.min(Math.max(v, q[0] + 10), q[1] - 10); })(); };
    for (const [v, z] of [[opPlank(D - tc - 22.5), 200], [opPlank(v0 + 35), 142.5]]) if (steun(P(sw, ui + 20, v, z), []) && steun(P(sw, u0 - 35, v, z), [])) schroef(sw, [u0 - 70, v, z], [1, 0, 0], { door: 70 + tc, ontvang: 45, inslag: 35, type: 'konstruktionsskruv6', label: 'zitframe–armkast' });
  };
  return { armkast };
}

/** Opbouw van de hoek: hoekframe of opslagkubus. */
function hoekOpbouw(p, b, k) {
  const { AA, D, HL, Hr, La, Lb, P, R, REG70, blok, bodem, frame, hoekOpslag, kubus, lat, liggend, ovC, plank, steunlatten, tc, tl, v0, v1, vSteun, vStrip, wP, zitOpslag, zr1 } = k;
  const zijden = [{ sw: false, L: La }, { sw: true, L: Lb }];
  const opslagPalen = [];
  // ---- hoek ----
  if (kubus) {
    const hK = Hr - tc;
    b.begin('Opslagkubus', 'kubus tot bovenaan de rug met hoekbalkjes 45×45; planken van binnenuit, deksel bovenop');
    for (const x of [tc, D - tc - 45]) for (const y of [tc, D - tc - 45]) blok(false, 'Hoekbalkje kubus', HL, [x, y, 0], [x + 45, y + 45, hK]);
    for (const y of [tc, D - tc - 45]) for (const z0 of [40, hK - 45]) {
      regel(AA(false), { naam: 'Kubusregel', maat: HL, van: [tc + 45, y, z0], tot: [D - tc - 45, y + 45, z0 + 45], eindes: [[tc, 1], [D - tc, -1]], door: 45, zs: [z0 + 22.5], inslag: 40, type: 'konstruktionsskruv5', label: 'hoekbalkje–kubusregel' });
    }
    liggend(false, 'Kubuswand', 0, D, tc, -1, 50, hK, 'kubusplank–hoekbalkje');
    liggend(true, 'Kubuswand', tc, D, tc, -1, 50, hK, 'kubusplank–hoekbalkje');
    liggend(true, 'Kubuswand', tc, D, D - tc, 1, 50, hK, 'kubusplank–hoekbalkje');
    liggend(false, 'Kubuswand', tc, D - tc, D - tc, 1, 50, hK, 'kubusplank–hoekbalkje');
    lattenbodem(AA(false), { maat: lat, u: [tc + 45, D - tc - 45], v: [tc, D - tc], z: 85, regels: [tc + 22.5, D - tc - 22.5], label: 'bodemlat–kubusregel' });
    b.eind();
    b.begin('Deksel kubus', 'planken op twee klampen; scharnieren achter op de buitenwand');
    const kl = [tc + 60, D - tc - 60 - 45];
    const nL = Math.ceil((D + 2 * ovC + 5) / (wP + 5) - 1e-6), wL = (D + 2 * ovC - (nL - 1) * 5) / nL;   // gelijke planken: ook de buitenste liggen op de klampen
    const lidPl = Array.from({ length: nL }, (_, i) => ({ a0: -ovC + i * (wL + 5), a1: -ovC + i * (wL + 5) + wL, rip: wL < wP - 0.01 ? wL : undefined }));
    deksel(AA(false), { maat: plank, s: [-ovC, D + ovC], planken: lidPl, vlak: hK, klampen: kl, kv: [tc + 50, D - tc - 50] });
    b.eind();
    greepgat(AA(false), { pos: [D / 2, D + ovC - 45, Hr], L: Hr - hK });
    for (const u of [D / 4, (3 * D) / 4]) scharnier(b, { pos: P(false, u, -ovC + 40, Hr), n: [0, 0, 1], as: R(false, 0, 1, 0), draaias: R(false, 1, 0, 0), toelichting: 'deksel kubus, achter' });
    b.infoRegel('Opslagkubus', `${Math.round(D - 2 * tc)} × ${Math.round(D - 2 * tc)} × ${Math.round(hK - 85 - tl)} mm binnen`);
  } else {
    const C = frame(false, hoekOpslag ? 'Hoekframe (opslag)' : 'Hoekframe', v0, v1, { dwars: hoekOpslag ? [] : 'auto', vSteun: hoekOpslag ? vSteun : null });
    void C;
    if (hoekOpslag) {
      // steunregel aan de B-kant (onder de vaste plank van B in de hoek)
      regel(AA(false), { naam: 'Steunregel', maat: REG70, van: [vSteun, vStrip, zr1 - 70], tot: [vStrip, v1 - 45, zr1], langs: 'v', eindes: [[v1, -1], [vSteun, 1]], door: 45, zs: [zr1 - 52, zr1 - 18], label: 'regel–steunregel' });
      steunlatten(false, vStrip, v1 - 70, vStrip);
      bodem(false, v0, v1, []);
      if (!zitOpslag) {                                  // tussenwanden naar de zitframes
        liggend(false, 'Tussenwand opslag', v0, v1, v1, 1, 50, zr1, 'tussenwand–hoekframe');
        liggend(true, 'Tussenwand opslag', v0, v1, v1, 1, 50, zr1, 'tussenwand–hoekframe');
      }
    }
  }
  return { opslagPalen, zijden };
}

/** Per kant: zitframe, rugwand, voorkant, zitting en armleuning. */
function zijdenOpbouw(p, b, k) {
  const { AA, D, Hz, P, arm, armkast, bodem, deksels, eindZ, frame, hoekOpslag, kubus, liggend, opslagPalen, ovC, plank, rugwand, sA, schroef, steun, steunlatten, tA, tc, v0, v1, vF, vPl, vS, vSteun, vStrip, vTop, vasteZit, wA, zijden, zitOpslag, zr1 } = k;
  const fStart = kubus || (hoekOpslag && !zitOpslag) ? D : D - tc;
  for (const { sw, L } of zijden) {
    const u1 = eindZ(L);
    let ucs = /** @type {'auto' | number[]} */ ('auto'), lids = null;
    if (zitOpslag) {
      const a = D, n = Math.max(1, Math.ceil((u1 - a) / 1000)), w = (u1 - a - (n - 1) * 5) / n;
      ucs = Array.from({ length: n - 1 }, (_, i) => a + (i + 1) * (w + 5) - 2.5);
      lids = [a, u1];
    }
    const fr = frame(sw, `Zitframe ${sw ? 'B' : 'A'}`, fStart, u1, { dwars: ucs, vSteun: zitOpslag ? vSteun : null });
    if (fr.u1 - fr.u0 > 1300) opslagPalen.push(...fr.ud);
    // zitframe aan hoek (hoekframe of kubus): door de eerste palen
    for (const v of [v1 - 35, v0 + 35]) for (const z of [140, zr1 - 140]) if (steun(P(sw, fStart - (fStart === D ? tc : 0) - 20, v, z), [])) schroef(sw, [fStart + 70, v, z], [-1, 0, 0], { door: 70 + (fStart === D ? tc : 0), ontvang: 45, inslag: 35, type: 'konstruktionsskruv6', label: 'zitframe–hoek' });
    // rugwand
    const uEind = arm ? L - wA : L;
    rugwand(sw, {
      uBuiten0: kubus ? D : sw ? tc : 0,
      uLat0: kubus ? D : sw ? tc + 45 : tc,
      uStijl0: kubus ? D : vF(zr1) + 10,
      uRug0: kubus ? D : sw ? (z) => vF(z) + 3 + tc * sA * tA : tc + 45,   // speling zodat de schuine planken in de hoek niet overlappen
      uEind,
      uKap0: kubus ? D + ovC : sw ? vTop + ovC : -ovC,
      uKap1: arm ? uEind + 10 : L + ovC,
    });
    // voorkant
    b.begin(`Voorkant ${sw ? 'B' : 'A'}`, 'liggende planken, van binnenuit door de palen geschroefd');
    liggend(sw, 'Voorbekleding', kubus ? D : sw ? D : D - tc, u1 + (arm ? 0 : tc), v1, 1, 50, zr1, 'voorplank–paal');
    b.eind();
    // zitting
    const uZ0 = kubus ? D : sw ? (hoekOpslag ? vStrip + 3 : D) : vS;
    if (!zitOpslag && !hoekOpslag) vasteZit(sw, uZ0, u1);
    else {
      // vaste achterste plank over de hele lengte, rest vast of deksels
      vasteZit(sw, uZ0, u1, [vPl[0]]);
      const delen = [];
      if (!sw && hoekOpslag) delen.push({ a: vStrip + 3, c: D - 2.5, deksel: true, hoekvak: true });
      else if (!sw && !kubus) delen.push({ a: vS, c: D, deksel: false });
      if (zitOpslag) delen.push({ a: lids[0] + (delen.length ? 2.5 : 0), c: lids[1], deksel: true });
      else delen.push({ a: D, c: u1, deksel: false });
      for (const dl of delen) {
        if (!dl.deksel) { vasteZit(sw, dl.a, dl.c, vPl.slice(1)); continue; }
        if (dl.hoekvak) { deksels(false, dl.a, dl.c, vStrip, vStrip + 5, v1 - 75); continue; }
        const ls = deksels(sw, dl.a, dl.c, vStrip, fr.u0 + 75, fr.u1 - 75, fr.ud.length + 1);
        let a0 = fr.u0 + 70; void ls;
        for (const uc of fr.ud) { steunlatten(sw, a0, uc - 35, vStrip); a0 = uc + 35; }
        steunlatten(sw, a0, fr.u1 - 70, vStrip);
        bodem(sw, fr.u0, fr.u1, fr.ud.filter(() => fr.u1 - fr.u0 > 1300));
      }
    }
    if (arm) armkast(sw, L);
  }
  if (!arm) for (const { sw, L } of zijden) {
    paneel(AA(sw).sub({ u: [0, 1, 0], v: [1, 0, 0] }), { naam: 'Kopse bekleding', maat: plank, s: [tc, v1], r: [50, Hz], vlak: L - tc, kant: 1, label: 'kopse plank–paal/hoeklat', extra: { ripSneden: 1 } });
  }
  return { fStart };
}

/** Sterkte, maten, info en bouwstappen. */
function sterkteEnInfo(p, b, k) {
  const { D, Ha, Hr, Hz, La, Lb, P, arm, cA, eindZ, fStart, hTop, hoekOpslag, kubus, sA, tc, teller, v0, v1, vF, vS, vStrip, wP, zijden, zitOpslag } = k;
  const span = Math.min(600, Math.max(...zijden.map(({ L }) => (eindZ(L) - fStart - 45) / Math.max(1, Math.ceil((eindZ(L) - fStart - 45) / 600)))));
  b.buiging({ naam: 'Zitplank (persoon 100 kg op 2 planken)', L: span, t: tc, w: wP, n: 2, P: 1000 });
  b.buiging({ naam: 'Dwarsregel 45×70 (persoon 100 kg)', L: v1 - v0 - 90, t: 70, w: 45, n: 1, P: 1000 });
  if (!zitOpslag) {                                      // langsregels 45×70 tussen de poten (tussenpoten vanaf 1300 mm)
    const Ll = Math.max(...zijden.map(({ L }) => { const l = eindZ(L) - fStart; return l > 1300 ? 600 : l - 140; }));
    b.buiging({ naam: 'Langsregel 45×70 (persoon 100 kg)', L: Ll, t: 70, w: 45, n: 1, P: 1000 });
  }
  if (zitOpslag || hoekOpslag) {
    b.buiging({ naam: 'Dekselplank tussen de klampen (persoon 100 kg)', L: 1000 / 2 - 60, t: tc, w: wP, n: 2, P: 1000 });
    b.buiging({ naam: 'Dekselklamp (persoon 100 kg)', L: v1 - 50 - vStrip - 5, t: 70, w: 45, n: 1, P: 1000 });
  }

  // ---- maten, info, stappen ----
  b.maat('voor', P(false, 0, 0, 0), P(false, La, 0, 0), 'h', 'onder', 0);
  b.maat('voor', P(false, 0, 0, 0), P(false, 0, 0, Hr), 'v', 'links', 0);
  b.maat('voor', P(false, La, 0, 0), P(false, La, 0, Hz), 'v', 'rechts', 0);
  if (arm) b.maat('voor', P(false, La, 0, 0), P(false, La, 0, Ha), 'v', 'rechts', 1);
  b.maat('zij', P(false, 0, 0, 0), P(false, 0, Lb, 0), 'h', 'onder', 0);
  b.maat('boven', P(false, 0, 0, 0), P(false, La, 0, 0), 'h', 'boven', 0);
  b.maat('boven', P(false, 0, 0, 0), P(false, 0, Lb, 0), 'v', 'links', 0);
  b.maat('boven', P(false, La, 0, 0), P(false, La, D, 0), 'v', 'rechts', 0);
  const zd = Math.round(D - vS);
  b.infoRegel('Buitenmaat', `${La} × ${Lb} mm, diepte ${D}, rug ${Hr} mm`);
  b.infoRegel('Zitting', `${Hz} mm hout (+ kussen ± 100 mm), zitdiepte ${zd} mm, rugleuning ${p.rughoek ?? 12}° schuin`);
  if (p.kussens && p.kussens !== 'geen') for (const [sw, ua, ub] of [[false, kubus ? D : vS, eindZ(La)], [true, D, eindZ(Lb)]]) {
    kussenRij(b, { merk: p.kussens, lengte: ub - ua, diepte: D - vF(Hz + 100) - 5, as: P(sw, 1, 0, 0), label: sw ? 'korte kant' : 'lange kant',
      zit: (u, v) => P(sw, ua + u, D - v, Hz), nRug: P(sw, 0, cA, sA),
      rug: (u, s2) => { const z = Hz + s2 * cA; return P(sw, ua + u, vF(z), z); } });
  }
  b.infoRegel('Kussens', `zit lange kant ${Math.round(eindZ(La) - (kubus ? D : vS))} × ${zd}, korte kant ${Math.round(eindZ(Lb) - D)} × ${zd} mm; rugkussens ± ${Math.round((hTop - Hz) / cA)} mm hoog`);
  if (teller.deksels) b.infoRegel('Kussenopslag', `${teller.deksels} deksel(s) met greepgat; bodem van latten met spleten (water loopt weg)`);
  b.melding('info', 'Zet de bank op tegels of rubberen doppen. Alle planken worden van binnenuit door hoekbalkjes, palen en regels geschroefd: aan de buitenkant geen schroefkoppen. Kussens bij regen binnen of in de opslag.');
  if (teller.tussenDeuvels) b.artikel('houtdeuvel', teller.tussenDeuvels, 'deuvels Ø12 hardhout: tussenpoten onder de langsregel (zonder lijm, buiten)');
  b.stap('Zaag palen, regels, hoekbalkjes, schuine rugstijlen (beide uiteinden horizontaal) en planken; rond zichtbare randen af en schuur.');
  b.stap('Maak de zitframes: palen op de hoeken met langs- en kopregels (2 constructieschroeven per eind), dwarsregels om de max. 60 cm' + (zitOpslag || hoekOpslag ? '; bij de opslag een steunregel onder de vaste achterste plank en steunlatten voor de deksels.' : '.'));
  if (kubus) b.stap('Bouw de opslagkubus: vier hoekbalkjes met regels, wanden van binnenuit door de balkjes schroeven, latten als bodem, deksel met twee klampen en scharnieren achter.');
  b.stap('Zet de frames in een L, waterpas, en schroef ze aan elkaar en aan de hoek.');
  b.stap('Rugwand: schroef de achterplanken van binnenuit op de hoeklatten. Maak het rugpaneel plat op de werkbank: rugplanken van achteren op de schuine stijlen. Zet het paneel op het zitframe (van onderaf schroeven) en schuin in de hoeklatten; kopschot erop, afdekplank van onderaf via klosjes.');
  if (arm) b.stap('Armleuningkasten (volle diepte): hoekbalkjes met regels, planken van binnenuit; kast tegen zitframe en rugwand schroeven, afdekplank erop.');
  b.stap('Voorbekleding van binnenuit door de palen schroeven (onderste plank 5 cm vrij van de grond).');
  b.stap('Zitplanken van onderaf door de regels schroeven' + (teller.deksels ? '; deksels: planken op klampen, met twee scharnieren aan de vaste achterste plank.' : '.'));
}
