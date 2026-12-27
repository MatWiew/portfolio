"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type * as THREE from "three";
import { airfoilVariants } from "@/content/airfoil/data";
import type { Locale } from "@/content/types";
import { getDictionary } from "@/i18n";
import { generateNaca4, nacaToSvgPath } from "@/lib/naca";
import { interpolateAirfoilTelemetry } from "@/lib/telemetry";
import { useSceneRuntime } from "./useSceneRuntime";

type SurfaceMode = "pbr" | "pressure" | "wireframe";

const fallback0 = generateNaca4({ inverted: true, aoaDeg: 0, samples: 56 });
const fallback20 = generateNaca4({ inverted: true, aoaDeg: 20, samples: 56 });
const fPath0 = nacaToSvgPath(fallback0.outline, 680, 260, 48, true);
const fPath20 = nacaToSvgPath(fallback20.outline, 680, 260, 48, true);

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
  const [aoa, setAoa] = useState(10);
  const [velocity, setVelocity] = useState<30 | 60>(30);
  const [surfaceMode, setSurfaceMode] = useState<SurfaceMode>("pressure");
  const [paused, setPaused] = useState(false);
  const { runtime, ready, setReady, setFailed } = useSceneRuntime(hostRef);
  const fallbackMode = !runtime;

  const aoaRef = useRef(aoa);
  const velRef = useRef(velocity);
  const modeRef = useRef(surfaceMode);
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

  const profile = useMemo(() => nacaToSvgPath(
    generateNaca4({ inverted: true, aoaDeg: aoa, samples: 56 }).outline, 680, 260, 48, true
  ), [aoa]);

  const telemetry = useMemo(
    () => interpolateAirfoilTelemetry(aoa, velocity),
    [aoa, velocity]
  );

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
    const env = createStudioEnvironment(renderer);
    scene.environment = env.envMap;

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 80);
    camera.position.set(0.16, -0.22, compact ? 5.3 : 5.05);
    camera.lookAt(0, 0.03, 0);

    scene.add(new THREE.AmbientLight(0xffffff, 0.45));
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.9);
    keyLight.position.set(4, 6, 5);
    scene.add(keyLight);
    const underLight = new THREE.DirectionalLight(0xff4d00, 1.25);
    underLight.position.set(-1, -4, 1);
    scene.add(underLight);
    const rimLight = new THREE.DirectionalLight(0x60a5fa, 0.8);
    rimLight.position.set(-5, 2, -4);
    scene.add(rimLight);

    const root = new THREE.Group();
    scene.add(root);

    // Subtle ground reference plane blending transparently into page .cad-grid
    const grid = new THREE.GridHelper(13, 26, 0x454d59, 0x2a303a);
    grid.position.y = -1.65;
    const gridMats = Array.isArray(grid.material) ? grid.material : [grid.material];
    gridMats.forEach((m) => {
      m.transparent = true;
      m.opacity = 0.15;
    });
    root.add(grid);

    // Wing pivot at quarter chord (x = 0), centered in frame
    const wingPivot = new THREE.Group();
    wingPivot.position.set(-0.65, 0.0, 0);
    root.add(wingPivot);

    const wingBuild = buildNacaWingGeometry({
      chord: 2.65,
      span: 1.78,
      samples: 72,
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
    const cpMat = createPressureShaderMaterial(wingBuild.chordLength);
    const wireSurfaceMat = new THREE.MeshBasicMaterial({
      color: 0x1a1e24,
      transparent: true,
      opacity: 0.42,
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

    // Flush quarter-chord pitch axle
    const axleGeo = new THREE.CylinderGeometry(0.036, 0.036, wingBuild.span + 0.04, 16);
    axleGeo.rotateX(Math.PI / 2);
    const axle = new THREE.Mesh(
      axleGeo,
      new THREE.MeshStandardMaterial({ color: 0xff4d00, metalness: 0.5, roughness: 0.35 })
    );
    wingPivot.add(axle);

    // Clean wingtip contour loops
    const tipProfile = generateNaca4({
      m: 0.04,
      p: 0.4,
      t: 0.12,
      samples: 72,
      inverted: true,
      aoaDeg: 0,
    }).outline;
    const tipOutlineMat = new THREE.LineBasicMaterial({
      color: 0xff4d00,
      transparent: true,
      opacity: 0.85,
    });
    const halfSpan = wingBuild.span / 2 + 0.017;
    [-halfSpan, halfSpan].forEach((zPos) => {
      const tipPts = tipProfile.map(
        (pt) => new THREE.Vector3((pt.x - 0.25) * wingBuild.chordLength, pt.y * wingBuild.chordLength, zPos)
      );
      wingPivot.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(tipPts), tipOutlineMat));
    });

    // Live 3D streamlines extending seamlessly across viewport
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
      const z0 = -0.64 + (s / (sliceCount - 1)) * 1.28;
      for (let r = 0; r < rowCount; r++) {
        const frac = r / (rowCount - 1);
        const y0 = -1.16 + frac * 2.32;
        const pts = new Float32Array(segs * 3);
        const colors = new Float32Array(segs * 3);
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.BufferAttribute(pts, 3));
        geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
        const mat = new THREE.LineBasicMaterial({
          vertexColors: true,
          transparent: true,
          opacity: 0.68,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const line = new THREE.Line(geo, mat);
        root.add(line);
        streamlines.push({ line, y0, z0, geo, mat, phase: r * 0.43 + s * 1.1 });
      }
    }

    // Floating tracer particles
    const pCount = mobile ? 100 : 220;
    const pPos = new Float32Array(pCount * 3);
    const pSeed = new Float32Array(pCount * 3);
    const pCol = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      const y0 = (Math.random() - 0.5) * 2.3;
      const z0 = (Math.random() - 0.5) * 1.5;
      const u = Math.random();
      pSeed[i * 3] = y0;
      pSeed[i * 3 + 1] = z0;
      pSeed[i * 3 + 2] = u;
      pPos[i * 3] = -4.2 + u * 8.4;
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
      size: mobile ? 0.042 : 0.052,
      vertexColors: true,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    root.add(new THREE.Points(pGeo, pMat));

    // Orbit + Scroll choreography (angled slightly upward to showcase inverted wing suction underside!)
    let yaw = -0.36;
    let pitch = -0.18;
    let targetYaw = -0.36;
    let targetPitch = -0.18;
    let scrollProgress = 0;

    resetViewRef.current = () => {
      targetYaw = -0.36;
      targetPitch = -0.18;
    };

    const cleanupDrag = attachOrbitDrag(renderer.domElement, (dx, dy) => {
      targetYaw += dx * 0.007;
      targetPitch = THREE.MathUtils.clamp(targetPitch + dy * 0.005, -0.5, 0.72);
    });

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

    const tmpC = new THREE.Color();
    const slowCol = new THREE.Color(0x1e66eb);
    const midCol = new THREE.Color(0xbce7f5);
    const fastCol = new THREE.Color(0xff4505);
    const hotCol = new THREE.Color(0xfff2ad);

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
      const wingCenterY = -0.35 * Math.sin(aoaRad) * (1 + Math.max(0, x + 0.65) * 0.28);
      const dy = y0 - wingCenterY;
      const repelRadius = 0.42 + 0.22 * (aoaDeg / 20);
      const bodyPush =
        Math.exp(-Math.pow(dy / repelRadius, 2)) *
        Math.sign(dy === 0 ? -1 : dy) *
        (0.28 + 0.14 * (aoaDeg / 10)) *
        envelope;
      const upwash =
        wakeMask *
        (0.22 + 0.48 * (aoaDeg / 20)) *
        (1 - stall * 0.45) *
        Math.exp(-Math.pow(y0 / 1.35, 2));
      const inWakeZone =
        THREE.MathUtils.smoothstep(x, 0.0, 1.35) *
        Math.exp(-Math.pow((y0 - (wingCenterY - 0.18)) / 0.85, 2));
      const vortex =
        inWakeZone *
        stall *
        (Math.sin(x * 3.8 - t * 6.5 + seed) * 0.32 +
          Math.cos(x * 7.1 - t * 9.0 + seed * 1.7) * 0.12);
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
      if (!pausedRef.current) elapsed += dt;

      const targetAoa = aoaRef.current;
      const vel = velRef.current;
      const mode = modeRef.current;
      smoothedAoa = THREE.MathUtils.lerp(smoothedAoa, targetAoa, 1 - Math.exp(-9 * dt));
      const stall = THREE.MathUtils.smoothstep(smoothedAoa, 13.5, 19.5);

      wingPivot.rotation.z = (smoothedAoa * Math.PI) / 180;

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

      yaw = THREE.MathUtils.lerp(yaw, targetYaw + scrollProgress * 0.18, 1 - Math.exp(-7 * dt));
      pitch = THREE.MathUtils.lerp(pitch, targetPitch + scrollProgress * 0.09, 1 - Math.exp(-7 * dt));
      root.rotation.y = yaw;
      root.rotation.x = pitch;

      const velFactor = vel === 60 ? 1.8 : 1.0;
      for (let i = 0; i < streamlines.length; i++) {
        const s = streamlines[i];
        const pos = s.geo.getAttribute("position") as THREE.BufferAttribute;
        const col = s.geo.getAttribute("color") as THREE.BufferAttribute;
        for (let k = 0; k < segs; k++) {
          const frac = k / (segs - 1);
          const x = -4.2 + frac * 8.4;
          const res = evalFlowPoint(x, s.y0, smoothedAoa, stall, elapsed * velFactor, s.phase);
          pos.setXYZ(k, x, res.y, s.z0);
          // Smoothly fade streamlines out at left/right ends so no hard clipping edges appear!
          const endFade = Math.sin(frac * Math.PI);
          const pulse = (0.72 + 0.28 * Math.sin(frac * 14 - elapsed * 6.0 * velFactor + s.phase)) * Math.pow(endFade, 0.45);
          if (res.speedNorm < 0.35) tmpC.copy(slowCol).lerp(midCol, res.speedNorm / 0.35);
          else if (res.speedNorm < 0.72) tmpC.copy(midCol).lerp(fastCol, (res.speedNorm - 0.35) / 0.37);
          else tmpC.copy(fastCol).lerp(hotCol, (res.speedNorm - 0.72) / 0.28);
          col.setXYZ(k, tmpC.r * pulse, tmpC.g * pulse, tmpC.b * pulse);
        }
        pos.needsUpdate = true;
        col.needsUpdate = true;
      }

      const pp = pGeo.getAttribute("position") as THREE.BufferAttribute;
      const pc = pGeo.getAttribute("color") as THREE.BufferAttribute;
      for (let i = 0; i < pCount; i++) {
        const y0 = pSeed[i * 3];
        const z0 = pSeed[i * 3 + 1];
        const u = (pSeed[i * 3 + 2] + elapsed * 0.24 * velFactor) % 1;
        const x = -4.2 + u * 8.4;
        const endFade = Math.pow(Math.sin(u * Math.PI), 0.4);
        const res = evalFlowPoint(x, y0, smoothedAoa, stall, elapsed * velFactor, i * 0.13);
        pp.setXYZ(i, x, res.y, z0);
        if (res.speedNorm > 0.68) tmpC.copy(fastCol).lerp(hotCol, (res.speedNorm - 0.68) / 0.32);
        else if (res.speedNorm < 0.3) tmpC.copy(slowCol);
        else tmpC.copy(midCol);
        pc.setXYZ(i, tmpC.r * endFade, tmpC.g * endFade, tmpC.b * endFade);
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
      cleanupScroll();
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
  }, [compact, runtime, setFailed, setReady]);

  const applyPreset = (id: "v1" | "v2" | "v3" | "v4") => {
    const preset = airfoilVariants.find((v) => v.id === id);
    if (!preset) return;
    setAoa(preset.aoaDeg);
    setVelocity(preset.velocityMs as 30 | 60);
  };

  return (
    <div className="relative w-full">
      {/* Frameless alpha WebGL Viewport living directly on the page's CAD grid */}
      <div
        className={`relative w-full ${compact ? "h-[300px] sm:h-[360px]" : "h-[360px] sm:h-[460px]"}`}
      >
        <div ref={hostRef} className="h-full w-full" />

        {(!ready || fallbackMode) && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-4">
            <svg role="img" aria-label={`NACA 4412 · ${aoa}° · ${velocity} m/s`} viewBox="0 0 680 260" className="h-auto w-full max-w-[640px]">
              <path d={fPath20} fill="rgba(250,204,21,0.06)" stroke="#facc15" strokeWidth="1.2" strokeDasharray="4 4" />
              <path d={fPath0} fill="rgba(232,232,230,0.08)" stroke="#e8e8e6" strokeWidth="1.6" />
              <path d={profile} fill="rgba(255,77,0,0.18)" stroke="#ff4d00" strokeWidth="2.4" />
            </svg>
          </div>
        )}

        {/* Top-left minimal F1 Spectral Cp color legend */}
        {!fallbackMode && surfaceMode === "pressure" && (
          <div className="pointer-events-none absolute left-0 top-2 flex items-center gap-2 border border-white/12 bg-[#0d0f13]/68 px-2.5 py-1.5 font-mono text-[10px] text-[#d6dce5] backdrop-blur-md">
            <span className="text-[#9ea4ac]">Cp</span>
            <span>+1.0</span>
            <span
              className="block h-2 w-24 sm:w-28"
              style={{
                background:
                  "linear-gradient(90deg, #081c70 0%, #1057d1 20%, #1abde0 42%, #f58f14 64%, #ff4505 84%, #fff2ad 100%)",
              }}
              aria-hidden="true"
            />
            <span>-3.2</span>
          </div>
        )}

        {/* Top-right floating glass telemetry strip */}
        <div className="pointer-events-none absolute right-0 top-2 flex flex-wrap items-center justify-end gap-3 border border-white/12 bg-[#0d0f13]/68 px-3 py-1.5 font-mono text-[10px] backdrop-blur-md sm:gap-4 sm:text-[11px]">
          {telemetry.isStalled && (
            <span className="inline-flex items-center gap-1.5 font-semibold uppercase text-[#facc15]">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#facc15]" />
              {locale === "pl" ? "Przeciągnięcie" : "Stall"}
            </span>
          )}
          <div>
            <span className="mr-1.5 text-[9px] text-[#9ea4ac]">F_L</span>
            <span className="font-bold text-[#ff4d00]">{telemetry.downforceN.toFixed(0)} N</span>
          </div>
          <div>
            <span className="mr-1.5 text-[9px] text-[#9ea4ac]">F_D</span>
            <span className="font-semibold text-[#e8e8e6]">{telemetry.dragN.toFixed(1)} N</span>
          </div>
          <div className="hidden sm:block">
            <span className="mr-1.5 text-[9px] text-[#9ea4ac]">C_L</span>
            <span className="font-semibold text-[#e8e8e6]">{telemetry.cl.toFixed(3)}</span>
          </div>
          <div className="hidden sm:block">
            <span className="mr-1.5 text-[9px] text-[#9ea4ac]">L/D</span>
            <span className="font-semibold text-[#e8e8e6]">{telemetry.ld.toFixed(1)}</span>
          </div>
        </div>
      </div>

      {/* Minimal Floating Glass HUD Dock */}
      <div className="mx-auto mt-2 flex max-w-5xl flex-wrap items-center justify-between gap-x-5 gap-y-3 border border-white/12 bg-[#0d0f13]/72 px-3.5 py-2.5 backdrop-blur-md">
        {/* V1–V4 Magnetic Fluent Presets */}
        <div className="flex flex-wrap items-center gap-1">
          {airfoilVariants.map((v) => {
            const active = telemetry.matchedVariant?.id === v.id;
            return (
              <button
                key={v.id}
                type="button"
                aria-pressed={active}
                onClick={() => applyPreset(v.id)}
                className="cursor-pointer border px-2 py-1 font-mono text-[10px] font-semibold uppercase transition-colors"
                style={{
                  borderColor: active ? v.color : "rgba(255,255,255,0.16)",
                  backgroundColor: active ? v.color : "transparent",
                  color: active ? "#0a0a0a" : "#c6cad0",
                }}
              >
                {v.id.toUpperCase()} {v.aoaDeg}°
              </button>
            );
          })}
        </div>

        {/* Continuous AoA Slider */}
        <div className="flex min-w-[155px] flex-1 items-center gap-2.5 sm:max-w-[220px]">
          <label htmlFor="aero-aoa-slider" className="shrink-0 font-mono text-[10px] uppercase text-[#9ea4ac]">
            AoA
          </label>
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
          <span className="w-9 shrink-0 text-right font-mono text-[10px] font-bold text-[#ff4d00]">
            {aoa.toFixed(0)}°
          </span>
        </div>

        {/* Velocity, Surface Shader & Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex gap-1">
            {([30, 60] as const).map((v) => {
              const active = velocity === v;
              return (
                <button
                  key={v}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setVelocity(v)}
                  className="cursor-pointer border px-2 py-1 font-mono text-[10px] font-semibold transition-colors"
                  style={{
                    borderColor: active ? "#ff4d00" : "rgba(255,255,255,0.14)",
                    backgroundColor: active ? "#ff4d00" : "transparent",
                    color: active ? "#0a0a0a" : "#c6cad0",
                  }}
                >
                  {v}
                </button>
              );
            })}
            <span className="self-center pl-0.5 font-mono text-[9px] text-[#9ea4ac]">m/s</span>
          </div>

          <div hidden={fallbackMode} className="flex gap-1 border-l border-white/12 pl-2">
            {(["pressure", "pbr", "wireframe"] as SurfaceMode[]).map((mode) => {
              const active = surfaceMode === mode;
              const shortText =
                mode === "pressure"
                  ? "Cp"
                  : mode === "pbr"
                    ? locale === "pl"
                      ? "Karbon"
                      : "Carbon"
                    : locale === "pl"
                      ? "Siatka"
                      : "Mesh";
              return (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSurfaceMode(mode)}
                  className="cursor-pointer border px-2 py-1 font-mono text-[10px] font-semibold uppercase transition-colors"
                  style={{
                    borderColor: active ? "#e8e8e6" : "rgba(255,255,255,0.14)",
                    backgroundColor: active ? "#e8e8e6" : "transparent",
                    color: active ? "#0a0a0a" : "#c6cad0",
                  }}
                >
                  {shortText}
                </button>
              );
            })}
          </div>

          {!fallbackMode && (
            <div className="flex gap-1 border-l border-white/12 pl-2">
              <button
                type="button"
                title={t.resetView}
                aria-label={t.resetView}
                onClick={() => resetViewRef.current()}
                className="cursor-pointer border border-white/14 px-2 py-1 font-mono text-[10px] text-[#c6cad0] transition-colors hover:border-[#ff4d00] hover:text-[#ff4d00]"
              >
                ↺
              </button>
              <button
                type="button"
                aria-label={paused ? t.playLabel : t.pauseLabel}
                onClick={() => setPaused((v) => !v)}
                className="cursor-pointer border border-white/14 px-2 py-1 font-mono text-[10px] text-[#c6cad0] transition-colors hover:border-[#ff4d00] hover:text-[#ff4d00]"
              >
                {paused ? "▶" : "❚❚"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
