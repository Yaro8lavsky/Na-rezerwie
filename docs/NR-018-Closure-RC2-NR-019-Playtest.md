# NR-018 – Zamknięcie stabilizacji technicznej / RC2
Data: 14.12.2026
Kandydat: nr-018-rc2, dokładny commit dc45cf2e0ed9a95ee5179560b5e5804f8eae0123
Silnik: 0.3.38. RC2 jest etykietą wydania testowego, bez zmiany formatu zapisów.

## Decyzja
DOPUSZCZONO do testów właścicielskich. Nie dopuszczono jeszcze do publikacji produkcyjnej. Zamknięto podstawowy zakres stabilizacji NR-017A–F i techniczne bramki NR-018. Główna gałąź main nie została zmieniona. Bez nowych mechanizmów, grafik i animacji. Jedyna zmiana produkcyjna względem RC1 to jednoznaczny komunikat „Bankructwo. Firma utraciła płynność.” w podsumowaniu końcowym.

## Dowody na dokładnym commicie RC2
- Game regression: https://github.com/Yaro8lavsky/Na-rezerwie/actions/runs/49248352285 — SUCCESS, build:check oraz 45 skryptów npm test.
- Browser smoke: https://github.com/Yaro8lavsky/Na-rezerwie/actions/runs/49248352304 — SUCCESS, rzeczywisty Google Chrome.
- 15 rozliczonych dni, 15 raportów, 27 zamówień, 2 odświeżenia, 1 odzyskanie kopii, 1 zlecenie badania, 1 kredyt, 1 spłata, 1 prawidłowo odrzucony import.
- Zaawansowane asercje: dzierżawa, transport do oddziału, rozładunek w oddziale, oferta przetargowa, rezerwacja sprzedaży W124, ugoda bankowa, bankructwo z jednoznacznym epilogiem. Wszystkie zaliczone. Punkty kontrolne generowano legalnymi akcjami silnika, potem wczytywano w Chrome; nie są to ciągłe kampanie obsługiwane wyłącznie ręcznie przez gracza.
- Brak nieobsłużonych wyjątków JavaScript w tych scenariuszach.
- Wcześniejszy test roczny obejmował wszystkie 3 ścieżki właścicielskie. Pełny pakiet regresji RC2 zawiera również ten test.

## Ograniczenia
Nie dowodzi to poprawności wszystkich kombinacji decyzji i ziaren, optymalności ekonomii, dostępności interfejsu na wszystkich urządzeniach ani atrakcyjności gry. Test Chrome korzysta z automatyzacji DOM i legalnych zapisów kontrolnych, nie zastępuje testu człowieka. Nie testowano jeszcze pełnych 365 dni wyłącznie przez fizyczne kliknięcia w UI. Zachować rozróżnienie między testem mechaniki i oceną grywalności. Przed publikacją wymagany test właścicielski i brak otwartych P0/P1.

## NR-019 — test grywalności (bez zmian mechaniki na ślepo)
Rozegrać pierwsze 10 dni na seed 42 bez znajomości wyników strategii. Następnie do dnia 30. Jeżeli kampania skończy się wcześniej, zapisać rezultat i nie wymuszać przeżycia. Użyć kopii RC2 w osobnym katalogu. Eksportować stan po dniu 1, 10, 30 (lub w momencie zakończenia). Nie wczytywać starego zapisu, gdy mierzymy pierwsze wrażenia.

### Obserwacje
- Pierwsze 10 minut: czy cel, następny krok i konsekwencje są zrozumiałe bez instrukcji?
- Dni 1–3: czy decyzje cenowe i dostawy mają widoczne skutki? Czy można odróżnić gotówkę od wyniku?
- Dni 4–10: ile decyzji zmienia realnie działanie firmy, a ile jest tylko potwierdzeniem? Czy powtarzające się sceny różnią się skutkami?
- Dni 11–30: czy płynność, awarie, konkurencja, inwestycje tworzą zrozumiałe dylematy? Czy porażka wynika z decyzji, czy z nieczytelnej informacji?
- Na końcu: co było najciekawsze, najbardziej monotonne, nieczytelne, irytujące? Ocena chęci kontynuacji 1–5. To subiektywna obserwacja, nie wynik automatycznej regresji.

### Rejestr
Id | seed | dzień | ekran | czynność / decyzja | oczekiwany rezultat | rzeczywisty rezultat | typ | priorytet | zapis / zrzut
NR-BUG: wada techniczna. NR-FUN: problem grywalności. NR-BAL: podejrzenie problemu balansu.
P0: utrata zapisu/zakleszczenie; P1: błędne rozliczenie/stan; P2: problem z decyzją lub komunikacją; P3: kosmetyka. Problemy grywalności klasyfikować oddzielnie od usterek technicznych.

### Kryteria zakończenia
- P0/P1: zero otwartych po analizie wyników.
- Test do dnia 30 albo udokumentowana wcześniejsza porażka i powtórzenie scenariusza w celu oceny, czy zasady są czytelne.
- Użytkownik potwierdza, że rozumie następny krok, główne ryzyka i konsekwencje.
- Priorytetowa lista problemów grywalności oraz konkretne hipotezy do poprawy. Nie dodawać grafiki ani nowych funkcji do czasu tej decyzji.
- Każda poprawka P0/P1 wymaga regresji oraz nowego kandydata przypiętego do zweryfikowanego commitu.

## Pobranie
https://github.com/Yaro8lavsky/Na-rezerwie/archive/dc45cf2e0ed9a95ee5179560b5e5804f8eae0123.zip
Rozpakować kompletne repozytorium i otworzyć index.html lub uruchomić w jego katalogu python -m http.server 8765, następnie http://localhost:8765/.
