# Plan: bouwtekeningen voor eenvoudige houten meubels (Zweden)

## 1. Doel

Een eigen, groeiende bibliotheek van bouwtekeningen voor eenvoudige meubels van
vurenhout (Zweeds: *gran*) en grenen (*furu*), voor binnen en buiten. Elk ontwerp
levert:

| Uitvoer | Formaat | Waarvoor |
|---|---|---|
| **3D-model** | viewer in de browser + GLB/OBJ/PNG | Ronddraaien, explosietekening, laten zien |
| **2D-werktekening** | A3: PDF (afdrukken) + SVG | Aanzichten met maten, op papier mee de werkplaats in |
| **Onderdelentekeningen** | PDF | Per onderdeel: lengte, verstekhoeken, boorgaten |
| **Zaaglijst** | CSV + tabel op de tekening | Wat er uit welke plank komt |
| **Inkooplijst** | CSV + tabel | Hout, bevestigingsmiddelen en afwerking, met verpakkingsgroottes en prijsindicatie |
| **Bevestiging** | tabel + tekening | Schroeven/bouten (type, maat, RVS/verzinkt), boorgaten met positie en Ø, voorboren |
| **Montagestappen** | tekst | Bouwvolgorde |

Alles komt uit **één parametrisch bronbestand per meubel** en is in te stellen in
een **webconfigurator** (schuifjes voor de maten). Verander je de lengte van de
picknicktafel van 1800 naar 2100 mm, dan worden het 3D-model, de tekeningen, de
zaaglijst, de bevestigingsmiddelen en de kosten direct opnieuw berekend.

## 2. Uitgangspunten en ontwerpregels

1. **Alleen standaardmaten uit Zweedse bouwmarkten.** De maten staan in
   `catalogus/virke_se.yaml`. Een ontwerp mag alleen doorsneden uit die
   catalogus gebruiken. Het script geeft een fout als dat niet zo is.
2. **Bij voorkeur alleen afkorten.** Standaardbreedtes heel laten scheelt
   werk en afval. Een tafelzaag is aanwezig, dus rippen mag als het
   ontwerp erom vraagt; dat staat dan expliciet op de tekening.
3. **Maten in millimeters.** Op de tekeningen staan alleen echte (gehyvelde)
   maten, dus 45×95 en niet "2×4". Teken volgens de Europese projectiemethode
   (*first angle*, ISO 128 / SS-ISO).
4. **Buiten:**
   - óf **tryckimpregnerat** hout (klasse NTR/AB voor boven de grond, NTR/A voor
     contact met de grond),
   - óf onbehandeld gran met lijnolie of **Falu Rödfärg**/lijnoliefverf, en
     hout dat niet direct op de grond staat (voetjes, *plintar*).
   - Schroeven en bouten van RVS (A2/A4) of thermisch verzinkt.
5. **Binnen:** hyvlat furu/gran, limfogskiva (verlijmd paneel) of plywood.
6. **Verbindingen passend bij het gereedschap.** Beschikbaar: accuboor,
   afkort-/verstekzaag, cirkel-/tafelzaag en bovenfrees. Gebruik schroeven (van
   binnenuit of van onderaf, met hoekbalkjes), slotbouten (*slottbult* M8/M10),
   hoekijzers en deuvels; geen pocket holes. Rippen (in de lengte zagen),
   sponningen en sleuven mogen. Pen-gat alleen bij gevorderde ontwerpen.
   Vuistregels: [verbindingen.md](verbindingen.md); ontwerpregels: CLAUDE.md.
7. **Ergonomische standaardmaten** staan in [ergonomie.md](ergonomie.md):
   zithoogte 430–450 mm, tafelhoogte 720–750 mm, loungezit 350–400 mm, enzovoort.

## 3. Gereedschap (software): webconfigurator

**Keuze: een webconfigurator in de browser** (HTML + JavaScript, three.js voor
3D, geen build-stap). Geen installatie, werkt op laptop, tablet en telefoon in de
werkplaats, en is gratis te hosten via GitHub Pages. STEP-export (FreeCAD/Fusion)
kan later met OpenCascade.js; GLB/OBJ werken al.

