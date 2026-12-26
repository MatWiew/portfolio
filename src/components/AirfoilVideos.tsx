"use client";

import { useState } from "react";
import {
  airfoilVariants,
  insightVideo,
  type AirfoilVariant,
} from "@/content/airfoil/data";
import type { Locale } from "@/content/types";
import { getDictionary } from "@/i18n";

export function AirfoilVideos({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  const [selectedId, setSelectedId] = useState<AirfoilVariant["id"]>("v3");
  const current =
    airfoilVariants.find((v) => v.id === selectedId) ?? airfoilVariants[0];

  return (
    <div className="space-y-8">
      {/* Variant tabs */}
      <div className="border border-white/20 bg-[#111317]">
        <div className="flex flex-wrap border-b border-white/20">
          {airfoilVariants.map((v) => {
            const active = v.id === selectedId;
            return (
              <button
                key={v.id}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedId(v.id)}
                className="cursor-pointer border-r border-white/15 px-4 py-3 font-mono text-xs font-semibold uppercase transition-colors"
                style={{
                  backgroundColor: active ? "#ff4d00" : "transparent",
                  color: active ? "#0a0a0a" : "#c6cad0",
                }}
              >
                {v.label}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Video player */}
          <div className="border-b border-white/15 bg-black lg:col-span-8 lg:border-b-0 lg:border-r">
            <video
              key={current.videoSrc}
              controls
              muted
              playsInline
              preload="none"
              poster={current.posterSrc}
              className="mx-auto max-h-[500px] w-full bg-black object-contain"
            >
              <source src={current.videoSrc} type="video/mp4" />
            </video>
          </div>

          {/* Synced stats */}
          <div className="flex flex-col justify-between p-5 lg:col-span-4">
            <div className="space-y-4">
              <p className="font-mono text-[11px] font-semibold tracking-[0.12em] uppercase text-[#ff4d00]">
                {current.label}
              </p>
              <p className="text-sm leading-relaxed text-[#c6cad0]">
                {current.caption[locale]}
              </p>

              <dl className="grid grid-cols-2 gap-3 border-t border-white/15 pt-4 font-mono text-xs">
                <div>
                  <dt className="text-[#9ea4ac]">F_L</dt>
                  <dd className="mt-0.5 text-base font-bold text-[#ff4d00]">
                    {current.downforceN.toFixed(2)} N
                  </dd>
                </div>
                <div>
                  <dt className="text-[#9ea4ac]">F_D</dt>
                  <dd className="mt-0.5 text-base font-bold text-[#e8e8e6]">
                    {current.dragN.toFixed(2)} N
                  </dd>
                </div>
                <div>
                  <dt className="text-[#9ea4ac]">C_L</dt>
                  <dd className="mt-0.5 text-sm font-semibold text-[#e8e8e6]">
                    {current.cl.toFixed(3)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#9ea4ac]">C_D</dt>
                  <dd className="mt-0.5 text-sm font-semibold text-[#e8e8e6]">
                    {current.cd.toFixed(4)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#9ea4ac]">L/D</dt>
                  <dd className="mt-0.5 text-sm font-semibold text-[#e8e8e6]">
                    {current.ld.toFixed(1)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#9ea4ac]">
                    {locale === "pl" ? "Iteracje" : "Iterations"}
                  </dt>
                  <dd className="mt-0.5 text-sm font-semibold text-[#e8e8e6]">
                    {current.iterations}
                  </dd>
                </div>
              </dl>
            </div>

            <p className="mt-5 font-mono text-[10px] tracking-[0.06em] uppercase text-[#9ea4ac]">
              V_max (local): {current.peakVelocityMs.toFixed(2)} m/s · Re ≈ {current.reynolds}
            </p>
          </div>
        </div>
      </div>

      {/* Insight Walkthrough */}
      <div className="border border-white/20 bg-[#111317] p-4 sm:p-6">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-mono text-xs font-semibold tracking-[0.1em] uppercase text-[#e8e8e6]">
            {dict.airfoil.insightTitle}
          </h3>
          <span className="font-mono text-[10px] uppercase text-[#9ea4ac]">
            7m 14s · 5.8 MB MP4 · preload=none
          </span>
        </div>
        <video
          controls
          muted
          playsInline
          preload="none"
          poster={insightVideo.poster}
          className="aspect-video w-full bg-black"
        >
          <source src={insightVideo.src} type="video/mp4" />
        </video>
        <p className="mt-3 text-xs text-[#9ea4ac]">
          {insightVideo.caption[locale]}
        </p>
      </div>
    </div>
  );
}
