# Architecture

Every design is one parametric source file; the 3D model, drawings, manual, cutting plan, shopping list, costs and checks
all follow from it.

## Principles

1. **No build step, no framework.** Static ES modules on GitHub Pages; three.js and js-yaml from `configurator/vendor/`
   (`npm run vendor`) through an import map. The content security policy holds a hash of that map. Reading a
   photo of a receipt (`app/stock/receipt*.js`) uses tesseract.js from the same folder, loaded at the first photo; its worker has
   the rules of its own file, so the policy of the page stays as it is. `node tools/receiptocr.mjs` measures it on drawn receipts.
2. **Deterministic, no DOM.** The whole pipeline runs in Node, so the sweep and the snapshot recalculate every design at
   hundreds of settings.
3. **Change behaviour with proof.** A refactor leaves the snapshot equal; a deliberate change updates it in its own commit.
4. **Meaning as data, not as text.** Parts carry `role` and `visible`, messages a `code`, hardware a kind. Code that filters
   on the name of a part breaks when somebody renames it.
5. **A construction used by two designs becomes a block.**

## Pipeline and layers

```
catalogue/*.yaml ─► design.build(p, b) ─► corrections ─► lists ─► checks ─► output (3D, drawing, manual)
```

`calculate.js` runs it and returns `res` (`design, params, cat, model, partsList, cutPlan, fastening, finish, costs, limits,
weight, verify, sales`). `res.model` is the builder itself; output only reads it (the snapshot freezes it to prove that).

A module imports only from its own or a lower layer (`npm run layers`):

| Layer | Folder in `configurator/js/` | Content |
|---|---|---|
| 0–2 | `core/`, `currency.js`, `language.js` | geometry, catalogue, loads and strength, the builder (`model.js`), hardware shapes |
| 3 | `blocks/` | shared constructions; `steelFrame.js` and `steelRailing.js` hold welded steel; `blocks/house/` holds the timber-framed building (floor, walls, trusses, facade, wide door, wind bracing, insulation) |
| 4 | `designs/` | one file per design or family, a folder for large ones; register in `index.js`, and `list.js` made from it |
| 5 | `analysis/` | `corrections` (changes the model, runs first), `verify`, `stability`, `lists`, `sales` |
| 6 | `calculate.js` | the pipeline |
| 7 | `output/` | `svg`, `view`, `drawing2d` (A3/A4), `manual`, `viewer3d` |
| 8 | `app/` | start, state, settings form and steps, picking, influence, handles, undo, migration, downloads, tabs |

Outside: `catalogue/` (sizes, lengths, prices), `gallery/`, `en/`, `nl/` and `sv/` (generated), `site/` (their style), `tests/`, `tools/`.

## Loading designs

The page does not load `designs/index.js`: with every design in it that was three quarters of all code. It knows
`designs/list.js` (id, name, category, file, and the modules that file needs) and `designs/load.js` imports a design when somebody
chooses it. Tools and tests use `index.js`. `npm run register` makes `list.js` and the `modulepreload` links in `index.html`;
`tests/register.test.mjs` fails when they are out of date. `choose()` in `start.js` is therefore asynchronous: the design before
it stays until the new one is there, the last choice counts, and a failure gives a message with "Try again".

## The model

Its shape is in `configurator/js/types.d.ts`.

- **Parts** are convex polygons extruded over a thickness (`b.block`, `b.part`, `b.sheet`). `parts` holds only timber and
  sheet: what is sawn, counted and checked. Hardware is in `hardwareShapes`; cushions, felt, glass and insulation in
  `otherShapes`; `everyShapes(model)` gives everything in the order of making (depth sorting depends on it).
- **`role`**: function of the part (its name by default); set it where other code has to recognise the part.
- **`visible: 'upper' | 'front'`**: a face without screw heads.
- **Assemblies**: `b.begin(name, note)` … `b.end()`; every part and fastener remembers the path of open assemblies. Each gets
  a part drawing and its own step in the manual.
