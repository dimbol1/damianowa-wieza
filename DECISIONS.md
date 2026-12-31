# Decyzje

## Ustalone z Damianem
- Tylko pion. Strona na iPhonie nie może zablokować obrotu, więc w poziomie gra się pauzuje i prosi o obrócenie.
- Telefon testowy: iPhone 16 Pro. Cel: przeglądarka, GitHub Pages lub inny hosting.
- Wieża zajmuje 85% szerokości obszaru gry.
- Start od odkrytej strefy tylko jako trening bez rekordów. Rekordy zawsze od Ulicy.
- Bohater: dorosły nocny wspinacz w kapturze, świecący wizjer, szalik zostawiający ślad. Pali papierosa i rzuca peta na początku rozgrywki (Etap 3). Animacja nie opóźnia sterowania.

## Techniczne
- Skok liczony dokładnie: y += v·dt − g·dt²/2. Prosta metoda przy 60 Hz daje 9,85 j. zamiast potrzebnych 10.
- Budżet płynności: praca gry poniżej 12 ms (95%) i osobno zgubione klatki, bo klatka 60 Hz trwa 16,67 ms.
- `Math.imul/floor/min/max/abs/sign` dozwolone w core: ich wynik jest ściśle określony. Pilnuje tego `purity.test.ts`.
- Obszar gry 9:16 mieści się w bezpiecznej części ekranu. Nadmiar to wyłącznie tło.
- Menu i nakładki w DOM, nie w Phaserze: ostre, dostępne i działają po utracie WebGL.
- Własne wejście i dźwięk zamiast Phasera: core dostaje tylko `InputFrame`, a iOS wymaga ręcznego wznawiania audio.
- Czcionki Tilt Neon i Barlow Semi Condensed (OFL), z polskimi znakami.
- Przerwana gra zapisuje się co 2 s, przy pauzie i przy wyjściu, razem z zapisem wejść. Po przeładowaniu strony wraca zapauzowana (do 60 minut).
- Nie używać `roundRect`: brak w Safari 15.

## Etap 1: ruch
- Prędkość skoku 14 + **1,35** × prędkość (było 1,2). 5 pięter wymaga teraz 88% prędkości maksymalnej zamiast 99%, a po odbiciu od ściany z pełnej prędkości (90%) nadal wystarcza. Progi: 2 piętra 24%, 3 piętra 49%, 4 piętra 70%. Sześć pięter jest nieosiągalne.
- Hamowanie i zawracanie (brak w specyfikacji): puszczenie 20 na ziemi i 3 w powietrzu, przeciwny kierunek 32 i 24 j./s². W powietrzu pęd prawie się utrzymuje.
- Po odbiciu od ściany przez 0,15 s kciuk może jeszcze wskazywać ścianę bez utraty prędkości. Kontakt wolniejszy niż 2 j./s tylko zatrzymuje.
- Jedno dotknięcie = jeden skok (potwierdzone przez Damiana). Przytrzymanie nie powtarza skoku i nie zmienia jego wysokości.
- Kamera jest w core, bo jej dolna krawędź decyduje o upadku, więc musi być deterministyczna. Tylko się wznosi. Postać stoi 6,5 j. nad krawędzią (nad kciukami), a w locie kamera rusza dopiero, gdy stopy są 13 j. nad nią. Z najwyższego skoku zawsze da się wrócić na to samo piętro.
- Sterowanie A: środek podąża za kciukiem (najwyżej 20 px za nim), więc zmiana kierunku to zawsze ok. 27 px (od v0.9.8: 14 px i 20 px), a nie droga do punktu startu.
- Sterowanie B: aktywna jest cała połowa ekranu, nie tylko narysowane kółka. Kciuk może przejechać z przycisku na przycisk.
- Tryb dla leworęcznych zamienia połowy ekranu, ale „lewo” zostaje po lewej.
- Wybór Damiana: domyślnie A, B zostaje do włączenia w menu (szyld i pauza). Przycisk A/B w trakcie gry usunięty.
- Obszar poza wspólnym wycinkiem 9:16 jest zasłonięty ciemnością: większy ekran nie pokazuje więcej wieży.

## Etap 2: pętla gry
**Zmienione wartości ruchu** (reszta bez zmian):
- Zawracanie w powietrzu 24 → **30** j./s². W symulacji (60 gier na wariant) mediana piętra bota „dobrego” wzrosła z 209 do 315, a najdłuższego combo z 51 do 63. Odbicie 95% pomagało mniej (288 i 59), a ostrzejsze zawracanie na ziemi (44) dodało do tego 40 pięter, ale nie combo. Oba zostały po staremu, żeby jak najmniej ruszać zatwierdzone sterowanie.
- Bufor skoku 0,10 → **0,13** s: dotknięcie tuż przed lądowaniem częściej przedłuża łańcuch. Decyzja projektowa, bot tego nie mierzy.

**Generator**
- Fale po 25 pięter: każda zaczyna się pełnym piętrem, a pod koniec platformy zwężają się o ok. 1,5 j. Strefa zawsze zaczyna nową falę, po niej 5 pięter ma 7 j. szerokości.
- Szerokość od ok. 6,5 j. na dole do 2,5 j. wysoko. Przesunięcie środka między piętrami od 3 do ok. 6 j. Siatka 0,5 j., więc tekstury platform się powtarzają.
- Kształt fali zależy tylko od ziarna i numeru, więc każde piętro można obliczyć bez poprzednich fal.

**Kamera**
- Sama rusza od 5. piętra, 1 + 3,8 × piętro / (piętro + 350) j./s. Zależy od wysokości, nie od czasu: wolniejszy gracz nie jest karany podwójnie, a trening od wybranego piętra ma od razu właściwe tempo.
- Wejście do strefy zwalnia ją do 55%, pełna prędkość wraca po 12 piętrach.
- Po 30 s na dole też rusza. Bez tego można by bez końca zbierać małe combo na pierwszych piętrach.

**Combo i punkty**
- Skok liczony od ostatniego piętra, na którym stała postać. Pasek płynie także w locie.
- Progi 10/20/35/50/75/100: Iskra, Spięcie, Wysokie napięcie, Przepięcie, Awaria miasta, Poza siecią. Motyw: prąd i neon.
- Premia dopisuje się po zakończeniu combo. Wyjście do szyldu z pauzy kończy grę i zapisuje rekordy.

**Koniec, zapis, powtórki**
- „Jeszcze raz” startuje bez 3-2-1. Przez 0,4 s ekran końcowy ignoruje dotknięcia, bo gracz jeszcze stuka skoki.
- Powtórka zapisuje tylko zmiany przycisków. Ranking przyjmuje wynik dopiero po odtworzeniu powtórki.
- Import łączy zapisy: rekord nigdy nie spada. Plik `.txt`, bo nie każda przeglądarka udostępnia `.json`.
- Wersja zapisu zostaje 1: doszło tylko nowe pole z rekordami, więc stare ustawienia działają.
- Zasady miały wtedy wersję 3, więc gra przerwana w v0.1.1 nie wróci.

