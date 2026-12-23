# Polytunnel 10550 × 5000 mm: variants and prices (with the timber greenhouse for comparison)

Generated with `node tools/greenhouseVariants.mjs 10550 5000` (2026-12-23). Prices in Swedish kronor
from the catalogue (`catalogue/*.yaml`), including timber, fastenings, cladding, concrete and finish; excluding tools and
labour. All other settings are the defaults of the design (douglas, greenhouse film with roll-up side walls, footings,
automatic arch spacing, minimum strength 100 %). Click a price to open the variant in the configurator;
**bold** = the cheapest variant per design basis. Per m² = total divided by the outer size (length × width) of the floor.

- **Shape**: round (half circle) or gothic (pointed arch, higher in the middle).
- **Winter**: sweep snow (the arch carries ± 10 cm of snow) or snow stays (full snow load, Sweden sk 2.5 kN/m²).
- **Design basis**: Eurocode (50 years, like a building), EN 13031-1 B15 (greenhouse, 15 years) or B5 (temporary tunnel, 5 years).
- **Laths**: glued where needed (two layers if that gives fewer arches) or one layer (no glue, more arches).
- **Cross tie**: a lath at ± 2 m in every arch (stiffer: fewer arches; plant strings on it) or free space.
- **System**: free, cross tie, double cross tie (with bolts) or support rows (posts under the arches) – the configurator chooses.

## Round, sweep snow

| Design basis | Laths: choice → chosen | Cross tie | Arches | Spacing | Arch height | System | Strength | Timber | Total | Per m² floor | Remark |
|---|---|---|---:|---:|---:|---|---:|---:|---:|---:|---|
| Eurocode | where needed → 2 layers | no | 11 | 1051 | 117 | free | 104 % | 13,915 kr | **[40,549 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550)** | 769 kr |  |
| Eurocode | where needed → 2 layers | yes | 11 | 1051 | 117 | cross tie | 104 % | 14,413 kr | [41,246 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550&tieRod=yes) | 782 kr |  |
| Eurocode | one layer → 2 layers | no | 11 | 1051 | 117 | free | 104 % | 13,915 kr | **[40,549 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550&laths=single)** | 769 kr | adjusted: Laths: with one layer the arch does not make it |
| Eurocode | one layer → 2 layers | yes | 11 | 1051 | 117 | cross tie | 104 % | 14,413 kr | [41,246 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550&laths=single&tieRod=yes) | 782 kr | adjusted: Laths: with one layer the arch does not make it |
| EN 13031-1 B15 | where needed → 2 layers | no | 11 | 1051 | 117 | free | 100 % | 13,757 kr | **[39,741 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550&norm=b15)** | 753 kr |  |
| EN 13031-1 B15 | where needed → 2 layers | yes | 11 | 1051 | 117 | cross tie | 107 % | 14,240 kr | [40,423 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550&tieRod=yes&norm=b15) | 766 kr |  |
| EN 13031-1 B15 | one layer → 1 layer | no | 21 | 525 | 81 | free | 100 % | 14,943 kr | [44,373 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550&laths=single&norm=b15) | 841 kr |  |
| EN 13031-1 B15 | one layer → 1 layer | yes | 21 | 525 | 81 | cross tie | 100 % | 15,348 kr | [44,697 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550&laths=single&tieRod=yes&norm=b15) | 847 kr |  |
| EN 13031-1 B5 | where needed → 2 layers | no | 11 | 1051 | 117 | free | 113 % | 13,561 kr | **[39,456 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550&norm=b5)** | 748 kr |  |
| EN 13031-1 B5 | where needed → 2 layers | yes | 11 | 1051 | 117 | cross tie | 120 % | 14,044 kr | [40,227 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550&tieRod=yes&norm=b5) | 763 kr |  |
| EN 13031-1 B5 | one layer → 1 layer | no | 21 | 525 | 81 | free | 103 % | 14,652 kr | [44,068 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550&laths=single&norm=b5) | 835 kr |  |
| EN 13031-1 B5 | one layer → 1 layer | yes | 16 | 700 | 81 | cross tie | 100 % | 14,139 kr | [41,352 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550&laths=single&tieRod=yes&norm=b5) | 784 kr |  |

