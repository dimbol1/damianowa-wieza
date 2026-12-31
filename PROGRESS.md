# Stan prac

**Hopvolt** (do v0.6.6 „Damianowa Wieża”). **Etapy 0-6** zatwierdzone (v0.6.6, 26.12.2026). **Etap 7 (v0.7.1)** zatwierdzony 26.12.2026. **Etap 8A (v0.8.0, zasady 13)** sprawdzony przez Damiana 27.12.2026. **Etap 8B (v0.8.1 i v0.8.2, zasady 13)** opublikowany 27.12.2026, strefy i płynność zaakceptowane przez Damiana 27.12.2026. **Etap 8C (v0.9.0, zasady 14)** zatwierdzony przez Damiana 27.12.2026. **Etap 8D (v0.9.1, zasady 14)** zatwierdzony przez Damiana 29.12.2026: 20 skórek postaci. **Etap 8E (v0.9.2, zasady 15)** opublikowany 29.12.2026, czeka na sprawdzenie przez Damiana. **Etap 8F (v0.9.3, zasady 15)** gotowy 29.12.2026: Mistrzostwo postaci. **Etap 8G (v0.9.4, zasady 15)** 29.12.2026: reakcja Smoka na skok i rytm klatek, czeka na sprawdzenie przez Damiana. **Etap 8H (v0.9.5, zasady 15)** 29.12.2026: Draco, nowe osiągnięcia, „Zacznij od nowa”. **Etap 8I (v0.9.6, zasady 15)** 30.12.2026: nowe wymogi postaci i umiejętności. **Etap 8K (v0.9.7, zasady 15)** 30.12.2026: wyższe combo skórek. **Etap 8J (v0.9.8, zasady 16)** opublikowany 30.12.2026: szybsze sterowanie w locie, czeka na sprawdzenie przez Damiana. **Etap 8L (v0.9.9, zasady 17)** 31.12.2026: mocniejszy start postaci, combo po pierwszym upadku; opublikowany 31.12.2026, sprawdzony przez Damiana. **Etap 8N (v0.9.14, zasady 18)** 31.12.2026: postacie bez dodatkowego życia, wyższe wymogi; opublikowany 31.12.2026, czeka na sprawdzenie przez Damiana.

Gra: https://dimbol1.github.io/damianowa-wieza/ (publikuje się sama po `push` na `main`). Rekordy Damiana: 654 piętra, combo 632, z umiejętnościami 1684 piętra, combo 1443, wynik 2 096 679.

## Nowe w v0.9.14: postacie bez dodatkowego życia, wyższe wymogi (zasady 18)
Etap 8N, decyzje Damiana z 31.12.2026. Opublikowany 31.12.2026.
- **Żadna postać nie ma życia na start** ani z Mistrzostwa (`Talent.lives` i `masterLives` usunięte). Ratunki daje tylko Second Chance i CTRL+Z. Pierwszy ratunek Second Chance nadal zachowuje combo. Rozbieg, skok i pasek combo bez zmian.
- **Nowe wymogi (`HERO_TERMS`), strefy bez zmian.** Skórka Fossil: combo 1200 → 2000.

| Postać | Iskry | Suma punktów | Combo | Czas gry do zakupu (bot) |
|---|---|---|---|---|
| Origami | 2000 → 3000 | 250 000 → 400 000 | 100 | 23-52 min |
| Mossy | 4500 → 7000 | 1 300 000 → 2 500 000 | 200 | 98-132 min |
| Sowa | 10 000 → 15 000 | 4 000 000 → 9 000 000 | 400 | 211-256 min |
| Draco | 20 000 → 30 000 | 12 000 000 → 30 000 000 | 800 → 1500 | 6 h 50 min w 1 z 3 przebiegów po 150 gier, w 2 nie kupiony |

- Bot przeciętny (2, 4, 4, Origami szybuje), 40 wież, mediana pięter:

| Postać | Bez umiejętności | Wszystkie na poziomie 1 | Komplet i Mistrzostwo |
|---|---|---|---|
| Midnight | 337 | 551 | 1151 |
| Origami | 408 | 640 | 1946 |
| Mossy | 741 | 1177 | 2565 |
| Sowa | 912 | 1487 | 3259 |
| Draco | 1404 | 3049 | 4257 |

