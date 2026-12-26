import { finalTables } from './final-tables'
import { laterMissions } from './final-chapters'

export type Medal = 'silver' | 'gold'
export type Cell = string | number | null | Uint8Array
export type Table = keyof typeof tables

export const tables = {
  ...finalTables,
  originals: {
    columns: ['reference','serial','seal'],
    sql: `CREATE TABLE originals(reference TEXT, serial TEXT, seal TEXT);
      INSERT INTO originals VALUES ('MR-041','PN-805','R17'),('MR-040','PN-804','R16'),('AR-041','PN-805','R18'),('MR-014','PN-806','R17');`,
  },
  receipts: {
    columns: ['shipment_id','serial','seal','received_by'],
    sql: `CREATE TABLE receipts(shipment_id INTEGER, serial TEXT, seal TEXT, received_by TEXT);
      INSERT INTO receipts VALUES (41,'PN-805','R17','Marta Sowa'),(14,'PN-804','R16','Jan Kot'),(42,'PN-805','R18','Jan Kot');`,
  },
  safe_log: {
    columns: ['employee_id','opened_at','reference'],
    sql: `CREATE TABLE safe_log(employee_id INTEGER, opened_at TEXT, reference TEXT);
      INSERT INTO safe_log VALUES (2,'2026-11-25 23:15','MR-041'),(4,'2026-11-25 17:05','MR-040');`,
  },
  notices: {
    columns: ['employee_id','schedule_id','read_at'],
    sql: `CREATE TABLE notices(employee_id INTEGER, schedule_id INTEGER, read_at TEXT);
      INSERT INTO notices VALUES (2,31,'2026-11-25 18:05'),(3,31,NULL),(2,30,NULL);`,
  },
  documents: {
    columns: ['reference', 'title', 'status'],
    sql: `CREATE TABLE documents(reference TEXT PRIMARY KEY, title TEXT, status TEXT);
      INSERT INTO documents VALUES
      ('MR-041','Raport techniczny mostu Północnego','Zatwierdzony'),
      ('MR-040','Raport oświetlenia mostu Północnego','W przeglądzie'),
      ('MR-014','Raport techniczny mostu Kolejowego','Zarchiwizowany'),
      ('AR-041','Protokół inwentaryzacji archiwum','Zatwierdzony');`,
  },
  access_logs: {
    columns: ['id', 'door', 'occurred_at', 'card_id'],
    sql: `CREATE TABLE access_logs(id INTEGER PRIMARY KEY, door TEXT, occurred_at TEXT, card_id TEXT);
      INSERT INTO access_logs VALUES
      (1,'archiwum','2026-11-24 23:15','K-009'),
      (2,'archiwum','2026-11-25 22:54','K-021'),
      (4,'archiwum','2026-11-25 23:03','K-021'),
      (3,'archiwum','2026-11-25 23:11','K-017'),
      (5,'magazyn','2026-11-25 23:14','K-008'),
      (6,'archiwum','2026-11-25 23:34','K-031'),
      (7,'archiwum','2026-11-24 23:06','K-008');`,
  },
  cards: {
    columns: ['id', 'assigned_to', 'card_type'],
    sql: `CREATE TABLE cards(id TEXT PRIMARY KEY, assigned_to TEXT, card_type TEXT);
      INSERT INTO cards VALUES
      ('K-017','Paweł Róg','rezerwowa'),('K-021','Paweł Róg','osobista'),
      ('K-008','Marek Lis','osobista'),('K-031','Ewa Duda','serwisowa');`,
  },
  employees: {
    columns: ['id', 'full_name'],
    sql: `CREATE TABLE employees(id INTEGER PRIMARY KEY, full_name TEXT);
      INSERT INTO employees VALUES (1,'Paweł Róg'),(2,'Iga Borkowska'),(3,'Marek Lis'),(4,'Ewa Duda');`,
  },
  card_loans: {
    columns: ['id', 'card_id', 'employee_id', 'issued_at', 'returned_at', 'note'],
    sql: `CREATE TABLE card_loans(id INTEGER PRIMARY KEY, card_id TEXT, employee_id INTEGER,
      issued_at TEXT, returned_at TEXT, note TEXT);
      INSERT INTO card_loans VALUES
      (2,'K-017',4,'2026-11-25 20:00','2026-11-25 21:15',NULL),
      (1,'K-017',2,'2026-11-25 22:48','2026-11-25 23:46','Zlecenie kurierskie KOP-041'),
      (3,'K-017',1,'2026-11-24 07:00','2026-11-24 08:00',NULL),
      (4,'K-031',4,'2026-11-25 22:00',NULL,NULL);`,
  },
  shifts: {
    columns: ['employee_id', 'shift_date', 'scheduled_end', 'signed_out_at'],
    sql: `CREATE TABLE shifts(employee_id INTEGER, shift_date TEXT, scheduled_end TEXT, signed_out_at TEXT);
      INSERT INTO shifts VALUES
      (1,'2026-11-24','23:00','23:10'),(1,'2026-11-25','23:00','22:58'),
      (4,'2026-11-25','23:00','23:21');`,
  },
  shipments: {
    columns: ['id', 'tracking_code', 'origin', 'created_at', 'recipient_id'],
    sql: `CREATE TABLE shipments(id INTEGER PRIMARY KEY, tracking_code TEXT, origin TEXT, created_at TEXT, recipient_id INTEGER);
      INSERT INTO shipments VALUES
      (41,'KOP-041','ARCH','2026-11-25 23:46',3),
      (14,'KOP-014','ARCH','2026-11-25 22:37',1),
      (42,'KOP-042','URZAD','2026-11-26 06:55',2);`,
  },
  shipment_scans: {
    columns: ['shipment_id', 'checkpoint', 'event_type', 'scanned_at'],
    sql: `CREATE TABLE shipment_scans(shipment_id INTEGER, checkpoint TEXT, event_type TEXT, scanned_at TEXT);
      INSERT INTO shipment_scans VALUES
      (41,'ARCH','pickup','2026-11-26 07:12'),
      (41,'SORT','release','2026-11-26 08:52'),
      (14,'ARCH','pickup','2026-11-26 06:45'),
      (41,'SORT','arrival','2026-11-26 08:05'),
      (14,'SORT','arrival','2026-11-26 07:41'),
      (41,'OFFICE','handoff','2026-11-26 10:46'),
      (42,'OFFICE','handoff','2026-11-26 11:06');`,
  },
  recipients: {
    columns: ['id', 'full_name', 'organization'],
    sql: `CREATE TABLE recipients(id INTEGER PRIMARY KEY, full_name TEXT, organization TEXT);
      INSERT INTO recipients VALUES (1,'Anna Król','Miejski Zarząd Dróg'),(2,'Piotr Wrona','Biuro Rady Miasta'),
      (3,'Marta Sowa','Niezależne Biuro Inspekcji');`,
  },
}

