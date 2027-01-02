# Buildplans

[![CI](https://github.com/bvweerd/Buildplans/actions/workflows/ci.yml/badge.svg)](https://github.com/bvweerd/Buildplans/actions/workflows/ci.yml) [![Ko-fi](https://img.shields.io/badge/Ko--fi-support-ff5e5b?logo=ko-fi&logoColor=white)](https://ko-fi.com/bvweerd)

[Nederlands](README.nl.md)

Web configurator with parametric construction drawings for wooden furniture and outbuildings, using the standard sizes and
prices of Swedish DIY stores. Every design gives a 3D model, working drawings, an assembly manual, a cutting plan, a
shopping list and a cost estimate, and is checked automatically for construction and strength. In English, Dutch and Swedish.

Save designs under a name with **Projects** (kept in your browser only; *Copy link* takes a design to another device). In
**Shopping & costs**, *Checklist for the store* turns the shopping list into rows to tick on a phone, saved per project. It also runs [as an app in your own Nextcloud](docs/nextcloud.md), with every project as a file there. After the first visit it also works without internet. On a phone that can do it, *View in your space* shows the design through the camera, in true size or on the table.

**Online:** https://bvweerd.github.io/Buildplans/ · **Configurator:** https://bvweerd.github.io/Buildplans/configurator/ · **Gallery:** [`gallery/`](https://bvweerd.github.io/Buildplans/gallery/)

The strength checks are simplified and indicative: check sizes, strength and safety yourself before you build.

## Locally

```bash
python3 -m http.server 8000     # in the root folder; open http://localhost:8000/configurator/
npm install                     # only for the checks and tools
npm run check                   # calculate all designs
```

## Documentation

- [docs/fastener-stock.md](docs/fastener-stock.md): a basic stock of screws, bolts and brackets (also [in Dutch](docs/nl/basisvoorraad.md))
- [docs/joints-and-ergonomics.md](docs/joints-and-ergonomics.md): rules of thumb for joints, and comfortable sizes
- [docs/threshing-machine.md](docs/threshing-machine.md): settings, wiring, calculations and first test of the threshing machine
- [docs/nextcloud.md](docs/nextcloud.md): the app for your own Nextcloud, and projects in a synchronised file
- [docs/glossary.md](docs/glossary.md): shop terms in Swedish, English and Dutch
- [docs/architecture.md](docs/architecture.md): how the code works, how to add a design
- [docs/open-work.md](docs/open-work.md): open work and ideas
- [CLAUDE.md](CLAUDE.md): working agreements and design rules · [tools/README.md](tools/README.md): checks and tools

## Licence

© 2026 bvweerd – all rights reserved; own, non-commercial use allowed. See [LICENSE](LICENSE).