## Poprawki combo po uwagach Damiana (v0.2.1, zasady 4)
- **Premia do skoku:** każdy próg combo dodaje przy pełnej prędkości 1 / 2,2 / 3,4 / 4,4 / 5,3 / 6 j./s. Maksimum rośnie z 5 do 8 pięter. Premia skaluje się z prędkością, więc skok z miejsca nic nie zyskuje i combo nadal wymaga rozbiegu.
- **Wybicie od ściany:** od combo 10, raz w locie, od 0,13 s przed uderzeniem w ścianę do 0,15 s po nim. Prędkość w górę +4, ale co najmniej 20 j./s, i zwrot prędkości straconej przy odbiciu. Świecące ściany pokazują, że to działa. Podpowiedź jest w menu pauzy.
- Trudność botów prawie bez zmian (mediany pięter 67, 215, 338), a mediana combo wzrosła o ok. 45-60%. Boty nie używają wybicia.
- **Fikołki** są tylko obrazem: kolizje ich nie znają. Liczba obrotów zależy od prędkości i progu, a kończą się tuż po szczycie skoku, żeby postać lądowała na nogach. Szybkie lądowanie kończy się przewrotem. Przy ograniczonym ruchu są wyłączone.
- Pod paskiem widać, ile combo jest warte, a duża premia pojawia się na środku.
- Lista „Najlepsze wspinaczki” zaczyna się od nowa, bo stare powtórki nie pasują do nowych zasad. Trzy rekordy zostają.

## Napisy, kamera i płynność po uwagach Damiana (v0.2.2, zasady 5)
- **Nazwy combo** (wybór Damiana, zastępują Iskra … Poza siecią, takie same w obu językach): 10 COMBO, 20 DOUBLE COMBO, 35 TRIPLE COMBO, 50 QUADRA COMBO, 75 PENTA COMBO, 100 INSANE COMBO!. Najwyższy wraca co 50 pięter, żeby bardzo długie combo też było nagradzane.
- **Combo a strefa:** combo to wielkie ciepłe litery na środku, za platformami. Strefa to zimna błękitna tabliczka z boku, na dole, z linią światła i niskim dźwiękiem. Błękit jest zarezerwowany dla stref. Nazwa wisi też pod pierwszym piętrem strefy.
- Każdy próg dokłada coś: większe litery i mocniejsze uderzenie, echo (od 2), promienie (od 3), drżenie liter (od 4), iskry ze ścian (od 5). Po wejściu napis przygasa, żeby krawędzie znów były najjaśniejsze.
- **Kamera:** 1 + **5,4** × piętro / (piętro + 350), było 3,8. Na 100. piętrze 2,2 zamiast 1,8 j./s, na 300. 3,5 zamiast 2,8. Początek prawie bez zmian.
- **Mikroprzycięcia**, przyczyny znalezione w kodzie:
  - tło ściany przeskakiwało, bo jego obraz zawijał się po wysokości ekranu, a nie po wysokości wzoru;
  - czas klatki pochodził z zegara chwili wykonania, który drży o 1-2 ms. Teraz pochodzi z ekranu i jest wyrównywany;
  - numery pięter rysowały się od nowa w trakcie gry, a przy dużym combo częściej. Teraz to gotowe cyfry, a napisy combo też powstają przed grą;
  - wstrząs kamery na progach wyglądał jak przycięcie, więc drży tylko napis;
  - zapis przerwanej gry co 5 s zamiast co 2 s.

## Najwyższe combo (v0.2.3, zasady 6)
- Nowe progi: **150 JESTEŚ NIEMOŻLIWY!** i **200 JESTEŚ BOGIEM!** (po angielsku YOU ARE IMPOSSIBLE! / YOU ARE A GOD!). Damian doszedł do 209, więc oba są osiągalne. Co 50 pięter wraca teraz napis najwyższego progu, a nie INSANE.
- Premia do skoku: +8 przy 150 (9 pięter) i +11 przy 200 (**10 pięter**). Test pilnuje, że postać nie wylatuje poza ekran, także po wybiciu od ściany.
- **Zwolnienie czasu** (usunięte w v0.2.4; od progu 100, 0,65 s): spowalnia tylko tempo kroków, więc zasady, powtórka i wynik się nie zmieniają. Wyłączone przy ograniczonym ruchu.
- **Świecąca ścieżka:** platformy użyte w combo zostają podświetlone, a na każdym progu przez wieżę przechodzi fala światła.
- **Smugi światła** w tle od progu 50, **aura** wokół postaci od 150, **korona** od 200.

## Rytm, rozpęd i bramy stref (v0.2.4, zasady 7)
- **Bez zwolnienia czasu:** Damianowi wybijało rytm. Nie wracać do niego. Progi od 100 wyróżniają napis, fala, iskry i aura.
- **Szybszy rozpęd na platformie:** progi combo dodają 1 / 2 / 4 / 6 / 8 / 10 / 11 / 12 j./s² do bazowych 12. Od combo 200 pełna prędkość wymaga 3 j. zamiast 6. Działa tylko na ziemi, więc lądowanie i zawracanie zostają po staremu. Spod stóp lecą iskry.
- Wybór siły botami: +20 na najwyższym progu podniosło medianę combo dobrego bota ze 136 do 607, a +32 do 1076. Przy +12 jest 310, a przeciętny bot zostaje na 193. piętrze.
- Nazwa strefy wypełnia całe piętro pod jej pierwszą platformą, zamiast tabliczki z boku. Rozwinięte w v0.2.5.

## Przebicie bramy strefy (v0.2.5, zasady bez zmian)
- Samo zapalenie nazwy nie robiło na Damianie wrażenia, więc wejście do strefy jest teraz wydarzeniem na całym ekranie. Od miejsca, w którym postać przebija bramę, biegnie fala: litery wskakują jedna po drugiej, lecą odłamki światła, ściany i platformy rozbłyskują zimnym światłem.
- Potem nazwa zapala się od dołu jako **ogromny pionowy neon** wzdłuż 9 pięter. Należy do wieży, więc gracz przelatuje przez litery. Długie nazwy mają dwie linie.
- Odrzucone: litery rozciągnięte w górę (nieczytelne) i nazwa czekająca przy dolnej krawędzi (nakładała się na neon).
- Każda litera rozbłyska raz, nic nie miga. Wszystko jest za platformami. Gdy trwa napis combo, neon przygasa do 30%. Przy ograniczonym ruchu nazwa tylko się rozjaśnia.
- Dźwięk: głębokie uderzenie, zimny dzwonek na każdą literę i długi akord.

## Etap 3: wzorzec wizualny (v0.3.0, zasady bez zmian)
**Reżyser scenerii**
- `scenery/director.ts` nie zna Phasera: dostaje piętro i próg combo, zwraca kolory, 4 miejsca na warstwy, drobinki i miks muzyki. Dlatego da się go testować. Strefy to dane w `scenery/zones.ts`.
- Warstwa zawsze gaśnie, jest podmieniana w ciemności i wraca, więc nigdy nie ma ich więcej niż 4. W przejściu między strefami zmieniają się po kolei, razem 4 s.
- Świat zależy od najwyższego piętra, więc spadanie go nie cofa. Zmiana wewnątrz strefy co 9-16 pięter. Powyżej 119 Dachy powtarzają układy co 43 piętra, razem z rozbłyskiem miasta.
- Wieża jest teraz ażurowa: miasto widać przez ciemne szkło, które przygasza każde tło. Krawędź platformy ma ten sam kolor w każdej strefie.

**Obraz**
- Prawie wszystko z przodu jest w dwóch atlasach (`base` i `light`), bo iPhone ładuje jedną teksturę na raz. Draw calls w szczycie: z 37 do 16.
- Wyłączone wygładzanie całego ekranu (`antialiasGL`): każda grafika ma miękkie brzegi, a telefon oszczędza pracę przy każdej klatce.
- Zielony próg 150 jest teraz limonkowy. Miętowy na fioletowym tle wyglądał jak błękit, a błękit należy do bram.
- Napisy combo mają najwyżej 80% jasności, żeby krawędzie platform wygrywały.

