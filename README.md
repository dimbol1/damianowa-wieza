# Hopvolt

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
Od 120. piętra platformy jeżdżą, od 160 kruszą się po lądowaniu, od 200 są sprężyny, od 300 lód. Każda strefa ma własny układ platform i jedno dopalenie (Espresso, Updraft, Featherfall, Overcharge, Time Out, Magnet, Stardust), a od Skyline także zagrożenie: wyrwy, podmuchy, pioruny, szron, meteory, czarne dziury. Od 900. piętra co 100 pięter zmienia się układ, dopalenie i zagrożenie. Zagrożenie przeszkadza, ale samo nie kończy gry.

Skok o co najmniej 2 piętra zaczyna combo. Każdy kolejny odnawia pasek czasu (3 s). 10 punktów za nowe piętro, a za combo jego piętra do kwadratu.

Dłuższe combo podnosi skok z rozbiegu. Od combo 10 ściany świecą: dotknięcie skoku przy ścianie wybija postać w górę, raz w każdym locie.

## Misje, sklep i wyzwania
- **Sparks (✦)** dostaje się za wysokość (1 za 5 pięter), progi combo (razem do 230), misje i osiągnięcia oraz po 50 za pierwszą ukończoną grę dnia, wyzwanie dnia i pobity rekord. Kupuje się za nie skórki, ślady, umiejętności i postacie.
- **Postacie** (Origami, Mossy, Tick-Tock Owl, Draco) mają własne zestawy umiejętności, które łączą się z kupionymi. W wyzwaniach i linkach postać to sam wygląd. Podstawowa postać (Midnight) jest pierwsza na liście w sklepie.
- **Umiejętności** ułatwiają wspinaczkę. Każda postać ma własne poziomy: podstawowa płaci pełną cenę, pozostałe 80%. Gry z nimi mają osobne rekordy, a wyłącza się je jednym przyciskiem na ekranie startowym.
- **Mistrzostwo:** jedno ulepszenie własnej mocy na postać, za Sparks, po dojściu do wskazanej strefy.
- **Wyzwanie dnia:** jedna wieża dla wszystkich, nowa o 00:00 UTC.
- **Wyślij wyzwanie** na ekranie końcowym daje link do tej samej wieży z wynikiem do pobicia. Działa w tej samej wersji zasad (od v0.6.6 zasady 12, starsze linki pokazują o tym komunikat).
- **Duch** to Twoja najlepsza gra na tej samej wieży. Można go wyłączyć w ustawieniach.

## Zapis
Menu → Rekordy → Eksportuj zapis tworzy plik, który można wczytać na innym telefonie. Import niczego nie odbiera: z obu zapisów zostaje to, co lepsze. **Zacznij od nowa** w tym samym miejscu kasuje postęp w tym telefonie i zostawia ustawienia.

**Zapis po instalacji na iPhonie.** Gra z ekranu początkowego ma w iOS osobną pamięć niż Safari. Gra próbuje przenieść zapis sama. Jeśli po instalacji Sparks (✦) pokazują 0:
1. Otwórz grę w Safari → Rekordy → Eksportuj zapis → „Zachowaj w Plikach”.
2. Otwórz grę z ekranu początkowego → „Masz zapis w przeglądarce? Przenieś go” (albo Rekordy) → Importuj zapis → wybierz ten plik.

Potem graj tylko w jednym miejscu, bo zapisy nie łączą się same. Safari może usunąć dane strony po 7 dniach używania przeglądarki bez wizyty na niej, a gry z ekranu początkowego to nie dotyczy.

## Publikacja
Gra: https://dimbol1.github.io/damianowa-wieza/

Każdy `push` na gałąź `main` uruchamia testy, buduje grę i publikuje ją przez GitHub Pages. Postęp widać w zakładce Actions.

**Pierwszy raz, we własnym repozytorium:**
1. Załóż repozytorium na GitHubie i wyślij do niego kod (`git push`).
2. Settings → Pages → Source: **GitHub Actions**.
3. Zakładka Actions → „Publikacja gry” → poczekaj na zielony znak (ok. 2 minuty).
4. Adres gry jest w Settings → Pages.

**Kiedy gracz dostaje nową wersję:** gra pobiera ją w tle i włącza w menu, nigdy w trakcie gry. Zwykle wystarczy otworzyć grę z internetem i poczekać chwilę w menu. Zaraz po grze czeka jeszcze minutę. Numer wersji jest w lewym dolnym rogu.

