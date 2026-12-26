import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { WindTunnel3D } from "@/components/three/WindTunnel3D";
import {
  mechFeatured,
  mechPlcExperience,
  mechUpcoming,
  mechUpcomingEmpty,
} from "@/content/mechProjects";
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
    title: dict.mechanical.metaTitle,
    description: dict.mechanical.metaDescription,
    alternates: {
      canonical: `${SITE_URL}/${locale}/mechanical`,
      languages: {
        en: `${SITE_URL}/en/mechanical`,
        pl: `${SITE_URL}/pl/mechanical`,
      },
    },
  };
}

export default async function MechanicalPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);
  const m = dict.mechanical;

  return (
    <div className="cad-grid min-h-[calc(100dvh-3.5rem)]">
      <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        {/* Header */}
        <header className="animate-rise border-b border-white/25 pb-8">
          <p className="font-mono text-xs font-semibold tracking-[0.14em] uppercase text-[#ff4d00]">
            {"// "}{m.eyebrow}
          </p>
          <div className="mt-3 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-end">
            <h1
              className="text-4xl font-black tracking-tight uppercase text-[#e8e8e6] sm:text-6xl lg:col-span-7"
              style={{ fontFamily: "var(--font-archivo), sans-serif" }}
            >
              {m.heading}
            </h1>
            <p className="text-sm leading-relaxed text-[#b4b8bf] lg:col-span-5 sm:text-base">
              {m.intro}
            </p>
          </div>
          <div className="mt-6 flex flex-wrap gap-3 font-mono text-[11px] uppercase text-[#9ea4ac]">
            <span className="border border-white/20 bg-[#111317] px-3 py-1">
              AGH University of Krakow
            </span>
            <span className="border border-white/20 bg-[#111317] px-3 py-1">
              B.Eng. Mechanical Engineering (EN)
            </span>
            <span className="border border-[#ff4d00]/60 bg-[#ff4d00]/10 px-3 py-1 text-[#ff4d00]">
              2026 – Present
            </span>
          </div>
        </header>

        {/* Interactive 3D Wind Tunnel Preview */}
        <section className="mt-10 space-y-6">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <p className="font-mono text-[11px] tracking-[0.14em] uppercase text-[#9ea4ac]">
              {"// "}{m.featuredLabel} · {mechFeatured.code}
            </p>
            <Link
              href={`/${locale}/mechanical/${mechFeatured.slug}`}
              className="inline-flex items-center gap-2 font-mono text-xs font-semibold tracking-[0.1em] uppercase text-[#ff4d00] transition-transform hover:translate-x-1"
            >
              {m.openStudy}
            </Link>
          </div>

          <WindTunnel3D locale={locale} compact />

          <Link
            href={`/${locale}/mechanical/${mechFeatured.slug}`}
            aria-label={mechFeatured.title[locale]}
            className="group block border-2 border-[#e8e8e6]/80 bg-[#111317] p-6 transition-colors hover:border-[#ff4d00] sm:p-8"
          >
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-end">
              <div className="lg:col-span-7">
                <span className="inline-block border border-[#ff4d00] bg-[#ff4d00]/10 px-2.5 py-1 font-mono text-[10px] font-semibold tracking-[0.12em] uppercase text-[#ff4d00]">
                  {mechFeatured.subtitle[locale]}
                </span>
                <h2
                  className="mt-4 text-3xl font-black tracking-tight uppercase text-[#e8e8e6] sm:text-4xl"
                  style={{ fontFamily: "var(--font-archivo), sans-serif" }}
                >
                  {mechFeatured.title[locale]}
                </h2>
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#b4b8bf] sm:text-base">
                  {mechFeatured.summary[locale]}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 border-t border-white/15 pt-5 font-mono sm:grid-cols-4 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
                {mechFeatured.metrics.map((metric) => (
                  <div key={metric.label.en}>
                    <p className="text-[10px] tracking-[0.1em] uppercase text-[#9ea4ac]">
                      {metric.label[locale]}
                    </p>
                    <p className="mt-1 text-lg font-bold text-[#ff4d00]">
                      {metric.value}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </Link>
        </section>

        {/* Bottom 2-column grid: PLC + Upcoming */}
        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* PLC Experience */}
          <section className="border border-white/20 bg-[#111317] p-6 sm:p-8 lg:col-span-6">
            <div className="flex items-center justify-between font-mono text-[11px] uppercase">
              <span className="font-semibold tracking-[0.12em] text-[#ff4d00]">
                {"// "}{m.automationLabel}
              </span>
              <span className="text-[#9ea4ac]">{mechPlcExperience.code}</span>
            </div>
            <h2
              className="mt-3 text-2xl font-black uppercase text-[#e8e8e6]"
              style={{ fontFamily: "var(--font-archivo), sans-serif" }}
            >
              {mechPlcExperience.company}
            </h2>
            <p className="mt-1 font-mono text-xs text-[#9ea4ac]">
              {mechPlcExperience.role[locale]} · {mechPlcExperience.period[locale]} · {mechPlcExperience.location[locale]}
            </p>
            <p className="mt-4 text-sm leading-relaxed text-[#c6cad0]">
              {mechPlcExperience.description[locale]}
            </p>
          </section>

          {/* In Progress & Upcoming */}
          <section className="border border-dashed border-white/30 bg-[#111317]/70 p-6 sm:p-8 lg:col-span-6">
            <p className="font-mono text-[11px] font-semibold tracking-[0.12em] uppercase text-[#9ea4ac]">
              {"// "}{m.upcomingLabel}
            </p>
            <h2
              className="mt-3 text-2xl font-black uppercase text-[#e8e8e6]"
              style={{ fontFamily: "var(--font-archivo), sans-serif" }}
            >
              {m.upcomingTitle}
            </h2>

            {mechUpcoming.length === 0 ? (
              <p className="mt-4 text-sm leading-relaxed text-[#b4b8bf]">
                {mechUpcomingEmpty[locale]}
              </p>
            ) : (
              <ul className="mt-4 space-y-4">
                {mechUpcoming.map((item) => (
                  <li key={item.id} className="border-t border-white/15 pt-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-semibold text-[#e8e8e6]">
                        {item.title[locale]}
                      </h3>
                      <span className="font-mono text-[10px] uppercase text-[#ff4d00]">
                        {item.status[locale]}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#9ea4ac]">
                      {item.description[locale]}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
