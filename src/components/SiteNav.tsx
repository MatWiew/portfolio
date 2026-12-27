"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { Locale } from "@/content/types";
import { getDictionary } from "@/i18n";
import { useWorld, type WorldId } from "./WorldProvider";

function swapLocalePath(pathname: string, nextLocale: Locale): string {
  const withoutLocale = pathname.replace(/^\/(en|pl)(?=\/|$)/, "");
  return `/${nextLocale}${withoutLocale || ""}`;
}

interface NavItem {
  href: string;
  label: string;
  match: "exact" | "prefix" | "none";
  worldId?: WorldId;
  hoverFg?: string;
}

/**
 * Renders the irregular, organic preliminary spill behind a hovered world button.
 * Intentionally overflows outside the 56px header edge to preview the world's material.
 */
function NavPreSpill({
  worldId,
  active,
}: {
  worldId: WorldId;
  active: boolean;
}) {
  if (worldId === "mech") {
    return (
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 z-0 hidden h-[116px] w-[198px] transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] md:block"
        style={{
          opacity: active ? 1 : 0,
          transform: active
            ? "translate(calc(-50% + var(--nav-dx, 0px)), calc(-42% + var(--nav-dy, 0px))) scale(1)"
            : "translate(-50%, -44%) scale(0.28)",
          transformOrigin: "50% 42%",
        }}
      >
        <svg viewBox="0 0 200 120" className="h-full w-full overflow-visible">
          <defs>
            <pattern
              id="nav-cad-grid"
              width="12"
              height="12"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 12 0 L 0 0 0 12"
                fill="none"
                stroke="rgba(255,77,0,0.28)"
                strokeWidth="0.7"
              />
            </pattern>
            <radialGradient id="nav-mech-glow" cx="50%" cy="40%" r="55%">
              <stop offset="0%" stopColor="rgba(255,77,0,0.42)" />
              <stop offset="65%" stopColor="rgba(21,23,26,0.96)" />
              <stop offset="100%" stopColor="rgba(21,23,26,0.98)" />
            </radialGradient>
          </defs>
          <g filter="url(#mw-spill-turb-mech)">
            <path
              d="M36,34 C46,16 84,12 118,18 C148,22 174,34 170,56 C167,72 150,76 138,88 C126,100 108,108 94,96 C82,86 68,102 52,90 C36,78 24,62 36,34 Z"
              fill="url(#nav-mech-glow)"
              stroke="#ff4d00"
              strokeWidth="2"
            />
            <path
              d="M36,34 C46,16 84,12 118,18 C148,22 174,34 170,56 C167,72 150,76 138,88 C126,100 108,108 94,96 C82,86 68,102 52,90 C36,78 24,62 36,34 Z"
              fill="url(#nav-cad-grid)"
            />
            {/* Satellite thermal sparks */}
            <circle cx="176" cy="74" r="4.5" fill="#ff4d00" opacity="0.9" />
            <circle cx="24" cy="76" r="3.5" fill="#ff4d00" opacity="0.8" />
            <circle cx="118" cy="109" r="3" fill="#ff4d00" opacity="0.75" />
          </g>
        </svg>
      </span>
    );
  }

  if (worldId === "it") {
    return (
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 z-0 hidden h-[116px] w-[196px] transition-[opacity,transform] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] md:block"
        style={{
          opacity: active ? 1 : 0,
          transform: active
            ? "translate(calc(-50% + var(--nav-dx, 0px)), calc(-42% + var(--nav-dy, 0px))) scale(1)"
            : "translate(-50%, -44%) scale(0.28)",
          transformOrigin: "50% 40%",
        }}
      >
        <svg
          viewBox="0 0 200 120"
          className="h-full w-full overflow-visible"
          shapeRendering="crispEdges"
        >
          {/* Irregular stepped pixel / Bayer-dither spill (Dark Obsidian & Electric Cobalt) */}
          <path
            d="M44,18 H132 V26 H156 V36 H166 V58 H154 V70 H144 V78 H126 V88 H110 V96 H94 V84 H74 V92 H58 V78 H40 V66 H30 V44 H38 V28 H44 Z"
            fill="#0a0c12"
            stroke="#0044ff"
            strokeWidth="2.5"
          />
          {/* Cobalt Bayer dither pixel cluster & dripping satellites */}
          <rect x="30" y="36" width="8" height="8" fill="#0044ff" />
          <rect x="158" y="44" width="8" height="8" fill="#0044ff" />
          <rect x="148" y="62" width="8" height="8" fill="#3b82f6" />
          <rect x="136" y="70" width="8" height="8" fill="#0044ff" />
          <rect x="40" y="70" width="8" height="8" fill="#3b82f6" />
          <rect x="102" y="88" width="8" height="8" fill="#0044ff" />
          <rect x="64" y="84" width="8" height="8" fill="#0044ff" />
          {/* Detached floating pixel droplets */}
          <rect x="20" y="56" width="7" height="7" fill="#0044ff" />
          <rect x="172" y="34" width="7" height="7" fill="#3b82f6" />
          <rect x="166" y="76" width="8" height="8" fill="#111520" stroke="#0044ff" strokeWidth="1.5" />
          <rect x="118" y="98" width="7" height="7" fill="#0044ff" />
          <rect x="86" y="98" width="6" height="6" fill="#dce3f2" />
          <rect x="48" y="94" width="6" height="6" fill="#0044ff" />
          <rect x="136" y="14" width="6" height="6" fill="#3b82f6" />
        </svg>
      </span>
    );
  }

  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute left-1/2 top-1/2 z-0 hidden h-[118px] w-[206px] transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] md:block"
      style={{
        opacity: active ? 1 : 0,
        transform: active
          ? "translate(calc(-50% + var(--nav-dx, 0px)), calc(-42% + var(--nav-dy, 0px))) scale(1)"
          : "translate(-50%, -44%) scale(0.28)",
        transformOrigin: "50% 42%",
      }}
    >
      <svg viewBox="0 0 210 120" className="h-full w-full overflow-visible">
        <defs>
          <pattern
            id="nav-paper-rules"
            width="20"
            height="10"
            patternUnits="userSpaceOnUse"
          >
            <line
              x1="0"
              y1="9"
              x2="20"
              y2="9"
              stroke="rgba(184,177,160,0.68)"
              strokeWidth="0.9"
            />
          </pattern>
        </defs>
        <g filter="url(#mw-spill-turb-tutor)">
          <path
            d="M34,38 C42,18 74,10 112,16 C144,20 182,28 178,54 C174,76 154,74 142,90 C130,106 106,96 92,102 C74,110 56,92 42,84 C26,74 22,60 34,38 Z"
            fill="#f8f6f0"
            stroke="#141414"
            strokeWidth="2.2"
          />
          <path
            d="M34,38 C42,18 74,10 112,16 C144,20 182,28 178,54 C174,76 154,74 142,90 C130,106 106,96 92,102 C74,110 56,92 42,84 C26,74 22,60 34,38 Z"
            fill="url(#nav-paper-rules)"
          />
          {/* Satellite ink blot droplets */}
          <circle cx="186" cy="68" r="4.5" fill="#141414" />
          <circle cx="164" cy="96" r="3" fill="#4a4035" />
          <circle cx="24" cy="80" r="3.5" fill="#141414" />
          <circle cx="96" cy="112" r="2.8" fill="#141414" />
        </g>
      </svg>
    </span>
  );
}

