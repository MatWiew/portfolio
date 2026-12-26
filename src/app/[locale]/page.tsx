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
    <div className="mx-auto max-w-[1440px] px-4 py-4 sm:px-6 lg:px-8 lg:py-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Frameless Depth-Sandwich Hero */}
      <HubMorphStage locale={locale} />

      {/* 3 Clean World Portals (no inner mini-widgets) */}
      <HubPanels locale={locale} />

      {/* Experience & Education Timeline */}
      <div className="mt-16">
        <Timeline locale={locale} />
      </div>

      {/* Single-line minimalist facts strip: certificates + languages */}
      <CredentialsSection locale={locale} />

      {/* Contact Section */}
      <section
        id="contact"
        className="scroll-mt-20 border-t border-white/20 pt-12 pb-12"
      >
        <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <h2
            className="text-3xl font-black tracking-tight uppercase sm:text-4xl"
            style={{ fontFamily: "var(--font-archivo), sans-serif" }}
          >
            {dict.contact.heading}
          </h2>
          <p className="max-w-md text-sm text-[#9a9a9a]">
            {dict.contact.subtitle}
          </p>
        </div>

        <ContactForm locale={locale} defaultTopic="job" />
      </section>
    </div>
  );
}
