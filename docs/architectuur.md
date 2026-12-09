# Architectuur

Hoe de configurator in elkaar zit, welke afspraken de code bij elkaar houden en wat er nog openstaat. De
herstructurering van november–december 2026 (fase 0–5: vangnet, lagen, model, bouwstenen, uitvoer en UI) is klaar;
de stappen en afwegingen staan in de git-geschiedenis (`git log --grep architectuur`, en de laatste versie van
`docs/architectuur-herontwerp.md` vóór deze samenvatting).

## Uitgangspunten

1. **Geen build-stap, geen framework.** Statische ES-modules op GitHub Pages; three.js en js-yaml via een importmap.
2. **Deterministisch en zonder DOM.** De hele pijplijn draait in Node: zo kunnen de sweep en de snapshot elk ontwerp
   bij honderden instellingen narekenen.
3. **Gedragsbehoudend veranderen, met bewijs.** Een ombouw laat de snapshot gelijk; een bewuste verandering krijgt een
   eigen commit, gevolgd door `npm run snapshot -- --bijwerken` in een eigen commit met de veranderde ontwerpen.
4. **Betekenis als data, niet als tekst.** Onderdelen dragen `rol` en `zicht`, meldingen een `code`, ijzerwaren een
   soort (`b.beslag`). Code die op de naam van een onderdeel filtert, breekt zodra iemand een naam verandert.
5. **Een constructie die in twee ontwerpen voorkomt, wordt een bouwsteen** (CLAUDE.md, Werkvolgorde).

## Pijplijn

```
catalogus/*.yaml ─► ontwerp.bouw(p, b) ─► correcties ─► lijsten ─► controle ─► uitvoer (3D, tekening, handleiding)
                     (Bouwer-API)         (vangnet)     (stuk-, zaag-, bevestigings-, afwerkingslijst, kosten)
```

`bereken.js` voert dit uit en geeft `res` terug: `{ ontwerp, params, cat, model, stuklijst, zaagplan, bevestiging,
afwerking, kosten, grenzen, gewicht, controle, verkoop }`. `res.model` is de Bouwer zelf (geen aparte kopie);
de uitvoer leest er alleen uit.

## Lagen

Een module importeert alleen uit dezelfde of een lagere laag; `npm run lagen` (`tools/lagen.mjs`) bewaakt dat, net als
importcycli.

| Laag | Map | Inhoud |
|---|---|---|
| 0 kern | `kern/geo.js` | vectoren, `binnen`, `omhullende`, `grenzen`, `oppervlak`, `knip`, `doordringing`, `ruimteIndex` (importeert niets) |
| 1 catalogus | `kern/catalogus.js`, `valuta.js` | maten, lengtes, prijzen, dichtheid; valuta |
| 2 model | `kern/model.js`, `kern/beslagvorm.js` | de Bouwer-API en de vormen van ijzerwaren |
| 3 bouwstenen | `bouwstenen/` | gedeelde constructies (zie CLAUDE.md voor de lijst) |
| 4 ontwerpen | `ontwerpen/` | één bestand per ontwerp of familie, een map voor grote ontwerpen; register in `index.js` |
| 5 analyse | `analyse/` | `correcties` (muteert, draait eerst), `controle` (puur), `stabiliteit`, `lijsten`, `verkoop` |
| 6 pijplijn | `bereken.js` | ontwerp → model → correcties → lijsten → controle |
| 7 uitvoer | `uitvoer/` | `svg` (gedeelde helpers, A3/A4-raster), `aanzicht`, `tekening2d`, `handleiding`, `viewer3d` |
| 8 app | `app/` | `start`, `staat` (URL en instellingen), `formulier`, `downloads`, `tabs/*.js` |

## Het model

- **Onderdelen** zijn convexe veelhoeken die over een dikte worden geëxtrudeerd (`b.blok`, `b.deel`, `b.plaat`).
  `delen` bevat alleen hout en plaat: dat wordt gezaagd, geschroefd, geteld en gecontroleerd. IJzerwaren staan in
  `beslagVormen`, kussens, dakleer, glas en isolatie in `overigeVormen`; `alleVormen(model)` geeft alles in de volgorde
  van maken (die telt voor de dieptesortering).
