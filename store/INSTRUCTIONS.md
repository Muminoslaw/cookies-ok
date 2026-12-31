# Cookies OK w sklepach

- Edge: `edge.md`
- Chrome: `chrome.md`
- Teksty do pól: `fields.md`, opisy: `descriptions.md`
- Gotowe zestawy dla obu sklepów buduje `store/kit.sh` (do `dist/`).

## Firefox
1. Zaloguj się na [addons.mozilla.org/developers](https://addons.mozilla.org/developers/) i wybierz **Submit a New Add-on → On this site**.
2. Wgraj `firefox/cookies-ok.zip`. To inna paczka niż dla Edge. Zaznacz tylko Firefox na komputer, bez Androida.
3. Na pytanie o kod źródłowy odpowiedz **Yes** i wgraj `cookies-ok-source-<wersja>.zip`.
4. Opis z `descriptions.md` (ze zdaniem z sekcji „Tylko Firefox”), licencja **GNU General Public License v3.0**, link do polityki prywatności, adres kontaktowy i obrazki.
5. W **Notes to Reviewer** wklej „Notes for certification” i dopisek dla Mozilli.

**Dopisek dla Mozilli:** Code is bundled with esbuild and not minified. Build with `npm ci && npm run build`; the result is `dist/firefox`. Third-party parts and their sources are listed in README.md. "Remove empty ad spaces" is off by default in the Firefox version and has to be turned on by the user.

## Późniejsze wersje
Do każdego sklepu wgrywasz nową paczkę z wyższym numerem wersji, a użytkownicy dostają ją automatycznie. Kod na `main` musi odpowiadać wydanej wersji (GPL-3.0).
