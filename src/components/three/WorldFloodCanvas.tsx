"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { detectWebGLSupport, getCappedPixelRatio } from "@/lib/threeUtils";
import type { WorldId } from "@/components/WorldProvider";

const WORLD_MODE: Record<WorldId, number> = {
  hub: 0,
  mech: 1,
  it: 2,
  tutor: 3,
};

interface WorldFloodCanvasProps {
  active: boolean;
  targetWorld: WorldId;
  origin: { x: number; y: number };
  progressRef: React.MutableRefObject<number>;
  fadeRef: React.MutableRefObject<number>;
}

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  varying vec2 vUv;
  uniform float uProgress;
  uniform float uFade;
  uniform float uTime;
  uniform vec2 uOrigin;
  uniform vec2 uResolution;
  uniform float uWorldMode;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float amp = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      v += amp * noise(p);
      p = rot * p * 2.02;
      amp *= 0.5;
    }
    return v;
  }

  // 8x8 Bayer ordered dithering threshold (0..1)
  float bayer8(vec2 pos) {
    vec2 p = mod(floor(pos), 8.0);
    float x = p.x;
    float y = p.y;
    // Recursive 4-level Bayer computation without array indexing
    float b = 0.0;
    float scale = 32.0;
    for (int i = 0; i < 3; i++) {
      float ix = mod(floor(x / exp2(float(2 - i))), 2.0);
      float iy = mod(floor(y / exp2(float(2 - i))), 2.0);
      float val = mix(mix(0.0, 2.0, ix), mix(3.0, 1.0, ix), iy);
      b += val * (scale / 3.0);
      scale *= 0.25;
    }
    return clamp(b / 15.0, 0.0, 1.0);
  }

  void main() {
    vec2 px = vUv * uResolution;
    float aspect = uResolution.x / max(uResolution.y, 1.0);

    vec2 uvCentered = vUv;
    vec2 origUv = uOrigin;
    vec2 dVec = vec2((uvCentered.x - origUv.x) * aspect, uvCentered.y - origUv.y);
    float dist = length(dVec);

    // Distance to farthest viewport corner from origin so flood always completes cleanly
    float maxDx = max(origUv.x, 1.0 - origUv.x) * aspect;
    float maxDy = max(origUv.y, 1.0 - origUv.y);
    float maxDist = length(vec2(maxDx, maxDy)) + 0.12;

    float eased = 1.0 - pow(1.0 - clamp(uProgress, 0.0, 1.0), 3.0);
    float radius = eased * maxDist;

    // ------------------------------------------------------------------
    // WORLD 1: MECHANICAL — Thermal CFD Shockwave + CAD Graphite Grid
    // ------------------------------------------------------------------
    if (abs(uWorldMode - 1.0) < 0.2) {
      float turb = fbm(dVec * 5.2 - vec2(uTime * 0.9, 0.0)) * 0.16;
      float waveFront = dist - (radius + turb * (1.0 - uProgress * 0.7));
      float mask = 1.0 - smoothstep(-0.01, 0.018, waveFront);
      float rim = exp(-pow(waveFront / 0.042, 2.0)) * (1.0 - smoothstep(0.82, 1.0, uProgress));
      float innerHeat = exp(-pow((waveFront + 0.05) / 0.09, 2.0)) * (1.0 - smoothstep(0.75, 1.0, uProgress));

      vec3 bg = vec3(0.082, 0.090, 0.102); // #15171a
      float majorX = step(mod(px.x, 120.0), 1.0);
      float majorY = step(mod(px.y, 120.0), 1.0);
      float minorX = step(mod(px.x, 24.0), 1.0);
      float minorY = step(mod(px.y, 24.0), 1.0);
      float grid = max(majorX, majorY) * 0.10 + max(minorX, minorY) * 0.04;
      vec3 col = bg + vec3(grid);
      vec3 orange = vec3(1.0, 0.302, 0.0); // #ff4d00
      vec3 hotCore = vec3(1.0, 0.78, 0.22);
      col = mix(col, orange, innerHeat * 0.55);
      col = mix(col, mix(orange, hotCore, 0.45), rim * 0.95);

      float alpha = clamp(max(mask, rim * 0.85), 0.0, 1.0) * uFade;
      gl_FragColor = vec4(col, alpha);
      return;
    }

    // ------------------------------------------------------------------
    // WORLD 2: IT — MW-OS Bayer 8x8 Ordered Dither Pixel Flood
    // ------------------------------------------------------------------
    if (abs(uWorldMode - 2.0) < 0.2) {
      float block = 6.0;
      vec2 qPx = floor(px / block) * block;
      vec2 qUv = qPx / uResolution;
      vec2 qVec = vec2((qUv.x - origUv.x) * aspect, qUv.y - origUv.y);
      float qDist = length(qVec);
      float jitter = (hash21(floor(px / block)) - 0.5) * 0.045;
      float band = (radius + jitter - qDist) / 0.24;
      float threshold = bayer8(px / block);
      float ditherMask = step(threshold, clamp(band, 0.0, 1.0));
      float solidMask = step(0.88, band);
      float edgeBand = step(0.0, band) * (1.0 - solidMask);

      // Fill completely once progress reaches 0.96
      float finalMask = max(ditherMask, smoothstep(0.95, 1.0, uProgress));
      vec3 obsidian = vec3(0.039, 0.047, 0.071); // #0a0c12
      vec3 cobalt = vec3(0.0, 0.267, 1.0);       // #0044ff
      float scan = mod(px.y, 4.0) < 1.0 ? 0.025 : 0.0;
      vec3 col = mix(obsidian + vec3(scan * 0.6, scan * 0.8, scan * 1.4), cobalt, edgeBand * (1.0 - smoothstep(0.82, 0.98, uProgress)));

      float alpha = finalMask * uFade;
      gl_FragColor = vec4(col, alpha);
      return;
    }

    // ------------------------------------------------------------------
    // WORLD 3: TUTORING — Capillary Ink-on-Paper Bleed + Ruled Lines
    // ------------------------------------------------------------------
    if (abs(uWorldMode - 3.0) < 0.2) {
      float fiber = fbm(px * 0.012 + vec2(0.0, uTime * 0.25)) * 0.19;
      float micro = noise(px * 0.065) * 0.04;
      float edge = dist - (radius + (fiber + micro) * (1.0 - uProgress * 0.55));
      float paperMask = 1.0 - smoothstep(-0.008, 0.015, edge);
      float inkRing = exp(-pow(edge / 0.026, 2.0)) * (1.0 - smoothstep(0.84, 1.0, uProgress));
      float bleedHalo = exp(-pow((edge + 0.018) / 0.065, 2.0)) * (1.0 - smoothstep(0.8, 1.0, uProgress));

      vec3 paper = vec3(0.973, 0.965, 0.941); // #f8f6f0
      float rule = step(mod(px.y, 32.0), 1.0) * 0.45;
      vec3 ruleCol = vec3(0.788, 0.765, 0.706); // #c9c3b4
      vec3 col = mix(paper, ruleCol, rule);

      // Ink bleed tint (warm dark sepia / charcoal)
      vec3 sepia = vec3(0.32, 0.28, 0.23);
      vec3 ink = vec3(0.078, 0.078, 0.078); // #141414
      col = mix(col, sepia, bleedHalo * 0.26);
      col = mix(col, ink, inkRing * 0.92);

      float alpha = clamp(max(paperMask, inkRing * 0.9), 0.0, 1.0) * uFade;
      gl_FragColor = vec4(col, alpha);
      return;
    }

    // ------------------------------------------------------------------
    // WORLD 0: HUB — Crisp Carbon Iris Flood
    // ------------------------------------------------------------------
    {
      float edge = dist - radius;
      float mask = 1.0 - smoothstep(-0.012, 0.012, edge);
      float rim = exp(-pow(edge / 0.022, 2.0)) * (1.0 - smoothstep(0.85, 1.0, uProgress));
      vec3 col = mix(vec3(0.039, 0.039, 0.039), vec3(0.92, 0.92, 0.92), rim * 0.75);
      float alpha = clamp(max(mask, rim * 0.75), 0.0, 1.0) * uFade;
      gl_FragColor = vec4(col, alpha);
    }
  }
