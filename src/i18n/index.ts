import type { Locale } from "@/content/types";
import { en } from "./en";
import { pl } from "./pl";

export const locales: Locale[] = ["en", "pl"];
export const defaultLocale: Locale = "pl";

export function isLocale(value: string): value is Locale {
  return value === "en" || value === "pl";
}

export function getDictionary(locale: Locale) {
  return locale === "pl" ? pl : en;
}

export const SITE_URL = "https://www.mateuszwiewiora.pl";
export const CONTACT_EMAIL = "kontakt@mateuszwiewiora.pl";
export const CONTACT_PHONE = "+48 531 784 268";
export const GITHUB_URL = "https://github.com/MatWiew";
export const LINKEDIN_URL = "https://www.linkedin.com/in/mateusz-wiewiora/";
