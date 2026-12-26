import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { MicToPcDiagram } from "@/components/MicToPcDiagram";
import { getItProjectBySlug, itProjects } from "@/content/itProjects";
import { SITE_URL, getDictionary, isLocale, locales } from "@/i18n";

export function generateStaticParams() {
  return locales.flatMap((locale) =>
    itProjects.map((project) => ({ locale, slug: project.slug }))
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale)) return {};
  const project = getItProjectBySlug(slug);
  if (!project) return {};

  return {
    title: `${project.title[locale]} — Mateusz Wiewióra`,
    description: project.summary[locale],
    alternates: {
      canonical: `${SITE_URL}/${locale}/it/${slug}`,
      languages: {
        en: `${SITE_URL}/en/it/${slug}`,
        pl: `${SITE_URL}/pl/it/${slug}`,
      },
    },
  };
}

export default async function ItProjectDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const project = getItProjectBySlug(slug);
  if (!project) notFound();

  const dict = getDictionary(locale);
  const t = dict.it;

  const idx = itProjects.findIndex((p) => p.slug === slug);
  const prev = itProjects[(idx - 1 + itProjects.length) % itProjects.length];
  const next = itProjects[(idx + 1) % itProjects.length];

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <div className="mb-6">
        <Link
          href={`/${locale}/it`}
          className="retro-btn inline-flex items-center bg-[#111520] px-3 py-1.5 font-mono text-xs font-semibold uppercase text-[#eef1f8]"
        >
          {t.backToIt}
        </Link>
      </div>

      <article className="retro-window animate-rise overflow-hidden">
        {/* Title bar */}
        <div className="retro-stripe-bar flex items-center justify-between border-b-2 border-[#dce3f2] bg-[#0a0c12] px-4 py-2.5 font-mono text-xs font-semibold tracking-[0.08em] uppercase text-[#eef1f8]">
          <span className="bg-[#0a0c12] pr-3">
            DOSSIER // {project.slug.toUpperCase()}
          </span>
          <span className="shrink-0 whitespace-nowrap bg-[#0a0c12] pl-3 text-[#7aa2ff]">{project.year}</span>
        </div>

        {/* Hero Media */}
        <div className="relative aspect-[16/9] w-full overflow-hidden border-b-2 border-[#dce3f2]/35 bg-[#0a0c12]">
          {project.media.type === "image" && (
            <Image
              src={project.media.src}
              alt={project.media.alt[locale]}
              fill
              priority
              sizes="(max-width: 1200px) 100vw, 1200px"
              className="object-cover object-top"
            />
          )}

          {project.media.type === "diagram-mictopc" && <MicToPcDiagram />}

          {project.media.type === "placeholder" && (
            <div className="flex h-full w-full flex-col justify-between bg-[#0a0c12] p-6 sm:p-10 font-mono text-[#eef1f8]">
              <span className="text-xs tracking-[0.12em] uppercase text-[#7aa2ff]">
                HTTP // {project.media.domain}
              </span>
              <div className="my-auto max-w-xl border-2 border-[#0044ff] bg-[#0044ff]/15 p-6">
                <p className="text-xl font-bold text-white">{project.title[locale]}</p>
                <p className="mt-2 text-xs leading-relaxed text-[#c7d7ff]">
                  {project.media.label[locale]}
                </p>
              </div>
              <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-[#949eb3]">
                {project.media.meta.map((line) => (
                  <span key={line}>{line}</span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Content */}
        <div className="grid grid-cols-1 gap-8 p-6 sm:p-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            <div>
              <h1
                className="text-3xl font-black tracking-tight text-[#eef1f8] sm:text-4xl"
                style={{ fontFamily: "var(--font-archivo), sans-serif" }}
              >
                {project.title[locale]}
              </h1>
              <p className="mt-3 text-base leading-relaxed text-[#a8b2c7]">
                {project.summary[locale]}
              </p>
            </div>

            <section>
              <h2 className="mb-3 font-mono text-xs font-bold tracking-[0.1em] uppercase text-[#6b9bff]">
                {t.highlightsTitle}
              </h2>
              <ul className="space-y-3">
                {project.highlights[locale].map((bullet, i) => (
                  <li
                    key={i}
                    className="flex gap-3 border-l-2 border-[#0044ff] pl-4 text-sm leading-relaxed text-[#d7deed]"
                  >
                    <span className="font-mono text-xs font-bold text-[#6b9bff]">
                      0{i + 1}
                    </span>
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <aside className="space-y-5 border-t-2 border-[#dce3f2]/25 pt-5 lg:col-span-4 lg:border-l-2 lg:border-t-0 lg:pl-6 lg:pt-0">
            <dl className="space-y-4 font-mono text-xs">
              <div>
                <dt className="text-[#949eb3] uppercase">{t.roleLabel}</dt>
                <dd className="mt-0.5 font-semibold text-[#eef1f8]">
                  {project.role[locale]}
                </dd>
              </div>
              <div>
                <dt className="text-[#949eb3] uppercase">{t.yearLabel}</dt>
                <dd className="mt-0.5 font-semibold text-[#eef1f8]">
                  {project.year}
                </dd>
              </div>
              {project.location && (
                <div>
                  <dt className="text-[#949eb3] uppercase">{t.locationLabel}</dt>
                  <dd className="mt-0.5 font-semibold text-[#eef1f8]">
                    {project.location[locale]}
                  </dd>
                </div>
              )}
              <div>
                <dt className="mb-2 text-[#949eb3] uppercase">{t.stackLabel}</dt>
                <dd className="flex flex-wrap gap-1.5">
                  {project.tags.map((tag) => (
                    <span
                      key={tag}
                      className="border border-[#dce3f2]/45 bg-[#0a0c12] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#dce3f2]"
                    >
                      {tag}
                    </span>
                  ))}
                </dd>
              </div>
            </dl>

            <div className="space-y-2 border-t border-[#dce3f2]/20 pt-4">
              <p className="font-mono text-[11px] uppercase text-[#949eb3]">
                {t.linksTitle}
              </p>
              {project.links.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="retro-btn inline-flex w-full items-center justify-between bg-[#0044ff] px-4 py-2.5 font-mono text-xs font-semibold uppercase text-white"
                >
                  <span>{link.label[locale]}</span>
                  <span aria-hidden="true">↗</span>
                </a>
              ))}
            </div>
          </aside>
        </div>

        {/* Prev / Next */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t-2 border-[#dce3f2]/30 bg-[#0a0c12] px-6 py-4 font-mono text-xs">
          <Link
            href={`/${locale}/it/${prev.slug}`}
            className="font-semibold text-[#dce3f2] underline-offset-4 hover:text-[#6b9bff] hover:underline"
          >
            {t.prevProject}: {prev.title[locale]}
          </Link>
          <Link
            href={`/${locale}/it/${next.slug}`}
            className="font-semibold text-[#dce3f2] underline-offset-4 hover:text-[#6b9bff] hover:underline"
          >
            {t.nextProject}: {next.title[locale]}
          </Link>
        </div>
      </article>
    </div>
  );
}
