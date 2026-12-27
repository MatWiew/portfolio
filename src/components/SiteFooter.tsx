import Link from "next/link";
import type { Locale } from "@/content/types";
import {
  CONTACT_EMAIL,
  GITHUB_URL,
  LINKEDIN_URL,
  getDictionary,
} from "@/i18n";

export function SiteFooter({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  const year = new Date().getFullYear();

  return (
    <footer
      className="border-t py-8 transition-colors duration-300 motion-reduce:transition-none"
      style={{
        borderColor: "var(--line-soft)",
        color: "var(--muted)",
      }}
    >
      <div className="mx-auto flex max-w-[1440px] flex-col gap-4 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <p className="font-mono text-xs">
          © {year} {dict.footer.rights}
        </p>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-xs">
          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="underline-offset-4 transition-colors hover:text-[var(--fg)] hover:underline"
          >
            GitHub
          </a>
          <a
            href={LINKEDIN_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="underline-offset-4 transition-colors hover:text-[var(--fg)] hover:underline"
          >
            LinkedIn
          </a>
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="underline-offset-4 transition-colors hover:text-[var(--fg)] hover:underline"
          >
            {CONTACT_EMAIL}
          </a>
          <Link
            href={`/${locale}/privacy`}
            className="underline underline-offset-4 transition-colors hover:text-[var(--fg)]"
            style={{ color: "var(--fg)" }}
          >
            {dict.footer.privacy}
          </Link>
        </div>
      </div>
    </footer>
  );
}