**Bohater**
- Szkielet z 10 kątów (`hero/poses.ts`), pozy łączą się płynnie. Kolizje go nie znają.
- Kolejne loty mają różne figury: kulka, gwiazda, skłon, od wyższych progów śruba. Skok z miejsca kończy się piruetem.
- Ślad to wstęga po prawdziwej drodze szyi, więc fikołek rysuje pętlę. Od progu 35 dochodzi druga, od stóp.
- Papieros: pali podczas 3-2-1 i dopóki gracz nic nie naciśnie. Pierwszy ruch działa od razu, pet leci osobno.

**Dźwięk**
- Pętle powstają raz, w tle ekranu startowego (`OfflineAudioContext`). W trakcie gry zmienia się tylko głośność warstw.
- Skok wchodzi coraz wyżej po gamie muzyki, więc nigdy nie fałszuje.

**Jakość i ustawienia**
- Poziomy: niski (1,1×, 2 warstwy, 35% cząsteczek), średni (1,5×, 3, 50%), wysoki (2×, 4, 100%). Zmiana tylko między grami albo ręcznie.
- Automat ocenia ostatnie 900 klatek. Schodzi o poziom, gdy ponad 4% klatek jest spóźnionych, i wraca, jeśli to nie pomogło (tryb oszczędzania energii daje 30 FPS niezależnie od grafiki).
- Limit 3 błysków na sekundę pilnuje `scenery/flash.ts`. Odmówiony efekt gra dalej, ale bez rozbłysku.
- Wstrząs przesuwa tylko tło i litery. Platformy nigdy nie drgają, bo wyglądało to jak przycięcie.

## Platformy i scena po uwagach Damiana (v0.3.1, zasady bez zmian)
- Platformy obu stref różniły się tylko odcieniem, a tło zasłaniało ciemne szkło, więc wzrost nie był widoczny. Damian dochodzi do 654. piętra.
- **10 wyglądów platform** różni się kształtem, nie tylko kolorem (`art/platformArt.ts`): markiza, neon, dźwigar, korektor, obłoki, pioruny, kryształy, panele słoneczne, planety, czyste światło. Poświata pod spodem rośnie z wysokością. Krawędź lądowania i kolizje są wszędzie takie same.
- Platforma to dwie lustrzane połówki jednego rysunku, więc 10 wyglądów mieści się w atlasie.
- Szkło wieży jaśniejsze (Ulica 46% → 30%, Dachy 52% → 32%). Ulica jest teraz ciepła i bordowa, żeby odcinała się od fioletowych Dachów.
- W tle przejeżdża i przelatuje coś dużego: pociąg (18. i 38. piętro), karp-hologram (27.), sterowiec (50.) i fajerwerki nad rozświetlonym miastem (90.).
- Osobna sceneria stref od 120. piętra zostaje w Etapie 4.

## Tor gry dopasowany do stref (v0.3.2, zasady bez zmian)
- Damian: tło jest dobre, platformy mają pasować do konkretnej strefy, a neon ma być przyjemny. 10 wyglądów z v0.3.1 zastąpiło **8, po jednym na strefę**: markiza kina, ramię dźwigu, obłok, cewka, lód z zorzą, moduł stacji, planety, wzór bez końca.
- Każda platforma to ciemna bryła i osobno rurki neonu, więc rurki mogą zgasnąć, oddychać i rozbłysnąć. W drugiej połowie strefy dwa kolory zamieniają się miejscami.
- **Filary** po bokach i wzór na szkle też należą do strefy. Filary stoją poza torem, więc nie zabierają miejsca. Granica stref jest prawdziwym miejscem w wieży.
- **Wejście do strefy:** przed przebiciem bramy rurki nowej strefy są zgaszone. Po przebiciu światło biegnie od bramy w górę i zapala platformy i filary po kolei. Krawędzie do lądowania świecą cały czas.
- **Każde lądowanie** rozjaśnia platformę i wyrzuca drobinki, które w każdej strefie poruszają się inaczej: spadają, unoszą się albo płyną.
- Kolory rurek omijają zimny błękit, pilnuje tego test.
- Sceneria w tle od 120. piętra nadal czeka na Etap 4.

## Ustalenia przed Etapem 4
- Ruchome platformy zaczynają się od 120. piętra, a nie od Dachów (50+), jak mówiła specyfikacja. Decyzja Damiana.
- Pomiar na iPhonie: obniżenie rozdzielczości z 2× do 1,1× nie zmniejsza liczby spóźnionych klatek. Poziomy jakości zostają dla słabszych telefonów, ale na iPhonie nie rozwiązują problemu.
- Próg automatu (40 spóźnionych na 1000) jest blisko wyników iPhone'a (31-36), więc trzeba go sprawdzić w Etapie 4, żeby nie obniżał jakości bez powodu.

## Etap 4: wielka wspinaczka (v0.4.0, zasady 8)
**Spóźnione klatki**
- Skoro rozdzielczość nie pomaga, a praca gry to 2 ms, zostaje to, co telefon robi obok obrazu. Pasek combo i liczby w DOM wymuszały przeliczenie stylu strony w 80% klatek i nową warstwę nad płótnem. Teraz rysuje je gra. To najmocniejszy trop, ale przyczynę potwierdzi dopiero pomiar na iPhonie.
- Diagnostyka liczy, po jakim zdarzeniu (lądowanie, dotyk, zmiana strony, ładowanie, zapis) klatki się spóźniają, więc jedna gra sprawdza kilka hipotez.
- Automat jakości liczy teraz tylko klatki zgubione (ponad 1,7 zwykłego czasu) i schodzi powyżej 5%. Klatka spóźniona o jedno odświeżenie ekranu 120 Hz (25 zamiast 17 ms) nie zależy od jakości obrazu.

**Elementy wieży**
- Mają osobną losowość, dodawaną po ułożeniu pięter, więc kształt wieży do 899. piętra jest taki sam jak wcześniej, a do 119. nie zmienia się nic (sprawdzone krok po kroku ze starym kodem).
- **Ruchome:** środki sąsiednich pięter nigdy nie są dalej niż 6,5 j., czyli tyle, na ile zawsze pozwalał generator. Dzięki temu nie trzeba czekać na platformę. Bohater jedzie razem z nią, a skacząc z miejsca zachowuje jej prędkość. Biegnący nic nie czuje.
- **Kruszące się:** 0,75 s od pierwszego lądowania, wracają po 3,25 s. Następne piętro jest wtedy zawsze blisko i nieruchome. Każdy gracz ma własny stan, więc nie psuje to furtki pod multiplayer.
- **Sprężyny** wzmacniają skok (z miejsca 3 piętra), ale nie skaczą same: jedno dotknięcie to nadal jeden skok. Najwyższy możliwy skok się nie zmienił.
- **Lód** zabiera hamowanie i zawracanie, nie rozbieg.
- Pierwsze sztuki nowego elementu stoją na szerokich piętrach tuż za bramą strefy.
- Znaki elementów są takie same w każdej strefie i różnią się kształtem: szyna z kołami i strzałkami, popękane kamienie, zwoje ze strzałkami, płoza ze śnieżynkami. Zastępują neon strefy.
- Sprężyny podnosiły wynik dobrego bota o 20%, więc jest ich mniej niż w pierwszej wersji.

