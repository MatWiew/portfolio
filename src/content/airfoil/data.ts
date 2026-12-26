import type { Localized } from "../types";
import convergenceJson from "./convergence.json";

export interface AirfoilVariant {
  id: "v1" | "v2" | "v3" | "v4";
  label: string;
  velocityMs: number;
  aoaDeg: number;
  reynolds: string;
  downforceN: number;
  dragN: number;
  cl: number;
  cd: number;
  ld: number;
  iterations: number;
  peakVelocityMs: number;
  color: string;
  videoSrc: string;
  posterSrc: string;
  aspectClass: string;
  caption: Localized;
}

export const airfoilVariants: AirfoilVariant[] = [
  {
    id: "v1",
    label: "V1 · 30 m/s · 0°",
    velocityMs: 30,
    aoaDeg: 0,
    reynolds: "2.05×10⁶",
    downforceN: 234.17,
    dragN: 6.03,
    cl: 0.425,
    cd: 0.0109,
    ld: 38.8,
    iterations: 58,
    peakVelocityMs: 39.27,
    color: "#E8E8E6",
    videoSrc: "/media/airfoil/v1-0deg-30ms.mp4",
    posterSrc: "/media/airfoil/v1-0deg-30ms.jpg",
    aspectClass: "aspect-video",
    caption: {
      en: "Velocity streamlines (0.00–39.27 m/s, ANSYS 2026 R1): smoothly attached flow over the inverted NACA 4412 profile at 0° AoA, with modest suction-side acceleration underneath the curved surface.",
      pl: "Linie prądu prędkości (0,00–39,27 m/s, ANSYS 2026 R1): płynny, nieoderwany opływ odwróconego profilu NACA 4412 przy 0° AoA, z umiarkowanym przyspieszeniem po dolnej stronie ssącej.",
    },
  },
  {
    id: "v2",
    label: "V2 · 60 m/s · 0°",
    velocityMs: 60,
    aoaDeg: 0,
    reynolds: "4.10×10⁶",
    downforceN: 947.56,
    dragN: 21.58,
    cl: 0.43,
    cd: 0.0098,
    ld: 43.9,
    iterations: 59,
    peakVelocityMs: 78.69,
    color: "#60A5FA",
    videoSrc: "/media/airfoil/v2-0deg-60ms.mp4",
    posterSrc: "/media/airfoil/v2-0deg-60ms.jpg",
    aspectClass: "aspect-video",
    caption: {
      en: "Velocity streamlines (0.00–78.69 m/s): nearly identical flow topology to V1 at double the freestream speed — illustrating why C_L stays ~constant while downforce quadruples (V² scaling).",
      pl: "Linie prądu prędkości (0,00–78,69 m/s): niemal identyczna geometria przepływu jak w V1 przy dwukrotnie większej prędkości — wyjaśnia stałe C_L przy czterokrotnym wzroście siły docisku (~V²).",
    },
  },
  {
    id: "v3",
    label: "V3 · 30 m/s · 10°",
    velocityMs: 30,
    aoaDeg: 10,
    reynolds: "2.05×10⁶",
    downforceN: 748.72,
    dragN: 14.59,
    cl: 1.358,
    cd: 0.0265,
    ld: 51.3,
    iterations: 108,
    peakVelocityMs: 59.41,
    color: "#FF4D00",
    videoSrc: "/media/airfoil/v3-10deg-30ms.mp4",
    posterSrc: "/media/airfoil/v3-10deg-30ms.jpg",
    aspectClass: "aspect-[712/636]",
    caption: {
      en: "Velocity streamlines (0.00–59.41 m/s): strong acceleration beneath the leading suction surface (~2× freestream), yielding peak C_L = 1.358 and best aerodynamic efficiency L/D = 51.3 with mild trailing-edge deceleration.",
      pl: "Linie prądu prędkości (0,00–59,41 m/s): silne przyspieszenie pod krawędzią natarcia (~2× prędkość napływu), dające szczytowe C_L = 1,358 i najlepszą doskonałość L/D = 51,3 przy lekkim spowolnieniu na spływie.",
    },
  },
  {
    id: "v4",
    label: "V4 · 30 m/s · 20°",
    velocityMs: 30,
    aoaDeg: 20,
    reynolds: "2.05×10⁶",
    downforceN: 501.45,
    dragN: 168.0,
    cl: 0.91,
    cd: 0.3048,
    ld: 3.0,
    iterations: 400,
    peakVelocityMs: 47.31,
    color: "#FACC15",
    videoSrc: "/media/airfoil/v4-20deg-30ms.mp4",
    posterSrc: "/media/airfoil/v4-20deg-30ms.jpg",
    aspectClass: "aspect-video",
    caption: {
      en: "Velocity streamlines (0.00–47.31 m/s): wide separated wake behind and beneath the profile signals deep stall — C_L falls to 0.91 while drag surges to 168 N (C_D = 0.3048, L/D = 3.0).",
      pl: "Linie prądu prędkości (0,00–47,31 m/s): szeroki, oderwany ślad za profilem wskazuje na głębokie przeciągnięcie — C_L spada do 0,91, a opór rośnie aż do 168 N (C_D = 0,3048, L/D = 3,0).",
    },
  },
];

