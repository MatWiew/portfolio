import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { z } from "zod";

const contactSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(180),
  topic: z.enum(["job", "engineering", "tutoring", "other"]),
  message: z.string().trim().min(10).max(4000),
  website: z.string().max(200).optional(), // honeypot
  locale: z.enum(["en", "pl"]).optional(),
});

const TOPIC_LABELS: Record<string, string> = {
  job: "Job / Internship",
  engineering: "Engineering project",
  tutoring: "Tutoring",
  other: "Other",
};

// Best-effort in-memory rate limit: 5 requests / 10 min per IP
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT = 5;
const rateBuckets = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const history = (rateBuckets.get(ip) ?? []).filter(
    (ts) => now - ts < RATE_WINDOW_MS
  );
  if (history.length >= RATE_LIMIT) {
    rateBuckets.set(ip, history);
    return true;
  }
  history.push(now);
  rateBuckets.set(ip, history);
  return false;
}

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { name, email, topic, message, website } = parsed.data;

  // Honeypot triggered: silently accept without emailing
  if (website && website.trim().length > 0) {
    return NextResponse.json({ ok: true }, { status: 200 });
  }

  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown";

  if (isRateLimited(ip)) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "Email service is not configured" },
      { status: 503 }
    );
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
    });

    if (error) {
      return NextResponse.json(
        { error: "Failed to send email" },
        { status: 502 }
      );
    }

    return NextResponse.json({ ok: true }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Unexpected mail error" },
      { status: 500 }
    );
  }
}
