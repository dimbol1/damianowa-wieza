# Stan prac

**Etap 0** ukończony. **Etap 1: Prototyp ruchu** ukończony (v0.1.1), sterowanie wybrane przez Damiana. **Etap 2: Pętla gry** jest następny, zaczyna się na jego polecenie.

Gra: https://dimbol1.github.io/damianowa-wieza/ (publikuje się sama po `push` na `main`)

## Działa
- Core: pęd, hamowanie, skok zależny od prędkości, ściany 90%, platformy jednostronne, coyote, bufor, kamera i dolna granica, wielu graczy.
- Wieża testowa z ziarna, bez końca. Pełne piętro co 25, numer co 5.
- Sterowanie A (przesuwanie) i B (przyciski), tryb dla leworęcznych, klawiatura. Wybór zapisuje się.
- Postać z prostych kształtów: zgniatanie, rozciąganie, ślad. Upadek = natychmiastowy restart tej samej wieży.
- Z Etapu 0: szyld, PL/EN, pauza i 3-2-1, blokada poziomu, powrót do przerwanej gry, odzyskiwanie WebGL, diagnostyka (F3 lub 5× numer wersji).

## Pomiary
- Rozgrywka: ok. 10 draw calls, build 1,8 MB (przeglądarka testowa). FPS na telefonie w Etapie 1: niezmierzone.
- iPhone 16 Pro, Etap 0: 56-60 FPS.

## Niesprawdzone
FPS rozgrywki na telefonie (Damian nie podał odczytu). Starszy iPhone, jakikolwiek Android.

## Tymczasowe
- `core/tower.ts`: zastąpi go generator trudności (Etap 2).
- `scenes/Hero.ts` i `drawHero`: finalna postać w Etapie 3. Tło wieży: strefy w Etapie 3.
- Rozdzielczość do 2× (`MAX_DPR`): zastąpią ją poziomy jakości.
- Dźwięki generowane kodem, ikona: patrz `ASSETS.md`.
- Eksport/import zapisu i ranking lokalny: Etap 2.

## Po każdym etapie
Wysłać Damianowi plik `PROMPT_Etap_N.md` dla następnego etapu (nowa część A + aktualna część B) i krótki prompt do nowego okna.

## Następny krok
Etap 2: generator, trudność, combo, punkty, koniec gry, rekordy, powtórki.
Uwagi:
- Zmiana zasad lub kształtu stanu: zwiększyć `RULES_VERSION` i sumę wzorcową w `tests/core.test.ts`.
- Kamera ruszająca sama w górę: dopisać do `moveCamera`, bo granica upadku już od niej zależy.

## Mapa
- `src/core/config.ts` strojenie, `movement.ts` ruch i kamera, `tower.ts` piętra, `simulation.ts` stan i krok, `fixedStep.ts` zegar
- `src/view/app.ts` ekran, pauza, menu; `touchControls.ts` schematy A/B; `screenInput.ts` zdarzenia; `padLayout.ts` położenie przycisków; `session.ts` fazy gry
- `src/view/scenes/` GameScene, Hero, ControlsOverlay, StartScene; `src/view/art/` grafika rysowana kodem
- `src/locales/` teksty, `src/meta/` zapis i przerwana gra, `.github/workflows/deploy.yml` publikacja

## Zrzuty ekranu bez telefonu
puppeteer-core (poza projektem) + Chrome z flagami `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist`. Klatki są tam wolne i gra się pauzuje, więc podmień `performance.now` na zegar dodający 1/60 s co klatkę. FPS z takiego środowiska nic nie mówi o telefonie.
