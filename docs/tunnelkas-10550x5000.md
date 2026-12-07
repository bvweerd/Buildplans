# Tunnelkas 10550 × 5000 mm: varianten en prijzen

Gegenereerd met `node tools/kasvarianten.mjs 10550 5000` (2026-12-07). Prijzen in Zweedse kronen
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
| Eurocode | waar nodig → 2 lagen | nee | 11 | 1051 | 117 | vrij | 124 % | 12.173 kr | **[40.550 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550)** |  |
| Eurocode | waar nodig → 2 lagen | ja | 11 | 1051 | 117 | dwarslat | 137 % | 12.656 kr | [41.321 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550&trekband=ja) |  |
| Eurocode | één laag → 1 laag | nee | 16 | 700 | 81 | vrij | 103 % | 11.734 kr | [41.176 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550&latten=enkel) |  |
| Eurocode | één laag → 1 laag | ja | 16 | 700 | 81 | dwarslat | 106 % | 12.397 kr | [42.017 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550&latten=enkel&trekband=ja) |  |
| EN 13031-1 B15 | waar nodig → 1 laag | nee | 11 | 1051 | 81 | vrij | 100 % | 10.887 kr | **[37.924 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550&norm=b15)** |  |
| EN 13031-1 B15 | waar nodig → 1 laag | ja | 11 | 1051 | 81 | dwarslat | 102 % | 11.072 kr | [38.219 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550&trekband=ja&norm=b15) |  |
| EN 13031-1 B15 | één laag → 1 laag | nee | 11 | 1051 | 81 | vrij | 100 % | 10.887 kr | **[37.924 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550&latten=enkel&norm=b15)** |  |
| EN 13031-1 B15 | één laag → 1 laag | ja | 11 | 1051 | 81 | dwarslat | 102 % | 11.072 kr | [38.219 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550&latten=enkel&trekband=ja&norm=b15) |  |
| EN 13031-1 B5 | waar nodig → 1 laag | nee | 11 | 1051 | 81 | vrij | 100 % | 10.344 kr | **[37.217 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550&norm=b5)** |  |
| EN 13031-1 B5 | waar nodig → 1 laag | ja | 11 | 1051 | 81 | dwarslat | 101 % | 10.572 kr | [37.555 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550&trekband=ja&norm=b5) |  |
| EN 13031-1 B5 | één laag → 1 laag | nee | 11 | 1051 | 81 | vrij | 100 % | 10.344 kr | **[37.217 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550&latten=enkel&norm=b5)** |  |
| EN 13031-1 B5 | één laag → 1 laag | ja | 11 | 1051 | 81 | dwarslat | 101 % | 10.572 kr | [37.555 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550&latten=enkel&trekband=ja&norm=b5) |  |

## Rond, sneeuw blijft liggen

| Rekenbasis | Latten: keuze → gekozen | Dwarslat | Bogen | h.o.h. | Hoogte boog | Systeem | Sterkte | Hout | Totaal | Opmerking |
|---|---|---|---:|---:|---:|---|---:|---:|---:|---|
| Eurocode | waar nodig → 2 lagen | nee | 21 | 525 | 117 | vrij | 106 % | 16.671 kr | **[54.617 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550&winter=staan)** |  |
| Eurocode | waar nodig → 2 lagen | ja | 21 | 525 | 117 | dubbele dwarslat | 100 % | 22.862 kr | [62.826 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550&winter=staan&trekband=ja) |  |
| Eurocode | één laag → 2 lagen | nee | 21 | 525 | 117 | vrij | 106 % | 16.671 kr | **[54.617 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550&winter=staan&latten=enkel)** | aangepast: Latten: met één laag haalt de boog het niet |
| Eurocode | één laag → 2 lagen | ja | 21 | 525 | 117 | dubbele dwarslat | 100 % | 22.862 kr | [62.826 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550&winter=staan&latten=enkel&trekband=ja) | aangepast: Latten: met één laag haalt de boog het niet |
| EN 13031-1 B15 | waar nodig → 2 lagen | nee | 16 | 700 | 117 | vrij | 111 % | 14.549 kr | **[51.903 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550&winter=staan&norm=b15)** |  |
| EN 13031-1 B15 | waar nodig → 2 lagen | ja | 16 | 700 | 117 | dubbele dwarslat | 105 % | 19.085 kr | [54.258 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550&winter=staan&trekband=ja&norm=b15) |  |
| EN 13031-1 B15 | één laag → 2 lagen | nee | 16 | 700 | 117 | vrij | 111 % | 14.549 kr | **[51.903 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550&winter=staan&latten=enkel&norm=b15)** | aangepast: Latten: met één laag haalt de boog het niet |
| EN 13031-1 B15 | één laag → 2 lagen | ja | 16 | 700 | 117 | dubbele dwarslat | 105 % | 19.085 kr | [54.258 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550&winter=staan&latten=enkel&trekband=ja&norm=b15) | aangepast: Latten: met één laag haalt de boog het niet |
| EN 13031-1 B5 | waar nodig → 2 lagen | nee | 11 | 1051 | 117 | vrij | 111 % | 12.233 kr | **[44.108 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550&winter=staan&norm=b5)** |  |
| EN 13031-1 B5 | waar nodig → 2 lagen | ja | 11 | 1051 | 117 | dubbele dwarslat | 105 % | 15.156 kr | [47.926 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550&winter=staan&trekband=ja&norm=b5) |  |
| EN 13031-1 B5 | één laag → 2 lagen | nee | 11 | 1051 | 117 | vrij | 111 % | 12.233 kr | **[44.108 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550&winter=staan&latten=enkel&norm=b5)** | aangepast: Latten: met één laag haalt de boog het niet |
| EN 13031-1 B5 | één laag → 2 lagen | ja | 11 | 1051 | 117 | dubbele dwarslat | 105 % | 15.156 kr | [47.926 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550&winter=staan&latten=enkel&trekband=ja&norm=b5) | aangepast: Latten: met één laag haalt de boog het niet |

