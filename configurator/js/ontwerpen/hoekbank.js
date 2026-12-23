// Hoek-loungebank buiten (loungehörna) in steigerhout-stijl.
// - Twee zitdelen in L-vorm op zitframes: palen 70×70 (ook de pootjes) náást doorlopende langsregels met slotbouten,
//   kop- en dwarsregels 45×70 ertussen; de frames onderling en aan de armkasten met bouten door de palen.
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

/** Langere langsregels 45 × 70 krijgen een tussenpaal (mm). */
const TUSSENPAAL = 1170;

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
    const teller = { deksels: 0 };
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

/**
 * Maakt frame(): het zitframe van één kant. Palen 70 × 70 staan náást de regels en zitten er met slotbouten M10 aan
 * (rugleuning-les: geen lange schroef in de kopse kant). De achterste langsregel loopt over de volle lengte aan de
 * buitenkant (de schuine rugstijlen staan erop), de achterpalen erbinnen; de voorpalen staan in het vlak van de
 * voorbekleding, de voorste langsregel erachter. Kopregels binnen de eindpalen (kopBuiten: buiten, met de palen 45 naar
 * binnen – het begin van het hoekframe, waar de korte kant tegenaan komt). Kop- en dwarsregels sluiten met twee
 * schroeven 5 × 100 door de langsregel aan (T-verbinding, geen schroef door een paal).
 */