- **`rol`**: de functie van het onderdeel (standaard de naam). Zet hem waar andere code het onderdeel moet herkennen,
  bv. `'raamwerk'`/`'beplating'`/`'glas'` in een deur (U-waarde, deeltekening zonder beplating) of
  `'boog'`/`'gording'`/`'gevelstijl'`/`'klemlat'` in de tunnelkas.
- **`zicht: 'boven' | 'voor'`**: zichtvlak zonder schroefkoppen (`analyse/correcties.js` draait ze om).
- **Samenstellingen**: `b.begin(naam)` … `b.eind()`. Elk deel en elke bevestiging krijgt het pad van open
  samenstelling-id's (`samenstelling: number[]`), zodat `b.verwijder(deel)` niets ongeldig maakt; de deeltekeningen
  worden na de correcties afgeleid (`leidSamenstellingenAf`).
- **Losse eenheden** (twee banken, een paaltje op een eigen poer): `b.nieuweEenheid()` bewaart het eerste deel van de
  eenheid zelf, geen index, voor de samenhangcontrole.
- **Meldingen**: `b.melding(type, tekst, code)` en `b.aangepast(tekst)`; tools filteren op `code`.
- **Bouwer-API** in plaats van velden: `b.kantel`, `b.afbreken`, `b.lijmen`, `b.artikel` (`{ verpakt: true }` om per
  verpakking te kopen). `npm run lagen` keurt `b.overig/delen/bevestiging.push/splice` en de oude ad-hoc velden af in
  bouwstenen en ontwerpen. De vorm van het model staat in `typen.d.ts`.

## Grote ontwerpen

Een ontwerp dat te groot wordt voor één functie, wordt een map met een deelfunctie per bouwdeel (`overkapping/`,
`kas/`, `tunnelkas/`). Het patroon in de tunnelkas: `index.js` kiest de constructie en bouwt een context `k` met de
gedeelde maten; elk bouwdeel krijgt `(b, p, k)` en geeft terug wat de volgende nodig hebben:

```js
const k = { L, B, V, xs, … };
Object.assign(k, syll(b, p, k));
Object.assign(k, fundering(b, p, k));
…
```

`npm run lagen` keurt functies boven 150 regels af. De bestaande uitzonderingen staan met hun huidige lengte in
`TE_LANG` in `tools/lagen.mjs`: ze mogen niet groeien, en wie er één opdeelt, haalt hem van de lijst.

## Bewaking

| Commando | Wat (alle in CI, behalve review) |
|---|---|
| `npm run check` | alle ontwerpen × 40 willekeurige instellingen: geen excepties of controlefouten, standaard zonder rode/gele meldingen |
| `npm run snapshot` | gedrag gelijk aan `tools/snapshot.json` (model, lijsten, meldingen, tekeningen, handleiding) |
| `npm run typen` | JSDoc-typecontrole op de bestanden in `tsconfig.typen.json` |
| `npm run lagen` | laagrichting, cycli, Bouwer-API, lengte van functies |
| `node tools/handleidingcheck.mjs` | handleiding past op de pagina (aparte CI-job) |
| `node tools/review.mjs <id>` | gerichte sweep, 3D, tekeningen en UI-test van één ontwerp |

## Open

- **Lange functies** in `TE_LANG` (hoekbank, tafel, schommelbank, bank, keukenkast, plantenbak, picknicktafel,
  werkbank, controleer, stapelbed, boomrondbank): opdelen per bouwdeel wanneer je er toch aan werkt.
- **Typecontrole van de ontwerpen** (`ontwerpen/`, ± 100 meldingen, vooral `string | number` uit parameters en
  optionele opties van bouwstenen), en `uitvoer/viewer3d.js` en `app/start.js`. Per bestand toevoegen aan
  `tsconfig.typen.json` zodra het schoon is.
- **Namen als betekenis** die nog over zijn: de afwerkingstabel van de overkapping (`overkapping/afwerking.js`,
  o.a. de deurnamen uit `deur.js`) en de steunzoeker van de rugwand in de hoekbank (`hoekbank.js`). Omzetten naar
  `rol` of `afwerken: false` bij het maken.
- **`res.model` is de Bouwer**: een plat, bevroren model (`b.alsModel()`) is niet gemaakt; het kost nu niets, maar de
  uitvoer zou methodes kunnen aanroepen. Eventueel in de check-modus bevriezen.