## Round, snow stays on the roof

| Design basis | Laths: choice → chosen | Cross tie | Arches | Spacing | Arch height | System | Strength | Timber | Total | Per m² floor | Remark |
|---|---|---|---:|---:|---:|---|---:|---:|---:|---:|---|
| Eurocode | where needed → 2 layers | no | 21 | 525 | 117 | support rows | 102 % | 23,637 kr | **[64,275 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550&winter=stand)** | 1,218 kr |  |
| Eurocode | where needed → 2 layers | yes | 21 | 525 | 117 | support rows | 102 % | 23,637 kr | **[64,275 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550&winter=stand&tieRod=yes)** | 1,218 kr |  |
| Eurocode | one layer → 2 layers | no | 21 | 525 | 117 | support rows | 102 % | 23,637 kr | **[64,275 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550&winter=stand&laths=single)** | 1,218 kr | adjusted: Laths: with one layer the arch does not make it |
| Eurocode | one layer → 2 layers | yes | 21 | 525 | 117 | support rows | 102 % | 23,637 kr | **[64,275 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550&winter=stand&laths=single&tieRod=yes)** | 1,218 kr | adjusted: Laths: with one layer the arch does not make it |
| EN 13031-1 B15 | where needed → 2 layers | no | 16 | 700 | 117 | support rows | 108 % | 22,320 kr | **[58,615 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550&winter=stand&norm=b15)** | 1,111 kr |  |
| EN 13031-1 B15 | where needed → 2 layers | yes | 16 | 700 | 117 | support rows | 108 % | 22,320 kr | **[58,615 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550&winter=stand&tieRod=yes&norm=b15)** | 1,111 kr |  |
| EN 13031-1 B15 | one layer → 2 layers | no | 16 | 700 | 117 | support rows | 108 % | 22,320 kr | **[58,615 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550&winter=stand&laths=single&norm=b15)** | 1,111 kr | adjusted: Laths: with one layer the arch does not make it |
| EN 13031-1 B15 | one layer → 2 layers | yes | 16 | 700 | 117 | support rows | 108 % | 22,320 kr | **[58,615 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550&winter=stand&laths=single&tieRod=yes&norm=b15)** | 1,111 kr | adjusted: Laths: with one layer the arch does not make it |
| EN 13031-1 B5 | where needed → 2 layers | no | 21 | 525 | 117 | free | 101 % | 17,879 kr | **[51,115 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550&winter=stand&norm=b5)** | 969 kr |  |
| EN 13031-1 B5 | where needed → 2 layers | yes | 21 | 525 | 117 | cross tie | 110 % | 18,780 kr | [51,874 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550&winter=stand&tieRod=yes&norm=b5) | 983 kr |  |
| EN 13031-1 B5 | one layer → 2 layers | no | 21 | 525 | 117 | free | 101 % | 17,879 kr | **[51,115 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550&winter=stand&laths=single&norm=b5)** | 969 kr | adjusted: Laths: with one layer the arch does not make it |
| EN 13031-1 B5 | one layer → 2 layers | yes | 21 | 525 | 117 | cross tie | 110 % | 18,780 kr | [51,874 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550&winter=stand&laths=single&tieRod=yes&norm=b5) | 983 kr | adjusted: Laths: with one layer the arch does not make it |

## Gothic, sweep snow