**Strefy**
- Nieba liczy shader do małej tekstury (34-42% rozmiaru). Nie zajmują pamięci na obrazy i naprawdę się ruszają. Kompilują się w menu albo przed 3-2-1, nigdy w trakcie gry. Na poziomie niskim stoją.
- Każde niebo dostaje 4 liczby z danych strefy i płynnie za nimi idzie, więc zmiana jest ciągła, a nie skokowa.
- Obraz strefy powstaje paskami po 120 wierszy. Po każdym pasku kod odczytuje jeden punkt, bo inaczej przeglądarka odkłada całe rysowanie na chwilę użycia obrazu.
- Zawsze w pamięci: strefa obecna i następna. Obrazy ulicy wracają w tle, gdy widać ekran końcowy.
- Pioruny pytają o zgodę ten sam limit 3 błysków. Bez zgody widać tylko słabą linię.
- Szkło toru od 120. piętra jest jaśniejsze (20% zamiast 34%). Niebo ma najwyżej 86% jasności, więc krawędzie wygrywają.
- Kolory strefy 900+ krążą po kole barw z pominięciem niebieskiego i turkusu.

**Muzyka:** pad i bas mają 16 kHz, arpeggio i melodia 24 kHz, bo wyżej nic w nich nie ma. Utwór zajmuje 7 MB zamiast 10.
**Galeria:** otwiera się na najwyższej strefie. O odkryciu decyduje rekord piętra, więc trening niczego nie odsłania.

## Poprawki po Etapie 4 (v0.4.1, zasady bez zmian: 8)
**Tło i pierwszy plan** (uwaga Damiana: ładne widoki są zasłonięte jako rozmyte tło)
- Powody: ciemna szyba ze wzorem na całej szerokości wieży, prawie pełne filary i niebo w 42% rozdzielczości. Zamiast przyciemniać wszystko, ciemno jest tylko tuż za platformą (`shade`, w barwie nocy strefy), bo tylko tam potrzebny jest kontrast.
- Wzór szkła został tylko na Ulicy i Dachach, dwa razy słabszy. Wyżej rywalizował z widokiem.
- Rurki, filary i światło pod platformą mieszają swój kolor z kolorem sceny (38-40%), więc tor zmienia się razem z niebem. Krawędź do lądowania nie zmienia koloru nigdy.
- Skoro szkło nie przyciemnia, niebo ma najwyżej 80% jasności (było 86%), a świecące postacie w tle 80% siły, wieloryb 65% i jeleń 52%.
- Pojedyncze obiekty (księżyc, okręt, planeta) są w 95% rozdzielczości, a warstwy na cały ekran zostały mniejsze, bo zajęłyby za dużo pamięci.

**Gwiazdy** nie należą już do shaderów: w małym obrazie nieba jedna gwiazda to jeden rozciągnięty punkt. Teraz to obrazki z atlasu świateł, w jednym draw callu. `sky/stars.ts` powtarza kształt chmur, planety i czarnej dziury, żeby nic przez nie nie świeciło.

**Rytm klatek**
- Klatka 25 ms dostaje 16,7 ms, a brakujące 8,3 ms to dług, który oddaje następna klatka 8 ms. Bez niej dług spłaca się po najwyżej 0,4 ms. Działa też w odwrotnej kolejności. Obraz spóźnia się najwyżej o jedno odświeżenie.
- Tylko wtedy, gdy ostatnie klatki naprawdę szły w 60 Hz. Gra w stałych 40 lub 120 Hz zachowuje swoje czasy.
- Domyślnie włączone. Pomiar na iPhonie potwierdził pary: po 465 z 476 klatek 25 ms od razu przyszło 8 ms, odwrotna kolejność nie zdarzyła się ani razu. Mimo to Damian ocenił surowy rytm jako trochę płynniejszy (24.12.2026), więc on zostaje. Wyrównywanie i przełącznik znikają na początku Etapu 5.
- Pierwsza klatka gry nie wchodzi już do pomiaru: mierzyła też koniec odliczania (najpewniej stąd „own 46 @0”).

**Panel** zapamiętuje ustawienia w chwili ruszenia gry. Zmiana w pauzie dopisuje drugi wiersz.

## Etap 5: zawartość (v0.5.0, zasady bez zmian: 8)
**Umiejętności** (życzenie Damiana z 24.12.2026, zmienia zapis „waluta wyłącznie kosmetyczna”)
- Gry z umiejętnościami mają osobne rekordy (wybór Damiana). Lista najlepszych wspinaczek, wyzwanie dnia i linki są zawsze bez nich, żeby wyniki dało się porównać.
- Każdy poziom wymaga Iskier, sumy punktów ze wszystkich gier i osiągniętej strefy. Im lepszy, tym trudniej.
- `RULES_VERSION` zostaje 8, bo gra bez umiejętności daje identyczny stan co do bitu. Umiejętności są jedną liczbą w stanie gracza i w powtórce. Suma kontrolna uwzględnia je tylko wtedy, gdy są.
- Najszybszy skok ma ten sam limit co sprężyna (41,2 j./s), więc postać nie wylatuje poza ekran.
- Lepsze postacie z własnymi umiejętnościami: w następnym etapie (wybór Damiana).

**Iskry i zapis**
- Zapis trzyma tylko Iskry z gier i misji. Te z osiągnięć wynikają z rekordów, a wydane z posiadanych rzeczy. Dzięki temu import tego samego pliku dwa razy niczego nie podwaja.
- Osiągnięcia nie są zapisywane: rekord nigdy nie spada, więc zawsze da się je policzyć, a stare zaliczają się od razu. Od v0.9.5 liczą się też z sum, misji i zakupów, które także nigdy nie maleją.
- Suma punktów po przejściu z v0.4.1 zaczyna się od rekordu, bo starsze gry nie były sumowane. Lista misji pomija wtedy te banalne dla gracza z takim rekordem.
- Misje i osiągnięcia liczą się też w grach z umiejętnościami. Trening nie daje nic.

**Wyzwania i duch**
- Dzień zmienia się o 00:00 UTC (1:00 zimą, 2:00 latem w Polsce): jedna chwila dla wszystkich, bez ustawień strefy. Gra zaczęta przed zmianą liczy się do swojego dnia.
- Czyste wyniki z wyzwań liczą się też do zwykłych rekordów. To uczciwe wspinaczki od Ulicy.
- Wyzwanie jest po `#` w adresie, więc nie trafia na serwer. Ma sumę kontrolną, która wykrywa ucięty link, a nie oszustwo.
- Duch to jeden blady obraz w kilku pozach, za platformami. Stara gra jest liczona krok po kroku obok obecnej, więc nie trzeba zapisywać jego drogi.

**Podpowiedzi** wiszą w wieży, w luce między piętrami. Platforma nigdy ich nie zasłania, a one jej. Podpowiedź znika, gdy gracz zrobi to, o czym mówi.

**Płynność**
- Pomiar w Chrome wykluczył drobinki i światło lądowania: te same draw calls i do 0,1 ms pracy. Obrazy stref malowały się paskami po 120 wierszy, a rysunki z dużym rozmyciem zajmowały do 13 ms. Teraz wysokość paska dopasowuje się do czasu (cel 1,5 ms).
- Lądowanie ze skokiem tworzyło 10 węzłów dźwięku z 6 zmiennymi parametrami w jednej klatce. Teraz to 4 węzły z gotowym nagraniem. Czy to było przyczyną, pokaże iPhone: panel porównuje głośne i ciche lądowania.
- Wyrównywanie par 25 + 8 ms usunięte, zgodnie z oceną Damiana.

