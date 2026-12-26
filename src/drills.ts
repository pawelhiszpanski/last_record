type Pair = [string, string]
type Task = { objective: Pair; answer: string; starter: string; ordered?: boolean }
type Drill = {
  predict: [string, string, string, Pair, number]
  fill: Task
  fix: Task
}

function task(pl: string, en: string, starter: string, answer: string, ordered = false): Task {
  return { objective: [pl, en], starter, answer, ordered }
}

export const drills: Record<string, Drill> = {
  '00': {
    predict: ["books(year): 2019, 2020, 2024", "SELECT year FROM books WHERE year > 2020", "2024|2020, 2024|2019", ["Znak > wyklucza rok graniczny.", "The > operator excludes the boundary year."], 0],
    fill: task("Pokaż tytuły książek z 2020 roku.", "Show titles published in 2020.", "SELECT ___ FROM books WHERE year ___ 2020", "SELECT title FROM books WHERE year = 2020"),
    fix: task("Pokaż tytuły kryminałów (crime).", "Show crime titles.", "SELECT title FROM books WHERE genre = crime", "SELECT title FROM books WHERE genre = 'crime'"),
  },
  '01': {
    predict: ["loans(id): 11, 12, 14", "SELECT id FROM loans ORDER BY id DESC LIMIT 1", "11|14|12", ["DESC ustawia największe id na początku. LIMIT 1 zachowuje pierwszy wiersz.", "DESC puts the largest ID first. LIMIT 1 keeps the first row."], 1],
    fill: task("Pokaż dwa najmniejsze id wypożyczeń rosnąco.", "Show the two smallest loan IDs in ascending order.", "SELECT id FROM loans ORDER BY id ___ LIMIT ___", "SELECT id FROM loans ORDER BY id ASC LIMIT 2", true),
    fix: task("Znajdź id najnowszego wypożyczenia w oddziale East. Przy remisie wybierz największe id.", "Find the latest East loan ID. Break ties by largest ID.", "SELECT id FROM loans WHERE branch = 'East' ORDER BY borrowed_on ASC, id DESC LIMIT 1", "SELECT id FROM loans WHERE branch = 'East' ORDER BY borrowed_on DESC, id DESC LIMIT 1"),
  },
  '02': {
    predict: ["books(id): 1, 2 · loans(book_id): 1, 1, 2", "SELECT COUNT(*) FROM books b JOIN loans l ON b.id = l.book_id", "1|2|3", ["Dwie pary pasują do książki 1, jedna do książki 2.", "Two pairs match book 1 and one matches book 2."], 2],
    fill: task("Pokaż tytuł dla wypożyczenia 11.", "Show the title for loan 11.", "SELECT b.title FROM books b JOIN loans l ON b.id = l.___ WHERE l.id = 11", "SELECT b.title FROM books b JOIN loans l ON b.id = l.book_id WHERE l.id = 11"),
    fix: task("Pokaż tytuły wypożyczone w West, po jednym na wypożyczenie.", "Show titles borrowed in West, one per loan.", "SELECT b.title FROM books b JOIN loans l ON b.id = l.id WHERE l.branch = 'West'", "SELECT b.title FROM books b JOIN loans l ON b.id = l.book_id WHERE l.branch = 'West'"),
  },
  '03': {
    predict: ["loans(branch): East, West, East", "SELECT branch FROM loans GROUP BY branch HAVING COUNT(*) > 1", "East|West|East, West", ["Tylko East występuje więcej niż raz.", "Only East occurs more than once."], 0],
    fill: task("Policz wypożyczenia każdej książki. Pokaż book_id i liczbę.", "Show book_id and the loan count per borrowed book.", "SELECT book_id, ___(*) FROM loans GROUP BY ___", "SELECT book_id, COUNT(*) FROM loans GROUP BY book_id"),
    fix: task("Pokaż oddziały z jednym wypożyczeniem (branch).", "Show branches with one loan (branch).", "SELECT branch FROM loans WHERE COUNT(*) = 1 GROUP BY branch", "SELECT branch FROM loans GROUP BY branch HAVING COUNT(*) = 1"),
  },
  '04': {
    predict: ["price_history(version): 1, 2, 3", "SELECT COUNT(*) FROM price_history a JOIN price_history b ON b.version = a.version + 1", "3|2|1", ["Są dwie kolejne pary wersji (1, 2) i (2, 3).", "The consecutive pairs are (1, 2) and (2, 3)."], 1],
    fill: task("Dla książki 1 pokaż pary cen z kolejnych wersji, starszą najpierw.", "Show consecutive price pairs for book 1, older price first.", "SELECT a.price, b.price FROM price_history a JOIN price_history b ON a.book_id = b.book_id AND b.version = a.version ___ WHERE a.book_id = 1", "SELECT a.price, b.price FROM price_history a JOIN price_history b ON a.book_id = b.book_id AND b.version = a.version + 1 WHERE a.book_id = 1"),
    fix: task("Pokaż book_id dla każdego wzrostu ceny między kolejnymi wersjami.", "Show book_id for each price increase between consecutive versions.", "SELECT a.book_id FROM price_history a JOIN price_history b ON b.version = a.version + 1 WHERE b.price > a.price", "SELECT a.book_id FROM price_history a JOIN price_history b ON b.version = a.version + 1 AND b.book_id = a.book_id WHERE b.price > a.price"),
  },
  '05': {
    predict: ["books(id): 1, 2 · loans(book_id): 1", "SELECT l.book_id FROM books b LEFT JOIN loans l ON b.id = l.book_id WHERE b.id = 2", "2|1|NULL", ["Książka 2 pozostaje w wyniku. Kolumny wypożyczenia mają wartość NULL.", "Book 2 stays in the result. Its loan columns are NULL."], 2],
    fill: task("Pokaż id wszystkich książek i id ich wypożyczeń, także przy braku wypożyczenia.", "Show all book IDs with loan IDs, including books without loans.", "SELECT b.id, l.id FROM books b ___ JOIN loans l ON l.book_id = b.id", "SELECT b.id, l.id FROM books b LEFT JOIN loans l ON l.book_id = b.id"),
    fix: task("Pokaż id każdej książki i id jej wypożyczeń w North. Zachowaj też książki bez takich wypożyczeń.", "Show every book ID and its North loan IDs. Keep books with no North loans.", "SELECT b.id, l.id FROM books b LEFT JOIN loans l ON b.id = l.book_id WHERE l.branch = 'North'", "SELECT b.id, l.id FROM books b LEFT JOIN loans l ON b.id = l.book_id AND l.branch = 'North'"),
  },
  '06': {
    predict: ["loans(id): 11, 14, 18", "WITH x AS (SELECT id FROM loans WHERE id < 18) SELECT MAX(id) FROM x", "14|18|11", ["CTE odrzuca 18 przed obliczeniem maksimum.", "The CTE excludes 18 before MAX runs."], 0],
    fill: task("Pokaż najmniejsze id przy użyciu CTE.", "Show the smallest ID using a CTE.", "WITH x AS (SELECT ___(id) AS n FROM loans) SELECT n FROM ___", "WITH x AS (SELECT MIN(id) AS n FROM loans) SELECT n FROM x"),
    fix: task("Pokaż id najwcześniejszych wypożyczeń według borrowed_on.", "Show IDs of loans on the earliest borrowed_on date.", "SELECT id FROM loans WHERE borrowed_on = MIN(borrowed_on)", "SELECT id FROM loans WHERE borrowed_on = (SELECT MIN(borrowed_on) FROM loans)"),
  },
  '07': {
    predict: ["loans(branch): East, West", "SELECT branch FROM loans UNION ALL SELECT 'East'", "2|3|1", ["UNION ALL zachowuje oba wystąpienia East. Łącznie są trzy wiersze.", "UNION ALL keeps both East entries for a total of three rows."], 1],
    fill: task("Połącz nazwy oddziałów z dwóch kopii loans, zachowując powtórzenia.", "Combine branch names from two copies of loans, keeping duplicates.", "SELECT branch FROM loans UNION ___ SELECT branch FROM loans", "SELECT branch FROM loans UNION ALL SELECT branch FROM loans"),
    fix: task("Połącz daty wypożyczeń i znane daty zwrotów wszystkich książek. Zachowaj powtórzenia.", "Combine all loan dates and known return dates. Keep duplicates.", "SELECT borrowed_on FROM loans UNION SELECT returned_on FROM loans WHERE returned_on IS NOT NULL", "SELECT borrowed_on FROM loans UNION ALL SELECT returned_on FROM loans WHERE returned_on IS NOT NULL"),
  },
  '08': {
    predict: ["loans(id, book_id): (11, 1), (12, 2), (15, 2)", "SELECT COUNT(DISTINCT book_id) FROM loans WHERE id IN (12, 15)", "2|3|1", ["Oba wpisy dotyczą książki 2. DISTINCT liczy ją raz.", "Both entries refer to book 2. DISTINCT counts it once."], 2],
    fill: task("Pokaż tytuł i oddział dla wypożyczeń 11 i 12.", "Show title and branch for loans 11 and 12.", "SELECT b.title, l.branch FROM loans l JOIN books b ON b.id = l.book_id WHERE l.id ___ (11, 12)", "SELECT b.title, l.branch FROM loans l JOIN books b ON b.id = l.book_id WHERE l.id IN (11, 12)"),
    fix: task("Pokaż id niezwróconych wypożyczeń i tytuły książek.", "Show outstanding loan IDs and book titles.", "SELECT l.id, b.title FROM loans l JOIN books b ON b.id = l.book_id WHERE l.returned_on = NULL", "SELECT l.id, b.title FROM loans l JOIN books b ON b.id = l.book_id WHERE l.returned_on IS NULL"),
  },
}
