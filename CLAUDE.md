# Working agreements

Parametric construction drawings and a web configurator for furniture and outbuildings in spruce (some on a welded
steel frame), with the standard sizes of Swedish DIY stores (Byggmax, Bauhaus, Hornbach). Structure, model, languages and how to add a design:
[docs/architecture.md](docs/architecture.md). All commands: [tools/README.md](tools/README.md). What holds for all four apps: [docs/shared.md](docs/shared.md). Ideas and open work:
[docs/open-work.md](docs/open-work.md).

Everything in the repository is English; the UI is also in Dutch and Swedish. **The English text is the key** in
`configurator/i18n/{nl,sv}.json`: give a new text both translations at once. A message with a part name in it goes
through `template('… {name} …', { name })`, not a template literal.

Saved settings and share links are public data: after renaming a design, parameter or option value, old links must give the
same result (`configurator/js/app/migrate.js`, `tests/links.test.mjs`). Never edit `names-v1.js`.

## What a design must be

1. **Solid spruce boards and beams** (planhyvlat, konstruktionsvirke, trall). Sheet material (limfog, plywood) only as an
   option, unless the design needs it (drawer back). Or a **welded steel frame with timber where you touch it** (`designs/steel/`,
   `welded: true`), only where steel wins: slender and rigid, heat and knocks, thin outdoors.
   Tops and shelves: loose or glued boards (`top.js`); cabinets: posts +
   support laths + shelves (`cabinet.js`).
2. **Something you would want to buy**, not a basic frame. Beam ends bevelled or rounded, rails parallel to sloping posts,
   stiles flush with the boards; protruding rail ends and armrest fronts bevelled at 45° (`chamfer` on `b.block`; smaller than
   the distance to a bolt hole, ≥ 4·d to the end). No stubs, floating parts or odd overhangs; thickness, overhang and gaps
   consistent. Typical details belong: bearers in a wine rack, armrests on a swing bench, knee braces on an A-frame or
   pergola, entrance hole + hanging lath on a nest box, capping board on a planter, plinth + overhanging top on a cabinet,
   visible hooks when the name says so.
3. **Technically right and safe**: every part supported and fixed, forces through bolts/screws to floor or suspension, no
   impossible geometry (legs through a seat, chains through boards, overlap). Strength, deflection, tipping and edge
   distances are checked (`analysis/`, `b.bending`, `b.tilt`).
4. **Boards fill the face completely**: whole boards, the last one ripped (`distributeBoards`, `distribution`); never an
   empty strip, a shelf that stops short of the wall, or a lower shelf that stops at the legs (an end board between them, up to
   the end rail). Shelves, doors and rungs evenly spaced; one shelf goes in the middle.
5. **A setting that does not fit** is adjusted with `b.adjusted(text)` (yellow) or rejected in red, never silently. Limits
   keep the choices useful (door width 350–1000 mm, so 3 and 4 doors fit on 3 m).
6. **Can be made at home**: DIY-store materials and ordinary tools (cordless drill, mitre, circular/table saw, router); no
   honeycomb or presses. Welded designs: MIG/MAG or stick and an angle grinder; no TIG, bending machine or plasma cutter.

## Order of work

1. **Record feedback as a guard below first**, and check which other designs it applies to.
2. **Build from blocks** (`configurator/js/blocks/`); a construction used by two designs becomes a block, not a copy. First
   write the block so the reference design stays equal (snapshot), then move the others onto it as a deliberate change. Fix
   **from the inside**, 2 screws per crossing; `analysis/corrections.js` is only a safety net (at the defaults no design may use it: `tests/corrections.test.mjs`).
3. **`node tools/review.mjs <id> [--variant "a=1&b=2"]`**: sweep of 300 settings, 3D from 4 sides, drawings, UI test →
   `tools/out/<id>/`. Look at the images yourself, as a buyer and as a carpenter: a fault you see is a fault even when the
   check is green. Compare with the same thing online (Byggmax, Bauhaus, IKEA, byggbeskrivning); deviate only on purpose.
   Check in the UI too: drawings legible, nothing outside the sheet, every choice changes the preview, longest texts in
   Dutch and Swedish fit. Every assembly you make separately has its own drawing (`b.begin`/`b.end`).
