// The interface languages (R-35, D-10). Arabic is right to left.
export const locales = ["en", "ar"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";

// The cookie that keeps the user's language choice (UI_PLAN S-1.1).
export const LOCALE_COOKIE = "NEXT_LOCALE";

export function isLocale(value: string | undefined): value is Locale {
  return value !== undefined && (locales as readonly string[]).includes(value);
}

export function directionOf(locale: Locale): "ltr" | "rtl" {
  return locale === "ar" ? "rtl" : "ltr";
}

// D-11: Western digits (0-9) and the Gregorian calendar in both languages.
export function intlLocaleOf(locale: Locale): string {
  return locale === "ar" ? "ar-EG-u-nu-latn-ca-gregory" : "en-GB";
}
