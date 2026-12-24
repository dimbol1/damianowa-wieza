# Stan prac

**Etapy 0, 1, 2 i 3** zatwierdzone przez Damiana (v0.3.2, 24.12.2026). Następny: **Etap 4: Wielka wspinaczka**, zaczyna się w nowej rozmowie z plikiem `PROMPT_Etap_4.md`.

Gra: https://dimbol1.github.io/damianowa-wieza/ (publikuje się sama po `push` na `main`). Rekordy Damiana: 654 piętra, combo 632.

## Działa
- Rozgrywka (core, `RULES_VERSION` 7) bez zmian od v0.2.5: generator, trudność, kamera, combo z 8 progami, punkty, powtórki, rekordy, eksport i import.
- Reżyser scenerii: Ulica (0-49) i Dachy (50+), najwyżej 4 warstwy, zmiana co 9-16 pięter, przejście 4 s, rozbłysk miasta na 91. piętrze.
- Od v0.3.2: tor gry ma własny wygląd w każdej z 8 stref (platformy, filary, szkło), a przebicie bramy zapala go od dołu (`scenes/Track.ts`).
- Od v0.3.1: jaśniejsze tło, pociąg, karp-hologram, sterowiec i fajerwerki.
- Bohater ze szkieletem, szalik i ślad, papieros na starcie, nowy szyld (także nad ulicą w grze).
- Muzyka w 5 warstwach na strefę, nowe efekty dźwiękowe.
- Ustawienia: muzyka, efekty, wstrząsy, błyski, ograniczony ruch, jakość. Trzy poziomy jakości, wybór automatyczny lub ręczny.
- Z poprzednich etapów: PL/EN, sterowanie A/B, leworęczni, klawiatura, pauza i 3-2-1, blokada poziomu, powrót do przerwanej gry, odzyskiwanie WebGL.

## Pomiary v0.3.x (Chrome z user agentem iPhone'a, nie telefon)
- Draw calls: najwyżej 21 (v0.2.5: 37, limit 50). Tekstury w grze: 75 MB (limit 100). Build: 1,8 MB (limit 5).
- Cząsteczki, pojemność pul: niski poziom ok. 82, średni ok. 117, wysoki ok. 234. Limit 100 dotyczy słabych telefonów.
- Praca JS na klatkę: ok. 0,4 ms (v0.2.5: 0,24 ms), bez rysowania. Pętle muzyki: 21 MB pamięci.
- Błyski zmierzone na prawdziwych klatkach (bramy 50 i 120, próg 200, rozbłysk miasta): najwyżej 1,5 na sekundę.
- Krawędź platformy ma stałą jasność 0,87. Jaśniejsze bywają tylko: postać z jej śladem i iskrami oraz litery bramy w chwili przebicia.
- 102 testy przechodzą, w tym powtórki i 1000 wież.

- iPhone 16 Pro, jakość wysoka: v0.3.0 15,2 spóźnionych klatek na 1000. v0.3.2: wysoka 30,6 (443 piętra), średnia 36,3 (608), niska 35,5 (188). Wszędzie 60 FPS, praca 2 ms, `own 0`, najgorsza 29-30 ms, `replay ok`. **Niższa rozdzielczość nie pomaga**, więc przyczyną nie jest liczba pikseli.

## Niesprawdzone
Przyczyna spóźnionych klatek na iPhonie. Damian nie ocenił jeszcze dźwięku. Android i starszy iPhone bez testu.

## Znane ograniczenia
- Tekstury obu stref powstają przed grą (ok. 0,4 s na komputerze). Przy 8 strefach trzeba je przygotowywać w tle i zwalniać minione (Etap 4).
- Poziom niski nie pokazuje sklepów na ulicy ani deszczu.
- Na iPhonie tryb cichy wycisza grę. Jest o tym podpowiedź w ustawieniach.

## Po każdym etapie
Wysłać Damianowi plik `PROMPT_Etap_N.md` dla następnego etapu (nowa część A + aktualna część B) i krótki prompt do nowego okna.

## Następny krok
Etap 4. Ruchome platformy od **120. piętra** (ustalone z Damianem). Najpierw spóźnione klatki, bo wzrosły dwukrotnie między v0.3.0 a v0.3.2.
- Zmiana zasad lub kształtu stanu: zwiększyć `RULES_VERSION` i sumę wzorcową w `tests/core.test.ts`.

## Mapa
- `src/core/`: `config.ts` strojenie, `tower.ts` generator i strefy, `movement.ts`, `combo.ts`, `simulation.ts`
- `src/view/scenery/`: `zones.ts` strefy jako dane, `director.ts` reżyser, `flash.ts` limit błysków
- `src/view/art/`: grafika rysowana kodem, `atlas.ts` łączenie w jedną teksturę, `sceneryArt.ts` spis obrazów stref
- Tor gry: `art/platformArt.ts`, `art/trackArt.ts` (filary, szkło), `art/trackColours.ts` (kolory 8 stref), `scenes/Track.ts`
- `src/view/hero/`: `poses.ts`, `Hero.ts`, `Spin.ts` obroty, `Trail.ts` ślad i szalik, `Cigarette.ts`
- `src/view/audio/`: `score.ts` nuty, `loops.ts` pętle, `music.ts` miks, `synth.ts` efekty
- `src/view/scenes/`: GameScene, Scenery, ZoneGate, Announcer, ComboFx, Overdrive, PlatformLights, StartScene
- `src/view/`: `app.ts`, `quality.ts`, `settingsPanel.ts`, `hud.ts`, `panels.ts`. `tests/bot.ts`: bot do strojenia trudności

## Zrzuty ekranu bez telefonu
Playwright poza projektem, flagi `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist`, user agent iPhone'a. Podmień `performance.now` i `requestAnimationFrame` na ręczny zegar 1/60 s, WebGL twórz z `preserveDrawingBuffer`, a `drawElements` i `drawArrays` przepuszczaj tylko w klatce do zrzutu (potem `readPixels`). W locie dopisz `window.app=` do `src/main.ts`, wejścia bota (`play` z `tests/bot.ts`) podawaj przez `app.input.sample` według `sim.tick`.
