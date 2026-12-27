import { z } from "zod/mini";

export const CONTACT_LIMITS = { name: 120, email: 180, message: 4000 } as const;
export const CONTACT_TOPICS = ["job", "engineering", "tutoring", "other"] as const;
export type ContactTopic = (typeof CONTACT_TOPICS)[number];
export type ContactField = keyof typeof CONTACT_LIMITS;
export type ContactFieldErrors = Partial<Record<ContactField, "invalid" | "tooLong">>;

export const contactSchema = z.object({
  name: z.string().check(z.trim(), z.minLength(2), z.maxLength(CONTACT_LIMITS.name), z.regex(/^[^\r\n]*$/u)),
  email: z.pipe(z.string().check(z.trim(), z.maxLength(CONTACT_LIMITS.email)), z.email()),
  topic: z.enum(CONTACT_TOPICS),
  message: z.string().check(z.trim(), z.minLength(10), z.maxLength(CONTACT_LIMITS.message)),
  website: z.optional(z.string().check(z.maxLength(200))),
  locale: z.optional(z.enum(["en", "pl"])),
});

export function getContactFieldErrors(error: z.core.$ZodError): ContactFieldErrors {
  const errors: ContactFieldErrors = {};
  for (const { path, code } of error.issues) {
    const field = path[0];
    if (field === "name" || field === "email" || field === "message") {
      if (!errors[field]) errors[field] = code === "too_big" ? "tooLong" : "invalid";
    }
  }
  return errors;
}
