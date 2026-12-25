# Stan prac

**Etapy 0-5** zatwierdzone (v0.5.1, 25.12.2026). **Etap 6 (v0.6.3) zrobiony, czeka na akceptację Damiana. Rytm stref: część A gotowa, część B tylko po jego „rób część B”.** Potem Etap 7, w nowej rozmowie z plikiem `PROMPT_Etap_7.md`.

Gra: https://dimbol1.github.io/damianowa-wieza/ (publikuje się sama po `push` na `main`). Rekordy Damiana: 654 piętra, combo 632, z umiejętnościami 963 piętra.

## Nowe w v0.6.3: rytm stref, część A (zasady 10)
- **Ulica:** równe szerokości i małe kroki, od 25. piętra Espresso. **Dachy:** 3 blisko, potem duży krok, Komin i Wyrwa. **Ponad chmurami:** lewa-prawa, Pióro i Podmuch. **Burza:** 3 wąskie i szeroka, Ładunek i Piorun. Od 300. piętra bez zmian.
- Platformy 0-299 średnio 4,65 → 4,20 j. (-9,5%). Bot, ziarna 1-10, mediana: przeciętny 164,5 → 152, dobry 328,5 → 411,5.
- Draw calls w strefach 2-4: najwyżej 21 (Chrome). Błyski: strażnik przepuszcza teraz 2 na sekundę, nie 3.
- Do oceny na iPhonie: czy wyrwa i znak pioruna są od razu czytelne, czy podmuch nie irytuje, czy ikona dopalenia nie ginie obok pauzy.

## Część B (v0.6.4, nie zaczynać bez zgody)
- **Zorza:** łagodna fala od ściany do ściany. „Blask”: pasek combo stoi 4 s. „Szron”: platforma zamienia się w lód po 0,6 s stania.
- **Orbita:** kolumny i ruchome rzędy w jednym takcie. „Magnes”: 6 s łatwiejszego lądowania na krawędzi. „Meteor”: leci po oznaczonej linii i zatrzymuje wznoszenie.
- **Mgławica:** pary platform i wyrwy. „Gwiezdny pył”: jeden dodatkowy skok w powietrzu. „Czarna dziura”: przyciąga w bok w powietrzu.
- **Poza czasem:** układy co 100 pięter zostają, każda setka bierze dopalenie i zagrożenie z innej wcześniejszej strefy.
- Gdzie: układ w `RHYTHMS` (`rhythm.ts`), miejsca w `ZONE_BOOST` i `ZONE_HAZARD` (`events.ts`), liczby w `BOOST` i `HAZARD` (`config.ts`), ikony w `eventArt.ts`, rysowanie w `EventView.ts`, nazwy w `boosts` i `zoneNews`. Zasady wspólne i strojenie jak w części A, platformy tych stref też ok. 10% węższe. Potrzebne nowe zasady 11 i nagrania, na to trzeba zgody.

## Nowe w v0.6.2
- **Rzadsze platformy:** odstęp 2,25 zamiast 2, zasady 9. Z miejsca 1 piętro, z pełnego rozpędu 5 (od 99% prędkości), sprężyna 3, Sowa 2, najwyższe combo 9.
- Bot, mediana pięter: przeciętny 186 → 164, dobry 457 → 311. Stare powtórki, duchy, linki i lista wspinaczek odpadły, postęp gracza został.
- Do oceny na iPhonie: czy skok o 5 pięter nie jest za trudny i czy po odbiciu od ściany 4 piętra wystarczają.

## Nowe w v0.6.0
- **4 postacie** malowane, nie neonowe, każda z 3 własnymi umiejętnościami: Papierowy Żuraw 1500 ✦, Omszały Golem 3500, Zegarowa Sowa 7500, Smok Wawelski 15 000. Wymogi: strefa, combo, suma punktów (`HERO_TERMS` w `shop.ts`).
- **Offline:** cała gra w pamięci telefonu, nowa wersja wchodzi tylko w menu. Kopia zapisu przechodzi z Safari do gry z ekranu początkowego, jeśli iOS udostępnia magazyn plików.
- **Ikona** z szyldu z iglicą, osobna maskowana. **Dostępność:** wysoki kontrast, klawiatura, czytnik ekranu.
- v0.6.1: przy otwartym panelu diagnostycznym (5 dotknięć numeru wersji) przycisk „Odblokuj wszystko (test)”: wszystko albo same postacie, na kopii zapisu, wyniki się nie liczą.
- Krótszy wiersz `own ms` w panelu. Kodu klatki nie zmieniono: pomiar z iPhone'a nie wskazał winy gry.

