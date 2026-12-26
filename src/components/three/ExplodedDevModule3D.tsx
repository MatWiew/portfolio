"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { itProjects } from "@/content/itProjects";
import type { ItProject, Locale } from "@/content/types";
import {
  attachOrbitDrag,
  createContactShadowTexture,
  createStudioEnvironment,
  detectWebGLSupport,
  disposeObject3D,
  getCappedPixelRatio,
  observeScrollProgress,
  prefersReducedMotion,
} from "@/lib/threeUtils";

/**
 * Helper to draw a rounded rectangle path on a THREE.Shape or THREE.Path.
 */
function roundedRectPath<T extends THREE.Shape | THREE.Path>(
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

/**
 * Procedural high-res cobalt #0033ff PCB trace texture (Teenage Engineering / CAD aesthetic).
 */
function createCobaltPcbTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 640;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#0033ff";
    ctx.fillRect(0, 0, w, h);

    // Subtle silkscreen coordinate grid
    ctx.strokeStyle = "rgba(255,255,255,0.08)";
    ctx.lineWidth = 1;
    for (let x = 32; x < w; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 32; y < h; y += 48) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Copper / silver routing buses radiating from central SoC
    ctx.strokeStyle = "rgba(210,226,255,0.65)";
    ctx.lineWidth = 3;
    const cx = w / 2;
    const cy = h / 2;
    const traceOffsets = [-180, -135, -90, -45, 0, 45, 90, 135, 180];
    traceOffsets.forEach((off, i) => {
      // Left bus
      ctx.beginPath();
      ctx.moveTo(cx - 110, cy + off * 0.55);
      ctx.lineTo(cx - 210 - (i % 2) * 28, cy + off * 0.55);
      ctx.lineTo(cx - 290 - (i % 3) * 18, cy + off * 1.15);
      ctx.lineTo(74, cy + off * 1.15);
      ctx.stroke();

      // Right bus
      ctx.beginPath();
      ctx.moveTo(cx + 110, cy + off * 0.55);
      ctx.lineTo(cx + 210 + (i % 2) * 28, cy + off * 0.55);
      ctx.lineTo(cx + 290 + (i % 3) * 18, cy + off * 1.15);
      ctx.lineTo(w - 74, cy + off * 1.15);
      ctx.stroke();
    });

    // Top / Bottom differential pairs
    [-110, -55, 0, 55, 110].forEach((off) => {
      ctx.beginPath();
      ctx.moveTo(cx + off, cy - 108);
      ctx.lineTo(cx + off, 60);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx + off, cy + 108);
      ctx.lineTo(cx + off, h - 60);
      ctx.stroke();
    });

    // Gold plated vias & edge test pads
    ctx.fillStyle = "#f2d28b";
    traceOffsets.forEach((off) => {
      [74, w - 74].forEach((vx) => {
        ctx.beginPath();
        ctx.arc(vx, cy + off * 1.15, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#001fa3";
        ctx.beginPath();
        ctx.arc(vx, cy + off * 1.15, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#f2d28b";
      });
    });

    // Crisp silkscreen outline & labels
    ctx.strokeStyle = "rgba(255,255,255,0.75)";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(26, 26, w - 52, h - 52);

    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.font = "700 22px monospace";
    ctx.fillText("MW-CORE // REV 2.7", 52, 64);
    ctx.font = "600 16px monospace";
    ctx.fillText("PCB-01 · COBALT FR4", w - 248, 64);
    ctx.fillText("4-LAYER ASSY", 52, h - 46);
    ctx.fillText("KRAKOW / AGH", w - 180, h - 46);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Generates crisp procedural 1024×640 screen textures for projects without static PNG screenshots
 * (and instant placeholder screens while real PNGs finish loading).
 */
function createProjectScreenCanvasTexture(
  project: ItProject,
  locale: Locale
): THREE.CanvasTexture {
  const w = 1024;
  const h = 640;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    if (project.slug === "mictopc") {
      // Crisp audio routing schematic / waveform display
      ctx.fillStyle = "#0b0e14";
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = "rgba(79,124,255,0.22)";
      ctx.lineWidth = 1.5;
      for (let x = 0; x < w; x += 48) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 0; y < h; y += 48) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      // Live audio waveform bar cluster
      const barCount = 46;
      const startX = 112;
      const spanW = w - 224;
      for (let i = 0; i < barCount; i++) {
        const u = i / (barCount - 1);
        const env = Math.sin(u * Math.PI);
        const amp = (0.28 + 0.72 * Math.abs(Math.sin(i * 0.62) * Math.cos(i * 0.27))) * env;
        const bh = Math.max(18, amp * 230);
        const bx = startX + u * spanW;
        ctx.fillStyle = i % 5 === 0 ? "#ff4d00" : "#4f7cff";
        ctx.fillRect(bx - 6, h * 0.54 - bh / 2, 12, bh);
      }

      ctx.fillStyle = "#93b4ff";
      ctx.font = "700 22px monospace";
      ctx.fillText("ANDROID → WI-FI → C# → VB-CABLE", 64, 88);
      ctx.fillStyle = "#f2f2f2";
      ctx.font = "900 72px sans-serif";
      ctx.fillText("MicToPC", 64, 174);
      ctx.fillStyle = "#9ea4ac";
      ctx.font = "600 20px monospace";
      ctx.fillText("ZERO DRIVERS · 48 kHz STREAM", 64, h - 68);
    } else if (project.slug === "mr-pharmaceuticals") {
      // Minimal corporate Portugal internship UI card
      ctx.fillStyle = "#f4f1e8";
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = "#0e0e0e";
      ctx.fillRect(0, 0, w, 72);
      ctx.fillStyle = "#f4f1e8";
      ctx.font = "700 22px monospace";
      ctx.fillText("MRPHARMACEUTICALS.PT", 48, 44);
      ctx.fillStyle = "#0033ff";
      ctx.fillText("COIMBRA · PT · 2025", w - 310, 44);

      ctx.fillStyle = "#0e0e0e";
      ctx.font = "900 66px sans-serif";
      ctx.fillText("MR Pharmaceuticals", 48, 224);

      ctx.fillStyle = "#383630";
      ctx.font = "500 28px sans-serif";
      ctx.fillText(
        locale === "pl"
          ? "Migracja Joomla · WordPress · JS E-commerce"
          : "Joomla Migration · WordPress · JS E-commerce",
        48,
        286
      );

      // 3 crisp capability blocks
      const labels = ["JS / UI FIXES", "JOOMLA UPGRADE", "WP REBUILD"];
      labels.forEach((lbl, idx) => {
        const bx = 48 + idx * 314;
        ctx.fillStyle = idx === 2 ? "#0033ff" : "#e6e2d6";
        ctx.fillRect(bx, 376, 294, 176);
        ctx.strokeStyle = "#0e0e0e";
        ctx.lineWidth = 4;
        ctx.strokeRect(bx, 376, 294, 176);
        ctx.fillStyle = idx === 2 ? "#ffffff" : "#0e0e0e";
        ctx.font = "700 22px monospace";
        ctx.fillText(lbl, bx + 24, 474);
      });
    } else {
      // Crisp immediate fallback while static PNG screenshot loads
      ctx.fillStyle = project.slug === "klub-szachowy-c4" ? "#111317" : "#f4f1e8";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = project.slug === "klub-szachowy-c4" ? "#f2f2f2" : "#0e0e0e";
      ctx.font = "900 64px sans-serif";
      ctx.fillText(project.title[locale], 56, h * 0.5);
      ctx.fillStyle = "#0033ff";
      ctx.font = "700 22px monospace";
      ctx.fillText(project.tags.slice(0, 4).join(" · "), 56, h * 0.5 + 56);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function ExplodedDevModule3D({
  locale,
  activeProject,
}: {
  locale: Locale;
  activeProject: ItProject;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [fallbackMode, setFallbackMode] = useState(false);

  const activeSlugRef = useRef(activeProject.slug);
  const localeRef = useRef(locale);
  const triggerSwapRef = useRef<((slug: string) => void) | null>(null);

  useEffect(() => {
    localeRef.current = locale;
  }, [locale]);

  useEffect(() => {
    if (activeSlugRef.current !== activeProject.slug) {
      activeSlugRef.current = activeProject.slug;
      triggerSwapRef.current?.(activeProject.slug);
    }
  }, [activeProject.slug]);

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
    const env = createStudioEnvironment(renderer, 0.05);
    scene.environment = env.envMap;

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 40);
    camera.position.set(0, 0.55, 6.2);
    camera.lookAt(0, -0.05, 0);

    // Balanced studio lighting tailored for pale #e6e2d6 surface
    scene.add(new THREE.AmbientLight(0xffffff, 0.55));
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.9);
    keyLight.position.set(4.5, 6, 5);
    scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight(0xcfe0ff, 0.9);
    fillLight.position.set(-4, 2.5, 2.5);
    scene.add(fillLight);
    const cobaltRim = new THREE.DirectionalLight(0x0033ff, 1.35);
    cobaltRim.position.set(-3, -3, -4);
    scene.add(cobaltRim);

    const root = new THREE.Group();
    root.position.set(0, 0.04, 0);
    scene.add(root);

    // Soft grounded contact shadow hovering below the exploded stack
    const shadowTex = createContactShadowTexture("rgba(14,14,14,0.32)");
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4, 2.9),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -1.48;
    root.add(shadowPlane);

    const assembly = new THREE.Group();
    root.add(assembly);

    const cornerOffsets: [number, number][] = [
      [-1.24, -0.74],
      [1.24, -0.74],
      [1.24, 0.74],
      [-1.24, 0.74],
    ];

    // ------------------------------------------------------------------
    // LAYER 4: Matte Obsidian CNC Heatsink Baseplate + Fins + Standoffs
    // ------------------------------------------------------------------
    const layerBase = new THREE.Group();
    const baseMat = new THREE.MeshStandardMaterial({
      color: 0x16181d,
      metalness: 0.72,
      roughness: 0.36,
    });
    const baseShape = roundedRectPath(new THREE.Shape(), -1.45, -0.93, 2.9, 1.86, 0.14);
    const baseGeo = new THREE.ExtrudeGeometry(baseShape, {
      depth: 0.1,
      bevelEnabled: true,
      bevelSegments: 2,
      bevelSize: 0.014,
      bevelThickness: 0.014,
    });
    baseGeo.rotateX(-Math.PI / 2);
    const baseMesh = new THREE.Mesh(baseGeo, baseMat);
    baseMesh.position.y = -0.05;
    layerBase.add(baseMesh);

    // 7 Machined cooling fins on bottom
    const finGeo = new THREE.BoxGeometry(2.45, 0.06, 0.055);
    const finMat = new THREE.MeshStandardMaterial({
      color: 0x22262e,
      metalness: 0.8,
      roughness: 0.28,
    });
    for (let i = 0; i < 7; i++) {
      const fin = new THREE.Mesh(finGeo, finMat);
      fin.position.set(0, -0.09, -0.66 + i * 0.22);
      layerBase.add(fin);
    }

    // 4 Corner turned-steel standoff pins
    const standoffGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.24, 16);
    const steelMat = new THREE.MeshStandardMaterial({
      color: 0xd4dae2,
      metalness: 0.92,
      roughness: 0.18,
    });
    cornerOffsets.forEach(([sx, sz]) => {
      const pin = new THREE.Mesh(standoffGeo, steelMat);
      pin.position.set(sx, 0.13, sz);
      layerBase.add(pin);
    });
    assembly.add(layerBase);

    // ------------------------------------------------------------------
    // LAYER 3: Electric-Cobalt #0033ff PCB + Traces + 3D MW-CORE SoC
    // ------------------------------------------------------------------
    const layerPcb = new THREE.Group();
    const pcbTex = createCobaltPcbTexture();
    const pcbEdgeMat = new THREE.MeshStandardMaterial({
      color: 0x0024b8,
      metalness: 0.35,
      roughness: 0.45,
    });
    const pcbTopMat = new THREE.MeshStandardMaterial({
      map: pcbTex,
      roughness: 0.38,
      metalness: 0.22,
    });
    const pcbGeo = new THREE.BoxGeometry(2.7, 0.048, 1.68);
    const pcbMesh = new THREE.Mesh(pcbGeo, [
      pcbEdgeMat,
      pcbEdgeMat,
      pcbTopMat,
      pcbEdgeMat,
      pcbEdgeMat,
      pcbEdgeMat,
    ]);
    layerPcb.add(pcbMesh);

    // Central 3D MW-CORE SoC IC package
    const socMat = new THREE.MeshStandardMaterial({
      color: 0x111216,
      metalness: 0.45,
      roughness: 0.55,
    });
    const soc = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.05, 0.56), socMat);
    soc.position.set(0, 0.048, 0);
    layerPcb.add(soc);
    const socCap = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.015, 0.32),
      new THREE.MeshStandardMaterial({ color: 0xcbd2dc, metalness: 0.9, roughness: 0.2 })
    );
    socCap.position.set(0, 0.075, 0);
    layerPcb.add(socCap);

    // Surrounding SMD metallic capacitors / inductors
    const smdGeo = new THREE.BoxGeometry(0.14, 0.036, 0.08);
    const smdMat = new THREE.MeshStandardMaterial({
      color: 0xc8a464,
      metalness: 0.85,
      roughness: 0.28,
    });
    [-0.78, -0.58, 0.58, 0.78].forEach((x) => {
      [-0.42, 0.42].forEach((z) => {
        const cap = new THREE.Mesh(smdGeo, smdMat);
        cap.position.set(x, 0.04, z);
        layerPcb.add(cap);
      });
    });

    // Active cobalt/green/orange LED status dots
    const ledGeo = new THREE.SphereGeometry(0.028, 10, 10);
    const ledColors = [0x4ade80, 0x93b4ff, 0xff4d00, 0xffffff];
    const ledMeshes: THREE.Mesh[] = [];
    ledColors.forEach((hex, idx) => {
      const m = new THREE.Mesh(
        ledGeo,
        new THREE.MeshBasicMaterial({ color: hex })
      );
      m.position.set(-1.12 + idx * 0.12, 0.042, 0.66);
      layerPcb.add(m);
      ledMeshes.push(m);
    });
    assembly.add(layerPcb);

    // ------------------------------------------------------------------
    // LAYER 2: Satin Aluminum CNC Unibody Frame (Real Cutout Window!)
    // ------------------------------------------------------------------
    const layerFrame = new THREE.Group();
    const frameShape = roundedRectPath(new THREE.Shape(), -1.46, -0.94, 2.92, 1.88, 0.15);
    const windowHole = roundedRectPath(new THREE.Path(), -1.23, -0.73, 2.46, 1.46, 0.06);
    frameShape.holes.push(windowHole);

    const frameGeo = new THREE.ExtrudeGeometry(frameShape, {
      depth: 0.09,
      bevelEnabled: true,
      bevelSegments: 2,
      bevelSize: 0.015,
      bevelThickness: 0.015,
    });
    frameGeo.rotateX(-Math.PI / 2);
    const aluMat = new THREE.MeshStandardMaterial({
      color: 0xd8dde4,
      metalness: 0.86,
      roughness: 0.24,
      envMapIntensity: 1.25,
    });
    const frameMesh = new THREE.Mesh(frameGeo, aluMat);
    frameMesh.position.y = -0.045;
    layerFrame.add(frameMesh);

    // Side tactile anodized buttons (Teenage Engineering accent)
    const btnGeo = new THREE.BoxGeometry(0.06, 0.055, 0.24);
    const btnOrange = new THREE.Mesh(
      btnGeo,
      new THREE.MeshStandardMaterial({ color: 0xff4d00, metalness: 0.35, roughness: 0.38 })
    );
    btnOrange.position.set(1.48, 0.0, -0.34);
    layerFrame.add(btnOrange);

    const btnCobalt = new THREE.Mesh(
      btnGeo,
      new THREE.MeshStandardMaterial({ color: 0x0033ff, metalness: 0.35, roughness: 0.38 })
    );
    btnCobalt.position.set(1.48, 0.0, 0.02);
    layerFrame.add(btnCobalt);
    assembly.add(layerFrame);

    // ------------------------------------------------------------------
    // LAYER 1: Beveled Optical Glass Display with Active Project Texture
    // ------------------------------------------------------------------
    const layerScreen = new THREE.Group();
    const bezelShape = roundedRectPath(new THREE.Shape(), -1.33, -0.82, 2.66, 1.64, 0.08);
    const bezelGeo = new THREE.ExtrudeGeometry(bezelShape, {
      depth: 0.026,
      bevelEnabled: true,
      bevelSegments: 1,
      bevelSize: 0.008,
      bevelThickness: 0.008,
    });
    bezelGeo.rotateX(-Math.PI / 2);
    const bezelMat = new THREE.MeshStandardMaterial({
      color: 0x0c0d10,
      metalness: 0.6,
      roughness: 0.16,
    });
    const bezelMesh = new THREE.Mesh(bezelGeo, bezelMat);
    bezelMesh.position.y = -0.013;
    layerScreen.add(bezelMesh);

    // Pre-build screen textures for all 4 projects; load real PNGs cleanly on top
    const texturesBySlug = new Map<string, THREE.Texture>();
    const textureLoader = new THREE.TextureLoader();
    let disposed = false;

    itProjects.forEach((proj) => {
      const initialTex = createProjectScreenCanvasTexture(proj, localeRef.current);
      texturesBySlug.set(proj.slug, initialTex);

      if (proj.media.type === "image") {
        textureLoader.load(proj.media.src, (loaded) => {
          if (disposed) {
            loaded.dispose();
            return;
          }
          loaded.colorSpace = THREE.SRGBColorSpace;
          loaded.anisotropy = 4;
          const prev = texturesBySlug.get(proj.slug);
          texturesBySlug.set(proj.slug, loaded);
          if (activeSlugRef.current === proj.slug) {
            screenMat.map = loaded;
            screenMat.needsUpdate = true;
          }
          if (prev && prev !== loaded) prev.dispose();
        });
      }
    });

    const screenMat = new THREE.MeshStandardMaterial({
      map: texturesBySlug.get(activeSlugRef.current) ?? null,
      roughness: 0.14,
      metalness: 0.08,
      emissive: 0x111111,
      emissiveIntensity: 0.12,
    });
    const screenPlane = new THREE.Mesh(new THREE.PlaneGeometry(2.48, 1.48), screenMat);
    screenPlane.rotation.x = -Math.PI / 2;
    screenPlane.position.y = 0.024;
    layerScreen.add(screenPlane);

    // Subtle clear optical glass rim sheen above screen
    const glassSheen = new THREE.Mesh(
      new THREE.PlaneGeometry(2.58, 1.56),
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.07,
        roughness: 0.04,
        metalness: 0.1,
        depthWrite: false,
      })
    );
    glassSheen.rotation.x = -Math.PI / 2;
    glassSheen.position.y = 0.036;
    layerScreen.add(glassSheen);
    assembly.add(layerScreen);

    // ------------------------------------------------------------------
    // 4 Corner Dashed CAD Assembly Datum Lines
    // ------------------------------------------------------------------
    const datumMat = new THREE.LineDashedMaterial({
      color: 0x0e0e0e,
      dashSize: 0.08,
      gapSize: 0.06,
      transparent: true,
      opacity: 0.42,
    });
    const datumLines: THREE.Line[] = [];
    cornerOffsets.forEach(([sx, sz]) => {
      const geo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(sx, -0.78, sz),
        new THREE.Vector3(sx, 0.82, sz),
      ]);
      const line = new THREE.Line(geo, datumMat);
      line.computeLineDistances();
      assembly.add(line);
      datumLines.push(line);
    });

    // Interaction & Spring Explosion State
    let baseYaw = -0.44;
    let basePitch = 0.46;
    let targetYaw = -0.44;
    let targetPitch = 0.46;
    let isHovered = false;
    let scrollProgress = 0;

    let explode = 0.42;
    let explodeVel = 0;
    let pendingSwapSlug: string | null = null;
    let swapTimer = 0;

    triggerSwapRef.current = (slug: string) => {
      pendingSwapSlug = slug;
      swapTimer = 0.17;
    };

    const cleanupDrag = attachOrbitDrag(
      renderer.domElement,
      (dx, dy) => {
        targetYaw += dx * 0.008;
        targetPitch = THREE.MathUtils.clamp(targetPitch + dy * 0.006, 0.08, 0.92);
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

      // Project switch snap-assemble -> texture swap -> spring re-explode
      let targetExplode = isHovered
        ? 0.94
        : 0.48 + Math.max(0, scrollProgress + 0.35) * 0.42;

      if (pendingSwapSlug !== null) {
        swapTimer -= dt;
        targetExplode = 0.04;
        if (swapTimer <= 0) {
          const tex = texturesBySlug.get(pendingSwapSlug);
          if (tex) {
            screenMat.map = tex;
            screenMat.needsUpdate = true;
          }
          pendingSwapSlug = null;
        }
      }

      // Critically damped spring for tactile Teenage Engineering mechanical motion
      const stiffness = 135;
      const damping = 17;
      const force = (targetExplode - explode) * stiffness - explodeVel * damping;
      explodeVel += force * dt;
      explode = THREE.MathUtils.clamp(explode + explodeVel * dt, 0.02, 1.05);

      layerBase.position.y = -0.78 * explode;
      layerPcb.position.y = -0.26 * explode;
      layerFrame.position.y = 0.28 * explode;
      layerScreen.position.y = 0.82 * explode;

      // Update corner dashed datum lines cleanly
      datumLines.forEach((line, i) => {
        const [sx, sz] = cornerOffsets[i];
        const posAttr = line.geometry.getAttribute("position") as THREE.BufferAttribute;
        posAttr.setXYZ(0, sx, layerBase.position.y, sz);
        posAttr.setXYZ(1, sx, layerScreen.position.y, sz);
        posAttr.needsUpdate = true;
        line.computeLineDistances();
      });
      datumMat.opacity = 0.12 + 0.4 * explode;

      // Subtle LED heartbeat
      ledMeshes.forEach((m, idx) => {
        const pulse = 0.65 + 0.35 * Math.sin(elapsed * (2.6 + idx * 0.7) + idx);
        m.scale.setScalar(0.85 + pulse * 0.35);
      });

      // Scroll-choreographed gentle rotation + drag orbit
      baseYaw = THREE.MathUtils.lerp(baseYaw, targetYaw + scrollProgress * 0.28, 1 - Math.exp(-7 * dt));
      basePitch = THREE.MathUtils.lerp(basePitch, targetPitch + scrollProgress * 0.08, 1 - Math.exp(-7 * dt));
      assembly.rotation.y = baseYaw + Math.sin(elapsed * 0.42) * 0.05;
      assembly.rotation.x = basePitch;
      assembly.rotation.z = 0.08;

      shadowPlane.scale.setScalar(0.92 + explode * 0.14);
      (shadowPlane.material as THREE.MeshBasicMaterial).opacity = 0.68 - explode * 0.22;

      renderer.render(scene, camera);
      if (!drawnOnce) {
        drawnOnce = true;
        setReady(true);
      }
    });

    return () => {
      disposed = true;
      triggerSwapRef.current = null;
      renderer.setAnimationLoop(null);
      observer.disconnect();
      resizeObserver.disconnect();
      cleanupDrag();
      cleanupScroll();
      timer.dispose();
      texturesBySlug.forEach((t) => t.dispose());
      pcbTex.dispose();
      shadowTex.dispose();
      disposeObject3D(root);
      env.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, []);

  const activeIdx = itProjects.findIndex((p) => p.slug === activeProject.slug);

  return (
    <div className="relative h-[320px] w-full sm:h-[400px] lg:h-[430px]">
      <div ref={hostRef} className="h-full w-full" />

      {(!ready || fallbackMode) && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6">
          <div className="border-2 border-[#0e0e0e] bg-[#f4f1e8] p-6 font-mono text-xs text-[#0e0e0e] shadow-[8px_8px_0_#0033ff]">
            <p className="font-bold uppercase text-[#0033ff]">
              {activeProject.title[locale]}
            </p>
            <p className="mt-1 text-[#4b4942]">{activeProject.tags.join(" · ")}</p>
          </div>
        </div>
      )}

      {/* Minimal floating caption pill */}
      <div className="pointer-events-none absolute bottom-3 right-2 flex items-center gap-2 border border-[#0e0e0e]/20 bg-[#f4f1e8]/80 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase text-[#0e0e0e] backdrop-blur-md">
        <span className="inline-block h-1.5 w-1.5 bg-[#0033ff]" aria-hidden="true" />
        <span>0{activeIdx + 1} / 0{itProjects.length}</span>
        <span className="text-[#4b4942]">{activeProject.title[locale]}</span>
      </div>
    </div>
  );
}