4. **Before every commit** a code review (below) and `npm run quick`: types, lint, layers, translation, unit tests, and check, snapshot, manual and model texts
   for the designs the change touches (shared code: all of them). CI runs everything for every design; not through a pipe.
   After a new or renamed design `npm run register`; after any change of timber `npm run timber`; when `tests/pages.test.mjs` says so `npm run pages`; after a UI change `npm run uitest`; as the last step after any change of the site `npm run offline`; after a
   change to the manual, steps or assemblies `npm run manualcheck`, also with `UI_LANG=nl` and `UI_LANG=sv`. At the defaults
   every red message and every yellow "adjusted" counts as a fault.
5. **A deliberate design change**: first the code commit, then `npm run snapshot -- --update` in its own commit that names
   the changed designs. Look into a difference with `node tools/snapshot.mjs --show <id> <case>`.
6. `main` is the live site (GitHub Pages); refactoring branches are merged by the owner. Report what the review found and what you changed.

## Code review

Every change gets a code review before it is merged or handed over, also a small one and also one made by an agent. A green
test run is not a review: the first one of the stock and Nextcloud parts found 26 defects that every test had let through.

- **By somebody else than the maker**: a fresh agent (`/code-review`) or a person, who reads the whole diff and the files around
  it, not a summary. A large change is split by part (storage, stock, designs), with a reviewer for each.
- **Look for what tests do not see**: data that is lost, doubled or mixed between devices, tabs or people; a failure nobody is
  told about; old links and files that no longer open; wrong counts and units; input from outside that ends up as HTML.
- **A new or changed design** is read as a carpenter and a parent would: can it be made in the order of the steps and can
  every screw still be reached, does it work and can it be moved, what happens with children, glass, wind and tipping.
- **Prove a finding** with a short script or a setting that shows the wrong result. Fix the cause, and add a test that fails
  before the fix. Test data is not made to fit the code: write the expected result down first.
- **Report** what was found, what was fixed, and what was left and why. Nothing serious stays open.

## Guards: lessons from the owner's feedback

Check them before you deliver a design. `[auto]` = checked by `analysis/verify.js` or a tool.

**Fastening**
- [auto] At least **2 screws per crossing** for boards ≥ 70 mm wide.
- [auto] **No screws straight through a high rail**: from below at most ± 70 mm of rail (screw ± 100 mm). Higher (45 × 145
  under a seat): one continuous corner cleat against the rail, flush at the top, short screws up through it; above a leg at
  an angle from the leg. Block `cornerCleat`: outdoors treated läkt 28 × 45 flat, indoors planed pine 21 × 33 upright; no
  loose blocks per board. List: `node tools/longscrews.mjs` (stays empty).
- [auto] **A screw bites** at least 4·d in the timber that holds it, 3·d in a board under 30 mm (point ≥ 6 mm below its face): sink the head, or
  screw floor boards from above. List: `node tools/shortbites.mjs`; `tests/screwBite.test.mjs` (the list of old cases is empty and stays empty).
- [auto] **No screw heads in visible faces** (top of tops, seats, armrests, shelves; front of backrests): screw from the
  hidden side, point ≥ 5 mm below the face. Give visible parts `visible: 'upper' | 'front'` (`top.js` and `lid.js` do it
  themselves); without it a face does not count as visible.
- **One fastener is a hinge**: a cleat that cantilevers past its stile, or a leg on one bolt, gets a second screw as far away as the
  timber allows (ladder shelf, middle legs of the lounge bench, slats of the Christmas tree). Dowels, blind holes and screws in the steps are those of the model.
- [auto] **Bolts and screws that cross in one leg miss each other**: ≥ 10 mm between the axes (`clearOfBolts` in `basis.js`; list:
  `node tools/clashes.mjs`), and the nut lies free (not in the rail or cleat behind it; sink it otherwise). `tools/visible.mjs`
  lists screw heads on the outside: give a new one a reason there or move it inside.
- **Corner cleats instead of visible screws or pocket holes**; cleats not visible on a bottom or shelf. Exception: sheet
  kitchen cabinets may have pocket holes + glue in hidden sides only (underside of bottom and fixed shelves, top of rails);
  the underside of a wall cabinet and the fronts stay dowelled. Dowels remain a choice.
- [auto] **Every part is fixed to something** (screw, bolt, glue, wall hole), also edge boards, roof boards over the rear
  wall, corner pieces and braces. Edge board half on a rail: move the screw to the overlap or glue it to its neighbour.
- [auto] **Glue is on the drawing** (green line): `glued: true`, "+ glue" in the screw label, or `b.glueSeamLine(p1, p2)`;
  every `b.glue(n)` belongs to such a line.
