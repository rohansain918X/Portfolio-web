import { z } from 'zod';

/**
 * Strip ASCII control characters (except newlines and tabs) and trim whitespace.
 * React safely escapes rendered text, so we intentionally avoid HTML-entity
 * escaping on storage (which corrupts apostrophes and punctuation).
 */
export function sanitizeText(input: string, maxLength: number): string {
  return input
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\r\n?/g, '\n')
    .trim()
    .slice(0, maxLength);
}

export const uuidSchema = z.string().uuid();

export const chatRequestSchema = z.object({
  message: z
    .string()
    .transform((v) => sanitizeText(v, 1000))
    .pipe(
      z
        .string()
        .min(1, 'Please enter a message.')
        .max(1000, 'Message must be under 1000 characters.')
    ),
  sessionId: z.string().uuid().optional(),
  sessionToken: z.string().min(16).max(128).optional(),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'model']),
        text: z.string().transform((v) => sanitizeText(v, 1000)),
      })
    )
    .max(16)
    .optional(),
});

const optionalShortText = (max: number) =>
  z
    .string()
    .transform((v) => sanitizeText(v, max))
    .optional();

export const contactRequestSchema = z.object({
  name: z
    .string()
    .transform((v) => sanitizeText(v, 120))
    .pipe(
      z
        .string()
        .min(2, 'Please enter your name.')
        .max(120, 'Name is too long.')
    ),
  email: z
    .string()
    .transform((v) => v.trim().toLowerCase())
    .pipe(
      z
        .string()
        .email('Please enter a valid email address.')
        .max(200, 'Email address is too long.')
    ),
  phone: optionalShortText(40),
  projectType: optionalShortText(80),
  timeline: optionalShortText(80),
  budgetRange: optionalShortText(80),
  message: z
    .string()
    .transform((v) => sanitizeText(v, 2500))
    .pipe(
      z
        .string()
        .min(8, 'Please write a short message (at least 8 characters).')
        .max(2500, 'Message must be under 2500 characters.')
    ),
  /** Hidden honeypot field — legitimate visitors leave it empty. */
  website: z.string().max(200).optional(),
});

export const adminLoginSchema = z.object({
  password: z.string().min(1, 'Password is required.').max(256),
});

export const adminPatchMessageSchema = z.object({
  id: z.string().uuid(),
  isRead: z.boolean(),
});

export const telegramUpdateSchema = z
  .object({
    update_id: z.number(),
    message: z
      .object({
        message_id: z.number(),
        text: z.string().max(4096).optional(),
        chat: z.object({
          id: z.number(),
          type: z.string(),
        }),
        from: z
          .object({
            id: z.number(),
            is_bot: z.boolean().optional(),
            first_name: z.string().optional(),
            username: z.string().optional(),
          })
          .optional(),
        reply_to_message: z
          .object({
            message_id: z.number(),
            text: z.string().max(4096).optional(),
          })
          .optional(),
      })
      .optional(),
  })
  .passthrough();
