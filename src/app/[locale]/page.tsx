import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ContactForm } from "@/components/ContactForm";
import { CredentialsSection } from "@/components/CredentialsSection";
import { HubPanels } from "@/components/HubPanels";
import { Timeline } from "@/components/Timeline";
import { HubMorphStage } from "@/components/three/HubMorphStage";
import {
  GITHUB_URL,
  LINKEDIN_URL,
  SITE_URL,
  getDictionary,
  isLocale,
} from "@/i18n";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const dict = getDictionary(locale);

  return {
    title: dict.meta.defaultTitle,
    description: dict.meta.defaultDescription,
    alternates: {
      canonical: `${SITE_URL}/${locale}`,
      languages: {
        en: `${SITE_URL}/en`,
        pl: `${SITE_URL}/pl`,
      },
    },
  };
}

export default async function HubPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: "Mateusz Wiewióra",
    url: `${SITE_URL}/${locale}`,
    jobTitle: "Software & Mechanical Engineering Student",
    alumniOf: [
      { "@type": "CollegeOrUniversity", name: "AGH University of Krakow" },
      { "@type": "EducationalOrganization", name: "ZSE Elektronik Jelenia Góra" },
    ],
    address: {
      "@type": "PostalAddress",
      addressLocality: "Kraków",
      addressCountry: "PL",
    },
    sameAs: [GITHUB_URL, LINKEDIN_URL],
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Cockpit Hero: Typography + Live Morphing 3D Stage */}
      <section className="animate-rise grid grid-cols-1 gap-6 pb-6 lg:grid-cols-12 lg:items-center lg:pb-7">
        <div className="lg:col-span-5">
          <div className="mb-3.5 flex flex-wrap items-center gap-2 font-mono text-[11px] tracking-[0.1em] uppercase text-[#c4c4c4]">
            <span className="inline-flex items-center gap-2 border border-[#ededed]/40 px-2.5 py-1">
              <span className="inline-block h-2 w-2 bg-[#4ade80]" aria-hidden="true" />
              {dict.hub.status}
            </span>
          </div>

          <h1
            className="text-[clamp(2.4rem,5.4vw,4.7rem)] font-black leading-[0.92] tracking-[-0.03em] uppercase text-[#f2f2f2]"
            style={{ fontFamily: "var(--font-archivo), sans-serif" }}
          >
            Mateusz
            <br />
            Wiewióra
          </h1>

          <p className="mt-4 border-t border-[#ededed]/25 pt-3.5 font-mono text-xs font-semibold tracking-[0.08em] uppercase text-[#ededed]">
            {dict.hub.role}
          </p>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#bdbdbd]">
            {dict.hub.intro}
          </p>
        </div>

        <div className="lg:col-span-7">
          <HubMorphStage locale={locale} />
        </div>
      </section>

      {/* 3-World Spilling Portal Bento (visible on first screen on desktop) */}
      <HubPanels locale={locale} />

      {/* Experience & Education Timeline */}
      <div className="mt-16">
        <Timeline locale={locale} />
      </div>

      {/* Relocated Certificates & Languages */}
      <CredentialsSection locale={locale} />

      {/* Contact Section */}
      <section
        id="contact"
        className="scroll-mt-20 border-t-2 border-[#ededed] pt-12 pb-10"
      >
        <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-[11px] tracking-[0.14em] uppercase text-[#9a9a9a]">
              {"// "}{dict.contact.eyebrow}
            </p>
            <h2
              className="mt-1 text-3xl font-black tracking-tight uppercase sm:text-4xl"
              style={{ fontFamily: "var(--font-archivo), sans-serif" }}
            >
              {dict.contact.heading}
            </h2>
          </div>
          <p className="max-w-md text-sm text-[#9a9a9a]">
            {dict.contact.subtitle}
          </p>
        </div>

        <ContactForm locale={locale} defaultTopic="job" />
      </section>
    </div>
  );
}
