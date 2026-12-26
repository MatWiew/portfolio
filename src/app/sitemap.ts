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

  const entries: MetadataRoute.Sitemap = [];

  for (const locale of locales) {
    for (const path of staticPaths) {
      entries.push({
        url: `${SITE_URL}/${locale}${path}`,
        lastModified: now,
        changeFrequency: path === "" ? "monthly" : "yearly",
        priority: path === "" ? 1 : 0.8,
      });
    }
    for (const project of itProjects) {
      entries.push({
        url: `${SITE_URL}/${locale}/it/${project.slug}`,
        lastModified: now,
        changeFrequency: "yearly",
        priority: 0.7,
      });
    }
  }

  return entries;
}