| Design basis | Laths: choice → chosen | Cross tie | Arches | Spacing | Arch height | System | Strength | Timber | Total | Per m² floor | Remark |
|---|---|---|---:|---:|---:|---|---:|---:|---:|---:|---|
| Eurocode | where needed → 2 layers | no | 11 | 1051 | 133 | free | 108 % | 16,893 kr | **[44,949 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550&winter=sweep&tieRod=no)** | 852 kr |  |
| Eurocode | where needed → 2 layers | yes | 11 | 1051 | 133 | cross tie | 108 % | 17,405 kr | [45,660 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550&winter=sweep) | 866 kr |  |
| Eurocode | one layer → 2 layers | no | 11 | 1051 | 133 | free | 108 % | 16,893 kr | **[44,949 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550&winter=sweep&laths=single&tieRod=no)** | 852 kr | adjusted: Laths: with one layer the arch does not make it |
| Eurocode | one layer → 2 layers | yes | 11 | 1051 | 133 | cross tie | 108 % | 17,405 kr | [45,660 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550&winter=sweep&laths=single) | 866 kr | adjusted: Laths: with one layer the arch does not make it |
| EN 13031-1 B15 | where needed → 2 layers | no | 11 | 1051 | 133 | free | 115 % | 16,764 kr | **[43,981 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550&winter=sweep&tieRod=no&norm=b15)** | 834 kr |  |
| EN 13031-1 B15 | where needed → 2 layers | yes | 11 | 1051 | 133 | cross tie | 120 % | 17,304 kr | [44,809 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550&winter=sweep&norm=b15) | 849 kr |  |
| EN 13031-1 B15 | one layer → 1 layer | no | 21 | 525 | 89 | free | 100 % | 18,321 kr | [50,985 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550&winter=sweep&laths=single&tieRod=no&norm=b15) | 967 kr |  |
| EN 13031-1 B15 | one layer → 1 layer | yes | 21 | 525 | 89 | cross tie | 102 % | 19,380 kr | [52,311 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550&winter=sweep&laths=single&norm=b15) | 992 kr |  |
| EN 13031-1 B5 | where needed → 2 layers | no | 11 | 1051 | 133 | free | 129 % | 16,764 kr | **[43,981 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550&winter=sweep&tieRod=no&norm=b5)** | 834 kr |  |
| EN 13031-1 B5 | where needed → 2 layers | yes | 11 | 1051 | 133 | cross tie | 163 % | 17,304 kr | [44,809 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550&winter=sweep&norm=b5) | 849 kr |  |
| EN 13031-1 B5 | one layer → 1 layer | no | 21 | 525 | 89 | free | 112 % | 18,264 kr | [50,378 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550&winter=sweep&laths=single&tieRod=no&norm=b5) | 955 kr |  |
| EN 13031-1 B5 | one layer → 1 layer | yes | 16 | 700 | 89 | cross tie | 102 % | 17,324 kr | [47,175 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550&winter=sweep&laths=single&norm=b5) | 894 kr |  |

## Gothic, snow stays on the roof

| Design basis | Laths: choice → chosen | Cross tie | Arches | Spacing | Arch height | System | Strength | Timber | Total | Per m² floor | Remark |
|---|---|---|---:|---:|---:|---|---:|---:|---:|---:|---|
| Eurocode | where needed → 2 layers | no | 16 | 700 | 133 | double cross tie | 105 % | 24,745 kr | **[60,464 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550&tieRod=no)** | 1,146 kr | adjusted: Clear space: without cross tie the arch does not reach the strength |
| Eurocode | where needed → 2 layers | yes | 16 | 700 | 133 | double cross tie | 105 % | 24,745 kr | **[60,464 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550)** | 1,146 kr |  |
| Eurocode | one layer → 2 layers | no | 16 | 700 | 133 | double cross tie | 105 % | 24,745 kr | **[60,464 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550&laths=single&tieRod=no)** | 1,146 kr | adjusted: Laths: with one layer the arch does not make it; adjusted: Clear space: without cross tie the arch does not reach the strength |
| Eurocode | one layer → 2 layers | yes | 16 | 700 | 133 | double cross tie | 105 % | 24,745 kr | **[60,464 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550&laths=single)** | 1,146 kr | adjusted: Laths: with one layer the arch does not make it |
| EN 13031-1 B15 | where needed → 2 layers | no | 21 | 525 | 133 | free | 102 % | 23,475 kr | [62,574 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550&tieRod=no&norm=b15) | 1,186 kr |  |
| EN 13031-1 B15 | where needed → 2 layers | yes | 16 | 700 | 133 | cross tie | 114 % | 20,915 kr | **[54,891 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550&norm=b15)** | 1,041 kr |  |
| EN 13031-1 B15 | one layer → 2 layers | no | 21 | 525 | 133 | free | 102 % | 23,475 kr | [62,574 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550&laths=single&tieRod=no&norm=b15) | 1,186 kr | adjusted: Laths: with one layer the arch does not make it |
| EN 13031-1 B15 | one layer → 2 layers | yes | 16 | 700 | 133 | cross tie | 114 % | 20,915 kr | **[54,891 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550&laths=single&norm=b15)** | 1,041 kr | adjusted: Laths: with one layer the arch does not make it |
| EN 13031-1 B5 | where needed → 2 layers | no | 16 | 700 | 133 | free | 111 % | 20,209 kr | [54,427 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550&tieRod=no&norm=b5) | 1,032 kr |  |
| EN 13031-1 B5 | where needed → 2 layers | yes | 11 | 1051 | 133 | cross tie | 113 % | 17,333 kr | **[47,597 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550&norm=b5)** | 902 kr |  |
| EN 13031-1 B5 | one layer → 1 layer | no | 21 | 525 | 89 | cross tie | 103 % | 19,452 kr | [52,383 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550&laths=single&tieRod=no&norm=b5) | 993 kr | adjusted: Clear space: without cross tie the arch does not reach the strength |
| EN 13031-1 B5 | one layer → 1 layer | yes | 21 | 525 | 89 | cross tie | 103 % | 19,452 kr | [52,383 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550&laths=single&norm=b5) | 993 kr |  |

