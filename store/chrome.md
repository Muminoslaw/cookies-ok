# Cookies OK w Chrome Web Store: kroki dla Fafika

**Opłata:** 5 USD, jednorazowo za konto (nie za wtyczkę), więc konto wystarczy na kilka darmowych wtyczek. **Sprawdzanie:** zwykle kilka dni, czasem kilka tygodni. Nowe konto i dostęp do wszystkich stron wydłużają je.

@BEFORE@
## Konto (robi właściciel osobiście)
4. **Właściciel:** wybiera konto Google dla wydawcy. Adresu e-mail tego konta wydawcy nie da się później zmienić. Lepiej osobne konto niż prywatne.
5. **Właściciel:** włącza na nim weryfikację dwuetapową. Bez niej Google nie pozwala publikować.
6. **Właściciel:** na https://chrome.google.com/webstore/devconsole akceptuje umowę i zasady, płaci 5 USD kartą. Karty i haseł nie podaje Fafikowi ani w czacie.
7. **Właściciel:** podaje nazwę wydawcy, potwierdza e-mail kontaktowy i sam składa oświadczenie **trader / non-trader**. Cookies OK jest i zostaje darmowe, bez zakupów i podatków od sprzedaży, więc samo w sobie przemawia za **non-trader**.
   - **Uwaga:** Google zbiera to oświadczenie od wydawcy, nie od wtyczki. Jeśli płatny program trafi pod tego samego wydawcę i zostanie on traderem, jego dane (imię i nazwisko, adres, telefon) mogą być widoczne także przy Cookies OK. Płatny program wydaj więc pod osobnym wydawcą.

## Wysyłanie
8. **Add new item** → wgraj `cookies-ok-store-@VERSION@.zip`. Nie używaj `cookies-ok.zip` z GitHuba: Google wymaga pliku manifestu na samym wierzchu paczki.
9. **Store listing:** kategoria najbliższa narzędziom. Dla każdego z 6 języków opis z `descriptions.md` (bez „Search terms”, Chrome nie ma tego pola) i trzy obrazki z tym samym skrótem języka. Wspólne dla wszystkich języków: `tile-440x280.png` i `tile-1400x560.png`. Ikona bierze się z paczki. Homepage URL: `https://github.com/Muminoslaw/cookies-ok`. Support URL: `https://github.com/Muminoslaw/cookies-ok/issues`.
10. **Privacy:** teksty z `fields.md`, remote code **No**, żadnych zbieranych danych, potwierdź oświadczenia, link do polityki prywatności.
11. **Distribution:** visibility **Unlisted**, wszystkie regiony, bez opłat.
12. Jeśli jest karta **Test instructions**, wklej tekst dla recenzenta z `fields.md`. Zapisz szkic. **Tu się zatrzymaj.**
13. **Właściciel:** przegląda szkic i mówi „publikuj”. Dopiero wtedy **Submit for review**.
14. Brak odpowiedzi po 3 tygodniach: napisz do pomocy dla programistów Chrome Web Store.
15. Po przyjęciu: zainstaluj z linku, sprawdź jedną stronę z banerem, usuń ręcznie wgraną kopię. Za zgodą właściciela zmień visibility na **Public**.

## Gdy odrzucą
- **Single purpose:** Claude wyłączy domyślnie „Usuwaj puste miejsca po reklamach” albo usunie tę funkcję z wersji sklepowej.
- **Nazwa lub znak towarowy:** nie zmieniaj nic na własną rękę, przekaż treść odmowy właścicielowi i Claude.
