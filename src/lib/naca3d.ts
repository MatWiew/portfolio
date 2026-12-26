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

  // Compute chordwise (0..1), spanwise (0..1 from centerline), and side attributes for Cp shader
  const pos = geometry.getAttribute("position");
  const count = pos.count;
  const aChord = new Float32Array(count);
  const aSide = new Float32Array(count);
  const aSpanNorm = new Float32Array(count);
  const norm = geometry.getAttribute("normal");
  const halfSpan = Math.max(span * 0.5, 1e-4);

  for (let i = 0; i < count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ny = norm ? norm.getY(i) : 0;
    const chordFrac = THREE.MathUtils.clamp(x / chord + 0.25, 0, 1);
    aChord[i] = chordFrac;
    aSpanNorm[i] = THREE.MathUtils.clamp(Math.abs(z) / halfSpan, 0, 1);
    // Inverted wing: underside (y < 0 / ny < 0) is the low-pressure suction surface
    aSide[i] = ny < -0.05 || (Math.abs(ny) <= 0.05 && y < 0) ? 1.0 : -1.0;
  }

  geometry.setAttribute("aChord", new THREE.BufferAttribute(aChord, 1));
  geometry.setAttribute("aSide", new THREE.BufferAttribute(aSide, 1));
  geometry.setAttribute("aSpanNorm", new THREE.BufferAttribute(aSpanNorm, 1));

  return { geometry, chordLength: chord, span };
}

/**
 * Next-gen F1 / Modern Aero spectral Cp ShaderMaterial for an inverted NACA 4412 wing.
 * Continuous analytical pressure field Cp ∈ [-3.2, +1.0] wrapping smoothly around the
 * stagnation nose, with 3D elliptic wingtip relief, fwidth() antialiased iso-Cp contours,
 * and animated boundary-layer surface LIC streaks that detach past stall (~14°–20°).
 */
