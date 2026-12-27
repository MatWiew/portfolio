import { airfoilVariants, type AirfoilVariant } from "@/content/airfoil/data";

function lerp(a: number, b: number, t: number) {
  return (1 - t) * a + t * b;
}

function smoothstep(x: number, min: number, max: number) {
  const t = Math.min(1, Math.max(0, (x - min) / (max - min)));
  return t * t * (3 - 2 * t);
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
  const clampedAoa = Math.min(20, Math.max(0, aoaDeg));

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
    cl = lerp(v1.cl, v3.cl, Math.sin(t * Math.PI * 0.5) * 0.35 + t * 0.65);
    cd = lerp(v1.cd, v3.cd, t * t);
  } else {
    // 10° -> 14° gentle climb/plateau -> rapid stall drop to V4 at 20°
    const t = (clampedAoa - 10) / 10;
    const stallBlend = smoothstep(clampedAoa, 13.0, 19.5);
    const peakCl = 1.44;
    const preStallCl = lerp(v3.cl, peakCl, Math.min(t * 2.2, 1));
    cl = lerp(preStallCl, v4.cl, stallBlend);
    // Drag accelerates sharply past stall onset
    const dragRamp = Math.pow(t, 2.35);
    cd = lerp(v3.cd, v4.cd, dragRamp);
  }

  // Apply Reynolds shift from V1 -> V2 when at 60 m/s
  if (velocityMs === 60) {
    const clRatio = v2.cl / v1.cl;
    const cdRatio = v2.cd / v1.cd;
    cl *= lerp(clRatio, 1.0, smoothstep(clampedAoa, 0, 15));
    cd *= lerp(cdRatio, 0.96, smoothstep(clampedAoa, 0, 15));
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