**Hoe het werkt:**

```
catalogus/*.yaml  ──►  ontwerp (parametrisch JS)  ──►  model (onderdelen + bevestiging)
                                                        │
          ┌──────────────┬──────────────┬──────────────┼──────────────┬─────────────┐
          ▼              ▼              ▼              ▼              ▼             ▼
       3D-viewer     Werktekening   Zaaglijst +   Bevestigings-   Afwerking    Kosten-
      (+GLB/OBJ)     A3 (SVG/PDF)   zaagplan      middelen        (liters)     raming
```

- **Onderdeel = vlakke contour × dikte.** Rechte balken, schuin afgekorte poten
  (parallellogram) en platen gebruiken hetzelfde model. Elk onderdeel heeft een
  zaaglengte (punt tot punt) en afkorthoeken.
- **Catalogus-controle:** een ontwerp vraagt doorsneden op ("45x95"). Bestaat
  de maat niet voor de gekozen houtsoort, dan geeft de configurator een
  foutmelding met alternatieven.
- **Zaagplan:** first-fit-decreasing over alle standaardlengtes (1,8–5,4 m),
  met zaagsnede (3 mm) en afkortverlies (10 mm). De goedkoopste combinatie
  wint.
- **Bevestiging:** een ontwerp plaatst bouten en schroeven op 3D-posities. De
  configurator kiest de lengte uit de catalogus volgens de regel "inslag ≥
  max(8·d, dikte)" en "bout = klemlengte + 12 mm". Daarna telt hij alles op,
  rondt af op verpakkingsgroottes, berekent de prijs, en zet de boorgaten
  (met maten) op de onderdelentekening.
- **Afwerking:** het oppervlak wordt uit het 3D-model berekend, daarna liters ×
  lagen per product, en verpakkingen.
- **Configuratie in de URL:** elke instelling staat in de link, zodat je die
  kunt bewaren of delen.
- **Beheer:** de verkoopprijs (uurtarief, opslag, tijdschatting) is verborgen; aan met `configurator/?beheer=aan`
  (uit: `?beheer=uit`). Geen echte beveiliging: de site is statisch.

**Tekenregels in de werktekening:**
- Blad 1: voor-, zij- en bovenaanzicht (Europese projectie, één schaal), maatlijnen, isometrie met positienummers, titelblok.
- Blad 2+: per onderdeel een detail met lengte, breedte, afkorthoeken, boorgaten (Ø en positie) en schroefposities, plus de stuklijst en de bevestigingslijst.
- Laatste blad: zaagplan per plank, inkooplijst, kostenraming en montagestappen.

## 4. Mappenstructuur

Analyse, lagen en stand van de refactor: [architectuur-herontwerp.md](architectuur-herontwerp.md).

```
Buildplans/
├── index.html                 ← doorverwijzing naar de configurator (GitHub Pages)
├── README.md · CLAUDE.md · LICENSE
├── catalogus/                 ← virke_se, bevestiging_se, afwerking_se (.yaml): maten, lengtes, prijzen
├── docs/                      ← plan, open_work, architectuur, ergonomie, verbindingen, woordenlijst NL↔SV
├── galerij/                   ← galerij met een beeld per ontwerp (node tools/galerij.mjs)
├── tools/                     ← check, snapshot, lagen, review, handleidingcheck, langeschroeven, … (zie tools/README.md)
└── configurator/
    ├── index.html · css/
    └── js/
        ├── kern/              ← geo (vectoren, binnen, knip), catalogus, model (Bouwer-API), beslagvorm
        ├── bouwstenen/        ← basis, parameters, blad, verdeel, schoor, deur, raam, dak, deksel, frame, …
        ├── ontwerpen/         ← index.js (register), één bestand per ontwerp of familie, mappen voor grote ontwerpen
        ├── analyse/           ← correcties, controle, stabiliteit
        ├── lijsten.js         ← stuklijst, zaagplan, bevestiging, afwerking, kosten
        ├── bereken.js         ← ontwerp → model → correcties → controle → lijsten
        ├── uitvoer/           ← svg, aanzicht, tekening2d (A3/A4-werktekeningen), handleiding, viewer3d
        ├── app/               ← start, staat, formulier, downloads, tabs/*.js
        └── typen.d.ts         ← vorm van het model (Deel, Bevestiging, Ontwerp, …)
```

