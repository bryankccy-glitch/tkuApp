import { describe, expect, it } from 'vitest';
import { buildIcs } from '../ics';

const props = (ics: string) => ics.split(/\r\n|\n|\r/).map((l) => l.split(':')[0]);

describe('buildIcs', () => {
  it('cannot be given extra properties through line breaks in scraped text', () => {
    const ics = buildIcs({
      uid: 'x',
      title: '講座\rATTACH:https://evil.example/a.exe',
      location: 'B 217\nEND:VEVENT',
      start: new Date('2026-12-01T08:00:00Z'),
      url: 'https://tku.example/e/1\r\nDESCRIPTION:injected',
    });
    expect(props(ics)).not.toContain('ATTACH');
    expect(props(ics).filter((p) => p === 'END')).toHaveLength(2); // VEVENT + VCALENDAR only
    expect(props(ics)).not.toContain('DESCRIPTION');
    expect(ics).toContain('SUMMARY:講座\\nATTACH:https://evil.example/a.exe');
    expect(ics).toContain('URL:https://tku.example/e/1DESCRIPTION:injected');
  });
  it('escapes commas, semicolons and backslashes in text', () => {
    expect(buildIcs({ uid: 'x', title: 'a,b;c\\d', start: new Date(0) })).toContain('SUMMARY:a\\,b\\;c\\\\d');
  });
});
