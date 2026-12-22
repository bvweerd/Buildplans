// Wijnrek: twee ladderframes (staanders + regels voor en achter). Per rij liggen
// liggers in de diepte op de regels; elke fles ligt tussen twee liggers (geen
// inkepingen nodig) en de liggers houden de flessen ook uit elkaar. Bovenblad van planken.
import { parseMaat } from '../kern/catalogus.js';
import { afwerkingParameter } from '../bouwstenen/parameters.js';

const FLES = { d: 82, lengte: 300, kg: 1.5 };

export default {
  id: 'wijnrek',
  categorie: 'Keuken & eetkamer',
  naam: 'Wijnrek',
  sv: 'Vinställ',
  buiten: false,
  beschrijving: 'Staand wijnrek voor liggende flessen (kurk blijft nat). Per rij liggers in de diepte op een voor- en achterregel; de fles ligt tussen twee liggers. Met bovenblad van planken.',
  parameters: [
    { id: 'kolommen', label: 'Flessen per rij', groep: 'Afmetingen', type: 'getal', min: 2, max: 12, stap: 1, standaard: 6 },
    { id: 'rijen', label: 'Aantal rijen', groep: 'Afmetingen', type: 'getal', min: 2, max: 12, stap: 1, standaard: 5 },
    { id: 'diepte', label: 'Diepte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 200, max: 320, stap: 10, standaard: 250, hint: 'fles ± 300 mm: de hals steekt iets voor' },
    { id: 'staander', label: 'Staanders', groep: 'Materiaal', type: 'keuze', standaard: '45x45', opties: [{ waarde: '45x45', label: '45 × 45 mm (vuren)' }, { waarde: '34x70', label: '34 × 70 mm (vuren)' }] },
    { id: 'lat', label: 'Latten', groep: 'Materiaal', type: 'keuze', standaard: '21x43', opties: [{ waarde: '21x43', label: '21 × 43 mm geschaafd grenen' }, { waarde: '21x69', label: '21 × 69 mm geschaafd grenen' }] },
    afwerkingParameter('mobelolja'),
  ],
  groepen: () => ['planhyvlat', 'konstruktionsvirke'],
  bevMat: () => 'forzinkad',

  bouw(p, b) {
    const { t: pw, w: pt } = parseMaat(p.staander);   // smalle kant naar voren: pt langs X (breed), pw langs Y
    const { t: lt, w: lw } = parseMaat(p.lat);          // regel op zijn kant: lt dik (Y), lw hoog (Z)
    const lig = { maat: '21x43', t: 21, w: 43 };        // ligger plat (21 hoog, 43 breed)
    const k = p.kolommen, R = p.rijen, D = p.diepte;
    const spleet = 55;                                  // ruimte tussen twee liggers: fles zakt erin
    const vak = spleet + lig.w;                         // hart-op-hart liggers = afstand tussen flessen
    const Wi = k * vak + lig.w;                         // k + 1 liggers
    const X = Wi / 2 + pt;
    const zak = Math.sqrt((FLES.d / 2) ** 2 - (spleet / 2) ** 2);   // hart fles boven de liggers
    const pitchZ = Math.ceil(lw + lig.t + zak + FLES.d / 2 + 15);
    const z0 = 60;
    if (D - 2 * pw - 2 * lt < 100) { b.melding('fout', `Diepte ${D} mm te klein voor deze staanders en regels.`); b.afbreken(); return; }
    const Hp = z0 + (R - 1) * pitchZ + lw + lig.t + zak + FLES.d / 2 + 25;   // ruimte voor de bovenste fles
    const Htot = Math.round(Hp);

    // ---- voor- en achterframe: 2 staanders + per rij een regel (lijm + schroef); daarna de liggers erop ----
    const yV = -D / 2 + pw, yA = D / 2 - pw;            // binnenkant staanders
    const xs = Array.from({ length: k + 1 }, (_, i) => -Wi / 2 + lig.w / 2 + i * vak);
    for (const sy of [-1, 1]) {
      b.begin(sy < 0 ? 'Voorframe' : 'Achterframe', `2 staanders + ${R} regels aan de binnenkant (lijm + schroef)`);
      for (const sx of [1, -1]) {
        const x0 = sx > 0 ? X - pt : -X, y0 = sy > 0 ? D / 2 - pw : -D / 2;
        b.blok({ naam: 'Staander', doorsnede: p.staander, min: [x0, y0, 0], max: [x0 + pt, y0 + pw, Htot] });
      }
      for (let r = 0; r < R; r++) {
        const zr = z0 + r * pitchZ;
        if (sy < 0) b.blok({ naam: 'Regel voor', doorsnede: p.lat, min: [-X, yV, zr], max: [X, yV + lt, zr + lw] });
        else b.blok({ naam: 'Regel achter', doorsnede: p.lat, min: [-X, yA - lt, zr], max: [X, yA, zr + lw] });
        for (const sx of [1, -1]) b.schroef({ pos: [sx * (X - pt / 2), sy < 0 ? yV + lt : yA - lt, zr + lw / 2], dir: [0, sy, 0], door: lt, ontvang: pw, type: 'traskruv', label: 'regel–staander (+ lijm)' });
        b.lijmen(2);
      }
      b.eind();
    }
    // ---- zijlatten (stijfheid in de diepte); bovenste gelijk met de bovenkant ----
    const zZij = [20, Htot - lw];
    if (Htot > 900) zZij.splice(1, 0, Math.round(Htot / 2 - lw / 2));
    for (const sx of [1, -1]) for (const z of zZij) {
      const x0 = sx > 0 ? X : -X - lt;
      b.blok({ naam: 'Zijlat', doorsnede: p.lat, min: [x0, -D / 2, z], max: [x0 + lt, D / 2, z + lw] });
      for (const sy of [1, -1]) b.schroef({ pos: [sx * (X + lt), sy * (D / 2 - pw / 2), z + lw / 2], dir: [-sx, 0, 0], door: lt, ontvang: pt, type: 'traskruv', label: 'zijlat–staander (+ lijm)' });
      b.lijmen(2);
    }
    // ---- liggers op de regels (na de zijlatten: het rek staat dan al haaks) ----
    for (let r = 0; r < R; r++) {
      const zr = z0 + r * pitchZ;
      for (const x of xs) {
        b.blok({ naam: 'Ligger', doorsnede: lig.maat, min: [x - lig.w / 2, yV, zr + lw], max: [x + lig.w / 2, yA, zr + lw + lig.t], opmerking: 'voorkant afronden' });
        for (const y of [yV + lt / 2, yA - lt / 2]) b.schroef({ pos: [x, y, zr + lw + lig.t], dir: [0, 0, -1], door: lig.t, ontvang: lw, inslag: 20, type: 'traskruv', label: 'ligger–regel (voorboren)' });
      }
    }
    // ---- bovenblad van planken (dwars, 10 mm overstek rondom) ----
    const Lt = 2 * (X + lt) + 20, Dt = D + 20, nb = Math.ceil((Dt + 3) / (95 + 3)), bw = Math.floor((Dt - (nb - 1) * 3) / nb);
    for (let i = 0; i < nb; i++) {
      const y0 = -Dt / 2 + i * (bw + 3);
      b.blok({ naam: 'Bovenplank', zicht: 'boven', doorsnede: '21x95', rip: bw < 94.5 ? bw : undefined, min: [-Lt / 2, y0, Htot], max: [Lt / 2, y0 + bw, Htot + 21] });
      for (const sx of [1, -1]) b.schroef({ vanAchter: true, pos: [sx * (X + lt / 2), y0 + bw / 2, Htot + 21], dir: [0, 0, -1], door: 21, ontvang: lw, inslag: 25, type: 'traskruv', label: 'bovenplank–zijlat' });
    }

    // ---- sterkte en stabiliteit ----
    b.buiging({ naam: 'Regel met volle rij flessen', L: Wi + pt, t: lw, w: lt, n: 1, P: k * FLES.kg * 10 * 0.5 * 1.5, duration: 'long' });
    b.buiging({ naam: 'Ligger (2 flessen)', L: D - 2 * pw - lt, t: lig.t, w: lig.w, n: 1, P: 2 * FLES.kg * 10 * 1.5, duration: 'long' });
    const breedte = 2 * X + 2 * lt;
    if (Htot > 3 * D) {
      b.melding('let op', `Hoog en ondiep (${Htot} mm hoog, ${D} mm diep): zet het rek met 2 hoekijzers vast aan de muur.`);
      b.muuranker({ kant: 1, toelichting: 'rek aan de muur zetten' });
    }

    b.maat('voor', [-Lt / 2, 0, Htot + 21], [Lt / 2, 0, Htot + 21], 'h', 'boven', 0);
    b.maat('voor', [-X, 0, 0], [-X, 0, Htot + 21], 'v', 'links', 0);
    b.maat('voor', [-X, 0, z0], [-X, 0, z0 + pitchZ], 'v', 'links', 1);
    b.maat('voor', [xs[0], 0, z0], [xs[1], 0, z0], 'h', 'onder', 0);
    b.maat('zij', [0, -Dt / 2, Htot + 21], [0, Dt / 2, Htot + 21], 'h', 'boven', 0);

    b.infoRegel('Buitenmaat (B × D × H)', `${Math.round(Lt)} × ${Dt} × ${Htot + 21} mm`);
    b.infoRegel('Flessen', `${k * R} (${R} rijen × ${k}), liggers hart-op-hart ${vak} mm`);
    b.infoRegel('Gewicht vol', `± ${Math.round(k * R * FLES.kg)} kg wijn`);
    void breedte;

    b.stap('Zaag staanders, regels, liggers, zijlatten en bovenplanken op lengte (zaaglijst). Rond de voorkant van de liggers af en schuur alles vóór montage.');
    b.stap(`Leg de twee voorste staanders plat neer en schroef de voorregels erop (lijm + 1 schroef per kruising, voorboren Ø2,5). Afstandsklosje van ${pitchZ - lw} mm tussen de regels. Doe hetzelfde met het achterframe.`);
    b.stap('Verbind voor- en achterframe met de zijlatten aan de buitenkant. Controleer haaksheid (diagonalen meten).');
    b.stap(`Schroef per rij ${k + 1} liggers op de regels, hart-op-hart ${vak} mm (een klosje van ${spleet} mm als mal tussen de liggers).`);
    b.stap('Schroef de bovenplanken op de zijlatten (10 mm overstek rondom), schuur de randen rond en werk af.');
  },
};
