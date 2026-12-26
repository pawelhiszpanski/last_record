import type { Mission } from './case'
import { laterEnglish } from './final-chapters'

type MissionCopy = Pick<Mission, 'title' | 'scene' | 'objective' | 'hints' | 'evidence' | 'finding'>

export const chapterTitles: Record<string, string> = {
  '00': 'Prologue', '01': 'The Open Safe', '02': 'Someone Else’s Card',
  '03': 'Envelope No. 41', '04': 'Two Versions of the Truth', '05': 'The Shared Account',
  '06': 'The Price of a Signature', '07': 'Nine Minutes', '08': 'The Last Record',
}

export const missionCopy: Record<string, MissionCopy> = {
  ...laterEnglish,
  P01: {
    title: 'Your First Night on Duty',
    scene: 'Inspector Lena Wysocka is leading the missing report investigation. You handle digital evidence. She gives you access to the archive catalogue. “The paper original is gone from the safe, but its entry should still be here. Check how the city filed report MR-041.”',
    objective: 'Find report MR-041. Return reference, title and status, in that order.',
    hints: ['The report number is in the reference column.', 'Use WHERE to match one report number. Put text values in single quotes.', 'SELECT reference, title, status FROM documents WHERE reference = …'],
    evidence: 'Catalogue entry for MR-041',
    finding: 'The catalogue says “Zatwierdzony” (Approved). Wysocka notes the result. “Approving a report tells us nothing about whether it recommends reopening the bridge. We need the original. Start by finding out who was at the archive that night.”',
  },
  '01': {
    title: 'After Closing Time',
    scene: 'The first access log has arrived. Check the archive entrance on the night the report vanished. The log records the date and time together.',
    objective: 'Return occurred_at and card_id for the archive door (door = \'archiwum\') from 23:00 inclusive to midnight on the night of 25–26 November 2026.',
    hints: ['There are similar entries for other doors and dates.', 'Use AND to combine the door and the two time limits.', "WHERE door = 'archiwum' AND occurred_at >= … AND occurred_at < …"],
    evidence: 'Archive entries from the night of the incident',
    finding: 'The archive recorded three entries after 23:00. The lights went out at 23:17.',
  },
  '02': {
    title: 'The Last Entry',
    scene: 'Wysocka points to a timestamp. “Which card was used just before 23:17?”',
    objective: 'Return occurred_at and card_id from the last entry at the archive door (door = \'archiwum\') from 23:00 inclusive to before 23:17 on 25 November 2026.',
    hints: ['Use the same time range as before, with 23:17 as the upper limit.', 'Sort from latest to earliest with DESC and keep one row.', 'ORDER BY occurred_at DESC, id DESC LIMIT …'],
    evidence: 'Card K-017 used at 23:11',
    finding: 'Card K-017 opened the archive six minutes before the power cut.',
  },
  '03': {
    title: 'What Does the Card Register Say?',
    scene: 'Administration sends over the card register. Paweł Róg, the night guard, says he left before eleven.',
    objective: 'Return assigned_to and card_type for card K-017.',
    hints: ['The card number is its id in the register.', 'Select the assignee and type, then use WHERE to match the number from the last entry.', 'SELECT assigned_to, … FROM cards WHERE id = …'],
    evidence: 'K-017 is a spare card assigned to Paweł',
    finding: 'It is a spare under Paweł’s care. “The register tells us who managed the card. Compare the 23:03 and 23:11 entries. Were both cards of the same type?” Wysocka says.',
  },
  '04': {
    title: 'Two Cards, One Name',
    scene: 'Paweł had a personal card and looked after a spare. Compare the two archive entries before the blackout. Was his personal card used both times?',
    objective: "Join access_logs and cards. Return occurred_at and card_type for the archive door (door = 'archiwum') from 23:00 inclusive to before 23:17 on 25 November 2026. Sort by earliest entry.",
    hints: ['The timestamp is in access_logs and the card type is in cards.', 'Join card_id to id, reuse the entry filters, and sort by ascending time.', 'FROM access_logs a JOIN cards c ON c.id = a.…'],
    evidence: 'A personal card was used at 23:03 and a spare at 23:11',
    finding: 'The access log and card register together confirm that two different cards were used. Find out who borrowed the spare.',
  },
  '05': {
    title: 'The Loan Register',
    scene: 'The loan records contain employee IDs. The names are in a separate table.',
    objective: 'For every loan of K-017, return full_name, issued_at and returned_at, ordered by earliest issue time.',
    hints: ['The employee_id field points to an employee record.', 'Join the tables on the employee ID, then filter by card and sort by issue time.', 'FROM card_loans l JOIN employees e ON e.id = l.employee_id'],
    evidence: 'List of people who borrowed K-017',
    finding: 'Several people borrowed the card. Compare the loan times with the entry log to find the right person.',
  },
  '06': {
    title: 'Who Had the Card at 23:11?',
    scene: 'Wysocka opens the 23:11 entry log. “Who had K-017 at that time? Check the note on the loan, too.”',
    objective: 'Return full_name and note for the person who had K-017 at 23:11 on 25 November 2026.',
    hints: ['The right loan covers the timestamp in the entry log.', 'The card must already have been issued, with either a later return time or no return recorded.', 'issued_at <= … AND (returned_at > … OR returned_at IS NULL)'],
    evidence: 'Iga held the card at 23:11',
    finding: 'Archivist Iga Borkowska had the card. The note added on return at 23:46 mentions courier reference KOP-041.',
  },
  '07': {
    title: 'The Number on the Envelope',
    scene: 'Wysocka has the courier booking register. Look up KOP-041 from Iga’s note. The code printed on the envelope and the shipment’s internal ID are different fields.',
    objective: 'For tracking code KOP-041, return id, origin and created_at from shipments.',
    hints: ['The tracking code is in tracking_code.', 'Use WHERE to match exactly one shipment.', 'SELECT id, origin, created_at FROM shipments WHERE tracking_code = …'],
    evidence: 'KOP-041 was registered at the archive',
    finding: 'The booking was created at 23:46 at the archive (ARCH). The scan register uses its internal ID, 41.',
  },
  '08': {
    title: 'Two Scans at One Checkpoint',
    scene: 'The courier collected the envelope the next morning. One checkpoint appears in its log more than once. Find out which one.',
    objective: 'For shipment_id = 41, return checkpoint and the number of scans for checkpoints with more than one scan.',
    hints: ['Filter out scans for other shipments first.', 'Use COUNT(*) with GROUP BY checkpoint. Put the condition on the count in HAVING.', 'WHERE shipment_id = … GROUP BY checkpoint HAVING COUNT(*) > …'],
    evidence: 'Two scans at the sorting depot',
    finding: 'SORT is the sorting depot. Wysocka checked both scans. They record arrival at 08:05 and release at 08:52. Both describe the same stop.',
  },
  '09': {
    title: 'The Name on the Booking',
    scene: 'Wysocka wants to know who the envelope was addressed to. Check the courier booking.',
    objective: 'Join shipments to recipients and return full_name and organization for the listed recipient of KOP-041.',
    hints: ['Shipments holds the recipient ID. Recipients holds the person’s details.', 'Join recipient_id to id, then filter by tracking code.', 'FROM shipments s JOIN recipients r ON r.id = s.…'],
    evidence: 'Marta Sowa is the named recipient',
    finding: 'The envelope was addressed to independent inspector Marta Sowa. The booking names its intended recipient. You can check the scan log separately for the handoff.',
  },
  T02: {
    title: 'Confirm the Handoff',
    scene: 'Wysocka wants to know whether the courier marked the envelope as handed over. Look for a handoff scan.',
    objective: 'Return checkpoint and scanned_at for the handoff scan with shipment_id = 41.',
    hints: ['You need the shipment ID and the event type.', 'Use AND to match shipment_id and event_type together.', 'WHERE shipment_id = … AND event_type = …'],
    evidence: 'The courier recorded a handoff at 10:46',
    finding: 'The OFFICE scan at 10:46 records a handoff at the office. It does not identify the person who physically received the envelope.',
  },
  T01: {
    title: 'The Guard’s Alibi',
    scene: 'As a side lead, compare Paweł’s shift schedule with the time he signed out.',
    objective: 'Return full_name, scheduled_end and signed_out_at for Paweł Róg on 25 November 2026.',
    hints: ['The shifts table has both the scheduled and actual times.', 'Join shifts with employees, then filter by name and date.', 'FROM shifts s JOIN employees e ON e.id = s.employee_id WHERE e.full_name = … AND s.shift_date = …'],
    evidence: 'Paweł signed out at 22:58',
    finding: 'Paweł signed out at 22:58. His card K-021 was used at 23:03. Asked again, he admits coming back for his phone. Signing out ends a shift but does not prove departure.',
  },
}
