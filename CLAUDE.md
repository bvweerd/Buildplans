# Werkafspraken voor dit project

Bouwtekeningen en een webconfigurator voor eenvoudige meubels en tuinbouw van vurenhout, met standaardmaten van
Zweedse bouwmarkten (Byggmax, Bauhaus, Hornbach). Zie README.md en in `docs/`: `plan.md` (aanpak, techniek),
`open_work.md` (lopend werk en ideeën), `architectuur.md` (lagen, model, afspraken in de code). Taal van code, model en
documentatie: Nederlands. De UI is Engels (standaard), Nederlands en Zweeds naar de taal van de browser; de
Nederlandse tekst is de sleutel (`t()` uit `taal.js`, woordenboeken in `configurator/i18n/`, plan in
`docs/plan-vertaling.md`). Een nieuwe tekst in de UI krijgt meteen een Engelse en Zweedse vertaling (`npm run vertaling`);
een melding met een onderdeelnaam erin via `sjabloon('… {naam} …', { naam })` (`taal.js`), niet als template literal.

## Voorkeuren voor ontwerpen

1. **Massief vuren: planken en balken** (planhyvlat, konstruktionsvirke, trall). Plaatmateriaal (limfog, multiplex)
   alleen als optie, tenzij het ontwerp erom vraagt (achterwandje van een la). Bladen en legplanken: losse of
   verlijmde planken (`blad.js`); kasten: staanders + draaglatten + legplanken (`kast.js`, `massief`).
2. **Verzorgde uitstraling**: iets dat je zou willen kopen, geen basic frame.
   - Afgewerkte uiteinden: balkkoppen schuin of afgerond, regels evenwijdig aan schuine palen, stijlen haaks gelijk
     met de planken. Uitstekende regel- en balkkoppen onder 45° afschuinen, voorkant van armleuningen afschuinen
     (`afschuin: { richting, maat }` op `b.blok`; kleiner dan de afstand tot boutgaten, ≥ 4·d tot de kops).
   - Geen stompjes, zwevende delen of onlogische overstekken; diktes, overstekken en spleten consistent.
   - Typische details horen erbij: liggers in een wijnrek, armleuningen bij een schommelbank, korbelen bij een
     A-frame of pergola, invlieggat + ophanglat bij een nestkast, afdekrand bij een plantenbak, plint + bovenblad met
     overstek bij een kast, zichtbare haken als de naam "met haken" zegt.
3. **Technisch correct en veilig**: elk onderdeel ondersteund en vastgezet, krachten via bouten/schroeven naar de
   vloer of ophanging; geen onmogelijke geometrie (poten schuin door de zitting, kettingen door planken, overlap).
   Sterkte, doorbuiging, kantelen en randafstanden worden gecontroleerd (`analyse/`, `b.buiging`, `b.kantel`).
4. **Planken vullen het vlak helemaal**: volle planken, de laatste in de lengte gerept (`verdeelPlanken`,
   `verdeling`); nooit een lege strook, een legplank die niet tot de muur loopt of een onderplank met gaten
   (plantentrap-les). Aantallen (legplanken, deuren, sporten) gelijkmatig verdeeld; één legplank in het midden.
5. **Past een instelling niet**, pas hem dan aan met `b.aangepast(tekst)` (gele melding boven de 3D) of keur af met
   een rode melding; nooit stil terugzetten (berghok-deuren-les). Grenzen zó dat de keuzes zinvol blijven (bv.
   deurbreedte 350–1000 mm, zodat 3 én 4 deuren op 3 m kunnen).

## Werkvolgorde (verplicht)

