import * as THREE from "three";
import { airfoilVariants, type AirfoilVariant } from "@/content/airfoil/data";
import { generateNaca4 } from "./naca";

export interface AirfoilWingBuild {
  geometry: THREE.ExtrudeGeometry;
  chordLength: number;
  span: number;
}

/**
 * Builds an extruded 3D inverted NACA 4412 wing centered so the quarter-chord
 * pivot sits at x = 0, y = 0, z = 0. Includes custom `aChord` (0 = LE, 1 = TE)
 * and `aSide` (+1 suction underside, -1 pressure upper side) attributes for the
 * Cp pressure shader.
 */
export function buildNacaWingGeometry(options?: {
  chord?: number;
  span?: number;
  samples?: number;
  bevel?: boolean;
}): AirfoilWingBuild {
  const chord = options?.chord ?? 2.6;
  const span = options?.span ?? 1.8;
  const samples = options?.samples ?? 64;
  const bevel = options?.bevel ?? true;

  const { outline } = generateNaca4({
    m: 0.04,
    p: 0.4,
    t: 0.12,
    samples,
    inverted: true,
    aoaDeg: 0,
  });

  // Offset by quarter-chord (0.25) so pitching rotates realistically around c/4
  const shape = new THREE.Shape();
  outline.forEach((pt, idx) => {
    const sx = (pt.x - 0.25) * chord;
    const sy = pt.y * chord;
    if (idx === 0) shape.moveTo(sx, sy);
    else shape.lineTo(sx, sy);
  });
  shape.closePath();

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: span,
    bevelEnabled: bevel,
    bevelSegments: bevel ? 2 : 0,
    steps: 6,
    bevelSize: bevel ? 0.015 : 0,
    bevelThickness: bevel ? 0.015 : 0,
    curveSegments: 1,
  });

  // Center span along Z
  geometry.translate(0, 0, -span / 2);
  geometry.computeVertexNormals();

  // Compute chordwise (0..1) and suction/pressure side attributes for Cp shader
  const pos = geometry.getAttribute("position");
  const count = pos.count;
  const aChord = new Float32Array(count);
  const aSide = new Float32Array(count);
  const norm = geometry.getAttribute("normal");

  for (let i = 0; i < count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const ny = norm ? norm.getY(i) : 0;
    const chordFrac = THREE.MathUtils.clamp(x / chord + 0.25, 0, 1);
    aChord[i] = chordFrac;
    // Inverted wing: underside (y < 0 / ny < 0) is the low-pressure suction surface
    aSide[i] = ny < -0.05 || (Math.abs(ny) <= 0.05 && y < 0) ? 1.0 : -1.0;
  }

  geometry.setAttribute("aChord", new THREE.BufferAttribute(aChord, 1));
  geometry.setAttribute("aSide", new THREE.BufferAttribute(aSide, 1));

  return { geometry, chordLength: chord, span };
}

/**
 * GLSL ShaderMaterial approximating pressure coefficient Cp distribution on an
 * inverted NACA 4412 airfoil. Strongly highlights suction peak under the LE at
 * 10° AoA and shows wake pressure collapse past stall (~15°–20°).
 */
