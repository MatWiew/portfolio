"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { useWorld } from "@/components/WorldProvider";
import { generateNaca4, nacaToSvgPath } from "@/lib/naca";
import { buildNacaWingGeometry } from "@/lib/naca3d";
import {
  attachOrbitDrag,
  createCarbonWeaveTexture,
  createStudioEnvironment,
  detectWebGLSupport,
  disposeObject3D,
  getCappedPixelRatio,
  isMobileViewport,
  prefersReducedMotion,
} from "@/lib/threeUtils";
import type { Locale } from "@/content/types";
import { getDictionary } from "@/i18n";

type StageMode = "mech" | "it" | "tutor";

const fallbackNaca = generateNaca4({ inverted: true, aoaDeg: 10, samples: 48 });
const fallbackPath = nacaToSvgPath(fallbackNaca.outline, 420, 180, 36, true);

export function HubMorphStage({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  const { hoveredWorld } = useWorld();
  const hostRef = useRef<HTMLDivElement>(null);

  const [manualMode, setManualMode] = useState<StageMode>("mech");
  const [wireframe, setWireframe] = useState(false);
  const [paused, setPaused] = useState(false);
  const [ready, setReady] = useState(false);
  const [fallbackMode, setFallbackMode] = useState(false);

  const activeMode: StageMode =
    hoveredWorld === "mech" || hoveredWorld === "it" || hoveredWorld === "tutor"
      ? hoveredWorld
      : manualMode;

  const activeModeRef = useRef<StageMode>(activeMode);
  const wireframeRef = useRef(wireframe);
  const pausedRef = useRef(paused);

  useEffect(() => {
    activeModeRef.current = activeMode;
  }, [activeMode]);

  useEffect(() => {
    wireframeRef.current = wireframe;
  }, [wireframe]);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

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
    renderer.toneMappingExposure = 1.1;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.cursor = "grab";
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const env = createStudioEnvironment(renderer);
    scene.environment = env.envMap;

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 60);
    camera.position.set(0, 0.35, 5.05);
    camera.lookAt(0, 0, 0);

    // Lighting
    const ambient = new THREE.AmbientLight(0xffffff, 0.45);
    scene.add(ambient);
    const key = new THREE.DirectionalLight(0xffffff, 1.85);
    key.position.set(4, 5, 5);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xff4d00, 1.15);
    rim.position.set(-4, -2, -2);
    scene.add(rim);
    const cool = new THREE.DirectionalLight(0x4f7cff, 0.75);
    cool.position.set(3, -1, -4);
    scene.add(cool);

    const root = new THREE.Group();
    scene.add(root);

    // ------------------------------------------------------------------
    // 1. MECH GROUP — Clean Open-Tip NACA 4412 Wing + Dynamic Streamlines
    // ------------------------------------------------------------------
    const mechGroup = new THREE.Group();
    const wingBuild = buildNacaWingGeometry({
      chord: 2.35,
      span: 1.45,
      samples: 56,
      bevel: true,
    });
    const carbonTex = createCarbonWeaveTexture();
    const wingMat = new THREE.MeshStandardMaterial({
      color: 0xc8ced6,
      map: carbonTex,
      metalness: 0.78,
      roughness: 0.28,
      envMapIntensity: 1.25,
    });
    const wingHolder = new THREE.Group();
    const wingMesh = new THREE.Mesh(wingBuild.geometry, wingMat);
    wingMesh.position.set(-0.25 * wingBuild.chordLength, 0.06, 0);
    wingHolder.add(wingMesh);

    const wingEdgesMat = new THREE.LineBasicMaterial({
      color: 0xff4d00,
      transparent: true,
      opacity: 0.48,
    });
    const wingEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(wingBuild.geometry, 26),
      wingEdgesMat
    );
    wingEdges.position.copy(wingMesh.position);
    wingHolder.add(wingEdges);
    mechGroup.add(wingHolder);

    const tipOutlinePts = generateNaca4({
      m: 0.04,
      p: 0.4,
      t: 0.12,
      samples: 56,
      inverted: true,
      aoaDeg: 0,
    }).outline;
    const tipLineMat = new THREE.LineBasicMaterial({ color: 0xff4d00 });
    const halfSpan = wingBuild.span / 2 + 0.017;
    [-halfSpan, halfSpan].forEach((zPos) => {
      const pts = tipOutlinePts.map(
        (pt) => new THREE.Vector3((pt.x - 0.25) * wingBuild.chordLength, pt.y * wingBuild.chordLength, zPos)
      );
      const loop = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), tipLineMat);
      wingMesh.add(loop);
    });

    const mobile = isMobileViewport();
    const streakCount = mobile ? 90 : 180;
    const streakPositions = new Float32Array(streakCount * 3);
    const streakSeeds = new Float32Array(streakCount * 3);
    const streakColors = new Float32Array(streakCount * 3);
    for (let i = 0; i < streakCount; i++) {
      const yBase = ((i % 12) - 5.5) * 0.19;
      const zPos = (Math.random() - 0.5) * 1.4;
      const phase = Math.random();
      streakSeeds[i * 3] = yBase;
      streakSeeds[i * 3 + 1] = zPos;
      streakSeeds[i * 3 + 2] = phase;
      streakPositions[i * 3] = -2.2 + phase * 4.4;
      streakPositions[i * 3 + 1] = yBase;
      streakPositions[i * 3 + 2] = zPos;
      const c = yBase < 0 ? new THREE.Color(0xff4d00) : new THREE.Color(0xdce4ee);
      streakColors[i * 3] = c.r;
      streakColors[i * 3 + 1] = c.g;
      streakColors[i * 3 + 2] = c.b;
    }
    const streakGeo = new THREE.BufferGeometry();
    streakGeo.setAttribute("position", new THREE.BufferAttribute(streakPositions, 3));
    streakGeo.setAttribute("color", new THREE.BufferAttribute(streakColors, 3));
    const streakMat = new THREE.PointsMaterial({
      size: mobile ? 0.045 : 0.052,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const streaks = new THREE.Points(streakGeo, streakMat);
    mechGroup.add(streaks);
    mechGroup.rotation.set(0.14, -0.58, -0.17);
    root.add(mechGroup);

    // ------------------------------------------------------------------
    // 2. IT GROUP — 5-Node 3D System Architecture Constellation
    // ------------------------------------------------------------------
    const itGroup = new THREE.Group();
    itGroup.position.set(-0.04, -0.03, 0);
    const nodePositions = [
      new THREE.Vector3(-1.55, 0.25, 0.2),
      new THREE.Vector3(-0.55, -0.35, -0.35),
      new THREE.Vector3(0.05, 0.45, 0.25),
      new THREE.Vector3(0.85, -0.25, -0.2),
      new THREE.Vector3(1.6, 0.2, 0.3),
    ];
    const nodeEdges: [number, number][] = [
      [0, 1],
      [0, 2],
      [1, 3],
      [2, 3],
      [2, 4],
      [3, 4],
    ];

    const coreGeo = new THREE.IcosahedronGeometry(0.19, 0);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x0033ff,
      emissive: 0x001a99,
      emissiveIntensity: 0.45,
      metalness: 0.55,
      roughness: 0.26,
    });
    const ringGeo = new THREE.TorusGeometry(0.3, 0.013, 8, 36);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x93b4ff,
      transparent: true,
      opacity: 0.85,
    });
    const nodeRings: THREE.Mesh[] = [];
    nodePositions.forEach((pos, idx) => {
      const nodeMesh = new THREE.Mesh(coreGeo, idx === 2 ? coreMat.clone() : coreMat);
      nodeMesh.position.copy(pos);
      if (idx === 2) {
        (nodeMesh.material as THREE.MeshStandardMaterial).color.setHex(0xe6e2d6);
        (nodeMesh.material as THREE.MeshStandardMaterial).emissive.setHex(0x0033ff);
      }
      itGroup.add(nodeMesh);

      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.copy(pos);
      ring.rotation.x = idx * 0.7;
      ring.rotation.y = idx * 0.5;
      itGroup.add(ring);
      nodeRings.push(ring);
    });

    const curves: THREE.QuadraticBezierCurve3[] = [];
    const conduitMat = new THREE.LineBasicMaterial({
      color: 0x4f7cff,
      transparent: true,
      opacity: 0.7,
    });
    nodeEdges.forEach(([a, b], idx) => {
      const pA = nodePositions[a];
      const pB = nodePositions[b];
      const mid = pA.clone().add(pB).multiplyScalar(0.5);
      mid.y += idx % 2 === 0 ? 0.34 : -0.26;
      const curve = new THREE.QuadraticBezierCurve3(pA, mid, pB);
      curves.push(curve);
      const pts = curve.getPoints(24);
      itGroup.add(
        new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), conduitMat)
      );
    });

    const pulseGeo = new THREE.SphereGeometry(0.048, 10, 10);
    const pulseMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const pulses: { mesh: THREE.Mesh; curveIdx: number; offset: number; speed: number }[] = [];
    curves.forEach((_, idx) => {
      for (let k = 0; k < 2; k++) {
        const m = new THREE.Mesh(pulseGeo, pulseMat);
        itGroup.add(m);
        pulses.push({
          mesh: m,
          curveIdx: idx,
          offset: k * 0.5 + idx * 0.13,
          speed: 0.42 + (idx % 3) * 0.08,
        });
      }
    });

    itGroup.scale.setScalar(0.001);
    itGroup.visible = false;
    root.add(itGroup);

    // ------------------------------------------------------------------
    // 3. TUTOR GROUP — Single Clean Opaque Stereometric Polyhedron
    //    (No overlapping waves, axes, or floating secondary solids)
    // ------------------------------------------------------------------
    const tutorGroup = new THREE.Group();
    const polyGeo = new THREE.IcosahedronGeometry(1.12, 0);
    const polyMat = new THREE.MeshStandardMaterial({
      color: 0xf4f0e4,
      roughness: 0.7,
      metalness: 0.05,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });
    const polyMesh = new THREE.Mesh(polyGeo, polyMat);
    tutorGroup.add(polyMesh);

    const polyEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(polyGeo),
      new THREE.LineBasicMaterial({ color: 0x141414 })
    );
    polyMesh.add(polyEdges);

    // Subtle orange ink vertex dots (unique icosahedron vertices)
    const vertexDotGeo = new THREE.SphereGeometry(0.042, 10, 10);
    const vertexDotMat = new THREE.MeshBasicMaterial({ color: 0xff4d00 });
    const uniqueVerts: THREE.Vector3[] = [];
    const pAttr = polyGeo.getAttribute("position");
    const tmpV = new THREE.Vector3();
    for (let i = 0; i < pAttr.count; i++) {
      tmpV.fromBufferAttribute(pAttr, i);
      if (!uniqueVerts.some((v) => v.distanceToSquared(tmpV) < 1e-4)) {
        const clone = tmpV.clone();
        uniqueVerts.push(clone);
        const dot = new THREE.Mesh(vertexDotGeo, vertexDotMat);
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
    let hoverX = 0;
    let hoverY = 0;
    let inView = true;

    const cleanupDrag = attachOrbitDrag(
      renderer.domElement,
      (dx, dy) => {
        targetYaw += dx * 0.0075;
        targetPitch = THREE.MathUtils.clamp(targetPitch + dy * 0.0055, -0.6, 0.65);
      },
      (nx, ny) => {
        hoverX = nx;
        hoverY = ny;
      },
      () => {
        hoverX = 0;
        hoverY = 0;
      }
    );

    const observer = new IntersectionObserver(
      (entries) => {
        inView = entries.some((entry) => entry.isIntersecting);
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

    let firstFrameDrawn = false;
    let elapsed = 0;

    renderer.setAnimationLoop(() => {
      if (!inView) return;
      timer.update();
      const dt = Math.min(timer.getDelta(), 0.05);
      if (!pausedRef.current) {
        elapsed += dt;
      }

      const target = activeModeRef.current;
      const lerpFactor = 1 - Math.exp(-7.5 * dt);
      weights.mech = THREE.MathUtils.lerp(weights.mech, target === "mech" ? 1 : 0, lerpFactor);
      weights.it = THREE.MathUtils.lerp(weights.it, target === "it" ? 1 : 0, lerpFactor);
      weights.tutor = THREE.MathUtils.lerp(weights.tutor, target === "tutor" ? 1 : 0, lerpFactor);

      mechGroup.visible = weights.mech > 0.015;
      itGroup.visible = weights.it > 0.015;
      tutorGroup.visible = weights.tutor > 0.015;

      mechGroup.scale.setScalar(Math.max(0.001, weights.mech));
      itGroup.scale.setScalar(Math.max(0.001, weights.it));
      tutorGroup.scale.setScalar(Math.max(0.001, weights.tutor));

      const wf = wireframeRef.current;
      wingMat.wireframe = wf;
      polyMat.wireframe = wf;
      coreMat.wireframe = wf;
      wingEdgesMat.opacity = wf ? 0.95 : 0.45;

      yawOffset = THREE.MathUtils.lerp(yawOffset, targetYaw + hoverX * 0.25, 1 - Math.exp(-6 * dt));
      pitchOffset = THREE.MathUtils.lerp(pitchOffset, targetPitch + hoverY * 0.14, 1 - Math.exp(-6 * dt));
      root.rotation.y = yawOffset + Math.sin(elapsed * 0.35) * 0.09;
      root.rotation.x = pitchOffset;

      if (mechGroup.visible) {
        wingHolder.rotation.z = THREE.MathUtils.lerp(wingHolder.rotation.z, hoverY * 0.18, 0.08);
        const posAttr = streakGeo.getAttribute("position") as THREE.BufferAttribute;
        const speed = 1.65;
        for (let i = 0; i < streakCount; i++) {
          const yBase = streakSeeds[i * 3];
          const zPos = streakSeeds[i * 3 + 1];
          const phase = (streakSeeds[i * 3 + 2] + elapsed * speed * 0.24) % 1;
          const x = -2.2 + phase * 4.4;
          const influence = Math.exp(-Math.pow(x / 1.1, 2));
          const deflection = (yBase < 0 ? -0.26 : 0.14) * influence;
          const wakeOsc = x > 0.8 ? Math.sin(x * 5 - elapsed * 5 + i) * 0.04 : 0;
          posAttr.setXYZ(i, x, yBase + deflection + wakeOsc, zPos);
        }
        posAttr.needsUpdate = true;
      }

      if (itGroup.visible) {
        nodeRings.forEach((ring, i) => {
          ring.rotation.z = elapsed * (0.45 + i * 0.08);
          ring.rotation.x = elapsed * 0.25 + i * 0.7;
        });
        pulses.forEach((p) => {
          const u = (elapsed * p.speed + p.offset) % 1;
          p.mesh.position.copy(curves[p.curveIdx].getPointAt(u));
        });
      }

      if (tutorGroup.visible) {
        polyMesh.rotation.y = elapsed * 0.38;
        polyMesh.rotation.x = elapsed * 0.18;
      }

      const rimTarget =
        target === "mech"
          ? new THREE.Color(0xff4d00)
          : target === "it"
            ? new THREE.Color(0x0033ff)
            : new THREE.Color(0xf0ede4);
      rim.color.lerp(rimTarget, 0.08);

      renderer.render(scene, camera);
      if (!firstFrameDrawn) {
        firstFrameDrawn = true;
        setReady(true);
      }
    });

    return () => {
      renderer.setAnimationLoop(null);
      observer.disconnect();
      resizeObserver.disconnect();
      cleanupDrag();
      timer.dispose();
      disposeObject3D(root);
      env.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, []);

  const borderTint =
    activeMode === "mech"
      ? "rgba(255,77,0,0.62)"
      : activeMode === "it"
        ? "rgba(0,51,255,0.72)"
        : "rgba(248,246,240,0.55)";

  const accentColor =
    activeMode === "mech"
      ? "#ff4d00"
      : activeMode === "it"
        ? "#4f7cff"
        : "#f8f6f0";

  return (
    <div
      className="relative flex h-[340px] w-full flex-col overflow-hidden border-2 bg-[#0f1114] transition-colors duration-300 sm:h-[320px] xl:h-[350px]"
      style={{ borderColor: borderTint }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-30"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.08) 1px, transparent 1px)",
          backgroundSize: "32px 32px",
        }}
      />

      <div className="relative z-10 flex flex-wrap items-center justify-between gap-1.5 border-b border-white/15 bg-[#0a0a0a]/80 px-2.5 py-1.5 font-mono text-[10px] tracking-[0.08em] uppercase backdrop-blur-sm sm:px-3">
        <div className="flex flex-wrap items-center gap-1">
          {(["mech", "it", "tutor"] as StageMode[]).map((mode) => {
            const isActive = activeMode === mode;
            const modeAccent =
              mode === "mech" ? "#ff4d00" : mode === "it" ? "#0033ff" : "#f8f6f0";
            const modeText =
              mode === "tutor" && isActive ? "#0a0a0a" : isActive ? "#ffffff" : "#9ea4ac";
            const shortLabel = mode === "mech" ? "01 CFD" : mode === "it" ? "02 OS" : "03 MATH";
            return (
              <button
                key={mode}
                type="button"
                aria-pressed={isActive}
                onClick={() => setManualMode(mode)}
                className="cursor-pointer border px-1.5 py-0.5 font-semibold transition-colors sm:px-2"
                style={{
                  borderColor: isActive ? modeAccent : "rgba(255,255,255,0.18)",
                  backgroundColor: isActive ? modeAccent : "transparent",
                  color: modeText,
                }}
              >
                <span className="sm:hidden">{shortLabel}</span>
                <span className="hidden sm:inline">{dict.hub.stage.modes[mode]}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1">
          {!fallbackMode && (
            <>
              <button
                type="button"
                aria-pressed={wireframe}
                onClick={() => setWireframe((v) => !v)}
                className="cursor-pointer border border-white/20 px-1.5 py-0.5 text-[#d4d4d4] transition-colors hover:border-white/50 hover:text-white sm:px-2"
              >
                <span className="sm:hidden">{wireframe ? "CAD" : "PBR"}</span>
                <span className="hidden sm:inline">
                  {wireframe ? dict.hub.stage.wireframeOn : dict.hub.stage.wireframeOff}
                </span>
              </button>
              <button
                type="button"
                aria-label={paused ? dict.hub.stage.playLabel : dict.hub.stage.pauseLabel}
                onClick={() => setPaused((v) => !v)}
                className="cursor-pointer border border-white/20 px-1.5 py-0.5 text-[#d4d4d4] transition-colors hover:border-white/50 hover:text-white sm:px-2"
              >
                {paused ? "▶" : "❚❚"}
              </button>
            </>
          )}
        </div>
      </div>

      <div className="relative flex-1 overflow-hidden">
        <div ref={hostRef} className="h-full w-full" />

        {(!ready || fallbackMode) && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center p-6">
            <svg
              viewBox="0 0 420 180"
              className="h-auto w-full max-w-[380px]"
              role="img"
              aria-label={dict.hub.stage.fallbackCaption}
            >
              <line
                x1="12"
                y1="90"
                x2="408"
                y2="90"
                stroke="rgba(255,255,255,0.16)"
                strokeDasharray="5 5"
              />
              <path
                d={fallbackPath}
                fill="rgba(255,77,0,0.18)"
                stroke="#ff4d00"
                strokeWidth="2.2"
              />
            </svg>
          </div>
        )}
      </div>

      <div className="relative z-10 flex items-center justify-between border-t border-white/15 bg-[#0a0a0a]/80 px-3 py-1 font-mono text-[10px] tracking-[0.08em] uppercase text-[#9ea4ac]">
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-1.5 w-1.5"
            style={{ backgroundColor: accentColor }}
            aria-hidden="true"
          />
          {activeMode === "mech"
            ? "NACA 4412 [INV] · WEBGL"
            : activeMode === "it"
              ? "MW-OS · LIVE SYSTEM FLOW"
              : "STEREOMETRY · MATH 3D"}
        </span>
        <span className="hidden sm:inline">{dict.hub.stage.dragHint}</span>
      </div>
    </div>
  );
}