## Options (extra price compared with the default of each design)

| Option | Round: total | Round: per m² | Round: difference | Gothic: total | Gothic: per m² | Gothic: difference |
|---|---:|---:|---:|---:|---:|---:|
| default (round: sweep snow, 11 arches; gothic: snow stays on the roof, 16 arches) | [40,549 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550) | 769 kr | – | [60,464 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550) | 1,146 kr | – |
| polycarbonate multiwall sheet 10 mm instead of greenhouse film | [72,500 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550&cladding=pc) | 1,374 kr | +31,951 kr | [94,811 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550&cladding=pc) | 1,797 kr | +34,347 kr |
| fixed side walls instead of roll-up | [36,683 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550&sideWall=fixed) | 695 kr | −3,866 kr | [56,635 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550&sideWall=fixed) | 1,074 kr | −3,829 kr |
| rolling up with motors (230 V, thermostat) | [47,183 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550&rollingUp=motor) | 894 kr | +6,634 kr | [67,098 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550&rollingUp=motor) | 1,272 kr | +6,634 kr |
| concrete kerb all round instead of footings | [46,735 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550&foundation=band) | 886 kr | +6,186 kr | [65,732 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550&foundation=band) | 1,246 kr | +5,268 kr |
| preserved spruce instead of douglas | [35,631 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550&material=treated) | 675 kr | −4,918 kr | [49,961 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550&material=treated) | 947 kr | −10,503 kr |
| untreated spruce instead of douglas | [36,587 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550&material=spruce) | 694 kr | −3,962 kr | [51,237 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550&material=spruce) | 971 kr | −9,227 kr |
| minimum strength 125 % | [43,987 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550&strength=125) | 834 kr | +3,438 kr | [60,464 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550&strength=125) | 1,146 kr | +0 kr |
| minimum strength 85 % (below the standard, own risk) | [39,741 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550&strength=85) | 753 kr | −808 kr | [60,188 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550&strength=85) | 1,141 kr | −276 kr |

Combinations add up roughly (the motor needs roll-up side walls with film). Prices are indicative: shop prices
change, and sawing loss and offcuts are in the timber price (whole buyable lengths).

## Timber greenhouse with gable roof (multiwall sheet 16 mm), 9578 × 4400 mm

For comparison: the greenhouse with a timber frame 45 × 145 and multiwall sheet 16 mm, as close as possible to 10550 × 5000
(length in whole sheets of 1050, width max. 4400). Roof pitch 40°, snow stays, douglas, door in both end walls,
2 awning windows per roof face with automatic opener; otherwise the defaults.

