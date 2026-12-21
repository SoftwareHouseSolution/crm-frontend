import type { Metadata } from "next";
import { createTranslator } from "next-intl";
import { Inter, Noto_Sans_Arabic } from "next/font/google";
import { locale as localeParam } from "next/root-params";
import { notFound } from "next/navigation";

import { Providers } from "@/components/providers";
import { directionOf, isLocale, locales, type Locale } from "@/i18n/locales";
import { messagesFor } from "@/i18n/messages";

import "../globals.css";

// UI_PLAN A-01: Inter for Latin text and Noto Sans Arabic for Arabic text (D-10).
const inter = Inter({ subsets: ["latin"], variable: "--font-latin" });
const notoArabic = Noto_Sans_Arabic({ subsets: ["arabic"], variable: "--font-arabic" });

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

async function currentLocale(): Promise<Locale> {
  const value = await localeParam();
  if (!isLocale(value)) notFound();
  return value;
}

export async function generateMetadata(): Promise<Metadata> {
  const locale = await currentLocale();
  const t = createTranslator({ locale, messages: messagesFor(locale), namespace: "app" });
  return { title: { default: t("name"), template: `%s · ${t("name")}` } };
}

export default async function LocaleLayout({ children }: LayoutProps<"/[locale]">) {
  const locale = await currentLocale();
  return (
    <html
      lang={locale}
      dir={directionOf(locale)}
      className={`${inter.variable} ${notoArabic.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-background text-foreground">
        <Providers locale={locale} messages={messagesFor(locale)}>
          {children}
        </Providers>
      </body>
    </html>
  );
}
