"use client";

import { useRouter } from "next/navigation";
import type { Locale } from "@/content/types";
import { getDictionary } from "@/i18n";
import { useWorld, type WorldId } from "./WorldProvider";

export function HubPanels({
  locale,
  stacked = false,
}: {
  locale: Locale;
  stacked?: boolean;
}) {
  const dict = getDictionary(locale);
  const router = useRouter();
  const { transitionTo, hoveredWorld, setHoveredWorld } = useWorld();

  const p = dict.hub.panels;

  function handlePanelPointerMove(e: React.PointerEvent<HTMLAnchorElement>) {
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    el.style.setProperty("--spill-x", `${px}px`);
    el.style.setProperty("--spill-y", `${py}px`);

    if (e.pointerType === "mouse") {
      const nx = (px / Math.max(rect.width, 1)) * 2 - 1;
      const ny = (py / Math.max(rect.height, 1)) * 2 - 1;
      el.style.transform = `perspective(1000px) rotateX(${(-ny * 3.0).toFixed(2)}deg) rotateY(${(nx * 3.0).toFixed(2)}deg) translateY(-2px)`;
    }
  }

  function handlePanelPointerLeave(e: React.PointerEvent<HTMLAnchorElement>) {
    e.currentTarget.style.transform = "";
    setHoveredWorld(null);
  }

  function handlePanelClick(
    e: React.MouseEvent<HTMLAnchorElement>,
    href: string,
    targetWorld: WorldId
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
    const rect = e.currentTarget.getBoundingClientRect();
    const hasPointer = e.clientX !== 0 || e.clientY !== 0;
    const origin = hasPointer ? { x: e.clientX, y: e.clientY } : rect;
    transitionTo(href, targetWorld, origin, { initialProgress: 0.13 });
  }

  return (
    <section aria-label={dict.hub.exploreWorlds} className="w-full">
      <div
        className={
          stacked
            ? "flex flex-col gap-6"
            : "grid grid-cols-1 gap-6 lg:grid-cols-3 xl:gap-7"
        }
      >
        {/* ----------------------------------------------------------------
            WORLD 1: MECHANIKA — CAD Graphite Surface + Precision L-Brackets
            ---------------------------------------------------------------- */}
        <a
          href={`/${locale}/mechanical`}
          data-world-card="mech"
          data-spilling={hoveredWorld === "mech" ? "true" : undefined}
          onMouseEnter={() => {
            router.prefetch(`/${locale}/mechanical`);
            setHoveredWorld("mech");
          }}
          onFocus={() => {
            router.prefetch(`/${locale}/mechanical`);
            setHoveredWorld("mech");
          }}
          onBlur={() => setHoveredWorld(null)}
          onPointerMove={handlePanelPointerMove}
          onPointerLeave={handlePanelPointerLeave}
          onClick={(e) => handlePanelClick(e, `/${locale}/mechanical`, "mech")}
          className="world-spill-trigger cad-grid group relative flex min-h-[195px] flex-col justify-between border border-[#ff4d00]/45 p-6 text-[#e8e8e6] will-change-transform transition-[transform,border-color,box-shadow] duration-200 ease-out hover:border-[#ff4d00] hover:shadow-[0_16px_38px_-14px_rgba(255,77,0,0.45)] focus-visible:outline-[#ff4d00]"
        >
          <span aria-hidden="true" className="world-spill-layer world-spill-mech" />
          <span aria-hidden="true" className="pointer-events-none absolute left-0 top-0 z-20 h-3 w-3 border-l-2 border-t-2 border-[#ff4d00]" />
          <span aria-hidden="true" className="pointer-events-none absolute right-0 top-0 z-20 h-3 w-3 border-r-2 border-t-2 border-[#ff4d00]" />
          <span aria-hidden="true" className="pointer-events-none absolute bottom-0 left-0 z-20 h-3 w-3 border-b-2 border-l-2 border-[#ff4d00]" />
          <span aria-hidden="true" className="pointer-events-none absolute bottom-0 right-0 z-20 h-3 w-3 border-b-2 border-r-2 border-[#ff4d00]" />

          <div className="relative z-10 flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] font-semibold tracking-[0.12em] uppercase text-[#ff4d00]">
              {p.mechanical.tag}
            </span>
            <span
              className="font-mono text-base text-[#ff4d00] transition-transform duration-200 group-hover:translate-x-1 group-hover:-translate-y-0.5"
              aria-hidden="true"
            >
              ↗
            </span>
          </div>

          <div className="relative z-10 mt-8">
            <h2
              className="text-3xl font-black tracking-tight uppercase"
              style={{ fontFamily: "var(--font-archivo), sans-serif" }}
            >
              {p.mechanical.title}
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[#b8bcc4]">
              {p.mechanical.subtitle}
            </p>
            <div className="mt-4 inline-flex items-center gap-2 font-mono text-[11px] font-semibold tracking-[0.08em] uppercase text-[#ff4d00]">
              <span>{p.mechanical.cta}</span>
              <span className="transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true">→</span>
            </div>
          </div>
        </a>

        {/* ----------------------------------------------------------------
            WORLD 2: IT — Dark Obsidian & Electric Cobalt Brutalism
            ---------------------------------------------------------------- */}
        <a
          href={`/${locale}/it`}
          data-world-card="it"
          data-spilling={hoveredWorld === "it" ? "true" : undefined}
          onMouseEnter={() => {
            router.prefetch(`/${locale}/it`);
            setHoveredWorld("it");
          }}
          onFocus={() => {
            router.prefetch(`/${locale}/it`);
            setHoveredWorld("it");
          }}
          onBlur={() => setHoveredWorld(null)}
          onPointerMove={handlePanelPointerMove}
          onPointerLeave={handlePanelPointerLeave}
          onClick={(e) => handlePanelClick(e, `/${locale}/it`, "it")}
          className="world-spill-trigger group relative flex min-h-[195px] flex-col justify-between border-2 border-[#dce3f2] bg-[#111520] p-6 text-[#eef1f8] shadow-[6px_6px_0_#0044ff] will-change-transform transition-[transform,border-color,box-shadow] duration-200 ease-out hover:border-[#0044ff] hover:shadow-[9px_9px_0_#0044ff] focus-visible:outline-[#0044ff]"
        >
          <span aria-hidden="true" className="world-spill-layer world-spill-it" />

          <div className="relative z-10 flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] font-semibold tracking-[0.12em] uppercase text-[#7aa2ff]">
              {p.it.tag}
            </span>
            <span
              className="font-mono text-base text-[#dce3f2] transition-transform duration-200 group-hover:translate-x-1 group-hover:-translate-y-0.5"
              aria-hidden="true"
            >
              ↗
            </span>
          </div>

          <div className="relative z-10 mt-8">
            <h2
              className="text-3xl font-black tracking-tight uppercase"
              style={{ fontFamily: "var(--font-archivo), sans-serif" }}
            >
              {p.it.title}
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[#9ea8bc]">
              {p.it.subtitle}
            </p>
            <div className="mt-4 inline-flex items-center gap-2 font-mono text-[11px] font-semibold tracking-[0.08em] uppercase text-[#6b9bff]">
              <span>{p.it.cta}</span>
              <span className="transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true">→</span>
            </div>
          </div>
        </a>

        {/* ----------------------------------------------------------------
            WORLD 3: KOREPETYCJE — Stacked Ruled Paper Sheet + Red Margin
            ---------------------------------------------------------------- */}
        <div className="group relative flex min-h-[195px]">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 translate-x-2 translate-y-2 border border-[#b8b1a0]/85 bg-[#dcd5c3] transition-transform duration-200 ease-out group-hover:translate-x-3 group-hover:translate-y-3"
          />

          <a
            href={`/${locale}/tutoring`}
            data-world-card="tutor"
            data-spilling={hoveredWorld === "tutor" ? "true" : undefined}
            onMouseEnter={() => {
              router.prefetch(`/${locale}/tutoring`);
              setHoveredWorld("tutor");
            }}
            onFocus={() => {
              router.prefetch(`/${locale}/tutoring`);
              setHoveredWorld("tutor");
            }}
            onBlur={() => setHoveredWorld(null)}
            onPointerMove={handlePanelPointerMove}
            onPointerLeave={handlePanelPointerLeave}
            onClick={(e) => handlePanelClick(e, `/${locale}/tutoring`, "tutor")}
            className="world-spill-trigger notebook-paper relative flex w-full flex-col justify-between border border-[#c9c3b4] p-6 text-[#141414] will-change-transform transition-[transform,box-shadow] duration-200 ease-out hover:shadow-[0_14px_30px_-14px_rgba(248,246,240,0.35)] focus-visible:outline-[#f8f6f0]"
          >
            <span aria-hidden="true" className="world-spill-layer world-spill-tutor" />
            <span
              className="pointer-events-none absolute inset-y-0 left-5 z-10 w-px bg-[#d9381e]/55"
              aria-hidden="true"
            />

            <div className="relative z-10 flex items-center justify-between gap-2 pl-3">
              <span className="font-mono text-[10px] font-semibold tracking-[0.12em] uppercase text-[#5c5850]">
                {p.tutoring.tag}
              </span>
              <span
                className="font-mono text-base text-[#141414] transition-transform duration-200 group-hover:translate-x-1 group-hover:-translate-y-0.5"
                aria-hidden="true"
              >
                ↗
              </span>
            </div>

            <div className="relative z-10 mt-8 pl-3">
              <h2
                className="text-3xl font-medium leading-[1.05] tracking-tight"
                style={{ fontFamily: "var(--font-newsreader), Georgia, serif" }}
              >
                {p.tutoring.title}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[#4f4b43]">
                {p.tutoring.subtitle}
              </p>
              <div className="mt-4 inline-flex items-center gap-2 font-mono text-[11px] font-semibold tracking-[0.08em] uppercase text-[#141414]">
                <span>{p.tutoring.cta}</span>
                <span className="transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true">→</span>
              </div>
            </div>
          </a>
        </div>
      </div>
    </section>
  );
}
