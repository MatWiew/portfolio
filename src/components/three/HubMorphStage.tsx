"use client";

import { useEffect, useRef, useState } from "react";
import type * as THREE from "three";
import type { Locale } from "@/content/types";
import { getDictionary } from "@/i18n";
import { generateNaca4, nacaToSvgPath } from "@/lib/naca";

import { useSceneRuntime } from "./useSceneRuntime";
import { useWorld } from "../WorldProvider";

export type StageMode = "mech" | "it" | "tutor";

const fallbackAirfoil = generateNaca4({ inverted: true, aoaDeg: 8, samples: 48 });
const fallbackPath = nacaToSvgPath(fallbackAirfoil.outline, 420, 180, 32, true);

/**
 * Pure frameless alpha WebGL 3D stage for the Home Spatial Showcase.
 * Lives cleanly inside the continuous right-hand sticky zone (or inline beneath mobile hero text)
 * so zero typography is ever obstructed on any viewport.
 */
export function HubMorphStage({
  locale,
  scrollMode = "mech",
}: {
  locale: Locale;
  scrollMode?: StageMode;
}) {
  const dict = getDictionary(locale);
  const { hoveredWorld } = useWorld();
  const hostRef = useRef<HTMLDivElement>(null);

  const [manualMode, setManualMode] = useState<StageMode | null>(null);
  const [wireframe, setWireframe] = useState(false);
  const [paused, setPaused] = useState(false);
  const { runtime, ready, setReady, setFailed } = useSceneRuntime(hostRef);
  const fallbackMode = !runtime;

  // Clear manual pill override when user scrolls onto a different world card
  const lastScrollModeRef = useRef<StageMode>(scrollMode);
  useEffect(() => {
    if (lastScrollModeRef.current !== scrollMode) {
      lastScrollModeRef.current = scrollMode;
      const id = window.setTimeout(() => setManualMode(null), 0);
      return () => window.clearTimeout(id);
    }
  }, [scrollMode]);

  const activeMode: StageMode =
    hoveredWorld && hoveredWorld !== "hub"
      ? hoveredWorld
      : manualMode ?? scrollMode;

  const activeModeRef = useRef<StageMode>(activeMode);
  const hoveredWorldRef = useRef(hoveredWorld);
  const wireframeRef = useRef(wireframe);
  const pausedRef = useRef(paused);

  useEffect(() => {
    activeModeRef.current = activeMode;
  }, [activeMode]);

  useEffect(() => {
    hoveredWorldRef.current = hoveredWorld;
  }, [hoveredWorld]);

  useEffect(() => {
    wireframeRef.current = wireframe;
  }, [wireframe]);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host || !runtime) return;
    const {
      THREE,
      attachOrbitDrag,
      createCarbonWeaveTexture,
      createStudioEnvironment,
      disposeObject3D,
      getCappedPixelRatio,
      isMobileViewport,
      observeScrollProgress,
      stepCriticallyDamped,
      buildHyperCpuAssembly,
      buildNacaWingGeometry,
      createPressureShaderMaterial,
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
      return aspect < 1.05 ? 5.25 * Math.min(1.45, 1.05 / Math.max(aspect, 0.65)) : 5.25;
    };

    const width = Math.max(host.clientWidth, 1);
    const height = Math.max(host.clientHeight, 1);
    renderer.setPixelRatio(getCappedPixelRatio(2, 1.5));
    renderer.setSize(width, height, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.24;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.cursor = "grab";
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const env = createStudioEnvironment(renderer, 0.06);
    scene.environment = env.envMap;

    const camera = new THREE.PerspectiveCamera(35, width / height, 0.1, 60);
    camera.position.set(0, 0.12, computeCameraZ(width, height));
    camera.lookAt(0, 0, 0);

    scene.add(new THREE.AmbientLight(0xdce6ff, 0.58));
    const key = new THREE.DirectionalLight(0xffffff, 2.35);
    key.position.set(4, 5, 5);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xff4d00, 1.45);
    rim.position.set(-4, -2, -2);
    scene.add(rim);
    const cool = new THREE.DirectionalLight(0x4f7cff, 1.15);
    cool.position.set(3, -1, -4);
    scene.add(cool);

    const root = new THREE.Group();
    scene.add(root);

    // ------------------------------------------------------------------
    // 1. MECH GROUP — Open-Tip NACA 4412 Wing + F1 Aero Cp Shader
    // ------------------------------------------------------------------
    const mechGroup = new THREE.Group();
    const wingBuild = buildNacaWingGeometry({
      chord: 2.5,
      span: 1.56,
      samples: 64,
      bevel: true,
    });
    const carbonTex = createCarbonWeaveTexture();
    const wingCpMat = createPressureShaderMaterial(wingBuild.chordLength);
    wingCpMat.uniforms.uAoa.value = 10.0;
    wingCpMat.uniforms.uVelocity.value = 30.0;
    const wingCarbonMat = new THREE.MeshStandardMaterial({
      color: 0xc8ced6,
      map: carbonTex,
      metalness: 0.78,
      roughness: 0.28,
      envMapIntensity: 1.25,
    });

    const wingHolder = new THREE.Group();
    const wingMesh: THREE.Mesh<THREE.BufferGeometry, THREE.Material> =
      new THREE.Mesh<THREE.BufferGeometry, THREE.Material>(
        wingBuild.geometry,
        wingCpMat
      );
    wingMesh.position.set(-0.25 * wingBuild.chordLength, 0.06, 0);
    wingHolder.add(wingMesh);

    const wingWireOverlay = new THREE.LineSegments(
      new THREE.WireframeGeometry(wingBuild.geometry),
      new THREE.LineBasicMaterial({ color: 0xff4d00, transparent: true, opacity: 0.65 })
    );
    wingWireOverlay.position.copy(wingMesh.position);
    wingWireOverlay.visible = false;
    wingHolder.add(wingWireOverlay);

    const tipOutlinePts = generateNaca4({
      m: 0.04,
      p: 0.4,
      t: 0.12,
      samples: 64,
      inverted: true,
      aoaDeg: 0,
    }).outline;
    const tipLineMat = new THREE.LineBasicMaterial({ color: 0xff4d00 });
    const halfSpan = wingBuild.span / 2 + 0.017;
    [-halfSpan, halfSpan].forEach((zPos) => {
      const pts = tipOutlinePts.map(
        (pt) => new THREE.Vector3((pt.x - 0.25) * wingBuild.chordLength, pt.y * wingBuild.chordLength, zPos)
      );
      wingMesh.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), tipLineMat));
    });
    mechGroup.add(wingHolder);

    const mobile = isMobileViewport();
    const streakCount = mobile ? 90 : 190;
    const streakPositions = new Float32Array(streakCount * 3);
    const streakSeeds = new Float32Array(streakCount * 3);
    const streakColors = new Float32Array(streakCount * 3);
    for (let i = 0; i < streakCount; i++) {
      const yBase = ((i % 14) - 6.5) * 0.16;
      const zPos = (Math.random() - 0.5) * 1.45;
      const phase = Math.random();
      streakSeeds[i * 3] = yBase;
      streakSeeds[i * 3 + 1] = zPos;
      streakSeeds[i * 3 + 2] = phase;
      streakPositions[i * 3] = -2.35 + phase * 4.7;
      streakPositions[i * 3 + 1] = yBase;
      streakPositions[i * 3 + 2] = zPos;
      const c = yBase < 0 ? new THREE.Color(0xff4505) : new THREE.Color(0x9ce2f7);
      streakColors[i * 3] = c.r;
      streakColors[i * 3 + 1] = c.g;
      streakColors[i * 3 + 2] = c.b;
    }
    const streakGeo = new THREE.BufferGeometry();
    streakGeo.setAttribute("position", new THREE.BufferAttribute(streakPositions, 3));
    streakGeo.setAttribute("color", new THREE.BufferAttribute(streakColors, 3));
    const streakMat = new THREE.PointsMaterial({
      size: mobile ? 0.044 : 0.052,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    mechGroup.add(new THREE.Points(streakGeo, streakMat));
    mechGroup.rotation.set(-0.34, -0.48, -0.14);
    root.add(mechGroup);

    // ------------------------------------------------------------------
    // 2. IT GROUP — Shared 7-Layer Stealth Matte-Black DLC Processor
    // ------------------------------------------------------------------
    const itGroup = new THREE.Group();
    const cpu = buildHyperCpuAssembly();
    cpu.root.scale.setScalar(0.76);
    cpu.root.rotation.set(0.24, -0.6, 0.03);
    itGroup.add(cpu.root);
    itGroup.scale.setScalar(0.001);
    itGroup.visible = false;
    root.add(itGroup);

    // ------------------------------------------------------------------
    // 3. TUTOR GROUP — Clean Opaque Stereometric Icosahedron
    // ------------------------------------------------------------------
    const tutorGroup = new THREE.Group();
    const polyGeo = new THREE.IcosahedronGeometry(1.12, 0);
    const polyMat = new THREE.MeshStandardMaterial({
      color: 0xf4f0e4,
      roughness: 0.68,
      metalness: 0.06,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });
    const polyMesh = new THREE.Mesh(polyGeo, polyMat);
    tutorGroup.add(polyMesh);
    polyMesh.add(
      new THREE.LineSegments(
        new THREE.EdgesGeometry(polyGeo),
        new THREE.LineBasicMaterial({ color: 0x141414 })
      )
    );
    const dotGeo = new THREE.SphereGeometry(0.044, 10, 10);
    const dotMat = new THREE.MeshBasicMaterial({ color: 0xff4d00 });
    const uniqueVerts: THREE.Vector3[] = [];
    const pAttr = polyGeo.getAttribute("position");
    const tmpV = new THREE.Vector3();
    for (let i = 0; i < pAttr.count; i++) {
      tmpV.fromBufferAttribute(pAttr, i);
      if (!uniqueVerts.some((v) => v.distanceToSquared(tmpV) < 1e-4)) {
        const clone = tmpV.clone();
        uniqueVerts.push(clone);
        const dot = new THREE.Mesh(dotGeo, dotMat);
        dot.position.copy(clone);
        polyMesh.add(dot);
      }
    }
    tutorGroup.scale.setScalar(0.001);
    tutorGroup.visible = false;
    root.add(tutorGroup);

    const weights = { mech: 1, it: 0, tutor: 0 };
    let yawOffset = 0;
    let pitchOffset = 0;
    let targetYaw = 0;
    let targetPitch = 0;
    let yawVel = 0;
    let pitchVel = 0;
    let hoverX = 0;
    let hoverY = 0;
    let smoothedHoverX = 0;
    let smoothedHoverY = 0;
    let scrollProgress = 0;
    let inView = true;

    // Zero-bounce CPU explosion state with Schmitt-trigger hover & mobile tap-to-explode
    let cpuExplode = 0.0;
    let cpuExplodeVel = 0.0;
    let isPointerNearCenter = false;
    let touchExploded = false;
    let isDragging = false;
    let cpuLeaveTimer: number | null = null;

    const clearCpuLeaveTimer = () => {
      if (cpuLeaveTimer !== null) {
        window.clearTimeout(cpuLeaveTimer);
        cpuLeaveTimer = null;
      }
    };

    const onHeroPointerDown = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      clearCpuLeaveTimer();
      isDragging = true;
      isPointerNearCenter = true;
    };
    const onHeroPointerUp = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      isDragging = false;
    };
    renderer.domElement.addEventListener("pointerdown", onHeroPointerDown);
    window.addEventListener("pointerup", onHeroPointerUp);
    window.addEventListener("pointercancel", onHeroPointerUp);

    const cleanupDrag = attachOrbitDrag(
      renderer.domElement,
      (dx, dy) => {
        const dYaw = dx * 0.0075;
        const dPitch = dy * 0.0055;
        targetYaw += dYaw;
        targetPitch = THREE.MathUtils.clamp(targetPitch + dPitch, -0.6, 0.65);
        yawVel = dYaw * 15;
        pitchVel = dPitch * 11;
      },
      (nx, ny) => {
        hoverX = nx;
        hoverY = ny;
        clearCpuLeaveTimer();
        const dist = Math.hypot(nx * 1.15, ny);
        if (isDragging || dist < 0.58) {
          isPointerNearCenter = true;
        } else if (dist > 0.82) {
          isPointerNearCenter = false;
        }
      },
      () => {
        hoverX = 0;
        hoverY = 0;
        if (isDragging) return;
        clearCpuLeaveTimer();
        cpuLeaveTimer = window.setTimeout(() => {
          isPointerNearCenter = false;
          cpuLeaveTimer = null;
        }, 140);
      },
      () => {
        if (activeModeRef.current === "it") {
          touchExploded = !touchExploded;
        }
      }
    );

    const cleanupScroll = observeScrollProgress(host, (p) => {
      scrollProgress = p;
    });

    const observer = new IntersectionObserver(
      (entries) => {
        inView = entries.some((entry) => entry.isIntersecting);
      },
      { threshold: 0.02 }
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

    let firstFrameDrawn = false;
    let elapsed = 0;

    renderer.setAnimationLoop(() => {
      if (!inView) return;
      timer.update();
      const dt = Math.min(timer.getDelta(), 0.05);
      if (!pausedRef.current) elapsed += dt;

      if (!isDragging && (Math.abs(yawVel) > 0.001 || Math.abs(pitchVel) > 0.001)) {
        targetYaw += yawVel * dt;
        targetPitch = THREE.MathUtils.clamp(targetPitch + pitchVel * dt, -0.6, 0.65);
        const decay = Math.exp(-5.5 * dt);
        yawVel *= decay;
        pitchVel *= decay;
      }

      const target = activeModeRef.current;
      const lerpFactor = 1 - Math.exp(-7.5 * dt);
      weights.mech = THREE.MathUtils.lerp(weights.mech, target === "mech" ? 1 : 0, lerpFactor);
      weights.it = THREE.MathUtils.lerp(weights.it, target === "it" ? 1 : 0, lerpFactor);
      weights.tutor = THREE.MathUtils.lerp(weights.tutor, target === "tutor" ? 1 : 0, lerpFactor);

      mechGroup.visible = weights.mech > 0.015;
      itGroup.visible = weights.it > 0.015;
      tutorGroup.visible = weights.tutor > 0.015;

      mechGroup.scale.setScalar(Math.max(0.001, weights.mech * 1.02));
      itGroup.scale.setScalar(Math.max(0.001, weights.it * 1.02));
      tutorGroup.scale.setScalar(Math.max(0.001, weights.tutor * 1.02));

      const wf = wireframeRef.current;
      wingMesh.material = wf ? wingCarbonMat : wingCpMat;
      wingCarbonMat.wireframe = wf;
      wingWireOverlay.visible = wf;
      wingCpMat.uniforms.uTime.value = elapsed;
      polyMat.wireframe = wf;
      cpu.setWireframe(wf);

      const hoverSmooth = 1 - Math.exp(-5.5 * dt);
      smoothedHoverX = THREE.MathUtils.lerp(smoothedHoverX, hoverX, hoverSmooth);
      smoothedHoverY = THREE.MathUtils.lerp(smoothedHoverY, hoverY, hoverSmooth);

      const pageScrollBias = Math.min(1, window.scrollY / 900);
      yawOffset = THREE.MathUtils.lerp(
        yawOffset,
        targetYaw + smoothedHoverX * 0.20 + pageScrollBias * 0.55 + scrollProgress * 0.14,
        1 - Math.exp(-6 * dt)
      );
      pitchOffset = THREE.MathUtils.lerp(
        pitchOffset,
        targetPitch + smoothedHoverY * 0.10 + scrollProgress * 0.08,
        1 - Math.exp(-6 * dt)
      );
      root.rotation.y = yawOffset + Math.sin(elapsed * 0.35) * 0.07;
      root.rotation.x = pitchOffset;

      if (mechGroup.visible) {
        const posAttr = streakGeo.getAttribute("position") as THREE.BufferAttribute;
        for (let i = 0; i < streakCount; i++) {
          const yBase = streakSeeds[i * 3];
          const zPos = streakSeeds[i * 3 + 1];
          const phase = (streakSeeds[i * 3 + 2] + elapsed * 0.38) % 1;
          const x = -2.35 + phase * 4.7;
          const influence = Math.exp(-Math.pow(x / 1.15, 2));
          const deflection = (yBase < 0 ? -0.26 : 0.14) * influence;
          const wakeOsc = x > 0.82 ? Math.sin(x * 5 - elapsed * 5 + i) * 0.042 : 0;
          posAttr.setXYZ(i, x, yBase + deflection + wakeOsc, zPos);
        }
        posAttr.needsUpdate = true;
      }

      if (itGroup.visible) {
        const targetCpuExp =
          isPointerNearCenter || touchExploded || hoveredWorldRef.current === "it" ? 1.0 : 0.0;
        const stepped = stepCriticallyDamped(cpuExplode, cpuExplodeVel, targetCpuExp, 5.2, dt);
        cpuExplode = THREE.MathUtils.clamp(stepped.value, 0.0, 1.0);
        cpuExplodeVel = cpuExplode === 0.0 || cpuExplode === 1.0 ? 0.0 : stepped.velocity;
        cpu.setExplosion(cpuExplode, elapsed);
      } else if (cpuExplode !== 0.0) {
        cpuExplode = 0.0;
        cpuExplodeVel = 0.0;
        cpu.setExplosion(0.0, elapsed);
      }

      if (tutorGroup.visible) {
        polyMesh.rotation.y = elapsed * 0.38;
        polyMesh.rotation.x = elapsed * 0.18;
      }

      const rimTarget =
        target === "mech"
          ? new THREE.Color(0xff4d00)
          : target === "it"
            ? new THREE.Color(0x0044ff)
            : new THREE.Color(0xf0ede4);
      rim.color.lerp(rimTarget, 0.08);

      renderer.render(scene, camera);
      if (!firstFrameDrawn) {
        firstFrameDrawn = true;
        setReady(true);
      }
    });

    return () => {
      clearCpuLeaveTimer();
      renderer.domElement.removeEventListener("pointerdown", onHeroPointerDown);
      window.removeEventListener("pointerup", onHeroPointerUp);
      window.removeEventListener("pointercancel", onHeroPointerUp);
      renderer.setAnimationLoop(null);
      observer.disconnect();
      resizeObserver.disconnect();
      cleanupDrag();
      cleanupScroll();
      timer.dispose();
      cpu.dispose();
      wingCpMat.dispose();
      wingCarbonMat.dispose();
      disposeObject3D(root);
      env.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, [runtime, setFailed, setReady]);

  const haloColor =
    activeMode === "mech"
      ? "rgba(255,77,0,0.18)"
      : activeMode === "it"
        ? "rgba(0,68,255,0.22)"
        : "rgba(248,246,240,0.12)";

  return (
    <div className="relative flex w-full flex-col items-center">
      {/* Ambient radial light halo seamlessly blending into the dark #0a0a0a ground */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-colors duration-500"
        style={{
          background: `radial-gradient(ellipse 68% 64% at 50% 48%, ${haloColor} 0%, rgba(10,10,10,0) 72%)`,
        }}
      />

      <div className="relative h-[300px] w-full sm:h-[380px] lg:h-[490px] xl:h-[540px]">
        <div ref={hostRef} className="h-full w-full" />

        {(!ready || fallbackMode) && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6">
            <svg
              viewBox="0 0 420 180"
              className="h-auto w-full max-w-[360px]"
              role="img"
              aria-label={dict.hub.stage.modes[activeMode]}
            >
              {activeMode === "it" ? (
                <g transform="translate(210 90) scale(1 .52) rotate(45)" stroke="#709aff" fill="#102457">
                  {[32, 16, 0].map((offset) => (
                    <rect key={offset} x={-82 + offset} y={-82 + offset} width="164" height="164" rx="8" strokeWidth="2" />
                  ))}
                  {[-59, 3].flatMap((x) => [-59, 3].map((y) => (
                    <rect key={x + ":" + y} x={x} y={y} width="56" height="56" fill="#2458cd" />
                  )))}
                </g>
              ) : activeMode === "tutor" ? (
                <g fill="none" stroke="#f8f6f0" strokeWidth="1.6">
                  <path d="M210 12 104 78 210 166 316 78Z M210 12 186 112 210 166 M104 78 186 112 316 78" />
                  <path d="M104 78 236 54 316 78 M210 12 236 54 210 166" strokeDasharray="5 5" />
                  <path d="M136 58 228 41 284 58 194 82Z" stroke="#ff7040" fill="#ff4d0033" />
                </g>
              ) : (
              <path
                d={fallbackPath}
                fill="rgba(255,77,0,0.22)"
                stroke="#ff4d00"
                strokeWidth="2.2"
              />
              )}
            </svg>
          </div>
        )}
      </div>

      {/* Minimal floating mode pills */}
      <div className="relative z-10 mt-2 flex flex-wrap items-center justify-center gap-1.5">
        {(["mech", "it", "tutor"] as StageMode[]).map((mode) => {
          const isActive = activeMode === mode;
          const modeAccent =
            mode === "mech" ? "#ff4d00" : mode === "it" ? "#0044ff" : "#f8f6f0";
          const modeText =
            mode !== "it" && isActive ? "#0a0a0a" : isActive ? "#ffffff" : "#b8b8b8";
          return (
            <button
              key={mode}
              type="button"
              aria-pressed={isActive}
              onClick={() => setManualMode(mode)}
              className="cursor-pointer border px-2.5 py-1 font-mono text-[10px] font-semibold uppercase backdrop-blur-md transition-colors"
              style={{
                borderColor: isActive ? modeAccent : "rgba(255,255,255,0.18)",
                backgroundColor: isActive ? modeAccent : "rgba(18,18,18,0.68)",
                color: modeText,
              }}
            >
              {dict.hub.stage.modes[mode]}
            </button>
          );
        })}

        {!fallbackMode && (
          <>
            <button
              type="button"
              aria-pressed={wireframe}
              onClick={() => setWireframe((v) => !v)}
              className="cursor-pointer border px-2.5 py-1 font-mono text-[10px] font-semibold uppercase backdrop-blur-md transition-colors hover:border-white/50 hover:text-white"
              style={{
                borderColor: wireframe ? "#ff4d00" : "rgba(255,255,255,0.18)",
                backgroundColor: wireframe ? "#ff4d00" : "rgba(18,18,18,0.68)",
                color: wireframe ? "#0a0a0a" : "#d4d4d4",
              }}
            >
              {wireframe ? dict.hub.stage.wireframeOn : dict.hub.stage.wireframeOff}
            </button>
            <button
              type="button"
              aria-label={paused ? dict.hub.stage.playLabel : dict.hub.stage.pauseLabel}
              onClick={() => setPaused((v) => !v)}
              className="cursor-pointer border border-white/18 bg-[#121212]/68 px-2 py-1 font-mono text-[10px] text-[#d4d4d4] backdrop-blur-md transition-colors hover:border-white/50 hover:text-white"
            >
              {paused ? "▶" : "❚❚"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
