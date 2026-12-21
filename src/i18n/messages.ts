import ar from "@/messages/ar.json";
import en from "@/messages/en.json";

import type { Locale } from "./locales";

export type Messages = typeof en;

const catalogues: Record<Locale, Messages> = { en, ar };

export function messagesFor(locale: Locale): Messages {
  return catalogues[locale];
}