- **Trusses per sheet**: automatic, one (every 1070, whole sheet per bay) or two (every 535, sheet halved).
- **Foundation**: concrete footings under every stud or a continuous concrete kerb all round.
- **Design basis**: Eurocode (50 years) or EN 13031-1 A15 (greenhouse with stiff cladding, 15 years).

| Design basis | Trusses: choice → chosen | Foundation | Trusses | Strength | Timber | Total | Per m² floor | Remark |
|---|---|---|---|---:|---:|---:|---:|---|
| Eurocode | automatic → one | footings | 10 × every 1070, 45 × 145 | 126 % | 28,344 kr | **[115,410 kr](https://bvweerd.github.io/Buildplans/configurator/#greenhouse?v=2&width=4400)** | 2,739 kr |  |
| Eurocode | automatic → one | concrete kerb | 10 × every 1070, 45 × 145 | 126 % | 28,344 kr | [119,865 kr](https://bvweerd.github.io/Buildplans/configurator/#greenhouse?v=2&width=4400&foundation=band) | 2,844 kr |  |
| Eurocode | two → two | footings | 19 × every 535, 45 × 145 | 253 % | 42,259 kr | [142,935 kr](https://bvweerd.github.io/Buildplans/configurator/#greenhouse?v=2&width=4400&trusses=2) | 3,392 kr |  |
| Eurocode | two → two | concrete kerb | 19 × every 535, 45 × 145 | 253 % | 42,259 kr | [143,088 kr](https://bvweerd.github.io/Buildplans/configurator/#greenhouse?v=2&width=4400&trusses=2&foundation=band) | 3,395 kr |  |
| EN 13031-1 A15 | automatic → one | footings | 10 × every 1070, 45 × 145 | 172 % | 28,159 kr | **[115,225 kr](https://bvweerd.github.io/Buildplans/configurator/#greenhouse?v=2&width=4400&norm=a15)** | 2,734 kr |  |
| EN 13031-1 A15 | automatic → one | concrete kerb | 10 × every 1070, 45 × 145 | 172 % | 28,159 kr | [119,680 kr](https://bvweerd.github.io/Buildplans/configurator/#greenhouse?v=2&width=4400&foundation=band&norm=a15) | 2,840 kr |  |
| EN 13031-1 A15 | two → two | footings | 19 × every 535, 45 × 145 | ample (> 300 %) | 39,579 kr | [138,415 kr](https://bvweerd.github.io/Buildplans/configurator/#greenhouse?v=2&width=4400&trusses=2&norm=a15) | 3,284 kr |  |
| EN 13031-1 A15 | two → two | concrete kerb | 19 × every 535, 45 × 145 | ample (> 300 %) | 39,579 kr | [138,568 kr](https://bvweerd.github.io/Buildplans/configurator/#greenhouse?v=2&width=4400&trusses=2&foundation=band&norm=a15) | 3,288 kr |  |

| Option | Total | Per m² floor | Difference |
|---|---:|---:|---:|
| default (Eurocode, trusses automatic, footings) | [115,410 kr](https://bvweerd.github.io/Buildplans/configurator/#greenhouse?v=2&width=4400) | 2,739 kr | – |
| preserved spruce instead of douglas | [104,998 kr](https://bvweerd.github.io/Buildplans/configurator/#greenhouse?v=2&width=4400&material=treated) | 2,491 kr | −10,412 kr |
| door in one end wall | [113,900 kr](https://bvweerd.github.io/Buildplans/configurator/#greenhouse?v=2&width=4400&doors=one) | 2,703 kr | −1,510 kr |
| no awning windows | [112,641 kr](https://bvweerd.github.io/Buildplans/configurator/#greenhouse?v=2&width=4400&windows=0) | 2,673 kr | −2,769 kr |
| cabin hooks instead of automatic openers | [113,810 kr](https://bvweerd.github.io/Buildplans/configurator/#greenhouse?v=2&width=4400&opener=cabinHook) | 2,701 kr | −1,600 kr |
| roof pitch 30° instead of 40° (more snow on the roof: trusses every 535) | [137,836 kr](https://bvweerd.github.io/Buildplans/configurator/#greenhouse?v=2&width=4400&roofPitch=30) | 3,271 kr | +22,426 kr |
