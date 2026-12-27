# Stan prac

**Hopvolt** (do v0.6.6 „Damianowa Wieża”). **Etapy 0-6** zatwierdzone (v0.6.6, 26.12.2026). **Etap 7 (v0.7.1)** zatwierdzony 26.12.2026. **Etap 8A:** część A (v0.7.2) potwierdzona przez Damiana 27.12.2026, część B (v0.8.0, zasady 13) opublikowana i sprawdzona przez niego 27.12.2026, uwagi są w `PLAN.md`. **Następny: Etap 8B** w nowej rozmowie z plikiem `PROMPT_Etap_8B.md`, potem 8C i 8D. Całość planu: `PLAN.md`.

Gra: https://dimbol1.github.io/damianowa-wieza/ (publikuje się sama po `push` na `main`). Rekordy Damiana: 654 piętra, combo 632, z umiejętnościami 1684 piętra, combo 988, wynik 1 235 505.

## Nowe w v0.8.0 (zasady 13)
- **Glitch (1500):** cztery platformy powtórzone trzy razy, CTRL+Z, Bug. **Infinity (2500):** układ co 100 pięter, Supernova, Eclipse. Wygląd i muzyka tymczasowe, z gotowych rysunków.
- **Trudność od 1500** (`DEEP`): przewijanie bez sufitu, platformy coraz węższe, najmniej 2 j.
- Piętra 0-1499 takie jak w v0.7.1 (`tests/oldTower.ts`: suma z 60 wież i prędkości przewijania). Zapis z v0.7.1 wczytuje się cały, stary link mówi, że pochodzi z innej wersji.
- **Bot, 300 ziaren.** Prawie bezbłędny (0, 1, 5), Smok i wszystko: 18,4-23,3 min, mediana 22,1 min i 7401 pięter. Przeciętny (2, 4, 4), Smok i wszystko: 1500 w 47 grach, 2500 w 2; poniżej 1500 wszystkie wyniki co do kroku jak w v0.7.1. Najdłuższa gra ok. 26 min (sowa), daleko od `MAX_TICKS`.
- **Sowa jest najmocniejsza** u przeciętnego bota: 230 z 300 gier dochodzi do 1500, 176 do 2500 (Smok 47 i 2). Tak było już wcześniej, bo cofanie co 150 pięter nie ma limitu. Decyzja: cofanie upadku znika w 8C.
- Do 8B: w czasie Eclipse pasek pod linią upadku nie ciemnieje.

## Nowe w v0.7.2 (zasady bez zmian, 12)
- **Dźwięk w trybie cichym:** przełącznik, domyślnie wyłączony, tylko w Safari (`audio/audioSession.ts`).
- **120 klatek:** osobny przełącznik, niezależny od jakości obrazu, domyślnie włączony. Oszczędzanie baterii nadal daje 60 klatek i najwyżej średnią jakość.
- **Pas na dole:** zniknął na iPhonie Damiana (`page 874 inner 874 screen 874`) dzięki `100vh` w grze z ikony.
- **Panel diagnostyczny** na ekranie końca leży pod przyciskami.
- Test z oszczędzaniem baterii (Damian, 10 minut): telefon chłodniejszy, bateria 63% → 61% (bez oszczędzania 80% → 76%), ale 60 klatek przeszkadza. Test zmieniał naraz liczbę klatek i jakość, więc nie wiadomo, co pomogło bardziej. **Decyzja Damiana (27.12.2026): 60 klatek nie będzie ustawieniem domyślnym dla graczy.** Grzanie odłożone, Damian zrobi osobne testy.

- Do testów grzania: 120 klatek i jakość wysoka to 118 klatek/s i 1 spóźniona na 1000, bateria 58% → 53% w 11 minut. Oszczędzanie baterii to 60 klatek/s, ale aż 51 spóźnionych na 1000. Część wrażenia gorszej płynności może więc brać się z nierównych odstępów (`pace.ts`), a nie z samych 60 klatek.
- Test Damiana na v0.8.0, 60 klatek i jakość wysoka: 66 klatek/s zamiast 60, 2343 z 10 199 odstępów krótsze niż 12,5 ms, 304 dłuższe niż 20,8 ms. Odstępy są więc naprawdę nierówne, przyczyna nieznana.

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
- `src/view/art/`: `skins.ts` ubrania i ślady, `shows.ts` widowiska skórek jako dane, `heroes/` postacie, `heroPicture.ts` podgląd i duch, `logoArt.ts` logo i wyładowania, `startArt.ts` ekran startowy i jego wymiary, reszta to obiekty stref i platformy
- `src/view/scenery/`, `sky/`, `audio/`: strefy jako dane, shadery nieba, muzyka (`score.ts`), nagrane efekty (`clips.ts`). `tests/bot.ts`: bot
- `offline/`: `sw.js` i wtyczka, która wpisuje listę plików. `tools/icon.html`: ikona

## Zrzuty ekranu bez telefonu
Playwright poza projektem, flagi `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist`, user agent iPhone'a. Podmień `performance.now` i `requestAnimationFrame` na ręczny zegar 1/60 s, WebGL twórz z `preserveDrawingBuffer`, a `drawElements` i `drawArrays` przepuszczaj tylko w klatce do zrzutu (potem `readPixels`). W locie dopisz `window.app=` do `src/main.ts`, wejścia bota (`play` z `tests/bot.ts`) podawaj przez `app.input.sample` według `sim.tick`. Niebo rysuje się do osobnej tekstury, więc `drawElements` przepuszczaj też wtedy, gdy ustawiony jest framebuffer. Zamiast wspinać się od zera, wstaw stan bota do `app.runs.sim` i wywołaj `session.again()`. Wcięcia gry z ikony ustawia CDP `Emulation.setSafeAreaInsetsOverride` (62 u góry, 34 na dole).