## Poprawki po Etapie 5 (v0.5.1, zasady bez zmian: 8)
**Płynność**
- Pomiar Damiana z 4 gier: lądowania głośne 68 z 903 (75 na 1000), ciche 33 z 501 (66). Różnica 9 przy niepewności ok. 14, więc dźwięk jest wykluczony. Ciche lądowania usunięte.
- Znaleziony błąd gry: w `FixedStep` po każdym kroku zostawało dokładnie 0 ms, więc klatka krótsza o włos nie dostawała kroku, a następna dostawała dwa. W symulacji przy równym 60 Hz działo się to w co trzeciej klatce, a przy spóźnieniach takich jak na iPhonie w 6-30 na 1000. Postać i kamera są interpolowane, ale kończyny, szalik, drobinki i czas reakcji na dotyk stały w miejscu. Teraz zapas stoi w ćwiartce kroku i jest tam łagodnie przyciągany (najwyżej 0,6% tempa).
- To nie wraca wyrównywania klatek, które Damian odrzucił: obraz nadal pokazuje prawdziwy czas każdej klatki. Zmienia się tylko chwila liczenia kroku. Zasady i powtórki liczą kroki, nie milisekundy, więc są bez zmian.
- Reszta (pary 25 + 8 ms) bierze się z Safari, które na ekranie 120 Hz rysuje strony w 60 Hz. Panel sprawdza jeszcze, czy zależy to od pracy gry w poprzedniej klatce.

**Skórki** (uwaga Damiana: za mało efektowne)
- Widowisko to osobny model z samych liczb (`showModel.ts`), z którego rysuje i gra, i sklep. Pula jest stała, nic nie powstaje w trakcie wspinaczki. Koszt: do 2 draw calls i 0,1-0,2 ms.
- Neonowy obrys to powiększone kształty części ciała za całą postacią, więc biegnie wokół sylwetki, a nie wokół każdej kończyny.
- Światła zostają najwyżej 2,7 j. od postaci i nie używają zimnego błękitu (test). Ograniczony ruch wyłącza drobinki i echa, niska jakość zostawia 35% drobinek.
- Nocny wspinacz zostaje skromny, żeby zakup było widać. Ceny skórek bez zmian, bo Damian o nie nie prosił.

**Ceny** (uwaga Damiana: ślady i umiejętności za łatwe)
- Umiejętności razem 7780 → 25 710 Iskier, sumy punktów 3-10 razy wyższe. Ślady razem 1600 → 6750 Iskier i nowe wymogi: strefa oraz suma punktów.
- Wydane Iskry wynikają z posiadanych rzeczy, więc sama podwyżka zabrałaby je wstecz. Dlatego `save.early` pamięta, co kupiono przed v0.5.1, i liczy to po starej cenie. Zapis bez tej listy jest starszy, więc wszystko w nim jest „wcześniejsze”.

## Etap 6: szlif (v0.6.0, zasady bez zmian: 8)
**Postacie** (życzenie Damiana: niekoniecznie neonowe, im droższa, tym ciekawsza, każda z własnym zestawem)
- Cztery postacie są malowane, a nie świecące: papier, kamień, mosiądz, łuski. Mają własne kształty wszystkich części ciała na tym samym szkielecie, ostry jasny obrys zamiast neonu i ruchome dodatki (skrzydła, koła zębate, ogon, krążące głazy).
- Każda zmienia inną część gry: Żuraw opadanie, Golem błędy i podłoże, Sowa czas, Smok lot. Żadna nie powtarza umiejętności ze sklepu.
- Postać to pozycja na liście skórek, więc zapis, kopia i cofnięcie zakupu działają tak samo. W liczbie `perks` stoi nad poziomami umiejętności (od 1024), więc powtórka też ją zna.
- `RULES_VERSION` zostaje 8, a `golden.ts` jest bez zmian: nowe pole stanu `power` nie wchodzi do sumy kontrolnej czystej gry.
- Sowa: zegar w locie zwalnia o połowę, a nie staje, a cofnięcie nakręca się co 150 pięter, nie co 100. W pierwszej wersji dobry bot dochodził 4 razy wyżej, a pasek combo prawie przestał mieć znaczenie. Teraz ma ok. 3,5 raza wyżej bez innych umiejętności, a z kompletem różnica prawie znika.
- Smok: dotknięcie tuż przed lądowaniem to nadal następny skok. Gra liczy, czy stopy zaraz trafią na platformę, i nie marnuje wtedy skrzydeł.
- Postacie ze skrzydłami nie robią salt poniżej combo 100, bo obracające się skrzydła zasłaniałyby krawędzie.
- Nakręcony zegar Sowy poznaje się po ruchu kół, a nie po kolorze.

**Offline**
- Własny mały plik `offline/sw.js`, bez nowych bibliotek. Lista plików z sumami SHA-256 powstaje przy budowaniu.
- Nowa wersja musi mieć wszystkie pliki zgodne z listą. Publikacja złapana w połowie jest odrzucana, a stara wersja gra dalej.
- Przejęcie tylko w menu bez otwartych okien (`view/updates.ts`). Gra, która zacznie się w ostatniej chwili, też nie jest przerywana.
- iOS oddziela pamięć gry z ekranu początkowego, ale magazyn plików offline bywa wspólny z Safari. Dlatego przeglądarka zostawia tam kopię zapisu, a pierwszy start z ekranu początkowego ją wczytuje. Jeśli się nie uda, zostaje eksport i import.

**Dostępność**
- Wysoki kontrast: gruba biała krawędź w czarnej ramce ze słupkami na końcach i przyciemnione tło. Przyciemnienie na całej szerokości jest tylko w tym trybie i nie zmienia zwykłej gry.
- Przegląd informacji w samym kolorze: elementy wieży mają znaki, świecące ściany są grubsze, misje i wymogi mają ✓ i ✗, przełączniki mają słowa.
- Błyski zmierzone klatka po klatce w Chrome (4 sceny, 3600 klatek, obszary po 9% ekranu, próg 10% jasności): najwyżej 2 na sekundę. Przesuwanie się platform nie jest liczone jako błysk.
- Okna przejmują fokus i oddają go po zamknięciu, a to, co pod nimi, jest niedostępne (`view/dialogs.ts`).

**Płynność:** pomiar Damiana (69 i 92 spóźnione na 1000) przy 358 klatkach ma niepewność ok. 16, więc nie dowodzi winy gry. Kodu klatki nie zmieniono. Wiersz panelu jest krótszy.

**Odblokowanie do testów (v0.6.1):** działa na kopii zapisu, której gra nigdy nie zapisuje (`trialSave` w `shop.ts`), a wspinaczki są w trybie `training`. Rekordy, Iskry, misje i posiadane rzeczy zostają bez zmian. Zamknięcie panelu kończy test. Drugi stan, „same postacie”, pozwala ocenić postać bez kupionych umiejętności.

## v0.6.2: rzadsze platformy (zasady 9)
- Odstęp pięter 2 → **2,25** (prośba Damiana), szerokości, `SHIFT` i `MOVE` bez zmian. Pięć pięter wymaga teraz 99% prędkości maksymalnej (było 88%), więc po odbiciu od ściany (90%) wychodzą 4. Progi: 2 piętra 31%, 3 piętra 57%, 4 piętra 79%. Opisy umiejętności „Sprężysty krok” mają nowe liczby: 94, 89 i 84%.
- `SPRING.add` 9,5 (z miejsca 3 piętra), `OWL.jump` 19,2 (z miejsca 2). Najwyższe combo daje 9 pięter, misja „10 pięter jednym skokiem” wymaga więc wybicia od ściany albo postaci.
- Bot (ziarna 1-5, 150 s, bez umiejętności), mediana pięter: przeciętny 186 → 164, dobry 457 → 311. Rozrzut przy 5 ziarnach jest duży.
- `RULES_VERSION` 9: stare powtórki, duchy, linki i lista wspinaczek odpadają. Rekordy, Iskry, misje i zakupy zostają (test na zapisie z v0.6.1, `tests/saveV061.ts`). `golden.ts` nagrane od nowa botem 1/2/5.
- Kawałek filaru ma 4,5 j. zamiast 4 (`PIECE`), bo granice stref wypadają teraz co wielokrotność 22,5. Rysunek jest rozciągnięty o 12,5%.

