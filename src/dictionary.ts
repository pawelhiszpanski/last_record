import { t } from './language'

type Pair = [string,string]
const fields: Record<string,Pair> = {
  id:['Identyfikator rekordu','Record ID'],reference:['Numer dokumentu','Document reference'],serial:['Numer druku','Printed serial number'],seal:['Numer plomby','Seal number'],
  shipment_id:['Identyfikator przesyłki','Shipment ID'],received_by:['Osoba odbierająca','Received by'],employee_id:['Identyfikator pracownika','Employee ID'],
  opened_at:['Czas otwarcia','Opening time'],schedule_id:['Numer wpisu w harmonogramie','Schedule ID'],read_at:['Czas odczytania','Time read'],
  title:['Tytuł','Title'],status:['Stan wpisu','Record status'],door:['Drzwi z czytnikiem','Door with card reader'],occurred_at:['Czas zdarzenia','Event time'],
  card_id:['Numer karty','Card ID'],assigned_to:['Opiekun karty','Assigned custodian'],card_type:['Rodzaj karty','Card type'],full_name:['Imię i nazwisko','Full name'],
  issued_at:['Czas wydania','Issue time'],returned_at:['Czas zwrotu','Return time'],note:['Notatka w rejestrze','Register note'],shift_date:['Dzień zmiany','Shift date'],
  scheduled_end:['Planowany koniec zmiany','Scheduled end of shift'],signed_out_at:['Godzina podpisania wyjścia','Sign-out time'],tracking_code:['Kod śledzenia przesyłki','Tracking code'],
  origin:['Miejsce nadania','Origin'],created_at:['Czas utworzenia wpisu','Record creation time'],recipient_id:['Identyfikator adresata','Recipient ID'],
  checkpoint:['Punkt skanowania','Scanning point'],event_type:['Rodzaj zdarzenia','Event type'],scanned_at:['Czas skanowania','Scan time'],organization:['Organizacja','Organisation'],
  document_id:['Numer dokumentu','Document ID'],version_no:['Kolejny numer wersji','Revision number'],measurement_mm:['Pomiar w milimetrach','Measurement in mm'],
  recommendation:['Zalecenie komisji','Committee recommendation'],is_signed:['Podpisano (1) lub brak podpisu (0)','Signed (1) or unsigned (0)'],
  report_version_id:['Identyfikator wersji raportu','Report revision ID'],verified_at:['Czas weryfikacji','Verification time'],account_id:['Identyfikator konta','Account ID'],
  terminal_id:['Oznaczenie stanowiska','Workstation ID'],action:['Operacja w systemie','System action'],account_name:['Nazwa konta','Account name'],
  started_at:['Początek sesji','Session start'],ended_at:['Koniec sesji','Session end'],project_id:['Identyfikator projektu','Project ID'],
  signed_by:['Identyfikator osoby podpisującej','Signer ID'],signed_at:['Czas podpisania','Time signed'],category:['Kategoria usterki','Defect category'],
  found_at:['Czas wykrycia usterki','Time discovered'],resolved_at:['Czas usunięcia usterki','Resolution time'],defect_id:['Numer usterki','Defect ID'],
  checked_at:['Czas kontroli','Inspection time'],scheduled_for:['Zaplanowany termin','Scheduled time'],request_deadline:['Termin złożenia wniosku','Request deadline'],vote_at:['Termin głosowania','Vote time'],
  branch:['Oddział biblioteki','Library branch'],borrowed_on:['Data wypożyczenia','Loan date'],returned_on:['Data zwrotu','Return date'],book_id:['Numer książki','Book ID'],
  year:['Rok wydania','Publication year'],genre:['Gatunek','Genre'],version:['Kolejny numer ceny','Price revision'],price:['Cena','Price']
}
const values: Record<string,Pair> = {
  NULL:['Brak wartości, sprawdź przez IS NULL','Missing value, test with IS NULL'],
  KEEP_CLOSED:['Pozostawić zamknięty','Keep closed'], REOPEN:['Otworzyć ponownie','Reopen'], VERIFIED:['Podpis potwierdzony','Signature verified'],UNSIGNED:['Bez podpisu','Unsigned'],
  ARCH:['Archiwum','Archive'],URZAD:['Urząd','City hall'],SORT:['Sortownia','Sorting depot'],OFFICE:['Biuro','Office'],
  handoff:['Przekazanie','Handoff'],pickup:['Odbiór przez kuriera','Courier pickup'],arrival:['Przyjęcie','Arrival'],release:['Wydanie','Release'],
  EDIT:['Edycja','Edit'],VIEW:['Podgląd','View'],PUBLISH:['Publikacja','Publish'],EXPORT:['Eksport','Export'],ENTRY:['Wejście','Entry'],
  POWER_OFF:['Wyłączenie zasilania','Power off'],POWER_ON:['Przywrócenie zasilania','Power restored'],
  JOINT:['Złącze','Joint'],DRAINAGE:['Odwodnienie','Drainage'],LIGHTING:['Oświetlenie','Lighting'],
  crime:['Kryminał','Crime fiction'],science:['Nauka','Science'],adventure:['Przygodowa','Adventure'],East:['Wschód','East'],West:['Zachód','West'],North:['Północ','North'],
  archiwum:['Archiwum','Archive'],magazyn:['Magazyn','Warehouse'],osobista:['Karta osobista','Personal card'],rezerwowa:['Karta zapasowa','Spare card'],serwisowa:['Karta serwisowa','Service card'],
  Zatwierdzony:['Zatwierdzono dokument','Approved document'],'W przeglądzie':['Trwa przegląd','Under review'],Zarchiwizowany:['W archiwum','Archived']
}
export function meaning(key:string, value=false) {
  const dict=value?values:fields
  return Object.hasOwn(dict,key)?t(...dict[key]):''
}

export const links = [
  ['loans.book_id','books.id'],['originals.serial','receipts.serial'],['originals.seal','receipts.seal'],
  ['safe_log.employee_id','employees.id'],['notices.employee_id','employees.id'],
  ['access_logs.card_id','cards.id'],['card_loans.card_id','cards.id'],
  ['card_loans.employee_id','employees.id'],['shifts.employee_id','employees.id'],
  ['shipments.recipient_id','recipients.id'],['shipment_scans.shipment_id','shipments.id'],
  ['signature_registry.report_version_id','report_versions.id'],['audit_events.account_id','user_accounts.id'],
  ['audit_events.terminal_id','terminal_sessions.terminal_id'],['terminal_sessions.employee_id','employees.id'],
  ['acceptances.signed_by','employees.id'],['defects.project_id','acceptances.project_id'],
  ['power_events.schedule_id','maintenance_schedule.id'],['council_agenda.report_version_id','report_versions.id'],
  ['council_agenda.report_version_id','audit_events.report_version_id']
]
