# Polytunnel 10550 × 5000 mm: variants and prices (with the timber greenhouse for comparison)

Generated with `node tools/greenhouseVariants.mjs 10550 5000` (2026-12-22). Prices in Swedish kronor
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
| Eurocode | where needed → 2 layers | no | 11 | 1051 | 117 | free | 124 % | 13,757 kr | **[39,741 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550)** | 753 kr |  |
| Eurocode | where needed → 2 layers | yes | 11 | 1051 | 117 | cross tie | 137 % | 14,240 kr | [40,423 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550&tieRod=yes) | 766 kr |  |
| Eurocode | one layer → 1 layer | no | 16 | 700 | 81 | free | 103 % | 13,476 kr | [40,436 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550&laths=single) | 767 kr |  |
| Eurocode | one layer → 1 layer | yes | 16 | 700 | 81 | cross tie | 106 % | 14,060 kr | [41,198 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550&laths=single&tieRod=yes) | 781 kr |  |
| EN 13031-1 B15 | where needed → 1 layer | no | 11 | 1051 | 81 | free | 100 % | 12,550 kr | **[37,105 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550&norm=b15)** | 703 kr |  |
| EN 13031-1 B15 | where needed → 1 layer | yes | 11 | 1051 | 81 | cross tie | 100 % | 12,829 kr | [37,583 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550&tieRod=yes&norm=b15) | 712 kr |  |
| EN 13031-1 B15 | one layer → 1 layer | no | 11 | 1051 | 81 | free | 100 % | 12,550 kr | **[37,105 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550&laths=single&norm=b15)** | 703 kr |  |
| EN 13031-1 B15 | one layer → 1 layer | yes | 11 | 1051 | 81 | cross tie | 100 % | 12,829 kr | [37,583 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550&laths=single&tieRod=yes&norm=b15) | 712 kr |  |
| EN 13031-1 B5 | where needed → 1 layer | no | 11 | 1051 | 81 | free | 100 % | 12,007 kr | **[36,398 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550&norm=b5)** | 690 kr |  |
| EN 13031-1 B5 | where needed → 1 layer | yes | 11 | 1051 | 81 | cross tie | 101 % | 12,315 kr | [36,905 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550&tieRod=yes&norm=b5) | 700 kr |  |
| EN 13031-1 B5 | one layer → 1 layer | no | 11 | 1051 | 81 | free | 100 % | 12,007 kr | **[36,398 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550&laths=single&norm=b5)** | 690 kr |  |
| EN 13031-1 B5 | one layer → 1 layer | yes | 11 | 1051 | 81 | cross tie | 101 % | 12,315 kr | [36,905 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550&laths=single&tieRod=yes&norm=b5) | 700 kr |  |

## Round, snow stays on the roof

| Design basis | Laths: choice → chosen | Cross tie | Arches | Spacing | Arch height | System | Strength | Timber | Total | Per m² floor | Remark |
|---|---|---|---:|---:|---:|---|---:|---:|---:|---:|---|
| Eurocode | where needed → 2 layers | no | 21 | 525 | 117 | free | 106 % | 18,308 kr | **[53,772 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550&winter=stand)** | 1,019 kr |  |
| Eurocode | where needed → 2 layers | yes | 21 | 525 | 117 | double cross tie | 100 % | 24,473 kr | [61,955 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550&winter=stand&tieRod=yes) | 1,175 kr |  |
| Eurocode | one layer → 2 layers | no | 21 | 525 | 117 | free | 106 % | 18,308 kr | **[53,772 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550&winter=stand&laths=single)** | 1,019 kr | adjusted: Laths: with one layer the arch does not make it |
| Eurocode | one layer → 2 layers | yes | 21 | 525 | 117 | double cross tie | 100 % | 24,473 kr | [61,955 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550&winter=stand&laths=single&tieRod=yes) | 1,175 kr | adjusted: Laths: with one layer the arch does not make it |
| EN 13031-1 B15 | where needed → 2 layers | no | 16 | 700 | 117 | free | 111 % | 16,357 kr | **[51,393 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550&winter=stand&norm=b15)** | 974 kr |  |
| EN 13031-1 B15 | where needed → 2 layers | yes | 16 | 700 | 117 | double cross tie | 105 % | 20,893 kr | [53,659 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550&winter=stand&tieRod=yes&norm=b15) | 1,017 kr |  |
| EN 13031-1 B15 | one layer → 2 layers | no | 16 | 700 | 117 | free | 111 % | 16,357 kr | **[51,393 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550&winter=stand&laths=single&norm=b15)** | 974 kr | adjusted: Laths: with one layer the arch does not make it |
| EN 13031-1 B15 | one layer → 2 layers | yes | 16 | 700 | 117 | double cross tie | 105 % | 20,893 kr | [53,659 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550&winter=stand&laths=single&tieRod=yes&norm=b15) | 1,017 kr | adjusted: Laths: with one layer the arch does not make it |
| EN 13031-1 B5 | where needed → 2 layers | no | 11 | 1051 | 117 | free | 111 % | 13,896 kr | **[43,289 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550&winter=stand&norm=b5)** | 821 kr |  |
| EN 13031-1 B5 | where needed → 2 layers | yes | 11 | 1051 | 117 | double cross tie | 105 % | 16,767 kr | [47,144 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550&winter=stand&tieRod=yes&norm=b5) | 894 kr |  |
| EN 13031-1 B5 | one layer → 2 layers | no | 11 | 1051 | 117 | free | 111 % | 13,896 kr | **[43,289 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550&winter=stand&laths=single&norm=b5)** | 821 kr | adjusted: Laths: with one layer the arch does not make it |
| EN 13031-1 B5 | one layer → 2 layers | yes | 11 | 1051 | 117 | double cross tie | 105 % | 16,767 kr | [47,144 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550&winter=stand&laths=single&tieRod=yes&norm=b5) | 894 kr | adjusted: Laths: with one layer the arch does not make it |

