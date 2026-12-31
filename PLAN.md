# Hopvolt: plan od v0.6.6

Stan na 26.12.2026. Plan zastępuje dawny „Etap 7” (ranking online, multiplayer, sklepy), który przechodzi na etapy 10-12.

| Etap | Wersja | Co powstaje | Zasady gry |
|---|---|---|---|
| 7 | 0.7.0 | Nazwa Hopvolt, angielskie nazwy, iskra zamiast papierosa, nowy ekran startowy | bez zmian (12) |
| 8 | 0.8.0 | Strefy Glitch (1500) i Infinity (2500), trudność na dużej wysokości, stabilność długich gier | 13 |
| 9 | 0.9.0 | Sklep gotowy na reklamy i zakupy, na razie bez prawdziwych pieniędzy | bez zmian (13) |
| 10 | 1.0.0 | App Store i Google Play, prawdziwe reklamy i zakupy | bez zmian |
| 11 | 1.1.0 | Ranking online | bez zmian |
| 12 | później | Multiplayer, jeśli będą gracze | do ustalenia |

Każdy etap to osobna rozmowa i osobna akceptacja Damiana. Etapów 10-12 nie zaczynać bez jego wyraźnej zgody.

Dlaczego taka kolejność:
- Etap 7 nie rusza zasad, więc rekordy, duchy i linki zostają.
- Wszystkie zmiany zasad są w Etapie 8. Duchy i linki przepadają raz, a nie kilka razy.
- Sklep powstaje po strefach, bo ceny zależą od tego, jak wysoko się dochodzi.

## Etap 7: Hopvolt
Szczegóły w `PROMPT_Etap_7.md`.

**Nazwa w sklepach:** gra nazywa się Hopvolt (decyzja Damiana z 26.12.2026). Do sklepu przygotować nazwę z dopiskiem, do 30 znaków, np. „Hopvolt: Neon Tower Jump”. Jedno wyszukiwanie w sieci 26.12.2026 nie pokazało gry o tej nazwie, ale to nie jest sprawdzenie sklepów ani znaków towarowych. Zrobić je przed Etapem 10, zanim powstaną materiały do sklepu.

## Etap 8: Glitch i Infinity

### Pomiar, z którego wynika ten etap
Bot na kodzie v0.6.6, 40 ziaren, limit 45 minut gry, bez `startFloor`:

| Bot (`jitter`, `lag`, `reach`) | Zestaw | Wynik |
|---|---|---|
| przeciętny (2, 4, 4) | Smok i wszystkie umiejętności | mediana ok. 1100 pięter, 1500 w 5 z 40 gier, 2500 w żadnej, najwyżej 2286 |
| przeciętny (2, 4, 4) | sam Smok | mediana ok. 380 pięter |
| prawie bezbłędny (0, 1, 5) | Smok i wszystkie umiejętności | 40 z 40 gier trwało do limitu, ok. 15 300 pięter |

Wnioski:
- Progi 1500 i 2500 są trafione: pierwszy to wyraźny cel po zakupie Smoka, drugi to legenda.
- Od ok. 900. piętra gra prawie nie robi się trudniejsza. Samo przewijanie rośnie tylko z 4,95 (950. piętro) do 5,75 j./s (2550. piętro). Bardzo dobry gracz ze Smokiem mógłby grać bez końca, co grzeje telefon i psuje przyszły ranking. Nowe strefy muszą więc podnosić trudność, a nie tylko zmieniać wygląd.

### Glitch, od 1500
- **Wygląd:** wieża okazuje się programem, który się psuje. Obiekty z poprzednich stref wracają pocięte na pasy i przesunięte, niebo to zapadająca się siatka. Ponowne użycie gotowych rysunków oszczędza pamięć telefonu i pracę.
- **Bez migotania:** efekt psucia to przesunięcia i kolory, nie błyski. Limit 2 błysków na sekundę zostaje.
- **Dopalenie CTRL+Z:** jednorazowo cofa upadek. Czeka na użycie, nie sumuje się. Oprzeć na istniejącym kodzie liny (`rescue`).
- **Zagrożenie Bug:** oznaczona platforma po ostrzeżeniu ok. 1,2 s przeskakuje w miejsce, które wcześniej pokazał jej kontur.