- **Nikt nie traci Iskier:** postacie kupione w v0.9.6-v0.9.13 liczą się po dawnej cenie (`midHeroes`, `MID_HERO`), sprzed v0.9.6 jak dotąd (`earlyHeroes`). `tests/prices18.test.ts` porównuje stan Iskier z zapisami i kwotami z v0.9.13 (`tests/saveV0913.ts`).
- Zasady 18: lista wspinaczek, duchy, linki i przerwana gra z v0.9.13 odpadają. Rekordy, Iskry i zakupy zostają.
- Do sprawdzenia na iPhonie: stan Iskier taki sam jak przed aktualizacją, upadek postacią bez Second Chance kończy grę.

## Nowe w v0.9.13: skąd spóźnienie po stuknięciu (zasady 17 bez zmian)
- **Pomiar v0.9.12:** spóźnione obrazy 15 → 10 na 1000. Po przyłożeniu palca spóźnia się 439 z 1911 klatek (230 na 1000), bez dotyku 7 z 12 747 (0,5). To 92% wszystkich spóźnień. `light` bez różnicy (223 i 237 na 1000), więc usunięty.
- **Nowe porównanie,** tylko z panelem, zmiana po 10 s, gdy żaden palec nie dotyka ekranu: `touch` jak dotąd, `plate` pusta warstwa nad obrazem, `point` zdarzenia wskaźnika bez żadnych `touch*`. Osobno skok (`jump`) i sterowanie (`hand`).

## Nowe w v0.9.12: porównanie dotyku (zasady 17 bez zmian)
- **Pomiar v0.9.11:** długie klatki 471 → 7, `painter on`, spóźnione obrazy 20 → 15 na 1000. Reszta wypada przy krótkiej własnej pracy (17 na 1000), najczęściej po lądowaniu (60), czyli tam, gdzie gracz stuka skok.
- **Podejrzany: Safari.** Zgłoszenia WebKit 149578 i 273336: dotknięcie opóźnia `requestAnimationFrame`.
- **Test w jednej grze, tylko z otwartym panelem:** co 15 s gra słucha dotyku inaczej (`light`: bez czekania telefonu na odpowiedź strony, `ScreenInput.listen`). Panel, `usual` i `light`: spóźnione z wszystkich klatek po stuknięciu, puszczeniu, przesunięciu i bez dotyku, suma od otwarcia gry. Jeśli `light` nie pomoże, wyrzucić.
- Puszczenie palca w trakcie gry nie budzi już dźwięku, który gra. O nową wersję gra pyta po 5 minutach, a nie po 30.

## Nowe w v0.9.11: malowanie poza grą (zasady 17 bez zmian)
Etap 8M, 31.12.2026, czeka na pomiar na iPhonie.
- **Pomiar v0.9.10:** spóźnienia bez zmian (120 z 6006 obrazów, 20 na 1000), więc panel nie był przyczyną. Z 277 klatek z ponad 8 ms własnej pracy 275 wypadło przy `load`, a po takich klatkach spóźnia się 186 na 1000 (po krótkich 13). Każda porcja kosztowała ponad 8 ms niezależnie od wielkości paska: `getImageData` na iPhonie czeka na proces graficzny.
- **Obrazy stref i wielkie nazwy maluje osobny wątek** (`scenery/painter.worker.ts`, `Painter`). Do gry wracają gotowe piksele, wgrywane po 256 KB (`shelf.ts`). Bez `OffscreenCanvas` (stare telefony) albo po błędzie gra maluje sama, jak wcześniej.
- 58 obrazów porównanych ze starą drogą w Chrome: 50 takich samych, 8 różni się tylko krawędzią przyciętych kół (Chrome nie wygładza `clip` w `OffscreenCanvas`).
- Panel: `painter on` mówi, że wątek działa. Nowa przyczyna `song`: tworzenie muzyki następnej strefy.

## Nowe w v0.9.10: płynność przy 60 klatkach (zasady 17 bez zmian)
Etap 8M, gotowy 31.12.2026, czeka na publikację i pomiar na iPhonie.
- **Panel diagnostyczny znika na czas wspinaczki** i niczego wtedy nie pisze na stronie. Pomiar Damiana z v0.9.9: 353 przerwy po 25 ms w ok. 360 s gry, a panel zmieniał tekst raz na sekundę. To hipoteza, dopóki nie potwierdzi jej telefon: porównać `refreshes 3:` i `4+:` (było 251 i 178 na 21 317 obrazów).
- **Wielka nazwa następnej strefy** maluje się paskami (`ZoneGate.portion`, `Picture.finish`), nie w jednej klatce ok. 3 s po każdej bramie (iPhone: 34 ms na 911. piętrze). Chrome, najdłuższa taka praca: 7-14 → do ok. 6 ms.
- **Panel, nowa linijka `own 8+ in run`:** przy czym wypadły klatki z ponad 8 ms własnej pracy (`gate` to brama).
- Sprawdzone i bez zmian: większe paski obrazów stref (przy dobrym zegarze nic nie dały).