`;

export function WorldFloodCanvas({
  active,
  targetWorld,
  origin,
  progressRef,
  fadeRef,
}: WorldFloodCanvasProps) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!active) return;
    const host = hostRef.current;
    if (!host || !detectWebGLSupport()) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: false,
        powerPreference: "high-performance",
        premultipliedAlpha: false,
      });
    } catch {
      return;
    }

    const dpr = getCappedPixelRatio(1.5, 1.25);
    renderer.setPixelRatio(dpr);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const geometry = new THREE.PlaneGeometry(2, 2);
    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uProgress: { value: progressRef.current },
        uFade: { value: fadeRef.current },
        uTime: { value: 0 },
        uOrigin: {
          value: new THREE.Vector2(
            origin.x / Math.max(window.innerWidth, 1),
            1 - origin.y / Math.max(window.innerHeight, 1)
          ),
        },
        uResolution: {
          value: new THREE.Vector2(
            window.innerWidth * dpr,
            window.innerHeight * dpr
          ),
        },
        uWorldMode: { value: WORLD_MODE[targetWorld] },
      },
    });

    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    const timer = new THREE.Timer();
    timer.connect(document);

    const handleResize = () => {
      const nextDpr = getCappedPixelRatio(1.5, 1.25);
      renderer.setPixelRatio(nextDpr);
      renderer.setSize(window.innerWidth, window.innerHeight);
      material.uniforms.uResolution.value.set(
        window.innerWidth * nextDpr,
        window.innerHeight * nextDpr
      );
    };
    window.addEventListener("resize", handleResize);

    renderer.setAnimationLoop(() => {
      timer.update();
      material.uniforms.uTime.value = timer.getElapsed();
      material.uniforms.uProgress.value = progressRef.current;
      material.uniforms.uFade.value = fadeRef.current;
      renderer.render(scene, camera);
    });

    return () => {
      renderer.setAnimationLoop(null);
      window.removeEventListener("resize", handleResize);
      timer.dispose();
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, [active, targetWorld, origin.x, origin.y, progressRef, fadeRef]);

  if (!active) return null;

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[90]"
    />
  );
}
