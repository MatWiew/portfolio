import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

/**
 * Safely probes WebGL availability without leaving an active context allocated.
 */
export function detectWebGLSupport(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    const gl = (canvas.getContext("webgl2", {
      failIfMajorPerformanceCaveat: false,
    }) ??
      canvas.getContext("webgl", { failIfMajorPerformanceCaveat: false }) ??
      canvas.getContext("experimental-webgl")) as
      | WebGLRenderingContext
      | WebGL2RenderingContext
      | null;
    if (!gl) return false;
    const ext = gl.getExtension("WEBGL_lose_context");
    ext?.loseContext();
    return true;
  } catch {
    return false;
  }
}

export function isMobileViewport(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.innerWidth < 768 ||
    window.matchMedia("(pointer: coarse)").matches
  );
}

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function getCappedPixelRatio(maxDesktop = 2, maxMobile = 1.5): number {
  if (typeof window === "undefined") return 1;
  const cap = isMobileViewport() ? maxMobile : maxDesktop;
  return Math.min(window.devicePixelRatio || 1, cap);
}

/**
 * Builds a procedural studio reflection environment so metallic/carbon PBR
 * materials reflect crisp highlights on dark or pale stages.
 */
export function createStudioEnvironment(
  renderer: THREE.WebGLRenderer,
  intensity = 0.04
): { envMap: THREE.Texture; dispose: () => void } {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const room = new RoomEnvironment();
  const target = pmrem.fromScene(room, intensity);
  room.dispose();
  pmrem.dispose();
  return {
    envMap: target.texture,
    dispose: () => {
      target.dispose();
    },
  };
}

/**
 * Recursively disposes geometries, materials, and attached textures inside a scene subtree.
 */
export function disposeObject3D(root: THREE.Object3D): void {
  const disposedGeometries = new Set<THREE.BufferGeometry>();
  const disposedMaterials = new Set<THREE.Material>();
  const disposedTextures = new Set<THREE.Texture>();

  const disposeMaterial = (mat: THREE.Material) => {
    if (disposedMaterials.has(mat)) return;
    disposedMaterials.add(mat);

    const record = mat as unknown as Record<string, unknown>;
    for (const value of Object.values(record)) {
      if (value && typeof value === "object" && "isTexture" in value) {
        const tex = value as THREE.Texture;
        if (!disposedTextures.has(tex)) {
          disposedTextures.add(tex);
          tex.dispose();
        }
      }
      if (value && typeof value === "object" && "value" in value) {
        const uniformVal = (value as { value: unknown }).value;
        if (
          uniformVal &&
          typeof uniformVal === "object" &&
          "isTexture" in uniformVal
        ) {
          const tex = uniformVal as THREE.Texture;
          if (!disposedTextures.has(tex)) {
            disposedTextures.add(tex);
            tex.dispose();
          }
        }
      }
    }
    mat.dispose();
  };

  root.traverse((obj) => {
    if ("geometry" in obj && obj.geometry) {
      const geom = obj.geometry as THREE.BufferGeometry;
      if (!disposedGeometries.has(geom)) {
        disposedGeometries.add(geom);
        geom.dispose();
      }
    }
    if ("material" in obj && obj.material) {
      const mat = obj.material as THREE.Material | THREE.Material[];
      if (Array.isArray(mat)) {
        mat.forEach(disposeMaterial);
      } else {
        disposeMaterial(mat);
      }
    }
  });
}

/**
 * Generates a subtle radial contact-shadow CanvasTexture for floating/grounded 3D models.
 */
export function createContactShadowTexture(
  color = "rgba(0,0,0,0.42)"
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      size * 0.04,
      size / 2,
      size / 2,
      size * 0.48
    );
    grad.addColorStop(0, color);
    grad.addColorStop(0.55, color.replace(/[\d.]+\)$/, "0.16)"));
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a subtle brushed aerospace carbon-weave texture procedurally.
 */
