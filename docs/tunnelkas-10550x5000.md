# Tunnelkas 10550 × 5000 mm: varianten en prijzen

Gegenereerd met `node tools/kasvarianten.mjs 10550 5000` (2026-12-08). Prijzen in Zweedse kronen
uit de catalogus (`catalogus/*.yaml`), inclusief hout, bevestiging, bekleding, beton en afwerking; exclusief gereedschap en
arbeid. Alle andere instellingen staan op de standaard van het ontwerp (douglas, kasfolie met oprolbare zijwanden, poeren,
boogafstand automatisch, minimale sterkte 100 %). Klik op de prijs om de variant in de configurator te openen;
**vet** = de goedkoopste variant per rekenbasis.

- **Vorm**: rond (halve cirkel) of gotisch (spitse boog, hoger in het midden).
- **Winter**: sneeuw vegen (de boog draagt ± 10 cm sneeuw) of sneeuw blijft liggen (volle sneeuwlast, Zweden sk 2,5 kN/m²).
- **Rekenbasis**: Eurocode (50 jaar, als een gebouw), EN 13031-1 B15 (kas, 15 jaar) of B5 (tijdelijke tunnel, 5 jaar).
- **Latten**: verlijmd waar nodig (twee lagen als dat minder bogen geeft) of één laag (geen lijm, meer bogen).
- **Dwarslat**: een lat op ± 2 m in elke boog (stijver: minder bogen; plantentouwen eraan) of vrije ruimte.
- **Systeem**: vrij, dwarslat, dubbele dwarslat (met bouten) of steunrijen (palen onder de bogen) – kiest de configurator.

## Rond, sneeuw vegen

| Rekenbasis | Latten: keuze → gekozen | Dwarslat | Bogen | h.o.h. | Hoogte boog | Systeem | Sterkte | Hout | Totaal | Opmerking |
|---|---|---|---:|---:|---:|---|---:|---:|---:|---|
| Eurocode | waar nodig → 2 lagen | nee | 11 | 1051 | 117 | vrij | 124 % | 13.757 kr | **[39.741 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550)** |  |
| Eurocode | waar nodig → 2 lagen | ja | 11 | 1051 | 117 | dwarslat | 137 % | 14.240 kr | [40.423 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550&trekband=ja) |  |
| Eurocode | één laag → 1 laag | nee | 16 | 700 | 81 | vrij | 103 % | 13.476 kr | [40.436 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550&latten=enkel) |  |
| Eurocode | één laag → 1 laag | ja | 16 | 700 | 81 | dwarslat | 106 % | 14.060 kr | [41.198 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550&latten=enkel&trekband=ja) |  |
| EN 13031-1 B15 | waar nodig → 1 laag | nee | 11 | 1051 | 81 | vrij | 100 % | 12.550 kr | **[37.105 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550&norm=b15)** |  |
| EN 13031-1 B15 | waar nodig → 1 laag | ja | 11 | 1051 | 81 | dwarslat | 102 % | 12.815 kr | [37.569 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550&trekband=ja&norm=b15) |  |
| EN 13031-1 B15 | één laag → 1 laag | nee | 11 | 1051 | 81 | vrij | 100 % | 12.550 kr | **[37.105 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550&latten=enkel&norm=b15)** |  |
| EN 13031-1 B15 | één laag → 1 laag | ja | 11 | 1051 | 81 | dwarslat | 102 % | 12.815 kr | [37.569 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550&latten=enkel&trekband=ja&norm=b15) |  |
| EN 13031-1 B5 | waar nodig → 1 laag | nee | 11 | 1051 | 81 | vrij | 100 % | 12.007 kr | **[36.398 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550&norm=b5)** |  |
| EN 13031-1 B5 | waar nodig → 1 laag | ja | 11 | 1051 | 81 | dwarslat | 101 % | 12.315 kr | [36.905 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550&trekband=ja&norm=b5) |  |
| EN 13031-1 B5 | één laag → 1 laag | nee | 11 | 1051 | 81 | vrij | 100 % | 12.007 kr | **[36.398 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550&latten=enkel&norm=b5)** |  |
| EN 13031-1 B5 | één laag → 1 laag | ja | 11 | 1051 | 81 | dwarslat | 101 % | 12.315 kr | [36.905 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550&latten=enkel&trekband=ja&norm=b5) |  |

