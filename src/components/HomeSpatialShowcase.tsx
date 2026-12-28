"use client";

import { useEffect, useRef, useState } from "react";
import type { Locale } from "@/content/types";
import { getDictionary } from "@/i18n";
import { HubPanels } from "./HubPanels";
import { HubMorphStage, type StageMode } from "./three/HubMorphStage";

/**
 * 2-column continuous spatial showcase spanning Hero + 3 World Portals:
 * - Left: 100% unobstructed "MATEUSZ WIEWIÓRA" typography + stacked 3 World Cards
 * - Right (desktop): Persistent sticky 3D stage gliding alongside both Hero and all 3 cards,
 *   morphing smoothly on scroll/hover and gently receding before Timeline & Contact.
 *   Note: Zero `overflow-hidden` on ancestors so `position: sticky` works seamlessly.
 */
export function HomeSpatialShowcase({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  const sectionRef = useRef<HTMLDivElement>(null);
  const stickyInnerRef = useRef<HTMLDivElement>(null);
  const [scrollMode, setScrollMode] = useState<StageMode>("mech");

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    let rafId = 0;

    const update = () => {
      rafId = 0;
      const vh = window.innerHeight || 1;
      const cards = section.querySelectorAll<HTMLElement>("[data-world-card]");

      // Default to mech while hero is at top; otherwise pick the card closest to vertical center
      if (window.scrollY < 160) {
        setScrollMode((prev) => (prev === "mech" ? prev : "mech"));
      } else {
        let bestMode: StageMode = "mech";
        let bestDist = Infinity;
        cards.forEach((card) => {
          const mode = card.dataset.worldCard as StageMode | undefined;
          if (!mode) return;
          const r = card.getBoundingClientRect();
          const center = r.top + r.height * 0.5;
          const dist = Math.abs(center - vh * 0.5);
          if (dist < bestDist) {
            bestDist = dist;
            bestMode = mode;
          }
        });
        setScrollMode((prev) => (prev === bestMode ? prev : bestMode));
      }

      // Gently recede sticky right 3D stage as user scrolls past the bottom into Timeline
      if (stickyInnerRef.current) {
        const sr = section.getBoundingClientRect();
        const remaining = sr.bottom - vh * 0.85;
        const fade = remaining > 160 ? 1 : Math.max(0.28, Math.min(1, remaining / 160));
        const scale = 0.92 + fade * 0.08;
        stickyInnerRef.current.style.opacity = fade.toFixed(3);
        stickyInnerRef.current.style.transform = `scale(${scale.toFixed(3)})`;
      }
    };

    const schedule = () => {
      if (rafId !== 0) return;
      rafId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });

    return () => {
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  return (
    <div
      ref={sectionRef}
      className="grid grid-cols-1 gap-8 pb-8 lg:grid-cols-12 lg:gap-10 lg:pb-12"
    >
      {/* LEFT COLUMN: 100% Unobstructed Hero + Stacked 3 World Cards */}
      <div className="lg:col-span-6">
        <section className="animate-rise flex flex-col justify-center py-8 sm:py-10 lg:min-h-[calc(100dvh-5rem)] lg:py-12">
          <div className="mb-5 flex items-center gap-2 font-mono text-[11px] tracking-[0.1em] uppercase text-[#b8b8b8]">
            <span className="inline-block h-2 w-2 rounded-full bg-[#4ade80]" aria-hidden="true" />
            <span>{dict.hub.location}</span>
          </div>

          <h1
            className="bg-gradient-to-b from-white via-[#e6e6e6] to-[#9b9b9b] bg-clip-text text-[clamp(3.0rem,6.4vw,5.6rem)] font-black leading-[0.88] tracking-[-0.035em] uppercase text-transparent"
            style={{ fontFamily: "var(--font-archivo), sans-serif" }}
          >
            Mateusz
            <br />
            Wiewióra
          </h1>

          <p className="mt-6 max-w-lg border-t border-white/18 pt-4 font-mono text-xs font-semibold tracking-[0.08em] uppercase text-[#e6e6e6]">
            {dict.hub.role}
          </p>
          <p className="mt-2.5 max-w-lg text-sm leading-relaxed text-[#bdbdbd] sm:text-base">
            {dict.hub.intro}
          </p>
        </section>

        {/* Mobile / Tablet inline 3D stage (placed cleanly between Hero text and World Cards) */}
        <div className="my-4 lg:hidden">
          <HubMorphStage locale={locale} scrollMode={scrollMode} />
        </div>

        {/* Stacked 3 World Cards gliding past the sticky right 3D stage */}
        <div className="mt-4 lg:mt-0 lg:pb-16">
          <HubPanels locale={locale} stacked />
        </div>
      </div>

      {/* RIGHT COLUMN (Desktop): Continuous Sticky Frameless 3D Spatial Stage */}
      <div className="hidden lg:col-span-6 lg:block">
        <div className="sticky top-16 flex h-[calc(100dvh-4.5rem)] items-center justify-center">
          <div
            ref={stickyInnerRef}
            className="w-full origin-center transition-[opacity,transform] duration-200 will-change-transform"
          >
            <HubMorphStage locale={locale} scrollMode={scrollMode} />
          </div>
        </div>
      </div>
    </div>
  );
}