function maakZitframe(p, b, k) {
  const { AA, P, P70, R, REG, REG70, blok, v0, v1, zr1 } = k;
  const zL = zr1 - 42.5;                                  // hoogte van de bouten langsregel–paal
  const zs70 = [zr1 - 52, zr1 - 18];
  const vA = [v0 + 45, v0 + 115], vV = [v1 - 70, v1];     // achterpaal binnen de achterste langsregel, voorpaal in het vlak van de voorkant
  const T = { door: 45, ontvang: 300, inslag: 55, type: 'konstruktionsskruv5' };
  const frame = (sw, naam, u0, u1, { dwars = /** @type {'auto' | number[]} */ ('auto'), vSteun = null, kopBuiten = false } = {}) => {
    const A = AA(sw);
    // onder deksels ligt de voorkant 70 lager (de klamphoogte): de dekselklampen lopen over de voorste langsregel en de
    // voorregel door tot vóór, zodat ook de voorste dekselplank op een klamp geschroefd is; die langsregel is 45 × 95,
    // of 45 × 70 als hij anders op de bodemlatten komt (lage zitting)
    const dk = vSteun !== null, dz = dk ? 70 : 0, hL = dk && zr1 - dz - 95 >= 85 + (k.tl ?? 45) ? 95 : 70;
    b.begin(naam, `palen 70×70 náást de regels met slotbouten M10; langsregels 45×70${hL === 95 ? '/95' : ''}, kop- en dwarsregels 45×70; zitplanken van onderaf geschroefd`);
    const pS = kopBuiten ? [u0 + 45, u0 + 115] : [u0, u0 + 70], kS = kopBuiten ? [u0, u0 + 45] : [u0 + 70, u0 + 115];
    const pE = [u1 - 70, u1], kE = [u1 - 115, u1 - 70];
    // kopBuiten: een dwarsregel direct binnen de palen, zodat de zitplanken daar niet vrij uitsteken
    const kc0 = kopBuiten ? pS[1] + 22.5 : (kS[0] + kS[1]) / 2, kc1 = (kE[0] + kE[1]) / 2;
    const tussenU = dwars === 'auto' ? (() => { const n = Math.max(0, Math.ceil((kc1 - kc0) / 600) - 1); return Array.from({ length: n }, (_, i) => kc0 + ((i + 1) * (kc1 - kc0)) / (n + 1)); })() : dwars;
    const ucs = dwars === 'auto' && kopBuiten ? [kc0, ...tussenU] : tussenU;
    // tussenpalen (> 1170: verder haalt een C14-regel 45 × 70 de 100 kg niet): onder deksels midden onder de naad, anders naast de dwarsregel
    const tussen = u1 - u0 > TUSSENPAAL ? tussenU.map((uc) => (vSteun !== null ? [uc - 35, uc + 35] : [uc + 22.5, uc + 92.5])) : [];
    const palen = [pS, ...tussen, pE].sort((x, y) => x[0] - y[0]);
    for (const [a, c] of palen) for (const [va, vc] of [vA, vV]) blok(sw, 'Poot', P70, [a, va, 0], [c, vc, zr1]);
    // langsregels over de volle lengte, met een slotbout door elke paal (achter: kop aan de achterkant; voor: kop binnen,
    // moer verzonken in de paal achter de voorbekleding)
    blok(sw, 'Langsregel', REG70, [u0, v0, zr1 - 70], [u1, v0 + 45, zr1]);
    blok(sw, 'Langsregel', hL === 95 ? REG : REG70, [u0, v1 - 115, zr1 - dz - hL], [u1, v1 - 70, zr1 - dz]);
    for (const [a, c] of palen) {
      const u = a === u0 ? a + 45 : c === u1 ? c - 45 : (a + c) / 2;   // ≥ 4·d van de kopse kant van de regel
      b.bout({ pos: P(sw, u, v0, zL), dir: R(sw, 0, 1, 0), klem: 115, d: 10, label: 'langsregel–paal' });
      b.bout({ pos: P(sw, u, v1 - 115, zL - dz), dir: R(sw, 0, 1, 0), klem: 115, d: 10, label: 'langsregel–paal (moer verzonken)' });
    }
    // voorregel 45 × 70 plat tussen de voorpalen, tegen de voorste langsregel: draagt de voorste zitplank en de bovenkant
    // van de voorbekleding; van achteren door de langsregel geschroefd (overlap, geen kopse kant)
    for (let i = 0; i + 1 < palen.length; i++) {
      const a = palen[i][1], c = palen[i + 1][0]; if (c - a < 30) continue;
      blok(sw, 'Voorregel', REG70, [a, v1 - 70, zr1 - dz - 45], [c, v1, zr1 - dz], { opmerking: 'plat, tussen de voorpalen' });
      const n = Math.max(2, Math.ceil((c - a) / 300) + 1);
      for (let j = 0; j < n; j++) b.schroef({ pos: P(sw, a + 30 + (j * (c - a - 60)) / (n - 1), v1 - 115, zr1 - dz - 22.5), dir: R(sw, 0, 1, 0), door: 45, ontvang: 70, inslag: 45, type: 'konstruktionsskruv5', label: 'langsregel–voorregel (van achteren)' });
    }
    // kopregels: achter met twee schroeven door de achterste langsregel (T-verbinding), voor ook (onder deksels ligt hij
    // op de verlaagde voorkant en loopt hij door tot de voorbekleding); twee korte schroeven in elke paal ernaast
    for (const [[a, c], [pa]] of [[kS, pS], [kE, pE]]) {
      regel(A, { naam: 'Kopregel', maat: REG70, van: [a, v0 + 45, zr1 - 70], tot: [c, dk ? v1 : v1 - 115, zr1], langs: 'v', eindes: dk ? [[v0, 1]] : [[v1 - 70, -1], [v0, 1]], zs: zs70, ...T, label: 'langsregel–kopregel' });
      const [u, du] = pa > a ? [a, 1] : [c, -1];
      for (const v of dk ? [v0 + 60, v0 + 100, v1 - 55, v1 - 15] : [v0 + 60, v0 + 100]) b.schroef({ pos: P(sw, u, v, zr1 - 18), dir: R(sw, du, 0, 0), door: 45, ontvang: 70, inslag: 35, type: 'konstruktionsskruv5', label: 'kopregel–paal' });
    }
    // steunregel onder de vaste achterste zitplank, tussen de kopregels
    if (vSteun !== null) regel(A, { naam: 'Steunregel', maat: REG, van: [kS[1], vSteun, zr1 - 95], tot: [kE[0], vSteun + 45, zr1], eindes: [[kS[0], 1], [kE[1], -1]], zs: zs70, ...T, label: 'kopregel–steunregel' });
    const dv0 = vSteun !== null ? vSteun + 45 : v0 + 45;
    // onder deksels geen dwarsregels: elk deksel ligt met zijn klampen op de steunlat en de verlaagde voorkant
    if (!dk) for (const uc of ucs) regel(A, { naam: 'Dwarsregel', maat: REG70, van: [uc - 22.5, dv0, zr1 - 70], tot: [uc + 22.5, v1 - 115, zr1], langs: 'v', eindes: [[v1 - 70, -1], [vSteun !== null ? vSteun : v0, 1]], zs: zs70, ...T, label: 'regel–dwarsregel' });
    if (vSteun !== null) {
      // doorlopend hoekbalkje achter de (hoge) steunregel, bovenkant gelijk: de vaste achterste zitplank wordt daar
      // van onderaf door geschroefd – geen lange schroef door de steunregel (na de dwarsregels monteren)
      hoekbalkje(A, { naam: 'Hoekbalkje steunregel', u0: kS[1], u1: kE[0], v: vSteun, kant: -1, z: zr1, ontvang: 45, label: 'hoekbalkje–steunregel (+ lijm)' });
    }
    b.eind();
    return { sw, u0, u1, ud: ucs, palen, kS, kE, vSteun };
  };
  return { frame };
}