export function SiteNav({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  const pathname = usePathname();
  const router = useRouter();
  const { world, setHoveredWorld, transitionTo } = useWorld();
  const reduceMotion = useReducedMotion();

  const [open, setOpen] = useState(false);
  const [hoveredNav, setHoveredNav] = useState<string | null>(null);
  const [hoveredMobileHref, setHoveredMobileHref] = useState<string | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);

  const otherLocale: Locale = locale === "en" ? "pl" : "en";
  const switchHref = swapLocalePath(pathname, otherLocale);

  const navItems: NavItem[] = [
    { href: `/${locale}`, label: dict.nav.home, match: "exact", worldId: "hub" },
    {
      href: `/${locale}/mechanical`,
      label: dict.nav.mechanical,
      match: "prefix",
      worldId: "mech",
      hoverFg: "#ffffff",
    },
    {
      href: `/${locale}/it`,
      label: dict.nav.it,
      match: "prefix",
      worldId: "it",
      hoverFg: "#ffffff",
    },
    {
      href: `/${locale}/tutoring`,
      label: dict.nav.tutoring,
      match: "prefix",
      worldId: "tutor",
      hoverFg: "#141414",
    },
    { href: `/${locale}#contact`, label: dict.nav.contact, match: "none" },
  ];

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
      if (e.key === "Tab" && sheetRef.current) {
        const focusable = sheetRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled])'
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  const isActive = (href: string, match: "exact" | "prefix" | "none") => {
    if (match === "exact") return pathname === href;
    if (match === "prefix") return pathname === href || pathname.startsWith(`${href}/`);
    return false;
  };

  function handleNavPointerMove(e: React.PointerEvent<HTMLAnchorElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const dx = ((e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5) * 14;
    const dy = ((e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5) * 8;
    e.currentTarget.style.setProperty("--nav-dx", `${dx.toFixed(1)}px`);
    e.currentTarget.style.setProperty("--nav-dy", `${dy.toFixed(1)}px`);
    e.currentTarget.style.setProperty("--spill-x", `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty("--spill-y", `${e.clientY - rect.top}px`);
  }

  function handleWorldNavClick(
    e: React.MouseEvent<HTMLAnchorElement>,
    item: NavItem
  ) {
    if (
      !item.worldId ||
      e.defaultPrevented ||
      e.button !== 0 ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey
    ) {
      return;
    }

    if (pathname === item.href) return;

    e.preventDefault();
    const rect = e.currentTarget.getBoundingClientRect();
    const hasPointer = e.clientX !== 0 || e.clientY !== 0;
    const origin = hasPointer ? { x: e.clientX, y: e.clientY } : rect;
    transitionTo(item.href, item.worldId, origin, {
      initialProgress: item.worldId === "hub" ? 0 : 0.13,
    });
  }

  return (
    <>
      {/* Hidden SVG filters powering organic irregular menu pre-spills */}
      <svg
        width="0"
        height="0"
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0"
      >
        <defs>
          <filter
            id="mw-spill-turb-mech"
            x="-30%"
            y="-30%"
            width="160%"
            height="170%"
          >
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.032"
              numOctaves="3"
              seed="4"
              result="noise"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="noise"
              scale="18"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
          <filter
            id="mw-spill-turb-tutor"
            x="-30%"
            y="-30%"
            width="160%"
            height="170%"
          >
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.055"
              numOctaves="4"
              seed="11"
              result="noise"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="noise"
              scale="15"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
      </svg>

      <header className="sticky top-0 z-50 overflow-visible">
        {/* Background layer separated so irregular nav spills can drip past the bottom edge */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 border-b backdrop-blur-sm transition-colors duration-300"
          style={{
            backgroundColor: "var(--nav-bg)",
            borderColor: "var(--line-soft)",
            borderBottomWidth: world === "it" ? "2px" : "1px",
          }}
        />

        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-[var(--accent)] focus:px-3 focus:py-2 focus:font-mono focus:text-xs focus:font-semibold focus:text-[var(--accent-fg)]"
        >
          {dict.nav.skipToContent}
        </a>

        <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* Brand */}
          <Link
            href={`/${locale}`}
            onClick={(e) => {
              if (
                pathname === `/${locale}` ||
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
              transitionTo(
                `/${locale}`,
                "hub",
                e.clientX || e.clientY ? { x: e.clientX, y: e.clientY } : rect
              );
            }}
            className="inline-flex shrink-0 items-center gap-2 font-mono text-xs font-semibold tracking-[0.14em] uppercase"
            style={{ color: "var(--fg)" }}
          >
            <span
              className="inline-block h-2.5 w-2.5 shrink-0"
              style={{ backgroundColor: world === "tutor" ? "#141414" : "var(--accent)" }}
              aria-hidden="true"
            />
            <span>MW // {world === "it" ? "OS" : world === "mech" ? "CAD" : world === "tutor" ? "NB" : "PL"}</span>
          </Link>

          {/* Desktop Nav */}
          <nav aria-label={locale === "pl" ? "Główna" : "Primary"} className="hidden items-center gap-2 md:flex">
            {navItems.map((item) => {
              const active = isActive(item.href, item.match);
              const isWorldBtn =
                item.worldId === "mech" ||
                item.worldId === "it" ||
                item.worldId === "tutor";
              const isSpilling = hoveredNav === item.href && isWorldBtn;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  data-spilling={isSpilling ? "true" : undefined}
                  onMouseEnter={() => {
                    if (isWorldBtn && item.worldId) {
                      router.prefetch(item.href);
                      setHoveredWorld(item.worldId);
                      setHoveredNav(item.href);
                    }
                  }}
                  onMouseLeave={() => {
                    if (isWorldBtn) {
                      setHoveredWorld(null);
                    }
                    setHoveredNav(null);
                  }}
                  onFocus={() => {
                    if (isWorldBtn && item.worldId) {
                      router.prefetch(item.href);
                      setHoveredWorld(item.worldId);
                      setHoveredNav(item.href);
                    }
                  }}
                  onBlur={() => {
                    if (isWorldBtn) {
                      setHoveredWorld(null);
                    }
                    setHoveredNav(null);
                  }}
                  onPointerMove={isWorldBtn ? handleNavPointerMove : undefined}
                  onClick={(e) => handleWorldNavClick(e, item)}
                  className="relative inline-flex items-center px-3.5 py-1.5 font-mono text-xs tracking-[0.08em] uppercase transition-colors duration-200"
                  style={{
                    zIndex: isSpilling ? 20 : 1,
                    color:
                      isSpilling && item.hoverFg
                        ? item.hoverFg
                        : active
                          ? "var(--fg)"
                          : "var(--muted)",
                    fontWeight: active || isSpilling ? 700 : 400,
                  }}
                  aria-current={active ? "page" : undefined}
                >
                  {isWorldBtn && item.worldId && (
                    <span className="contents motion-reduce:hidden">
                      <NavPreSpill worldId={item.worldId} active={isSpilling} />
                    </span>
                  )}
                  <span className="relative z-10">{item.label}</span>
                  {active && !isSpilling && (
                    <span
                      className="absolute inset-x-3 -bottom-[1px] z-10 h-[2px]"
                      style={{ backgroundColor: "var(--accent)" }}
                      aria-hidden="true"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right controls */}
          <div className="flex items-center gap-2">
            {/* Locale switcher */}
            <Link
              href={switchHref}
              aria-label={`EN / PL — ${dict.nav.langLabel}: ${otherLocale.toUpperCase()}`}
              className="inline-flex h-8 items-center gap-1 border border-[var(--line)] px-2.5 font-mono text-[11px] font-semibold tracking-[0.12em] uppercase text-[var(--fg)] transition-colors duration-150 hover:bg-[var(--accent)] hover:text-[var(--accent-fg)]"
            >
              <span className={locale === "en" ? "underline underline-offset-4" : "opacity-75"}>
                EN
              </span>
              <span className="opacity-40">/</span>
              <span className={locale === "pl" ? "underline underline-offset-4" : "opacity-75"}>
                PL
              </span>
            </Link>

            {/* Mobile Hamburger */}
            <button
              ref={triggerRef}
              type="button"
              aria-expanded={open}
              aria-controls="mobile-nav-sheet"
              aria-label={open ? dict.nav.menuClose : dict.nav.menuOpen}
              onClick={() => setOpen((prev) => !prev)}
              className="inline-flex h-8 w-8 items-center justify-center border md:hidden"
              style={{
                borderColor: "var(--line)",
                color: "var(--fg)",
              }}
            >
              <span className="flex w-4 flex-col gap-1" aria-hidden="true">
                <span
                  className="block h-[1.5px] w-full bg-current transition-transform duration-200"
                  style={{ transform: open ? "translateY(2.75px) rotate(45deg)" : "none" }}
                />
                <span
                  className="block h-[1.5px] w-full bg-current transition-transform duration-200"
                  style={{ transform: open ? "translateY(-2.75px) rotate(-45deg)" : "none" }}
                />
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-nav-sheet"
            ref={sheetRef}
            role="dialog"
            aria-modal="true"
            aria-label={locale === "pl" ? "Menu mobilne" : "Mobile navigation"}
            className="fixed inset-0 z-[80] flex flex-col md:hidden"
            style={{
              backgroundColor: "var(--bg)",
              color: "var(--fg)",
            }}
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
            animate={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
          >
            <div
              className="flex h-14 items-center justify-between border-b px-4"
              style={{ borderColor: "var(--line-soft)" }}
            >
              <span className="font-mono text-xs font-semibold tracking-[0.14em] uppercase">
                MATEUSZ WIEWIÓRA
              </span>
              <button
                ref={closeRef}
                type="button"
                aria-label={dict.nav.menuClose}
                onClick={() => {
                  setOpen(false);
                  triggerRef.current?.focus();
                }}
                className="inline-flex h-8 w-8 items-center justify-center border font-mono text-sm"
                style={{ borderColor: "var(--line)", color: "var(--fg)" }}
              >
                ×
              </button>
            </div>

            <nav aria-label={locale === "pl" ? "Główna" : "Mobile primary"} className="flex flex-1 flex-col gap-1 px-4 py-6">
              {navItems.map((item) => {
                const active = isActive(item.href, item.match);
                const mobileSpill =
                  item.worldId === "mech"
                    ? "nav-spill-mech"
                    : item.worldId === "it"
                      ? "nav-spill-it"
                      : item.worldId === "tutor"
                        ? "nav-spill-tutor"
                        : "";
                const isLightSpill = item.worldId === "tutor";
                const isMobileSpilling = hoveredMobileHref === item.href;
                const defaultFg = active ? "var(--accent)" : "var(--fg)";
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    data-spilling={isMobileSpilling ? "true" : undefined}
                    onPointerEnter={() => setHoveredMobileHref(item.href)}
                    onPointerLeave={() => setHoveredMobileHref(null)}
                    onPointerDown={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      e.currentTarget.style.setProperty("--spill-x", `${e.clientX - rect.left}px`);
                      e.currentTarget.style.setProperty("--spill-y", `${e.clientY - rect.top}px`);
                      setHoveredMobileHref(item.href);
                    }}
                    onPointerMove={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      e.currentTarget.style.setProperty("--spill-x", `${e.clientX - rect.left}px`);
                      e.currentTarget.style.setProperty("--spill-y", `${e.clientY - rect.top}px`);
                    }}
                    onClick={(e) => {
                      setHoveredMobileHref(null);
                      setOpen(false);
                      handleWorldNavClick(e, item);
                    }}
                    className={`${mobileSpill ? "world-spill-trigger" : ""} ${isLightSpill ? "mobile-spill-light" : ""} flex items-center justify-between border-b px-2 py-4 font-mono text-base tracking-[0.06em] uppercase`}
                    style={
                      isLightSpill
                        ? ({
                            borderColor: "var(--line-soft)",
                            "--mobile-link-fg": defaultFg,
                          } as React.CSSProperties)
                        : {
                            borderColor: "var(--line-soft)",
                            color: isMobileSpilling && item.hoverFg ? item.hoverFg : defaultFg,
                          }
                    }
                  >
                    {mobileSpill && (
                      <span
                        aria-hidden="true"
                        className={`world-spill-layer ${mobileSpill}`}
                      />
                    )}
                    <span className="relative z-10">{item.label}</span>
                    <span className="relative z-10" aria-hidden="true">→</span>
                  </Link>
                );
              })}
            </nav>

            <div
              className="flex items-center justify-between border-t px-4 py-4 font-mono text-xs"
              style={{ borderColor: "var(--line-soft)", color: "var(--muted)" }}
            >
              <span>{dict.contact.locationValue}</span>
              <Link
                href={switchHref}
                onClick={() => setOpen(false)}
                className="border border-[var(--line)] px-3 py-1.5 font-semibold uppercase text-[var(--fg)]"
              >
                {otherLocale.toUpperCase()}
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
