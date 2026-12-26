import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ItExplorer } from "@/components/ItExplorer";
import { SITE_URL, getDictionary, isLocale } from "@/i18n";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const dict = getDictionary(locale);

  return {
    title: dict.it.metaTitle,
    description: dict.it.metaDescription,
    alternates: {
      canonical: `${SITE_URL}/${locale}/it`,
      languages: {
        en: `${SITE_URL}/en/it`,
        pl: `${SITE_URL}/pl/it`,
      },
    },
  };
}

export default async function ItPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <header className="animate-rise mb-6 border-b border-[#dce3f2]/22 pb-6">
        <h1
          className="text-[clamp(1.85rem,7.2vw,3.75rem)] font-black leading-[0.98] tracking-tight uppercase text-[#eef1f8]"
          style={{ fontFamily: "var(--font-archivo), sans-serif" }}
        >
          {dict.it.heading}
        </h1>
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-[#949eb3]">
          {dict.it.intro}
        </p>
      </header>

      <ItExplorer locale={locale} />
    </div>
  );
}
