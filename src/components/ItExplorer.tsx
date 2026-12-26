"use client";

import Link from "next/link";
import Image from "next/image";
import { itProjects } from "@/content/itProjects";
import { skillGroups } from "@/content/skills";
import type { Locale } from "@/content/types";
import { getDictionary } from "@/i18n";
import { MicToPcDiagram } from "./MicToPcDiagram";
import { ExplodedDevModule3D } from "./three/ExplodedDevModule3D";

export function ItExplorer({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  const t = dict.it;

  function handleCardPointerMove(e: React.PointerEvent<HTMLAnchorElement>) {
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    el.style.setProperty("--spill-x", `${px}px`);
    el.style.setProperty("--spill-y", `${py}px`);

    if (e.pointerType === "mouse") {
      const nx = (px / Math.max(rect.width, 1)) * 2 - 1;
      const ny = (py / Math.max(rect.height, 1)) * 2 - 1;
      el.style.transform = `perspective(900px) rotateX(${(-ny * 2.8).toFixed(2)}deg) rotateY(${(nx * 2.8).toFixed(2)}deg) translate(-2px, -2px)`;
    }
  }

  function handleCardPointerLeave(e: React.PointerEvent<HTMLAnchorElement>) {
    e.currentTarget.style.transform = "";
  }

  return (
    <div className="space-y-12">
      {/* Full-width neoconda.com-tier 7-layer Exploded Hardware DevKit */}
      <ExplodedDevModule3D locale={locale} />

      {/* Single unified clickable project showcase (no filters, no duplicate lists, no Majk.com.pl) */}
      <section aria-label={locale === "pl" ? "Projekty IT" : "IT Projects"} className="border-t border-[#0e0e0e]/22 pt-10">
        <div className="mb-7 flex items-baseline justify-between gap-4">
          <h2
            className="text-3xl font-black tracking-tight uppercase text-[#0e0e0e]"
            style={{ fontFamily: "var(--font-archivo), sans-serif" }}
          >
            {locale === "pl" ? "Projekty" : "Projects"}
          </h2>
          <span className="font-mono text-xs text-[#4b4942]">
            {itProjects.length}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-7 md:grid-cols-2">
          {itProjects.map((project) => (
            <Link
              key={project.slug}
              href={`/${locale}/it/${project.slug}`}
              onPointerMove={handleCardPointerMove}
              onPointerLeave={handleCardPointerLeave}
              className="retro-card-hover group relative flex flex-col overflow-hidden border border-[#0e0e0e]/28 bg-[#f4f1e8] will-change-transform transition-[transform,border-color,box-shadow] duration-200 hover:border-[#0033ff]"
            >
              <span
                aria-hidden="true"
                className="it-card-dither-sheen pointer-events-none absolute inset-0 z-20 opacity-0 transition-opacity duration-200 group-hover:opacity-100"
              />

              {/* Media Preview */}
              <div className="relative z-10 aspect-[16/10] w-full overflow-hidden border-b border-[#0e0e0e]/15 bg-[#0e0e0e]">
                {project.media.type === "image" && (
                  <Image
                    src={project.media.src}
                    alt={project.media.alt[locale]}
                    fill
                    sizes="(max-width: 768px) 100vw, 50vw"
                    className="object-cover object-top transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                )}

                {project.media.type === "diagram-mictopc" && (
                  <MicToPcDiagram compact />
                )}

                {project.media.type === "placeholder" && (
                  <div className="flex h-full w-full flex-col justify-between bg-[#0e0e0e] p-5 font-mono text-[#f4f1e8]">
                    <span className="text-[10px] tracking-[0.1em] uppercase text-[#93b4ff]">
                      {project.media.domain}
                    </span>
                    <div className="my-auto border border-[#0033ff] bg-[#0033ff]/15 p-4">
                      <p className="text-sm font-bold text-white">
                        {project.title[locale]}
                      </p>
                      <p className="mt-1 text-xs text-[#d7e1ff]">
                        {project.media.label[locale]}
                      </p>
                    </div>
                    <span className="text-[10px] text-[#bdb8aa]">
                      {project.year}
                    </span>
                  </div>
                )}
              </div>

              {/* Card Body */}
              <div className="relative z-10 flex flex-1 flex-col justify-between gap-5 p-6">
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <h3
                      className="text-2xl font-black tracking-tight text-[#0e0e0e]"
                      style={{ fontFamily: "var(--font-archivo), sans-serif" }}
                    >
                      {project.title[locale]}
                    </h3>
                    <span className="shrink-0 font-mono text-[11px] text-[#4b4942]">
                      {project.year}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-[#383630]">
                    {project.summary[locale]}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#0e0e0e]/12 pt-4">
                  <p className="truncate font-mono text-[10px] uppercase text-[#4b4942]">
                    {project.tags.slice(0, 4).join(" · ")}
                  </p>
                  <span className="inline-flex shrink-0 items-center gap-1.5 border border-[#0e0e0e] bg-[#0e0e0e] px-3 py-1 font-mono text-[10px] font-bold uppercase text-[#f4f1e8] transition-colors group-hover:border-[#0033ff] group-hover:bg-[#0033ff]">
                    <span>{locale === "pl" ? "Zobacz projekt" : "View project"}</span>
                    <span className="transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden="true">→</span>
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Clean Technical Stack */}
      <section aria-label={t.systemInfoTitle} className="border-t border-[#0e0e0e]/22 pt-8">
        <h2
          className="mb-6 text-2xl font-black tracking-tight uppercase text-[#0e0e0e]"
          style={{ fontFamily: "var(--font-archivo), sans-serif" }}
        >
          {t.systemInfoTitle}
        </h2>
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {skillGroups.map((group) => (
            <div key={group.id}>
              <h3 className="mb-2.5 font-mono text-[11px] font-bold tracking-[0.08em] uppercase text-[#0033ff]">
                {group.label[locale]}
              </h3>
              <ul className="space-y-1.5 font-mono text-xs text-[#22211e]">
                {group.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
