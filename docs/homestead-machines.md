# Machines from field to table

What a small holding with ± 1000 kg of grain a year needs, in the order of the work, and what each design is based on. None of the
machines has been built yet; prices of bought parts are estimates. Threshing: [threshing-machine.md](threshing-machine.md).

| Work | Design |
|---|---|
| sowing | `seedDrill` |
| weeding | `wheelHoe` |
| threshing and cleaning | `threshingMachine`, or by hand `threshingBox` and `winnower` |
| drying and keeping | `grainDryer` |
| flour | `grainMill` |
| feed beets | `rootCutter` |
| butter | `butterChurn` |

Left out on purpose: an oil press (tonnes of force and a hardened screw) and a log splitter. Timber wins nothing there and a mistake
is dangerous.

## Seed drill

1000 kg of harvest asks for ± 50 kg of seed on ± 0.3 ha. At 0.5 m working width that is 2 km of walking per 1000 m².
Seed per turn of the wheel and per row = rate (g/m²) × row distance × circumference (1.257 m). Divided by what one cell holds
(π/4 · d² · h · bulk density) it gives the number of cells round the roller. Whole cells only: when the rate moves more than 6 % the
design says so. The calculation assumes full cells; calibrating (40 turns = 50 m) is what counts.

One wheel is pinned to the axle and drives the roller, the other turns freely, so it steers. Tubes fall at ± 50°.

## Grain bin

- Air: the working point where the fan curve (320 Pa · (1 − (q/330)²)) meets the resistance of wheat, Δp/L = 27000·v²/ln(1 + 8.77·v)
  (ASAE D272, v in m/s), + 30 % for dust. For natural air, extension services give 30–60 m³/h per tonne at 16–18 % moisture
  ([Minnesota](https://extension.umn.edu/small-grains-harvest-and-storage/drying-wheat-and-barley)) and ± 120
  ([Ontario](https://www.ontario.ca/page/natural-air-grain-drying)); this bin gives several times that.
- Time: 1.5 g of water per kg of air. That is outside air on ordinary September days; wet weather doubles it, hence the range.
- Side pressure 0.5 · density · depth; cross ties hold the long walls.

## Flour mill

Ceramic stones of 100 mm on 360 W, as in a [hawos Mühle 1](https://www.ebay.de/p/1604291751): 125 g of fine and 250–300 g of coarse
flour per minute. The upper stone is pushed up by springs, so a knob that works loose opens the gap instead of closing it.

## Butter churn

End over end the cream has to fall: it sticks to the wall at 42.3/√D turns per minute (D = length of the barrel in m). The design
says 65 % of that.

## Root cutter

Two ways, chosen with *How it cuts*. The figures under it are for the disc.

The disc runs 5 mm behind an eight-sided opening that is smaller than the disc, so nothing gets past uncut. Whole or badly cut beets
are a [known cause of choking](https://www.farmersjournal.ie/focus/winter-feed-equipment/a-clean-beet-adds-value-in-the-ration-192170).
The feet are wider than the housing against the force on the crank. The output is a guess.

The **lever knife** is for a few animals: flat steel on a bolt along the end of a trough, about a fifth of the cost and without bearings.
Hard beet asks ± 400 N at the edge, ± 13 kg at the grip. The steel (50 × 4) then bends at ± 26 N/mm², so plain S235 is enough; it only
needs sharpening more often than tool steel. The feet reach under the grip, otherwise pushing down tips it. The pusher stops 25 mm
before the knife, so your hand stays outside the trough. It gives slices; a second cut makes strips.
