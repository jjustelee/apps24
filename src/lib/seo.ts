import type { Metadata } from "next";
import { LOCALES, SITE_NAME, type Locale, getLocalizedUrl } from "@/lib/site";

export function buildLocaleAlternates(locale: Locale, path = "", locales: readonly Locale[] = LOCALES) {
  const availableLocales = locales.length ? locales : [locale];
  const defaultLocale = availableLocales.includes("en")
    ? "en"
    : availableLocales.includes(locale)
      ? locale
      : availableLocales[0];

  return {
    canonical: getLocalizedUrl(locale, path),
    languages: {
      ...Object.fromEntries(
        availableLocales.map((candidate) => [candidate, getLocalizedUrl(candidate, path)]),
      ),
      "x-default": getLocalizedUrl(defaultLocale, path),
    },
  };
}

export function buildPageMetadata(
  locale: Locale,
  path: string,
  title: string,
  description: string,
  locales: readonly Locale[] = LOCALES,
): Metadata {
  const alternates = buildLocaleAlternates(locale, path, locales);
  return {
    title,
    description,
    alternates,
    openGraph: {
      title,
      description,
      url: alternates.canonical,
      siteName: SITE_NAME,
      type: "website",
      images: [{ url: "/icon.png", width: 512, height: 512, alt: SITE_NAME }],
    },
  };
}
