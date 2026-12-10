# Na Rezerwie – ORBITA 1998

[Uruchom grę](https://yaro8lavsky.github.io/Na-rezerwie/)

Nadrzędny projekt: [NR-MASTER-001](docs/NR-MASTER-001-Master-Game-Design.md) · [rejestr scenariuszy](docs/NR-MASTER-001-Scenario-Registry.json).

## Rozwój
Node.js 18+; bez zależności npm. Edytuj moduły w `src/`, dane w `config/` oraz interfejs w `web/`. Nie edytuj bezpośrednio generowanego `index.html`.

```sh
npm run build
npm run build:check
npm test
```

Wersja ekonomii 0.3.5; interfejs NR-011A-UX. Historyczne wyniki audytu porównuj z bazowym `index.html` z commitu 19d333b542fb792344231e0c0daed135d1049e29, podając ścieżkę do niego runnerom. Testy interfejsu używają stub DOM; ręczny test przeglądarkowy nadal wymagany.
