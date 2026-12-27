"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { useReducedMotion } from "motion/react";
import dynamic from "next/dynamic";
import { SmoothScroll } from "./SmoothScroll";
import { detectWebGLSupport } from "@/lib/webgl";

const WorldFloodCanvas = dynamic(
  () => import("./three/WorldFloodCanvas").then((module) => module.WorldFloodCanvas),
  { ssr: false }
);

let cachedWebGLSupport: boolean | null = null;
function getCachedWebGLSupport(): boolean {
  if (cachedWebGLSupport === null) {
    cachedWebGLSupport = detectWebGLSupport();
  }
  return cachedWebGLSupport;
}

export type WorldId = "hub" | "mech" | "it" | "tutor";

export const WORLD_BG: Record<WorldId, string> = {
  hub: "#0a0a0a",
  mech: "#15171a",
  it: "#0a0c12",
  tutor: "#f8f6f0",
};

export function pathnameToWorld(pathname: string): WorldId {
  const stripped = pathname.replace(/^\/(en|pl)(?=\/|$)/, "") || "/";
  if (stripped.startsWith("/mechanical")) return "mech";
  if (stripped.startsWith("/it")) return "it";
  if (stripped.startsWith("/tutoring")) return "tutor";
  return "hub";
}

export type TransitionOrigin = { x: number; y: number } | DOMRect;

interface FloodState {
  id: number;
  targetWorld: WorldId;
  targetHref: string;
  origin: { x: number; y: number };
}

export interface TransitionOptions {
  initialProgress?: number;
}

interface WorldContextValue {
  world: WorldId;
  hoveredWorld: WorldId | null;
  setHoveredWorld: (next: WorldId | null) => void;
  transitionTo: (
    href: string,
    targetWorld: WorldId,
    origin?: TransitionOrigin,
    options?: TransitionOptions
  ) => void;
  isTransitioning: boolean;
}

const WorldContext = createContext<WorldContextValue>({
  world: "hub",
  hoveredWorld: null,
  setHoveredWorld: () => {},
  transitionTo: () => {},
  isTransitioning: false,
});

export function useWorld() {
  return useContext(WorldContext);
}

function resolveOrigin(origin?: TransitionOrigin): { x: number; y: number } {
  if (typeof window === "undefined") return { x: 0, y: 0 };
  if (!origin) return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  if ("left" in origin && "width" in origin) {
    return {
      x: origin.left + origin.width / 2,
      y: origin.top + origin.height / 2,
    };
  }
  return { x: origin.x, y: origin.y };
}

export function WorldProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const world = useMemo(() => pathnameToWorld(pathname), [pathname]);

  const [hoveredWorld, setHoveredWorld] = useState<WorldId | null>(null);
  const [flood, setFlood] = useState<FloodState | null>(null);
  const [cssFallback, setCssFallback] = useState(false);

  const seqRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const fadeRafRef = useRef<number | null>(null);
  const safetyTimerRef = useRef<number | null>(null);
  const progressRef = useRef(0);
  const fadeRef = useRef(1);
  const routedRef = useRef(false);

  useEffect(() => {
    document.documentElement.dataset.world = world;
  }, [world]);

  const startFadeOut = useCallback((id: number) => {
    if (fadeRafRef.current) window.cancelAnimationFrame(fadeRafRef.current);
    const fadeStart = performance.now();
    const fadeDuration = 280;

    const tickFade = (now: number) => {
      if (seqRef.current !== id) return;
      const t = Math.min(1, (now - fadeStart) / fadeDuration);
      fadeRef.current = 1 - t * t;
      if (t < 1) {
        fadeRafRef.current = window.requestAnimationFrame(tickFade);
      } else {
        setFlood(null);
        progressRef.current = 0;
        fadeRef.current = 1;
      }
    };
    fadeRafRef.current = window.requestAnimationFrame(tickFade);
  }, []);

  // Once the target route finishes mounting, fade out the flood shader smoothly
  useEffect(() => {
    if (!flood) return;
    const expectedPath = flood.targetHref.split("#")[0].split("?")[0];
    if (pathname === expectedPath && routedRef.current) {
      if (safetyTimerRef.current) window.clearTimeout(safetyTimerRef.current);
      const id = flood.id;
      const delay = window.setTimeout(() => startFadeOut(id), 70);
      return () => window.clearTimeout(delay);
    }
  }, [pathname, flood, startFadeOut]);

  useEffect(() => {
    return () => {
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
      if (fadeRafRef.current) window.cancelAnimationFrame(fadeRafRef.current);
      if (safetyTimerRef.current) window.clearTimeout(safetyTimerRef.current);
    };
  }, []);

  const transitionTo = useCallback(
    (
      href: string,
      targetWorld: WorldId,
      origin?: TransitionOrigin,
      options?: TransitionOptions
    ) => {
      if (reduceMotion) {
        router.push(href);
        return;
      }

      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
      if (fadeRafRef.current) window.cancelAnimationFrame(fadeRafRef.current);
      if (safetyTimerRef.current) window.clearTimeout(safetyTimerRef.current);

      const resolvedOrigin = resolveOrigin(origin);
      const startProgress = Math.max(0, Math.min(0.45, options?.initialProgress ?? 0));
      const id = ++seqRef.current;
      setHoveredWorld(null);
      progressRef.current = startProgress;
      fadeRef.current = 1;
      routedRef.current = false;

      const hasWebGL = getCachedWebGLSupport();
      setCssFallback(!hasWebGL);

      setFlood({
        id,
        targetWorld,
        targetHref: href,
        origin: resolvedOrigin,
      });

      const start = performance.now();
      const duration = startProgress > 0 ? 450 : 500;

      const tick = (now: number) => {
        if (seqRef.current !== id) return;
        const t = Math.min(1, (now - start) / duration);
        progressRef.current = startProgress + (1 - startProgress) * t;

        if (progressRef.current >= 0.9 && !routedRef.current) {
          routedRef.current = true;
          document.documentElement.dataset.world = targetWorld;
          router.push(href);
        }

        if (t < 1) {
          rafRef.current = window.requestAnimationFrame(tick);
        } else if (!routedRef.current) {
          routedRef.current = true;
          document.documentElement.dataset.world = targetWorld;
          router.push(href);
        }
      };

      rafRef.current = window.requestAnimationFrame(tick);

      safetyTimerRef.current = window.setTimeout(() => {
        if (seqRef.current !== id) return;
        startFadeOut(id);
      }, 1450);
    },
    [reduceMotion, router, startFadeOut]
  );

  const value = useMemo(
    () => ({
      world,
      hoveredWorld,
      setHoveredWorld,
      transitionTo,
      isTransitioning: flood !== null,
    }),
    [world, hoveredWorld, transitionTo, flood]
  );

  return (
    <WorldContext.Provider value={value}>
      <SmoothScroll />
      {children}

      {flood && !cssFallback && (
        <WorldFloodCanvas
          active
          targetWorld={flood.targetWorld}
          origin={flood.origin}
          progressRef={progressRef}
          fadeRef={fadeRef}
        />
      )}

      {flood && cssFallback && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[90] transition-opacity duration-300"
          style={{
            backgroundColor: WORLD_BG[flood.targetWorld],
            clipPath: `circle(150% at ${flood.origin.x}px ${flood.origin.y}px)`,
            animation: "mw-flood-css 0.48s cubic-bezier(0.22, 1, 0.36, 1) forwards",
          }}
        />
      )}
    </WorldContext.Provider>
  );
}
