import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import {
  Archivo,
  IBM_Plex_Mono,
  IBM_Plex_Sans,
  Instrument_Serif,
  Newsreader,
} from "next/font/google";
import { MotionConfig } from "motion/react";
import { SiteNav } from "@/components/SiteNav";
import { SiteFooter } from "@/components/SiteFooter";
import { WorldProvider } from "@/components/WorldProvider";
import { SITE_URL, getDictionary, isLocale, locales } from "@/i18n";
import "../globals.css";

const archivo = Archivo({
  subsets: ["latin", "latin-ext"],
  weight: ["500", "700", "800", "900"],
  variable: "--font-archivo",
  display: "swap",
});

const plexSans = IBM_Plex_Sans({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plex-sans",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plex-mono",
  display: "swap",
});

const newsreader = Newsreader({
  subsets: ["latin", "latin-ext"],
  style: ["normal", "italic"],
  weight: ["400", "500", "600"],
  variable: "--font-newsreader",
  display: "swap",
});

const instrumentSerif = Instrument_Serif({
  subsets: ["latin", "latin-ext"],
  style: ["normal", "italic"],
  weight: ["400"],
  variable: "--font-instrument",
  display: "swap",
});

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export const viewport: Viewport = {
  themeColor: "#0a0a0a",
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const dict = getDictionary(locale);

  return {
    metadataBase: new URL(SITE_URL),
    verification: {
      google: "iRNFyU9UWnWEqBol9x6hfL4fEMilwnGyy_3WcQs2lTc",
    },
    applicationName: "Mateusz Wiewióra",
    authors: [{ name: "Mateusz Wiewióra", url: `${SITE_URL}/${locale}` }],
    creator: "Mateusz Wiewióra",
    publisher: "Mateusz Wiewióra",
    keywords:
      locale === "pl"
        ? [
            "Mateusz Wiewióra",
            "inżynieria mechaniczna",
            "inżynieria oprogramowania",
            "Mechanical Engineering AGH",
            "CFD",
            "ANSYS Fluent",
            "PLC",
            "Technik Programista",
            "web developer",
            "korepetycje matematyka informatyka",
            "Kraków",
          ]
        : [
            "Mateusz Wiewióra",
            "mechanical engineering",
            "software engineering",
            "Mechanical Engineering AGH",
            "CFD",
            "ANSYS Fluent",
            "PLC automation",
            "IT Technician",
            "web developer",
            "math and CS tutoring",
            "Kraków",
          ],
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
    title: dict.meta.defaultTitle,
    description: dict.meta.defaultDescription,
    openGraph: {
      type: "website",
      locale: locale === "pl" ? "pl_PL" : "en_US",
      siteName: dict.meta.siteName,
      title: dict.meta.defaultTitle,
      description: dict.meta.defaultDescription,
    },
    twitter: {
      card: "summary_large_image",
      title: dict.meta.defaultTitle,
      description: dict.meta.defaultDescription,
    },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const fontClasses = [
    archivo.variable,
    plexSans.variable,
    plexMono.variable,
    newsreader.variable,
    instrumentSerif.variable,
  ].join(" ");

  return (
    <html lang={locale} data-world="hub" className={fontClasses}>
      <body className="flex min-h-dvh flex-col antialiased">
        <MotionConfig reducedMotion="user">
          <WorldProvider>
            <SiteNav locale={locale} />
            <main id="main-content" className="flex-1">
              {children}
            </main>
            <SiteFooter locale={locale} />
          </WorldProvider>
        </MotionConfig>
      </body>
    </html>
  );
}
