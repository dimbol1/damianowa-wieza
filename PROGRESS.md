# Stan prac

**Etapy 0-4** zatwierdzone. **Etap 5: Zawartość** wydany w v0.5.0, poprawki Damiana w **v0.5.1** (25.12.2026), czeka na akceptację. Następny: Etap 6, w nowej rozmowie z plikiem `PROMPT_Etap_6.md`.

Gra: https://dimbol1.github.io/damianowa-wieza/ (publikuje się sama po `push` na `main`). Rekordy Damiana: 654 piętra, combo 632, z umiejętnościami 963 piętra.

## Nowe w v0.5.1
- **Przycięcia, część gry:** przy 60 Hz zegar stał na granicy kroku, więc część klatek nie ruszała gry, a następna nadrabiała dwa kroki. Teraz każda zwykła klatka to dokładnie jeden krok (`core/fixedStep.ts`, test w `core.test.ts`).
- **Przycięcia, część telefonu:** dźwięk lądowania wykluczony (75 i 66 późnych na 1000, w granicach przypadku), ciche lądowania usunięte. Panel liczy teraz `uneven` (powinno być 0) i spóźnienia zależnie od pracy gry (`own ms`).
- **Skórki:** każda kupiona ma neonowy obrys i własne widowisko (ogień, korona i czaszki, echa, odrzut i planety, skrzydła).
- **Ślady i umiejętności:** wyższe ceny i wymogi, ślady mają też wymóg strefy i sumy punktów. Kupione wcześniej liczy się po starej cenie (`save.early`).

## Z v0.5.0
- Misje (3 naraz), 22 osiągnięcia, Iskry, sklep (5 umiejętności po 3 poziomy, 6 skórek, 6 śladów), osobne rekordy z umiejętnościami, wyzwanie dnia (00:00 UTC), duch, link z wyzwaniem, podpowiedzi, zapis w wersji 2 (kopia starego pod `damianowa-wieza-v1`).

## Pomiary v0.5.1 (Chrome z user agentem iPhone'a, nie telefon)
- Wspinaczka bota do 738. piętra (9000 klatek): draw calls najwyżej 23 bez skórki i 25 ze skórką (limit 50), tekstury 68,5 MB na wysokiej i 20 MB na niskiej, praca JS ze Złotą kometą: mediana 0,6 ms (bez skórki 0,5), 95% poniżej 1,1 ms.
- Gra bez umiejętności jest bit w bit taka jak wcześniej (`tests/golden.ts` bez zmian, zasady 8).

## Niesprawdzone (tylko iPhone)
- **Czy przycięcia zniknęły.** Safari domyślnie rysuje strony w 60 Hz na ekranie 120 Hz i 2-5% klatek pokazuje o jedno odświeżenie za późno (25 + 8 ms). Kod strony nie ma na to wpływu. Do porównania: Ustawienia > Aplikacje > Safari > Zaawansowane > Flagi funkcji > „Prefer Page Rendering Updates near 60fps” wyłączone.
- Wiersz `all runs, own ms: <4 … 4-8 … 8+ …`: wyraźnie więcej spóźnień przy `4-8` i `8+` = winna jest praca gry, podobnie wszędzie = winne jest Safari.
- Przewijanie list, arkusz udostępniania linku, siła umiejętności, Android i starszy iPhone.

## Znane ograniczenia
- Phaser tworzy ok. 70 KB śmieci na klatkę (pomiar w Chrome), głównie własne macierze i kolory.
- Poziom niski: tło stref stoi (gwiazdy migoczą) i widać jedną warstwę przed nim.
- Wynik w linku nie jest sprawdzony, to zabawa między znajomymi. Duch w linku to własna najlepsza próba, nie gra nadawcy.
- Na iPhonie tryb cichy wycisza grę. Jest o tym podpowiedź w ustawieniach.

## Mapa
- `src/core/`: `config.ts` strojenie, `perks.ts` umiejętności, `tower.ts` generator, `elements.ts`, `movement.ts`, `combo.ts`, `simulation.ts`
- `src/meta/`: `save.ts`, `backup.ts`, `missions.ts`, `achievements.ts`, `shop.ts` ceny i wymogi, `progress.ts` rozliczenie gry, `plans.ts` rodzaje gier, `day.ts`, `link.ts`, `tips.ts`, `stats.ts`
- `src/view/`: `app.ts`, `extras.ts` (misje, sklep, wyzwania), `…Panel.ts` okna menu, `runKeeper.ts`, `frameLog.ts`, `quality.ts`
- `src/view/scenes/`: GameScene, Scenery, Track, Hints, Numbers, StartScene, ZoneShow, ZoneGate. `src/view/hero/`: Hero, Ghost, Trail, `showModel.ts` (same liczby) i SkinShow
- `src/view/art/`: `skins.ts` ubrania i ślady, `shows.ts` widowiska skórek jako dane, `heroPicture.ts` podgląd i duch, reszta to obiekty stref i platformy
- `src/view/scenery/`, `sky/`, `audio/`: strefy jako dane, shadery nieba, muzyka (`score.ts`), nagrane efekty (`clips.ts`). `tests/bot.ts`: bot

## Zrzuty ekranu bez telefonu
Playwright poza projektem, flagi `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist`, user agent iPhone'a. Podmień `performance.now` i `requestAnimationFrame` na ręczny zegar 1/60 s, WebGL twórz z `preserveDrawingBuffer`, a `drawElements` i `drawArrays` przepuszczaj tylko w klatce do zrzutu (potem `readPixels`). W locie dopisz `window.app=` do `src/main.ts`, wejścia bota (`play` z `tests/bot.ts`) podawaj przez `app.input.sample` według `sim.tick`. Niebo rysuje się do osobnej tekstury, więc `drawElements` przepuszczaj też wtedy, gdy ustawiony jest framebuffer. Całą wspinaczkę daje nagranie `play(463, dobry bot)`: 1480 pięter.
