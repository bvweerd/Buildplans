// Bedden: bedframe met lattenbodem en los hoofdeinde (sänggavel).
// Bedframe met lattenbodem: zijbalken en kopbalken 45×145 tussen vier poten,
// middenbalk met middenpoten, latregels aan de binnenkant, latten 34×70,
// optioneel hoofdeinde van verticale planken op verlengde hoofdpoten.
import { verdeelPlanken, gelijkePlanken, ripMaat } from '../bouwstenen/verdeel.js';
import { parseMaat } from '../kern/catalogus.js';
import { assen, hoekklos } from '../bouwstenen/basis.js';
import { afwerkingParameter, getal, maatKeuze } from '../bouwstenen/parameters.js';

export const bedframe = {
  id: 'bedframe', naam: 'Bedframe met lattenbodem', sv: 'Sängram med ribbotten', categorie: 'Slaapkamer & kinderkamer', buiten: false,
  beschrijving: 'Stevig bedframe van constructiehout voor een matras van 90–180 × 200 cm, met lattenbodem en optioneel hoofdeinde.',
  parameters: [
    { id: 'matrasB', label: 'Matrasbreedte', groep: 'Afmetingen', type: 'keuze', standaard: '1600', opties: ['900', '1200', '1400', '1600', '1800'].map((m) => ({ waarde: m, label: `${Number(m) / 10} cm` })) },
    { id: 'matrasL', label: 'Matraslengte', groep: 'Afmetingen', type: 'keuze', standaard: '2000', opties: ['2000', '2100'].map((m) => ({ waarde: m, label: `${Number(m) / 10} cm` })) },
    { id: 'hoogte', label: 'Hoogte bovenkant latten', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 200, max: 450, stap: 10, standaard: 300, hint: 'met matras van 20 cm: zithoogte ± 500' },
    { id: 'hoofdeinde', label: 'Hoofdeinde', groep: 'Afmetingen', type: 'vink', standaard: true },
    { id: 'hoofdHoogte', label: 'Hoogte hoofdeinde', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 700, max: 1300, stap: 10, standaard: 1000, zichtbaar: (p) => p.hoofdeinde },
    { id: 'poot', label: 'Poten', groep: 'Materiaal', type: 'keuze', standaard: '70x70', opties: [{ waarde: '70x70', label: '70 × 70' }, { waarde: '95x95', label: '95 × 95' }] },
    afwerkingParameter('mobelolja'),
  ],
  groepen: () => ['konstruktionsvirke', 'planhyvlat', 'panel'],
  bevMat: () => 'forzinkad',
  bouw(p, b) {
    const A = assen(b, {});
    const MB = +p.matrasB, ML = +p.matrasL;
    const { t: pt } = parseMaat(p.poot);
    const balk = '45x145', { t: tb, w: wb } = parseMaat(balk);
    const latregel = '45x45', lat = '34x70', { t: tl, w: wl } = parseMaat(lat);
    const ruimte = 10;                                     // speling matras
    const Xi = ML / 2 + ruimte, Yi = MB / 2 + ruimte;      // binnenkant balken (X = lengte, Y = breedte)
    const Xo = Xi + tb, Yo = Yi + tb;
    const zLat = p.hoogte;                                 // bovenkant latten
    const zBalkTop = zLat + 40, zBalkBot = zBalkTop - wb;   // balk steekt 40 mm boven de latten uit (matras blijft liggen)
    const zRegelTop = zLat - tl, zRegelBot = zRegelTop - 45;
    if (zBalkBot < 60) { b.melding('fout', 'Bed te laag voor balken van 145 mm.'); b.afbreken(); return; }
    const hHoofd = p.hoofdeinde ? p.hoofdHoogte : zBalkTop;
    // eerst de twee kopframes: 2 poten (binnen de balken) + kopbalk aan de buitenkant, van binnenuit geschroefd
    const zMidden = (dz) => (zBalkTop + zBalkBot) / 2 + dz * wb;
    for (const sx of [-1, 1]) {
      const hoofd = sx < 0;                                // hoofdeinde aan -X
      b.begin(hoofd ? 'Kopframe hoofdeinde' : 'Kopframe voeteneinde', `2 poten${hoofd && p.hoofdeinde ? ' (doorlopend tot het hoofdeinde)' : ''} + kopbalk, van binnenuit door de poot geschroefd`);
      for (const sy of [1, -1]) {
        const x0 = sx > 0 ? Xi - pt : -Xi, y0 = sy > 0 ? Yi - pt : -Yi;
        b.blok({ naam: hoofd && p.hoofdeinde ? 'Poot hoofdeinde' : 'Poot', doorsnede: p.poot, min: [x0, y0, 0], max: [x0 + pt, y0 + pt, hoofd ? hHoofd : zBalkTop] });
      }
      const x0 = sx > 0 ? Xi : -Xo;
      b.blok({ naam: 'Kopbalk', doorsnede: balk, min: [x0, -Yi, zBalkBot], max: [x0 + tb, Yi, zBalkTop] });
      for (const e of [1, -1]) for (const dz of [-0.25, 0.25])
        b.schroef({ pos: [sx * (Xi - pt), e * (Yi - pt / 2), zMidden(dz)], dir: [sx, 0, 0], door: pt, ontvang: tb, inslag: 35, type: 'konstruktionsskruv6', label: 'poot–kopbalk (van binnenuit)' });
      b.eind();
    }
    // dan de zijbalken (langs X) aan de buitenkant van de poten
    for (const s of [1, -1]) {
      const y0 = s > 0 ? Yi : -Yo;
      b.blok({ naam: 'Zijbalk', doorsnede: balk, min: [-Xo, y0, zBalkBot], max: [Xo, y0 + tb, zBalkTop] });
      // van binnenuit door de poot in de balk: geen schroefkop aan de buitenkant
      for (const e of [1, -1]) for (const dz of [-0.25, 0.25])
        b.schroef({ pos: [e * (Xi - pt / 2), s * (Yi - pt), zMidden(dz)], dir: [0, s, 0], door: pt, ontvang: tb, inslag: 35, type: 'konstruktionsskruv6', label: 'poot–zijbalk (van binnenuit)' });
      // latregel aan de binnenkant van de zijbalk, tussen de poten
      const yr = s > 0 ? Yi - 45 : -Yi;
      b.blok({ naam: 'Latregel', doorsnede: latregel, min: [-(Xi - pt), yr, zRegelBot], max: [Xi - pt, yr + 45, zRegelTop] });
      const n = Math.max(2, Math.round((2 * (Xi - pt)) / 300));
      for (let i = 0; i < n; i++) b.schroef({ pos: [-(Xi - pt) + 50 + (i * (2 * (Xi - pt) - 100)) / (n - 1), s > 0 ? yr : yr + 45, zRegelBot + 22.5], dir: [0, s, 0], door: 45, ontvang: tb, inslag: 35, type: 'konstruktionsskruv5', label: 'latregel–zijbalk (van binnenuit + lijm)' });
    }
    // middenbalk met middenpoten (breedte ≥ 1200)
    const midden = MB >= 1200;
    if (midden) {
      b.blok({ naam: 'Middenbalk', doorsnede: balk, min: [-Xi, -tb / 2, zRegelTop - wb], max: [Xi, tb / 2, zRegelTop] });
      const zo0 = Math.max(zBalkBot, zRegelTop - wb), zo1 = Math.min(zBalkTop, zRegelTop);   // overlap kopbalk/middenbalk
      // hoekklossen naast het uiteinde van de middenbalk, tegen de kopbalk
      for (const s of [1, -1]) for (const e of [1, -1]) hoekklos(A, { van: [s * (Xi - 45), e * tb / 2, zo0], tot: [s * Xi, e * (tb / 2 + 45), zo1], doelen: [{ dir: [s, 0, 0], dikte: tb, label: 'klos–kopbalk' }, { dir: [0, -e, 0], dikte: tb, label: 'klos–middenbalk' }] });
      for (const x of [-ML / 4, ML / 4]) {
        b.blok({ naam: 'Middenpoot', doorsnede: p.poot, min: [x - pt / 2, tb / 2, 0], max: [x + pt / 2, tb / 2 + pt, zRegelTop] });
        for (const dz of [-25, 25]) b.schroef({ pos: [x, -tb / 2, zRegelTop - wb / 2 + dz], dir: [0, 1, 0], door: tb, ontvang: pt, type: 'konstruktionsskruv6', label: 'middenbalk–middenpoot' });
      }
    }
    // latten dwars (langs Y) op de latregels, ± 70 mm tussenruimte
    const xa = -(Xi - pt), xb = Xi - pt;
    const nLat = Math.floor((xb - xa + 70) / (wl + 70));
    const sp = (xb - xa - nLat * wl) / (nLat - 1);
    for (let i = 0; i < nLat; i++) {
      const x0 = xa + i * (wl + sp);
      b.blok({ naam: 'Lat', doorsnede: lat, min: [x0, -Yi, zRegelTop], max: [x0 + wl, Yi, zLat] });
      for (const y of [-(Yi - 22.5), Yi - 22.5, ...(midden ? [0] : [])]) b.schroef({ pos: [x0 + wl / 2, y, zLat], dir: [0, 0, -1], door: tl, ontvang: 45, type: 'traskruv', label: 'lat–regel' });
    }
    // hoofdeinde: verticale planken tussen de hoofdpoten, op twee dwarsregels
    if (p.hoofdeinde) {
      const x0 = -Xi;                                       // tegen de binnenkant van de hoofdpoten? → buitenkant kopbalk-zijde
      const zr = hHoofd - 120 >= zBalkTop + 40 + 70 + 60 ? [zBalkTop + 40, hHoofd - 120] : [Math.round((zBalkTop + 20 + hHoofd - 20) / 2 - 35)];   // laag hoofdeinde: één regel
      for (const z of zr) {
        b.blok({ naam: 'Regel hoofdeinde', doorsnede: '45x70', min: [x0, -(Yi - pt), z], max: [x0 + 45, Yi - pt, z + 70] });
        // hoekklos onder het uiteinde van de regel, tegen de binnenkant van de hoofdpoot
        for (const s of [1, -1]) hoekklos(A, { van: [x0, s * (Yi - pt), z - 45], tot: [x0 + 45, s * (Yi - pt - 45), z], doelen: [{ dir: [0, s, 0], dikte: pt, label: 'klos–hoofdpoot' }, { dir: [0, 0, 1], dikte: 70, label: 'klos–regel' }] });
      }
      const pl = '21x95', { t: tp, w: wp } = parseMaat(pl);
      const gap = 8;
      for (const q of verdeelPlanken(-(Yi - pt), Yi - pt, wp, gap)) {
        const y0 = q.a0, wq = q.a1 - q.a0;
        // planken aan de buitenkant (muurzijde); binnen ligt de matras
        b.blok({ naam: 'Plank hoofdeinde', zicht: 'voor', doorsnede: pl, rip: q.rip, ripSneden: 1, min: [x0 - tp, y0, zBalkTop + 20], max: [x0, y0 + wq, hHoofd - 20] });
        for (const z of zr) for (const fy of wq >= 40 ? [0.25, 0.75] : wq >= 30 ? [10 / wq, 1 - 10 / wq] : [0.5]) b.schroef({ vanAchter: true, pos: [x0 - tp, y0 + wq * fy, z + 35], dir: [1, 0, 0], door: tp, ontvang: 45, type: 'traskruv', label: 'plank–regel' });
      }
    }
    // sterkte
    b.buiging({ naam: 'Lat (2 personen, 200 kg verdeeld)', L: midden ? Yi : 2 * Yi, t: tl, w: wl, n: 1, P: (2000 / nLat) * 2, duration: 'medium' });
    b.buiging({ naam: 'Zijbalk (staand, persoon op de rand)', L: 2 * (Xi - pt), t: wb, w: tb, n: 1, P: 1000, duration: 'medium' });
    if (midden) b.buiging({ naam: 'Middenbalk', L: ML / 2, t: wb, w: tb, n: 1, P: 2000 * 0.625, duration: 'medium' });

    b.maat('voor', [-Xo, 0, zBalkTop], [Xo, 0, zBalkTop], 'h', 'boven', 0);
    b.maat('voor', [-Xo, 0, 0], [-Xo, 0, hHoofd], 'v', 'links', 0);
    b.maat('voor', [-Xo, 0, 0], [-Xo, 0, zLat], 'v', 'links', 1);
    b.maat('zij', [0, -Yo, zBalkTop], [0, Yo, zBalkTop], 'h', 'boven', 0);
    b.infoRegel('Buitenmaat (L × B)', `${Math.round(2 * Xo)} × ${Math.round(2 * Yo)} mm`);
    b.infoRegel('Matras', `${MB / 10} × ${ML / 10} cm, rand steekt 40 mm boven de latten uit`);
    b.infoRegel('Latten', `${nLat} stuks 34 × 70, tussenruimte ${Math.round(sp)} mm`);
    b.stap('Zaag poten, balken, latregels en latten op lengte (zaaglijst). Rond de bovenranden van de balken af.');
    b.stap('Schroef de kopbalken op de poten (2 constructieschroeven per poot, voorboren), dan de zijbalken. Meet de diagonalen.');
    b.stap('Lijm en schroef de latregels aan de binnenkant van de zijbalken.' + (midden ? ' Plaats de middenbalk met middenpoten.' : ''));
    b.stap('Leg de latten met gelijke tussenruimte (afstandsklosje) en schroef ze vast.');
    if (p.hoofdeinde) b.stap('Schroef de regels tussen de hoofdpoten en de planken van het hoofdeinde erop.');
  },
};

