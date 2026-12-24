# Damianowa Wieża

Neonowa gra zręcznościowa na telefon (pionowo, w przeglądarce). Phaser 4, TypeScript, Vite.

## Uruchomienie na komputerze
1. Zainstaluj Node.js 22.12 lub nowszy: https://nodejs.org
2. W folderze gry: `npm install`, potem `npm run dev`.
3. Telefon w tej samej sieci Wi-Fi: `npm run dev -- --host` i adres „Network” z terminala.

`npm test` uruchamia testy, `npm run build` tworzy gotową stronę w `dist/`.

## GitHub i publikacja
1. Załóż konto na https://github.com i utwórz **puste, publiczne** repozytorium `damianowa-wieza` (bez README).
2. Wyślij pliki, będąc w folderze gry:
   ```
   git init -b main
   git add .
   git commit -m "Etap 0"
   git remote add origin https://github.com/TWOJA_NAZWA/damianowa-wieza.git
   git push -u origin main
   ```
3. W repozytorium: Settings → Pages → Source: **GitHub Actions**.
4. Actions → „Publikacja gry” → Run workflow. Kolejne zmiany publikują się same po każdym `push`.
5. Adres gry: `https://TWOJA_NAZWA.github.io/damianowa-wieza/`

Repozytorium jest publiczne: nie wkładaj do niego haseł ani kluczy.

**Inny hosting:** `npm run build` i wgraj zawartość folderu `dist/`. Ścieżki są względne, więc podkatalog też działa. Hosting musi mieć HTTPS.

## Na ekranie początkowym iPhone'a
Safari → Udostępnij → Do ekranu początkowego. Tryb offline dojdzie w Etapie 6.

## Diagnostyka
Pięć szybkich dotknięć numeru wersji na ekranie startowym albo F3.
