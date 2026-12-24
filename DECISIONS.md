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
- Przerwana gra zapisuje się co 2 s, przy pauzie i przy wyjściu. Po przeładowaniu strony wraca zapauzowana (do 60 minut).
- Nie używać `roundRect`: brak w Safari 15.

## Etap 1: ruch
- Prędkość skoku 14 + **1,35** × prędkość (było 1,2). 5 pięter wymaga teraz 88% prędkości maksymalnej zamiast 99%, a po odbiciu od ściany z pełnej prędkości (90%) nadal wystarcza. Progi: 2 piętra 24%, 3 piętra 49%, 4 piętra 70%. Sześć pięter jest nieosiągalne.
- Hamowanie i zawracanie (brak w specyfikacji): puszczenie 20 na ziemi i 3 w powietrzu, przeciwny kierunek 32 i 24 j./s². W powietrzu pęd prawie się utrzymuje.
- Po odbiciu od ściany przez 0,15 s kciuk może jeszcze wskazywać ścianę bez utraty prędkości. Kontakt wolniejszy niż 2 j./s tylko zatrzymuje.
- Jedno dotknięcie = jeden skok (potwierdzone przez Damiana). Przytrzymanie nie powtarza skoku i nie zmienia jego wysokości.
- Kamera jest w core, bo jej dolna krawędź decyduje o upadku, więc musi być deterministyczna. Tylko się wznosi. Postać stoi 6,5 j. nad krawędzią (nad kciukami), a w locie kamera rusza dopiero, gdy stopy są 13 j. nad nią. Z najwyższego skoku zawsze da się wrócić na to samo piętro.
- Upadek zaczyna od razu tę samą wieżę (łatwiej porównać sterowanie). Nowa wieża powstaje po wejściu z szyldu.
- Sterowanie A: środek podąża za kciukiem (najwyżej 20 px za nim), więc zmiana kierunku to zawsze ok. 27 px, a nie droga do punktu startu.
- Sterowanie B: aktywna jest cała połowa ekranu, nie tylko narysowane kółka. Kciuk może przejechać z przycisku na przycisk.
- Tryb dla leworęcznych zamienia połowy ekranu, ale „lewo” zostaje po lewej.
- Wybór Damiana: domyślnie A, B zostaje do włączenia w menu (szyld i pauza). Przycisk A/B w trakcie gry usunięty.
- Obszar poza wspólnym wycinkiem 9:16 jest zasłonięty ciemnością: większy ekran nie pokazuje więcej wieży.