## Rond, sneeuw blijft liggen

| Rekenbasis | Latten: keuze → gekozen | Dwarslat | Bogen | h.o.h. | Hoogte boog | Systeem | Sterkte | Hout | Totaal | Opmerking |
|---|---|---|---:|---:|---:|---|---:|---:|---:|---|
| Eurocode | waar nodig → 2 lagen | nee | 21 | 525 | 117 | vrij | 106 % | 18.308 kr | **[53.772 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550&winter=staan)** |  |
| Eurocode | waar nodig → 2 lagen | ja | 21 | 525 | 117 | dubbele dwarslat | 100 % | 24.473 kr | [61.955 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550&winter=staan&trekband=ja) |  |
| Eurocode | één laag → 2 lagen | nee | 21 | 525 | 117 | vrij | 106 % | 18.308 kr | **[53.772 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550&winter=staan&latten=enkel)** | aangepast: Latten: met één laag haalt de boog het niet |
| Eurocode | één laag → 2 lagen | ja | 21 | 525 | 117 | dubbele dwarslat | 100 % | 24.473 kr | [61.955 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550&winter=staan&latten=enkel&trekband=ja) | aangepast: Latten: met één laag haalt de boog het niet |
| EN 13031-1 B15 | waar nodig → 2 lagen | nee | 16 | 700 | 117 | vrij | 111 % | 16.133 kr | **[51.005 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550&winter=staan&norm=b15)** |  |
| EN 13031-1 B15 | waar nodig → 2 lagen | ja | 16 | 700 | 117 | dubbele dwarslat | 105 % | 20.669 kr | [53.360 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550&winter=staan&trekband=ja&norm=b15) |  |
| EN 13031-1 B15 | één laag → 2 lagen | nee | 16 | 700 | 117 | vrij | 111 % | 16.133 kr | **[51.005 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550&winter=staan&latten=enkel&norm=b15)** | aangepast: Latten: met één laag haalt de boog het niet |
| EN 13031-1 B15 | één laag → 2 lagen | ja | 16 | 700 | 117 | dubbele dwarslat | 105 % | 20.669 kr | [53.360 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550&winter=staan&latten=enkel&trekband=ja&norm=b15) | aangepast: Latten: met één laag haalt de boog het niet |
| EN 13031-1 B5 | waar nodig → 2 lagen | nee | 11 | 1051 | 117 | vrij | 111 % | 13.896 kr | **[43.289 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550&winter=staan&norm=b5)** |  |
| EN 13031-1 B5 | waar nodig → 2 lagen | ja | 11 | 1051 | 117 | dubbele dwarslat | 105 % | 16.767 kr | [47.144 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550&winter=staan&trekband=ja&norm=b5) |  |
| EN 13031-1 B5 | één laag → 2 lagen | nee | 11 | 1051 | 117 | vrij | 111 % | 13.896 kr | **[43.289 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550&winter=staan&latten=enkel&norm=b5)** | aangepast: Latten: met één laag haalt de boog het niet |
| EN 13031-1 B5 | één laag → 2 lagen | ja | 11 | 1051 | 117 | dubbele dwarslat | 105 % | 16.767 kr | [47.144 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550&winter=staan&latten=enkel&trekband=ja&norm=b5) | aangepast: Latten: met één laag haalt de boog het niet |

## Gotisch, sneeuw vegen