## Pomiary v0.6.0 (Chrome z user agentem iPhone'a, nie telefon)
- Wspinaczka bota, 3300 klatek: draw calls najwyżej 28 (limit 50), tekstury 78 MB na wysokiej i 23 MB na niskiej (limit 100), praca JS: mediana 0,4-0,8 ms, 95% poniżej 2,5 ms. Postacie kosztują tyle co skórki.
- Cała gra: 2,7 MB, kod po kompresji 0,5 MB. Błyski: najwyżej 2 na sekundę.
- Offline sprawdzony w Chrome: start bez sieci, aktualizacja czeka do końca gry, niepełna publikacja odrzucona.
- W v0.6.0 i v0.6.1 gra bez umiejętności była bit w bit taka jak wcześniej (zasady 8).

## Niesprawdzone (tylko telefon)
- Tryb samolotowy, automatyczne przeniesienie zapisu i 120 Hz w grze z ekranu początkowego (według zgłoszeń WebKit działa od iOS 26 po wyłączeniu flagi).
- Siła i wygoda postaci: szybowanie przytrzymaniem i drugi skok Smoka na dotyk. VoiceOver, TalkBack, Android, starszy iPhone, bateria i 20 minut gry.
- Przewijanie list, arkusz udostępniania linku.

## Znane ograniczenia
- Phaser tworzy ok. 70 KB śmieci na klatkę (pomiar w Chrome), głównie własne macierze i kolory.
- Poziom niski: tło stref stoi (gwiazdy migoczą) i widać jedną warstwę przed nim.
- Wynik w linku nie jest sprawdzony, to zabawa między znajomymi. Duch w linku to własna najlepsza próba, nie gra nadawcy.
- Na iPhonie tryb cichy wycisza grę. Jest o tym podpowiedź w ustawieniach.

## Mapa
- `src/core/`: `config.ts` strojenie, `perks.ts` umiejętności, `powers.ts` postacie, `tower.ts` generator, `rhythm.ts` układy stref 1-4, `events.ts` dopalenia i zagrożenia, `elements.ts`, `movement.ts`, `combo.ts`, `simulation.ts`
- `src/meta/`: `save.ts`, `backup.ts`, `missions.ts`, `achievements.ts`, `shop.ts` ceny i wymogi, `progress.ts` rozliczenie gry, `plans.ts` rodzaje gier, `day.ts`, `link.ts`, `tips.ts`, `stats.ts`, `handover.ts` zapis dla gry z ekranu początkowego
- `src/view/`: `app.ts`, `extras.ts` (misje, sklep, wyzwania), `…Panel.ts` okna menu, `runKeeper.ts`, `frameLog.ts`, `quality.ts`, `updates.ts` nowe wersje, `dialogs.ts` fokus okien
- `src/view/scenes/`: GameScene, Scenery, Track, Hints, Numbers, EventView (dopalenia i zagrożenia), StartScene, ZoneShow, ZoneGate. `src/view/hero/`: Hero, Ghost, Trail, `showModel.ts` (same liczby) i SkinShow
- `src/view/art/`: `skins.ts` ubrania i ślady, `shows.ts` widowiska skórek jako dane, `heroes/` postacie, `heroPicture.ts` podgląd i duch, reszta to obiekty stref i platformy
- `src/view/scenery/`, `sky/`, `audio/`: strefy jako dane, shadery nieba, muzyka (`score.ts`), nagrane efekty (`clips.ts`). `tests/bot.ts`: bot
- `offline/`: `sw.js` i wtyczka, która wpisuje listę plików. `tools/icon.html`: ikona

## Zrzuty ekranu bez telefonu
Playwright poza projektem, flagi `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist`, user agent iPhone'a. Podmień `performance.now` i `requestAnimationFrame` na ręczny zegar 1/60 s, WebGL twórz z `preserveDrawingBuffer`, a `drawElements` i `drawArrays` przepuszczaj tylko w klatce do zrzutu (potem `readPixels`). W locie dopisz `window.app=` do `src/main.ts`, wejścia bota (`play` z `tests/bot.ts`) podawaj przez `app.input.sample` według `sim.tick`. Niebo rysuje się do osobnej tekstury, więc `drawElements` przepuszczaj też wtedy, gdy ustawiony jest framebuffer. Zamiast wspinać się od zera, wstaw stan bota do `app.runs.sim` i wywołaj `session.again()`.