## v0.6.3: rytm stref, część A (zasady 10)
- Układy stref 1-4 są w `rhythm.ts`, dopalenia i zagrożenia w `events.ts` z osobnym losowaniem. Od 300. piętra wieża jest taka jak w v0.6.2, zwężenie czeka na część B.
- Podmuch i piorun ruszają, gdy gracz pierwszy raz wyląduje na ich piętrze (nie z zegara), więc ostrzeżenie zawsze widać. Naraz działa jedno, a brama strefy je ucisza.
- Wyrwa to `Kind.Gap`, środkowa z trójki na Dachach: 35% trójek (było 50%), bo przeciętny bot spadał o 17%. Z tego samego powodu Dachy mają 3,5-4 j., a kroki na Ulicy 0,5-1,5 j.
- Piorun zabiera połowę czasu, który został, więc sam nie kończy combo. Podmuch 8 j./s², bo przy 6 hamowanie w locie zjadało połowę siły.
- Nowe dopalenie zastępuje trwające. Komin liczy wysokość od swojej platformy, więc daje 4 piętra także złapany w locie, i nie kończy się nad wyrwą.
- `MAX_FLASHES` 3 → 2 (życzenie Damiana), dlatego napis „Wieża” na starcie zapala się 0,3 s później.

## v0.6.4: rytm stref, część B (zasady 11)
- Bez nowych pól stanu: Szron, Meteor i Czarna dziura używają `hazardFloor` i `hazardTicks`. Szron liczy tylko stanie i topnieje po lądowaniu gdzie indziej.
- Magnes łapie do 0,7 j. od krawędzi, dosuwa stopy na platformę i zatrzymuje bieg na zewnątrz, inaczej gracz od razu by zbiegł.
- Gwiezdny pył czeka na użycie jak Ładunek. Kolejność w powietrzu: świecąca ściana, skrzydła Smoka, pył. Tuż przed lądowaniem dotknięcie zostaje następnym skokiem.
- Meteor ostrzega 1,4 s i zeruje tylko prędkość w górę. Czarna dziura działa 2,5 s i 7 j. w górę i w dół. Szeroka platforma i brak ruchu przy wyrwie są teraz sprawdzane testem.
- Szerokości zwężone o 6%, nie 10%: najwięcej wspinaczek kończy się na platformach 2,5 j., więc ubyło szerokich, a nie przybyło wąskich. Zagrożenia prawie nie zmieniają wyniku bota.
- Poza czasem Szron jest pierwszy, bo jest najłagodniejszy. Granicę 15% liczę na 300 ziarnach.

## v0.6.5: stabilność, grzanie, Iskry (zasady 11 bez zmian)
- **Powrót do menu:** nowa wersja przeładowywała stronę zaraz po wyjściu z gry i gasiła konsolę (odtworzone w Chrome). Teraz czeka minutę po grze, a przy włączonej konsoli lub teście na przycisk „Wczytaj nową wersję”. „Wróć do szyldu” po upadku działa po 1 s (było 0,4 s).
- **Czarna skrzynka** (`blackBox.ts`, osobny klucz, 12 zdarzeń, poniżej 2 KB, zapis co 10 s gry i przy zdarzeniach). Ukrycie strony to `asleep`, zamknięcie `normal`, brak pożegnania `sudden`.
- **Pamięć:** płótna obrazów są zmniejszane zaraz po wysłaniu do karty (`shed`), bo po utracie grafiki i tak wszystko rysuje się od nowa. Wyjątek: szum nieba (`keep`). Zmiana jakości przychodzi 0,9 s po upadku.
- **Tempo rysowania** (`pace.ts`): menu i koniec 30 klatek, pauza 2, gra tyle co ekran. Niebo co 2 kroki, bo między krokami zmienia się średnio o mniej niż 0,5 poziomu z 255. Obniżenie gry ze 120 do 60 klatek widać, więc jest w przełączniku „Oszczędzanie baterii” (domyślnie wyłączony).
- **Dźwięk:** gra tylko bieżąca piosenka, po 10 s pauzy dźwięk zasypia. Zapis co 5 s zostaje: ok. 5 KB i 0,04 ms przy 900 piętrach.
- **Iskry:** premie po 50. Zapis pamięta ostatni opłacony dzień i płaci tylko za późniejszy, import bierze późniejszy z obu, więc zegar, plik i przeładowanie nic nie dają. Premia dnia wymaga upadku, a nie wyjścia z gry. Osiągnięcia bez zmian, bo liczą się wstecz.

## v0.6.6: szerszy tor, pełny ekran, filary (zasady 12)
- **Tor 10 → 11 j.** Układy liczą położenie od ścian (`beside`, `TOWER.width`), więc korzystają z całej szerokości. Samo przesunięcie dało botom 92 i 410 pięter, więc trudność wyrównały odstępy i szerokość: Ulica 5,5 j., Dachy +0,5, Chmury do 4,5, Burza do 3,5, Zorza 3,5-4. Fizyka bez zmian.
- `inner` w `rhythm.ts` trzyma ostatnią platformę przed dużym krokiem co najmniej 2,5 j. od ściany, inaczej krok przekracza `SHIFT_MOST`. Dziura jest zawsze 2 j. od ściany.
- **Obraz:** `play` sięga od góry ekranu do paska gestów, `VIEW_HEIGHT` to już tylko najmniejszy widok, a prawdziwą wysokość ma `layout.tall`. Liczba platform i numerów w puli wynika z niej (`slotsFor`, `labelsFor`).
- Pod linią upadku drugie okno kamery pokazuje samo tło, tor i filary, przyciemnione o 55%. Platformy ucina kamera, więc nic pod linią nie wygląda na miejsce do stania. W Safari drugiego okna nie ma. Obrazy, które stoją na dolnej krawędzi, mają pod paskiem odbicie.
- **Filary:** przerobione wszystkie 8, bo każdy był ucięty w połowie. Wzór mieści się w 0,41 j. przy ścianie, reszta z 0,95 j. jest gładka i widać ją tylko na szerszych ekranach. Kawałki toru stoją na całych pikselach, co usunęło cienkie linie na łączeniach.
- **Jakość:** `QualityTuner.save` pomija klatki z oszczędzania baterii i zeruje pomiar po każdym przełączeniu.

## v0.7.0: Hopvolt
- **Nazwa:** Hopvolt, bo „Neon Jumper” istnieje już w App Store. Stare klucze `localStorage`, pole `game` w kopii, magazyn offline i adres zostają na zawsze: inaczej gracze straciliby zapis albo dostęp.
- **Bez balona z gumy:** Damian odrzucił go na projekcie. Zamiast niego iskra, spójna z nazwą i błyskawicą w logo.
- **Jednostki ekranu startowego:** 402 na szerokość, wspólne dla obrazu (`stageOf`) i strony (`--k` w `style.css`), więc przyciski i rysunek zawsze pasują. Zmiana wysokości przycisków wymaga zmiany w obu miejscach.
- **Błyskawica w logo:** 3 obrazy prądu przenikają się bez przerwy, więc nic nie błyska. Mocniejsze wyładowanie co 2-4 s pyta `FlashGuard`. Wszystko jest wypalone wcześniej, w grze nic się nie rysuje od nowa.
- **Odliczanie 3-2-1 przed grą zostaje:** wersja ze startem od razu była w v0.7.0, Damian ją odrzucił.
- **Osobne atlasy `start-base` i `start-light`:** ekran startowy leży przez chwilę na wieży, więc nie może dzielić z nią tekstur. Atlasy gry powstają już w menu, żeby GRAJ reagował szybko.
- **Kolory Midnight** są inne tylko na ekranie startowym. Postacie są tam 2 razy większe niż w wieży (3 razy było za dużo), a szersze od nocnego wspinacza jeszcze trochę mniejsze.
- **Menu:** 60 klatek przez 15 s od wejścia lub dotknięcia, potem 30. Z oszczędzaniem baterii i ograniczonym ruchem zawsze 30.

