import { useId } from "react";

interface ProcessorLayer {
  label: string;
  top: string;
  face: string;
  edge: string;
}

const isometric = (x: number, y: number) => [125 + x - y * 0.62, 18 + x * 0.18 + y * 0.48];

export function ProcessorDiagram({ label, labels }: { label: string; labels: string[] }) {
  const titleId = useId();
  const palette = [
    { top: "#34405b", face: "#192238", edge: "#8294bb" },
    { top: "#d5aa62", face: "#78533d", edge: "#eac685" },
    { top: "#222e48", face: "#151d30", edge: "#7da0ff" },
    { top: "#25385c", face: "#172645", edge: "#789ee4" },
    { top: "#183f48", face: "#0f2931", edge: "#5ba2a3" },
    { top: "#594634", face: "#302938", edge: "#be9959" },
  ];
  const layers: ProcessorLayer[] = palette.map((colors, index) => ({ ...colors, label: labels[index] }));

  return (
    <figure className="absolute inset-0 mx-auto flex max-w-[560px] flex-col justify-center px-2">
      <svg
        role="img"
        aria-labelledby={titleId}
        viewBox="0 0 360 270"
        className="mx-auto min-h-0 w-full max-w-[90%] shrink"
      >
        <title id={titleId}>{label}</title>
        <path d="M66 61v172m257-146v151M145 66v180" stroke="#7998f0" strokeOpacity=".35" strokeDasharray="3 5" />
        {[...layers].reverse().map(({ label: layerLabel, top, face, edge }, reverseIndex) => {
          const index = layers.length - 1 - reverseIndex;
          const left = index % 2 === 0;
          const markerX = left ? 40 : 337;
          return (
            <g key={layerLabel} transform={`translate(0 ${index * 29 + 4})`}>
              <polygon points="65,64 135,17 322,51 251,99" fill={top} stroke={edge} />
              <path d="M65 64v7l186 35v-7m0 7 71-48v-7" fill={face} stroke={edge} strokeLinejoin="round" />
              {index === 0 && (
                <>
                  <polygon points="91,62 139,30 295,59 247,91" fill={face} stroke={edge} />
                  <text x="169" y="67" fill="#dce3f2" fontSize="12" fontFamily="monospace" transform="rotate(10 169 67)">MW-X9</text>
                </>
              )}
              {index === 2 && (
                <g transform="matrix(1 .18 -.62 .48 125 18)" stroke="#92b2ff">
                  {[0, 40, 100, 140].map((x) => (
                    <rect key={x} x={x + 5} y="14" width="31" height="62" rx="3" fill="#5579c8" />
                  ))}
                  <rect x="76" y="10" width="24" height="72" rx="3" fill="#869fb3" />
                </g>
              )}
              {index === 5 && (
                <g fill="#eac685">
                  {Array.from({ length: 60 }, (_, dot) => {
                    const [cx, cy] = isometric((dot % 12) * 14 + 10, Math.floor(dot / 12) * 14 + 12);
                    return <ellipse key={dot} cx={cx} cy={cy} rx="2.6" ry="1.55" />;
                  })}
                </g>
              )}
              <path d={left ? "M52 51h23l11-6" : "M325 77h-13l-11-6"} stroke={edge} fill="none" />
              <circle cx={markerX} cy={left ? 51 : 77} r="11" fill="#111520" stroke={edge} />
              <text x={markerX} y={left ? 51 : 77} dominantBaseline="central" textAnchor="middle" fill="#dce3f2" fontSize="13" fontFamily="monospace">
                {index + 1}
              </text>
            </g>
          );
        })}
      </svg>
      <ol className="mx-auto grid max-w-full grid-cols-2 gap-x-3 gap-y-1.5 px-1 font-mono text-[11px] leading-snug text-[#dce3f2] sm:text-xs">
        {layers.map(({ label: layerLabel }, index) => (
          <li key={layerLabel} className="flex items-start gap-1.5">
            <span aria-hidden="true" className="text-[#92b2ff]">{index + 1}</span>
            {layerLabel}
          </li>
        ))}
      </ol>
    </figure>
  );
}