### Infinity, od 2500, bez końca
- **Wygląd:** kryształowy kalejdoskop, złoto i pryzmat na ciemnym niebie. Bez jasnego tła, bo męczy oczy i na ekranie OLED zużywa więcej prądu.
- **Dopalenie Supernova:** 3 najbliższe skoki dają podwójną liczbę pięter do combo. Sprawdzić, czy nie psuje punktacji.
- **Zagrożenie Eclipse:** na 3 s ciemnieje wszystko poza krawędziami platform. Krawędzie zawsze widać, więc jest uczciwe.
- **Układ:** zmienia się co 100 pięter, jak dziś w strefie od 900.

### Trudność
- Od 1500 dodatkowe przyspieszenie przewijania, które nie dochodzi do sufitu, i stopniowo węższe platformy.
- **Cel w pomiarze:** poniżej 1500 pięter wyniki bota bez zmian. Prawie bezbłędny bot ze wszystkim kończy zwykle w 15-25 minut, a nie nigdy. Bezbłędny bot wspina się ok. 12,5 j./s, więc przewijanie musi się do tego zbliżyć.
- Sprawdzić też czas gry względem `MAX_TICKS` (2 godziny).

### Na co uważać w kodzie
- `isLastZone`, `layoutAt`, `BORROWED` i `RHYTHMS` zakładają, że ostatnia strefa zaczyna się na 900. Po dopisaniu 1500 i 2500 do `ZONES` piętra 900-1499 mają zostać **identyczne** (test porównujący ze starym generatorem).
- Listy „w kolejności ZONES”: `zones`, `zoneNews`, `ZONE_SPECS`, `TRACKS`, `LOOKS`, `HALFWAY`, filary, piosenki, osiągnięcia.
- `Track.ts` rysuje szkło wszystkich stref na starcie. Dwie nowe to więcej pamięci, więc trzymać tylko obecną i następną strefę, jeśli pomiar zbliży się do 100 MB.
- Podnieść `RULES_VERSION` do 13. Rekordy, Iskry i zakupy zostają.

### Uwagi Damiana po v0.7.1 (26.12.2026, iPhone 16 Pro)
Robi się je na początku 8A jako osobną wersję 0.7.2, bez zmiany zasad, żeby grzanie dało się porównać.
- **Dźwięk w trybie cichym:** przełącznik w ustawieniach.
- **Grzanie:** po ok. 10 minutach telefon wyraźnie ciepły, bateria z 80% na 76%. Panel: 118 klatek/s, 1,8 ms pracy gry na klatkę, jakość wysoka, bez spadku płynności.
- **Pusty pas na dole w grze z ikony:** obraz ma 812 z 874 punktów wysokości.
- **Panel diagnostyczny** zasłania „Wróć do menu” na ekranie końca gry.
- Nowe rekordy: 1180 pięter i combo 988 z umiejętnościami, wynik 1 004 022. Próg 1500 jest więc bliżej, niż zakładał pomiar.

### Podział pracy
1. **8A:** najpierw v0.7.2 z uwagami powyżej, potem zasady, układy, trudność, bot, testy. Strefy mają tymczasowy wygląd.
2. **8B (v0.8.1, zasady bez zmian):** wygląd i muzyka Glitch i Infinity, równe 60 klatek, grzanie przy 120, pomiary długiej gry.
3. **8C (v0.9.0, zasady 14):** Sowa, umiejętności osobno dla każdej postaci, podstawowa postać w sklepie.
4. **8D (v0.9.1):** 20 skórek dla postaci.
5. **8E (v0.9.2):** poprawki po 8D.
6. **8F (v0.9.3):** Mistrzostwo postaci.
7. **8G (v0.9.4):** reakcja Smoka na skok i rytm klatek.

Kilka krótkich rozmów zamiast jednej długiej, bo każda kolejna odpowiedź w długiej rozmowie kosztuje więcej.

### Gotowe, gdy
- Piętra 0-1499 są identyczne jak w v0.6.6.
- 30 minut gry bota: pamięć nie rośnie, draw calls do 50, tekstury do 100 MB na jakości wysokiej.
- Damian zagrał 20 minut na iPhonie i telefon nie grzeje się bardziej niż w v0.7.0.

