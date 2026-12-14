# NR-015F — Integracja rynku (0.3.38)
## Zakres
A: reaktywne ceny NAFTOMAX; B: lojalność z raportów 14 dni; C: konkurencyjny przetarg; D: płatne kampanie; E: sceny automatyczne.
## Testy wykonane
campaign-365, seasonal, bargaining, marketing, business-scenes, tender-story: PASS (uruchomienie funkcji testowych na aktualnym index.html).
market-integration: PASS. Pięć nowych przebiegów, checkpoint zapisu co 30 dni oraz zapis końcowy.
| Seed | Strategia | Stan | Dni | Gotówka (gr) | Litry detaliczne | Marketing (gr) |
|---|---|---|---:|---:|---:|---:|
| 7 | BASE | FINISHED | 365 | 3756887 | 591337 | 0 |
| 7 | ADS | FINISHED | 365 | 3706441 | 613433 | 390000 |
| 7 | LOW | INSOLVENT | 79 | 0 | 90000 | 0 |
| 7 | DRY | INSOLVENT | 50 | 0 | 8500 | 0 |
| 1 | FLEET | FINISHED | 365 | 3144539 | 605866 | 0 |
Kontrakt FLEET wygrany w nowej mechanice (marża 10 gr/l).
Reklama w badanej strategii: +22096 l, -50446 gr gotówki końcowej. Nie jest to wyizolowany pomiar ROI reklamy.
## Decyzja
Zamrozić rozbudowę zakresu ekonomii NR-015. Bez zmiany parametrów na podstawie pojedynczych seedów. NR-016: UI, grafika, grywalność. Utrzymać zgodność zapisów i działanie offline.
## Otwarte bramki wydania
Nie uruchomiono pełnego npm test, build:check ani realnej przeglądarki. Nie uznawać tej dokumentacji za pełną certyfikację balansu. Wymagane testy przed publikacją na main. Branch nr-011a-story.
