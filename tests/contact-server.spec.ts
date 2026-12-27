import { expect, test } from "@playwright/test";
import { POST } from "../src/app/api/contact/route";

const routeUrl = "http://localhost/api/contact";
const redisUrl = "https://redis.example.invalid";
const payload = {
  name: " Ada ",
  email: "ada@example.com",
  topic: "other",
  message: " Test wiadomości. ",
  locale: "pl",
};

function contactRequest(data: unknown, headers: HeadersInit = {}): Request {
  const requestHeaders = new Headers(headers);
  if (!requestHeaders.has("Content-Type")) {
    requestHeaders.set("Content-Type", "application/json");
  }
  return new Request(routeUrl, {
    method: "POST",
    headers: requestHeaders,
    body: JSON.stringify(data),
  });
}

test("enforces the production contact limit and delegates accepted mail to Resend", async () => {
  const env = {
    NODE_ENV: "production",
    VERCEL: "1",
    UPSTASH_REDIS_REST_URL: redisUrl,
    UPSTASH_REDIS_REST_TOKEN: "test-token",
    KV_REST_API_URL: redisUrl,
    KV_REST_API_TOKEN: "test-token",
    CONTACT_RATE_LIMIT_SECRET: "a".repeat(32),
    RESEND_API_KEY: "re_local_testing",
    RESEND_BASE_URL: "https://resend.example.invalid",
  };
  const originalEnv = Object.entries(env).map(([name]) => [name, process.env[name]] as const);
  const originalFetch = globalThis.fetch;
  const redisKeys: string[] = [];
  const sentMail: unknown[] = [];
  let simulateRedisFailure = false;

  Object.assign(process.env, env);
  try {
    globalThis.fetch = async (input, options) => {
      const url = input instanceof Request ? input.url : String(input);
      if (url === redisUrl) {
        expect(new Headers(options?.headers).get("Authorization")).toBe("Bearer test-token");
        const [command, script, keyCount, key, ttl, max] = JSON.parse(String(options?.body));
        expect(command).toBe("EVAL");
        expect(script).toMatch(/SET.*EX/);
        expect(script).toContain("INCR");
        expect(keyCount).toBe("1");
        expect(key).toMatch(/^portfolio:contact:v1:[0-9a-f]{64}$/);
        expect(ttl).toBe("600");
        expect(max).toBe("5");
        if (simulateRedisFailure) return Response.json({}, { status: 500 });
        redisKeys.push(key);
        return Response.json({ result: [redisKeys.length <= Number(max) ? 1 : 0, 598] });
      }

      expect(url).toBe("https://resend.example.invalid/emails");
      sentMail.push(JSON.parse(String(options?.body)));
      return Response.json({ id: "local-message-id" });
    };

    const submit = (index: number) => POST(contactRequest(payload, {
      "x-vercel-forwarded-for": "192.0.2.1",
      "x-forwarded-for": `198.51.100.${index}`,
    }));

    expect((await POST(contactRequest({ ...payload, website: "bot" }))).status).toBe(200);
    expect(sentMail).toHaveLength(0);
    expect(redisKeys).toHaveLength(0);

    for (let index = 0; index < 5; index += 1) {
      expect((await submit(index)).status).toBe(200);
    }

    const blocked = await submit(5);
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get("Retry-After")).toBe("598");
    expect(new Set(redisKeys).size).toBe(1);
    expect(sentMail).toHaveLength(5);
    expect(sentMail[0]).toMatchObject({
      reply_to: "ada@example.com",
      text: expect.stringContaining("Name: Ada"),
    });

    simulateRedisFailure = true;
    expect((await submit(6)).status).toBe(503);
    Reflect.deleteProperty(process.env, "UPSTASH_REDIS_REST_TOKEN");
    expect((await submit(7)).status).toBe(503);
    simulateRedisFailure = false;
    expect((await submit(8)).status).toBe(503);
    Reflect.deleteProperty(process.env, "UPSTASH_REDIS_REST_URL");
    expect((await submit(9)).status).toBe(429);
    expect(sentMail).toHaveLength(5);
  } finally {
    for (const [name, value] of originalEnv) {
      if (value === undefined) Reflect.deleteProperty(process.env, name);
      else process.env[name] = value;
    }
    globalThis.fetch = originalFetch;
  }
});

test("caps the body size even when there is no Content-Length header", async () => {
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      for (let index = 0; index < 4; index += 1) controller.enqueue(new Uint8Array(10_000));
      controller.close();
    },
  });
  const request = new Request(routeUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
    duplex: "half",
  } as RequestInit & { duplex: "half" });

  expect(request.headers.has("content-length")).toBe(false);
  expect((await POST(request)).status).toBe(413);
});
