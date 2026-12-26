# Ostatni rekord — plan gry i wdrożenia

**Status:** plan do omówienia przed implementacją. Dokument zawiera rozwiązanie sprawy.

## 1. Co budujemy

Polskojęzyczna gra przeglądarkowa, w której gracz prowadzi śledztwo, wykonując prawdziwe zapytania SQL na fikcyjnych danych. Kampania obejmuje prolog, osiem rozdziałów, 26 obowiązkowych poziomów i sześć opcjonalnych tropów. Roboczy cel to około 2–3 godzin na pierwsze przejście. Czas rozegrania prologu i pierwszych rozdziałów pozwoli skorygować to założenie.

Podstawowy przebieg misji: przeczytaj scenę → obejrzyj dostępne tabele → napisz zapytanie → sprawdź wynik → dodaj dowód do akt. Zebrane dowody odblokowują dalsze sceny i służą do sporządzenia raportu końcowego.

## 2. Fabuła i wprowadzenie

Gracz jest śledczym zajmującym się dowodami cyfrowymi. O 02:04 inspektorka Lena Wysocka przynosi zdjęcie otwartego sejfu. Z miejskiego archiwum zniknął papierowy raport o stanie mostu. Cyfrowy katalog pokazuje status „Zatwierdzony”, ale była członkini komisji twierdzi, że podpisała zalecenie dalszego zamknięcia mostu. Rada ma głosować za trzy dni.

W prologu Wysocka pokazuje, gdzie zobaczyć kolumny katalogu i jak uruchomić zapytanie. Gracz wyszukuje raport i dostaje pierwszą kartę dowodu. Przed pierwszą misją każdego rozdziału lekcja pokazuje składnię i daje opcjonalne ćwiczenie na osobnej bazie biblioteki. Ćwiczenia nie mierzą czasu i nie wpływają na medale.

### Prawdziwy przebieg zdarzeń

1. Inżynier Marek Lis podpisał odbiór remontu, choć część usterek wciąż była otwarta. Później ze swojej sesji na terminalu zmienił wniosek cyfrowego raportu, korzystając ze wspólnego konta redakcyjnego.
2. Archiwistka Iga Borkowska zauważyła rozbieżność. Pobrała zapasową kartę przypisaną ochroniarzowi Pawłowi Rogowi. Log zapisał użycie tej karty o 23:11.
3. O 23:17 rozpoczęła się wcześniej zaplanowana, dziewięciominutowa próba zasilania awaryjnego. Iga zabrała papierowy raport z sejfu i umieściła go w przesyłce dla niezależnej inspektorki. Następnego ranka kurier odebrał kopertę.
4. Rada dostała zmienioną wersję. Gracz może zakwestionować materiał przed głosowaniem i ustalić, które dowody pozwalają przypisać odpowiedzialność za zmianę.

## 3. Podpowiedzi, medale i postęp

Każda misja ma wspólne zadanie i dostęp do pomocy. Złoto dostaje gracz, który zaliczy próbę bez odsłonięcia podpowiedzi. Użycie wskazówki lub wyświetlenie rozwiązania daje srebro. Otwarcie panelu, błędy, liczba zapytań i czas nie zmieniają medalu.

- Panel 💡 najpierw wyjaśnia regułę medalu. Trzy kolejne wskazówki pokazują kierunek, technikę i zwykle fragment z luką. Po trzeciej wskazówce można obejrzeć wyjaśnione rozwiązanie i wstawić je do edytora. W finale 💡 może naprowadzać na dowód, jeśli krok dotyczy interpretacji akt.
- Wznowienie przywraca szkic, czas i odsłonięte wskazówki. Gracz może rozpocząć nową próbę od pustego edytora i spróbować zdobyć złoto po wcześniejszym skorzystaniu z pomocy.
- Mapa pokazuje rozdziały i misje w kolejności fabularnej. Po rozpoczęciu dostępny jest prolog. Zablokowane poziomy są wyszarzone i opisane kłódką oraz warunkiem odblokowania. Nazwy zdradzające rozwiązanie pozostają ukryte do chwili odblokowania.
- Dowolny medal zalicza misję i otwiera następny obowiązkowy poziom. Opcjonalny trop odblokowuje się po odpowiedniej scenie i nie blokuje głównego ciągu. Poziomy rozróżniamy tekstem i ikoną, także bez koloru.
- Z menu można ponownie wejść w każdy odblokowany poziom. Powtórka pozwala poprawić medal. Złoto zostaje po kolejnym zaliczeniu ze srebrem. Zmiana decyzji wymaga osobnego przejścia kampanii.
- Licznik rusza po wejściu do misji, zatrzymuje się po zaliczeniu i nie nalicza czasu w ukrytej karcie albo poza misją. Mapa pokazuje ostatni i najlepszy czas osobno dla złota i srebra. Czasy są dostępne po najechaniu myszką, ustawieniu fokusu albo rozwinięciu ich na urządzeniu dotykowym.
- Na mapie można otworzyć tablicę dowodów z opisem każdego ustalenia. Przycisk „Poprzednio w śledztwie” pokazuje ostatni główny trop i kolejny cel wyłącznie na żądanie.
- Zapis lokalny przechowuje kampanię, szkice SQL, medale, akta i decyzje. Nowe śledztwo zaczyna nowy przebieg fabuły z własnymi aktami i szkicami. Najlepsze zdobyte medale zostają w lokalnym profilu. W nowym przebiegu mapę odblokowuje bieżący postęp.

