// Tunnelkas (boogkas) met houten ladderbogen: ronde of gotische bogen uit een buitenlat en een binnenlat, koud over een
// mal gebogen, met klosjes ertussen (lat, klosjes, lat), op een syll 45 × 145 aan beide langszijden; gordingen 45 × 70
// aan de binnenkant van de bogen, windverbandstrips in de eindvakken; kopgevels met een stijlwerk en een deur in beide
// gevels. Bekleding: kasfolie in klemprofielen (standaard) of buigbaar polycarbonaat 10 mm met H-profielen op de bogen.
// Assen: x = lengte (0 … L), y = breedte (0 … B), z = hoogte; de bogen staan in vlakken x = const.
//
// Concept: docs/tunnelkas-concept.md. De constructie (belasting, draagsysteem, boog en klosjesschema) staat in
// constructie.js; hier de parameters en de keuze van de boog, daarna de bouwdelen in de volgorde van maken:
// fundering.js (syll, poeren) → bogen.js (bogen, gordingen, nok) → steun.js (dwarslat of steunrijen) → bekleding.js
// (zijwand) → gevels.js (kopgevels) → bekleding.js (dak, oprolmotor, windverband) → info.js (verankering, maten, info,
// stappen). Elk bouwdeel krijgt de gedeelde maten in `k` en geeft terug wat de volgende nodig hebben.
import { finishParameter, fixMatParameter, speciesParameter, snowParameter, windParameter, normParameter } from '../../blocks/parameters.js';
import { CLADDING, BX, SPACING, MAT, PC_B, chooseArch, sheetLength } from './structure.js';
import { solePlate, foundation } from './foundation.js';
import { arches, purlins, ridge, purlinSurfaces } from './arches.js';
import { collarTie, supportRows } from './support.js';
import { facadeSizes, endWalls } from './facades.js';
import { sideWall, roofCladding, rollMotor, bracing } from './cladding.js';
import { strength, info } from './info.js';

