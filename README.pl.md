# Ostatni rekord

Gra detektywistyczna do nauki SQL. Zaginął papierowy raport o stanie mostu, a cyfrowe archiwum pokazuje sprzeczne informacje. Przeszukaj rejestry i dołącz odkrycia do akt.

## Uruchomienie

Zainstaluj Node.js 22.12 lub nowszą wersję. W katalogu projektu uruchom:

```sh
npm ci
npm run dev
```

Otwórz lokalny adres podany przez Vite. Produkcyjna kompilacja to `npm run build`, a gotowe pliki trafiają do `dist`.

## Co można rozegrać

Cała kampania obejmuje prolog, osiem rozdziałów, raport końcowy i osiem tropów pobocznych. Wybór sposobu rozmowy z Igą decyduje, czy wymagany jest dodatkowo T02 lub T07. Sceny można pominąć i odtworzyć z mapy przyciskiem „Rozmowy”. Tablica dowodów zawiera też krótkie pytania o hipotezy. Kolejne lekcje prowadzą od SELECT i filtrowania przez JOIN, agregacje i podzapytania aż po WITH i UNION ALL. W finale gracz przypisuje dowody do wniosków oraz decyduje, komu ujawnić rolę Igi.

Przy pierwszej wizycie uruchamia się animowane wprowadzenie do sprawy. Można je pominąć lub odtworzyć z menu. Przed pierwszą misją rozdziału gra pokazuje krótką lekcję SQL z opcjonalnym ćwiczeniem na danych biblioteki. Lekcje można też otwierać z mapy. Ćwiczenia nie mierzą czasu ani nie przyznają medali.

Język gry (Polski lub English) można zmienić w intro, menu i na mapie. Gra pamięta wybór w przeglądarce. Oba języki korzystają z tych samych zapisów i danych śledztwa.

Każda misja ma jeden tryb. Zaliczenie bez odsłonięcia podpowiedzi daje złoto, a zaliczenie z pomocą daje srebro. Pod 💡 można odsłonić trzy wskazówki, a potem rozwiązanie z wyjaśnieniem. Zapis niedokończonej próby obejmuje szkic, użyte wskazówki i czas. Mapa pokazuje czasy z pomocą i bez niej, a także udostępnia tablicę odkryć i opcjonalne przypomnienie fabuły.

## Ćwiczenia i diagnostyka

Na mapie wybierz „Wprowadzenie do SQL”. Każda lekcja oferuje cztery opcjonalne tryby. Przewidujesz wynik na małej próbce, uzupełniasz luki oznaczone ___, naprawiasz zapytanie i piszesz własne rozwiązanie. Możesz wybierać kolejność. Szkice i oznaczenia ukończenia ćwiczeń pozostają dostępne do zamknięcia lekcji.

Po nieudanej próbie gra analizuje komunikat SQLite, treść zapytania i różnice w wynikach. Sugestie wskazują możliwe przyczyny błędu i nie zużywają podpowiedzi medalowych. Testy misji SQL i ćwiczeń uruchomisz przez `npm test`.

## Jak działa gra

TypeScript i CodeMirror obsługują interfejs. sql.js wykonuje zapytania SQLite w Web Workerze na danych udostępnionych w danej misji. Gra porównuje wyniki ze wzorcem, dzięki czemu można zaliczyć misję różnymi zapytaniami. Postęp, szkice i czasy są zapisane w przeglądarce.

Rozpiska dalszych rozdziałów i szczegóły fabuły są w `PLAN.md`. Dokument zawiera spoilery.

## Opcjonalne logowanie i synchronizacja

Bez konfiguracji kont gra zapisuje postęp gościa w przeglądarce. Aby włączyć zapis między urządzeniami:

1. Utwórz projekt Supabase i uruchom [migrację zapisu](supabase/migrations/202611300001_game_saves.sql) w jego SQL Editorze. Reguły RLS udostępniają każdy zapis tylko właścicielowi konta.
2. Włącz dostawcę Email. W szablonie **Magic Link** umieść kod `{{ .Token }}`. Aplikacja loguje kodem wpisywanym w oknie gry. Przy publicznym demie skonfiguruj własny SMTP, żeby wysyłać kody na adresy spoza zespołu projektu. [Logowanie kodem](https://supabase.com/docs/guides/auth/auth-email-passwordless) · [Konfiguracja SMTP](https://supabase.com/docs/guides/auth/auth-smtp)
3. Skopiuj `.env.example` do `.env.local` i uzupełnij adres projektu oraz klucz **publishable** zaczynający się od `sb_publishable_`. Te same zmienne ustaw w środowisku kompilacji, jeśli publikujesz aplikację. Klucz prywatny projektu pozostaje po stronie serwera.
4. Uruchom ponownie `npm run dev` lub przebuduj publiczne demo. W menu wybierz **Zaloguj się** i wpisz kod z wiadomości.

Przy pierwszym logowaniu można skopiować lokalny zapis gościa. Gdy konto ma już inny zapis, gra pokazuje obie wersje i pozwala wybrać, której użyć. Kopia konta pozostaje lokalnie dostępna dla zalogowanego gracza, jeśli chwilowo zabraknie połączenia. W razie równoczesnej zmiany na dwóch urządzeniach synchronizacja wstrzymuje nadpisanie do chwili wyboru zapisu.
