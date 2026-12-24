# Stan prac

**Etapy 0-3** zatwierdzone. **Etap 4: Wielka wspinaczka** gotowy, z poprawkami w v0.4.1 (24.12.2026). Czeka na ocenę Damiana na iPhonie. Etap 5 dopiero po jego zgodzie, w nowej rozmowie z plikiem `PROMPT_Etap_5.md`.

Gra: https://dimbol1.github.io/damianowa-wieza/ (publikuje się sama po `push` na `main`). Rekordy Damiana: 654 piętra, combo 632.

## Nowe w v0.4.1
- **Widok bez zasłony:** od 120. piętra szkło toru jest prawie przezroczyste i bez wzoru, filary prześwitują, a przyciemnienie jest tylko tuż za platformą i numerem piętra. Rurki i światło pod platformą biorą kolor z nieba. Ekran końcowy też pokazuje strefę.
- **Ostre niebo:** 66 / 40 / 50% rozdzielczości (wysoka / średnia / niska, było 42 / 36 / 34%). Gwiazdy to osobne ostre obrazki (76 / 52 / 34), migoczą na każdym poziomie.
- **Rytm klatek:** para 25 + 8 ms daje dwa razy 16,7 ms. Przełącznik „Test: rytm klatek” w trybie deweloperskim, domyślnie równy.
- **Panel:** ustawienia z chwili gry, pary klatek, dwa wiersze w trakcie gry. Nie zasłania przycisków ani wyniku. Liczniki na stronie i `hud.ts` usunięte.
- **Kometa:** miękki warkocz, w menu leci nad przyciskami.

## Działa
- **8 stref** (`RULES_VERSION` 8). Od 120. piętra tło liczy shader w niskiej rozdzielczości, a przed nim są najwyżej 3 malowane warstwy. Zmiana najwyżej co 15 pięter, każda strefa ma kulminację. Od 900. piętra kolory i kształty zmieniają się co 25 pięter, układ co 100.
- **Elementy wieży** od 120. piętra: ruchome, kruszące się (od 160), sprężyny (200), lód (300), serie ruchomych (450), mieszanka (650). Do 119. piętra gra działa identycznie jak w v0.3.2.
- **Ładowanie w tle:** następna strefa powstaje paskami co 4 klatki, minione są zwalniane. Tak samo muzyka (8 utworów, w pamięci najwyżej 3).
- **Galeria stref** w menu. Tło menu to najwyższa odkryta strefa.
- Liczniki i pasek combo rysuje gra, a nie strona.
- Z poprzednich etapów: bohater, szyld, tor gry, bramy, 8 progów combo, ustawienia, 3 poziomy jakości, PL/EN, sterowanie A/B, powtórki, rekordy, eksport i import, powrót do przerwanej gry.

## Pomiary v0.4.1 (Chrome z user agentem iPhone'a, nie telefon)
- Wspinaczka bota przez wszystkie strefy (60 122 klatki): draw calls najwyżej 24 (limit 50), tekstury 87 MB na wysokiej i 25 MB na niskiej (limit 100), najwyżej 4 warstwy, powtórka zgodna. Praca JS: mediana 0,5 ms, 95% poniżej 0,9 ms (v0.4.0: 0,4 i 0,8). Build 1,9 MB. 132 testy.
- Sama sceneria bez toru: prawie wszędzie najwyżej 0,5% punktów powyżej jasności 200 (krawędź ma 239). Wyjątek to Zorza ok. 440. piętra: 2,3% (v0.4.0: 1,6%).

## Pomiary z iPhone'a 16 Pro (v0.4.0, sterowanie A)
| Jakość, liczniki | Klatki | Powyżej 25 ms na 1000 | Późne na 1000 | Po lądowaniu / dotyku | Najgorsza |
|---|---|---|---|---|---|
| niska, w grze | 4018 | 33,1 | 39 | 42 / 50 | 39 ms, own 1 |
| niska, na stronie | 2749 | 49,8 | 55 | 36 / 68 | 34 ms, own 1 |
| wysoka, w grze | 8897 | 33,8 | 40 | **102** / 54 | 52 ms, own 46, piętro 0 |
| wysoka, na stronie | 3567 | 40,9 | 51 | 71 / 64 | 29 ms, own 2 |

