"use client";

import { useEffect, useState, type RefObject } from "react";
import { detectWebGLSupport } from "@/lib/webgl";

type Runtime = typeof import("@/lib/sceneRuntime");

export function useSceneRuntime(host: RefObject<HTMLDivElement | null>) {
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [runtime, setRuntime] = useState<Runtime | null>(null);

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let disposed = false;
    let visible = false;
    async function update() {
      if (reduced.matches) {
        setReady(false);
        setRuntime(null);
        return;
      }
      if (!visible || !detectWebGLSupport()) return;
      try {
        const scene = await import("@/lib/sceneRuntime");
        if (!disposed && !reduced.matches) setRuntime(scene);
      } catch {
        // Keep the server-rendered illustration if the optional chunk fails.
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      visible = true;
      observer.disconnect();
      void update();
    }, { rootMargin: "300px" });
    // Context loss does not bubble. Capture it on the stable canvas parent.
    const onLoss = () => setFailed(true);
    element.addEventListener("webglcontextlost", onLoss, true);
    observer.observe(element);
    reduced.addEventListener("change", update);
    return () => {
      disposed = true;
      element.removeEventListener("webglcontextlost", onLoss, true);
      observer.disconnect();
      reduced.removeEventListener("change", update);
    };
  }, [host]);

  return { runtime: failed ? null : runtime, ready, setReady, setFailed };
}
