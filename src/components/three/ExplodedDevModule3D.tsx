"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import type { Locale } from "@/content/types";
import { buildHyperDevkitAssembly } from "@/lib/devkit3d";
import {
  attachOrbitDrag,
  createStudioEnvironment,
  detectWebGLSupport,
  getCappedPixelRatio,
  observeScrollProgress,
  prefersReducedMotion,
} from "@/lib/threeUtils";

interface CalloutSpec {
  top: string;
  label: { pl: string; en: string };
}

const LEFT_CALLOUTS: CalloutSpec[] = [
  {
    top: "20%",
    label: {
      pl: '3" wyświetlacz OLED & taśma Kapton FPC',
      en: '3" OLED display & Kapton FPC ribbon',
    },
  },
  {
    top: "49%",
    label: {
      pl: "Enkoder taktylny & obudowa CNC",
      en: "Tactile encoder & CNC enclosure",
    },
  },
  {
    top: "77%",
    label: {
      pl: "Ogniwo zasilania Li-Po",
      en: "High-capacity Li-Po battery cell",
    },
  },
];

const RIGHT_CALLOUTS: CalloutSpec[] = [
  {
    top: "25%",
    label: {
      pl: "3× złącza SMA RF & radiator BGA",
      en: "Triple SMA RF & BGA heatsink",
    },
  },
  {
    top: "54%",
    label: {
      pl: "20-pin GPIO & port USB-C",
      en: "20-pin GPIO & USB-C I/O",
    },
  },
  {
    top: "74%",
    label: {
      pl: "Slot M.2 & matryca elementów SMD",
      en: "High-speed M.2 & SMD array",
    },
  },
];

export function ExplodedDevModule3D({ locale }: { locale: Locale }) {
  const hostRef = useRef<HTMLDivElement>(null);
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
    camera.position.set(0, 0.25, 7.15);
    camera.lookAt(0, -0.02, 0);

    // High-contrast studio lighting for satin CNC shells, brass SMA nuts, silver RF shields & matte PCBs
    scene.add(new THREE.AmbientLight(0xffffff, 0.55));
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.25);
    keyLight.position.set(5, 7, 5);
    scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight(0xdce8ff, 1.15);
    fillLight.position.set(-5, 3, 4);
    scene.add(fillLight);
    const rimLight = new THREE.DirectionalLight(0xffcf88, 0.85);
    rimLight.position.set(4, -2, -5);
    scene.add(rimLight);
    const cobaltUnder = new THREE.DirectionalLight(0x0033ff, 0.75);
    cobaltUnder.position.set(-3, -4, 1);
    scene.add(cobaltUnder);

    const devkit = buildHyperDevkitAssembly();
    devkit.root.scale.setScalar(1.0);
    scene.add(devkit.root);

    let yaw = -0.62;
    let pitch = 0.28;
    let targetYaw = -0.62;
    let targetPitch = 0.28;
    let isHovered = false;
    let scrollProgress = 0;

    let explode = 0.8;
    let explodeVel = 0;

    const cleanupDrag = attachOrbitDrag(
      renderer.domElement,
      (dx, dy) => {
        targetYaw += dx * 0.008;
        targetPitch = THREE.MathUtils.clamp(targetPitch + dy * 0.006, -0.25, 0.85);
      },
      () => {
        isHovered = true;
      },
      () => {
        isHovered = false;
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

      // Damped spring explosion reacting smoothly to hover & scroll
      const targetExplode = isHovered
        ? 0.98
        : THREE.MathUtils.clamp(0.76 + (scrollProgress + 0.2) * 0.24, 0.6, 1.0);
      const force = (targetExplode - explode) * 95 - explodeVel * 15;
      explodeVel += force * dt;
      explode = THREE.MathUtils.clamp(explode + explodeVel * dt, 0.55, 1.04);

      devkit.setExplosion(explode, elapsed);

      yaw = THREE.MathUtils.lerp(yaw, targetYaw + scrollProgress * 0.26, 1 - Math.exp(-6.5 * dt));
      pitch = THREE.MathUtils.lerp(pitch, targetPitch + scrollProgress * 0.08, 1 - Math.exp(-6.5 * dt));
      devkit.root.rotation.y = yaw + Math.sin(elapsed * 0.36) * 0.045;
      devkit.root.rotation.x = pitch;
      devkit.root.rotation.z = 0.04;

      renderer.render(scene, camera);
      if (!drawnOnce) {
        drawnOnce = true;
        setReady(true);
      }
    });

    return () => {
      renderer.setAnimationLoop(null);
      observer.disconnect();
      resizeObserver.disconnect();
      cleanupDrag();
      cleanupScroll();
      timer.dispose();
      devkit.dispose();
      env.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <section
      aria-label={locale === "pl" ? "Model 3D architektury sprzętu" : "3D exploded hardware architecture"}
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
            MW-DEVKIT · 7-Layer CAD Assembly
          </div>
        )}

        {/* Left flanking neoconda.com-style callouts (desktop) */}
        <div className="pointer-events-none absolute inset-y-0 left-0 hidden w-[23%] lg:block">
          {LEFT_CALLOUTS.map((item) => (
            <div
              key={item.label.en}
              className="absolute right-0 flex w-full items-center justify-end gap-3"
              style={{ top: item.top, transform: "translateY(-50%)" }}
            >
              <span className="max-w-[165px] text-right font-mono text-[10px] font-semibold leading-snug tracking-[0.08em] uppercase text-[#20201d]">
                {item.label[locale]}
              </span>
              <span className="flex items-center" aria-hidden="true">
                <span className="block h-px w-14 bg-[#0e0e0e]/35 xl:w-20" />
                <span className="block h-1.5 w-1.5 rounded-full bg-[#0033ff]" />
              </span>
            </div>
          ))}
        </div>

        {/* Right flanking neoconda.com-style callouts (desktop) */}
        <div className="pointer-events-none absolute inset-y-0 right-0 hidden w-[23%] lg:block">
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
              <span className="max-w-[165px] text-left font-mono text-[10px] font-semibold leading-snug tracking-[0.08em] uppercase text-[#20201d]">
                {item.label[locale]}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