## Nowe w v0.9.9: postacie od nowa, combo po upadku (zasady 17)
Na życzenie Damiana: nowa postać bez umiejętności ma być krokiem naprzód, a Draco najmocniejszy.
- **Pierwszy ratunek Second Chance zachowuje combo** z pełnym paskiem, także po lądowaniu. Wyrzut nic do combo nie dodaje. Drugi i dalsze upadki oraz CTRL+Z kończą combo jak dotąd.
- **„Na start” (`TALENTS`, `talentOf`)** dodaje się do kupionych poziomów. Każda z czterech postaci ma też jedno dodatkowe życie:

| | Rozbieg | Wybicie | Pasek combo | Zmiany mocy | Mistrzostwo |
|---|---|---|---|---|---|
| Origami | +5 | +1,8 | +0,4 s | bez zmian | uniesienie 23 (było 20) |
| Mossy | +5,5 | +1,9 | +0,5 s | 3 potknięcia (było 1) | 5 potknięć (było 3), +1 życie |
| Sowa | +6 | +2 | +0,6 s | z miejsca 3 piętra (było 2) | bez zmian |
| Draco | +7 | +2,4 | +0,8 s | w powietrzu 27 / 31 i zawracanie 58 / 66, z miejsca 3 piętra, ściana bez straty, trzeci skok od combo 40 (było 50) | bez zmian, +1 życie |

- Bot przeciętny (2, 4, 4, Origami szybuje), start od 0, 40 wież (przed: 20-60), mediana pięter. Poziom to wszystkie 5 umiejętności na tym poziomie:

| Postać | Bez, przed → po | Poziom 1, po | Poziom 2, po | Poziom 3, po | Z Mistrzostwem, przed → po |
|---|---|---|---|---|---|
| Midnight | 315 → 337 | 551 | 738 | 979 | 1266 → 1151 |
| Origami | 326 → 589 | 753 | 1224 | 1970 | 933 → 2353 |
| Mossy | 396 → 907 | 1490 | 1826 | 2664 | 1453 → 2824 |
| Sowa | 591 → 1486 | 2652 | 3019 | 3341 | 1519 → 3544 |
| Draco | 943 → 2975 | 3583 | 4256 | 4618 | 4259 → 4999 |

- Midnight bez ratunków gra co do kroku jak na zasadach 16, różnice w tabeli to inne wieże i zachowane combo.
- Prawie bezbłędny bot z Draco i kompletem: 4 gry, 24,7-25,6 min. Gra nadal zawsze się kończy.
- **Zarabianie przyspiesza** (`tools/economy.ts learner`, 4 wieże, minuty gry do zakupu, przed → po): Origami 28 → ok. 23, Mossy 101 → ok. 68, Sowa 213 → ok. 139, Draco nikt w 120 gier → ok. 5 h. Cen nie zmieniano, decyzja Damiana.
- Zasady 17: lista wspinaczek, duchy, linki i przerwana gra z v0.9.8 odpadają. Rekordy, Iskry i zakupy zostają.
- Do sprawdzenia na iPhonie: skok Sowy i Draco z miejsca, start każdej postaci bez umiejętności, combo po upadku.

## Nowe w v0.9.8: sterowanie w locie (zasady 16)
Na życzenie Damiana: trochę szybciej na boki w powietrzu, najmocniej przy spadaniu. Ziemia, lód, skok, spadanie i `maxSpeed` bez zmian. Wartości w j./s² (`MOVE`, `PAPER`, `DRAGON`, wybiera je `airRate`):

| | v0.9.7 | Wznoszenie | Spadanie |
|---|---|---|---|
| Rozpędzanie | 12 | 15 | 18 |
| Zawracanie | 30 | 36 | 42 |
| Draco, rozpędzanie | 22 | 25 | 28 |
| Origami, zawracanie | 48 | 56 | 64 |
| Pełny zwrot | 1,4 s | 1,13 s | 0,95 s |