### Uwagi Damiana po v0.8.0 i jego decyzje (27.12.2026)
- **Platformy Glitch** są bez efektu wow. Do przerobienia w 8B.
- **Sowa (8C):** cofanie upadku znika, bo 3 dodatkowe życia są w ogólnych umiejętnościach (`rescue`). Zamiast niego **bicie zegara**: co 12. skok w combo wyrzuca ją dużo wyżej. Lina i CTRL+Z zostają. Pozostałe dwie moce Sowy zostają. Siłę wybicia dobrać botem: Sowa ma być między Golemem a Smokiem, tak jak jej cena.
- **Umiejętności osobno dla każdej postaci (8C):**
  - te same 5 umiejętności po 3 poziomy, kupowane od nowa dla każdej postaci;
  - to, co kupiono przed zmianą, zostaje u podstawowej i u postaci, które gracz już ma. Nowe postacie zaczynają od zera;
  - podstawowa płaci pełną cenę (komplet 25 710), każda inna 80%. Wymagania strefy i sumy punktów bez zmian, raz spełnione liczą się dla wszystkich;
  - wydane Sparks wynikają z posiadanych rzeczy (`sparks()`), więc poziomy przeniesione za darmo trzeba zapisać osobno, inaczej stan Sparks spadnie. Pamiętać o `save.early`, kopii zapisu, próbie „wszystko” i zawieszonej grze.
- **Podstawowa postać w sklepie (8C):** jest pierwsza na liście postaci, a zamiast „Załóż”/„Zdejmij” jest „Wybierz” i „Wybrana”.
- **Skórki dla postaci (8D):** po 5 dla Żurawia, Golema, Sowy i Smoka, razem 20. Zmieniają tylko wygląd: inne kolory i co najmniej jeden nowy detal. Zakładka skórek pokazuje skórki wybranej postaci. Najpierw szkice do akceptacji. Gra pamięta skórkę osobno dla każdej postaci.
- **Klatki (8B):** telefon nadal grzeje się przy 120, przy 60 mniej, ale czuć mniej klatek. 60 nie będzie ustawieniem domyślnym graczy.
- Rekordy: 1684 piętra, combo 988, wynik 1 235 505. Próg 1500 już przekroczony, progów nie zmieniamy.

## Etap 9: sklep, który przyciąga

### Zasady
1. Wszystko, co wpływa na grę, można zdobyć samą grą. Umiejętności i postaci z mocami nie sprzedajemy.
2. Bez skrzynek losowych, energii, odliczania „tylko dziś” i mylących przycisków zamykania.
3. Bez reklam w trakcie wspinaczki i bez banerów.
4. Cena jest zawsze w prawdziwych pieniądzach, a nie w walucie pośredniej.

### Oferta na start
| Co | Cena robocza | Co daje |
|---|---|---|
| **No Ads** | 12,99 zł / 2,99 € | Na zawsze bez reklam pełnoekranowych, a nagrody za filmy bez oglądania, z tym samym limitem dziennym |
| **Supporter Pack** | 24,99 zł / 5,99 € | No Ads oraz wyjątkowa skórka i ślad, sam wygląd |

Więcej produktów dopiero wtedy, gdy będzie wiadomo, że ktoś kupuje. Pakietów Iskier na start nie ma: od nich zaczyna się wrażenie naciągania.

### Reklamy
- **Film z nagrodą, zawsze z wyboru gracza:** podwojenie Iskier po grze (do 3 razy dziennie) albo jedna próbna gra wybraną postacią (raz dziennie). Próba Smoka najlepiej zachęca do zbierania na niego.
- **Dodatkowe życia (decyzja Damiana, 29.12.2026):**
  - wersja z reklamami: od początku do 3 dodatkowych żyć, każde po obejrzeniu reklamy;
  - wersja bez reklam (po zakupie): dodatkowe życia są do kupienia.
