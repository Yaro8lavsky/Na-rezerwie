# NR-018 — RC1 / testy właścicielskie

Status: kandydat do testów, nie wydanie produkcyjne. Silnik 0.3.38, gałąź rozwojowa nr-011a-story. Wersja RC1 to etykieta pakietu, nie zmiana formatu zapisów. Bez zmian ekonomii, grafiki i animacji.

## Dowody
- Poprzedni pełny CI (49237736899) zaliczony. CI 49240096426: build:check zaliczony, test odprawy zatrzymał się na nieaktualnym wymaganiu braku automatycznych raportów. Naprawiono wymaganie w eb161415587919832ba586b1549c9ad98ae3c03b: raport ma być pierwszy i wystąpić dokładnie raz na dzień, zachowano wcześniejsze limity pozostałych przejść. Próbka 4 kampanii / 120 dni zaliczona. Ponowny pełny CI 49240907853 w toku w chwili tworzenia dokumentu.
- Roczna regresja na aktualnym bundle: INVESTOR (365 dni, 47 533,77 zł gotówki), SELL (365 dni, 32 533,77 zł), INDEPENDENT (365 dni, 32 533,77 zł). Wszystkie trzy bez długu. Strategie testowe, nie prognozy wyników gracza.
- Guided flow: 4 dni, 3 raporty, 4 zdarzenia, 1 historia, zamówienie, odświeżenie, 12 odrzuconych powtórzeń. Testy odzyskiwania: 14. Testy w symulowanym DOM.
- 45 skryptów w npm test; dodatkowe test:stress i audit:balance poza tym pakietem. Nie oznacza to 45/45 na najnowszym commicie, dopóki CI nie zakończy się sukcesem.

## Testy manualne – Windows / Edge lub Chrome
1. Rozpakować pełne repozytorium do osobnego folderu, nie nadpisywać starej wersji. Uruchomić z PowerShell: python -m http.server 8765. Otworzyć http://localhost:8765/. Bez Pythona można otworzyć index.html, lecz zachowanie lokalnych zapisów dla file:// zależy od przeglądarki.
2. Nowa kampania, ziarno 42, zapisać zrzut dnia 1. Rozstrzygnąć zdarzenie, ustawić marżę, zamówić 500 l PB95. Sprawdzić przedpłatę i dostawę w drodze.
3. Zamknąć dzień. Raport dnia 1 powinien pojawić się przed wydarzeniami dnia 2. Odświeżyć stronę przed potwierdzeniem raportu. Stan i raport muszą pozostać. Potwierdzić raport i rozstrzygnąć zdarzenie.
4. Przejść do serwisu i zlecić dostępne badanie albo naprawę. Sprawdzić wyłączenie urządzenia i termin. Sprawdzić ostrzeżenia o płynności przed zakupem.
5. Rozegrać dni 3–10. Sprawdzać zapasy, saldo gotówki, bieżące zdarzenia. W dniu 10 wyeksportować zapis JSON i wczytać ponownie. Nie powinno być utraty danych.
6. Osobny test: spróbować wczytać tekst niebędący zapisem (np. plik z jednym znakiem), bieżąca gra nie może zostać utracona. Nie edytować ręcznie właściwego zapisu.
7. Dalsza kampania: przejść do dnia 30, zanotować monotonię, czytelność decyzji, przypadki braku opcji, problemy techniczne. Nie uznawać bankructwa wynikającego z decyzji za awarię automatycznie.

## Rejestr usterek
Wpis: numer NR-BUG-xxx, wersja/commit, seed, dzień, ekran, kroki, oczekiwany wynik, rzeczywisty wynik, powtarzalność, plik JSON (bez danych osobowych), zrzut. P0: utrata zapisu/niemożliwe kontynuowanie; P1: błędne rozliczenie/duplikat; P2: niejasny przebieg; P3: kosmetyka. P0/P1 blokują publikację.

## Bramki
- Zgodność kompilacji i 45 skryptów regresyjnych na dokładnym commicie RC: oczekuje.
- Test rzeczywistej przeglądarki: oczekuje (lokalne środowisko wykonawcze nie ma dostępu sieciowego do repozytorium).
- Właścicielski test dni 1–30 i akceptacja: oczekuje.
- Brak otwartych P0/P1: do potwierdzenia po testach.
- Publikacja main / GitHub Pages: nie wykonano.

Balans: wcześniejsze symulacje nie dowodzą, że każde ziarno można wygrać. Nie zmieniano ekonomii na podstawie małej próby. Kopia localStorage nie jest niezależnym backupem; eksportuj zapis na dysk.
