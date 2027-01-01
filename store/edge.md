# Cookies OK w Microsoft Edge Add-ons: kroki dla Fafika

**Opłata:** 0. **Konto:** istniejące konto Individual, to samo co dla SoundHop. **Sprawdzanie:** do 7 dni roboczych. Wtyczka jest darmowa, bez zakupów.

W dokumentacji Edge nie ma pytania o status tradera przy wtyczce. Jeśli Partner Center o niego zapyta, odpowiada właściciel.

@BEFORE@
## Wysyłanie
4. [Partner Center](https://partner.microsoft.com/dashboard/microsoftedge/overview) → **Create new extension** → wgraj `cookies-ok-store-@VERSION@.zip`. Nie rozpakowuj go i nie używaj `cookies-ok.zip` z GitHuba: ma dodatkowy folder nadrzędny.
5. **Availability:** Visibility **Hidden** (widzi tylko ktoś z linkiem), rynki bez zmian. **Save & Continue**.
6. **Properties:** Category **Productivity**. Website: `https://github.com/Muminoslaw/cookies-ok`. Support contact detail: `https://github.com/Muminoslaw/cookies-ok/issues`. Mature content: niezaznaczone.
7. **Privacy:** wklej teksty z `fields.md`: single purpose, uzasadnienie każdego uprawnienia, remote code **No**. Nie zaznaczaj żadnych zbieranych danych, potwierdź oświadczenia, wklej link do polityki.
8. **Store listings:** kolejno English, Polski, Deutsch, Español, Français, Italiano. W każdym języku: opis i Search terms z `descriptions.md`, logo `images/logo-300.png`, trzy obrazki z tym samym skrótem języka. Kafelki `tile-440x280.png` i `tile-1400x560.png` są nieobowiązkowe. Nazwa i krótki opis biorą się z paczki.
9. Sprawdź, czy każdy język ma status **Complete**, i zapisz szkic. **Tu się zatrzymaj.**
10. **Właściciel:** przegląda szkic i mówi „publikuj” (albo klika sam). Dopiero wtedy **Publish** → w „Notes for certification” wklej tekst z `fields.md` → **Publish**.
11. Po przyjęciu: zainstaluj z linku, sprawdź jedną stronę z banerem i usuń starą, ręcznie wgraną kopię, żeby nie działały dwie naraz. Ustawienia starej kopii nie przechodzą do nowej.
12. Za zgodą właściciela zmień Visibility na **Public**.

## Gdy odrzucą
- **Nazwa podobna do innej (zasada 1.1.2):** nie zmieniaj nic na własną rękę, przekaż treść odmowy właścicielowi i Claude.
- **Więcej niż jeden cel (1.1.1):** Claude wyłączy domyślnie „Usuwaj puste miejsca po reklamach” albo usunie tę funkcję z wersji sklepowej.