| Rekenbasis | Latten: keuze → gekozen | Dwarslat | Bogen | h.o.h. | Hoogte boog | Systeem | Sterkte | Hout | Totaal | Opmerking |
|---|---|---|---:|---:|---:|---|---:|---:|---:|---|
| Eurocode | waar nodig → 2 lagen | nee | 11 | 1051 | 133 | vrij | 146 % | 16.764 kr | **[43.981 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550&winter=vegen&trekband=nee)** |  |
| Eurocode | waar nodig → 2 lagen | ja | 11 | 1051 | 133 | dwarslat | 149 % | 17.304 kr | [44.809 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550&winter=vegen) |  |
| Eurocode | één laag → 1 laag | nee | 16 | 700 | 89 | vrij | 108 % | 16.546 kr | [46.219 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550&winter=vegen&latten=enkel&trekband=nee) |  |
| Eurocode | één laag → 1 laag | ja | 16 | 700 | 89 | dwarslat | 108 % | 17.324 kr | [47.175 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550&winter=vegen&latten=enkel) |  |
| EN 13031-1 B15 | waar nodig → 1 laag | nee | 11 | 1051 | 89 | vrij | 100 % | 14.877 kr | **[42.033 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550&winter=vegen&trekband=nee&norm=b15)** |  |
| EN 13031-1 B15 | waar nodig → 1 laag | ja | 11 | 1051 | 89 | dwarslat | 102 % | 15.201 kr | [42.446 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550&winter=vegen&norm=b15) |  |
| EN 13031-1 B15 | één laag → 1 laag | nee | 11 | 1051 | 89 | vrij | 100 % | 14.877 kr | **[42.033 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550&winter=vegen&latten=enkel&trekband=nee&norm=b15)** |  |
| EN 13031-1 B15 | één laag → 1 laag | ja | 11 | 1051 | 89 | dwarslat | 102 % | 15.201 kr | [42.446 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550&winter=vegen&latten=enkel&norm=b15) |  |
| EN 13031-1 B5 | waar nodig → 1 laag | nee | 11 | 1051 | 89 | vrij | 103 % | 14.693 kr | **[41.849 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550&winter=vegen&trekband=nee&norm=b5)** |  |
| EN 13031-1 B5 | waar nodig → 1 laag | ja | 11 | 1051 | 89 | dwarslat | 101 % | 15.118 kr | [42.363 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550&winter=vegen&norm=b5) |  |
| EN 13031-1 B5 | één laag → 1 laag | nee | 11 | 1051 | 89 | vrij | 103 % | 14.693 kr | **[41.849 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550&winter=vegen&latten=enkel&trekband=nee&norm=b5)** |  |
| EN 13031-1 B5 | één laag → 1 laag | ja | 11 | 1051 | 89 | dwarslat | 101 % | 15.118 kr | [42.363 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550&winter=vegen&latten=enkel&norm=b5) |  |

## Gotisch, sneeuw blijft liggen