## Gothic, sweep snow

| Design basis | Laths: choice → chosen | Cross tie | Arches | Spacing | Arch height | System | Strength | Timber | Total | Per m² floor | Remark |
|---|---|---|---:|---:|---:|---|---:|---:|---:|---:|---|
| Eurocode | where needed → 2 layers | no | 11 | 1051 | 133 | free | 146 % | 16,764 kr | **[43,981 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550&winter=sweep&tieRod=no)** | 834 kr |  |
| Eurocode | where needed → 2 layers | yes | 11 | 1051 | 133 | cross tie | 149 % | 17,304 kr | [44,809 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550&winter=sweep) | 849 kr |  |
| Eurocode | one layer → 1 layer | no | 16 | 700 | 89 | free | 108 % | 16,546 kr | [46,219 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550&winter=sweep&laths=single&tieRod=no) | 876 kr |  |
| Eurocode | one layer → 1 layer | yes | 16 | 700 | 89 | cross tie | 108 % | 17,324 kr | [47,175 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550&winter=sweep&laths=single) | 894 kr |  |
| EN 13031-1 B15 | where needed → 1 layer | no | 11 | 1051 | 89 | free | 100 % | 14,891 kr | **[42,047 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550&winter=sweep&tieRod=no&norm=b15)** | 797 kr |  |
| EN 13031-1 B15 | where needed → 1 layer | yes | 11 | 1051 | 89 | cross tie | 101 % | 15,302 kr | [42,547 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550&winter=sweep&norm=b15) | 807 kr |  |
| EN 13031-1 B15 | one layer → 1 layer | no | 11 | 1051 | 89 | free | 100 % | 14,891 kr | **[42,047 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550&winter=sweep&laths=single&tieRod=no&norm=b15)** | 797 kr |  |
| EN 13031-1 B15 | one layer → 1 layer | yes | 11 | 1051 | 89 | cross tie | 101 % | 15,302 kr | [42,547 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550&winter=sweep&laths=single&norm=b15) | 807 kr |  |
| EN 13031-1 B5 | where needed → 1 layer | no | 11 | 1051 | 89 | free | 103 % | 14,693 kr | **[41,849 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550&winter=sweep&tieRod=no&norm=b5)** | 793 kr |  |
| EN 13031-1 B5 | where needed → 1 layer | yes | 11 | 1051 | 89 | cross tie | 127 % | 15,147 kr | [42,392 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550&winter=sweep&norm=b5) | 804 kr |  |
| EN 13031-1 B5 | one layer → 1 layer | no | 11 | 1051 | 89 | free | 103 % | 14,693 kr | **[41,849 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550&winter=sweep&laths=single&tieRod=no&norm=b5)** | 793 kr |  |
| EN 13031-1 B5 | one layer → 1 layer | yes | 11 | 1051 | 89 | cross tie | 127 % | 15,147 kr | [42,392 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550&winter=sweep&laths=single&norm=b5) | 804 kr |  |

## Gothic, snow stays on the roof

