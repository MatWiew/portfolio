export type Locale = "en" | "pl";

export type Localized<T = string> = Record<Locale, T>;

export type DomainTag = "it" | "mech" | "tutor";

export type ItCategory = "web" | "cms" | "app";

export interface ItProject {
  slug: string;
  title: Localized;
  year: string;
  category: ItCategory[];
  tags: string[];
  role: Localized;
  location?: Localized;
  summary: Localized;
  highlights: Localized<string[]>;
  media:
    | { type: "image"; src: string; alt: Localized }
    | { type: "diagram-mictopc" }
    | { type: "placeholder"; domain: string; label: Localized; meta: string[] };
  links: {
    label: Localized;
    href: string;
    kind: "live" | "github";
  }[];
}

export interface TimelineEntry {
  id: string;
  period: Localized;
  title: Localized;
  org: Localized;
  location: Localized;
  domain: DomainTag;
  kind: "work" | "education" | "teaching";
  description: Localized;
  href?: string;
}

export interface SkillGroup {
  id: string;
  label: Localized;
  items: string[];
}

export interface MechUpcomingItem {
  id: string;
  title: Localized;
  status: Localized;
  description: Localized;
  tags: string[];
}

export interface Certificate {
  id: string;
  title: Localized;
  issuer: string;
  date?: string;
  type: Localized;
  details: Localized;
  code?: string;
}