export const insightVideo = {
  src: "/media/airfoil/insight.mp4",
  poster: "/media/airfoil/insight.jpg",
  caption: {
    en: "Screen walkthrough of the ANSYS Workbench & Fluent project files, mesh, setup, and post-processing.",
    pl: "Nagranie z przeglądu projektu w ANSYS Workbench i Fluent: siatka, ustawienia solvera oraz post-processing.",
  },
};

export const solverSpecs: { label: Localized; value: string }[] = [
  {
    label: { en: "Solver / Release", pl: "Solver / Wersja" },
    value: "ANSYS Fluent 26.1.0 (2D, double precision, pressure-based, steady)",
  },
  {
    label: { en: "Turbulence Model", pl: "Model turbulencji" },
    value: "SST k-ω (Shear Stress Transport)",
  },
  {
    label: { en: "Working Fluid", pl: "Czynnik roboczy" },
    value: "Air · ρ = 1.225 kg/m³ · μ = 1.7894×10⁻⁵ kg/(m·s)",
  },
  {
    label: { en: "Boundary Conditions", pl: "Warunki brzegowe" },
    value: "velocity-inlet (30 / 60 m/s) · pressure-outlet · symmetry · stationary no-slip wall",
  },
  {
    label: { en: "Pressure–Velocity Coupling", pl: "Sprzężenie ciśnienie–prędkość" },
    value: "Coupled · Pseudo-Time Global Time Step",
  },
  {
    label: { en: "Discretization", pl: "Dyskretyzacja" },
    value: "Second Order (Pressure) · Second Order Upwind (Momentum, k, ω)",
  },
  {
    label: { en: "Reference Area / Chord", pl: "Pole odniesienia / cięciwa" },
    value: "A_ref = 1.0 m² · c = 1.0 m (verified on Fluent scale bar)",
  },
];

export const keyFindings: {
  code: string;
  title: Localized;
  body: Localized;
  stat: string;
}[] = [
  {
    code: "F-01",
    title: {
      en: "Quadratic velocity scaling",
      pl: "Kwadratowe skalowanie z prędkością",
    },
    stat: "4.05× F_L",
    body: {
      en: "Doubling freestream velocity from 30 to 60 m/s at 0° increases downforce from 234.17 N to 947.56 N (≈4.05×). C_L stays virtually constant (0.425 → 0.430) while C_D dips slightly (0.0109 → 0.0098) due to higher Reynolds number.",
      pl: "Podwojenie prędkości z 30 do 60 m/s przy 0° zwiększa docisk z 234,17 N do 947,56 N (≈4,05×). Współczynnik C_L pozostaje niemal stały (0,425 → 0,430), a C_D nieznacznie maleje (0,0109 → 0,0098) dzięki wyższej liczbie Reynoldsa.",
    },
  },
  {
    code: "F-02",
    title: {
      en: "Optimal operating point at 10°",
      pl: "Optymalny punkt pracy przy 10°",
    },
    stat: "L/D = 51.3",
    body: {
      en: "At 30 m/s, pitching to 10° delivers the highest downforce coefficient (C_L = 1.358, ≈3.2× the 0° case) and peak aerodynamic efficiency (L/D = 51.3) while keeping drag moderate at 14.59 N.",
      pl: "Przy 30 m/s ustawienie kąta 10° zapewnia najwyższy współczynnik docisku (C_L = 1,358, ≈3,2× względem 0°) oraz najlepszą doskonałość (L/D = 51,3) przy umiarkowanym oporze 14,59 N.",
    },
  },
  {
    code: "F-03",
    title: {
      en: "Stall and separation penalty at 20°",
      pl: "Przeciągnięcie i skok oporu przy 20°",
    },
    stat: "11.5× C_D",
    body: {
      en: "Increasing AoA to 20° triggers flow separation: C_L drops to 0.910, C_D jumps ≈11.5× versus 10° (0.0265 → 0.3048, drag 168.00 N), and efficiency collapses to L/D = 3.0. Solution ran for 400 iterations.",
      pl: "Zwiększenie kąta do 20° wywołuje oderwanie przepływu: C_L spada do 0,910, C_D rośnie ≈11,5× względem 10° (0,0265 → 0,3048, opór 168,00 N), a doskonałość spada do L/D = 3,0. Obliczenia trwały 400 iteracji.",
    },
  },
];

export type ConvergenceData = Record<
  "v1" | "v2" | "v3" | "v4",
  { cl: [number, number][]; cd: [number, number][] }
>;

export const convergenceData = convergenceJson as ConvergenceData;
