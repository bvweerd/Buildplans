# Bouwtekeningen

[![CI](https://github.com/bvweerd/Bouwtekeningen/actions/workflows/ci.yml/badge.svg)](https://github.com/bvweerd/Bouwtekeningen/actions/workflows/ci.yml) [![Ko-fi](https://img.shields.io/badge/Ko--fi-steunen-ff5e5b?logo=ko-fi&logoColor=white)](https://ko-fi.com/bvweerd)

Webconfigurator voor parametrische bouwtekeningen van houten meubels en tuinbouw, met de standaardmaten en prijzen
van Zweedse bouwmarkten. Per ontwerp: 3D-model, werktekeningen, montagehandleiding, zaagplan, inkooplijst en
kostenraming, plus automatische controle van constructie en sterkte.

**Online:** https://bvweerd.github.io/Bouwtekeningen/ · **Galerij:** [`galerij/`](galerij/)

## Lokaal

```bash
python3 -m http.server 8000     # in de hoofdmap; open http://localhost:8000/configurator/
npm install                     # alleen voor de controles en tools
npm run check                   # alle ontwerpen doorrekenen (ook: snapshot, typen, lagen)
```

## Documentatie

- [CLAUDE.md](CLAUDE.md): werkafspraken en ontwerpregels
- [docs/plan.md](docs/plan.md): aanpak, techniek, mappenstructuur, nieuw ontwerp toevoegen
- [docs/open_work.md](docs/open_work.md): lopend werk en ideeën
- [docs/basisvoorraad.md](docs/basisvoorraad.md): basisvoorraad schroeven, bouten en beslag (met tekeningen)
- [docs/architectuur-herontwerp.md](docs/architectuur-herontwerp.md): architectuur en refactor
- [tools/README.md](tools/README.md): controles en review-gereedschap

## Licentie

© 2026 bvweerd – alle rechten voorbehouden; eigen, niet-commercieel gebruik toegestaan. Zie [LICENSE](LICENSE).
