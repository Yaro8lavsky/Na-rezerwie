# NR-019A — Pierwsza informacja zwrotna gracza / rentowność i prowadzenie
Data 14.12.2026. Baza RC2 dc45cf2e0ed9a95ee5179560b5e5804f8eae0123.
Użytkownik po ok. 30 dniach raportuje małe zyski lub straty, brak perspektywy rozwoju i potrzebę bezpośrednich alertów o paliwie i towarze. Brak jego zapisu, więc przyczyna konkretnej kampanii nie jest znana.

## Audyt 30 dni (RC2)
Każda kampania startuje w horyzoncie 365. Obie strategie: automatyczny serwis rezerwa 3000 zł, zamawianie do 3 dni bazowego popytu z ochroną 3000 zł i znanych płatności, plan ratunkowy PLAN, CLAIM przy szkodzie gdy dostępny, pozostałe historie DECLINE lub pierwsza dostępna opcja. DEFAULT wybiera A gdy dostępne i środkowe marże; GUIDED maksymalne marże i B przy EVT_024/042/051/067/068/071. To porównanie łącznych strategii, nie kontrolowany eksperyment pojedynczego parametru.
| Seed | DEFAULT netto zł | GUIDED netto zł | DEFAULT gotówka | GUIDED gotówka | DEFAULT/GUIDED akt |
|---|---:|---:|---:|---:|---|
| 42 | -1356,22 | 1258,44 | 14282,72 | 18054,39 | 2/2 |
| 3 | 669,09 | 1734,47 | 16016,53 | 16010,30 | 2/2 |
| 2026 | -243,86 | 225,35 | 15960,51 | 13177,94 | 1/1 |
Wszystkie 30 dni, bez zaległości; dług po 30 dniach 31000 zł. Kapitał spłacony w każdej próbie 4000 zł. Start: 15000 zł gotówki, 35000 zł długu, bazowa marża przy pełnym popycie 365 zł/d, koszty początkowe 266,10 zł/d przed dodatkowymi wydatkami, podatkiem i ratami. Najwyższe ustawienia: 543 zł modelowej marży (przy niezmienionym popycie; nie prognoza). Wniosek: wzrost marży i selekcja wydatków poprawiają wynik w tej próbie, lecz nie gwarantują przyrostu gotówki lub awansu. Potrzebny dalszy audyt balansu; nie zmieniamy konfiguracji na ślepo.

## Zmiany NR-019A (commit 9419562da73e03ee1405b2a6b14bff2567795afc)
- Odprawa przed grafiką stacji; alerty dla PB95, ON, towaru z osobną ilością, pokryciem, dostawą, kosztem i bezpośrednim zamówieniem. Ostrzeżenie o braku dzisiejszym pozostaje nawet po zamówieniu na jutro.
- Sugestia wykorzystuje dotychczasowy mechanizm: większy z popytu bazowego/wczorajszego, stan, zamówienia, wolną pojemność, partię i gotówkę po znanych płatnościach. Nie chroni dodatkowej rezerwy na nieznane wydatki. Nie zmieniono silnika, automatyzacji zakupów ani ekonomii.
- Kondycja: zysk po podatku za 7 dni, średnia, spłacony kapitał, dług, widoczny komplet warunków awansu do Drugi szyld. Modelowa ilustracja ceny vs koszty.
- Rozliczenie dzienne: wynik po podatku i rata kapitałowa oddzielnie. Drugorzędne szczegóły zwijane.
- Nowa regresja 17 kontroli, rzeczywiste zamówienie 1500 l za 2565 zł, po zamówieniu sugestia 0; odrzucony replay. Dotychczasowy guided-day-flow i save-recovery ponownie zaliczone lokalnie na bundle. Pełne CI i Chrome uruchomione; nie uznawać za zaliczone bez wyników.

## Następne priorytety NR-019B
1. Rozdzielić przyczyny słabego wyniku: marże, technika, koszty zdarzeń, wolumen; porównać strategie na sparowanych ziarnach 30/60/365 dni, oddzielić rentowność i płynność. Testować parametry w osobnych wariantach, z zachowaniem realnej porażki.
2. Widoczne małe cele 3/7/14/30 dni, oparte na faktycznej poprawie firmy, bez sztucznych bonusów. Jasne warunki odblokowania i konkretny następny krok.
3. Ocena zdarzeń pod kątem decyzji o zauważalnej konsekwencji, nie dodawać losowych scen dla samej różnorodności. Pokazywać koszty przed decyzją, skutek po decyzji i opóźnione skutki.
4. Mobilny test 390 px i własny zapis użytkownika. Nie zmieniać głównej gałęzi, dopóki użytkownik nie zaakceptuje kierunku.
