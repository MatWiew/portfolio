import { useId } from "react";

type Point3D = [x: number, y: number, z: number];
type SketchMode = "surface" | "section" | "tree";

interface TreeNode {
  id: number;
  label: string;
  left?: number;
  right?: number;
}

interface DiagramProps {
  mode: SketchMode;
  label: string;
  pointX: number;
  waveK: number;
  sliceH: number;
  nodes: TreeNode[];
  visited: number[];
}

const ink = "#3d3a34";
const pencil = "#807769";
const red = "#b32313";
const grid = Array.from({ length: 11 }, (_, i) => -1.8 + (3.6 * i) / 10);
const samples = Array.from({ length: 37 }, (_, i) => -1.8 + (3.6 * i) / 36);
const project = ([x, y, z]: Point3D) => [240 + x * 71 - z * 47, 150 - y * 61 + x * 14 + z * 28];
const points = (coordinates: Point3D[]) => coordinates.map((point) => project(point).join(",")).join(" ");

export function sketchSurfaceHeight(k: number, x: number, z: number): number {
  return 0.65 * Math.sin(k * x) * Math.cos(k * z);
}

function SurfaceDiagram({ pointX: x, waveK: k }: Pick<DiagramProps, "pointX" | "waveK">) {
  const y = sketchSurfaceHeight(k, x, 0.35);
  const dx = 0.65 * k * Math.cos(k * x) * Math.cos(k * 0.35);
  const dz = -0.65 * k * Math.sin(k * x) * Math.sin(k * 0.35);
  const tangentPlane: Point3D[] = [[-0.5, -0.42], [0.5, -0.42], [0.5, 0.42], [-0.5, 0.42]].map(
    ([u, v]) => [x + u, y + dx * u + dz * v, 0.35 + v],
  );
  const [cx, cy] = project([x, y, 0.35]);
  return (
    <>
      <g fill="none" stroke={pencil} strokeDasharray="4 5">
        <polyline points={points([[-2, 0, 0], [2, 0, 0]])} />
        <polyline points={points([[0, -0.85, 0], [0, 1.15, 0]])} />
        <polyline points={points([[0, 0, -2], [0, 0, 2]])} />
      </g>
      <g fill="none" stroke={ink} strokeWidth=".95" strokeOpacity=".73">
        {grid.map((v, i) => (
          <g key={i}>
            <polyline points={points(samples.map((u) => [u, sketchSurfaceHeight(k, u, v), v]))} />
            <polyline points={points(samples.map((u) => [v, sketchSurfaceHeight(k, v, u), u]))} />
          </g>
        ))}
      </g>
      <polygon points={points(tangentPlane)} fill={red} fillOpacity=".15" stroke={red} strokeWidth="1.5" />
      <circle cx={cx} cy={cy} r="5" fill={red} stroke="#f8f6f0" strokeWidth="1.5" />
    </>
  );
}

function SectionDiagram({ height }: { height: number }) {
  const radius = 1.65;
  const ring: Point3D[] = [[radius, 0, 0], [0, 0, radius], [-radius, 0, 0], [0, 0, -radius]];
  const apex: Point3D = [0, radius, 0];
  const base: Point3D = [0, -radius, 0];
  const width = radius - Math.abs(height);
  const slice: Point3D[] = [[width, height, 0], [0, height, width], [-width, height, 0], [0, height, -width]];
  return (
    <>
      <g fill="none" stroke={pencil} strokeDasharray="4 5">
        <polyline points={points([apex, [0, 0, -radius], base])} />
        <polyline points={points([apex, base])} />
      </g>
      <g fill={ink} fillOpacity=".045" stroke={ink} strokeWidth="1.4">
        <polygon points={points([apex, [radius, 0, 0], base, [-radius, 0, 0]])} />
        <polyline points={points([apex, [0, 0, radius], base])} fill="none" />
        <polyline points={points(ring.slice(0, 3))} fill="none" />
      </g>
      <polygon
        points={points([[-1.95, height, -1.95], [1.95, height, -1.95], [1.95, height, 1.95], [-1.95, height, 1.95]])}
        fill={red}
        fillOpacity=".06"
        stroke={red}
        strokeDasharray="5 5"
      />
      <polygon points={points(slice)} fill={red} fillOpacity=".27" stroke={red} strokeWidth="2" />
    </>
  );
}

function treePosition(id: number) {
  const level = Math.floor(Math.log2(id + 1));
  const slots = 2 ** level;
  const positionInLevel = id + 1 - slots;
  return { x: 16 + (448 / slots) * (positionInLevel + 0.5), y: 58 + 58 * level };
}

function TreeDiagram({ nodes, visited }: Pick<DiagramProps, "nodes" | "visited">) {
  return (
    <>
      <g stroke={pencil} strokeWidth="1.3">
        {nodes.map(({ id, left, right }) => {
          const from = treePosition(id);
          return [left, right].map((child) => {
            if (child === undefined) return null;
            const to = treePosition(child);
            return <line key={child} x1={from.x} y1={from.y} x2={to.x} y2={to.y} />;
          });
        })}
      </g>
      {nodes.map(({ id, label }) => {
        const { x, y } = treePosition(id);
        const order = visited.indexOf(id);
        const highlighted = order !== -1;
        return (
          <g key={id} textAnchor="middle" fontFamily="monospace">
            <circle cx={x} cy={y} r={16.5} fill={highlighted ? red : "#fcfbf7"} stroke={highlighted ? red : ink} strokeWidth="1.3" />
            <text x={x} y={y} dominantBaseline="central" fontSize="16" fill={highlighted ? "#fcfbf7" : ink}>{label}</text>
            {highlighted && <text x={x + 20} y={y - 14} fontSize="12" fontWeight="bold" fill={red}>{order + 1}</text>}
          </g>
        );
      })}
    </>
  );
}

export function TutorSketchpadDiagram({ mode, label, pointX, waveK, sliceH, nodes, visited }: DiagramProps) {
  const titleId = useId();
  return (
    <svg role="img" aria-labelledby={titleId} viewBox="0 0 480 290" className="absolute inset-0 mx-auto h-full w-full max-w-[640px]">
      <title id={titleId}>{label}</title>
      {mode === "surface" && <SurfaceDiagram pointX={pointX} waveK={waveK} />}
      {mode === "section" && <SectionDiagram height={sliceH} />}
      {mode === "tree" && <TreeDiagram nodes={nodes} visited={visited} />}
    </svg>
  );
}