## 4. Kampania i podpowiedzi do misji

Każdy wiersz zawiera trzy podpowiedzi w kolejności odsłaniania. W trakcie przygotowania danych do misji fragmenty dostaną konkretne nazwy kolumn oraz luki tam, gdzie gracz ma sam wybrać wartość lub warunek.

| ID | Cel misji | 💡 Kierunek | 💡 Technika | 💡 Fragment |
|---|---|---|---|---|
| P01 | Znajdź raport mostu w katalogu | Numer sprawy jest w notatce Wysockiej. | Odfiltruj katalog po numerze raportu. | `SELECT * FROM documents WHERE reference = …` |
| 01 | Pobierz wejścia do archiwum po 23:00 z dnia zdarzenia | Interesuje cię jedno wejście do budynku i jedna noc. | Połącz warunki na drzwi i datę z dolną granicą czasu. | `WHERE door_id = … AND occurred_at >= … AND occurred_at < …` |
| 02 | Wskaż ostatnie wejście przed przerwą | Porównaj czasy przed 23:17. | Posortuj od najpóźniejszego i zwróć jeden wiersz. | `ORDER BY occurred_at DESC, id DESC LIMIT …` |
| 03 | Ustal właściciela i typ karty z logu | Odczytaj numer karty z ostatniego wpisu. | Wybierz dwie kolumny i odfiltruj rejestr po numerze. | `SELECT assigned_to, … FROM cards WHERE id = …` |
| 04 | Porównaj typy kart użytych przed przerwą | Godzina i typ karty są w osobnych tabelach. | Połącz rejestry, odfiltruj archiwum i posortuj po czasie. | `FROM access_logs a JOIN cards c ON c.id = a.…` |
| 05 | Wyświetl wypożyczenia karty z nazwiskami | Rejestr wydań zawiera identyfikator pracownika. | Połącz wypożyczenia z pracownikami po tym identyfikatorze. | `JOIN employees e ON e.id = l.employee_id` |
| 06 | Ustal, kto miał kartę o 23:11 | Karta mogła być wypożyczana kilka razy. | Wydanie musi poprzedzać zdarzenie, a zwrot nastąpić po nim albo jeszcze nie nastąpić. | `issued_at <= … AND (returned_at > … OR returned_at IS NULL)` |
| 07 | Odszukaj przesyłkę po numerze z notatki o zwrocie | Dopisek przy zwrocie wskazuje zlecenie kurierskie. | Wyszukaj kod w tabeli przesyłek. | `FROM shipments WHERE tracking_code = …` |
| 08 | Znajdź punkt, w którym przesyłkę zeskanowano więcej niż raz | Porównaj liczbę skanów dla poszczególnych punktów. | Grupuj po punkcie, a liczbę skanów filtruj po zgrupowaniu. | `GROUP BY checkpoint_id HAVING COUNT(*) > …` |
| 09 | Ustal odbiorcę przesyłki | Przesyłka zawiera identyfikator odbiorcy. | Połącz przesyłki z odbiorcami. | `JOIN recipients r ON r.id = s.recipient_id` |
| 10 | Odtwórz historię wersji raportu | Wersje mają wspólny identyfikator dokumentu. | Odfiltruj właściwy raport i posortuj wersje chronologicznie. | `WHERE document_id = … ORDER BY created_at, version_no` |
| 11 | Zestaw pomiary i zalecenia w dwóch kolejnych wersjach | Porównaj podpisaną wersję z jej następcą. | Połącz tabelę wersji z samą sobą po dokumencie i numerze wersji. | `ON newer.document_id = older.document_id AND newer.version_no = older.version_no + …` |
| 12 | Wskaż wersje raportu mostu ze zmienionym zaleceniem po publikacji | Szukaj zmian w zaleceniu, nawet jeśli pomiary pozostały takie same. | Porównaj kolumny z obu wersji i dodaj warunek czasu. | `WHERE newer.recommendation <> older.recommendation AND newer.created_at > …` |
| 13 | Odszukaj wpis audytu dla zakwestionowanej edycji | W notatce masz numer konkretnej wersji. | Powiąż zmianę z kontem zapisanym w audycie. | `FROM audit_events a JOIN user_accounts u ON u.id = a.account_id` |
| 14 | Dopasuj edycję do sesji na terminalu | Wspólne konto mogło działać na kilku terminalach. | Porównaj terminal i przedział czasu sesji. | `s.terminal_id = a.terminal_id AND a.occurred_at >= s.started_at AND a.occurred_at < s.ended_at` |
| 15 | Ustal właściciela sesji i pokaż, czy podpisał odbiór | Wynik ma zachować sesję także wtedy, gdy brak powiązanego protokołu. | Połącz sesję z pracownikiem, a protokół dołącz przez `LEFT JOIN`. | `LEFT JOIN acceptances p ON p.signed_by = e.id AND p.project_id = …` |
| 16 | Zbierz usterki zapisane przed odbiorem | Odbiór remontu jest granicą czasową. | Użyj czasu protokołu jako warunku dla daty wykrycia usterek. | `WHERE found_at < (SELECT signed_at FROM acceptances WHERE id = …)` |
| 17 | Wskaż usterki otwarte w chwili odbioru | Niektóre usterki zamknięto dopiero później. | Uwzględnij zarówno późniejsze zamknięcie, jak i brak daty zamknięcia. | `AND (resolved_at > … OR resolved_at IS NULL)` |
| 18 | Policz otwarte usterki według kategorii | Skorzystaj z listy usterek otwartych przy odbiorze. | Zapisz listę w `WITH` i zgrupuj ją po kategorii. | `WITH open_at_acceptance AS (…) SELECT category, COUNT(*) FROM open_at_acceptance GROUP BY …` |
| 19 | Połącz rejestr dostępu i zasilania na osi czasu | Dwa rejestry opisują tę samą noc. | Zwróć w obu częściach te same pola i użyj `UNION ALL`. | `SELECT occurred_at, 'wejście' AS source FROM access_logs … UNION ALL SELECT occurred_at, 'zasilanie' FROM power_events …` |
| 20 | Sprawdź, czy próbę zasilania zaplanowano wcześniej | Godzina próby i data wpisania jej do grafiku to różne pola. | Porównaj faktyczne zdarzenie z planem o tym samym identyfikatorze. | `JOIN maintenance_schedule m ON m.id = p.schedule_id WHERE m.created_at < …` |
| 21 | Uporządkuj wejście, próbę i skany koperty | Umieść zdarzenia z trzech źródeł w jednej tabeli wyników. | Zbuduj oś czasu w `WITH` i posortuj końcowy wynik. | `WITH timeline AS (…) SELECT * FROM timeline ORDER BY occurred_at, source, event_id` |
| 22 | Ustal, która wersja trafiła do rady | Sprawdź numer wersji z agendy posiedzenia. | Połącz agendę z wersjami po identyfikatorze wersji. | `JOIN report_versions v ON v.id = a.report_version_id` |
| 23 | Zwróć podpisaną i przedstawioną radzie wersję z zaleceniami | Potrzebujesz dwóch wersji tego samego raportu. | Pobierz oba identyfikatory i pokaż zalecenie dla każdego. | `WHERE v.id IN (…, …) ORDER BY v.version_no` |
| 24 | Powiąż wersję dla rady z edycją, sesją i pracownikiem | Od agendy przejdź do audytu konkretnej wersji, potem do sesji. | Użyj wyniku powiązania edycji z terminalem i godziną. | `WITH matched_sessions AS (…) SELECT … FROM council_agenda a JOIN matched_sessions m ON …` |
| F01 | Złóż raport i wskaż podstawę każdego wniosku | Rozpatrz osobno zniknięcie oryginału, zmianę wersji i przerwę w zasilaniu. | Dopasuj kartę dowodu do każdego twierdzenia. Zdecyduj, komu ujawnić dane Igi. | Zacznij od połączenia rejestru karty z wypożyczeniem. W sprawie edycji szukaj dowodu łączącego wersję, sesję i pracownika. |
| T01 | Zweryfikuj godzinę zakończenia zmiany ochroniarza | Grafik i faktyczne wyjście można porównać. | Połącz harmonogram i wpis wyjścia po pracowniku i dacie. | `ON log.employee_id = shift.employee_id AND log.shift_date = shift.shift_date` |
| T02 | Potwierdź przekazanie koperty inspektorce | Historia przesyłki zawiera potwierdzenie odbioru. | Odfiltruj właściwy typ skanu dla tej przesyłki. | `WHERE shipment_id = … AND event_type = …` |
| T03 | Zweryfikuj podpisaną kopię w rejestrze komisji | Numer raportu i wersja muszą zgadzać się z wpisem komisji. | Połącz potwierdzenie z wersją dokumentu i sprawdź status podpisu. | `JOIN signature_registry s ON s.report_version_id = v.id WHERE s.status = …` |
| T04 | Sprawdź nakładające się sesje na innych terminalach | Sama zgodność godziny może wskazać kilka sesji. | Pokaż sesje z tej godziny i porównaj terminale z audytem. | `WHERE started_at <= … AND ended_at > …` |
| T05 | Wskaż najpóźniejszy wpis kontroli dla każdej otwartej usterki | Usterka mogła pojawić się w kilku kontrolach. | Zgrupuj wpisy po usterce i znajdź maksymalną datę. | `SELECT defect_id, MAX(checked_at) FROM inspection_entries GROUP BY …` |
| T06 | Sprawdź status wniosku o przesunięcie głosowania | Wniosek ma historię decyzji i termin ich podjęcia. | Dla danej sprawy zwróć najnowszy wpis. | `ORDER BY decided_at DESC, id DESC LIMIT …` |

