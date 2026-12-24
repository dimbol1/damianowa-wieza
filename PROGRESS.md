# Stan prac

**Etapy 0, 1 i 2** zatwierdzone przez Damiana (v0.2.5). Rekordy Damiana: 400 pięter, combo 378. Następny: **Etap 3: Wzorzec wizualny**, zaczyna się w nowej rozmowie z plikiem `PROMPT_Etap_3.md`.

Gra: https://dimbol1.github.io/damianowa-wieza/ (publikuje się sama po `push` na `main`)

## Działa
- Core: ruch, generator z falami trudności i stref, kamera ruszająca sama od 5. piętra, combo z progami, punkty, start od dowolnego piętra.
- Widok: wynik, piętro, pasek combo, pauza, nazwy progów z dźwiękiem i iskrami, ekran końcowy, natychmiastowe „Jeszcze raz” z nową wieżą.
- Od v0.2.1: dłuższe combo podnosi skok, od combo 10 można wybić się od świecącej ściany, fikołki i przewroty (`scenes/Spin.ts`), fala i iskry, wartość combo pod paskiem.
- Od v0.2.2: napisy COMBO … INSANE COMBO! za platformami (`scenes/Announcer.ts`), szybsza kamera, równy zegar klatek (`frameTime.ts`).
- Od v0.2.3: progi 150 i 200, skok do 10 pięter, świecąca ścieżka (`PlatformLights.ts`), smugi światła i aura (`Overdrive.ts`).
- Od v0.2.4: szybszy rozpęd na platformach przy combo, bez zwolnienia czasu.
- Od v0.2.5: przebicie bramy strefy i ogromny pionowy neon z jej nazwą (`scenes/ZoneGate.ts`, `art/zoneArt.ts`).
- Trzy osobne rekordy, 10 najlepszych wspinaczek z powtórkami, eksport i import zapisu do pliku (menu → Rekordy).
- Każda rozgrywka jest po zakończeniu odtwarzana i porównywana. Wynik widać w diagnostyce: `replay ok` albo `ERROR`.
- Tryb deweloperski: 5× numer wersji, potem „Start od piętra…”. Bez zapisu wyników.
- Z Etapów 0-1: szyld, PL/EN, sterowanie A/B, leworęczni, klawiatura, pauza i 3-2-1, blokada poziomu, powrót do przerwanej gry, odzyskiwanie WebGL.

## Pomiary
- 1000 wież po 1000 pięter: każde następne piętro osiągalne (prawdziwa fizyka, start z miejsca z lewej, środka i prawej).
- Boty (60 gier, do 400 s, mediana piętra, v0.2.4 / te same gry na zasadach v0.2.3): początkujący {8,14,2} 115 / 134, przeciętny {5,9,3} 193 / 193, dobry {1,2,5} 532 / 491. W nawiasach jitter, lag, reach z `tests/bot.ts`. To symulacja, nie ludzie.
- Powtórka w Chrome i w Node: identyczny wynik. Rozgrywka ok. 10 draw calls, build 1,8 MB.
- iPhone 16 Pro, v0.2.1: 60 FPS na ekranie rekordów (praca 1 ms, 9 draw calls), `replay ok`. W grze ok. 60 FPS, ale z widocznymi mikroprzycięciami przy dużym combo. v0.2.3: 61 spóźnionych klatek i najgorsza 94 ms w grze na 253 piętra, przy pracy 2 ms (95%). W trakcie gry nic się nie kompiluje ani nie wczytuje na GPU (sprawdzone w Chrome). v0.2.4 (281 pięter, combo 143): 58 spóźnionych, w tym 0 z winy naszego kodu (`own`), najgorsza 36 ms na starcie. Damian: wygląda stabilnie.

## Niesprawdzone
Premia do skoku i wybicie od ściany w rękach człowieka, płynność przy dużym combo po poprawce, arkusz udostępniania i import na iPhonie, starszy iPhone, jakikolwiek Android.

## Tymczasowe
- `scenes/Hero.ts` i `drawHero`: finalna postać w Etapie 3. Tło wieży: strefy w Etapie 3.
- Rozdzielczość do 2× (`MAX_DPR`): zastąpią ją poziomy jakości.
- Dźwięki generowane kodem, ikona: patrz `ASSETS.md`.

## Po każdym etapie
Wysłać Damianowi plik `PROMPT_Etap_N.md` dla następnego etapu (nowa część A + aktualna część B) i krótki prompt do nowego okna.

## Następny krok
Etap 3: postać, logo, reżyser scenerii, Ulica i Dachy z przejściem, dźwięk.
- Zmiana zasad lub kształtu stanu: zwiększyć `RULES_VERSION` i sumę wzorcową w `tests/core.test.ts`. Stare powtórki znikają wtedy z listy, rekordy zostają.
- Pomysł Damiana na Etap 4: przesuwające się platformy na wyższych piętrach. Ustalić z nim piętro początkowe (specyfikacja: od Dachów, 50+).

## Mapa
- `src/core/`: `config.ts` strojenie, `tower.ts` generator i strefy, `movement.ts` ruch i kamera, `combo.ts` combo i punkty, `simulation.ts` stan i krok
- `src/services/`: `replay.ts`, `leaderboard.ts`, `match.ts`. `src/meta/`: `save.ts`, `backup.ts`, `suspended.ts`
- `src/view/app.ts` ekran i menu, `runKeeper.ts` bieżąca rozgrywka i jej zakończenie, `hud.ts`, `panels.ts` (koniec, rekordy), `session.ts` fazy
- `src/view/scenes/`: GameScene, Hero, ComboFx, ControlsOverlay, StartScene. `src/view/art/` grafika rysowana kodem
- `tests/bot.ts`: bot grający według prawdziwych zasad, do strojenia trudności

## Zrzuty ekranu bez telefonu
Playwright (poza projektem) + Chrome z flagami `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist`. Podmień `performance.now` i `requestAnimationFrame` na ręczny zegar po 1/60 s, a co 5 klatek wywołaj `readPixels`, inaczej zrzut się zawiesza. Najprościej dopisać w locie `window.app=` do `src/main.ts` (przechwycenie żądania do `vite dev`) i podmienić `app.input.sample` na zapis bota według `sim.tick`. Poza klatkami do zrzutu wyłączyć `drawElements` i `drawArrays`. Draw calls liczyć z user agentem iPhone'a: Phaser używa tam 1 tekstury na raz. FPS z takiego środowiska nic nie mówi o telefonie.