/** Maakt bodem() voor een opslagvak en vanOnder() voor schroeven van onderaf in een plank. */
function maakBodem(p, b, k) {
  const { AA, HL, blok, ext, ok, schroef, v0, v1 } = k;
  const lat = ['28x70', '22x95', '45x70'].find(ok) ?? '45x70', { t: tl, w: wl } = parseMaat(lat);
  // bodem: twee doorlopende bodemregels náást de palen (achter tegen de achterpalen, voor achter de voorpalen), elk met
  // twee schroeven per paal; latten per vak tussen de palen
  const bodem = (sw, { u0, u1, palen }) => {
    for (const vv of [v0, v1 - 115]) {
      blok(sw, 'Bodemregel', HL, [u0, vv, 40], [u1, vv + 45, 85]);
      for (const [a, c] of palen) for (const du of [-15, 15]) schroef(sw, [(a + c) / 2 + du, vv, 62.5], [0, 1, 0], { door: 45, ontvang: 70, inslag: 35, type: 'konstruktionsskruv5', label: 'bodemregel–paal' });
    }
    const pl = [...palen].sort((x, y) => x[0] - y[0]);
    for (let i = 0; i + 1 < pl.length; i++) {
      const a0 = pl[i][1], a1 = pl[i + 1][0];
      if (a1 - a0 < 80) continue;
      lattenbodem(AA(sw), { maat: lat, u: [a0, a1], v: [v0, v1 - 70], z: 85, regels: [v0 + 22.5, v1 - 92.5], label: 'bodemlat–bodemregel' });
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
      deksel(AA(sw), { maat: plank, s: [a, c], planken: vPl.slice(1), vlak: zr1, klampen: kl, kv: [vB + 5, v1 - 5] });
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
    for (const [vv, dv] of [[vB, -1]]) {                 // voor liggen de klampen op de verlaagde langsregel en voorregel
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
      const ins = Math.min(45, 100 - (zb - zl));            // schroef hooguit 100 mm
      if (rs && ins >= 25) for (const dv of [-10, 10]) schroef(sw, [u + 22.5, v0 + 22.5 + dv, zl], [0, 0, 1], { door: zb - zl, ontvang: 100, inslag: ins, type: schroefType(zb - zl + ins), label: 'zitframe–rugstijl (van onderaf)' });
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
  const { AA, D, HL, Ha, P, R, blok, ext, kapA, plank, schroef, staand, steun, tc, v0, wA, wP, zr1 } = k;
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
    // slotbout M10 door de eindpaal van het zitframe, de binnenplank en het hoekbalkje (voor) of de armregel (achter);
    // moer aan de binnenkant van de kast (vóór de afdekplank erop gaat)
    for (const [v, z] of [[opPlank(D - tc - 22.5), Math.min(200, zr1 - 85)], [opPlank(v0 + 80), 142.5]]) if (steun(P(sw, ui + 22.5, v, z), []) && steun(P(sw, u0 - 35, v, z), [])) b.bout({ pos: P(sw, u0 - 70, v, z), dir: R(sw, 1, 0, 0), klem: 70 + tc + 45, d: 10, label: 'zitframe–armkast' });
  };
  return { armkast };
}

/** Opbouw van de hoek: hoekframe of opslagkubus. */
function hoekOpbouw(p, b, k) {
  const { AA, D, HL, Hr, La, Lb, P, R, REG70, blok, bodem, frame, schroef, hoekOpslag, kubus, lat, liggend, ovC, plank, steunlatten, tc, tl, v0, v1, vSteun, vStrip, wP, zitOpslag, zr1 } = k;
  const zijden = [{ sw: false, L: La }, { sw: true, L: Lb }];
  let C = null;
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
    // kopregel aan het begin buiten de palen: daar staan de schuine rugstijlen van de korte kant op, en de achterpalen
    // van de korte kant vallen precies tegen de palen van het hoekframe
    C = frame(false, hoekOpslag ? 'Hoekframe (opslag)' : 'Hoekframe', v0, v1, { dwars: hoekOpslag ? [] : 'auto', vSteun: hoekOpslag ? vSteun : null, kopBuiten: true });
    if (hoekOpslag) {
      // steunregel aan de B-kant (onder de vaste plank van B in de hoek)
      // ligt vóór op de verlaagde langsregel en voorregel, van onderaf door de voorregel geschroefd
      regel(AA(false), { naam: 'Steunregel', maat: REG70, van: [vSteun, vStrip, zr1 - 70], tot: [vStrip, v1, zr1], langs: 'v', eindes: [[vSteun, 1]], door: 45, inslag: 55, type: 'konstruktionsskruv5', zs: [zr1 - 52, zr1 - 18], label: 'regel–steunregel' });
      for (const du of [-12, 12]) schroef(false, [(vSteun + vStrip) / 2 + du, v1 - 35, zr1 - 115], [0, 0, 1], { door: 45, ontvang: 70, inslag: 45, type: 'konstruktionsskruv5', label: 'voorregel–steunregel (van onderaf)' });
      steunlatten(false, vStrip, C.kE[0], vStrip);
      bodem(false, C);
      if (!zitOpslag) {                                  // tussenwanden naar de zitframes
        liggend(false, 'Tussenwand opslag', v0, v1, v1, 1, 50, zr1, 'tussenwand–hoekframe');
        liggend(true, 'Tussenwand opslag', v0, v1, v1, 1, 50, zr1, 'tussenwand–hoekframe');
      }
    }
  }
  return { zijden, hoekframe: C };
}

/** Per kant: zitframe, rugwand, voorkant, zitting en armleuning. */
function zijdenOpbouw(p, b, k) {
  const { AA, D, Hz, P, R, arm, armkast, bodem, deksels, eindZ, ext, frame, hoekOpslag, hoekframe, kubus, liggend, ovC, plank, rugwand, sA, schroef, steun, steunlatten, tA, tc, v0, v1, vF, vPl, vS, vSteun, vStrip, vTop, vasteZit, wA, zijden, zitOpslag, zr1 } = k;
  const fStart = kubus || (hoekOpslag && !zitOpslag) ? D : D - tc;
  // eerste paal [a, c] (u) × [va, vc] (v) aan wat er vóór zit (u < a): zoek de onderdelen op de lijn; eindigt die in een
  // regel of paal, dan een slotbout M10 door alles (kop in de paal, moer verzonken); zit er alleen een wand voor, dan van
  // de andere kant (binnen de opslag) twee schroeven door de wand in de paal
  const koppel = (sw, [a, c], va, vc) => {
    for (let v = (va + vc) / 2, n = 0; n < 9; n++, v = (va + vc) / 2 + (n % 2 ? 1 : -1) * Math.ceil(n / 2) * 5) {
      const z0 = 150, stapel = [];
      let t = 0;
      while (t < 160) {
        const d = steun(P(sw, a - t - 5, v, z0), []); if (!d) break;
        const [lo] = ext(sw, d, 'u'); if (a - lo <= t) break;
        stapel.push({ d, dikte: a - lo - t }); t = a - lo;
      }
      if (!stapel.length) continue;
      // boutgat in elk onderdeel ≥ 20 mm van een zijkant en ≥ 40 mm van een kopse kant (een lang deel langs v)
      let o0 = va + 20, o1 = vc - 20;
      for (const { d } of stapel) { const [la, lc] = ext(sw, d, 'v'), m = lc - la > 100 ? 40 : 20; o0 = Math.max(o0, la + m); o1 = Math.min(o1, lc - m); }
      if (stapel[stapel.length - 1].dikte >= 40 && o1 >= o0 && t <= 140) {
        const vb = (o0 + o1) / 2, zs = zr1 - 140 >= 210 ? [z0, zr1 - 140] : [z0];
        for (const z of zs) if (steun(P(sw, a - t + 10, vb, z), [])) b.bout({ pos: P(sw, c, vb, z), dir: R(sw, -1, 0, 0), klem: c - a + t, d: 10, label: 'zitframe–hoek (moer verzonken)' });
        return;
      }
      if (stapel.length === 1 && t <= 45) {
        for (const z of [z0, zr1 - 100]) schroef(sw, [a - t, v, z], [1, 0, 0], { door: t, ontvang: c - a, inslag: 45, type: schroefType(t + 45, true), label: 'wand–zitframe (van binnenuit)' });
        return;
      }
    }
  };
  for (const { sw, L } of zijden) {
    const u1 = eindZ(L);
    let ucs = /** @type {'auto' | number[]} */ ('auto'), lids = null;
    if (zitOpslag) {
      const a = D, n = Math.max(1, Math.ceil((u1 - a) / 1000)), w = (u1 - a - (n - 1) * 5) / n;
      ucs = Array.from({ length: n - 1 }, (_, i) => a + (i + 1) * (w + 5) - 2.5);
      lids = [a, u1];
    }
    const fr = frame(sw, `Zitframe ${sw ? 'B' : 'A'}`, fStart, u1, { dwars: ucs, vSteun: zitOpslag ? vSteun : null });
    // zitframe aan de hoek (hoekframe, tussenwand of kubus): door de eerste palen
    for (const [va, vc] of [[v0 + 45, v0 + 115], [v1 - 70, v1]]) koppel(sw, fr.palen[0], va, vc);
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
        if (dl.hoekvak) { deksels(false, dl.a, dl.c, vStrip, vStrip + 5, hoekframe.kE[0] - 5); continue; }
        deksels(sw, dl.a, dl.c, vStrip, fr.kS[1] + 5, fr.kE[0] - 5, fr.ud.length + 1);
        steunlatten(sw, fr.kS[1], fr.kE[0], vStrip);
        bodem(sw, fr);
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
  const span = Math.min(600, Math.max(...zijden.map(({ L }) => (eindZ(L) - fStart - 185) / Math.max(1, Math.ceil((eindZ(L) - fStart - 185) / 600)))));
  b.buiging({ naam: 'Zitplank (persoon 100 kg op 2 planken)', L: span, t: tc, w: wP, n: 2, P: 1000 });
  b.buiging({ naam: 'Dwarsregel 45×70 (persoon 100 kg)', L: v1 - v0 - 160, t: 70, w: 45, n: 1, P: 1000 });   // tussen de langsregels
  if (!zitOpslag) {                                      // langsregels 45×70 tussen de poten (tussenpoten vanaf TUSSENPAAL)
    const Ll = Math.max(...zijden.map(({ L }) => { const l = eindZ(L) - fStart; return l > TUSSENPAAL ? 600 : l - 140; }));
    b.buiging({ naam: 'Langsregel 45×70 (persoon 100 kg)', L: Ll, t: 70, w: 45, n: 1, P: 1000 });
  }
  if (zitOpslag || hoekOpslag) {
    b.buiging({ naam: 'Dekselplank tussen de klampen (persoon 100 kg)', L: 1000 / 2 - 60, t: tc, w: wP, n: 2, P: 1000 });
    b.buiging({ naam: 'Dekselklamp (persoon 100 kg)', L: v1 - 115 - vStrip, t: 70, w: 45, n: 1, P: 1000 });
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
  b.stap('Zaag palen, regels, hoekbalkjes, schuine rugstijlen (beide uiteinden horizontaal) en planken; rond zichtbare randen af en schuur.');
  b.stap('Maak de zitframes: langsregels over de volle lengte, de palen ernaast met een slotbout M10 (aan de voorkant en de kopse kant de moer verzonken: Ø 30 voorboren), kopregels binnen de eindpalen (slotbout door de achterpaal), dwarsregels om de max. 60 cm met twee schroeven 5 × 100 door de langsregel' + (zitOpslag || hoekOpslag ? '; bij de opslag een steunregel onder de vaste achterste plank en steunlatten voor de deksels.' : '.'));
  if (kubus) b.stap('Bouw de opslagkubus: vier hoekbalkjes met regels, wanden van binnenuit door de balkjes schroeven, latten als bodem, deksel met twee klampen en scharnieren achter.');
  b.stap('Zet de frames in een L, waterpas, en bout ze door de palen aan elkaar en aan de hoek.');
  b.stap('Rugwand: schroef de achterplanken van binnenuit op de hoeklatten. Maak het rugpaneel plat op de werkbank: rugplanken van achteren op de schuine stijlen. Zet het paneel op het zitframe (van onderaf schroeven) en schuin in de hoeklatten; kopschot erop, afdekplank van onderaf via klosjes.');
  if (arm) b.stap('Armleuningkasten (volle diepte): hoekbalkjes met regels, planken van binnenuit; kast met slotbouten door de eindpaal aan het zitframe (moer binnen in de kast), afdekplank erop.');
  b.stap('Voorbekleding van binnenuit door de palen schroeven (onderste plank 5 cm vrij van de grond).');
  b.stap('Zitplanken van onderaf door de regels schroeven' + (teller.deksels ? '; deksels: planken op klampen, met twee scharnieren aan de vaste achterste plank.' : '.'));
}