1. **Feedback eerst als guard** hieronder vastleggen, en nagaan in welke andere ontwerpen hij geldt.
2. **Opbouwen uit bouwstenen** (`configurator/js/bouwstenen/`). Een constructie die in twee ontwerpen voorkomt, wordt
   een bouwsteen – geen kopie. Schrijf de bouwsteen eerst zó dat het referentieontwerp gelijk blijft (snapshot), zet
   daarna de andere ontwerpen erop als bewuste verandering. Bevestigen standaard **van binnenuit**, 2 schroeven per
   kruising; `verbergSchroeven`/`verdubbelSchroeven` (`analyse/correcties.js`) zijn alleen een vangnet.
   - `basis.js`: `assen` (lokaal u/v/z), `paneel` (staande/liggende planken die een vlak vullen), `laag` (bodem,
     legplank, blad, zitting), `hoekklos`, `hoeklatten` (kist, plantenbak), `vastzetten`, `verdeling`, `knip`, `schuinVlak`, `onderdeelOp`
   - `parameters.js` (`getal`, `maatKeuze`, `houtsoortParameter`/`HOUT_BUITEN`, `bevMatParameter`,
     `afwerkingParameter`, `schroefType`, `normParameter`/`kasNorm`: rekenbasis Eurocode of EN 13031-1 voor kassen), `blad.js`, `verdeel.js`, `kussens.js`, `verplaats.js`
   - `schoor.js` (schoor, korbeel), `deur.js` (kaderdeur, raamwerkdeur, kozijndeuren), `raam.js`, `dak.js`
     (dakbeschot, dakbedekking, druiprand), `deksel.js` (deksel, greepgat, scharnier), `frame.js` (regel, lattenbodem)
   - `boog.js` (gebogen ladderboog, rond of gotisch: buitenlat + klosjes + binnenlat over een mal, `boogVorm` voor de
     geometrie, klosjeslengte per segment, `boogAnalyse` voor een twee-/driescharnierboog met dwarslat en steunpalen)
   - `isolatie.js` (U-waarde van ramen, deuren en kozijnen: `uLagen`, `uHout`, `uGewogen`, `meldU`)
3. **`node tools/review.mjs <id> [--variant "a=1&b=2"]`**: controle + gerichte sweep (300 instellingen), 3D vanuit 4
   hoeken, werktekeningen en UI-test (`tools/out/<id>/`). Bekijk de beelden zelf.
4. **Vóór elke commit schoon** (ook in CI; los draaien, niet door een pijp):
   `npm run check` (alle ontwerpen × 40 instellingen), `npm run snapshot`, `npm run typen`, `npm run lagen`,
   `npm run vertaling`; bij
   wijzigingen aan de handleiding ook `node tools/handleidingcheck.mjs` (en met `TAAL=en` en `TAAL=sv`). Bij de standaardinstelling telt elke rode
   melding (ook sterkte/kantelen) en elke gele "aangepast" (de standaard moet kloppen zonder aanpassing); in de sweep tellen controlefouten, excepties en niet-koopbaar materiaal.
   Verandert een ontwerp bewust: eerst de codecommit, dan `npm run snapshot -- --bijwerken` in een eigen commit met
   de veranderde ontwerpen in het bericht. Verschil onderzoeken: `node tools/snapshot.mjs --toon <id> <geval>`.
5. Commit + push. `main` is de live site (GitHub Pages); refactorbranches worden door de gebruiker samengevoegd.

## Review bij elk nieuw of gewijzigd ontwerp (verplicht)

1. **Automatisch**: sweep zonder excepties; controlefouten alleen bij instellingen die het ontwerp zelf afkeurt.
2. **3D vanuit vier hoeken** bij de standaardinstelling en uitersten, als koper/vakman: ontbreekt er iets (invlieggat,
   ophanglat, overstek, afdekrand, greep, scharnierkant)? Lopen planken door tot waar ze moeten? Ligt iets los of
   steekt het uit? Een fout die je ziet is een fout, ook als de controle groen is.
3. **Online vergelijken** met hetzelfde meubel (Byggmax, Bauhaus, IKEA, byggbeskrivning); gangbare details overnemen,
   alleen bewust afwijken (met uitleg).