export function createPressureShaderMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uAoa: { value: 10.0 },
      uVelocity: { value: 30.0 },
      uTime: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      attribute float aChord;
      attribute float aSide;
      varying float vChord;
      varying float vSide;
      varying vec3 vNormalView;
      varying vec3 vViewPos;

      void main() {
        vChord = aChord;
        vSide = aSide;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPosition.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uAoa;
      uniform float uVelocity;
      uniform float uTime;
      varying float vChord;
      varying float vSide;
      varying vec3 vNormalView;
      varying vec3 vViewPos;

      vec3 cpColormap(float t) {
        // 0.0 = deep high pressure blue, 0.35 = cyan, 0.65 = warm orange, 1.0 = peak suction amber/white
        vec3 c0 = vec3(0.06, 0.22, 0.72);
        vec3 c1 = vec3(0.14, 0.68, 0.88);
        vec3 c2 = vec3(0.24, 0.27, 0.32);
        vec3 c3 = vec3(1.00, 0.30, 0.00);
        vec3 c4 = vec3(0.99, 0.82, 0.12);
        if (t < 0.25) return mix(c0, c1, t / 0.25);
        if (t < 0.50) return mix(c1, c2, (t - 0.25) / 0.25);
        if (t < 0.80) return mix(c2, c3, (t - 0.50) / 0.30);
        return mix(c3, c4, (t - 0.80) / 0.20);
      }

      void main() {
        float aoaNorm = clamp(uAoa / 12.0, 0.0, 1.25);
        float stall = smoothstep(13.5, 20.0, uAoa);
        float velBoost = mix(0.85, 1.08, clamp((uVelocity - 30.0) / 30.0, 0.0, 1.0));

        // Suction peak near leading edge on underside (vSide > 0)
        float lePeak = exp(-pow((vChord - 0.09) / 0.22, 2.0));
        float midCamber = exp(-pow((vChord - 0.42) / 0.32, 2.0));

        float cpIntensity = 0.44;
        if (vSide > 0.0) {
          float attachedSuction = (0.36 * lePeak + 0.24 * midCamber) * (0.45 + 0.78 * aoaNorm) * velBoost;
          // Post-stall pressure flattens & oscillates across trailing edge
          float wakeNoise = 0.08 * sin(vChord * 22.0 - uTime * 8.0) * stall;
          float stalledSuction = mix(attachedSuction, 0.18 + 0.14 * lePeak + wakeNoise, stall * 0.78);
          cpIntensity = clamp(0.46 + stalledSuction, 0.0, 1.0);
        } else {
          // Upper pressure surface
          float pressureLoad = (0.28 * lePeak + 0.18 * (1.0 - vChord)) * (0.35 + 0.65 * aoaNorm);
          cpIntensity = clamp(0.42 - pressureLoad + 0.08 * stall, 0.02, 0.65);
        }

        vec3 baseColor = cpColormap(cpIntensity);

        // Subtle iso-pressure contour lines every ~0.10
        float contour = abs(fract(cpIntensity * 10.0) - 0.5);
        float contourLine = 1.0 - smoothstep(0.0, 0.055, contour);
        baseColor = mix(baseColor, vec3(0.05, 0.06, 0.08), contourLine * 0.32);

        // Crisp engineering rim & diffuse shading
        vec3 N = normalize(vNormalView);
        vec3 V = normalize(vViewPos);
        vec3 L = normalize(vec3(0.4, 0.8, 0.6));
        float diff = 0.72 + 0.28 * max(dot(N, L), 0.0);
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.0);

        vec3 finalColor = baseColor * diff + vec3(1.0, 0.55, 0.25) * fresnel * 0.28;
        gl_FragColor = vec4(finalColor, 1.0);
      }
    `,
  });
}

export interface InterpolatedTelemetry {
  matchedVariant: AirfoilVariant | null;
  downforceN: number;
  dragN: number;
  cl: number;
  cd: number;
  ld: number;
  reynolds: string;
  isStalled: boolean;
  isVerified: boolean;
}

/**
 * Anchored directly on verified ANSYS Fluent 26.1.0 results (V1–V4).
 * Returns exact Fluent values when within ±0.25° of a verified variant,
 * and smooth physically consistent interpolation with V² scaling elsewhere.
 */
export function interpolateAirfoilTelemetry(
  aoaDeg: number,
  velocityMs: 30 | 60
): InterpolatedTelemetry {
  const clampedAoa = THREE.MathUtils.clamp(aoaDeg, 0, 20);

  // Check exact match with V1–V4
  const exact = airfoilVariants.find(
    (v) =>
      Math.abs(v.aoaDeg - clampedAoa) <= 0.25 && v.velocityMs === velocityMs
  );

  if (exact) {
    return {
      matchedVariant: exact,
      downforceN: exact.downforceN,
      dragN: exact.dragN,
      cl: exact.cl,
      cd: exact.cd,
      ld: exact.ld,
      reynolds: exact.reynolds,
      isStalled: clampedAoa >= 15.5,
      isVerified: true,
    };
  }

  // Anchor points at 30 m/s from verified Fluent runs
  const v1 = airfoilVariants[0]; // 0°, 30 m/s
  const v2 = airfoilVariants[1]; // 0°, 60 m/s
  const v3 = airfoilVariants[2]; // 10°, 30 m/s
  const v4 = airfoilVariants[3]; // 20°, 30 m/s

  // Base coefficients at 30 m/s
  let cl = v1.cl;
  let cd = v1.cd;

  if (clampedAoa <= 10) {
    const t = clampedAoa / 10;
    // Slight concave curve typical of airfoil lift ramp
    cl = THREE.MathUtils.lerp(v1.cl, v3.cl, Math.sin(t * Math.PI * 0.5) * 0.35 + t * 0.65);
    cd = THREE.MathUtils.lerp(v1.cd, v3.cd, t * t);
  } else {
    // 10° -> 14° gentle climb/plateau -> rapid stall drop to V4 at 20°
    const t = (clampedAoa - 10) / 10;
    const stallBlend = THREE.MathUtils.smoothstep(clampedAoa, 13.0, 19.5);
    const peakCl = 1.44;
    const preStallCl = THREE.MathUtils.lerp(v3.cl, peakCl, Math.min(t * 2.2, 1));
    cl = THREE.MathUtils.lerp(preStallCl, v4.cl, stallBlend);
    // Drag accelerates sharply past stall onset
    const dragRamp = Math.pow(t, 2.35);
    cd = THREE.MathUtils.lerp(v3.cd, v4.cd, dragRamp);
  }

  // Apply Reynolds shift from V1 -> V2 when at 60 m/s
  if (velocityMs === 60) {
    const clRatio = v2.cl / v1.cl;
    const cdRatio = v2.cd / v1.cd;
    cl *= THREE.MathUtils.lerp(clRatio, 1.0, THREE.MathUtils.smoothstep(clampedAoa, 0, 15));
    cd *= THREE.MathUtils.lerp(cdRatio, 0.96, THREE.MathUtils.smoothstep(clampedAoa, 0, 15));
  }

  // Dynamic pressure q = 0.5 * rho * V^2 * A_ref (rho = 1.225, A_ref = 1.0)
  const q = 0.5 * 1.225 * velocityMs * velocityMs * 1.0;
  const downforceN = cl * q;
  const dragN = cd * q;
  const ld = dragN > 0 ? downforceN / dragN : 0;

  return {
    matchedVariant: null,
    downforceN,
    dragN,
    cl,
    cd,
    ld,
    reynolds: velocityMs === 60 ? "4.10×10⁶" : "2.05×10⁶",
    isStalled: clampedAoa >= 15.5,
    isVerified: false,
  };
}
