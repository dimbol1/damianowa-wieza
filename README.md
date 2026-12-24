# Damianowa Wieża

Neonowa gra zręcznościowa na telefon (pionowo, w przeglądarce). Phaser 4, TypeScript, Vite.

## Uruchomienie na komputerze
1. Zainstaluj Node.js 22.12 lub nowszy: https://nodejs.org
2. W folderze gry: `npm install`, potem `npm run dev`.
3. Telefon w tej samej sieci Wi-Fi: `npm run dev -- --host` i adres „Network” z terminala.

`npm test` uruchamia testy, `npm run build` tworzy gotową stronę w `dist/`.

## Sterowanie
- **Telefon, A:** jeden kciuk przesuwa się w lewo/prawo, dotknięcie drugiej połowy ekranu to skok.
- **Telefon, B:** przyciski lewo/prawo, dotknięcie drugiej połowy ekranu to skok.
- **Klawiatura:** strzałki lub A/D, skok: spacja, strzałka w górę lub W, pauza: Esc.

## Zasady
Od 120. piętra platformy jeżdżą, od 160 kruszą się po lądowaniu, od 200 są sprężyny, od 300 lód.

Skok o co najmniej 2 piętra zaczyna combo. Każdy kolejny odnawia pasek czasu (3 s). 10 punktów za nowe piętro, a za combo jego piętra do kwadratu.

Dłuższe combo podnosi skok z rozbiegu. Od combo 10 ściany świecą: dotknięcie skoku przy ścianie wybija postać w górę, raz w każdym locie.

## Misje, sklep i wyzwania
- **Iskry** dostaje się za gry, misje i osiągnięcia. Kupuje się za nie skórki, ślady i umiejętności.
- **Umiejętności** ułatwiają wspinaczkę. Gry z nimi mają osobne rekordy, a wyłącza się je jednym przyciskiem na ekranie startowym.
- **Wyzwanie dnia:** jedna wieża dla wszystkich, nowa o 00:00 UTC.
- **Wyślij wyzwanie** na ekranie końcowym daje link do tej samej wieży z wynikiem do pobicia. Działa w tej samej wersji zasad.
- **Duch** to Twoja najlepsza gra na tej samej wieży. Można go wyłączyć w ustawieniach.

## Zapis
Menu → Rekordy → Eksportuj zapis tworzy plik, który można wczytać na innym telefonie.

## Publikacja
Gra: https://dimbol1.github.io/damianowa-wieza/

Każdy `push` na gałąź `main` uruchamia testy, buduje grę i publikuje ją przez GitHub Pages. Postęp widać w zakładce Actions.

Repozytorium jest publiczne: nie wkładaj do niego haseł ani kluczy.

**Inny hosting:** `npm run build` i wgraj zawartość folderu `dist/`. Ścieżki są względne, więc podkatalog też działa. Hosting musi mieć HTTPS.

## Na ekranie początkowym iPhone'a
Safari → Udostępnij → Do ekranu początkowego. Tryb offline dojdzie w Etapie 6.

## Ustawienia
Ekran startowy lub pauza → Ustawienia: muzyka, efekty, wstrząsy, błyski, ograniczony ruch, duch, podpowiedzi, jakość obrazu, sterowanie i język. Jakość nigdy nie zmienia rozgrywki.

## Nowa skórka, misja, umiejętność
Skórki i ślady: `src/view/art/skins.ts`, ceny i wymogi: `src/meta/shop.ts`, misje: `src/meta/missions.ts`, umiejętności: `src/core/perks.ts`.

## Nowa strefa
Dopisz ją w `src/view/scenery/zones.ts` (kolory, warstwy, muzyka), a jej rysunki w `src/view/art/sceneryArt.ts`. Kod rozgrywki zostaje bez zmian.

## Diagnostyka
Pięć szybkich dotknięć numeru wersji na ekranie startowym albo F3. Pojawia się wtedy też „Start od piętra…”: gra testowa bez zapisu wyniku.
