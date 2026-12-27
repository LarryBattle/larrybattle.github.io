// Calendar files. The person's own calendar does the reminding, so no server or permission is needed.
import { addDays } from './dates.js';
import { saveFile } from './files.js';
const esc = s => String(s ?? '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
const fold = line => { const out = []; let row = '', size = 0; for (const ch of line) { const n = new TextEncoder().encode(ch).length; if (size + n > 74) { out.push(row); row = ' '; size = 1; } row += ch; size += n; } out.push(row); return out.join('\r\n'); };
const compact = s => s.replace(/[-:]/g, '');
/**
 * events: [{ uid, title, date:'YYYY-MM-DD', time?:'HH:MM', minutes?, notes?, rrule?, except?:['YYYY-MM-DD'], alert?:minutes before }]
 * Without a time the event lasts all day. Times are local to whoever opens the file.
 * rrule example: 'FREQ=WEEKLY;BYDAY=TU;UNTIL=20270601' (for timed events UNTIL needs a time: 20270601T235959).
 */
export function calendar(name, events) {
  const stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, ''), out = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//larrybattle.me//Apps//EN', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:' + esc(name)];
  for (const e of events) {
    const start = compact(e.date) + (e.time ? `T${compact(e.time)}00` : ''), kind = e.time ? '' : ';VALUE=DATE';
    out.push('BEGIN:VEVENT', `UID:${esc(e.uid)}@larrybattle.me`, 'DTSTAMP:' + stamp, `DTSTART${kind}:${start}`);
    out.push(e.time ? `DURATION:PT${Math.max(1, Math.round(e.minutes ?? 60))}M` : `DTEND;VALUE=DATE:${compact(addDays(e.date, 1))}`);
    if (e.rrule) out.push('RRULE:' + e.rrule);
    if (e.except?.length) out.push(`EXDATE${kind}:` + e.except.map(d => compact(d) + (e.time ? `T${compact(e.time)}00` : '')).join(','));
    out.push('SUMMARY:' + esc(e.title)); if (e.notes) out.push('DESCRIPTION:' + esc(e.notes));
    if (e.alert != null) out.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + esc(e.title), `TRIGGER:${e.alert < 0 ? '' : '-'}PT${Math.abs(e.alert)}M`, 'END:VALARM');
    out.push('END:VEVENT');
  }
  return [...out, 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
}
export const saveCalendar = (name, events) => saveFile((name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'dates') + '.ics', calendar(name, events), 'text/calendar');
