# NR-AUD-002 — Audyt silnika i prostoty rozgrywki
Data: 2026-12-10. Bazowa wersja 0.3.5, commit 19d333b542fb792344231e0c0daed135d1049e29. Dokument uzupełnia NR-GDD-001, nie zastępuje jego kanonu. Nie zmieniono gry w tym audycie.
## Dowody
Runner: tests/audit-baseline.cjs. Node.js 18+: node tests/audit-baseline.cjs [ścieżka do bazowego index.html]. Wykonano rdzeń runnera na rzeczywistym kodzie w środowisku JavaScript; nie uruchamiano wrappera CLI Node ani pełnej przeglądarki. Użyto stub DOM i oryginalnego guideQueue z zachowaną historią potwierdzeń. 4 strategie × 20 seedów; wszystkie 80 ukończyły 30 dni (2400 dni), brak bankructw. Dodatkowe przebiegi diagnostyczne poprzedzały runner. Wyniki nie są testami użytkowników ani dowodem optymalności strategii.
| Strategia | Mediana zysku zł | Gotówka zł | Dni bez sprzedaży paliwa | Przejścia kolejki | Szacunek uproszczenia |
|---|---:|---:|---:|---:|---:|
| Minimalna | -7725.54 | 9241.96 | 20 | 205 | 60.5 |
| Standardowa | -1029.51 | 14272.09 | 3 | 139 | 59 |
| Wysokie marże | 3417.92 | 18396 | 3 | 127.5 | 59 |
| Ekspansja | 2063.91 | 11984.53 | 3 | 141 | 59 |
Standardowa i wysokomarżowa różnią się polityką cenową; obie używają automatycznego serwisu i uzupełniają zapasy do celu 3 dni bazowego popytu przy rezerwie 3000 zł plus znane zobowiązania. Ekspansja dodatkowo korzysta z dostępnego kredytu w dniu 2 i dzierżawi drugą stację przy pierwszej dostępnej okazji. Wszystkie wybierają pierwszą dostępną opcję zdarzenia. Wartości szacunkowe UI nie uwzględniają dodatkowych kliknięć transakcyjnych i nie oznaczają wdrożenia. Redukcja mediany indywidualnych procentów: minimalna 70.2%, standardowa 57.3%, wysokomarżowa 54.3%, ekspansja 57.8%. Zachowano zdarzenia, awarie, opóźnione dostawy, zamknięcie dnia i końcowy raport; inne informacje przeniesiono hipotetycznie do wspólnej odprawy.
Kontrole: deterministyczny seed, roundtrip save/load, migracja oznaczenia 0.3.4, odrzucenie gotówki niezgodnej z księgą; w dodatkowej próbie niemutowanie wejścia akcji. Nie jest to pełny test migracji rzeczywistego archiwalnego pliku.
## Diagnoza kodu
- P0: stały koniec 30 dni, samo przetrwanie nie oznacza sukcesu. Linie 3271–3286,3363–3365.
- P0: marża wysoka wygrywa w badanych warunkach; model popytu i rywala wymaga kalibracji, konkurencja nie ma własnej księgi ani zasobów. Linia 3036 i moduł competition.
- P0: 32 karty, wybór A/B; jedna główna karta dnia. EVT_050 wybór przeglądu finansów/majątku zapisuje jedynie odmienny fakt, nie zmienia majątku. EVT_061/062 to mnożniki popytu, nie kontrakty z wolumenem, ceną, fakturą i terminem. Linia 3130 i config/events_core.json wewnątrz HTML.
- P0: trzy typy ofert co 3 dni, osobne potwierdzenia oferty i przeglądów. GuideQueue 3998–4020. Minimalna mediana przeglądów 81, regularna 16.5, obie 30 raportów i 30 ofert.
- P1: coffee to bonus popytu sklepu, brak osobnej jednostkowej sprzedaży gastronomii.
- P1: pracownicy to liczba i morale; ekran personelu nie pozwala bezpośrednio zatrudniać i szkolić.
- P1: elektryczna specjalizacja naprawy zależy od rocznika modulo 3 (3793–3801), zastąpić trwałym faultType generowanym w momencie awarii; zachować harmonogramy i ceny.
- P1: jedna automatyczna dzierżawa, ceny współdzielone, brak indywidualnej techniki oddziału. 3487–3518.
- P1: cały runtime w index.html; logiczne moduły istnieją wewnątrz bundla, brak osobnych źródeł i automatycznego CI. Nie przepisywać bez powodu.
## Kontrakt projektowy: więcej swobody, mniej obowiązkowych ekranów
Jeden centralny stan, księga, zegar, fakty, scheduler i walidacja. UI nie może być źródłem prawdy o zobowiązaniach. Pięć lokacji: Plac, Sklep, Biuro, Telefon, Miasto. Nagłówek maksymalnie dzień, gotówka, zysk ostatniego dnia, najbliższe zobowiązanie. Odprawa: 1–3 najważniejsze sprawy; raport, zwykłe oferty i rutynowe ostrzeżenia w jednej zwijanej sekcji. Krytyczna scena automatycznie otwierana; pozostałe inicjatywy dostępne przez lokacje. Stały przycisk następnej sprawy/zamknięcia dnia. Krytycznych zobowiązań nie wolno ukryć w imię redukcji kliknięć. Po decyzji krótki skutek i termin, bez dodatkowego potwierdzenia jeśli niepotrzebne.
Każdy istotny wybór ma koszt, skutek, czas, ryzyko, alternatywę i powód powrotu do historii. Zwykle 2–4 opcje. Odmowa i odroczenie mogą być wartościowe. Nie dodawać przycisku bez realnego wpływu na świat. Szczegóły finansowe i techniczne na żądanie.
## Backlog
| ID | Priorytet | Zadanie | Odbiór |
|---|---|---|---|
| NR-011A-01 | P0 | Odzyskać źródła modułów i powtarzalny build | Identyczna bazowa funkcjonalność i wyniki runnera, CI |
| NR-011A-02 | P0 | Kolejka historii z instancjami, faktami, konsekwencjami | Różne warunki, odroczone skutki, brak duplikatów, zapis/migracja |
| NR-011A-03 | P0 | Prosta odprawa i lokacje | Co najmniej 40% mniej pustych potwierdzeń na porównywalnej ścieżce; wszystkie obowiązki widoczne |
| NR-011B-01 | P0 | ARC_002: kontrakt rzeczywisty | Wolumen, cena, alokacja sprzedaży, należności, termin, przedłużenie lub utrata |
| NR-011B-02 | P0 | ARC_004/007: kawa i hot dogi | Osobne zapasy, koszty, sprzedaż, odpad, urządzenia, wpływ na obsadę |
| NR-011B-03 | P0 | ARC_005/012: ryzykowny interes | Abstrakcyjna fikcyjna decyzja, utrwalone rozstrzygnięcie, odroczone skutki prawne/finansowe; bez realnych pieniędzy i instrukcji przestępstw |
| NR-011B-04 | P1 | ARC_006/014: pracownicy i kradzież | Wyjaśnienie, odzysk lub strata, zaufanie, szkolenie i rozwój |
| NR-011B-05 | P1 | ARC_003/008: okazje sprzętowe i szkody | Typ usterki, części, serwis, odszkodowanie, utracony wolumen |
| NR-011B-06 | P0 | Balans ekonomii | Kilka opłacalnych strategii w różnych stanach; nie maksymalna marża wszędzie; sensowne cele sukcesu |
| NR-012 | P0 | 90 dni z nowymi celami | Wydłużenie wyłącznie po dodaniu treści; migracja starego finału; walidatory i raty |
| NR-013 | P1 | Jelcz i logistyka | Zakup/najem/odmowa, rzeczywiste dostawy i koszty |
## Bramki jakości
Nie zwiększać liczby wymaganych czynności proporcjonalnie do liczby stacji. Wzrost firmy odblokowuje delegowanie i nowe decyzje strategiczne. Porównywać 20 seedów na strategię, potem 7 strategii, testy UI mobile/desktop i playtest. Nie deklarować 90/365 dni ani retencji przed pomiarem. Przed kolejnym wydaniem sprawdzić zgodność save, bilans gotówki, zapasy, terminy i kolejki. P0: brak utraty postępu, brak martwych wyborów, brak niewykonalnych obowiązków i brak podwójnego księgowania.
## Status
Audit i runner zapisane; kod produkcyjny bez zmian (0.3.5). Grafiki z rozmowy niezaimportowane. Nie potwierdzono publikacji GitHub Pages w tym audycie. Propozycje i szacunki nie są wdrożeniem.
