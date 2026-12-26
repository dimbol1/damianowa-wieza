# Stan prac

**Etapy 0-5** zatwierdzone (v0.5.1, 25.12.2026). **Etap 6 (v0.6.6) zrobiony razem z rytmem stref, stabilnością, Iskrami i szerszym torem, czeka na akceptację Damiana.** Potem Etap 7, w nowej rozmowie z plikiem `PROMPT_Etap_7.md`.

Gra: https://dimbol1.github.io/damianowa-wieza/ (publikuje się sama po `push` na `main`). Rekordy Damiana: 654 piętra, combo 632, z umiejętnościami 963 piętra.

## Nowe w v0.6.6: szerszy tor, pełny ekran, filary (zasady 12)
- Tor 11 j. na 93% szerokości ekranu, platformy i postać tej samej wielkości (34,0 pkt na jednostkę, było 34,1). W Safari widać 9 pięter jak dotąd, w grze z ikony 11 zamiast 9.
- Bot, ziarna 1-300, przed → po, przeciętny / dobry. Mediana pięter 144,5 → 138 / 472,5 → 437, combo 41 → 46,5 / 145,5 → 171,5, punkty 4970 → 5130 / 46 057 → 50 404, średnio Iskier za samą grę 65,0 → 65,6 / 251 → 256. Ziarna kontrolne 301-600: 137,5 → 135 / 442,5 → 507,5 (dobry bot +15%).
- Piksele na klatkę (suma powierzchni obrazków i nieba, 8 stref, Chrome, jakość wysoka): Safari 6,26 → 6,22 mln, z ikony 7,99 → 7,47 mln. Draw calls najwyżej 20 w Safari i 29 z ikony.
- Przerobione wszystkie 8 filarów. Powtórki, duchy, linki i przerwane gry ze starych zasad odpadają, postęp zostaje.
- Do sprawdzenia na iPhonie: gra z ikony (góra pod Dynamic Island, pasek gestów, kciuki), Safari (czy obraz ma ten sam rozmiar), trudność Ulicy i Burzy, grzanie w grze z ikony.

## Nowe w v0.6.5: stabilność, grzanie, Iskry
- **Powrót do menu:** mechanizm aktualizacji odtworzony i naprawiony. Czy to on zadziałał u Damiana, pokaże dopiero czarna skrzynka (wiersz `prev:` w konsoli w menu). Zmiana jakości po upadku dawała skok pamięci, ale na jego zrzutach jakość się nie zmieniła. Wycieku nie znaleziono (20 gier i start od 1050 do 1910).
- Obrazy w pamięci strony (płótna): 55-97 MB → poniżej 4 MB.
- Rysowanie na ekranie 120 Hz, mln pikseli na sekundę (Chrome, 402 × 714): menu 717 → 186, koniec 764 → 201, pauza 854 → 13, gra 800-1050 prawie bez zmian (niebo liczone 120 → 30 razy na sekundę), z oszczędzaniem baterii 207-259.
- Bot, 300 ziaren, Iskry na grę z misjami, osiągnięciami i premiami: przeciętny 33 → 82, dobry 99 → 284. Za samą grę 29 → 65 i 83 → 251. Gry do 1. umiejętności 3 i 1, do Żurawia 70 i 4 (bez zmian, blokuje suma punktów), Iskry na Smoka 472 → 171 i 151 → 44, ale 18 mln pkt to 3035 i 177 gier.
- Do sprawdzenia na iPhonie: 20 minut gry z włączoną konsolą (wiersz `5min`), raz bez i raz z oszczędzaniem baterii. Po każdym samoczynnym powrocie do menu zrzut wiersza `prev:`.

## Nowe w v0.6.4: rytm stref, część B (zasady 11)
- **Zorza:** fala od ściany do ściany, Blask i Szron. **Orbita:** 4 piętra w kolumnie i 5 jadących w jednym takcie, Magnes i Meteor. **Mgławica:** pary i wyrwy, Gwiezdny pył i Czarna dziura. **Poza czasem:** układy bez zmian, setki od 900 biorą kolejno z: Zorzy, Chmur, Burzy, Orbity, Mgławicy, po 5 setkach lista przesuwa się o jedną. Piętra 0-299 bez zmian.
- Średnia szerokość: Zorza 3,81 → 3,69 j., Orbita 3,57 → 3,09, Mgławica 3,43 → 3,37 (bez wyrw), razem 300-899 3,57 → 3,36 (-6%), od 900 3,28 → 3,23. Mniej niż planowane 10%, bo bot spadał o ponad 15%.
- Bot, 300 ziaren, mediana zdobytych pięter, przeciętny / dobry: od 0: 144,5 / 414 → 144,5 / 424; od 300: 34 / 157,5 → 29 / 147; od 450: 25 / 141,5 → 29 / 153; od 650: 20 / 96,5 → 19 / 83,5; od 900: 18 / 90 → 18 / 81,5. Na 10 ziarnach od 0: 152 / 411,5 → 152 / 400,5.
- Pomiar startu z piętra: `play(…, perks, startFloor)` w `tests/bot.ts`. Mediana z 10 ziaren jest tam bezużyteczna (od 900 dobry bot: 150,5 → 44,5 przy średniej 194 → 131), do strojenia brać 300 i więcej.
- Draw calls w strefach 5-7: najwyżej 20 (Chrome). Nowe zagrożenia nie błyskają.
- Do oceny na iPhonie: czy Szron i tor Meteoru widać od razu, czy Czarna dziura nie irytuje, czy Magnes nie szarpie postacią, czy da się trafić w dodatkowy skok.

