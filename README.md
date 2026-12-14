# Na Rezerwie – ORBITA 1998

[Wersja opublikowana (może być starsza)](https://yaro8lavsky.github.io/Na-rezerwie/)

## NR-018 – kandydat do testów silnika

Silnik 0.3.38. Kampania 365 dni. Grafika i animacje zamrożone; animowany plac pozostaje wyłączony. Kandydat nie oznacza zatwierdzonego wydania produkcyjnego.

[Instrukcja testowania i kryteria akceptacji](docs/NR-018-Release-Candidate.md).

Nadrzędny projekt: [NR-MASTER-001](docs/NR-MASTER-001-Master-Game-Design.md) · [rejestr scenariuszy](docs/NR-MASTER-001-Scenario-Registry.json).

## Uruchomienie lokalne

Rozpakuj całe repozytorium i otwórz `index.html`. Zalecane: uruchom prosty serwer HTTP z katalogu gry (`python -m http.server 8765`) i otwórz `http://localhost:8765/`. Zapis jest przypisany do adresu przeglądarki; przenoś kampanie przez eksport i import JSON.

## Rozwój

Node.js 18+; bez zależności npm. Edytuj moduły w `src/`, dane w `config/` oraz interfejs w `web/`. Nie edytuj bezpośrednio generowanego `index.html`.

```sh
npm run build
npm run build:check
npm test
npm run test:stress
npm run audit:balance -- 2026
```

Testy interfejsu korzystają z symulowanego DOM. Ręczny test w przeglądarce i pełna regresja konkretnego commitu są wymagane przed publikacją na main.
