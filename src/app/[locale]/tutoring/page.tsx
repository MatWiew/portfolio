import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ContactForm } from "@/components/ContactForm";
import { TutorSketchpad3D } from "@/components/three/TutorSketchpad3D";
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
    title: dict.tutoring.metaTitle,
    description: dict.tutoring.metaDescription,
    alternates: {
      canonical: `${SITE_URL}/${locale}/tutoring`,
      languages: {
        en: `${SITE_URL}/en/tutoring`,
        pl: `${SITE_URL}/pl/tutoring`,
      },
    },
  };
}

export default async function TutoringPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);
  const t = dict.tutoring;

  return (
    <div className="notebook-paper min-h-dvh text-[#141414]">
      <div className="relative mx-auto max-w-[1120px] px-5 py-12 sm:px-8 lg:py-16">
        {/* Subtle vertical margin rule */}
        <span
          className="pointer-events-none absolute inset-y-0 left-3 hidden w-px bg-[#b8b1a0]/65 sm:block"
          aria-hidden="true"
        />

        <div className="space-y-14 sm:pl-6">
          {/* Editorial Header */}
          <header className="animate-rise border-b border-[#c9c3b4] pb-8">
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#5c5850]">
              {t.eyebrow}
            </p>
            <h1
              className="mt-3 text-4xl font-medium tracking-tight text-[#141414] sm:text-6xl"
              style={{ fontFamily: "var(--font-newsreader), Georgia, serif" }}
            >
              {t.heading}
            </h1>
            <p className="mt-4 max-w-2xl text-lg leading-relaxed text-[#3d3a34]">
              {t.intro}
            </p>

            <dl className="mt-8 grid grid-cols-1 gap-6 border-t border-[#c9c3b4] pt-6 sm:grid-cols-3">
              {t.stats.map((s) => (
                <div key={s.label}>
                  <dt className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#5c5850]">
                    {s.label}
                  </dt>
                  <dd
                    className="mt-1 text-3xl font-medium text-[#141414]"
                    style={{ fontFamily: "var(--font-newsreader), Georgia, serif" }}
                  >
                    {s.value}
                  </dd>
                </div>
              ))}
            </dl>
          </header>

          {/* Interactive 3D Ink Sketchpad */}
          <TutorSketchpad3D locale={locale} />

          {/* Teaching Subjects */}
          <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {t.subjects.map((subject) => (
              <article
                key={subject.title}
                className="notebook-card border border-[#c9c3b4] p-6 sm:p-7"
              >
                <h2
                  className="text-2xl font-medium text-[#141414]"
                  style={{ fontFamily: "var(--font-newsreader), Georgia, serif" }}
                >
                  {subject.title}
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#3d3a34]">
                  {subject.body}
                </p>
              </article>
            ))}
          </section>

          {/* Format note */}
          <section className="notebook-card border-l-2 border-[#141414] p-6 sm:p-7">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#5c5850]">
              {t.formatTitle}
            </h2>
            <p className="mt-2 max-w-3xl text-base leading-relaxed text-[#2b2924]">
              {t.formatBody}
            </p>
          </section>

          {/* Embedded Contact Form pre-selected to Tutoring */}
          <section id="tutoring-contact" className="border-t border-[#c9c3b4] pt-10">
            <h2
              className="mb-2 text-3xl font-medium text-[#141414]"
              style={{ fontFamily: "var(--font-newsreader), Georgia, serif" }}
            >
              {t.cta}
            </h2>
            <p className="mb-6 max-w-xl text-sm text-[#5c5850]">
              {dict.contact.subtitle}
            </p>
            <ContactForm locale={locale} defaultTopic="tutoring" compact />
          </section>
        </div>
      </div>
    </div>
  );
}