Przy rozpisywaniu danych każda misja otrzyma widoczny schemat, dokładne polecenie, przykładowe rozwiązanie autora, kryterium wyniku i kartę dowodu. Dane mają zawierać podobne zdarzenia, żeby pominięcie ważnego warunku dawało zauważalnie inny wynik.

## 5. Decyzje i zakończenia

Główny tok śledztwa jest wspólny. Decyzje zmieniają sceny i dodatkowe materiały. Żaden wybór dialogowy nie odbiera dostępu do obowiązkowej misji.

1. **Po misji 06 — rozmowa z Igą.** Prywatna rozmowa daje osobistą relację i wcześniej wskazuje rejestr komisji. Oficjalne wezwanie daje podpisane zeznanie dostępne do raportu poufnego i publicznego. Trop T03 można odnaleźć także samodzielnie po rozdziale 4.
2. **Po misji 12 — zgłoszenie rozbieżności.** Wczesne zgłoszenie pozwala złożyć wniosek o odroczenie. Oczekiwanie do ustalenia sprawcy pozwala od razu przedstawić materiał szerszy o przypisanie edycji, ale ścieżka odroczenia awaryjnego już wtedy wygasa. Czas zmieniają tylko wydarzenia fabularne. Edytor i podpowiedzi nie mają limitu czasu.
3. **W F01 — los danych Igi.** Gracz może ujawnić jej rolę w raporcie publicznym, zabezpieczyć dane w poufnym załączniku dla Wysockiej albo oprzeć publiczną część na niezależnie zweryfikowanej kopii. Ostatnia opcja wymaga T03. W raporcie nadal trzeba wskazać dowody na zmianę wersji i przypisanie edycji.

