"use client";

import { useState } from "react";
import {
  airfoilVariants,
  convergenceData,
  type AirfoilVariant,
} from "@/content/airfoil/data";
import type { Locale } from "@/content/types";

type VariantId = AirfoilVariant["id"];

export function AirfoilCharts({ locale }: { locale: Locale }) {
  const [hoveredBar, setHoveredBar] = useState<string | null>(null);
  const [hoveredLd, setHoveredLd] = useState<string | null>(null);
  const [hoveredCl, setHoveredCl] = useState<string | null>(null);
  const [hoveredCd, setHoveredCd] = useState<string | null>(null);

  const [convMetric, setConvMetric] = useState<"cl" | "cd">("cl");
  const [activeVariants, setActiveVariants] = useState<Record<VariantId, boolean>>({
    v1: true,
    v2: true,
    v3: true,
    v4: true,
  });

  function toggleVariant(id: VariantId) {
    setActiveVariants((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      if (!Object.values(next).some(Boolean)) return prev; // Keep at least one visible
      return next;
    });
  }

  // Labels
  const lblDownforce = locale === "pl" ? "Siła docisku F_L [N]" : "Downforce F_L [N]";
  const lblDrag = locale === "pl" ? "Opór F_D [N]" : "Drag F_D [N]";
  const lblLd = locale === "pl" ? "Doskonałość aerodynamiczna L/D [-]" : "Aerodynamic Efficiency L/D [-]";
  const lblCl = locale === "pl" ? "Współczynnik docisku C_L vs α" : "Downforce Coeff. C_L vs α";
  const lblCd = locale === "pl" ? "Współczynnik oporu C_D vs α" : "Drag Coeff. C_D vs α";

  // 1. Force bars geometry
  const maxForce = 1000;
  const fChartW = 520;
  const fChartH = 220;
  const fPadL = 48;
  const fPadB = 42;
  const fPadT = 18;
  const fPlotW = fChartW - fPadL - 18;
  const fPlotH = fChartH - fPadT - fPadB;

  // 2. L/D bars geometry
  const maxLd = 60;

  // 3 & 4. AoA scatter/line geometry (30 m/s line + 60 m/s point)
  const v30 = airfoilVariants.filter((v) => v.velocityMs === 30);
  const v60 = airfoilVariants.find((v) => v.velocityMs === 60)!;
  const xForAoa = (aoa: number) => fPadL + (aoa / 20) * (fPlotW - 24) + 12;

  const yForCl = (val: number) => fPadT + fPlotH - (val / 1.6) * fPlotH;
  const yForCd = (val: number) => fPadT + fPlotH - (val / 0.35) * fPlotH;

  const clPath30 = v30
    .map((v, i) => `${i === 0 ? "M" : "L"}${xForAoa(v.aoaDeg).toFixed(1)},${yForCl(v.cl).toFixed(1)}`)
    .join(" ");
  const cdPath30 = v30
    .map((v, i) => `${i === 0 ? "M" : "L"}${xForAoa(v.aoaDeg).toFixed(1)},${yForCd(v.cd).toFixed(1)}`)
    .join(" ");

  // 5. Convergence history chart
  const enabledVariants = airfoilVariants.filter((v) => activeVariants[v.id]);
  const maxIter = Math.max(
    60,
    ...enabledVariants.map((v) => convergenceData[v.id][convMetric].at(-1)?.[0] ?? 0)
  );
  const allConvVals = enabledVariants.flatMap((v) =>
    convergenceData[v.id][convMetric].map((p) => p[1])
  );
  const minVal = Math.min(...allConvVals);
  const maxVal = Math.max(...allConvVals);
  const valSpan = Math.max(0.005, maxVal - minVal);
  const yMin = Math.max(0, minVal - valSpan * 0.08);
  const yMax = maxVal + valSpan * 0.08;

  const cW = 920;
  const cH = 280;
  const cPadL = 62;
  const cPadR = 20;
  const cPadT = 20;
  const cPadB = 42;
  const cPlotW = cW - cPadL - cPadR;
  const cPlotH = cH - cPadT - cPadB;

  const cx = (iter: number) => cPadL + (iter / maxIter) * cPlotW;
  const cy = (val: number) => cPadT + cPlotH - ((val - yMin) / (yMax - yMin)) * cPlotH;

  return (
    <div className="space-y-8">
      {/* 2x2 Comparison Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Chart 1: Downforce & Drag */}
        <figure className="border border-white/20 bg-[#111317] p-4 sm:p-5">
          <figcaption className="mb-3 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] tracking-[0.08em] uppercase">
            <span className="font-semibold text-[#e8e8e6]">
              01 · {lblDownforce} &amp; {lblDrag}
            </span>
            <span className="flex items-center gap-3 text-[10px] text-[#9ea4ac]">
              <span className="inline-flex items-center gap-1">
                <span className="inline-block h-2.5 w-2.5 bg-[#ff4d00]" /> F_L
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="inline-block h-2.5 w-2.5 bg-[#e8e8e6]" /> F_D
              </span>
            </span>
          </figcaption>

          <svg viewBox={`0 0 ${fChartW} ${fChartH}`} className="h-auto w-full" role="img" aria-label={lblDownforce}>
            {[0, 250, 500, 750, 1000].map((tick) => {
              const y = fPadT + fPlotH - (tick / maxForce) * fPlotH;
              return (
                <g key={tick}>
                  <line x1={fPadL} y1={y} x2={fChartW - 18} y2={y} stroke="rgba(255,255,255,0.09)" />
                  <text x={fPadL - 6} y={y + 3} textAnchor="end" fill="#9ea4ac" fontSize="10" fontFamily="monospace">
                    {tick}
                  </text>
                </g>
              );
            })}
            {airfoilVariants.map((v, i) => {
              const groupW = fPlotW / 4;
              const gx = fPadL + i * groupW + groupW / 2;
              const hL = (v.downforceN / maxForce) * fPlotH;
              const hD = (v.dragN / maxForce) * fPlotH;
              const active = hoveredBar === v.id;
              return (
                <g
                  key={v.id}
                  tabIndex={0}
                  onMouseEnter={() => setHoveredBar(v.id)}
                  onMouseLeave={() => setHoveredBar(null)}
                  onFocus={() => setHoveredBar(v.id)}
                  onBlur={() => setHoveredBar(null)}
                  className="cursor-pointer outline-none"
                >
                  <rect x={gx - 28} y={fPadT} width={56} height={fPlotH} fill={active ? "rgba(255,255,255,0.05)" : "transparent"} />
                  <rect x={gx - 22} y={fPadT + fPlotH - hL} width={20} height={hL} fill="#ff4d00" />
                  <rect x={gx + 2} y={fPadT + fPlotH - Math.max(hD, 2)} width={20} height={Math.max(hD, 2)} fill="#e8e8e6" />
                  <text x={gx} y={fChartH - 20} textAnchor="middle" fill="#e8e8e6" fontSize="10" fontFamily="monospace" fontWeight="700">
                    {v.id.toUpperCase()}
                  </text>
                  <text x={gx} y={fChartH - 7} textAnchor="middle" fill="#9ea4ac" fontSize="9" fontFamily="monospace">
                    {v.velocityMs}m/s {v.aoaDeg}°
                  </text>
                  {active && (
                    <g>
                      <rect x={Math.min(Math.max(gx - 58, 4), fChartW - 122)} y={fPadT} width="118" height="36" fill="#0a0a0a" stroke="#ff4d00" strokeWidth="1" />
                      <text x={Math.min(Math.max(gx - 58, 4), fChartW - 122) + 59} y={fPadT + 14} textAnchor="middle" fill="#ff4d00" fontSize="10" fontFamily="monospace">
                        F_L: {v.downforceN.toFixed(1)} N
                      </text>
                      <text x={Math.min(Math.max(gx - 58, 4), fChartW - 122) + 59} y={fPadT + 28} textAnchor="middle" fill="#e8e8e6" fontSize="10" fontFamily="monospace">
                        F_D: {v.dragN.toFixed(1)} N
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
          </svg>
        </figure>

        {/* Chart 2: L/D Efficiency */}
        <figure className="border border-white/20 bg-[#111317] p-4 sm:p-5">
          <figcaption className="mb-3 font-mono text-[11px] font-semibold tracking-[0.08em] uppercase text-[#e8e8e6]">
            02 · {lblLd}
          </figcaption>

          <svg viewBox={`0 0 ${fChartW} ${fChartH}`} className="h-auto w-full" role="img" aria-label={lblLd}>
            {[0, 15, 30, 45, 60].map((tick) => {
              const y = fPadT + fPlotH - (tick / maxLd) * fPlotH;
              return (
                <g key={tick}>
                  <line x1={fPadL} y1={y} x2={fChartW - 18} y2={y} stroke="rgba(255,255,255,0.09)" />
                  <text x={fPadL - 6} y={y + 3} textAnchor="end" fill="#9ea4ac" fontSize="10" fontFamily="monospace">
                    {tick}
                  </text>
                </g>
              );
            })}
            {airfoilVariants.map((v, i) => {
              const groupW = fPlotW / 4;
              const gx = fPadL + i * groupW + groupW / 2;
              const h = (v.ld / maxLd) * fPlotH;
              const active = hoveredLd === v.id;
              const isBest = v.id === "v3";
              return (
                <g
                  key={v.id}
                  tabIndex={0}
                  onMouseEnter={() => setHoveredLd(v.id)}
                  onMouseLeave={() => setHoveredLd(null)}
                  onFocus={() => setHoveredLd(v.id)}
                  onBlur={() => setHoveredLd(null)}
                  className="cursor-pointer outline-none"
                >
                  <rect x={gx - 28} y={fPadT} width={56} height={fPlotH} fill={active ? "rgba(255,255,255,0.05)" : "transparent"} />
                  <rect
                    x={gx - 22}
                    y={fPadT + fPlotH - h}
                    width={44}
                    height={Math.max(h, 2)}
                    fill={isBest ? "#ff4d00" : active ? "#ffffff" : "#9ea4ac"}
                  />
                  <text
                    x={gx}
                    y={fPadT + fPlotH - h - 6}
                    textAnchor="middle"
                    fill={isBest ? "#ff4d00" : "#e8e8e6"}
                    fontSize="11"
                    fontFamily="monospace"
                    fontWeight="700"
                  >
                    {v.ld.toFixed(1)}
                  </text>
                  <text x={gx} y={fChartH - 20} textAnchor="middle" fill="#e8e8e6" fontSize="10" fontFamily="monospace" fontWeight="700">
                    {v.id.toUpperCase()}
                  </text>
                  <text x={gx} y={fChartH - 7} textAnchor="middle" fill="#9ea4ac" fontSize="9" fontFamily="monospace">
                    {v.velocityMs}m/s {v.aoaDeg}°
                  </text>
                </g>
              );
            })}
          </svg>
        </figure>

        {/* Chart 3: C_L vs AoA */}
        <figure className="border border-white/20 bg-[#111317] p-4 sm:p-5">
          <figcaption className="mb-3 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] tracking-[0.06em]">
            <span className="font-semibold text-[#e8e8e6]">03 · {lblCl}</span>
            <span className="flex items-center gap-3 text-[10px] text-[#9ea4ac]">
              <span className="inline-flex items-center gap-1">
                <span className="inline-block h-2 w-3 bg-[#ff4d00]" /> 30 m/s
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#60a5fa]" /> 60 m/s
              </span>
            </span>
          </figcaption>

          <svg viewBox={`0 0 ${fChartW} ${fChartH}`} className="h-auto w-full" role="img" aria-label={lblCl}>
            {[0, 0.4, 0.8, 1.2, 1.6].map((tick) => {
              const y = yForCl(tick);
              return (
                <g key={tick}>
                  <line x1={fPadL} y1={y} x2={fChartW - 18} y2={y} stroke="rgba(255,255,255,0.09)" />
                  <text x={fPadL - 6} y={y + 3} textAnchor="end" fill="#9ea4ac" fontSize="10" fontFamily="monospace">
                    {tick.toFixed(1)}
                  </text>
                </g>
              );
            })}
            {[0, 10, 20].map((aoa) => (
              <text key={aoa} x={xForAoa(aoa)} y={fChartH - 14} textAnchor="middle" fill="#9ea4ac" fontSize="10" fontFamily="monospace">
                {aoa}°
              </text>
            ))}
            <path d={clPath30} fill="none" stroke="#ff4d00" strokeWidth="2.5" />
            {v30.map((v) => {
              const x = xForAoa(v.aoaDeg);
              const y = yForCl(v.cl);
              const active = hoveredCl === v.id;
              return (
                <g
                  key={v.id}
                  tabIndex={0}
                  onMouseEnter={() => setHoveredCl(v.id)}
                  onMouseLeave={() => setHoveredCl(null)}
                  onFocus={() => setHoveredCl(v.id)}
                  onBlur={() => setHoveredCl(null)}
                  className="cursor-pointer outline-none"
                >
                  <circle cx={x} cy={y} r={active ? 8 : 5.5} fill="#ff4d00" stroke="#111317" strokeWidth="2" />
                  <text x={x} y={y - 12} textAnchor="middle" fill="#e8e8e6" fontSize="10" fontFamily="monospace" fontWeight="700">
                    {v.cl.toFixed(3)}
                  </text>
                </g>
              );
            })}
            <g
              tabIndex={0}
              onMouseEnter={() => setHoveredCl(v60.id)}
              onMouseLeave={() => setHoveredCl(null)}
              onFocus={() => setHoveredCl(v60.id)}
              onBlur={() => setHoveredCl(null)}
              className="cursor-pointer outline-none"
            >
              <circle
                cx={xForAoa(v60.aoaDeg) + 18}
                cy={yForCl(v60.cl)}
                r={hoveredCl === v60.id ? 8 : 5.5}
                fill="#60a5fa"
                stroke="#111317"
                strokeWidth="2"
              />
              <text x={xForAoa(v60.aoaDeg) + 30} y={yForCl(v60.cl) + 4} fill="#60a5fa" fontSize="10" fontFamily="monospace" fontWeight="700">
                0.430 (60 m/s)
              </text>
            </g>
          </svg>
        </figure>

        {/* Chart 4: C_D vs AoA */}
        <figure className="border border-white/20 bg-[#111317] p-4 sm:p-5">
          <figcaption className="mb-3 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] tracking-[0.06em]">
            <span className="font-semibold text-[#e8e8e6]">04 · {lblCd}</span>
            <span className="flex items-center gap-3 text-[10px] text-[#9ea4ac]">
              <span className="inline-flex items-center gap-1">
                <span className="inline-block h-2 w-3 bg-[#facc15]" /> 30 m/s
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#60a5fa]" /> 60 m/s
              </span>
            </span>
          </figcaption>

          <svg viewBox={`0 0 ${fChartW} ${fChartH}`} className="h-auto w-full" role="img" aria-label={lblCd}>
            {[0, 0.1, 0.2, 0.3].map((tick) => {
              const y = yForCd(tick);
              return (
                <g key={tick}>
                  <line x1={fPadL} y1={y} x2={fChartW - 18} y2={y} stroke="rgba(255,255,255,0.09)" />
                  <text x={fPadL - 6} y={y + 3} textAnchor="end" fill="#9ea4ac" fontSize="10" fontFamily="monospace">
                    {tick.toFixed(1)}
                  </text>
                </g>
              );
            })}
            {[0, 10, 20].map((aoa) => (
              <text key={aoa} x={xForAoa(aoa)} y={fChartH - 14} textAnchor="middle" fill="#9ea4ac" fontSize="10" fontFamily="monospace">
                {aoa}°
              </text>
            ))}
            <path d={cdPath30} fill="none" stroke="#facc15" strokeWidth="2.5" />
            {v30.map((v) => {
              const x = xForAoa(v.aoaDeg);
              const y = yForCd(v.cd);
              const active = hoveredCd === v.id;
              return (
                <g
                  key={v.id}
                  tabIndex={0}
                  onMouseEnter={() => setHoveredCd(v.id)}
                  onMouseLeave={() => setHoveredCd(null)}
                  onFocus={() => setHoveredCd(v.id)}
                  onBlur={() => setHoveredCd(null)}
                  className="cursor-pointer outline-none"
                >
                  <circle cx={x} cy={y} r={active ? 8 : 5.5} fill="#facc15" stroke="#111317" strokeWidth="2" />
                  <text
                    x={v.aoaDeg === 20 ? x - 6 : x}
                    y={y - 12}
                    textAnchor={v.aoaDeg === 20 ? "end" : "middle"}
                    fill="#e8e8e6"
                    fontSize="10"
                    fontFamily="monospace"
                    fontWeight="700"
                  >
                    {v.cd.toFixed(4)}
                  </text>
                </g>
              );
            })}
            <g
              tabIndex={0}
              onMouseEnter={() => setHoveredCd(v60.id)}
              onMouseLeave={() => setHoveredCd(null)}
              onFocus={() => setHoveredCd(v60.id)}
              onBlur={() => setHoveredCd(null)}
              className="cursor-pointer outline-none"
            >
              <circle
                cx={xForAoa(v60.aoaDeg) + 18}
                cy={yForCd(v60.cd)}
                r={hoveredCd === v60.id ? 8 : 5.5}
                fill="#60a5fa"
                stroke="#111317"
                strokeWidth="2"
              />
              <text x={xForAoa(v60.aoaDeg) + 26} y={yForCd(v60.cd) - 10} fill="#60a5fa" fontSize="10" fontFamily="monospace" fontWeight="700">
                0.0098 (60 m/s)
              </text>
            </g>
          </svg>
        </figure>
      </div>

      {/* Chart 5: Interactive Convergence History */}
      <figure className="border border-white/20 bg-[#111317] p-4 sm:p-6">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            {(["cl", "cd"] as const).map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={convMetric === m}
                onClick={() => setConvMetric(m)}
                className="cursor-pointer border px-3 py-1 font-mono text-xs font-semibold uppercase transition-colors"
                style={{
                  borderColor: convMetric === m ? "#ff4d00" : "rgba(232,232,230,0.3)",
                  backgroundColor: convMetric === m ? "#ff4d00" : "transparent",
                  color: convMetric === m ? "#0a0a0a" : "#e8e8e6",
                }}
              >
                {m === "cl" ? "C_L (Downforce)" : "C_D (Drag)"}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {airfoilVariants.map((v) => {
              const on = activeVariants[v.id];
              return (
                <button
                  key={v.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggleVariant(v.id)}
                  className="inline-flex cursor-pointer items-center gap-1.5 border px-2.5 py-1 font-mono text-[11px] uppercase transition-opacity"
                  style={{
                    borderColor: on ? v.color : "rgba(255,255,255,0.2)",
                    color: on ? "#e8e8e6" : "#777c84",
                    opacity: on ? 1 : 0.55,
                  }}
                >
                  <span
                    className="inline-block h-2 w-2"
                    style={{ backgroundColor: v.color }}
                    aria-hidden="true"
                  />
                  {v.id.toUpperCase()} ({v.iterations}it)
                </button>
              );
            })}
          </div>
        </div>

        <svg
          viewBox={`0 0 ${cW} ${cH}`}
          className="h-auto w-full"
          role="img"
          aria-label={convMetric === "cl" ? "C_L convergence history" : "C_D convergence history"}
        >
          {/* Horizontal gridlines */}
          {Array.from({ length: 5 }, (_, i) => {
            const val = yMin + ((yMax - yMin) * i) / 4;
            const y = cy(val);
            return (
              <g key={i}>
                <line x1={cPadL} y1={y} x2={cW - cPadR} y2={y} stroke="rgba(255,255,255,0.08)" />
                <text x={cPadL - 8} y={y + 3} textAnchor="end" fill="#9ea4ac" fontSize="10" fontFamily="monospace">
                  {val.toFixed(convMetric === "cd" ? 3 : 2)}
                </text>
              </g>
            );
          })}

          {/* Vertical gridlines */}
          {Array.from({ length: 5 }, (_, i) => {
            const iter = Math.round((maxIter * i) / 4);
            const x = cx(iter);
            return (
              <g key={i}>
                <line x1={x} y1={cPadT} x2={x} y2={cPadT + cPlotH} stroke="rgba(255,255,255,0.06)" />
                <text x={x} y={cH - 16} textAnchor="middle" fill="#9ea4ac" fontSize="10" fontFamily="monospace">
                  {iter}
                </text>
              </g>
            );
          })}

          <text x={cPadL + cPlotW / 2} y={cH - 2} textAnchor="middle" fill="#9ea4ac" fontSize="10" fontFamily="monospace">
            {locale === "pl" ? "Iteracja" : "Iteration"}
          </text>

          {/* Lines */}
          {enabledVariants.map((v) => {
            const pts = convergenceData[v.id][convMetric];
            const d = pts
              .map(([it, val], i) => `${i === 0 ? "M" : "L"}${cx(it).toFixed(1)},${cy(val).toFixed(1)}`)
              .join(" ");
            return (
              <path
                key={v.id}
                d={d}
                fill="none"
                stroke={v.color}
                strokeWidth="2"
                strokeLinejoin="round"
              />
            );
          })}
        </svg>
      </figure>
    </div>
  );
}
