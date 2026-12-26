import type { Localized, MechUpcomingItem } from "./types";

export const mechFeatured = {
  slug: "naca-4412-airfoil-cfd",
  code: "CFD-001",
  title: {
    en: "NACA 4412 (Inverted) — 2D CFD Study",
    pl: "NACA 4412 (odwrócony) — symulacja CFD 2D",
  },
  subtitle: {
    en: "ANSYS Fluent · SST k-ω · 4 flow variants",
    pl: "ANSYS Fluent · SST k-ω · 4 warianty przepływu",
  },
  summary: {
    en: "Steady 2D Reynolds-averaged Navier–Stokes study examining how freestream velocity (30 / 60 m/s) and angle of attack (0° / 10° / 20°) affect downforce, drag, efficiency, and stall on an inverted NACA 4412 wing profile.",
    pl: "Stacjonarna symulacja 2D RANS badająca wpływ prędkości napływu (30 / 60 m/s) i kąta natarcia (0° / 10° / 20°) na siłę docisku, opór, doskonałość aerodynamiczną i oderwanie przepływu na odwróconym profilu NACA 4412.",
  },
  metrics: [
    { label: { en: "PEAK C_L", pl: "MAKS. C_L" }, value: "1.358" },
    { label: { en: "BEST L/D", pl: "NAJLEPSZE L/D" }, value: "51.3" },
    { label: { en: "MAX F_L", pl: "MAKS. F_L" }, value: "947.6 N" },
    { label: { en: "VARIANTS", pl: "WARIANTY" }, value: "04" },
  ],
};

export const mechPlcExperience = {
  code: "AUT-001",
  period: { en: "Nov – Dec 2023", pl: "Lis – Gru 2023" },
  company: "KM-System",
  location: { en: "Jelenia Góra, Poland", pl: "Jelenia Góra" },
  role: {
    en: "PLC Programmer & Web Developer Intern",
    pl: "Stażysta — Programista PLC & Web Developer",
  },
  description: {
    en: "Programmed and tested Programmable Logic Controllers (PLC) to support the reliability of industrial automation processes, alongside modernizing the company website.",
    pl: "Programowanie i testowanie sterowników PLC (Programmable Logic Controllers) w celu zapewnienia niezawodności procesów automatyki przemysłowej oraz modernizacja strony firmowej.",
  },
};

/**
 * Add future AGH coursework projects (CAD, FEA, CFD, robotics) here.
 * When empty, the page displays an honest status panel.
 */
export const mechUpcoming: MechUpcomingItem[] = [];

export const mechUpcomingEmpty: Localized = {
  en: "More AGH coursework projects — CAD assemblies, FEA stress studies, and further CFD cases — are currently being documented and will appear here as they are completed.",
  pl: "Kolejne projekty z zajęć na AGH — modele CAD, analizy wytrzymałościowe FEA oraz następne przypadki CFD — są w trakcie dokumentowania i będą tu stopniowo trafiać.",
};