| Design basis | Laths: choice → chosen | Cross tie | Arches | Spacing | Arch height | System | Strength | Timber | Total | Per m² floor | Remark |
|---|---|---|---:|---:|---:|---|---:|---:|---:|---:|---|
| Eurocode | where needed → 2 layers | no | 16 | 700 | 133 | free | 106 % | 20,252 kr | **[58,152 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550&tieRod=no)** | 1,102 kr |  |
| Eurocode | where needed → 2 layers | yes | 16 | 700 | 133 | double cross tie | 105 % | 24,486 kr | [59,366 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550) | 1,125 kr |  |
| Eurocode | one layer → 2 layers | no | 16 | 700 | 133 | free | 106 % | 20,252 kr | **[58,152 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550&laths=single&tieRod=no)** | 1,102 kr | adjusted: Laths: with one layer the arch does not make it |
| Eurocode | one layer → 2 layers | yes | 16 | 700 | 133 | double cross tie | 105 % | 24,486 kr | [59,366 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550&laths=single) | 1,125 kr | adjusted: Laths: with one layer the arch does not make it |
| EN 13031-1 B15 | where needed → 2 layers | no | 11 | 1051 | 133 | free | 100 % | 16,980 kr | **[47,795 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550&tieRod=no&norm=b15)** | 906 kr |  |
| EN 13031-1 B15 | where needed → 2 layers | yes | 11 | 1051 | 133 | double cross tie | 108 % | 19,629 kr | [50,589 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550&norm=b15) | 959 kr |  |
| EN 13031-1 B15 | one layer → 1 layer | no | 21 | 525 | 89 | cross tie | 102 % | 19,452 kr | [53,564 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550&laths=single&tieRod=no&norm=b15) | 1,015 kr | adjusted: Clear space: without cross tie the arch does not reach the strength |
| EN 13031-1 B15 | one layer → 1 layer | yes | 21 | 525 | 89 | cross tie | 102 % | 19,452 kr | [53,564 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550&laths=single&norm=b15) | 1,015 kr |  |
| EN 13031-1 B5 | where needed → 2 layers | no | 11 | 1051 | 133 | free | 113 % | 16,785 kr | **[46,850 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550&tieRod=no&norm=b5)** | 888 kr |  |
| EN 13031-1 B5 | where needed → 2 layers | yes | 11 | 1051 | 133 | cross tie | 116 % | 17,296 kr | [47,560 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550&norm=b5) | 902 kr |  |
| EN 13031-1 B5 | one layer → 1 layer | no | 16 | 700 | 89 | cross tie | 105 % | 17,376 kr | [47,227 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550&laths=single&tieRod=no&norm=b5) | 895 kr | adjusted: Clear space: without cross tie the arch does not reach the strength |
| EN 13031-1 B5 | one layer → 1 layer | yes | 16 | 700 | 89 | cross tie | 105 % | 17,376 kr | [47,227 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550&laths=single&norm=b5) | 895 kr |  |

## Options (extra price compared with the default of each design)

| Option | Round: total | Round: per m² | Round: difference | Gothic: total | Gothic: per m² | Gothic: difference |
|---|---:|---:|---:|---:|---:|---:|
| default (round: sweep snow, 11 arches; gothic: snow stays on the roof, 16 arches) | [39,741 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550) | 753 kr | – | [59,366 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550) | 1,125 kr | – |
| polycarbonate multiwall sheet 10 mm instead of greenhouse film | [71,631 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550&cladding=pc) | 1,358 kr | +31,890 kr | [86,611 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550&cladding=pc) | 1,642 kr | +27,245 kr |
| fixed side walls instead of roll-up | [35,786 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550&sideWall=fixed) | 678 kr | −3,955 kr | [55,465 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550&sideWall=fixed) | 1,051 kr | −3,901 kr |
| rolling up with motors (230 V, thermostat) | [46,375 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550&rollingUp=motor) | 879 kr | +6,634 kr | [66,000 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550&rollingUp=motor) | 1,251 kr | +6,634 kr |
| concrete kerb all round instead of footings | [45,927 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550&foundation=band) | 871 kr | +6,186 kr | [64,634 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550&foundation=band) | 1,225 kr | +5,268 kr |
| preserved spruce instead of douglas | [34,878 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550&material=treated) | 661 kr | −4,863 kr | [43,427 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550&material=treated) | 823 kr | −15,939 kr |
| untreated spruce instead of douglas | [35,824 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550&material=spruce) | 679 kr | −3,917 kr | [50,290 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550&material=spruce) | 953 kr | −9,076 kr |
| minimum strength 125 % | [39,770 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550&strength=125) | 754 kr | +29 kr | [60,188 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550&strength=125) | 1,141 kr | +822 kr |
| minimum strength 85 % (below the standard, own risk) | [36,927 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel?v=2&length=10550&strength=85) | 700 kr | −2,814 kr | [51,353 kr](https://bvweerd.github.io/Buildplans/configurator/#polytunnel-gothic?v=2&length=10550&strength=85) | 974 kr | −8,013 kr |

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