- **Pytania do Damiana na początku Etapu 9:**
  1. Czym płaci się za życia w wersji bez reklam: Sparks czy prawdziwymi pieniędzmi? Zasada 1 mówi, że rzeczy wpływających na grę nie sprzedajemy za pieniądze.
  2. Co z umiejętnością Second Chance (1-3 ratunki, 600, 2100 i 5500 Sparks): czy to te same życia, czy dodatkowe? Co z graczami, którzy już ją kupili?
  3. Kiedy ogląda się reklamę: przed grą czy po upadku? Zasada 3 zakazuje reklam w trakcie wspinaczki.
  4. Czy 3 życia są na jedną grę, czy na dzień? Czy gra z życiem z reklamy liczy się do rekordu?
- **Mniej Iskier z gry, +100% po reklamie (pomysł Damiana, 31.12.2026).** Zasady do potwierdzenia przez Damiana na początku Etapu 9:
  1. Podwajają się tylko Iskry z wysokości i combo, bez misji, osiągnięć i premii dnia.
  2. Reklama zawsze z wyboru, na ekranie wyniku. No Ads daje to samo bez oglądania.
  3. Limit dzienny: teraz 3 filmy, Damian może go zmienić.
  4. Cel: kto nie ogląda reklam, zdobywa postacie w czasie z tabeli v0.9.14 w `PROGRESS.md`. Reklama przyspiesza, ale nie jest konieczna.
  5. Wyższe ceny i niższe zarobki działają tak samo, więc cięcie zarobków dopiero po pomiarze graczy z reklamą i bez niej (`tools/economy.ts` z nową opcją).
  6. Suma punktów i combo nigdy się nie podwajają.
- **Pełnoekranowa:** dopiero od 6. gry, najwyżej co 5 minut i co 4 gry, tylko po wspinaczce dłuższej niż minuta. Nigdy po nowym rekordzie, po obejrzanym filmie ani między „Jeszcze raz” a startem gry.
- Podczas reklamy gra i dźwięk są całkiem zatrzymane.

### Co powstaje w kodzie
- `services/ads.ts` i `services/purchases.ts`: wspólny interfejs i wersja udawana do testów. Prawdziwa dochodzi w Etapie 10.
- `meta/adRules.ts`: limity jako czysty kod z testami.
- W wersji przeglądarkowej nowe elementy są ukryte. Damian włącza je w panelu diagnostycznym.
- Nowe zakładki sklepu: Characters, Gear, Style, a na końcu Support.
- Ceny za Iskry sprawdzone botem po Etapie 8. Cel po Smoku: osobne wyglądy stref Glitch i Infinity.

## Etap 10: sklepy
Najpierw próba na 10-20 znajomych w wersji przeglądarkowej, na różnych telefonach.

- Opakowanie gry w aplikację (Capacitor), ta sama gra i ten sam kod.
- Reklamy i zakupy zgodnie z Etapem 9. Przycisk „Przywróć zakupy”.
- Zgody na reklamy w UE, polityka prywatności, ankieta wieku.
- Wersja przeglądarkowa zostaje jako darmowe demo bez reklam.
- Przeniesienie zapisu z przeglądarki przez istniejący eksport i import.
- Przed startem sprawdzić aktualne przepisy, opłaty i dostępność nazwy.

## Etapy 11-12
Ranking oparty na istniejących powtórkach, które serwer może sprawdzić, więc trudniej oszukać. Multiplayer dopiero, gdy ranking pokaże, że są stali gracze.

## Oszczędzanie tokenów, we wszystkich etapach
- Czytać `PROGRESS.md` i tylko te pliki, które wymienia prompt. `DECISIONS.md` ma ok. 36 KB, więc szukać w nim po słowach, a nie czytać w całości.
- W trakcie pracy uruchamiać tylko dotknięte testy. Cały zestaw (ok. minuty) raz przed publikacją.
- Długie wyniki kierować do pliku i czytać końcówkę.
- Zrzuty: jeden arkusz z kilkoma ujęciami zamiast wielu osobnych. Najwyżej 3 rundy poprawek wyglądu, potem decyduje Damian.
- Botem mierzyć tylko przy zmianie zasad.
- `PROGRESS.md` po każdym etapie skracać: stare opisy wersji do 1-2 zdań.
- Uwagi Damiana zbierać i robić w jednej poprawce, nie po jednej.
