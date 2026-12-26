import type { MetadataRoute } from "next";
import { itProjects } from "@/content/itProjects";
import { SITE_URL, locales } from "@/i18n";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const staticPaths = [
    "",
    "/it",
    "/mechanical",
    "/mechanical/naca-4412-airfoil-cfd",
    "/tutoring",
    "/privacy",
  ];

  const allPaths = [
    ...staticPaths,
    ...itProjects.map((project) => `/it/${project.slug}`),
  ];

  const entries: MetadataRoute.Sitemap = [];

  for (const locale of locales) {
    for (const fullPath of allPaths) {
      const isHome = fullPath === "";
      const isProject = fullPath.startsWith("/it/");
      entries.push({
        url: `${SITE_URL}/${locale}${fullPath}`,
        lastModified: now,
        changeFrequency: isHome ? "monthly" : "yearly",
        priority: isHome ? 1 : isProject ? 0.7 : 0.8,
        alternates: {
          languages: {
            pl: `${SITE_URL}/pl${fullPath}`,
            en: `${SITE_URL}/en${fullPath}`,
            "x-default": `${SITE_URL}/pl${fullPath}`,
          },
        },
      });
    }
  }

  return entries;
}
