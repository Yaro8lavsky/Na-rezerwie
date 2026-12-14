# NR-019B — Audyt z perspektywy gracza
14.12.2026. Audyt NR-019A: kod gry index.html blob dd04d8dd7188fe178f6860c2e97d759848d06625, commit 9419562da73e03ee1405b2a6b14bff2567795afc. Użytkownik: małe wyniki finansowe i brak perspektywy po 30 dniach, potrzeba intuicyjnego prowadzenia. Ocena projektowa, nie badanie populacji graczy.

## Dowody
Aktualny build i 46 skryptów npm test: SUCCESS, https://github.com/Yaro8lavsky/Na-rezerwie/actions/runs/49287276853. Chrome: SUCCESS, https://github.com/Yaro8lavsky/Na-rezerwie/actions/runs/49287276862.
Analiza guideQueue, daySummary, stageContent, inventoryAlerts, reportDetail, worldBoard, progresji i CSS. Nie wykonano nowego pomiaru fizycznych gestów na telefonie, nie otrzymano zapisu użytkownika. Symulacje rzeczywistego bundle, nie ręczna gra człowieka.

## 30 dni — obciążenie operacyjne (SELECTIVE)
Strategia: maksymalne marże, auto-serwis 3000 zł, zakup do 3 dni bazowego popytu z ochroną 3000 zł ponad bieżące płatności, preferuj B dla EVT_024/042/051/067/068/071, inaczej A; CLAIM przy szkodzie, pozostałe historie DECLINE lub pierwsza dostępna opcja; PLAN w kryzysie.
| Seed | Zdarzenia / unikalne | Raporty | Historie | Przeglądy etapów | Sceny biznesowe | Zamówienia | Zmiana marży | Zamknięcia | Suma operacji |
|---|---|---|---|---|---|---|---|---|---|
|42|29/21|29|9|3|2|65|3|30|170|
|3|27/19|29|9|3|2|69|3|30|172|
|2026|28/22|29|7|3|1|70|3|30|171|
To liczba akcji i potwierdzeń odpowiadających UI, bez nawigacji. Wybory i zamówienia wykonano przez silnik, kolejkę odczytywano z rzeczywistego UI w symulowanym DOM. Nie jest to pomiar czasu ani fizycznych kliknięć. Odprawa: 5–11 przycisków, około 128–428 segmentów tekstu po usunięciu tagów (w tym zwinięte szczegóły), nie liczba widoczna jednocześnie.
W 90 dniach trzech prób 15 241 l utraconego popytu z blokad, 5 193 l z przepustowości, 594 l z braku zapasu. Na dniach z aktywnym legacy fuel_blocked przypada 12 663 l z 15 241 l blokad. To współwystępowanie, nie dowód rozłącznej przyczynowości. Wymaga pokazania konkretnego źródła blokady i ścieżki naprawy, nie ogólnego odsyłania do urządzeń.

## 30 dni — warianty ekonomiczne (12 kampanii, wszystkie przeżyły)
Każdy wariant ma tę samą strategię zatowarowania jak wyżej. BASE: środkowe marże, A gdy dostępne, auto-serwis. HIGH_MARGIN: najwyższe marże, reszta BASE. SELECTIVE: najwyższe marże, selektywne B, auto-serwis. NO_AUTO: SELECTIVE bez auto-serwisu i bez ręcznych zleceń technicznych. Zmiany wpływają na późniejsze warunki zdarzeń, więc nie przypisywać całego efektu jednemu czynnikowi poza opisaną zmianą polityki.
| Seed | BASE netto zł | HIGH_MARGIN netto zł | SELECTIVE netto zł | NO_AUTO netto zł |
|---|---:|---:|---:|---:|
|42|-1356,22|1035,93|1258,44|-4101,08|
|3|669,09|1885,17|1734,47|-2286,75|
|2026|-243,86|2417,73|225,35|-2439,51|
Gotówka NO_AUTO po 30 dniach: 3896,33; 6674,48; 7958,86 zł; żadna z prób nie osiągnęła aktu 2. HIGH_MARGIN: gotówka 17324,20; 13283,56; 18306,06 zł, wszystkie osiągnęły akt 2. Nie dowodzi to optymalności maksymalnej marży w pełnej kampanii. Wyższe marże poprawiły wynik w 3/3 porównań BASE, lecz gotówka nie zawsze rośnie. Istnieje silna zależność wyniku od utrzymania sprawności. Wariant NO_AUTO pomija także ręczny serwis, a nie testuje dobrego ręcznego zarządzania.

