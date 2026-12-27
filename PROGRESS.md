# Stan prac

**Hopvolt** (do v0.6.6 „Damianowa Wieża”). **Etapy 0-6** zatwierdzone (v0.6.6, 26.12.2026). **Etap 7 (v0.7.1)** zatwierdzony 26.12.2026. **Etap 8A (v0.8.0, zasady 13)** sprawdzony przez Damiana 27.12.2026. **Etap 8B (v0.8.1 i v0.8.2, zasady 13)** opublikowany 27.12.2026, strefy i płynność zaakceptowane przez Damiana 27.12.2026. **Następny: Etap 8C** w nowej rozmowie z plikiem `PROMPT_Etap_8C.md`, potem 8D, plan w `PLAN.md`.

Gra: https://dimbol1.github.io/damianowa-wieza/ (publikuje się sama po `push` na `main`). Rekordy Damiana: 654 piętra, combo 632, z umiejętnościami 1684 piętra, combo 1443, wynik 2 096 679.

## Nowe w v0.8.2 (zasady bez zmian, 13)
- **Damian o v0.8.1:** przy 60 płynniej, ale widać „spowolnienia”, przy 120 telefon może trochę chłodniejszy. Bateria przy 120 i wysokiej jakości: 77% → 73% w 10 minut, czyli jak wcześniej.
- **Panel z v0.8.1, 60 klatek:** 62-63 klatki/s, 31-33 spóźnione na 1000, ekran odczytany jako 144 Hz zamiast 120. Odświeżenia: <7 ms 7361, 8 ms 14 439, 12 ms 2981, 17 ms 863, 25 ms 174. Czasy z Safari są więc nierówne o ok. 2 ms, a ok. 3-4% odświeżeń przepada.
- **Poprawka (`pace.ts`):** jedno wywołanie to jedno odświeżenie, czas liczy się tylko przy długiej przerwie. Gra przesuwa się o pełne odświeżenia (`Pace.span`), a nie o czas podany przez przeglądarkę. Symulacja z takimi czasami: złe przesunięcie w 25% → 3% klatek przy 60 i 39% → 2% przy 120, za wczesne klatki 17% → 1%. Zgubionych odświeżeń (ok. 4% klatek przy 60) gra nie naprawi.
- **Potwierdzone na iPhonie (Safari, 27.12.2026), Damian: „gra się lepiej”.** Ekran odczytany jako 120 Hz. Oszczędzanie baterii (60): 4971 z 5128 klatek po 2 odświeżenia, 0 za wcześnie, 157 spóźnionych (3%). Pełne 120: 11 542 z 11 753 po 1, reszta po 2, najdłuższa klatka 20 ms.
- Safari i gra z ikony mają u Damiana osobne zapisy: w Safari rekord 1180 pięter, w ikonie 1684. Aktualny jest ten z ikony.
- Panel: linijka `refreshes`, ile odświeżeń trwała każda klatka. Przy 60 na ekranie 120 Hz prawie wszystko ma być w `2`.