- [auto] **Shiplap and weatherboarding move**: one screw per stud, ± 25 mm above the visible lower edge, through one board
  only (`works: true`). Never a hinge on the sloping face: lift-off hinges on the door edge, or a flat batten.
- [auto] **The order of making can be glued**: what is dowelled between two parts is made before those two are fixed to each other
  (rails before the last stile, cross rails before the second apron, the top last). `tests/glueUp.test.mjs` tries every design with dowels.

**Construction**
- A sloping back is not a leg through the seat: vertical leg + separate sloping stile, ending flush with the underside of
  the seat rail.
- **Sloping pieces fit the corner**: a brace bears fully on both faces (two cuts per end, no loose nose); Z-doors have a
  frame and braces from corner to corner (`brace`); knee braces square to post and beam (`knee`). Brace wider than the beam:
  plumb cut over the full beam height + horizontal cut (`clip`).
- **A door that opens outwards clears the eaves**: top of the leaf below the rafter ends and drip edge, also at the steepest
  roof pitch.
- [auto] **A fascia covers the whole plumb rafter end, up to the roof boarding, at every rafter height** (`tailCut`
  in `roof.js`); the roof is ventilated through a gap with insect mesh, never an open slot.
- [auto] **Over a wall the space between the rafters is closed**: blocking, and mesh over the slit above it, drawn too
  (`tests/eaves.test.mjs` measures it in every design with a wall under the rafters).
- A-frames, tall racks, loft and bunk beds: braces in both directions (a closed end panel counts as a disc).
- **Knee room under tables**: no cross rail halfway; the top rests on rails at the legs and a long beam on edge in the
  middle, braces beside it. Span > 1.6 m: a third frame, not thicker boards.
- [auto] **No technical warning at the defaults** (strength, deflection, tipping, edge distance: `tests/defaults.test.mjs`).
  First change the timber or the base; a limit of its own (`limit`, `need`) only with the reason or standard beside it.
- **A machine with a crank stands on long feet**: they reach past the frame on both sides in the direction of cranking.
- Suspension: chains on the seat frame (eye bolt through the rail) and through the armrest, rear eye higher than the front.
  Every hole through `b.hole(...)`.
- An armrest beyond the leg rests on a support with a 45° underside or a 45° knee brace, no straight block.
- **Benches**: sloping back (adjustable, ± 12°); arm boxes run to the rear with seat and back between them; capping boards on
  arm and back. The back is where you lean (tree bench: at the trunk, with room to grow).
- **Back boards run in front of the stiles and are screwed from behind**; no dowels in end grain outdoors, no boards clamped
  between stiles. Leg beside the rail with bolts, not one long screw into the end grain; seat frames: posts beside the long
  rails with M10 carriage bolts, T-joints with screws ≤ 100 mm, frames bolted through the posts; under lids the front is a
  ledge height lower.
- **Cabinets as a carcass**: sides start as low as the front; bottom and top run through; closed divider between bays; doors
  work with any number of columns. Open cabinet: a front rail at the top per bay; support laths 8 mm back and bevelled. The
  top overhangs overlay doors.
- **Chests are furniture, not crates**: no visible end grain (corner lath) and a mitred plinth, both screwed from inside; the
  lid overhangs them.
- **Walls are closed up to the lid or roof**: the top board follows the slope; ventilation through gaps, not a hole.
- **Outdoor roofs**: felt/shingles on the boarding and drip edges (`roof.js`); small roofs a strip of felt folded round. A
  gable roof closes at the ridge (one half runs over the other).
- **Planters have a liner**: EPDM in one piece, corners folded, over the top of the wall, nailed every 150 mm under the
  capping board; raised: bottom + walls with drain holes, on the ground only walls.
- **Turning parts** have a round end with ≥ 4·d timber along the grain; bevel only the free side. Trellis gets a cover lath
  over the ends. Loose top boards: spread a few mm over the gaps, never rip a strip or drop a board. Look with
  `node tools/closeup.mjs <id …>`.
- **Buildings as a carpenter builds them**: footings under edge beams, joists ≤ 600; bottom rail + studs at 600 + top rail;
  every opening king + jack stud and a double header on edge (window: sill rail + cripples); trusses = two rafters + tie;
  cladding screwed into the timber that is really there; gable up to the råspont, bargeboard over it, filler rail in the
  overhang; doors and windows from `windowFrame.js`/`door.js`/`window.js` through `translated`, never redrawn.
  **Friggebod defaults: ≤ 15 m² and ridge ≤ 3.0 m.** Say when a footing has to reach below the frost line.
