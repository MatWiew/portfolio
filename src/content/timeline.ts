import type { TimelineEntry } from "./types";

/**
 * Chronological experience & education timeline (newest first).
 * All entries match the CV strictly.
 */
export const timeline: TimelineEntry[] = [
  {
    id: "agh-mechanical",
    period: { en: "2026 – Present", pl: "2026 – obecnie" },
    title: {
      en: "B.Eng. in Mechanical Engineering",
      pl: "Inż. Mechanika i Budowa Maszyn (EN)",
    },
    org: {
      en: "AGH University of Krakow",
      pl: "Akademia Górniczo-Hutnicza w Krakowie",
    },
    location: { en: "Kraków, Poland", pl: "Kraków" },
    domain: "mech",
    kind: "education",
    description: {
      en: "English-taught undergraduate program in Mechanical Engineering.",
      pl: "Studia inżynierskie prowadzone w języku angielskim.",
    },
    href: "/mechanical",
  },
  {
    id: "naturalny-koszyk",
    period: { en: "August 2025", pl: "Sierpień 2025" },
    title: {
      en: "WordPress / Web Developer (B2B Project)",
      pl: "WordPress / Web Developer (projekt B2B)",
    },
    org: { en: "Naturalny Koszyk", pl: "Naturalny Koszyk" },
    location: { en: "Remote", pl: "Zdalnie" },
    domain: "it",
    kind: "work",
    description: {
      en: "Commercial contract: B2B landing page with product catalog, specification modals, and a custom PHP shortcode for WooCommerce filtering and tag-priority sorting.",
      pl: "Zlecenie komercyjne: strona B2B z katalogiem produktów, modalami specyfikacji i autorskim shortcodem PHP do filtrowania i sortowania produktów WooCommerce.",
    },
    href: "/it/naturalny-koszyk-b2b",
  },
  {
    id: "mr-pharmaceuticals",
    period: { en: "March – April 2025", pl: "Marzec – kwiecień 2025" },
    title: {
      en: "Software Developer Intern",
      pl: "Stażysta — Software Developer",
    },
    org: { en: "MR Pharmaceuticals", pl: "MR Pharmaceuticals" },
    location: { en: "Coimbra, Portugal", pl: "Coimbra, Portugalia" },
    domain: "it",
    kind: "work",
    description: {
      en: "International internship: JavaScript & e-commerce bug fixing, website migration ahead of a major Joomla upgrade, and building a new WordPress company site.",
      pl: "Międzynarodowy staż: poprawki JavaScript i warstwy e-commerce, migracja przed aktualizacją Joomla oraz stworzenie nowej strony firmowej w WordPress.",
    },
    href: "/it/mr-pharmaceuticals",
  },
  {
    id: "km-system",
    period: { en: "November – December 2023", pl: "Listopad – grudzień 2023" },
    title: {
      en: "PLC Programmer & Web Developer Intern",
      pl: "Stażysta — Programista PLC & Web Developer",
    },
    org: { en: "KM-System", pl: "KM-System" },
    location: { en: "Jelenia Góra, Poland", pl: "Jelenia Góra" },
    domain: "mech",
    kind: "work",
    description: {
      en: "Programmed and tested Programmable Logic Controllers (PLC) for industrial automation reliability, and modernized the corporate website in WordPress (Elementor).",
      pl: "Programowanie i testowanie sterowników PLC dla niezawodności automatyki przemysłowej oraz modernizacja strony firmowej w WordPress (Elementor).",
    },
    href: "/mechanical",
  },
  {
    id: "tutoring",
    period: { en: "2023 – Present", pl: "2023 – obecnie" },
    title: {
      en: "Mathematics & Computer Science Tutor",
      pl: "Korepetytor — Matematyka i Informatyka",
    },
    org: {
      en: "Self-Employed / Superprof Platform",
      pl: "Działalność własna / Superprof",
    },
    location: {
      en: "Online (Remote)",
      pl: "Online (zdalnie)",
    },
    domain: "tutor",
    kind: "teaching",
    description: {
      en: "50+ hours of 1:1 online tutoring in mathematics and exam preparation for the state IT Technician vocational qualification.",
      pl: "Ponad 50 godzin indywidualnych zajęć online z matematyki oraz przygotowania do państwowego egzaminu zawodowego Technika Programisty.",
    },
    href: "/tutoring",
  },
  {
    id: "zse-elektronik",
    period: { en: "2021 – 2026", pl: "2021 – 2026" },
    title: {
      en: "IT Technician (Technik Programista)",
      pl: "Technik Programista",
    },
    org: {
      en: "Zespół Szkół Elektronicznych (ZSE Elektronik)",
      pl: "Zespół Szkół Elektronicznych (ZSE Elektronik)",
    },
    location: { en: "Jelenia Góra, Poland", pl: "Jelenia Góra" },
    domain: "it",
    kind: "education",
    description: {
      en: "Vocational qualification in software programming and IT systems.",
      pl: "Kwalifikacja zawodowa w zakresie programowania i systemów informatycznych.",
    },
    href: "/it",
  },
];
