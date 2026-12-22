import { NextResponse } from 'next/server';
import { safeEqual } from '@/lib/auth';
import { getTelegramConfig } from '@/lib/env';
import { handleTelegramUpdate } from '@/lib/telegram/handler';
import { telegramUpdateSchema } from '@/lib/validation';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Production Telegram webhook endpoint.
 * Strictly requires:
 * 1) Configured `TELEGRAM_WEBHOOK_SECRET`
 * 2) Exact constant-time match on `X-Telegram-Bot-Api-Secret-Token`
 * 3) `message.chat.id === TELEGRAM_CHAT_ID` (enforced in `handleTelegramUpdate`)
 */
export async function POST(request: Request) {
  const cfg = getTelegramConfig();
  if (!cfg || !cfg.webhookSecret) {
    return NextResponse.json(
      { error: 'Telegram webhook is not configured.' },
      { status: 503 }
    );
  }

  const incomingSecret = request.headers.get('x-telegram-bot-api-secret-token') || '';
  if (!safeEqual(incomingSecret, cfg.webhookSecret)) {
    return NextResponse.json({ error: 'Unauthorized webhook secret.' }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const parsed = telegramUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid Telegram update.' }, { status: 400 });
  }

  const result = await handleTelegramUpdate(parsed.data);
  // Always return 200 for verified webhook payloads to prevent retry storms.
  return NextResponse.json({ ok: true, ...result });
}