- **Separate units** (two benches, a post on its own footing): `b.newUnit()`, for the coherence check.
- **Messages**: `b.message('error' | 'warning' | 'info', text, code)` and `b.adjusted(text)`.
- Fields of the builder are not written directly (`npm run layers` rejects `b.parts.push` and the like).

A design over 150 lines per function is split: a folder or functions per part of the building, each `(b, p, k)` and returning
what the next ones need (`polytunnel/index.js` shows the pattern). What is in `k` does not change afterwards.

## Languages

English source text is the key; `configurator/i18n/{nl,sv}.json` hold the translations. `t(text, vars)` translates when showing,
so logic, checks and snapshot always see English. It looks up the whole text, then with numbers as `{0}`, `{1}`, then in parts
(sentences, dashes, parentheses, short lists); what is missing stays English and is listed by `missing()`.
`template('… {name} …', { name })` marks a text with a free part. HTML uses `data-t`, `data-t-title` and so on. Text that already
went through `t()` is marked (`once`, `mark`) so it is not translated twice. One key has one translation. Language: `?lang=`,
the choice kept in the browser, else the browser's language. Swedish shop names (`name_sv`, `sv`) stay in every language.

Write translations in `{nl,sv}.json` only. `npm run register` divides them (`tools/texts.mjs`) into `i18n/<language>/common.json` for the
page and one file per design file, so a visitor fetches only what is on the screen. A text that is missing in those parts makes the
page load the whole dictionary once (`completeTexts` in `app/translate.js`); `translationgaps.mjs --divided` finds such texts.

## Links and saved settings

`#<design>?v=2&<parameter>=<value>` holds only what differs from the defaults. A link without `v` is version 1 (Dutch names);
`app/migrate.js` translates it with the closed table `names-v1.js`, and copies the old browser storage once. The fixture
`tests/fixtures/links-v1.json` (1070 links made with the Dutch version) proves geometry, fastening, checks and price are the
same. A deliberate change of a design changes its digests there: write the new ones for that design
only, after checking that nothing else differs (23 December: tie bolts of the greenhouse, 13 links). A next renaming gets version 3, its own table and its own fixture. `?admin=on` shows the sales price; that hides it, it
does not protect it. `/galerij/` redirects to `/gallery/`.

## Projects and the checklist

- A design is loose (only in the address bar) until it is saved with a name; from then on every change is saved in that project.
  `app/projects.js` keeps each project under a key of its own (`buildplans.project.<id>`: name, dates and a share link with
  **all** settings, so `migrate.js` reads old projects and a new default does not change them). `history.state` holds which
  project a page shows: a reload keeps it, a link or another design leaves it. Own offcuts are not part of a project.
- **Stock** (`app/stock/`): a list of bookings (in, out), each with an id of its own; the present stock is their sum, so bookings of
  two tabs or devices join in any order (`exportData`, `importData`, `onChange` in `store.js`). Undo is a booking too, with an id that
  follows from the one it takes back. The text box for offcuts is the timber of the same stock. It books only what somebody changes in it (`typing.js`). `items.js` is pure: `bookBuilt` takes off
  what a design used and puts its offcuts back, `toBuy` says what is still missing. The cutting plan gets `store.plan()`.
- **Matching furniture** (`app/style/`): one style (legs, apron, handles, finish), kept as `style` in the storage. `style.js` is pure:
  `dress` puts it on a design through the settings that design already has, and takes the nearest leg or apron size when the one of the
  style gives a fault there. A set is saved as ordinary projects.
- **What can I make from this?** compares the stock with `configurator/timber.json` (`npm run timber`: what every design needs at its
  defaults); `check.mjs` fails when a line of it is old.
- `save()` compares the stored link with the one this tab knows; when another tab wrote something else, it refuses and
  `app/projectPanel.js` asks. What could not be saved stays in the address bar, with a message (`app/notice.js`).