**Konsola:** 5 dotknięć numeru wersji. Zostaje włączona po przeładowaniu, a nowa wersja czeka wtedy na przycisk w menu. Wiersz `prev:` mówi, jak skończyła się poprzednia strona: NORMAL, ASLEEP (w tle), UPDATE, GRAPHICS, ERROR albo SUDDEN (nagle). Wiersz `5min` pokazuje co 5 minut gry klatki, spóźnione na 1000 i pracę gry w ms.

**Telefon się grzeje?** Ustawienia → Oszczędzanie baterii.

Repozytorium i adres zachowały pierwszą nazwę gry, bo od nich zależą zapisy i linki graczy.

Repozytorium jest publiczne: nie wkładaj do niego haseł ani kluczy.

**Inny hosting:** `npm run build` i wgraj zawartość folderu `dist/`. Ścieżki są względne, więc podkatalog też działa. Hosting musi mieć HTTPS.

## Instalacja na iPhonie
1. Otwórz https://dimbol1.github.io/damianowa-wieza/ w **Safari** i poczekaj na ekran startowy.
2. Dotknij **Udostępnij** (kwadrat ze strzałką) → **Do ekranu początkowego** → **Dodaj**. Jeśli jest przełącznik „Otwórz jako aplikację internetową”, zostaw go włączony.
3. Uruchom grę z nowej ikony, raz z internetem. Poczekaj ok. 10 sekund w menu.
4. Od teraz działa bez internetu, także w trybie samolotowym. Gra z ikony wypełnia cały ekran i pokazuje o 2 piętra więcej niż w Safari.

**120 Hz (iPhone Pro).** Safari rysuje strony w ok. 60 Hz. Gra jest do tego dostrojona, ale na ekranie 120 Hz wygląda płynniej: Ustawienia → Aplikacje → Safari → Zaawansowane → Flagi funkcji → wyłącz **„Prefer Page Rendering Updates near 60fps”** i zamknij Safari oraz grę. W starszym iOS Safari jest od razu w Ustawieniach. Według zgłoszeń w WebKit od iOS 26 działa to także w grze z ekranu początkowego, a wcześniej działało tylko w Safari. Sprawdzenie: panel diagnostyczny pokazuje FPS ok. 120. Tryb oszczędzania energii ogranicza odświeżanie.

## Instalacja na Androidzie
1. Otwórz adres gry w **Chrome**.
2. Menu ⋮ → **Dodaj do ekranu głównego** → **Zainstaluj**.
3. Uruchom raz z internetem i poczekaj chwilę w menu. Potem działa bez internetu. Zapis jest wspólny z Chrome.

## Ustawienia
Ekran startowy lub pauza → Ustawienia: muzyka, efekty, wysoki kontrast platform, wstrząsy, błyski, ograniczony ruch, duch, podpowiedzi, jakość obrazu, sterowanie i język. Jakość nigdy nie zmienia rozgrywki.

## Klawiatura i czytnik ekranu
Tab i Enter obsługują całe menu, strzałki zmieniają zakładki sklepu, Esc zamyka okno, a Spacja w menu zaczyna grę. Okna, przyciski i wynik są opisane dla VoiceOver i TalkBack.

## Nazwy
Nazwy własne (strefy, combo, dopalenia, postacie, umiejętności, skórki, ślady) są angielskie, wspólne dla obu języków i stoją w `src/locales/names.ts`. Opisy są w `pl.ts` i `en.ts`.

## Nowa skórka, misja, umiejętność
Postacie: umiejętności `src/core/powers.ts`, wygląd `src/view/art/heroes/`, ceny `src/meta/shop.ts`. Skórki i ślady: `src/view/art/skins.ts`, ceny i wymogi: `src/meta/shop.ts`, misje: `src/meta/missions.ts`, umiejętności: `src/core/perks.ts`.

## Nowa strefa
Dopisz ją w `src/view/scenery/zones.ts` (kolory, warstwy, muzyka), a jej rysunki w `src/view/art/sceneryArt.ts`. Kod rozgrywki zostaje bez zmian.

## Diagnostyka
Pięć szybkich dotknięć numeru wersji na ekranie startowym albo F3. Pojawia się wtedy też „Start od piętra…”: gra testowa bez zapisu wyniku.
