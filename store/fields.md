# Teksty do pól Privacy i dla recenzenta

## Privacy (wklej po angielsku)
**Single purpose:** Cookies OK keeps web pages free of cookie consent banners and of the "turn off your ad blocker" windows and empty ad boxes that get in the way of reading.

**storage:** Saves the user's settings locally: on/off switches, sites where the extension is turned off, language and the number of accepted banners.
**scripting:** Adds the bundled styles that hide consent banners and runs bundled functions that accept a banner through the page's own consent tool.
**declarativeNetRequestWithHostAccess:** Blocks consent and "turn off your ad blocker" scripts from a list included in the package, and stops blocking on sites where the user turned the extension off.
**Host permissions (all http and https sites) and content script:** Cookie banners can appear on any site. The extension has to look for the banner and press its accept button on the page. It also collapses boxes that a page reserved for ads and left empty; the user can switch this off. Page content is processed on the device and is never stored or sent.

**Remote code:** No.
**Data usage:** nie zaznaczaj żadnych zbieranych danych, bo wtyczka ich nie zbiera. Potwierdź oświadczenia pod spodem.
**Privacy policy URL:** https://muminoslaw.github.io/cookies-ok/privacy-policy.html

## Notes for certification (Edge) / Test instructions (Chrome), po angielsku
No account or setup is needed.
1. Install the extension and open a news site that shows a cookie banner to visitors from the EU, in a profile without cookies. The banner is accepted or hidden automatically, and a green check mark appears on the toolbar icon when a banner was accepted.
2. Click the toolbar icon to switch the extension off everywhere or only on the current site, to switch the removal of empty ad spaces, or to change the language.
3. To compare, turn off "Run on this site", clear the site's cookies and reload: the banner is back.
The extension accepts cookies on the user's behalf, which is stated in the description and the privacy policy. It never presses buttons that buy or subscribe. It does not work on the new tab page and other pages the browser closes to extensions; the popup says so there. In Microsoft Edge a small window explains this on the new tab page until the user presses OK. It makes no network requests of its own, and all rules are included in the package.
