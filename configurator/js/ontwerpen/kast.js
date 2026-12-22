// Generieke kast: raster van kolommen × rijen, in twee uitvoeringen.
//  - massief (standaard): staanders 45×45 met draaglatten, legplanken van vuren
//    planken (los of verlijmd), achterwand en evt. zijkanten van verticale planken.
//  - plaat: limfog/multiplex met doorlopende legplanken, tussenwanden, achterwand
//    (multiplex 12), plint of poten. Pocket holes, onzichtbaar.
import { parseMaat } from '../kern/catalogus.js';
import { assen, laag, paneel, hoekklos, verdeling } from '../bouwstenen/basis.js';
import { afwerkingParameter } from '../bouwstenen/parameters.js';

const PLAAT = {
  limfog18: { label: 'Limfog grenen 18 mm', soort: 'limfog_furu', t: 18 },
  limfog28: { label: 'Limfog grenen 28 mm', soort: 'limfog_furu', t: 28 },
  plywood15: { label: 'Multiplex 15 mm', soort: 'plywood', t: 15 },
};

/** preset: {id, naam, sv, categorie, beschrijving, std:{breedte,hoogte,diepte,kolommen,rijen,onderkant,achterwand,plaat}, bereik:{...}, lastPerM (N/mm), lastNaam} */
export function maakKast(preset) {
  const s = preset.std, r = preset.bereik;
  const kast = {
    id: preset.id, naam: preset.naam, sv: preset.sv, categorie: preset.categorie, buiten: false, beschrijving: preset.beschrijving,
    parameters: [
      { id: 'breedte', label: 'Breedte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: r.breedte[0], max: r.breedte[1], stap: 10, standaard: s.breedte },
      { id: 'hoogte', label: 'Hoogte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: r.hoogte[0], max: r.hoogte[1], stap: 10, standaard: s.hoogte },
      { id: 'diepte', label: 'Diepte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: r.diepte[0], max: r.diepte[1], stap: 10, standaard: s.diepte, hint: 'limfog is max 600 breed' },
      { id: 'constructie', label: 'Constructie', groep: 'Materiaal', type: 'keuze', standaard: s.constructie ?? 'massief', opties: [{ waarde: 'massief', label: 'Massief vuren: staanders + planken' }, { waarde: 'plaat', label: 'Plaatmateriaal (limfog / multiplex)' }] },
      { id: 'staander', label: 'Staanders', groep: 'Materiaal', type: 'keuze', standaard: '45x45', zichtbaar: (p) => p.constructie === 'massief', opties: [{ waarde: '45x45', label: '45 × 45 mm' }, { waarde: '45x70', label: '45 × 70 mm (70 in de diepte)' }] },
      { id: 'legplank', label: 'Legplanken', groep: 'Materiaal', type: 'keuze', standaard: s.legplank ?? '21x118', zichtbaar: (p) => p.constructie === 'massief', opties: ['21x95', '21x118', '45x95', '45x120'].map((m) => ({ waarde: m, label: m.replace('x', ' × ') + ' mm' + (m.startsWith('45') ? ' (constructiehout, robuust)' : ' (geschaafd grenen)') })) },
      { id: 'verlijmd', label: 'Legplanken verlijmen', groep: 'Materiaal', type: 'vink', standaard: false, zichtbaar: (p) => p.constructie === 'massief', hint: 'uit: losse planken met 3 mm spleet' },
      { id: 'verbinding', label: 'Onderregel aan de staander', groep: 'Materiaal', type: 'keuze', standaard: 'klossen', zichtbaar: (p) => p.constructie === 'massief', opties: [{ waarde: 'klossen', label: 'hoekklossen (gelijmd en geschroefd)' }, { waarde: 'deuvels', label: 'deuvels + lijm (geen klossen in de hoeken)' }], hint: 'deuvels: 2 × Ø8 per regeleind, de lijm moet het houden; de stijfheid komt van achterwand en zijkanten' },
      { id: 'deuren', label: 'Deuren (klampdeur per kolom)', groep: 'Indeling', type: 'vink', standaard: !!s.deuren, zichtbaar: (p) => p.constructie === 'massief' },
      { id: 'zijkant', label: 'Zijkanten', groep: 'Indeling', type: 'keuze', standaard: s.zijkant ?? 'dicht', zichtbaar: (p) => p.constructie === 'massief', opties: [{ waarde: 'dicht', label: 'Dicht (verticale planken)' }, { waarde: 'open', label: 'Open (alleen staanders en latten)' }] },
      { id: 'kolommen', label: 'Kolommen', groep: 'Indeling', type: 'getal', min: 1, max: r.kolommen ?? 6, stap: 1, standaard: s.kolommen },
      { id: 'rijen', label: 'Rijen', groep: 'Indeling', type: 'getal', min: 1, max: r.rijen ?? 10, stap: 1, standaard: s.rijen },
      { id: 'achterwand', label: 'Achterwand', hint: 'massief: verticale planken 15 × 95; plaat: multiplex 12 mm', groep: 'Indeling', type: 'vink', standaard: s.achterwand ?? true },
      { id: 'plaat', label: 'Plaatmateriaal', groep: 'Materiaal', type: 'keuze', standaard: s.plaat ?? 'limfog18', zichtbaar: (p) => p.constructie === 'plaat', opties: Object.entries(PLAAT).map(([waarde, x]) => ({ waarde, label: x.label })) },
      { id: 'onderkant', label: 'Onderkant', groep: 'Materiaal', type: 'keuze', standaard: s.onderkant ?? 'plint', opties: [{ waarde: 'plint', label: 'Plint' }, { waarde: 'poten', label: 'Poten 45×45' }, { waarde: 'geen', label: 'Direct op de vloer' }] },
      { id: 'pootHoogte', label: 'Pootlengte', groep: 'Materiaal', type: 'getal', eenheid: 'mm', min: 60, max: 300, stap: 10, standaard: s.pootHoogte ?? 150, zichtbaar: (p) => p.onderkant === 'poten' },
      afwerkingParameter('mobelolja'),
    ],
    groepen: () => ['konstruktionsvirke', 'planhyvlat'],
    bevMat: () => 'forzinkad',
    bouw(p, b) { if (p.constructie === 'massief') bouwMassief(p, b, preset); else bouwKast(p, b, preset); },
  };
  if (preset.afgeleid) afgeleideMaten(kast, preset);
  return kast;
}

/**
 * Kast waarvan breedte, hoogte en diepte volgen uit wat erin moet (bv. opbergboxen): de maat-parameters vervallen,
 * `preset.afgeleid.parameters` komen erbij en `preset.afgeleid.maten(p, b)` geeft { breedte, hoogte, diepte, ... }
 * terug (overige velden komen als preset-overrides mee: lastPerM, lastNaam, info, extraBoven). Alleen massief.
 */
function afgeleideMaten(kast, preset) {
  const weg = new Set(['breedte', 'hoogte', 'diepte', 'constructie', 'deuren', ...(preset.afgeleid.weg ?? [])]);
  kast.parameters = [...preset.afgeleid.parameters, ...kast.parameters.filter((d) => !weg.has(d.id))];
  kast.bouw = (p, b) => {
    const { breedte, hoogte, diepte, rijen = p.rijen, kolommen = p.kolommen, legplank = p.legplank, ...over } = preset.afgeleid.maten(p, b);
    if (!breedte) { b.afbreken(); return; }
    bouwMassief({ ...p, breedte, hoogte, diepte, rijen, kolommen, legplank, constructie: 'massief', deuren: false }, b, { ...preset, ...over });
  };
}

function bouwKast(p, b, preset) {
  const pl = PLAAT[p.plaat], t = pl.t;
  const B = p.breedte, D = p.diepte, H = p.hoogte, k = p.kolommen, R = p.rijen;
  const hs = p.onderkant === 'plint' ? 70 : p.onderkant === 'poten' ? p.pootHoogte : 0;
  const tA = p.achterwand ? 12 : 0, Dk = D - tA;
  const y0 = -D / 2, y1 = y0 + Dk;
  const Hi = H - hs - 2 * t;
  const hr = (Hi - (R - 1) * t) / R;
  const Wi = B - 2 * t;
  const wc = (Wi - (k - 1) * t) / k;
  if (hr < 120 || wc < 120) { b.melding('fout', `Vakken te klein (${Math.round(wc)} × ${Math.round(hr)} mm): minder rijen/kolommen of een grotere kast.`); b.afbreken(); return; }
  const plaat = (naam, min, max, zicht = undefined) => b.plaat({ naam, zicht, soort: pl.soort, dikte: t, min, max });
  const nP = Math.max(2, Math.round(Dk / 150));
  const ysP = Array.from({ length: nP }, (_, i) => y0 + (Dk * (i + 0.5)) / nP);
  const A = assen(b, {});
  // hoekklos 21x43 in een binnenhoek: 21 breed tegen de wand, 43 hoog onder de plaat erboven
  const klos = (x0, x1, z0, z1, dirWand, label) => hoekklos(A, {
    van: [x0, y0 + 15, z0], tot: [x1, y1 - 15, z1], naam: 'Hoekklos', maat: '21x43',
    doelen: [{ dir: dirWand, dikte: t, label }, { dir: [0, 0, 1], dikte: t, label: label.replace(/–.*/, '') + '–plaat erboven' }],
  });
  // van onderaf door de plaat in de kopse kant van de wand (onderkant is geen zichtvlak)
  const vanOnder = (x, zOnder, label) => { for (const y of ysP) b.schroef({ pos: [x, y, zOnder], dir: [0, 0, 1], door: t, ontvang: 60, inslag: 35, type: 'traskruv', label }); b.lijmen(1); };
  const zb = hs;                                         // onderkant bodem

  plaat('Bodem', [-B / 2, y0, zb], [B / 2, y1, zb + t]);
  plaat('Bovenblad', [-B / 2, y0, H - t], [B / 2, y1, H], 'boven');
  for (const s of [1, -1]) {
    const x0 = s > 0 ? B / 2 - t : -B / 2, xi = s > 0 ? x0 : x0 + t;
    plaat('Zijwand', [x0, y0, zb + t], [x0 + t, y1, H - t]);
    klos(xi - s * 21, xi, H - t - 43, H - t, [s, 0, 0], 'klos–zijwand');
    vanOnder(x0 + t / 2, zb, 'bodem–zijwand (van onderaf + lijm)');
  }
  // legplanken (doorlopend) op een hoekklos aan elke zijwand
  const zRij = (i) => zb + t + i * (hr + t);           // onderkant vak i (= bovenkant plank eronder)
  for (let i = 1; i < R; i++) {
    const z = zRij(i) - t;
    plaat('Legplank', [-B / 2 + t, y0, z], [B / 2 - t, y1, z + t], 'boven');
    for (const s of [1, -1]) { const xi = s * (B / 2 - t); klos(xi - s * 21, xi, z - 43, z, [s, 0, 0], 'klos–zijwand'); }
  }
  // tussenwanden per rij: boven een hoekklos onder de plaat, onder van onderaf door de plaat eronder
  for (let i = 0; i < R; i++) for (let j = 1; j < k; j++) {
    const x0 = -B / 2 + t + j * wc + (j - 1) * t;
    const za = zRij(i), ze = za + hr;
    plaat('Tussenwand', [x0, y0, za], [x0 + t, y1, ze]);
    klos(x0 + t, x0 + t + 21, ze - 43, ze, [-1, 0, 0], 'klos–tussenwand');
    vanOnder(x0 + t / 2, za - t, 'plaat–tussenwand (van onderaf + lijm)');
  }
  // achterwand
  if (p.achterwand) {
    b.plaat({ naam: 'Achterwand', soort: 'plywood', dikte: 12, min: [-B / 2, y1, zb], max: [B / 2, D / 2, H] });
    const nx = Math.max(2, Math.round(B / 250));
    const punten = [];
    for (let i = 0; i < nx; i++) { const x = -B / 2 + 40 + (i * (B - 80)) / (nx - 1); punten.push([x, H - t / 2], [x, zb + t / 2]); }
    const nz = Math.max(2, Math.round((H - zb) / 300));
    for (const s of [1, -1]) for (let i = 0; i < nz; i++) punten.push([s * (B / 2 - t / 2), zb + t + 40 + (i * (H - zb - 2 * t - 80)) / (nz - 1)]);
    for (let i = 1; i < R; i++) punten.push([0 + (k % 2 === 1 ? 0 : wc / 2 + t / 2), zRij(i) - t / 2]);
    for (const [x, z] of punten) b.schroef({ pos: [x, D / 2, z], dir: [0, -1, 0], door: 12, ontvang: 40, type: 'traskruv', label: 'achterwand' });
  }
  // onderkant
  if (p.onderkant === 'plint') {
    const pm = '45x70';
    for (const [naam, ya] of /** @type {[string, number][]} */ ([['Plint voor', y0 + 20], ['Plint achter', y1 - 65]])) {
      b.blok({ naam, doorsnede: pm, min: [-B / 2 + 20, ya, 0], max: [B / 2 - 20, ya + 45, 70] });
      for (const x of [-B / 2 + 80, 0, B / 2 - 80]) b.schroef({ pos: [x, ya + 22.5, zb + t], dir: [0, 0, -1], door: t, ontvang: 70, type: 'konstruktionsskruv5', label: 'bodem–plint' });
    }
    for (const s of [1, -1]) {
      const x0 = s > 0 ? B / 2 - 65 : -B / 2 + 20;
      b.blok({ naam: 'Plint zij', doorsnede: pm, min: [x0, y0 + 65, 0], max: [x0 + 45, y1 - 65, 70] });
      b.schroef({ pos: [x0 + 22.5, (y0 + y1) / 2, zb + t], dir: [0, 0, -1], door: t, ontvang: 70, type: 'konstruktionsskruv5', label: 'bodem–plint' });
    }
  } else if (p.onderkant === 'poten') {
    for (const sx of [1, -1]) for (const sy of [1, -1]) {
      const x0 = sx > 0 ? B / 2 - 30 - 45 : -B / 2 + 30, ya = sy > 0 ? y1 - 30 - 45 : y0 + 30;
      b.blok({ naam: 'Poot', doorsnede: '45x45', min: [x0, ya, 0], max: [x0 + 45, ya + 45, hs] });
      b.schroef({ pos: [x0 + 22.5, ya + 22.5, zb + t], dir: [0, 0, -1], door: t, ontvang: hs, type: 'konstruktionsskruv5', label: 'bodem–poot' });
    }
  }

  // sterkte: verdeelde last (boeken) → equivalente puntlast 0,625·q·L
  const q = preset.lastPerM ?? 0.25;
  b.buiging({ naam: `Legplank vol ${preset.lastNaam ?? 'boeken'}`, L: wc + t, t, w: Dk, n: 1, P: 0.625 * q * (wc + t) * (Dk / 300), duration: 'long' });
  if (H > 1000 || H > 3 * D) {
    b.melding('let op', 'Hoge kast: zet hem met 2 hoekijzers aan de muur vast (kantelgevaar, zeker met kinderen).');
    b.muuranker({ kant: 1, toelichting: 'kast aan de muur verankeren' });
  }

  b.maat('voor', [-B / 2, 0, H], [B / 2, 0, H], 'h', 'boven', 0);
  b.maat('voor', [-B / 2 + t, 0, zb], [-B / 2 + t + wc, 0, zb], 'h', 'onder', 0);
  b.maat('voor', [-B / 2, 0, 0], [-B / 2, 0, H], 'v', 'links', 0);
  b.maat('voor', [-B / 2, 0, zb + t], [-B / 2, 0, zb + t + hr], 'v', 'links', 1);
  b.maat('zij', [0, -D / 2, H], [0, D / 2, H], 'h', 'boven', 0);

  b.infoRegel('Buitenmaat (B × D × H)', `${B} × ${D} × ${H} mm`);
  b.infoRegel('Vakken', `${k} × ${R}, elk ${Math.round(wc)} × ${Math.round(hr)} mm (b × h), ${Dk} mm diep`);
  if (preset.info) for (const [a, c] of preset.info(p, wc, hr, Dk)) b.infoRegel(a, c);

  b.stap('Laat de platen op maat zagen (zaaglijst) of zaag ze met een geleiderail. Schuur de zichtkanten vóór montage.');
  b.stap('Zaag de hoekklossen (21 × 43, 30 mm korter dan de diepte) en boor ze voor in twee richtingen.');
  b.stap('Schroef de zijwanden van onderaf door de bodem vast (lijm). Lijm en schroef de hoekklossen onder het bovenblad en onder elke legplank tegen de zijwanden; leg de platen erop en schroef ze van onderaf door de klossen vast. Tussenwanden van onderaf door de plaat eronder, boven met een hoekklos.');
  if (p.achterwand) b.stap('Leg de kast op de voorkant en schroef de achterwand erop – dat maakt hem haaks en stijf.');
  if (p.onderkant !== 'geen') b.stap(`Schroef de ${p.onderkant === 'plint' ? 'plint' : 'poten'} van binnenuit door de bodem vast.`);
}

// ---------------------------------------------------------------------------
// Massief: kastromp van vuren, opgebouwd uit bouwstenen.
//  - vier hoekstaanders (lopen door tot de vloer: pootjes of achter de plint);
//  - onderregels voor/achter en zijregels: de onderkant van voor- en zijkant ligt overal even hoog;
//  - doorlopende bodem en bovenblad; tussen de vakken een dichte tussenwand (geen gat tussen twee staanders);
//  - legplanken per vak op draaglatten; deuren als klampdeur per vak;
//  - alle planken van binnenuit geschroefd (door regels, staanders, hoekbalkjes): geen schroefkoppen buiten.
// De bouwdelen delen hun tussenwaarden via één object `c` (zie massiefIndeling).
function bouwMassief(p, b, preset) {
  const c = massiefIndeling(p, b, preset);
  if (!c) return;
  massiefRomp(c);
  massiefBodem(c);
  massiefTussenwanden(c);
  massiefLegplanken(c);
  massiefAchterEnZijkanten(c);
  massiefBovenblad(c);
  if (p.deuren) massiefDeuren(c);
  if (p.onderkant === 'plint') massiefPlint(c);
  massiefSterkteEnInfo(c);
}

/** Maten van de massieve kast; null (met een foutmelding) als de vakken te klein worden. */
function massiefIndeling(p, b, preset) {
  const A = assen(b);
  const { t: ps, w: pd } = parseMaat(p.staander);      // ps langs X, pd langs Y
  const { t: tp, w: wp } = parseMaat(p.legplank);
  const B = p.breedte, D = p.diepte, H = p.hoogte, k = p.kolommen, R = p.rijen, X = B / 2;
  const tb = 15, rd = '15x95';                          // planken achterwand / zijkant
  const tD = 45, wand = ['45x95', '45x120'].find((m) => b.cat.zoekDoorsnede?.(m, b.groepen)) ?? '45x95';   // tussenwand
  const ov = 15, rH = 69;                               // overstek bovenblad, hoogte onder-/zijregels
  const hPoot = p.onderkant === 'poten' ? Math.max(60, p.pootHoogte) : p.onderkant === 'plint' ? 70 : 0;
  const zr0 = hPoot, zbot = zr0 + rH;                   // onderkant regels (= onderkant voor- en zijkant), onderkant bodem
  const zTop = H - tp;                                  // onderkant bovenblad
  const cw = (B - 2 * ps - (k - 1) * tD) / k;           // breedte vak
  const extraBoven = preset.extraBoven ?? 0;            // bovenste vak zoveel hoger (bv. voor de voorregel boven)
  const hr = (zTop - zbot - R * tp - extraBoven) / R;   // vrije hoogte per vak
  if (cw < 150 || hr < 120) { b.melding('fout', `Vakken te klein (${Math.round(cw)} × ${Math.round(hr)} mm): minder rijen/kolommen of een grotere kast.`); b.afbreken(); return null; }
  const xL = (j) => -X + ps + j * (cw + tD);            // linkerkant vak j
  const zPlank = (i) => zbot + i * (tp + hr);           // onderkant plank i (0 = bodem)
  const yv = -D / 2, ya = D / 2, yA = p.achterwand ? ya - 21 : ya;   // draaglatten stoppen vóór de achterregels
  const filterRomp = /Staander|regel|Tussenwand|Hoekbalkje|Draaglat|Achterregel|Zijregel|Onderregel|Dwarsregel/i;
  const gap = p.verlijmd ? 0 : 3;
  return { p, b, preset, A, ps, pd, tp, wp, B, D, H, k, R, X, tb, rd, tD, wand, ov, rH, zr0, zbot, zTop, cw, hr, xL, zPlank, yv, ya, yA, filterRomp, gap };
}

/** Romp: hoekstaanders, onderregels met hoekklossen, zijregels, en dwarsregels onder de bodem. */
function massiefRomp(c) {
  const { p, b, A, ps, pd, X, k, tD, zr0, zbot, zTop, rH, xL, yv, ya } = c;
  // ---- hoekstaanders ----
  b.begin('Romp', 'hoekstaanders, onder-, zij- en achterregels');
  for (const x0 of [-X, X - ps]) for (const y0 of [yv, ya - pd]) A.blok('Staander', p.staander, [x0, y0, 0], [x0 + ps, y0 + pd, zTop]);
  // onderregels voor en achter tussen de staanders (pocket holes binnenkant)
  for (const [y0, naam, sy] of [[yv, 'Onderregel voor', 1], [ya - 21, 'Onderregel achter', -1]]) {
    A.blok(naam, '21x69', [-X + ps, y0, zr0], [X - ps, y0 + 21, zbot]);
    const yk = sy > 0 ? y0 + 21 : y0 - 21;             // hoekklos achter de regel, tegen de staander
    if (p.verbinding === 'deuvels') {
      // 2 deuvels Ø8 × 50 per regeleind, 25 mm in de kopse kant van de regel en 25 mm in de staander
      for (const sx of [-1, 1]) {
        const xv = sx < 0 ? -X + ps : X - ps;
        for (const z of [zr0 + 17, zbot - 17]) A.gat([xv - sx * 25, y0 + 10.5, z], [sx, 0, 0], { d: 8, L: 50, label: 'deuvel Ø8 × 50 + lijm (onderregel–staander, 25 mm in elk deel)' });
        b.lijmLijn(A.p(xv, y0 + 10.5, zr0 + 3), A.p(xv, y0 + 10.5, zbot - 3));
        b.lijmen(1);
        c.nDeuvel = (c.nDeuvel ?? 0) + 2;
      }
      continue;
    }
    for (const sx of [-1, 1]) {
      const xk = sx < 0 ? -X + ps : X - ps - 43;
      hoekklos(A, { van: [xk, yk, zr0], tot: [xk + 43, yk + 21, zbot], maat: '21x43', doelen: [{ dir: [sx, 0, 0], dikte: ps, label: 'onderregel–staander' }, { dir: [0, -sy, 0], dikte: 21, label: 'klos–onderregel' }] });
    }
  }
  if (c.nDeuvel) b.artikel('houtdeuvel', c.nDeuvel, 'deuvels Ø8 × 50 onderregel–staander (geribbeld, met houtlijm)');
  // zijregels onder en boven (in het vlak van de zijkant, tussen voor- en achterstaander)
  const zZij = [zr0, zTop - rH]; if (zTop - zr0 > 1300) zZij.push(Math.round((zr0 + zTop) / 2 - rH / 2));
  // zijregels (alleen bij dichte zijkanten): de zijplanken zetten ze vast aan de staanders
  if (p.zijkant === 'dicht') for (const sx of [1, -1]) for (const z of zZij) {
    const x0 = sx > 0 ? X - 21 : -X;
    A.blok('Zijregel', '21x69', [x0, yv + pd, z], [x0 + 21, ya - pd, z + rH]);
  }
  // achterregel boven (voor de achterwand) en tussenpoten onder lange kasten

  b.eind();

  // dwarsregels onder de bodem: onder elke tussenwand en verder om de hooguit 60 cm
  const xsWandM = Array.from({ length: k - 1 }, (_, j) => xL(j + 1) - tD / 2);
  const dwars = [];
  dwars.push(-X + ps + 43 + 10.5, X - ps - 43 - 10.5);   // langs de zijkanten, naast de hoekklossen
  { const grens = [-X + ps + 64, ...xsWandM, X - ps - 64];
    for (let i = 0; i + 1 < grens.length; i++) { const a = grens[i], c2 = grens[i + 1], n = Math.ceil((c2 - a) / 600) - 1; for (let m = 1; m <= n; m++) dwars.push(a + (m * (c2 - a)) / (n + 1)); }
    dwars.push(...xsWandM); }
  for (const xm of dwars) {
    A.blok('Dwarsregel onder', '21x69', [xm - 10.5, yv + 21, zr0], [xm + 10.5, ya - 21, zbot]);
    const sx = xm > 0 ? -1 : 1;                         // klos aan de binnenkant van de regel
    const xk = sx > 0 ? xm + 10.5 : xm - 10.5 - 43;
    for (const [yk, dy] of [[yv + 21, -1], [ya - 42, 1]]) hoekklos(A, { van: [xk, yk, zr0], tot: [xk + 43, yk + 21, zbot], maat: '21x43', doelen: [{ dir: [0, dy, 0], dikte: 21, label: 'dwarsregel–onderregel' }, { dir: [-sx, 0, 0], dikte: 21, label: 'klos–dwarsregel' }] });
  }
}

/** Bodem: doorlopend over de hele breedte. */
function massiefBodem(c) {
  const { p, A, ps, X, zbot, yv, ya, gap, filterRomp } = c;
  const bod = laag(A, { naam: 'Bodem', maat: p.legplank, s: [-X + ps, X - ps], r: [yv, ya], vlak: zbot, verlijmd: p.verlijmd, spleet: gap, label: 'bodem–regel', filter: filterRomp });
  c.bod = bod;
  c.bw = bod.verdeling[0].a1 - bod.verdeling[0].a0;
}

/** Tussenwanden (dicht, tussen de vakken) met hoekbalkjes onder het bovenblad; tussenpoten onder lange kasten. */
function massiefTussenwanden(c) {
  const { p, b, A, B, k, tD, wand, tp, rH, zr0, zbot, zTop, xL, yv, ya, yA, bod } = c;
  const xsWand = Array.from({ length: k - 1 }, (_, j) => xL(j + 1) - tD);
  for (const x0 of xsWand) {
    b.begin('Tussenwand', 'staande planken 45 mm; onder van onderaf vastgezet, boven met hoekbalkjes onder het bovenblad');
    const za = zbot + tp, zb = zTop;
    for (const q of verdeling(yv, ya, parseMaat(wand).w, 0, 'gelijk')) {
      const d = A.blok('Tussenwand', wand, [x0, q.a0, za], [x0 + tD, q.a1, zb], { rip: q.rip, ripSneden: q.rip ? 1 : 0 });
      d.verlijmd = true;                                // planken van de wand onderling verlijmd
    }
    b.lijmen(2);
    // onderkant: van onderaf door de dwarsregel en de bodem in de tussenwand (geen balkjes op de bodem)
    const yO = bod.verdeling.map((q) => (q.a0 + q.a1) / 2).filter((y) => y > yv + 30 && y < ya - 30);   // midden op een bodemplank, niet in een spleet
    for (const y of yO.length >= 2 ? yO : [yv + 50, ya - 50]) {
      A.schroef([x0 + tD / 2, y, zr0], [0, 0, 1], { door: rH + tp, ontvang: 300, inslag: 40, type: 'konstruktionsskruv6', label: 'dwarsregel–bodem–tussenwand (van onderaf, + lijm)' });
    }
    // bovenkant: hoekbalkjes onder het bovenblad (in de bovenhoek, zoals een kastbouwer dat doet)
    // schroef naar het bovenblad: midden op een bladplank als hij anders in (of te dicht bij) een spleet valt
    const blad = verdeling(yv - c.ov - (p.deuren ? 21 : 0), ya + (p.achterwand ? c.tb : 0), c.wp, c.gap, 'gelijk');
    const opBlad = (y) => {
      if (blad.some((q) => y >= q.a0 + 12 && y <= q.a1 - 12)) return y;
      const m = blad.map((q) => (q.a0 + q.a1) / 2).filter((m2) => m2 > yv + 30 && m2 < yA - 30);
      return m.length ? m.reduce((a2, m2) => (Math.abs(m2 - y) < Math.abs(a2 - y) ? m2 : a2)) : y;
    };
    for (const [x1, d] of [[x0 - 45, 1], [x0 + tD, -1]]) for (const [z0, dz] of [[zb - 45, -1]]) {
      A.blok('Hoekbalkje', '45x45', [x1, yv + (p.deuren ? 20 : 21), z0], [x1 + 45, yA - 20, z0 + 45]);   // open kast: achter de voorregel
      const n = Math.max(2, Math.ceil((yA - yv - 40) / 250));
      for (let i = 0; i < n; i++) {
        const y = yv + 40 + (i * (yA - yv - 80)) / (n - 1);
        A.schroef([d > 0 ? x1 : x1 + 45, y, z0 + 22.5], [d, 0, 0], { door: 45, ontvang: tD, inslag: 35, type: 'traskruv', label: 'hoekbalkje–tussenwand (+ lijm)' });
        A.schroef([x1 + 22.5, opBlad(y + 12), dz > 0 ? z0 + 45 : z0], [0, 0, -dz], { door: 45, ontvang: tp, inslag: Math.max(9, tp - 6), type: 'konstruktionsskruv5', label: dz > 0 ? 'hoekbalkje–bodem' : 'hoekbalkje–bovenblad (van onderaf)' });
      }
      b.lijmen(1);
    }
    if (p.onderkant === 'poten' && B > 1200) for (const [y0, yr] of [[yv, yv + 10.5], [ya - 45, ya - 10.5]]) {   // tussenpoot onder de onderregel
      A.blok('Tussenpoot', '45x45', [x0, y0, 0], [x0 + 45, y0 + 45, zr0]);
      A.schroef([x0 + 22.5, yr, zbot], [0, 0, -1], { door: rH, ontvang: zr0, inslag: 40, type: 'konstruktionsskruv5', label: 'onderregel–tussenpoot (onder de bodem)' });
    }
    b.eind();
  }
}

/** Legplanken per vak op draaglatten; draaglatten onder het bovenblad, voorregel (open kast) en achterregels. */
function massiefLegplanken(c) {
  const { p, b, A, ps, pd, k, R, tD, cw, rH, zTop, xL, zPlank, yv, ya, yA, gap } = c;
  for (let j = 0; j < k; j++) {
    const a = xL(j), c2 = a + cw;
    // draaglat onder het bovenblad tegen de buitenste staanders (bij een tussenwand zit daar al een hoekbalkje)
    // open kast: voorregel boven tussen de staanders, gelijk met de voorkant (verstijft het bovenblad en dekt
    // de draaglatten af); de draaglatten beginnen erachter
    const open = !p.deuren;
    if (open) A.blok('Voorregel boven', '21x69', [a, yv, zTop - rH], [c2, yv + 21, zTop], { opmerking: 'gelijk met de voorkant van de staanders; van onderaf in het bovenblad geschroefd' });
    for (const [x0, sx, aanStaander] of [[a, -1, j === 0], [c2 - 21, 1, j === k - 1]]) if (aanStaander) {
      A.blok('Draaglat', '21x43', [x0, open ? yv + 21 : yv + 5, zTop - 43], [x0 + 21, yA, zTop]);
      for (const y of [yv + pd / 2, ya - pd / 2].filter((y) => y > yv + 13 && y < yA - 8)) A.schroef([sx > 0 ? x0 : x0 + 21, y, zTop - 21.5], [sx, 0, 0], { door: 21, ontvang: ps, inslag: 25, type: 'traskruv', label: 'draaglat–staander (+ lijm)' });
      b.lijmen(1);
    }
    if (p.achterwand) {                                 // achterregel boven (onder het bovenblad) per vak
      A.blok('Achterregel', '21x69', [a + (j === 0 ? 21 : 0), ya - 21, zTop - rH], [c2 - (j === k - 1 ? 21 : 0), ya, zTop], { opmerking: 'van onderaf in het bovenblad geschroefd' });
    }
    for (let i = 1; i < R; i++) {
      const z = zPlank(i);
      b.begin('Legplank', 'planken op twee draaglatten');
      for (const [x0, buren] of [[a, j === 0 ? 'staander' : 'tussenwand'], [c2 - 21, j === k - 1 ? 'staander' : 'tussenwand']]) {
        // draaglat 8 mm terug en voor-onder schuin afgezaagd: valt onder de legplank bijna weg
        A.blok('Draaglat', '21x43', [x0, yv + 8, z - 43], [x0 + 21, yA, z], { afschuin: { richting: [0, -1, -1], maat: 12 }, opmerking: 'voorkant onder 45° afgeschuind' });
        const sx = x0 === a ? -1 : 1;
        const ys = buren === 'staander' ? [yv + pd / 2, ya - pd / 2].filter((y) => y > yv + 5 + 8 && y < yA - 8) : [yv + 60, (yv + yA) / 2, yA - 40];
        for (const y of ys) A.schroef([sx > 0 ? x0 : x0 + 21, y, z - 21.5], [sx, 0, 0], { door: 21, ontvang: buren === 'staander' ? ps : tD, inslag: 25, type: 'traskruv', label: `draaglat–${buren} (+ lijm)` });
        b.lijmen(1);
      }
      if (p.achterwand) {                               // achterregel onder de plank, voor de achterwand
        A.blok('Achterregel', '21x43', [a + 21, ya - 21, z - 43], [c2 - 21, ya, z], { opmerking: 'van onderaf in de legplank geschroefd' });
      }
      laag(A, { naam: 'Legplank', zicht: 'boven', maat: p.legplank, s: [a, c2], r: [yv, yA], vlak: z, verlijmd: p.verlijmd, spleet: gap, label: 'legplank–draaglat', filter: /Draaglat|Achterregel/ });
      b.eind();
    }
  }
}

/** Achterwand en zijkanten: staande planken, van binnenuit door de regels en staanders. */
function massiefAchterEnZijkanten(c) {
  const { p, b, preset, A, X, k, tb, rd, tp, cw, hr, zr0, zbot, zTop, xL, yv, ya, filterRomp } = c;
  // ---- achterwand: staande planken op de achterkant, van binnenuit door de regels ----
  if (p.achterwand) {
    // van achteren op de romp geschroefd (staanders, achterregels en de achterkant van de tussenwanden): de achterkant
    // staat tegen de muur; van binnenuit zou de schroef 80–100 mm door de diepte van een tussenwand moeten
    b.begin('Achterwand', 'staande planken 15 × 95, van achteren op staanders, achterregels en tussenwanden geschroefd');
    const Ab = A.sub({ o: [0, ya, 0], u: [1, 0, 0], v: [0, 1, 0] });
    paneel(Ab, { naam: 'Achterwandplank', maat: rd, s: [zr0, zTop], r: [-X, X], vlak: 0, kant: 1, richting: 'staand', verdeling: 'gelijk', bevestiging: 'achter', label: 'achterwand–romp', filter: filterRomp });
    if (preset.kabelgat) for (let j = 0; j < k; j++) b.gat({ pos: [xL(j) + cw / 2, ya + tb, zbot + tp + hr / 2], dir: [0, -1, 0], d: 60, L: tb, label: 'kabelgat' });
    b.eind();
  }

  // ---- zijkanten: staande planken, onderkant gelijk met de onderregel aan de voorkant ----
  if (p.zijkant === 'dicht') for (const sx of [1, -1]) {
    b.begin(`Zijkant ${sx > 0 ? 'rechts' : 'links'}`, 'staande planken 15 × 95 op de zijregels, van binnenuit');
    const As = A.sub({ o: [sx * X, 0, 0], u: [0, 1, 0], v: [sx, 0, 0] });
    paneel(As, { naam: 'Zijplank', zicht: 'voor', maat: rd, s: [zr0, zTop], r: [yv, ya + (p.achterwand ? tb : 0)], vlak: 0, kant: 1, richting: 'staand', verdeling: 'gelijk', label: 'zijplank–zijregel/staander', filter: filterRomp });
    b.eind();
  }
}

/** Bovenblad met overstek (ook vóór de opdekdeuren), van onderaf vastgezet. */
function massiefBovenblad(c) {
  const { p, b, A, B, D, R, k, X, tb, tp, wp, ov, zTop, yv, ya, gap, filterRomp } = c;
  const yTa = ya + (p.achterwand ? tb : 0), xT = X + (p.zijkant === 'dicht' ? tb : 0) + ov;
  const yTv = yv - ov - (p.deuren ? 21 : 0);              // overstek ook vóór de opdekdeuren (21 mm)
  laag(A, { naam: 'Bovenblad', zicht: 'boven', maat: p.legplank, s: [-xT, xT], r: [yTv, yTa], vlak: zTop, verdeling: 'gelijk', verlijmd: p.verlijmd, spleet: gap, label: 'bovenblad–staander/regel', filter: /Staander|regel|Hoekbalkje|Draaglat/i,   // niet dwars door een (lage) tussenwand: daar zitten hoekbalkjes
    extra: { opmerking: 'randen afronden' } });
  if (p.verlijmd) {
    b.lijmen(Math.ceil(((D / wp) * tp * B * 1e-6 * 200 * (R * k + 1)) / 5));
    b.stap('Verlijm bodem, legplanken en bovenblad elk tot een paneel (rip de randen recht), laat 24 uur drogen en schuur vlak.');
  }
  Object.assign(c, { yTa, xT });
}

/** Deuren: klampdeur per vak, scharnieren aan de binnenkant, greep aan de andere kant. */
function massiefDeuren(c) {
  const { b, A, X, k, R, tD, tp, cw, zbot, zTop, xL, zPlank, yv } = c;
  const zd0 = zbot, zd1 = zTop - 3, yd = yv - 21;
  for (let j = 0; j < k; j++) {
    const xA = (j === 0 ? -X : xL(j) - tD / 2) + 1.5, xB = (j === k - 1 ? X : xL(j) + cw + tD / 2) - 1.5;
    // breed vak (> 650): paar deuren, elk met de scharnieren aan zijn buitenkant (anders hangt een brede, lage deur
    // aan twee scharnieren dicht bij elkaar en zakt uit – scharniertoets)
    const paar = xB - xA > 650, xm = (xA + xB) / 2;
    for (const [nr, xa, xb, links, ka, kb] of /** @type {[number, number, number, boolean, number, number][]} */ (paar
      ? [[1, xA, xm - 1.5, true, xL(j) + 3, xm - 30], [2, xm + 1.5, xB, false, xm + 30, xL(j) + cw - 3]]
      : [[0, xA, xB, j % 2 === 0, xL(j) + 3, xL(j) + cw - 3]])) {
      const samD = b.begin(`Deur (${Math.round(xb - xa)} × ${Math.round(zd1 - zd0)})`, 'staande planken op twee klampen aan de binnenkant');
      const Ad = A.sub({ o: [0, yv, 0], u: [1, 0, 0], v: [0, -1, 0] });
      // klampen op een vrije hoogte: niet bij een legplank/draaglat of bij de hoekbalkjes van een tussenwand
      const bezet = [[zbot, zbot + tp + 5], [zTop - 50, zTop + tp]];
      for (let i = 1; i < R; i++) bezet.push([zPlank(i) - 48, zPlank(i) + tp + 5]);
      const vrij = (z) => bezet.every(([lo, hi]) => z + 69 <= lo || z >= hi);
      let zk0 = null, zk1 = null;
      for (let z = zbot + tp + 20; z <= zTop - 69; z += 5) if (vrij(z)) { zk0 = z; break; }
      for (let z = zTop - 69 - 20; z >= zbot; z -= 5) if (vrij(z)) { zk1 = z; break; }
      const zk = zk0 !== null && zk1 !== null && zk1 >= zk0 + 69 + 15 ? [zk0, zk1] : zk0 !== null ? [zk0] : [];
      if (zk.length < 2) b.melding('let op', zk.length ? 'Deur te laag voor twee klampen: één klamp + de planken onderling verlijmen.' : 'Geen plek voor een klamp (laag vak): de deurplanken worden tot een paneel verlijmd.');
      for (const z of zk) A.blok('Deurklamp', '21x69', [ka, yv, z], [kb, yv + 21, z + 69]);
      // de klampen liggen in het vlak v = 0 van Ad (voorkant romp); deurplanken ervoor, van binnenuit door de klampen
      if (zk.length) paneel(Ad, { naam: 'Deurplank', maat: '21x95', s: [zd0, zd1], r: [xa, xb], vlak: 0, kant: 1, richting: 'staand', verdeling: 'gelijk', spleet: 2, label: 'klamp–deurplank', filter: /Deurklamp/, extra: { opmerking: 'randen licht afschuinen (V-groef)' } });
      else {                                            // geen plek voor een klamp: deur als verlijmd paneel
        for (const d of paneel(Ad, { naam: 'Deurplank', maat: '21x95', s: [zd0, zd1], r: [xa, xb], vlak: 0, kant: 1, richting: 'staand', verdeling: 'gelijk', spleet: 0, bevestiging: null })) d.verlijmd = true;
        b.lijmen(1);
      }
      b.eind();
      // scharnieren op de binnenkant van de deur, 100 mm van boven en onder (lage deur: 15 %, min. 45); greep aan de andere kant
      const xh = links ? xa + 20 : xb - 20, xg = links ? xb - 40 : xa + 40;
      const dS = Math.max(45, Math.min(100, 0.15 * (zd1 - zd0)));   // lage deur: scharnieren dichter bij de rand, verder uit elkaar
      for (const z of [zd0 + dS, zd1 - dS]) b.beslag({ id: 'gangjarn75', blad: samD, pos: [xh, yv, z], n: [0, 1, 0], as: [0, 0, 1], maat: [75, 35, 2], label: 'scharnier 75', toelichting: `deur ${j + 1}${nr ? (nr === 1 ? 'a' : 'b') : ''}: scharnier ${links ? 'links' : 'rechts'}` });
      b.beslag({ id: 'dorrgrepp', pos: [xg, yd, Math.min(zd1 - 150, zbot + 900)], n: [0, -1, 0], as: [0, 0, 1], maat: [120, 20, 4], label: 'deurgreep', toelichting: 'knop/greep' });
    }
  }
  b.melding('info', 'Klampdeuren: de klampen houden de planken recht en zitten binnen het vak. Een magneetsnapper bovenin houdt de deur dicht.');
}

/** Plint: tussen de staanders, 10 mm terug, voor en aan beide zijkanten, met hoekklossen aan de binnenkant. */
function massiefPlint(c) {
  const { b, A, ps, pd, X, zr0, yv, ya } = c;
  const terug = 10, tP = 15, hP = zr0;
  b.begin('Plint', 'tussen de staanders, 10 mm terug; met hoekklossen aan de binnenkant');
  A.blok('Plint voor', '15x95', [-X + ps, yv + terug, 0], [X - ps, yv + terug + tP, hP], { rip: hP < 94.99 ? hP : undefined, ripSneden: 1 });
  for (const sx of [-1, 1]) {
    const xk = sx < 0 ? -X + ps : X - ps - 43;
    hoekklos(A, { van: [xk, yv + terug + tP, 0], tot: [xk + 43, yv + terug + tP + 21, hP], maat: '21x43', doelen: [{ dir: [sx, 0, 0], dikte: ps, label: 'plint–staander' }, { dir: [0, -1, 0], dikte: tP, label: 'klos–plint' }] });
    const x0 = sx > 0 ? X - terug - tP : -X + terug;
    A.blok('Plint zij', '15x95', [x0, yv + pd, 0], [x0 + tP, ya - pd, hP], { rip: hP < 94.99 ? hP : undefined, ripSneden: 1 });
    const xk2 = sx > 0 ? x0 - 21 : x0 + tP;
    for (const [yk, dy] of (ya - pd - (yv + pd) >= 2 * 43 + 5 ? [[yv + pd, -1], [ya - pd - 43, 1]] : [[yv + pd, -1]])) hoekklos(A, { van: [xk2, yk, 0], tot: [xk2 + 21, yk + 43, hP], maat: '21x43', doelen: [{ dir: [0, dy, 0], dikte: pd, label: 'plint zij–staander' }, { dir: [sx, 0, 0], dikte: tP, label: 'klos–plint' }] });
  }
  b.eind();
}

/** Sterkte, stabiliteit, maten, info en bouwstappen. */
function massiefSterkteEnInfo(c) {
  const { p, b, preset, D, H, k, R, X, tp, wp, ov, cw, hr, zbot, xL, yv, bw, xT, yTa } = c;
  // ---- sterkte, stabiliteit ----
  const q = preset.lastPerM ?? 0.25;
  b.buiging({ naam: `Legplank vol ${preset.lastNaam ?? 'boeken'}`, L: cw, t: tp, w: p.verlijmd ? D : bw, n: 1, P: 0.625 * q * cw * ((p.verlijmd ? D : bw) / 300), duration: 'long' });
  if (H > 1000 || H > 3 * D) {
    b.melding('let op', 'Hoge kast: zet hem met 2 hoekijzers aan de muur vast (kantelgevaar, zeker met kinderen).');
    b.muuranker({ kant: 1, toelichting: 'kast aan de muur verankeren' });
  }
  if (p.zijkant === 'open' && !p.achterwand && H > 600) b.melding('let op', 'Zonder achterwand en zijkanten is de kast niet stijf (schranken): zet hem aan de muur vast of kies een achterwand.');

  // ---- maten, info, stappen ----
  const Bo = 2 * xT, Do = yTa - (yv - ov);
  b.maat('voor', [-xT, 0, H], [xT, 0, H], 'h', 'boven', 0);
  b.maat('voor', [xL(0), 0, zbot], [xL(0) + cw, 0, zbot], 'h', 'onder', 0);
  b.maat('voor', [-X, 0, 0], [-X, 0, H], 'v', 'links', 0);
  b.maat('voor', [-X, 0, zbot + tp], [-X, 0, zbot + tp + hr], 'v', 'links', 1);
  b.maat('zij', [0, yv - ov, H], [0, yTa, H], 'h', 'boven', 0);
  b.infoRegel('Buitenmaat (B × D × H)', `${Math.round(Bo)} × ${Math.round(Do)} × ${H} mm`);
  b.infoRegel('Vakken', `${k} × ${R}, elk ${Math.round(cw)} × ${Math.round(hr)} mm (b × h), ${D} mm diep`);
  b.infoRegel('Legplank', `${p.legplank.replace('x', ' × ')}${bw < wp - 0.5 ? ` gerept op ${Math.round(bw)}` : ''}, ${p.verlijmd ? 'verlijmd' : 'losse planken'}; bodem en bovenblad lopen door`);
  if (preset.info) for (const [a, c2] of preset.info(p, cw, hr, D)) b.infoRegel(a, c2);
  b.stap('Zaag staanders, regels, draaglatten, hoekbalkjes en planken op lengte (zaaglijst). Rip op breedte waar nodig, schuur alles vóór montage (K120 → K180) en rond zichtkanten licht af.');
  if (p.verbinding === 'deuvels') b.stap('Romp: boor per onderregeleind twee deuvelgaten Ø8 (deuvelmal of centreerpennen), 27 mm diep in de kopse kant en in de staander. Lijm in de gaten en op de kopse kant, deuvels erin en klemmen tot de lijm droog is. Zet daarna de dwarsregels onder de bodem met hoekklossen tegen de onderregels.');
  else b.stap('Romp: zet de onderregels (voor/achter) met hoekklossen tussen de hoekstaanders, en de dwarsregels onder de bodem met hoekklossen tegen de onderregels.');
  b.stap('Leg de bodem op de regels en schroef hem van onderaf vast. ' + (k > 1 ? 'Zet de tussenwanden (verlijmde planken) op de bodem; schroef ze van onderaf door dwarsregel en bodem vast en bovenin met hoekbalkjes onder het bovenblad.' : ''));
  b.stap('Schroef per vak de draaglatten (+ lijm) en leg de legplanken erop; schroef ze van onderaf door de draaglatten vast.');
  if (p.achterwand) b.stap('Achterwand: staande planken (3 mm spleet) van binnenuit door de achterregels en staanders vastzetten – dit maakt de kast stijf.');
  if (p.zijkant === 'dicht') b.stap('Zijkanten: staande planken van binnenuit door de zijregels en staanders vastzetten; de onderkant ligt gelijk met de onderregel aan de voorkant.');
  b.stap(`Bovenblad (${ov} mm overstek${p.deuren ? ' vóór de deuren' : ''}) van onderaf door staanders, regels en hoekbalkjes vastschroeven.`);
  if (p.deuren) b.stap('Deuren: planken van binnenuit op de klampen schroeven, scharnieren op de staander of tussenwand.');
  if (p.onderkant === 'plint') b.stap('Plint tussen de staanders zetten (voor en zijkanten, 10 mm terug), met hoekklossen aan de binnenkant.');
}