- **Kciuk (przesuwanie):** zmiana kierunku po 20 px zamiast 27 (`TRAIL_PX` 14, `DEAD_PX` 6).
- **Zasady 16:** lista wspinaczek, duchy, linki i przerwana gra z v0.9.7 odpadają. Reszta zapisu zostaje (`tests/steering.test.ts`, `tests/saveV097.ts`).
- Bot przeciętny (2, 4, 4), te same wieże, mediana pięter (combo). Wariant 2 to 18 / 22 i 40 / 48, Origami 62 / 72, Draco 28 / 32:

| Postać, 300 wież | v0.9.7 | **Wariant 1, wybrany** | Wariant 2 |
|---|---|---|---|
| Midnight bez umiejętności, od 0 | 314 (87) | **361 (116)** | 368 (101) |
| Midnight bez umiejętności, od 600 | 662 (28) | **678 (36)** | 679 (34) |
| Midnight, komplet, od 600 | 984 (110) | **996 (116)** | 1047 (120) |
| Origami, komplet, od 600 | 884 (80) | **940 (86)** | 963 (92) |
| Mossy, komplet, od 600 | 1139 (202) | **1181 (227)** | 1158 (226) |
| Sowa, komplet, od 600 | 1445 (324) | **1443 (298)** | 1441 (289) |
| Draco, komplet, od 600 | 2719 (770) | **3040 (928)** | 3244 (992) |

- Prawie bezbłędny bot (0, 1, 5): 18 z 18 gier skończonych, najdłuższa 23,3 min, tak jak w v0.9.7 (23,4).
- Do sprawdzenia na iPhonie: wąskie platformy, zawracanie przy spadaniu, odbicie od ściany, Origami i Draco, oba rodzaje sterowania.

## Nowe w v0.9.7: wyższe combo skórek (zasady 15)
Na życzenie Damiana. Zmienia się tylko combo czwartej skórki każdej postaci (`OUTFIT_TERMS`). Ceny w Iskrach bez zmian, pozostałe skórki dalej bez wymogu combo.

| Postać | Skórka | Combo |
|---|---|---|
| Origami | Stained Glass | 60 → 150 |
| Mossy | Hothead | 120 → 300 |
| Sowa | Black Tie | 220 → 600 |
| Draco | Fossil | 450 → 1200 |

- Każdy próg jest wyższy niż combo samej postaci (100, 200, 400, 800), pilnuje tego test.
- **Kupione wcześniej skórki zostają:** combo sprawdza się tylko przy zakupie.

## Nowe w v0.9.6: wymogi postaci i umiejętności (zasady 15)
Na życzenie Damiana. Strefy, ceny umiejętności, skórki, ślady i Mistrzostwo bez zmian.

| Postać | Iskry | Combo | Suma punktów |
|---|---|---|---|
| Origami | 1500 → 2000 | 35 → 100 | 400 tys. → 250 tys. |
| Mossy | 3500 → 4500 | 75 → 200 | 2 mln → 1,3 mln |
| Sowa | 7500 → 10 000 | 150 → 400 | 6 mln → 4 mln |
| Draco | 15 000 → 20 000 | 300 → 800 | 18 mln → 12 mln |

- **Umiejętności:** suma punktów o 15-17% niższa na każdym poziomie (`TERMS`).
- **Kupione wcześniej postacie liczą się po starej cenie** (`save.earlyHeroes`, `OLD_HERO`), więc nikt nie traci Iskier. Zapis bez tej listy jest sprzed v0.9.6.
- Combo podwojone jeszcze raz na życzenie Damiana. Było przez to wyższe niż combo czwartej skórki każdej postaci (60, 120, 220, 450). Damian zdecydował 30.12.2026: combo skórek w górę, zrobione w v0.9.7.
- Bot uczący się, mediana 6 wież, minuty gry do zakupu, v0.9.5 → v0.9.6: Origami 30 → 28, Mossy 133 → 101, Sowa 238 → 213. Draco nadal nikt w 120 gier. Podwojenie combo nie zmieniło tych czasów. Bota wstrzymywała głównie suma punktów, więc mimo wyższych cen kupuje trochę szybciej.

