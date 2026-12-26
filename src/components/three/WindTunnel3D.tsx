"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { airfoilVariants } from "@/content/airfoil/data";
import type { Locale } from "@/content/types";
import { getDictionary } from "@/i18n";
import { generateNaca4, nacaToSvgPath } from "@/lib/naca";
import {
  buildNacaWingGeometry,
  createPressureShaderMaterial,
  interpolateAirfoilTelemetry,
} from "@/lib/naca3d";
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

type SurfaceMode = "pbr" | "pressure" | "wireframe";

const fallback0 = generateNaca4({ inverted: true, aoaDeg: 0, samples: 64 });
const fallback10 = generateNaca4({ inverted: true, aoaDeg: 10, samples: 64 });
const fallback20 = generateNaca4({ inverted: true, aoaDeg: 20, samples: 64 });
const fPath0 = nacaToSvgPath(fallback0.outline, 680, 260, 70, true);
const fPath10 = nacaToSvgPath(fallback10.outline, 680, 260, 70, true);
const fPath20 = nacaToSvgPath(fallback20.outline, 680, 260, 70, true);

export function WindTunnel3D({
  locale,
  compact = false,
}: {
  locale: Locale;
  compact?: boolean;
}) {
  const dict = getDictionary(locale);
  const t = dict.airfoil.windTunnel;

  const hostRef = useRef<HTMLDivElement>(null);
  const [aoa, setAoa] = useState<number>(10);
  const [velocity, setVelocity] = useState<30 | 60>(30);
  const [surfaceMode, setSurfaceMode] = useState<SurfaceMode>("pressure");
  const [paused, setPaused] = useState(false);
  const [ready, setReady] = useState(false);
  const [fallbackMode, setFallbackMode] = useState(false);

  const aoaRef = useRef(aoa);
  const velRef = useRef(velocity);
  const modeRef = useRef<SurfaceMode>(surfaceMode);
  const pausedRef = useRef(paused);
  const resetViewRef = useRef<() => void>(() => {});

  useEffect(() => {
    aoaRef.current = aoa;
  }, [aoa]);
  useEffect(() => {
    velRef.current = velocity;
  }, [velocity]);
  useEffect(() => {
    modeRef.current = surfaceMode;
  }, [surfaceMode]);
  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  const telemetry = useMemo(
    () => interpolateAirfoilTelemetry(aoa, velocity),
    [aoa, velocity]
  );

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
    renderer.toneMappingExposure = 1.12;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.cursor = "grab";
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x111317, 0.055);
    const env = createStudioEnvironment(renderer);
    scene.environment = env.envMap;

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 80);
    camera.position.set(0.15, 0.45, compact ? 5.5 : 5.3);
    camera.lookAt(0, -0.03, 0);

    // Studio & suction lighting
    scene.add(new THREE.AmbientLight(0xffffff, 0.4));
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.9);
    keyLight.position.set(4, 6, 5);
    scene.add(keyLight);
    const underLight = new THREE.DirectionalLight(0xff4d00, 1.25);
    underLight.position.set(-1, -4, 1);
    scene.add(underLight);
    const rimLight = new THREE.DirectionalLight(0x60a5fa, 0.75);
    rimLight.position.set(-5, 2, -4);
    scene.add(rimLight);

    const root = new THREE.Group();
    scene.add(root);

    // Wind tunnel floor grid
    const grid = new THREE.GridHelper(14, 28, 0x3b424c, 0x20252c);
    grid.position.y = -1.65;
    root.add(grid);

    // Test chamber frame rails
    const chamberGeo = new THREE.BoxGeometry(8.5, 3.3, 3.2);
    const chamberEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(chamberGeo),
      new THREE.LineBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.1,
      })
    );
    chamberEdges.position.y = 0;
    root.add(chamberEdges);

    // Wing pivot at quarter chord (x = 0)
    const wingPivot = new THREE.Group();
    wingPivot.position.set(-0.65, 0.0, 0);
    root.add(wingPivot);

    const wingBuild = buildNacaWingGeometry({
      chord: 2.65,
      span: 1.75,
      samples: 64,
      bevel: true,
    });

    const carbonTex = createCarbonWeaveTexture();
    const pbrMat = new THREE.MeshStandardMaterial({
      color: 0xcbd2db,
      map: carbonTex,
      metalness: 0.8,
      roughness: 0.28,
      envMapIntensity: 1.25,
    });
    const cpMat = createPressureShaderMaterial();
    const wireSurfaceMat = new THREE.MeshBasicMaterial({
      color: 0x1a1e24,
      transparent: true,
      opacity: 0.55,
      wireframe: false,
    });

    const wingMesh: THREE.Mesh<THREE.BufferGeometry, THREE.Material> =
      new THREE.Mesh<THREE.BufferGeometry, THREE.Material>(
        wingBuild.geometry,
        cpMat
      );
    wingPivot.add(wingMesh);

    const wireOverlay = new THREE.LineSegments(
      new THREE.WireframeGeometry(wingBuild.geometry),
      new THREE.LineBasicMaterial({
        color: 0xff4d00,
        transparent: true,
        opacity: 0.72,
      })
    );
    wireOverlay.visible = false;
    wingPivot.add(wireOverlay);

    const edgeLines = new THREE.LineSegments(
      new THREE.EdgesGeometry(wingBuild.geometry, 28),
      new THREE.LineBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.28,
      })
    );
    wingPivot.add(edgeLines);

    // Quarter-chord pitch axle flush with wingtips (no protruding endplates)
    const axleGeo = new THREE.CylinderGeometry(0.04, 0.04, wingBuild.span + 0.04, 16);
    axleGeo.rotateX(Math.PI / 2);
    const axleMat = new THREE.MeshStandardMaterial({
      color: 0xff4d00,
      metalness: 0.5,
      roughness: 0.35,
    });
    const axle = new THREE.Mesh(axleGeo, axleMat);
    wingPivot.add(axle);

    // Clean NACA 4412 profile contour loops tracing both open wingtips
    const tipProfile = generateNaca4({
      m: 0.04,
      p: 0.4,
      t: 0.12,
      samples: 64,
      inverted: true,
      aoaDeg: 0,
    }).outline;
    const tipOutlineMat = new THREE.LineBasicMaterial({ color: 0xff4d00 });
    const halfSpan = wingBuild.span / 2 + 0.017;
    [-halfSpan, halfSpan].forEach((zPos) => {
      const tipPts = tipProfile.map(
        (pt) => new THREE.Vector3((pt.x - 0.25) * wingBuild.chordLength, pt.y * wingBuild.chordLength, zPos)
      );
      const tipGeo = new THREE.BufferGeometry().setFromPoints(tipPts);
      wingPivot.add(new THREE.LineLoop(tipGeo, tipOutlineMat));
    });

    // Live 3D Streamlines (polylines updating in real time around the airfoil)
    const mobile = isMobileViewport();
    const rowCount = mobile ? 9 : 13;
    const sliceCount = mobile ? 3 : 4;
    const segs = mobile ? 36 : 48;

    interface Streamline {
      line: THREE.Line;
      y0: number;
      z0: number;
      geo: THREE.BufferGeometry;
      mat: THREE.LineBasicMaterial;
      phase: number;
    }

    const streamlines: Streamline[] = [];
    for (let s = 0; s < sliceCount; s++) {
      const z0 = -0.62 + (s / (sliceCount - 1)) * 1.24;
      for (let r = 0; r < rowCount; r++) {
        const frac = r / (rowCount - 1);
        const y0 = -1.18 + frac * 2.36;
        const pts = new Float32Array(segs * 3);
        const colors = new Float32Array(segs * 3);
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.BufferAttribute(pts, 3));
        geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
        const mat = new THREE.LineBasicMaterial({
          vertexColors: true,
          transparent: true,
          opacity: 0.72,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const line = new THREE.Line(geo, mat);
        root.add(line);
        streamlines.push({
          line,
          y0,
          z0,
          geo,
          mat,
          phase: r * 0.43 + s * 1.1,
        });
      }
    }

    // Floating tracer particles for high velocity intuition
    const pCount = mobile ? 110 : 240;
    const pPos = new Float32Array(pCount * 3);
    const pSeed = new Float32Array(pCount * 3); // y0, z0, u
    const pCol = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      const y0 = (Math.random() - 0.5) * 2.3;
      const z0 = (Math.random() - 0.5) * 1.5;
      const u = Math.random();
      pSeed[i * 3] = y0;
      pSeed[i * 3 + 1] = z0;
      pSeed[i * 3 + 2] = u;
      pPos[i * 3] = -4.1 + u * 8.2;
      pPos[i * 3 + 1] = y0;
      pPos[i * 3 + 2] = z0;
      pCol[i * 3] = 1;
      pCol[i * 3 + 1] = 1;
      pCol[i * 3 + 2] = 1;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
    pGeo.setAttribute("color", new THREE.BufferAttribute(pCol, 3));
    const pMat = new THREE.PointsMaterial({
      size: mobile ? 0.045 : 0.055,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const particles = new THREE.Points(pGeo, pMat);
    root.add(particles);

    // Orbit state
    let yaw = -0.28;
    let pitch = 0.08;
    let targetYaw = -0.28;
    let targetPitch = 0.08;
    resetViewRef.current = () => {
      targetYaw = -0.28;
      targetPitch = 0.08;
    };

    const cleanupDrag = attachOrbitDrag(renderer.domElement, (dx, dy) => {
      targetYaw += dx * 0.007;
      targetPitch = THREE.MathUtils.clamp(targetPitch + dy * 0.005, -0.5, 0.72);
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

    const tmpC = new THREE.Color();
    const slowCol = new THREE.Color(0x3b82f6);
    const midCol = new THREE.Color(0xd6dce5);
    const fastCol = new THREE.Color(0xff4d00);
    const hotCol = new THREE.Color(0xfacc15);

    let smoothedAoa = aoaRef.current;
    let elapsed = 0;
    let drawnOnce = false;

    const evalFlowPoint = (
      x: number,
      y0: number,
      aoaDeg: number,
      stall: number,
      t: number,
      seed: number
    ): { y: number; speedNorm: number } => {
      const aoaRad = (aoaDeg * Math.PI) / 180;
      const dx = x + 0.3;
      const envelope = Math.exp(-Math.pow(dx / 1.55, 2));
      const wakeMask = THREE.MathUtils.smoothstep(x, 0.25, 2.2);

      // Wing centerline drop due to inverted AoA
      const wingCenterY = -0.35 * Math.sin(aoaRad) * (1 + Math.max(0, x + 0.65) * 0.28);
      const dy = y0 - wingCenterY;

      // Push streamlines around the airfoil body thickness
      const repelRadius = 0.42 + 0.22 * (aoaDeg / 20);
      const bodyPush =
        Math.exp(-Math.pow(dy / repelRadius, 2)) *
        Math.sign(dy === 0 ? -1 : dy) *
        (0.28 + 0.14 * (aoaDeg / 10)) *
        envelope;

      // Downwash curvature behind the trailing edge (inverted wing produces upwash!)
      const upwash =
        wakeMask *
        (0.22 + 0.48 * (aoaDeg / 20)) *
        (1 - stall * 0.45) *
        Math.exp(-Math.pow(y0 / 1.35, 2));

      // Separated vortex shedding behind wing during stall (15°–20°)
      const inWakeZone =
        THREE.MathUtils.smoothstep(x, 0.0, 1.35) *
        Math.exp(-Math.pow((y0 - (wingCenterY - 0.18)) / 0.85, 2));
      const vortex =
        inWakeZone *
        stall *
        (Math.sin(x * 3.8 - t * 6.5 + seed) * 0.32 +
          Math.cos(x * 7.1 - t * 9.0 + seed * 1.7) * 0.12);

      // Local speed factor (suction underside accelerates heavily at 10°)
      const suctionFactor =
        dy < 0 && dy > -0.85
          ? envelope * (0.28 + 0.55 * (aoaDeg / 12) * (1 - stall * 0.6))
          : -0.08 * envelope;
      const wakeLoss = inWakeZone * stall * 0.48;
      const speedNorm = THREE.MathUtils.clamp(0.45 + suctionFactor - wakeLoss, 0.08, 1.0);

      return { y: y0 + bodyPush + upwash + vortex, speedNorm };
    };

    renderer.setAnimationLoop(() => {
      if (!inView) return;
      timer.update();
      const dt = Math.min(timer.getDelta(), 0.05);
      if (!pausedRef.current) {
        elapsed += dt;
      }

      const targetAoa = aoaRef.current;
      const vel = velRef.current;
      const mode = modeRef.current;
      smoothedAoa = THREE.MathUtils.lerp(
        smoothedAoa,
        targetAoa,
        1 - Math.exp(-9 * dt)
      );
      const stall = THREE.MathUtils.smoothstep(smoothedAoa, 13.5, 19.5);

      // Inverted NACA 4412 nose-down rotation around quarter-chord for positive downforce AoA
      wingPivot.rotation.z = (smoothedAoa * Math.PI) / 180;

      // Apply selected surface shader
      if (mode === "pbr") {
        wingMesh.material = pbrMat;
        wireOverlay.visible = false;
        edgeLines.visible = true;
      } else if (mode === "pressure") {
        wingMesh.material = cpMat;
        cpMat.uniforms.uAoa.value = smoothedAoa;
        cpMat.uniforms.uVelocity.value = vel;
        cpMat.uniforms.uTime.value = elapsed;
        wireOverlay.visible = false;
        edgeLines.visible = false;
      } else {
        wingMesh.material = wireSurfaceMat;
        wireOverlay.visible = true;
        edgeLines.visible = false;
      }

      // Smooth orbit damping
      yaw = THREE.MathUtils.lerp(yaw, targetYaw, 1 - Math.exp(-7 * dt));
      pitch = THREE.MathUtils.lerp(pitch, targetPitch, 1 - Math.exp(-7 * dt));
      root.rotation.y = yaw;
      root.rotation.x = pitch;

      // Update streamlines
      const velFactor = vel === 60 ? 1.8 : 1.0;
      for (let i = 0; i < streamlines.length; i++) {
        const s = streamlines[i];
        const pos = s.geo.getAttribute("position") as THREE.BufferAttribute;
        const col = s.geo.getAttribute("color") as THREE.BufferAttribute;

        for (let k = 0; k < segs; k++) {
          const frac = k / (segs - 1);
          const x = -4.1 + frac * 8.2;
          const res = evalFlowPoint(x, s.y0, smoothedAoa, stall, elapsed * velFactor, s.phase);
          pos.setXYZ(k, x, res.y, s.z0);

          // Traveling pulse along streamline
          const pulse = 0.72 + 0.28 * Math.sin(frac * 14 - elapsed * 6.0 * velFactor + s.phase);
          if (res.speedNorm < 0.35) {
            tmpC.copy(slowCol).lerp(midCol, res.speedNorm / 0.35);
          } else if (res.speedNorm < 0.72) {
            tmpC.copy(midCol).lerp(fastCol, (res.speedNorm - 0.35) / 0.37);
          } else {
            tmpC.copy(fastCol).lerp(hotCol, (res.speedNorm - 0.72) / 0.28);
          }
          col.setXYZ(k, tmpC.r * pulse, tmpC.g * pulse, tmpC.b * pulse);
        }
        pos.needsUpdate = true;
        col.needsUpdate = true;
      }

      // Update fast tracer particles
      const pp = pGeo.getAttribute("position") as THREE.BufferAttribute;
      const pc = pGeo.getAttribute("color") as THREE.BufferAttribute;
      for (let i = 0; i < pCount; i++) {
        const y0 = pSeed[i * 3];
        const z0 = pSeed[i * 3 + 1];
        const u = (pSeed[i * 3 + 2] + elapsed * 0.24 * velFactor) % 1;
        const x = -4.1 + u * 8.2;
        const res = evalFlowPoint(x, y0, smoothedAoa, stall, elapsed * velFactor, i * 0.13);
        pp.setXYZ(i, x, res.y, z0);
        if (res.speedNorm > 0.68) {
          tmpC.copy(fastCol).lerp(hotCol, (res.speedNorm - 0.68) / 0.32);
        } else if (res.speedNorm < 0.3) {
          tmpC.copy(slowCol);
        } else {
          tmpC.copy(midCol);
        }
        pc.setXYZ(i, tmpC.r, tmpC.g, tmpC.b);
      }
      pp.needsUpdate = true;
      pc.needsUpdate = true;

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
      timer.dispose();
      pbrMat.dispose();
      cpMat.dispose();
      wireSurfaceMat.dispose();
      disposeObject3D(root);
      env.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, [compact]);

  const applyPreset = (id: "v1" | "v2" | "v3" | "v4") => {
    const preset = airfoilVariants.find((v) => v.id === id);
    if (!preset) return;
    setAoa(preset.aoaDeg);
    setVelocity(preset.velocityMs as 30 | 60);
  };

  return (
    <div className="border-2 border-white/25 bg-[#111317]">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 bg-[#0c0e11] px-4 py-2 font-mono text-[10px] tracking-[0.1em] uppercase sm:text-[11px]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-bold text-[#ff4d00]">
            {compact ? t.compactTitle : t.title}
          </span>
          <span
            className="border px-2 py-0.5 text-[9px] font-semibold sm:text-[10px]"
            style={{
              borderColor: telemetry.isVerified ? "#4ade80" : "#facc15",
              color: telemetry.isVerified ? "#4ade80" : "#facc15",
              backgroundColor: telemetry.isVerified
                ? "rgba(74,222,128,0.1)"
                : "rgba(250,204,21,0.1)",
            }}
          >
            {telemetry.isVerified
              ? `${t.verifiedBadge} · ${telemetry.matchedVariant?.id.toUpperCase()}`
              : t.interpolatedBadge}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {!fallbackMode && (
            <>
              <button
                type="button"
                onClick={() => resetViewRef.current()}
                className="cursor-pointer border border-white/20 px-2 py-0.5 text-[#c6cad0] hover:border-[#ff4d00] hover:text-[#ff4d00]"
              >
                {t.resetView}
              </button>
              <button
                type="button"
                aria-label={paused ? t.playLabel : t.pauseLabel}
                onClick={() => setPaused((v) => !v)}
                className="cursor-pointer border border-white/20 px-2 py-0.5 text-[#c6cad0] hover:border-[#ff4d00] hover:text-[#ff4d00]"
              >
                {paused ? "▶" : "❚❚"}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Canvas Viewport */}
      <div
        className={`relative w-full overflow-hidden bg-[#111317] ${compact ? "h-[280px] sm:h-[320px]" : "h-[320px] sm:h-[420px]"}`}
      >
        <div ref={hostRef} className="h-full w-full" />

        {/* Fallback SVG */}
        {(!ready || fallbackMode) && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-4">
            <svg viewBox="0 0 680 260" className="h-auto w-full max-w-[640px]">
              <path
                d={fPath20}
                fill="rgba(250,204,21,0.06)"
                stroke="#facc15"
                strokeWidth="1.2"
                strokeDasharray="4 4"
              />
              <path
                d={fPath0}
                fill="rgba(232,232,230,0.08)"
                stroke="#e8e8e6"
                strokeWidth="1.6"
              />
              <path
                d={fPath10}
                fill="rgba(255,77,0,0.18)"
                stroke="#ff4d00"
                strokeWidth="2.4"
              />
            </svg>
          </div>
        )}

        {/* Corner Drag Hint & Stall Alert */}
        <div className="pointer-events-none absolute bottom-3 left-3 flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase">
          <span className="border border-white/15 bg-[#0c0e11]/80 px-2 py-0.5 text-[#9ea4ac]">
            {t.dragHint}
          </span>
          {telemetry.isStalled && (
            <span className="border border-[#facc15] bg-[#0c0e11]/92 px-2 py-0.5 font-bold text-[#facc15] backdrop-blur-sm">
              ⚠ {t.stallWarning}
            </span>
          )}
        </div>

        {/* Live Telemetry Overlay */}
        <div className="pointer-events-none absolute right-3 top-3 grid grid-cols-2 gap-1.5 font-mono text-[10px] sm:grid-cols-4">
          <div className="border border-white/15 bg-[#0c0e11]/85 px-2.5 py-1.5 backdrop-blur-sm">
            <span className="block text-[9px] text-[#9ea4ac]">F_L</span>
            <span className="font-bold text-[#ff4d00]">
              {telemetry.downforceN.toFixed(1)} N
            </span>
          </div>
          <div className="border border-white/15 bg-[#0c0e11]/85 px-2.5 py-1.5 backdrop-blur-sm">
            <span className="block text-[9px] text-[#9ea4ac]">F_D</span>
            <span className="font-bold text-[#e8e8e6]">
              {telemetry.dragN.toFixed(1)} N
            </span>
          </div>
          <div className="border border-white/15 bg-[#0c0e11]/85 px-2.5 py-1.5 backdrop-blur-sm">
            <span className="block text-[9px] text-[#9ea4ac]">C_L</span>
            <span className="font-bold text-[#e8e8e6]">
              {telemetry.cl.toFixed(3)}
            </span>
          </div>
          <div className="border border-white/15 bg-[#0c0e11]/85 px-2.5 py-1.5 backdrop-blur-sm">
            <span className="block text-[9px] text-[#9ea4ac]">L/D</span>
            <span className="font-bold text-[#e8e8e6]">
              {telemetry.ld.toFixed(1)}
            </span>
          </div>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="grid grid-cols-1 gap-4 border-t border-white/15 bg-[#15171a] p-4 lg:grid-cols-12 lg:items-end">
        {/* Magnetic Presets V1–V4 */}
        <div className="lg:col-span-5">
          <p className="mb-1.5 font-mono text-[10px] tracking-[0.1em] uppercase text-[#9ea4ac]">
            {t.presetsLabel}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {airfoilVariants.map((v) => {
              const active = telemetry.matchedVariant?.id === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => applyPreset(v.id)}
                  className="cursor-pointer border px-2.5 py-1 font-mono text-[10px] font-semibold uppercase transition-colors"
                  style={{
                    borderColor: active ? v.color : "rgba(255,255,255,0.22)",
                    backgroundColor: active ? v.color : "transparent",
                    color: active ? "#0a0a0a" : "#e8e8e6",
                  }}
                >
                  {v.id.toUpperCase()} · {v.aoaDeg}° · {v.velocityMs}m/s
                </button>
              );
            })}
          </div>
        </div>

        {/* Continuous AoA Slider */}
        <div className="lg:col-span-3">
          <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] uppercase">
            <label htmlFor="aero-aoa-slider" className="text-[#9ea4ac]">
              {t.aoaLabel}
            </label>
            <span className="font-bold text-[#ff4d00]">{aoa.toFixed(1)}°</span>
          </div>
          <input
            id="aero-aoa-slider"
            type="range"
            min={0}
            max={20}
            step={0.5}
            value={aoa}
            onChange={(e) => setAoa(parseFloat(e.target.value))}
            className="aero-slider w-full"
          />
        </div>

        {/* Velocity + Surface Mode */}
        <div className="flex flex-wrap items-end gap-3 lg:col-span-4 lg:justify-end">
          <div>
            <p className="mb-1.5 font-mono text-[10px] uppercase text-[#9ea4ac]">
              {t.velocityLabel}
            </p>
            <div className="flex gap-1">
              {([30, 60] as const).map((v) => {
                const active = velocity === v;
                return (
                  <button
                    key={v}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setVelocity(v)}
                    className="cursor-pointer border px-2.5 py-1 font-mono text-[10px] font-semibold uppercase transition-colors"
                    style={{
                      borderColor: active ? "#ff4d00" : "rgba(255,255,255,0.2)",
                      backgroundColor: active ? "#ff4d00" : "transparent",
                      color: active ? "#0a0a0a" : "#e8e8e6",
                    }}
                  >
                    {v} m/s
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="mb-1.5 font-mono text-[10px] uppercase text-[#9ea4ac]">
              {t.modeLabel}
            </p>
            <div className="flex gap-1">
              {(["pbr", "pressure", "wireframe"] as SurfaceMode[]).map((mode) => {
                const active = surfaceMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSurfaceMode(mode)}
                    className="cursor-pointer border px-2 py-1 font-mono text-[10px] font-semibold uppercase transition-colors"
                    style={{
                      borderColor: active ? "#e8e8e6" : "rgba(255,255,255,0.2)",
                      backgroundColor: active ? "#e8e8e6" : "transparent",
                      color: active ? "#0a0a0a" : "#c6cad0",
                    }}
                  >
                    {t.modes[mode]}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
