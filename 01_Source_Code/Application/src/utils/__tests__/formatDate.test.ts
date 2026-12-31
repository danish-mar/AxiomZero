import { describe, expect, it } from 'vitest';
import { formatHumanDate } from '../formatDate';

describe('formatHumanDate', () => {
  it('formats YYYY-MM-DD into concise human-readable English date', () => {
    const out = formatHumanDate('2027-01-03', 'en');
    expect(out).toMatch(/3\s+Jan\s+2027/i);
  });

  it('returns empty string for missing dates and preserves invalid strings', () => {
    expect(formatHumanDate(null)).toBe('');
    expect(formatHumanDate('custom-label')).toBe('custom-label');
  });
});