## Nowe w v0.6.3: rytm stref, część A (zasady 10)
- **Ulica:** równe szerokości i małe kroki, od 25. piętra Espresso. **Dachy:** 3 blisko, potem duży krok, Komin i Wyrwa. **Ponad chmurami:** lewa-prawa, Pióro i Podmuch. **Burza:** 3 wąskie i szeroka, Ładunek i Piorun. 
- Platformy 0-299 średnio 4,65 → 4,20 j. (-9,5%). Bot, ziarna 1-10, mediana: przeciętny 164,5 → 152, dobry 328,5 → 411,5.
- Draw calls w strefach 2-4: najwyżej 21 (Chrome). Błyski: strażnik przepuszcza teraz 2 na sekundę, nie 3.
- Do oceny na iPhonie: czy wyrwa i znak pioruna są od razu czytelne, czy podmuch nie irytuje, czy ikona dopalenia nie ginie obok pauzy.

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
- `src/core/`: `config.ts` strojenie, `perks.ts` umiejętności, `powers.ts` postacie, `tower.ts` generator, `rhythm.ts` układy stref 1-7, `events.ts` dopalenia i zagrożenia, `elements.ts`, `movement.ts`, `combo.ts`, `simulation.ts`
- `src/meta/`: `save.ts`, `backup.ts`, `missions.ts`, `achievements.ts`, `shop.ts` ceny i wymogi, `progress.ts` rozliczenie gry, `plans.ts` rodzaje gier, `day.ts`, `link.ts`, `tips.ts`, `stats.ts`, `handover.ts` zapis dla gry z ekranu początkowego, `blackBox.ts` jak skończyła się strona, `bench.ts` konsola i test po przeładowaniu
- `src/view/`: `app.ts`, `extras.ts` (misje, sklep, wyzwania), `…Panel.ts` okna menu, `runKeeper.ts`, `frameLog.ts`, `pace.ts` ile klatek rysować, `quality.ts`, `updates.ts` nowe wersje, `dialogs.ts` fokus okien
- `src/view/scenes/`: GameScene, Scenery, Track, Hints, Numbers, EventView (dopalenia i zagrożenia), StartScene, ZoneShow, ZoneGate. `src/view/hero/`: Hero, Ghost, Trail, `showModel.ts` (same liczby) i SkinShow
- `src/view/art/`: `skins.ts` ubrania i ślady, `shows.ts` widowiska skórek jako dane, `heroes/` postacie, `heroPicture.ts` podgląd i duch, reszta to obiekty stref i platformy
- `src/view/scenery/`, `sky/`, `audio/`: strefy jako dane, shadery nieba, muzyka (`score.ts`), nagrane efekty (`clips.ts`). `tests/bot.ts`: bot
- `offline/`: `sw.js` i wtyczka, która wpisuje listę plików. `tools/icon.html`: ikona

## Zrzuty ekranu bez telefonu
Playwright poza projektem, flagi `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist`, user agent iPhone'a. Podmień `performance.now` i `requestAnimationFrame` na ręczny zegar 1/60 s, WebGL twórz z `preserveDrawingBuffer`, a `drawElements` i `drawArrays` przepuszczaj tylko w klatce do zrzutu (potem `readPixels`). W locie dopisz `window.app=` do `src/main.ts`, wejścia bota (`play` z `tests/bot.ts`) podawaj przez `app.input.sample` według `sim.tick`. Niebo rysuje się do osobnej tekstury, więc `drawElements` przepuszczaj też wtedy, gdy ustawiony jest framebuffer. Zamiast wspinać się od zera, wstaw stan bota do `app.runs.sim` i wywołaj `session.again()`. Wcięcia gry z ikony ustawia CDP `Emulation.setSafeAreaInsetsOverride` (62 u góry, 34 na dole).
