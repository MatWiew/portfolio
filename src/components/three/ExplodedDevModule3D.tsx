"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import type { Locale } from "@/content/types";
import { buildHyperCpuAssembly } from "@/lib/cpu3d";
import {
  attachOrbitDrag,
  createStudioEnvironment,
  detectWebGLSupport,
  getCappedPixelRatio,
  observeScrollProgress,
  prefersReducedMotion,
  stepCriticallyDamped,
} from "@/lib/threeUtils";

interface CalloutSpec {
  top: string;
  label: { pl: string; en: string };
}

const LEFT_CALLOUTS: CalloutSpec[] = [
  {
    top: "20%",
    label: {
      pl: "Niklowany odpromiennik IHS (miedź CNC)",
      en: "Nickel-plated copper IHS",
    },
  },
  {
    top: "40%",
    label: {
      pl: "Lutowany interfejs TIM (ind-złoto)",
      en: "Indium-gold solder TIM",
    },
  },
  {
    top: "64%",
    label: {
      pl: "12-warstwowy substrat & pierścień MLCC",
      en: "12-layer substrate & MLCC ring",
    },
  },
];

const RIGHT_CALLOUTS: CalloutSpec[] = [
  {
    top: "30%",
    label: {
      pl: "4× chiplet CCD + rdzeń I/O (5nm)",
      en: "4× compute CCD + I/O die (5nm)",
    },
  },
  {
    top: "52%",
    label: {
      pl: "Krzemowy interposer 2.5D & wypustki C4",
      en: "2.5D silicon interposer & C4 bumps",
    },
  },
  {
    top: "76%",
    label: {
      pl: "Złota matryca LGA & gniazdo CNC",
      en: "Gold LGA pad array & CNC socket",
    },
  },
];