## Nowe w v0.9.5: Draco, osiągnięcia, czysty start (zasady 15)
- **Smok nazywa się Draco** (wcześniej Wawel). W kodzie i zapisie dalej `dragon`.
- **Osiągnięcia 24 → 55** w trzech grupach: nowe progi pięter i combo, wynik, suma punktów, misje, postacie, skórki, ślady, komplet umiejętności, Mistrzostwo. Dalej nie ma ich w zapisie: wynikają z rekordów, sum i zakupów, więc stare zapisy dostają je od razu. Zakup, który daje osiągnięcie, pokazuje to w sklepie.
- **Rekordy → „Zacznij od nowa”** z pytaniem: kasuje postęp, listę wspinaczek i kopię dla gry z ikony (`startOver`, `dropSave`), zostawia ustawienia.
- **Zarabianie od zera** (`tools/economy.ts`, mediana 6 wież, 8 gier dziennie, w tym jedno wyzwanie dnia, najpierw postacie, bez kupowania skórek). Bot uczący się: 6 gier bardzo słabo, do 20. słabo, do 60. średnio, potem przeciętnie. Bot jest równiejszy niż człowiek.

| Po grze | Minuty gry | Zarobione przed | Zarobione po | Rekord pięter |
|---|---|---|---|---|
| 1 | 0,6 | 166 | 176 | 62 |
| 5 | 3 | 662 | 702 | 121 |
| 10 | 9 | 2001 | 2111 | 290 |
| 20 | 18 | 2952 | 3142 | 305 |
| 40 | 59 | 8197 | 8640 | 758 |
| 80 | 156 | 17 745 | 18 824 | 990 |
| 120 | 275 | 32 570 | 34 136 | 1445 |

- Pierwsza umiejętność po ok. 3 minutach, Origami po ok. 30, Mossy po ok. 2 h 15 min, Sowa po ok. 4 h, Smoka nie kupił żaden bot w 120 gier.
- Gracz, który się nie poprawia (bot najsłabszy), po 120 grach ma 5390 ✦, a z rzeczy innych niż wygląd kupił 4-6 (mediana 5): resztę blokują strefy, combo i suma punktów, nie Iskry. Cen nie zmieniano, decyzja Damiana.

## Nowe w v0.9.4: reakcja na skok i rytm klatek (zasady 15)
- **Smok pamięta naciśnięcie** (`RECALL`, `keepsPress`), gdy wznosi się za szybko na skrzydła, i odpowiada iskrami i tonem na każde naciśnięcie w powietrzu.
- **Klatki:** seria szybkich wywołań po zgubionym odświeżeniu nie liczy się za dużo (`Refresh.rush`), a przy 60 klatkach obraz jest 4 ms za grą, a nie 12 (`FixedStep.settle`, `counted`).
- Do sprawdzenia na iPhonie: czy ton nie męczy, `uneven` bliskie 0 i mniej `pairs`.

## Nowe w v0.9.3: Mistrzostwo postaci (zasady 15)
- **Jedno ulepszenie na postać,** kupowane raz w zakładce Umiejętności (`MASTER_TERMS`, `save.mastered`). W wyzwaniach nie działa, jak wszystkie umiejętności.
- **W zasadach:** `MASTER` (8192) dodane do `perks`, sprawdza to `masters()`. Bez niego gra daje to samo co v0.9.2, więc zasady zostają 15, a rekordy, duchy i przerwane gry są ważne.
- **Efekt:** iskry dookoła, gdy ulepszona moc zadziała, a w najdroższej skórce (`isBest`) także szeroka fala światła. Bez nowych tekstur.
- Bot przeciętny (2, 4, 4) z kompletem umiejętności, **start od 600. piętra**, 45 tych samych wież, mediana pięter:

| Postać | Mistrzostwo | Cena, strefa | Bez | Z | Lepszy wynik |
|---|---|---|---|---|---|
| Midnight | Live Wire: skok o próg combo wyżej | 2500, Zero-G | 958 | 1144 | 33 z 45 |
| Origami | Tailwind: uniesienie 20 j./s raz w locie | 3000, Zero-G | 921 | 984 | 25 z 45 |
| Mossy | Unshakable: 3 potknięcia | 3500, Nebula | 1035 | 1406 | 27 z 45 |
| Sowa | Half Past: zegar co 6. skok | 4500, Out of Time | 1194 | 1812 | 32 z 45 |
| Smok | Skyburst: machnięcie 26 zamiast 20 j./s | 6000, Glitch | 2725 | 3945 | 39 z 45 |

- Prawie bezbłędny bot ze Smokiem i Mistrzostwem: 3 gry, 22,0-23,4 min, ok. 7500-8000 pięter. Gra nadal zawsze się kończy.
- Do sprawdzenia na iPhonie: czy uniesienie Origami przy przytrzymanym skoku jest wygodne, czy skrzydła Smoka nie są za mocne, czy fala światła nie zasłania platform.

