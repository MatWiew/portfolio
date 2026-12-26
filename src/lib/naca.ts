export interface Point2D {
  x: number;
  y: number;
}

/**
 * Generates coordinates for a NACA 4-digit airfoil using cosine spacing.
 * Default parameters correspond to NACA 4412: m = 0.04, p = 0.4, t = 0.12.
 * Set `inverted = true` to flip y (downforce wing orientation).
 */
export function generateNaca4(options?: {
  m?: number;
  p?: number;
  t?: number;
  samples?: number;
  inverted?: boolean;
  aoaDeg?: number;
}): {
  upper: Point2D[];
  lower: Point2D[];
  camber: Point2D[];
  outline: Point2D[];
} {
  const m = options?.m ?? 0.04;
  const p = options?.p ?? 0.4;
  const t = options?.t ?? 0.12;
  const samples = options?.samples ?? 64;
  const inverted = options?.inverted ?? true;
  const aoaRad = ((options?.aoaDeg ?? 0) * Math.PI) / 180;

  const upper: Point2D[] = [];
  const lower: Point2D[] = [];
  const camber: Point2D[] = [];

  for (let i = 0; i <= samples; i++) {
    const beta = (Math.PI * i) / samples;
    const x = 0.5 * (1 - Math.cos(beta));

    // Standard closed trailing edge thickness distribution
    const yt =
      5 *
      t *
      (0.2969 * Math.sqrt(x) -
        0.126 * x -
        0.3516 * x * x +
        0.2843 * x * x * x -
        0.1036 * x * x * x * x);

    let yc = 0;
    let dycDx = 0;

    if (p > 0 && x < p) {
      yc = (m / (p * p)) * (2 * p * x - x * x);
      dycDx = ((2 * m) / (p * p)) * (p - x);
    } else if (p > 0) {
      yc =
        (m / ((1 - p) * (1 - p))) * (1 - 2 * p + 2 * p * x - x * x);
      dycDx = ((2 * m) / ((1 - p) * (1 - p))) * (p - x);
    }

    const theta = Math.atan(dycDx);
    const xu = x - yt * Math.sin(theta);
    const yu = yc + yt * Math.cos(theta);
    const xl = x + yt * Math.sin(theta);
    const yl = yc - yt * Math.cos(theta);

    const sign = inverted ? -1 : 1;
    upper.push({ x: xu, y: sign * yu });
    lower.push({ x: xl, y: sign * yl });
    camber.push({ x, y: sign * yc });
  }

  const rotate = (pt: Point2D): Point2D => {
    if (aoaRad === 0) return pt;
    // Rotate about quarter-chord (0.25, 0) nose-down for positive downforce AoA
    const cx = pt.x - 0.25;
    const cy = pt.y;
    const angle = inverted ? aoaRad : -aoaRad;
    return {
      x: 0.25 + cx * Math.cos(angle) - cy * Math.sin(angle),
      y: cx * Math.sin(angle) + cy * Math.cos(angle),
    };
  };

  const rUpper = upper.map(rotate);
  const rLower = lower.map(rotate);
  const rCamber = camber.map(rotate);
  const outline = [...rUpper, ...[...rLower].reverse().slice(1)];

  return { upper: rUpper, lower: rLower, camber: rCamber, outline };
}

export function nacaToSvgPath(
  points: Point2D[],
  width: number,
  height: number,
  padX = 24,
  closed = true
): string {
  const scale = width - padX * 2;
  const midY = height / 2;
  const d = points
    .map((pt, idx) => {
      const sx = (padX + pt.x * scale).toFixed(2);
      // SVG y axis points downward, so negate math y
      const sy = (midY - pt.y * scale).toFixed(2);
      return `${idx === 0 ? "M" : "L"}${sx},${sy}`;
    })
    .join(" ");
  return closed ? `${d} Z` : d;
}
