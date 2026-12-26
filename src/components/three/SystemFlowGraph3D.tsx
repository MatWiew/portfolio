"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import * as THREE from "three";
import { itProjects } from "@/content/itProjects";
import type { ItProject, Locale, Localized } from "@/content/types";
import { getDictionary } from "@/i18n";
import {
  attachOrbitDrag,
  createStudioEnvironment,
  detectWebGLSupport,
  disposeObject3D,
  getCappedPixelRatio,
  prefersReducedMotion,
} from "@/lib/threeUtils";

interface ArchNodeSpec {
  id: string;
  title: string;
  sub: Localized;
  pos: [number, number, number];
  accent?: boolean;
}

interface ArchGraphSpec {
  nodes: ArchNodeSpec[];
  edges: [number, number][];
}

/**
 * Verified 5-node architecture topologies derived directly from each IT project's stack.
 */
const ARCH_GRAPHS: Record<string, ArchGraphSpec> = {
  "klub-szachowy-c4": {
    nodes: [
      { id: "ui", title: "UI / SCSS", sub: { en: "Dark / Light mode", pl: "Tryb ciemny / jasny" }, pos: [-2.05, 0.35, 0.25] },
      { id: "blocks", title: "Gutenberg", sub: { en: "Custom WP blocks", pl: "Autorskie bloki" }, pos: [-0.95, -0.45, -0.25] },
      { id: "php", title: "WP Theme PHP", sub: { en: "Core CMS logic", pl: "Logika motywu" }, pos: [0.0, 0.45, 0.15], accent: true },
      { id: "proto", title: "MERN Origin", sub: { en: "React + Node proto", pl: "Prototyp MERN" }, pos: [1.05, -0.42, -0.2] },
      { id: "club", title: "klubc4.pl", sub: { en: "Events & players", pl: "Turnieje i zapisy" }, pos: [2.05, 0.3, 0.2] },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [0, 2],
      [3, 2],
      [2, 4],
    ],
  },
  "naturalny-koszyk-b2b": {
    nodes: [
      { id: "rwd", title: "B2B UI", sub: { en: "CSS3 & RWD views", pl: "Widoki CSS3 / RWD" }, pos: [-2.05, 0.1, 0.2] },
      { id: "filter", title: "Tag Filter", sub: { en: "Priority sorting", pl: "Sortowanie tagów" }, pos: [-0.95, 0.65, -0.15] },
      { id: "shortcode", title: "PHP Shortcode", sub: { en: "Custom query layer", pl: "Autorski shortcode" }, pos: [0.0, -0.15, 0.25], accent: true },
      { id: "woo", title: "WooCommerce", sub: { en: "Product database", pl: "Baza produktów" }, pos: [1.1, 0.52, -0.2] },
      { id: "modal", title: "Spec Modals", sub: { en: "Technical sheets", pl: "Okna specyfikacji" }, pos: [2.05, -0.2, 0.15] },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 2],
      [2, 4],
    ],
  },
  "mr-pharmaceuticals": {
    nodes: [
      { id: "js", title: "JS / Frontend", sub: { en: "Bugfix & UI layer", pl: "Poprawki JS / UI" }, pos: [-2.05, -0.2, 0.2] },
      { id: "joomla", title: "Joomla CMS", sub: { en: "Upgrade migration", pl: "Migracja systemu" }, pos: [-0.85, 0.55, -0.15] },
      { id: "server", title: "Server Env", sub: { en: "Coimbra, PT [2025]", pl: "Coimbra, PT [2025]" }, pos: [0.05, -0.28, 0.25], accent: true },
      { id: "wp", title: "WordPress", sub: { en: "New company site", pl: "Nowa strona firmy" }, pos: [1.05, 0.52, -0.2] },
      { id: "live", title: "Production", sub: { en: "E-commerce live", pl: "Serwis produkcyjny" }, pos: [2.05, 0.0, 0.15] },
    ],
    edges: [
      [0, 2],
      [1, 2],
      [2, 3],
      [0, 4],
      [3, 4],
    ],
  },
  mictopc: {
    nodes: [
      { id: "android", title: "Android Mic", sub: { en: "Mobile client", pl: "Klient Android" }, pos: [-2.1, 0.2, 0.2] },
      { id: "wifi", title: "Local Wi-Fi", sub: { en: "Wireless stream", pl: "Strumień bez kabli" }, pos: [-1.05, -0.35, -0.1] },
      { id: "csharp", title: "C# Receiver", sub: { en: "Windows desktop", pl: "Odbiornik Windows" }, pos: [0.0, 0.35, 0.25], accent: true },
      { id: "vbcable", title: "VB-Cable", sub: { en: "Virtual audio bus", pl: "Wirtualne audio" }, pos: [1.1, -0.25, -0.15] },
      { id: "apps", title: "PC Apps", sub: { en: "Ready as mic input", pl: "Dowolny program" }, pos: [2.1, 0.22, 0.2] },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [0, 2],
    ],
  },
};

