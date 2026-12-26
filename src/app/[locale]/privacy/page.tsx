import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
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
    title: dict.privacy.metaTitle,
    alternates: {
      canonical: `${SITE_URL}/${locale}/privacy`,
      languages: {
        en: `${SITE_URL}/en/privacy`,
        pl: `${SITE_URL}/pl/privacy`,
      },
    },
  };
}

export default async function PrivacyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);
  const p = dict.privacy;

  return (
    <div className="mx-auto max-w-[820px] px-4 py-12 sm:px-6 lg:py-16">
      <div className="mb-8">
        <Link
          href={`/${locale}`}
          className="font-mono text-xs uppercase tracking-[0.08em] text-[#c4c4c4] underline-offset-4 hover:text-[#f2f2f2] hover:underline"
        >
          {p.backHome}
        </Link>
      </div>

      <article className="animate-rise space-y-8 border border-[#ededed]/30 bg-[#121212] p-6 sm:p-10">
        <header className="border-b border-[#ededed]/20 pb-6">
          <h1
            className="text-3xl font-black tracking-tight uppercase text-[#f2f2f2] sm:text-4xl"
            style={{ fontFamily: "var(--font-archivo), sans-serif" }}
          >
            {p.heading}
          </h1>
          <p className="mt-2 font-mono text-xs text-[#9a9a9a]">{p.updated}</p>
        </header>

        <div className="space-y-6">
          {p.sections.map((section) => (
            <section key={section.title} className="space-y-2">
              <h2 className="font-mono text-sm font-semibold uppercase tracking-[0.06em] text-[#f2f2f2]">
                {section.title}
              </h2>
              <p className="text-sm leading-relaxed text-[#bdbdbd]">
                {section.body}
              </p>
            </section>
          ))}
        </div>
      </article>
    </div>
  );
}
