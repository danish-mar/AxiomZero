import type { InterfaceLanguage } from '../i18n/citizen';

const LOCALE_MAP: Record<InterfaceLanguage, string> = {
  en: 'en-IN',
  mr: 'mr-IN',
  hi: 'hi-IN',
};

/**
 * Format an ISO date string (YYYY-MM-DD or full ISO timestamp) into a concise,
 * human-readable localized date (e.g. "3 Jan 2027").
 */
export function formatHumanDate(
  isoDate: string | null | undefined,
  lang: InterfaceLanguage = 'en'
): string {
  if (!isoDate) return '';
  const parsed = new Date(isoDate.length === 10 ? `${isoDate}T00:00:00` : isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return new Intl.DateTimeFormat(LOCALE_MAP[lang], {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(parsed);
}
