import type { SkillGroup } from "./types";

/**
 * Technical skills strictly matching the CV.
 */
export const skillGroups: SkillGroup[] = [
  {
    id: "languages",
    label: { en: "Programming Languages", pl: "Języki programowania" },
    items: [
      "JavaScript (ES6+)",
      "TypeScript",
      "HTML5",
      "CSS3",
      "PHP",
      "SQL",
      "Python",
    ],
  },
  {
    id: "web",
    label: { en: "Frontend & Backend", pl: "Frontend i Backend" },
    items: ["React", "Node.js", "Express.js", "REST API", "RWD"],
  },
  {
    id: "data-cms",
    label: { en: "Databases & CMS", pl: "Bazy danych i CMS" },
    items: [
      "MongoDB",
      "MySQL",
      "WordPress",
      "WooCommerce",
      "Joomla",
      "Elementor",
    ],
  },
  {
    id: "tools",
    label: { en: "Tools & Other", pl: "Narzędzia i inne" },
    items: [
      "Git",
      "GitHub",
      "Chrome DevTools",
      "Performance Optimization",
      "SEO",
    ],
  },
];
