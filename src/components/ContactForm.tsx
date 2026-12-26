"use client";

import { useState } from "react";
import type { Locale } from "@/content/types";
import {
  CONTACT_EMAIL,
  CONTACT_PHONE,
  GITHUB_URL,
  LINKEDIN_URL,
  getDictionary,
} from "@/i18n";

export type ContactTopic = "job" | "engineering" | "tutoring" | "other";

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

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState<ContactTopic>(defaultTopic);
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState(""); // honeypot

  const [errors, setErrors] = useState<{
    name?: string;
    email?: string;
    message?: string;
  }>({});
  const [status, setStatus] = useState<
    "idle" | "sending" | "success" | "error"
  >("idle");
  const [serverError, setServerError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const topics: { id: ContactTopic; label: string }[] = [
    { id: "job", label: c.topics.job },
    { id: "engineering", label: c.topics.engineering },
    { id: "tutoring", label: c.topics.tutoring },
    { id: "other", label: c.topics.other },
  ];

  async function handleCopyEmail() {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API may be blocked in restricted contexts
    }
  }

  function validate() {
    const next: typeof errors = {};
    if (name.trim().length < 2) next.name = c.validation.name;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = c.validation.email;
    }
    if (message.trim().length < 10) next.message = c.validation.message;
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setServerError(null);
    if (!validate()) {
      setStatus("idle");
      return;
    }

    setStatus("sending");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          topic,
          message: message.trim(),
          website,
          locale,
        }),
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
      if (res.status === 503) {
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
          <label htmlFor="contact-website">Website</label>
          <input
            id="contact-website"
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
              htmlFor={`contact-name-${topic}`}
              className="mb-1.5 block font-mono text-[11px] font-semibold tracking-[0.1em] uppercase"
              style={{ color: "var(--fg)" }}
            >
              {c.nameLabel}
            </label>
            <input
              id={`contact-name-${topic}`}
              type="text"
              autoComplete="name"
              required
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
              aria-describedby={errors.name ? "err-name" : undefined}
            />
            {errors.name && (
              <p id="err-name" className="mt-1 font-mono text-xs text-red-500">
                {errors.name}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor={`contact-email-${topic}`}
              className="mb-1.5 block font-mono text-[11px] font-semibold tracking-[0.1em] uppercase"
              style={{ color: "var(--fg)" }}
            >
              {c.emailLabel}
            </label>
            <input
              id={`contact-email-${topic}`}
              type="email"
              autoComplete="email"
              required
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
              aria-describedby={errors.email ? "err-email" : undefined}
            />
            {errors.email && (
              <p id="err-email" className="mt-1 font-mono text-xs text-red-500">
                {errors.email}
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
            {topics.map((t) => {
              const selected = topic === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setTopic(t.id)}
                  className="border px-3 py-1.5 font-mono text-xs tracking-[0.04em] transition-colors duration-150"
                  style={{
                    borderColor: selected ? "var(--accent)" : "var(--line-soft)",
                    backgroundColor: selected ? "var(--accent)" : "transparent",
                    color: selected ? "var(--accent-fg)" : "var(--fg)",
                  }}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
        </fieldset>

        {/* Message */}
        <div>
          <label
            htmlFor={`contact-message-${topic}`}
            className="mb-1.5 block font-mono text-[11px] font-semibold tracking-[0.1em] uppercase"
            style={{ color: "var(--fg)" }}
          >
            {c.messageLabel}
          </label>
          <textarea
            id={`contact-message-${topic}`}
            required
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
            aria-describedby={errors.message ? "err-message" : undefined}
          />
          {errors.message && (
            <p id="err-message" className="mt-1 font-mono text-xs text-red-500">
              {errors.message}
            </p>
          )}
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
              <span className="text-red-500">{serverError}</span>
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
