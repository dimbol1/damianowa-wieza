# Stan prac

**Etap 0: Fundament** gotowy do sprawdzenia na telefonie. Etap 1 nierozpoczęty, czeka na akceptację.

## Działa
Szyld startowy, PL/EN, test dotyku, pauza i 3-2-1, blokada poziomu, odzyskiwanie WebGL, panel diagnostyczny, core 60 Hz z ziarnem i sumą kontrolną, zapis z wersją.

## Sprawdzone na iPhonie 16 Pro (Damian)
Szyld, notch, dwa kciuki, dźwięk, 56-60 FPS. Zgłoszone: powrót do aplikacji zaczynał grę od nowa. Poprawione w 0.0.2, do potwierdzenia.

## Niesprawdzone na prawdziwym telefonie
Pełny ekran po instalacji. Brak starszego iPhone'a i Androida do testów.

## Tymczasowe
- `TouchTestScene` i `jumpPresses` w core: zastąpić w Etapie 1.
- Rozdzielczość do 2× (`MAX_DPR`): zastąpią ją poziomy jakości.
- Eksport/import zapisu i ranking lokalny: Etap 2.

## Następny krok
Etap 1: bieg, skok, ściany, platformy, kamera, dwa schematy sterowania.

## Mapa
- `src/core/config.ts` strojenie, `simulation.ts` stan i krok, `fixedStep.ts` zegar
- `src/view/app.ts` ekran, pauza, menu; `layout.ts` skalowanie; `screenInput.ts` dotyk
- `src/view/scenes/` sceny, `src/view/art/` grafika rysowana kodem
- `src/locales/` teksty, `src/meta/save.ts` zapis
- `.github/workflows/deploy.yml` publikacja
