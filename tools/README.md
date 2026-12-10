# Review-gereedschap

Eenmalig: `npm install` (js-yaml, playwright, typescript) en `npx playwright install chromium` (de tools vallen terug op `PW_CHROMIUM` of `/opt/pw-browsers/chromium` als die browser ontbreekt).

| Commando | Wat |
|---|---|
| `node tools/check.mjs` | alle ontwerpen: standaard + 40 willekeurige instellingen, parallel (± 1,5 min) |
| `node tools/check.mjs kast dressoir -n 300` | gerichte sweep van enkele ontwerpen |
| `npm run snapshot` | elk ontwerp (standaard + 6 vaste instellingen) gelijk aan `tools/snapshot.json`? Moet na elke refactor gelijk blijven (± 35 s) |
| `npm run snapshot -- --bijwerken` | snapshot opnieuw vastleggen na een bewuste verandering; eigen commit, met de veranderde ontwerpen in het bericht |
| `node tools/snapshot.mjs --toon dressoir 0` | genormaliseerde uitvoer van één geval (0 = standaard), om het verschil met `main` te bekijken |
| `npm run typen` | typecontrole (JSDoc) op alle bestanden |
| `npm run lagen` | importeert elke module alleen uit dezelfde of een lagere laag, geen cycli, Bouwer-API in plaats van velden, geen functie boven 150 regels (lagen en uitzonderingen staan in `tools/lagen.mjs`) |
| `npm run vertaling` | elke vaste UI-tekst (HTML, `app/`, `uitvoer/`, galerij, ontwerpnamen) heeft een Engelse en Zweedse vertaling in `configurator/i18n/`, plaatshouders gelijk (ook in de sectie `model`) |
| `node tools/vertaalverzamel.mjs sv [-n 3] [ontwerp…] [--schrijf]` | bouwt de ontwerpen (formulier, tabs, tekeningen, handleiding) in die taal en toont de teksten uit het model zonder vertaling (± 6 min voor alles) |
| `node tools/beeld.mjs dressoir ["kolommen=4"]` | 3D vanuit 4 hoeken, werktekeningen, UI-test (alle velden, alle tabs gevuld, elke download niet leeg, geen console-fouten of 404's) → `tools/out/` |
| `node tools/review.mjs dressoir --variant "kolommen=4"` | alles achter elkaar, in de vaste volgorde |
| `node tools/nacorrectie.mjs` | welke ontwerpen nog op verbergSchroeven/verdubbelSchroeven leunen (doel: 0) |

Vaste volgorde bij elk nieuw of gewijzigd ontwerp: feedback eerst als guard in CLAUDE.md →
ontwerp opbouwen uit bouwstenen (`configurator/js/bouwstenen/`) → `review.mjs` → beelden bekijken
→ volledige `check.mjs` → commit.

De browser van de tools krijgt de locale `nl-NL` (de configurator volgt de taal van de browser); `TAAL=en` of `TAAL=sv`
voor een tool in een andere taal.

Webserver, browserstart en het lezen van URL-parameters (`a=1&b=2` → instellingen) zitten in `tools/server.mjs`;
`leesParams` komt uit `configurator/js/app/params.js` en is dezelfde functie als in de configurator.

## Overige rapporten

- `node tools/zicht.mjs [id …]` – schroefkoppen op de buitenomtrek (moet 0 zijn; bewuste uitzonderingen
  staan met reden in `TOEGESTAAN`).
- `node tools/langeschroeven.mjs [id …]` – schroeven die dwars door een hoge regel een plank vastzetten (controle 11,
  `controle.langeSchroef`; doel 0, zie CLAUDE.md "Geen schroeven dwars door een hoge regel").
- `node tools/handleiding.mjs <id> ["a=1&b=2"]` – montagehandleiding als PNG's + stappenlijst.
- `node tools/galerij.mjs [id …]` – galerijbeelden en `galerij/index.html` opnieuw maken.
- `node tools/handleidingcheck.mjs [id …]` – rendert alle montagehandleidingen en meldt elementen buiten de pagina of buiten het kader van een stap.
