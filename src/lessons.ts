interface Lesson {
  title: string
  intro: string
  steps: string[]
  example: string
  result: string
}

export const lessons: Record<string, Lesson> = {
  '00': {
    title: 'Pierwsze zapytanie',
    intro: 'Baza składa się z tabel. Tabela ma kolumny, na przykład tytuł i rok wydania, oraz wiersze, po jednym na każdą książkę. Zacznij od przykładu z biblioteki.',
    steps: [
      'SELECT określa, które kolumny pokażesz. Oddziel ich nazwy przecinkami. SELECT * pokazuje wszystkie kolumny.',
      'FROM wskazuje tabelę, z której czytasz. WHERE ogranicza wynik do wierszy spełniających warunek.',
      'Tekst wpisuj w pojedynczych apostrofach. Liczby możesz podać bez nich. SQL możesz pisać w kilku liniach.',
    ],
    example: "SELECT title, year\nFROM books\nWHERE genre = 'crime';",
    result: 'Zobaczysz tytuł i rok każdej książki oznaczonej jako kryminał (crime).',
  },
  '01': {
    title: 'Filtry, kolejność i limit',
    intro: 'Samo znalezienie zdarzenia to początek. Naucz się zawężać rejestr i wybierać najnowszy wynik.',
    steps: [
      'AND wymaga spełnienia obu warunków. >= obejmuje wartość graniczną, a < ją wyklucza.',
      'Daty o stałym formacie RRRR-MM-DD sortują się jak na osi czasu. Gdy kolumna zawiera też godzinę, użyj zgodnego formatu daty z godziną.',
      'ORDER BY sortuje wynik. ASC daje kolejność rosnącą, a DESC malejącą. LIMIT 1 zachowuje pierwszy wiersz po sortowaniu.',
    ],
    example: "SELECT id, borrowed_on\nFROM loans\nWHERE borrowed_on >= '2026-01-01'\n  AND borrowed_on < '2026-02-01'\nORDER BY borrowed_on DESC\nLIMIT 1;",
    result: 'Wynik to jedno wypożyczenie z najpóźniejszą datą w styczniu. Gdy daty mogą się powtarzać, dodaj drugą kolumnę do sortowania, np. identyfikator.',
  },
  '02': {
    title: 'Połącz dwie tabele',
    intro: 'Jedna tabela może zawierać numer pracownika, a druga jego nazwisko. JOIN pozwala zobaczyć oba w tym samym wyniku.',
    steps: [
      'JOIN dodaje drugą tabelę. W ON wpisz, które kolumny wiążą wiersze z obu tabel.',
      'Alias po nazwie tabeli, na przykład books b, pozwala pisać b.title i wyraźnie określić, skąd pochodzi kolumna.',
      'NULL oznacza brak wartości. Użyj IS NULL, gdy szukasz wpisu bez daty. Nawiasy grupują warunki połączone przez OR.',
    ],
    example: "SELECT b.title, l.borrowed_on\nFROM loans AS l\nJOIN books AS b ON b.id = l.book_id\nWHERE l.borrowed_on <= '2026-01-10'\n  AND (l.returned_on > '2026-01-10' OR l.returned_on IS NULL);",
    result: 'Zobaczysz książki, które były wypożyczone 10 stycznia. Tytuł pochodzi z katalogu, a daty z rejestru wypożyczeń.',
  },
  '03': {
    title: 'Licz wiersze w grupach',
    intro: 'Jeśli rejestr zawiera wiele wpisów, możesz podsumować je według miejsca, osoby lub innej kolumny.',
    steps: ['GROUP BY tworzy jedną grupę dla każdej wartości wskazanej kolumny.', 'COUNT(*) liczy wiersze w grupie.', 'WHERE filtruje pojedyncze wiersze przed grupowaniem. HAVING filtruje gotowe grupy.'],
    example: 'SELECT branch, COUNT(*) AS total\nFROM loans\nGROUP BY branch\nHAVING COUNT(*) > 2;',
    result: 'Zobaczysz oddziały, które mają co najmniej trzy wypożyczenia, wraz z ich liczbą.',
  },
  '04': {
    title: 'Porównaj wiersze tej samej tabeli',
    intro: 'Jeśli historia dokumentu jest w jednej tabeli, możesz użyć tej tabeli dwa razy w jednym zapytaniu.',
    steps: ['Nadaj każdemu wystąpieniu tabeli inny alias, na przykład old i fresh.', 'W ON połącz wiersze należące do tego samego obiektu i określ, które wersje porównać.', 'Operator <> znaczy „różne od”.'],
    example: 'SELECT old.book_id, old.price, fresh.price\nFROM price_history old\nJOIN price_history fresh\n  ON fresh.book_id = old.book_id\n AND fresh.version = old.version + 1\nWHERE fresh.price <> old.price;',
    result: 'Zobaczysz pary kolejnych cen tej samej książki, dla których cena się zmieniła.',
  },
  '05': {
    title: 'Zachowaj wpis mimo brakującego dopasowania',
    intro: 'Powiązanie może prowadzić przez kilka tabel. Nie każdy wiersz musi mieć komplet danych.',
    steps: ['Możesz dopisać kolejne JOIN, po jednym dla każdej tabeli potrzebnej do wyniku.', 'LEFT JOIN zachowuje każdy wiersz po lewej. Przy braku dopasowania kolumny z prawej mają wartość NULL.', 'Warunek na opcjonalną tabelę możesz umieścić w ON, jeśli nadal chcesz zachować wiersze bez dopasowania.'],
    example: "SELECT b.title, l.borrowed_on\nFROM books b\nLEFT JOIN loans l ON l.book_id = b.id\n  AND l.borrowed_on >= '2026-01-01';",
    result: 'Zobaczysz także książki bez wypożyczeń od 1 stycznia. W ich wierszach data wypożyczenia będzie miała wartość NULL.',
  },
  '06': {
    title: 'Zbuduj wynik w kilku krokach',
    intro: 'Gdy zapytanie robi się długie, nazwij wynik pośredni i użyj go w kolejnym kroku.',
    steps: ['WITH nazwa AS (…) definiuje wynik pośredni na czas jednego zapytania.', 'Końcowy SELECT może czytać z nazwanego wyniku tak, jak z tabeli.', 'Podzapytanie, które zwraca jedną wartość, może służyć za granicę w WHERE.'],
    example: 'WITH recent AS (\n  SELECT branch FROM loans\n  WHERE borrowed_on = (SELECT MAX(borrowed_on) FROM loans)\n)\nSELECT branch, COUNT(*) FROM recent GROUP BY branch;',
    result: 'Najpierw znajdziesz wpisy z najnowszego dnia. Potem policzysz je według oddziału.',
  },
  '07': {
    title: 'Złóż wspólną oś czasu',
    intro: 'Zdarzenia mogą leżeć w osobnych rejestrach. UNION ALL pozwala ułożyć ich wiersze jeden pod drugim.',
    steps: ['Każdy SELECT musi zwracać tyle samo kolumn, w zgodnej kolejności.', 'Dodaj kolumnę ze stałym tekstem, żeby oznaczyć źródło każdego wiersza.', 'UNION ALL zachowuje także powtórzenia. Końcowe ORDER BY porządkuje cały połączony wynik.'],
    example: "SELECT borrowed_on AS event_day, 'wydanie' AS source FROM loans\nUNION ALL\nSELECT returned_on, 'zwrot' FROM loans WHERE returned_on IS NOT NULL\nORDER BY event_day;",
    result: 'W jednym wyniku zobaczysz wydania i zwroty, posortowane według dnia.',
  },
  '08': {
    title: 'Powiąż wynik z dowodem',
    intro: 'W ostatnim rozdziale najpierw ustalasz, który dokument trafił do odbiorcy. Potem sprawdzasz, skąd pochodzi.',
    steps: ['Zacznij od numeru konkretnego rekordu i przechodź po powiązaniach zapisanych w kolejnych tabelach.', 'IN (wartość1, wartość2) pozwala odfiltrować wiersze dla kilku wskazanych identyfikatorów.', 'Zwróć identyfikatory obok danych opisowych, jeśli wynik ma pozwolić odtworzyć powiązanie.'],
    example: 'SELECT l.id, b.title, l.borrowed_on\nFROM loans l\nJOIN books b ON b.id = l.book_id\nWHERE l.id IN (12, 18)\nORDER BY l.id;',
    result: 'Porównasz dwa wpisy i zachowasz identyfikatory, po których można je znaleźć w rejestrze.',
  },
}
