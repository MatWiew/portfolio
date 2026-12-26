import { certificates, languagesList } from "@/content/certificates";
import type { Locale } from "@/content/types";
import { getDictionary } from "@/i18n";

export function CredentialsSection({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  const c = dict.hub.credentials;

  return (
    <section
      id="credentials"
      className="border-t-2 border-[#ededed] pt-12 pb-16"
    >
      <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[11px] tracking-[0.14em] uppercase text-[#9a9a9a]">
            {"// "}{c.eyebrow}
          </p>
          <h2
            className="mt-1 text-3xl font-black tracking-tight uppercase sm:text-4xl"
            style={{ fontFamily: "var(--font-archivo), sans-serif" }}
          >
            {c.heading}
          </h2>
        </div>
        <p className="max-w-md text-sm text-[#9a9a9a]">
          {c.subtitle}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Certificates */}
        <div className="lg:col-span-8">
          <p className="mb-3 font-mono text-[10px] font-semibold tracking-[0.14em] uppercase text-[#9a9a9a]">
            {c.certsLabel}
          </p>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            {certificates.map((cert) => (
              <article
                key={cert.id}
                className="flex flex-col justify-between border border-[#ededed]/30 bg-[#121212] p-5 transition-colors hover:border-[#ededed]/70 sm:p-6"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 border-b border-[#ededed]/15 pb-3 font-mono text-[10px] tracking-[0.12em] uppercase">
                    <span className="text-[#9a9a9a]">{cert.type[locale]}</span>
                    <span className="border border-[#4f7cff]/60 bg-[#0033ff]/15 px-2 py-0.5 font-semibold text-[#93b4ff]">
                      {cert.code ?? cert.date}
                    </span>
                  </div>
                  <h3 className="mt-4 text-lg font-bold leading-snug text-[#f2f2f2]">
                    {cert.title[locale]}
                  </h3>
                  <p className="mt-1 font-mono text-xs text-[#bdbdbd]">
                    {cert.issuer}
                    {cert.date ? ` · ${cert.date}` : ""}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-[#a8a8a8]">
                    {cert.details[locale]}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>

        {/* Languages */}
        <div className="lg:col-span-4">
          <p className="mb-3 font-mono text-[10px] font-semibold tracking-[0.14em] uppercase text-[#9a9a9a]">
            {c.langsLabel}
          </p>
          <ul className="divide-y divide-[#ededed]/20 border border-[#ededed]/30 bg-[#121212]">
            {languagesList.map((lang) => (
              <li
                key={lang.name.en}
                className="flex items-center justify-between px-5 py-4"
              >
                <span className="text-base font-semibold text-[#f2f2f2]">
                  {lang.name[locale]}
                </span>
                <span className="border border-[#ededed]/25 px-2.5 py-0.5 font-mono text-xs text-[#d4d4d4]">
                  {lang.level[locale]}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
