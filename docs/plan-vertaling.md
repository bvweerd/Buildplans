# Plan: UI in het Engels, met Nederlands en Zweeds

Doel: de configurator en de galerij standaard in het Engels, met Nederlands en Zweeds als keuze. De taal volgt de
browser (Zweedse browser → Zweeds, Nederlandse → Nederlands, anders Engels), te wisselen in de kop en via
`?taal=en|nl|sv` (onthouden in de browser). De Zweedse winkelnamen blijven in elke taal bij de artikelen staan.

## Aanpak

- **Code, model en ontwerpen blijven Nederlands.** Namen sturen ook logica (`filter.test(x.naam)`, `BEWEEG.test(g.naam)`,
  samenstellingen op naam) en zitten in de snapshot. De Nederlandse tekst is daarom de sleutel, zoals bij gettext.
- **Vertalen bij het tonen**: `t(tekst, vars)` uit `configurator/js/taal.js`, in `app/` (en straks `uitvoer/`).
  Opzoeken in volgorde: hele tekst → tekst met getallen als `{0}`, `{1}` → (fase 4) samengestelde delen → Nederlands als
  terugval (genoteerd in `ontbrekend()`, in de console op te vragen).
- **Woordenboeken**: `configurator/i18n/en.json` en `sv.json`, in secties (`ui`, `ontwerpen`, later `onderdelen`,
  `meldingen`, …). Nederlands heeft er geen nodig.
- **Tools en snapshot zien Nederlands**: zonder woordenboek staat de taal op `nl`; de browser van de tools krijgt de
  locale `nl-NL` (`TAAL=en|sv` voor een andere taal).

## Fasen

| # | Fase | Inhoud | Stand |
|---|---|---|---|
| 0 | Afspraken | CLAUDE.md, architectuur.md, dit plan | ✅ |
| 1 | Basis + vaste UI | `taal.js`, `app/vertaal.js`, taalkeuze in de kop, `data-t` in `index.html`, alle tabbladen via `t()`, getallen en bedragen per taal, CSV en bestandsnamen, galerij vertaalt zichzelf, ontwerpnamen en categorieën, `npm run vertaling` in CI | ✅ |
| 2 | Teksten uit het model tonen via `t()` | formulier: labels, groepen, opties, hints, beschrijvingen ✅ (aanroep; vertaling volgt in fase 3); meldingen, stuklijst, inkoop ✅ (aanroep); nog: koppen, ballonnen en labels van de werktekeningen (`uitvoer/tekening2d.js`, `aanzicht.js`), stappen en teksten van de handleiding (`uitvoer/handleiding.js`), catalogusnamen (`naam_nl`), decimaalteken in `uitvoer/` | open |
| 3 | Vertalen | per familie (gedeelde parameters in `bouwstenen/parameters.js` eerst, dan tuin, kasten, gebouwen, kassen …) Engels en Zweeds; Engelse kolom in `woordenlijst.md`; `tools/vertaling.mjs` uitbreiden met een sweep die alle teksten uit het model verzamelt en de dekking per taal toont | open |
| 4 | Samengestelde teksten bij de bron | waar fase 2 niet volstaat: melding met `code` + parameters, schroeflabel als delen; de Nederlandse tekst blijft gelijk (snapshot) | open |
| 5 | Controles | vertaalcontrole ook voor teksten uit het model (sweep) in CI; `handleidingcheck.mjs` en `review.mjs` per taal (langere teksten in ballonnen en stappen); UI-test in drie talen | deels (vaste UI in CI) |
| 6 | Engels als standaard live | pas mergen naar `main` als fase 2–3 de zichtbare teksten dekken; links met `?taal=nl` blijven werken | open |

## Let op

- **Een sleutel, één vertaling**: dezelfde Nederlandse tekst in een andere betekenis (bv. "Blad" als deurblad en als
  tafelblad) krijgt nu dezelfde vertaling. Komt dat voor, dan een sleutel met context (`'deur|Blad'`) – nog niet nodig.
- **Onderhoud**: een nieuwe vaste UI-tekst zonder vertaling laat `npm run vertaling` (en CI) falen.
- **Opmaak**: Engelse en Zweedse teksten zijn vaak langer; ballonnen en handleidingstappen opnieuw nalopen (fase 5).