export function SystemFlowGraph3D({
  locale,
  activeProject,
  onSelectProject,
}: {
  locale: Locale;
  activeProject: ItProject;
  onSelectProject: (slug: string) => void;
}) {
  const dict = getDictionary(locale);
  const t = dict.it.workstation;

  const hostRef = useRef<HTMLDivElement>(null);
  const labelRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [paused, setPaused] = useState(false);
  const [ready, setReady] = useState(false);
  const [fallbackMode, setFallbackMode] = useState(false);
  const [activeNodeIdx, setActiveNodeIdx] = useState<number>(2);

  const activeGraph = ARCH_GRAPHS[activeProject.slug] ?? ARCH_GRAPHS["klub-szachowy-c4"];
  const graphRef = useRef<ArchGraphSpec>(activeGraph);
  const pausedRef = useRef(paused);
  const selectedNodeRef = useRef(activeNodeIdx);

  useEffect(() => {
    graphRef.current = activeGraph;
  }, [activeGraph]);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    selectedNodeRef.current = activeNodeIdx;
  }, [activeNodeIdx]);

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

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 50);
    camera.position.set(0, 0.42, 6.1);
    camera.lookAt(0, -0.18, 0);

    scene.add(new THREE.AmbientLight(0xffffff, 0.5));
    const key = new THREE.DirectionalLight(0xffffff, 1.8);
    key.position.set(4, 5, 5);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x0033ff, 1.4);
    rim.position.set(-4, -2, -2);
    scene.add(rim);

    const root = new THREE.Group();
    scene.add(root);

    // Subtle deep blueprint floor grid
    const floorGrid = new THREE.GridHelper(10, 20, 0x1f3670, 0x141d36);
    floorGrid.position.y = -1.25;
    root.add(floorGrid);

    // 5 reusable 3D node assemblies that glide smoothly between project topologies
    const nodeGroups: THREE.Group[] = [];
    const nodeCoreMats: THREE.MeshStandardMaterial[] = [];
    const nodeRingMats: THREE.MeshBasicMaterial[] = [];
    const nodeRings: THREE.Mesh[] = [];
    const currentPositions: THREE.Vector3[] = activeGraph.nodes.map(
      (n) => new THREE.Vector3(...n.pos)
    );

    const coreGeo = new THREE.IcosahedronGeometry(0.22, 0);
    const ringGeo = new THREE.TorusGeometry(0.35, 0.015, 10, 40);

    for (let i = 0; i < 5; i++) {
      const g = new THREE.Group();
      g.position.copy(currentPositions[i]);

      const coreMat = new THREE.MeshStandardMaterial({
        color: i === 2 ? 0xe6e2d6 : 0x0033ff,
        emissive: 0x001fa8,
        emissiveIntensity: 0.45,
        metalness: 0.65,
        roughness: 0.25,
      });
      const core = new THREE.Mesh(coreGeo, coreMat);
      g.add(core);
      nodeCoreMats.push(coreMat);

      const ringMat = new THREE.MeshBasicMaterial({
        color: 0x93b4ff,
        transparent: true,
        opacity: 0.85,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      g.add(ring);
      nodeRings.push(ring);
      nodeRingMats.push(ringMat);

      root.add(g);
      nodeGroups.push(g);
    }

    // 5 dynamic curved conduits rebuilt smoothly as nodes glide
    const SEGMENTS = 24;
    const edgeLines: THREE.Line[] = [];
    const edgeMats: THREE.LineBasicMaterial[] = [];
    const edgeCurves: THREE.QuadraticBezierCurve3[] = [];
    for (let e = 0; e < 5; e++) {
      const geo = new THREE.BufferGeometry();
      const pts = new Float32Array((SEGMENTS + 1) * 3);
      geo.setAttribute("position", new THREE.BufferAttribute(pts, 3));
      const mat = new THREE.LineBasicMaterial({
        color: 0x4f7cff,
        transparent: true,
        opacity: 0.65,
      });
      const line = new THREE.Line(geo, mat);
      root.add(line);
      edgeLines.push(line);
      edgeMats.push(mat);
      edgeCurves.push(
        new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(),
          new THREE.Vector3(),
          new THREE.Vector3()
        )
      );
    }

    // 15 glowing data-packet pulses (3 per conduit)
    const pulseGeo = new THREE.SphereGeometry(0.052, 10, 10);
    const pulseMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const pulseHighlightMat = new THREE.MeshBasicMaterial({ color: 0x93b4ff });
    const pulses: { mesh: THREE.Mesh; edgeIdx: number; offset: number; speed: number }[] = [];
    for (let e = 0; e < 5; e++) {
      for (let k = 0; k < 3; k++) {
        const mesh = new THREE.Mesh(pulseGeo, k === 0 ? pulseMat : pulseHighlightMat);
        root.add(mesh);
        pulses.push({
          mesh,
          edgeIdx: e,
          offset: k / 3 + e * 0.14,
          speed: 0.36 + (e % 3) * 0.06,
        });
      }
    }

    // Orbit damping
    let yaw = 0;
    let pitch = 0.06;
    let targetYaw = 0;
    let targetPitch = 0.06;

    const cleanupDrag = attachOrbitDrag(renderer.domElement, (dx, dy) => {
      targetYaw = THREE.MathUtils.clamp(targetYaw + dx * 0.006, -0.58, 0.58);
      targetPitch = THREE.MathUtils.clamp(targetPitch + dy * 0.0045, -0.28, 0.36);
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

    const projVec = new THREE.Vector3();
    const targetVec = new THREE.Vector3();
    const midVec = new THREE.Vector3();
    const cobalt = new THREE.Color(0x0033ff);
    const beige = new THREE.Color(0xe6e2d6);
    const brightBlue = new THREE.Color(0x93b4ff);
    const baseBlue = new THREE.Color(0x4f7cff);

    let elapsed = 0;
    let drawnOnce = false;

    renderer.setAnimationLoop(() => {
      if (!inView) return;
      timer.update();
      const dt = Math.min(timer.getDelta(), 0.05);
      if (!pausedRef.current) elapsed += dt;

      const curGraph = graphRef.current;
      const selectedIdx = selectedNodeRef.current;

      yaw = THREE.MathUtils.lerp(yaw, targetYaw, 1 - Math.exp(-6 * dt));
      pitch = THREE.MathUtils.lerp(pitch, targetPitch, 1 - Math.exp(-6 * dt));
      root.rotation.y = yaw + (pausedRef.current ? 0 : Math.sin(elapsed * 0.28) * 0.06);
      root.rotation.x = pitch;

      // Glide 3D nodes smoothly to active architecture topology
      const glide = 1 - Math.exp(-6.5 * dt);
      for (let i = 0; i < 5; i++) {
        const spec = curGraph.nodes[i];
        targetVec.set(spec.pos[0], spec.pos[1], spec.pos[2]);
        currentPositions[i].lerp(targetVec, glide);
        const bob = Math.sin(elapsed * 1.15 + i * 1.2) * 0.04;
        nodeGroups[i].position.set(
          currentPositions[i].x,
          currentPositions[i].y + bob,
          currentPositions[i].z
        );
        nodeGroups[i].scale.setScalar(i === selectedIdx ? 1.22 : 1.0);
        nodeRings[i].rotation.x = elapsed * 0.35 + i * 0.8;
        nodeRings[i].rotation.y = elapsed * 0.48 + i * 0.5;

        const isAccent = Boolean(spec.accent) || i === selectedIdx;
        nodeCoreMats[i].color.lerp(isAccent ? beige : cobalt, 0.14);
        nodeRingMats[i].opacity = i === selectedIdx ? 1.0 : 0.65;
      }

      // Rebuild curved conduits and move streaming data pulses
      for (let e = 0; e < 5; e++) {
        const [aIdx, bIdx] = curGraph.edges[e];
        const pA = nodeGroups[aIdx].position;
        const pB = nodeGroups[bIdx].position;
        midVec.copy(pA).add(pB).multiplyScalar(0.5);
        midVec.y += e % 2 === 0 ? 0.36 : -0.28;
        midVec.z += 0.18;

        const curve = edgeCurves[e];
        curve.v0.copy(pA);
        curve.v1.copy(midVec);
        curve.v2.copy(pB);

        const posAttr = edgeLines[e].geometry.getAttribute("position") as THREE.BufferAttribute;
        for (let s = 0; s <= SEGMENTS; s++) {
          const pt = curve.getPoint(s / SEGMENTS);
          posAttr.setXYZ(s, pt.x, pt.y, pt.z);
        }
        posAttr.needsUpdate = true;

        const connected = aIdx === selectedIdx || bIdx === selectedIdx;
        edgeMats[e].color.copy(connected ? brightBlue : baseBlue);
        edgeMats[e].opacity = connected ? 0.95 : 0.38;
      }

      pulses.forEach((p) => {
        const u = (elapsed * p.speed + p.offset) % 1;
        const pt = edgeCurves[p.edgeIdx].getPoint(u);
        p.mesh.position.copy(pt);
        const [aIdx, bIdx] = curGraph.edges[p.edgeIdx];
        const connected = aIdx === selectedIdx || bIdx === selectedIdx;
        p.mesh.scale.setScalar(connected ? 1.25 : 0.85);
      });

      root.updateMatrixWorld();
      renderer.render(scene, camera);

      // Project crisp HTML node badges directly onto DOM refs (no React re-render per frame!)
      const hostW = host.clientWidth;
      const hostH = host.clientHeight;
      for (let i = 0; i < 5; i++) {
        const el = labelRefs.current[i];
        if (!el) continue;
        nodeGroups[i].getWorldPosition(projVec);
        projVec.y += i % 2 === 0 ? 0.44 : -0.44;
        projVec.project(camera);
        const sx = THREE.MathUtils.clamp((projVec.x * 0.5 + 0.5) * hostW, 64, hostW - 64);
        const sy = THREE.MathUtils.clamp((-projVec.y * 0.5 + 0.5) * hostH, 30, hostH - 54);
        el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%)`;
      }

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
      disposeObject3D(root);
      env.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
    // Initial mount only; node topologies update live via graphRef
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const activeIdx = itProjects.findIndex((p) => p.slug === activeProject.slug);
  const selectedNode = activeGraph.nodes[activeNodeIdx] ?? activeGraph.nodes[0];

  return (
    <div className="retro-window overflow-hidden">
      {/* OS Title Bar */}
      <div className="retro-stripe-bar flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#0e0e0e] bg-[#0e0e0e] px-3 py-2 font-mono text-[11px] font-semibold tracking-[0.08em] uppercase text-[#f4f1e8]">
        <span className="bg-[#0e0e0e] pr-2">{t.title}</span>
        <div className="flex items-center gap-2 bg-[#0e0e0e] pl-2">
          <span className="text-[#93b4ff]">
            {t.channelPrefix} 0{activeIdx + 1} / 0{itProjects.length} · {t.nodeCountLabel}
          </span>
          {!fallbackMode && (
            <button
              type="button"
              aria-label={paused ? t.playLabel : t.pauseLabel}
              onClick={() => setPaused((v) => !v)}
              className="cursor-pointer border border-[#f4f1e8]/60 px-1.5 text-[10px] hover:bg-[#0033ff]"
            >
              {paused ? "▶" : "❚❚"}
            </button>
          )}
        </div>
      </div>

      {/* Main Split Stage: Live 3D Architecture Flow Graph + Project Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        <div className="relative h-[300px] w-full overflow-hidden border-b-2 border-[#0e0e0e] bg-[#0b0e17] sm:h-[340px] lg:col-span-8 lg:border-b-0 lg:border-r-2">
          <div ref={hostRef} className="h-full w-full" />

          {/* Crisp HTML node labels projected directly over the 3D nodes */}
          {ready && !fallbackMode && (
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              {activeGraph.nodes.map((node, i) => {
                const isSelected = i === activeNodeIdx;
                return (
                  <button
                    key={i}
                    ref={(el) => {
                      labelRefs.current[i] = el;
                    }}
                    type="button"
                    onClick={() => setActiveNodeIdx(i)}
                    onMouseEnter={() => setActiveNodeIdx(i)}
                    className="pointer-events-auto absolute left-0 top-0 cursor-pointer whitespace-nowrap border px-2 py-1 text-left font-mono text-[10px] leading-tight transition-colors"
                    style={{
                      borderColor: isSelected ? "#f4f1e8" : "#4f7cff",
                      backgroundColor: isSelected
                        ? "rgba(0, 51, 255, 0.94)"
                        : "rgba(11, 14, 23, 0.88)",
                      color: isSelected ? "#ffffff" : "#e6e2d6",
                    }}
                  >
                    <span className="block font-bold uppercase">{node.title}</span>
                    <span
                      className="block text-[9px]"
                      style={{ color: isSelected ? "#dce6ff" : "#93b4ff" }}
                    >
                      {node.sub[locale]}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Static flow fallback if WebGL is unavailable or reduced motion is enabled */}
          {(!ready || fallbackMode) && (
            <div className="absolute inset-0 flex flex-wrap items-center justify-center gap-2 p-5 font-mono text-xs text-[#f4f1e8]">
              {activeGraph.nodes.map((node, i) => (
                <div key={node.id} className="flex items-center gap-2">
                  <div className="border border-[#4f7cff] bg-[#101628] px-3 py-2">
                    <p className="font-bold uppercase">{node.title}</p>
                    <p className="text-[10px] text-[#93b4ff]">{node.sub[locale]}</p>
                  </div>
                  {i < activeGraph.nodes.length - 1 && (
                    <span className="text-[#4f7cff]" aria-hidden="true">→</span>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Bottom status hint */}
          <div className="pointer-events-none absolute bottom-2 left-3 right-3 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase">
            <span className="border border-white/20 bg-[#0b0e17]/90 px-2 py-0.5 text-[#c7d2fe]">
              {t.hint}
            </span>
            <span className="border border-[#4f7cff] bg-[#0033ff]/25 px-2 py-0.5 font-semibold text-white">
              {selectedNode.title}: {selectedNode.sub[locale]}
            </span>
          </div>
        </div>

        {/* Crisp HTML Inspector & Project Switcher */}
        <div className="flex flex-col justify-between gap-4 bg-[#f4f1e8] p-5 lg:col-span-4">
          <div>
            <p className="font-mono text-[10px] font-bold tracking-[0.1em] uppercase text-[#0033ff]">
              [{t.channelPrefix} 0{activeIdx + 1}] · {activeProject.year}
            </p>
            <h2
              className="mt-1.5 text-2xl font-black tracking-tight text-[#0e0e0e]"
              style={{ fontFamily: "var(--font-archivo), sans-serif" }}
            >
              {activeProject.title[locale]}
            </h2>
            <p className="mt-1 font-mono text-[10px] uppercase text-[#4b4942]">
              {activeProject.role[locale]}
            </p>
            <p className="mt-2.5 text-sm leading-relaxed text-[#383630]">
              {activeProject.summary[locale]}
            </p>
          </div>

          <div className="space-y-3 border-t border-[#0e0e0e]/20 pt-3">
            <div className="grid grid-cols-2 gap-1.5">
              {itProjects.map((proj, idx) => {
                const selected = proj.slug === activeProject.slug;
                return (
                  <button
                    key={proj.slug}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onSelectProject(proj.slug)}
                    className="retro-btn cursor-pointer px-2 py-1.5 text-left font-mono text-[10px] font-bold uppercase"
                    style={{
                      backgroundColor: selected ? "#0033ff" : "#e6e2d6",
                      color: selected ? "#ffffff" : "#0e0e0e",
                    }}
                  >
                    0{idx + 1} · {proj.title[locale].split(" ")[0]}
                  </button>
                );
              })}
            </div>

            <Link
              href={`/${locale}/it/${activeProject.slug}`}
              className="retro-btn block bg-[#0e0e0e] px-3.5 py-2 text-center font-mono text-[11px] font-bold uppercase text-[#f4f1e8]"
            >
              {t.openProject}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