export interface Mission {
  id: string
  title: string
  scene: string
  objective: string
  tables: Table[]
  hints: [string, string, string]
  answer: string
  ordered?: boolean
  evidence: string
  finding: string
}

export const missions: Mission[] = [
  {
    id: 'P01', title: 'Pierwsza noc na dyżurze',
    scene: 'Inspektorka Lena Wysocka prowadzi sprawę zaginionego raportu. Ty zajmujesz się dowodami cyfrowymi. Lena udostępnia ci katalog archiwum: „Papierowy oryginał zniknął z sejfu, ale wpis powinien wciąż być w katalogu. Sprawdź, jak urząd oznaczył raport MR-041”.',
    objective: 'Pokaż numer, tytuł i status raportu MR-041. Zwróć kolumny reference, title, status, w tej kolejności.',
    tables: ['documents'],
    hints: ['Numer raportu znajdziesz w kolumnie reference.', 'Użyj WHERE, żeby ograniczyć wynik do jednego numeru. Wartość tekstową zapisz w apostrofach.', 'SELECT reference, title, status FROM documents WHERE reference = …'],
    answer: "SELECT reference, title, status FROM documents WHERE reference = 'MR-041'",
    evidence: 'Wpis z katalogu MR-041',
    finding: 'Katalog podaje status „Zatwierdzony”. Wysocka zapisuje wynik: „Zatwierdzony raport to jeszcze nie zgoda na otwarcie mostu. Musimy dotrzeć do treści oryginału. Zacznijmy od ustalenia, kto był w archiwum tej nocy”.',
  },
  {
    id: '01', title: 'Wejścia po zamknięciu',
    scene: 'Pierwszy rejestr jest już na twoim biurku. Zaczynamy od wejścia do archiwum w noc zaginięcia raportu. W systemie daty i godziny są zapisane razem.',
    objective: 'Zwróć occurred_at i card_id dla drzwi „archiwum” od 23:00 włącznie do północy, w nocy z 25 na 26 listopada 2026.',
    tables: ['access_logs'],
    hints: ['Podobne wpisy istnieją z innych dni i dla innych drzwi.', 'Połącz trzy warunki za pomocą AND: drzwi, dolna granica i górna granica.', "WHERE door = 'archiwum' AND occurred_at >= … AND occurred_at < …"],
    answer: "SELECT occurred_at, card_id FROM access_logs WHERE door = 'archiwum' AND occurred_at >= '2026-11-25 23:00' AND occurred_at < '2026-11-26 00:00'",
    evidence: 'Lista wejść z nocy zdarzenia',
    finding: 'W archiwum odnotowano trzy wejścia po 23:00. Światła zgasły o 23:17.',
  },
  {
    id: '02', title: 'Ostatnie wejście',
    scene: 'Wysocka wskazuje godzinę na kartce. „Ustal, która karta została użyta tuż przed 23:17.”',
    objective: 'Zwróć occurred_at i card_id z ostatniego wejścia do archiwum 25 listopada 2026 od 23:00 włącznie do 23:17 wyłącznie.',
    tables: ['access_logs'],
    hints: ['Ponownie użyj granic czasowych, tym razem zakończ na 23:17.', 'Sortuj od najpóźniejszego wpisu za pomocą DESC i zostaw jeden wynik.', 'ORDER BY occurred_at DESC, id DESC LIMIT …'],
    answer: "SELECT occurred_at, card_id FROM access_logs WHERE door = 'archiwum' AND occurred_at >= '2026-11-25 23:00' AND occurred_at < '2026-11-25 23:17' ORDER BY occurred_at DESC, id DESC LIMIT 1",
    evidence: 'Użycie karty K-017 o 23:11',
    finding: 'Karta K-017 otworzyła archiwum sześć minut przed przerwą.',
  },
  {
    id: '03', title: 'Co mówi rejestr kart?',
    scene: 'Administracja przesłała spis kart. Paweł Róg, ochroniarz z nocnej zmiany, twierdzi, że wyszedł jeszcze przed jedenastą.',
    objective: 'Zwróć assigned_to i card_type dla karty K-017.',
    tables: ['cards'],
    hints: ['Numer karty to jej id w rejestrze.', 'Pobierz nazwisko i typ, a WHERE zawęź wynik do numeru z ostatniego wejścia.', 'SELECT assigned_to, … FROM cards WHERE id = …'],
    answer: "SELECT assigned_to, card_type FROM cards WHERE id = 'K-017'",
    evidence: 'K-017 to karta rezerwowa przypisana Pawłowi',
    finding: 'To karta rezerwowa pod opieką Pawła. „Nazwisko w rejestrze mówi, kto odpowiadał za kartę. Porównaj wejścia o 23:03 i 23:11. Czy oba otwarcia przypisano temu samemu rodzajowi karty?” — mówi Wysocka.',
  },
  {
    id: '04', title: 'Dwie karty, jedno nazwisko',
    scene: 'Paweł miał własną kartę i opiekował się zapasową. Porównaj dwa ostatnie wejścia do archiwum przed przerwą. Czy za każdym razem użyto jego osobistej karty?',
    objective: 'Połącz access_logs z cards. Zwróć occurred_at i card_type dla wejść do „archiwum” 25 listopada 2026 od 23:00 włącznie do 23:17 wyłącznie. Posortuj od wcześniejszego wejścia.',
    tables: ['access_logs', 'cards'], ordered: true,
    hints: ['Godzina jest w access_logs, a typ karty w cards.', 'Połącz card_id z id, a potem użyj warunków z misji o wejściach. Sortuj rosnąco po czasie.', 'FROM access_logs a JOIN cards c ON c.id = a.…'],
    answer: "SELECT a.occurred_at, c.card_type FROM access_logs a JOIN cards c ON c.id = a.card_id WHERE a.door = 'archiwum' AND a.occurred_at >= '2026-11-25 23:00' AND a.occurred_at < '2026-11-25 23:17' ORDER BY a.occurred_at",
    evidence: 'O 23:03 użyto karty osobistej, o 23:11 rezerwowej',
    finding: 'Rejestr wejść i rejestr kart razem potwierdzają, że użyto dwóch różnych kart. Sprawdź, kto wypożyczył rezerwową.',
  },
  {
    id: '05', title: 'Rejestr wypożyczeń',
    scene: 'Wypożyczenia zawierają tylko identyfikator pracownika. Nazwiska są w osobnej tabeli.',
    objective: 'Dla każdego wypożyczenia K-017 zwróć full_name, issued_at, returned_at, od najwcześniejszego wydania.',
    tables: ['card_loans', 'employees'], ordered: true,
    hints: ['Pole employee_id prowadzi do rekordu pracownika.', 'Złącz tabele po identyfikatorze, odfiltruj kartę i posortuj po wydaniu.', 'FROM card_loans l JOIN employees e ON e.id = l.employee_id'],
    answer: "SELECT e.full_name, l.issued_at, l.returned_at FROM card_loans l JOIN employees e ON e.id = l.employee_id WHERE l.card_id = 'K-017' ORDER BY l.issued_at",
    evidence: 'Lista osób korzystających z K-017',
    finding: 'Kartę wypożyczano kilka razy. Dopiero porównanie z godziną wejścia wskaże właściwą osobę.',
  },
  {
    id: '06', title: 'Kto miał kartę o 23:11?',
    scene: 'Wysocka otwiera log z 23:11. „Kto w tym momencie miał K-017? Sprawdź też dopisek przy wypożyczeniu.”',
    objective: 'Zwróć full_name i note dla osoby, która miała kartę K-017 o 23:11 dnia 25 listopada 2026.',
    tables: ['card_loans', 'employees'],
    hints: ['Właściwe wypożyczenie obejmuje chwilę z logu.', 'Wydanie musi już istnieć, a zwrot musi być późniejszy albo nieodnotowany.', 'issued_at <= … AND (returned_at > … OR returned_at IS NULL)'],
    answer: "SELECT e.full_name, l.note FROM card_loans l JOIN employees e ON e.id = l.employee_id WHERE l.card_id = 'K-017' AND l.issued_at <= '2026-11-25 23:11' AND (l.returned_at > '2026-11-25 23:11' OR l.returned_at IS NULL)",
    evidence: 'Iga miała kartę o 23:11',
    finding: 'Kartę miała archiwistka Iga Borkowska. W notatce dopisanej przy zwrocie o 23:46 widnieje numer zlecenia kurierskiego KOP-041.',
  },
  {
    id: '07', title: 'Numer na kopercie',
    scene: 'Wysocka zdobyła rejestr zleceń kurierskich. Sprawdź numer KOP-041 z dopisku Igi. Numer widoczny na kopercie i wewnętrzny identyfikator przesyłki to dwa różne pola.',
    objective: 'Dla kodu KOP-041 zwróć id, origin i created_at z tabeli shipments.',
    tables: ['shipments'],
    hints: ['Kod z dopisku znajduje się w tracking_code.', 'Użyj WHERE, żeby znaleźć dokładnie jedną przesyłkę.', 'SELECT id, origin, created_at FROM shipments WHERE tracking_code = …'],
    answer: "SELECT id, origin, created_at FROM shipments WHERE tracking_code = 'KOP-041'",
    evidence: 'Kopertę KOP-041 zarejestrowano w archiwum',
    finding: 'Zlecenie założono o 23:46 w archiwum (ARCH). Numer 41 to wewnętrzny identyfikator, którym posługuje się rejestr skanów.',
  },
  {
    id: '08', title: 'Dwa skany w jednym miejscu',
    scene: 'Kurier odebrał kopertę następnego ranka. Jeden z punktów pojawia się w jej rejestrze więcej niż raz. Ustal, który.',
    objective: 'Dla shipment_id = 41 zwróć checkpoint i liczbę skanów dla punktów, w których odnotowano więcej niż jeden skan.',
    tables: ['shipment_scans'],
    hints: ['Najpierw odfiltruj skany innych przesyłek.', 'Użyj COUNT(*) z GROUP BY checkpoint. Warunek na liczbę skanów wpisz w HAVING.', 'WHERE shipment_id = … GROUP BY checkpoint HAVING COUNT(*) > …'],
    answer: 'SELECT checkpoint, COUNT(*) FROM shipment_scans WHERE shipment_id = 41 GROUP BY checkpoint HAVING COUNT(*) > 1',
    evidence: 'Dwa skany koperty w sortowni',
    finding: 'SORT to sortownia. Wysocka sprawdziła oba skany. O 08:05 kopertę przyjęto, a o 08:52 wydano. Koperta przeszła przez ten sam punkt raz, z dwoma różnymi zdarzeniami.',
  },
  {
    id: '09', title: 'Nazwisko na zleceniu',
    scene: 'Wysocka pyta, do kogo wysłano kopertę. Nazwisko adresata znajdziesz w zleceniu kurierskim.',
    objective: 'Połącz shipments z recipients i zwróć full_name oraz organization odbiorcy wskazanego przy KOP-041.',
    tables: ['shipments', 'recipients'],
    hints: ['W shipments jest identyfikator odbiorcy. Dane osoby są w recipients.', 'Połącz recipient_id z id, a potem odfiltruj kod przesyłki.', 'FROM shipments s JOIN recipients r ON r.id = s.…'],
    answer: "SELECT r.full_name, r.organization FROM shipments s JOIN recipients r ON r.id = s.recipient_id WHERE s.tracking_code = 'KOP-041'",
    evidence: 'Odbiorczyni wpisana w zleceniu to Marta Sowa',
    finding: 'Koperta była adresowana do niezależnej inspektorki Marty Sowy. Zlecenie wskazuje adresatkę. W rejestrze skanów możesz osobno potwierdzić przekazanie.',
  },
  {
    id: 'T02', title: 'Potwierdzenie przekazania',
    scene: 'Wysocka chce wiedzieć, czy kurier rzeczywiście oznaczył kopertę jako przekazaną. Sprawdź skan typu handoff.',
    objective: 'Zwróć checkpoint i scanned_at skanu typu handoff dla shipment_id = 41.',
    tables: ['shipment_scans'],
    hints: ['Potrzebujesz numeru przesyłki i typu zdarzenia.', 'Połącz warunki na shipment_id i event_type za pomocą AND.', 'WHERE shipment_id = … AND event_type = …'],
    answer: "SELECT checkpoint, scanned_at FROM shipment_scans WHERE shipment_id = 41 AND event_type = 'handoff'",
    evidence: 'Kurier zarejestrował przekazanie o 10:46',
    finding: 'Skan OFFICE z 10:46 potwierdza przekazanie w biurze. Nie zawiera nazwiska osoby, która fizycznie odebrała kopertę.',
  },
  {
    id: 'T01', title: 'Alibi ochroniarza',
    scene: 'Możesz dodatkowo porównać grafik Pawła z godziną podpisania wyjścia.',
    objective: 'Zwróć full_name, scheduled_end i signed_out_at dla Pawła Roga z 25 listopada 2026.',
    tables: ['shifts', 'employees'],
    hints: ['Godzinę planowaną i faktyczną znajdziesz w tabeli shifts.', 'Połącz grafik z pracownikami, a następnie odfiltruj osobę oraz dzień.', 'FROM shifts s JOIN employees e ON e.id = s.employee_id WHERE e.full_name = … AND s.shift_date = …'],
    answer: "SELECT e.full_name, s.scheduled_end, s.signed_out_at FROM shifts s JOIN employees e ON e.id = s.employee_id WHERE e.full_name = 'Paweł Róg' AND s.shift_date = '2026-11-25'",
    evidence: 'Podpis Pawła o 22:58',
    finding: 'Paweł podpisał wyjście o 22:58. O 23:03 czytnik odnotował jego K-021. Po ponownym pytaniu Paweł przyznał, że wrócił po telefon. Podpis kończy zmianę, ale nie dowodzi wyjścia z budynku.',
  },
  ...laterMissions,
]

export const chapters = [
  { number: '00', title: 'Prolog', levels: ['P01'] },
  { number: '01', title: 'Otwarty sejf', levels: ['01', '02', '03', 'T01'] },
  { number: '02', title: 'Cudza karta', levels: ['04', '05', '06'] },
  { number: '03', title: 'Koperta nr 41', levels: ['07', '08', '09', 'T02', 'T07', 'D01'] },
  { number: '04', title: 'Dwie wersje prawdy', levels: ['10', '11', '12', 'T03'] },
  { number: '05', title: 'Wspólne konto', levels: ['13', '14', '15', 'T04'] },
  { number: '06', title: 'Cena podpisu', levels: ['16', '17', '18', 'T05'] },
  { number: '07', title: 'Dziewięć minut', levels: ['19', '20', '21', 'T06', 'T08'] },
  { number: '08', title: 'Ostatni rekord', levels: ['22', '23', '24', 'F01'] },
]