export function createCarbonWeaveTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#1d2128";
    ctx.fillRect(0, 0, size, size);
    const step = 8;
    for (let y = 0; y < size; y += step) {
      for (let x = 0; x < size; x += step) {
        const even = ((x / step) + (y / step)) % 2 === 0;
        ctx.fillStyle = even ? "#272d36" : "#181b21";
        ctx.fillRect(x, y, step, step);
        ctx.fillStyle = even
          ? "rgba(255,255,255,0.06)"
          : "rgba(0,0,0,0.22)";
        ctx.fillRect(x, y + (even ? 1 : step - 2), step, 2);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 6);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Safely sets up damped drag-to-orbit on a WebGL canvas element with:
 * - Mouse pointer capture drag + hover tracking
 * - Directional 1-finger touch lock (horizontal/diagonal drags orbit 360° smoothly without browser steal;
 *   vertical swipes scroll the page natively)
 * - Optional quick-tap callback (`onTap`) for mobile tap-to-explode interactions
 */
export function attachOrbitDrag(
  element: HTMLElement,
  onDelta: (dx: number, dy: number) => void,
  onHover?: (nx: number, ny: number) => void,
  onLeave?: () => void,
  onTap?: () => void
): () => void {
  let activePointer: number | null = null;
  let lastX = 0;
  let lastY = 0;

  // Dedicated 1-finger touch state for reliable mobile orbit vs vertical scroll
  let touchActive = false;
  let touchMode: "pending" | "orbit" | "scroll" = "pending";
  let touchStartX = 0;
  let touchStartY = 0;
  let touchLastX = 0;
  let touchLastY = 0;
  let touchStartTime = 0;

  const onPointerDown = (e: PointerEvent) => {
    if (e.pointerType === "touch") return; // Handled by touch listeners below
    if (e.button !== 0 && e.pointerType === "mouse") return;
    if (activePointer !== null) return;
    activePointer = e.pointerId;
    lastX = e.clientX;
    lastY = e.clientY;
    try {
      element.setPointerCapture(activePointer);
    } catch {
      // Ignore synthetic pointer events
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    if (onHover) {
      const rect = element.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        onHover(nx, ny);
      }
    }
    if (e.pointerId !== activePointer) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    onDelta(dx, dy);
  };

  const onPointerUp = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    if (e.pointerId === activePointer) {
      activePointer = null;
      try {
        element.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
    }
  };

  const onPointerLeave = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    onLeave?.();
  };

  const onTouchStart = (e: TouchEvent) => {
    if (e.touches.length !== 1) {
      touchActive = false;
      return;
    }
    const t = e.touches[0];
    touchActive = true;
    touchMode = "pending";
    touchStartX = t.clientX;
    touchStartY = t.clientY;
    touchLastX = t.clientX;
    touchLastY = t.clientY;
    touchStartTime = Date.now();
  };

  const onTouchMove = (e: TouchEvent) => {
    if (!touchActive || e.touches.length !== 1) return;
    const t = e.touches[0];

    if (touchMode === "pending") {
      const totalDx = t.clientX - touchStartX;
      const totalDy = t.clientY - touchStartY;
      const dist = Math.hypot(totalDx, totalDy);
      if (dist > 7) {
        // Horizontal or diagonal gesture locks to 3D orbit; pure vertical swipe scrolls page
        touchMode = Math.abs(totalDx) >= Math.abs(totalDy) * 0.72 ? "orbit" : "scroll";
      } else {
        return;
      }
    }

    if (touchMode === "orbit") {
      if (e.cancelable) e.preventDefault();
      const dx = t.clientX - touchLastX;
      const dy = t.clientY - touchLastY;
      touchLastX = t.clientX;
      touchLastY = t.clientY;
      onDelta(dx * 1.3, dy * 1.2);
      onHover?.(0, 0);
    }
  };

  const onTouchEnd = () => {
    if (touchActive && touchMode === "pending" && Date.now() - touchStartTime < 320) {
      onTap?.();
    }
    touchActive = false;
    touchMode = "pending";
  };

  element.style.touchAction = "pan-y pinch-zoom";
  element.addEventListener("pointerdown", onPointerDown);
  element.addEventListener("pointermove", onPointerMove);
  element.addEventListener("pointerup", onPointerUp);
  element.addEventListener("pointercancel", onPointerUp);
  element.addEventListener("lostpointercapture", onPointerUp);
  element.addEventListener("pointerleave", onPointerLeave);
  element.addEventListener("touchstart", onTouchStart, { passive: true });
  element.addEventListener("touchmove", onTouchMove, { passive: false });
  element.addEventListener("touchend", onTouchEnd, { passive: true });
  element.addEventListener("touchcancel", onTouchEnd, { passive: true });

  return () => {
    element.removeEventListener("pointerdown", onPointerDown);
    element.removeEventListener("pointermove", onPointerMove);
    element.removeEventListener("pointerup", onPointerUp);
    element.removeEventListener("pointercancel", onPointerUp);
    element.removeEventListener("lostpointercapture", onPointerUp);
    element.removeEventListener("pointerleave", onPointerLeave);
    element.removeEventListener("touchstart", onTouchStart);
    element.removeEventListener("touchmove", onTouchMove);
    element.removeEventListener("touchend", onTouchEnd);
    element.removeEventListener("touchcancel", onTouchEnd);
  };
}

/**
 * Observes an element's vertical scroll progress relative to the viewport center.
 * Returns -1 below the viewport, 0 centered, and +1 scrolled upward past the top.
 */
export function observeScrollProgress(
  element: HTMLElement,
  onUpdate: (progress: number) => void
): () => void {
  if (typeof window === "undefined") return () => {};

  let rafId = 0;
  const compute = () => {
    rafId = 0;
    const rect = element.getBoundingClientRect();
    const vh = window.innerHeight || 1;
    const elCenter = rect.top + rect.height * 0.5;
    const raw = (vh * 0.5 - elCenter) / (vh * 0.72 + rect.height * 0.25);
    const clamped = Math.max(-1, Math.min(1, raw));
    onUpdate(clamped);
  };

  const schedule = () => {
    if (rafId !== 0) return;
    rafId = window.requestAnimationFrame(compute);
  };

  compute();
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule, { passive: true });

  return () => {
    if (rafId !== 0) window.cancelAnimationFrame(rafId);
    window.removeEventListener("scroll", schedule);
    window.removeEventListener("resize", schedule);
  };
}

/**
 * Exact closed-form critically damped spring step (ζ = 1.0).
 * Zero overshoot, zero oscillation, smooth continuous velocity even if target flips mid-motion.
 */
export function stepCriticallyDamped(
  current: number,
  velocity: number,
  target: number,
  omega: number,
  dt: number
): { value: number; velocity: number } {
  const safeDt = Math.min(Math.max(dt, 0), 0.05);
  const exp = Math.exp(-omega * safeDt);
  const delta = current - target;
  const temp = (velocity + omega * delta) * safeDt;
  return {
    value: target + (delta + temp) * exp,
    velocity: (velocity - omega * temp) * exp,
  };
}