## v0.7.2: poprawki po testach (zasady 12 bez zmian)
- **120 klatek zostaje domyślnie dla wszystkich.** Damian odrzucił 60 jako ustawienie startowe innych graczy, sam zrobi osobne testy grzania. Zapis bez pola `fast` idzie za `FULL_RATE`.
- Klatki z limitem 60 liczą się do automatu jakości (inaczej niż przy oszczędzaniu baterii), a każde przełączenie zeruje pomiar.
- `playback` zatrzymuje muzykę z innych aplikacji, więc gra prosi o niego tylko wtedy, gdy sama ma włączoną muzykę lub efekty.
- `position: fixed` zostaje: większa wysokość `html` ma wydłużyć samą stronę. Zmiany paska stanu nie ruszam bez zgody Damiana, bo wymaga ponownego dodania ikony i eksportu zapisu.

## v0.8.0: Glitch i Infinity (zasady 13)
- **CTRL+Z tylko w co czwartej fali** (10 na strefę), między nimi dopalenia wcześniejszych stref. W każdej fali przeciętny bot dochodził z 1500 do 2500 w 89% gier (na starych zasadach 14%), teraz w 16%.
- CTRL+Z to osobne pole `undo`, więc nie znika, gdy gracz weźmie inne dopalenie. Działa po cofnięciu sowy, a przed liną. Suma kontrolna liczy je dopiero po użyciu, więc wzorce z v0.6.6 nadal pasują.
- **Bug:** platforma (`shift`) zostaje w nowym miejscu, aż zniknie pod widokiem, więc nikt nie widzi powrotu. Skacze 2-4 j., tylko tam, gdzie sąsiednie platformy są nadal w zasięgu. Nigdy platforma krucha, ruchoma ani z dopaleniem.
- **Supernova** liczy podwójnie tylko skoki, które przedłużają combo. Przeciętny bot od 2500: mediana combo 93 → 140, premia za combo ok. 2 razy większa. Zostaje, bo dotyczy tylko Infinity.
- **Eclipse** niczego nie zmienia w zasadach. Postać i dopalenia zostają widoczne, przyciemnienie wchodzi 0,4 s, więc to nie jest błysk.
- Zwężenie zawsze o całe jednostki: środek platformy i odstępy zostają bez zmian.
- Wieża na ekranie startowym ma niższe piętra (0,176 zamiast 0,197), żeby zmieściło się 10 stref.

## v0.8.1: wygląd Glitch i Infinity, równe klatki (zasady 13)
- **Projekt A** wybrał Damian (27.12.2026) spośród trzech. Platformy specjalne w obu strefach zostają takie jak wszędzie, pocięte i kryształowe są tylko zwykłe, więc psucia nie da się pomylić z kruchą platformą. Kontur Buga jest jedyną różową ramką.
- **Obrazy na szerokość, nie połówki:** pocięta platforma nie jest symetryczna, a kryształy rosną ku środkowi. Szerokości od 1500 są policzone (`DEEP_WIDTHS`), nieznana dostaje zwykłą płytę, pilnuje tego test.
- **Klatki liczone w odświeżeniach:** czasy z przeglądarki są za nierówne. Od v0.8.2 także ruch gry liczy się w odświeżeniach, a częstotliwość przyciąga się do 60, 80, 90, 120 lub 144 Hz. Gdy telefon sam zejdzie do 80 Hz, rysuje się wszystko, bo co drugie dałoby 40.
- **Pamięć:** wielka nazwa strefy tylko jedna naraz, nieba tylko dla obecnej, następnej i startowej strefy. Programy cieniowania zostają w karcie, więc ponowne zrobienie nieba nic nie kosztuje.

## v0.9.0: bicie zegara, umiejętności osobno (zasady 14)
- **Bot nauczony skrzydeł:** dotąd Smok był mierzony bez drugiego skoku i wychodził słabszy od Golema, więc warunek „Sowa między Golemem a Smokiem” nie miał sensu. Stary punkt wyjścia (Sowa 230, Smok 47) dotyczył przeciętnego bota z kompletem umiejętności.
- **Siła wybicia 41,2 = `SPRING.most`:** już pierwsza próba dała miejsce między Golemem a Smokiem, więc bez zmiany kamery. Przy najdłuższym combo i pełnym biegu zwykły skok jest prawie tak samo wysoki, bicie pomaga najbardziej z krótkiego rozbiegu.
- **Światła na obręczy, nie sama wskazówka:** wskazówkę zasłania ciało. Tarcza stoi prosto także w salcie. Światła działają też przy ograniczonym ruchu.
- **Prezenty (`gifts`) zamiast poprawki w `gathered`:** kopia zapisu bierze wyższe z obu stron, a suma dopisana do Sparks mogłaby policzyć się dwa razy.
- **Kropka przy sklepie i „Następny zakup” patrzą na wybraną postać.** Umiejętności pozostałych pojawiają się dopiero, gdy nie ma nic innego, bo przy pięciu postaciach zawsze byłoby coś taniego.
- Podstawowa postać nazywa się Midnight, jak jej pierwsza skórka. W sklepie widać ją w założonej skórce, a „Wybierz” zakłada Midnight. Pamiętanie skórki osobno dla każdej postaci jest w 8D.

## v0.9.1: skórki postaci (zasady 14)
- **Skórka postaci to osobne pole, nie pozycja na `SKINS`:** moce biorą się z `save.skin`, więc skórka nie może ich ruszyć.
- **W zakładce skórek wybór postaci jak przy umiejętnościach.** Pierwsza karta to wygląd podstawowy. „Załóż” i „Kup” od razu wybierają też tę postać, tak jak zakup postaci.
- **Kopia zapisu:** posiadane skórki łączą się z obu stron. O tym, co postać nosi, decyduje plik, jeśli ją zna.
- **Skórki Midnight liczą się do kropki i „Następnego zakupu” tylko, gdy Midnight jest wybrana,** tak samo jak skórki pozostałych postaci. Przy skórce zawsze stoi w nawiasie, czyja jest.

## v0.9.2: poprawki po v0.9.1 (zasady 15)
- **Umiejętności zawsze działają (Damian):** pola `boost` nie ma już w zapisie. `records` i `boosted` zostają osobno, gra pokazuje `bestOf`, a premia za rekord liczy się od niego.
- **Wspinaczka z listy ma te same umiejętności co wtedy,** żeby wyścig z duchem był równy, i widać postać, która wtedy się wspinała (`lookFor`). `DuelBest.perks` oddziela ją od linku znajomego na tej samej wieży.
- **Ratunek kończy combo (Damian):** `lastFloor` = -1 aż do lądowania, bez nowego pola w stanie, więc suma kontrolna gier bez ratunku się nie zmienia. Wzorce z zasad 13 z kompletem umiejętności miały ratunki, więc zastąpiły je gry bez Second Chance nagrane na zasadach 14 (`tests/rules13.test.ts`).
- Wyrzut po ratunku nie liczy się w misjach jako skok, także przy CTRL+Z.
- **Przewodnik i galeria mają wspólne teksty,** liczby biorą się z `config.ts`. Test porównuje przewodnik z prawdziwą wieżą.
- **Cloud Nine i Voltage:** `steady` w `ZoneSpec`, przejście między tempami trwa 2 s.
- **Życia w Etapie 9 (Damian):** z reklamami do 3 od początku, każde za reklamę; bez reklam do kupienia. Zastępuje „Bez drugiego życia za film”. Pytania są w `PLAN.md`.
- **Przyciski: „Soczewka” (Damian, 29.12.2026)** z trzech szkiców. Wypalone jest tylko szkło, znak i gałka, światło po wciśnięciu to gotowa poświata z atlasu świateł, więc pamięci nie przybywa.

