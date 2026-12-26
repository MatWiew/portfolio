import type { ItProject, Localized } from "./types";

/**
 * Featured IT projects. Adding a new entry here automatically adds its card
 * on /[locale]/it and its static detail route /[locale]/it/[slug].
 */
export const itProjects: ItProject[] = [
  {
    slug: "klub-szachowy-c4",
    title: { en: "Klub Szachowy C4", pl: "Klub Szachowy C4" },
    year: "2023–2025",
    category: ["web", "cms"],
    tags: ["WordPress", "PHP", "Gutenberg", "SCSS", "React", "Node.js"],
    role: {
      en: "Full-Stack & WordPress Developer",
      pl: "Full-Stack & WordPress Developer",
    },
    location: { en: "Jelenia Góra, Poland", pl: "Jelenia Góra" },
    summary: {
      en: "Full-featured web platform for a chess club foundation — evolved from an initial MERN stack prototype into a custom WordPress theme with dedicated Gutenberg blocks.",
      pl: "Kompleksowa platforma internetowa dla fundacji klubu szachowego — od prototypu w stacku MERN do autorskiego motywu WordPress z dedykowanymi blokami Gutenberga.",
    },
    highlights: {
      en: [
        "Designed and deployed the complete product lifecycle for klubc4.pl — starting from a MERN stack prototype (MongoDB, Express.js, React, Node.js) and transitioning to a custom CMS solution.",
        "Built a custom WordPress theme and dedicated Gutenberg editor blocks in PHP, enabling club administrators to independently manage tournaments, player profiles, news, and online registrations.",
        "Developed a modern UI/UX using SCSS with dynamic Dark/Light Mode switching.",
      ],
      pl: [
        "Zaprojektowanie i wdrożenie pełnego cyklu życia platformy klubc4.pl — od prototypu w stacku MERN (MongoDB, Express.js, React, Node.js) po dedykowane rozwiązanie CMS.",
        "Stworzenie autorskiego motywu WordPress oraz bloków Gutenberga w PHP, dzięki którym administratorzy klubu samodzielnie zarządzają turniejami, profilami zawodników, aktualnościami i zapisami online.",
        "Opracowanie nowoczesnego UI/UX w SCSS z dynamicznym przełączaniem trybu jasnego i ciemnego.",
      ],
    },
    media: {
      type: "image",
      src: "/media/it/klubc4.png",
      alt: {
        en: "Screenshot of Klub Szachowy C4 website homepage",
        pl: "Zrzut ekranu strony głównej Klubu Szachowego C4",
      },
    },
    links: [
      {
        label: { en: "Visit klubc4.pl", pl: "Odwiedź klubc4.pl" },
        href: "https://klubc4.pl/",
        kind: "live",
      },
    ],
  },
  {
    slug: "naturalny-koszyk-b2b",
    title: { en: "Naturalny Koszyk — B2B", pl: "Naturalny Koszyk — B2B" },
    year: "2025",
    category: ["web", "cms"],
    tags: ["WordPress", "WooCommerce", "PHP", "CSS3"],
    role: {
      en: "WordPress / Web Developer (Commercial Contract)",
      pl: "WordPress / Web Developer (zlecenie komercyjne)",
    },
    location: { en: "Remote", pl: "Zdalnie" },
    summary: {
      en: "Dedicated B2B landing page with a live WooCommerce product catalog, technical specification modals, dynamic filtering, and tag-priority sorting.",
      pl: "Dedykowana podstrona B2B z katalogiem produktów pobieranych z WooCommerce, oknami modalnymi ze specyfikacją techniczną, dynamicznym filtrowaniem i sortowaniem po priorytecie tagów.",
    },
    highlights: {
      en: [
        "Designed and deployed a dedicated B2B landing page featuring a product catalog and dynamic modal windows displaying technical specifications.",
        "Engineered a custom PHP shortcode to fetch products from the WooCommerce database, enabling dynamic filtering and tag-priority sorting.",
        "Styled the entire view in CSS3, adhering strictly to brand identity guidelines and Responsive Web Design (RWD) principles.",
      ],
      pl: [
        "Zaprojektowanie i wdrożenie dedykowanej podstrony B2B z katalogiem produktów oraz dynamicznymi modalami prezentującymi specyfikację techniczną.",
        "Napisanie autorskiego shortcode'u PHP pobierającego produkty z bazy WooCommerce z dynamicznym filtrowaniem i sortowaniem według priorytetu tagów.",
        "Ostylowanie widoku w CSS3 zgodnie z identyfikacją wizualną marki i zasadami Responsive Web Design (RWD).",
      ],
    },
    media: {
      type: "image",
      src: "/media/it/naturalny-koszyk.png",
      alt: {
        en: "Screenshot of Naturalny Koszyk B2B page",
        pl: "Zrzut ekranu podstrony B2B sklepu Naturalny Koszyk",
      },
    },
    links: [
      {
        label: {
          en: "Visit naturalnykoszyk.pl/b2b",
          pl: "Odwiedź naturalnykoszyk.pl/b2b",
        },
        href: "https://naturalnykoszyk.pl/b2b/",
        kind: "live",
      },
    ],
  },
  {
    slug: "mr-pharmaceuticals",
    title: { en: "MR Pharmaceuticals", pl: "MR Pharmaceuticals" },
    year: "2025",
    category: ["web", "cms"],
    tags: ["JavaScript", "Joomla", "WordPress", "E-commerce"],
    role: {
      en: "Software Developer Intern (International Internship)",
      pl: "Stażysta — Software Developer (staż międzynarodowy)",
    },
    location: { en: "Coimbra, Portugal", pl: "Coimbra, Portugalia" },
    summary: {
      en: "Two-month international internship in Portugal focused on JavaScript & e-commerce maintenance, a Joomla CMS upgrade migration, and a new corporate WordPress website.",
      pl: "Dwumiesięczny staż międzynarodowy w Portugalii: rozwój i poprawki JavaScript/e-commerce, migracja przed aktualizacją Joomla oraz nowa strona firmowa w WordPress.",
    },
    highlights: {
      en: [
        "Developed and maintained corporate websites, diagnosing and resolving bugs in JavaScript code and the e-commerce frontend layer.",
        "Executed website migration and prepared system architecture for a major Joomla CMS upgrade.",
        "Designed and built a new company website using WordPress, tailoring its configuration to server environment requirements.",
      ],
      pl: [
        "Rozwój i utrzymanie stron korporacyjnych, diagnozowanie oraz usuwanie błędów w kodzie JavaScript i warstwie frontendowej e-commerce.",
        "Przeprowadzenie migracji serwisu i przygotowanie architektury pod dużą aktualizację CMS Joomla.",
        "Zaprojektowanie i zbudowanie nowej strony firmowej w WordPress z konfiguracją dopasowaną do środowiska serwerowego.",
      ],
    },
    media: {
      type: "placeholder",
      domain: "mrpharmaceuticals.pt",
      label: {
        en: "International internship · Coimbra, Portugal",
        pl: "Staż międzynarodowy · Coimbra, Portugalia",
      },
      meta: [
        "LOC: COIMBRA, PORTUGAL",
        "PERIOD: MAR–APR 2025",
        "TASKS: JS BUGFIX / JOOMLA MIGRATION / WP BUILD",
      ],
    },
    links: [
      {
        label: {
          en: "Visit mrpharmaceuticals.pt",
          pl: "Odwiedź mrpharmaceuticals.pt",
        },
        href: "https://www.mrpharmaceuticals.pt",
        kind: "live",
      },
    ],
  },
  {
    slug: "mictopc",
    title: { en: "MicToPC", pl: "MicToPC" },
    year: "2024",
    category: ["app"],
    tags: ["C#", "Android", "Networking", "Audio"],
    role: { en: "Solo Developer", pl: "Autor projektu" },
    summary: {
      en: "Turns an Android phone into a wireless PC microphone over Wi-Fi — no cables, no custom drivers — exposing audio via VB-Cable as a virtual device.",
      pl: "Aplikacja zamieniająca telefon z Androidem w bezprzewodowy mikrofon dla komputera przez Wi-Fi — bez kabli i dedykowanych sterowników, z wyjściem audio przez VB-Cable.",
    },
    highlights: {
      en: [
        "Streams microphone audio directly from an Android device to a Windows PC over the local Wi-Fi network.",
        "Eliminates physical cables and proprietary drivers by routing audio into a virtual audio device (VB-Cable) usable by any desktop application.",
        "Built with a lightweight C# desktop receiver paired with an Android client.",
      ],
      pl: [
        "Przesyła dźwięk z mikrofonu telefonu z Androidem bezpośrednio do komputera z Windows przez lokalną sieć Wi-Fi.",
        "Nie wymaga kabli ani własnych sterowników — sygnał trafia do wirtualnego urządzenia audio (VB-Cable) dostępnego w każdej aplikacji.",
        "Zbudowana z lekkim odbiornikiem desktopowym w C# oraz aplikacją kliencką na Androida.",
      ],
    },
    media: {
      type: "diagram-mictopc",
    },
    links: [
      {
        label: { en: "View on GitHub", pl: "Zobacz na GitHubie" },
        href: "https://github.com/MatWiew/MicToPC",
        kind: "github",
      },
    ],
  },
];

export const alsoBuiltNote: Localized = {
  en: "Also: Majk.com.pl — custom dedication popup and product card UI fixes in an e-commerce store.",
  pl: "Dodatkowo: Majk.com.pl — dedykowany popup dedykacji oraz poprawki UI karty produktu w sklepie e-commerce.",
};

export function getItProjectBySlug(slug: string): ItProject | undefined {
  return itProjects.find((p) => p.slug === slug);
}
