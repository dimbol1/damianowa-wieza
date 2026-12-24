# Stan prac

**Etap 0: Fundament** ukończony i sprawdzony na iPhonie 16 Pro (v0.0.2). **Etap 1: Prototyp ruchu** jest następny.

Gra: https://dimbol1.github.io/damianowa-wieza/ (publikuje się sama po `push` na `main`)

## Działa
Szyld startowy, PL/EN, test dotyku, pauza i 3-2-1, blokada poziomu, powrót do przerwanej gry, odzyskiwanie WebGL, panel diagnostyczny, core 60 Hz z ziarnem i sumą kontrolną, zapis z wersją.

## Pomiary
- iPhone 16 Pro: 56-60 FPS na ekranach Etapu 0 (odczyt Damiana).
- Ekran startowy: 7 draw calls, cała gra ok. 1,8 MB.

## Niesprawdzone
Starszy iPhone, jakikolwiek Android.

## Tymczasowe
- `TouchTestScene` i `jumpPresses` w core: zastąpić w Etapie 1. Pole `jumpPresses` jest też w `core/checksum.ts`, `meta/suspended.ts` i testach.
- Rozdzielczość do 2× (`MAX_DPR`): zastąpią ją poziomy jakości.
- Dźwięki generowane kodem, ikona: patrz `ASSETS.md`.
- Eksport/import zapisu i ranking lokalny: Etap 2.

## Następny krok
Etap 1: bieg, skok, ściany, platformy, kamera, dwa schematy sterowania, proste neonowe kształty.
Uwagi:
- 5 pięter wymaga prędkości 11,9 z 12 j./s, więc potrzebny jest większy zapas (strojenie).
- Najwyższy skok to ok. 48% wysokości obszaru gry, więc kamera trzyma postać nisko, ale nad kciukami.
- Po zmianie kształtu stanu zwiększyć `RULES_VERSION`, żeby stare przerwane gry zostały odrzucone.

## Mapa
- `src/core/config.ts` strojenie, `simulation.ts` stan i krok, `fixedStep.ts` zegar
- `src/view/app.ts` ekran, pauza, menu; `layout.ts` skalowanie; `screenInput.ts` dotyk; `session.ts` fazy gry
- `src/view/scenes/` sceny, `src/view/art/` grafika rysowana kodem
- `src/locales/` teksty, `src/meta/` zapis i przerwana gra
- `.github/workflows/deploy.yml` publikacja
- `ASSETS.md` zasoby i licencje, `DECISIONS.md` decyzje

## Zrzuty ekranu bez telefonu
puppeteer-core (poza projektem) + Chrome z flagami `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist`. FPS z takiego środowiska nic nie mówi o telefonie.
