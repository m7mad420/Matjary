import arMessages from './locales/ar.json';
import enMessages from './locales/en.json';

export type SupportedLocale = 'ar' | 'en';

export interface LocaleConfig {
  code: SupportedLocale;
  name: string;
  nativeName: string;
  dir: 'rtl' | 'ltr';
  fontFamily: string;
}

export const LOCALES: Record<SupportedLocale, LocaleConfig> = {
  ar: {
    code: 'ar',
    name: 'Arabic',
    nativeName: 'العربية',
    dir: 'rtl',
    fontFamily: 'Cairo, sans-serif',
  },
  en: {
    code: 'en',
    name: 'English',
    nativeName: 'English',
    dir: 'ltr',
    fontFamily: 'Inter, sans-serif',
  },
};

export const messages = {
  ar: arMessages,
  en: enMessages,
};

export function isRTL(locale: SupportedLocale): boolean {
  return LOCALES[locale]?.dir === 'rtl';
}

export function getLocaleDirection(locale: SupportedLocale): 'rtl' | 'ltr' {
  return LOCALES[locale]?.dir ?? 'rtl';
}

const EASTERN_ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

export function toEasternArabicNumerals(input: string | number): string {
  return String(input).replace(/\d/g, (d) => EASTERN_ARABIC_DIGITS[Number(d)] ?? d);
}

export function formatCairoDateTime(
  date: Date | string | number,
  locale: SupportedLocale = 'ar',
): string {
  const d = typeof date === 'object' ? date : new Date(date);
  return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-EG' : 'en-GB', {
    timeZone: 'Africa/Cairo',
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

export function t(locale: SupportedLocale, keyPath: string): string {
  const parts = keyPath.split('.');
  let current: unknown = messages[locale] ?? messages.ar;
  for (const part of parts) {
    if (current && typeof current === 'object' && part in (current as Record<string, unknown>)) {
      current = (current as Record<string, unknown>)[part];
    } else {
      return keyPath;
    }
  }
  return typeof current === 'string' ? current : keyPath;
}
