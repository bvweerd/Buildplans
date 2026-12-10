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
| 2 | Teksten uit het model tonen via `t()` | formulier, meldingen, stuklijst, inkoop, werktekeningen (koppen, ballonnen, tabellen, notities), handleiding (stappen, ijzerwaren, notities), decimaalteken in `uitvoer/`. Al vertaalde uitvoer wordt gemarkeerd (`eenmaal`, `markeer`, `klaar`), zodat een ingekorte of samengevoegde tekst niet nog eens door `t()` gaat | ✅ |
| 3 | Vertalen | alle 5 417 teksten uit het model in het Engels en Zweeds (sectie `model` in `configurator/i18n/*.json`), woordenlijst met drie kolommen; `tools/vertaalverzamel.mjs` bouwt alle ontwerpen (formulier, tabs, tekeningen, handleiding) en toont wat nog ontbreekt: 0 per taal | ✅ |
| 4 | Samengestelde teksten bij de bron | waar fase 2 niet volstaat: melding met `code` + parameters, schroeflabel als delen; de Nederlandse tekst blijft gelijk (snapshot) | open |
| 5 | Controles | `npm run vertaling` (CI): vaste teksten, ook `t()`/`vt()` in `uitvoer/`, plaatshouders van alle secties; `vertaalverzamel.mjs` voor de modelteksten (± 6 min per taal, nog niet in CI); `handleidingcheck.mjs` past in nl/en/sv; `review.mjs`/`beeld.mjs` werken met `TAAL=` | deels |
| 6 | Engels als standaard live | pas mergen naar `main` als fase 2–3 de zichtbare teksten dekken; links met `?taal=nl` blijven werken | open |

## Let op

- **Een sleutel, één vertaling**: dezelfde Nederlandse tekst in een andere betekenis (bv. "Blad" als deurblad en als
  tafelblad) krijgt nu dezelfde vertaling. Komt dat voor, dan een sleutel met context (`'deur|Blad'`) – nog niet nodig.
- **Onderhoud**: een nieuwe vaste UI-tekst zonder vertaling laat `npm run vertaling` (en CI) falen.
- **Opmaak**: Engelse en Zweedse teksten zijn vaak langer; ballonnen en handleidingstappen opnieuw nalopen (fase 5).
