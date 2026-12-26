"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import type { Locale } from "@/content/types";
import { getDictionary } from "@/i18n";
import { generateNaca4, nacaToSvgPath } from "@/lib/naca";
import { buildNacaWingGeometry, createPressureShaderMaterial } from "@/lib/naca3d";
import {
  attachOrbitDrag,
  createCarbonWeaveTexture,
  createStudioEnvironment,
  detectWebGLSupport,
  disposeObject3D,
  getCappedPixelRatio,
  isMobileViewport,
  observeScrollProgress,
  prefersReducedMotion,
} from "@/lib/threeUtils";
import { useWorld } from "../WorldProvider";

type StageMode = "mech" | "it" | "tutor";

const fallbackAirfoil = generateNaca4({ inverted: true, aoaDeg: 8, samples: 48 });
const fallbackPath = nacaToSvgPath(fallbackAirfoil.outline, 420, 180, 32, true);

function roundedRectShape<T extends THREE.Shape | THREE.Path>(
  target: T,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): T {
  target.moveTo(x + r, y);
  target.lineTo(x + w - r, y);
  target.quadraticCurveTo(x + w, y, x + w, y + r);
  target.lineTo(x + w, y + h - r);
  target.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  target.lineTo(x + r, y + h);
  target.quadraticCurveTo(x, y + h, x, y + h - r);
  target.lineTo(x, y + r);
  target.quadraticCurveTo(x, y, x + r, y);
  return target;
}

function createMiniPcbTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#0033ff";
    ctx.fillRect(0, 0, 512, 320);
    ctx.strokeStyle = "rgba(210,228,255,0.68)";
    ctx.lineWidth = 2.5;
    [-80, -40, 0, 40, 80].forEach((off) => {
      ctx.beginPath();
      ctx.moveTo(256, 160 + off * 0.6);
      ctx.lineTo(44, 160 + off);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(256, 160 + off * 0.6);
      ctx.lineTo(468, 160 + off);
      ctx.stroke();
    });
    ctx.strokeStyle = "rgba(255,255,255,0.65)";
    ctx.lineWidth = 2;
    ctx.strokeRect(16, 16, 480, 288);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMiniScreenTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#101217";
    ctx.fillRect(0, 0, 512, 320);
    ctx.fillStyle = "#0033ff";
    ctx.fillRect(0, 0, 512, 42);
    ctx.fillStyle = "#ffffff";
    ctx.font = "700 16px monospace";
    ctx.fillText("MW-CORE // IT ARCH", 20, 26);

    ctx.fillStyle = "#e6e2d6";
    ctx.fillRect(28, 72, 220, 120);
    ctx.fillStyle = "#222630";
    ctx.fillRect(268, 72, 216, 52);
    ctx.fillRect(268, 140, 216, 52);
    ctx.fillStyle = "#ff4d00";
    ctx.fillRect(28, 214, 140, 12);
    ctx.fillStyle = "#4f7cff";
    ctx.fillRect(28, 240, 290, 10);
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.fillRect(28, 264, 210, 10);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 2027 Depth-Sandwich Hero:
 * - z-0: Monumental "MATEUSZ WIEWIÓRA" typography spanning behind the 3D scene
 * - z-10: Frameless transparent alpha WebGL 3D stage overlapping the letterforms
 * - z-20: Discreet floating bio + mode switcher pills + ambient foreground accent
 */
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
    hoveredWorld && hoveredWorld !== "hub" ? hoveredWorld : manualMode;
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
    renderer.toneMappingExposure = 1.15;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.cursor = "grab";
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const env = createStudioEnvironment(renderer);
    scene.environment = env.envMap;

    const camera = new THREE.PerspectiveCamera(35, width / height, 0.1, 60);
    camera.position.set(0, 0.36, 4.95);
    camera.lookAt(0, 0, 0);

    scene.add(new THREE.AmbientLight(0xffffff, 0.5));
    const key = new THREE.DirectionalLight(0xffffff, 2.0);
    key.position.set(4, 5, 5);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xff4d00, 1.35);
    rim.position.set(-4, -2, -2);
    scene.add(rim);
    const cool = new THREE.DirectionalLight(0x4f7cff, 0.9);
    cool.position.set(3, -1, -4);
    scene.add(cool);

    const root = new THREE.Group();
    scene.add(root);

    // ------------------------------------------------------------------
    // 1. MECH GROUP — Centered Open-Tip NACA 4412 Wing + F1 Aero Cp Shader
    // ------------------------------------------------------------------
    const mechGroup = new THREE.Group();
    const wingBuild = buildNacaWingGeometry({
      chord: 2.55,
      span: 1.58,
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
    const streakCount = mobile ? 95 : 210;
    const streakPositions = new Float32Array(streakCount * 3);
    const streakSeeds = new Float32Array(streakCount * 3);
    const streakColors = new Float32Array(streakCount * 3);
    for (let i = 0; i < streakCount; i++) {
      const yBase = ((i % 14) - 6.5) * 0.17;
      const zPos = (Math.random() - 0.5) * 1.5;
      const phase = Math.random();
      streakSeeds[i * 3] = yBase;
      streakSeeds[i * 3 + 1] = zPos;
      streakSeeds[i * 3 + 2] = phase;
      streakPositions[i * 3] = -2.4 + phase * 4.8;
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
      size: mobile ? 0.045 : 0.055,
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    mechGroup.add(new THREE.Points(streakGeo, streakMat));
    mechGroup.rotation.set(-0.34, -0.5, -0.15);
    root.add(mechGroup);

    // ------------------------------------------------------------------
    // 2. IT GROUP — Compact 4-Layer Exploded Engineering Dev-Module
    //    (Unified visual language with /it)
    // ------------------------------------------------------------------
    const itGroup = new THREE.Group();
    const miniAssembly = new THREE.Group();
    itGroup.add(miniAssembly);

    const miniCornerOffsets: [number, number][] = [
      [-1.02, -0.62],
      [1.02, -0.62],
      [1.02, 0.62],
      [-1.02, 0.62],
    ];

    // Baseplate
    const mBase = new THREE.Group();
    const mBaseShape = roundedRectShape(new THREE.Shape(), -1.2, -0.76, 2.4, 1.52, 0.12);
    const mBaseGeo = new THREE.ExtrudeGeometry(mBaseShape, {
      depth: 0.08,
      bevelEnabled: true,
      bevelSegments: 1,
      bevelSize: 0.012,
      bevelThickness: 0.012,
    });
    mBaseGeo.rotateX(-Math.PI / 2);
    const mBaseMat = new THREE.MeshStandardMaterial({
      color: 0x1a1d24,
      metalness: 0.78,
      roughness: 0.3,
    });
    mBase.add(new THREE.Mesh(mBaseGeo, mBaseMat));
    const pinGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.18, 12);
    const pinMat = new THREE.MeshStandardMaterial({ color: 0xd8dde4, metalness: 0.9, roughness: 0.2 });
    miniCornerOffsets.forEach(([sx, sz]) => {
      const p = new THREE.Mesh(pinGeo, pinMat);
      p.position.set(sx, 0.12, sz);
      mBase.add(p);
    });
    miniAssembly.add(mBase);

    // Cobalt PCB
    const mPcb = new THREE.Group();
    const miniPcbTex = createMiniPcbTexture();
    const mPcbMat = new THREE.MeshStandardMaterial({
      map: miniPcbTex,
      roughness: 0.35,
      metalness: 0.25,
    });
    mPcb.add(
      new THREE.Mesh(
        new THREE.BoxGeometry(2.22, 0.042, 1.38),
        [mBaseMat, mBaseMat, mPcbMat, mBaseMat, mBaseMat, mBaseMat]
      )
    );
    const mSoc = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.045, 0.46),
      new THREE.MeshStandardMaterial({ color: 0x0e0f13, metalness: 0.5, roughness: 0.4 })
    );
    mSoc.position.y = 0.04;
    mPcb.add(mSoc);
    miniAssembly.add(mPcb);

    // Aluminum Frame
    const mFrame = new THREE.Group();
    const mFrameShape = roundedRectShape(new THREE.Shape(), -1.22, -0.78, 2.44, 1.56, 0.12);
    mFrameShape.holes.push(roundedRectShape(new THREE.Path(), -1.0, -0.58, 2.0, 1.16, 0.05));
    const mFrameGeo = new THREE.ExtrudeGeometry(mFrameShape, {
      depth: 0.075,
      bevelEnabled: true,
      bevelSegments: 2,
      bevelSize: 0.012,
      bevelThickness: 0.012,
    });
    mFrameGeo.rotateX(-Math.PI / 2);
    const mAluMat = new THREE.MeshStandardMaterial({
      color: 0xe0e5ec,
      metalness: 0.88,
      roughness: 0.22,
    });
    mFrame.add(new THREE.Mesh(mFrameGeo, mAluMat));
    miniAssembly.add(mFrame);

    // Glass Screen
    const mScreen = new THREE.Group();
    const miniScreenTex = createMiniScreenTexture();
    const mScreenMat = new THREE.MeshStandardMaterial({
      map: miniScreenTex,
      roughness: 0.18,
      metalness: 0.1,
      emissive: 0x0a1126,
      emissiveIntensity: 0.28,
    });
    const mScreenPlane = new THREE.Mesh(new THREE.PlaneGeometry(2.04, 1.2), mScreenMat);
    mScreenPlane.rotation.x = -Math.PI / 2;
    mScreen.add(mScreenPlane);
    miniAssembly.add(mScreen);

    // Dashed alignment lines
    const mDatumMat = new THREE.LineDashedMaterial({
      color: 0x93b4ff,
      dashSize: 0.07,
      gapSize: 0.05,
      transparent: true,
      opacity: 0.52,
    });
    const mDatumLines: THREE.Line[] = [];
    miniCornerOffsets.forEach(([sx, sz]) => {
      const geo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(sx, -0.5, sz),
        new THREE.Vector3(sx, 0.5, sz),
      ]);
      const line = new THREE.Line(geo, mDatumMat);
      line.computeLineDistances();
      miniAssembly.add(line);
      mDatumLines.push(line);
    });

    miniAssembly.rotation.set(0.42, -0.44, 0.08);
    itGroup.scale.setScalar(0.001);
    itGroup.visible = false;
    root.add(itGroup);

    // ------------------------------------------------------------------
    // 3. TUTOR GROUP — Clean Opaque Stereometric Icosahedron
    // ------------------------------------------------------------------
    const tutorGroup = new THREE.Group();
    const polyGeo = new THREE.IcosahedronGeometry(1.16, 0);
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
    let hoverX = 0;
    let hoverY = 0;
    let scrollProgress = 0;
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

    const cleanupScroll = observeScrollProgress(host, (p) => {
      scrollProgress = p;
    });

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
      if (!pausedRef.current) elapsed += dt;

      const target = activeModeRef.current;
      const lerpFactor = 1 - Math.exp(-7.5 * dt);
      weights.mech = THREE.MathUtils.lerp(weights.mech, target === "mech" ? 1 : 0, lerpFactor);
      weights.it = THREE.MathUtils.lerp(weights.it, target === "it" ? 1 : 0, lerpFactor);
      weights.tutor = THREE.MathUtils.lerp(weights.tutor, target === "tutor" ? 1 : 0, lerpFactor);

      mechGroup.visible = weights.mech > 0.015;
      itGroup.visible = weights.it > 0.015;
      tutorGroup.visible = weights.tutor > 0.015;

      mechGroup.scale.setScalar(Math.max(0.001, weights.mech * 1.06));
      itGroup.scale.setScalar(Math.max(0.001, weights.it * 1.08));
      tutorGroup.scale.setScalar(Math.max(0.001, weights.tutor * 1.04));

      const wf = wireframeRef.current;
      wingMesh.material = wf ? wingCarbonMat : wingCpMat;
      wingCarbonMat.wireframe = wf;
      wingWireOverlay.visible = wf;
      wingCpMat.uniforms.uTime.value = elapsed;
      polyMat.wireframe = wf;
      mAluMat.wireframe = wf;

      yawOffset = THREE.MathUtils.lerp(
        yawOffset,
        targetYaw + hoverX * 0.25 + scrollProgress * 0.34,
        1 - Math.exp(-6 * dt)
      );
      pitchOffset = THREE.MathUtils.lerp(
        pitchOffset,
        targetPitch + hoverY * 0.14 + scrollProgress * 0.14,
        1 - Math.exp(-6 * dt)
      );
      root.rotation.y = yawOffset + Math.sin(elapsed * 0.35) * 0.08;
      root.rotation.x = pitchOffset;

      if (mechGroup.visible) {
        const dynAoa = THREE.MathUtils.clamp(9.5 + hoverY * 5.0 + scrollProgress * 3.5, 2, 18);
        wingCpMat.uniforms.uAoa.value = dynAoa;
        wingHolder.rotation.z = THREE.MathUtils.lerp(
          wingHolder.rotation.z,
          ((dynAoa - 9.5) * Math.PI) / 180,
          0.09
        );

        const posAttr = streakGeo.getAttribute("position") as THREE.BufferAttribute;
        for (let i = 0; i < streakCount; i++) {
          const yBase = streakSeeds[i * 3];
          const zPos = streakSeeds[i * 3 + 1];
          const phase = (streakSeeds[i * 3 + 2] + elapsed * 0.38) % 1;
          const x = -2.4 + phase * 4.8;
          const influence = Math.exp(-Math.pow(x / 1.15, 2));
          const deflection = (yBase < 0 ? -0.28 : 0.14) * influence;
          const wakeOsc = x > 0.85 ? Math.sin(x * 5 - elapsed * 5 + i) * 0.045 : 0;
          posAttr.setXYZ(i, x, yBase + deflection + wakeOsc, zPos);
        }
        posAttr.needsUpdate = true;
      }

      if (itGroup.visible) {
        const exp = 0.46 + 0.18 * Math.sin(elapsed * 1.4) + Math.abs(hoverY) * 0.24 + Math.max(0, scrollProgress) * 0.2;
        mBase.position.y = -0.62 * exp;
        mPcb.position.y = -0.2 * exp;
        mFrame.position.y = 0.22 * exp;
        mScreen.position.y = 0.64 * exp;
        mDatumLines.forEach((line, i) => {
          const [sx, sz] = miniCornerOffsets[i];
          const posAttr = line.geometry.getAttribute("position") as THREE.BufferAttribute;
          posAttr.setXYZ(0, sx, mBase.position.y, sz);
          posAttr.setXYZ(1, sx, mScreen.position.y, sz);
          posAttr.needsUpdate = true;
          line.computeLineDistances();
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
      cleanupScroll();
      timer.dispose();
      miniPcbTex.dispose();
      miniScreenTex.dispose();
      wingCpMat.dispose();
      wingCarbonMat.dispose();
      disposeObject3D(root);
      env.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, []);

  const haloColor =
    activeMode === "mech"
      ? "rgba(255,77,0,0.16)"
      : activeMode === "it"
        ? "rgba(0,51,255,0.2)"
        : "rgba(248,246,240,0.12)";

  return (
    <section className="relative w-full pb-8 pt-2 sm:pb-10 lg:pb-12">
      {/* Depth-Sandwich Stage */}
      <div className="relative flex min-h-[300px] w-full items-center justify-center sm:min-h-[390px] lg:min-h-[450px]">
        {/* Ambient radial light halo bleeding behind 3D model & letters */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-colors duration-500"
          style={{
            background: `radial-gradient(ellipse 52% 58% at 50% 48%, ${haloColor} 0%, rgba(10,10,10,0) 74%)`,
          }}
        />

        {/* Layer 0 (BEHIND 3D): Monumental Full-Width Typography */}
        <div className="pointer-events-none relative z-0 flex w-full select-none flex-col items-center justify-center text-center">
          <h1
            className="bg-gradient-to-b from-white via-[#dedede] to-[#686868] bg-clip-text text-[clamp(3.15rem,11.6vw,10.2rem)] font-black leading-[0.84] tracking-[-0.04em] uppercase text-transparent"
            style={{ fontFamily: "var(--font-archivo), sans-serif" }}
          >
            Mateusz
            <br />
            Wiewióra
          </h1>
        </div>

        {/* Layer 1 (IN FRONT OF LETTERS): Frameless Transparent Alpha 3D Sculpture */}
        <div className="absolute inset-0 z-10 h-full w-full">
          <div ref={hostRef} className="h-full w-full" />

          {(!ready || fallbackMode) && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6">
              <svg
                viewBox="0 0 420 180"
                className="h-auto w-full max-w-[380px]"
                role="img"
                aria-label={dict.hub.stage.fallbackCaption}
              >
                <path
                  d={fallbackPath}
                  fill="rgba(255,77,0,0.22)"
                  stroke="#ff4d00"
                  strokeWidth="2.2"
                />
              </svg>
            </div>
          )}
        </div>
      </div>

      {/* Layer 2: Minimal Bottom HUD Bar (1-line bio + floating mode pills) */}
      <div className="relative z-20 mt-2 flex flex-col gap-4 border-t border-white/15 pt-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-xl">
          <p className="inline-flex items-center gap-2 font-mono text-[10px] tracking-[0.1em] uppercase text-[#a8a8a8]">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#4ade80]" aria-hidden="true" />
            {dict.hub.status}
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-[#cfcfcf]">
            {dict.hub.intro}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(["mech", "it", "tutor"] as StageMode[]).map((mode) => {
            const isActive = activeMode === mode;
            const modeAccent =
              mode === "mech" ? "#ff4d00" : mode === "it" ? "#0033ff" : "#f8f6f0";
            const modeText =
              mode === "tutor" && isActive ? "#0a0a0a" : isActive ? "#ffffff" : "#b8b8b8";
            return (
              <button
                key={mode}
                type="button"
                aria-pressed={isActive}
                onClick={() => setManualMode(mode)}
                className="cursor-pointer border px-2.5 py-1 font-mono text-[10px] font-semibold uppercase backdrop-blur-md transition-colors"
                style={{
                  borderColor: isActive ? modeAccent : "rgba(255,255,255,0.18)",
                  backgroundColor: isActive ? modeAccent : "rgba(18,18,18,0.62)",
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
                  backgroundColor: wireframe ? "#ff4d00" : "rgba(18,18,18,0.62)",
                  color: wireframe ? "#0a0a0a" : "#d4d4d4",
                }}
              >
                {wireframe ? dict.hub.stage.wireframeOn : dict.hub.stage.wireframeOff}
              </button>
              <button
                type="button"
                aria-label={paused ? dict.hub.stage.playLabel : dict.hub.stage.pauseLabel}
                onClick={() => setPaused((v) => !v)}
                className="cursor-pointer border border-white/18 bg-[#121212]/62 px-2 py-1 font-mono text-[10px] text-[#d4d4d4] backdrop-blur-md transition-colors hover:border-white/50 hover:text-white"
              >
                {paused ? "▶" : "❚❚"}
              </button>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
