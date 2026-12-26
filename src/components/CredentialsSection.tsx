import { certificates, languagesList } from "@/content/certificates";
import type { Locale } from "@/content/types";

export function CredentialsSection({ locale }: { locale: Locale }) {
  const langsText = languagesList
    .map((l) => `${l.name[locale]} ${l.level[locale]}`)
    .join("  ·  ");

  return (
    <section
      id="credentials"
      aria-label={locale === "pl" ? "Certyfikaty i języki" : "Certificates and languages"}
      className="border-t border-white/15 py-7"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <ul className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#cfcfcf] sm:text-sm">
          {certificates.map((cert) => (
            <li key={cert.id} className="inline-flex items-baseline gap-2">
              <span className="font-semibold text-[#f2f2f2]">
                {cert.title[locale]}
              </span>
              <span className="font-mono text-[11px] text-[#9a9a9a]">
                {cert.code ?? cert.date}
              </span>
            </li>
          ))}
        </ul>

        <p className="font-mono text-xs tracking-[0.06em] uppercase text-[#bdbdbd]">
          {langsText}
        </p>
      </div>
    </section>
  );
}