Epilog pokazuje trzy wyniki oddzielnie:

- **Most:** głosowanie zostaje odroczone, jeśli rada dostaje na czas wniosek z udokumentowaną rozbieżnością albo pełny raport z potwierdzoną podpisaną kopią. W przeciwnym przypadku głosowanie dochodzi do skutku.
- **Marek:** sprawa trafia do dalszego postępowania, jeśli gracz dołącza łańcuch łączący wersję z audytem, sesją i pracownikiem. Samo wspólne konto jest podstawą do dalszej weryfikacji.
- **Iga:** nazwisko staje się publiczne, trafia wyłącznie do akt poufnych albo publiczny raport pomija dane źródła dzięki niezależnej kopii.

Zaliczenie F01 wymaga spójnego raportu z uzasadnieniem. Różne konsekwencje fabularne mogą być wynikiem spójnego raportu. Medal zależy od tego, czy gracz skorzystał z podpowiedzi.

## 6. Technologia i ekrany

- **Aplikacja:** HTML, CSS, TypeScript i Vite. Statyczna wersja do udostępnienia przez GitHub Pages. Bez konta, serwera wykonującego SQL i płatnych usług dla podstawowego przebiegu gry.
- **SQL:** SQLite w przeglądarce przez sql.js. Silnik działa w Web Workerze. Na potrzeby śledztwa udostępniamy pojedyncze zapytania odczytu, także z `WITH`. Warstwa wykonania wymusza odczyt, a przed zbyt długim zapytaniem chroni limit wykonania z odtworzeniem workera i bazy po przerwaniu.
- **Edytor:** CodeMirror z kolorowaniem SQL i podpowiedziami nazw dostępnych tabel oraz kolumn. Typowe komunikaty SQLite są dostępne po polsku i angielsku. Podkreślamy fragment, jeśli mamy wiarygodną pozycję lub jednoznacznie rozpoznane słowo. Gdy zapytanie działa, gra wskazuje, czy problemem jest liczba wierszy, liczba kolumn, kolejność czy wartości.
- **Ocena zadania:** najpierw wykonujemy zapytanie i pokazujemy wyniki. Następnie porównujemy wartości z oczekiwanym wynikiem. Polecenie mówi, które kolumny mają być zwrócone i czy kolejność ma znaczenie. Porównanie uwzględnia powtórzenia wierszy. Różne zapytania dające właściwy wynik mogą zaliczyć misję.
- **Zawartość:** sceny, definicje misji, podpowiedzi, dowody i warunki przejść są oddzielone od interfejsu. Schemat i dane sprawy są zapisane jako pliki SQL. Rekord misji zawiera identyfikator, wymagania odblokowania, cel, widoczne tabele, trzy podpowiedzi, warunek wyniku i nagrodę fabularną.
- **Ekrany:** menu startowe z kontynuacją, mapa rozdziałów, ekran śledztwa, akta i raport końcowy. Na dużym ekranie zadanie, edytor z wynikiem i akta tworzą trzy panele. Na małym ekranie te same elementy są dostępne w zakładkach.

