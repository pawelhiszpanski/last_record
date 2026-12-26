import { t } from './language'

export function diagnose(input: string, error = '', reference = '', fewer = false): string {
  const clean = (s: string) => s.replace(/'(?:''|[^'])*'|"(?:""|[^"])*"|--[^\n]*|\/\*[\s\S]*?\*\//g, ' ? ').replace(/\s+/g, ' ').toUpperCase()
  const sql = clean(input)
  const goal = clean(reference)
  if (/ambiguous column/i.test(error)) return t('Kilka tabel ma kolumnę o tej nazwie. Dodaj przed nią alias tabeli i kropkę, np. a.id.', 'Several tables share this column name. Qualify it with a table alias, e.g. a.id.')
  if (/misuse of aggregate|aggregate functions are not allowed/i.test(error))
    return /\bGROUP BY\b/.test(sql)
      ? t('WHERE filtruje pojedyncze wiersze. Warunek na wyniku agregacji sprawdź w HAVING po GROUP BY.', 'WHERE filters individual rows. Test aggregates in HAVING after GROUP BY.')
      : t('Agregat potrzebuje zbioru wierszy. Jeśli porównujesz wiersz z maksimum lub minimum, oblicz je w osobnym SELECT w nawiasach.', 'An aggregate needs a set of rows. To compare a row with a maximum or minimum, compute it in a separate SELECT in parentheses.')
  if (/same number of result columns/i.test(error)) return t('Policz kolumny w obu częściach UNION. Każda pozycja musi mieć odpowiednik po drugiej stronie.', 'Count columns on both sides of UNION. Each position needs a counterpart.')
  if (/,\s*FROM\b/.test(sql) && error) return t('Po przecinku SQL oczekuje kolejnej kolumny. Sprawdź przecinek przed FROM.', 'SQL expects another column after a comma. Check the comma before FROM.')
  if (/no such column/i.test(error)) return t('Sprawdź alias i pisownię. Jeśli chodzi o wartość tekstową, użyj pojedynczych apostrofów.', 'Check the alias and spelling. Use single quotes for a text value.')
  if (/incomplete input/i.test(error) && sql.split('(').length > sql.split(')').length) return t('Sprawdź, gdzie należy zamknąć nawias.', 'Check where the closing parenthesis belongs.')
  if (error || !goal) return ''
  if (/(?:=|<>|!=)\s*NULL\b|\bNULL\s*(?:=|<>|!=)/.test(sql)) return t('Porównanie z NULL przez = lub <> nie zwraca prawdy. Sprawdź brak wartości przez IS NULL albo IS NOT NULL.', 'Comparisons with NULL using = or <> never evaluate to true. Use IS NULL or IS NOT NULL.')
  if (/\bLEFT (?:OUTER )?JOIN\b/.test(goal) && fewer) {
    if (!/\bLEFT (?:OUTER )?JOIN\b/.test(sql)) return t('Czy mają zostać też wiersze bez pary? Zwykły JOIN je pomija. Sprawdź, którą tabelę zachować przez LEFT JOIN.', 'Do unmatched rows need to stay? An inner join drops them. Check which table a LEFT JOIN should preserve.')
    const right = sql.match(/\bLEFT (?:OUTER )?JOIN (\w+)(?: (?:AS )?(\w+))? ON\b/)
    const where = sql.split(' WHERE ')[1] ?? ''
    if (right && new RegExp('\\b' + (right[2] || right[1]) + '\\.\\w+\\s*(?:[=<>!]|IN\\b)').test(where))
      return t('Po LEFT JOIN brak dopasowania daje NULL. Filtr prawej tabeli w WHERE może usunąć taki wiersz. Sprawdź, co się zmieni po przeniesieniu warunku do ON.', 'Unmatched right-side fields are NULL after LEFT JOIN. A WHERE filter can remove those rows. Try moving the matching condition to ON.')
  }
  if (/\bUNION ALL\b/.test(goal) && /\bUNION (?!ALL\b)/.test(sql) && fewer) return t('UNION usuwa powtórzenia. Czy dwa identyczne wpisy oznaczają dwa zdarzenia? Porównaj z UNION ALL.', 'UNION removes duplicates. Can identical rows represent separate events? Compare with UNION ALL.')
  if (/\bGROUP BY\b/.test(goal) && !/\bGROUP BY\b/.test(sql)) return t('Które wiersze powinny być liczone razem? Bez GROUP BY agregat obejmuje cały przefiltrowany zbiór.', 'Which rows should be counted together? Without GROUP BY an aggregate covers the entire filtered set.')
  if (/\bHAVING\b/.test(goal) && !/\bHAVING\b/.test(sql)) return t('Sprawdź, które grupy mają pozostać po zliczeniu. Warunek dla grup zapiszesz w HAVING.', 'Which groups should remain after counting? HAVING filters the groups.')
  if (/\bLIMIT\b/.test(goal) && /\bORDER BY\b/.test(goal)) return t('Przed LIMIT sprawdź kolejność. ASC zaczyna od najwcześniejszej daty, DESC od najpóźniejszej. Przy remisie sprawdź kolejny klucz.', 'Check the order before LIMIT. ASC starts with the earliest date, DESC with the latest. Check the tie-breaker too.')
  if (/\bWHERE\b[^()]*\bOR\b[^()]*\bAND\b|\bWHERE\b[^()]*\bAND\b[^()]*\bOR\b/.test(sql)) return t('AND wiąże silniej niż OR. Użyj nawiasów, aby pokazać, które warunki tworzą całość.', 'AND binds more tightly than OR. Use parentheses to group related conditions.')
  if (/\bIS (NOT )?NULL\b/.test(goal) && !/\bIS (NOT )?NULL\b/.test(sql)) return t('Sprawdź, jak filtr traktuje brak wartości. Zwykłe porównanie daty z NULL daje wynik nieznany.', 'Check how the filter handles missing values. Comparing a date with NULL yields unknown.')
  if (/\bJOIN\b/.test(sql) && !/\b(ON|USING|NATURAL)\b/.test(sql)) return t('Bez warunku złączenia każdy wiersz może połączyć się z każdym. Sprawdź klucze w ON.', 'Without a join condition every row can pair with every other row. Check the keys in ON.')
  if (/\bJOIN (\w+)\b/.exec(goal)?.[1] === /\bFROM (\w+)\b/.exec(goal)?.[1] && /\bJOIN\b/.test(goal)) return t('Przy porównywaniu wersji sprawdź dwie rzeczy. Czy dotyczą tego samego obiektu i czy są kolejne?', 'When comparing versions, check that they belong to the same object and are consecutive.')
  if (/[<>]/.test(goal)) return t('Sprawdź rekord równy wartości granicznej. Czy powinien przejść przez filtr? Porównaj też kierunek nierówności.', 'Test a row equal to the boundary. Should it pass the filter? Check the direction of the comparison too.')
  if (/\bJOIN\b/.test(goal)) return t('Sprawdź jedną parę rekordów. Czy łączysz identyfikator obiektu z odwołaniem do niego w drugiej tabeli? Porównaj wynik przed i po WHERE.', 'Inspect a pair of rows. Does the object ID match its reference in the other table? Compare results before and after WHERE.')
  return t('Uruchom zapytanie z jednym warunkiem i dodawaj kolejne. Sprawdź, kiedy znika potrzebny wiersz lub pojawia się nadmiarowy.', 'Start with one filter and add conditions one by one. Watch when a needed row disappears or an extra one remains.')
}
