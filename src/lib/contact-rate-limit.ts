import { createHmac } from "node:crypto";
import { isIP } from "node:net";

const WINDOW_SECONDS = 10 * 60;
const MAX_ATTEMPTS = 5;

// Increment and expiration must be applied atomically across API instances.
const INCREMENT_WITH_EXPIRY = `
  local attempts = tonumber(redis.call("GET", KEYS[1]) or "0")
  local ttl = redis.call("TTL", KEYS[1])
  if ttl < 0 then
    redis.call("SET", KEYS[1], 1, "EX", ARGV[1])
    return {1, tonumber(ARGV[1])}
  end
  if attempts >= tonumber(ARGV[2]) then
    return {0, ttl}
  end
  redis.call("INCR", KEYS[1])
  return {1, ttl}
`;

type RateLimit = { allowed: true } | { allowed: false; retryAfter: number };
const allowed = { allowed: true } as const;

// Local development has one bounded, process-local bucket.
let localWindow = { count: 0, expiresAt: 0 };

function checkLocalLimit(): RateLimit {
  const now = Date.now();
  if (now >= localWindow.expiresAt) {
    localWindow = { count: 0, expiresAt: now + WINDOW_SECONDS * 1000 };
  }
  if (localWindow.count >= MAX_ATTEMPTS) {
    return { allowed: false, retryAfter: Math.ceil((localWindow.expiresAt - now) / 1000) };
  }
  localWindow.count += 1;
  return allowed;
}

function getClientKey(headers: Headers, secret: string): string {
  const trustedHeader = process.env.VERCEL === "1"
    ? "x-vercel-forwarded-for"
    : process.env.CONTACT_TRUSTED_IP_HEADER;
  const address = trustedHeader ? headers.get(trustedHeader)?.trim() : undefined;
  const source = address && isIP(address) ? address : "unidentified";
  return "portfolio:contact:v1:" + createHmac("sha256", secret).update(source).digest("hex");
}

export async function checkContactRateLimit(headers: Headers): Promise<RateLimit> {
  // Keep each endpoint paired with its own token, including on partial configuration.
  const direct = process.env.UPSTASH_REDIS_REST_URL || process.env.UPSTASH_REDIS_REST_TOKEN;
  const url = direct ? process.env.UPSTASH_REDIS_REST_URL : process.env.KV_REST_API_URL;
  const token = direct ? process.env.UPSTASH_REDIS_REST_TOKEN : process.env.KV_REST_API_TOKEN;
  const secret = process.env.CONTACT_RATE_LIMIT_SECRET;
  if (!url && !token && !secret && process.env.NODE_ENV !== "production") {
    return checkLocalLimit();
  }
  if (!url || !token || !secret || secret.length < 32 || new URL(url).protocol !== "https:") {
    throw new Error("Contact rate limiter configuration is incomplete");
  }

  const response = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify([
      "EVAL", INCREMENT_WITH_EXPIRY, "1", getClientKey(headers, secret),
      String(WINDOW_SECONDS), String(MAX_ATTEMPTS),
    ]),
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(3000),
  });
  if (!response.ok) throw new Error("Contact rate limiter unavailable");

  const { result }: { result?: unknown } = await response.json();
  if (!Array.isArray(result) || result.length !== 2 ||
    (result[0] !== 0 && result[0] !== 1) ||
    !Number.isInteger(result[1]) || result[1] < 0 || result[1] > WINDOW_SECONDS) {
    throw new Error("Invalid contact rate limiter response");
  }
  return result[0] === 1 ? allowed : { allowed: false, retryAfter: Math.max(1, result[1]) };
}