| Rekenbasis | Latten: keuze → gekozen | Dwarslat | Bogen | h.o.h. | Hoogte boog | Systeem | Sterkte | Hout | Totaal | Opmerking |
|---|---|---|---:|---:|---:|---|---:|---:|---:|---|
| Eurocode | waar nodig → 2 lagen | nee | 16 | 700 | 133 | vrij | 106 % | 20.252 kr | **[58.152 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550&trekband=nee)** |  |
| Eurocode | waar nodig → 2 lagen | ja | 16 | 700 | 133 | dubbele dwarslat | 105 % | 24.486 kr | [59.366 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550) |  |
| Eurocode | één laag → 2 lagen | nee | 16 | 700 | 133 | vrij | 106 % | 20.252 kr | **[58.152 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550&latten=enkel&trekband=nee)** | aangepast: Latten: met één laag haalt de boog het niet |
| Eurocode | één laag → 2 lagen | ja | 16 | 700 | 133 | dubbele dwarslat | 105 % | 24.486 kr | [59.366 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550&latten=enkel) | aangepast: Latten: met één laag haalt de boog het niet |
| EN 13031-1 B15 | waar nodig → 2 lagen | nee | 11 | 1051 | 133 | vrij | 100 % | 16.980 kr | **[47.795 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550&trekband=nee&norm=b15)** |  |
| EN 13031-1 B15 | waar nodig → 2 lagen | ja | 11 | 1051 | 133 | dubbele dwarslat | 108 % | 19.629 kr | [50.589 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550&norm=b15) |  |
| EN 13031-1 B15 | één laag → 1 laag | nee | 21 | 525 | 89 | dwarslat | 102 % | 19.452 kr | [53.564 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550&latten=enkel&trekband=nee&norm=b15) | aangepast: Vrije ruimte: zonder dwarslat haalt de boog de sterkte niet |
| EN 13031-1 B15 | één laag → 1 laag | ja | 21 | 525 | 89 | dwarslat | 102 % | 19.452 kr | [53.564 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550&latten=enkel&norm=b15) |  |
| EN 13031-1 B5 | waar nodig → 2 lagen | nee | 11 | 1051 | 133 | vrij | 113 % | 16.785 kr | **[46.850 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550&trekband=nee&norm=b5)** |  |
| EN 13031-1 B5 | waar nodig → 2 lagen | ja | 11 | 1051 | 133 | dwarslat | 116 % | 17.296 kr | [47.560 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550&norm=b5) |  |
| EN 13031-1 B5 | één laag → 1 laag | nee | 16 | 700 | 89 | dwarslat | 105 % | 17.376 kr | [47.227 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550&latten=enkel&trekband=nee&norm=b5) | aangepast: Vrije ruimte: zonder dwarslat haalt de boog de sterkte niet |
| EN 13031-1 B5 | één laag → 1 laag | ja | 16 | 700 | 89 | dwarslat | 105 % | 17.376 kr | [47.227 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550&latten=enkel&norm=b5) |  |

## Opties (meerprijs t.o.v. de standaard van elk ontwerp)

| Optie | Rond: totaal | Rond: verschil | Gotisch: totaal | Gotisch: verschil |
|---|---:|---:|---:|---:|
| standaard (rond: sneeuw vegen, 11 bogen; gotisch: sneeuw blijft liggen, 16 bogen) | [39.741 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550) | – | [59.366 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550) | – |
| polycarbonaat kanaalplaat 10 mm i.p.v. kasfolie | [71.631 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550&bekleding=pc) | +31.890 kr | [86.611 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550&bekleding=pc) | +27.245 kr |
| vaste zijwanden i.p.v. oprolbaar | [35.786 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550&zijwand=vast) | −3.955 kr | [55.465 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550&zijwand=vast) | −3.901 kr |
| oprollen met motoren (230 V, thermostaat) | [46.375 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550&oprollen=motor) | +6.634 kr | [66.000 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550&oprollen=motor) | +6.634 kr |
| betonband rondom i.p.v. poeren | [45.927 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550&fundering=band) | +6.186 kr | [64.634 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550&fundering=band) | +5.268 kr |
| geïmpregneerd vuren i.p.v. douglas | [34.878 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550&materiaal=tryck) | −4.863 kr | [43.427 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550&materiaal=tryck) | −15.939 kr |
| onbehandeld vuren i.p.v. douglas | [35.824 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550&materiaal=gran) | −3.917 kr | [50.290 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550&materiaal=gran) | −9.076 kr |
| minimale sterkte 125 % | [39.770 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550&sterkte=125) | +29 kr | [60.188 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550&sterkte=125) | +822 kr |
| minimale sterkte 85 % (onder de norm, eigen risico) | [36.927 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550&sterkte=85) | −2.814 kr | [51.353 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550&sterkte=85) | −8.013 kr |

Combinaties tellen ongeveer op (de motor vraagt oprolbare zijwanden met folie). Prijzen zijn indicatief: bouwmarktprijzen
wisselen, en zaagverlies en restlengtes zitten in de houtprijs (hele koopbare lengtes).
