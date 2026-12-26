"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { itProjects, alsoBuiltNote } from "@/content/itProjects";
import { skillGroups } from "@/content/skills";
import type { ItCategory, Locale } from "@/content/types";
import { getDictionary } from "@/i18n";
import { MicToPcDiagram } from "./MicToPcDiagram";
import { ExplodedDevModule3D } from "./three/ExplodedDevModule3D";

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
      el.style.transform = `perspective(900px) rotateX(${(-ny * 3).toFixed(2)}deg) rotateY(${(nx * 3).toFixed(2)}deg) translate(-2px, -2px)`;
    }
  }

  function handleCardPointerLeave(e: React.PointerEvent<HTMLAnchorElement>) {
    e.currentTarget.style.transform = "";
  }

  return (
    <div className="space-y-12">
      {/* Split Hero Showcase: Clean Project Selector + Frameless Exploded Engineering Dev-Module */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
        <div className="space-y-5 lg:col-span-5">
          <ul className="divide-y divide-[#0e0e0e]/18 border-y border-[#0e0e0e]/25">
            {itProjects.map((project, idx) => {
              const selected = activeSlug === project.slug;
              return (
                <li key={project.slug}>
                  <button
                    type="button"
                    aria-pressed={selected}
                    onMouseEnter={() => setActiveSlug(project.slug)}
                    onFocus={() => setActiveSlug(project.slug)}
                    onClick={() => setActiveSlug(project.slug)}
                    className="group flex w-full cursor-pointer items-center justify-between gap-3 py-3.5 text-left transition-colors"
                  >
                    <div className="flex items-baseline gap-3">
                      <span
                        className="font-mono text-[11px] font-bold"
                        style={{ color: selected ? "#0033ff" : "#706d64" }}
                      >
                        0{idx + 1}
                      </span>
                      <span
                        className="text-lg font-black tracking-tight transition-transform duration-150 group-hover:translate-x-1 sm:text-xl"
                        style={{
                          fontFamily: "var(--font-archivo), sans-serif",
                          color: selected ? "#0033ff" : "#0e0e0e",
                        }}
                      >
                        {project.title[locale]}
                      </span>
                    </div>
                    <span className="shrink-0 font-mono text-[10px] uppercase text-[#4b4942]">
                      {project.year}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href={`/${locale}/it/${activeProject.slug}`}
              className="retro-btn inline-flex items-center gap-2 bg-[#0e0e0e] px-4 py-2 font-mono text-xs font-bold uppercase text-[#f4f1e8]"
            >
              {t.openWindow} →
            </Link>

            {/* Clean inline filter pills (terminal box removed) */}
            <div className="flex flex-wrap items-center gap-1.5">
              {filterOptions.map((opt) => {
                const active = filter === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setFilter(opt.id)}
                    className="cursor-pointer border px-2.5 py-1 font-mono text-[11px] font-semibold uppercase transition-colors"
                    style={{
                      borderColor: active ? "#0033ff" : "rgba(14,14,14,0.28)",
                      backgroundColor: active ? "#0033ff" : "transparent",
                      color: active ? "#ffffff" : "#0e0e0e",
                    }}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <ExplodedDevModule3D locale={locale} activeProject={activeProject} />
        </div>
      </div>

      {/* Clean Architectural Project Grid (fake OS chrome removed) */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {filtered.map((project) => {
          const isSelected = activeSlug === project.slug;
          return (
            <Link
              key={project.slug}
              href={`/${locale}/it/${project.slug}`}
              onMouseEnter={() => setActiveSlug(project.slug)}
              onFocus={() => setActiveSlug(project.slug)}
              onPointerMove={handleCardPointerMove}
              onPointerLeave={handleCardPointerLeave}
              className="retro-card-hover group relative flex flex-col overflow-hidden border border-[#0e0e0e]/25 bg-[#f4f1e8] will-change-transform transition-[transform,border-color,box-shadow] duration-200"
              style={{
                borderColor: isSelected ? "#0033ff" : "rgba(14,14,14,0.25)",
              }}
            >
              <span
                aria-hidden="true"
                className="it-card-dither-sheen pointer-events-none absolute inset-0 z-20 opacity-0 transition-opacity duration-200 group-hover:opacity-100"
              />

              {/* Clean Media Preview */}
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

              {/* Body */}
              <div className="relative z-10 flex flex-1 flex-col justify-between gap-4 p-5">
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <h2
                      className="text-2xl font-black tracking-tight text-[#0e0e0e]"
                      style={{ fontFamily: "var(--font-archivo), sans-serif" }}
                    >
                      {project.title[locale]}
                    </h2>
                    <span className="shrink-0 font-mono text-[11px] text-[#4b4942]">
                      {project.year}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-[#383630]">
                    {project.summary[locale]}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-[#0e0e0e]/12 pt-3">
                  <p className="truncate font-mono text-[10px] uppercase text-[#4b4942]">
                    {project.tags.slice(0, 4).join(" · ")}
                  </p>
                  <span className="shrink-0 font-mono text-xs font-bold uppercase text-[#0033ff] transition-transform duration-150 group-hover:translate-x-1">
                    →
                  </span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Subtle additional note */}
      <p className="border-l-2 border-[#0e0e0e]/40 pl-4 font-mono text-xs text-[#383630]">
        {alsoBuiltNote[locale]}
      </p>

      {/* Clean Technical Stack (SYSTEM_INFO.SYS & duplicated CERTYFIKATY_IT.SYS removed) */}
      <section aria-label={t.systemInfoTitle} className="border-t border-[#0e0e0e]/25 pt-8">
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