## Nowe w v0.9.2 (zasady 15)
- Umiejętności zawsze działają i jest jeden rekord (`bestOf`), przewodnik po strefach w menu i w pauzie (`guidePanel.ts`, `zoneGuide.ts`), ratunek kończy combo, stałe tempo tła w Cloud Nine i Voltage (`steady`), przyciski „Soczewka” (`art/padArt.ts`, szkice `/tools/pads.html`).
- Przyciski zasłaniają w spoczynku 16% (przesuwanie) i 13% (przyciski) ekranu.

## Nowe w v0.9.1: 20 skórek postaci (zasady 14)
- **Damian 29.12.2026:** wszystkie 20 skórek ok, razem z efektami, nazwami, cenami i wymogami. Czwarta skórka każdej postaci ma efekt „wow”, piąta jest premium.
- **Zapis:** `save.skin` dalej mówi, kto się wspina, i tylko z niego wynikają moce. Nowe pola: `outfits` (posiadane skórki postaci), `dressed` (co nosi każda postać), `clothes` (ostatnia skórka Midnight). O wygląd pyta się tylko `lookOf(save)`, zakłada `wear(save, item)`. Testy: `tests/outfits.test.ts`.
- **Rysunki:** `src/view/art/heroes/skins/`, lista w `OUTFITS` (`looks.ts`), ceny w `OUTFIT_TERMS` (`shop.ts`). Arkusze: `npx vite` i `/tools/skins.html`, filmiki: `/tools/film.html?paper`.
- **Pomiar** (Chrome, 402 × 714, jakość wysoka, bot od pięter 0, 1500 i 2500, oryginał → skórki 5, 10, 15, 20):

| | Oryginały | Skórki 5, 10, 15, 20 |
|---|---|---|
| Draw calls w grze, średnio / najwięcej | 18-21 / 27 | 24-27 / 37 |
| Malowanie w grze, mln pikseli na klatkę | 6,0-7,9 | 6,4-8,3 (+5-9%) |
| Malowanie w menu, mln pikseli na klatkę | 3,0-3,1 | 3,7-3,9 (+21-29%) |
| Tekstury w grze / w menu, MB | 65-81 / 91-93 | 65-81 / 93-94 |

