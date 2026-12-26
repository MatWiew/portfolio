import type { Certificate, Localized } from "./types";

/**
 * Add new certificates (e.g., SolidWorks, ANSYS, languages) to this array.
 */
export const certificates: Certificate[] = [
  {
    id: "google-it-support",
    title: {
      en: "Google IT Support Professional Certificate",
      pl: "Google IT Support Professional Certificate",
    },
    issuer: "Google / Coursera",
    type: { en: "Professional Certificate", pl: "Certyfikat zawodowy" },
    details: {
      en: "Covers troubleshooting, networking, operating systems, system administration, and security fundamentals.",
      pl: "Obejmuje diagnostykę, sieci komputerowe, systemy operacyjne, administrację systemami oraz podstawy bezpieczeństwa.",
    },
    code: "CERT-01",
  },
  {
    id: "it-technician",
    title: {
      en: "IT Technician (Technik Programista)",
      pl: "Technik Programista",
    },
    issuer: "ZSE Elektronik — Jelenia Góra",
    date: "2021 – 2026",
    type: { en: "Vocational Qualification", pl: "Kwalifikacja zawodowa" },
    details: {
      en: "Polish state vocational qualification covering software development, web technologies, databases, and IT systems.",
      pl: "Państwowa kwalifikacja zawodowa obejmująca programowanie, technologie webowe, bazy danych i systemy informatyczne.",
    },
    code: "QUAL-02",
  },
];

export const languagesList: { name: Localized; level: Localized }[] = [
  {
    name: { en: "English", pl: "Angielski" },
    level: { en: "Advanced (C1)", pl: "Zaawansowany (C1)" },
  },
  {
    name: { en: "Polish", pl: "Polski" },
    level: { en: "Native", pl: "Ojczysty" },
  },
];

export const educationList: {
  school: string;
  degree: Localized;
  period: Localized;
  location: Localized;
  note?: Localized;
}[] = [
  {
    school: "AGH University of Krakow",
    degree: {
      en: "B.Eng. in Mechanical Engineering",
      pl: "Inż. Mechanika i Budowa Maszyn",
    },
    period: { en: "2026 – Present", pl: "2026 – obecnie" },
    location: { en: "Kraków, Poland", pl: "Kraków" },
    note: { en: "English-taught program", pl: "Studia w języku angielskim" },
  },
  {
    school: "Zespół Szkół Elektronicznych (ZSE Elektronik)",
    degree: {
      en: "IT Technician (Technik Programista)",
      pl: "Technik Programista",
    },
    period: { en: "2021 – 2026", pl: "2021 – 2026" },
    location: { en: "Jelenia Góra, Poland", pl: "Jelenia Góra" },
  },
];
