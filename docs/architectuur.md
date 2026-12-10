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
de uitvoer leest er alleen uit: `npm run snapshot` bevriest het model diep vóór tekeningen en handleiding, zodat een
schrijfpoging opvalt.

## Lagen

Een module importeert alleen uit dezelfde of een lagere laag; `npm run lagen` (`tools/lagen.mjs`) bewaakt dat, net als
importcycli.

| Laag | Map | Inhoud |
|---|---|---|
| 0 kern | `kern/geo.js` | vectoren, `binnen`, `omhullende`, `grenzen`, `oppervlak`, `knip`, `doordringing`, `ruimteIndex` (importeert niets) |
| 1 catalogus | `kern/catalogus.js`, `valuta.js`, `taal.js` | maten, lengtes, prijzen, dichtheid; valuta; taal van de UI (`t()`, woordenboek in `configurator/i18n/`) |
| 2 model | `kern/model.js`, `kern/beslagvorm.js` | de Bouwer-API en de vormen van ijzerwaren |
| 3 bouwstenen | `bouwstenen/` | gedeelde constructies (zie CLAUDE.md voor de lijst) |
| 4 ontwerpen | `ontwerpen/` | één bestand per ontwerp of familie, een map voor grote ontwerpen; register in `index.js` |
| 5 analyse | `analyse/` | `correcties` (muteert, draait eerst), `controle` (puur), `stabiliteit`, `lijsten`, `verkoop` |
| 6 pijplijn | `bereken.js` | ontwerp → model → correcties → lijsten → controle |
| 7 uitvoer | `uitvoer/` | `svg` (gedeelde helpers, A3/A4-raster), `aanzicht`, `tekening2d`, `handleiding`, `viewer3d` |
| 8 app | `app/` | `start`, `staat` (URL en instellingen), `formulier`, `downloads`, `vertaal` (taal laden, `data-t` in de HTML), `tabs/*.js` |

## Taal van de UI

Code, model en ontwerpen zijn Nederlands; de UI is Engels (standaard), Nederlands of Zweeds, naar de taal van de browser
of `?taal=en|nl|sv` (onthouden). De Nederlandse tekst is de sleutel in `configurator/i18n/<taal>.json`; `t(tekst,
vars)` uit `taal.js` vertaalt pas bij het tonen (`app/`, later `uitvoer/`), zodat namen in de logica, de controle en
de snapshot Nederlands blijven. Zonder woordenboek (tools, snapshot) staat de taal op `nl`. Vaste teksten in de HTML
krijgen `data-t` (of `data-t-html`, `data-t-title`, …), sjablonen benoemde plaatshouders (`t('{n} onderdelen', { n })`);
getallen in teksten uit het model worden `{0}`, `{1}` in de sleutel. Een tekst uit het model met een vrij deel erin (onderdeelnaam in
een melding) maak je met `sjabloon(nl, vars)`: de Nederlandse tekst blijft gelijk, `t()` vertaalt hem als sjabloon. `npm run vertaling` keurt een vaste tekst zonder
Engelse of Zweedse vertaling af. De Zweedse winkelnamen (`naam_sv`) blijven in elke taal staan. Plan en stand:
[plan-vertaling.md](plan-vertaling.md).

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

Kleinere ontwerpen doen hetzelfde binnen één bestand: `bouw` doet de opzet en roept per bouwdeel een functie aan
(`zitframe`, `rugleuning`, `sterkteEnInfo`, …). Wat via `k` gaat, verandert daarna niet meer; een teller die een
bouwdeel ophoogt, is een object (`teller.deksels++`). Een bouwdeel dat moet afbreken, geeft `null` terug en `bouw`
stopt. `npm run lagen` keurt functies boven 150 regels af, zonder uitzonderingen.

## Bewaking

| Commando | Wat (alle in CI, behalve review) |
|---|---|
| `npm run check` | alle ontwerpen × 40 willekeurige instellingen: geen excepties of controlefouten, standaard zonder rode/gele meldingen |
| `npm run snapshot` | gedrag gelijk aan `tools/snapshot.json` (model, lijsten, meldingen, tekeningen, handleiding) |
| `npm run typen` | JSDoc-typecontrole op alle bestanden (`tsconfig.typen.json`) |
| `npm run lagen` | laagrichting, cycli, Bouwer-API, lengte van functies |
| `node tools/handleidingcheck.mjs` | handleiding past op de pagina (aparte CI-job) |
| `node tools/review.mjs <id>` | gerichte sweep, 3D, tekeningen en UI-test van één ontwerp |

## Open

Niets in de architectuur; ontwerpwensen staan in [open_work.md](open_work.md).
