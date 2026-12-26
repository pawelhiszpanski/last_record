import { drills } from './drills'

export const practiceTables = {
  books: {
    columns: ['id', 'title', 'year', 'genre'],
    sql: `CREATE TABLE books(id INTEGER PRIMARY KEY, title TEXT, year INTEGER, genre TEXT);
      INSERT INTO books VALUES (1,'North Wind',2018,'adventure'),(2,'Deep Water',2024,'crime'),
      (3,'Quiet Town',2021,'crime'),(4,'Mars Atlas',2020,'science'),(5,'Lost Letter',2019,'crime');`,
  },
  loans: {
    columns: ['id', 'book_id', 'branch', 'borrowed_on', 'returned_on'],
    sql: `CREATE TABLE loans(id INTEGER PRIMARY KEY, book_id INTEGER, branch TEXT, borrowed_on TEXT, returned_on TEXT);
      INSERT INTO loans VALUES (11,1,'West','2026-02-13','2026-02-21'),
      (12,2,'East','2026-02-03',NULL),(13,3,'East','2026-02-03','2026-02-15'),
      (14,4,'West','2026-01-08','2026-01-20'),(15,2,'East','2026-01-19','2026-01-25'),
      (16,1,'North','2026-02-02','2026-02-07'),(18,4,'West','2026-02-05','2026-02-10');`,
  },
  price_history: {
    columns: ['book_id', 'version', 'price'],
    sql: `CREATE TABLE price_history(book_id INTEGER, version INTEGER, price REAL);
      INSERT INTO price_history VALUES (1,1,20),(1,2,24),(1,3,18),
      (2,1,25),(2,2,25),(3,1,22),(3,2,19);`,
  },
}

interface Practice {
  tables: (keyof typeof practiceTables)[]
  objective: [string, string]
  answer: string
  ordered?: boolean
}

export const practices: Record<string, Practice> = {
  B1:{
    tables:['loans'],
    objective:['W oddziale East 3 lutego 2026 zgasł skaner. Pokaż id i book_id wszystkich wypożyczeń z tego oddziału i dnia.','The scanner failed at East on February 3, 2026. Show id and book_id of all loans from that branch and day.'],
    answer:"SELECT id,book_id FROM loans WHERE branch='East' AND borrowed_on='2026-02-03'"
  },
  B2:{
    tables:['loans','books'],
    objective:['Sprawdź te same wypożyczenia z East z 3 lutego 2026. Połącz rejestr z katalogiem i pokaż title oraz returned_on dla każdego z nich.','Check those same East loans from February 3, 2026. Join the catalogue and return title and returned_on for each.'],
    answer:"SELECT b.title,l.returned_on FROM loans l JOIN books b ON b.id=l.book_id WHERE l.branch='East' AND l.borrowed_on='2026-02-03'"
  },
  B3:{
    tables:['loans','books'],
    objective:['Obejmij kontrolą całą bibliotekę, bez ograniczenia daty. Dla każdego oddziału z niezarejestrowanymi zwrotami pokaż branch oraz liczbę wypożyczeń bez daty zwrotu.','Audit all dates across the library. For each branch with missing returns show branch and the number of loans without a return date.'],
    answer:'SELECT branch,COUNT(*) FROM loans WHERE returned_on IS NULL GROUP BY branch'
  },
  '00': {
    tables: ['books'],
    objective: ['Pokaż title i year książek wydanych po 2020 roku.',
      'Return title and year for books published after 2020.'],
    answer: 'SELECT title, year FROM books WHERE year > 2020',
  },
  '01': {
    tables: ['loans'],
    objective: ['Pokaż id i borrowed_on najwcześniejszego wypożyczenia oddziału West w lutym 2026.',
      'Return id and borrowed_on for the earliest loan from the West branch in February 2026.'],
    answer: "SELECT id, borrowed_on FROM loans WHERE branch = 'West' AND borrowed_on >= '2026-02-01' AND borrowed_on < '2026-03-01' ORDER BY borrowed_on ASC LIMIT 1",
  },
  '02': {
    tables: ['books', 'loans'],
    objective: ['Połącz książki z wypożyczeniami. Pokaż title i branch dla wypożyczeń, które nie mają daty zwrotu.',
      'Join books and loans. Return title and branch for loans with no return date.'],
    answer: 'SELECT b.title, l.branch FROM loans l JOIN books b ON b.id = l.book_id WHERE l.returned_on IS NULL',
  },
  '03': {
    tables: ['loans'],
    objective: ['Pokaż branch i liczbę wypożyczeń dla oddziałów z co najmniej dwoma wypożyczeniami.',
      'Return branch and the loan count for branches with at least two loans.'],
    answer: 'SELECT branch, COUNT(*) FROM loans GROUP BY branch HAVING COUNT(*) >= 2',
  },
  '04': {
    tables: ['price_history'],
    objective: ['Porównaj sąsiednie wersje cen tej samej książki. Pokaż book_id, starą cenę i nową cenę tylko wtedy, gdy cena spadła.',
      'Compare consecutive price versions for the same book. Return book_id, old price and new price only when the price fell.'],
    answer: 'SELECT old.book_id, old.price, fresh.price FROM price_history old JOIN price_history fresh ON fresh.book_id = old.book_id AND fresh.version = old.version + 1 WHERE fresh.price < old.price',
  },
  '05': {
    tables: ['books', 'loans'],
    objective: ['Pokaż title książek, których nigdy nie wypożyczono. Spróbuj użyć LEFT JOIN i sprawdzić brak dopasowania.',
      'Return title for books that have never been borrowed. Try a LEFT JOIN and check for a missing match.'],
    answer: 'SELECT b.title FROM books b LEFT JOIN loans l ON l.book_id = b.id WHERE l.id IS NULL',
  },
  '06': {
    tables: ['loans'],
    objective: ['Pokaż id i returned_on wypożyczeń zwróconych w dniu najpóźniejszego zwrotu. Ustal tę datę w podzapytaniu lub w WITH.',
      'Return id and returned_on for loans returned on the latest return date. Find that date in a subquery or a WITH clause.'],
    answer: 'WITH last_return AS (SELECT MAX(returned_on) AS day FROM loans) SELECT id, returned_on FROM loans WHERE returned_on = (SELECT day FROM last_return)',
  },
  '07': {
    tables: ['loans'],
    objective: ['Dla książki o identyfikatorze 2 połącz daty wypożyczeń i zwrotów w jedną kolumnę. Pomiń brakujące daty i posortuj wynik rosnąco.',
      'For book ID 2, combine loan and return dates into one column. Omit missing dates and sort the result from earliest to latest.'],
    answer: 'SELECT borrowed_on AS day FROM loans WHERE book_id = 2 UNION ALL SELECT returned_on FROM loans WHERE book_id = 2 AND returned_on IS NOT NULL ORDER BY day',
    ordered: true,
  },
  '08': {
    tables: ['books', 'loans'],
    objective: ['Połącz wypożyczenia z katalogiem i pokaż id wypożyczenia, title i branch dla wpisów 14 i 16.',
      'Join the loan register to the catalogue and return the loan id, title and branch for records 14 and 16.'],
    answer: 'SELECT l.id, b.title, l.branch FROM loans l JOIN books b ON b.id = l.book_id WHERE l.id IN (14, 16)',
  },
}

for (const [chapter, drill] of Object.entries(drills)) {
  for (const mode of ['fill', 'fix'] as const) {
    practices[chapter + mode] = { tables: practices[chapter].tables, ...drill[mode] }
  }
}
