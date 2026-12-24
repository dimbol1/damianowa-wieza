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