## Gotisch, sneeuw vegen

| Rekenbasis | Latten: keuze → gekozen | Dwarslat | Bogen | h.o.h. | Hoogte boog | Systeem | Sterkte | Hout | Totaal | Opmerking |
|---|---|---|---:|---:|---:|---|---:|---:|---:|---|
| Eurocode | waar nodig → 2 lagen | nee | 11 | 1051 | 133 | vrij | 146 % | 14.942 kr | **[44.710 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550&winter=vegen&trekband=nee)** |  |
| Eurocode | waar nodig → 2 lagen | ja | 11 | 1051 | 133 | dwarslat | 149 % | 15.482 kr | [45.449 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550&winter=vegen) |  |
| Eurocode | één laag → 1 laag | nee | 16 | 700 | 89 | vrij | 108 % | 14.698 kr | [46.833 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550&winter=vegen&latten=enkel&trekband=nee) |  |
| Eurocode | één laag → 1 laag | ja | 16 | 700 | 89 | dwarslat | 108 % | 15.476 kr | [47.878 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550&winter=vegen&latten=enkel) |  |
| EN 13031-1 B15 | waar nodig → 1 laag | nee | 11 | 1051 | 89 | vrij | 100 % | 12.950 kr | **[42.657 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550&winter=vegen&trekband=nee&norm=b15)** |  |
| EN 13031-1 B15 | waar nodig → 1 laag | ja | 11 | 1051 | 89 | dwarslat | 102 % | 13.274 kr | [43.070 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550&winter=vegen&norm=b15) |  |
| EN 13031-1 B15 | één laag → 1 laag | nee | 11 | 1051 | 89 | vrij | 100 % | 12.950 kr | **[42.657 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550&winter=vegen&latten=enkel&trekband=nee&norm=b15)** |  |
| EN 13031-1 B15 | één laag → 1 laag | ja | 11 | 1051 | 89 | dwarslat | 102 % | 13.274 kr | [43.070 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550&winter=vegen&latten=enkel&norm=b15) |  |
| EN 13031-1 B5 | waar nodig → 1 laag | nee | 11 | 1051 | 89 | vrij | 103 % | 12.766 kr | **[42.473 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550&winter=vegen&trekband=nee&norm=b5)** |  |
| EN 13031-1 B5 | waar nodig → 1 laag | ja | 11 | 1051 | 89 | dwarslat | 101 % | 13.191 kr | [42.987 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550&winter=vegen&norm=b5) |  |
| EN 13031-1 B5 | één laag → 1 laag | nee | 11 | 1051 | 89 | vrij | 103 % | 12.766 kr | **[42.473 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550&winter=vegen&latten=enkel&trekband=nee&norm=b5)** |  |
| EN 13031-1 B5 | één laag → 1 laag | ja | 11 | 1051 | 89 | dwarslat | 101 % | 13.191 kr | [42.987 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550&winter=vegen&latten=enkel&norm=b5) |  |

## Gotisch, sneeuw blijft liggen

