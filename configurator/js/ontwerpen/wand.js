// Wandmodellen (muur op y = 0, het meubel steekt uit naar −y): wandplank, kruidenrek, keukenwandrek, kapstok, ski-rek, droogrek, gereedschapswand.
import { parseMaat } from '../kern/catalogus.js';
import { korbeel } from '../bouwstenen/schoor.js';
import { afwerkingParameter, getal } from '../bouwstenen/parameters.js';
import { rad, norm } from '../kern/geo.js';
import { gelijkePlanken, ripMaat } from '../bouwstenen/verdeel.js';
import { assen, hoekbalkje } from '../bouwstenen/basis.js';

export const wandplank = { // #47
  id: 'wandplank', naam: 'Wandplank met consoles', sv: 'Vägghylla med konsoler', categorie: 'Woonkamer', buiten: false,
  beschrijving: 'Wandplank op houten consoles (muurdeel, draagarm en schoor van 45°). Consoles om de 60 cm.',
  parameters: [
    { id: 'lengte', label: 'Lengte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 400, max: 2400, stap: 10, standaard: 1000 },
    { id: 'plank', label: 'Plank', groep: 'Materiaal', type: 'keuze', standaard: '21x118', opties: ['21x118', '45x145', '45x195'].map((m) => ({ waarde: m, label: m.replace('x', ' × ') + ' mm' })) },
    afwerkingParameter('mobelolja'),
  ],
  groepen: () => ['planhyvlat', 'konstruktionsvirke'],
  bevMat: () => 'forzinkad',
  bouw(p, b) {
    const { t: tp, w: D } = parseMaat(p.plank);
    const L = p.lengte, c = D <= 150 ? '21x43' : '21x69', { t: tc, w: wc } = parseMaat(c);
    const zs = 1500;                                        // onderkant plank (voorbeeldhoogte)
    const n = Math.max(2, Math.ceil(L / 600) + (L > 600 ? 0 : 0));
    const xs = Array.from({ length: n }, (_, i) => -L / 2 + 100 + (i * (L - 200)) / (n - 1));
    const armL = D - 10;
    const reach = armL - wc - 10;                          // horizontale reikwijdte schoor
    const bs = Math.min(40, Math.floor((reach - 8) * Math.SQRT1_2));   // breedte schoor (gerept)
    if (bs < 20) { b.melding('fout', 'Plank te smal voor een console met schoor.'); b.afbreken(); return; }
    const hMuur = wc + reach + 20;                         // muurdeel loopt 20 mm onder de schoor door
    for (const xc of xs) {
      const x0 = xc - tc / 2;
      b.begin('Console', 'muurdeel, arm en schoor (lijm + schroeven)');
      b.blok({ naam: 'Console muurdeel', doorsnede: c, min: [x0, -wc, zs - hMuur], max: [x0 + tc, 0, zs] });
      b.blok({ naam: 'Console arm', doorsnede: c, afschuin: { richting: [0, -1, -1], maat: Math.round(wc * 0.3) },   min: [x0, -armL, zs - wc], max: [x0 + tc, -wc, zs] });
      // schoor 45°: van muurdeel (voorvlak y=-wc) naar onderkant arm (z = zs - wc)
      const s0 = zs - wc - reach;                          // onderkant schoor op het muurdeel (45°)
      const h45 = Math.SQRT2 * bs;                         // schoor gerept uit 21×43
      korbeel(b, { naam: 'Console schoor', maat: '21x43', breedte: bs, hoek: [x0, -wc, zs - wc], paal: [0, 0, -1], balk: [0, -1, 0], r: reach, n: [1, 0, 0], opmerking: 'uiteinden 45°, één verticaal, één horizontaal', extra: { rip: bs, ripSneden: 1 } });
      b.schroef({ pos: [xc, 0, zs - wc / 2], dir: [0, -1, 0], door: wc, ontvang: armL - wc, inslag: Math.min(40, armL - wc - 12), type: wc > 50 ? 'konstruktionsskruv5' : 'traskruv', label: 'muurdeel–arm (+ lijm)' });
      // schoor: lijm + een schroef door de arm (van boven, onder de plank) en door het muurdeel (van achteren)
      // op 70 % van de snede: daar is de schoor (45°) diep genoeg voor de schroefpunt
      const u = 0.7 * h45, ins = Math.max(10, Math.min(30, Math.floor(u - 4))), ty = wc + ins <= 60 ? 'traskruv' : 'konstruktionsskruv5';
      b.schroef({ pos: [xc, -wc - reach + u, zs], dir: [0, 0, -1], door: wc, ontvang: ins + 4, inslag: ins, type: ty, label: 'arm–schoor (+ lijm)' });
      b.schroef({ pos: [xc, 0, s0 + u], dir: [0, -1, 0], door: wc, ontvang: ins + 4, inslag: ins, type: ty, label: 'muurdeel–schoor (+ lijm)' });
      b.lijmen(3);
      b.eind();
      b.schroef({ vanAchter: true, pos: [xc, -armL / 2 - wc / 2, zs + tp], dir: [0, 0, -1], door: tp, ontvang: wc, type: 'traskruv', label: 'plank–arm' });
    }
    b.blok({ naam: 'Plank', zicht: 'boven', doorsnede: p.plank, min: [-L / 2, -D, zs], max: [L / 2, 0, zs + tp] });
    b.buiging({ naam: 'Plank (boeken 25 kg/m)', L: (L - 200) / (n - 1), t: tp, w: D, n: 1, P: 0.625 * 0.25 * ((L - 200) / (n - 1)) * 1.5, duration: 'long' });
    b.melding('info', `Muurdeel van elke console met 2 pluggen + schroeven (5×60) aan de muur; gebruik een waterpas. Consoles om de ${Math.round((L - 200) / (n - 1))} mm.`);
    b.maat('voor', [-L / 2, 0, zs + tp], [L / 2, 0, zs + tp], 'h', 'boven', 0);
    b.maat('zij', [0, -D, zs + tp], [0, 0, zs + tp], 'h', 'boven', 0);
    b.infoRegel('Plank', `${L} × ${D} × ${tp} mm op ${n} consoles`);
    b.stap(`Zaag de consoledelen; schoor met beide uiteinden 45° (een verticaal, een horizontaal), uit 21×43 gerept op ${bs} mm.`);
    b.stap('Lijm en schroef per console: arm tegen het muurdeel (schroef van achteren), schoor ertussen (lijm + een schroef door arm en muurdeel).');
    b.stap('Schroef de consoles waterpas aan de muur en de plank van bovenaf op de armen.');
  },
};

function maakWandrek(preset) {
  const s = preset.std;
  return {
    id: preset.id, naam: preset.naam, sv: preset.sv, categorie: preset.categorie, buiten: false, beschrijving: preset.beschrijving,
    parameters: [
      { id: 'breedte', label: 'Breedte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 250, max: 1200, stap: 10, standaard: s.breedte },
      { id: 'hoogte', label: 'Hoogte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 200, max: 1000, stap: 10, standaard: s.hoogte },
      { id: 'planken', label: 'Legplanken', groep: 'Afmetingen', type: 'getal', min: 1, max: 6, stap: 1, standaard: s.planken },
      { id: 'diepte', label: 'Diepte (plankbreedte)', groep: 'Materiaal', type: 'keuze', standaard: s.diepte, opties: ['21x69', '21x95', '21x118'].map((m) => ({ waarde: m, label: m.split('x')[1] + ' mm' })) },
      { id: 'rand', label: 'Randje voor (tegen vallen)', groep: 'Materiaal', type: 'vink', standaard: s.rand },
      afwerkingParameter('mobelolja'),
    ],
    groepen: () => ['planhyvlat'],
    bevMat: () => 'forzinkad',
    bouw(p, b) {
      const { t, w: D } = parseMaat(p.diepte);
      const B = p.breedte, H = p.hoogte, n = p.planken;
      const z0 = 0;
      for (const sx of [1, -1]) {
        const x0 = sx > 0 ? B / 2 - t : -B / 2;
        b.blok({ naam: 'Zijkant', doorsnede: p.diepte, min: [x0, -D, z0], max: [x0 + t, 0, z0 + H] });
      }
      const zs = Array.from({ length: n }, (_, i) => (n === 1 ? 0 : (i * (H - t)) / (n - 1)));
      if (n > 1 && (H - t) / (n - 1) < 90) { b.melding('fout', 'Te veel planken voor deze hoogte.'); b.afbreken(); return; }
      for (const z of zs) {
        b.blok({ naam: 'Legplank', zicht: 'boven', doorsnede: p.diepte, min: [-B / 2 + t, -D, z], max: [B / 2 - t, 0, z + t] });
        for (const sx of [1, -1]) for (const f of [0.3, 0.7]) b.gat({ pos: [sx * (B / 2 - 4), -D * f, z + t / 2], dir: [-sx, 0, 0], d: 6, L: t - 4 + 25, label: 'blinde deuvel Ø6 + lijm (zijkant–legplank)' });
        b.lijmen(2);
        if (p.rand && z < H - t - 40) {
          b.blok({ naam: 'Randje', doorsnede: '15x27', min: [-B / 2 + t, -D, z + t], max: [B / 2 - t, -D + 15, z + t + 27] });
          for (const sx of [1, -1]) b.gat({ pos: [sx * (B / 2 - 4), -D + 7.5, z + t + 13.5], dir: [-sx, 0, 0], d: 6, L: t - 4 + 20, label: 'blinde deuvel Ø6 + lijm (zijkant–randje)' });
          b.lijmen(2);
        }
      }
      // ophanglat achter, onder de bovenste plank
      const zl = H - t - 43;
      b.blok({ naam: 'Ophanglat', doorsnede: '21x43', min: [-B / 2 + t, -21, zl], max: [B / 2 - t, 0, zl + 43] });
      for (const sx of [1, -1]) for (const dz of [-10, 10]) b.gat({ pos: [sx * (B / 2 - 4), -10.5, zl + 21.5 + dz], dir: [-sx, 0, 0], d: 6, L: t - 4 + 25, label: 'blinde deuvel Ø6 + lijm (zijkant–ophanglat)' });
      b.lijmen(2);
      b.buiging({ naam: 'Legplank (potjes/flessen 5 kg)', L: B - 2 * t, t, w: D, n: 1, P: 50, duration: 'long' });
      if (preset.haken) {
        const nh = Math.max(3, Math.round(B / 120));
        for (let i = 0; i < nh; i++) {
          const x = -B / 2 + t + ((B - 2 * t) * (i + 0.5)) / nh;
          b.beslag({ id: 'verktygskrok', pos: [x, -D / 2, 0], n: [0, 0, -1], as: [1, 0, 0], maat: [8, 8, 60], kleur: '#2a2a2a', label: 'haak', toelichting: 'haken onder de onderste plank (kopjes, pannenlappen)' });
        }
      }
      b.melding('info', 'Ophangen: door de ophanglat met 2 pluggen en schroeven in de muur.' + (preset.haken ? ' Schroef haken (S-haken / kroken) onder de onderste plank.' : ''));
      b.maat('voor', [-B / 2, 0, H], [B / 2, 0, H], 'h', 'boven', 0);
      b.maat('voor', [-B / 2, 0, 0], [-B / 2, 0, H], 'v', 'links', 0);
      b.maat('zij', [0, -D, H], [0, 0, H], 'h', 'boven', 0);
      b.infoRegel('Buitenmaat', `${B} × ${D} × ${H} mm`);
      b.stap('Zaag zijkanten, planken, randjes en ophanglat op lengte en schuur alles (K120 → K180).');
      b.stap('Lijm en schroef de planken tussen de zijkanten (2 schroeven per kant, voorboren, koppen verzinken en eventueel stoppen met houtplugjes).');
      b.stap('Monteer de randjes en de ophanglat, werk af en hang op.');
    },
  };
}

export const kruidenrek = maakWandrek({ // #65
  id: 'kruidenrek', naam: 'Kruidenrek', sv: 'Kryddhylla', categorie: 'Keuken & eetkamer',
  beschrijving: 'Klein wandrekje voor kruidenpotjes, met randjes zodat er niets af valt.',
  std: { breedte: 400, hoogte: 450, planken: 3, diepte: '21x69', rand: true },
});

export const keukenwandrek = maakWandrek({ // #67
  id: 'keukenwandrek', naam: 'Keukenwandrek met haken', sv: 'Kökshylla med krokar', categorie: 'Keuken & eetkamer', haken: true,
  beschrijving: 'Open wandrek voor de keuken; haken onder de onderste plank voor kopjes, pannenlappen of snijplanken.',
  std: { breedte: 800, hoogte: 350, planken: 2, diepte: '21x118', rand: false },
});

/** De ontwerpen in dit bestand (voor het register in index.js). */
// ===================================================================== kapstok
export const kapstok = { // #55
  id: 'kapstok', naam: 'Kapstok met hoedenplank', sv: 'Hatthylla med krokar', categorie: 'Opbergen', buiten: false,
  beschrijving: 'Wandkapstok: hangplank met haken en daarboven een hoedenplank op driehoekige consoles.',
  parameters: [getal('lengte', 'Lengte', 500, 2000, 1000), { id: 'haken', label: 'Aantal haken', groep: 'Afmetingen', type: 'getal', min: 2, max: 12, stap: 1, standaard: 6 }, afwerkingParameter('mobelolja')],
  groepen: () => ['planhyvlat'],
  bevMat: () => 'forzinkad',
  bouw(p, b) {
    const L = p.lengte, zh = 1600, hp = 118, t = 21, zt = zh + hp;
    b.blok({ naam: 'Hangplank', doorsnede: '21x118', min: [-L / 2, -t, zh], max: [L / 2, 0, zt], opmerking: 'randen afronden' });
    // hoedenplank: twee planken 21×118, over de hangplank heen
    const D = 2 * 118 + 3;
    for (const [y0, y1] of [[-D, -D + 118], [-118, 0]]) {
      b.blok({ naam: 'Hoedenplank', zicht: 'boven', doorsnede: '21x118', min: [-L / 2 - 20, y0, zt], max: [L / 2 + 20, y1, zt + t], opmerking: 'voorkant afronden' });
    }
    const nc = L > 1200 ? 3 : 2, k = hp;                 // console even hoog als de hangplank
    const xs = Array.from({ length: nc }, (_, i) => -L / 2 + 80 + (i * (L - 160)) / (nc - 1));
    for (const x of xs) {
      const x0 = x - t / 2;
      // console reikt tot onder de voorste hoedenplank (anders ligt die los)
      const kh = D - t - 10, hyp = Math.hypot(kh, k), a1 = Math.atan2(k, kh) * 180 / Math.PI;
      b.deel({ naam: 'Console', doorsnede: '21x118', poly: [[x0, -t, zt], [x0, -t - kh, zt], [x0, -t, zt - k]], n: [1, 0, 0], as: norm([0, -kh, -k]), lengte: hyp, hoekA: +a1.toFixed(1), hoekB: +(90 - a1).toFixed(1), opmerking: 'driehoek uit 21×118, schuine kant afronden', rip: Math.round(kh * k / hyp) });
      b.schroef({ paar: true, pos: [x, 0, zt - 40], dir: [0, -1, 0], door: t, ontvang: 100, inslag: 30, type: 'traskruv', label: 'hangplank–console (van achteren, + lijm)' });
      // voorste hoedenplank: van onderaf schuin door de console (dik genoeg: ≥ 25 mm hout)
      const diep = (y) => k * (1 - (-t - y) / kh);
      for (const y of [-t - kh * (1 - 28 / k), -D + 118 - 25]) b.schroef({ pos: [x, y, zt - diep(y)], dir: [0, 0, 1], door: diep(y), ontvang: t, inslag: 15, type: 'traskruv', label: 'console–voorste hoedenplank (van onderaf)' });
      b.lijmen(2);
    }
    // hoekbalkje (grenen 21 × 33) vóór tegen de bovenkant van de hangplank, tussen de consoles: de achterste
    // hoedenplank van onderaf door het balkje – geen 100–120 mm door de console of de hangplank
    const randen = [-L / 2, ...xs.flatMap((x) => [x - t / 2 - 3, x + t / 2 + 3]), L / 2];
    for (let i = 0; i + 1 < randen.length; i += 2) {
      const [u0, u1] = [randen[i], randen[i + 1]];
      if (u1 - u0 < 60) continue;
      const hb = hoekbalkje(assen(b), { naam: 'Hoekbalkje hangplank', u0, u1, v: -t, kant: -1, z: zt, buiten: false, ontvang: t, label: 'hoekbalkje–hangplank (+ lijm)' });
      const n = Math.max(2, Math.ceil((u1 - u0 - 40) / 250) + 1);
      for (let j = 0; j < n; j++) hb.onder(u0 + 20 + (j * (u1 - u0 - 40)) / (n - 1), { ontvang: t, label: 'hoedenplank–hoekbalkje (van onderaf)' });
    }
    for (let i = 0; i < p.haken; i++) {           // haken zichtbaar in 3D (niet in de stuklijst), niet op een console
      let x = -L / 2 + (L / p.haken) * (i + 0.5);
      const c = xs.find((q) => Math.abs(q - x) < 30);
      if (c !== undefined) {
        const opz = Math.min(30, L / p.haken / 2 - 8);           // niet verder dan halverwege de buurhaak
        x = c + (x >= c ? opz : -opz);
      }
      x = Math.max(-L / 2 + 12, Math.min(L / 2 - 12, x));
      b.beslag({ id: 'krok', pos: [x, -21, zh + 65], n: [0, -1, 0], as: [0, 0, 1], maat: [50, 14, 3], kleur: '#2a2a2a', label: 'kapstokhaak', toelichting: `om de ${Math.round(L / p.haken)} mm op de hangplank` });
    }
    b.buiging({ naam: 'Hoedenplank (tassen, mutsen 10 kg)', L: (L - 160) / (nc - 1), t, w: 118, n: 2, P: 100, duration: 'long' });
    b.melding('info', 'Ophangen: hangplank met 3–4 pluggen en schroeven (6 × 60) in de muur, bovenkant hoedenplank op ± 1,75 m.');
    b.maat('voor', [-L / 2 - 20, 0, zt + t], [L / 2 + 20, 0, zt + t], 'h', 'boven', 0);
    b.maat('zij', [0, -D, zt + t], [0, 0, zt + t], 'h', 'boven', 0);
    b.maat('voor', [-L / 2, 0, zh], [-L / 2, 0, zt + t], 'v', 'links', 0);
    b.infoRegel('Buitenmaat', `${L + 40} × ${D} × ${hp + t} mm, ${p.haken} haken`);
    b.stap('Zaag hangplank, hoedenplanken en consoles (driehoek, 45°). Rond de zichtkanten af en schuur (K120 → K180).');
    b.stap('Lijm en schroef de consoles van achteren door de hangplank; schroef de hoedenplanken erop.');
    b.stap('Werk af, monteer de haken en hang de kapstok waterpas op.');
  },
};

// ===================================================================== ski-/sleerek
export const skirek = { // #84
  id: 'skirek', naam: 'Ski- en stokkenrek (wand)', sv: 'Skidställ för vägg', categorie: 'Opbergen', buiten: true,
  beschrijving: 'Wandrek voor ski\'s: paren pennen waartussen de ski\'s (punt omhoog) hangen, met een stokkenplank eronder. Ook voor de schuur of carport.',
  parameters: [{ id: 'paren', label: 'Paar ski\'s', groep: 'Afmetingen', type: 'getal', min: 1, max: 8, stap: 1, standaard: 4 }, getal('gleuf', 'Ruimte tussen de pennen', 40, 90, 60, { hint: 'langlauf ± 50, alpine ± 80' }), afwerkingParameter('traolja')],
  groepen: () => ['tryckimpregnerat', 'konstruktionsvirke'],
  bevMat: () => 'forzinkad',
  bouw(p, b) {
    const n = p.paren, g = p.gleuf, a = g + 45 + 110;      // h.o.h. per paar (pen + gleuf + ruimte voor de binding)
    const L = n * a + 60, zl = 1500;
    b.blok({ naam: 'Muurregel', doorsnede: '45x95', afschuin: { richting: [0, 0, -1], maat: 25 },  min: [-L / 2, -45, zl], max: [L / 2, 0, zl + 95], opmerking: 'uiteinden schuin afzagen' });
    for (let i = 0; i < n; i++) {
      const xc = -L / 2 + 30 + a / 2 + i * a;
      for (const s of [1, -1]) {
        const x0 = s > 0 ? xc + g / 2 : xc - g / 2 - 45;
        b.blok({ naam: 'Pen', doorsnede: '45x45', min: [x0, -45 - 180, zl + 25], max: [x0 + 45, -45, zl + 70], opmerking: 'voorkant afronden, bovenkant 5° aflopend naar de muur' });
        b.schroef({ paar: true, pos: [x0 + 22.5, 0, zl + 47.5], dir: [0, -1, 0], door: 45, ontvang: 180, inslag: 80, type: 'konstruktionsskruv6', label: 'muurregel–pen (van achteren, + lijm)' });
      }
    }
    // stokkenplank met gaten, lager
    const zs = 900;
    b.blok({ naam: 'Stokkenregel', doorsnede: '45x95', min: [-L / 2, -45, zs], max: [L / 2, 0, zs + 95] });
    b.blok({ naam: 'Stokkenplank', doorsnede: '28x120', groepen: ['trall', 'tryckimpregnerat'], min: [-L / 2 + 45, -120, zs + 95], max: [L / 2 - 45, 0, zs + 123], opmerking: `${2 * n} gaten Ø 30 voor de stokken` });
    for (const x of [-L / 2 + 100, 0, L / 2 - 100]) b.schroef({ pos: [x, -22, zs + 123], dir: [0, 0, -1], door: 28, ontvang: 95, inslag: 40, type: 'konstruktionsskruv5', label: 'stokkenplank–regel' });
    for (let i = 0; i < n; i++) for (const dx of [-20, 20]) b.gat({ pos: [-L / 2 + 30 + a / 2 + i * a + dx, -60, zs + 123], dir: [0, 0, -1], d: 30, L: 28, label: 'skistok' });
    // staande zijregels verbinden boven- en onderregel (één geheel, makkelijk op te hangen)
    for (const s of [1, -1]) {
      const x0 = s > 0 ? L / 2 - 45 : -L / 2;
      b.blok({ naam: 'Zijregel', doorsnede: '45x45', min: [x0, -90, zs], max: [x0 + 45, -45, zl + 95] });
      for (const z of [zs + 47.5, zl + 47.5]) b.schroef({ pos: [x0 + 22.5, -90, z], dir: [0, 1, 0], door: 45, ontvang: 45, inslag: 35, type: 'konstruktionsskruv5', label: 'zijregel–muurregel' });
    }
    { const nh = Math.max(2, Math.ceil(L / 500)); for (let i = 0; i < nh; i++) b.hoekijzer({ c: [-L / 2 + 120 + (i * (L - 240)) / (nh - 1), -45, zs + 95], nA: [0, -1, 0], nB: [0, 0, -1], toelichting: 'stokkenplank ondersteunen' }); }
    b.buiging({ naam: 'Pen (ski\'s 4 kg)', L: 180, t: 45, w: 45, n: 1, P: 40 * 1.5, soort: 'uitkraging' });
    b.melding('info', 'Muurregels met pluggen/keilbouten in de muur (of op de stijlen van de schuur), om de ± 500 mm.');
    b.maat('voor', [-L / 2, 0, zl + 95], [L / 2, 0, zl + 95], 'h', 'boven', 0);
    b.maat('voor', [-L / 2, 0, 0], [-L / 2, 0, zl + 95], 'v', 'links', 0);
    b.infoRegel('Plaatsen', `${n} paar ski's, ${2 * n} stokken`);
    b.stap('Zaag muurregels, pennen en stokkenplank. Rond de voorkant van de pennen af; boor de gaten Ø30 in de stokkenplank.');
    b.stap('Schroef de pennen van achteren door de muurregel (lijm + 2 constructieschroeven), gleuf ' + g + ' mm.');
    b.stap('Hang de muurregels waterpas op; stokkenplank op de onderste regel met hoekijzers eronder.');
  },
};

// ===================================================================== laarzen-/handschoendroogrek
export const droogrek = { // #85
  id: 'droogrek', naam: 'Laarzen- en handschoendroogrek', sv: 'Torkställ för stövlar och vantar', categorie: 'Opbergen', buiten: false,
  beschrijving: 'Wandbord met schuin omhoog wijzende rondhouten pennen: onder voor laarzen (ondersteboven), boven voor wanten en mutsen. Bij de verwarming of in de bijkeuken.',
  parameters: [getal('lengte', 'Lengte', 400, 1600, 800), { id: 'pennen', label: 'Pennen per rij', groep: 'Afmetingen', type: 'getal', min: 2, max: 10, stap: 1, standaard: 5 }, afwerkingParameter('mobelolja')],
  groepen: () => ['planhyvlat', 'rundstav'],
  bevMat: () => 'forzinkad',
  bouw(p, b) {
    const L = p.lengte, n = p.pennen, z0 = 400, H = 600, a = rad(20);
    // bord van liggende planken (zichtzijde voor), met twee draagregels erachter tegen de muur: de planken worden
    // van achteren door de regels geschroefd – geen schroefkoppen aan de voorkant
    const planken = gelijkePlanken(z0, z0 + H, 118, 3);
    for (const [z1, z2] of planken) b.blok({ naam: 'Achterplank', zicht: 'voor', doorsnede: '21x118', min: [-L / 2, -42, z1], max: [L / 2, -21, z2], rip: ripMaat(z2 - z1, 118), ripSneden: 1, afschuin: { richting: [0, -1, 0], maat: 2 }, opmerking: 'voorranden licht afgeschuind (V-groef tussen de planken)' });
    for (const x of [-L / 2 + 60, L / 2 - 60]) {
      b.blok({ naam: 'Draagregel', doorsnede: '21x43', min: [x - 21.5, -21, z0], max: [x + 21.5, 0, z0 + H], opmerking: 'achter de planken, tegen de muur' });
      for (const [z1, z2] of planken) for (const dz of [-25, 25]) b.schroef({ pos: [x, 0, (z1 + z2) / 2 + dz], dir: [0, -1, 0], door: 21, ontvang: 21, inslag: 15, type: 'traskruv', label: 'draagregel–plank (van achteren)' });
      // ophangen: door plank en draagregel in de muur, verzonken en gestopt met een houtplugje
      for (const z of [z0 + 60, z0 + H - 60]) b.gat({ pos: [x, -42, z], dir: [0, 1, 0], d: 10, L: 42, label: 'muur: schroef 6 × 80 + plug, Ø10 verzonken en gestopt met een houtplugje' });
    }
    b.artikel('houtdeuvel', 4, 'houtplugje Ø10 over de verzonken muurschroeven (inlijmen, gelijk schaven)');
    const pen = (x, z, len) => {
      const d = 27, dy = Math.cos(a), dz = Math.sin(a);
      const y0 = -42, P = (l, h) => [x - d / 2, y0 - l * dy, z + l * dz + h];
      b.deel({ naam: len > 200 ? 'Pen laarzen (rondhout Ø27)' : 'Pen wanten (rondhout Ø27)', doorsnede: '27x27', groepen: ['rundstav'], poly: [P(0, -d / 2), P(len, -d / 2 - 0), P(len, d / 2), P(0, d / 2)].map((q, i) => (i < 2 ? q : q)), n: [1, 0, 0], as: norm([0, -dy, dz]), lengte: len, hoekA: 20, opmerking: '15 mm diep in een gat Ø27 onder 20° gelijmd; uiteinde afronden' });
      b.lijmen(1);
      b.lijmLijn([x - d / 2, y0, z], [x + d / 2, y0, z]);   // pen in het gat gelijmd
    };
    const nMax = Math.max(1, Math.floor((L - 240) / 60) + 1);
    if (n > nMax) b.aangepast(`Maximaal ${nMax} pennen per rij bij ${L} mm (minstens 60 mm ertussen); ${nMax} gebruikt.`);
    const nP = Math.min(n, nMax);
    for (let i = 0; i < nP; i++) {
      const x = nP === 1 ? 0 : -L / 2 + 60 + 60 + (i * (L - 240)) / (nP - 1);
      pen(x, z0 + 130, 280);
      pen(x + (n > 1 ? 0 : 0), z0 + 450, 160);
    }
    b.melding('info', 'Boor de gaten Ø27 onder 20° (boormal: klosje met schuin gat). Pennen erin lijmen. Ophangen met 4 schroeven en pluggen door planken en draagregels; gaten verzonken en dicht met een houtplugje.');
    b.maat('voor', [-L / 2, 0, z0 + H], [L / 2, 0, z0 + H], 'h', 'boven', 0);
    b.maat('voor', [-L / 2, 0, z0], [-L / 2, 0, z0 + H], 'v', 'links', 0);
    b.infoRegel('Pennen', `${nP} voor laarzen (280 mm), ${nP} voor wanten (160 mm), 20° omhoog`);
    b.stap('Zaag achterplanken, draagregels en pennen (rondhout Ø27). Schuin de voorranden van de planken licht af en schroef ze van achteren door de draagregels (2 per plank per regel).');
    b.stap('Boor de gaten onder 20° en lijm de pennen erin; rond de uiteinden af.');
    b.stap('Werk af en hang het rek op, liefst boven of naast een radiator.');
  },
};

// ===================================================================== gereedschapswand
export const gereedschapswand = { // #79
  id: 'gereedschapswand', naam: 'Gereedschapswand (latwand)', sv: 'Verktygstavla av ribbor', categorie: 'Werkplaats', buiten: false,
  beschrijving: 'Wand van horizontale latten met spleten op staande regels: haken en houders schuif je overal tussen. Eenvoudiger alternatief voor french cleats.',
  parameters: [getal('breedte', 'Breedte', 600, 2400, 1200), getal('hoogte', 'Hoogte', 400, 1200, 800), getal('spleet', 'Spleet tussen de latten', 10, 25, 15, { hint: 'haken ± 15 mm' }), afwerkingParameter('geen')],
  groepen: () => ['planhyvlat', 'konstruktionsvirke'],
  bevMat: () => 'forzinkad',
  bouw(p, b) {
    const B = p.breedte, H = p.hoogte, g = p.spleet, z0 = 900;
    const nR = Math.max(2, Math.ceil((B - 45) / 600) + 1);
    const xs = Array.from({ length: nR }, (_, i) => -B / 2 + 30 + (i * (B - 105)) / (nR - 1));
    for (const x0 of xs) b.blok({ naam: 'Staande regel', doorsnede: '45x45', min: [x0, -45, z0], max: [x0 + 45, 0, z0 + H] });
    const n = Math.max(2, Math.ceil((H + g) / (95 + g) - 1e-6)), w = (H - (n - 1) * g) / n;
    for (let i = 0; i < n; i++) {
      const z = z0 + i * (w + g);
      b.blok({ naam: 'Lat', doorsnede: '21x95', min: [-B / 2, -45 - 21, z], max: [B / 2, -45, z + w], rip: ripMaat(w, 95), ripSneden: 1, opmerking: 'bovenkant licht afschuinen (haken haken beter)' });
      for (const x0 of xs) b.schroef({ vanAchter: true, pos: [x0 + 22.5, -66, z + w / 2], dir: [0, 1, 0], door: 21, ontvang: 45, inslag: 25, type: 'traskruv', label: 'lat–regel' });
    }
    b.artikel('verktygskrok', Math.round(B / 100), 'haken om tussen de latten te hangen');
    b.melding('info', 'Staande regels met pluggen in de muur (om de ± 400 mm). Spleet ' + g + ' mm: gebruik een afstandslatje bij het schroeven.');
    b.maat('voor', [-B / 2, 0, z0 + H], [B / 2, 0, z0 + H], 'h', 'boven', 0);
    b.maat('voor', [-B / 2, 0, z0], [-B / 2, 0, z0 + H], 'v', 'links', 0);
    b.infoRegel('Latten', `${n} × 21 × 95${w < 94.99 ? ` (gerept op ${Math.round(w)})` : ''}, spleet ${g} mm`);
    b.stap('Zaag regels en latten; schuin de bovenkant van elke lat licht af.');
    b.stap('Schroef de staande regels waterpas tegen de muur.');
    b.stap(`Schroef de latten van onder naar boven op de regels, met een afstandslatje van ${g} mm.`);
  },
};

export const ontwerpen = [wandplank, kruidenrek, keukenwandrek, kapstok, skirek, droogrek, gereedschapswand];
