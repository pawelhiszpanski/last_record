import type { Mission } from './case'

type Copy = Pick<Mission, 'title' | 'scene' | 'objective' | 'hints' | 'evidence' | 'finding'>
type Localized = [string, string]
type Content = [Localized, Localized, Localized, Localized, Localized, Localized]

function level(id: string, tables: Mission['tables'], answer: string, content: Content, ordered = false) {
  const [title, scene, objective, hint, evidence, finding] = content
  const copy = (lang: 0 | 1): Copy => ({
    title: title[lang], scene: scene[lang], objective: objective[lang],
    hints: [hint[lang], answer.split(/\b(?:WHERE|ORDER BY|LEFT JOIN|JOIN|UNION ALL)\b/)[0].trim() + ' …',
      answer.replace(/'[^']*'|\b\d+\b/g, '…')],
    evidence: evidence[lang], finding: finding[lang],
  })
  return { mission: { id, tables, answer, ordered, ...copy(0) }, english: copy(1), explanation: hint }
}

const levels = [
  level('T07', ['safe_log','employees'], "SELECT e.full_name, s.opened_at FROM safe_log s JOIN employees e ON e.id = s.employee_id WHERE s.reference = 'MR-041'", [
    ['Klucz do sejfu', 'The safe key'],
    ['Dostęp do archiwum i otwarcie sejfu to dwa różne zdarzenia. Sejf zapisuje identyfikator pracownika użyty przy pobraniu teczki.', 'The archive and safe have separate locks. The safe logs the staff ID used to take out a file.'],
    ['Dla MR-041 pokaż full_name i opened_at.', 'For MR-041 return full_name and opened_at.'],
    ['Połącz employee_id z id pracownika i wybierz numer raportu.', 'Match employee_id to the employee ID and filter by reference.'],
    ['Sejf • identyfikator Igi o 23:15', 'Safe • Iga’s ID at 23:15'],
    ['Identyfikator Igi otworzył sejf dwie minuty przed zgaśnięciem światła. Nie trzeba było czekać na ciemność.', 'Iga’s ID opened the safe two minutes before the lights went out. No need to wait for darkness.'],
  ]),
  level('D01', ['originals','receipts'], "SELECT o.reference, r.received_by FROM originals o JOIN receipts r ON r.serial = o.serial AND r.seal = o.seal WHERE r.shipment_id = 41", [
    ['Numer na plombie', 'The seal number'],
    ['Biuro inspektorki przesłało protokół otwarcia koperty. Numery druków bywają powtarzane. Sprawdź również plombę.', 'The inspector’s office sent an opening record. Serial numbers can repeat. Check the seal as well.'],
    ['Dla przesyłki 41 zwróć reference i received_by. Dopasuj serial oraz seal do rejestru oryginałów.', 'For shipment 41 return reference and received_by. Match both serial and seal against the originals register.'],
    ['Połącz rejestry przez dwa warunki w ON połączone AND. Ogranicz wynik do przesyłki 41.', 'Use two conditions joined by AND in ON. Filter for shipment 41.'],
    ['Oryginał MR-041 u Marty Sowy', 'Marta Sowa has the original MR-041'],
    ['Numer PN-805 i plomba R17 pasują. Oryginał jest u Sowy. Teraz Sowa może odczytać zalecenie komisji.', 'PN-805 and seal R17 match. Sowa has the original. Sowa can now read the committee’s recommendation.'],
  ]),
  level('10', ['report_versions'], "SELECT id, version_no, created_at FROM report_versions WHERE document_id = 'MR-041' ORDER BY version_no", [
    ['Historia raportu', 'Report History'],
    ['Marta Sowa pokazuje Wysockiej oryginał z archiwum. Sprawdź historię cyfrowych wersji dokumentu.', 'Marta Sowa shows Wysocka the original she received from the archive. The catalogue also keeps the digital revision history.'],
    ['Zwróć id, version_no i created_at wersji MR-041, od najstarszej po numerze wersji.', 'Return id, version_no and created_at for MR-041, ordered by version number from earliest.'],
    ['WHERE ogranicza wynik do raportu, a ORDER BY version_no układa kolejne wersje.', 'WHERE selects the report and ORDER BY version_no puts its revisions in order.'],
    ['Historia wersji MR-041', 'Revision history of MR-041'],
    ['Na podpisanym oryginale widnieje 25 listopada, godz. 14:00. W katalogu odpowiada mu wersja 412. Następna jest 413.', 'The signed original is dated 25 November at 14:00. That matches version 412 in the catalogue. Version 413 follows.'],
  ], true),
  level('11', ['report_versions'], 'SELECT b.measurement_mm, a.measurement_mm, b.recommendation, a.recommendation FROM report_versions b JOIN report_versions a ON a.document_id = b.document_id AND a.version_no = b.version_no + 1 WHERE b.id = 412', [
    ['Te same pomiary', 'Same Measurements'],
    ['Porównaj podpisaną wersję 412 z jej bezpośrednią następczynią. Oba wpisy są w tej samej tabeli.', 'Compare signed version 412 with its immediate successor. Both rows are in the same table.'],
    ['Zwróć w kolejności stary pomiar, nowy pomiar, stare zalecenie i nowe zalecenie.', 'Return the old measurement, new measurement, old recommendation and new recommendation, in that order.'],
    ['Nadaj tabeli dwa aliasy. Dopasuj ten sam document_id i numer nowej wersji o jeden większy.', 'Give the table two aliases. Match document_id and the next version number.'],
    ['Pomiar 18 mm pozostał bez zmian', 'The 18 mm measurement stayed the same'],
    ['Pomiar nadal wynosił 18 mm. Zmieniono zalecenie KEEP_CLOSED na REOPEN.', 'The measurement stayed at 18 mm. The recommendation changed from KEEP_CLOSED to REOPEN.'],
  ]),
  level('12', ['report_versions'], "SELECT a.id, a.created_at, a.recommendation FROM report_versions b JOIN report_versions a ON a.document_id = b.document_id AND a.version_no = b.version_no + 1 WHERE a.document_id = 'MR-041' AND a.created_at > '2026-11-25 14:00' AND a.recommendation <> b.recommendation", [
    ['Moment zmiany', 'When the Recommendation Changed'],
    ['W katalogu jest jeszcze poranna kopia. Wysocka potrzebuje wersji, w której zalecenie faktycznie się zmieniło.', 'The catalogue also contains a morning copy. Wysocka needs the version where the recommendation actually changed.'],
    ['Dla MR-041 po publikacji o 14:00 dnia 25.11.2026 zwróć id, created_at i recommendation wersji różniących się zaleceniem od bezpośredniej poprzedniczki.', 'For MR-041 after publication at 14:00 on 25 November 2026, return id, created_at and recommendation where the recommendation differs from the preceding version.'],
    ['Porównaj sąsiednie wersje przez <> i nałóż warunek czasu na nowszą wersję.', 'Compare consecutive versions with <> and filter the timestamp of the newer version.'],
    ['Zalecenie zmieniono w wersji 413', 'The recommendation changed in version 413'],
    ['Wersja 413 z 22:11 to moment zmiany. Kolejna wersja powtarza już to samo zalecenie.', 'The change occurred in version 413 at 22:11. The following version carries the same recommendation.'],
  ]),
  level('T03', ['report_versions','signature_registry'], "SELECT v.id, s.verified_at FROM report_versions v JOIN signature_registry s ON s.report_version_id = v.id WHERE v.document_id = 'MR-041' AND s.status = 'VERIFIED'", [
    ['Niezależny podpis', 'Independent Signature'],
    ['Rejestr komisji pozwala potwierdzić podpis bez wskazywania, kto przekazał papier.', 'The committee register can verify the signature independently of who supplied the paper.'],
    ['Zwróć id wersji i verified_at dla wpisów MR-041 o statusie VERIFIED.', 'Return the version id and verified_at for MR-041 entries with status VERIFIED.'],
    ['Połącz report_version_id z id i filtruj status w rejestrze podpisów.', 'Join report_version_id to id and filter the signature status.'],
    ['Komisja zweryfikowała podpis wersji 412', 'The committee verified version 412'],
    ['Komisja potwierdziła podpis wersji 412. Rada może odroczyć głosowanie bez ujawniania źródła.', 'The committee verified the signature on version 412. The council can defer the vote without naming the source.'],
  ]),
  level('13', ['audit_events','user_accounts'], "SELECT a.id, u.account_name, a.terminal_id FROM audit_events a JOIN user_accounts u ON u.id = a.account_id WHERE a.report_version_id = 413 AND a.action = 'EDIT'", [
    ['Ślad edycji', 'The edit log'],
    ['Rejestr audytu odróżnia edycję od wyświetlenia dokumentu.', 'The audit distinguishes editing a document from viewing it.'],
    ['Dla zdarzenia EDIT wersji 413 zwróć id wpisu audytu, account_name i terminal_id.', 'For an EDIT of version 413, return the audit id, account_name and terminal_id.'],
    ['Dopasuj account_id do konta i sprawdź jednocześnie wersję oraz akcję.', 'Join account_id to the login and filter for both version and action.'],
    ['Edycję zapisało konto shared_editor na ENG-2', 'shared_editor logged the edit from ENG-2'],
    ['Wpis 51 pochodzi ze wspólnego loginu. Sprawdź, czyja sesja obejmuje czas edycji na tym terminalu.', 'Entry 51 uses a shared login. Find whose session covers that terminal and timestamp.'],
  ]),
  level('14', ['audit_events','terminal_sessions'], 'SELECT s.id, s.employee_id FROM audit_events a JOIN terminal_sessions s ON s.terminal_id = a.terminal_id AND a.occurred_at >= s.started_at AND a.occurred_at < s.ended_at WHERE a.id = 51', [
    ['Właściwy terminal', 'The Right Terminal'],
    ['Na kilku terminalach logowano się jednocześnie. Na ENG-2 sesje też zmieniały się w trakcie wieczoru.', 'Several terminals were active at once. ENG-2 also changed users that evening.'],
    ['Dla wpisu audytu 51 zwróć id sesji i employee_id. Dopasuj terminal, a moment edycji ma należeć do przedziału od rozpoczęcia sesji, włącznie, do jej końca, wyłącznie.', 'For audit entry 51 return the session id and employee_id. Match the terminal and include the start time but exclude the end time.'],
    ['JOIN dopasowuje terminal i sprawdza obie granice przedziału przed filtrowaniem wpisu.', 'JOIN matches the terminal and both time boundaries before the audit entry is filtered.'],
    ['Edycja pasuje do sesji 71', 'The edit matches session 71'],
    ['Sesja 71 wskazuje pracownika 3. Teraz można ustalić nazwisko i związek z odbiorem remontu.', 'Session 71 points to employee 3. Now you can recover the name and look for a link to the repair sign-off.'],
  ]),
  level('15', ['terminal_sessions','employees','acceptances'], "SELECT s.id, e.full_name, p.id FROM terminal_sessions s JOIN employees e ON e.id = s.employee_id LEFT JOIN acceptances p ON p.signed_by = e.id AND p.project_id = 'BR-01' WHERE s.id IN (71,72) ORDER BY s.id", [
    ['Kto podpisał odbiór?', 'Who Signed Off on the Repairs?'],
    ['Porównaj sesję z terminalu inżyniera z równoległą sesją archiwum. Zachowaj obie, nawet jeśli nie ma podpisu przy projekcie mostu.', 'Compare the engineering session with the overlapping archive session. Keep both even when the person did not sign off on the bridge.'],
    ['Dla sesji 71 i 72 zwróć id sesji, full_name i id protokołu BR-01 lub NULL, w kolejności id sesji.', 'For sessions 71 and 72 return session id, full_name and the BR-01 sign-off id or NULL, ordered by session id.'],
    ['Nazwisko pobierz przez JOIN, protokół przez LEFT JOIN. Warunek projektu umieść w ON.', 'Use JOIN for names and LEFT JOIN for sign-offs. Keep the project condition in ON.'],
    ['Marek Lis figuruje przy sesji 71 i protokole 81', 'Marek Lis appears on session 71 and sign-off 81'],
    ['Sesję edycji przypisano Markowi Lisowi. Marek podpisał też protokół odbioru nr 81. Iga była zalogowana na innym terminalu.', 'The edit session is associated with Marek Lis, who signed bridge report 81. Iga was logged in at another terminal.'],
  ], true),
  level('T04', ['terminal_sessions'], "SELECT id, terminal_id, employee_id FROM terminal_sessions WHERE started_at <= '2026-11-25 22:11' AND ended_at > '2026-11-25 22:11'", [
    ['Jedna godzina, dwie sesje', 'One Timestamp, Two Sessions'],
    ['Sprawdź, jak wyglądałby trop, gdybyś miał tylko godzinę.', 'Check what the evidence would look like if you only had the timestamp.'],
    ['Zwróć id, terminal_id i employee_id sesji aktywnych 25.11.2026 o 22:11, ze wszystkich terminali.', 'Return id, terminal_id and employee_id for all sessions active at 22:11 on 25 November 2026.'],
    ['Sesja musi już trwać i jeszcze się nie zakończyć. Nie dodawaj filtra terminala.', 'A session must have started and not ended yet. Leave out the terminal filter.'],
    ['O 22:11 aktywne były dwie sesje', 'Two sessions were active at 22:11'],
    ['Sama godzina dałaby dwa dopasowania. Terminal pozwala odróżnić, który wpis dotyczy edycji.', 'The timestamp alone produces two matches. The terminal identifies the relevant session.'],
  ]),
  level('16', ['defects','acceptances'], "SELECT id, category, found_at FROM defects WHERE project_id = 'BR-01' AND found_at < (SELECT signed_at FROM acceptances WHERE id = 81)", [
    ['Co było wiadomo?', 'What Was Already Known?'],
    ['Protokół 81 ma datę odbioru. Ustal, które usterki wówczas już zgłoszono.', 'Sign-off 81 records when the repairs were accepted. Identify the defects reported before that point.'],
    ['Zwróć id, category i found_at usterek BR-01 wykrytych przed podpisaniem protokołu 81.', 'Return id, category and found_at for BR-01 defects found before sign-off 81 was signed.'],
    ['Pobierz signed_at pojedynczym podzapytaniem i porównaj z found_at.', 'Get signed_at in a scalar subquery and compare it with found_at.'],
    ['Cztery usterki zgłoszono przed odbiorem', 'Four defects were reported before sign-off'],
    ['Część zgłoszeń można było zamknąć przed podpisaniem. Sprawdź, które były wtedy wciąż otwarte.', 'Some defects could have been resolved before sign-off. Check which were still open.'],
  ]),
  level('17', ['defects','acceptances'], "SELECT d.id, d.category, d.resolved_at FROM defects d JOIN acceptances a ON a.project_id = d.project_id WHERE a.id = 81 AND d.found_at < a.signed_at AND (d.resolved_at > a.signed_at OR d.resolved_at IS NULL)", [
    ['Otwarte usterki', 'Open Defects'],
    ['Brak daty zamknięcia oznacza otwarte zgłoszenie. Zamknięcie dzień po podpisie też nie zmienia stanu w chwili odbioru.', 'A missing resolution date means the issue is open. A later resolution also leaves it open at sign-off.'],
    ['Zwróć id, category i resolved_at usterek wykrytych przed odbiorem 81 oraz otwartych w chwili podpisu.', 'Return id, category and resolved_at for defects found before sign-off 81 that were open when it was signed.'],
    ['Połącz projekt z protokołem i użyj OR z IS NULL przy warunku na resolved_at.', 'Join the project to its sign-off and use OR with IS NULL for resolved_at.'],
    ['Trzy usterki wciąż były otwarte', 'Three defects were still open'],
    ['Dwie usterki dotyczyły złączy, jedna odwodnienia. Odbiór podpisano, mimo że pozostały otwarte.', 'Two defects concerned joints and one concerned drainage. The repairs were signed off while they remained open.'],
  ]),
  level('18', ['defects','acceptances'], "WITH open_defects AS (SELECT d.category FROM defects d JOIN acceptances a ON a.project_id = d.project_id WHERE a.id = 81 AND d.found_at < a.signed_at AND (d.resolved_at > a.signed_at OR d.resolved_at IS NULL)) SELECT category, COUNT(*) FROM open_defects GROUP BY category ORDER BY category", [
    ['Bilans odbioru', 'The Sign-off Summary'],
    ['Wysocka potrzebuje krótkiego podsumowania do akt.', 'Wysocka needs a short summary for the case file.'],
    ['Dla usterek otwartych w chwili odbioru 81 zwróć category i liczbę usterek, alfabetycznie według kategorii.', 'For defects open at sign-off 81 return category and defect count, sorted by category.'],
    ['Nazwij zbiór otwartych usterek w WITH. W zapytaniu głównym użyj GROUP BY i COUNT(*).', 'Name the open set with WITH. Use GROUP BY and COUNT(*) in the main query.'],
    ['Bilans otwartych usterek według kategorii', 'Open defects counted by category'],
    ['W chwili podpisu otwarte były trzy zgłoszenia w dwóch kategoriach. To powód do kontroli odbioru. Sam bilans nie wyjaśnia, kto zmienił raport.', 'Three defects in two categories were open at sign-off. That warrants a review, but cannot identify the editor.'],
  ], true),
  level('T05', ['inspection_entries'], 'SELECT defect_id, MAX(checked_at) FROM inspection_entries WHERE defect_id IN (91,92,95) GROUP BY defect_id', [
    ['Ostatnie kontrole', 'Latest Inspections'],
    ['Każda usterka mogła mieć kilka wpisów kontroli.', 'Each defect may have several inspection entries.'],
    ['Zwróć defect_id i najpóźniejsze checked_at dla usterek 91, 92 i 95.', 'Return defect_id and latest checked_at for defects 91, 92 and 95.'],
    ['Ogranicz identyfikatory przez IN. Grupuj po defect_id i oblicz MAX(checked_at).', 'Filter IDs with IN. Group by defect_id and calculate MAX(checked_at).'],
    ['Ostatnie kontrole trzech usterek', 'Latest inspections for three defects'],
    ['Część kontroli odbyła się już po podpisaniu odbioru.', 'Some inspections took place only after the repairs were signed off.'],
  ]),
  level('19', ['access_logs','power_events'], "SELECT occurred_at, 'ENTRY' FROM access_logs WHERE card_id = 'K-017' AND door = 'archiwum' AND occurred_at = '2026-11-25 23:11' UNION ALL SELECT occurred_at, event_type FROM power_events WHERE schedule_id = 31 ORDER BY occurred_at", [
    ['Minuta po minucie', 'Minute by Minute'],
    ['Połącz użycie karty z przerwą w zasilaniu na jednej osi czasu.', 'Put the card swipe and the outage on one timeline.'],
    ['Zwróć czas i typ zdarzenia dla wejścia K-017 do archiwum 25.11.2026 o 23:11 (typ ENTRY) oraz obu zdarzeń zasilania z planu 31. Posortuj od najwcześniejszego.', 'Return time and event type for K-017 entering the archive at 23:11 on 25 November 2026 (type ENTRY) and both power events for schedule 31. Sort earliest first.'],
    ['Oba SELECT muszą zwrócić po dwie kolumny. Połącz je przez UNION ALL i posortuj całość.', 'Both SELECTs need two columns. Stack the rows with UNION ALL and sort the combined result.'],
    ['Wejście nastąpiło przed dziewięciominutową przerwą', 'Entry preceded the nine-minute outage'],
    ['Kartę odczytano o 23:11. Zasilanie wyłączono o 23:17 i przywrócono o 23:26.', 'The card was read at 23:11. Power went off at 23:17 and returned at 23:26.'],
  ], true),
  level('20', ['power_events','maintenance_schedule'], "SELECT m.created_at, m.scheduled_for, p.occurred_at FROM power_events p JOIN maintenance_schedule m ON m.id = p.schedule_id WHERE p.schedule_id = 31 AND p.event_type = 'POWER_OFF' AND m.created_at < p.occurred_at", [
    ['Próba zaplanowana wcześniej', 'A Scheduled Test'],
    ['Trzeba odróżnić godzinę zdarzenia od chwili wpisania go do grafiku.', 'Separate the event time from when someone entered the test in the schedule.'],
    ['Dla wyłączenia POWER_OFF z planu 31 zwróć created_at, scheduled_for i occurred_at, jeśli wpis w grafiku powstał przed wyłączeniem.', 'For POWER_OFF on schedule 31, return created_at, scheduled_for and occurred_at only if the schedule was created before the shutdown.'],
    ['Połącz schedule_id z id. Porównaj created_at z occurred_at, a scheduled_for pokaż w wyniku.', 'Join schedule_id to id. Compare created_at with occurred_at and include scheduled_for in the output.'],
    ['Próbę wpisano do grafiku 23 listopada', 'The test was scheduled on 23 November'],
    ['Wpis w grafiku powstał dwa dni przed zniknięciem raportu. Przerwa była zaplanowaną próbą, podczas której Iga miała jeszcze kartę.', 'The test was entered in the schedule two days before the report disappeared. Iga still held the card during the scheduled outage.'],
  ]),
  level('21', ['access_logs','power_events','shipment_scans'], "WITH timeline AS (SELECT occurred_at AS time, 'ENTRY' AS event FROM access_logs WHERE card_id = 'K-017' AND door = 'archiwum' AND occurred_at = '2026-11-25 23:11' UNION ALL SELECT occurred_at, event_type FROM power_events WHERE schedule_id = 31 UNION ALL SELECT scanned_at, event_type FROM shipment_scans WHERE shipment_id = 41 AND event_type IN ('pickup','handoff')) SELECT time, event FROM timeline ORDER BY time, event", [
    ['Pełna oś czasu', 'Reconstruct the Timeline'],
    ['W aktach są trzy źródła. Zestaw je jako jeden porządek zdarzeń dla raportu.', 'The file contains three sources. Assemble them into one timeline for the report.'],
    ['Zwróć czas i typ dla wejścia K-017 jak w misji 19, zdarzeń zasilania z planu 31 oraz zdarzeń pickup i handoff koperty 41. Posortuj najpierw po czasie, potem po typie.', 'Return time and type for the K-017 entry from mission 19, power events on schedule 31 and shipment 41 pickup and handoff. Sort by time, then event type.'],
    ['Zbierz trzy SELECT w CTE, łącząc je przez UNION ALL. W zewnętrznym SELECT posortuj oś.', 'Combine three SELECTs with UNION ALL in a CTE, then sort in the outer SELECT.'],
    ['Oś czasu łączy kartę, przerwę i drogę koperty', 'Timeline links the card, outage and envelope'],
    ['Kopertę odebrano z archiwum o 07:12 i przekazano o 10:46. Przerwa w zasilaniu nastąpiła poprzedniej nocy.', 'The envelope was collected at 07:12 and handed over at 10:46. The outage was the preceding night.'],
  ], true),
  level('T06', ['council_deadlines'], "SELECT request_deadline, vote_at FROM council_deadlines WHERE project_id = 'BR-01'", [
    ['Okno na odroczenie', 'The Deferral Window'],
    ['Sekretariat udostępnił terminarz posiedzenia. Sprawdź, jak długo można formalnie wstrzymać głosowanie.', 'The clerk released the schedule. Check how much time the investigators had to request a deferral.'],
    ['Zwróć request_deadline i vote_at dla projektu BR-01.', 'Return request_deadline and vote_at for BR-01.'],
    ['Wybierz dwie kolumny i odfiltruj sprawę po project_id.', 'Select the two columns and filter by project_id.'],
    ['Termin wniosku i głosowania dla BR-01', 'BR-01 deferral deadline and vote time'],
    ['Termin wcześniejszego wniosku to 27 listopada o 12:00. Głosowanie zaplanowano na 29 listopada o 16:00.', 'The early motion deadline was 27 November at noon. The vote was scheduled for 29 November at 16:00.'],
  ]),
  level('T08', ['notices','employees'], "SELECT e.full_name, n.read_at FROM notices n JOIN employees e ON e.id = n.employee_id WHERE n.schedule_id = 31 AND n.read_at IS NOT NULL", [
    ['Kto wiedział?', 'Who knew?'],
    ['Serwis zapisał potwierdzenia odczytu zawiadomień. Brak potwierdzenia nie wyklucza wiedzy z innego źródła.', 'Maintenance recorded read receipts. A missing receipt cannot rule out other sources.'],
    ['Dla próby 31 pokaż full_name i read_at osób z potwierdzonym odczytem.', 'For test 31 show full_name and read_at for confirmed readers.'],
    ['Połącz employee_id z id i wyklucz puste read_at.', 'Join employee_id to id and exclude missing read_at values.'],
    ['Iga przeczytała zawiadomienie o 18:05', 'Iga read the notice at 18:05'],
    ['Iga wiedziała o próbie. Sam odczyt nie dowodzi, że zaplanowała wyniesienie dokumentu na czas przerwy.', 'Iga knew about the test. Reading the notice does not establish that she timed the removal to coincide with it.'],
  ]),
  level('22', ['council_agenda','report_versions'], "SELECT v.id, v.version_no, v.recommendation FROM council_agenda a JOIN report_versions v ON v.id = a.report_version_id WHERE a.project_id = 'BR-01'", [
    ['Dokument dla rady', 'The Council’s Copy'],
    ['Przed posiedzeniem dostajesz agendę. Sprawdź, do której wersji prowadzi jej załącznik.', 'The agenda arrives before the meeting. Check which revision it points to.'],
    ['Dla BR-01 zwróć id wersji, version_no i recommendation dokumentu wskazanego w agendzie.', 'For BR-01, return the version id, version_no and recommendation linked from the agenda.'],
    ['Połącz report_version_id z id wersji. Projekt znajduje się w agendzie.', 'Join report_version_id to the revision ID. Filter the project in the agenda.'],
    ['Rada dostała zmienioną wersję 413', 'The council received changed version 413'],
    ['Załącznik dla rady sugeruje otwarcie mostu. To wersja 413.', 'The council attachment recommends reopening. It is version 413.'],
  ]),
  level('23', ['report_versions'], 'SELECT id, recommendation FROM report_versions WHERE id IN (412,413) ORDER BY id', [
    ['Dwa zalecenia', 'Two Recommendations'],
    ['Takie zestawienie będzie czytelne na posiedzeniu: podpisana wersja i załącznik dla rady obok siebie.', 'The council needs a concise comparison of the signed copy and the attachment.'],
    ['Zwróć id i recommendation dla wersji 412 oraz 413, w kolejności id.', 'Return id and recommendation for versions 412 and 413, ordered by id.'],
    ['Użyj IN z dwoma identyfikatorami i dodaj ORDER BY.', 'Use IN with two IDs and add ORDER BY.'],
    ['Podpisana wersja i załącznik zalecają przeciwne decyzje', 'The signed version and attachment recommend opposite decisions'],
    ['Wersja 412 zaleca pozostawienie mostu zamkniętego, wersja 413 jego otwarcie.', 'Version 412 recommends keeping the bridge closed. Version 413 recommends reopening.'],
  ], true),
  level('24', ['council_agenda','audit_events','terminal_sessions','employees'], "WITH matches AS (SELECT a.report_version_id, a.id AS audit_id, s.id AS session_id, s.employee_id FROM audit_events a JOIN terminal_sessions s ON s.terminal_id = a.terminal_id AND a.occurred_at >= s.started_at AND a.occurred_at < s.ended_at WHERE a.action = 'EDIT') SELECT c.report_version_id, m.audit_id, m.session_id, e.full_name FROM council_agenda c JOIN matches m ON m.report_version_id = c.report_version_id JOIN employees e ON e.id = m.employee_id WHERE c.project_id = 'BR-01'", [
    ['Łańcuch dowodów', 'The Chain of Evidence'],
    ['Połącz załącznik z posiedzenia z edycją, sesją i nazwiskiem. W ten sposób wniosek będzie dało się odtworzyć z akt.', 'Link the attachment to the edit, session and employee. A reader should be able to reconstruct the conclusion.'],
    ['Dla BR-01 zwróć id wersji z agendy, id wpisu EDIT, id sesji zgodnej z terminalem i czasem edycji, oraz full_name.', 'For BR-01 return the agenda version ID, EDIT audit ID, session ID matching terminal and edit time, and full_name.'],
    ['Zbuduj w WITH dopasowania edycji do sesji, a następnie połącz je z agendą po wersji i z pracownikami po identyfikatorze.', 'Build edit-to-session matches in WITH, then join them to the agenda by version and to employees by employee ID.'],
    ['Załącznik 413 prowadzi przez edycję 51 i sesję 71 do Marka Lisa', 'Attachment 413 links through edit 51 and session 71 to Marek Lis'],
    ['Łańcuch 413 → 51 → 71 → Marek Lis łączy załącznik rady z sesją pracownika. Raport jest gotowy do złożenia.', 'The chain 413 → 51 → 71 → Marek Lis links the council attachment to an employee session. The report is ready to submit.'],
  ]),
  level('F01', [], '', [
    ['Raport końcowy', 'Final Report'],
    ['Wysocka czeka na wnioski przed posiedzeniem rady.', 'Wysocka is waiting for your conclusions before the council meeting.'],
    ['Przypisz dowody do ustaleń i zdecyduj, jak przekazać informacje o Idze.', 'Match evidence to the findings and decide how to handle information about Iga.'],
    ['Szukaj dowodów na drogę oryginału, na edycję wersji dla rady i na przyczynę przerwy.', 'Look for records about the original, the council edition, and the outage.'],
    ['Raport przekazany Wysockiej', 'Report submitted to Wysocka'],
    ['Śledztwo trafiło do akt.', 'The investigation was filed.'],
  ]),
]

export const laterMissions = levels.map(item => item.mission)
export const laterEnglish = Object.fromEntries(levels.map(item => [item.mission.id, item.english]))
export const laterExplanations = Object.fromEntries(levels.map(item => [item.mission.id, item.explanation]))