## v0.9.3: Mistrzostwo postaci (zasady 15)
- **Damian (29.12.2026):** ulepszenie dla wszystkich pięciu postaci. Skórki nadal nie dają mocy, najlepsza dostaje tylko dodatkowy efekt.
- **Smok +30%, nie +15%:** przy +15% mediana bota prawie się nie ruszyła (2725 → 2772 na 45 wieżach).
- **Mossy 3 potknięcia, nie 2:** dwa dawały 1035 → 1139, za blisko Midnight.
- **Origami unosi się, zamiast szybować wolniej:** wolniejsze opadanie i szybszy lot na boki pogarszały wynik bota (921 → 808), sam zatrzymany pasek combo nic nie zmieniał. Naciśnięcie tuż przed lądowaniem to nadal następny skok.
- **Ratunek zachowujący combo odrzucony:** połowa combo nic nie dawała botowi.
- **Mistrzostwo bez zniżki 20%,** bo każde ma własną cenę. Wymaga tylko strefy.
- Bot umie szybować, gdy ma `glide: true`. Bez tego gra jak dawniej, żeby stare wzorce pasowały.

## v0.9.4: reakcja na skok i rytm klatek (zasady 15)
- **`RECALL` w `perks` zamiast zasad 16:** nowe gry Smokiem mają znacznik, a gry bez niego liczą się co do kroku jak dotąd. Lista wspinaczek, duchy, linki i przerwane gry zostają. Stara wspinaczka Smokiem wybrana z listy gra się więc po staremu, żeby wyścig z duchem był równy.
- **Naciśnięcie czeka, a nie działa od razu:** machnięcie ustawia prędkość 20 lub 26 j./s, więc przy szybszym wznoszeniu nic by nie dało albo by hamowało.
- **Pamięć to ten sam `buffer`,** tylko się nie kończy, więc stan gracza nie ma nowego pola. Gwiezdny pył u Smoka działa tak samo. U pozostałych postaci pył zostaje po staremu.
- **Trzy czwarte kroku w zapasie tylko przy klatkach liczonych w odświeżeniach.** Po zgubionym odświeżeniu zegar wraca tam najwyżej 0,6% szybciej.
- **Wywołanie bez własnego odświeżenia** jest możliwe tylko w trzech wywołaniach po zgubionym, bo pojedyncze czasy są za nierówne, żeby z nich wnioskować.

## v0.9.6: wymogi (zasady 15)
- **`earlyHeroes` osobno od `early`:** brak `early` oznacza zapis sprzed v0.5.1, a brak `earlyHeroes` sprzed v0.9.6, więc jednej listy nie dałoby się odróżnić.

## v0.9.8: sterowanie w locie (zasady 16)
- **Łagodniejszy wariant z dwóch:** oba mieszczą się w limicie Damiana (+25% dla Midnight, wyszło +15% i +17%), a ma być „trochę” szybciej. Przy wariancie 2 podmuch i czarna dziura zabierałyby przy spadaniu już tylko 36-41% rozpędzania, przy wybranym 44-50%, w v0.9.7 było 67-75%.
- **Osobne rozpędzanie w powietrzu** (`airAcceleration`, `fallAcceleration`): `acceleration` jest wspólne z ziemią i z premią za combo.
- **Spadanie to `vy < 0`,** bez progu i bez płynnego przejścia. Różnica 3-8 j./s² na szczycie skoku nie tworzy szarpnięcia, bo zmienia się przyspieszenie, a nie prędkość.
- **Origami i Draco też szybciej,** o tyle, żeby przewaga nad resztą została: zawracanie Origami o ok. 55%, rozpędzanie Draco o 55-67%.
- **Zasady 16, a nie znacznik w `perks`:** znacznik był dobry dla samego Smoka, a tu zmienia się każda gra.
- **Wzorce nagrane od nowa** dopiero po sprawdzeniu, że nowy kod ze starymi liczbami daje w 300 grach wszystkich postaci to samo co v0.9.7. Dawne `rules13.test.ts` to teraz `rules16.test.ts`.
- **Etap 8J ma numer v0.9.8,** bo v0.9.7 zajął w międzyczasie Etap 8K.

## v0.9.9: postacie od nowa (zasady 17)
- **Premia „Na start” zamiast darmowych poziomów umiejętności:** każdy kupiony poziom dalej coś daje.
- **Dodatkowe życie dla każdej kupionej postaci:** bez niego sama premia prawie nie pomagała, bo jeden błąd kończył grę.
- **Uniesienie Origami zostaje w Mistrzostwie:** dane od początku pogarszało wynik bota (719 → 520 przy uniesieniu 14).
- **Mistrzostwo Mossy i Draco z życiem:** same potknięcia i mocniejsze skrzydła nic już botowi nie dawały.
- **Combo zachowuje tylko pierwszy ratunek (Damian),** zmienia decyzję z v0.9.2. CTRL+Z nadal kończy combo.
- `tests/rules17.test.ts` liczy najwyżej 5 minut wspinaczki, bo gry są dłuższe.

## v0.9.10: płynność przy 60 klatkach (zasady 17)
- **Pomiar nie może przeszkadzać w tym, co mierzy:** w czasie wspinaczki panel tylko liczy, tekst pojawia się w pauzie i po upadku.
- **`Picture.finish`** jest dla efektów, które potrzebują całego obrazu (`tear`, szkło). Gdy ktoś dojdzie do bramy przed końcem malowania, nazwa kończy się od razu, tak jak wcześniej.
- Pomiary w Chrome z zatrzymanym `performance.now` psują dobieranie pasków w `PictureStore`: zegar musi iść w trakcie klatki.

## v0.9.11: malowanie w osobnym wątku (zasady 17)
- **Piksele, nie `ImageBitmap`:** w Safari obraz z płótna wraca przez proces graficzny i wgranie go do WebGL też zatrzymuje stronę. Zwykła tablica bajtów, już odwrócona i przemnożona przez alfę, tylko się kopiuje.
- **Cierpliwość wątku liczy tylko czas działania gry,** żeby noc w kieszeni nie wyłączyła go na stałe.
- Przed samą wspinaczką (`finish`) gra dalej maluje sama, bo nie ma czasu czekać.

## v0.9.14: postacie bez życia, wyższe wymogi (zasady 18)
- **Dodatkowe życia tylko z Second Chance i CTRL+Z** (Damian, 31.12.2026). Premie „Na start” nie rosną w zamian: kolejność postaci zostaje i bez tego.
- **Druga lista cen, `midHeroes`:** wydane Iskry liczą się z posiadanych rzeczy, więc sama zmiana cen zabrałaby je graczom. Zapis bez tej listy jest z v0.9.13 lub starszy: kto nie jest w `earlyHeroes`, trafia do niej. Przy łączeniu kopii liczy się najniższa cena.
- Fossil ma combo 2000, bo skórka musi wymagać więcej niż jej postać (Draco: 1500).
