# Designs for somebody who can weld

26 designs with a welded steel frame, in `configurator/js/designs/steel/`. The rules are in [CLAUDE.md](../CLAUDE.md) ("Welded steel").

## Where steel wins

Steel is not a stronger plank for everything. Worked out from the sections (E 210 000 N/mm², timber as in `core/strength.js`):

| Section | Stiffness EI (10⁹ N·mm²) | Weight |
|---|---|---|
| 45 × 45 C14 | 2.4 | 1.0 kg/m |
| tube 40 × 40 × 2 | 15.4 | 2.4 kg/m |
| 45 × 95 C24 on edge | 35.4 | 2.1 kg/m |

So: six times as stiff as timber **of the same size**, but a 45 × 95 on edge is stiffer still and far cheaper. Thin tube at a DIY store
costs ± 80 kr/m (25 × 25 × 1.5, Hornbach and Bauhaus, search results of December 2026) against ± 31 kr/m for 45 × 95. Steel is worth it for:

- **slender and rigid**: a welded corner needs no brace or rail, so knee room and an open look;
- **heat, wear and knocks**: fire, sparks, hammering;
- **thin outdoors**: gates, arches and racks where timber gets heavy or rots.

Cabinets, beds, sheds and animal houses gain nothing and stay timber.

## What there is

**Tops, seats, shelves and infill stay timber**, so the site keeps its character.

| Group | Designs |
|---|---|
| Furniture | dining table (U, trapezium or open legs), bench, coffee table, hall table, desk, bar stool, bookcase |
| Workshop | welding table, heavy workbench, stand for a vice or bench grinder, material rack with arms, welder cart |
| Fire and garden | fire basket, grill tripod, firewood rack, rose arch, obelisk, planter |
| Yard | garden gate, field gate, boot scraper, hay rack, garden cart |
| Buildings, **preliminary** | stairs with steel stringers, railing, veranda posts |

They sit in the category they belong to (a table with the tables), marked "welding needed"; the gallery filters on it.

**Not**: anything that lifts or carries people overhead or on the road (hoist, engine crane, car stand, trailer, tow bar), pressure
vessels, stoves inside a house, and play equipment. A bad weld there kills, and a drawing cannot check the weld.

Choices made on the way: no X legs under the table (they take the knee room and need a harder joint); one stand for vice and grinder,
because only the plate and the load differ; the stairs and the railing have one tube, 50 × 50 × 3, since 40 × 40 × 3 fails under 1 kN.

## How it is modelled

- `catalogue/`: tube, flat and round bar with wall, lengths, price and grade. A tube is a convex part with the area of its wall
  (`core/steel.js`: section, sway of a frame, buckling of a column after Eurocode 3).
- Yield strength S195 for thin tube from the DIY store, S235 for merchant steel; a weld with a throat as thick as the wall counts as strong
  as the tube.
- `b.weld(p1, p2)` is a line on two steel parts; it is on the drawing, in the manual step and in the wire and time estimate.
- `weldingDone` adds wire, discs, plugs, the warnings and the first steps; call it last.
- Angle iron waits: an L is not convex. Tube and flat bar cover these designs.

## Still open

- Prices of merchant steel, paint, welding wire, discs and fittings are **estimates** (marked in the catalogue): replace them by a real list.
- Nobody has built one yet: photos and lessons, above all warping and welding time.
- Bolts in steel are not checked (bearing, edge distance, crushing of an empty tube).
- The three building designs need a check by a structural engineer before they lose "preliminary".
