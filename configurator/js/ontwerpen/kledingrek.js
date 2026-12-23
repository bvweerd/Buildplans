// Kledingrek (open garderobe): twee T-vormige zijframes (staander + voetbalk),
// rondhouten roede bovenaan, onderplank voor schoenen/manden op twee langsregels.
import { parseMaat } from '../kern/catalogus.js';
import { korbeel } from '../bouwstenen/schoor.js';
import { afwerkingParameter } from '../bouwstenen/parameters.js';

export default {
  id: 'kledingrek', naam: 'Kledingrek (open garderobe)', sv: 'Klädställning', categorie: 'Slaapkamer & kinderkamer', buiten: false,
  beschrijving: 'Vrijstaand kledingrek met roede van rondhout en een onderplank voor schoenen of manden.',
  parameters: [
    { id: 'breedte', label: 'Breedte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 600, max: 1600, stap: 10, standaard: 1000 },
    { id: 'hoogte', label: 'Hoogte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 1200, max: 1900, stap: 10, standaard: 1600, hint: 'lange jassen: ± 1700' },
    { id: 'diepte', label: 'Diepte voet', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 350, max: 600, stap: 10, standaard: 450 },
    { id: 'onderplank', label: 'Onderplank', groep: 'Afmetingen', type: 'vink', standaard: true },
    { id: 'staander', label: 'Staanders', groep: 'Materiaal', type: 'keuze', standaard: '45x70', opties: [{ waarde: '45x45', label: '45 × 45' }, { waarde: '45x70', label: '45 × 70' }] },
    afwerkingParameter('mobelolja'),
  ],
  groepen: () => ['konstruktionsvirke', 'planhyvlat', 'rundstav', 'panel'],
  bevMat: () => 'forzinkad',
  bouw(p, b) {
    const { t: st, w: sw } = parseMaat(p.staander);   // st langs X, sw langs Y
    const B = p.breedte, H = p.hoogte, D = p.diepte;
    const voet = '45x70', { t: tv, w: wv } = parseMaat(voet);
    const y0s = Math.max(3, sw / 2 - 30), R = Math.min(300, D / 2 - y0s - 10), h45 = 69 * Math.SQRT2;   // schoren aan de voet (bovenkant overlapt de staander 50 mm)
    for (const s of [1, -1]) {
      b.begin('Zijframe', 'voetbalk, staander met schroeven van onderaf + deuvels en lijm, schoren aan de voet');
      const x0 = s > 0 ? B / 2 - st : -B / 2;
      // voetbalk (staand, 70 hoog) onder de staander
      b.blok({ naam: 'Voetbalk', zicht: 'boven', doorsnede: voet, afschuin: { richting: [0, 0, 1], maat: 25 },  min: [x0 + (st - tv) / 2, -D / 2, 0], max: [x0 + (st + tv) / 2, D / 2, wv] });
      b.blok({ naam: 'Staander', doorsnede: p.staander, min: [x0, -sw / 2, wv], max: [x0 + st, sw / 2, H] });
      for (const dy of [-sw / 4, sw / 4]) b.schroef({ pos: [x0 + st / 2, dy, 0], dir: [0, 0, 1], door: wv, ontvang: 200, inslag: 70, type: 'konstruktionsskruv6', label: 'voetbalk–staander (van onderaf)' });
      // deuvel + lijm tussen de schroeven (geen hoekijzers in zicht – hoekijzer-les 2); de schoren nemen het wringen op
      b.gat({ pos: [x0 + st / 2, 0, wv - 30], dir: [0, 0, 1], d: 10, L: 60, label: 'deuvel Ø10 × 60 + lijm (voetbalk–staander, tussen de twee schroeven)' });
      b.lijmLijn([x0 + st / 2, -sw / 2 + 3, wv], [x0 + st / 2, sw / 2 - 3, wv]);
      b.lijmen(1);
      // schoren (45°) aan de buitenkant van staander en voetbalk, voor en achter
      const xb = s > 0 ? B / 2 : -B / 2 - 21;
      for (const sy of [1, -1]) {
        const P = (dy, z) => [xb, sy * (y0s + dy), z];
        korbeel(b, { naam: 'Schoor voet', maat: '21x69', hoek: P(0, 0), paal: [0, 0, 1], balk: [0, sy, 0], r: R, n: [1, 0, 0], opmerking: 'één uiteinde verticaal, één horizontaal' });
        b.schroef({ vanAchter: true, paar: true, pos: [s * (B / 2 + 21), sy * (y0s + 12), R - h45 / 2 - 12], dir: [-s, 0, 0], door: 21, ontvang: st, type: 'traskruv', label: 'schoor–staander (van binnenuit)' });
        b.schroef({ vanAchter: true, paar: true, pos: [s * (B / 2 + 21), sy * (y0s + R - wv / 2 - h45 / 2), wv / 2], dir: [-s, 0, 0], door: 21, ontvang: tv, type: 'traskruv', label: 'schoor–voetbalk (van binnenuit)' });
      }
      b.eind();
    }
    // roede: rondhout tussen de staanders, door een gat ø28 of met schroef vanaf buiten
    const zr = H - 60;
    b.blok({ naam: 'Roede (rondhout ø27)', doorsnede: '27x27', groepen: ['rundstav'], min: [-(B / 2 - st), -13.5, zr - 13.5], max: [B / 2 - st, 13.5, zr + 13.5] });
    for (const s of [1, -1]) b.schroef({ paar: true, pos: [s * B / 2, 0, zr], dir: [-s, 0, 0], door: st, ontvang: 60, inslag: 30, type: 'traskruv', label: 'staander–roede (+ lijm)' });
    b.lijmen(2);
    // langsregel tussen de staanders (stijfheid) + onderplank op de voetbalken
    const zl = wv + 150;
    b.blok({ naam: 'Langsregel', doorsnede: '45x45', min: [-(B / 2 - st), -22.5, zl], max: [B / 2 - st, 22.5, zl + 45] });
    for (const s of [1, -1]) b.schroef({ paar: true, pos: [s * B / 2, 0, zl + 22.5], dir: [-s, 0, 0], door: st, ontvang: 80, type: 'konstruktionsskruv5', label: 'staander–langsregel' });
    if (p.onderplank) {
      const pl = '22x145', wpl = 145;
      const xa = -B / 2 + (st - tv) / 2, xb = B / 2 - (st - tv) / 2;
      for (const sy of [1, -1]) {
        const y0 = sy > 0 ? sw / 2 + 5 : -sw / 2 - 5 - wpl;
        if (Math.max(Math.abs(y0), Math.abs(y0 + wpl)) > D / 2 - 10) { b.melding('let op', 'Voet te ondiep voor de onderplank.'); break; }
        b.blok({ naam: 'Onderplank', zicht: 'boven', doorsnede: pl, min: [xa, y0, wv], max: [xb, y0 + wpl, wv + 22] });
        for (const s of [1, -1]) b.schroef({ vanAchter: true, pos: [s * (B / 2 - st / 2), y0 + wpl / 2, wv + 22], dir: [0, 0, -1], door: 22, ontvang: wv, type: 'traskruv', label: 'onderplank–voetbalk' });
      }
    }
    b.artikel('houtdeuvel', 2, 'deuvels Ø10 voetbalk–staander (met houtlijm)');
    b.buiging({ naam: 'Roede (kleding 15 kg)', L: B - 2 * st, t: 27, w: 27, n: 1, P: 150 * 0.625, duration: 'long' });
    b.buiging({ naam: 'Staander (voor/achter duwen 10 kg bovenaan)', L: H - R, t: sw, w: st, n: 1, P: 100, soort: 'uitkraging' });
    b.maat('voor', [-B / 2, 0, H], [B / 2, 0, H], 'h', 'boven', 0);
    b.maat('voor', [-B / 2, 0, 0], [-B / 2, 0, H], 'v', 'links', 0);
    b.maat('zij', [0, -D / 2, 0], [0, D / 2, 0], 'h', 'onder', 0);
    b.infoRegel('Buitenmaat (B × D × H)', `${B} × ${D} × ${H} mm`);
    b.infoRegel('Hangruimte', `± ${Math.round((B - 2 * st) / 45)} kledinghangers`);
    b.stap('Zaag voetbalken, staanders, roede en (onder)regels op lengte.');
    b.stap('Schroef elke staander van onderaf door de voetbalk (constructieschroef 6 mm, voorboren), met een deuvel Ø10 en lijm ertussen, en schroef de schoren (45°) aan de buitenkant tegen staander en voetbalk.');
    b.stap('Boor de roede vast: schroef van buiten door de staander in de kopse kant van het rondhout (voorboren, met lijm).');
    if (p.onderplank) b.stap('Schroef de langsregels tussen de staanders en leg de onderplank erop.');
  },
};