- `app/ticks.js`: a tick holds the quantity that was bought, under a key of article + size (`buildplans.ticks.<project or
  design>`). It counts only while the list asks for exactly that; otherwise the row shows as changed, or under "no longer on
  the list". `app/checklist.js` shows it.
- `app/host.js` knows where the page runs: on its own site, or in a frame inside Nextcloud (`docs/nextcloud.md`). Addresses of files, the
  window with the address bar and the browser storage (per user) come from there.
- `app/sync/` keeps projects and stock outside the browser too. In Nextcloud every project is a file: `projectFile.js` says what is in it,
  `cloudProjects.js` connects the projects to `app/common/`, which every app shares ([shared.md](shared.md)). The stock is one file, and so is everything
  on the public site when somebody chooses a file there: `merge.js` joins what two devices did, without writing anything over.
- A project has an id of its own in every browser. `key`, which is in its file, is the same everywhere: bookings of the stock and tasks go by that.
- Without internet (`configurator/sw.js`): the page, the catalogue and its texts are kept at the first visit; designs, pictures and the receipt scanner when they are used.
- `app/tasks/` (only inside Nextcloud): the shopping list less the stock as tasks, through CalDAV. Ticks belong to a device, so each
  device remembers which tasks were done when it looked last.

**One part at a time on a phone** (up to 860 px): `body[data-part]` is `model`, `form` or `results`, set by `showPart` in `app/start.js` and the bar `.parts` at the bottom;
a wide screen shows all of them and ignores it. A viewer that was hidden frames the model again when it shows (`unseen` in `viewer3d.js`).

**Augmented reality** (`app/ar.js`): a button on the 3D view; on a device that cannot do it, it says which can. `common/arstage.js` bakes the meshes that the 3D view shows into a few in
metres, in a scene with a renderer of its own; `common/ar.js` puts it down where the phone aims (Android, WebXR), in true size or as a model on the table, and lines it up
by two real corners. iPhone: a still copy as a file for Quick Look. In true size posts disappear into the ground; what
hangs on a wall keeps its height above the floor. It is for looking, not for
measuring, and the panel says so. `tools/fakexr.js` plays the phone in the tests; on a real one it is not tried yet.

## Editing by picking a part

- `app/picking.js` keeps the picked part (name + number, `selection.js`), lights it up in `viewer3d.js` and on the sheets
  (`makeDrawings(res, { pick: true })` adds `data-part`; prints and downloads leave it out) and fills the side panel.
- `app/influence.js` changes each setting once in quiet moments, builds only the model (`buildModel`) and compares: a part
  whose shape or number changes gets that setting; when it only moves, the setting comes under "Only moves this part". The same
  measurement gives the dimensions that can be dragged (`handles.js`).
- `app/steps.js` sorts the settings into size, layout, timber, load and "More options"; `settingsForm.js` makes one field per
  setting and moves it between the whole design and the picked part.
- `body[data-ready]` is set when everything is calculated, measured and drawn; tests wait for it.

## Adding a design

1. Copy a similar design (e.g. `designs/sideTable.js`) or add it to its family; use blocks.
2. `parameters`: sliders and choices with min, max and step.
3. `build(p, b)`:
   - `b.block({ name, section: '45x95', min, max })`: straight part; `rip: 87` for a ripped board
   - `b.part({ name, section, poly, n, as, length, angleA, angleB })`: sloping part
   - `b.sheet({ name, kind: 'limfog_furu', thickness: 18, min, max })`
   - `buildTop(b, p, { x0, x1, y0, y1, z })` with `...topParameters({ … })`
   - `b.bolt({ pos, dir, clamp })`, `b.screw({ pos, dir, through, receive, type })`, `b.hardware(…)`, `b.angleBracket(…)`
   - `b.size('front' | 'side' | 'top', p1, p2, 'h' | 'v', side, level)`: dimension line
   - `b.bending(…)`, `b.tilt(…)`, `b.infoLine(label, value)`, `b.step(text)`
