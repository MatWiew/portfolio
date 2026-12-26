"use client";

import { useRouter } from "next/navigation";
import { generateNaca4, nacaToSvgPath } from "@/lib/naca";
import type { Locale } from "@/content/types";
import { getDictionary } from "@/i18n";
import { useWorld, type WorldId } from "./WorldProvider";

const airfoil0 = generateNaca4({ inverted: true, aoaDeg: 0, samples: 48 });
const airfoilOutlinePath = nacaToSvgPath(airfoil0.outline, 320, 88, 16, true);
const airfoilCamberPath = nacaToSvgPath(airfoil0.camber, 320, 88, 16, false);

export function HubPanels({ locale }: { locale: Locale }) {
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
      el.style.transform = `perspective(1000px) rotateX(${(-ny * 3.8).toFixed(2)}deg) rotateY(${(nx * 3.8).toFixed(2)}deg) translateY(-3px)`;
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
      <div className="mb-4 flex items-center justify-between font-mono text-[11px] tracking-[0.14em] uppercase text-[#9a9a9a]">
        <span>{"// "}{dict.hub.exploreWorlds}</span>
        <span>03 / 03</span>
      </div>

      {/* Three standalone, clearly separated world artifact cards on #0a0a0a ground */}
      <div className="grid grid-cols-1 gap-7 lg:grid-cols-3 xl:gap-8">
        {/* ----------------------------------------------------------------
            ARTIFACT 01: MECHANIKA — CAD Graphite Module + L-Bracket Fiducials
            ---------------------------------------------------------------- */}
        <a
          href={`/${locale}/mechanical`}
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
          className="world-spill-trigger cad-grid group relative flex min-h-[300px] flex-col justify-between border border-[#ff4d00]/50 p-5 text-[#e8e8e6] will-change-transform transition-[transform,border-color,box-shadow] duration-200 ease-out hover:border-[#ff4d00] hover:shadow-[0_16px_38px_-14px_rgba(255,77,0,0.48)] focus-visible:outline-[#ff4d00] lg:p-6"
        >
          <span
            aria-hidden="true"
            className="world-spill-layer world-spill-mech"
          />

          {/* Four precision CAD corner L-brackets */}
          <span aria-hidden="true" className="pointer-events-none absolute left-0 top-0 z-20 h-3.5 w-3.5 border-l-2 border-t-2 border-[#ff4d00]" />
          <span aria-hidden="true" className="pointer-events-none absolute right-0 top-0 z-20 h-3.5 w-3.5 border-r-2 border-t-2 border-[#ff4d00]" />
          <span aria-hidden="true" className="pointer-events-none absolute bottom-0 left-0 z-20 h-3.5 w-3.5 border-b-2 border-l-2 border-[#ff4d00]" />
          <span aria-hidden="true" className="pointer-events-none absolute bottom-0 right-0 z-20 h-3.5 w-3.5 border-b-2 border-r-2 border-[#ff4d00]" />

          <div className="relative z-10 flex items-center justify-between gap-3 border-b border-white/15 pb-3">
            <span className="border border-[#ff4d00] bg-[#ff4d00]/12 px-2 py-0.5 font-mono text-[10px] font-semibold tracking-[0.12em] uppercase text-[#ff4d00]">
              {p.mechanical.index} · CAD / CFD
            </span>
            <span
              className="font-mono text-base text-[#ff4d00] transition-transform duration-200 group-hover:translate-x-1 group-hover:-translate-y-0.5"
              aria-hidden="true"
            >
              ↗
            </span>
          </div>

          <div className="relative z-10 my-4 border border-white/15 bg-[#101216]/85 px-3 py-2.5">
            <div className="mb-1 flex items-center justify-between font-mono text-[10px] tracking-[0.1em] uppercase text-[#9ea4ac]">
              <span>NACA 4412 [INV]</span>
              <span className="text-[#ff4d00]">C_L: 1.358</span>
            </div>
            <svg
              viewBox="0 0 320 88"
              className="h-auto w-full"
              role="img"
              aria-label="Inverted NACA 4412 airfoil schematic"
            >
              <line
                x1="8"
                y1="44"
                x2="312"
                y2="44"
                stroke="rgba(255,255,255,0.16)"
                strokeDasharray="4 4"
                strokeWidth="1"
              />
              <path
                d={airfoilOutlinePath}
                fill="rgba(255,77,0,0.18)"
                stroke="#ff4d00"
                strokeWidth="2"
              />
              <path
                d={airfoilCamberPath}
                fill="none"
                stroke="#e8e8e6"
                strokeDasharray="3 3"
                strokeWidth="1"
                opacity="0.7"
              />
            </svg>
          </div>

          <div className="relative z-10">
            <h2
              className="text-2xl font-black tracking-tight uppercase sm:text-[1.85rem]"
              style={{ fontFamily: "var(--font-archivo), sans-serif" }}
            >
              {p.mechanical.title}
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[#b4b8bf] sm:text-sm">
              {p.mechanical.subtitle}
            </p>
            <div className="mt-4 inline-flex items-center gap-2 font-mono text-[11px] font-semibold tracking-[0.1em] uppercase text-[#ff4d00]">
              <span>{p.mechanical.cta}</span>
              <span
                className="transition-transform duration-200 group-hover:translate-x-1"
                aria-hidden="true"
              >
                →
              </span>
            </div>
          </div>
        </a>

        {/* ----------------------------------------------------------------
            ARTIFACT 02: IT (MW-OS) — Standalone Brutalist Window + Cobalt Block Shadow
            ---------------------------------------------------------------- */}
        <a
          href={`/${locale}/it`}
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
          className="world-spill-trigger group relative flex min-h-[300px] flex-col justify-between border-2 border-[#f4f1e8] bg-[#e6e2d6] text-[#0e0e0e] shadow-[7px_7px_0_#0033ff] will-change-transform transition-[transform,box-shadow] duration-200 ease-out hover:shadow-[10px_10px_0_#0033ff] focus-visible:outline-[#0033ff]"
        >
          <span
            aria-hidden="true"
            className="world-spill-layer world-spill-it"
          />

          {/* Full-bleed standalone OS Title Bar */}
          <div className="retro-stripe-bar relative z-10 flex items-center justify-between border-b-2 border-[#0e0e0e] bg-[#0e0e0e] px-4 py-2 font-mono text-[10px] font-semibold tracking-[0.1em] uppercase text-[#f4f1e8]">
            <span className="bg-[#0e0e0e] pr-2">
              {p.it.index} · MW-OS_DECK.APP
            </span>
            <span className="flex items-center gap-1.5 bg-[#0e0e0e] pl-2" aria-hidden="true">
              <span className="inline-block h-2.5 w-2.5 border border-[#f4f1e8]" />
              <span className="inline-block h-2.5 w-2.5 border border-[#f4f1e8] bg-[#0033ff]" />
            </span>
          </div>

          <div className="relative z-10 flex flex-1 flex-col justify-between p-5 lg:p-6">
            {/* Tactile Mini Mechanical Keycap Row */}
            <div className="my-2 border-2 border-[#0e0e0e] bg-[#f4f1e8] p-3 shadow-[3px_3px_0_#0e0e0e]">
              <div className="mb-2 flex items-center justify-between font-mono text-[10px] font-bold uppercase text-[#0033ff]">
                <span>&gt; ls ./projects</span>
                <span className="text-[#0e0e0e]">4 APPS</span>
              </div>
              <div className="grid grid-cols-4 gap-1.5 font-mono text-[10px] font-bold">
                {["01", "02", "03", "04"].map((n, i) => (
                  <span
                    key={n}
                    className="flex h-9 items-center justify-center border-2 border-[#0e0e0e] shadow-[0_3px_0_#0e0e0e] transition-transform duration-150 group-hover:translate-y-[1px]"
                    style={{
                      backgroundColor: i === 0 ? "#0033ff" : "#e6e2d6",
                      color: i === 0 ? "#ffffff" : "#0e0e0e",
                    }}
                  >
                    {n}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-4">
              <h2
                className="text-2xl font-black tracking-tight uppercase sm:text-[1.85rem]"
                style={{ fontFamily: "var(--font-archivo), sans-serif" }}
              >
                {p.it.title}
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[#383630] sm:text-sm">
                {p.it.subtitle}
              </p>
              <div className="mt-4 inline-flex items-center gap-2 font-mono text-[11px] font-semibold tracking-[0.1em] uppercase text-[#0033ff]">
                <span>{p.it.cta}</span>
                <span
                  className="transition-transform duration-200 group-hover:translate-x-1"
                  aria-hidden="true"
                >
                  →
                </span>
              </div>
            </div>
          </div>
        </a>

        {/* ----------------------------------------------------------------
            ARTIFACT 03: KOREPETYCJE — Stacked Ruled Paper Sheet + Red Margin
            ---------------------------------------------------------------- */}
        <div className="group relative flex min-h-[300px]">
          {/* Offset stacked backing sheet */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 translate-x-2 translate-y-2 border border-[#b8b1a0]/85 bg-[#dcd5c3] transition-transform duration-200 ease-out group-hover:translate-x-3 group-hover:translate-y-3"
          />

          <a
            href={`/${locale}/tutoring`}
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
            className="world-spill-trigger notebook-paper relative flex w-full flex-col justify-between border border-[#c9c3b4] p-5 text-[#141414] will-change-transform transition-[transform,box-shadow] duration-200 ease-out hover:shadow-[0_14px_30px_-14px_rgba(248,246,240,0.35)] focus-visible:outline-[#f8f6f0] lg:p-6"
          >
            <span
              aria-hidden="true"
              className="world-spill-layer world-spill-tutor"
            />
            {/* Classic terracotta notebook margin rule */}
            <span
              className="pointer-events-none absolute inset-y-0 left-5 z-10 w-px bg-[#d9381e]/55"
              aria-hidden="true"
            />

            <div className="relative z-10 flex items-start justify-between gap-2 pl-3">
              <span className="border border-[#141414]/45 bg-[#fcfbf7] px-2 py-0.5 font-mono text-[10px] font-semibold tracking-[0.1em] uppercase text-[#141414]">
                {p.tutoring.index} · {p.tutoring.tag}
              </span>
              <span
                className="font-mono text-base text-[#141414] transition-transform duration-200 group-hover:translate-x-1 group-hover:-translate-y-0.5"
                aria-hidden="true"
              >
                ↗
              </span>
            </div>

            <div className="notebook-card relative z-10 my-4 ml-3 border border-[#c9c3b4] p-3.5">
              <p className="font-mono text-[10px] tracking-[0.1em] uppercase text-[#5c5850]">
                {locale === "pl" ? "Fiszka · 100% Online" : "Index Card · 100% Online"}
              </p>
              <p
                className="mt-1.5 text-base italic leading-snug text-[#141414]"
                style={{ fontFamily: "var(--font-newsreader), Georgia, serif" }}
              >
                {locale === "pl"
                  ? "Matematyka, informatyka i egzamin Technika Programisty — 1:1 online."
                  : "Math, CS & IT Technician exam prep — 1:1 online."}
              </p>
            </div>

            <div className="relative z-10 pl-3">
              <h2
                className="text-2xl font-medium leading-[1.08] tracking-tight sm:text-[1.85rem]"
                style={{ fontFamily: "var(--font-newsreader), Georgia, serif" }}
              >
                {p.tutoring.title}
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[#4f4b43] sm:text-sm">
                {p.tutoring.subtitle}
              </p>
              <div className="mt-4 inline-flex items-center gap-2 font-mono text-[11px] font-semibold tracking-[0.08em] uppercase text-[#141414]">
                <span>{p.tutoring.cta}</span>
                <span
                  className="transition-transform duration-200 group-hover:translate-x-1"
                  aria-hidden="true"
                >
                  →
                </span>
              </div>
            </div>
          </a>
        </div>
      </div>
    </section>
  );
}