## Nowe w v0.8.1 (zasady bez zmian, 13)
- **Glitch** według projektu A „Pocięte wspomnienia” (wybór Damiana): platformy ośmiu niższych stref pocięte na 6 pasów, które się rozsuwają (`art/deepPlatforms.ts`, `slipOf`). Krawędź do lądowania stoi. Niebo to siatka wpadająca w dziurę, obiekty z niższych stref wracają pocięte (`art/glitchArt.ts`). Duży moment: siatka się zapada, a pasy rozjeżdżają.
- **Infinity:** kryształy w złocie, kalejdoskop na niebie, znak nieskończoności (`art/infinityArt.ts`). Obie strefy mają własne filary, bramy (`gateStyle`) i utwory (`phrases`, `chop`, `roll` w `score.ts`).
- **Eclipse** ciemnieje do samego dołu ekranu.
- **Równe 60 (`pace.ts`):** gra rozpoznaje odświeżanie ekranu i liczy odświeżenia zamiast czasu, przy 120 Hz rysuje dokładnie co drugie. 80 i 90 Hz rysuje w całości. Panel pokazuje rozkład wszystkich odświeżeń (`screen`) i rozpoznaną częstotliwość. Domyślnie zostaje 120. Na telefonie nie wystarczyło, patrz v0.8.2.
- **Taniej (Chrome, jakość wysoka):** tekstury na piętrze 30: 125 → 86 MB, od 320 do 2480: ok. 108 → 74 MB, w Infinity 101 → 64 MB. Od strefy 3 rysuje się 9-14% mniej pikseli warstw przed niebem: szyba między ścianami była niewidoczna, a zajmowała cały ekran.
- **Dwie gry bota, razem 43,7 min** (7651 i 7015 pięter): najwyżej 40 draw calls, 75 MB tekstur, pamięć JS 12,6 → 14,5 MB (zapis ruchów).
- **Test Damiana na v0.8.0, 120 klatek, jakość średnia, 10 min:** 118-119 klatek/s, 0-1 spóźnionych na 1000, telefon ciepły, bateria 90% → 86%. Przy jakości wysokiej było tyle samo (80% → 76%), więc grzeje raczej liczba klatek niż liczba punktów.

## Wcześniej w Etapie 8
- **v0.8.0:** strefy Glitch (1500) i Infinity (2500), trudność od 1500 (`DEEP`). Piętra 0-1499 takie jak w v0.7.1 (`tests/oldTower.ts`). Bot, 300 ziaren: prawie bezbłędny ze Smokiem i wszystkim gra 18,4-23,3 min, przeciętny dochodzi do 1500 w 47 grach, a z Sową w 230. Dlatego cofanie upadku u Sowy znika w 8C.
- **v0.7.2:** dźwięk w trybie cichym (`audio/audioSession.ts`), osobny przełącznik 120 klatek, gra z ikony na cały ekran. **Decyzja Damiana: 60 klatek nie będzie ustawieniem domyślnym dla graczy.** Oszczędzanie baterii: 63% → 61% w 10 minut, telefon chłodniejszy.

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
- `src/view/art/`: `skins.ts` ubrania i ślady, `shows.ts` widowiska skórek jako dane, `heroes/` postacie, `heroPicture.ts` podgląd i duch, `logoArt.ts` logo i wyładowania, `startArt.ts` ekran startowy i jego wymiary, `deepPlatforms.ts` platformy od 1500, reszta to obiekty stref i platformy
- `src/view/scenery/`, `sky/`, `audio/`: strefy jako dane, shadery nieba, muzyka (`score.ts`), nagrane efekty (`clips.ts`). `tests/bot.ts`: bot
- `offline/`: `sw.js` i wtyczka, która wpisuje listę plików. `tools/icon.html`: ikona

## Zrzuty ekranu bez telefonu
Playwright poza projektem, flagi `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist`, user agent iPhone'a. Podmień `performance.now` i `requestAnimationFrame` na ręczny zegar 1/60 s, WebGL twórz z `preserveDrawingBuffer`, a `drawElements` i `drawArrays` przepuszczaj tylko w klatce do zrzutu (potem `readPixels`). Atrapę rysowania wyłącz na ok. 50 klatek przed zrzutem, bo na niskiej jakości niebo rysuje się co 45. W locie dopisz `window.app=` do `src/main.ts`, wejścia bota (`play` z `tests/bot.ts`) podawaj przez `app.input.sample` według `sim.tick`. Niebo rysuje się do osobnej tekstury, więc `drawElements` przepuszczaj też wtedy, gdy ustawiony jest framebuffer. Zamiast wspinać się od zera, wstaw stan bota do `app.runs.sim` i wywołaj `session.again()`. Wcięcia gry z ikony ustawia CDP `Emulation.setSafeAreaInsetsOverride` (62 u góry, 34 na dole).