- **Polytunnel** (reasons and formulas: [docs/polytunnel-concept.md](docs/polytunnel-concept.md)):
  - ladder arch lath – blocks – lath, ripped from 45 × 95, joints staggered and on a block; no multi-layer laminate.
  - laths count as C14 (ripped, outdoors), tension + bending together (docs, "two ways to fail"); never a fixed 12 or 16 N/mm².
  - order: blocks higher for bending, longer (less free lath) for shear per segment, only then arches closer together.
  - blocks 45 × 45, straight, bow l²/8r ≤ 1 mm (± 150 at r 2.9 m), no solid block over a segment, no pieces of lath.
  - glued double laths when one layer fails or only just passes; "one layer" stays a choice.
  - arch spacing from the standard sheet (2100 over 2/3/4 bays), length in whole sheets; few controls, the design picks the
    system. Tie at ± 2 m or free space is a choice (gothic: tie by default).
  - show strength as % of what the standard asks (100 % = exactly enough), not "utilisation"; the user picks spacing and
    minimum strength (70–200 %, below 100 % a warning "own risk"); safety factors stay.
  - design basis: Eurocode (default) or EN 13031-1 B15/B5 (B5 temporary only, with a warning); stiff cladding = class A15,
    deflection still checked.
  - tension too high for 3 screws: double tie, M10 bolts through the block (150 long), ≥ 7·d timber past the bolt.
  - end wall film clamped under laths every ± 300 mm; on the end arch on its outside, bent flat; clear of the opening door
    and hinges; clamping profile only along sill and clamping rail. Nothing sticks out above
    the arch plane: the clamping rail lies between the arches, screwed at an angle from inside into the block.
  - sheet seams on a stud; door ≤ half a sheet. Sill ends flush with the end arch, each with its own bracket (no stub).
  - anchors: standard brackets 90 × 90 × 40/65 with a concrete screw. Cannot carry the snow: say "sweep snow / film off".
- **A tarpaulin is pulled over continuous rounded edges**: laths along both eaves and one at the front, flush, and a higher
  middle lath, so it is tight and rain runs off to both sides; never over loose lath ends or a gap at the front edge. The steps give the tensioning order.
  The tarpaulin carries: few frames (bays up to 1.3 m by strength), no lath wall.
- **Multiwall sheet decides the spacing**: whole sheets fit, seam on a truss. Greenhouse 16 mm: 1050 wide, seam 20 → 1070 or
  535, end bay sheet − 28.5. Top rail fails the thrust over two bays: a tie on every truss. Footing under every stud (or a
  strip) with a bracket inside.
- **What is heavy and used in more than one place moves** (threshing machine, 160 kg): two wheels at the heavy end that hang free
  in use, handles at the other end; it stands on its legs, never on castors, and no leg lies beyond the axle.
- **Moving is worked out** (`blocks/moving.js`): one person lifts up to 25 kg. Above that first wheels or a lever that sets it on
  wheels, then loose halves; "carry it with three people" is no answer. Where people play, the levers are loose.
- **Flat door**: frame + ribs ≤ 200 mm under hardboard, or EPS/PIR 30 mm between ribs ≤ 600 mm with expanding PU glue; sheet
  ≤ 2 mm play per side.

**Hardware, doors and windows**
- [auto] **Hardware has a position** (`b.hardware`, `b.angleBracket`, `b.wallAnchor`): in 3D, in the order list and dimensioned.
  `b.article` only for loose goods (chain, felt, glue).
- **Brackets only hidden or as building hardware**, never as a visible structural joint: double beam + carriage bolts, half
  laps, dowels, studs screwed up through the bottom rail.
- [auto] **Hardware lies fully on timber**; bracket inside the last rafter/rail; wall anchor no longer than the part is deep.
- [auto] **Wall anchors out of sight** (below the top part); on top only when nothing else fits.
- [auto] **A lid level with the board beside it turns at the top of the joint** (`jointHinge` in `blocks/lid.js`): with the knuckle
  below it jams after a few degrees (`tests/buildable.test.mjs`).
