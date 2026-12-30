# Cookies OK w sklepach: krok po kroku

Kolejność: **Edge**, potem **Firefox** (oba bezpłatne), na końcu **Chrome** (jednorazowa opłata). Możesz poprzestać na Edge i resztę zrobić kiedy indziej.

## Zanim zaczniesz
- [ ] **GitHub:** utwórz publiczne repozytorium o nazwie `cookies-ok` i wgraj do niego oba pliki z folderu `github`, tak jak przy `soundhop-privacy`. Kod musi być publiczny, bo użyte listy są na licencji GPL-3.0.
- [ ] W tym repozytorium: **Settings → Pages → Deploy from a branch → main → Save**. Po chwili polityka prywatności będzie pod adresem https://muminoslaw.github.io/cookies-ok/privacy-policy.html. Sprawdź, czy się otwiera.
- [ ] **Kontakt:** przygotuj adres e-mail dla użytkowników. Polityka prywatności na niego wskazuje, a w sklepie będzie publiczny.
- [ ] **Konto Edge:** załóż bezpłatne konto **Individual** w [Partner Center](https://partner.microsoft.com/dashboard/microsoftedge/public/login). To samo konto wystarczy dla SoundHop.

## 1. Edge
1. **Create new extension** i wgraj `cookies-ok.zip` z głównego folderu. Nie rozpakowuj go.
2. **Availability:** na początek **Hidden** (widzi tylko ktoś z linkiem), potem **Public**.
3. **Properties:** kategoria **Productivity**. W **Support contact detail** wpisz adres kontaktowy.
4. **Privacy:** wklej teksty z sekcji „Privacy” niżej i link do polityki.
5. **Store listings:** dla każdego języka wklej opis i „Search terms” z `descriptions.md`, dodaj `images/logo-300.png` i 3 obrazki z tym samym skrótem języka. Kafelki `tile-440x280.png` i `tile-1400x560.png` są nieobowiązkowe.
6. **Publish**, wklej „Notes for certification” i jeszcze raz **Publish**. Sprawdzanie trwa do 7 dni roboczych.

## 2. Firefox
1. Zaloguj się na [addons.mozilla.org/developers](https://addons.mozilla.org/developers/) i wybierz **Submit a New Add-on → On this site**.
2. Wgraj `firefox/cookies-ok.zip`. To inna paczka niż dla Edge. Zaznacz tylko Firefox na komputer, bez Androida.
3. Na pytanie o kod źródłowy odpowiedz **Yes** i wgraj `github/cookies-ok-source.zip`.
4. Opis z `descriptions.md` (ze zdaniem z sekcji „Tylko Firefox”), licencja **GNU General Public License v3.0**, link do polityki prywatności, adres kontaktowy i obrazki.
5. W **Notes to Reviewer** wklej „Notes for certification” i dopisek dla Mozilli.

## 3. Chrome (działa też w Brave i Vivaldi)
1. Zarejestruj się w [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole). Rejestracja jest płatna jednorazowo (dotąd 5 USD), a konto Google musi mieć weryfikację dwuetapową.
2. **New item** i wgraj `cookies-ok.zip` z głównego folderu, tę samą paczkę co dla Edge.
3. **Store listing:** opisy, 3 obrazki na język i `tile-440x280.png`. Ikona bierze się z paczki.
4. **Privacy practices:** te same teksty co dla Edge i link do polityki.
5. Google pyta, czy jesteś „trader” (sprzedawcą). To Twoja deklaracja: „non-trader” oznacza, że nie publikujesz w ramach działalności gospodarczej.
6. **Distribution:** na początek **Unlisted**, potem **Public**. Wtyczki z dostępem do wszystkich stron bywają sprawdzane dłużej.

Opera ma osobny sklep, ale przyjmie tę samą paczkę co Chrome. Użytkownicy Opery mogą też instalować wtyczki prosto ze sklepu Chrome, więc osobne wydanie nie jest konieczne.

## Privacy (wklej po angielsku)
**Single purpose:** Cookies OK keeps web pages free of cookie consent banners and of the related overlays and empty placeholders that get in the way of reading.

**storage:** Saves the user's settings locally: on/off switches, sites where the extension is turned off, language and the number of accepted banners.
**scripting:** Adds the bundled styles that hide consent banners and runs bundled functions that accept a banner through the page's own consent tool.
**declarativeNetRequestWithHostAccess:** Blocks consent and "turn off your ad blocker" scripts from a list included in the package, and stops blocking on sites where the user turned the extension off.
**Host permissions (all http and https sites) and content script:** Cookie banners can appear on any site. The extension has to look for the banner and press its accept button on the page. Page content is processed on the device and is never stored or sent.

**Remote code:** No.
**Data usage:** nie zaznaczaj żadnych zbieranych danych, bo wtyczka ich nie zbiera. Potwierdź oświadczenia pod spodem.
**Privacy policy URL:** https://muminoslaw.github.io/cookies-ok/privacy-policy.html

## Notes for certification (wklej po angielsku)
No account or setup is needed.
1. Install the extension and open a news site that shows a cookie banner to visitors from the EU, in a profile without cookies. The banner is accepted or hidden automatically, and a green check mark appears on the toolbar icon when a banner was accepted.
2. Click the toolbar icon to switch the extension off everywhere or only on the current site, to switch the removal of empty ad spaces, or to change the language.
3. To compare, turn off "Run on this site", clear the site's cookies and reload: the banner is back.
The extension accepts cookies on the user's behalf, which is stated in the description and the privacy policy. It never presses buttons that buy or subscribe. It does not work on the new tab page and other pages the browser closes to extensions; the popup says so there. In Microsoft Edge a small window explains this on the new tab page until the user presses OK. It makes no network requests of its own, and all rules are included in the package.

**Dopisek dla Mozilli:** Code is bundled with esbuild and not minified. Build with `npm ci && npm run build`; the result is `dist/firefox`. Third-party parts and their sources are listed in README.md. "Remove empty ad spaces" is off by default in the Firefox version and has to be turned on by the user.

## Późniejsze wersje
Do każdego sklepu wgrywasz nową paczkę z wyższym numerem wersji, a użytkownicy dostają ją automatycznie. Podmień też `cookies-ok-source.zip` w repozytorium, żeby kod odpowiadał wydanej wersji.
