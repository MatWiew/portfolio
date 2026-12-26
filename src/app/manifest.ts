import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Mateusz Wiewióra — Inżynieria mechaniczna i inżynieria oprogramowania",
    short_name: "Mateusz Wiewióra",
    description:
      "Portfolio inżynierskie Mateusza Wiewióry — inżynieria mechaniczna (AGH, CFD ANSYS Fluent, PLC), inżynieria oprogramowania i korepetycje online.",
    start_url: "/pl",
    display: "standalone",
    background_color: "#0a0a0a",
    theme_color: "#0a0a0a",
    icons: [
      {
        src: "/favicon.ico",
        sizes: "48x48",
        type: "image/x-icon",
      },
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