| Rekenbasis | Latten: keuze → gekozen | Dwarslat | Bogen | h.o.h. | Hoogte boog | Systeem | Sterkte | Hout | Totaal | Opmerking |
|---|---|---|---:|---:|---:|---|---:|---:|---:|---|
| Eurocode | waar nodig → 2 lagen | nee | 16 | 700 | 133 | vrij | 106 % | 18.430 kr | **[58.881 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550&trekband=nee)** |  |
| Eurocode | waar nodig → 2 lagen | ja | 16 | 700 | 133 | dubbele dwarslat | 105 % | 22.770 kr | [60.201 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550) |  |
| Eurocode | één laag → 2 lagen | nee | 16 | 700 | 133 | vrij | 106 % | 18.430 kr | **[58.881 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550&latten=enkel&trekband=nee)** | aangepast: Latten: met één laag haalt de boog het niet |
| Eurocode | één laag → 2 lagen | ja | 16 | 700 | 133 | dubbele dwarslat | 105 % | 22.770 kr | [60.201 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550&latten=enkel) | aangepast: Latten: met één laag haalt de boog het niet |
| EN 13031-1 B15 | waar nodig → 2 lagen | nee | 11 | 1051 | 133 | vrij | 100 % | 15.158 kr | **[48.435 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550&trekband=nee&norm=b15)** |  |
| EN 13031-1 B15 | waar nodig → 2 lagen | ja | 11 | 1051 | 133 | dubbele dwarslat | 108 % | 17.913 kr | [51.424 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550&norm=b15) |  |
| EN 13031-1 B15 | één laag → 1 laag | nee | 21 | 525 | 89 | dwarslat | 102 % | 17.499 kr | [54.162 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550&latten=enkel&trekband=nee&norm=b15) | aangepast: Vrije ruimte: zonder dwarslat haalt de boog de sterkte niet |
| EN 13031-1 B15 | één laag → 1 laag | ja | 21 | 525 | 89 | dwarslat | 102 % | 17.499 kr | [54.162 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550&latten=enkel&norm=b15) |  |
| EN 13031-1 B5 | waar nodig → 2 lagen | nee | 11 | 1051 | 133 | vrij | 113 % | 15.016 kr | **[47.543 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550&trekband=nee&norm=b5)** |  |
| EN 13031-1 B5 | waar nodig → 2 lagen | ja | 11 | 1051 | 133 | dwarslat | 116 % | 15.527 kr | [48.342 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550&norm=b5) |  |
| EN 13031-1 B5 | één laag → 1 laag | nee | 16 | 700 | 89 | dwarslat | 105 % | 15.528 kr | [47.930 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550&latten=enkel&trekband=nee&norm=b5) | aangepast: Vrije ruimte: zonder dwarslat haalt de boog de sterkte niet |
| EN 13031-1 B5 | één laag → 1 laag | ja | 16 | 700 | 89 | dwarslat | 105 % | 15.528 kr | [47.930 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550&latten=enkel&norm=b5) |  |

## Opties (meerprijs t.o.v. de standaard van elk ontwerp)

| Optie | Rond: totaal | Rond: verschil | Gotisch: totaal | Gotisch: verschil |
|---|---:|---:|---:|---:|
| standaard (rond: sneeuw vegen, 11 bogen; gotisch: sneeuw blijft liggen, 16 bogen) | [40.550 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550) | – | [60.201 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550) | – |
| polycarbonaat kanaalplaat 10 mm i.p.v. kasfolie | [71.631 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550&bekleding=pc) | +31.081 kr | [86.611 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550&bekleding=pc) | +26.410 kr |
| vaste zijwanden i.p.v. oprolbaar | [36.684 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550&zijwand=vast) | −3.866 kr | [56.300 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550&zijwand=vast) | −3.901 kr |
| oprollen met motoren (230 V, thermostaat) | [47.273 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550&oprollen=motor) | +6.723 kr | [66.835 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550&oprollen=motor) | +6.634 kr |
| betonband rondom i.p.v. poeren | [46.736 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550&fundering=band) | +6.186 kr | [65.469 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550&fundering=band) | +5.268 kr |
| geïmpregneerd vuren i.p.v. douglas | [36.108 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550&materiaal=tryck) | −4.442 kr | [44.744 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550&materiaal=tryck) | −15.457 kr |
| onbehandeld vuren i.p.v. douglas | [36.981 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550&materiaal=gran) | −3.569 kr | [51.442 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550&materiaal=gran) | −8.759 kr |
| minimale sterkte 125 % | [40.579 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550&sterkte=125) | +29 kr | [61.023 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550&sterkte=125) | +822 kr |
| minimale sterkte 85 % (onder de norm, eigen risico) | [37.630 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas?lengte=10550&sterkte=85) | −2.920 kr | [52.188 kr](https://bvweerd.github.io/Bouwtekeningen/configurator/#tunnelkas-gotisch?lengte=10550&sterkte=85) | −8.013 kr |

Combinaties tellen ongeveer op (de motor vraagt oprolbare zijwanden met folie). Prijzen zijn indicatief: bouwmarktprijzen
wisselen, en zaagverlies en restlengtes zitten in de houtprijs (hele koopbare lengtes).