export function createPressureShaderMaterial(chordLength = 2.65): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uAoa: { value: 10.0 },
      uVelocity: { value: 30.0 },
      uTime: { value: 0.0 },
      uChord: { value: chordLength },
    },
    vertexShader: /* glsl */ `
      attribute float aChord;
      attribute float aSpanNorm;
      varying float vChord;
      varying float vSpanNorm;
      varying vec3 vLocalPos;
      varying vec3 vLocalNorm;
      varying vec3 vNormalView;
      varying vec3 vViewPos;

      void main() {
        vChord = aChord;
        vSpanNorm = aSpanNorm;
        vLocalPos = position;
        vLocalNorm = normalize(normal);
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
      uniform float uChord;
      varying float vChord;
      varying float vSpanNorm;
      varying vec3 vLocalPos;
      varying vec3 vLocalNorm;
      varying vec3 vNormalView;
      varying vec3 vViewPos;

      // 6-stop F1 / Modern Aero Spectral LUT:
      // t = 0.0 (Cp +1.0 stagnation) -> Navy -> Cobalt -> Ice Cyan (0.0) -> Aero Amber -> Flame Orange -> White-Gold (Cp -3.2 peak suction)
      vec3 f1AeroLut(float t) {
        vec3 c0 = vec3(0.031, 0.110, 0.439); // #081c70 deep stagnation navy
        vec3 c1 = vec3(0.063, 0.341, 0.820); // #1057d1 cobalt blue
        vec3 c2 = vec3(0.102, 0.741, 0.878); // #1abde0 ice cyan (neutral Cp ≈ 0)
        vec3 c3 = vec3(0.961, 0.561, 0.078); // #f58f14 aero gold/amber
        vec3 c4 = vec3(1.000, 0.271, 0.020); // #ff4505 flame orange
        vec3 c5 = vec3(1.000, 0.949, 0.678); // #fff2ad incandescent white-gold

        if (t < 0.20) return mix(c0, c1, t / 0.20);
        if (t < 0.42) return mix(c1, c2, (t - 0.20) / 0.22);
        if (t < 0.64) return mix(c2, c3, (t - 0.42) / 0.22);
        if (t < 0.84) return mix(c3, c4, (t - 0.64) / 0.20);
        return mix(c4, c5, (t - 0.84) / 0.16);
      }

      void main() {
        float aoaClamped = clamp(uAoa, 0.0, 20.0);
        float aoaLift = aoaClamped / 12.0;
        float stall = smoothstep(13.2, 19.5, aoaClamped);
        float velScale = mix(0.88, 1.09, clamp((uVelocity - 30.0) / 30.0, 0.0, 1.0));

        // Continuous surface side blending (+1 = inverted underside suction, -1 = upper pressure)
        float sideBlend = clamp(
          -vLocalNorm.y * 1.4 - (vLocalPos.y / max(0.08 * uChord, 0.01)) * 0.3,
          -1.0,
          1.0
        );

        // 3D elliptic wingtip pressure relief (curves iso-contours realistically at tips)
        float tipLoading = 1.0 - 0.34 * smoothstep(0.66, 1.0, vSpanNorm);

        // Stagnation point wraps smoothly onto the upper nose as AoA increases
        float stagX = 0.012 + 0.032 * clamp(aoaClamped / 20.0, 0.0, 1.0);
        float stagYOffset = 0.45 * clamp(aoaClamped / 12.0, 0.18, 1.0);
        float stagD2 = pow((vChord - stagX) * 4.2, 2.0) + pow(sideBlend + stagYOffset, 2.0);
        float cpStag = 1.02 * exp(-stagD2 * 2.6);

        // Leading-edge suction spike & NACA 4412 mid-camber roof on underside
        float suctionMask = smoothstep(-0.22, 0.52, sideBlend);
        float leSpike = exp(-pow((vChord - 0.065) / 0.135, 2.0));
        float camberRoof = exp(-pow((vChord - 0.38) / 0.31, 2.0));
        float trailingRecovery = smoothstep(1.0, 0.68, vChord);

        float attachedSuction =
          (2.60 * leSpike + 1.38 * camberRoof) *
          (0.54 + 0.94 * aoaLift) *
          velScale *
          tipLoading *
          mix(0.48, 1.0, trailingRecovery);

        // Separation point moves upstream from TE (0.96) toward 0.30 at deep stall
        float xSep = mix(0.96, 0.30, stall);
        float sepMask = smoothstep(xSep - 0.08, xSep + 0.14, vChord) * stall;
        float eddyWave =
          0.16 * sin(vChord * 19.0 - uTime * 7.5 + vSpanNorm * 6.0) +
          0.09 * cos(vChord * 31.0 - uTime * 11.0 - vLocalPos.z * 8.0);

        float stalledCp = -0.58 + eddyWave * stall;
        float suctionCp = mix(-attachedSuction, stalledCp, sepMask * 0.88);
        // Overall suction peak also collapses slightly past stall
        suctionCp *= mix(1.0, 0.64, stall * smoothstep(0.10, 0.45, vChord));

        // Mild positive pressure loading on upper surface
        float pressureMask = smoothstep(0.20, -0.55, sideBlend);
        float pressureCp =
          (0.12 + 0.42 * (1.0 - vChord) * (0.45 + 0.65 * clamp(aoaClamped / 14.0, 0.0, 1.0))) *
          tipLoading -
          0.14 * smoothstep(0.75, 1.0, vChord);

        // Combine stagnation lobe, suction underside, and upper pressure continuously
        float cp = cpStag + suctionMask * suctionCp + pressureMask * pressureCp;
        // Blend smoothly near trailing edge to avoid sharp upper/lower discontinuity
        cp = mix(cp, -0.05 + 0.12 * tipLoading + eddyWave * 0.45 * sepMask, smoothstep(0.90, 1.0, vChord));
        // Slight wingtip core roll-up relief
        cp *= mix(1.0, 0.86, smoothstep(0.92, 1.0, vSpanNorm) * (1.0 - smoothstep(0.0, 0.15, cp)));
        cp = clamp(cp, -3.2, 1.0);

        // Map Cp ∈ [-3.2, +1.0] -> LUT coordinate t ∈ [0, 1]
        float t = clamp((1.0 - cp) / 4.2, 0.0, 1.0);
        vec3 baseColor = f1AeroLut(t);

        // Endcap mask: render flat vertical wingtip faces as dark machined carbon section-cuts
        float isEndcap = smoothstep(0.76, 0.90, abs(vLocalNorm.z));
        float skinMask = 1.0 - isEndcap;
        baseColor = mix(baseColor, vec3(0.075, 0.085, 0.11), isEndcap * 0.94);

        // Crisp screen-space antialiased fwidth() iso-Cp contour lines every ΔCp = 0.24
        float contourStep = cp / 0.24;
        float distToIso = abs(fract(contourStep - 0.5) - 0.5);
        float fw = max(fwidth(contourStep), 0.004);
        float isoLine = 1.0 - smoothstep(fw * 0.35, fw * 1.45, distToIso);
        // Stronger major contours every 2 lines (ΔCp = 0.48)
        float majorStep = cp / 0.48;
        float majorDist = abs(fract(majorStep - 0.5) - 0.5);
        float majorFw = max(fwidth(majorStep), 0.004);
        float majorLine = 1.0 - smoothstep(majorFw * 0.45, majorFw * 1.85, majorDist);
        baseColor = mix(baseColor, vec3(0.025, 0.035, 0.06), (isoLine * 0.42 + majorLine * 0.36) * skinMask);
        baseColor += vec3(1.0, 0.96, 0.88) * majorLine * 0.12 * skinMask * smoothstep(0.45, 0.95, t);

        // Subtle animated boundary-layer surface LIC streaks (detach into eddies aft of xSep)
        float flowSpeed = mix(3.4, 6.2, clamp((uVelocity - 30.0) / 30.0, 0.0, 1.0));
        float attachedStreak = sin(vLocalPos.z * 52.0 + sin(vChord * 9.0) * 1.5);
        float streakPulse = 0.5 + 0.5 * sin(vChord * 22.0 - uTime * flowSpeed + vLocalPos.z * 9.0);
        float attachedLic = smoothstep(0.55, 0.96, attachedStreak) * streakPulse;

        float eddyLic =
          smoothstep(0.35, 0.9, sin(vChord * 28.0 - uTime * 4.8 + sin(vLocalPos.z * 20.0) * 2.2)) *
          (0.65 + 0.35 * sin(vLocalPos.z * 34.0 + uTime * 5.2));
        float licStrength = mix(attachedLic, eddyLic, sepMask) * skinMask;
        float licAlpha = mix(0.08, 0.20, sepMask) * (0.45 + 0.55 * suctionMask);
        baseColor += vec3(0.95, 0.97, 1.0) * licStrength * licAlpha;

        // Highlight separation line faintly when stalling
        float sepLine = exp(-pow((vChord - xSep) / 0.028, 2.0)) * stall * suctionMask * skinMask;
        baseColor = mix(baseColor, vec3(1.0, 0.92, 0.45), sepLine * 0.55);

        // Studio diffuse + specular sheen + crisp Fresnel rim
        vec3 N = normalize(vNormalView);
        vec3 V = normalize(vViewPos);
        vec3 L = normalize(vec3(0.42, 0.78, 0.58));
        vec3 H = normalize(L + V);

        float diff = 0.68 + 0.32 * max(dot(N, L), 0.0);
        float spec = pow(max(dot(N, H), 0.0), 36.0) * 0.24;
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.8);

        vec3 rimColor = mix(vec3(0.42, 0.72, 1.0), vec3(1.0, 0.52, 0.18), smoothstep(0.45, 0.92, t));
        vec3 finalColor = baseColor * diff + vec3(spec) + rimColor * fresnel * 0.28;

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