export function ExplodedDevModule3D({ locale }: { locale: Locale }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const leftCalloutsRef = useRef<HTMLDivElement>(null);
  const rightCalloutsRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [fallbackMode, setFallbackMode] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    if (prefersReducedMotion() || !detectWebGLSupport()) {
      const id = window.setTimeout(() => setFallbackMode(true), 0);
      return () => window.clearTimeout(id);
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      const id = window.setTimeout(() => setFallbackMode(true), 0);
      return () => window.clearTimeout(id);
    }

    const width = Math.max(host.clientWidth, 1);
    const height = Math.max(host.clientHeight, 1);
    renderer.setPixelRatio(getCappedPixelRatio(2, 1.5));
    renderer.setSize(width, height, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.cursor = "grab";
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const env = createStudioEnvironment(renderer, 0.05);
    scene.environment = env.envMap;

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 45);
    camera.position.set(0, 0.25, 6.85);
    camera.lookAt(0, -0.02, 0);

    // High-contrast studio lighting for brushed nickel IHS, iridescent silicon dies, gold LGA pads & anodized socket
    scene.add(new THREE.AmbientLight(0xffffff, 0.55));
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.35);
    keyLight.position.set(5, 7, 5);
    scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight(0xdce8ff, 1.15);
    fillLight.position.set(-5, 3, 4);
    scene.add(fillLight);
    const warmRim = new THREE.DirectionalLight(0xffd07a, 0.9);
    warmRim.position.set(4, -2, -5);
    scene.add(warmRim);
    const cobaltUnder = new THREE.DirectionalLight(0x0033ff, 0.72);
    cobaltUnder.position.set(-3, -4, 1);
    scene.add(cobaltUnder);

    const cpu = buildHyperCpuAssembly();
    cpu.root.scale.setScalar(1.0);
    scene.add(cpu.root);

    let yaw = -0.62;
    let pitch = 0.42;
    let targetYaw = -0.62;
    let targetPitch = 0.42;
    let scrollProgress = 0;

    // Zero-bounce critically damped state starting at 0.0 (100% solid, sealed, compact CPU)
    let explode = 0.0;
    let explodeVel = 0.0;

    // Schmitt-trigger proximity hover (eliminates edge chatter & mid-model collapse)
    let hoverActive = false;
    let isDragging = false;
    let leaveTimer: number | null = null;

    const clearLeaveTimer = () => {
      if (leaveTimer !== null) {
        window.clearTimeout(leaveTimer);
        leaveTimer = null;
      }
    };

    const onPointerDown = () => {
      clearLeaveTimer();
      isDragging = true;
      hoverActive = true;
    };
    const onPointerUp = () => {
      isDragging = false;
    };
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);

    const cleanupDrag = attachOrbitDrag(
      renderer.domElement,
      (dx, dy) => {
        targetYaw += dx * 0.008;
        targetPitch = THREE.MathUtils.clamp(targetPitch + dy * 0.006, 0.06, 1.05);
      },
      (nx, ny) => {
        clearLeaveTimer();
        // Elliptical distance centered on the processor
        const dist = Math.hypot(nx * 1.15, ny);
        if (isDragging || dist < 0.56) {
          hoverActive = true;
        } else if (dist > 0.78) {
          hoverActive = false;
        }
      },
      () => {
        if (isDragging) return;
        clearLeaveTimer();
        leaveTimer = window.setTimeout(() => {
          hoverActive = false;
          leaveTimer = null;
        }, 140);
      }
    );

    const cleanupScroll = observeScrollProgress(host, (p) => {
      scrollProgress = p;
    });

    let inView = true;
    const observer = new IntersectionObserver(
      (entries) => {
        inView = entries.some((e) => e.isIntersecting);
      },
      { threshold: 0.05 }
    );
    observer.observe(host);

    const resizeObserver = new ResizeObserver(() => {
      const w = Math.max(host.clientWidth, 1);
      const h = Math.max(host.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(getCappedPixelRatio(2, 1.5));
      renderer.setSize(w, h, false);
    });
    resizeObserver.observe(host);

    const timer = new THREE.Timer();
    timer.connect(document);

    let elapsed = 0;
    let drawnOnce = false;

    renderer.setAnimationLoop(() => {
      if (!inView) return;
      timer.update();
      const dt = Math.min(timer.getDelta(), 0.05);
      elapsed += dt;

      // Monotonic target: closed (0.0) at rest, fully exploded (1.0) on hover or scroll
      const scrollExplode = THREE.MathUtils.smoothstep(scrollProgress, 0.06, 0.62);
      const targetExplode = Math.max(hoverActive ? 1.0 : 0.0, scrollExplode);

      const stepped = stepCriticallyDamped(explode, explodeVel, targetExplode, 5.0, dt);
      explode = THREE.MathUtils.clamp(stepped.value, 0.0, 1.0);
      explodeVel = explode === 0.0 || explode === 1.0 ? 0.0 : stepped.velocity;

      cpu.setExplosion(explode, elapsed);

      // Smoothly reveal flanking callouts directly via DOM refs as CPU explodes
      const calloutOpacity = THREE.MathUtils.smoothstep(explode, 0.45, 0.88);
      const slidePx = (1 - calloutOpacity) * 14;
      if (leftCalloutsRef.current) {
        leftCalloutsRef.current.style.opacity = calloutOpacity.toFixed(3);
        leftCalloutsRef.current.style.transform = `translate3d(${(-slidePx).toFixed(1)}px, 0, 0)`;
      }
      if (rightCalloutsRef.current) {
        rightCalloutsRef.current.style.opacity = calloutOpacity.toFixed(3);
        rightCalloutsRef.current.style.transform = `translate3d(${slidePx.toFixed(1)}px, 0, 0)`;
      }

      yaw = THREE.MathUtils.lerp(yaw, targetYaw + scrollProgress * 0.24, 1 - Math.exp(-6.5 * dt));
      pitch = THREE.MathUtils.lerp(pitch, targetPitch + scrollProgress * 0.06, 1 - Math.exp(-6.5 * dt));
      cpu.root.rotation.y = yaw + Math.sin(elapsed * 0.34) * 0.035;
      cpu.root.rotation.x = pitch;
      cpu.root.rotation.z = 0.03;

      renderer.render(scene, camera);
      if (!drawnOnce) {
        drawnOnce = true;
        setReady(true);
      }
    });

    return () => {
      clearLeaveTimer();
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      renderer.setAnimationLoop(null);
      observer.disconnect();
      resizeObserver.disconnect();
      cleanupDrag();
      cleanupScroll();
      timer.dispose();
      cpu.dispose();
      env.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <section
      aria-label={locale === "pl" ? "Model 3D architektury procesora" : "3D exploded processor architecture"}
      className="relative mx-auto w-full py-2 sm:py-4"
    >
      {/* Subtle radially masked technical grid directly on #e6e2d6 surface */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(14,14,14,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(14,14,14,0.08) 1px, transparent 1px)",
          backgroundSize: "44px 44px",
          maskImage: "radial-gradient(ellipse 68% 72% at 50% 50%, black 35%, transparent 92%)",
          WebkitMaskImage: "radial-gradient(ellipse 68% 72% at 50% 50%, black 35%, transparent 92%)",
        }}
      />

      <div className="relative h-[420px] w-full sm:h-[520px] lg:h-[590px]">
        <div ref={hostRef} className="h-full w-full" />

        {(!ready || fallbackMode) && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center font-mono text-xs uppercase text-[#4b4942]">
            MW-X9 · 64-Core Chiplet Processor
          </div>
        )}

        {/* Left flanking callouts (fade in smoothly only while exploded) */}
        <div
          ref={leftCalloutsRef}
          className="pointer-events-none absolute inset-y-0 left-0 hidden w-[24%] opacity-0 will-change-transform lg:block"
        >
          {LEFT_CALLOUTS.map((item) => (
            <div
              key={item.label.en}
              className="absolute right-0 flex w-full items-center justify-end gap-3"
              style={{ top: item.top, transform: "translateY(-50%)" }}
            >
              <span className="max-w-[175px] text-right font-mono text-[10px] font-semibold leading-snug tracking-[0.08em] uppercase text-[#20201d]">
                {item.label[locale]}
              </span>
              <span className="flex items-center" aria-hidden="true">
                <span className="block h-px w-14 bg-[#0e0e0e]/35 xl:w-20" />
                <span className="block h-1.5 w-1.5 rounded-full bg-[#0033ff]" />
              </span>
            </div>
          ))}
        </div>

        {/* Right flanking callouts (fade in smoothly only while exploded) */}
        <div
          ref={rightCalloutsRef}
          className="pointer-events-none absolute inset-y-0 right-0 hidden w-[24%] opacity-0 will-change-transform lg:block"
        >
          {RIGHT_CALLOUTS.map((item) => (
            <div
              key={item.label.en}
              className="absolute left-0 flex w-full items-center justify-start gap-3"
              style={{ top: item.top, transform: "translateY(-50%)" }}
            >
              <span className="flex items-center" aria-hidden="true">
                <span className="block h-1.5 w-1.5 rounded-full bg-[#0033ff]" />
                <span className="block h-px w-14 bg-[#0e0e0e]/35 xl:w-20" />
              </span>
              <span className="max-w-[175px] text-left font-mono text-[10px] font-semibold leading-snug tracking-[0.08em] uppercase text-[#20201d]">
                {item.label[locale]}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
