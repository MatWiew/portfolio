import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ContactForm } from "@/components/ContactForm";
import { CredentialsSection } from "@/components/CredentialsSection";
import { HomeSpatialShowcase } from "@/components/HomeSpatialShowcase";
import { Timeline } from "@/components/Timeline";
import { buildPageMetadata } from "@/lib/seo";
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

  return buildPageMetadata({
    locale,
    path: "",
    title: dict.meta.defaultTitle,
    description: dict.meta.defaultDescription,
  });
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
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: `${SITE_URL}/pl`,
        name: "Mateusz Wiewióra",
        alternateName: "mateuszwiewiora.pl",
        inLanguage: ["pl-PL", "en-US"],
      },
      {
        "@type": "ProfilePage",
        "@id": `${SITE_URL}/${locale}#profilepage`,
        url: `${SITE_URL}/${locale}`,
        name: dict.meta.defaultTitle,
        description: dict.meta.defaultDescription,
        inLanguage: locale === "pl" ? "pl-PL" : "en-US",
        isPartOf: { "@id": `${SITE_URL}/#website` },
        mainEntity: { "@id": `${SITE_URL}/#person` },
      },
      {
        "@type": "Person",
        "@id": `${SITE_URL}/#person`,
        name: "Mateusz Wiewióra",
        url: `${SITE_URL}/${locale}`,
        jobTitle:
          locale === "pl"
            ? "Inżynieria mechaniczna i inżynieria oprogramowania"
            : "Mechanical & Software Engineering",
        description: dict.meta.defaultDescription,
        knowsAbout: [
          "Mechanical Engineering",
          "Computational Fluid Dynamics (CFD)",
          "ANSYS Fluent",
          "PLC Automation",
          "Software Engineering",
          "TypeScript",
          "React",
          "Next.js",
          "PHP",
          "C#",
        ],
        alumniOf: [
          { "@type": "CollegeOrUniversity", name: "AGH University of Krakow" },
          {
            "@type": "EducationalOrganization",
            name: "ZSE Elektronik Jelenia Góra",
          },
        ],
        address: {
          "@type": "PostalAddress",
          addressLocality: "Kraków",
          addressCountry: "PL",
        },
        sameAs: [GITHUB_URL, LINKEDIN_URL],
      },
    ],
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-4 sm:px-6 lg:px-8 lg:py-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Continuous 2-column spatial Hero + 3 World Portals (Zero text obstruction) */}
      <HomeSpatialShowcase locale={locale} />

      {/* Experience & Education Timeline */}
      <div className="mt-8">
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