v0.4.1, wysoka jakość (auto):

| Rytm, piętro | Klatki | Późne na 1000 | Po lądowaniu / dotyku | Pary 25+8 | 33 ms | Najgorsza |
|---|---|---|---|---|---|---|
| równy, 281 | 3983 | 34 | 94 / 40 | 134 z 134 | 1 | 30 ms |
| równy, 494 (test) | 1204 | 63 | 78 / 78 | 68 z 73 | 3 | 34 ms |
| surowy, 288 | 3874 | 38 | 53 / 49 | 138 z 141 | 5 | 36 ms |
| surowy, 1262 (test) | 4492 | 30 | 41 / 37 | 125 z 128 | 6 | 35 ms |
- **Hipoteza potwierdzona:** po 465 z 476 klatek 25 ms od razu przychodzi 8 ms, odwrotnie nigdy. Naprawdę zgubionych jest 15 na 13 553, żadna powyżej 36 ms.
- Ostrzejsze niebo nie pogorszyło płynności: razem 36 późnych na 1000 (v0.4.0 na wysokiej: 43). Jakość obrazu też nie zmienia liczby spóźnień.
- Po lądowaniu klatki spóźniają się częściej niż średnio we wszystkich 6 grach na wysokiej jakości, na niskiej nie. Do sprawdzenia: `Track.land`, `PlatformLights`.

## Niesprawdzone (tylko iPhone)
- Który rytm klatek wygląda płynniej: ocena Damiana. Pomiar tego nie pokaże, bo wyrównywanie zmienia ruch, a nie czasy klatek. Potem usunąć przełącznik.
- Czytelność krawędzi na jasnym tle (ok. 440. piętra). Dźwięk. Android i starszy iPhone.
- W rogach u góry cień kończy się w połowie filaru twardą krawędzią (`GameScene`, `dark('fog', …)`).

## Znane ograniczenia
- Phaser tworzy ok. 70 KB śmieci na klatkę (pomiar w Chrome), głównie własne macierze i kolory.
- Poziom niski: tło stref stoi (gwiazdy migoczą) i widać jedną warstwę przed nim.
- Na iPhonie tryb cichy wycisza grę. Jest o tym podpowiedź w ustawieniach.

## Mapa
- `src/core/`: `config.ts` strojenie, `tower.ts` generator, `elements.ts` elementy wieży i układy 900+, `movement.ts`, `combo.ts`, `simulation.ts`
- `src/view/scenery/`: `zones.ts` i `highZones.ts` strefy jako dane, `director.ts`, `store.ts` obrazy porcjami, `stock.ts` co strefa potrzebuje, `flash.ts`
- `src/view/sky/`: `shaders.ts` sześć nieb, `SkyPainter.ts`, `noise.ts`, `stars.ts` gdzie widać gwiazdy
- `src/view/art/`: `cloudArt` … `beyondArt` obiekty stref, `elementArt.ts` znaki platform, `platformArt.ts`, `sceneryArt.ts` spis obrazów
- `src/view/scenes/`: GameScene, Scenery, Track, Stars, Numbers, ZoneShow (menu i galeria), StartScene, ZoneGate
- `src/view/audio/`: `score.ts` 8 utworów jako dane, `loops.ts`, `music.ts`, `synth.ts`
- `src/view/`: `app.ts`, `quality.ts`, `frameTime.ts` wyrównywanie klatek, `frameLog.ts`, `galleryPanel.ts`. `tests/bot.ts`: bot do strojenia trudności

## Zrzuty ekranu bez telefonu
Playwright poza projektem, flagi `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist`, user agent iPhone'a. Podmień `performance.now` i `requestAnimationFrame` na ręczny zegar 1/60 s, WebGL twórz z `preserveDrawingBuffer`, a `drawElements` i `drawArrays` przepuszczaj tylko w klatce do zrzutu (potem `readPixels`). W locie dopisz `window.app=` do `src/main.ts`, wejścia bota (`play` z `tests/bot.ts`) podawaj przez `app.input.sample` według `sim.tick`. Niebo rysuje się do osobnej tekstury, więc `drawElements` przepuszczaj też wtedy, gdy ustawiony jest framebuffer. Całą wspinaczkę daje nagranie `play(463, dobry bot)`: 1480 pięter.
