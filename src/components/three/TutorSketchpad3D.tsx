"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { Locale } from "@/content/types";
import { getDictionary } from "@/i18n";
import {
  attachOrbitDrag,
  detectWebGLSupport,
  disposeObject3D,
  getCappedPixelRatio,
  prefersReducedMotion,
} from "@/lib/threeUtils";

type SketchMode = "surface" | "section" | "tree";
type TraversalKind = "bfs" | "dfs";

interface TreeNodeData {
  id: number;
  label: string;
  pos: [number, number, number];
  left?: number;
  right?: number;
}

const TREE_NODES: TreeNodeData[] = [
  { id: 0, label: "8", pos: [0, 1.35, 0], left: 1, right: 2 },
  { id: 1, label: "4", pos: [-1.45, 0.45, 0.35], left: 3, right: 4 },
  { id: 2, label: "12", pos: [1.45, 0.45, -0.35], left: 5, right: 6 },
  { id: 3, label: "2", pos: [-2.15, -0.5, 0.75], left: 7, right: 8 },
  { id: 4, label: "6", pos: [-0.75, -0.5, -0.25], left: 9, right: 10 },
  { id: 5, label: "10", pos: [0.75, -0.5, 0.25], left: 11, right: 12 },
  { id: 6, label: "14", pos: [2.15, -0.5, -0.75], left: 13, right: 14 },
  { id: 7, label: "1", pos: [-2.55, -1.35, 1.0] },
  { id: 8, label: "3", pos: [-1.75, -1.35, 0.5] },
  { id: 9, label: "5", pos: [-1.1, -1.35, -0.55] },
  { id: 10, label: "7", pos: [-0.4, -1.35, 0.05] },
  { id: 11, label: "9", pos: [0.4, -1.35, 0.55] },
  { id: 12, label: "11", pos: [1.1, -1.35, -0.05] },
  { id: 13, label: "13", pos: [1.75, -1.35, -0.45] },
  { id: 14, label: "15", pos: [2.55, -1.35, -1.0] },
];

function computeBfsOrder(): number[] {
  const order: number[] = [];
  const queue = [0];
  while (queue.length > 0) {
    const id = queue.shift()!;
    order.push(id);
    const node = TREE_NODES[id];
    if (node.left !== undefined) queue.push(node.left);
    if (node.right !== undefined) queue.push(node.right);
  }
  return order;
}

function computeDfsOrder(): number[] {
  const order: number[] = [];
  const dfs = (id: number) => {
    order.push(id);
    const node = TREE_NODES[id];
    if (node.left !== undefined) dfs(node.left);
    if (node.right !== undefined) dfs(node.right);
  };
  dfs(0);
  return order;
}

/**
 * Computes exact intersection polygon between a unit-ish regular octahedron
 * (radius R) and horizontal plane y = h.
 */
function computeOctahedronSlice(R: number, h: number): THREE.Vector3[] {
  const verts = [
    new THREE.Vector3(0, R, 0),
    new THREE.Vector3(0, -R, 0),
    new THREE.Vector3(R, 0, 0),
    new THREE.Vector3(-R, 0, 0),
    new THREE.Vector3(0, 0, R),
    new THREE.Vector3(0, 0, -R),
  ];
  const edges: [number, number][] = [
    [0, 2], [0, 3], [0, 4], [0, 5],
    [1, 2], [1, 3], [1, 4], [1, 5],
    [2, 4], [4, 3], [3, 5], [5, 2],
  ];
  const pts: THREE.Vector3[] = [];
  for (const [a, b] of edges) {
    const va = verts[a];
    const vb = verts[b];
    const dy = vb.y - va.y;
    if (Math.abs(dy) < 1e-6) continue;
    const t = (h - va.y) / dy;
    if (t >= 0 && t <= 1) {
      const p = va.clone().lerp(vb, t);
      if (!pts.some((q) => q.distanceToSquared(p) < 1e-4)) {
        pts.push(p);
      }
    }
  }
  // Sort CCW around Y axis
  pts.sort((p, q) => Math.atan2(p.z, p.x) - Math.atan2(q.z, q.x));
  return pts;
}

