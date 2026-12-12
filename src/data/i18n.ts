import type { Locale } from './types';
import en, { type Translation } from './i18n/en';
import ar from './i18n/ar';

export type { Translation };
export const translations = { en, ar } as const satisfies Record<Locale, Translation>;

export function getTranslation(locale: Locale): Translation {
  return translations[locale];
}
