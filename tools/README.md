# Checks and tools

Once: `npm install` and `npx playwright install chromium` (or set `PW_CHROMIUM` to a browser). Order for a new or changed design:
see [CLAUDE.md](../CLAUDE.md). Browser tools and texts run in English; `UI_LANG=nl` or `UI_LANG=sv` for another language.

| Command | What |
|---|---|
| `npm run quick` | before a commit: every check below except the UI test, for the designs your work since `main` touches |
| `node tools/changed.mjs` | which designs that are, and through which files |
| `npm test` | unit tests: share links of every version, parameters, strength |
| `npm run check` | every design at its defaults + 40 random settings (± 1 min); `node tools/check.mjs bookcase sideboard -n 300` for some |
| `npm run snapshot` | every design (defaults + 6 fixed settings) equal to `tools/snapshot.json`; `-- --update` records it again |
| `node tools/snapshot.mjs --show sideboard 0` | normalised output of one case (0 = defaults), to compare with `main` |
| `npm run types` · `npm run layers` | JSDoc types · layers, import cycles, builder API, functions ≤ 150 lines |
| `npm run register [-- --check]` | after a new or renamed design, category, import or translation: `designs/list.js`, the preloads in `index.html` and the texts per design in `configurator/i18n/{nl,sv}/` |
| `npm run timber [-- <ids>]` | after a change of the timber or sheets of a design: `configurator/timber.json`, for "What can I make from this?" (`check.mjs` tells when it is old) |
| `npm run translation` | every fixed UI text in Dutch and Swedish, same placeholders |
| `node tools/translationgaps.mjs sv [-n 10] [design …] [--write] [--strict]` | texts from the models without a translation (± 3 min for all) |
| `npm run uitest [-- words]` | UI tasks in a real browser: desktop, tablet, phone, all languages, axe; failures → `tools/out/uitest/` |
| `npm run manualcheck [-- id …]` | every manual fits page and frames |
| `node tools/review.mjs sideboard --variant "columns=4"` | sweep, images and UI test of one design → `tools/out/` |
| `node tools/images.mjs sideboard ["columns=4"]` | only its images (3D from 4 sides, drawings) and UI test |
| `node tools/closeup.mjs id …` · `node tools/manual.mjs id ["a=1"]` | close-ups · manual pages as PNG |
| `node tools/reach.mjs [<id> …]` · `node tools/dowels.mjs [<id> …]` | screws whose head lies behind a part of an earlier step of the picture manual (`tests/reach.test.mjs`) · screws that run into a dowel (`tests/furniture.test.mjs`) |
| `node tools/crossings.mjs [<id> …] [--variants]` | screws that run into each other and found no free place (`tests/crossings.test.mjs`); `analysis/spread.js` moves the others a few mm aside after building |
| `node tools/visible.mjs` · `node tools/longscrews.mjs` · `node tools/clashes.mjs [<id> …]` · `node tools/shortbites.mjs [<id> …]` · `node tools/corrections.mjs` | screw heads outside · screws through a high rail · screws and bolts that run into a bolt · screws that hold too little in the part behind (`tests/screwBite.test.mjs`) · designs that lean on the corrections (all should be 0; at the defaults `tests/corrections.test.mjs` keeps it so) |
| `node tools/swing.mjs [<id> …] [--variant "a=1&b=2"] [--all]` | turns every door, window, lid and hatch about its hinge axis and reports what it runs into (`tests/swing.test.mjs`) |
| `npm run gallery [-- id …]` | gallery images and page (`--page`: page only) |
| `npm run pages [-- --check]` | the pages for search engines (`index.html`, `en/`, `nl/`, `sv/`, `sitemap.xml`); also after a change to one of their designs, a price or a translation |
| `npm run offline [-- --check]` | after any change in `configurator/`, `catalogue/` or `gallery/`, as the last step: `configurator/sw.js`, for use without internet (also in `npm test`) |
| `npm run common` | the files that every app shares, against `tools/common.json` ([docs/shared.md](../docs/shared.md)) |
| `npm run nextcloud` · `npm run nextcloudtest [-- words]` | packs the Nextcloud app in `dist/` · tries it in a real Nextcloud ([docs/nextcloud.md](../docs/nextcloud.md)) |
| `npm run vendor [-- --check]` | copy the browser libraries from `node_modules` and set the import map hash |
| `node tools/greenhouseVariants.mjs 10550 5000` | price table of a polytunnel in all variants |
| `node tools/digest.mjs` | digests of share links, for the fixtures of a next migration |

The review also runs on GitHub, with a runner per design, so your own computer stays free:

```bash
gh workflow run review.yml --ref <branch> -f designs="fence terrace" -f variants="fence:height=1800; terrace:railing=false"
gh run download <run id>       # images, manual pages, missing texts, and gallery + snapshot to copy into the branch
```

`check`, `snapshot`, `translationgaps` and `uitest` take `--shard 2/4`: the second of four equal parts, for a runner per part.

Shared helpers: `tools/lib.mjs` (catalogue, designs, random settings), `tools/server.mjs` (web server, browser), `tools/pool.mjs`
(work queue over the processor cores) and `tools/imports.mjs` (which modules a file needs).