export function TutorSketchpad3D({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  const t = dict.tutoring.sketchpad;

  const hostRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<SketchMode>("surface");
  const [pointX, setPointX] = useState(0.55);
  const [waveK, setWaveK] = useState(1.65);
  const [sliceH, setSliceH] = useState(0.32);
  const [traversalKind, setTraversalKind] = useState<TraversalKind | null>(null);
  const [visitedCount, setVisitedCount] = useState(0);
  const [paused, setPaused] = useState(false);
  const [ready, setReady] = useState(false);
  const [fallbackMode, setFallbackMode] = useState(false);

  const traversalOrder = useMemo(() => {
    if (traversalKind === "bfs") return computeBfsOrder();
    if (traversalKind === "dfs") return computeDfsOrder();
    return [];
  }, [traversalKind]);

  // Step through BFS/DFS traversal animation
  useEffect(() => {
    if (!traversalKind) return;
    const id = window.setInterval(() => {
      setVisitedCount((prev) => {
        if (prev >= TREE_NODES.length) {
          window.clearInterval(id);
          return prev;
        }
        return prev + 1;
      });
    }, 340);
    return () => window.clearInterval(id);
  }, [traversalKind]);

  // Refs synced to animation loop
  const modeRef = useRef<SketchMode>(mode);
  const pointXRef = useRef(pointX);
  const waveKRef = useRef(waveK);
  const sliceHRef = useRef(sliceH);
  const visitedSetRef = useRef<Set<number>>(new Set());
  const latestNodeRef = useRef<number>(-1);
  const pausedRef = useRef(paused);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);
  useEffect(() => {
    pointXRef.current = pointX;
  }, [pointX]);
  useEffect(() => {
    waveKRef.current = waveK;
  }, [waveK]);
  useEffect(() => {
    sliceHRef.current = sliceH;
  }, [sliceH]);
  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);
  useEffect(() => {
    const slice = traversalOrder.slice(0, visitedCount);
    visitedSetRef.current = new Set(slice);
    latestNodeRef.current = slice.length > 0 ? slice[slice.length - 1] : -1;
  }, [traversalOrder, visitedCount]);

  // Analytical derivatives for display readout
  const fxVal = 0.65 * Math.sin(waveK * pointX) * Math.cos(waveK * 0.35);
  const dfdx = 0.65 * waveK * Math.cos(waveK * pointX) * Math.cos(waveK * 0.35);
  const dfdy = -0.65 * waveK * Math.sin(waveK * pointX) * Math.sin(waveK * 0.35);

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
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.cursor = "grab";
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 60);
    camera.position.set(0, 1.85, 6.45);
    camera.lookAt(0, -0.22, 0);

    const root = new THREE.Group();
    scene.add(root);

    const inkLineMat = new THREE.LineBasicMaterial({ color: 0x141414, transparent: true, opacity: 0.78 });
    const pencilMat = new THREE.LineBasicMaterial({ color: 0x7c7568, transparent: true, opacity: 0.55 });
    const accentInkMat = new THREE.LineBasicMaterial({ color: 0xd9381e });

    // Shared faint drafting axes
    const axesGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-2.25, 0, 0), new THREE.Vector3(2.25, 0, 0),
      new THREE.Vector3(0, -1.35, 0), new THREE.Vector3(0, 1.45, 0),
      new THREE.Vector3(0, 0, -2.25), new THREE.Vector3(0, 0, 2.25),
    ]);
    root.add(new THREE.LineSegments(axesGeo, pencilMat));

    // ------------------------------------------------------------------
    // MODE 1: f(x, y) Surface + Tangent Plane
    // ------------------------------------------------------------------
    const surfaceGroup = new THREE.Group();
    const surfGeo = new THREE.PlaneGeometry(3.6, 3.6, 26, 26);
    surfGeo.rotateX(-Math.PI / 2);

    const surfMesh = new THREE.Mesh(
      surfGeo,
      new THREE.MeshBasicMaterial({
        color: 0xe6e0d2,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
      })
    );
    surfaceGroup.add(surfMesh);

    const surfWireGeo = new THREE.WireframeGeometry(surfGeo);
    const surfWire = new THREE.LineSegments(surfWireGeo, inkLineMat);
    surfaceGroup.add(surfWire);

    const tangentGeo = new THREE.PlaneGeometry(1.15, 1.15);
    tangentGeo.rotateX(-Math.PI / 2);
    const tangentMesh = new THREE.Mesh(
      tangentGeo,
      new THREE.MeshBasicMaterial({
        color: 0xd9381e,
        transparent: true,
        opacity: 0.24,
        side: THREE.DoubleSide,
      })
    );
    const tangentEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(tangentGeo),
      accentInkMat
    );
    tangentMesh.add(tangentEdges);
    surfaceGroup.add(tangentMesh);

    const marker = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xd9381e })
    );
    surfaceGroup.add(marker);

    // Normal arrow at tangent point
    const normalArrow = new THREE.ArrowHelper(
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(0, 0, 0),
      0.85,
      0x141414,
      0.16,
      0.1
    );
    surfaceGroup.add(normalArrow);
    surfaceGroup.position.y = 0.1;
    root.add(surfaceGroup);

    // ------------------------------------------------------------------
    // MODE 2: Stereometry Octahedron + Interactive Cross-Section
    // ------------------------------------------------------------------
    const sectionGroup = new THREE.Group();
    const R = 1.65;
    const octaGeo = new THREE.OctahedronGeometry(R, 0);
    const octaFill = new THREE.Mesh(
      octaGeo,
      new THREE.MeshBasicMaterial({
        color: 0xebe6d9,
        transparent: true,
        opacity: 0.48,
        side: THREE.DoubleSide,
      })
    );
    sectionGroup.add(octaFill);
    sectionGroup.add(
      new THREE.LineSegments(new THREE.EdgesGeometry(octaGeo), inkLineMat)
    );

    // Translucent slicing plane
    const slicePlaneGeo = new THREE.PlaneGeometry(3.8, 3.8);
    slicePlaneGeo.rotateX(-Math.PI / 2);
    const slicePlane = new THREE.Mesh(
      slicePlaneGeo,
      new THREE.MeshBasicMaterial({
        color: 0x141414,
        transparent: true,
        opacity: 0.08,
        side: THREE.DoubleSide,
      })
    );
    slicePlane.add(
      new THREE.LineSegments(new THREE.EdgesGeometry(slicePlaneGeo), pencilMat)
    );
    sectionGroup.add(slicePlane);

    // Dynamic intersection polygon fill & bold ink outline
    const slicePolyGeo = new THREE.BufferGeometry();
    const slicePolyMesh = new THREE.Mesh(
      slicePolyGeo,
      new THREE.MeshBasicMaterial({
        color: 0xd9381e,
        transparent: true,
        opacity: 0.34,
        side: THREE.DoubleSide,
      })
    );
    sectionGroup.add(slicePolyMesh);

    const sliceLoopGeo = new THREE.BufferGeometry();
    const sliceLoop = new THREE.LineLoop(sliceLoopGeo, accentInkMat);
    sectionGroup.add(sliceLoop);

    // Corner dot markers
    const vertexDots: THREE.Mesh[] = [];
    for (let i = 0; i < 6; i++) {
      const dot = new THREE.Mesh(
        new THREE.SphereGeometry(0.065, 12, 12),
        new THREE.MeshBasicMaterial({ color: 0xd9381e })
      );
      dot.visible = false;
      sectionGroup.add(dot);
      vertexDots.push(dot);
    }

    sectionGroup.scale.setScalar(0.88);
    sectionGroup.visible = false;
    root.add(sectionGroup);

    // ------------------------------------------------------------------
    // MODE 3: 3D Binary Tree BFS / DFS Visualizer
    // ------------------------------------------------------------------
    const treeGroup = new THREE.Group();
    const nodeMeshes: THREE.Mesh[] = [];
    const nodeMats: THREE.MeshBasicMaterial[] = [];
    const nodeGeo = new THREE.SphereGeometry(0.18, 20, 20);
    const nodeRingGeo = new THREE.EdgesGeometry(new THREE.OctahedronGeometry(0.24, 0));

    TREE_NODES.forEach((n) => {
      const mat = new THREE.MeshBasicMaterial({ color: 0xfcfbf7 });
      const mesh = new THREE.Mesh(nodeGeo, mat);
      mesh.position.set(n.pos[0], n.pos[1], n.pos[2]);
      mesh.add(new THREE.LineSegments(nodeRingGeo, inkLineMat));
      treeGroup.add(mesh);
      nodeMeshes.push(mesh);
      nodeMats.push(mat);
    });

    // Tree edges
    const edgeVerts: number[] = [];
    TREE_NODES.forEach((n) => {
      if (n.left !== undefined) {
        const c = TREE_NODES[n.left];
        edgeVerts.push(...n.pos, ...c.pos);
      }
      if (n.right !== undefined) {
        const c = TREE_NODES[n.right];
        edgeVerts.push(...n.pos, ...c.pos);
      }
    });
    const treeEdgeGeo = new THREE.BufferGeometry();
    treeEdgeGeo.setAttribute("position", new THREE.Float32BufferAttribute(edgeVerts, 3));
    treeGroup.add(new THREE.LineSegments(treeEdgeGeo, inkLineMat));
    treeGroup.scale.setScalar(0.8);
    treeGroup.position.y = 0.08;
    treeGroup.visible = false;
    root.add(treeGroup);

    // Orbit damping
    let yaw = 0.48;
    let pitch = 0.06;
    let targetYaw = 0.48;
    let targetPitch = 0.06;

    const cleanupDrag = attachOrbitDrag(renderer.domElement, (dx, dy) => {
      targetYaw += dx * 0.008;
      targetPitch = THREE.MathUtils.clamp(targetPitch + dy * 0.006, -0.55, 0.75);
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

    const inkColor = new THREE.Color(0x141414);
    const paperColor = new THREE.Color(0xfcfbf7);
    const redInkColor = new THREE.Color(0xd9381e);

    let elapsed = 0;
    let drawnOnce = false;
    let lastWaveK = -1;
    let lastSliceH = -999;

    renderer.setAnimationLoop(() => {
      if (!inView) return;
      timer.update();
      const dt = Math.min(timer.getDelta(), 0.05);
      if (!pausedRef.current) elapsed += dt;

      const curMode = modeRef.current;
      surfaceGroup.visible = curMode === "surface";
      sectionGroup.visible = curMode === "section";
      treeGroup.visible = curMode === "tree";

      yaw = THREE.MathUtils.lerp(yaw, targetYaw, 1 - Math.exp(-7 * dt));
      pitch = THREE.MathUtils.lerp(pitch, targetPitch, 1 - Math.exp(-7 * dt));
      root.rotation.y = yaw + (pausedRef.current ? 0 : Math.sin(elapsed * 0.35) * 0.08);
      root.rotation.x = pitch;

      // Update Mode 1 surface & tangent plane
      if (curMode === "surface") {
        const k = waveKRef.current;
        const x0 = pointXRef.current;
        const z0 = 0.35;

        if (Math.abs(k - lastWaveK) > 0.005) {
          lastWaveK = k;
          const pos = surfGeo.getAttribute("position") as THREE.BufferAttribute;
          for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i);
            const z = pos.getZ(i);
            pos.setY(i, 0.65 * Math.sin(k * x) * Math.cos(k * z));
          }
          pos.needsUpdate = true;
          surfGeo.computeVertexNormals();
          const newWire = new THREE.WireframeGeometry(surfGeo);
          surfWire.geometry.dispose();
          surfWire.geometry = newWire;
        }

        const y0 = 0.65 * Math.sin(k * x0) * Math.cos(k * z0);
        const dfdxCur = 0.65 * k * Math.cos(k * x0) * Math.cos(k * z0);
        const dfdzCur = -0.65 * k * Math.sin(k * x0) * Math.sin(k * z0);
        const normal = new THREE.Vector3(-dfdxCur, 1, -dfdzCur).normalize();

        marker.position.set(x0, y0, z0);
        tangentMesh.position.set(x0, y0, z0);
        tangentMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal);
        normalArrow.position.set(x0, y0, z0);
        normalArrow.setDirection(normal);
      }

      // Update Mode 2 stereometric slice
      if (curMode === "section") {
        const h = sliceHRef.current;
        slicePlane.position.y = h;
        if (Math.abs(h - lastSliceH) > 0.002) {
          lastSliceH = h;
          const pts = computeOctahedronSlice(R, h);
          sliceLoopGeo.setFromPoints(pts);

          // Fan triangulate convex slice polygon
          if (pts.length >= 3) {
            const triVerts: number[] = [];
            for (let i = 1; i < pts.length - 1; i++) {
              triVerts.push(
                pts[0].x, pts[0].y, pts[0].z,
                pts[i].x, pts[i].y, pts[i].z,
                pts[i + 1].x, pts[i + 1].y, pts[i + 1].z
              );
            }
            slicePolyGeo.setAttribute(
              "position",
              new THREE.Float32BufferAttribute(triVerts, 3)
            );
            slicePolyGeo.computeVertexNormals();
            slicePolyMesh.visible = true;
          } else {
            slicePolyMesh.visible = false;
          }

          vertexDots.forEach((dot, idx) => {
            if (idx < pts.length) {
              dot.visible = true;
              dot.position.copy(pts[idx]);
            } else {
              dot.visible = false;
            }
          });
        }
      }

      // Update Mode 3 BFS/DFS traversal colors
      if (curMode === "tree") {
        const visited = visitedSetRef.current;
        const latest = latestNodeRef.current;
        nodeMats.forEach((mat, idx) => {
          const isLatest = idx === latest;
          const isVisited = visited.has(idx);
          const targetCol = isLatest
            ? redInkColor
            : isVisited
              ? inkColor
              : paperColor;
          mat.color.lerp(targetCol, 0.22);
          const s = isLatest ? 1.32 + Math.sin(elapsed * 8) * 0.08 : isVisited ? 1.08 : 1.0;
          nodeMeshes[idx].scale.setScalar(s);
        });
      }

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
      disposeObject3D(root);
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <section className="notebook-card border border-[#c9c3b4] p-5 sm:p-7">
      <div className="flex flex-col gap-2 border-b border-[#e0dbce] pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[10px] font-semibold tracking-[0.14em] uppercase text-[#5c5850]">
            {t.eyebrow}
          </p>
          <h2
            className="mt-1 text-2xl font-medium text-[#141414] sm:text-3xl"
            style={{ fontFamily: "var(--font-newsreader), Georgia, serif" }}
          >
            {t.title}
          </h2>
        </div>
        <p className="max-w-md text-xs leading-relaxed text-[#4f4b43] sm:text-sm">
          {t.subtitle}
        </p>
      </div>

      {/* Mode Tabs */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {(["surface", "section", "tree"] as SketchMode[]).map((tab) => {
            const active = mode === tab;
            return (
              <button
                key={tab}
                type="button"
                aria-pressed={active}
                onClick={() => setMode(tab)}
                className="cursor-pointer border px-3 py-1.5 font-mono text-[11px] font-semibold uppercase transition-colors"
                style={{
                  borderColor: "#141414",
                  backgroundColor: active ? "#141414" : "#fcfbf7",
                  color: active ? "#f8f6f0" : "#141414",
                }}
              >
                {t.tabs[tab]}
              </button>
            );
          })}
        </div>

        {!fallbackMode && (
          <button
            type="button"
            aria-label={paused ? t.playLabel : t.pauseLabel}
            onClick={() => setPaused((v) => !v)}
            className="cursor-pointer border border-[#c9c3b4] px-2.5 py-1 font-mono text-[11px] text-[#141414] hover:border-[#141414]"
          >
            {paused ? "▶" : "❚❚"}
          </button>
        )}
      </div>

      {/* 3D Canvas Area */}
      <div className="relative mt-4 h-[300px] w-full border border-[#c9c3b4] bg-[#f8f6f0]/70 sm:h-[360px]">
        <div ref={hostRef} className="h-full w-full" />

        {(!ready || fallbackMode) && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6 font-mono text-xs text-[#5c5850]">
            {t.tabs[mode]}
          </div>
        )}

        <span className="pointer-events-none absolute bottom-2 left-3 font-mono text-[10px] uppercase text-[#5c5850]">
          {t.dragHint}
        </span>

        {mode === "surface" && (
          <div className="pointer-events-none absolute right-3 top-3 border border-[#c9c3b4] bg-[#fcfbf7]/92 px-3 py-2 font-mono text-[10px] text-[#141414]">
            <p className="font-semibold text-[#d9381e]">
              f({pointX.toFixed(2)}, 0.35) = {fxVal.toFixed(2)}
            </p>
            <p className="mt-0.5 text-[#4f4b43]">
              ∂f/∂x = {dfdx.toFixed(2)} · ∂f/∂y = {dfdy.toFixed(2)}
            </p>
          </div>
        )}

        {mode === "section" && (
          <div className="pointer-events-none absolute right-3 top-3 border border-[#c9c3b4] bg-[#fcfbf7]/92 px-3 py-2 font-mono text-[10px] text-[#141414]">
            <p className="font-semibold text-[#d9381e]">y = {sliceH.toFixed(2)}</p>
            <p className="mt-0.5 text-[#4f4b43]">
              {Math.abs(sliceH) < 1.6
                ? locale === "pl"
                  ? "Przekrój: kwadrat (4 wierzchołki)"
                  : "Cross-section: Square (4 vertices)"
                : locale === "pl"
                  ? "Wierzchołek styczny"
                  : "Tangent vertex"}
            </p>
          </div>
        )}
      </div>

      {/* Mode-Specific Controls */}
      <div className="mt-4 flex flex-wrap items-center gap-6 border-t border-[#e0dbce] pt-4">
        {mode === "surface" && (
          <>
            <div className="min-w-[180px] flex-1">
              <div className="mb-1 flex justify-between font-mono text-[10px] uppercase text-[#4f4b43]">
                <label htmlFor="tutor-point-x">{t.pointLabel}</label>
                <span className="font-semibold text-[#d9381e]">{pointX.toFixed(2)}</span>
              </div>
              <input
                id="tutor-point-x"
                type="range"
                min={-1.4}
                max={1.4}
                step={0.05}
                value={pointX}
                onChange={(e) => setPointX(parseFloat(e.target.value))}
                className="ink-slider w-full"
              />
            </div>
            <div className="min-w-[180px] flex-1">
              <div className="mb-1 flex justify-between font-mono text-[10px] uppercase text-[#4f4b43]">
                <label htmlFor="tutor-wave-k">{t.waveLabel}</label>
                <span className="font-semibold text-[#141414]">{waveK.toFixed(2)}</span>
              </div>
              <input
                id="tutor-wave-k"
                type="range"
                min={0.8}
                max={2.6}
                step={0.05}
                value={waveK}
                onChange={(e) => setWaveK(parseFloat(e.target.value))}
                className="ink-slider w-full"
              />
            </div>
          </>
        )}

        {mode === "section" && (
          <div className="min-w-[240px] flex-1">
            <div className="mb-1 flex justify-between font-mono text-[10px] uppercase text-[#4f4b43]">
              <label htmlFor="tutor-slice-h">{t.sliceLabel}</label>
              <span className="font-semibold text-[#d9381e]">{sliceH.toFixed(2)}</span>
            </div>
            <input
              id="tutor-slice-h"
              type="range"
              min={-1.45}
              max={1.45}
              step={0.05}
              value={sliceH}
              onChange={(e) => setSliceH(parseFloat(e.target.value))}
              className="ink-slider w-full"
            />
          </div>
        )}

        {mode === "tree" && (
          <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setVisitedCount(0);
                  setTraversalKind(null);
                  window.setTimeout(() => setTraversalKind("bfs"), 10);
                }}
                className="cursor-pointer border border-[#141414] bg-[#141414] px-3 py-1.5 font-mono text-[11px] font-semibold uppercase text-[#f8f6f0] hover:bg-[#d9381e] hover:border-[#d9381e]"
              >
                {t.runBfs}
              </button>
              <button
                type="button"
                onClick={() => {
                  setVisitedCount(0);
                  setTraversalKind(null);
                  window.setTimeout(() => setTraversalKind("dfs"), 10);
                }}
                className="cursor-pointer border border-[#141414] bg-[#fcfbf7] px-3 py-1.5 font-mono text-[11px] font-semibold uppercase text-[#141414] hover:bg-[#141414] hover:text-[#f8f6f0]"
              >
                {t.runDfs}
              </button>
              <button
                type="button"
                onClick={() => {
                  setTraversalKind(null);
                  setVisitedCount(0);
                }}
                className="cursor-pointer border border-[#c9c3b4] px-3 py-1.5 font-mono text-[11px] uppercase text-[#5c5850] hover:border-[#141414] hover:text-[#141414]"
              >
                {t.resetTraversal}
              </button>
            </div>

            {traversalOrder.length > 0 && (
              <p className="font-mono text-[11px] text-[#3d3a34]">
                <span className="font-semibold uppercase text-[#5c5850]">
                  {t.traversalOrder} ({traversalKind?.toUpperCase()}):{" "}
                </span>
                {traversalOrder
                  .slice(0, visitedCount)
                  .map((id) => TREE_NODES[id].label)
                  .join(" → ")}
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