4. Register it in `designs/index.js` and run `npm run register`, run the checks, update the snapshot in its own commit, `node tools/review.mjs <id>`.
5. Make it findable: `category` is one of `CATEGORIES` (`designs/index.js`), and `app/searchWords.js` gets one entry under
   the design's id (see below). Then `npm run gallery -- <id>`.

## Finding a design

The gallery and the dialog behind the design button share one search (`app/search.js`, pure). `app/searchWords.js` holds per
design id a comma list in `en`, `nl` and `sv`: the first term is what the thing is called and counts like its name, the
others are synonyms and uses; together they hold the words of the translated name, because an English page does not load the
Dutch and Swedish dictionaries. `CATEGORY_WORDS` does the same for the categories. Accents, capitals, parts of compounds and
small typing errors are the search's work, not the word list's. `tests/search.test.mjs` requires the entries and keeps a table
of real questions: add to it when a search gave the wrong thing.

A category is only presentation (the dialog, the gallery and their filters): links and saved projects hold the design id.
The gallery page (`tools/gallery.mjs`) holds every design, filters with `?q=&cat=&price=&place=` in the address, and is
also where the dialog reads the prices and pictures.

## Pages for search engines

Search engines ignore what is after a `#`, so to them the configurator is one page. `npm run pages` (`tools/pages.mjs`) writes plain
HTML in every language: a home (`index.html` is the English one), a page per category, and a page for each design in
`tools/pageNames.mjs` with its drawing, cut list, shopping list and steps at the defaults. They are generated and never edited by hand;
`tests/pages.test.mjs` fails when they are out of date. The address follows from the name in `pageNames.mjs` or the translated
category: a page that is live keeps its address. `index.html` still sends links with a design (`#…`) or `?lang=` to the configurator.
`google*.html` proves to Google Search Console who owns the site: it has to stay.

## Drawing the 3D view

`viewer.render()` only marks the picture as out of date; it is drawn once at the next frame, however many things change before it.
`flush()` draws now, for what needs the picture itself (download, a click on a part, a resize, `data-ready`).

## Rules of the drawings and lists

- Only sections from the catalogue; real planed sizes in mm (45 × 95, not 2 × 4). Crosscutting preferred; ripping is shown.
- First-angle projection (ISO 128), A3 landscape for the whole, A4 for details; scales 1:10, 1:5, 1:2. Position numbers return
  in the parts list. Visible lines solid, hidden dashed, centre lines dash-dot.
- Cutting plan: first-fit-decreasing over the standard lengths, 3 mm saw cut, 10 mm trim, cheapest combination.
- Screw length: point ≥ max(8·d, thickness) in the second part; bolt = clamp length + 12 mm. Lists round up to packs.
- Outdoors: treated timber (NTR/AB above ground, NTR/A in contact) or untreated spruce with paint or oil clear of the ground;
  screws and bolts stainless or hot-dip galvanised.

## Checks on every configuration

| Check | What |
|---|---|
| Collision | separating-axis test in 3D: parts do not enter each other |
| Bolts | whole clamp length in timber, ≥ 2·d from the side, ≥ 4·d from the end |
| Screws | start and end in timber, do not stick out; 2 per crossing for boards ≥ 70 mm; not through a high rail |
| Coherence | parts touch or are joined, and every part is fixed to something |
| Hardware | on timber; hinges on one axis; what opens has a handle |
| Strength | bending stress and deflection with fm,k and E of the strength class (C14, C24; `core/strength.js`, `b.bending`; a round rod with `round: true`); limits in the messages |
| Tipping | load on the end or against the back, against the own weight |

Prices, availability and planed sizes (21 or 22 mm) differ per shop: they are indicative and come from `catalogue/`. Notes:
Byggmax timber comes in 2.7–5.4 m (steps of 30 cm, mixed); planed pine is 21 (and 15) mm and expensive; treated 45 × 145 is
cheaper than untreated C24; Byggmax has no limfog (prices from Bauhaus).