export const polytunnel = {
  id: 'polytunnel', name: 'Polytunnel with bent timber hoops', sv: 'Tunnelväxthus med böjda träbågar', category: 'Garden & patio', outside: true,
  description: 'Semicircular tunnel greenhouse: ladder arches of two laths with blocks between them, which you bend yourself over a jig, on a sill on both long sides, with purlins and wind bracing. End gables with a door at both ends; greenhouse film in clamping profiles or bendable polycarbonate.',
  parameters: [
    // de lengte gaat in hele kanaalplaten van 2100 (+ 10 H-profiel): dan past elke boogafstand (2, 3 of 4 vakken per plaat)
    { id: 'length', label: 'Length', group: 'Dimensions', type: 'number', unit: 'mm', min: sheetLength(2), max: sheetLength(7), step: PC_B + 10, defaultValue: sheetLength(4), hint: `in whole polycarbonate sheets of ${PC_B} wide: the arches are every ${Math.round(SPACING[0])}, ${Math.round(SPACING[1])} or ${Math.round(SPACING[2])} mm (2, 3 or 4 bays per sheet), as the strength requires` },
    { id: 'width', label: 'Width (outside of the sill)', group: 'Dimensions', type: 'number', unit: 'mm', min: 4000, max: 6000, step: 100, defaultValue: 5000, hint: 'semicircle: the height is ± half the width' },
    { id: 'cladding', label: 'Covering', group: 'Covering and doors', type: 'choice', defaultValue: 'film', options: [{ value: 'film', label: 'greenhouse film 200 µm in clamping profiles' }, { value: 'pc', label: 'polycarbonate sheet 10 mm (curved)' }] },
    { id: 'sideWall', label: 'Side walls', group: 'Covering and doors', type: 'choice', defaultValue: 'rollUp', isVisible: (p) => p.cladding === 'film', options: [{ value: 'rollUp', label: 'rolls up to ± 1 m (film on a roller tube with crank)' }, { value: 'fixed', label: 'fixed (film down to the sill)' }], hint: 'ventilation: in summer the side walls open' },
    { id: 'foundation', label: 'Foundation', group: 'Dimensions', type: 'choice', defaultValue: 'footings', options: [{ value: 'footings', label: 'concrete footings under the sill (to below frost depth)' }, { value: 'band', label: 'continuous concrete strip footing all round (sill supported everywhere, threshold at the doors)' }], hint: 'footings: less concrete and digging; strip footing: the sill rests everywhere, the greenhouse is anchored more heavily and the doors get a concrete threshold' },
    { id: 'rollingUp', label: 'Rolling up', group: 'Covering and doors', type: 'choice', defaultValue: 'hand', isVisible: (p) => p.cladding === 'film' && p.sideWall === 'rollUp', options: [{ value: 'hand', label: 'by hand (crank)' }, { value: 'motor', label: 'electric: 24 V motor per side wall with thermostat (230 V connection required)' }], hint: 'the motor rolls the side walls up above ± 25 °C and down again below ± 18 °C; it climbs with it on a climbing arm on a post outside the rear gable' },
    { id: 'doorWidth', label: 'Door leaf width', group: 'Covering and doors', type: 'number', unit: 'mm', min: 700, max: 1000, step: 10, defaultValue: 1000, hint: 'a door in both end gables, as high as fits under the arch (max. 1850), with a hatch above it if there is room' },
    { id: 'winter', label: 'Snow in winter', group: 'Load', type: 'choice', defaultValue: 'sweep', options: [{ value: 'sweep', label: 'sweep snow or take the film off (max. ± 10 cm on the tunnel)' }, { value: 'stand', label: 'snow stays on the roof (full snow load)' }], hint: 'under full snow the arch gets a cross tie or, if that is not enough, two rows of support posts' },
    { id: 'archSpacing', label: 'Arch spacing', group: 'Load', type: 'choice', defaultValue: 'auto', options: [{ value: 'auto', label: 'automatic (as wide as the strength allows)' }, { value: '2', label: `${Math.round(SPACING[0])} mm (2 bays per polycarbonate sheet)` }, { value: '3', label: `${Math.round(SPACING[1])} mm (3 bays per polycarbonate sheet)` }, { value: '4', label: `${Math.round(SPACING[2])} mm (4 bays per polycarbonate sheet)` }], hint: 'closer = more arches and a lower utilisation' },
    { id: 'strength', label: 'Minimum arch strength', group: 'Load', type: 'number', unit: '%', min: 70, max: 200, step: 5, defaultValue: 100, hint: 'how much the arch must at least be able to carry, in % of what the chosen design basis requires (with the safety factors): 100 % = just enough, 125 % = 25 % reserve; below 100 % lighter than the standard, at your own risk (70 % ≈ without safety factor on the load)' },
    { id: 'laths', label: 'Arch laths', group: 'Load', type: 'choice', defaultValue: 'glued', options: [{ value: 'glued', label: 'two glued layers where needed (fewer arches)' }, { value: 'single', label: 'one layer (less wood and no gluing, more arches)' }], hint: 'one layer often only works with blocks in every segment and the arches closer together' },
    { id: 'tieRod', label: 'Cross tie in the arches', group: 'Load', type: 'choice', defaultValue: 'no', options: [{ value: 'ja', label: 'cross tie at ± 2 m (stiffer arch: with a lot of snow or a wide greenhouse fewer arches or footings; plant strings on it)' }, { value: 'no', label: 'free space up to the ridge' }], hint: 'a tie in every intermediate arch keeps the feet together: the arch pushes outwards less; with a large tensile force double (on both sides of the arch) with carriage bolts' },
    normParameter(['b15', 'b5'], 'EN 13031-1 is the standard for (production) greenhouses: shorter design life, so less snow and wind and lighter arches'),
    snowParameter(),
    windParameter({ sheltered: true, defaultValue: 'sheltered' }),
    speciesParameter(MAT, 'douglas'),
    fixMatParameter('stainless_a2'),
    finishParameter('none'),
  ],
  groups: (p) => MAT[p.material].groups,
  build(p, b) {
    p = { ...p, shape: p.shape ?? 'round' };
    const L = p.length, B = p.width, ym = B / 2, jaw = CLADDING[p.cladding];
    const { choice, messages } = chooseArch(p, b.cat);
    for (const [kind, text] of messages) if (kind === 'adjusted') b.adjusted(text); else b.message(kind, text, kind === 'error' ? 'strength.failure' : undefined);
    const { R, t, layers, strips, hk, h, spacing: spacingMax, sheet, check, tension, support, rows, sR, V } = choice;
    const tl = t / layers, latText = layers > 1 ? `${layers} × ${tl} × 45 glued` : `${t} × 45`;
    p = choice.p;                                          // met de gekozen dwarslat/steunrij
    const role = p.sideWall === 'rollUp' && p.cladding === 'film';
    const got = V.gothic;
    const yL = ym - (R - h), yR = ym + (R - h);           // binnenkant van de boogvoeten
    const nB = Math.max(2, Math.ceil((L - BX) / spacingMax - 1e-9)), spacing = (L - BX) / nB;
    const xs = Array.from({ length: nB + 1 }, (_, i) => i * spacing), cs = xs.map((x) => x + BX / 2);
    const cleatWood = hk === t ? `pieces of lath ${t} × 45` : `45 × ${hk}`;   // (alleen bij één laag een stukje lat)
    const cleatL = check.cleatL;


    // bouwdelen in de volgorde van maken; elk krijgt de gedeelde maten in k en geeft terug wat de volgende nodig hebben
    const k = { B, L, R, V, jaw, cs, got, h, hk, spacing, cleatWood, cleatL, layers, latText, nB, sheet, rows, role, sR, support, strips, t, tl, check, tension, xs, yL, yR, ym };
    Object.assign(k, solePlate(b, p, k));
    Object.assign(k, foundation(b, p, k));
    Object.assign(k, arches(b, p, k));
    Object.assign(k, purlins(b, p, k));
    Object.assign(k, ridge(b, p, k));
    Object.assign(k, collarTie(b, p, k));
    Object.assign(k, supportRows(b, p, k));
    Object.assign(k, purlinSurfaces(b, p, k));
    Object.assign(k, sideWall(b, p, k));
    Object.assign(k, facadeSizes(b, p, k));
    endWalls(b, p, k);
    Object.assign(k, roofCladding(b, p, k));
    Object.assign(k, rollMotor(b, p, k));
    Object.assign(k, bracing(b, p, k));
    Object.assign(k, strength(b, p, k));
    Object.assign(k, info(b, p, k));
  },
};

