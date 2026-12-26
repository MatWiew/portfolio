"use client";

import Link from "next/link";
import { timeline } from "@/content/timeline";
import type { DomainTag, Locale } from "@/content/types";
import { getDictionary } from "@/i18n";
import { useWorld, type WorldId } from "./WorldProvider";

const TAG_STYLES: Record<DomainTag, { bg: string; fg: string; border: string; spill: string }> = {
  mech: {
    bg: "rgba(255,77,0,0.12)",
    fg: "#ff6a29",
    border: "#ff4d00",
    spill: "timeline-spill-mech",
  },
  it: {
    bg: "rgba(0,51,255,0.18)",
    fg: "#93b4ff",
    border: "#4f7cff",
    spill: "timeline-spill-it",
  },
  tutor: {
    bg: "rgba(248,246,240,0.12)",
    fg: "#f0ede4",
    border: "#b8b1a0",
    spill: "timeline-spill-tutor",
  },
};

export function Timeline({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  const { transitionTo } = useWorld();

  function handlePointerMove(e: React.PointerEvent<HTMLElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--spill-x", `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty("--spill-y", `${e.clientY - rect.top}px`);
  }

  function handleRowClick(
    e: React.MouseEvent<HTMLAnchorElement>,
    href: string,
    domain: DomainTag
  ) {
    if (
      e.defaultPrevented ||
      e.button !== 0 ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey
    ) {
      return;
    }
    e.preventDefault();
    const targetWorld: WorldId = domain;
    const rect = e.currentTarget.getBoundingClientRect();
    const origin = e.clientX || e.clientY ? { x: e.clientX, y: e.clientY } : rect;
    transitionTo(href, targetWorld, origin);
  }

  return (
    <section
      id="timeline"
      className="border-t-2 border-[#ededed] pt-12 pb-16"
    >
      <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[11px] tracking-[0.14em] uppercase text-[#9a9a9a]">
            {"// CV"}
          </p>
          <h2
            className="mt-1 text-3xl font-black tracking-tight uppercase sm:text-4xl"
            style={{ fontFamily: "var(--font-archivo), sans-serif" }}
          >
            {dict.hub.timelineTitle}
          </h2>
        </div>
        <p className="max-w-md text-sm text-[#9a9a9a]">
          {dict.hub.timelineSubtitle}
        </p>
      </div>

      <ol className="divide-y divide-[#ededed]/20 border-y border-[#ededed]/25">
        {timeline.map((item) => {
          const badge = TAG_STYLES[item.domain];
          const content = (
            <div className="relative z-10 grid grid-cols-1 gap-3 px-2 py-6 sm:grid-cols-12 sm:gap-6 sm:px-3">
              <div className="flex flex-wrap items-center gap-2 sm:col-span-3 sm:flex-col sm:items-start">
                <span className="font-mono text-xs font-medium text-[#e2e2e2]">
                  {item.period[locale]}
                </span>
                <span
                  className="inline-block border px-2 py-0.5 font-mono text-[10px] font-semibold tracking-[0.1em] uppercase"
                  style={{
                    backgroundColor: badge.bg,
                    color: badge.fg,
                    borderColor: badge.border,
                  }}
                >
                  {dict.hub.domainLabels[item.domain]}
                </span>
              </div>

              <div className="sm:col-span-9">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-lg font-semibold text-[#f2f2f2]">
                    {item.title[locale]}
                  </h3>
                  <span className="font-mono text-xs text-[#9a9a9a]">
                    {item.location[locale]}
                  </span>
                </div>
                <p className="mt-0.5 font-mono text-xs uppercase tracking-[0.06em] text-[#b4b4b4]">
                  {item.org[locale]}
                </p>
                <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-[#bdbdbd]">
                  {item.description[locale]}
                </p>
              </div>
            </div>
          );

          return (
            <li
              key={item.id}
              onPointerMove={handlePointerMove}
              className="world-spill-trigger"
            >
              <span
                aria-hidden="true"
                className={`world-spill-layer ${badge.spill}`}
              />
              {item.href ? (
                <Link
                  href={`/${locale}${item.href}`}
                  onClick={(e) => handleRowClick(e, `/${locale}${item.href}`, item.domain)}
                  className="relative z-10 block transition-colors"
                >
                  {content}
                </Link>
              ) : (
                content
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