// ===================================================================== hoofdeinde
export const hoofdeinde = { // #72
  id: 'hoofdeinde', naam: 'Hoofdeinde (sänggavel)', sv: 'Sänggavel', categorie: 'Slaapkamer & kinderkamer', buiten: false,
  beschrijving: 'Los hoofdeinde dat tegen de muur achter het bed staat: twee staanders, verticale panelen en een afdekplank.',
  parameters: [getal('breedte', 'Breedte bed', 800, 2000, 1600, { hint: 'hoofdeinde wordt 100 mm breder' }), getal('hoogte', 'Hoogte', 900, 1400, 1100), maatKeuze('paneel', 'Panelen', '21x95', ['21x95', '21x118']), afwerkingParameter('mobelolja')],
  groepen: () => ['planhyvlat', 'konstruktionsvirke'],
  bevMat: () => 'forzinkad',
  bouw(p, b) {
    const B = p.breedte + 100, H = p.hoogte, X = B / 2, { w: wp } = parseMaat(p.paneel);
    for (const s of [1, -1]) b.blok({ naam: 'Staander', doorsnede: '45x70', min: [s > 0 ? X - 45 : -X, -70, 0], max: [s > 0 ? X : -X + 45, 0, H - 21] });
    const zr = [250, H - 21 - 70];
    for (const z of zr) {
      b.blok({ naam: 'Regel', doorsnede: '45x70', min: [-X + 45, -45, z], max: [X - 45, 0, z + 70] });
      for (const s of [1, -1]) b.schroef({ paar: true, pos: [s * X, -22.5, z + 35], dir: [-s, 0, 0], door: 45, ontvang: 300, inslag: 80, type: 'konstruktionsskruv6', label: 'staander–regel' });
    }
    for (const [x0, x1] of gelijkePlanken(-X + 45, X - 45, wp, 3)) {
      b.blok({ naam: 'Paneel', zicht: 'voor', doorsnede: p.paneel, min: [x0, -45 - 21, 200], max: [x1, -45, H - 21], rip: ripMaat(x1 - x0, wp), ripSneden: 1, opmerking: 'randen licht afgeschuind' });
      for (const z of zr) b.schroef({ paar: true, vanAchter: true, pos: [(x0 + x1) / 2, -66, z + 35], dir: [0, 1, 0], door: 21, ontvang: 45, inslag: 25, type: 'traskruv', label: 'paneel–regel (verzinken, stoppen)' });
    }
    b.blok({ naam: 'Afdekplank', zicht: 'boven', doorsnede: '21x118', min: [-X - 15, -100, H - 21], max: [X + 15, 18, H], opmerking: 'voorkant en hoeken afronden' });
    { const n = Math.max(2, Math.ceil((2 * X - 90) / 400) + 1); for (let i = 0; i < n; i++) b.schroef({ paar: true, vanAchter: true, pos: [-X + 45 + 25 + (i * (2 * X - 140)) / (n - 1), -22.5, H], dir: [0, 0, -1], door: 21, ontvang: 70, inslag: 15, type: 'traskruv', label: 'afdekplank–regel' }); }
    b.muuranker({ kant: 1, toelichting: 'hoofdeinde aan de muur (kantelen)' });
    b.maat('voor', [-X - 15, 0, H], [X + 15, 0, H], 'h', 'boven', 0);
    b.maat('voor', [-X, 0, 0], [-X, 0, H], 'v', 'links', 0);
    b.infoRegel('Buitenmaat', `${B + 30} × 118 × ${H} mm`);
    b.stap('Zaag staanders, regels, panelen en afdekplank. Schuin de randen van de panelen licht af (schaafje of schuurblok) voor een V-groef.');
    b.stap('Schroef de regels tussen de staanders, controleer haaksheid en schroef de panelen erop (3 mm spleet).');
    b.stap('Schroef de afdekplank erop, werk af en zet het hoofdeinde met 2 hoekijzers aan de muur.');
  },
};

export const ontwerpen = [bedframe, hoofdeinde];