/**
 * Gotische tunnelkas: dezelfde kas met spitse bogen (twee boogdelen die elkaar in de nok raken, nokklampen en een staande
 * nokgording). Sneeuw glijdt van de steile flanken; gerekend als zadeldak met de helling ter plekke.
 */
export const gothicPolytunnel = {
  ...polytunnel,
  id: 'polytunnel-gothic', name: 'Gothic polytunnel with pointed timber arches', sv: 'Gotiskt tunnelväxthus med spetsiga träbågar',
  description: 'Tunnel greenhouse with pointed (gothic) arches: two ladder arches per frame that meet at the ridge, with ridge cleats and a ridge purlin. Higher in the middle and the snow slides off sooner – the shape for snowy regions. End gables with a door at both ends; greenhouse film in clamping profiles or bendable polycarbonate.',
  // standaard: sneeuw blijft liggen (daar is de vorm voor), met een dubbele dwarslat: 9 i.p.v. 13 bogen en minder poeren
  parameters: polytunnel.parameters.map((q) => ({
    width: { ...q, hint: 'pointed arch: the ridge is ± 0.6 × the width high' },
    tieRod: { ...q, defaultValue: 'ja' },
    winter: { ...q, defaultValue: 'stand', hint: 'the snow slides off the steep flanks: calculated as a gable roof with the local pitch' },
  })[q.id] ?? q),
  build: (p, b) => polytunnel.build({ ...p, shape: 'gothic' }, b),
};

/** De ontwerpen in dit bestand (voor het register in index.js). */
export const designs = [polytunnel, gothicPolytunnel];
