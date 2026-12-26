import { t } from './language'
import { laterExplanations } from './final-chapters'

export const solutionNotes: Record<string, [string[], string[]]> = {
  P01: [
    ['SELECT wybiera numer, tytuł i status.', 'FROM wskazuje katalog.', 'WHERE zostawia tylko raport o numerze MR-041.'],
    ['SELECT chooses the reference, title and status.', 'FROM reads the catalogue.', 'WHERE keeps only report MR-041.'],
  ],
  '01': [
    ['SELECT zwraca godzinę i numer karty.', 'FROM czyta logi wejść.', 'WHERE wymaga drzwi archiwum i dopasowania do zakresu od 23:00 do północy.'],
    ['SELECT returns the timestamp and card number.', 'FROM reads the entry log.', 'WHERE includes only the archive door and the time range from 23:00 to midnight.'],
  ],
  '02': [
    ['SELECT i FROM pobierają godzinę oraz kartę z logów.', 'WHERE zawęża wejścia do archiwum przed 23:17.', 'ORDER BY DESC układa je od najpóźniejszego. LIMIT 1 zostawia pierwszy wpis.'],
    ['SELECT and FROM retrieve the timestamp and card from the log.', 'WHERE narrows the archive entries to the period before 23:17.', 'ORDER BY DESC puts the latest first. LIMIT 1 keeps that entry.'],
  ],
  '03': [
    ['SELECT wybiera obie potrzebne kolumny z rejestru kart.', 'WHERE wybiera konkretną kartę po jej identyfikatorze.'],
    ['SELECT chooses both required columns from the card register.', 'WHERE selects the specific card by its ID.'],
  ],
  '04': [
    ['SELECT pobiera godzinę z logu i typ z rejestru kart.', 'JOIN dopasowuje numer z logu do identyfikatora karty.', 'WHERE ogranicza drzwi i czas. ORDER BY układa zdarzenia chronologicznie.'],
    ['SELECT gets the timestamp from the log and the card type from the register.', 'JOIN matches the log’s card number to the card ID.', 'WHERE limits the door and time. ORDER BY puts events in chronological order.'],
  ],
  '05': [
    ['SELECT bierze nazwisko z employees i czasy z card_loans.', 'JOIN dopasowuje pracownika po identyfikatorze.', 'WHERE zostawia wypożyczenia K-017. ORDER BY układa je od najwcześniejszego.'],
    ['SELECT takes the name from employees and the dates from card_loans.', 'JOIN matches each loan to an employee ID.', 'WHERE keeps loans for K-017. ORDER BY puts the earliest first.'],
  ],
  '06': [
    ['SELECT pobiera nazwisko i dopisek, a JOIN łączy wypożyczenie z pracownikiem.', 'WHERE wymaga właściwego numeru karty i wydania najpóźniej o 23:11.', 'Warunek w nawiasach dopuszcza zwrot po 23:11 lub brak odnotowanego zwrotu.'],
    ['SELECT returns the name and note. JOIN connects the loan to an employee.', 'WHERE matches the card number and requires it to have been issued by 23:11.', 'The condition in parentheses accepts a return after 23:11 or no recorded return.'],
  ],
  '07': [
    ['WHERE wyszukuje kod z dopisku Igi.', 'SELECT zwraca m.in. identyfikator potrzebny do przeszukania skanów.'],
    ['WHERE looks up the code from Iga’s note.', 'SELECT includes the internal ID needed to search the scans.'],
  ],
  '08': [
    ['WHERE zostawia skany koperty 41.', 'GROUP BY zbiera skany z tego samego punktu.', 'COUNT(*) je liczy, a HAVING zostawia tylko grupy z co najmniej dwoma skanami.'],
    ['WHERE keeps scans for envelope 41.', 'GROUP BY groups scans from the same checkpoint.', 'COUNT(*) counts them and HAVING keeps groups with at least two scans.'],
  ],
  '09': [
    ['JOIN zamienia identyfikator odbiorcy w dane osoby.', 'WHERE wybiera właściwą kopertę po kodzie.'],
    ['JOIN matches the recipient ID to the person’s details.', 'WHERE selects the right envelope by its tracking code.'],
  ],
  T02: [
    ['AND wymaga zarówno właściwego numeru przesyłki, jak i typu handoff.', 'Zwrócony punkt i czas dokumentują moment przekazania.'],
    ['AND requires both the correct shipment ID and the handoff event type.', 'The returned checkpoint and time document the handoff.'],
  ],
  T01: [
    ['SELECT zestawia nazwisko z godziną końca zmiany i podpisania wyjścia.', 'JOIN łączy wpis grafiku z pracownikiem.', 'WHERE wybiera osobę i dzień.'],
    ['SELECT pairs the employee’s name with the scheduled shift end and actual sign-out.', 'JOIN connects the shift entry to its employee.', 'WHERE selects the person and date.'],
  ],
}

export function notesFor(id: string) {
  const notes = solutionNotes[id]
  const explanation = laterExplanations[id]
  return notes ? t(...notes) : explanation ? [t(...explanation)] : []
}