## 5. Een nieuw ontwerp toevoegen

1. Kopieer een vergelijkbaar ontwerp (bv. `configurator/js/ontwerpen/bijzettafel.js`) of voeg het toe aan het
   familiebestand waar het in de galerij bij hoort. Bouw zoveel mogelijk uit `bouwstenen/` (CLAUDE.md, Werkvolgorde).
2. Pas `parameters` aan. Dat zijn de schuifjes en keuzes in de configurator,
   met min, max en stap.
3. Schrijf `bouw(p, b)` met de Bouwer-API:
   - `b.blok({naam, doorsnede:'45x95', min:[x,y,z], max:[x,y,z]})` maakt een recht onderdeel.
   - `b.deel({naam, doorsnede, poly:[...4 punten], n, as, lengte, hoekA, hoekB})` maakt een schuin onderdeel.
   - `b.plaat({naam, soort:'limfog_furu', dikte:18, min, max})` maakt een plaat.
   - `bouwBlad(b, p, {x0,x1,y0,y1,z})` (uit `blad.js`, met `...bladParameters({...})`) maakt een blad als plaat, losse planken of verlijmd.
   - `b.blok({..., rip: 87})` maakt een plank die in de lengte op breedte gezaagd (geript) wordt.
   - `b.bout({pos, dir, klem})` en `b.schroef({pos, dir, door, ontvang, type})` plaatsen bevestigingsmiddelen.
   - `b.maat('voor'|'zij'|'boven', p1, p2, 'h'|'v', zijde, niveau)` zet een maatlijn op de tekening.
   - `b.melding('fout'|'let op'|'info', tekst, code)`, `b.aangepast(tekst)`, `b.infoRegel(label, waarde)` en `b.stap(tekst)` zorgen voor meldingen, informatie en montagestappen.
   - `b.begin(naam, toelichting)` … `b.eind()` markeert een samenstelling (deeltekening, eigen stap in de handleiding).
4. Registreer het ontwerp in `ontwerpen/index.js` en draai de controles (`npm run check`, `npm run snapshot -- --bijwerken`
   in een eigen commit, `npm run typen`, `npm run lagen`) en `node tools/review.mjs <id>`.

## 6. Normen voor de tekeningen

- **Blad:** A3 liggend voor het geheel, A4 voor onderdeeldetails.
- **Aanzichten:** vooraanzicht, zijaanzicht en bovenaanzicht (first angle) plus
  een isometrie. Schaal 1:10 of 1:5, kleine onderdelen 1:2.
- **Maatvoering:** de totaalmaten, de positie van elk onderdeel vanaf één
  referentiehoek (*ketting- of basismaatvoering*), en de hoeken in graden.
- **Onderdelen:** een positienummer in een cirkel, dat terugkomt in de
  stuklijst (pos., aantal, doorsnede, lengte, hoek A/B, opmerking).
- **Titelblok:** naam, versie (git-hash), datum, schaal, houtsoort/klasse,
  ontwerper.
- **Nerfrichting** van panelen aangeven met een pijl.
- **Lijntypen:** zichtbaar = doorgetrokken, verborgen = gestreept,
  hartlijnen = streep-punt.

## 7. Stand en open punten

Gebouwd: catalogus (Byggmax 2026-11-30, aangevuld met Hornbach/Bauhaus), configurator met 3D, werktekeningen,
handleiding, zaagplan, inkoop, afwerking, kosten, verkoopprijs, galerij, en 101 ontwerpen in 9 categorieën
(zie de galerij). Lopend werk en de refactor: [open_work.md](open_work.md) (ook ideeën voor nieuwe ontwerpen).

