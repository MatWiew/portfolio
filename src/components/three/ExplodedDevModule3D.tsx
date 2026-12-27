"use client";

import { useEffect, useRef } from "react";
import type * as THREE from "three";
import type { Locale } from "@/content/types";
import { useSceneRuntime } from "./useSceneRuntime";
import { ProcessorDiagram } from "./ProcessorDiagram";

interface CalloutSpec {
  top: string;
  label: { pl: string; en: string };
}

const LEFT_CALLOUTS: CalloutSpec[] = [
  {
    top: "20%",
    label: {
      pl: "Odpromiennik IHS (DLC Gunmetal)",
      en: "Stealth DLC gunmetal IHS",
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
  const { runtime, ready, setReady, setFailed } = useSceneRuntime(hostRef);
  const fallbackMode = !runtime;

  useEffect(() => {
    const host = hostRef.current;
    if (!host || !runtime) return;
    const {
      THREE,
      attachOrbitDrag,
      createStudioEnvironment,
      getCappedPixelRatio,
      stepCriticallyDamped,
      buildHyperCpuAssembly,
    } = runtime;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      const id = window.setTimeout(() => setFailed(true), 0);
      return () => window.clearTimeout(id);
    }

    const computeCameraZ = (w: number, h: number) => {
      const aspect = w / Math.max(h, 1);
      return aspect < 1.05 ? 7.6 * Math.min(1.42, 1.02 / Math.max(aspect, 0.65)) : 7.6;
    };

    const width = Math.max(host.clientWidth, 1);
    const height = Math.max(host.clientHeight, 1);
    renderer.setPixelRatio(getCappedPixelRatio(2, 1.5));
    renderer.setSize(width, height, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.28;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.cursor = "grab";
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const env = createStudioEnvironment(renderer, 0.06);
    scene.environment = env.envMap;

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 45);
    camera.position.set(0, 0.18, computeCameraZ(width, height));
    camera.lookAt(0, -0.02, 0);

    // High-contrast studio lighting tuned for dark Stealth DLC gunmetal + gold pins + iridescent silicon
    scene.add(new THREE.AmbientLight(0xdce6ff, 0.55));
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.65);
    keyLight.position.set(5, 7, 5);
    scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight(0x88b0ff, 1.55);
    fillLight.position.set(-5, 3, 4);
    scene.add(fillLight);
    const warmRim = new THREE.DirectionalLight(0xffd07a, 1.15);
    warmRim.position.set(4, -2, -5);
    scene.add(warmRim);
    const cobaltUnder = new THREE.DirectionalLight(0x0044ff, 1.35);
    cobaltUnder.position.set(-3, -4, 1);
    scene.add(cobaltUnder);

    const cpu = buildHyperCpuAssembly();
    cpu.root.scale.setScalar(1.0);
    scene.add(cpu.root);

    let yaw = -0.62;
    let pitch = 0.22;
    let targetYaw = -0.62;
    let targetPitch = 0.22;
    let yawVel = 0;
    let pitchVel = 0;

    // Immediate scroll-driven explosion (starts right away at scrollY = 8px, reaches 1.0 at scrollY = 195px!)
    let windowScrollExplode = THREE.MathUtils.smoothstep(window.scrollY, 8, 195);
    const onScroll = () => {
      windowScrollExplode = THREE.MathUtils.smoothstep(window.scrollY, 8, 195);
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    // Zero-bounce critically damped state starting at 0.0 (solid sealed CPU)
    let explode = 0.0;
    let explodeVel = 0.0;

    // Schmitt-trigger proximity hover + mobile tap-to-explode toggle
    let hoverActive = false;
    let touchExploded = false;
    let isDragging = false;
    let leaveTimer: number | null = null;

    const clearLeaveTimer = () => {
      if (leaveTimer !== null) {
        window.clearTimeout(leaveTimer);
        leaveTimer = null;
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      clearLeaveTimer();
      isDragging = true;
      hoverActive = true;
    };
    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      isDragging = false;
    };
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);

    const cleanupDrag = attachOrbitDrag(
      renderer.domElement,
      (dx, dy) => {
        const dYaw = dx * 0.008;
        const dPitch = dy * 0.006;
        targetYaw += dYaw;
        targetPitch = THREE.MathUtils.clamp(targetPitch + dPitch, 0.06, 1.05);
        yawVel = dYaw * 16;
        pitchVel = dPitch * 12;
      },
      (nx, ny) => {
        clearLeaveTimer();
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
      },
      () => {
        // Quick tap on mobile toggles compact <-> exploded state
        touchExploded = !touchExploded;
      }
    );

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
      camera.position.z = computeCameraZ(w, h);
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

      // Apply subtle drag release inertia for smooth phone flicks
      if (!isDragging && (Math.abs(yawVel) > 0.001 || Math.abs(pitchVel) > 0.001)) {
        targetYaw += yawVel * dt;
        targetPitch = THREE.MathUtils.clamp(targetPitch + pitchVel * dt, 0.06, 1.05);
        const decay = Math.exp(-5.5 * dt);
        yawVel *= decay;
        pitchVel *= decay;
      }

      // Monotonic target: closed (0.0) at rest, explodes immediately on scroll (8..195px), hover, or mobile tap
      const targetExplode = Math.max(
        hoverActive || touchExploded ? 1.0 : 0.0,
        windowScrollExplode
      );

      const stepped = stepCriticallyDamped(explode, explodeVel, targetExplode, 5.2, dt);
      explode = THREE.MathUtils.clamp(stepped.value, 0.0, 1.0);
      explodeVel = explode === 0.0 || explode === 1.0 ? 0.0 : stepped.velocity;

      cpu.setExplosion(explode, elapsed);

      // Smoothly reveal flanking callouts directly via DOM refs as CPU explodes
      const calloutOpacity = THREE.MathUtils.smoothstep(explode, 0.42, 0.86);
      const slidePx = (1 - calloutOpacity) * 14;
      if (leftCalloutsRef.current) {
        leftCalloutsRef.current.style.opacity = calloutOpacity.toFixed(3);
        leftCalloutsRef.current.style.transform = `translate3d(${(-slidePx).toFixed(1)}px, 0, 0)`;
      }
      if (rightCalloutsRef.current) {
        rightCalloutsRef.current.style.opacity = calloutOpacity.toFixed(3);
        rightCalloutsRef.current.style.transform = `translate3d(${slidePx.toFixed(1)}px, 0, 0)`;
      }

      yaw = THREE.MathUtils.lerp(yaw, targetYaw + windowScrollExplode * 0.24, 1 - Math.exp(-7 * dt));
      pitch = THREE.MathUtils.lerp(pitch, targetPitch + windowScrollExplode * 0.04, 1 - Math.exp(-7 * dt));
      cpu.root.rotation.y = yaw + Math.sin(elapsed * 0.34) * 0.032;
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
      window.removeEventListener("scroll", onScroll);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      renderer.setAnimationLoop(null);
      observer.disconnect();
      resizeObserver.disconnect();
      cleanupDrag();
      timer.dispose();
      cpu.dispose();
      env.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, [runtime, setFailed, setReady]);

  return (
    <section
      aria-label={locale === "pl" ? "Architektura procesora" : "Processor architecture"}
      className="relative mx-auto w-full py-2 sm:py-4"
    >
      {/* Subtle cobalt radially masked technical grid on dark #0a0c12 obsidian background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(64,118,255,0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(64,118,255,0.14) 1px, transparent 1px)",
          backgroundSize: "44px 44px",
          maskImage: "radial-gradient(ellipse 68% 72% at 50% 50%, black 32%, transparent 92%)",
          WebkitMaskImage: "radial-gradient(ellipse 68% 72% at 50% 50%, black 32%, transparent 92%)",
        }}
      />

      <div className="relative h-[400px] w-full sm:h-[520px] lg:h-[590px]">
        <div ref={hostRef} className="h-full w-full" />

        {(!ready || fallbackMode) && (
          <ProcessorDiagram
            label={locale === "pl" ? "Warstwy procesora MW-X9" : "MW-X9 processor layers"}
            labels={LEFT_CALLOUTS.flatMap((item, index) => [item.label[locale], RIGHT_CALLOUTS[index].label[locale]])}
          />
        )}

        {/* Mobile micro-hint for touch interactions */}
        {ready && !fallbackMode && (
          <p className="pointer-events-none absolute bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap border border-[#dce3f2]/20 bg-[#111520]/85 px-2.5 py-1 font-mono text-[10px] uppercase text-[#949eb3] lg:hidden">
            {locale === "pl" ? "Dotknij aby rozłożyć · Przesuń aby obrócić" : "Tap to explode · Drag to rotate"}
          </p>
        )}

        {/* Left flanking callouts (fade in smoothly only while exploded) */}
        <div
          ref={leftCalloutsRef}
          aria-hidden={!ready || fallbackMode}
          className={`pointer-events-none absolute inset-y-0 left-0 hidden w-[24%] opacity-0 will-change-transform ${fallbackMode ? "" : "lg:block"}`}
        >
          {LEFT_CALLOUTS.map((item) => (
            <div
              key={item.label.en}
              className="absolute right-0 flex w-full items-center justify-end gap-3"
              style={{ top: item.top, transform: "translateY(-50%)" }}
            >
              <span className="max-w-[175px] text-right font-mono text-[10px] font-semibold leading-snug tracking-[0.08em] uppercase text-[#dce3f2]">
                {item.label[locale]}
              </span>
              <span className="flex items-center" aria-hidden="true">
                <span className="block h-px w-14 bg-[#4f7cff]/55 xl:w-20" />
                <span className="block h-1.5 w-1.5 rounded-full bg-[#3b82f6] shadow-[0_0_8px_#0044ff]" />
              </span>
            </div>
          ))}
        </div>

        {/* Right flanking callouts (fade in smoothly only while exploded) */}
        <div
          ref={rightCalloutsRef}
          aria-hidden={!ready || fallbackMode}
          className={`pointer-events-none absolute inset-y-0 right-0 hidden w-[24%] opacity-0 will-change-transform ${fallbackMode ? "" : "lg:block"}`}
        >
          {RIGHT_CALLOUTS.map((item) => (
            <div
              key={item.label.en}
              className="absolute left-0 flex w-full items-center justify-start gap-3"
              style={{ top: item.top, transform: "translateY(-50%)" }}
            >
              <span className="flex items-center" aria-hidden="true">
                <span className="block h-1.5 w-1.5 rounded-full bg-[#3b82f6] shadow-[0_0_8px_#0044ff]" />
                <span className="block h-px w-14 bg-[#4f7cff]/55 xl:w-20" />
              </span>
              <span className="max-w-[175px] text-left font-mono text-[10px] font-semibold leading-snug tracking-[0.08em] uppercase text-[#dce3f2]">
                {item.label[locale]}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
