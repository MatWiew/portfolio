import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AirfoilCharts } from "@/components/AirfoilCharts";
import { AirfoilVideos } from "@/components/AirfoilVideos";
import { WindTunnel3D } from "@/components/three/WindTunnel3D";
import {
  airfoilVariants,
  keyFindings,
  solverSpecs,
} from "@/content/airfoil/data";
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
    title: dict.airfoil.metaTitle,
    description: dict.airfoil.metaDescription,
    alternates: {
      canonical: `${SITE_URL}/${locale}/mechanical/naca-4412-airfoil-cfd`,
      languages: {
        en: `${SITE_URL}/en/mechanical/naca-4412-airfoil-cfd`,
        pl: `${SITE_URL}/pl/mechanical/naca-4412-airfoil-cfd`,
      },
    },
  };
}

export default async function AirfoilCfdPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);
  const a = dict.airfoil;

  return (
    <div className="cad-grid min-h-dvh">
      <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <div className="mb-6">
          <Link
            href={`/${locale}/mechanical`}
            className="inline-flex items-center border border-white/30 bg-[#111317] px-3 py-1.5 font-mono text-xs uppercase text-[#e8e8e6] transition-colors hover:border-[#ff4d00] hover:text-[#ff4d00]"
          >
            {dict.mechanical.backToMech}
          </Link>
        </div>

        {/* Hero */}
        <header className="animate-rise border-2 border-white/30 bg-[#111317] p-6 sm:p-8 lg:p-10">
          <p className="font-mono text-xs font-semibold tracking-[0.14em] uppercase text-[#ff4d00]">
            {"// "}{a.eyebrow}
          </p>
          <h1
            className="mt-2 text-4xl font-black tracking-tight uppercase text-[#e8e8e6] sm:text-5xl lg:text-6xl"
            style={{ fontFamily: "var(--font-archivo), sans-serif" }}
          >
            {a.title}
          </h1>
          <p className="mt-3 max-w-3xl text-base text-[#b4b8bf]">
            {a.subtitle}
          </p>

          {/* Interactive 3D Virtual Wind Tunnel */}
          <div className="mt-8">
            <WindTunnel3D locale={locale} />
          </div>
        </header>

        {/* Objective & Setup Spec */}
        <section className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="border border-white/20 bg-[#111317] p-6 sm:p-8 lg:col-span-5">
            <h2 className="font-mono text-xs font-semibold tracking-[0.14em] uppercase text-[#ff4d00]">
              {"// "}{a.goalTitle}
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#c6cad0] sm:text-base">
              {a.goalBody}
            </p>
            <p className="mt-5 border-l-2 border-[#ff4d00] pl-4 font-mono text-xs leading-relaxed text-[#9ea4ac]">
              {a.assumptionNote}
            </p>
          </div>

          <div className="border border-white/20 bg-[#111317] p-6 sm:p-8 lg:col-span-7">
            <h2 className="mb-4 font-mono text-xs font-semibold tracking-[0.14em] uppercase text-[#ff4d00]">
              {"// "}{a.setupTitle}
            </h2>
            <dl className="divide-y divide-white/10 text-xs sm:text-sm">
              {solverSpecs.map((spec) => (
                <div
                  key={spec.label.en}
                  className="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-12 sm:gap-4"
                >
                  <dt className="font-mono text-xs text-[#9ea4ac] sm:col-span-4">
                    {spec.label[locale]}
                  </dt>
                  <dd className="font-mono text-xs text-[#e8e8e6] sm:col-span-8">
                    {spec.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* Results Table */}
        <section className="mt-10 border border-white/20 bg-[#111317] p-6 sm:p-8">
          <h2 className="mb-4 font-mono text-xs font-semibold tracking-[0.14em] uppercase text-[#ff4d00]">
            {"// "}{a.resultsTitle}
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse font-mono text-xs">
              <thead>
                <tr className="border-b-2 border-white/25 text-left uppercase text-[#9ea4ac]">
                  <th className="py-3 pr-4">Variant</th>
                  <th className="py-3 pr-4">F_L [N]</th>
                  <th className="py-3 pr-4">F_D [N]</th>
                  <th className="py-3 pr-4">C_L</th>
                  <th className="py-3 pr-4">C_D</th>
                  <th className="py-3 pr-4">L/D</th>
                  <th className="py-3 pr-4">Iterations</th>
                  <th className="py-3">Re (c=1m)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {airfoilVariants.map((v) => {
                  const highlight = v.id === "v3";
                  return (
                    <tr
                      key={v.id}
                      className={highlight ? "bg-[#ff4d00]/10" : ""}
                    >
                      <td className="py-3 pr-4 font-bold text-[#e8e8e6]">
                        {v.label}
                      </td>
                      <td className="py-3 pr-4 text-[#ff4d00] font-semibold">
                        {v.downforceN.toFixed(2)}
                      </td>
                      <td className="py-3 pr-4 text-[#e8e8e6]">
                        {v.dragN.toFixed(2)}
                      </td>
                      <td className="py-3 pr-4 text-[#e8e8e6]">
                        {v.cl.toFixed(3)}
                      </td>
                      <td className="py-3 pr-4 text-[#e8e8e6]">
                        {v.cd.toFixed(4)}
                      </td>
                      <td className="py-3 pr-4 font-bold text-[#e8e8e6]">
                        {v.ld.toFixed(1)}
                      </td>
                      <td className="py-3 pr-4 text-[#9ea4ac]">
                        {v.iterations}
                      </td>
                      <td className="py-3 text-[#9ea4ac]">{v.reynolds}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <p className="mt-4 border-l-2 border-[#facc15] bg-[#facc15]/10 px-4 py-3 font-mono text-xs leading-relaxed text-[#f7e9a3]">
            {a.stallCaution}
          </p>
        </section>

        {/* Interactive Charts & Convergence */}
        <section className="mt-10 space-y-4">
          <div className="flex flex-col gap-1">
            <h2 className="font-mono text-xs font-semibold tracking-[0.14em] uppercase text-[#ff4d00]">
              {"// "}{a.chartsTitle} &amp; {a.convergenceTitle}
            </h2>
            <p className="text-xs text-[#9ea4ac]">{a.convergenceNote}</p>
          </div>
          <AirfoilCharts locale={locale} />
        </section>

        {/* Key Findings */}
        <section className="mt-10">
          <h2 className="mb-4 font-mono text-xs font-semibold tracking-[0.14em] uppercase text-[#ff4d00]">
            {"// "}{a.findingsTitle}
          </h2>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {keyFindings.map((finding) => (
              <article
                key={finding.code}
                className="border border-white/20 bg-[#111317] p-6"
              >
                <div className="flex items-center justify-between font-mono text-xs">
                  <span className="text-[#9ea4ac]">{finding.code}</span>
                  <span className="font-bold text-[#ff4d00]">{finding.stat}</span>
                </div>
                <h3
                  className="mt-3 text-xl font-bold uppercase text-[#e8e8e6]"
                  style={{ fontFamily: "var(--font-archivo), sans-serif" }}
                >
                  {finding.title[locale]}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#b4b8bf]">
                  {finding.body[locale]}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* Flow Videos */}
        <section className="mt-10 space-y-4">
          <div>
            <h2 className="font-mono text-xs font-semibold tracking-[0.14em] uppercase text-[#ff4d00]">
              {"// "}{a.videosTitle}
            </h2>
            <p className="mt-1 text-xs text-[#9ea4ac]">{a.videosNote}</p>
          </div>
          <AirfoilVideos locale={locale} />
        </section>
      </div>
    </div>
  );
}
