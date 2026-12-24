# Stan prac

**Etapy 0-3** zatwierdzone. **Etap 4: Wielka wspinaczka** gotowy w v0.4.0 (24.12.2026), czeka na ocenę Damiana na iPhonie. Etap 5 dopiero po jego zgodzie, w nowej rozmowie z plikiem `PROMPT_Etap_5.md`.

Gra: https://dimbol1.github.io/damianowa-wieza/ (publikuje się sama po `push` na `main`). Rekordy Damiana: 654 piętra, combo 632.

## Działa
- **8 stref** (`RULES_VERSION` 8). Od 120. piętra tło liczy shader w niskiej rozdzielczości, a przed nim są najwyżej 3 malowane warstwy. Zmiana najwyżej co 15 pięter, każda strefa ma kulminację. Od 900. piętra kolory i kształty zmieniają się co 25 pięter, układ co 100.
- **Elementy wieży** od 120. piętra: ruchome, kruszące się (od 160), sprężyny (200), lód (300), serie ruchomych (450), mieszanka (650). Do 119. piętra gra działa identycznie jak w v0.3.2.
- **Ładowanie w tle:** następna strefa powstaje paskami co 4 klatki, minione są zwalniane. Tak samo muzyka (8 utworów, w pamięci najwyżej 3).
- **Galeria stref** w menu. Tło menu to najwyższa odkryta strefa.
- Liczniki i pasek combo rysuje gra, a nie strona.
- Z poprzednich etapów: bohater, szyld, tor gry, bramy, 8 progów combo, ustawienia, 3 poziomy jakości, PL/EN, sterowanie A/B, powtórki, rekordy, eksport i import, powrót do przerwanej gry.

## Pomiary v0.4.0 (Chrome z user agentem iPhone'a, nie telefon)
- Cała wspinaczka bota 0-1480: draw calls najwyżej 21 (limit 50), tekstury najwyżej 78 MB (limit 100), najwyżej 4 warstwy, żadna strefa nie spóźniła się z ładowaniem. Praca JS: mediana 0,3 ms, najgorsza klatka 8,6 ms (porcja ładowania).
- Przeliczenia stylów strony: 240 na 300 klatek z licznikami na stronie, 13 z licznikami w grze.
- Błyski całego obrazu przy bramach, piorunach i kulminacjach: najwyżej 1 na sekundę. Build 1,9 MB. Muzyka do 22 MB. Pule cząsteczek bez zmian, doszło 5 meteorów.
- Boty, mediana piętra przed i po (40 wież): słaby 195 i 183, średni 288 i 359, dobry 520 i 612.
- 121 testów, w tym 1000 wież z nowymi elementami.

## Niesprawdzone (tylko iPhone)
- Czy przeniesienie liczników zmniejszyło spóźnione klatki. W panelu jest rozkład czasów i „late/1000 after …”: po czym klatki się spóźniają. Przełącznik „Test: liczniki…” przywraca stary sposób. Po ustaleniu przyczyny usunąć przełącznik i rysowanie w `hud.ts`.
- Czas kompilacji shaderów i płynność nowych stref. Dźwięk. Android i starszy iPhone.

## Znane ograniczenia
- Phaser tworzy ok. 70 KB śmieci na klatkę (pomiar w Chrome), głównie własne macierze i kolory.
- Poziom niski: tło stref stoi i widać jedną warstwę przed nim.
- Na iPhonie tryb cichy wycisza grę. Jest o tym podpowiedź w ustawieniach.

## Mapa
- `src/core/`: `config.ts` strojenie, `tower.ts` generator, `elements.ts` elementy wieży i układy 900+, `movement.ts`, `combo.ts`, `simulation.ts`
- `src/view/scenery/`: `zones.ts` i `highZones.ts` strefy jako dane, `director.ts`, `store.ts` obrazy porcjami, `stock.ts` co strefa potrzebuje, `flash.ts`
- `src/view/sky/`: `shaders.ts` sześć nieb, `SkyPainter.ts`, `noise.ts`
- `src/view/art/`: `cloudArt` … `beyondArt` obiekty stref, `elementArt.ts` znaki platform, `platformArt.ts`, `sceneryArt.ts` spis obrazów
- `src/view/scenes/`: GameScene, Scenery, Track, Numbers, ZoneShow (menu i galeria), StartScene, ZoneGate
- `src/view/audio/`: `score.ts` 8 utworów jako dane, `loops.ts`, `music.ts`, `synth.ts`
- `src/view/`: `app.ts`, `quality.ts`, `frameLog.ts`, `galleryPanel.ts`. `tests/bot.ts`: bot do strojenia trudności

## Zrzuty ekranu bez telefonu
Playwright poza projektem, flagi `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist`, user agent iPhone'a. Podmień `performance.now` i `requestAnimationFrame` na ręczny zegar 1/60 s, WebGL twórz z `preserveDrawingBuffer`, a `drawElements` i `drawArrays` przepuszczaj tylko w klatce do zrzutu (potem `readPixels`). W locie dopisz `window.app=` do `src/main.ts`, wejścia bota (`play` z `tests/bot.ts`) podawaj przez `app.input.sample` według `sim.tick`. Niebo rysuje się do osobnej tekstury, więc `drawElements` przepuszczaj też wtedy, gdy ustawiony jest framebuffer. Całą wspinaczkę daje nagranie `play(463, dobry bot)`: 1480 pięter.
