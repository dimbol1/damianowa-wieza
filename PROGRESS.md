# Stan prac

**Etapy 0-4** zatwierdzone. **Etap 5: Zawartość** gotowy w v0.5.0 (25.12.2026), czeka na akceptację Damiana. Następny: Etap 6, w nowej rozmowie z plikiem `PROMPT_Etap_6.md`.

Gra: https://dimbol1.github.io/damianowa-wieza/ (publikuje się sama po `push` na `main`). Rekordy Damiana: 654 piętra, combo 632.

## Nowe w v0.5.0
- **Rytm klatek surowy**, przełącznik i wyrównywanie par usunięte. Licznik par w panelu został.
- **Przycięcia:** obrazy następnej strefy maluje się cieńszymi paskami (najdłuższa porcja 13 → 5 ms w Chrome). Dźwięk skoku i lądowania jest nagrany z góry: 4 węzły zamiast 10.
- **Cień w górnych rogach** kończy się z filarem albo z ekranem.
- **Misje** (3 naraz, lista bez końca), **22 osiągnięcia** (wynikają z rekordów), waluta **Iskry**.
- **Sklep:** 5 umiejętności po 3 poziomy, 6 skórek, 6 śladów. Poziom wymaga Iskier, sumy punktów z gier i osiągniętej strefy.
- **Osobne rekordy** gier z umiejętnościami. Lista najlepszych wspinaczek i wyzwania są zawsze bez nich.
- **Wyzwanie dnia** (dzień zmienia się o 00:00 UTC), **duch**, **link z wyzwaniem**, gra z duchem na wieży z listy najlepszych.
- **Podpowiedzi** w pierwszej grze, w lukach między piętrami. Pomijanie w pauzie, włączanie w ustawieniach.
- **Menu:** start, wyzwanie dnia, jeden rząd (Misje, Sklep, Rekordy, Ustawienia). Strefy są w Rekordach, język i sterowanie w Ustawieniach.
- **Zapis w wersji 2.** Zapis z wersji 1 przechodzi bez strat, a jego kopia zostaje pod `damianowa-wieza-v1`.

## Pomiary v0.5.0 (Chrome z user agentem iPhone'a, nie telefon)
- Wspinaczka bota z duchem do 1878. piętra (20 000 klatek): draw calls najwyżej 24 (limit 50), tekstury 85 MB na wysokiej i 25 MB na niskiej (limit 100), praca JS: mediana 0,7 / 0,4 ms, 95% poniżej 1,3 / 0,8 ms. Build 2,0 MB. 160 testów.
- Gra bez umiejętności jest bit w bit taka jak w v0.4.1 (4 nagrane wspinaczki, `tests/golden.ts`).
- Lądowanie: drobinki i `PlatformLights` kosztują do 0,1 ms i nie dodają draw calls, więc nie one opóźniają klatki.
- Siła umiejętności, mediana piętra bota przeciętnego / dobrego: bez 194 / 241, wszystkie na 1. poziomie 311 / 508, na 3. poziomie 663 / 945.

## Niesprawdzone (tylko iPhone)
- **Czy dźwięk opóźnia klatki po lądowaniu.** Przy otwartym panelu co drugie lądowanie jest ciche. Wiersz `all runs, landing: sound … mute …` sumuje gry od otwarcia strony. Potrzeba ok. 3 gier po 2 minuty. Wyraźnie niższe `mute` = winny jest dźwięk, podobne = trzeba szukać dalej.
- Dane z v0.4.1 (późne na 1000, wszystkie / po lądowaniu): równy 34 / 94 i 63 / 78, surowy 38 / 53 i 30 / 41. W surowym różnica jest bliska przypadku.
- Czy przewijanie list w menu, arkusz udostępniania linku i dźwięk z nagrań działają dobrze w Safari. Android i starszy iPhone.

## Znane ograniczenia
- Phaser tworzy ok. 70 KB śmieci na klatkę (pomiar w Chrome), głównie własne macierze i kolory.
- Poziom niski: tło stref stoi (gwiazdy migoczą) i widać jedną warstwę przed nim.
- Wynik w linku nie jest sprawdzony, to zabawa między znajomymi. Duch w linku to własna najlepsza próba, nie gra nadawcy.
- Na iPhonie tryb cichy wycisza grę. Jest o tym podpowiedź w ustawieniach.

## Mapa
- `src/core/`: `config.ts` strojenie, `perks.ts` umiejętności, `tower.ts` generator, `elements.ts`, `movement.ts`, `combo.ts`, `simulation.ts`
- `src/meta/`: `save.ts`, `backup.ts`, `missions.ts`, `achievements.ts`, `shop.ts` ceny i wymogi, `progress.ts` rozliczenie gry, `plans.ts` rodzaje gier, `day.ts`, `link.ts`, `tips.ts`, `stats.ts`
- `src/view/`: `app.ts`, `extras.ts` (misje, sklep, wyzwania), `…Panel.ts` okna menu, `runKeeper.ts`, `frameLog.ts`, `quality.ts`
- `src/view/scenes/`: GameScene, Scenery, Track, Hints, Numbers, StartScene, ZoneShow, ZoneGate. `src/view/hero/`: Hero, Ghost, Trail
- `src/view/art/`: `skins.ts` skórki i ślady jako dane, `heroPicture.ts` podgląd i duch, reszta to obiekty stref i platformy
- `src/view/scenery/`, `sky/`, `audio/`: strefy jako dane, shadery nieba, muzyka (`score.ts`), nagrane efekty (`clips.ts`). `tests/bot.ts`: bot

## Zrzuty ekranu bez telefonu
Playwright poza projektem, flagi `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist`, user agent iPhone'a. Podmień `performance.now` i `requestAnimationFrame` na ręczny zegar 1/60 s, WebGL twórz z `preserveDrawingBuffer`, a `drawElements` i `drawArrays` przepuszczaj tylko w klatce do zrzutu (potem `readPixels`). W locie dopisz `window.app=` do `src/main.ts`, wejścia bota (`play` z `tests/bot.ts`) podawaj przez `app.input.sample` według `sim.tick`. Niebo rysuje się do osobnej tekstury, więc `drawElements` przepuszczaj też wtedy, gdy ustawiony jest framebuffer. Całą wspinaczkę daje nagranie `play(463, dobry bot)`: 1480 pięter.
