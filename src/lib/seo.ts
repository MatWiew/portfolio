import type { Metadata } from "next";
import type { Locale } from "@/content/types";
import { SITE_URL, getDictionary } from "@/i18n";

export function buildPageMetadata({
  locale,
  path = "",
  title,
  description,
}: {
  locale: Locale;
  path?: string;
  title: string;
  description: string;
}): Metadata {
  const dict = getDictionary(locale);
  const url = `${SITE_URL}/${locale}${path}`;

  return {
    title,
    description,
    alternates: {
      canonical: url,
      languages: {
        pl: `${SITE_URL}/pl${path}`,
        en: `${SITE_URL}/en${path}`,
        "x-default": `${SITE_URL}/pl${path}`,
      },
    },
    openGraph: {
      type: "website",
      url,
      siteName: dict.meta.siteName,
      locale: locale === "pl" ? "pl_PL" : "en_US",
      alternateLocale: locale === "pl" ? ["en_US"] : ["pl_PL"],
      title,
      description,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}