- Na 402 × 874 (cały ekran iPhone'a 16 Pro) tekstury w menu 96-98 → 98-99,5 MB przy limicie 100: **zapas jest mały**, nowa grafika w menu wymaga pomiaru. Na niskiej jakości zostaje jedno duże światło (`POOR`, `WIDE` w `showModel.ts`): malowanie w grze +3-5%. Prawdziwego grzania ten pomiar nie pokazuje, to tylko telefon.

## Nowe w v0.9.0 (zasady 14)
- **Sowa, „Strike Twelve”:** co 12. skok w combo bije zegar i wyrzuca ją z prędkością 41,2 j./s (`OWL.every`, `OWL.strike`), z miejsca 9 pięter. Liczy się z `comboJumps`, a `power` = 1 trwa tylko w tym locie. Cofania upadku nie ma. Na obręczy tarczy zapala się 12 świateł, po jednym na skok, trzy ostatnie skoki tykają, potem dzwon.
- **Umiejętności osobno dla każdej postaci:** `save.perks` to podstawowa, `save.heroPerks` pozostałe (80% ceny), `save.gifts` to poziomy przeniesione za darmo. Przenosiny robi `parseSave`, gdy zapis nie ma pola `heroPerks`. `tests/abilities.test.ts` sprawdza wszystkie 16 384 zestawy postaci i poziomów.
- **Sklep:** Midnight pierwsza na liście postaci, „Wybierz” i „Wybrana”. W umiejętnościach wybór, dla kogo się kupuje. „Następny zakup” podaje postać w nawiasie.
- **Bot macha skrzydłami Smoka** (`tests/bot.ts`). Wcześniej tego nie robił, więc stare wyniki Smoka (np. 1500 w 47 z 300 gier) są zaniżone i nie można ich porównywać.
- Mediana pięter, 300 ziaren, w nawiasie gry, które doszły do 1500:

| Bot | Umiejętności | Golem | Sowa | Smok |
|---|---|---|---|---|
| przeciętny | bez | 333 (0) | 515 (0) | 649 (25) |
| przeciętny | wszystkie | 1195 (91) | 1457 (138) | 2836 (255) |
| prawie bezbłędny | bez | 5131 (286) | 5497 (282) | 6035 (292) |
| prawie bezbłędny | wszystkie | 7421 (300) | 7584 (300) | 7614 (300) |

- Bez Sowy gra daje co do kroku to samo co na zasadach 13: porównane 1920 gier bota ze starym kodem i do v0.9.7 na stałe w `tests/rules13.test.ts` (od zasad 17 `tests/rules17.test.ts`).

## Wcześniej w Etapie 8
- **v0.8.2, płynność (`pace.ts`):** jedno wywołanie to jedno odświeżenie, gra przesuwa się o pełne odświeżenia. iPhone, 60 klatek: 4971 z 5128 po 2 odświeżenia, 0 za wcześnie; 120: 11 542 z 11 753 po 1. Damian: „gra się lepiej”. Safari i gra z ikony mają u niego osobne zapisy, aktualny jest ten z ikony. W panelu linijka `refreshes`.
- **v0.8.1:** wygląd Glitch (projekt A „Pocięte wspomnienia”) i Infinity (kryształy), równe 60, tekstury 108 → 74 MB. Dwie gry bota po 7000 pięter: najwyżej 40 draw calls, 75 MB tekstur, pamięć nie rośnie. Przy 120 klatkach telefon ciepły, bateria ok. 4% na 10 minut, przy 60 ok. 2%.
- **v0.8.0:** strefy Glitch (1500) i Infinity (2500), trudność od 1500 (`DEEP`). Piętra 0-1499 takie jak w v0.7.1 (`tests/oldTower.ts`). Bot, 300 ziaren: prawie bezbłędny ze Smokiem i wszystkim gra 18,4-23,3 min, przeciętny dochodzi do 1500 w 47 grach, a z Sową w 230. Dlatego cofanie upadku u Sowy znika w 8C.
- **v0.7.2:** dźwięk w trybie cichym (`audio/audioSession.ts`), osobny przełącznik 120 klatek, gra z ikony na cały ekran. **Decyzja Damiana: 60 klatek nie będzie ustawieniem domyślnym dla graczy.** Oszczędzanie baterii: 63% → 61% w 10 minut, telefon chłodniejszy.

## Nowe w v0.7.0 i v0.7.1: Hopvolt (zasady bez zmian, 12)
- **Nazwa i nazwy własne** po angielsku, wspólne dla obu języków (`src/locales/names.ts`). Klucze zapisu, pole w kopii, repozytorium i adres zostały stare.
- **Ekran startowy** od nowa: wieża ze wszystkimi strefami (nieodkryte ciemne ze „?”), logo z naelektryzowaną błyskawicą, postać skacze po 5 stopniach, jedna prawdziwa linijka o celu, okrągły GRAJ z ikonami po bokach. Kropka przy sklepie tylko, gdy stać gracza na coś nowego.
- **GRAJ:** błyskawica uderza w postać, ekran startowy odjeżdża przez 0,38 s, a pod nim leci już 3-2-1 (odliczanie zostaje na życzenie Damiana).
- **Iskra zamiast papierosa:** podrzuca ją, co czwarty raz kopie. Szyldy: ARCADE, FILM, HIGHER!
- Pomiar (Chrome, 402 × 714, jakość wysoka), v0.6.6 → v0.7.0: menu 5,3-5,5 → 2,8-3,6 mln pikseli na klatkę, po rozgrzaniu najwyżej 108 mln na sekundę (limit 186), przez pierwsze 15 s do 216. Draw calls w menu 15-18 → 6-9, w grze 15 → 15 (do 22 w czasie przejścia). Tekstury w menu 54 → 67 MB, w grze 92 → 92 MB.
- Do sprawdzenia na iPhonie: płynność pętli skoków i przejścia, wielkość postaci w menu, czytelność „?” obok Dynamic Island, nowa ikona.

## Starsze wersje
- **v0.6.6:** tor 11 j. na 93% szerokości, pełny ekran w grze z ikony, przerobione filary, zasady 12.
- **v0.6.5:** naprawiony mechanizm aktualizacji, czarna skrzynka (`prev:`), mniej rysowania w menu i pauzie, więcej Iskier za grę.
- **v0.6.3-0.6.4:** własny rytm, dopalenie i zagrożenie każdej strefy. Do strojenia botem brać 300 ziaren i więcej, `play(…, perks, startFloor)` w `tests/bot.ts`.
- **v0.6.2:** odstęp pięter 2,25 zamiast 2.
- **v0.6.0-0.6.1:** 4 postacie z umiejętnościami, gra offline, dostępność, „Odblokuj wszystko (test)” w panelu.

## Niesprawdzone (tylko telefon)
- Tryb samolotowy, automatyczne przeniesienie zapisu i 120 Hz w grze z ekranu początkowego (według zgłoszeń WebKit działa od iOS 26 po wyłączeniu flagi).
- Siła i wygoda postaci: szybowanie przytrzymaniem i drugi skok Smoka na dotyk. VoiceOver, TalkBack, Android, starszy iPhone, bateria i 20 minut gry.
- Przewijanie list, arkusz udostępniania linku.

## Znane ograniczenia
- Phaser tworzy ok. 70 KB śmieci na klatkę (pomiar w Chrome), głównie własne macierze i kolory.
- Poziom niski: tło stref stoi (gwiazdy migoczą) i widać jedną warstwę przed nim.
- Wynik w linku nie jest sprawdzony, to zabawa między znajomymi. Duch w linku to własna najlepsza próba, nie gra nadawcy.
- Na iPhonie tryb cichy wycisza grę, dopóki gracz nie włączy przełącznika.
- iPhone 16 Pro, 10 minut gry w v0.7.1: 118 klatek/s, 1,8 ms na klatkę, telefon wyraźnie ciepły, 80% → 76% baterii.

## Mapa
- `src/core/`: `config.ts` strojenie, `perks.ts` umiejętności, `powers.ts` postacie, `tower.ts` generator, `rhythm.ts` układy stref 1-7 i 9, `events.ts` dopalenia i zagrożenia, `elements.ts`, `movement.ts`, `combo.ts`, `simulation.ts`
- `src/meta/`: `save.ts`, `backup.ts`, `missions.ts`, `achievements.ts`, `shop.ts` ceny i wymogi, `progress.ts` rozliczenie gry, `plans.ts` rodzaje gier, `day.ts`, `link.ts`, `tips.ts`, `stats.ts`, `handover.ts` zapis dla gry z ekranu początkowego, `blackBox.ts` jak skończyła się strona, `aim.ts` linijka o celu, `bench.ts` konsola i test po przeładowaniu
- `src/view/`: `app.ts`, `extras.ts` (misje, sklep, wyzwania), `…Panel.ts` okna menu, `runKeeper.ts`, `frameLog.ts`, `pace.ts` ile klatek rysować, `quality.ts`, `updates.ts` nowe wersje, `dialogs.ts` fokus okien
- `src/view/scenes/`: GameScene, Scenery, Track, Hints, Numbers, EventView (dopalenia i zagrożenia), StartScene, ZoneShow (galeria), ZoneGate. `src/view/hero/`: Hero, Spark, Ghost, Trail, `showModel.ts` (same liczby) i SkinShow
- `src/view/art/`: `skins.ts` ubrania i ślady, `shows.ts` widowiska skórek jako dane, `heroes/` postacie, `heroPicture.ts` podgląd i duch, `logoArt.ts` logo i wyładowania, `startArt.ts` ekran startowy i jego wymiary, `deepPlatforms.ts` platformy od 1500, reszta to obiekty stref i platformy
- `src/view/scenery/`, `sky/`, `audio/`: strefy jako dane, shadery nieba, muzyka (`score.ts`), nagrane efekty (`clips.ts`). `tests/bot.ts`: bot
- `offline/`: `sw.js` i wtyczka, która wpisuje listę plików. `tools/icon.html`: ikona

## Zrzuty ekranu bez telefonu
Playwright poza projektem, flagi `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist`, user agent iPhone'a. Podmień `performance.now` i `requestAnimationFrame` na ręczny zegar 1/60 s, WebGL twórz z `preserveDrawingBuffer`, a `drawElements` i `drawArrays` przepuszczaj tylko w klatce do zrzutu (potem `readPixels`). Atrapę rysowania wyłącz na ok. 50 klatek przed zrzutem, bo na niskiej jakości niebo rysuje się co 45. W locie dopisz `window.app=` do `src/main.ts`, wejścia bota (`play` z `tests/bot.ts`) podawaj przez `app.input.sample` według `sim.tick`. Niebo rysuje się do osobnej tekstury, więc `drawElements` przepuszczaj też wtedy, gdy ustawiony jest framebuffer. Zamiast wspinać się od zera, wstaw stan bota do `app.runs.sim` i wywołaj `session.again()`. Wcięcia gry z ikony ustawia CDP `Emulation.setSafeAreaInsetsOverride` (62 u góry, 34 na dole).
