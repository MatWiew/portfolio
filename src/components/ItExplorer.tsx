"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { certificates } from "@/content/certificates";
import { itProjects, alsoBuiltNote } from "@/content/itProjects";
import { skillGroups } from "@/content/skills";
import type { ItCategory, Locale } from "@/content/types";
import { getDictionary } from "@/i18n";
import { MicToPcDiagram } from "./MicToPcDiagram";
import { SystemFlowGraph3D } from "./three/SystemFlowGraph3D";

type FilterValue = "all" | ItCategory;

export function ItExplorer({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  const t = dict.it;
  const [filter, setFilter] = useState<FilterValue>("all");
  const [activeSlug, setActiveSlug] = useState<string>(itProjects[0].slug);

  const filtered =
    filter === "all"
      ? itProjects
      : itProjects.filter((p) => p.category.includes(filter));

  const activeProject =
    itProjects.find((p) => p.slug === activeSlug) ?? itProjects[0];

  const filterOptions: { id: FilterValue; label: string }[] = [
    { id: "all", label: t.filters.all },
    { id: "web", label: t.filters.web },
    { id: "cms", label: t.filters.cms },
    { id: "app", label: t.filters.app },
  ];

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
      el.style.transform = `perspective(900px) rotateX(${(-ny * 3.5).toFixed(2)}deg) rotateY(${(nx * 3.5).toFixed(2)}deg) translate(-2px, -2px)`;
    }
  }

  function handleCardPointerLeave(e: React.PointerEvent<HTMLAnchorElement>) {
    e.currentTarget.style.transform = "";
  }

  return (
    <div className="space-y-8">
      {/* Interactive 3D System Architecture Flow Graph */}
      <SystemFlowGraph3D
        locale={locale}
        activeProject={activeProject}
        onSelectProject={(slug) => setActiveSlug(slug)}
      />

      {/* Terminal / filter command bar */}
      <div className="retro-window overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#0e0e0e] bg-[#0e0e0e] px-3 py-1.5 font-mono text-[11px] font-semibold tracking-[0.1em] uppercase text-[#f4f1e8]">
          <span>{t.osLabel}</span>
          <span className="inline-flex items-center gap-2">
            <span className="inline-block h-2 w-2 bg-[#0033ff]" aria-hidden="true" />
            {t.osStatus} · {filtered.length} {t.projectCount}
          </span>
        </div>

        <div className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4">
          <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
            <span className="font-bold text-[#0033ff]">&gt; {t.filterLabel}</span>
            {filterOptions.map((opt) => {
              const active = filter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFilter(opt.id)}
                  className="retro-btn cursor-pointer px-3 py-1 font-mono text-xs font-semibold uppercase"
                  style={{
                    backgroundColor: active ? "#0033ff" : "#f4f1e8",
                    color: active ? "#ffffff" : "#0e0e0e",
                  }}
                >
                  [{opt.label}]
                </button>
              );
            })}
          </div>
          <span className="font-mono text-[11px] text-[#4b4942]">
            DIR: /users/mateusz/projects/{filter}
          </span>
        </div>
      </div>

      {/* Project OS windows grid with 3D spatial tilt + Bayer dither sheen */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {filtered.map((project, idx) => {
          const isSelected = activeSlug === project.slug;
          return (
            <Link
              key={project.slug}
              href={`/${locale}/it/${project.slug}`}
              onMouseEnter={() => setActiveSlug(project.slug)}
              onFocus={() => setActiveSlug(project.slug)}
              onPointerMove={handleCardPointerMove}
              onPointerLeave={handleCardPointerLeave}
              className="retro-window retro-card-hover group relative flex flex-col overflow-hidden will-change-transform"
              style={{
                borderColor: isSelected ? "#0033ff" : "#0e0e0e",
              }}
            >
              {/* Cursor-tracked Bayer dither overlay sheen */}
              <span
                aria-hidden="true"
                className="it-card-dither-sheen pointer-events-none absolute inset-0 z-20 opacity-0 transition-opacity duration-200 group-hover:opacity-100"
              />

              {/* Window Chrome */}
              <div
                className="retro-stripe-bar relative z-10 flex items-center justify-between border-b-2 border-[#0e0e0e] px-3 py-2 font-mono text-[11px] font-semibold tracking-[0.06em] uppercase text-[#f4f1e8] transition-colors"
                style={{
                  backgroundColor: isSelected ? "#0033ff" : "#0e0e0e",
                }}
              >
                <span className="pr-2" style={{ backgroundColor: isSelected ? "#0033ff" : "#0e0e0e" }}>
                  0{idx + 1}_{project.slug.toUpperCase()}.APP
                </span>
                <span
                  className="flex items-center gap-1.5 pl-2"
                  style={{ backgroundColor: isSelected ? "#0033ff" : "#0e0e0e" }}
                  aria-hidden="true"
                >
                  <span className="text-[10px] text-[#e6e2d6]">{project.year}</span>
                  <span className="inline-block h-3 w-3 border border-[#f4f1e8]" />
                  <span className="inline-block h-3 w-3 border border-[#f4f1e8] bg-[#f4f1e8]" />
                </span>
              </div>

              {/* Media preview */}
              <div className="relative z-10 aspect-[16/10] w-full overflow-hidden border-b-2 border-[#0e0e0e] bg-[#0e0e0e]">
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
                    <div className="flex items-center justify-between text-[10px] tracking-[0.1em] uppercase text-[#93b4ff]">
                      <span>HTTP // {project.media.domain}</span>
                      <span>[PT]</span>
                    </div>
                    <div className="my-auto space-y-2 border-2 border-[#0033ff] bg-[#0033ff]/15 p-4">
                      <p className="text-xs font-bold tracking-[0.06em] text-white">
                        {project.title[locale]}
                      </p>
                      <p className="text-[10px] leading-relaxed text-[#d7e1ff]">
                        {project.media.label[locale]}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-[#bdb8aa]">
                      {project.media.meta.map((line) => (
                        <span key={line}>{line}</span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Body */}
              <div className="relative z-10 flex flex-1 flex-col justify-between gap-4 p-5">
                <div>
                  <h2
                    className="text-2xl font-black tracking-tight text-[#0e0e0e]"
                    style={{ fontFamily: "var(--font-archivo), sans-serif" }}
                  >
                    {project.title[locale]}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#383630]">
                    {project.summary[locale]}
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="flex flex-wrap gap-1.5">
                    {project.tags.map((tag) => (
                      <span
                        key={tag}
                        className="border border-[#0e0e0e] bg-[#e6e2d6] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-[#0e0e0e]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>

                  <div className="flex items-center justify-between border-t border-[#0e0e0e]/20 pt-3 font-mono text-xs font-bold uppercase text-[#0033ff]">
                    <span>{t.openWindow}</span>
                    <span className="transition-transform duration-150 group-hover:translate-x-1">
                      →
                    </span>
                  </div>
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Small "Also" mention */}
      <p className="border-l-4 border-[#0e0e0e] bg-[#f4f1e8] px-4 py-3 font-mono text-xs text-[#2c2b27]">
        {alsoBuiltNote[locale]}
      </p>

      {/* SYSTEM_INFO.SYS — CV Skills Only */}
      <section aria-label={t.systemInfoTitle} className="retro-window overflow-hidden">
        <div className="retro-stripe-bar flex items-center justify-between border-b-2 border-[#0e0e0e] bg-[#0e0e0e] px-3 py-2 font-mono text-[11px] font-semibold tracking-[0.08em] uppercase text-[#f4f1e8]">
          <span className="bg-[#0e0e0e] pr-2">{t.systemInfoTitle}</span>
          <span className="bg-[#0e0e0e] pl-2 text-[#93b4ff]">CV VERIFIED</span>
        </div>

        <div className="grid grid-cols-1 divide-y-2 divide-[#0e0e0e] sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4">
          {skillGroups.map((group, idx) => (
            <div
              key={group.id}
              className={`p-5 ${idx > 0 ? "lg:border-l-2 lg:border-[#0e0e0e]" : ""} ${idx % 2 === 1 ? "sm:border-l-2 sm:border-[#0e0e0e]" : ""} ${idx >= 2 ? "sm:border-t-2 sm:border-[#0e0e0e] lg:border-t-0" : ""}`}
            >
              <h3 className="mb-3 font-mono text-[11px] font-bold tracking-[0.08em] uppercase text-[#0033ff]">
                {group.label[locale]}
              </h3>
              <ul className="space-y-1.5 font-mono text-xs text-[#0e0e0e]">
                {group.items.map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <span className="inline-block h-1.5 w-1.5 shrink-0 bg-[#0e0e0e]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
      {/* CERTYFIKATY_IT.SYS — Relocated Verified Credentials */}
      <section aria-label={t.certificatesTitle} className="retro-window overflow-hidden">
        <div className="retro-stripe-bar flex items-center justify-between border-b-2 border-[#0e0e0e] bg-[#0e0e0e] px-3 py-2 font-mono text-[11px] font-semibold tracking-[0.08em] uppercase text-[#f4f1e8]">
          <span className="bg-[#0e0e0e] pr-2">{t.certificatesTitle}</span>
          <span className="bg-[#0e0e0e] pl-2 text-[#93b4ff]">VERIFIED</span>
        </div>

        <div className="grid grid-cols-1 divide-y-2 divide-[#0e0e0e] md:grid-cols-2 md:divide-x-2 md:divide-y-0">
          {certificates.map((cert) => (
            <article key={cert.id} className="p-5">
              <div className="flex items-center justify-between gap-2 font-mono text-[10px] font-bold tracking-[0.1em] uppercase">
                <span className="text-[#0033ff]">{cert.type[locale]}</span>
                <span className="border border-[#0e0e0e] bg-[#e6e2d6] px-2 py-0.5 text-[#0e0e0e]">
                  {cert.code ?? cert.date}
                </span>
              </div>
              <h3
                className="mt-2.5 text-xl font-black tracking-tight text-[#0e0e0e]"
                style={{ fontFamily: "var(--font-archivo), sans-serif" }}
              >
                {cert.title[locale]}
              </h3>
              <p className="mt-1 font-mono text-xs text-[#4b4942]">
                {cert.issuer}
                {cert.date ? ` · ${cert.date}` : ""}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-[#383630]">
                {cert.details[locale]}
              </p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