## Wnioski i backlog (priorytety produktu, nie klasyfikacja usterek)
P1 / NR-FUN-001: pętla rutynowa. Uprościć odprawę do decyzji, ryzyk i okazji. Jedno zamówienie uzupełniające wszystkie towary (najpierw podgląd, respektować rezerwę, bieżące ceny i pojemność); pokazać istniejącą politykę zakupów i automatyczny serwis, z zachowaniem możliwości ręcznego zarządzania. Cel testowy: co najmniej 35% mniej rutynowych operacji w pierwszych 30 dniach przy porównywalnej strategii, bez ukrywania ważnych decyzji.
P1 / NR-UX-002: ścieżka blokad technicznych. Rozróżnić blokadę scenariuszową, urządzenie, brak, przepustowość. Alert powinien prowadzić do konkretnej decyzji, zlecenia lub terminu odblokowania. Nie sugerować dostawy jako rozwiązania awarii. Pokazać gotówkę i koszt przed zleceniem.
P1 / NR-UX-003: przejrzystość wyniku. Codzienny zwięzły mostek: marża ze sprzedaży, koszty, naprawy, podatek, zysk, zmiana gotówki, spłata długu i zakupy zapasu. Wyjaśnić przyczynę największego odchylenia, a nie tylko czerwony wynik. Raport szczegółowy opcjonalny.
P1 / NR-FUN-004: mini-cele 3/7/14/30, wizualnie pokazana droga do kolejnego rozdziału. Cel dnia oparty na rzeczywistym stanie i mierzalnym postępie, nie sztuczne nagrody ani gwarantowane awanse. Pokazywać także możliwe inwestycje, wymagany kapitał, warunki i różnicę do celu.
P1 / NR-BAL-005: nie obniżać kosztów globalnie bez audytu. Najpierw porównanie strategii/parametrów 30/60/365 na co najmniej 20 sparowanych ziarnach; osobno wynik, gotówka, dług, utracony popyt, awans i upadłość. Utrzymać możliwość porażki; sprawdzić, czy wysoka marża nie dominuje bezwarunkowo.
P1 / NR-FUN-006: ograniczyć przymusowe potwierdzenia neutralnych zdarzeń. Zdarzenie o decyzji strategicznej zostaje; informacyjne raporty przenieść do dziennika z widoczną krótką informacją. Nie usuwać warunków obowiązkowych, wpływu zdarzeń ani historii.
P2 / NR-UX-007: telefon. Przypięty pasek dnia, gotówki, alertów i zakończenia dnia; test 390x844, widoczne akcje, brak poziomego przewijania. Bez nowej grafiki, bez animacji.
P2 / NR-FUN-008: satysfakcja z decyzji. Widoczne skutki natychmiastowe i opóźnione, krótkie sceny wyłącznie gdy coś wnoszą, historia rozwoju przedsiębiorstwa zamiast codziennej losowej przeszkody.

## Plan realizacji
NR-019C: jedno centrum sterowania, akcje hurtowe i istniejące automatyzacje, konkretna diagnoza blokad; test zgodności zapisu i transakcji.
NR-019D: wynik i mini-cele, raport skrócony, postęp i konsekwencje; test 30 dni.
NR-019E: eksperyment balansu 20+ sparowanych ziaren, bez zmiany RC2 i bez migracji zapisów na ślepo.
NR-019F: drugi test właścicielski na telefonie, porównanie rutynowych operacji i zrozumienia celu. Dopiero potem decyzja o rozszerzeniu funkcji.
Audyt nie zmienia produkcyjnej gry. RC2 zachowany. Ocena ogólna projektowa 5,5/10; mechanika zaawansowana, motywacja i tempo wymagają pracy.
