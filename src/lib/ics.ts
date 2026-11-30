/** Minimal RFC 5545 builder for single events (used for 加入提醒 / 行事曆匯出). */
export interface IcsEvent {
  uid: string;
  title: string;
  start: Date;
  end?: Date;
  location?: string;
  description?: string;
  url?: string;
  alarmMinutesBefore?: number;
}

const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
// Every line break (CRLF, LF or a lone CR) becomes the literal \n, so text from outside (scraped event
// titles) can never start a new property such as ATTACH or a second VEVENT.
const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/\r\n|\r|\n/g, '\\n').replace(/([,;])/g, '\\$1');
/** URL is a URI value, not text: drop control characters instead of escaping them. */
// eslint-disable-next-line no-control-regex
const uri = (s: string) => s.replace(/[\u0000-\u001f\u007f]/g, '');

export function buildIcs(ev: IcsEvent): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//TKU Campus OS//zh-TW',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${ev.uid}@tku-campus-os`,
    `DTSTAMP:${fmt(new Date())}`,
    `DTSTART:${fmt(ev.start)}`,
    `DTEND:${fmt(ev.end ?? new Date(ev.start.getTime() + 3600_000))}`,
    `SUMMARY:${esc(ev.title)}`,
  ];
  if (ev.location) lines.push(`LOCATION:${esc(ev.location)}`);
  if (ev.description) lines.push(`DESCRIPTION:${esc(ev.description)}`);
  if (ev.url) lines.push(`URL:${uri(ev.url)}`);
  if (ev.alarmMinutesBefore !== undefined) {
    lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(ev.title)}`, `TRIGGER:-PT${Math.max(0, Math.round(ev.alarmMinutesBefore))}M`, 'END:VALARM');
  }
  lines.push('END:VEVENT', 'END:VCALENDAR');
  return lines.join('\r\n');
}

export function downloadText(filename: string, text: string, type = 'text/plain;charset=utf-8') {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadIcs(ev: IcsEvent, filename = 'tku-event.ics') {
  downloadText(filename, buildIcs(ev), 'text/calendar;charset=utf-8');
}
