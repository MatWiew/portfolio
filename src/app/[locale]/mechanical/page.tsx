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
        {/* Clean Editorial Header */}
        <header className="animate-rise border-b border-white/18 pb-7">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-end">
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
        </header>

        {/* Frameless 3D Wind Tunnel + Single Clean Action Bar (duplicate card removed) */}
        <section className="mt-10 space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <div>
              <h2
                className="text-2xl font-black tracking-tight uppercase text-[#e8e8e6] sm:text-3xl"
                style={{ fontFamily: "var(--font-archivo), sans-serif" }}
              >
                {mechFeatured.title[locale]}
              </h2>
              <p className="mt-1 font-mono text-xs text-[#9ea4ac]">
                {mechFeatured.subtitle[locale]} ·{" "}
                <span className="text-[#ff4d00]">
                  {mechFeatured.metrics.map((metric) => `${metric.label[locale]} ${metric.value}`).join(" · ")}
                </span>
              </p>
            </div>
            <Link
              href={`/${locale}/mechanical/${mechFeatured.slug}`}
              className="inline-flex items-center gap-2 border border-[#ff4d00] bg-[#ff4d00]/12 px-3.5 py-2 font-mono text-xs font-semibold uppercase text-[#ff4d00] transition-colors hover:bg-[#ff4d00] hover:text-[#0a0a0a]"
            >
              {m.openStudy}
            </Link>
          </div>

          <WindTunnel3D locale={locale} compact />
        </section>

        {/* Bottom 2-column grid: PLC + Upcoming */}
        <div className="mt-14 grid grid-cols-1 gap-8 border-t border-white/15 pt-10 lg:grid-cols-12">
          <section className="lg:col-span-6">
            <p className="font-mono text-[10px] font-semibold tracking-[0.12em] uppercase text-[#ff4d00]">
              {m.automationLabel}
            </p>
            <h2
              className="mt-2 text-2xl font-black uppercase text-[#e8e8e6]"
              style={{ fontFamily: "var(--font-archivo), sans-serif" }}
            >
              {mechPlcExperience.company}
            </h2>
            <p className="mt-1 font-mono text-xs text-[#9ea4ac]">
              {mechPlcExperience.role[locale]} · {mechPlcExperience.period[locale]} · {mechPlcExperience.location[locale]}
            </p>
            <p className="mt-3 text-sm leading-relaxed text-[#c6cad0]">
              {mechPlcExperience.description[locale]}
            </p>
          </section>

          <section className="lg:col-span-6 lg:border-l lg:border-white/15 lg:pl-8">
            <p className="font-mono text-[10px] font-semibold tracking-[0.12em] uppercase text-[#9ea4ac]">
              {m.upcomingLabel}
            </p>
            <h2
              className="mt-2 text-2xl font-black uppercase text-[#e8e8e6]"
              style={{ fontFamily: "var(--font-archivo), sans-serif" }}
            >
              {m.upcomingTitle}
            </h2>

            {mechUpcoming.length === 0 ? (
              <p className="mt-3 text-sm leading-relaxed text-[#b4b8bf]">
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