Catalogus, praktisch:
- Byggmax-hout: lengtes 2,7–5,4 m (stappen van 30 cm, gemengd in de winkel), *kortregel* ≈ 2,5 m.
- Geschaafd grenen (*planhyvlad furu*) is **21 mm** (en 15), niet 22 mm, en relatief duur (21×95 = 68 kr/m).
- Geïmpregneerd 45×145 (44,95 kr/m) is goedkoper dan onbehandeld C24 (51,65 kr/m).
- Byggmax verkoopt geen limfog; prijzen daarvan komen van Bauhaus.

Nog open:
- [ ] Bij verhuizing: de lokale winkel controleren (assortiment en prijzen verschillen per vestiging).
- [ ] Winkelkeuze: prijzen per winkel in de catalogus.
- [ ] Uitsparingen, inkepingen en halfhoutse verbindingen (niet-convexe contouren).
- [ ] 2D-nesting voor plaatmateriaal (meerdere delen uit één plaat).
- [ ] STEP-export (OpenCascade.js).
- [ ] Na het bouwen: foto's en lessen bij elk ontwerp.

## 8. Checklist per ontwerp (Definition of Done)

De review en de ontwerpregels staan in CLAUDE.md. In het kort:
- Alle doorsneden en plaatmaten uit de catalogus; elk onderdeel past in een verkrijgbare standaardlengte.
- Geen botsingen, alles verbonden; stabiliteit en sterkte gecontroleerd (niet kiepen, schoren aanwezig).
- Werktekening met alle maten, deeltekeningen per samenstelling, handleiding, zaag-, inkoop- en bevestigingslijst.
- Buiten: houtklasse, afwerking en roestvrije bevestiging gespecificeerd.

## 9. Risico's

| Punt | Aanpak |
|---|---|
| Het assortiment verschilt per winkel en regio | Catalogus heeft per maat een `beschikbaarheid`-veld, controleren bij verhuizing |
| Gehyvelde maten wijken soms 1–2 mm af (21 vs 22 mm) | Doorsnede is een parameter. Ontwerpen niet afhankelijk maken van exacte dikte waar het niet nodig is |
| Tryckimpregnerat hout krimpt en trekt krom | Spleet tussen planken (5–8 mm), hout laten drogen voor afwerking |
| Schommelbank/hangende meubels: veiligheid | Ophangpunten en kettingen met een veilige werklast, berekening op de tekening |
| Prijzen zijn schattingen | Duidelijk "indicatief", eenvoudig bij te werken in YAML |

## 10. Kwaliteitscontrole

Elke configuratie wordt automatisch gecontroleerd (`configurator/js/analyse/`); de meldingen staan in de
configurator onder *Montage & controle*, met een `code` per soort.

| Controle | Wat |
|---|---|
| Botsing | 3D-scheidende-as-test: onderdelen dringen elkaar niet in (`controle.doordringing`) |
| Bouten | Hele klemlengte in hout, ≥ 2·d van de zijkant, ≥ 4·d van de kopse kant (langs de vezel) |
| Schroeven | Beginnen in hout, eindigen in het tweede onderdeel, steken niet uit, niet deels door de lucht; 2 per kruising bij planken ≥ 70 mm; niet dwars door een hoge regel (`controle.langeSchroef`) |
| Samenhang | Alle onderdelen raken elkaar of zijn verbonden, en elk onderdeel zit ergens aan vast |
| IJzerwaren | Op hout, niet buiten het meubel; scharnieren op één draaias; wat open moet heeft een greep |
| Sterkte | Doorbuiging ≤ L/200 (L/100 bij uitkraging), buigspanning ≤ 12 N/mm² bij 100 kg × 1,5 |
| Kantelen | Last op het uiteinde of tegen de rug, tegen het eigen gewicht (`analyse/stabiliteit.js`) |
| Tekening | Tekenvolgorde met scheidingsvlakken, zichtbaarheid per aanzicht (`uitvoer/aanzicht.js`) |

Daarnaast: `npm run check` (alle ontwerpen × 40 willekeurige instellingen), `npm run snapshot` (gedrag ongewijzigd),
`node tools/review.mjs <id>` (300 instellingen, 3D, tekeningen, UI) en `node tools/handleidingcheck.mjs`.
