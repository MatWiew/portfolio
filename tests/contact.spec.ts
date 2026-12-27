import { expect, test } from "@playwright/test";

const contact = {
  name: "Test Portfolio",
  email: "contact-check@example.com",
  topic: "job",
  message: "Syntetyczna wiadomość do testu formularza.",
  website: "",
  locale: "pl",
};

test("shows field errors, then confirms a successful contact request", async ({ page }) => {
  let postedContact: unknown;
  await page.route("**/api/contact", async (route) => {
    postedContact = route.request().postDataJSON();
    await route.fulfill({ json: { ok: true } });
  });
  await page.goto("/pl");

  const form = page.locator("form").filter({ has: page.getByLabel("Imię i nazwisko") });
  const submit = form.getByRole("button", { name: "Wyślij wiadomość" });
  await submit.click();
  await expect(form.locator('[aria-invalid="true"]')).toHaveCount(3);
  expect(postedContact).toBeUndefined();

  await form.getByLabel("Imię i nazwisko").fill(contact.name);
  await form.getByLabel("Adres e-mail").fill(contact.email);
  await form.getByLabel("Wiadomość").fill(contact.message);
  await submit.click();
  await expect(form.getByRole("status")).toContainText("Wiadomość wysłana");
  expect(postedContact).toEqual(contact);
  await expect(form.getByLabel("Wiadomość")).toHaveValue("");
});

test("keeps the message when sending fails", async ({ page }) => {
  await page.route("**/api/contact", (route) =>
    route.fulfill({ status: 502, json: { error: "Failed to send email" } }),
  );
  await page.goto("/pl");
  const form = page.locator("form").filter({ has: page.getByLabel("Imię i nazwisko") });
  await form.getByLabel("Imię i nazwisko").fill(contact.name);
  await form.getByLabel("Adres e-mail").fill(contact.email);
  await form.getByLabel("Wiadomość").fill(contact.message);
  await form.getByRole("button", { name: "Wyślij wiadomość" }).click();
  await expect(form.locator('[role="status"], [role="alert"]').filter({ hasText: "Nie udało się wysłać wiadomości" })).toBeVisible();
  await expect(form.getByLabel("Wiadomość")).toHaveValue(contact.message);
});

test("contact API rejects malformed and excessive requests", async ({ request }) => {
  const malformed = await request.post("/api/contact", {
    headers: { "Content-Type": "application/json" },
    data: "{",
  });
  expect(malformed.status()).toBe(400);

  const invalid = await request.post("/api/contact", { data: { ...contact, email: "invalid" } });
  expect(invalid.status()).toBe(400);

  const wrongType = await request.post("/api/contact", {
    headers: { "Content-Type": "text/plain" },
    data: JSON.stringify({ ...contact, email: "invalid" }),
  });
  expect(wrongType.status()).toBe(415);

  const oversized = await request.post("/api/contact", {
    data: { ...contact, email: "invalid", message: "x".repeat(64 * 1024) },
  });
  expect(oversized.status()).toBe(413);
});
