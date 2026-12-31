# Machines from field to table

What a small holding with ± 1000 kg of grain a year needs, in the order of the work, and what each design is based on. None of the
machines has been built yet; prices of bought parts are estimates. Threshing: [threshing-machine.md](threshing-machine.md).

| Work | Design |
|---|---|
| sowing | `seedDrill` |
| weeding; earthing up potatoes | `wheelHoe`, with a stirrup hoe or a ridging body |
| lifting potatoes | `potatoFork` |
| threshing and cleaning | `threshingMachine`, or by hand `threshingBox` and `winnower` |
| drying and keeping | `grainDryer` |
| husks off oats and spelt | `grainDehuller`, then the `winnower` |
| flour | `grainMill` |
| feed beets | `rootCutter` |
| butter | `butterChurn` |
| kindling | `kindlingSplitter` |

Left out on purpose: an oil press (tonnes of force and a hardened screw) and a hydraulic log splitter. Timber wins nothing there and a mistake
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

## Dehuller

Three ways, and why it became the first:

- **Impact** (a rotor throws the grain against rubber). The [Tiny Oat Collider](https://seedsovereignty.info/home/free-resources/seed-production/seed-processing/tiny-oat-collider-oat-dehuller-project/)
  (open design, CC BY) was built and tested twice: plywood rotor with 12 channels straight on a 0.25 kW motor of ± 3000 rpm, 1.5 kg/min,
  ± 90 % clean in 3 to 6 passes, oats at 16 % moisture. A ring of polyurethane of 90 shore worked better than steel, and speed control was
  hardly used, so no inverter. Spelt comes out of its husk by impact too: in a [laboratory device with compressed air](https://diebodenkultur.boku.ac.at/volltexte/band-49/heft-3/graeber.pdf)
  nearly completely, with less than 1 % broken at 13–16 % moisture.
- **Rubber disc in a hand mill**: cheap and gentle, but [± 2 kg per hour](https://eorganic.org/node/13028) and the disc wears.
- **Hammers in a screen**: the [farm-built machine](https://projects.sare.org/project-reports/fne11-731/) for spelt works very well, at 7.5 kW and $13,000.

Speed: a grain leaves straight channels at ± 1.25 × the speed of the rim (friction 0.3). Ø200 at 2800 rpm = 29 m/s at the rim, ± 37 m/s for the
grain; for rice [37.5–40 m/s](https://www.mdpi.com/2077-0472/15/22/2380) is best. An oat dehuller [broke spelt](https://eorganic.org/node/13028)
until it ran much slower, hence Ø160 (23 and ± 29 m/s) for spelt. **That rotor is unproven**, like the throughput.
[Moister oats break less but keep more husks](https://journal.fi/afs/article/view/5771): 9 % of the grains at 10.4 % moisture, 25 % at 15.4 %.

The rotor turns clockwise, so grain that leaves at the bottom flies square against the chute, which is the lower left side of the ring.

Safety: the rotor weighs ± 1 kg and holds ± 250 J, as much as a brick of 2.5 kg that falls from a roof 10 m high. Stress from turning is below
1 N/mm², and a bolt holds each wedge (± 120 N) without the glue as well. Round it stand 45 mm of timber and the rubber, held by plates that only
come off with a spanner. Reach (EN ISO 13857): a round opening up to 40 mm asks 120 mm, the pipe is ± 300 mm long; mesh of 19 mm asks 120 mm, the
outlet has 250 mm.

## Potatoes

**Earthing up** by hand is normal: ridging bodies for wheel hoes are [sold everywhere](https://growhoss.com/products/plow-set). A person pushes 150–250 N for
a longer time; turning a strip of loose soil of ± 100 cm² takes about 200 N (20 kN/m², light soil). So light soil, 3 to 5 cm at a time.

**Lifting with a pushed tool does not work**: a share under the ridge moves a strip of 40 × 20 cm, 2 to 4 kN, more than ten times what a person
can push. So a fork that uses body weight. Shops sell a [harvest fork with 9 tines at 2 inches](https://www.johnnyseeds.com/p-5484-johnnys-520-broadfork.aspx)
and broadforks with 5 tines for € 118–280. This one has round steel of 16 mm at 58 mm (42 mm between them).
300 N on the handles gives ± 330 Nm at the bar: spread over all tines that is ± 90 N/mm² (S235), on one tine it is far beyond yielding,
hence the warning about stones. A fork with four forged tines is the tool for stony ground.

## Kindling splitter

The blade stands still and the hammer moves, as in the cast-iron splitters from the shop (ring of 165–230 mm, [1 495 kr](https://www.pricerunner.se/sp/kindling-cracker.html),
lever models on the wall ± 450 kr). The blow (± 65 J for 2 kg) goes straight down through blade, steel pad and base board, so no screw carries it.
The ring ends 90 mm above the edge: the hammer meets the wood and the rim before the blade. Flat S235 with an edge of 30° is enough for wood.
A bought splitting wedge ([199 kr](https://www.jula.se/catalog/tradgard/motorsagar-och-vedklyvning/vedbearbetning/avverkningsverktyg/klyvkil-015326/)) was left out: it
tapers, has no holes and works loose between straight timber.
