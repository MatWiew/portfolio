import { Resend } from "resend";
import { readContactBody } from "@/lib/contact-body";
import { checkContactRateLimit } from "@/lib/contact-rate-limit";
import { contactSchema, getContactFieldErrors } from "@/lib/contact-schema";

export const runtime = "nodejs";

const TOPIC_LABELS: Record<string, string> = {
  job: "Job / Internship",
  engineering: "Engineering project",
  tutoring: "Tutoring",
  other: "Other",
};

const REQUEST_ERRORS = {
  400: "Invalid JSON body",
  413: "Request body too large",
  415: "Content-Type must be application/json",
};

export async function POST(req: Request) {
  const body = await readContactBody(req);
  if ("status" in body) {
    return Response.json({ error: REQUEST_ERRORS[body.status] }, { status: body.status });
  }

  const parsed = contactSchema.safeParse(body.data);
  if (!parsed.success) {
    return Response.json(
      { error: "Validation failed", fields: getContactFieldErrors(parsed.error) },
      { status: 400 }
    );
  }

  const { name, email, topic, message, website } = parsed.data;

  // Honeypot triggered: silently accept without emailing
  if (website && website.trim().length > 0) {
    return Response.json({ ok: true });
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return Response.json(
      { error: "Email service is not configured" },
      { status: 503 }
    );
  }

  try {
    const limit = await checkContactRateLimit(req.headers);
    if (!limit.allowed) {
      return Response.json(
        { error: "Too many requests" },
        { status: 429, headers: { "Retry-After": String(limit.retryAfter) } },
      );
    }
  } catch {
    console.error("[contact] Rate limiter unavailable");
    return Response.json({ error: "Contact service unavailable" }, { status: 503 });
  }

  const to =
    process.env.CONTACT_TO ||
    process.env.CONTACT_TO_EMAIL ||
    "kontakt@mateuszwiewiora.pl";
  const from =
    process.env.CONTACT_FROM ||
    process.env.CONTACT_FROM_EMAIL ||
    "Portfolio <kontakt@mateuszwiewiora.pl>";

  try {
    const resend = new Resend(apiKey);
    const topicLabel = TOPIC_LABELS[topic] ?? topic;

    const { error } = await resend.emails.send({
      from,
      to,
      replyTo: email,
      subject: `[mateuszwiewiora.pl] ${topicLabel} — ${name}`,
      text: [
        `Name: ${name}`,
        `Email: ${email}`,
        `Topic: ${topicLabel}`,
        "",
        "Message:",
        message,
      ].join("\n"),
    }, { signal: AbortSignal.timeout(8000) });

    if (error) {
      console.error("[contact] Email provider rejected the request");
      return Response.json(
        { error: "Failed to send email" },
        { status: 502 }
      );
    }

    return Response.json({ ok: true });
  } catch {
    console.error("[contact] Email delivery request failed");
    return Response.json(
      { error: "Unexpected mail error" },
      { status: 500 }
    );
  }
}
