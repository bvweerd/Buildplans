# Plan: designs for somebody who can weld

Proposal, nothing of it is built. Today every design is timber; steel exists only as bought hardware.

## Where steel wins

Steel is not a stronger plank for everything. Worked out from the sections (E 210 000 N/mm², timber as in `core/strength.js`):

| Section | Stiffness EI (10⁹ N·mm²) | Weight |
|---|---|---|
| 45 × 45 C14 | 2.4 | 1.0 kg/m |
| tube 40 × 40 × 2 | 15.4 | 2.4 kg/m |
| 45 × 95 C24 on edge | 35.4 | 2.1 kg/m |

So: six times as stiff as timber **of the same size**, but a 45 × 95 on edge is stiffer still and far cheaper. Thin tube at a DIY store
costs ± 80 kr/m (25 × 25 × 1.5, Hornbach and Bauhaus, seen in search results December 2026) against ± 31 kr/m for 45 × 95. Steel is worth it for:

- **slender and rigid**: a welded corner needs no brace or rail, so knee room and an open look;
- **heat, wear and knocks**: fire, sparks, hammering;
- **thin outdoors**: gates, arches and racks where timber gets heavy or rots.

Cabinets, beds, sheds and animal houses gain nothing and stay timber.

## Designs

**Tops, seats, shelves and infill stay timber**, so the site keeps its character and the existing blocks (`top.js`, `boarded.js`).

| Group | Designs | New compared with what there is |
|---|---|---|
| 1. Furniture on a welded frame | dining table (U, trapezium or X legs), matching bench, coffee table, narrow hall table, desk, bar stool | slender legs, no knee braces |
| | open bookcase / wall rack with welded ladders | thin uprights, no cross rails |
| 2. Workshop | **welding table** (thick flat bars with gaps for clamps), heavy workbench, vice stand, cart for welder and gas bottle, grinder stand, material rack with arms | takes sparks, heat and hammering |
| 3. Fire and garden | fire basket, swing-arm grill on a tripod, firewood rack, rose arch, plant supports, planter with a steel frame | timber cannot do the first two |
| 4. Yard | garden gate and farm gate (steel frame, timber infill), boot scraper, hay rack, garden cart frame | a gate frame that does not sag |
| 5. Buildings (last) | stairs with steel stringers, railing, veranda posts | needs structural checks; preliminary designs only |

**Not**: anything that lifts or carries people overhead or on the road (hoist, engine crane, car stand, trailer, tow bar), pressure
vessels, stoves inside a house, and play equipment. A bad weld there kills, and a drawing cannot check the weld.

Mostly new designs, not a "steel" choice in old ones: legs, joints, steps and tools all differ. A shared top or block is enough reuse.

## What the model needs

The geometry (convex parts, mitres, assemblies, cutting plan) fits. What assumes timber:

| Where | Now | Needed |
|---|---|---|
| `catalogue/` | timber and sheets | `steel_se.yaml`: square and rectangular tube, flat bar; wall thickness, lengths for sale, price, density 7850, grade |
| `core/model.js` | `kind: 'beam'` is always wood (`isWood`) | a material per group, so checks can ask for it instead of assuming |
| `analysis/stability.js` | weight = outer volume × density | cross-section area for tube: a 40 × 40 × 2 would otherwise count over five times too heavy, and hide a tipping risk |
| `core/strength.js`, `b.bending` | EN 1995, solid section | EN 1993: hollow section, yield strength, buckling of slender legs, sway of a frame without braces |
| fastening | bolt, screw, glue | `b.weld({ … })`: line, throat a, length, continuous or stitched; it joins parts for the "fixed to something" check |
| `analysis/verify.js` | screws start in wood; bolts ≥ 4·d from the end (splitting) | screw through a holed steel tab into timber; edge distances for steel; no bolt clamping an empty tube without a sleeve |
| `analysis/corrections.js` | adds second screws to every beam ≥ 70 wide and ≤ 45 thick | skip steel |
| `analysis/lists.js` | 3 mm kerf, 2.7–5.4 m, wood oil, `costs.wood` | kerf and lengths per material; primer + paint for steel; welding wire, discs, end caps, gas |
| `output/`, `app/` | texts and colours say timber | weld symbols (ISO 2553) on the drawing, weld beads in 3D, own colour and heading for steel |
| `output/manual.js` | saw, drill, screw | grind clean, tack, check the diagonals, weld in an order that limits warping, grind, paint |

Angle iron waits: an L is not convex (it can be two shapes through `continuationFrom`). Tube and flat bar cover nearly all of groups 1–4.

## New guards (for CLAUDE.md once this starts)

- Rule 1 becomes: solid spruce, **or a welded steel frame with timber where you touch it**. Rule 6 gets a separate skill level: MIG/MAG
  or stick, angle grinder; no TIG, bending machine or plasma cutter. The card and the first page say "welding needed".
- Wall ≥ 2 mm by default: 1.5 mm burns through easily for a beginner. A thinner wall is a choice with a warning.
- Timber moves on steel: tops on slotted tabs, never clamped tight.
- Open tube ends get a cap or plate; outdoors closed all round or with a drain hole at the lowest point. Vent holes if it goes to a galvaniser.
- Weld bare steel only: never galvanised or painted (toxic fumes), never a closed drum or tank. Timber goes on after welding.
- Every weld can be reached with the torch, and frames fit the bench: build flat frames first, then join them.
- Visible welds are ground flat only where the strength does not depend on them.
- Shop tube often has no stated grade: do not count on S235 without a label or certificate.

## Order

1. **Base**: catalogue, material per group, hollow sections in weight and strength, material-aware checks. Proof: the snapshot of
   all existing designs stays equal.
2. **Pilot: dining table with two welded leg frames.** Uses the existing top; needs `b.weld`, tabs, caps, sway check, weld symbols,
   manual steps, paint and shopping list. Blocks `weldedFrame.js` and `steelTabs.js`.
3. **Second pilot: welding table.** Mostly steel, heavy, and the first thing a welder makes. Shows whether the lists work without timber.
4. **Stop and look**: the owner judges drawings and price, ideally after somebody built one.
5. Rest of groups 1 and 2, then 3 and 4 as families on the same blocks. Search words, translations and pages per design as always.
6. Group 5 only when there is demand.

## Decide first

1. Is steel welcome on a site about spruce? Advice: yes, as a filter "welding needed", not as a category of its own; a table belongs
   with the tables.
2. Which shops? DIY stores sell 1–3 m at a high price; a steel merchant sells longer lengths (Ahlsell lists 40 × 40 × 3 in 10 m,
   price only after login). Advice: lengths of both, one real price list before step 1.
3. The sales price: load-bearing steel for buildings that is sold can fall under CE marking (EN 1090). Advice: no sales price for group 5.
