"use client";

import { useId, useState } from "react";
import type { Locale } from "@/content/types";
import {
  CONTACT_EMAIL,
  CONTACT_PHONE,
  GITHUB_URL,
  LINKEDIN_URL,
  getDictionary,
} from "@/i18n";

import {
  CONTACT_LIMITS,
  CONTACT_TOPICS,
  contactSchema,
  getContactFieldErrors,
  type ContactField,
  type ContactFieldErrors,
  type ContactTopic,
} from "@/lib/contact-schema";

interface ContactFormProps {
  locale: Locale;
  defaultTopic?: ContactTopic;
  compact?: boolean;
}

export function ContactForm({
  locale,
  defaultTopic = "job",
  compact = false,
}: ContactFormProps) {
  const dict = getDictionary(locale);
  const c = dict.contact;
  const formId = useId();
  const errorColor = compact ? "#b42318" : "#f87171";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState<ContactTopic>(defaultTopic);
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState(""); // honeypot

  const [errors, setErrors] = useState<ContactFieldErrors>({});
  const [status, setStatus] = useState<
    "idle" | "sending" | "success" | "error"
  >("idle");
  const [serverError, setServerError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function handleCopyEmail() {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API may be blocked in restricted contexts
    }
  }

  function showFieldErrors(next: ContactFieldErrors) {
    setErrors(next);
    const first = (["name", "email", "message"] as const).find((field) => next[field]);
    if (first) requestAnimationFrame(() => document.getElementById(`${formId}-${first}`)?.focus());
    return Boolean(first);
  }

  function fieldError(field: ContactField) {
    return errors[field] === "tooLong" ? c.validation.tooLong(CONTACT_LIMITS[field]) : c.validation[field];
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setServerError(null);
    const parsed = contactSchema.safeParse({ name, email, topic, message, website, locale });
    if (!parsed.success) {
      const hasFieldErrors = showFieldErrors(getContactFieldErrors(parsed.error));
      setStatus(hasFieldErrors ? "idle" : "error");
      if (!hasFieldErrors) setServerError(c.errorGeneric);
      return;
    }

    setStatus("sending");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
        signal: AbortSignal.timeout(15000),
      });

      if (res.ok) {
        setStatus("success");
        setName("");
        setEmail("");
        setMessage("");
        setErrors({});
        return;
      }

      setStatus("error");
      if (res.status === 400) {
        const { fields } = await res.json() as { fields?: ContactFieldErrors };
        if (!fields || !showFieldErrors(fields)) setServerError(c.errorGeneric);
      } else if (res.status === 413) {
        setServerError(c.errorTooLarge);
      } else if (res.status === 503) {
        setServerError(c.errorNotConfigured);
      } else if (res.status === 429) {
        setServerError(c.errorRateLimit);
      } else {
        setServerError(c.errorGeneric);
      }
    } catch {
      setStatus("error");
      setServerError(c.errorGeneric);
    }
  }

  return (
    <div
      className={`grid gap-8 ${compact ? "grid-cols-1" : "lg:grid-cols-12 lg:gap-12"}`}
    >
      {/* Form */}
      <form
        onSubmit={handleSubmit}
        noValidate
        className={`space-y-5 border p-5 sm:p-8 ${compact ? "" : "lg:col-span-7"}`}
        style={{
          borderColor: "var(--line)",
          backgroundColor: "var(--surface)",
        }}
      >
        {/* Honeypot */}
        <div className="hidden" aria-hidden="true">
          <label htmlFor={`${formId}-website`}>Website</label>
          <input
            id={`${formId}-website`}
            name="website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
          />
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label
              htmlFor={`${formId}-name`}
              className="mb-1.5 block font-mono text-[11px] font-semibold tracking-[0.1em] uppercase"
              style={{ color: "var(--fg)" }}
            >
              {c.nameLabel}
            </label>
            <input
              id={`${formId}-name`}
              type="text"
              autoComplete="name"
              required
              maxLength={CONTACT_LIMITS.name}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (errors.name) setErrors((p) => ({ ...p, name: undefined }));
              }}
              placeholder={c.namePlaceholder}
              className="w-full border bg-transparent px-3.5 py-2.5 text-sm outline-none transition-colors focus:border-[var(--accent)]"
              style={{
                borderColor: errors.name ? "#ef4444" : "var(--line-soft)",
                color: "var(--fg)",
              }}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? `${formId}-err-name` : undefined}
            />
            {errors.name && (
              <p id={`${formId}-err-name`} className="mt-1 font-mono text-xs" style={{ color: errorColor }}>
                {fieldError("name")}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor={`${formId}-email`}
              className="mb-1.5 block font-mono text-[11px] font-semibold tracking-[0.1em] uppercase"
              style={{ color: "var(--fg)" }}
            >
              {c.emailLabel}
            </label>
            <input
              id={`${formId}-email`}
              type="email"
              autoComplete="email"
              required
              maxLength={CONTACT_LIMITS.email}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errors.email) setErrors((p) => ({ ...p, email: undefined }));
              }}
              placeholder={c.emailPlaceholder}
              className="w-full border bg-transparent px-3.5 py-2.5 text-sm outline-none transition-colors focus:border-[var(--accent)]"
              style={{
                borderColor: errors.email ? "#ef4444" : "var(--line-soft)",
                color: "var(--fg)",
              }}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? `${formId}-err-email` : undefined}
            />
            {errors.email && (
              <p id={`${formId}-err-email`} className="mt-1 font-mono text-xs" style={{ color: errorColor }}>
                {fieldError("email")}
              </p>
            )}
          </div>
        </div>

        {/* Topic chips */}
        <fieldset>
          <legend
            className="mb-2 block font-mono text-[11px] font-semibold tracking-[0.1em] uppercase"
            style={{ color: "var(--fg)" }}
          >
            {c.topicLabel}
          </legend>
          <div className="flex flex-wrap gap-2">
            {CONTACT_TOPICS.map((id) => {
              const selected = topic === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setTopic(id)}
                  className="border px-3 py-1.5 font-mono text-xs tracking-[0.04em] transition-colors duration-150"
                  style={{
                    borderColor: selected ? "var(--accent)" : "var(--line-soft)",
                    backgroundColor: selected ? "var(--accent)" : "transparent",
                    color: selected ? "var(--accent-fg)" : "var(--fg)",
                  }}
                >
                  {c.topics[id]}
                </button>
              );
            })}
          </div>
        </fieldset>

        {/* Message */}
        <div>
          <label
            htmlFor={`${formId}-message`}
            className="mb-1.5 block font-mono text-[11px] font-semibold tracking-[0.1em] uppercase"
            style={{ color: "var(--fg)" }}
          >
            {c.messageLabel}
          </label>
          <textarea
            id={`${formId}-message`}
            required
            maxLength={CONTACT_LIMITS.message}
            rows={compact ? 4 : 5}
            value={message}
            onChange={(e) => {
              setMessage(e.target.value);
              if (errors.message)
                setErrors((p) => ({ ...p, message: undefined }));
            }}
            placeholder={c.messagePlaceholder}
            className="w-full resize-y border bg-transparent px-3.5 py-2.5 text-sm outline-none transition-colors focus:border-[var(--accent)]"
            style={{
              borderColor: errors.message ? "#ef4444" : "var(--line-soft)",
              color: "var(--fg)",
            }}
            aria-invalid={Boolean(errors.message)}
            aria-describedby={errors.message ? `${formId}-err-message` : `${formId}-message-limit`}
          />
          {errors.message && (
            <p id={`${formId}-err-message`} className="mt-1 font-mono text-xs" style={{ color: errorColor }}>
              {fieldError("message")}
            </p>
          )}
          <p id={`${formId}-message-limit`} className={message ? "mt-1 text-right font-mono text-xs text-[var(--muted)]" : "sr-only"}>
            {c.validation.messageLength(message.length, CONTACT_LIMITS.message)}
          </p>
        </div>

        {/* Submit & live status */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="submit"
            disabled={status === "sending"}
            className="inline-flex cursor-pointer items-center justify-center border px-6 py-3 font-mono text-xs font-semibold tracking-[0.12em] uppercase transition-opacity hover:opacity-90 disabled:opacity-70"
            style={{
              borderColor: "var(--accent)",
              backgroundColor: "var(--accent)",
              color: "var(--accent-fg)",
            }}
          >
            {status === "sending" ? c.sending : c.submit}
          </button>

          <div role="status" aria-live="polite" className="font-mono text-xs">
            {status === "success" && (
              <span style={{ color: "var(--fg)" }}>{c.success}</span>
            )}
            {status === "error" && serverError && (
              <span style={{ color: errorColor }}>
                {serverError}{" "}
                {serverError !== c.errorRateLimit && (
                  <a className="underline underline-offset-2" href={`mailto:${CONTACT_EMAIL}`}>
                    {CONTACT_EMAIL}
                  </a>
                )}
              </span>
            )}
          </div>
        </div>
      </form>

      {/* Direct contact details */}
      {!compact && (
        <aside
          className="flex flex-col justify-between border p-5 sm:p-8 lg:col-span-5"
          style={{
            borderColor: "var(--line-soft)",
            backgroundColor: "transparent",
          }}
        >
          <div className="space-y-6">
            <h3
              className="font-mono text-[11px] font-semibold tracking-[0.14em] uppercase"
              style={{ color: "var(--muted)" }}
            >
              {c.directTitle}
            </h3>

            <div className="space-y-4">
              <div
                className="border-b pb-4"
                style={{ borderColor: "var(--line-soft)" }}
              >
                <p
                  className="mb-1 font-mono text-[11px] uppercase"
                  style={{ color: "var(--muted)" }}
                >
                  E-mail
                </p>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <a
                    href={`mailto:${CONTACT_EMAIL}`}
                    className="break-all text-base font-medium underline-offset-4 hover:underline"
                    style={{ color: "var(--fg)" }}
                  >
                    {CONTACT_EMAIL}
                  </a>
                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    className="shrink-0 cursor-pointer border border-[var(--line)] px-2.5 py-1 font-mono text-[11px] uppercase text-[var(--fg)] transition-colors hover:bg-[var(--accent)] hover:text-[var(--accent-fg)]"
                  >
                    {copied ? c.copied : c.copyEmail}
                  </button>
                </div>
              </div>

              <div
                className="border-b pb-4"
                style={{ borderColor: "var(--line-soft)" }}
              >
                <p
                  className="mb-1 font-mono text-[11px] uppercase"
                  style={{ color: "var(--muted)" }}
                >
                  {c.phoneLabel}
                </p>
                <a
                  href={`tel:${CONTACT_PHONE.replace(/\s+/g, "")}`}
                  className="font-mono text-base underline-offset-4 hover:underline"
                  style={{ color: "var(--fg)" }}
                >
                  {CONTACT_PHONE}
                </a>
              </div>

              <div
                className="border-b pb-4"
                style={{ borderColor: "var(--line-soft)" }}
              >
                <p
                  className="mb-1 font-mono text-[11px] uppercase"
                  style={{ color: "var(--muted)" }}
                >
                  {c.locationLabel}
                </p>
                <p className="text-sm" style={{ color: "var(--fg)" }}>
                  {c.locationValue}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 border border-[var(--line)] px-4 py-2 font-mono text-xs uppercase text-[var(--fg)] transition-colors hover:bg-[var(--accent)] hover:text-[var(--accent-fg)]"
            >
              GitHub ↗
            </a>
            <a
              href={LINKEDIN_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 border border-[var(--line)] px-4 py-2 font-mono text-xs uppercase text-[var(--fg)] transition-colors hover:bg-[var(--accent)] hover:text-[var(--accent-fg)]"
            >
              LinkedIn ↗
            </a>
          </div>
        </aside>
      )}
    </div>
  );
}