4. **Tekeningen in de UI zelf** (niet alleen de SVG's): aanzichten, maatvoering, ballonnen, leesbaarheid, bladen niet
   samengedrukt, niets buiten het blad. Elke samenstelling die je los in elkaar zet (deur, deksel, legplank met
   klosjes, A-frame, zijframe) krijgt een deeltekening via `b.begin(naam)`/`b.eind()`.
5. **UI-test in de browser**: elke keuzelijst en de uitersten van de schuifjes; de preview wordt nooit leeg en
   verandert zichtbaar; geen console-fouten. Ook in het Engels en Zweeds (`?taal=en`, `TAAL=en` voor de tools): past
   de langere tekst?
6. **Technisch**: krachtsoverdracht, bevestiging, stabiliteit en bouwvolgorde nalopen alsof je het zelf bouwt.
7. Elke opmerking van de opdrachtgever over één ontwerp ook op alle andere ontwerpen nalopen.

Meld in de samenvatting wat de review vond en wat je aanpaste.

## Guards: lessen uit eerdere feedback

Elke regel komt uit feedback van de opdrachtgever; loop ze na vóór je een ontwerp oplevert. `[auto]` = gecontroleerd
door `analyse/controle.js` (regelnummer erbij) of een tool.

**Bevestiging**
- [auto, regel 6] **Minstens 2 schroeven per kruising** bij planken ≥ 70 mm breed; ontwerp zelf al met 2.
- [auto, regel 11] **Geen schroeven dwars door een hoge regel**: een plank van onderaf vastzetten gaat door een regel
  van hooguit ± 70 mm (schroef ± 100 mm). Bij een hogere regel (45 × 145 onder een zitting) een doorlopend hoekbalkje
  tegen de regel, bovenkant gelijk, korte schroeven van onderaf door het balkje; boven een poot schuin vanuit de poot.
  Bouwsteen `hoekbalkje` (`basis.js`), gangbare maten rond 30 mm: buiten geïmpregneerde läkt 28 × 45 liggend (28 hoog),
  binnen geschaafd grenen 21 × 33 rechtop. Eén doorlopend balkje per regel/zarge, geen losse klosjes per plank
  (stoel-les). Nooit 160 mm door een balk om een plank vast te zetten (boomrondbank-hoekbalkje-les). Lijst:
  `node tools/langeschroeven.mjs` (leeg; de controle is een `fout`, ook in de sweep).
- [auto] **Geen schroefkoppen in zichtvlakken** (bovenkant blad/zitting/armleuning/legplank, voorkant rugleuning):
  schroef vanaf de niet-zichtzijde, punt ≥ 5 mm onder het zichtvlak. Zichtdelen krijgen `zicht: 'boven' | 'voor'`
  op `b.blok`/`b.deel`/`b.plaat` (`bouwBlad` en `deksel` doen dat zelf, `laag`/`paneel` geven het door); zonder `zicht`
  geen zichtvlak.
  `verbergSchroeven` draait schroeven om of zet een klos naast de regel.
- **Hoekbalkjes i.p.v. zichtbare schroeven of pocket holes**: planken van een zichtzijde (voorkant, zijkant, wand,
  deur) van binnenuit door een hoekbalkje, regel of paal (`paneel`, `hoekklos`). Geen pocket holes in massief
  meubels. Balkjes niet zichtbaar op een bodem of legplank: onderaan liever van onderaf door de regel (dressoir-les).
  **Uitzondering keuken**: keukenkasten van plaat (`keukenkast.js`) mogen pocket holes + lijm, alleen in de verborgen
  kant (onderkant bodem en vaste planken, bovenkant binders/bovenblad); de onderkant van een bovenkast en de fronten
  blijven gedeuveld. Deuvels als keuze ernaast (keuken-les).
- [auto, regel 7] **Elk onderdeel zit ergens aan vast** (schroef/bout, verlijmd, lijmnaad of muurgat), ook
  randplanken, dakplanken over de achterwand, hoekstukjes en schoren. Valt een randplank half op een regel: schroef
  naar de overlap schuiven of met de buurman verlijmen (insectenhotel-les).
- [auto] **Lijm staat op de tekening** (groene lijmnaad): `verlijmd: true` op het deel, "+ lijm" in het schroeflabel,
  verstek/pen-in-gat via `b.lijmLijn(p1, p2)`. Elke `b.lijmen(n)` hoort bij zo'n zichtbare lijmnaad.
- [auto] **Rabat en potdekselwerk werken**: één schroef per stijl in de dikke onderkant, ± 25 mm boven de zichtbare
  onderrand (door één plank), nooit door de overlap; zulke planken krijgen `werkt: true`. Scharnieren nooit op de
  schuine kant van rabat: paumelles op de kant van de deur of een vlakke klamp (rabat-les).

**Constructie**
- Schuine delen (rugleuning) niet als poot onder de zitting door: verticale poot + aparte schuine rugstijl
  (tuinbank-les). Een schuine rugstijl eindigt gelijk met de onderkant van de zitregel, niet eronder door.
- **Schuine stukken passen in de hoek**: een schoor ligt met beide vlakken volledig aan (twee zaagsneden per eind,
  geen punt of vrije neus); Z-deuren met een kader (stijlen, regels onder/[midden/]boven, schoren van hoek tot hoek,
  bouwsteen `schoor`); korbelen haaks op paal én balk (`korbeel`). Een schoor breder dan de balk (onder een tafel):
  verticale snede over de volle balkhoogte + horizontale snede gelijk met de onder-/bovenkant (`knip`;
  kraftskiva-les).
- A-frames, hoge stellingen, hoogslapers en stapelbedden: korbelen/schoren in beide richtingen (een dicht kopschot
  telt als schijf) – hoogslaper-les.
- **Knieruimte onder tafels**: geen dwarsregel halverwege onder het blad; het blad rust op regels bij de poten en een
  langsbalk op z'n kant in het midden, schoren naast die balk (picknicktafel-les). Tafels > 1,6 m overspanning: een
  extra frame in het midden, niet steeds dikkere planken.
- Ophanging zoals in de praktijk: kettingen aan het zitframe (oogbout door de regel) en dóór de armleuning; achter-oog
  hoger dan voor (schommelbank-les). Elk gat (oogbout, kettingdoorvoer, kabelgat) via `b.gat(...)` op de tekening.
- **Armleuning die buiten de poot uitsteekt** rust op een armsteun: korbeel 45° (brede arm, Adirondack) of een steun
  met 45° schuine onderkant (smalle arm) – geen recht blokje eronder (loungestoel-les).
- **Banken**: rugleuning schuin (instelbaar, ± 12°); armleuningkasten lopen tot achter door, zitting en rug ertussen;
  armleuning en rug met afdekplank (hoekbank-les). Rugleuning aan de kant waar je rug zit (boomrondbank: tegen de
  stam, met groeiruimte) – boomrondbank-les.
- **Rugplanken vóór de stijlen, van achteren geschroefd**: rugplanken lopen vóór de rugstijl of rugklamp langs (bij een
  boombank in verstek op de hoeklijn, zoals de zitting) en worden van achteren door de klamp geschroefd – geen deuvels
  in de kopse kant (buiten zwak), geen planken tussen de stijlen geklemd. Poot en regel: de poot náást de regel met
  bouten, niet een lange schroef in de kopse kant van de poot (rugleuning-les). Ook in een zitframe: palen náást de
  langsregels met slotbouten M10, kop- en dwarsregels als T-verbinding met schroeven ≤ 100 mm, frames onderling met
  een bout door de palen; onder deksels ligt de voorkant een klamphoogte lager, zodat elke dekselplank op een klamp
  zit (hoekloungebank-les).
- **Kasten als romp**: zijkant begint even laag als de voorkant (onderregel); bodem en bovenblad lopen door; tussen
  de vakken een dichte tussenwand; deuren werken bij elk aantal kolommen (dressoir-les). **Open kast**: bovenin een
  voorregel tussen de staanders, gelijk met de voorkant, per vak aansluitend op staander én tussenwand (tvmeubel-les); draaglatten 8 mm terug en voor-onder afgeschuind
  (nachtkastje-les). Het bovenblad steekt ook vóór opdekdeuren uit.
- **Kisten als meubel, geen krat**: geen kopse kanten van wandplanken in zicht – hoeklat over de hoek (gelijk met de
  wand) en een plint rondom in verstek, beide van binnenuit door hoekpaal/bodemregel geschroefd; het deksel steekt
  voorbij plint en hoeklatten uit (kist-les).
- **Wanden zijn dicht tot onder het deksel of dak**: bij een schuine bovenkant loopt de bovenste wandplank schuin
  mee; ventilatie uit de spleten, niet uit een gat onder het deksel (containerberging-les).
- **Daken buiten**: dakleer/shingles op het beschot en een druiprand langs de randen (`dak.js`); kleine daken
  (vogelhuisje, insectenhotel) een strook dakleer, rondom omgevouwen. Een zadeldak sluit op de nok (de ene helft loopt door over de
  andere).
- **Plantenbakken krijgen een voering**: EPDM uit één stuk, hoeken gevouwen, over de bovenkant van de wand en daar
  om de 150 mm vastgezet (onder de afdekrand); verhoogde bak: bodem + wanden met afwateringsgaatjes, op de grond
  alleen de wanden (plantenbak-les).
- **Draaiende delen** (rugregel, steunarm, klaparm) krijgen een ronde kop om de bout met ≥ 4·d hout langs de vezel;
  afschuinen alleen aan de vrije kant (`afschuin: { richting: [0, -1, -1] }` = één hoek). Latwerk krijgt een
  afdeklijst over de latuiteinden. Losse bladplanken: een paar mm tekort over de spleten verdelen, nooit een strook
  rippen of een plank laten wegvallen. Controle: `node tools/closeup.mjs <id …>` (afwerkings-les).
- **Gebouwen (tuinhuis, friggebod) zoals een timmerman ze bouwt**: poeren onder randbalken, vloerbalken h.o.h. ≤ 600;
  wanden onderregel + stijlen h.o.h. 600 + bovenregel; elke opening hoofdstijl + kreupelstijl en een dubbele
  overligger op zijn kant (raam: borstweringsregel + kortlingen); spanten = twee sparren + bindbalk; gevelplanken
  geschroefd in het hout dat er echt achter zit; topgevel tot onder de råspont, windveer erover, opvulregel in het
  overstek; kozijnen uit `kozijn.js`/`deur.js`/`raam.js` via `verplaatst`, nooit opnieuw getekend. Friggebod: ≤ 15 m²
  en nok ≤ 3,0 m in de standaardinstelling (tuinhuis-les).
- **Gebogen bogen zoals de bouwer ze maakt** (tunnelkas): een ladderboog – lat, klosjes, lat – geen veelvoudig
  laminaat; latten gerept uit 45 × 95 en over een mal gebogen, naden verspringend en altijd op een klosje. Een ladder
  bezwijkt op afschuiving tussen de klosjes (Vierendeel): klosjes hoger voor buiging, langer (minder vrije lat) voor
  dwarskracht – per segment, kort waar de dwarskracht klein is – en pas daarna de bogen dichter (`tunnelkas/constructie.js`).
  Klosjes 45 × 45 (± 2× de latdikte, geen stukjes lat), recht en dus niet langer dan de bocht toelaat: pijl l²/8r ≤ 1 mm
  (± 150 bij r 2,9 m), geen massieve klos over een heel segment – lange-klos-les; latten uit twee verlijmde lagen als één laag het niet of alleen
  op de grens haalt (klosjes in elk segment) – minder bogen; boogafstand uit een standaard kanaalplaat (2100 over 2/3/4 vakken), lengte in hele
  platen; weinig knoppen – het systeem (vrij, dwarslat, steunrijen) kiest het ontwerp (tunnelkas-reductie-les).
  Eén laag mag ook als hij het alleen met klosjes in elk segment haalt; keuze "latten: verlijmd waar nodig / één laag";
  de info toont de sterkte (% van wat de norm vraagt; 100 % = precies genoeg) – geen "benutting", dat is lastig te lezen; boogafstand en minimale sterkte (% van wat de norm vraagt, 70–200; onder 100 % een 'let op': eigen risico) zijn instelbaar,
  zodat de koper zelf zijn reserve kiest (de veiligheidsfactoren blijven) – overdimensionering-les. Rekenbasis is een keuze: Eurocode (50 jaar, standaard) of EN 13031-1 kas B15/B5 (kortere levensduur: minder sneeuw/wind, KFI op γ; B5 alleen tijdelijk, met 'let op'); een kas met stijve bekleding (kanaalplaat, glas) is klasse A15 (doorbuiging blijft getoetst) – EN 13031-1-les. Dwarslat op ± 2 m of vrije ruimte is een keuze (hoofdruimte tegen minder bogen/poeren; gotisch standaard met). Te veel
  trek voor 3 schroeven in het klosje: een dubbele dwarslat aan beide kanten van de boog met slotbouten M10 door het
  klosje (150 lang), doorlopend tot net onder de buitenkant voor ≥ 7·d hout voorbij de bout (dwarslat-les).
  Gevelfolie zit vast zoals op een houten kader: geklemd onder latten (gerept als de booglatten, om de ± 300 mm
  geschroefd) – op de eindboog op de buitenkant, plat over de bocht gebogen (op de gevelkant zou hij op zijn kant moeten
  buigen), recht langs voetregel, buitenste deurpost (vrij van de opengaande deur), bovendorpel/kopregel (vrij van de
  scharnieren) en binnen op deur- en luikkader; klemprofiel + zigzagveer alleen langs syll en klemregel (gevelfolie-les).
  Onder folie of plaat steekt niets boven het boogvlak uit: een klemregel ligt tússen de bogen, buitenkant gelijk met
  de boog, schuin van binnenuit in het klosje geschroefd – anders komt de folie los en klappert hij (klemregel-les).
  Gevelplaten: naden op een gevelstijl; deurblad ≤ een halve plaat. Een syll eindigt gelijk met de eindboog: past daar geen bout
  (≥ 4·d van de kopse kant), dan elk een eigen hoekanker op de poer – geen stompje om de bout te redden (syll-les).
  Funderingsankers zijn koopbare hoekankers 90 × 90 × 40/65 met een betonschroef, geen Hestraplattan-set; ook bij de
  houtskeletkas: poeren onder elke stijl (of een band) en een hoekanker aan de binnenkant van stijl + voetregel. Draagt hij
  de volle sneeuwlast niet, dan een duidelijke melding "sneeuw vegen / folie eraf" i.p.v. stil een zwaardere boog
  (tunnelkas-les).
- **Kanaalplaat op de maat van de plaat**: spanten/bogen staan zo dat hele koopbare platen passen, de naad op een
  spant. Kas: 16 mm is 1050 breed, naad 20 mm → spanten om de 1070 (hele plaat) of 535 (gehalveerd), eindvak
  plaatbreedte − 28,5 (plaat over de gevelplaat), lengte in hele platen; tunnelkas: 2100 over 2/3/4 vakken. Haalt de
  bovenregel de spatkracht niet over twee vakken, dan een dwarsverbinding op elk spant (kanaalplaat-les).
- **Thuis te maken**: alleen bouwmarktmaterialen en gewoon gereedschap – geen honingraatvulling of persmallen. Vlakke
  deur: raamwerk + ribben om de ≤ 200 mm onder het hardboard, of EPS/PIR 30 mm tussen ribben om de ≤ 600 mm met
  opschuimende PU-lijm; plaat ≤ 2 mm kier per kant in het raamwerk (vlakke-deur-les).

**IJzerwaren, deuren en kozijnen**
- [auto] **IJzerwaren met positie** (scharnier, slot, greep, hoekijzer, wiel, haak, oogbout, sluiting) via
  `b.beslag`/`b.hoekijzer`/`b.muuranker`: in 3D, in de bestellijst en gemaat op het onderdeel. `b.artikel` alleen
  voor losse waren zonder vaste plek (ketting, dakleer, lijm) – ijzerwaren-les.
- **Hoekijzers alleen als verborgen of bouwbeslag** (muuranker, stormanker/takstolsankare, plankdrager, verborgen
  achter een wand), niet als constructieve verbinding in zicht: balk op paal met een dubbele balk + slotbouten (of
  inkeping + bout), korbelen geschroefd of gebout, meubelverbindingen halfhouts/deuvels/bouten, een staander in een
  regelwerk van onderaf door de onderregel (hoekijzer-les 2).
- [auto, regel 10] **IJzerwaren liggen helemaal op hout**: niets naast het meubel in de lucht; hoekijzer aan de
  binnenkant van het laatste spant/de laatste regel; muuranker-blad nooit langer dan het deel diep is (anders
  hoekijzer 40) – hoekijzer-les.
- [auto] **Muurankers onzichtbaar**: `b.muuranker` zet het hoekijzer onder het bovenste deel tegen de muur (staand been
  tegen de muur of de binnenkant van achterwand/achterregel), niet als zwart lipje boven op de kast; alleen als dat
  nergens past op de bovenkant (muuranker-les).
- [auto] **Scharnieren van één deur/deksel/raam op één draaias** (`draaias`, `pen` bij `b.beslag`), elk op een
  klamp/regel: een Z-deur met drie scharnieren krijgt drie klampen over de volle breedte met een schoor tussen elk
  paar (berghokdeur-les). **Beide bladen zitten vast**: het korte blad op een vast deel in hetzelfde vlak
  (aanslagstijl, hoekplank, tussenstijl); een deur loopt dus nooit tot een rand waar niets is (berghok-scharnier-les).
- [auto, regel 9] **Wat open moet, kun je vastpakken**: greep, kruk, knop, sluiting of handgat (`greepgat`: 2× Ø30,
  ertussen uitzagen) – handvat-les.
- **Een deur met slot krijgt een slotkast**: insteekslot als cassette in de slotkant (kast 180 × 16, ± 80 diep,
  doornmaat 50, voorplaat ingelaten), krukgat Ø20, bij buitendeuren een cilindergat 72 mm onder de kruk, sluitplaat in
  de karm; de slotstijl is breed genoeg (slot-les). Schuren en bergingen zonder kozijnslot: overval + hangslot of
  grendel.
- **Kozijnen zoals in de praktijk** (Nordiska Fönster, Bauhaus, Hus AMA): karm 20 mm kleiner dan het gat; kilparen
  (binnen + buiten) met de karmskruv ernaast – scharnierkant bij de scharnieren, slotkant ook bij de sluitplaat,
  > 1200 breed ook boven in het midden; raam op bärklossar 75 mm van de hoeken (en onder een middenpost); voeg met
  drevremsa, binnen dampdicht afkitten (geen fogskum); foder dekt karm + voeg; waterslag ≥ 14° en 40 mm voorbij het
  foder; droppbleck boven buitendeur/raam (kozijn-les). Raamhout voor isolatieglas gelamineerd (2 × 45 × 70 verlijmd, 90 diep), glas op glasblokjes
  (draagblokjes onder aan de scharnierkant, boven aan de slotkant); ramen en buitendeuren tonen hun U-waarde
  (`isolatie.js`), boven 1,2 W/m²K (BBR) een info-melding (isolatie-les).

**Handleiding**
- [auto] **Laat zien hoe je het maakt**: elke samenstelling in deelstappen per soort onderdeel, ijzerwaren getekend en
  geteld in een eigen stap – `uitvoer/handleiding.js` doet dit vanuit `b.begin`/`b.eind` en `b.beslag`; controleer de
  tab Handleiding (berghok-handleiding-les).
- [auto] **Past op de pagina**: niets buiten het blad of het kader, niets stil weggelaten – `node
  tools/handleidingcheck.mjs` (± 2 min) na elke wijziging aan de handleiding of aan stappen/samenstellingen.

## Techniek

- Statische webapp zonder build in `configurator/` (ES-modules, three.js en js-yaml via importmap). Lokaal:
  `python3 -m http.server` in de hoofdmap. Catalogus (maten, prijzen) in `catalogus/*.yaml`.
- Lagen met één richting (`npm run lagen`): `kern/` (`geo.js` → `catalogus.js` → `model.js` met de Bouwer) →
  `bouwstenen/` → `ontwerpen/` → `analyse/` (`correcties`, `controle`, `stabiliteit`, `lijsten`, `verkoop`) → `bereken.js`
  → `uitvoer/` (`svg`, `aanzicht`, `tekening2d`, `handleiding`, `viewer3d`) → `app/`. Geometrie (`binnen`,
  `omhullende`, `knip`, vectoren) altijd uit `kern/geo.js`.
- Ontwerpen in `configurator/js/ontwerpen/`, geregistreerd in `index.js`: één ontwerp → default export, een familie
  → `export const ontwerpen = [...]`; grote ontwerpen als map (`overkapping/`, `kas/`). Varianten in `varianten.js`.
- Onderdelen zijn convexe veelhoeken die worden geëxtrudeerd (`b.blok`, `b.deel`, `b.plaat`). Bouwer-API verder:
  `b.schroef`/`b.bout`, `b.beslag`, `b.begin`/`b.eind`, `b.melding(type, tekst, code)`, `b.aangepast`,
  `b.kantel`, `b.buiging`, `b.lijmen`, `b.afbreken`. Vorm van het model: `configurator/js/typen.d.ts`.
- Architectuur, conventies (`rol`, `zicht`, `code`) en wat nog openstaat: [docs/architectuur.md](docs/architectuur.md).
  Grote ontwerpen als map met een functie per bouwdeel; `npm run lagen` keurt functies boven 150 regels af.
