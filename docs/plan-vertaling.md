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
| 4 | Samengestelde teksten bij de bron | `sjabloon(nl, vars)` uit `taal.js`: geeft de Nederlandse tekst precies als een template literal (snapshot gelijk) en onthoudt het sjabloon; `t()` probeert eerst de gewone weg (geheel of in delen, behoudt bv. meervoud), en anders het sjabloon met los vertaalde delen. Gebruikt voor sterktemeldingen (`b.buiging`) en controlemeldingen met onderdeelnamen (`controle.js`); het gatlabel in de tekening via een `vt()`-sjabloon; lange opsommingen van korte delen worden ook op komma's gesplitst | ✅ |
| 5 | Controles | `npm run vertaling` (CI): vaste teksten, ook `t()`/`vt()` in `uitvoer/`, plaatshouders van alle secties; `vertaalverzamel.mjs <taal> -n 10 --streng` in CI (matrix en/sv, ± 7 min per taal); `TAAL=en\|sv node tools/handleidingcheck.mjs`: alle 115 handleidingen passen ook in het Engels en Zweeds; `review.mjs`/`beeld.mjs` werken met `TAAL=`; taalreview en/sv (± 140 correcties) | ✅ |
| 6 | Engels als standaard live | pas mergen naar `main` als fase 2–3 de zichtbare teksten dekken; links met `?taal=nl` blijven werken | open |

## Let op

- **Een sleutel, één vertaling**: dezelfde Nederlandse tekst in een andere betekenis (bv. "Blad" als deurblad en als
  tafelblad) krijgt nu dezelfde vertaling. Komt dat voor, dan een sleutel met context (`'deur|Blad'`) – nog niet nodig.
- **Onderhoud**: een nieuwe vaste UI-tekst zonder vertaling laat `npm run vertaling` (en CI) falen.
- **Opmaak**: Engelse en Zweedse teksten zijn vaak langer; na een wijziging aan de handleiding ook `TAAL=en` en `TAAL=sv` draaien.
- **Sjablonen**: een nieuwe melding met een onderdeelnaam of een ander vrij deel erin maak je met `sjabloon('… {naam} …', { naam })`, niet met een template literal; dan is één sleutel genoeg voor elke naam. Een vast sjabloon kent geen meervoud: een meervoudsnaam (`Latten`) met een eigen hele vertaling gaat voor.