- [auto] **Hinges of one leaf share one axis** (`hingeAxis`, `pin`), each on a ledge/rail: a Z-door with three hinges has three
  rails with a brace between each pair. **Both leaves are fixed** in the same plane, so a door never ends where nothing is.
- [auto] **What opens can be gripped**: handle, knob, catch or grip hole (`gripHole`: 2 × Ø30, saw out between).
- **A door with a lock gets a lock case**: 180 × 16, ± 80 deep, backset 50, handle hole Ø20, outside a cylinder hole 72 mm below
  it, strike plate; lock stile wide enough. Sheds: hasp + padlock or bolt.
- **Frames as in practice** (Nordiska Fönster, Bauhaus, Hus AMA): frame 20 mm smaller than the opening; wedge pairs with the
  karmskruv beside them at hinges and strike plate, > 1200 wide also top centre; window on bärklossar 75 mm from the corners
  (and under a mullion); joint with drevremsa, vapour-tight sealant inside, no foam; architrave covers frame + joint; sill
  flashing ≥ 14° and 40 mm past the architrave; droppbleck above. Sash for insulating glass laminated (2 × 45 × 70, 90 deep),
  glass on setting blocks. Windows and outside doors show their U-value (`insulation.js`); above 1.1 W/m²K an info message
  (BFS 2026:9, buildings heated from 50 m²).

**Welded steel** (reasons: [docs/welding-plan.md](docs/welding-plan.md); blocks `steelFrame.js`, `steelRailing.js`)
- [auto] **Every steel part has a weld and every weld (`b.weld`) lies on two steel parts**; mitred corners and every crossing welded round.
- Wall ≥ 2 mm by default; 1.5 mm is a choice with a warning. DIY-store tube counts as S195, only merchant tube as S235.
- **Timber moves on steel**: screws with a washer through slots, from the hidden side; timber goes on after welding and painting.
- Open tube ends get a plug, cap or plate; outdoors closed all round or with a drain hole. Weld bare steel only.
- Flat frames first, joined afterwards; a weld that carries load is not ground flush. Every weld can be reached with the torch.
- **Turning parts of steel** hold without the weld too: drum bars run through slots in the discs, pegs are bolted with the head
  inside. What sets a clearance sinks away from the turning part when a bolt works loose.
- Nothing that lifts or carries people overhead or on the road, no pressure vessels, stoves indoors or play equipment. What carries
  people or a roof is `preliminary: true`: a warning and no sales price (EN 1090).
- In a stable and around children: no gap for a hoof, head or halter, no sharp rod ends.

**User interface**
- A person picks a part on the 3D model, a drawing or in the parts list and edits what belongs to it. Which settings belong to
  a part is measured (`app/influence.js`), never listed by hand. New parameter: check its step in `app/steps.js`, give it
  `isVisible` when it does nothing with the current choices.
- Important choices first, the rest under "More options"; a choice between shapes gets pictures by itself.
- [auto] **A design can be found**: an entry in `app/searchWords.js` (the words people use in English, Dutch and Swedish,
  synonyms, what it is for) and the right one of `CATEGORIES`; a category is only presentation, never part of a link.
- **On a phone the settings get the whole screen**: one part at a time (model, settings, results) in the bar at the bottom; the model never stays over
  the settings. Only a picked part has its settings under the model. No button out of sight in a row that has to be pushed aside; the shopping list is cards, only a table
  of numbers may move sideways inside its own frame.
- Every action also works by keyboard and on a phone; focus stays where the person was; a drag is one
  undo step. A warning is never less visible than before.

**Manual**
- [auto] **Show how to make it**: every assembly in sub-steps per kind of part, hardware drawn and counted in its own step
  (`output/manual.js` derives it from `b.begin`/`b.end` and `b.hardware`).
- [auto] **The order of the code is the order of the glue-up** (`tests/glueUp.test.mjs`, `tests/buildable.test.mjs`): rails first, then
  the posts pushed on from both ends; rails that close a frame all in one step (same name, the difference in brackets). `b.begin`
  with `apart: true` for a part that is made on its own and placed at the end.
- [auto] **Hardware counts as on the shopping list**: `unit: pair` in the catalogue and `count` 1 + 0 or 0.5 + 0.5 per place gives
  "1 pair"; ground anchors and post bases go with the part they hold (`tests/manual.test.mjs`).
- [auto] **Fits the page**: nothing outside sheet or frame, nothing silently left out. The cutting plan and the steps run on over
  several sheets (`tests/cutPlanSheets.test.mjs`).