## 7. Kolejność wdrażania

| Etap | Zakres | Co musi dać się zrobić po zakończeniu |
|---|---|---|
| 1. Specyfikacja i dane prologu | Ustalić oś czasu, identyfikatory, schemat tabel i wynik P01. Przygotować ekran rozmowy oraz pierwszy wpis do akt. | Jednoznacznie określić, jakie zapytania i wyniki zaliczają prolog. |
| 2. Grywalny prolog | Postawić aplikację, podłączyć SQLite i edytor, dodać komunikaty o błędach, trzy stopnie podpowiedzi oraz kartę dowodu. | Rozpocząć rozgrywkę, wykonać poprawne zapytanie i przejść od rozmowy do pierwszego dowodu. |
| 3. Mapa, podpowiedzi i zapis | Dodać mapę, blokady, medale według użycia pomocy, opcjonalne przypomnienie, lokalny zapis, szkice i powtórki. | Zdobyć srebro, wrócić do misji, zdobyć złoto i zachować medal po odświeżeniu. |
| 4. Rozdziały 1–2 | Przygotować sześć misji, pierwszy opcjonalny trop, zwrot z kartą i obie reakcje Igi. | Rozegrać samodzielny fragment od prologu po decyzję, zobaczyć jej skutek i wrócić do mapy. |
| 5. Rozdziały 3–5 | Dodać przesyłki, wersje raportu i audyt sesji. Wprowadzić zgłoszenie rozbieżności oraz kolejne opcjonalne tropy. | Wyjaśnić los koperty i powiązać zmianę wersji z pracownikiem. |
| 6. Rozdziały 6–8 i finał | Dodać protokoły, usterki, oś czasu, posiedzenie, raport końcowy i epilogi. | Ukończyć kampanię z różnymi decyzjami oraz zobaczyć, które dowody wpłynęły na finał. |
| 7. Przygotowanie do portfolio | Doprawić oprawę akt sprawy, układ na mniejszych ekranach oraz obsługę klawiaturą. Przygotować README, zrzuty i krótkie demo pokazujące zwrot z kartą. | Udostępnić grę jako statyczną aplikację i wyjaśnić w repozytorium, jak działa silnik SQL, progresja i fabuła. |

Pierwszy pakiet do wdrożenia obejmuje etapy 1–2. Mapa, medale i pierwszy pełny zwrot fabularny wchodzą do pierwszego demo po etapach 3–4.
